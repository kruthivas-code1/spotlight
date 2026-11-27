// Rebuilds the home's touchpoints from ~/Emergent-Dc's current code into playground/vendor/emergent-kit.js.
//   node kit/pull.mjs        (from ~/Spotlight)      EMERGENT_DC=/path/to/Emergent-Dc to point elsewhere
import { spawnSync } from "node:child_process";
import { rmSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const KIT = path.dirname(fileURLToPath(import.meta.url));
const HOME = process.env.EMERGENT_DC || path.join(process.env.HOME, "Emergent-Dc");
const r = spawnSync(path.join(HOME, "node_modules/.bin/vite"), ["build", "--config", path.join(KIT, "vite.config.mjs")], { cwd: HOME, stdio: "inherit", env: process.env });
if (r.status !== 0) process.exit(r.status || 1);
const out = path.join(KIT, "..", "playground", "vendor");
rmSync(path.join(out, "style.css"), { force: true });
console.log(`emergent-kit.js  ${(statSync(path.join(out, "emergent-kit.js")).size / 1024).toFixed(0)} KB, from ${HOME}`);
