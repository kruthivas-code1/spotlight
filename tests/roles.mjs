// Three roles: Admin runs everything, Editor adds and runs launches and events, Viewer only looks.
import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out, w = "1512", scheme = "light"] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); let errs = 0;
for (const role of ["admin", "editor", "member"]) {
  const p = await (await b.newContext({ viewport: { width: +w, height: w === "390" ? 844 : 900 }, colorScheme: scheme })).newPage(); p.on("pageerror", (e) => { errs++; console.log("ERR", e.message); });
  await p.goto(`file://${file}?sample&today=2026-11-12#/launches`);
  await p.evaluate((role) => { localStorage.setItem("spotlight:onboarded", "true"); localStorage.setItem("spotlight:role", '"Marketing"'); localStorage.setItem("spotlight:me", JSON.stringify({ name: "Priya Shah", does: "plan" })); }, role);
  await p.reload(); await p.waitForTimeout(400);
  // pick the role the way a person does: ⌘K › View
  await p.keyboard.press("Meta+k"); await p.waitForTimeout(200); await p.click('.ctl [data-act="ctlTab"][data-t="app"]'); await p.click('.ctl-set:has-text("View")'); await p.click(`.ctl-opt[data-s="view"][data-v="${role}"]`); await p.keyboard.press("Escape"); await p.waitForTimeout(200);
  const vis = (sel) => p.$$eval(sel, (xs) => xs.filter((x) => x.offsetParent).length);
  const o = [];
  o.push(`newLaunch ${await vis('a[href="#/new"]')}`, `addEvent ${await vis('[data-act="v1EvNew"]')}`, `review ${await vis('[data-act="v1EvRev"]')}`);
  await p.evaluate(() => (location.hash = "#/l/sma")); await p.waitForTimeout(350);
  o.push(`share ${await vis('[data-act="v1Share"]')}`, `nudge ${await vis('[data-act="v1Nudge"]')}`);
  await p.evaluate(() => (location.hash = "#/l/sma/plan")); await p.waitForTimeout(350); o.push(`addTp ${await vis('[data-act="v1Add"]')}`);
  await p.evaluate(() => (location.hash = "#/playbook")); await p.waitForTimeout(350);
  o.push(`playbook: ${await p.evaluate(() => (document.querySelector(".pb-mode") ? "Edit switch" : document.querySelector(".pb-ro")?.textContent.trim() || "-"))}`);
  await p.evaluate(() => (location.hash = "#/new")); await p.waitForTimeout(350); o.push(`new→ ${await p.evaluate(() => location.hash)}`);
  console.log(`${role}: ${o.join(" | ")}`);
}
console.log("errors", errs); await b.close();
