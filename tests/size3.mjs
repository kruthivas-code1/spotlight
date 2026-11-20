import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); let errs = 0;
for (const [w, h] of [[1512, 900], [390, 844]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } }); p.on("pageerror", (e) => { errs++; console.log("ERR", e.message); });
  await p.goto(`file://${file}?sample&today=2026-11-12#/new`); await p.waitForTimeout(500);
  await p.click('.n3-opt[data-lv="feature"]'); await p.waitForTimeout(150);
  await p.evaluate(() => document.querySelector(".n3-opts").scrollIntoView({ block: "center" })); await p.waitForTimeout(100);
  await p.screenshot({ path: `${out}/size3-${w}.png` });
  const hs = await p.$$eval(".n3-size", (x) => x.map((e) => Math.round(e.getBoundingClientRect().height)));
  const tops = await p.$$eval(".n3-size", (x) => x.map((e) => Math.round(e.getBoundingClientRect().top)));
  console.log(w, "heights", hs.join(","), "| one row:", new Set(tops).size === 1, "| hscroll:", await p.evaluate(() => document.documentElement.scrollWidth > innerWidth));
  if (w === 1512) { await p.click('[data-act="n3SzOpen"]'); await p.waitForTimeout(200); await p.evaluate(() => document.querySelector(".n3-opts").scrollIntoView({ block: "start" })); await p.screenshot({ path: `${out}/size3-open.png` }); console.log("open heights", (await p.$$eval(".n3-size", (x) => x.map((e) => Math.round(e.getBoundingClientRect().height)))).join(",")); }
  await p.close();
}
console.log(errs ? `${errs} errors` : "no errors"); await b.close();
