// Heuristic evaluation captures: every screen, as Editor and as Viewer, with sample data. Also notes visible controls.
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); const notes = {};
const SCREENS = [
  ["overview", "#/launches"], ["mine", "#/mine"], ["budget", "#/budget"], ["playbook", "#/playbook"], ["pb-item", "#/playbook/teaser-card"], ["rules", "#/playbook/rules"], ["how", "#/how"],
  ["launch", "#/l/sma"], ["plan", "#/l/sma/plan"], ["plan-item", "#/l/sma/plan/teaser-card"], ["content", "#/l/sma/content"], ["preview", "#/l/sma/preview"],
  ["new-1", "#/new", 0], ["new-2", "#/new", 1], ["new-3", "#/new", 2], ["new-4", "#/new", 3],
];
for (const role of ["editor", "member"]) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage(); const errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(`file://${file}?sample&today=2026-11-12#/launches`);
  await p.evaluate((role) => { localStorage.clear(); localStorage.setItem("spotlight:onboarded", "true"); localStorage.setItem("spotlight:pbRole", JSON.stringify(role)); localStorage.setItem("spotlight:evRole", JSON.stringify(role === "member" ? "viewer" : "editor")); localStorage.setItem("spotlight:role", '"Marketing"'); localStorage.setItem("spotlight:me", JSON.stringify({ name: "Priya Shah", does: "make" })); localStorage.setItem("spotlight:n3Fit", '"fit"'); }, role);
  await p.reload(); await p.waitForTimeout(500);
  for (const [name, hash, step] of SCREENS) {
    await p.evaluate((h) => { location.hash = h; }, hash); await p.waitForTimeout(450);
    if (step != null) { await p.evaluate((st) => { Object.assign(S.req, { name: "Team workspaces", f: st, f3max: 3, picked: st > 0, date: "2026-11-25", manual: true, level: "feature", ans: { aud: true, plans: true, plat: true, region: true } }); render(); }, step); await p.waitForTimeout(450); }
    const info = await p.evaluate(() => { const m = document.querySelector(".main"); if (!m) return {}; const vis = (x) => x.offsetParent; return { hash: location.hash, h: m.scrollHeight, title: (m.querySelector("h1") || {}).innerText, btns: [...m.querySelectorAll("button, a.btn, [role=switch]")].filter(vis).map((x) => (x.getAttribute("aria-label") || x.innerText || "").trim().replace(/\s+/g, " ").slice(0, 30)).filter(Boolean).slice(0, 40), words: m.innerText.split(/\s+/).length }; });
    notes[`${role}:${name}`] = info;
    await p.screenshot({ path: `${out}/${role}-${name}.png` });
  }
  // onboarding (fresh, empty)
  await p.goto(`file://${file}?today=2026-11-12#/launches`); await p.evaluate((role) => { localStorage.clear(); localStorage.setItem("spotlight:pbRole", JSON.stringify(role)); }, role); await p.reload(); await p.waitForTimeout(600);
  await p.screenshot({ path: `${out}/${role}-onb-1.png` }); await p.click('[data-act="v1OnbNext"]'); await p.waitForTimeout(500); await p.screenshot({ path: `${out}/${role}-onb-2.png` });
  await p.evaluate(() => { ACT.v1OnbSkip(); render(); }); await p.waitForTimeout(400); await p.screenshot({ path: `${out}/${role}-empty.png` });
  notes[`${role}:errors`] = errs;
  await ctx.close();
}
writeFileSync(`${out}/notes.json`, JSON.stringify(notes, null, 1)); await b.close(); console.log("done", Object.keys(notes).length);
