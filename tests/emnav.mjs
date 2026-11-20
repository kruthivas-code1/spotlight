import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const out = process.argv[2];
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: 1512, height: 900 } });
await p.goto("http://localhost:5181/home"); await p.waitForTimeout(2500);
await p.screenshot({ path: `${out}/em-home.png` });
const info = await p.evaluate(() => {
  const f = document.querySelector(".nav-frame"); if (!f) return "no frame";
  const cs = (el) => { const s = getComputedStyle(el), r = el.getBoundingClientRect(); return { h: Math.round(r.height), w: Math.round(r.width), fs: s.fontSize, lh: s.lineHeight, fw: s.fontWeight, pad: s.padding, rad: s.borderRadius, bg: s.backgroundColor, color: s.color }; };
  const rows = [...f.querySelectorAll("a, button")].slice(0, 14).map((el) => ({ t: el.innerText.trim().slice(0, 24), ...cs(el) }));
  return { frame: cs(f), rows };
});
console.log(JSON.stringify(info, null, 1).slice(0, 3500));
await b.close();
