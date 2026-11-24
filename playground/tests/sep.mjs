import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out, w = "1512", scheme = "light", iso = ""] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); let errs = 0;
const ctx = await b.newContext({ viewport: { width: +w, height: w === "390" ? 844 : 900 }, colorScheme: scheme }); const p = await ctx.newPage(); p.on("pageerror", (e) => { errs++; console.log("ERR", e.message); });
await p.goto(`file://${file}?sample&today=2026-11-12#/new`); await p.evaluate(() => localStorage.setItem("spotlight:tlLook", JSON.stringify("previous"))); await p.reload(); await p.waitForTimeout(400); // the previous two-card layout, kept in ⌘K
await p.fill('[data-in="v1ReqName"]', "Team workspaces"); await p.click('.n3-opt[data-lv="feature"]'); for (const s of ['[data-act="n3Aud"][data-v="all"]', '[data-act="n3Pick"][data-f="plans"][data-v="pro"]', '[data-act="n3Pick"][data-f="plat"][data-v="web"]', '[data-act="n3Reg"][data-v="all"]']) await p.click(s);
await p.click('[data-act="n3Next"]'); await p.waitForTimeout(300);
if (iso) await p.evaluate((iso) => { const el = document.createElement("button"); el.dataset.iso = iso; ACT.v1PickDay(el); S.req.sameDay = true; render(); }, iso); else await p.click('.dv-best [data-act="v1PickDay"]');
await p.click('[data-act="n3Next"]'); await p.waitForTimeout(500);
const tag = `${w}-${scheme}${iso ? "-" + iso : ""}`;
await (await p.$(".n3s")).scrollIntoViewIfNeeded(); await p.waitForTimeout(200); await p.screenshot({ path: `${out}/sep-${tag}-1.png` });
console.log(tag, await p.evaluate(() => ({ stops: [...document.querySelectorAll(".n3t-s")].map((s) => s.querySelector(".n3t-when b").textContent + (s.classList.contains("launch") ? "*" : s.classList.contains("ghost") ? "(ghost)" : "") + ":" + s.querySelectorAll(".n3t-p").length + (s.querySelector(".n3t-g") ? "+g" : "")).join(" "), gaps: [...document.querySelectorAll(".n3t-gap span")].map((x) => x.textContent).join(","), scroll: Math.round(document.querySelector(".n3t-sc").scrollLeft) })));
const n0 = await p.$$eval(".n3t-p", (x) => x.length); await p.click(".n3s-r.on .sw"); await p.waitForTimeout(200); console.log("switch off → pills", n0, "→", await p.$$eval(".n3t-p", (x) => x.length));
console.log("hscroll page:", await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), errs ? `${errs} errors` : "no errors"); await b.close();
