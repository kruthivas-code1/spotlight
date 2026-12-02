// A launch's Overview: Needs action (or Coming up) and Results, side by side, are one height (2 Dec). Measures the cards.
//   node tests/heights.mjs <abs dist/test.html> <outdir>
import { createRequire } from "node:module"; const { chromium } = createRequire("/Users/kruthivas/Emergent-Dc/package.json")("playwright");
const [f, out] = process.argv.slice(2), b = await chromium.launch({ channel: "chrome" }); let n = 0, bad = 0;
for (const w of [1101, 1200, 1280, 1440, 2000, 1024, 390]) for (const dark of [0, 1]) for (const role of ["admin", "member"]) {
  const p = await b.newPage({ viewport: { width: w, height: 900 } }); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(`file://${f}?sample&today=2026-11-25#/launches`); await p.evaluate(([d, r]) => { localStorage.clear(); store.set("onboarded", true); store.set("theme", d ? "dark" : "light"); store.set("pbRole", r); }, [dark, role]); await p.reload(); await p.waitForTimeout(300);
  const ids = await p.evaluate(() => LAUNCHES.filter((l) => !l.example).map((l) => l.id));
  for (const id of ids) { await p.evaluate((h) => { location.hash = h; }, `#/l/${id}`); await p.waitForTimeout(80);
    const r = await p.evaluate(() => { const cs = [...document.querySelectorAll(".lo-two .lo-col > .card")].map((c) => { const b = c.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.height)]; }); return cs; });
    if (r.length !== 2) continue; n++; const side = r[0][0] !== r[1][0];
    if (side ? r[0][1] !== r[1][1] || r[0][2] !== r[1][2] : false) { bad++; console.log("FAIL", w, dark, role, id, JSON.stringify(r)); }
    if (w === 1440 && id === "connectors") await p.screenshot({ path: `${out}/heights-${dark ? "d" : "l"}-${role}.png` }); }
  if (errs.length) { bad++; console.log("ERR", errs); } await p.close(); }
console.log(bad ? `${bad} of ${n} FAILED` : `ALL ${n} PASS`); await b.close();
