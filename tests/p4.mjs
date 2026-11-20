import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); let errs = 0;
const shots = [["d-overview", 1512, 900, "#/launches"], ["d-budget", 1512, 900, "#/budget"], ["d-launch", 1512, 900, "#/l/sma"], ["m-overview", 390, 844, "#/launches"], ["m-plan", 390, 844, "#/l/sma/plan"], ["m-launch", 390, 844, "#/l/sma"]];
for (const [n, w, h, hash] of shots) {
  const p = await b.newPage({ viewport: { width: w, height: h } }); p.on("pageerror", (e) => { errs++; console.log("ERR", e.message); });
  await p.goto(`file://${file}?sample&today=2026-11-12${hash}`); await p.waitForTimeout(500);
  if (n === "m-plan") await p.evaluate(() => document.querySelector(".main").scrollTo(0, 0));
  await p.screenshot({ path: `${out}/p4-${n}.png` });
  const m = await p.evaluate(() => { const pill = document.querySelector(".ctl-pill")?.getBoundingClientRect(); const dot = document.querySelector(".lin-dot")?.getBoundingClientRect(); const txt = document.querySelector(".lin-line .grow")?.getBoundingClientRect(); const ta = document.querySelector(".team-ask")?.getBoundingClientRect(); return { pillTop: pill && Math.round(pill.top), dotBesideText: dot && txt ? Math.abs(dot.top - txt.top) < 12 : null, teamAskH: ta && Math.round(ta.height) }; });
  console.log(n, JSON.stringify(m));
  await p.close();
}
console.log(errs ? `${errs} errors` : "no errors"); await b.close();
