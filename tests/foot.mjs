// Steps on the left by default; Back/Continue at the window's foot on every step; one ring on a focused field.
import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const out = process.argv[2]; const b = await chromium.launch({ channel: "chrome" }); let errs = 0;
for (const [w, h, dark] of [[2000, 1100, true], [1366, 900, false], [1024, 768, false], [390, 844, false]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } }); p.on("pageerror", (e) => { errs++; console.log("ERR", e.message); });
  await p.goto("file:///Users/kruthivas/Spotlight/playground/dist/test.html?empty#/launches"); await p.evaluate((d) => { localStorage.clear(); store.set("onboarded", true); store.set("theme", d ? "dark" : "light"); }, dark); await p.reload(); await p.waitForTimeout(300);
  await p.evaluate(() => (location.hash = "#/new")); await p.waitForTimeout(400);
  const foot = () => p.evaluate(() => { const f = document.querySelector(".n3r-fin"), m = document.querySelector(".main").getBoundingClientRect(); return f ? Math.round(m.bottom - f.getBoundingClientRect().bottom) : "none"; });
  const layout = await p.evaluate(() => S.n3Fit);
  const steps = [];
  steps.push(await foot());
  await p.fill('[data-in="v1ReqName"]', "tesign"); await p.keyboard.press("Tab"); await p.waitForTimeout(200);
  const ring = await p.evaluate(() => { const a = document.activeElement, cs = getComputedStyle(a); return `${a.dataset.in} outline:${cs.outlineStyle} ${cs.outlineWidth}`; });
  if (w === 2000) await p.screenshot({ path: `${out}/foot-focus.png` });
  await p.fill('[data-in="v1ReqLine"]', "Build apps together, in one place").catch(() => {});
  await p.evaluate(() => { const b = document.querySelector('[data-act="n3RSize"], [data-act="v1ReqLv"], .n3-opt[data-lv="feature"], [data-lv="feature"]'); b && b.click(); }); await p.waitForTimeout(200);
  await p.evaluate(() => { const r = S.req; r.line ||= "Build apps together"; r.level ||= "feature"; render(); });
  for (let i = 0; i < 3; i++) { await p.evaluate(() => { const b = document.querySelector('[data-act="n3RNext"]'); if (b && b.getAttribute("aria-disabled") !== "true") b.click(); else { S.req.rs = Math.min(3, (S.req.rs || 0) + 1); S.req.rsMax = Math.max(S.req.rsMax || 0, S.req.rs); render(); } }); await p.waitForTimeout(350); steps.push(await foot()); }
  console.log(`${w}: layout ${layout} | footer gap from window bottom on steps 1-4: ${steps.join(", ")} | focused field: ${ring}`);
  if (w === 1366) await p.screenshot({ path: `${out}/foot-1366-step4.png` });
  await p.close();
}
console.log(errs ? `${errs} errors` : "no errors"); await b.close();
