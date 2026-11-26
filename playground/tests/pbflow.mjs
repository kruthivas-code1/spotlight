// The playbook as steps (⌘K › Playbook › Layout › Steps): walks every step, opens a drawer, checks the URL for rules and limits.
//   node tests/pbflow.mjs <abs dist file> <outdir> [width] [dark]
import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out, w = "1440", dark = ""] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); const p = await b.newPage({ viewport: { width: +w, height: +w < 500 ? 844 : 900 } });
const errs = []; p.on("pageerror", (e) => errs.push(e.message));
await p.goto(`file://${file}?sample&today=2026-11-12#/launches`); await p.evaluate((dark) => { store.set("onboarded", true); store.set("pbLook", "flow"); if (dark) store.set("theme", "dark"); }, dark);
await p.goto(`file://${file}?sample&today=2026-11-12#/playbook`); await p.reload(); await p.waitForTimeout(400);
const tag = `${w}${dark ? "d" : ""}`;
await p.screenshot({ path: `${out}/pbf-size-${tag}.png` });
const next = async () => { await p.click(".pbf-foot .btn.primary"); await p.waitForTimeout(300); };
await next(); await p.screenshot({ path: `${out}/pbf-cp1-${tag}.png` });
const steps = await p.$$eval(".pbf-rail > ol > li", (xs) => xs.map((x) => x.querySelector(".n3r-l").textContent));
// open a touchpoint's drawer from the step, and close it again
await p.click(".pbf-r"); await p.waitForTimeout(300); const drawer = await p.$(".drawer.pp") ? "drawer opens" : "NO drawer"; const stepKeep = await p.evaluate(() => S.pbStep);
await p.screenshot({ path: `${out}/pbf-drawer-${tag}.png` });
await p.goto(`file://${file}?sample&today=2026-11-12#/playbook`); await p.waitForTimeout(300);
for (let i = 0; i < steps.length - 3; i++) await next();
await p.screenshot({ path: `${out}/pbf-rules-${tag}.png` }); const h1 = await p.evaluate(() => location.hash);
await next(); await p.screenshot({ path: `${out}/pbf-limits-${tag}.png` }); const h2 = await p.evaluate(() => location.hash);
const side = await p.evaluate(() => document.querySelector(".main").scrollWidth - document.querySelector(".main").clientWidth);
console.log(tag, "steps:", steps.join(" > "), "|", drawer, "step kept:", stepKeep, "|", h1, h2, "| sideways", side, errs.length ? errs : "no errors");
await b.close();
