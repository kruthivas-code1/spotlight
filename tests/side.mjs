import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); let errs = 0;
for (const [w, scheme] of [["1512", "light"], ["1512", "dark"], ["390", "light"]]) {
  const ctx = await b.newContext({ viewport: { width: +w, height: w === "390" ? 844 : 900 }, colorScheme: scheme });
  const p = await ctx.newPage(); p.on("pageerror", (e) => { errs++; console.log("ERR", e.message); });
  await p.goto(`file://${file}?sample&today=2026-11-12#/launches`); await p.waitForTimeout(500);
  await p.screenshot({ path: `${out}/side-${w}-${scheme}-open.png` });
  if (w !== "390") {
    const m = await p.evaluate(() => { const r = (s) => document.querySelector(s)?.getBoundingClientRect(); const it = document.querySelector(".sb-item.on"), cs = getComputedStyle(it);
      return { side: Math.round(r(".side").width), sideH: Math.round(r(".side").height), main: [Math.round(r(".main").left), Math.round(r(".main").top)], row: [Math.round(r(".sb-item.on").height), cs.borderRadius, cs.fontSize] }; });
    console.log(w, scheme, "open", JSON.stringify(m));
    await p.click(".sb-tog"); await p.waitForTimeout(400);
    await p.hover('.sb-mi[href="#/mine"]'); await p.waitForTimeout(200);
    await p.screenshot({ path: `${out}/side-${w}-${scheme}-mini.png` });
    const m2 = await p.evaluate(() => { const r = (s) => document.querySelector(s)?.getBoundingClientRect(); return { side: Math.round(r(".side").width), sideH: Math.round(r(".side").height), main: Math.round(r(".main").left), icons: document.querySelectorAll(".sb-mi").length, stored: localStorage.getItem("spotlight:sbMini") }; });
    console.log(w, scheme, "mini", JSON.stringify(m2));
    await p.reload(); await p.waitForTimeout(400); console.log("stays collapsed after reload:", await p.evaluate(() => !!document.querySelector(".sb-rail")));
    await p.goto(`file://${file}?sample&today=2026-11-12#/new`); await p.waitForTimeout(400); await p.screenshot({ path: `${out}/side-${w}-${scheme}-mini-new.png` });
    await p.click(".sb-tog"); await p.waitForTimeout(300); console.log("reopens:", await p.evaluate(() => !document.querySelector(".sb-rail")));
  } else {
    await p.click('.topbar [data-act="nav"]'); await p.waitForTimeout(400); await p.screenshot({ path: `${out}/side-${w}-${scheme}-drawer.png` });
    console.log("phone toggle hidden:", await p.evaluate(() => getComputedStyle(document.querySelector(".sb-tog")).display));
  }
  await ctx.close();
}
console.log(errs ? `${errs} errors` : "no errors"); await b.close();
