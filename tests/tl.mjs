// One timeline: New launch › How, a launch's Plan tab and Overview card; List and With other launches.
import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out, w = "1512", scheme = "light", fit = ""] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); let errs = 0;
const p = await (await b.newContext({ viewport: { width: +w, height: w === "390" ? 844 : 900 }, colorScheme: scheme })).newPage(); p.on("pageerror", (e) => { errs++; console.log("ERR", e.message); });
const shot = (n) => p.waitForTimeout(350).then(() => p.screenshot({ path: `${out}/tl-${w}-${scheme}${fit}-${n}.png` }));
await p.goto(`file://${file}?sample&today=2026-11-12#/new`); await p.evaluate((fit) => { localStorage.setItem("spotlight:onboarded", "true"); if (fit) localStorage.setItem("spotlight:n3Fit", '"fit"'); }, fit); await p.reload(); await p.waitForTimeout(400);
await p.evaluate(() => { Object.assign(S.req, { name: "Team workspaces", f: 2, f3max: 2, picked: true, date: "2026-11-19", manual: true, level: "feature" }); render(); }); await p.waitForTimeout(400);
console.log("How: cards", await p.$$eval(".n3-plan", (x) => x.length), "| days", await p.$$eval(".n3-plan .tv-day", (x) => x.length), "| rows", await p.$$eval(".n3-plan .tv-r:not(.ghost):not(.quiet)", (x) => x.length), "| ghosts", await p.$$eval(".n3-plan .tv-r.ghost", (x) => x.length), "| switches", await p.$$eval(".n3-plan .sw", (x) => x.length), "| old cards", await p.$$eval(".n3s-list, .n3s-tl", (x) => x.length));
await shot("how-list");
const sw = await p.$(".n3-plan .tv-r .sw"); await sw.click(); await p.waitForTimeout(200); console.log("switched one off:", await p.$$eval(".n3-plan .tv-r.off", (x) => x.length), "| header:", await p.$eval(".tv-ch .grow > span", (x) => x.textContent));
await p.click('[data-act="tlMode"][data-k="n3"][data-v="overview"]'); await p.waitForTimeout(250);
console.log("overview lanes:", await p.$$eval(".tlo-lane", (x) => x.length), "| busy days", await p.$$eval(".tlo-cell.busy", (x) => x.length)); await shot("how-overview");
if (w !== "390") {
  await p.evaluate(() => (location.hash = "#/l/sma/plan")); await p.waitForTimeout(450);
  console.log("Plan tab: days", await p.$$eval(".tv-day", (x) => x.length), "| rows", await p.$$eval(".tv-r[data-go]", (x) => x.length), "| old strip", await p.$$eval(".tl3, .pk4s", (x) => x.length)); await shot("plan-list");
  await p.click(".tv-r[data-go]"); await p.waitForTimeout(300); console.log("row opens drawer:", await p.evaluate(() => location.hash));
  await p.evaluate(() => (location.hash = "#/l/sma")); await p.waitForTimeout(450);
  console.log("Overview card rows:", await p.$$eval(".tv-r", (x) => x.length)); await shot("overview-week");
}
console.log("errors", errs); await b.close();
