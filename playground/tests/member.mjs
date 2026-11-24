// Member view shows only what a member decides; Admin view keeps everything.
import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out, w = "1512", scheme = "light"] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); let errs = 0;
const run = async (role, does) => {
  const p = await (await b.newContext({ viewport: { width: +w, height: w === "390" ? 844 : 900 }, colorScheme: scheme })).newPage(); p.on("pageerror", (e) => { errs++; console.log("ERR", e.message); });
  await p.goto(`file://${file}?sample&today=2026-11-12#/launches`); await p.evaluate(([role, does]) => { localStorage.setItem("spotlight:onboarded", "true"); localStorage.setItem("spotlight:pbRole", JSON.stringify(role)); localStorage.setItem("spotlight:role", JSON.stringify("Marketing")); localStorage.setItem("spotlight:me", JSON.stringify({ name: "Priya Shah", does })); }, [role, does]); await p.reload(); await p.waitForTimeout(500);
  const vis = (sel) => p.$$eval(sel, (xs) => xs.filter((x) => x.offsetParent || getComputedStyle(x).position === "fixed").length);
  const out1 = [];
  out1.push(`newLaunch ${await vis('a[href="#/new"]')}`, `budgetLinks ${await vis('a[href="#/budget"]')}`, `reportLine ${await vis('[data-modal="report"]')}`, `menus ${await vis('[data-act="v1Menu"]')}`);
  await p.evaluate(() => (location.hash = "#/l/sma")); await p.waitForTimeout(400);
  out1.push(`todo: ${await p.$$eval(".td-row b, .todo b, .card:first-of-type .grow > b", (xs) => xs.filter((x) => x.offsetParent).length)} rows`, `share ${await vis('[data-act="v1Share"]')}`, `nudge ${await vis('[data-act="v1Nudge"]')}`, `factsEdit ${await vis('[data-act="v1Target"]')}`);
  await p.screenshot({ path: `${out}/mem-${role}-${does}-${w}-${scheme}-launch.png` });
  await p.evaluate(() => (location.hash = "#/l/sma/plan")); await p.waitForTimeout(400);
  out1.push(`clashCard ${await vis(".dc-card")}`, `addTp ${await vis('[data-act="v1Add"]')}`);
  await p.evaluate(() => (location.hash = "#/mine")); await p.waitForTimeout(400);
  out1.push(`teamChips ${await vis(".mi-roles")}`, `team ${await p.evaluate(() => S.role)}`);
  await p.evaluate(() => (location.hash = "#/budget")); await p.waitForTimeout(400);
  out1.push(`budget→ ${await p.evaluate(() => location.hash)}`, `queueBtn ${await vis('[data-act="v1Queue"]')}`);
  await p.evaluate(() => (location.hash = "#/new")); await p.waitForTimeout(400); out1.push(`new→ ${await p.evaluate(() => location.hash)}`);
  await p.evaluate(() => (location.hash = "#/launches")); await p.waitForTimeout(400); await p.screenshot({ path: `${out}/mem-${role}-${does}-${w}-${scheme}-overview.png` });
  console.log(`${role}/${does}: ` + out1.join(" | "));
};
await run("admin", "make"); await run("member", "make"); await run("member", "plan"); await run("member", "review");
console.log("errors", errs); await b.close();
