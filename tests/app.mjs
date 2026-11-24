// The app around the plan: sign-in states, account menu, every settings page, results, sync, and the states.
import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out, w = "1440", scheme = "light"] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); let errs = 0; const R = [];
const ok = (n, c, i = "") => R.push(`${c ? "PASS" : "FAIL"} ${n}${i ? " · " + i : ""}`);
const ctx = await b.newContext({ viewport: { width: +w, height: w === "390" ? 844 : 900 }, colorScheme: scheme });
const p = await ctx.newPage(); p.on("pageerror", (e) => { errs++; console.log("ERR", e.message); });
const shot = (n) => p.waitForTimeout(350).then(() => p.screenshot({ path: `${out}/app-${w}-${scheme}-${n}.png` }));
await p.goto(`file://${file}?sample&today=2026-11-12#/launches`); await p.evaluate(() => { localStorage.clear(); localStorage.setItem("spotlight:onboarded", "true"); localStorage.setItem("spotlight:role", '"Marketing"'); localStorage.setItem("spotlight:me", JSON.stringify({ name: "Priya Shah", does: "plan" })); }); await p.reload(); await p.waitForTimeout(500);
const nav = async (h) => { await p.evaluate((h) => (location.hash = h), h); await p.waitForTimeout(350); };
for (const st of ["out", "denied", "sent"]) { await p.evaluate((st) => { V1.setAuth(st); render(); }, st); await p.waitForTimeout(250); ok(`auth ${st}`, !!(await p.$(".ap-auth")), await p.$eval(".ap-card h1", (x) => x.textContent)); await shot(`auth-${st}`); }
await p.keyboard.press("Escape"); await p.waitForTimeout(150); ok("Esc can't skip sign-in", !!(await p.$(".ap-auth")));
await p.evaluate(() => { V1.setAuth("out"); render(); }); await p.click("[data-act=v1SignIn]"); await p.waitForTimeout(1300); ok("sign in returns to the app", !(await p.$(".ap-auth")));
if (w === "390") { await p.click("[data-act=nav]"); await p.waitForTimeout(250); }
await p.click(".ap-acct"); await p.waitForTimeout(200); ok("account menu", await p.$$eval(".ap-menu .ap-mi", (x) => x.length) >= 5, await p.$eval(".ap-who", (x) => x.innerText.replace(/\s+/g, " "))); await shot("menu");
await p.click('.ap-menu [data-act=v1Theme][data-t=dark]'); await p.waitForTimeout(200); ok("theme from the menu", await p.evaluate(() => S.theme === "dark")); await p.click('.ap-menu [data-act=v1Theme][data-t=light]'); /* Light or Dark only; System is gone from the menu */
for (const s of ["profile", "notifications", "people", "connections", "general", "linear", "slack", "posthog", "moengage", "claude"]) { await nav(`#/settings/${s}`); ok(`settings ${s}`, !!(await p.$(".ap-set .nl-card, .ap-set .ap-grid, .ap-set .st-card")) ); await shot(`set-${s}`); }
await nav("#/settings/people"); await p.click("[data-act=v1ApInvite]"); await p.waitForTimeout(200); await p.fill("[data-in=v1ApInvE]", "someone@gmail.com"); await p.waitForTimeout(150);
ok("invite rejects non-emergent", !!(await p.$(".ap-err")) && await p.$eval("[data-act=v1ApInvSend]", (x) => x.disabled));
await p.fill("[data-in=v1ApInvE]", "new.person@emergent.sh"); await p.waitForTimeout(150); await p.click("[data-act=v1ApInvSend]"); await p.waitForTimeout(200); ok("invite sent and listed", await p.$$eval(".ap-pr b", (x) => x.some((e) => e.textContent.includes("new.person@emergent.sh"))));
await p.selectOption('[data-in=v1ApRole][data-i="1"]', "admin"); await p.waitForTimeout(200); ok("role change offers Undo", !!(await p.$(".toast-act")));
await nav("#/settings/slack"); await p.click("[data-act=v1ApSlackOn]"); await p.waitForTimeout(200); ok("Slack connects, shows previews", await p.$$eval(".ap-bubble", (x) => x.length) === 4);
await nav("#/results"); ok("Results page", await p.$$eval(".ap-rr", (x) => x.length) >= 1, `${await p.$$eval(".ap-rr", (x) => x.length)} launches`); await shot("results");
await nav("#/l/connectors/results"); ok("launch Results tab", !!(await p.$(".ap-spark")) && !!(await p.$(".ap-funnel")) && (await p.$$eval(".ap-tpt > span", (x) => x.length)) > 5); await shot("launch-results");
await p.click("[data-act=v1ApTgt]"); await p.waitForTimeout(200); ok("targets editor", await p.$$eval(".ap-tg", (x) => x.length) === 3); await p.keyboard.press("Escape");
await nav("#/l/sma/results"); ok("results before launch", !!(await p.$(".ap-empty .ap-tlist")));
await nav("#/l/sma/plan"); await p.click(".ap-syncchip"); await p.waitForTimeout(200); ok("Linear sync modal", !!(await p.$(".ap-sync .ap-cf"))); await shot("sync");
await p.click("[data-act=v1ApKeep][data-v=Linear]"); await p.click("[data-act=v1ApRetry]"); await p.waitForTimeout(200); ok("resolve conflict and retry", await p.$$eval(".ap-sync .ap-cf", (x) => x.length) === 0);
await p.keyboard.press("Escape");
await p.evaluate(() => { S.net = "off"; S.peer = "Social Media Agent"; render(); }); await p.waitForTimeout(200); ok("offline and someone-else banners", await p.$$eval(".ap-banner", (x) => x.length) === 2); await shot("banners"); await p.evaluate(() => { S.net = "on"; S.peer = null; render(); });
await nav("#/nothing-here"); await p.waitForTimeout(300); ok("page not found", await p.evaluate(() => location.hash === "#/notfound") && !!(await p.$(".ap-empty")));
await p.evaluate(() => { S.pbRole = "member"; S.evRole = "viewer"; location.hash = "#/new"; }); await p.waitForTimeout(400); ok("viewer: no permission page", await p.$eval(".ap-empty b", (x) => x.textContent).then((t) => /Editors and Admins/.test(t)).catch(() => false));
await nav("#/settings/people"); ok("viewer: people is admin-only", await p.$eval(".ap-empty b", (x) => x.textContent).then((t) => /Only admins/.test(t)).catch(() => false));
ok("viewer: no admin tabs", !(await p.$('.ap-set .vt a[href="#/settings/people"]')));
console.log(R.join("\n")); console.log("errors", errs); await b.close();
