# Spotlight · playground

Where every idea is tried first. It keeps everything: the ⌘K control panel (roles, sample data, layouts,
flows), the Original version, sample launches, a made-up Linear, and every alternative layout. Nothing here
ships as is; the chosen designs move to `../production` through a reviewed change.

- Build: `node build.mjs` → `dist/spotlight.html` (opens empty). `SPOTLIGHT_SAMPLE=1 node build.mjs ../test.html` builds the copy tests use.
- Tests: `node tests/<name>.mjs <built html> <screenshots dir>` (Playwright via ~/Emergent-Dc's install).
- Design check runs on every build (`checks/ds-check.mjs`).
- Published as the Spotlight playground artifact: https://claude.ai/code/artifact/ab1496f4-7f06-4f8c-9bad-4c288030bd94
- `history/` holds the earlier versions of files kept while designs changed.
