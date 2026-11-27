// After Create (27 Nov): confetti, the calendar behind with the new launch, and a modal saying what happened, with
// a button to the launch's Overview.
//   node tests/created.mjs <abs dist file> <outdir> [width] [dark]
import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out, w = "1440", dark = ""] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); const p = await b.newPage({ viewport: { width: +w, height: +w < 500 ? 844 : 900 } });
const errs = []; p.on("pageerror", (e) => errs.push(e.message));
await p.goto(`file://${file}?sample&today=2026-11-12#/new`); await p.evaluate((d) => { localStorage.clear(); store.set("onboarded", true); if (d) store.set("theme", "dark"); }, dark); await p.reload(); await p.waitForTimeout(800);
await p.evaluate(() => { ACT.ctlRun({ dataset: { id: "new-plan" } }); render(); }); await p.waitForTimeout(500);
await p.click('[data-act="v1ReqCreate"]'); await p.waitForTimeout(450);
const mid = await p.evaluate(() => ({ hash: location.hash, modal: S.modal && S.modal.kind, confetti: !!document.querySelector(".cr-cf"), title: document.querySelector(".modal.cr h2")?.textContent, rows: [...document.querySelectorAll(".cr-l b")].map((x) => x.textContent) }));
await p.screenshot({ path: `${out}/created-${w}${dark}.png` });
await p.waitForTimeout(2400);
const gone = await p.evaluate(() => !document.querySelector(".cr-cf"));
await p.click(".modal.cr .btn.primary"); await p.waitForTimeout(600);
const after = await p.evaluate(() => [location.hash, !!document.querySelector(".modal.cr")]);
console.log(`${w}${dark}`, JSON.stringify({ mid, confettiGone: gone, after }), errs.length ? errs : "no errors");
await b.close();
