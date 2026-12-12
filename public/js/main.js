(function () {
  "use strict";

  var D = window.PORTFOLIO;
  if (!D) {
    console.error("data.js did not load: window.PORTFOLIO is missing.");
    return;
  }
  var root = document.documentElement;
  var $ = function (id) {
    return document.getElementById(id);
  };

  /* ---------- tiny DOM helpers (textContent only, so data can't inject HTML) ---------- */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function add(parent) {
    for (var i = 1; i < arguments.length; i++) {
      if (arguments[i]) parent.appendChild(arguments[i]);
    }
    return parent;
  }
  function clamp(n) {
    return Math.max(0, Math.min(100, Number(n) || 0));
  }
  function pill(text, kind) {
    return el("span", "pill" + (kind ? " " + kind : ""), text);
  }
  function link(label, url, cls) {
    var a = el("a", cls, label);
    a.setAttribute("href", url || "#");
    if (/^https?:/i.test(url || "")) {
      a.setAttribute("target", "_blank");
      a.setAttribute("rel", "noopener noreferrer");
    }
    return a;
  }
  function fill(id, nodes) {
    var host = $(id);
    host.textContent = "";
    nodes.forEach(function (n) {
      host.appendChild(n);
    });
    return host;
  }

  /* ---------- progress model ---------- */
  // Checklist entries live in `topics` (learning) or `milestones` (projects).
  var NEXT_STATE = { "": "doing", doing: "done", done: "" };
  var STATE_LABEL = { "": "not started", doing: "in progress", done: "done" };

  function itemsOf(item) {
    return item.topics || item.milestones || [];
  }
  function calc(item) {
    var list = itemsOf(item);
    if (!list.length) return { pct: clamp(item.progress), done: null, total: null };
    var done = list.filter(function (t) {
      return t.s === "done";
    }).length;
    return { pct: Math.round((done / list.length) * 100), done: done, total: list.length };
  }
  function nextUp(item) {
    var list = itemsOf(item);
    if (!list.length) return item.next || "";
    var pick =
      list.filter(function (t) {
        return t.s === "doing";
      })[0] ||
      list.filter(function (t) {
        return t.s !== "done";
      })[0];
    return pick ? pick.t : "all milestones done";
  }

  /* ---------- shared progress (server) ---------- */
  // data.js holds the defaults. The server stores overrides as { "kind/item/topic": state }.
  // Two server modes (the server reports which one in GET api/progress):
  //   local: running on your own machine, no login, "allow edit" just unlocks the checkboxes
  //   token: public server, editing needs the secret token
  var TOKEN_KEY = "portfolio-owner-token";
  var ORIGINAL = JSON.parse(JSON.stringify({ projects: D.projects, learning: D.learning }));
  var editing = false;
  var serverUp = true;
  var localMode = false;
  var token = null;
  try {
    token = sessionStorage.getItem(TOKEN_KEY);
  } catch (e) {}

  // Saved progress is keyed by the stable `id`s in data.js, never by display text, so renaming an
  // item or fixing a typo in a topic can't orphan its saved state. An entry with no id falls back to
  // its text (and logs a warning), which brings back the rename problem for that entry only.
  function itemId(item) {
    return item.id != null ? String(item.id) : item.name;
  }
  function topicId(t) {
    return t.id != null ? String(t.id) : t.t;
  }
  function entryKey(kind, item, t) {
    return kind + "/" + itemId(item) + "/" + topicId(t);
  }
  // The pre-id key format (item name + topic text). Still read, so progress saved before ids
  // existed shows up; it disappears for good the first time you press reset.
  function legacyKey(kind, item, t) {
    return kind + "/" + item.name + "/" + t.t;
  }
  function checkIds() {
    ["projects", "learning"].forEach(function (kind) {
      var items = {};
      D[kind].forEach(function (item) {
        if (item.id == null) console.warn("data.js: " + kind + " item \"" + item.name + "\" has no id");
        if (items[itemId(item)]) console.warn("data.js: duplicate " + kind + " id \"" + itemId(item) + "\"");
        items[itemId(item)] = true;
        var seen = {};
        itemsOf(item).forEach(function (t) {
          if (t.id == null) console.warn("data.js: \"" + t.t + "\" in \"" + item.name + "\" has no id");
          if (seen[topicId(t)]) {
            console.warn("data.js: duplicate id \"" + topicId(t) + "\" in \"" + item.name + "\"");
          }
          seen[topicId(t)] = true;
        });
      });
    });
  }
  function applyStates(states) {
    D.projects = JSON.parse(JSON.stringify(ORIGINAL.projects));
    D.learning = JSON.parse(JSON.stringify(ORIGINAL.learning));
    ["projects", "learning"].forEach(function (kind) {
      D[kind].forEach(function (item) {
        itemsOf(item).forEach(function (t) {
          var v = states && states[entryKey(kind, item, t)];
          if (v === undefined) v = states && states[legacyKey(kind, item, t)];
          if (v === "" || v === "doing" || v === "done") t.s = v;
        });
      });
    });
  }

  // fetch wrapper: 4s timeout, bearer token when logged in, never throws on HTTP errors
  function request(method, url, body) {
    var ctl = new AbortController();
    var timer = setTimeout(function () {
      ctl.abort();
    }, 4000);
    var headers = {};
    if (token) headers["Authorization"] = "Bearer " + token;
    if (body) headers["Content-Type"] = "application/json";
    return fetch(url, {
      method: method,
      headers: headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: ctl.signal,
    })
      .then(function (r) {
        if (r.status === 204) return { status: 204, json: null };
        return r.json().then(
          function (j) {
            return { status: r.status, json: j };
          },
          function () {
            return { status: r.status, json: null };
          }
        );
      })
      .finally(function () {
        clearTimeout(timer);
      });
  }

  function updateHint(msg) {
    var text =
      msg ||
      (editing
        ? "click a checkbox to cycle [ ] → [>] → [x] · " +
          (localMode ? "saved on this machine" : "saved for everyone") +
          " · use export to copy it into data.js"
        : "read-only · progress is updated by the site owner");
    document.querySelectorAll(".tools-hint").forEach(function (n) {
      n.textContent = text;
    });
  }
  function setEditing(on) {
    editing = on;
    document.body.classList.toggle("editing", on);
    $("owner").textContent = on ? "lock" : localMode ? "allow edit" : "owner login";
    document.querySelectorAll("button.topic").forEach(function (b) {
      b.disabled = !on;
    });
    document.querySelectorAll(".reset-progress, .export-progress").forEach(function (b) {
      b.hidden = !on;
    });
    updateHint();
  }
  function lock() {
    token = null;
    try {
      sessionStorage.removeItem(TOKEN_KEY);
    } catch (e) {}
    setEditing(false);
  }

  /* ---------- live-updating pieces ---------- */
  // Elements that show an item's progress carry data-pk="kind:index" and a data-role.
  function tag(node, pk, role) {
    node.setAttribute("data-pk", pk);
    node.setAttribute("data-role", role);
    return node;
  }
  function bar(pk, c) {
    var b = el("div", "bar");
    var i = tag(document.createElement("i"), pk, "fill");
    i.style.width = c.pct + "%";
    return add(b, i);
  }
  function learnMetaText(c) {
    return c.pct + "%" + (c.total ? " · " + c.done + " of " + c.total + " topics" : "");
  }

  function refresh(kind, idx) {
    var item = D[kind][idx];
    var c = calc(item);
    var pk = kind + ":" + idx;
    document.querySelectorAll('[data-pk="' + pk + '"]').forEach(function (n) {
      var role = n.getAttribute("data-role");
      if (role === "fill") n.style.width = c.pct + "%";
      else if (role === "pct") n.textContent = c.pct + "%";
      else if (role === "projmeta") n.textContent = c.pct + "% complete";
      else if (role === "learnmeta") n.textContent = learnMetaText(c);
      else if (role === "next") n.textContent = " " + nextUp(item);
    });
  }

  /* ---------- builders ---------- */
  function checklist(kind, idx, item) {
    var ul = el("ul", "check");
    itemsOf(item).forEach(function (t, ti) {
      var li = el("li", t.s || "");
      var b = el("button", "topic", t.t);
      b.type = "button";
      b.disabled = !editing;
      b.setAttribute("data-kind", kind);
      b.setAttribute("data-item", idx);
      b.setAttribute("data-topic", ti);
      b.setAttribute("aria-label", t.t + ": " + STATE_LABEL[t.s || ""] + ". Click to change.");
      add(ul, add(li, b));
    });
    return ul;
  }

  function projectCard(p, idx, opts) {
    var pk = "projects:" + idx;
    var c = calc(p);
    var card = el("article", "card");
    add(card, add(el("div", "row"), el("h4", "", p.name), pill(p.status, p.kind)));
    add(card, el("p", "", p.pitch));
    add(card, bar(pk, c));
    add(
      card,
      add(
        el("div", "meta"),
        tag(el("span", "", c.pct + "% complete"), pk, "projmeta"),
        el("span", "", p.updated)
      )
    );
    var tags = el("div", "tags");
    (p.tags || []).forEach(function (t) {
      add(tags, el("span", "", t));
    });
    add(card, tags);
    var nx = nextUp(p);
    if (nx) {
      add(
        card,
        add(el("div", "next"), el("b", "", "Next:"), tag(el("span", "", " " + nx), pk, "next"))
      );
    }
    if (opts && opts.checklist && itemsOf(p).length) add(card, checklist("projects", idx, p));
    return card;
  }

  function learningCard(l, idx) {
    var pk = "learning:" + idx;
    var c = calc(l);
    var card = el("article", "card");
    add(card, add(el("div", "row"), el("h4", "", l.name), pill(l.status, l.kind)));
    add(card, el("p", "", l.desc));
    add(card, bar(pk, c));
    add(
      card,
      add(
        el("div", "meta"),
        tag(el("span", "", learnMetaText(c)), pk, "learnmeta"),
        el("span", "", l.cadence)
      )
    );
    if (itemsOf(l).length) add(card, checklist("learning", idx, l));
    return card;
  }

  /* ---------- render ---------- */
  function renderStatic() {
    var P = D.profile;

    document.title = P.name + " | Developer Portfolio";
    $("logo-handle").textContent = P.handle;
    $("status-text").textContent = P.status;
    $("tagline").textContent = P.tagline;
    $("copyright").textContent = "© " + new Date().getFullYear() + " " + P.name;
    $("name").textContent = P.name;

    fill(
      "side-links",
      P.links
        .filter(function (l) {
          return l.side;
        })
        .map(function (l) {
          return link(l.label + " ↗", l.url);
        })
    );
    fill(
      "contact-links",
      P.links.map(function (l) {
        return link(l.label + " ↗", l.url);
      })
    );
    $("mail-line").textContent = "$ mail " + P.email;

    function stat(label, value) {
      return add(el("div"), el("small", "", label), el("strong", "", String(value)));
    }
    fill("stats", [
      stat("In progress", D.projects.length),
      stat("Learning", D.learning.length),
      stat("Years building", P.yearsBuilding),
    ]);

    fill(
      "now-log",
      D.now.map(function (n) {
        return add(el("li"), el("b", "", n.title), document.createTextNode(n.text));
      })
    );

    var A = D.about;
    fill(
      "about-intro",
      A.intro.map(function (text, i) {
        var p = el("p");
        if (i === 0)
          add(p, el("strong", "", "Hi, I’m " + P.name + "."), document.createTextNode(" "));
        add(p, document.createTextNode(text));
        return p;
      })
    );
    fill(
      "stack",
      A.stack.map(function (s) {
        return el("span", "", s);
      })
    );
    fill(
      "experience",
      A.experience.map(function (e) {
        return add(
          el("li"),
          el("b", "", e.role),
          document.createTextNode(e.period + " · " + e.summary)
        );
      })
    );
  }

  // Everything that depends on progress state.
  function renderProgress() {
    var featured = [];
    D.projects.forEach(function (p, i) {
      if (p.featured) featured.push(projectCard(p, i, { checklist: false }));
    });
    $("home-featured").hidden = featured.length === 0;
    fill("featured-list", featured);

    fill(
      "home-learning",
      D.learning.map(function (l, i) {
        var pk = "learning:" + i;
        var c = calc(l);
        var a = link("", "#learning", "lrow");
        return add(
          a,
          add(
            el("div", "lrow-top"),
            el("span", "", l.name),
            tag(el("span", "", c.pct + "%"), pk, "pct")
          ),
          bar(pk, c)
        );
      })
    );

    fill(
      "projects-list",
      D.projects.map(function (p, i) {
        return projectCard(p, i, { checklist: true });
      })
    );
    fill("learning-list", D.learning.map(learningCard));
  }

  /* ---------- interactions ---------- */
  function setTopic(btn, item, t, state) {
    t.s = state;
    btn.parentNode.className = state;
    btn.setAttribute("aria-label", t.t + ": " + STATE_LABEL[state] + ". Click to change.");
  }

  function toggle(btn) {
    if (!editing) return;
    var kind = btn.getAttribute("data-kind");
    var idx = Number(btn.getAttribute("data-item"));
    var item = D[kind][idx];
    var t = itemsOf(item)[Number(btn.getAttribute("data-topic"))];
    var prev = t.s || "";
    var next = NEXT_STATE[prev];

    // optimistic update, then confirm with the server (revert if it fails)
    setTopic(btn, item, t, next);
    refresh(kind, idx);
    request("PUT", "api/progress", { key: entryKey(kind, item, t), state: next })
      .then(function (r) {
        if (r.status === 200) return updateHint();
        throw r;
      })
      .catch(function (r) {
        setTopic(btn, item, t, prev);
        refresh(kind, idx);
        if (r && r.status === 401) {
          lock();
          updateHint("Session expired. Log in again.");
        } else {
          updateHint("Couldn’t save. Check your connection and try again.");
        }
      });
  }

  function resetProgress() {
    if (!editing) return;
    if (
      !confirm(
        localMode
          ? "Reset all saved progress to the defaults in data.js?"
          : "Reset all progress to the defaults in data.js? This changes the live site for everyone."
      )
    )
      return;
    request("DELETE", "api/progress")
      .then(function (r) {
        if (r.status !== 200) throw r;
        applyStates({});
        renderProgress();
        updateHint();
      })
      .catch(function (r) {
        if (r && r.status === 401) {
          lock();
          updateHint("Session expired. Log in again.");
        } else {
          updateHint("Couldn’t reset. Try again.");
        }
      });
  }

  document.addEventListener("click", function (e) {
    if (!e.target.closest) return;
    var btn = e.target.closest("button.topic");
    if (btn) return toggle(btn);
    if (e.target.closest(".reset-progress")) resetProgress();
  });

  /* ---------- owner login ---------- */
  function initOwner() {
    var dlg = $("login");
    var form = $("login-form");
    var input = $("token");
    var msg = $("login-msg");

    $("owner").addEventListener("click", function () {
      if (editing) return lock();
      if (localMode) return setEditing(true); // no login on your own machine
      msg.textContent = "";
      input.value = "";
      dlg.showModal();
      input.focus();
    });
    $("login-cancel").addEventListener("click", function () {
      dlg.close();
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var t = input.value.trim();
      if (!t) return;
      msg.textContent = "Checking…";
      token = t;
      request("GET", "api/auth")
        .then(function (r) {
          if (r.status === 204) {
            try {
              sessionStorage.setItem(TOKEN_KEY, t);
            } catch (e2) {}
            input.value = "";
            dlg.close();
            setEditing(true);
          } else {
            token = null;
            msg.textContent = r.status === 429 ? "Too many attempts. Wait a minute." : "Wrong token.";
          }
        })
        .catch(function () {
          token = null;
          msg.textContent = "Can’t reach the server.";
        });
    });
  }

  /* ---------- export to data.js ---------- */
  // Rebuilds data.js from its own source text, changing only the `s:` values, so your
  // comments and formatting stay exactly as you wrote them.
  function countChanges() {
    var n = 0;
    ["projects", "learning"].forEach(function (kind) {
      D[kind].forEach(function (item, i) {
        itemsOf(item).forEach(function (t, ti) {
          var o = itemsOf(ORIGINAL[kind][i])[ti];
          if (o && (o.s || "") !== (t.s || "")) n++;
        });
      });
    });
    return n;
  }

  // Walks one section of data.js. An item is found by its quoted `id: "..."` (or, for an item with no id,
  // its `name:`); any `{ ... }` object holding an `s:` is a checklist entry, found by its own `id:` (or, with
  // no id, its `t:` text). Only the entry's `s:` value is rewritten, so comments and formatting stay put.
  var ITEM_OR_OBJECT = /\bid:\s*("(?:[^"\\]|\\.)*")|\bname:\s*("(?:[^"\\]|\\.)*")|\{[^{}]*\}/g;
  var ENTRY_ID = /\bid:\s*(?:("(?:[^"\\]|\\.)*")|(\d+))/;
  var T_FIELD = /\bt:\s*("(?:[^"\\]|\\.)*")/;
  var S_FIELD = /(\bs:\s*)"[^"]*"/;

  function patchRange(text, kind, placed) {
    var item = null;
    return text.replace(ITEM_OR_OBJECT, function (m, idLit, nameLit) {
      if (idLit) {
        var iid = JSON.parse(idLit);
        item =
          D[kind].filter(function (x) {
            return itemId(x) === iid;
          })[0] || null;
        return m;
      }
      if (nameLit) {
        var nm = JSON.parse(nameLit);
        var byName = D[kind].filter(function (x) {
          return x.id == null && x.name === nm;
        })[0];
        if (byName) item = byName;
        return m;
      }
      if (!item || !S_FIELD.test(m)) return m;
      var part = null;
      var im = ENTRY_ID.exec(m);
      if (im) part = im[1] ? JSON.parse(im[1]) : im[2];
      else {
        var tm = T_FIELD.exec(m);
        if (!tm) return m;
        part = JSON.parse(tm[1]);
      }
      var entry = itemsOf(item).filter(function (e) {
        return topicId(e) === part;
      })[0];
      if (!entry) return m;
      placed[entryKey(kind, item, entry)] = true;
      return m.replace(S_FIELD, function (_, lead) {
        return lead + '"' + (entry.s || "") + '"';
      });
    });
  }

  // Returns the new file text, plus how many changed topics could not be located in data.js.
  function buildDataJs(src) {
    var iP = src.indexOf("projects: [");
    var iL = src.indexOf("learning: [");
    var iA = src.indexOf("about: {");
    if (iP < 0 || iL < iP || iA < iL) {
      throw new Error("data.js doesn’t have the expected projects / learning / about sections");
    }
    var placed = {};
    var text =
      src.slice(0, iP) +
      patchRange(src.slice(iP, iL), "projects", placed) +
      patchRange(src.slice(iL, iA), "learning", placed) +
      src.slice(iA);

    var missing = 0;
    ["projects", "learning"].forEach(function (kind) {
      D[kind].forEach(function (item, i) {
        itemsOf(item).forEach(function (t, ti) {
          var o = itemsOf(ORIGINAL[kind][i])[ti];
          if (o && (o.s || "") !== (t.s || "") && !placed[entryKey(kind, item, t)]) missing++;
        });
      });
    });
    return { text: text, missing: missing };
  }

  function initExport() {
    var dlg = $("export");
    var area = $("export-text");
    var msg = $("export-msg");
    var copyBtn = $("export-copy");
    var dlBtn = $("export-download");

    function ready(on) {
      copyBtn.disabled = !on;
      dlBtn.disabled = !on;
    }

    function openExport() {
      area.value = "";
      ready(false);
      msg.textContent = "Building…";
      dlg.showModal();
      fetch("js/data.js", { cache: "no-store" })
        .then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
          return r.text();
        })
        .then(function (src) {
          var built = buildDataJs(src);
          area.value = built.text;
          ready(true);
          var n = countChanges();
          if (!n) {
            msg.textContent = "No differences: data.js already matches the site.";
          } else if (built.missing) {
            msg.textContent =
              "Heads up: " + built.missing + " of " + n + " changes could not be placed in data.js " +
              "(the item or topic text wasn’t found there), so those lines are unchanged below.";
          } else {
            msg.textContent =
              n + " topic" + (n === 1 ? "" : "s") + " updated in the text below. Replace public/js/data.js " +
              "with it, deploy, then press reset to clear the saved changes.";
          }
        })
        .catch(function (err) {
          msg.textContent = "Couldn’t build the export: " + err.message;
        });
    }

    document.querySelectorAll(".export-progress").forEach(function (b) {
      b.addEventListener("click", openExport);
    });
    $("export-close").addEventListener("click", function () {
      dlg.close();
    });
    copyBtn.addEventListener("click", function () {
      function done(t) {
        copyBtn.textContent = t;
        setTimeout(function () {
          copyBtn.textContent = "Copy";
        }, 1500);
      }
      try {
        navigator.clipboard.writeText(area.value).then(
          function () {
            done("Copied");
          },
          function () {
            area.select();
            done("Press Ctrl+C");
          }
        );
      } catch (e) {
        area.select();
        done("Press Ctrl+C");
      }
    });
    dlBtn.addEventListener("click", function () {
      var url = URL.createObjectURL(new Blob([area.value], { type: "text/javascript" }));
      var a = document.createElement("a");
      a.href = url;
      a.download = "data.js";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 1000);
    });
  }

  /* ---------- hash routing ---------- */
  var views = ["home", "projects", "learning", "about", "contact"];
  function show() {
    var h = (location.hash || "").slice(1);
    if (views.indexOf(h) < 0) h = "home";
    views.forEach(function (v) {
      $("v-" + v).classList.toggle("on", v === h);
    });
    document.querySelectorAll("#nav a").forEach(function (a) {
      a.classList.toggle("on", a.dataset.v === h);
    });
    window.scrollTo(0, 0);
  }

  /* ---------- theme toggle ---------- */
  function initTheme() {
    $("theme").addEventListener("click", function () {
      var cur = root.getAttribute("data-theme");
      if (!cur) cur = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
      root.setAttribute("data-theme", cur === "dark" ? "light" : "dark");
    });
  }

  /* ---------- copy email ---------- */
  function initCopy() {
    var cb = $("copy");
    cb.addEventListener("click", function () {
      try {
        navigator.clipboard.writeText(D.profile.email).then(function () {
          cb.textContent = "Copied";
        });
      } catch (e) {
        cb.textContent = "Select it";
      }
      setTimeout(function () {
        cb.textContent = "Copy";
      }, 1500);
    });
  }

  /* ---------- draggable letters in the name ---------- */
  // function initDraggableName() {
  //   var h = $("name");
  //   var txt = h.textContent;
  //   h.setAttribute("aria-label", txt);
  //   h.textContent = "";
  //   txt.split("").forEach(function (ch) {
  //     var s = el("span", "l", ch === " " ? "\u00a0" : ch);
  //     s.setAttribute("aria-hidden", "true");
  //     var x = 0, y = 0, sx, sy, ox, oy, on = false;
  //     h.appendChild(s);
  //     s.addEventListener("pointerdown", function (e) {
  //       on = true;
  //       sx = e.clientX;
  //       sy = e.clientY;
  //       ox = x;
  //       oy = y;
  //       s.classList.add("drag");
  //       s.setPointerCapture(e.pointerId);
  //     });
  //     s.addEventListener("pointermove", function (e) {
  //       if (!on) return;
  //       x = ox + e.clientX - sx;
  //       y = oy + e.clientY - sy;
  //       s.style.transform = "translate(" + x + "px," + y + "px)";
  //     });
  //     function end() {
  //       on = false;
  //       s.classList.remove("drag");
  //     }
  //     s.addEventListener("pointerup", end);
  //     s.addEventListener("pointercancel", end);
  //   });
  // }

  /* ---------- boot ---------- */
  checkIds();
  renderStatic();
  window.addEventListener("hashchange", show);
  show();
  initTheme();
  initCopy();
  //initDraggableName();
  initOwner();
  initExport();

  // Load the shared progress first so visitors never see stale defaults flash by.
  request("GET", "api/progress")
    .then(function (r) {
      if (r.status === 200 && r.json) {
        localMode = r.json.local === true;
        applyStates(r.json.states);
      } else serverUp = false;
    })
    .catch(function () {
      serverUp = false; // e.g. opened from disk or hosted statically: fall back to data.js, read-only
    })
    .then(function () {
      renderProgress();
      $("owner").hidden = !serverUp;
      setEditing(false); // sets the button label for this mode and the read-only hint
      if (serverUp && !localMode && token) {
        // resume an owner session from earlier in this browser tab
        request("GET", "api/auth")
          .then(function (r) {
            if (r.status === 204) setEditing(true);
            else lock();
          })
          .catch(function () {});
      }
    });
})();