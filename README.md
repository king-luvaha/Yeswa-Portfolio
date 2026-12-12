# Portfolio

Static site in `public/`, plus a tiny Node server in `server/` that you run **on your own machine** to tick off progress.

```
public/            what gets deployed (index.html, css/, js/)
server/server.js   local editor server (no dependencies)
data/              saved progress overrides, created on first edit, git-ignored
```

## Update your progress

1. Start the editor:
   ```
   npm start
   ```
   (or `node server/server.js`). It prints `http://localhost:3002`.
2. Open that address and press **allow edit** in the sidebar. Click a topic or milestone to cycle `[ ]` → `[>]` → `[x]`. Changes are saved to `data/progress.json`.
3. Press **export to data.js** on the Projects or Learning page. Copy or download the result and replace `public/js/data.js` with it. Only the `s:` values change; your comments and formatting stay.
4. Press **reset** to clear the saved overrides (they now match `data.js`), then commit and push. Your static host deploys `public/`.

The deployed site has no API, so the page falls back to `data.js`, stays read-only, and hides the edit button.

## Things to know

- **Local mode has no login.** It is safe because the server only listens on `127.0.0.1` and rejects requests that don't come from `localhost`. It refuses to start if you set `HOST` to anything else without also setting `ADMIN_TOKEN`.
- **Saved progress is keyed by `id`, not by text.** Every item in `data.js` has an `id: "slug"` and every topic or milestone has a numeric `id`, so you can rename things or fix typos freely. Two rules: never change or reuse an id once progress is saved under it, and give a new topic a new number even if you insert it in the middle. The browser console warns about missing or duplicate ids.
- **Progress saved before ids existed** (keyed by name and text) is still read. It disappears for good the first time you press **reset**.
- **Port:** defaults to 3002. Use `PORT=4000 npm start` to change it.

## If you ever host the server itself

Set `ADMIN_TOKEN` (16+ random characters) to switch to token mode: editing then needs the token, and the server listens on all interfaces. Also:

- serve it over HTTPS (the token is sent as a Bearer header),
- point `DATA_FILE` at a persistent disk,
- set `TRUST_PROXY=1` only when it sits behind a reverse proxy.