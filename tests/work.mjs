// Batch 2: a Viewer acts on their team's touchpoints; editors handle asks and missed ones.
import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const out = process.argv[2];
const f = "file:///Users/kruthivas/Spotlight/playground/dist/test.html?sample&today=2026-11-12";
const b = await chromium.launch({ channel: "chrome" }); let errs = 0;
const page = async (role, team, w = 1366, dark = false) => { const p = await b.newPage({ viewport: { width: w, height: w === 390 ? 844 : 900 } }); p.on("pageerror", (e) => { errs++; console.log("ERR", e.message); });
  await p.goto(f + "#/launches"); await p.evaluate(([role, team, dark]) => { store.set("onboarded", true); store.set("pbRole", role); store.set("role", team); store.set("theme", dark ? "dark" : "light"); }, [role, team, dark]); await p.reload(); await p.waitForTimeout(300); return p; };
const go = async (p, h) => { await p.evaluate((h) => (location.hash = h), h); await p.waitForTimeout(300); };
const act = async (p, sel) => { await p.evaluate((sel) => { const el = document.querySelector(sel); if (!el) throw new Error("no " + sel); el.click(); }, sel); await p.waitForTimeout(250); };
const txt = (p, sel) => p.evaluate((sel) => { const e = document.querySelector(sel); return e ? e.innerText.replace(/\s+/g, " ").trim() : null; }, sel);
const vis = (p, sel) => p.evaluate((sel) => { const e = document.querySelector(sel); return !!e && e.getBoundingClientRect().width > 0 && getComputedStyle(e).display !== "none"; }, sel);

// Viewer with no team: asked in My items
let p = await page("member", "All teams"); await go(p, "#/mine");
console.log("team ask:", await txt(p, ".wk-team")); await p.screenshot({ path: `${out}/work-teamask.png` });
await act(p, '.wk-team [data-role="ToF pod"]'); console.log("after pick:", await txt(p, ".vh-meta"), "| ask gone:", !(await p.$(".wk-team")));
// Viewer on ToF pod opens their touchpoint (Teaser card on sma)
await go(p, "#/l/sma/plan/teaser-card"); console.log("drawer (viewer):", await txt(p, ".wk-sec"));
console.log("viewer sees state btn:", await vis(p, '[data-act="v1WorkState"]'), "| need more time:", await vis(p, '[data-act="v1AskOpen"]'), "| input editable:", await p.evaluate(() => { const i = document.querySelector('[data-in="v1WorkUrl"]'); return i ? !i.readOnly : null; }));
await p.screenshot({ path: `${out}/work-drawer-viewer.png` });
await p.fill('[data-in="v1WorkUrl"]', "figma.com/file/abc/teaser"); await act(p, '[data-act="v1WorkAdd"]'); console.log("link:", await txt(p, ".wk-link"), "| toast:", await txt(p, ".toast"));
const s0 = await txt(p, ".wk-v .faint"); if (await p.$('[data-act="v1WorkState"]')) await act(p, '[data-act="v1WorkState"]'); console.log("state:", s0, "→", await txt(p, ".wk-v .faint"));
const fut = await p.evaluate(() => { for (const l of LAUNCHES) for (const k of kitFor(l)) if (k.owner === "ToF pod" && k.due && daysFrom(TODAY, k.due) >= 3 && !V1.isMissed(l, k) && k.status !== "approved") return `#/l/${l.id}/plan/${k.id}`; });
console.log("ask on:", fut); await go(p, fut); console.log("drawer (future):", await txt(p, ".wk-sec"));
await act(p, '[data-act="v1AskOpen"]'); await p.screenshot({ path: `${out}/work-ask.png` }); await p.fill('[data-in="v1AskTo"]', "2026-11-14"); await p.evaluate(() => { const i = document.querySelector('[data-in="v1AskTo"]'); i.value = i.max || "2026-11-14"; i.dispatchEvent(new Event("input", { bubbles: true })); }); await p.waitForTimeout(200);
await p.fill('[data-in="v1AskWhy"]', "waiting on the final copy"); await p.waitForTimeout(100); await act(p, '[data-act="v1AskSend"]');
console.log("asked:", await txt(p, ".wk-card"));
// Viewer on another team's touchpoint: read only
await go(p, "#/l/sma/plan/early-bird-page"); console.log("other team's (viewer):", await txt(p, ".wk-sec"));
const asks = await p.evaluate(() => JSON.stringify(S.askX));
await p.close();
// Editor: sees the ask in Needs action and in the drawer; gives the time; missed handling
p = await page("editor", "All teams"); await p.evaluate((a) => { S.askX = JSON.parse(a); }, asks);
await go(p, `#/l/${Object.keys(JSON.parse(asks))[0].split(":")[0]}`); console.log("needs action has ask:", await p.evaluate(() => [...document.querySelectorAll(".lo-act .td-row b")].map((x) => x.textContent).filter((t) => /more time|missed/.test(t)).join(" | ")));
await p.screenshot({ path: `${out}/work-needs.png` });
const askKey = Object.keys(JSON.parse(asks))[0]; await go(p, `#/l/${askKey.split(":")[0]}/plan/${askKey.split(":")[1]}`); console.log("editor drawer:", await txt(p, ".wk-card")); await act(p, '[data-act="v1AskOk"]'); console.log("given:", await txt(p, ".toast"), "| ready by now:", await p.evaluate((k) => { const [a, c] = k.split(":"); return fmtDay(kitFor(launchById(a)).find((x) => x.id === c).due); }, askKey));
// Missed: find one
const m = await p.evaluate(() => { for (const l of LAUNCHES) for (const k of kitFor(l)) if (V1.isMissed(l, k)) return `${l.id}/${k.id}`; return null; });
console.log("a missed one:", m);
if (m) { await go(p, `#/l/${m.split("/")[0]}/plan/${m.split("/")[1]}`); console.log("missed card:", await txt(p, ".wk-card.bad")); await p.screenshot({ path: `${out}/work-missed.png` });
  await act(p, '[data-act="v1MissMove"]'); await act(p, '[data-act="v1MissMoveDo"]'); console.log("moved:", await txt(p, ".toast"), "| still missed:", await p.evaluate((m) => { const [a, c] = m.split("/"); const l = launchById(a); return V1.isMissed(l, kitFor(l).find((k) => k.id === c)); }, m)); }
const m2 = await p.evaluate(() => { for (const l of LAUNCHES) for (const k of kitFor(l)) if (V1.isMissed(l, k)) return `${l.id}/${k.id}`; return null; });
if (m2) { await go(p, `#/l/${m2.split("/")[0]}/plan/${m2.split("/")[1]}`); await act(p, '[data-act="v1MissLate"]'); console.log("send late:", await txt(p, ".toast"), "| pill:", await txt(p, ".pp-head .st")); }
await go(p, "#/mine"); console.log("my items missed pills:", await p.evaluate(() => [...document.querySelectorAll(".mi-card .st")].filter((x) => x.textContent === "Missed").length));
await p.close();
// Phone + dark drawer for a viewer
p = await page("member", "ToF pod", 390); await go(p, "#/l/sma/plan/teaser-card"); await p.screenshot({ path: `${out}/work-phone.png` }); await p.close();
p = await page("member", "ToF pod", 1366, true); await go(p, "#/l/sma/plan/teaser-card"); await p.screenshot({ path: `${out}/work-dark.png` }); await p.close();
console.log(errs ? `${errs} errors` : "no errors"); await b.close();
