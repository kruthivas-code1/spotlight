// New launch, steps on the left: walk the four steps, check the rail, the right column and Create.
//   node tests/rail.mjs dist/test.html <outdir> [width] [scheme]
import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out, w = "1440", scheme = "light"] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); let errs = 0;
const p = await b.newPage({ viewport: { width: +w, height: w === "390" ? 844 : 900 }, colorScheme: scheme });
p.on("pageerror", (e) => { errs++; console.log("ERR", e.message); });
const shot = (n) => p.screenshot({ path: `${out}/rail-${w}-${scheme}-${n}.png` });
await p.goto(`file://${file}?sample&today=2026-11-12#/launches`); await p.waitForTimeout(300);
await p.evaluate(() => store.set("n3Fit", "rail"));
await p.goto(`file://${file}?sample&today=2026-11-12#/new`); await p.reload(); await p.waitForTimeout(600);
const rail = () => p.evaluate(() => [...document.querySelectorAll(".n3r-s")].map((li) => `${li.querySelector(".n3r-l").textContent}:${li.className.split(" ")[1]}${li.querySelector(".n3r-sub") ? "[" + [...li.querySelectorAll(".n3r-sub li")].map((x) => x.textContent.trim() + "=" + x.className).join(",") + "]" : ""}`).join(" | "));
const side = () => p.evaluate(() => (document.querySelector(".n3c-bh")?.textContent || "") + " | foot: " + document.querySelector(".nl-fs").textContent);
// How much each step scrolls: the page (the middle) and the card on the right, beyond the window.
const fit = () => p.evaluate(() => { const m = document.querySelector(".main"), sd = document.querySelector(".n3r-side"); return `page +${Math.max(0, m.scrollHeight - m.clientHeight)}px, card +${sd ? Math.max(0, sd.scrollHeight - sd.clientHeight) : 0}px`; });
const wait = () => p.evaluate(() => document.querySelector(".nl-foot .btn.primary").classList.contains("n3-wait"));
console.log("1 rail:", await rail()); console.log("  side:", await side()); await shot("1");
await p.fill('[data-in="v1ReqName"]', "Team workspaces"); await p.click('.n3z[data-lv="feature"]'); await p.waitForTimeout(150);
console.log("  name+size, no line, waits:", await wait(), "|", await p.evaluate(() => document.querySelector(".nl-fs").textContent));
await p.fill('[data-k="line"]', "Work on the same apps with your team, in one place"); await p.waitForTimeout(200);
console.log("  after name+size waits:", await wait(), "| rail:", await rail(), "|", await fit()); await shot("1-done");
await p.click('[data-act="n3RNext"]'); await p.waitForTimeout(400);
console.log("2 rail:", await rail()); await shot("2");
await p.click('[data-act="n3RNext"]', { force: true }); await p.waitForTimeout(150);
console.log("  toast:", await p.evaluate(() => document.querySelector(".toast")?.textContent));
await p.click('[data-act="n3Aud"][data-v="all"]'); await p.click('[data-act="n3Pick"][data-f="plans"][data-v="pro"]');
await p.click('[data-act="n3Pick"][data-f="plat"][data-v="web"]'); await p.click('[data-act="n3Reg"][data-v="all"]'); await p.waitForTimeout(150);
console.log("  after who waits:", await wait(), "|", await fit()); await shot("2-done");
await p.click('[data-act="n3RNext"]'); await p.waitForTimeout(400); console.log("3 rail:", await rail(), "| side:", await side()); await shot("3");
await p.click('[data-act="v1PickDay"][data-iso="2026-12-15"]'); await p.waitForTimeout(300); console.log("  side after day:", await side(), "|", await fit()); await shot("3-day");
await p.click('[data-act="n3RNext"]'); await p.waitForTimeout(500); console.log("4 rail:", await rail(), "| side:", await side(), "|", await fit()); await shot("4");
const before = await p.evaluate(() => document.querySelectorAll(".n3r-tl .tv-r:not(.ghost):not(.off)").length);
await p.evaluate(() => document.querySelector('.n3r-tl .tv-r .n3-sw input').click()); await p.waitForTimeout(250);
console.log("  switch off one:", before, "→", await p.evaluate(() => document.querySelectorAll(".n3r-tl .tv-r:not(.ghost):not(.off)").length), "| right card preview:", !!(await p.$(".n3r-side .n3r-stage")));
await p.evaluate(() => document.querySelector('.n3r-tl [data-act="v1PkPv"]')?.click()); await p.waitForTimeout(250); console.log("  Preview opens pop-up:", await p.evaluate(() => S.modal && S.modal.kind)); await p.evaluate(() => { S.modal = null; render(); });

await p.click('.n3r-s [data-act="n3RGo"][data-s="0"]'); await p.waitForTimeout(300); console.log("  back to 1 keeps answers:", await p.evaluate(() => S.req.name), "|", await rail());
await p.click('.n3r-s [data-act="n3RGo"][data-s="3"]'); await p.waitForTimeout(300);
await p.click('[data-act="v1ReqCreate"]'); await p.waitForTimeout(400); console.log("created:", await p.evaluate(() => location.hash));
console.log(errs ? `${errs} errors` : "no errors"); await b.close();
