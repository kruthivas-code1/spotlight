import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); let errs = 0;
const p = await b.newPage({ viewport: { width: 1512, height: 900 } }); p.on("pageerror", (e) => { errs++; console.log("ERR", e.message); });
await p.goto(`file://${file}?today=2026-11-12#/launches`); await p.waitForTimeout(700);
console.log("empty default:", await p.evaluate(() => EMPTY), "| onboarding:", !!(await p.$(".onb")));
await p.screenshot({ path: `${out}/after-onb.png` });
await p.evaluate(() => { ACT.v1OnbSkip(); render(); }); await p.waitForTimeout(150); // About you is required, so there is no Skip until it is filled
await p.screenshot({ path: `${out}/after-empty-home.png` });
await p.keyboard.press("Meta+k"); await p.waitForTimeout(250); console.log("⌘K sheet:", !!(await p.$(".ctl")));
await p.keyboard.press("Escape");
await p.goto(`file://${file}?today=2026-11-12#/new`); await p.waitForTimeout(500);
await p.fill('[data-in="v1ReqName"]', "Team workspaces"); await p.waitForTimeout(100);
await p.screenshot({ path: `${out}/after-new.png` });
// Four steps: what and who, day, plan and words, preview.
await p.click('.n3-opt[data-lv="feature"]'); await p.waitForTimeout(150);
await p.click('[data-act="n3Aud"][data-v="all"]'); await p.click('[data-act="n3Pick"][data-f="plans"][data-v="pro"]'); await p.click('[data-act="n3Pick"][data-f="plat"][data-v="web"]'); await p.click('[data-act="n3Reg"][data-v="all"]'); await p.waitForTimeout(150);
await p.click('[data-act="n3Next"]'); await p.waitForTimeout(250);
await p.click('.dv-best [data-act="v1PickDay"]'); await p.waitForTimeout(200); await p.click('[data-act="n3Next"]'); await p.waitForTimeout(250);
await p.click('[data-act="n3Next"]'); await p.waitForTimeout(250);
await p.click('[data-act="v1ReqCreate"]'); await p.waitForTimeout(400);
console.log("created:", await p.evaluate(() => location.hash));
console.log(errs ? `${errs} errors` : "no errors"); await b.close();
