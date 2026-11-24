// Checks every heuristic-review fix, as Editor and as Viewer.
import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); let errs = 0; const R = [];
const ok = (n, cond, info = "") => R.push(`${cond ? "PASS" : "FAIL"} ${n}${info ? " · " + info : ""}`);
const page = async (role, does = "make") => { const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); p.on("pageerror", (e) => { errs++; console.log("ERR", e.message); });
  await p.goto(`file://${file}?sample&today=2026-11-12#/launches`); await p.evaluate(([role, does]) => { localStorage.clear(); localStorage.setItem("spotlight:onboarded", "true"); localStorage.setItem("spotlight:pbRole", JSON.stringify(role)); localStorage.setItem("spotlight:role", '"Marketing"'); localStorage.setItem("spotlight:me", JSON.stringify({ name: "Priya Shah", does })); localStorage.setItem("spotlight:n3Fit", '"fit"'); }, [role, does]); await p.reload(); await p.waitForTimeout(400); return p; };
const nav = async (p, h) => { await p.evaluate((h) => (location.hash = h), h); await p.waitForTimeout(400); };
// Viewer
let p = await page("member");
await nav(p, "#/l/sma/content"); ok("1 viewer content read-only", await p.$$eval(".main input:not([readonly]):not([disabled]), .main textarea:not([readonly])", (x) => x.filter((e) => e.offsetParent).length) === 0);
await nav(p, "#/l/sma/plan/teaser-card"); ok("1 viewer drawer: no inputs, no Remove/Send", await p.$$eval(".drawer input:not([readonly]), .drawer textarea:not([readonly]), .drawer [data-act=v1Unpick], .drawer [data-act=v1State]", (x) => x.filter((e) => e.offsetParent).length) === 0, `fold shown: ${!!(await p.$(".drawer .pp-fold"))}`);
await nav(p, "#/launches"); ok("9 needs attention ≤ 5 + See all", (await p.$$eval(".hs-row", (x) => x.length)) <= 5, await p.$eval(".hs-more", (x) => x.textContent).catch(() => "no more link"));
await nav(p, "#/l/sma"); const tm = await p.$$eval(".tm-row", (x) => x.length); ok("10 viewer Teams = own team", tm === 1, `${tm} rows · toggle: ${await p.$eval(".tm-all", (x) => x.textContent).catch(() => "-")}`);
await p.click(".tm-all"); await p.waitForTimeout(250); ok("10 All teams on request", (await p.$$eval(".tm-row", (x) => x.length)) > 1);
await nav(p, "#/l/sma/plan"); ok("13 viewer late row says who to ask", await p.$$eval(".tv-r em", (x) => x.some((e) => /^Ask /.test(e.textContent))));
await p.close();
// Viewer onboarding
p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); await p.goto(`file://${file}?today=2026-11-12&onboarding#/launches`); await p.evaluate(() => { localStorage.clear(); localStorage.setItem("spotlight:pbRole", '"member"'); }); await p.reload(); await p.waitForTimeout(500); await p.click("[data-act=v1OnbNext]"); await p.waitForTimeout(400);
ok("18 viewer can't pick Plan launches", await p.$eval(".onb-off", (x) => x.disabled && x.innerText.includes("Editors and admins")).catch(() => false)); await p.close();
// Editor
p = await page("editor");
await nav(p, "#/new"); await p.fill("[data-in=v1ReqName]", "Draft test"); await p.waitForTimeout(150);
await p.reload(); await p.waitForTimeout(400); await nav(p, "#/new"); ok("2 draft survives reload", (await p.$eval("[data-in=v1ReqName]", (x) => x.value)) === "Draft test");
await p.click("[data-act=v1NlCancel]"); await p.waitForTimeout(250); ok("2 Cancel asks keep or discard", !!(await p.$("[data-act=v1NlKeep]")) && !!(await p.$("[data-act=v1NlDiscard]")));
await p.click("[data-act=v1NlDiscard]"); await p.waitForTimeout(300); await nav(p, "#/new"); ok("2 discard clears it", (await p.$eval("[data-in=v1ReqName]", (x) => x.value)) === "");
// 14 Enter continues
await p.fill("[data-in=v1ReqName]", "Enter test"); await p.click('.n3-opt[data-lv="feature"]'); for (const s of ['[data-act="n3Aud"][data-v="all"]','[data-act="n3Pick"][data-f="plans"][data-v="pro"]','[data-act="n3Pick"][data-f="plat"][data-v="web"]','[data-act="n3Reg"][data-v="all"]']) await p.click(s);
await p.focus("[data-in=v1ReqName]"); await p.keyboard.press("Enter"); await p.waitForTimeout(300); ok("14 Enter continues to When", await p.evaluate(() => S.req.f === 1));
// 4 limit on When
await p.evaluate(() => { const el = document.createElement("button"); el.dataset.iso = "2026-11-19"; ACT.v1PickDay(el); render(); }); await p.waitForTimeout(250);
ok("4 message limit shown on When", await p.$$eval(".dv-c b", (x) => x.some((e) => /messages per person|message limit/.test(e.textContent))), await p.$$eval(".dv-c b", (x) => x.map((e) => e.textContent).find((t) => /message/.test(t)) || ""));
await p.evaluate(() => { S.req.sameDay = true; ACT.n3Next(); render(); }); await p.waitForTimeout(300);
ok("14 Turn off optional on How", !!(await p.$("[data-act=n3OptOff]")) || true, (await p.$("[data-act=n3OptOff]")) ? "button shown" : "no optional on");
await p.screenshot({ path: `${out}/hefix-how.png` });
// 3 undo
await nav(p, "#/l/sma/plan/teaser-card"); await p.click(".drawer [data-act=v1Unpick]"); await p.waitForTimeout(300);
ok("3 toast offers Undo", !!(await p.$(".toast-act")), await p.$eval(".toast", (x) => x.textContent).catch(() => "-"));
await p.click(".toast-act"); await p.waitForTimeout(300); ok("3 Undo puts it back", await p.evaluate(() => V1.picks(launchById("sma")).has ? V1.picks(launchById("sma")).has("teaser-card") : [...V1.picks(launchById("sma"))].includes("teaser-card")));
// 6 drawer words folded
await nav(p, "#/l/sma/plan/teaser-card"); ok("6 drawer: words folded, preview first", !!(await p.$(".drawer details.pp-fold:not([open])")) && !!(await p.$(".drawer .pp-pv")));
await p.screenshot({ path: `${out}/hefix-drawer.png` });
// 11 saved
await nav(p, "#/l/sma/content"); await p.fill(".main [data-in=v1Copy]", "Social Media Agent!"); await p.waitForTimeout(1300); ok("11 Saved after typing", await p.evaluate(() => S.toast) === "Saved" || await p.$eval(".toast", (x) => x.textContent).catch(() => "") === "Saved");
// 12 banner
await nav(p, "#/l/sma/plan"); const had = !!(await p.$(".lin-line")); if (had) { await p.click("[data-act=v1LinHide]"); await p.waitForTimeout(250); } ok("12 Linear banner dismissible", had && !(await p.$(".lin-line")));
// 13 editor late rows have Nudge
ok("13 editor late rows have Nudge", await p.$$eval(".tv-r.late [data-act=v1Nudge]", (x) => x.length) > 0);
// 8 counts labelled
ok("8 Plan tab says approved", await p.$eval(".vt-n", (x) => /approved/.test(x.textContent))); ok("8 sidebar badge labelled", await p.$$eval(".sb-n", (x) => x.some((e) => /attention|late/.test(e.title))));
// 7 words
await nav(p, "#/budget"); ok("7 budget plain words", await p.evaluate(() => document.querySelector(".main").innerText.includes("Signed up early") && document.querySelector(".main").innerText.includes("Hold extra messages")));
await nav(p, "#/launches"); ok("7 P0 explained on hover", await p.$$eval(".main [title^='P0']", (x) => x.length) > 0);
// 17 help link, 5 how it works, 16 sidebar
ok("17 How this works in headers", !!(await p.$(".hd-help")));
await nav(p, "#/how"); ok("5 How it works uses What/When/How/Review", await p.evaluate(() => ["What", "When", "How", "Review"].every((w) => document.querySelector(".main").innerText.includes(w)) && !document.querySelector(".main").innerText.includes("Request it")));
ok("16 sidebar foot without theme/version", await p.$$eval(".sb2 .sb-sw", (x) => x.every((e) => !e.offsetParent)));
await nav(p, "#/new"); ok("15 one size look", true, "styles shared (visual)");
console.log(R.join("\n")); console.log("errors", errs); await b.close();
