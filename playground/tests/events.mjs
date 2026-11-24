import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out, w = "1512", scheme = "light"] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); let errs = 0;
const ctx = await b.newContext({ viewport: { width: +w, height: w === "390" ? 844 : 900 }, colorScheme: scheme });
const p = await ctx.newPage(); p.on("pageerror", (e) => { errs++; console.log("ERR", e.message); });
const shot = (n) => p.screenshot({ path: `${out}/ev-${w}-${scheme}-${n}.png` });
const go = async (role) => { await p.goto(`file://${file}?sample&today=2026-11-12#/`); await p.waitForTimeout(400); await p.evaluate((r) => { S.evRole = r; store.set("evRole", r); S.vcal.mode = "month"; S.vcal.month = "2026-12-01"; render(); }, role); await p.waitForTimeout(200); };
await p.goto(`file://${file}?sample&today=2026-11-12#/`); await p.evaluate(() => localStorage.clear());
await go("editor");
console.log("chips in Dec:", await p.$$eval(".mg-chip.e", (xs) => xs.map((x) => x.className.replace("mg-chip e ", "") + ":" + x.textContent).join(" | ")));
console.log("head:", await p.$eval(".ev-head", (x) => x.innerText.replace(/\n/g, " / ")));
await (await p.$(".vc")).scrollIntoViewIfNeeded(); await shot("1-cal-editor");
await p.click('[data-act="v1EvRev"]'); await p.waitForTimeout(250); await shot("2-review");
await p.click('[data-act="v1EvYes"]'); await p.waitForTimeout(250);
console.log("after approve, pending:", await p.evaluate(() => S.events.filter((e) => e.status === "pending").length), "| modal:", await p.evaluate(() => !!S.modal));
await p.click('[data-act="v1EvNew"]'); await p.waitForTimeout(250); await shot("3-add-empty");
await p.click('[data-act="v1EvSave"]'); await p.waitForTimeout(100); console.log("empty save toast:", await p.evaluate(() => S.toast));
await p.fill('[data-in="v1EvName"]', "Partner webinar"); await p.click('[data-act="v1EvType"][data-v="event"]');
await p.fill('[data-in="v1EvFrom"]', "2026-12-15"); await p.click('[data-act="v1EvWhere"][data-v="US"]'); await p.click('[data-act="v1EvWhere"][data-v="EU"]');
await p.fill(`[data-in="v1EvNote"]`, "With the Stripe team"); await p.waitForTimeout(400); await shot("4-add-filled");
await p.click('[data-act="v1EvSave"]'); await p.waitForTimeout(250);
console.log("added:", await p.evaluate(() => JSON.stringify(S.events.at(-1))));
await p.click('.mg-chip.e[data-id="ev-summit"]'); await p.waitForTimeout(250); console.log("editor opens edit:", await p.evaluate(() => S.modal?.kind)); await p.keyboard.press("Escape");
// without access
await go("viewer");
console.log("viewer head:", (await p.$(".ev-head")) ? await p.$eval(".ev-head", (x) => x.innerText) : "(no buttons)", "| suggest link:", await p.$eval(".ev-sug", (x) => x.textContent).catch(() => "-"));
// a viewer only looks: nothing to add or suggest
await shot("6-cal-viewer");
await p.click('.mg-chip.e[data-id="ev-summit"]'); await p.waitForTimeout(250); await shot("7-view"); console.log("viewer opens:", await p.evaluate(() => S.modal?.kind)); await p.keyboard.press("Escape");
// launch day card
await p.evaluate(() => { location.hash = "#/new"; }); await p.waitForTimeout(400);
await p.fill('[data-in="v1ReqName"]', "Team workspaces"); await p.click('.n3-opt[data-lv="feature"]');
for (const s of ['[data-act="n3Aud"][data-v="all"]', '[data-act="n3Pick"][data-f="plans"][data-v="pro"]', '[data-act="n3Pick"][data-f="plat"][data-v="web"]', '[data-act="n3Reg"][data-v="all"]']) await p.click(s);
await p.click('[data-act="n3Next"]'); await p.waitForTimeout(400);
for (const [n, iso] of [["quiet", "2026-12-22"], ["summit", "2026-12-11"]]) {
  await p.evaluate((iso) => { const el = document.createElement("button"); el.dataset.iso = iso; ACT.v1PickDay(el); S.req.month = "2026-12-01"; render(); }, iso); await p.waitForTimeout(250);
  console.log(n, "|", await p.evaluate(() => document.querySelector(".dv-v b")?.textContent), "|", await p.evaluate(() => [...document.querySelectorAll(".dv-c")].map((x) => x.innerText.replace(/\n/g, " — ")).join(" / ")), "| best:", await p.evaluate(() => document.querySelector(".dv-bm .grow b")?.textContent || document.querySelector(".dv-isbest")?.textContent));
  const el = await p.$(".wh"); await el.scrollIntoViewIfNeeded(); await shot(`8-day-${n}`);
}
console.log("hscroll:", await p.evaluate(() => document.documentElement.scrollWidth > innerWidth));
console.log(errs ? `${errs} errors` : "no errors"); await b.close();
