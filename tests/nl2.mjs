import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); let errs = 0;
for (const [w, h, scheme] of [[1512, 900, "light"], [1512, 900, "dark"], [390, 844, "light"]]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, colorScheme: scheme }); p.on("pageerror", (e) => { errs++; console.log("ERR", e.message); });
  await p.goto(`file://${file}?sample&today=2026-11-12#/new`); await p.waitForTimeout(500);
  await p.fill('[data-in="v1ReqName"]', "Team workspaces");
  for (const [i, n] of [[0, "what"], [1, "when"], [2, "plan"], [3, "content"]]) {
    await p.evaluate((i) => { Object.assign(S.req, { step: i, picked: true }); render(); }, i); await p.waitForTimeout(600);
    if (i === 3) await p.evaluate(() => document.querySelector(".main").scrollTo(0, 99999)); await p.waitForTimeout(100);
    await p.screenshot({ path: `${out}/nl2-${w}-${scheme}-${n}.png` });
    const m = await p.evaluate(() => ({ h: document.querySelector(".main").scrollHeight, topSticky: getComputedStyle(document.querySelector(".nl-top")).position, hscroll: document.documentElement.scrollWidth > innerWidth }));
    console.log(w, scheme, n, JSON.stringify(m));
  }
  await p.close();
}
console.log(errs ? `${errs} errors` : "no errors"); await b.close();
