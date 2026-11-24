import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out, w = "1512", scheme = "light"] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); let errs = 0;
const ctx = await b.newContext({ viewport: { width: +w, height: w === "390" ? 844 : 900 }, colorScheme: scheme }); const p = await ctx.newPage(); p.on("pageerror", (e) => { errs++; console.log("ERR", e.message); });
await p.goto(`file://${file}?sample&today=2026-11-12#/new`); await p.waitForTimeout(400);
await p.fill('[data-in="v1ReqName"]', "tresd"); await p.click('.n3-opt[data-lv="feature"]'); for (const s of ['[data-act="n3Aud"][data-v="all"]', '[data-act="n3Pick"][data-f="plans"][data-v="pro"]', '[data-act="n3Pick"][data-f="plat"][data-v="web"]', '[data-act="n3Reg"][data-v="all"]']) await p.click(s);
await p.click('[data-act="n3Next"]'); await p.waitForTimeout(300); await p.click('.dv-best [data-act="v1PickDay"]'); await p.click('[data-act="n3Next"]'); await p.waitForTimeout(300); await p.click('[data-act="n3Next"]'); await p.waitForTimeout(600);
const tag = `rev-${w}-${scheme}`;
await p.screenshot({ path: `${out}/${tag}-1.png` });
const m = await p.evaluate(() => { const h = (s) => Math.round(document.querySelector(s)?.getBoundingClientRect().height || 0); const pv = document.querySelector(".n3-pv").getBoundingClientRect(), foot = document.querySelector(".nl-foot").getBoundingClientRect(); return { list: h(".n3-pvl"), preview: h(".n3-pvs"), gapToFooter: Math.round(foot.top - pv.bottom), listScrolls: document.querySelector(".n3-pvll") ? document.querySelector(".n3-pvll").scrollHeight > document.querySelector(".n3-pvll").clientHeight : null }; });
console.log(tag, JSON.stringify(m));
const t0 = await p.evaluate(() => document.querySelector(".n3-pvs .ce-nav b")?.textContent);
if (w !== "390") { await p.click(".n3-pvi:nth-of-type(3)"); await p.waitForTimeout(200); console.log("list click:", t0, "→", await p.evaluate(() => document.querySelector(".n3-pvs .ce-nav b")?.textContent)); }
await p.click('.n3-pvs [aria-label="Next"]'); await p.waitForTimeout(200); console.log("next →", await p.evaluate(() => document.querySelector(".n3-pvs .ce-nav b")?.textContent));
await p.screenshot({ path: `${out}/${tag}-2.png` });
await p.click('[data-act="v1ReqCreate"]'); await p.waitForTimeout(400); console.log("created:", await p.evaluate(() => location.hash));
console.log("hscroll:", await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), errs ? `${errs} errors` : "no errors"); await b.close();
