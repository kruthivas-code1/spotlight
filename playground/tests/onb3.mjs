// Onboarding (27 Nov): Welcome (no progress, no Skip, one centred button, a two-line line) → What it is → How Spotlight
// works → About you (last; Start planning closes it). Every screen is the same size.
//   node tests/onb3.mjs <abs dist file> <outdir> [width] [dark]
import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out, w = "1440", dark = ""] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); const p = await b.newPage({ viewport: { width: +w, height: +w < 500 ? 844 : 900 } });
const errs = []; p.on("pageerror", (e) => errs.push(e.message));
await p.goto(`file://${file}?today=2026-11-12#/launches`); await p.evaluate((dark) => { localStorage.clear(); if (dark) store.set("theme", "dark"); }, dark);
await p.reload(); await p.waitForTimeout(900);
const tag = `${w}${dark ? "d" : ""}`, shot = async (n) => { await p.waitForTimeout(450); await p.screenshot({ path: `${out}/onb3-${n}-${tag}.png` }); };
const look = () => p.evaluate(() => { const m = document.querySelector(".modal.onb"); if (!m) return null; const r = m.getBoundingClientRect(), f = m.querySelector(".onb-foot"), btn = f.querySelector(".btn.primary").getBoundingClientRect(), wp = m.querySelector(".onb-wel p");
  return { h: Math.round(r.height), w: Math.round(r.width), title: m.querySelector("h2")?.textContent, dots: !!m.querySelector(".onb-dots"), dotsLeft: m.querySelector(".onb-dots") ? Math.round(m.querySelector(".onb-dots").getBoundingClientRect().left - r.left) : null, skip: !!m.querySelector("[data-act=v1OnbSkip]"), back: !!m.querySelector("[data-act=v1OnbBack]"), ctaCentred: Math.abs(btn.left + btn.width / 2 - (r.left + r.width / 2)) < 2, sublineLines: wp ? Math.round(wp.getBoundingClientRect().height / parseFloat(getComputedStyle(wp).lineHeight)) : null, minute: m.textContent.includes("about a minute") }; });
const steps = [];
steps.push(await look()); await shot(0);
await p.click(".onb-foot .btn.primary"); steps.push(await look()); await shot(1);
await p.click(".onb-foot .btn.primary"); steps.push(await look()); await shot(2);
await p.click(".onb-foot .btn.primary"); steps.push(await look()); await shot(3);
await p.click(".onb-foot .btn.primary"); const blocked = await p.evaluate(() => S.onb.step);
await p.fill('[data-in="v1OnbName"]', "Priya Shah"); await p.click('[data-act="v1OnbTeam"]'); await p.waitForTimeout(200); await shot("3b");
await p.click(".onb-foot .btn.primary"); await p.waitForTimeout(300);
const done = await p.evaluate(() => [!!document.querySelector(".modal.onb"), store.get("onboarded")]);
console.log(tag, JSON.stringify({ steps, stayedOnAboutWhenEmpty: blocked === 3, closedAfter: done }), errs.length ? errs : "no errors");
await b.close();
