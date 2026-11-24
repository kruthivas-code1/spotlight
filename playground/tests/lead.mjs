// Batch 3: leads, the weekly report, adding a touchpoint to planned launches, suggestions to the playbook's admins.
import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const out = process.argv[2];
const f = "file:///Users/kruthivas/Spotlight/playground/dist/test.html?sample&today=2026-11-12";
const b = await chromium.launch({ channel: "chrome" }); let errs = 0;
const page = async (role, w = 1366, dark = false) => { const p = await b.newPage({ viewport: { width: w, height: w === 390 ? 844 : 900 } }); p.on("pageerror", (e) => { errs++; console.log("ERR", e.message); });
  await p.goto(f + "#/launches"); await p.evaluate(([role, dark]) => { store.set("onboarded", true); store.set("pbRole", role); store.set("role", "Marketing"); store.set("theme", dark ? "dark" : "light"); }, [role, dark]); await p.reload(); await p.waitForTimeout(300); return p; };
const go = async (p, h) => { await p.evaluate((h) => (location.hash = h), h); await p.waitForTimeout(300); };
const act = async (p, sel) => { await p.evaluate((sel) => { const el = document.querySelector(sel); if (!el) throw new Error("no " + sel); el.click(); }, sel); await p.waitForTimeout(250); };
const txt = (p, sel) => p.evaluate((sel) => { const e = document.querySelector(sel); return e ? e.innerText.replace(/\s+/g, " ").trim() : null; }, sel);

let p = await page("admin");
console.log("overview rows:", await p.evaluate(() => [...document.querySelectorAll(".hr-sub")].slice(0, 3).map((x) => x.textContent).join(" | ")));
await go(p, "#/l/sma"); console.log("header:", await txt(p, ".vh-meta"));
await act(p, '[data-act="v1Menu"][data-m="launch"]'); console.log("menu:", await p.evaluate(() => [...document.querySelectorAll(".mn-pop [role=menuitem]")].map((x) => x.textContent).join(" | ")));
await act(p, '.mn-pop [data-act="v1LeadAsk"]'); console.log("lead picker:", await p.evaluate(() => [...document.querySelectorAll(".ld-p b")].map((x) => x.textContent).join(", "))); await p.screenshot({ path: `${out}/lead-picker.png` });
await act(p, '.ld-p[data-n="Sara Kim"]'); console.log("after:", await txt(p, ".vh-meta"), "| toast:", await txt(p, ".toast"));
// Weekly report
await go(p, "#/launches"); await act(p, '[data-modal="report"]'); console.log("report head:", await txt(p, ".wr-m .modal-head"));
console.log("report sections:", await p.evaluate(() => [...document.querySelectorAll(".wr-h b")].map((x) => x.textContent).join(" | ")), "| teams:", await p.evaluate(() => [...document.querySelectorAll(".wr-th")].map((x) => x.innerText.replace(/\s+/g, " ")).join(", ")));
console.log("first late rows:", await p.evaluate(() => [...document.querySelectorAll(".wr-team .wr-r")].slice(0, 2).map((x) => x.innerText.replace(/\s+/g, " ")).join(" | ")));
await p.screenshot({ path: `${out}/lead-report.png` });
console.log("slack text starts:", (await p.evaluate(() => V1.reportText())).split("\n").slice(0, 6).join(" / "));
await p.keyboard.press("Escape"); await p.evaluate(() => { S.modal = null; render(); });
// Add a touchpoint → reach question
await go(p, "#/playbook"); console.log("add tile:", !!(await p.$('[data-act="v1TpAdd"]'))); await act(p, '[data-act="v1TpAdd"]'); await act(p, '[data-act="v1TpNew"]');
await p.fill('.tf [data-k="name"]', "Webinar invite"); await p.fill('.tf [data-k="what"]', "A live walkthrough"); await act(p, '.tf [data-act="v1TfWhere"][data-v="inbox"]');
await act(p, '.tf [data-act="v1TfSave"]'); await p.waitForTimeout(300);
console.log("reach ask:", await txt(p, ".ld-m .modal-head")); await p.screenshot({ path: `${out}/lead-reach.png` });
const id = await p.evaluate(() => S.modal && S.modal.id), first = await p.evaluate(() => S.modal && S.modal.ls[0]);
await act(p, '[data-act="v1PbReach"][data-v="new"]'); console.log("only new:", await txt(p, ".toast"), "| planned launch has it:", await p.evaluate(([l, i]) => kitFor(launchById(l)).some((k) => k.id === i), [first, id]));
await p.close();
// Editor: names + suggest
p = await page("editor"); await go(p, "#/playbook"); console.log("editor bar:", await txt(p, ".pb-ro"), "| suggest btn:", !!(await p.$('[data-act="v1PbSuggest"]')));
await act(p, '[data-act="v1PbSuggest"]'); await act(p, '[data-act="v1PbSugSize"][data-v="feature"]'); await p.fill('[data-in="v1PbSugT"]', "Features should get a Support brief: tickets doubled after the last two."); await p.waitForTimeout(100);
await p.screenshot({ path: `${out}/lead-suggest.png` }); await act(p, '[data-act="v1PbSugSend"]'); console.log("sent:", await txt(p, ".toast"));
const asks = await p.evaluate(() => JSON.stringify(S.pbAsks)); await p.close();
p = await page("admin"); await p.evaluate((a) => { S.pbAsks = JSON.parse(a); render(); }, asks); await go(p, "#/playbook");
console.log("admin bar:", await txt(p, '[data-modal="v1PbAsks"]')); await act(p, '[data-modal="v1PbAsks"]'); console.log("asks:", await txt(p, ".ld-s")); await p.screenshot({ path: `${out}/lead-asks.png` });
await act(p, '[data-act="v1PbAskSet"][data-st="done"]'); console.log("closed:", await txt(p, ".toast"));
await p.close();
// Viewer: no lead change, suggest available, header shows lead
p = await page("member"); await go(p, "#/l/sma"); console.log("viewer header:", await txt(p, ".vh-meta")); await go(p, "#/playbook"); console.log("viewer suggest:", !!(await p.$('[data-act="v1PbSuggest"]'))); await p.close();
// Phone report, dark report
p = await page("admin", 390); await act(p, '[data-modal="report"]').catch(async () => { await p.evaluate(() => { S.modal = "report"; render(); }); }); await p.waitForTimeout(200); await p.screenshot({ path: `${out}/lead-report-phone.png` }); await p.close();
p = await page("admin", 1366, true); await p.evaluate(() => { S.modal = "report"; render(); }); await p.waitForTimeout(200); await p.screenshot({ path: `${out}/lead-report-dark.png` }); await p.close();
console.log(errs ? `${errs} errors` : "no errors"); await b.close();
