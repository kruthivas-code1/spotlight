// Every screen and the main dialogs, desktop and phone, light and dark: page errors, sideways scroll, off-scale type.
import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out, tag = "after"] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" });
const SCREENS = [["overview", "#/launches"], ["mine", "#/mine"], ["budget", "#/budget"], ["playbook", "#/playbook"], ["how", "#/how"], ["launch", "#/l/sma"], ["plan", "#/l/sma/plan"], ["content", "#/l/sma/content"], ["preview", "#/l/sma/preview"], ["new", "#/new"]];
const SCALE = new Set(["12/14", "12/16", "12/20", "13/18", "14/16", "14/24", "16/20", "16/24", "18/28", "20/28", "24/32"]);
let errs = 0; const rows = [];
for (const [w, h, scheme] of [[1512, 900, "light"], [1512, 900, "dark"], [390, 844, "light"], [390, 844, "dark"]]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, colorScheme: scheme });
  p.on("pageerror", (e) => { errs++; console.log("ERR", scheme, w, e.message); });
  for (const [name, hash] of SCREENS) {
    await p.goto(`file://${file}?sample&today=2026-11-12${hash}`); await p.waitForTimeout(500);
    if (name === "overview" || name === "plan" || name === "new" || name === "playbook" || name === "launch") await p.screenshot({ path: `${out}/${tag}-${w}-${scheme}-${name}.png` });
    const m = await p.evaluate(() => {
      const off = {}; let n = 0;
      document.querySelectorAll("#root *").forEach((e) => {
        if (e.offsetParent === null || e.childElementCount || !e.textContent.trim() || e.closest(".pv-frame, [class*='pv'], .tile, .emo, [class*='-ic']")) return;
        const cs = getComputedStyle(e); const k = `${parseFloat(cs.fontSize)}/${Math.round(parseFloat(cs.lineHeight)) || "n"}`; n++;
        off[k] = (off[k] || 0) + 1;
      });
      return { off, n, hscroll: document.documentElement.scrollWidth > innerWidth };
    });
    const bad = Object.entries(m.off).filter(([k]) => !SCALE.has(k)).sort((a, b) => b[1] - a[1]);
    rows.push({ w, scheme, name, n: m.n, offN: bad.reduce((s, [, c]) => s + c, 0), bad: bad.slice(0, 4).map(([k, c]) => `${k}×${c}`).join(" "), hscroll: m.hscroll });
  }
  await p.close();
}
const light = rows.filter((r) => r.scheme === "light");
for (const r of light) console.log(`${r.w === 390 ? "phone " : "desktop"} ${r.name.padEnd(9)} text:${String(r.n).padStart(4)} off-scale:${String(r.offN).padStart(4)} ${r.hscroll ? "HSCROLL " : ""}${r.bad}`);
console.log("hscroll anywhere:", rows.some((r) => r.hscroll), "|", errs ? `${errs} errors` : "no errors");
await b.close();
