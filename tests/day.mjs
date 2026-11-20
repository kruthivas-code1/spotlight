import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out, w = "1512", scheme = "light", brand = ""] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); let errs = 0;
const p = await b.newPage({ viewport: { width: +w, height: w === "390" ? 844 : 900 }, colorScheme: scheme }); p.on("pageerror", (e) => { errs++; console.log("ERR", e.message); });
await p.goto(`file://${file}?sample&today=2026-11-12#/new`); await p.waitForTimeout(500);
if (brand) await p.evaluate((x) => { document.documentElement.dataset.brand = x; }, brand);
await p.fill('[data-in="v1ReqName"]', "Team workspaces"); await p.click('.n3-opt[data-lv="feature"]');
await p.click('[data-act="n3Aud"][data-v="all"]'); await p.click('[data-act="n3Pick"][data-f="plans"][data-v="pro"]'); await p.click('[data-act="n3Pick"][data-f="plat"][data-v="web"]'); await p.click('[data-act="n3Reg"][data-v="all"]');
await p.click('[data-act="n3Next"]'); await p.waitForTimeout(500);
const card = async (n) => { const el = await p.$(".wh-day"); await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(250); await el.screenshot({ path: `${out}/day-${w}-${scheme}${brand}-${n}.png` });
  console.log(n.padEnd(10), "|", await p.evaluate(() => document.querySelector(".dv-v b, .dv-h b")?.textContent), "|", await p.evaluate(() => [...document.querySelectorAll(".dv-c b")].map((x) => x.textContent).join(" / "))); };
await card("unpicked");
for (const [n, iso] of [["clash", "2026-11-19"], ["festival", "2026-11-25"], ["soon", "2026-11-13"], ["good", "2026-12-09"]]) {
  await p.evaluate((iso) => { const el = document.createElement("button"); el.dataset.iso = iso; ACT.v1PickDay(el); render(); }, iso); await card(n);
}
await p.evaluate((iso) => { const el = document.createElement("button"); el.dataset.iso = "2026-11-19"; ACT.v1PickDay(el); render(); }); await p.click('.dv-opt[data-act="v1Same"]'); await p.waitForTimeout(150);
console.log("keep both pressed:", await p.evaluate(() => document.querySelector(".dv-opt[data-act=v1Same]").getAttribute("aria-pressed")));
const ov = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth); console.log("sideways scroll:", ov);
console.log(errs ? `${errs} errors` : "no errors"); await b.close();
