// Times on the calendar (30 Nov): one stated zone, launches converted, launch day from the launch time, and a launch's
// own calendar. Asserts, and exits 1 on any failure.
//   node tests/caltz.mjs <abs dist file> <outdir> [width] [dark] [viewer] [browser zone]
import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out, w = "1440", dark = "", viewer = "", zone = "Asia/Kolkata"] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); const p = await (await b.newContext({ viewport: { width: +w, height: +w < 500 ? 844 : 900 }, timezoneId: zone })).newPage();
const errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 400)); });
const tag = `${w}${dark ? "d" : ""}${viewer ? "v" : ""}${zone === "Asia/Kolkata" ? "" : "-far"}`;
let bad = 0; const ok = (name, pass, got) => { if (!pass) { bad++; console.log("FAIL", name, JSON.stringify(got)); } };
await p.goto(`file://${file}?sample&today=2026-11-30#/launches`);
await p.evaluate(([d, v]) => { localStorage.clear(); store.set("onboarded", true); if (d) store.set("theme", "dark"); if (v) { store.set("role", "Viewer"); store.set("pbRole", "member"); } }, [dark, viewer]); await p.reload(); await p.waitForTimeout(900);
if (viewer) await p.evaluate(() => { S.pbRole = "member"; render(); });
await p.evaluate(() => {
  window.add = (id, name, date, time, tz, t = {}) => { const l = { id, name, icon: "📣", kind: "feature", level: "big", date, time, tz, planned: { sprint: 27, on: "30/11" }, custom: true };
    LAUNCHES.push(l); S.target[id] = { aud: "all", rollout: "1/16", plans: ["free"], plat: ["web"], regions: ["Global"], ...t }; S.pick[id] = new Set(kitFor(l).map((k) => k.id)); S.prio.p[id] = V1.prioOfLevel("big"); S.prio.order.push(id); return l; };
  add("ist", "tesing", "2026-12-17", "10:00", "IST"); add("pt", "Pacific one", "2026-12-09", "20:00", "PT", { plans: ["teams"] }); add("half", "Half past", "2026-12-02", "10:30", "IST", { plans: ["pro"] });
  add("et", "Summer", "2026-07-01", "09:00", "ET"); add("bare", "No time", "2026-12-28", null, null);
});
const t = await p.evaluate(() => { const L = launchById, at = (id, k, where) => { const x = V1.sendAt(L(id), kitFor(L(id)).find((y) => y.id === k), where); return `${x.iso} ${V1.tz.clock(x.min)}`; };
  return { home: at("ist", "announcement", "home"), mail: at("ist", "launch-email", "inbox"), social: at("ist", "social", "social"), after: at("ist", "next-step", "home"), pt: at("pt", "announcement", "home"), half: at("half", "announcement", "home"), bare: at("bare", "announcement", "home"),
    summer: V1.tz.launchWords(L("et")), ptWords: V1.tz.launchWords(L("pt")), istWords: V1.tz.launchWords(L("ist")), offset: V1.tz.offset("2026-12-17"), now: V1.tz.clock(V1.tz.now().min), real: new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" }).format(new Date()) }; });
ok("launch-day product starts at the launch time", t.home === "2026-12-17 10 am", t.home);
ok("launch-day email", t.mail === "2026-12-17 10 am", t.mail);
ok("launch-day social keeps its later usual hour", t.social === "2026-12-17 12 pm", t.social);
ok("day after keeps the usual hour", t.after === "2026-12-18 9 am", t.after);
ok("8 pm PT is 9:30 am IST next day", t.pt === "2026-12-10 9:30 am", t.pt);
ok("half past", t.half === "2026-12-02 10:30 am", t.half);
ok("no time keeps the usual hour", t.bare === "2026-12-28 9 am", t.bare);
ok("summer time: 9 am ET in July is 6:30 pm IST", /6:30 pm IST/.test(t.summer), t.summer);
ok("PT words", t.ptWords === "8 pm PT (9:30 am IST, Thu 10 Dec)", t.ptWords);
ok("IST words", t.istWords === "10 am IST", t.istWords);
ok("offset", t.offset === "UTC+5:30", t.offset);
{ const [h, m] = t.real.split(":").map(Number); ok("now is IST whatever the browser's zone", t.now.startsWith(`${h % 12 || 12}:${String(m).padStart(2, "0")}`) || (m < 2), t); }
// Overview: the zone is said, no 24-hour times are left
const phone = +w < 768; if (+w <= 800) await p.evaluate(() => { S.phCal = true; });
for (const mode of ["week", "day"]) {
  await p.evaluate((m) => { S.vcal.mode = m; S.vcal.week = "2026-12-14"; S.vcal.wxGo = "2026-12-14"; S.vcal.day = "2026-12-17"; render(); }, mode); await p.waitForTimeout(500);
  const o = await p.evaluate(() => { const r = document.querySelector(".wt-tz"), rb = r && r.getBoundingClientRect(); return { z: r?.textContent, clipped: r && r.scrollWidth > r.clientWidth, vis: rb && rb.width > 0 && rb.height > 0, old: [...document.querySelectorAll(".wt-ev")].some((e) => /\d\d:00/.test(e.innerText)), tip: r?.dataset.tl, note: document.querySelector(".vc-note")?.textContent, dead: /Couldn't draw/.test(document.body.innerText) }; });
  ok(`${mode}: zone label`, o.z === "IST" && o.vis && !o.clipped, o); ok(`${mode}: no 24-hour times`, !o.old && !o.dead, o); ok(`${mode}: note`, o.note === "All times IST", o);
  ok(`${mode}: says the viewer's time only when it differs`, zone === "Asia/Kolkata" ? /same as your clock/.test(o.tip) : /your time/.test(o.tip), o.tip);
  await p.screenshot({ path: `${out}/tz-${mode}-${tag}.png` });
}
// The launch's own calendar, by the tab
const week0 = await p.evaluate(() => S.vcal.week);
await p.evaluate(() => { location.hash = "#/l/ist/plan"; }); await p.waitForTimeout(600);
const tabs = await p.evaluate(() => [...document.querySelectorAll(".lp-bar .seg button")].map((x) => `${x.textContent}:${x.getAttribute("aria-pressed")}`));
ok("List first, Calendar instead of With other launches", tabs.join() === "List:true,Calendar:false", tabs);
await p.locator(".lp-bar .seg button", { hasText: "Calendar" }).click(); await p.waitForTimeout(600);
const c = await p.evaluate(() => { const sc = document.querySelector(".wx-sc"), r = sc.getBoundingClientRect(), seg = document.querySelector(".lp-bar .seg").getBoundingClientRect();
  const dh = document.querySelector(".wx-one .wt-dh.launch"), dr = dh.getBoundingClientRect();
  return { title: document.querySelector(".lc-title").textContent, week: S.lc.week, launchShown: dr.left >= r.left && dr.right <= r.right + 1, h0: document.querySelector(".wx-one").dataset.h0, mine: document.querySelectorAll(".wt-ev.me").length, oth: document.querySelectorAll(".wt-ev.oth").length, team: [...document.querySelectorAll(".mg-chip.lc-team")].map((x) => x.dataset.tl), drag: document.querySelectorAll(".wx-one [data-drag], .wx-one [data-day]").length, hscroll: document.documentElement.scrollWidth > innerWidth, segOut: seg.right > innerWidth, tz: document.querySelector(".wx-one .wt-tz").textContent, key: document.querySelector(".lc-key").innerText.replace(/\s+/g, " "),
    words: [...document.querySelectorAll(".wx-one .wt-ad .mg-chip")].every((x) => { const m = x.querySelector(".mg-t"); return m && m.textContent.trim() && m.getBoundingClientRect().width > 8 && Math.round(x.getBoundingClientRect().height) === 20; }),
    keys: [...document.querySelectorAll(".lc-key .lc-k")].map((x) => { const a = x.getBoundingClientRect(), s = x.parentElement.getBoundingClientRect(); return `${Math.round(a.width)}x${Math.round(a.height)}@${Math.round(a.top + a.height / 2 - s.top - s.height / 2)}`; }),
    spill: [...document.querySelectorAll(".wx-one .wt-ev")].filter((e) => e.scrollHeight > e.clientHeight + 1).length, overlap: (() => { let n = 0; document.querySelectorAll(".wx-one .wt-col").forEach((col) => { const e = [...col.querySelectorAll(".wt-ev")].map((x) => x.getBoundingClientRect()); e.forEach((a, i) => e.forEach((d, j) => { if (j > i && a.bottom > d.top + 0.5 && d.bottom > a.top + 0.5) n++; })); }); return n; })() }; });
ok("opens on the launch week", c.title === "December 2026" && c.week === "2026-12-14" && c.launchShown, c);
ok("this launch and others drawn", c.mine > 0 && c.oth > 0, c); ok("team work in the all-day row", c.team.length > 0, c.team);
ok("all-day chips say their words", c.words, c); ok("legend swatches 12 and centred", c.keys.every((x) => x === "12x12@0" || x === "12x12@-0"), c.keys);
ok("nothing can be dragged here", c.drag === 0, c.drag); ok("no page scroll, tabs fit", !c.hscroll && !c.segOut, c); ok("blocks don't overlap or spill", !c.overlap && !c.spill, c); ok("zone and key", c.tz === "IST" && (phone || /All times IST/.test(c.key)), c);
await p.screenshot({ path: `${out}/lc-${tag}.png`, fullPage: true });
// Counts: the same people rule, and 17 Dec agrees with With other launches
const n = await p.evaluate(() => { const x = V1.msgLoad(parseISO("2026-12-17"), 1, launchById("ist")).days[0]; const other = V1.msgLoad(parseISO("2026-12-10"), 1, launchById("ist")).days[0]; return { total: x.total, who: x.who.plan, teamsOnly: other.got.filter((u) => u.l.id === "pt").length }; });
ok("17 Dec is 3 for a Free person", n.total === 3 && n.who === "free", n); ok("a Teams-only launch isn't counted", n.teamsOnly === 0, n);
// Moving
await p.locator("[data-act=v1LcShift][data-by='1']").click(); await p.waitForTimeout(900); ok("next week", (await p.evaluate(() => S.lc.week)) === "2026-12-21", await p.evaluate(() => S.lc.week));
for (let i = 0; i < 4; i++) { await p.locator("[data-act=v1LcShift][data-by='1']").click(); await p.waitForTimeout(250); } await p.waitForTimeout(700);
ok("stops at the end", await p.evaluate(() => { const s = document.querySelector(".wx-sc"); return s.scrollLeft > 0 && !/Couldn't/.test(document.body.innerText); }));
await p.locator("[data-act=v1LcHome]").click(); await p.waitForTimeout(900); ok("Launch week", (await p.evaluate(() => S.lc.week)) === "2026-12-14");
ok("the Overview's week is untouched", (await p.evaluate(() => S.vcal.week)) === week0);
if (!phone) { const tip = async (sel) => { const e = p.locator(sel).first(); await e.scrollIntoViewIfNeeded(); await e.hover(); await p.waitForTimeout(150); return p.evaluate(() => { const x = document.getElementById("tlo-tip"); return x?.classList.contains("on") ? x.innerText.replace(/\n/g, " | ") : ""; }); };
  const t1 = await tip(".wx-one .wt-tz"), t2 = await tip(".wx-one .mg-chip.l.me"), t3 = await tip(".wx-one .wt-ev.me"); ok("hovers say the zone", /India time/.test(t1) && /10 am IST/.test(t2) && / IST/.test(t3), [t1, t2, t3]); if (w === "1440") console.log("hover:", t1, "//", t2, "//", t3); }
// A block opens its touchpoint and the calendar stays
await p.evaluate(() => document.querySelector(".wx-one .wt-ev.me").click()); await p.waitForTimeout(500);
ok("a block opens its drawer on the calendar", await p.evaluate(() => /#\/l\/ist\/plan\/./.test(location.hash) && !!document.querySelector(".wx-one")), await p.evaluate(() => location.hash));
// Leaving a calendar and coming back keeps its week
const lcShown = () => p.evaluate(() => { const s = document.querySelector(".wx-sc").getBoundingClientRect(); return [...document.querySelectorAll(".wx-one .wt-dh")].filter((x) => { const r = x.getBoundingClientRect(); return r.left >= s.left + 40 && r.right <= s.right + 1; }).map((x) => x.innerText.replace(/\s+/g, " ")).join(); });
await p.evaluate(() => { location.hash = "#/l/ist/plan"; }); await p.waitForTimeout(500); // close the drawer
for (const how of ["home", "next"]) {
  await p.locator("[data-act=v1LcHome]").click(); await p.waitForTimeout(800); if (how === "next") { await p.locator("[data-act=v1LcShift][data-by='1']").click(); await p.waitForTimeout(800); }
  const wk = await p.evaluate(() => S.lc.week); await p.evaluate(() => { location.hash = "#/playbook"; }); await p.waitForTimeout(300); await p.evaluate(() => { location.hash = "#/l/ist/plan"; }); await p.waitForTimeout(500);
  const now = await p.evaluate(() => S.lc.week), shown = await lcShown(); ok(`the launch calendar comes back to its week (${how})`, wk === now && (how === "home" ? /Thu 17/.test(shown) && wk === "2026-12-14" : /Mon 21/.test(shown) && wk === "2026-12-21"), { wk, now, shown });
}
await p.evaluate(() => { location.hash = "#/launches"; S.phCal = true; S.vcal.mode = "week"; S.vcal.week = "2026-12-14"; S.vcal.wxGo = "2026-12-14"; render(); }); await p.waitForTimeout(500);
const weekShown = () => p.evaluate(() => { const s = document.querySelector(".wx-sc"), r = s.getBoundingClientRect(), c = [...s.querySelectorAll(".wt-dh")].find((x) => x.getBoundingClientRect().left >= r.left + 40); return `${c.innerText.replace(/\s+/g, " ")} / ${S.vcal.week}`; });
const w1 = await weekShown(); await p.evaluate(() => { location.hash = "#/playbook"; }); await p.waitForTimeout(300); await p.evaluate(() => { location.hash = "#/launches"; }); await p.waitForTimeout(500); const w2 = await weekShown();
await p.evaluate(() => document.querySelector("[data-act=v1CalMode][data-m=month]").click()); await p.waitForTimeout(300); await p.evaluate(() => document.querySelector("[data-act=v1CalMode][data-m=week]").click()); await p.waitForTimeout(500); const w3 = await weekShown();
ok("the Overview's week survives leaving, and Month and back", w1 === w2 && w1 === w3 && /2026-12-14/.test(w1), [w1, w2, w3]);
await p.evaluate(() => { location.hash = "#/l/ist/plan"; }); await p.waitForTimeout(400);
// The other two views, and launches that have no day or a far one
await p.evaluate(() => { location.hash = "#/l/ist/plan"; }); await p.waitForTimeout(300);
ok("a saved With other launches opens Calendar", await p.evaluate(() => { S.tlMode["plan-ist"] = "overview"; render(); return !!document.querySelector(".wx-one") && !document.querySelector(".tlx"); }));
const segOf = (v) => p.evaluate((v) => { S.lpCal = v; store.set("lpCal", v); render(); return [...document.querySelectorAll(".lp-bar .seg button")].map((x) => x.textContent).join(); }, v);
ok("Both", (await segOf("both")) === "List,With other launches,Calendar"); ok("timeline only", (await segOf("timeline")) === "List,With other launches");
ok("a saved Calendar opens the timeline when that's the choice", await p.evaluate(() => { S.tlMode["plan-ist"] = "cal"; render(); return !!document.querySelector(".tlx"); }));
await p.reload(); await p.waitForTimeout(700); const pinned = await p.evaluate(() => typeof TEST_BUILD !== "undefined"); ok(pinned ? "production keeps Calendar whatever was stored" : "the choice survives a reload", (await p.evaluate(() => S.lpCal)) === (pinned ? "cal" : "timeline"));
await p.evaluate(() => { store.set("lpCal", null); }); await p.reload(); await p.waitForTimeout(700); ok("Calendar is the default", (await p.evaluate(() => S.lpCal)) === "cal");
await p.evaluate(([v]) => { if (v) S.pbRole = "member"; const add = (id, name, date, time, tz, plans) => { const l = { id, name, icon: "📣", kind: "feature", level: "big", date, time, tz, planned: { sprint: 27, on: "30/11" }, custom: true }; if (launchById(id)) return; LAUNCHES.push(l); S.target[id] = { aud: "all", rollout: "1/16", plans, plat: ["web"], regions: ["Global"] }; S.pick[id] = new Set(kitFor(l).map((k) => k.id)); S.prio.p[id] = "P0"; S.prio.order.push(id); };
  add("ist", "tesing", "2026-12-17", "10:00", "IST", ["free"]); add("pt", "Pacific one", "2026-12-09", "20:00", "PT", ["teams"]); location.hash = "#/l/ist/plan"; S.tlMode["plan-ist"] = "cal"; render(); }, [viewer]); await p.waitForTimeout(500);
const laps = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll(".wx-one .mg-chip.l")].map((x) => [x.dataset.th, x.dataset.tl])));
ok("a launch on another day says whether it reaches the same people", /With tesing: Free .*get both/.test(laps["Christmas on Emergent"] || "") && /With tesing: Different plans: Pacific one/.test(laps["Pacific one"] || ""), laps);
await p.evaluate(() => { S.lpCal = "both"; render(); }); await p.locator(".lp-bar .seg button", { hasText: "With other" }).click(); await p.waitForTimeout(400);
const tl = await p.evaluate(() => ({ lanes: document.querySelectorAll(".tlx-lane").length, brief: [...document.querySelectorAll(".tlx-n")].some((x) => /Brief Support/.test(x.dataset.tl)), facts: document.querySelector(".tlx-facts").innerText.replace(/\s+/g, " ") }));
ok("timeline still there, no internal brief as a message", tl.lanes > 2 && !tl.brief, tl); ok("grammar", !/1 launch reach the/.test(tl.facts), tl.facts);
await p.evaluate(() => { location.hash = "#/l/pt/plan"; S.tlMode["plan-pt"] = "cal"; render(); }); await p.waitForTimeout(500);
ok("a launch set in PT", await p.evaluate(() => /8 pm PT \(9:30 am IST, Thu 10 Dec\)/.test(document.querySelector(".lc-when").textContent)), await p.evaluate(() => document.querySelector(".lc-when")?.textContent));
const un = await p.evaluate(() => { const l = LAUNCHES.find((x) => !launchDate(x) && !x.example); if (!l) return null; S.tlMode[`plan-${l.id}`] = "cal"; location.hash = `#/l/${l.id}/plan`; return l.id; }); await p.waitForTimeout(400);
if (un) ok("no day: no Calendar tab, still draws", await p.evaluate(() => !/Couldn't draw/.test(document.body.innerText) && ![...document.querySelectorAll(".lp-bar .seg button")].some((x) => x.textContent === "Calendar")));
if (errs.length) { bad++; console.log("ERRORS", errs); }
console.log(tag, bad ? `${bad} failed` : "all pass"); await b.close(); process.exit(bad ? 1 : 0);
