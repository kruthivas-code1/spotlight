// Typing in a modal must not replay its entrance or stack copies.
import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); let errs = 0;
const p = await (await b.newContext({ viewport: { width: 1512, height: 900 } })).newPage(); p.on("pageerror", (e) => { errs++; console.log("ERR", e.message); });
await p.goto(`file://${file}?today=2026-11-12#/launches`); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(600);
await p.click('[data-act="v1OnbNext"]'); await p.waitForTimeout(500);
await p.evaluate(() => { window.__adds = 0; new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType === 1 && (n.matches(".scrim") || n.querySelector?.(".scrim"))) window.__adds++; }))).observe(document.body, { childList: true, subtree: true }); });
await p.click('[data-in="v1OnbName"]'); await p.keyboard.type("Priya Shah", { delay: 40 }); await p.waitForTimeout(60);
const st = await p.evaluate(() => ({ scrims: document.querySelectorAll(".scrim").length, leaving: document.querySelectorAll(".scrim.sc-leave").length, adds: window.__adds, running: document.getAnimations().filter((a) => a.playState === "running" && a.effect?.target?.closest?.(".scrim")).map((a) => a.animationName).join(","), value: document.querySelector('[data-in="v1OnbName"]').value, focus: document.activeElement?.dataset?.in }));
console.log(JSON.stringify(st)); await p.screenshot({ path: `${out}/onbtype.png` });
await p.waitForTimeout(500); console.log("settled scrims:", await p.evaluate(() => document.querySelectorAll(".scrim").length));
// a step change still fades
await p.click('[data-act="v1OnbTeam"][data-t="Marketing"]'); await p.click('[data-act="v1OnbDoes"][data-v="make"]'); await p.waitForTimeout(50);
console.log("after chip clicks, running:", await p.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").map((a) => a.animationName).join(",") || "none"));
await p.waitForTimeout(400); await p.click('[data-act="v1OnbNext"]'); await p.waitForTimeout(30);
console.log("step change, running:", await p.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").map((a) => a.animationName).join(",") || "none"));
// event modal typing
await p.evaluate(() => { ACT.v1OnbSkip(); render(); }); await p.waitForTimeout(400);
await p.click('[data-act="v1EvNew"]'); await p.waitForTimeout(500); await p.click('[data-in="v1EvName"]'); await p.keyboard.type("Webinar", { delay: 40 }); await p.waitForTimeout(40);
console.log("event modal typing, running:", await p.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").map((a) => a.animationName).join(",") || "none"), "| scrims", await p.evaluate(() => document.querySelectorAll(".scrim").length));
console.log("errors", errs); await b.close();
