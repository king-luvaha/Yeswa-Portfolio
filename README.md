# Portfolio

Terminal-style portfolio with a tiny, dependency-free Node backend. The backend lets
you tick off topics and milestones on the live site so every visitor sees your real progress.

## Run locally

```bash
ADMIN_TOKEN=pick-a-long-random-secret npm start
# open http://localhost:3000
```

Requires Node 18+. There is nothing to `npm install`.

Click **owner login** in the sidebar and enter your token. Checkboxes unlock, and each click
cycles `[ ]` → `[>]` → `[x]`, recomputes the progress bars and saves for everyone.
Visitors see the same page read-only.

## Layout

```
public/            what the browser loads
  index.html
  css/style.css
  js/data.js       your content and the DEFAULT progress
  js/main.js
  js/snake.js
server/server.js   static files + progress API
data/progress.json created at runtime (overrides on top of data.js; git-ignored)
```

`data.js` stays the source of truth for content and the starting state. The server only stores
the checkbox changes made through owner mode. The **reset** button (owner only) deletes them and
falls back to `data.js`. If you rename a topic in `data.js`, its old saved state is simply ignored.

## Keeping data.js as your real progress

`data.js` is the record; owner mode is a fast way to update it. The workflow:

1. Log in as owner and tick topics or milestones on the live site (everyone sees it immediately).
2. Click **export to data.js**. The dialog shows how many topics differ from `data.js` and gives you
   the full updated file to **Copy** or **Download**. Only the `s:` values change; your comments and
   formatting are kept exactly as written.
3. Replace `public/js/data.js` with it and deploy.
4. Click **reset** to clear the saved changes. Do this *after* deploying, otherwise visitors briefly
   see the old values.

The server never edits `data.js` itself.

## Configuration (environment variables)

| Variable      | Purpose                                                              |
| ------------- | -------------------------------------------------------------------- |
| `ADMIN_TOKEN` | Secret that unlocks editing. Set it; otherwise a temporary one is printed at start. |
| `PORT`        | Default `3000`.                                                      |
| `DATA_FILE`   | Where progress is stored. Point it at a persistent disk in production. |
| `TRUST_PROXY` | Set to `1` behind a reverse proxy so rate limiting sees the real client IP. |

## Deploying

Use any host that runs a long-lived Node process **and** gives you a persistent disk or volume
(Render, Railway, Fly.io, a small VPS). Set `ADMIN_TOKEN`, point `DATA_FILE` at the volume, and
serve it over HTTPS: the token is sent as a bearer header, so plain HTTP would expose it.
Static-only hosts (GitHub Pages, Netlify without functions) can still show the site, but it falls
back to the defaults in `data.js` as read-only.

## API

| Method   | Path            | Auth  | Body                    | Result                      |
| -------- | --------------- | ----- | ----------------------- | --------------------------- |
| `GET`    | `/api/progress` | none  |                         | `{ states, updatedAt }`     |
| `GET`    | `/api/auth`     | owner |                         | `204` if the token is valid |
| `PUT`    | `/api/progress` | owner | `{ "key", "state" }`    | updated `{ states, ... }`   |
| `DELETE` | `/api/progress` | owner |                         | cleared state               |

`state` is `""`, `"doing"` or `"done"`. Keys look like `learning/Java/Collections and generics`.

## Security notes

- Token compared in constant time; 10 failed attempts per minute per IP are locked out.
- Writes validated (key length, allowed states, body size, max entries) and saved atomically.
- Static files are confined to `public/`; the server sets a strict Content-Security-Policy.
  Keep styles in the stylesheet, since inline `style=""` attributes in the HTML are blocked.
- The token is kept in `sessionStorage` (cleared when the tab closes).
- Rotate the token by changing `ADMIN_TOKEN` and restarting.
