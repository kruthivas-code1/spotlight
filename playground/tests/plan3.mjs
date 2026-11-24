import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out, w = "1512", scheme = "light"] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); let errs = 0;
const ctx = await b.newContext({ viewport: { width: +w, height: w === "390" ? 844 : 900 }, colorScheme: scheme }); const p = await ctx.newPage(); p.on("pageerror", (e) => { errs++; console.log("ERR", e.message); });
await p.goto(`file://${file}?sample&today=2026-11-12#/new`); await p.waitForTimeout(400);
await p.fill('[data-in="v1ReqName"]', "Team workspaces"); await p.click('.n3-opt[data-lv="feature"]'); for (const s of ['[data-act="n3Aud"][data-v="all"]', '[data-act="n3Pick"][data-f="plans"][data-v="pro"]', '[data-act="n3Pick"][data-f="plat"][data-v="web"]', '[data-act="n3Reg"][data-v="all"]']) await p.click(s);
await p.click('[data-act="n3Next"]'); await p.waitForTimeout(300); await p.click('.dv-best [data-act="v1PickDay"]'); await p.click('[data-act="n3Next"]'); await p.waitForTimeout(500);
await p.screenshot({ path: `${out}/p3-${w}-${scheme}-1.png` });
console.log("timeline pills:", await p.$$eval(".n3-tl .tl3-bar", (x) => x.length), "| groups:", await p.$$eval(".n3-pg", (xs) => xs.map((x) => x.querySelector("b").textContent + (x.classList.contains("open") ? " open" : " folded") + " " + x.querySelector(".n3-pgh > .tnum").textContent).join(" | ")));
const g = await p.$(".n3-pg:not(.open) .n3-pgh"); if (g) { await g.click(); await p.waitForTimeout(200); console.log("unfolded:", await p.$$eval(".n3-pg.open", (x) => x.length), "rows h:", await p.$eval(".n3-pr", (x) => Math.round(x.getBoundingClientRect().height))); }
const before = await p.$$eval(".n3-tl .tl3-bar", (x) => x.length);
await p.click(".n3-pr.on .sw"); await p.waitForTimeout(200);
console.log("switch off one → timeline pills", before, "→", await p.$$eval(".n3-tl .tl3-bar", (x) => x.length));
await (await p.$(".n3-pls")).scrollIntoViewIfNeeded(); await p.screenshot({ path: `${out}/p3-${w}-${scheme}-2.png` });
console.log("hscroll:", await p.evaluate(() => document.documentElement.scrollWidth > innerWidth));
console.log(errs ? `${errs} errors` : "no errors"); await b.close();
