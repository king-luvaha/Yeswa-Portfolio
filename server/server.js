// Tiny dependency-free backend for the portfolio.
//   - serves ./public as static files
//   - GET    /api/progress   -> { states, updatedAt }          (public, read-only)
//   - GET    /api/auth       -> 204 if the bearer token is valid (owner check)
//   - PUT    /api/progress   -> body { key, state }            (owner only)
//   - DELETE /api/progress   -> clears all saved progress      (owner only)
//
// Config (environment variables):
//   ADMIN_TOKEN  secret that unlocks editing (required in production)
//   PORT         default 3000
//   DATA_FILE    default <project>/data/progress.json (put this on a persistent disk)
//   TRUST_PROXY  set to 1 when behind a reverse proxy, so X-Forwarded-For is used for rate limiting

"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const PORT = Number(process.env.PORT) || 3002;
const PUBLIC_DIR = path.resolve(__dirname, "..", "public");
const DATA_FILE = path.resolve(
  process.env.DATA_FILE || path.join(__dirname, "..", "data", "progress.json")
);
const TRUST_PROXY = process.env.TRUST_PROXY === "1";
const VALID_STATES = new Set(["", "doing", "done"]);
const MAX_BODY = 10 * 1024;
const MAX_KEYS = 500;
const MAX_KEY_LEN = 200;

let ADMIN_TOKEN = process.env.ADMIN_TOKEN;
if (!ADMIN_TOKEN) {
  ADMIN_TOKEN = crypto.randomBytes(18).toString("base64url");
  console.warn(
    "ADMIN_TOKEN is not set. Using a temporary one for this run only:\n  " +
      ADMIN_TOKEN +
      "\nSet ADMIN_TOKEN in the environment for a permanent secret."
  );
}
const TOKEN_HASH = crypto.createHash("sha256").update(ADMIN_TOKEN).digest();

/* ---------- storage: one small JSON file, written atomically ---------- */
function loadData() {
  try {
    const raw = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    if (raw && typeof raw.states === "object" && raw.states) return raw;
  } catch (e) {
    if (e.code !== "ENOENT") console.error("Could not read data file, starting empty:", e.message);
  }
  return { states: {}, updatedAt: null };
}
let data = loadData();

function persist() {
  data.updatedAt = new Date().toISOString();
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  const tmp = DATA_FILE + "." + process.pid + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, DATA_FILE); // atomic swap: a crash never leaves a half-written file
}

/* ---------- auth + simple brute-force limiter ---------- */
function tokenOk(req) {
  const header = req.headers["authorization"] || "";
  const m = /^Bearer (.+)$/.exec(header);
  if (!m) return false;
  const given = crypto.createHash("sha256").update(m[1]).digest();
  return crypto.timingSafeEqual(given, TOKEN_HASH); // constant-time compare
}

const failures = new Map(); // ip -> { count, resetAt }
function clientIp(req) {
  if (TRUST_PROXY) {
    const xff = req.headers["x-forwarded-for"];
    if (xff) return String(xff).split(",")[0].trim();
  }
  return req.socket.remoteAddress || "unknown";
}
function isLockedOut(ip) {
  const f = failures.get(ip);
  if (!f) return false;
  if (Date.now() > f.resetAt) {
    failures.delete(ip);
    return false;
  }
  return f.count >= 10;
}
function recordFailure(ip) {
  const now = Date.now();
  const f = failures.get(ip);
  if (!f || now > f.resetAt) failures.set(ip, { count: 1, resetAt: now + 60_000 });
  else f.count += 1;
}

/* ---------- helpers ---------- */
const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Frame-Options": "DENY",
  "Content-Security-Policy":
    "default-src 'self'; style-src 'self' https://fonts.googleapis.com; " +
    "font-src https://fonts.gstatic.com; img-src 'self' data:; base-uri 'none'; " +
    "form-action 'self'; frame-ancestors 'none'",
};

function send(res, status, body, headers) {
  const isJson = body !== null && typeof body === "object";
  const payload = isJson ? JSON.stringify(body) : body || "";
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    ...(isJson ? { "Content-Type": "application/json; charset=utf-8" } : {}),
    "Cache-Control": "no-store",
    ...headers,
  });
  res.end(payload);
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    let tooBig = false;
    const chunks = [];
    req.on("data", (c) => {
      if (tooBig) return; // keep draining, but stop buffering
      size += c.length;
      if (size > MAX_BODY) {
        tooBig = true;
        chunks.length = 0;
        reject(Object.assign(new Error("Body too large"), { status: 413 }));
      } else chunks.push(c);
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"));
      } catch {
        reject(Object.assign(new Error("Invalid JSON"), { status: 400 }));
      }
    });
    req.on("error", reject);
  });
}

/* ---------- API ---------- */
async function handleApi(req, res, pathname) {
  if (pathname === "/api/progress" && req.method === "GET") {
    return send(res, 200, data);
  }

  // Everything below is owner-only.
  const writeRoute =
    (pathname === "/api/progress" && (req.method === "PUT" || req.method === "DELETE")) ||
    (pathname === "/api/auth" && req.method === "GET");
  if (!writeRoute) return send(res, 404, { error: "Not found" });

  const ip = clientIp(req);
  if (isLockedOut(ip)) return send(res, 429, { error: "Too many attempts. Try again in a minute." });
  if (!tokenOk(req)) {
    recordFailure(ip);
    return send(res, 401, { error: "Unauthorized" });
  }

  if (pathname === "/api/auth") return send(res, 204, null);

  if (req.method === "DELETE") {
    data.states = {};
    persist();
    return send(res, 200, data);
  }

  // PUT: set a single key. Single-key updates mean two edits never overwrite each other.
  const body = await readJson(req);
  const { key, state } = body || {};
  if (typeof key !== "string" || !key || key.length > MAX_KEY_LEN) {
    return send(res, 400, { error: "Invalid key" });
  }
  if (typeof state !== "string" || !VALID_STATES.has(state)) {
    return send(res, 400, { error: "Invalid state" });
  }
  if (!(key in data.states) && Object.keys(data.states).length >= MAX_KEYS) {
    return send(res, 400, { error: "Too many entries" });
  }
  data.states[key] = state;
  persist();
  return send(res, 200, data);
}

/* ---------- static files ---------- */
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};

function serveStatic(req, res, pathname) {
  if (req.method !== "GET" && req.method !== "HEAD") return send(res, 405, "Method Not Allowed");
  let rel;
  try {
    rel = decodeURIComponent(pathname);
  } catch {
    return send(res, 400, "Bad request");
  }
  if (rel.includes("\0")) return send(res, 400, "Bad request");
  if (rel.endsWith("/")) rel += "index.html";
  const file = path.resolve(PUBLIC_DIR, "." + rel);
  // block path traversal: the resolved file must stay inside public/
  if (file !== PUBLIC_DIR && !file.startsWith(PUBLIC_DIR + path.sep)) {
    return send(res, 403, "Forbidden");
  }
  fs.readFile(file, (err, buf) => {
    if (err) return send(res, 404, "Not found");
    const type = MIME[path.extname(file).toLowerCase()] || "application/octet-stream";
    res.writeHead(200, {
      ...SECURITY_HEADERS,
      "Content-Type": type,
      "Cache-Control": "no-cache",
    });
    res.end(req.method === "HEAD" ? undefined : buf);
  });
}

/* ---------- server ---------- */
const server = http.createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, "http://localhost");
    if (pathname.startsWith("/api/")) return await handleApi(req, res, pathname);
    return serveStatic(req, res, pathname);
  } catch (e) {
    const status = e.status || 500;
    if (status === 500) console.error(e);
    if (!res.headersSent) {
      send(res, status, { error: status === 500 ? "Server error" : e.message },
        status === 413 ? { Connection: "close" } : undefined);
    }
  }
});

server.listen(PORT, () => {
  console.log("Portfolio running at http://localhost:" + PORT);
  console.log("Progress file: " + DATA_FILE);
});
