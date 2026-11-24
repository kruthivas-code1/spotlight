// Batch 1 flows: postpone, cancel, remove + restore, size change preview + undo, priority follows size, after launch day.
import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const out = process.argv[2], today = process.argv[3] || "2026-11-12";
const f = `file:///Users/kruthivas/Spotlight/production/dist/test.html?sample&today=${today}`;
const b = await chromium.launch({ channel: "chrome" }); let errs = 0;
const page = async (w = 1366, role = "admin") => { const p = await b.newPage({ viewport: { width: w, height: w === 390 ? 844 : 900 } }); p.on("pageerror", (e) => { errs++; console.log("ERR", e.message); });
  await p.goto(f + "#/launches"); await p.evaluate((role) => { store.set("onboarded", true); store.set("pbRole", role); }, role); await p.reload(); await p.waitForTimeout(300); return p; };
const go = async (p, h) => { await p.evaluate((h) => (location.hash = h), h); await p.waitForTimeout(300); };
const act = async (p, sel) => { await p.evaluate((sel) => { const el = document.querySelector(sel); if (!el) throw new Error("no " + sel); el.click(); }, sel); await p.waitForTimeout(250); };
const txt = (p, sel) => p.evaluate((sel) => { const e = document.querySelector(sel); return e ? e.innerText.replace(/\s+/g, " ").trim() : null; }, sel);
const shot = (p, n) => p.screenshot({ path: `${out}/life-${n}.png` });

let p = await page();
await go(p, "#/l/sma"); await act(p, '[data-act="v1Menu"][data-m="launch"]');
console.log("menu:", await p.evaluate(() => [...document.querySelectorAll(".mn-pop [role=menuitem]")].map((x) => x.textContent).join(" | ")));
await shot(p, "menu");
// Size change: preview
await act(p, '.mn-pop [data-act="planEdit"]');
console.log("save before change:", await txt(p, '[data-act="planSave"]'), await p.evaluate(() => document.querySelector('[data-act="planSave"]').disabled));
await act(p, '[data-act="planLevel"][data-lv="improvement"]');
console.log("diff:", await txt(p, ".pe-diff"), "| save:", await txt(p, '[data-act="planSave"]'));
await shot(p, "diff");
await act(p, '[data-act="planSave"]');
console.log("after save head:", await txt(p, ".vh-meta"), "| toast:", await txt(p, ".toast"), "| kit:", await p.evaluate(() => kitFor(launchById("sma")).length));
await act(p, '.toast [data-act="v1PlanUndo"]');
console.log("after undo head:", await txt(p, ".vh-meta"), "| kit:", await p.evaluate(() => kitFor(launchById("sma")).length));
// Priority set by hand stays
await p.evaluate(() => { ACT.v1SetPrio({ dataset: { id: "sma", p: "P1" } }); render(); });
await p.evaluate(() => { ACT.planEdit({ dataset: { id: "sma" } }); render(); }); await act(p, '[data-act="planLevel"][data-lv="feature"]');
console.log("diff with hand prio:", await txt(p, ".pe-diff")); await act(p, '[data-act="planSave"]'); console.log("head:", await txt(p, ".vh-meta"));
await act(p, '.toast [data-act="v1PlanUndo"]');
// Postpone
await go(p, "#/l/ads"); await act(p, '[data-act="v1Menu"][data-m="launch"]'); await act(p, '.mn-pop [data-k="postpone"]');
console.log("postpone ask:", await txt(p, ".lf-m .modal-head")); await shot(p, "postpone");
await p.fill('[data-in="v1LifeWhy"]', "waiting on pricing"); await act(p, '[data-act="v1LifeDo"]');
console.log("postponed head:", await txt(p, ".vh-meta"), "| toast:", await txt(p, ".toast"));
// Cancel
await go(p, "#/l/video-fest"); await act(p, '[data-act="v1Menu"][data-m="launch"]'); await act(p, '.mn-pop [data-k="cancel"]'); await shot(p, "cancel");
await act(p, '[data-act="v1LifeDo"]');
console.log("after cancel:", await p.evaluate(() => location.hash), "| in sidebar:", await p.evaluate(() => !!document.querySelector('aside a[href="#/l/video-fest"]')), "| toast:", await txt(p, ".toast"));
await go(p, "#/l/video-fest"); console.log("cancelled page:", await txt(p, ".lf-away")); await shot(p, "cancelled");
// Remove + restore from settings
await go(p, "#/l/flash"); await act(p, '[data-act="v1Menu"][data-m="launch"]'); await act(p, '.mn-pop [data-k="remove"]'); await act(p, '[data-act="v1LifeDo"]');
await go(p, "#/settings/people"); console.log("settings list:", await txt(p, ".st-park")); await shot(p, "settings");
await act(p, '.st-pr [data-act="v1LifeRestore"][data-id="flash"]'); console.log("restored →", await p.evaluate(() => location.hash), !!(await p.evaluate(() => launchById("flash"))));
// Unknown id
await go(p, "#/l/nope-123"); console.log("unknown:", await txt(p, "h1"));
await p.close();
// After launch day (today 24 Nov): sma's 19 Nov has passed
p = await (async () => { const q = await b.newPage({ viewport: { width: 1366, height: 900 } }); q.on("pageerror", (e) => { errs++; console.log("ERR", e.message); }); await q.goto(`file:///Users/kruthivas/Spotlight/production/dist/test.html?sample&today=2026-11-24#/launches`); await q.evaluate(() => { store.set("onboarded", true); store.set("pbRole", "admin"); }); await q.reload(); await q.waitForTimeout(300); return q; })();
await go(p, "#/l/sma"); console.log("check-in:", await txt(p, ".lf-in"), "| needs action has Decide:", await p.evaluate(() => /Decide/.test(document.querySelector(".lo-act")?.innerText || "")), "| results line:", await txt(p, ".lo-res .ch .faint"));
await shot(p, "checkin");
await act(p, '[data-act="v1LifeOut"]'); console.log("after out:", await txt(p, ".vh"), "| results line:", await txt(p, ".lo-res .ch .faint"), "| check-in gone:", !(await p.$(".lf-in")));
await p.close();
// Viewer: no lifecycle items, check-in without buttons
p = await page(1366, "member"); await go(p, "#/l/sma");
console.log("viewer menu btn:", !!(await p.$('[data-act="v1Menu"][data-m="launch"]')));
if (await p.$('[data-act="v1Menu"][data-m="launch"]')) { await act(p, '[data-act="v1Menu"][data-m="launch"]'); console.log("viewer menu:", await p.evaluate(() => [...document.querySelectorAll(".mn-pop [role=menuitem]")].map((x) => x.textContent).join(" | "))); }
await p.close();
// Phone
p = await page(390); await go(p, "#/l/sma"); await p.evaluate(() => { ACT.planEdit({ dataset: { id: "sma" } }); render(); }); await act(p, '[data-act="planLevel"][data-lv="improvement"]'); await shot(p, "diff-phone"); await p.close();
console.log(errs ? `${errs} errors` : "no errors"); await b.close();
