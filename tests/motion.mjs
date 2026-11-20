// Modals: Emergent's dialog in (fade + rise on the spring), a 220ms fade out; the logo's bar rises to the right.
import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); let errs = 0;
const p = await (await b.newContext({ viewport: { width: 1512, height: 900 } })).newPage(); p.on("pageerror", (e) => { errs++; console.log("ERR", e.message); });
await p.goto(`file://${file}?sample&today=2026-11-12#/launches`); await p.evaluate(() => localStorage.setItem("spotlight:onboarded", "true")); await p.reload(); await p.waitForTimeout(500);
await p.click('[data-act="v1EvNew"]'); await p.waitForTimeout(30);
console.log("in:", await p.evaluate(() => { const s = document.querySelector(".scrim"), m = s.querySelector(".modal"); return getComputedStyle(s).animationName + " " + getComputedStyle(s).animationDuration + " | " + getComputedStyle(m).animationName + " " + getComputedStyle(m).animationDuration + " " + getComputedStyle(m).animationTimingFunction; }));
await p.screenshot({ path: `${out}/motion-in-30ms.png` });
await p.waitForTimeout(500);
const id = await p.evaluate(() => { window.__m = document.querySelector(".modal"); return 1; });
await p.fill('[data-in="v1EvName"]', "Partner webinar"); await p.waitForTimeout(100);
console.log("same modal after typing:", await p.evaluate(() => window.__m === document.querySelector(".scrim:not(.sc-leave) .modal")), "| replays in-animation:", await p.evaluate(() => document.querySelector(".modal").getAnimations().some((a) => a.playState === "running")));
await p.keyboard.press("Escape"); await p.waitForTimeout(40);
console.log("closing ghost:", await p.evaluate(() => { const g = document.querySelector(".scrim.sc-leave"); return g ? getComputedStyle(g).animationName + " " + getComputedStyle(g).pointerEvents : "none"; }));
await p.screenshot({ path: `${out}/motion-out-40ms.png` });
await p.waitForTimeout(400); console.log("after 440ms, scrims left:", await p.evaluate(() => document.querySelectorAll(".scrim").length));
// closing with the Close button too
await p.click('[data-act="v1EvNew"]'); await p.waitForTimeout(450); await p.click('.ev-m [data-act="closeModal"]'); await p.waitForTimeout(40);
console.log("close button ghost:", !!(await p.$(".scrim.sc-leave"))); await p.waitForTimeout(400); console.log("gone:", await p.evaluate(() => document.querySelectorAll(".scrim").length === 0));
// onboarding step change: fade only
await p.evaluate(() => { localStorage.removeItem("spotlight:onboarded"); V1.protoRun("onboarding"); render(); }); await p.waitForTimeout(450);
await p.click('[data-act="v1OnbNext"]'); await p.waitForTimeout(20);
console.log("onboarding step:", await p.evaluate(() => getComputedStyle(document.querySelector(".onb-body")).animationName), "| transform:", await p.evaluate(() => getComputedStyle(document.querySelector(".onb-body")).transform));
const logo = await p.$(".side .brand svg, .sb-top svg"); await logo.screenshot({ path: `${out}/motion-logo.png` });
console.log("errors", errs); await b.close();
