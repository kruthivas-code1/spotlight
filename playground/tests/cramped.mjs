import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" });
for (const [w, h] of [[1512, 900], [390, 844]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } }); const tally = {};
  for (const hs of ["#/launches", "#/mine", "#/budget", "#/playbook", "#/how", "#/l/sma", "#/l/sma/plan", "#/l/sma/content", "#/l/sma/preview", "#/new"]) {
    await p.goto(`file://${file}?sample&today=2026-11-12${hs}`); await p.waitForTimeout(400);
    const r = await p.evaluate(() => { const o = {}; document.querySelectorAll("#root *").forEach((e) => { if (e.offsetParent === null || e.childElementCount || !e.textContent.trim()) return; const cs = getComputedStyle(e); if (parseFloat(cs.fontSize) !== 14 || Math.round(parseFloat(cs.lineHeight)) !== 16) return; const rg = document.createRange(); rg.selectNodeContents(e); const lines = rg.getClientRects().length; const tops = new Set([...rg.getClientRects()].map((x) => Math.round(x.top))).size; if (tops < 2) return; const k = `${e.tagName.toLowerCase()}${e.classList[0] ? "." + e.classList[0] : ""} < ${e.parentElement.tagName.toLowerCase()}${e.parentElement.classList[0] ? "." + e.parentElement.classList[0] : ""} "${e.textContent.trim().slice(0, 30)}"`; o[k] = 1; }); return Object.keys(o); });
    r.forEach((k) => (tally[hs + " " + k] = 1));
  }
  console.log(w, "wrapping 14/16 text:", Object.keys(tally).length); Object.keys(tally).slice(0, 25).forEach((k) => console.log("   ", k));
  await p.close();
}
await b.close();
