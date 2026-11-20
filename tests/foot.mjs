import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); let errs = 0;
for (const [w, h] of [[1512, 900], [1512, 1300], [390, 844]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } }); p.on("pageerror", (e) => { errs++; console.log("ERR", e.message); });
  await p.goto(`file://${file}?sample&today=2026-11-12#/new`); await p.waitForTimeout(400);
  const res = [];
  for (const f of [0, 1, 2, 3]) {
    await p.evaluate((f) => { Object.assign(S.req, { name: "testing", manual: true, level: "big", f, picked: true, f3max: 3, ans: { aud: 1, plans: 1, plat: 1, region: 1 } }); render(); }, f); await p.waitForTimeout(300);
    const gap = await p.evaluate(() => { const ft = document.querySelector(".nl-foot").getBoundingClientRect(); const m = document.querySelector(".main").getBoundingClientRect(); return Math.round(m.bottom - ft.bottom); });
    res.push(gap);
  }
  console.log(`${w}x${h} footer gap to screen bottom per step:`, res.join(", "));
  await p.close();
}
console.log(errs ? `${errs} errors` : "no errors"); await b.close();
