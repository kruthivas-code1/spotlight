# Spotlight · production

The tool people use. Only the chosen designs, no playground controls:

- No ⌘K control panel, no Original version, no sample launches, no made-up Linear, no alternative layouts.
- One layout per screen, pinned in `src/screens/v1zzzz-prod.js` (`CHOSEN`).
- Roles come from the signed-in account (owner = Admin, can edit = Editor, everyone else = Viewer).
- Real date and real data only. Tests use a separate test build.

## Build and test
- `node build.mjs` → `dist/spotlight.html` (what ships)
- `SPOTLIGHT_TEST=1 node build.mjs dist/test.html` → the copy tests use (sample launches, `?today=`, a role set by the test)
- `node tests/prod.mjs dist/spotlight.html dist/test.html <screenshots dir>`

- `node tests/upgrade.mjs <abs old spotlight.html> <abs new spotlight.html> <dir>`: before publishing, proves what the build in use saved reads the same in the new one, per role

- `node tests/linear.mjs <abs spotlight.html> <dir>`: every sentence about Linear, as each role and with Linear absent, unlinked, linked and failing, is backed by the code. Production shows no made-up Linear; the playground keeps its own to design with, so a sync must not bring it back

- `node tests/golive.mjs <abs spotlight.html> <dir> [abs older spotlight.html]`: what the team sets is saved for everyone, an account
  that can't save never looks like it did, a new touchpoint isn't started, and no page promises what nothing does

## What is shared, and where it's kept
- `spotlight/board` and `launches/<id>`: launches and their plans, the playbook's touchpoints, priorities, the Linear map
- `spotlight/team` (since v11): message limits, launch day rules, calendar events, launch targets, the list of people. A document of
  its own, so a v10 tab can't drop it. Only what differs from the defaults is kept
- On the device only: your name, team, theme and an unfinished New launch
- Not on any page, though the code is here: linking MoEngage campaigns (`V1.campCard`), the retro, Claude's draft of all the words

## How changes get here
New ideas are designed in `../playground` first. Once chosen, only those changes are brought here, reviewed,
and tested. Nothing goes live from the playground directly.

## Not production-ready yet (engineering)
- Data is kept by the page's host (the artifact's shared database), not our own backend. A Postgres backend with
  add-only migrations and backups comes next, before real use.
- Sign-in is the host's (claude.ai) for now; Google sign-in for emergent.sh comes with hosting.
- Linear and MoEngage run through Claude connectors and have not been tested against real accounts.
- Some older screen files are still loaded because the V1 screens reuse helpers from them; they're unreachable
  and go when the app is rebuilt in the team's stack.
