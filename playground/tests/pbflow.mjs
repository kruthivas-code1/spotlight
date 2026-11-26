// The playbook as one timeline: sizes on top, every touchpoint by its day, drawers open, rules keep the side list.
//   node tests/pbflow.mjs <abs dist file> <outdir> [width] [dark]
import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out, w = "1440", dark = ""] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); const p = await b.newPage({ viewport: { width: +w, height: +w < 500 ? 844 : 900 } });
const errs = []; p.on("pageerror", (e) => errs.push(e.message));
await p.goto(`file://${file}?sample&today=2026-11-12#/launches`); await p.evaluate((dark) => { store.set("onboarded", true); store.set("pbLook", "current"); if (dark) store.set("theme", "dark"); }, dark);
await p.goto(`file://${file}?sample&today=2026-11-12#/playbook`); await p.reload(); await p.waitForTimeout(500);
const tag = `${w}${dark ? "d" : ""}`;
await p.screenshot({ path: `${out}/pbt-top-${tag}.png` });
await p.evaluate(() => document.querySelector(".main").scrollTo(0, 560)); await p.waitForTimeout(300); await p.screenshot({ path: `${out}/pbt-mid-${tag}.png` });
const info = await p.evaluate(() => ({ cards: document.querySelectorAll(".pbt-c").length, groups: [...document.querySelectorAll(".pbt-gh b")].slice(0, 6).map((x) => x.textContent), secs: [...document.querySelectorAll(".pbt-st h2")].map((x) => x.textContent), sideways: document.querySelector(".main").scrollWidth - document.querySelector(".main").clientWidth }));
await p.click('[data-v="feature"]'); await p.waitForTimeout(300); const feat = await p.evaluate(() => document.querySelectorAll(".pbt-c").length);
await p.click(".pbt-c"); await p.waitForTimeout(300); const drawer = !!(await p.$(".drawer.pp"));
await p.goto(`file://${file}?sample&today=2026-11-12#/playbook/rules`); await p.waitForTimeout(300); const rules = !!(await p.$(".pb5-nav"));
console.log(tag, JSON.stringify(info), "feature cards:", feat, "drawer:", drawer, "rules page with nav:", rules, errs.length ? errs : "no errors");
await b.close();
