import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file] = process.argv.slice(2);
const SCALE = new Set(["12/14", "12/16", "12/20", "13/18", "14/16", "14/24", "16/20", "16/24", "18/28", "20/28", "24/32"]);
const b = await chromium.launch({ channel: "chrome" }); const p = await b.newPage({ viewport: { width: 1512, height: 900 } });
for (const h of ["#/l/sma", "#/new"]) {
  await p.goto(`file://${file}?sample&today=2026-11-12${h}`); await p.waitForTimeout(500);
  const r = await p.evaluate((S) => { const o = {}; document.querySelectorAll("#root *").forEach((e) => { if (e.offsetParent === null || e.childElementCount || !e.textContent.trim() || e.closest(".pv-frame, [class*='pv'], .tile, .emo, [class*='-ic']")) return; const cs = getComputedStyle(e); const k = `${parseFloat(cs.fontSize)}/${Math.round(parseFloat(cs.lineHeight)) || "n"}`; if (S.includes(k)) return; const sel = `${e.tagName.toLowerCase()}.${[...e.classList].join(".")} < ${e.parentElement.tagName.toLowerCase()}.${[...e.parentElement.classList].join(".")}`; o[k + " " + sel] = (o[k + " " + sel] || 0) + 1; }); return Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 8); }, [...SCALE]);
  console.log(h); r.forEach(([k, c]) => console.log("   ", c, k));
}
await b.close();
