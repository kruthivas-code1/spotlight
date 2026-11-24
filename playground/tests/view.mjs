import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out, w = "1512", scheme = "light"] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); let errs = 0;
const ctx = await b.newContext({ viewport: { width: +w, height: w === "390" ? 844 : 900 }, colorScheme: scheme }); const p = await ctx.newPage(); p.on("pageerror", (e) => { errs++; console.log("ERR", e.message); });
await p.goto(`file://${file}?sample&today=2026-11-12#/playbook`); await p.evaluate(() => { localStorage.clear(); localStorage.setItem("spotlight:onboarded", "true"); }); await p.reload(); await p.waitForTimeout(400);
// open the control panel and find the View setting
await p.keyboard.press("Meta+k"); await p.waitForTimeout(250); await p.click('.ctl [data-act="ctlTab"][data-t="app"]'); await p.waitForTimeout(150);
const hasView = await p.$('.ctl-set:has-text("View")'); console.log("View setting in ⌘K:", !!hasView);
if (hasView) { await hasView.click(); await p.waitForTimeout(150); console.log("opts:", await p.$$eval('.ctl-opt[data-s="view"]', (xs) => xs.map((x) => x.textContent + (x.getAttribute("aria-checked") === "true" ? "*" : "")).join(" | "))); await p.screenshot({ path: `${out}/view-${w}-${scheme}-ctl.png` }); }
const look = async (tag) => {
  await p.evaluate(() => { location.hash = "#/playbook"; render(); }); await p.waitForTimeout(200);
  const pb = await p.evaluate(() => document.querySelector(".pb-mode") ? "Everyone's view | Edit switch" : (document.querySelector(".pb-ro")?.textContent.trim() || "-"));
  await p.evaluate(() => { location.hash = "#/playbook/rules"; }); await p.waitForTimeout(250);
  const rules = await p.evaluate(() => (document.querySelector(".dr-note")?.textContent || "editable") + " | switches " + document.querySelectorAll(".dr-r .sw").length);
  await p.evaluate(() => { location.hash = "#/launches"; }); await p.waitForTimeout(250);
  const ev = await p.evaluate(() => (document.querySelector(".ev-head, [data-act^='v1Ev']")?.textContent.trim().replace(/\s+/g, " ").slice(0, 60)) || "-");
  await p.screenshot({ path: `${out}/view-${w}-${scheme}-${tag}.png` });
  console.log(`${tag}: playbook: ${pb} || rules: ${rules} || calendar: ${ev}`);
};
await p.keyboard.press("Escape"); await look("admin");
await p.keyboard.press("Meta+k"); await p.waitForTimeout(200); await p.click('.ctl [data-act="ctlTab"][data-t="app"]'); await p.click('.ctl-set:has-text("View")'); await p.click('.ctl-opt[data-s="view"][data-v="member"]'); await p.waitForTimeout(150);
console.log("after pick:", await p.$$eval('.ctl-opt[data-s="view"]', (xs) => xs.map((x) => x.textContent + (x.getAttribute("aria-checked") === "true" ? "*" : "")).join(" | ")), "| stored", await p.evaluate(() => [S.pbRole, S.evRole, S.pbMode].join("/")));
await p.keyboard.press("Escape"); await look("member");
await p.reload(); await p.waitForTimeout(400); console.log("after reload:", await p.evaluate(() => [S.pbRole, S.evRole].join("/")));
console.log("errors", errs); await b.close();
