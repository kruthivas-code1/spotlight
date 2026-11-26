// Onboarding (26 Nov): welcome, what it is, about you (name, team or Other), how it works; closes on Start planning.
//   node tests/onb2.mjs <abs dist file> <outdir> [width] [dark]
import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out, w = "1440", dark = ""] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); const p = await b.newPage({ viewport: { width: +w, height: +w < 500 ? 844 : 900 } });
const errs = []; p.on("pageerror", (e) => errs.push(e.message));
// A new team's first visit: empty Spotlight, not onboarded yet.
await p.goto(`file://${file}?today=2026-11-12#/launches`); await p.evaluate((dark) => { localStorage.clear(); if (dark) store.set("theme", "dark"); }, dark);
await p.reload(); await p.waitForTimeout(900);
const tag = `${w}${dark ? "d" : ""}`, shot = async (n) => { await p.waitForTimeout(500); await p.screenshot({ path: `${out}/onb-${n}-${tag}.png` }); };
const has = !!(await p.$(".modal.onb")); await shot(0);
await p.click('.onb-foot .btn.primary'); await shot(1);
await p.click('.onb-foot .btn.primary'); await shot("2a");
await p.click('.onb-foot .btn.primary'); const blocked = await p.evaluate(() => S.onb.step);
await p.fill('[data-in="v1OnbName"]', "Priya Shah"); await p.click('[data-act="v1OnbOther"]'); await p.waitForTimeout(200);
await p.fill('.onb-otheri', "Growth"); await shot(2);
await p.click('.onb-foot .btn.primary'); await shot(3);
const role = await p.evaluate(() => [S.role, store.get("role")]);
await p.click('.onb-foot .btn.primary'); await p.waitForTimeout(300);
const done = await p.evaluate(() => [!!document.querySelector(".modal.onb"), store.get("onboarded")]);
console.log(tag, { opened: has, stayedOnAboutWhenEmpty: blocked === 2, role, closedAfter: done }, errs.length ? errs : "no errors");
await b.close();
