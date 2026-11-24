# Spotlight

Emergent's launch planning tool: every launch gets a size from the playbook, the size decides which touchpoints
each team makes and when, each touchpoint becomes a request in Linear, and results come back after launch.

Owner: Kruthivas (design). Engineering partner: to be named.

## Two folders

| Folder | What it is | Who sees it |
|---|---|---|
| `playground/` | Every idea and alternative, switchable in ⌘K (layouts, roles, sample data). Where design happens. | Design and reviewers |
| `production/` | The chosen design only: no ⌘K, no sample launches, real data. What people use. | The team |

Design in the playground first. Bring a chosen change to production in its own pull request, reviewed and tested.
Nothing goes to production straight from the playground.

## Build

Plain JavaScript, no install needed for the build. Each folder builds to one self-contained HTML file.

```bash
node playground/build.mjs                                        # playground/dist/spotlight.html, no data
SPOTLIGHT_SAMPLE=1 node playground/build.mjs playground/dist/test.html   # with sample launches (open with ?sample)
node production/build.mjs                                        # production/dist/spotlight.html
```

Every build runs the design-system check (`checks/ds-check.mjs`): Emergent's type scale, the 4px grid, the
allowed radii and colour tokens only. `SPOTLIGHT_STRICT=1` makes a finding stop the build.

## Tests

Browser tests live in each folder's `tests/` and run with Playwright and Chrome, for example
`node playground/tests/rail.mjs "$PWD/playground/dist/test.html" /tmp`. They still point at a local Playwright
install and local paths; making them run anywhere (and in CI) is on the engineering list below.

## Where it runs today

- **claude.ai artifact** (the team version, with shared data and sign-in through claude.ai):
  https://claude.ai/artifact/N8HzWbUYhgJNbXDMEdYBXh
- **Cloudflare Pages** (once set up): every pull request gets a preview link and a merge to `main` updates the
  site. See `.github/workflows/deploy.yml`. Off claude.ai there is no shared store yet, so each browser keeps its
  own data until the backend below exists.

## Not production-ready yet (engineering)

- A small backend: a database for launches, the playbook and settings, with backups. All saving goes through one
  file, `*/src/screens/v1sync.js`, so it's the one place to swap.
- Google sign-in for emergent.sh accounts, with roles Admin, Editor and Viewer.
- Linear (create a request per touchpoint), MoEngage and PostHog (read results), with keys kept on the server.
- Tests that run in CI.
