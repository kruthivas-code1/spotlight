// The scrolling Week (27 Nov): the Overview's calendar opens on Week, runs sideways through the weeks, shows what one
// person gets a day (by channel) and a week, says more on hover, and the Message budget page lands here.
//   node tests/week.mjs <abs dist file> <outdir> [width] [dark] [empty] [viewer]
import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out, w = "1440", dark = "", empty = "", viewer = ""] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); const p = await b.newPage({ viewport: { width: +w, height: +w < 500 ? 844 : 900 } });
const errs = []; p.on("pageerror", (e) => errs.push(e.message));
await p.goto(`file://${file}?${empty ? "" : "sample&"}today=2026-11-12#/launches`);
await p.evaluate(([d, v]) => { localStorage.clear(); store.set("onboarded", true); if (d) store.set("theme", "dark"); if (v) store.set("role", "Viewer"); }, [dark, viewer]); await p.reload(); await p.waitForTimeout(900);
if (+w < 768) { await p.evaluate(() => { S.phCal = true; render(); }); await p.waitForTimeout(400); }
const tag = `${w}${dark ? "d" : ""}${empty ? "e" : ""}${viewer ? "v" : ""}`;
const s1 = await p.evaluate(() => {
  const sc = document.querySelector(".wx-sc"), col = document.querySelector(".wx .wt-col");
  const vis = sc ? Math.round(sc.clientWidth / col.getBoundingClientRect().width * 10) / 10 : 0;
  return { mode: S.vcal.mode, strip: !!sc, days: document.querySelectorAll(".wx .wt-col").length, visibleCols: vis, scrollLeft: sc && Math.round(sc.scrollLeft), title: document.querySelector(".vc-title")?.textContent,
    msgDays: document.querySelectorAll(".wx-m:not(.none)").length, full: document.querySelectorAll(".wx-m.full").length, over: document.querySelectorAll(".wx-m.over").length,
    weeks: [...document.querySelectorAll(".wx-wk")].slice(0, 6).map((x) => x.textContent.replace(/\s+/g, " ").trim()),
    budgetInSidebar: !!document.querySelector('.side a[href="#/budget"]'), hscroll: document.documentElement.scrollWidth > innerWidth };
});
await p.screenshot({ path: `${out}/week-${tag}.png` });
// Hover a message cell, an event, a chip
const hov = async (sel) => { const el = await p.$(sel); if (!el) return null; try { await el.scrollIntoViewIfNeeded({ timeout: 3000 }); await el.hover({ timeout: 3000 }); } catch (e) { return "hover failed: " + e.message.split("\n")[0]; } await p.waitForTimeout(150); return p.evaluate(() => { const t = document.getElementById("tlo-tip"); return t && t.classList.contains("on") ? t.innerText.split("\n").slice(0, 4).join(" | ") : null; }); };
const tips = { msg: await hov(".wx-m:not(.none)"), ev: await hov(".wx .wt-ev"), chip: await hov(".wx .mg-chip.l"), week: await hov(".wx-wk") };
if (tips.msg) await p.screenshot({ path: `${out}/week-tip-${tag}.png` });
// Next, Today
const before = await p.evaluate(() => document.querySelector(".wx-sc")?.scrollLeft);
await p.evaluate(() => document.querySelector('[data-act="v1CalShift"][data-by="1"]').click()); await p.waitForTimeout(700);
const next = await p.evaluate(() => ({ left: Math.round(document.querySelector(".wx-sc")?.scrollLeft), week: S.vcal.week, title: document.querySelector(".vc-title")?.textContent }));
await p.evaluate(() => document.querySelector('[data-act="v1CalToday"]').click()); await p.waitForTimeout(700);
const today = await p.evaluate(() => ({ left: Math.round(document.querySelector(".wx-sc")?.scrollLeft), week: S.vcal.week }));
// Budget page lands on the week
await p.evaluate(() => (location.hash = "#/budget")); await p.waitForTimeout(700);
const bud = await p.evaluate(() => ({ hash: location.hash, mode: S.vcal.mode, week: S.vcal.week, strip: !!document.querySelector(".wx-sc") }));
console.log(tag, JSON.stringify({ s1, tips, before: Math.round(before), next, today, bud }), errs.length ? errs : "no errors");
await b.close();
