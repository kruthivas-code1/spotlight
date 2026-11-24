// Onboarding · About you: name, team and what you do are required; the answers show up across the app.
import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out, w = "1512", scheme = "light"] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); let errs = 0;
const p = await (await b.newContext({ viewport: { width: +w, height: w === "390" ? 844 : 900 }, colorScheme: scheme })).newPage(); p.on("pageerror", (e) => { errs++; console.log("ERR", e.message); });
const shot = (n) => p.waitForTimeout(350).then(() => p.screenshot({ path: `${out}/onb-${w}-${scheme}-${n}.png` }));
await p.goto(`file://${file}?today=2026-11-12#/launches`); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(500);
console.log("opens on first visit:", !!(await p.$(".modal.onb")), "| skip on welcome:", !!(await p.$('[data-act="v1OnbSkip"]')));
await p.click('[data-act="v1OnbNext"]'); await p.waitForTimeout(200); await shot(1);
console.log("step 2 title:", await p.$eval(".onb-hero h2", (x) => x.textContent), "| skip here:", !!(await p.$('[data-act="v1OnbSkip"]')));
await p.click('[data-act="v1OnbNext"]'); await p.waitForTimeout(200);
console.log("blocked, says:", await p.$eval(".onb-miss", (x) => x.textContent).catch(() => "-"), "| still on:", await p.$eval(".onb-hero h2", (x) => x.textContent)); await shot(2);
await p.fill('[data-in="v1OnbName"]', "Priya Shah"); await p.waitForTimeout(100);
console.log("focus kept:", await p.evaluate(() => document.activeElement?.dataset?.in), "| missing now:", await p.$eval(".onb-miss", (x) => x.textContent).catch(() => "-"));
await p.click('[data-act="v1OnbTeam"][data-t="Marketing"]'); await p.click('[data-act="v1OnbDoes"][data-v="make"]'); await p.waitForTimeout(150); await shot(3);
await p.click('[data-act="v1OnbNext"]'); await p.waitForTimeout(200); await p.click('[data-act="v1OnbNext"]'); await p.waitForTimeout(200);
console.log("start:", await p.$eval(".onb-hero h2", (x) => x.textContent), "| options:", await p.$$eval(".onb-opt b", (xs) => xs.map((x) => x.textContent).join(" / "))); await shot(4);
await p.click('[data-act="v1OnbMine"]'); await p.waitForTimeout(300);
console.log("went to:", await p.evaluate(() => location.hash), "| team:", await p.evaluate(() => S.role), "| sidebar:", await p.$eval(".sb-me", (x) => x.innerText.replace(/\s+/g, " ")).catch(() => "- (hidden)"));
await p.reload(); await p.waitForTimeout(400); console.log("after reload: onboarding again:", !!(await p.$(".modal.onb")), "| me:", await p.evaluate(() => JSON.stringify(S.me)));
// a suggestion carries the name
await p.evaluate(() => { localStorage.setItem("spotlight:pbRole", '"member"'); }); await p.reload(); await p.waitForTimeout(400);
await p.evaluate(() => { ACT.v1EvNew(); S.evDraft.name = "Webinar"; S.evDraft.from = "2026-12-09"; ACT.v1EvSave(); render(); });
console.log("event by:", await p.evaluate(() => { const e = S.events.at(-1); return e.by + " mine=" + e.mine; }));
if (w !== "390") { await p.goto(`file://${file}?today=2026-11-12#/launches`); await p.waitForTimeout(400); await shot(5); }
console.log("errors", errs); await b.close();
