import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); let errs = 0;
for (const scheme of ["light", "dark"]) {
  const p = await b.newPage({ viewport: { width: 1512, height: 900 }, colorScheme: scheme }); p.on("pageerror", (e) => { errs++; console.log("ERR", e.message); });
  await p.goto(`file://${file}?sample&today=2026-11-12#/l/sma`); await p.waitForTimeout(500);
  await p.click('.vh [data-act="v1Menu"]'); await p.waitForTimeout(200);
  await p.screenshot({ path: `${out}/kit-${scheme}-menu.png`, clip: { x: 1100, y: 0, width: 412, height: 420 } });
  await p.goto(`file://${file}?sample&today=2026-11-12#/new`); await p.waitForTimeout(400);
  await p.evaluate(() => { Object.assign(S.req, { name: "Team workspaces", step: 2, picked: true, picks: null }); render(); toast("Template saved for the team"); }); await p.waitForTimeout(250);
  await p.screenshot({ path: `${out}/kit-${scheme}-plan.png` });
  const m = await p.evaluate(() => { const sw = document.querySelector(".sw input:checked + i"); const t = document.querySelector(".toast"); return { sw: sw && getComputedStyle(sw).backgroundColor, toast: t && [getComputedStyle(t).borderRadius, getComputedStyle(t).minHeight] }; });
  console.log(scheme, JSON.stringify(m));
  await p.close();
}
console.log(errs ? `${errs} errors` : "no errors"); await b.close();
