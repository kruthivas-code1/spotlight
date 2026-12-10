// Production checks: nothing from the playground is reachable, and the app works for Admin, Editor and Viewer.
import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [prodFile, testFile, out] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); let errs = 0; const R = [];
const ok = (n, c, i = "") => R.push(`${c ? "PASS" : "FAIL"} ${n}${i ? " · " + i : ""}`);
// The shipped build
let p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); p.on("pageerror", (e) => { errs++; console.log("ERR", e.message); });
await p.goto(`file://${prodFile}?sample&today=2026-11-12&state=view-member#/launches`); await p.waitForTimeout(700);
ok("first visit opens onboarding", !!(await p.$(".modal.onb")));
ok("no sample launches, even with ?sample", (await p.evaluate(() => LAUNCHES.filter((l) => !l.example && l.id !== "__req").length)) === 0 || (await p.evaluate(() => EMPTY)));
ok("real date, ?today ignored", await p.evaluate(() => TODAY.toDateString() === new Date(new Date().toDateString()).toDateString()));
await p.evaluate(() => { localStorage.setItem("spotlight:onboarded", "true"); }); await p.reload(); await p.waitForTimeout(500);
await p.keyboard.press("Meta+k"); await p.waitForTimeout(250); ok("⌘K does nothing", !(await p.$(".ctl")));
ok("no Original/V1 or theme switch", await p.$$eval(".sb-sw, [data-act=version]", (x) => x.every((e) => !e.offsetParent)));
ok("no Playground tag", await p.$$eval(".sb-pg", (x) => x.every((e) => !e.offsetParent)));
ok("V1 only", await p.evaluate(() => document.documentElement.dataset.version === "v1"));
ok("local file = Admin", await p.evaluate(() => S.pbRole === "admin"));
ok("layouts pinned", await p.evaluate(() => S.n3Fit === "rail" && S.tlLook === "new" && S.pbLook === "flow" && S.mbLook === "channels" && S.lpLook === "new"));
ok("no ControlPanel kit loaded", await p.evaluate(() => typeof ControlPanel === "undefined"));
await p.close();
// The test build: the main flows, per role
for (const role of ["admin", "editor", "member"]) {
  p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); p.on("pageerror", (e) => { errs++; console.log("ERR", role, e.message); });
  await p.goto(`file://${testFile}?today=2026-11-12#/launches`); await p.evaluate((role) => { localStorage.clear(); localStorage.setItem("spotlight:onboarded", "true"); localStorage.setItem("spotlight:pbRole", JSON.stringify(role)); localStorage.setItem("spotlight:role", '"Marketing"'); }, role); await p.reload(); await p.waitForTimeout(500);
  const vis = (s) => p.$$eval(s, (x) => x.filter((e) => e.offsetParent).length);
  const nl = await vis('a[href="#/new"]:not(.rb-off):not([aria-disabled="true"])'), nlGrey = await vis('a[href="#/new"].rb-off, a[href="#/new"][aria-disabled="true"], .rb-off[data-act*="New"], .rb-off[href="#/new"]'); // 10 Dec: Viewers see it greyed
  await p.evaluate(() => (location.hash = "#/l/sma/plan")); await p.waitForTimeout(400);
  const rows = await vis(".tv-r"); const add = await vis('[data-act="v1Add"]:not(.rb-off)');
  await p.evaluate(() => (location.hash = "#/playbook")); await p.waitForTimeout(400);
  const pbEdit = await vis('[data-act="v1CpNew"], [data-act="v1TpAdd"]'); const simple = await vis(".pb5"); const pp = await vis(".pp-card, .pa-wrap"); // 10 Dec: the playbook reads as an article. 10 Dec: the playbook is the process page while it's reworked, with nothing to edit
  await p.evaluate(() => (location.hash = "#/l/sma/content")); await p.waitForTimeout(400);
  const editable = await p.$$eval(".main input:not([readonly]):not([disabled]), .main textarea:not([readonly]):not([disabled])", (x) => x.filter((e) => e.offsetParent).length);
  console.log(role, { nl, nlGrey, rows, add, pbEdit, pp, editable });
  if (role === "admin") ok("admin: New launch, Add touchpoint, playbook Edit, timeline", nl > 0 && add > 0 && (pp > 0 || (pbEdit > 0 && simple > 0)) && rows > 0);
  if (role === "editor") ok("editor: New launch, no Add touchpoint (admins only since 10 Dec), no playbook Edit", nl > 0 && add === 0 && pbEdit === 0);
  if (role === "member") ok("viewer: nothing to add or change", nl === 0 && add === 0 && pbEdit === 0 && editable === 0);
  if (role === "admin") {
    // New launch, steps on the left: the launch, who gets it, launch day, plan and create.
    await p.evaluate(() => (location.hash = "#/new")); await p.waitForTimeout(300);
    await p.fill('[data-in="v1ReqName"]', "Prod check"); await p.click('.n3z[data-lv="feature"]'); await p.fill('[data-k="line"]', "Checks production end to end"); await p.fill('[data-k="link"]', "https://example.com/prd"); await p.waitForTimeout(150);
    await p.click('[data-act="n3RNext"]'); await p.waitForTimeout(300);
    for (const s2 of ['[data-act="n3Aud"][data-v="all"]', '[data-act="n3Pick"][data-f="plans"][data-v="pro"]', '[data-act="n3Pick"][data-f="plat"][data-v="web"]', '[data-act="n3Reg"][data-v="all"]']) { await p.click(s2); await p.waitForTimeout(80); }
    await p.click('[data-act="n3RNext"]'); await p.waitForTimeout(300);
    await p.click('[data-act="v1PickDay"][data-iso="2026-12-15"]'); await p.waitForTimeout(250);
    await p.click('[data-act="n3RNext"]'); await p.waitForTimeout(400);
    await p.click("[data-act=v1ReqCreate]"); await p.waitForTimeout(400);
    ok("admin: creates a launch end to end", await p.evaluate(() => LAUNCHES.some((l) => l.name === "Prod check")), await p.evaluate(() => location.hash));
    await p.screenshot({ path: `${out}/prod-admin-created.png` });
  }
  await p.close();
}
console.log(R.join("\n")); console.log("errors", errs); await b.close();
