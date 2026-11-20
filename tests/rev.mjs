import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out, w = "1512", scheme = "light", tag0 = "rev"] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); let errs = 0;
const ctx = await b.newContext({ viewport: { width: +w, height: w === "390" ? 844 : 900 }, colorScheme: scheme }); const p = await ctx.newPage(); p.on("pageerror", (e) => { errs++; console.log("ERR", e.message); });
await p.goto(`file://${file}?sample&today=2026-11-12#/new`); await p.waitForTimeout(400);
await p.fill('[data-in="v1ReqName"]', "tresd"); await p.click('.n3-opt[data-lv="feature"]'); for (const s of ['[data-act="n3Aud"][data-v="all"]', '[data-act="n3Pick"][data-f="plans"][data-v="pro"]', '[data-act="n3Pick"][data-f="plat"][data-v="web"]', '[data-act="n3Reg"][data-v="all"]']) await p.click(s);
await p.click('[data-act="n3Next"]'); await p.waitForTimeout(300); await p.click('.dv-best [data-act="v1PickDay"]'); await p.click('[data-act="n3Next"]'); await p.waitForTimeout(300); await p.click('[data-act="n3Next"]'); await p.waitForTimeout(600);
const tag = `${tag0}-${w}-${scheme}`;
await p.screenshot({ path: `${out}/${tag}-1.png` });
await p.evaluate(() => document.querySelector(".main").scrollTo(0, 400)); await p.waitForTimeout(200); await p.screenshot({ path: `${out}/${tag}-2.png` });
console.log(tag, await p.evaluate(() => { const L = document.querySelector(".n3-pv, .n3-pvl, .n3-pvs")?.parentElement; const kids = L ? [...L.children].map((c) => c.className + ":" + Math.round(c.getBoundingClientRect().height)) : []; return kids.join(" | "); }));
if (process.argv[7] === "nav") { const t0 = await p.evaluate(() => document.querySelector(".n3-pvs .ce-nav b")?.textContent); await p.click('[data-act="v1CpvStep"][data-d="1"]'); await p.waitForTimeout(200); console.log("next:", t0, "→", await p.evaluate(() => document.querySelector(".n3-pvs .ce-nav b")?.textContent)); }
console.log(errs ? `${errs} errors` : "no errors"); await b.close();
