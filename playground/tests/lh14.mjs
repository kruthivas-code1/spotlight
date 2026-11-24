import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); const p = await b.newPage({ viewport: { width: 1512, height: 900 } });
const tally = {};
for (const h of ["#/launches", "#/mine", "#/budget", "#/playbook", "#/how", "#/l/sma", "#/l/sma/plan", "#/l/sma/content", "#/new"]) {
  await p.goto(`file://${file}?sample&today=2026-11-12${h}`); await p.waitForTimeout(400);
  const r = await p.evaluate(() => { const o = {}; document.querySelectorAll("#root *").forEach((e) => { if (e.offsetParent === null || e.childElementCount || !e.textContent.trim()) return; const cs = getComputedStyle(e); if (parseFloat(cs.fontSize) !== 14 || Math.round(parseFloat(cs.lineHeight)) !== 20) return; const lines = Math.round(e.getBoundingClientRect().height / 20); const k = `${lines > 1 ? "WRAPS" : "1line"} ${e.tagName.toLowerCase()}${e.classList[0] ? "." + e.classList[0] : ""} < ${e.parentElement.tagName.toLowerCase()}${e.parentElement.classList[0] ? "." + e.parentElement.classList[0] : ""}`; o[k] = (o[k] || 0) + 1; }); return o; });
  for (const [k, v] of Object.entries(r)) tally[k] = (tally[k] || 0) + v;
}
const rows = Object.entries(tally).sort((a, b) => b[1] - a[1]);
console.log("14/20 elements:", rows.reduce((s, [, c]) => s + c, 0), "| wrapping:", rows.filter(([k]) => k.startsWith("WRAPS")).reduce((s, [, c]) => s + c, 0));
rows.slice(0, 22).forEach(([k, c]) => console.log(String(c).padStart(4), k));
await b.close();
