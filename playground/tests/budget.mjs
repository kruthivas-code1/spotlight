import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out, w = "1512", scheme = "light"] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); let errs = 0;
const ctx = await b.newContext({ viewport: { width: +w, height: w === "390" ? 844 : 900 }, colorScheme: scheme }); const p = await ctx.newPage(); p.on("pageerror", (e) => { errs++; console.log("ERR", e.message); });
// This test covers the previous, weeks layout (⌘K › Message budget › Layout); tests/budget2.mjs covers By channel.
await p.goto(`file://${file}?sample&today=2026-11-12#/budget`); await p.evaluate(() => store.set("mbLook", "weeks")); await p.reload(); await p.waitForTimeout(500);
const tag = `${w}-${scheme}`;
await p.screenshot({ path: `${out}/mb-${tag}-1.png` });
console.log(tag, await p.evaluate(() => ({ stats: [...document.querySelectorAll(".mb-stats > span")].map((s) => s.innerText.replace(/\n/g, " ")).join(" | "), weeks: [...document.querySelectorAll(".mb-wk")].map((x) => x.querySelector(".mb-wl b").textContent + " " + x.querySelector(".mb-meter b").textContent + (x.classList.contains("on") ? "*" : "")).join(", "), quiet: [...document.querySelectorAll(".mb-quiet")].map((x) => x.textContent.trim()).join(" / "), detail: document.querySelector(".mb-detail .mb-h").innerText.replace(/\n/g, " · ") })));
await p.click('.mb-wk:not(.on)'); await p.waitForTimeout(200); console.log("pick week →", await p.evaluate(() => document.querySelector(".mb-detail .mb-h b").textContent));
const sw = await p.$('.mb-q .sw'); await sw.click(); await p.waitForTimeout(300);
console.log("queue on:", await p.evaluate(() => [...document.querySelectorAll(".mb-stats > span")].map((s) => s.innerText.replace(/\n/g, " ")).join(" | ")));
await p.click('[data-act="v1Cohort"][data-c="everyone"]'); await p.waitForTimeout(200);
await p.screenshot({ path: `${out}/mb-${tag}-2.png` });
console.log("hscroll:", await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), errs ? `${errs} errors` : "no errors"); await b.close();
