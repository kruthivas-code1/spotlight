// ⌘K's controls hold across Sample and Empty, the layout is the same in both, and nothing listed does nothing (1 Dec).
//   node tests/controls.mjs <abs dist/spotlight.html> <outdir>
import { createRequire } from "node:module";
const { chromium } = createRequire("/Users/kruthivas/Emergent-Dc/package.json")("playwright");
const [f, out] = process.argv.slice(2), b = await chromium.launch({ channel: "chrome" });
let n = 0, bad = 0; const errs = [];
const ok = (t, c, g) => { n++; if (!c) { bad++; console.log("FAIL", t, JSON.stringify(g)?.slice(0, 500)); } };
const fresh = async (w = 1440) => {
  const p = await (await b.newContext({ viewport: { width: w, height: 900 } })).newPage(); p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(`file://${f}?today=2026-11-12#/launches`);
  await p.evaluate(() => { localStorage.setItem("spotlight-empty:onboarded", "true"); store.set("role", "Marketing"); });
  await p.reload(); await p.waitForTimeout(400); return p;
};
const tab = async (p, t) => { if (!(await p.$(".ctl"))) await p.keyboard.press("Meta+k"); await p.click(`.ctl [role=tab][data-t="${t}"]`); await p.waitForTimeout(60); };
const toData = async (p) => { await tab(p, "panel"); await Promise.all([p.waitForNavigation(), p.click('.ctl-tile[data-s="data"]')]); await p.waitForTimeout(450); };
const top = (p) => p.evaluate(() => [...document.querySelector(".hm-top").children].map((x) => { const r = x.getBoundingClientRect(); return [x.className.split(" ")[0], Math.round(r.left), Math.round(r.width)].join(); }).join(" | "));
const set = (p, id, v) => p.evaluate(([i, v]) => { ACT.ctlSet({ dataset: { s: i, v } }); render(); }, [id, v]);
const list = async (p) => { await tab(p, "app"); return p.$$eval(".ctl-set .grow", (x) => x.map((e) => e.textContent)); };

let p = await fresh();
ok("starts empty, side card right", await p.evaluate(() => EMPTY && S.ovSide === "right" && !!document.querySelector(".hm-up") && !document.querySelector(".up-left")));
for (const side of ["right", "left", "current"]) {
  await tab(p, "app"); await set(p, "ovside", side); await p.waitForTimeout(100);
  const a = await top(p), was = await p.evaluate(() => EMPTY); await toData(p);
  ok(`${side} holds and sits the same`, (await p.evaluate(() => S.ovSide)) === side && a === (await top(p)) && was !== (await p.evaluate(() => EMPTY)), [a, await top(p)]);
  await p.screenshot({ path: `${out}/ctl-${side}-${was ? "sample" : "empty"}.png` });
}
// Every control set in one data is the same in the other, both ways.
const V = { pblook: "simple", wklook: "fixed", mbpage: "page", mblook: "weeks", n3fit: "current", n3bar: "line", lpcal: "timeline", lplook: "previous", tllook: "previous", welbg: "dots", slack: "on", linear: "sample", moe: "off", nlflow: "previous", "what-layout": "current", brand: "green", theme: "dark", view: "editor", team: "Support" };
const read = (q) => q.evaluate(() => [S.pbLook, S.wkLook, S.mbPage, S.mbLook, S.n3Fit, S.n3Bar, S.lpCal, S.lpLook, S.tlLook, S.welBg, S.set.slack, S.conn.linear, S.conn.moe, S.nlFlow, S.whatV, store.get("brand"), S.theme, S.pbRole, S.role].join());
const want = ["simple", "fixed", "page", "weeks", "current", "line", "timeline", "previous", "previous", "dots", true, "sample", "off", "previous", "current", "green", "dark", "editor", "Support"].join();
for (const first of ["empty", "sample"]) {
  const q = await fresh(); if (first === "sample") await toData(q);
  await tab(q, "app"); for (const [k, v] of Object.entries(V)) await set(q, k, v);
  await toData(q); const g = await read(q); ok(`every control set in ${first} holds in the other`, g === want, [g, want]); await q.close();
}
p = await fresh();
await p.evaluate(() => { location.hash = "#/playbook"; }); await toData(p); ok("Data keeps your page", (await p.evaluate(() => location.hash)) === "#/playbook");
await p.evaluate(() => { location.hash = "#/l/sma"; }); await toData(p); ok("from a launch, to the Overview", (await p.evaluate(() => location.hash)) === "#/launches");
// Only what does something is listed.
let L = await list(p); console.log(L.length, "settings:", L.join(" · "));
ok("hidden while they do nothing", !["Step bar", "What step", "Message budget page", "Timeline", "Network"].some((x) => L.includes(x)), L);
await p.screenshot({ path: `${out}/ctl-settings.png` });
await set(p, "n3fit", "current"); ok("step bar shows with its layout", (await list(p)).includes("Step bar"));
await set(p, "n3fit", "rail"); await set(p, "mbpage", "page"); ok("budget layout shows with its page", (await list(p)).includes("Message budget page"));
await set(p, "lplook", "previous"); L = await list(p); ok("timeline, not second view, with five tabs", L.includes("Timeline") && !L.includes("Plan's second view"), L);
await set(p, "nlflow", "previous"); L = await list(p); ok("previous flow", L.includes("What step") && !L.includes("Step bar"), L);
await p.click(".ctl-foot [data-act=ctlReset]"); await p.waitForTimeout(500);
L = await list(p); ok("reset all", !L.includes("What step") && (await p.evaluate(() => S.ovSide)) === "right", L);
for (let i = 0; i < L.length; i++) { await p.click(`.ctl-set[data-i="${i}"]`); const h = await p.textContent(".ctl-detail h3"); ok(`row ${L[i]}`, h === L[i], h); }
await tab(p, "panel"); await p.screenshot({ path: `${out}/ctl-panel.png` });
ok("no row says what a tile says", await p.evaluate(() => { const t = [...document.querySelectorAll(".ctl-tile b")].map((x) => x.textContent); return ![...document.querySelectorAll(".ctl-prow b")].some((x) => t.includes(x.textContent)); }));
await tab(p, "goto"); await p.screenshot({ path: `${out}/ctl-goto.png` }); ok("four tabs", (await p.$$(".ctl [role=tab]")).length === 4);
await p.fill("[data-ctl-q]", "side card"); ok("search finds a setting", /Side card/.test(await p.textContent(".ctl-results"))); await p.screenshot({ path: `${out}/ctl-search.png` });
await p.fill("[data-ctl-q]", "zzz"); ok("search says nothing matches", /Nothing matches/.test(await p.textContent(".ctl")));
// Every flow step opens.
await tab(p, "flows"); const ids = await p.$$eval(".ctl-step", (x) => x.map((e) => e.dataset.id));
for (const id of ids) { await p.goto("about:blank"); await p.goto(`file://${f}?today=2026-11-12&state=${id}`); await p.waitForTimeout(450); const t = await p.evaluate(() => document.body.innerText); ok(`flow ${id}`, t.length > 40 && (id === "st-404" || !/Page not found/.test(t)), t.slice(0, 80)); }
// What was kept apart before is carried over.
{ const q = await fresh(); await q.evaluate(() => { localStorage.setItem("spotlight-empty:wkLook", '"fixed"'); localStorage.setItem("spotlight-empty:ovSide", '"left"'); localStorage.setItem("spotlight:ovSide", '"right"'); }); await q.reload(); ok("an old empty choice is carried, the sample's wins", await q.evaluate(() => S.wkLook === "fixed" && S.ovSide === "right")); }
for (const w of [390, 768]) { const q = await fresh(w), a = await top(q); await toData(q); ok(`${w} the same`, a === (await top(q)) && (await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth)), [a, await top(q)]); }
ok("no errors", !errs.length, errs); console.log(bad ? `${bad} of ${n} FAILED` : `ALL ${n} PASS`); await b.close();
