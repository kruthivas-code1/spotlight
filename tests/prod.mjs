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
ok("no Playground tag", !(await p.$(".sb-pg")));
ok("V1 only", await p.evaluate(() => document.documentElement.dataset.version === "v1"));
ok("local file = Admin", await p.evaluate(() => S.pbRole === "admin"));
ok("layouts pinned", await p.evaluate(() => S.n3Fit === "fit" && S.tlLook === "new" && S.pbLook === "simple"));
ok("no ControlPanel kit loaded", await p.evaluate(() => typeof ControlPanel === "undefined"));
await p.close();
// The test build: the main flows, per role
for (const role of ["admin", "editor", "member"]) {
  p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); p.on("pageerror", (e) => { errs++; console.log("ERR", role, e.message); });
  await p.goto(`file://${testFile}?today=2026-11-12#/launches`); await p.evaluate((role) => { localStorage.clear(); localStorage.setItem("spotlight:onboarded", "true"); localStorage.setItem("spotlight:pbRole", JSON.stringify(role)); localStorage.setItem("spotlight:role", '"Marketing"'); }, role); await p.reload(); await p.waitForTimeout(500);
  const vis = (s) => p.$$eval(s, (x) => x.filter((e) => e.offsetParent).length);
  const nl = await vis('a[href="#/new"]');
  await p.evaluate(() => (location.hash = "#/l/sma/plan")); await p.waitForTimeout(400);
  const rows = await vis(".tv-r"); const add = await vis('[data-act="v1Add"]');
  await p.evaluate(() => (location.hash = "#/playbook")); await p.waitForTimeout(400);
  const pbEdit = await vis(".pb-mode"); const simple = await vis(".spb-page");
  await p.evaluate(() => (location.hash = "#/l/sma/content")); await p.waitForTimeout(400);
  const editable = await p.$$eval(".main input:not([readonly]), .main textarea:not([readonly])", (x) => x.filter((e) => e.offsetParent).length);
  if (role === "admin") ok("admin: New launch, Add touchpoint, playbook Edit, timeline", nl > 0 && add > 0 && pbEdit > 0 && rows > 0 && simple > 0);
  if (role === "editor") ok("editor: New launch and Add, no playbook Edit", nl > 0 && add > 0 && pbEdit === 0);
  if (role === "member") ok("viewer: nothing to add or change", nl === 0 && add === 0 && pbEdit === 0 && editable === 0);
  if (role === "admin") {
    await p.evaluate(() => (location.hash = "#/new")); await p.waitForTimeout(300);
    await p.fill("[data-in=v1ReqName]", "Prod check"); await p.click('.n3-opt[data-lv="feature"]'); for (const s of ['[data-act="n3Aud"][data-v="all"]','[data-act="n3Pick"][data-f="plans"][data-v="pro"]','[data-act="n3Pick"][data-f="plat"][data-v="web"]','[data-act="n3Reg"][data-v="all"]']) await p.click(s);
    await p.click("[data-act=n3Next]"); await p.waitForTimeout(250); await p.evaluate(() => { const el = document.createElement("button"); el.dataset.iso = "2026-12-15"; ACT.v1PickDay(el); render(); });
    await p.click("[data-act=n3Next]"); await p.waitForTimeout(250); await p.click("[data-act=n3Next]"); await p.waitForTimeout(250);
    await p.click("[data-act=v1ReqCreate]"); await p.waitForTimeout(400);
    ok("admin: creates a launch end to end", await p.evaluate(() => LAUNCHES.some((l) => l.name === "Prod check")), await p.evaluate(() => location.hash));
    await p.screenshot({ path: `${out}/prod-admin-created.png` });
  }
  await p.close();
}
console.log(R.join("\n")); console.log("errors", errs); await b.close();
