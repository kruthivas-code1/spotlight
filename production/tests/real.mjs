import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const out = process.argv[2]; const b = await chromium.launch({ channel: "chrome" }); let errs = 0;
const routes = ["#/launches", "#/mine", "#/budget", "#/results", "#/playbook", "#/playbook/rules", "#/playbook/limits", "#/new", "#/settings/profile", "#/settings/preferences", "#/settings/people", "#/settings/connections", "#/how", "#/l/nope"];
const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); p.on("pageerror", (e) => { errs++; console.log("ERR", e.message); });
await p.goto("file:///Users/kruthivas/Spotlight/production/dist/spotlight.html#/launches"); await p.evaluate(() => localStorage.setItem("spotlight:onboarded", "true")); await p.reload(); await p.waitForTimeout(500);
const bad = /Priya Shah|Omar Haddad|Arjun Mehta|Sara Kim|Mei Lin|example numbers|Playground/;
for (const r of routes) { await p.evaluate((r) => (location.hash = r), r); await p.waitForTimeout(350); const t = await p.evaluate(() => document.querySelector(".app").innerText); const m = t.match(bad); console.log(r.padEnd(24), (await p.evaluate(() => document.querySelector("h1")?.textContent || "")).slice(0, 30).padEnd(32), m ? "FOUND: " + m[0] : "clean"); }
await p.evaluate(() => (location.hash = "#/launches")); await p.waitForTimeout(300); await p.screenshot({ path: `${out}/prodreal-overview.png` });
await p.evaluate(() => (location.hash = "#/settings/people")); await p.waitForTimeout(300); console.log("people:", await p.evaluate(() => document.querySelector(".ap-card2")?.innerText.replace(/\s+/g, " ").slice(0, 160)));
await p.evaluate(() => (location.hash = "#/new")); await p.waitForTimeout(300); await p.screenshot({ path: `${out}/prodreal-new.png` });
await p.setViewportSize({ width: 390, height: 844 }); await p.evaluate(() => { store.set("theme", "dark"); location.hash = "#/launches"; }); await p.reload(); await p.waitForTimeout(400); await p.screenshot({ path: `${out}/prodreal-phone-dark.png` });
console.log(errs ? `${errs} errors` : "no errors"); await b.close();
