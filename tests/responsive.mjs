// Responsive audit: every main screen at five widths. Flags a page that scrolls sideways, anything sticking out
// past the page area, and inputs squeezed too narrow to use. Screenshots for the ones that fail.
//   node tests/responsive.mjs dist/test.html <outdir> [routes-filter]
import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out, only = ""] = process.argv.slice(2);
const WIDTHS = [1366, 1280, 1024, 768, 390];
const ROUTES = [
  ["overview", "#/launches", {}], ["mine", "#/mine", {}], ["budget", "#/budget", {}], ["results", "#/results", {}],
  ["playbook", "#/playbook", {}], ["rules", "#/playbook/rules", {}], ["limits", "#/playbook/limits", {}],
  ["launch", "#/l/sma", {}], ["plan", "#/l/black-friday/plan", {}], ["lresults", "#/l/connectors/results", {}],
  ["new", "#/new", {}], ["new-rail", "#/new", { n3Fit: "rail" }], ["settings", "#/settings/profile", {}], ["people", "#/settings/people", {}], ["how", "#/how", {}],
].filter(([id]) => !only || only.split(",").includes(id));
const b = await chromium.launch({ channel: "chrome" }); let bad = 0, errs = 0;
for (const [id, hash, st] of ROUTES) for (const w of WIDTHS) {
  const p = await b.newPage({ viewport: { width: w, height: w === 390 ? 844 : 860 } }); p.on("pageerror", (e) => { errs++; console.log(id, w, "ERR", e.message); });
  await p.goto(`file://${file}?sample&today=2026-11-12#/launches`); await p.evaluate((st) => { store.set("onboarded", true); store.set("n3Fit", "current"); for (const [k, v] of Object.entries(st)) store.set(k, v); }, st);
  await p.goto(`file://${file}?sample&today=2026-11-12${hash}`); await p.reload(); await p.waitForTimeout(350);
  const r = await p.evaluate(() => {
    const m = document.querySelector(".main"), mr = m.getBoundingClientRect(), issues = [];
    if (m.scrollWidth > m.clientWidth + 2) issues.push(`page scrolls sideways by ${m.scrollWidth - m.clientWidth}px`);
    const pick = (el) => (el.className && typeof el.className === "string" ? el.className.split(" ")[0] : el.tagName.toLowerCase());
    // Anything visible poking out past the page area (ignoring things inside a sideways scroller on purpose).
    const scrollers = (el) => { for (let x = el.parentElement; x && x !== m; x = x.parentElement) { const s = getComputedStyle(x); if (/(auto|scroll|hidden)/.test(s.overflowX)) return true; } return false; };
    let poke = 0; const pokers = new Set();
    for (const el of m.querySelectorAll("*")) { const rr = el.getBoundingClientRect(); if (!rr.width || !rr.height) continue; if (rr.right > mr.right + 2 && !scrollers(el)) { poke++; if (pokers.size < 4) pokers.add(pick(el)); } }
    if (poke) issues.push(`${poke} sticking out (${[...pokers].join(", ")})`);
    let tiny = 0; const tinies = new Set();
    for (const el of m.querySelectorAll("input:not([type=checkbox]):not([type=file]):not([type=radio]), textarea, select")) { const rr = el.getBoundingClientRect(); if (rr.width && rr.width < (el.tagName === "SELECT" ? 88 : 120)) { tiny++; tinies.add(el.getAttribute("aria-label") || el.dataset.in || "input"); } }
    if (tiny) issues.push(`${tiny} squeezed inputs (${[...tinies].slice(0, 3).join(", ")})`);
    return issues;
  });
  if (r.length) { bad++; console.log(`${id} @${w}: ${r.join(" · ")}`); await p.screenshot({ path: `${out}/resp-${id}-${w}.png` }); }
  await p.close();
}
console.log(bad ? `${bad} screen/width pairs with issues` : "all responsive"); console.log(errs ? `${errs} errors` : "no errors"); await b.close();
