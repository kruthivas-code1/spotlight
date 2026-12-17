// Upgrade: what the build in use saved must read the same in the new one, on this device and in the shared store, and the
// new build must not write anything just by being opened. Also roles from the account, and every page at three sizes.
//   node tests/upgrade.mjs <abs old spotlight.html> <abs new spotlight.html> <outdir>
import { createRequire } from "node:module"; import { readFileSync } from "node:fs";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [oldF, newF, out] = process.argv.slice(2), HTML = { old: readFileSync(oldF, "utf8"), new: readFileSync(newF, "utf8") };
const b = await chromium.launch({ channel: "chrome" }); let bad = 0; const ok = (n, c, got) => { if (!c) bad++; console.log(c ? "PASS" : "FAIL", n, c ? "" : JSON.stringify(got)); };
const URL = "http://spotlight.test/";
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const sum = (p) => p.evaluate(() => JSON.stringify({ launches: LAUNCHES.filter((l) => !l.example && l.id !== "__req").map((l) => ({ id: l.id, name: l.name, date: launchDate(l) && toISO(launchDate(l)), time: l.time, tz: l.tz, level: l.level, t: V1.target(l), kit: kitFor(l).map((k) => [k.id, S.linear[`${l.id}:${k.id}`] ? k.status : "", /* only a status someone set: until 30 Nov the others were made up */ k.owner, toISO(V1.outDate(l, k) || new Date(0))]), copy: S.copy[l.id] || null, prio: S.prio.p[l.id] })), rules: S.rules, caps: V1.caps(), dates: S.dates, log: LAUNCHES.filter((l) => !l.example && l.id !== "__req").map((l) => V1.logOf(l).length) }));
// The store, as the existing sync test fakes it: snapshots say whether they came from a cache, which the app waits for.
const store = new Map(); const writes = [];
const init = (who) => {
  const snap = (v) => ({ exists: v !== null, data: () => JSON.parse(JSON.stringify(v)), metadata: { fromCache: false } });
  const all = (cb) => window.__dbAll().then((xs) => cb({ docs: xs.map(([k, d]) => ({ id: k.slice(9), data: () => d })), metadata: { fromCache: false } }));
  const db = { doc: (path) => ({ get: async () => snap(await window.__dbGet(path)), set: async (v) => window.__dbSet(path, v), onSnapshot: (cb) => { window.__dbGet(path).then((v) => cb(snap(v))); return () => {}; } }), collection: () => ({ onSnapshot: (cb) => { all(cb); return () => {}; } }) };
  const user = { isOwner: () => who === "owner", canEdit: () => who !== "viewer", can: () => who !== "viewer", id: async () => `u-${who}`, me: async () => ({ id: `u-${who}`, name: "Test Person" }), profiles: async () => ({}) };
  window.claude = { use: async (n) => (n === "user" ? user : n === "db" ? db : null) };
  localStorage.setItem("spotlight:onboarded", "true");
};
const open = async (v, who) => {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage(); p.errs = [];
  p.on("pageerror", (e) => p.errs.push(e.message)); p.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && p.errs.push(m.text().slice(0, 300)));
  await p.exposeFunction("__dbGet", (k) => store.get(k) ?? null); await p.exposeFunction("__dbAll", () => [...store.entries()].filter(([k]) => k.startsWith("launches/"))); await p.exposeFunction("__dbSet", (k, d) => { writes.push(k); store.set(k, d); });
  await p.addInitScript(init, who); await p.route("**/*", (r) => (r.request().url().startsWith(URL) ? r.fulfill({ contentType: "text/html", body: HTML[v] }) : r.abort()));
  await p.goto(`${URL}#/launches`); await p.waitForTimeout(1600); p.done = () => ctx.close(); return p;
};
const make = async (p, name, iso) => {
  await p.evaluate(() => (location.hash = "#/new")); await p.waitForTimeout(350);
  await p.fill('[data-in="v1ReqName"]', name); await p.click('.n3z[data-lv="feature"]'); await p.fill('[data-k="line"]', "Saved by a test"); await p.fill('[data-k="link"]', "https://example.com/prd"); await p.waitForTimeout(150); await p.click('[data-act="n3RNext"]'); await p.waitForTimeout(300);
  for (const s of ['[data-act="n3Aud"][data-v="all"]', '[data-act="n3Pick"][data-f="plans"][data-v="pro"]', '[data-act="n3Pick"][data-f="plat"][data-v="web"]', '[data-act="n3Reg"][data-v="all"]']) { await p.click(s); await p.waitForTimeout(80); }
  await p.click('[data-act="n3RNext"]'); await p.waitForTimeout(300); await p.evaluate((iso) => { S.req.month = `${iso.slice(0, 7)}-01`; render(); }, iso); await p.waitForTimeout(200);
  await p.click(`[data-act="v1PickDay"][data-iso="${iso}"]`); await p.waitForTimeout(250); await p.click('[data-act="n3RNext"]'); await p.waitForTimeout(400); await p.click("[data-act=v1ReqCreate]"); await p.waitForTimeout(1800);
};
const board = { launches: [
  { id: "alpha-10", name: "Alpha", icon: "📣", kind: "feature", level: "big", date: day(17), time: "20:00", tz: "PT", planned: { sprint: 27, on: "01/12" }, custom: true },
  { id: "beta-11", name: "Beta", icon: "📦", kind: "feature", level: "feature", date: day(17), time: "10:00", tz: "IST", planned: { sprint: 27, on: "01/12" }, custom: true },
  { id: "old-12", name: "From before times", icon: "🧪", kind: "launch", level: "improvement", date: day(24), custom: true }, // no time, no target: an older row
  { id: "nodate-13", name: "No day", icon: "💡", kind: "feature", level: "feature", date: null, custom: true }], prio: { order: ["alpha-10", "beta-11", "old-12", "nodate-13"], p: { "alpha-10": "P0", "beta-11": "P1", "old-12": "P2", "nodate-13": "P2" } } };
store.set("spotlight/board", board); store.set("launches/alpha-10", { date: day(17), target: { aud: "all", rollout: "1/16", plans: ["free"], plat: ["web"], regions: ["Global"] } });
// 1. The build in use makes things and saves them
{ const p = await open("old", "owner"); await make(p, "Made by old", day(28)); await p.evaluate(() => { S.rules.announcement = { ...(S.rules.announcement || {}), what: "Changed by an admin" }; S.linear["alpha-10:teaser-email"] = "In review"; S.linear["beta-11:announcement"] = "Done"; S.dates["beta-11"] = "" + (TODAY.getFullYear() + 1) + "-01-14"; document.querySelector("[data-act]").dispatchEvent(new MouseEvent("click", { bubbles: true })); render(); }); await p.waitForTimeout(1800);
  ok("old build saved a launch, a rule and a move", [...store.keys()].some((k) => k.includes("made-by-old")) && store.get("spotlight/board").launches.length === 5 && JSON.stringify(store.get("spotlight/board").rules || {}).includes("Changed by an admin") && /-01-14$/.test((store.get("launches/beta-11") || {}).date || ""), { keys: [...store.keys()], beta: store.get("launches/beta-11") }); await p.done(); }
// 2. Each kind of account opens the same store in both builds
for (const who of ["owner", "editor", "viewer"]) {
  writes.length = 0; const o = await open("old", who), was = await sum(o); await o.done(); const p = await open("new", who), now = await sum(p), n = JSON.parse(now).launches.length;
  ok(`${who}: reads all 5 launches, exactly as the old build does`, n === 5 && was === now, { n, was: was.slice(0, 400), now: now.slice(0, 400) });
  const role = await p.evaluate(() => S.pbRole); ok(`${who}: role`, role === { owner: "admin", editor: "editor", viewer: "member" }[who], role);
  const mine = await p.evaluate(() => [...document.querySelectorAll('a[href="#/new"], [data-act="v1Add"], [data-act="v1TpAdd"]')].filter((x) => x.offsetParent && !x.classList.contains("rb-off") && x.getAttribute("aria-disabled") !== "true").length); ok(`${who}: ${who === "viewer" ? "nothing to add" : "can add"}`, who === "viewer" ? mine === 0 : mine > 0, mine);
  let views = 0;
      for (const [w, dark] of [[1440, 0], [1440, 1], [1024, 0], [390, 0], [390, 1]]) {
        await p.setViewportSize({ width: w, height: w < 500 ? 844 : 900 }); await p.evaluate((d) => { S.theme = d ? "dark" : "light"; document.documentElement.dataset.theme = S.theme; S.phCal = true; render(); }, dark);
        for (const r of ["launches", "mine", "results", "playbook", "playbook/rules", "playbook/limits", "playbook/announcement", "l/alpha-10", "l/alpha-10/plan", "l/alpha-10/results", "l/old-12", "l/old-12/plan", "l/nodate-13", "l/nodate-13/plan", "settings/profile", ...(who === "viewer" ? [] : ["new"])]) {
          await p.evaluate((r) => (location.hash = `#/${r}`), r); await p.waitForTimeout(160);
          const x = await p.evaluate(() => ({ dead: /Couldn't draw|undefined|NaN|\[object/.test(document.querySelector(".app")?.innerText || "x"), hs: document.documentElement.scrollWidth > innerWidth, empty: (document.querySelector(".main")?.innerText || "").trim().length < 20 }));
          views++; if (x.dead || x.hs || x.empty) ok(`${who} ${w}${dark ? " dark" : ""} #/${r}`, false, x);
          if (who === "owner" && !dark && w !== 1024 && ["launches", "playbook", "l/alpha-10", "l/alpha-10/plan", "new", "mine", "results"].includes(r)) await p.screenshot({ path: `${out}/up-${w}-${r.replace(/\//g, "_")}.png` });
        }
      }
      await p.setViewportSize({ width: 1440, height: 900 }); await p.evaluate(() => (location.hash = "#/l/alpha-10/plan")); await p.waitForTimeout(300);
      // The Plan bar since 17 Dec: the view (List, Calendar), then which touchpoints show as one dropdown (Both, External, Internal, with counts).
      const tabs = await p.evaluate(() => ({ seg: [...document.querySelectorAll(".lp-bar .seg button")].map((e) => e.textContent).join(), trk: document.querySelector(".lp-bar .lp-trk summary")?.textContent.trim(), opts: [...document.querySelectorAll(".lp-bar .lp-trko")].map((e) => e.dataset.v).join() })); ok(`${who}: Plan is List and Calendar, and shows Both, External or Internal`, tabs.seg === "List,Calendar" && /^Both\s*\d+/.test(tabs.trk || "") && tabs.opts === "both,ext,int", tabs);
      await p.locator(".lp-bar .seg button", { hasText: "Calendar" }).click(); await p.waitForTimeout(400); ok(`${who}: Calendar says IST and converts 8 pm PT`, await p.evaluate(() => document.querySelector(".wx-one .wt-tz")?.textContent === "IST" && /8 pm PT \(9:30 am IST/.test(document.querySelector(".lc-when").textContent)), await p.evaluate(() => document.querySelector(".lc-when")?.textContent));
      ok(`${who}: the held previews are not here`, await p.evaluate(() => !window.EmergentKit && !V1.kitOn)); ok(`${who}: no errors`, !p.errs.length, p.errs.slice(0, 3));
  ok(`${who}: looked at ${views} page views, all drawn`, views >= 75); ok(`${who}: looking around wrote nothing`, !writes.length, writes); await p.done();
}
// 3. The new build saves, and the old one can still read it (so going back is safe)
{ const p = await open("new", "owner"); await make(p, "Made by new", day(31)); const modal = await p.evaluate(() => ({ hash: location.hash, modal: S.modal && S.modal.kind, full: document.querySelector(".modal.cr")?.innerText.replace(/\s+/g, " "), text: document.querySelector(".modal.cr")?.innerText.replace(/\s+/g, " ").slice(0, 120) })); ok("after Create: the Overview and the modal", modal.hash === "#/launches" && modal.modal === "v1Created", modal); await p.screenshot({ path: `${out}/up-created.png` }); ok("the pop-up doesn't claim Linear issues that weren't made", /a part in it/.test(modal.full) && !/got their requests/.test(modal.full), modal.full); ok("the calendar behind has the launch on its day", await p.evaluate(() => LAUNCHES.some((l) => l.name === "Made by new" && !!launchDate(l)))); /* 10 Dec: its day is past the week in view, so check the calendar data */
  ok("new build saved it", [...store.keys()].some((k) => k.includes("made-by-new")) && store.get("spotlight/board").launches.length === 6 && JSON.stringify(store.get("spotlight/board").rules).includes("Changed by an admin"), [...store.keys()]); const a = await sum(p); ok("no errors creating", !p.errs.length, p.errs); await p.done();
  const o = await open("old", "owner"); const c = await sum(o); ok("the old build reads what the new one saved", JSON.parse(c).launches.length === 6 && JSON.stringify(JSON.parse(c).launches.map((l) => [l.name, l.date, l.kit])) === JSON.stringify(JSON.parse(a).launches.map((l) => [l.name, l.date, l.kit])) && !o.errs.length, { n: JSON.parse(c).launches.length, e: o.errs }); await o.done(); }
// 4. A first visit: the new onboarding, start to finish
for (const [w, h] of [[1440, 900], [390, 844]]) { const ctx = await b.newContext({ viewport: { width: w, height: h } }); const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message)); await p.route("**/*", (r) => (r.request().url().startsWith(URL) ? r.fulfill({ contentType: "text/html", body: HTML.new }) : r.abort())); await p.goto(URL); await p.waitForTimeout(900);
  const steps = []; for (let i = 0; i < 4; i++) { steps.push(await p.evaluate(() => { const m = document.querySelector(".modal.onb"), r = m?.getBoundingClientRect(); return m && { t: m.querySelector("h2").textContent, w: Math.round(r.width), h: Math.round(r.height), fits: r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1 && m.scrollWidth <= m.clientWidth + 1 }; })); await p.screenshot({ path: `${out}/up-onb${i}-${w}.png` }); if (i === 3) break; await p.click("[data-act=v1OnbNext]"); await p.waitForTimeout(250); }
  ok(`onboarding ${w}: four screens, one size, all fit`, steps.every((x) => x && x.fits) && new Set(steps.map((x) => `${x.w}x${x.h}`)).size === 1 && steps[0].t === "Welcome to Spotlight" && steps[3].t === "About you", steps);
  await p.click("[data-act=v1OnbNext]"); await p.waitForTimeout(150); ok(`onboarding ${w}: About you asks for what's missing`, await p.evaluate(() => !!document.querySelector(".onb-miss")));
  await p.fill('[data-in="v1OnbName"]', "Test Person"); await p.click(".onb-pb"); await p.click('.onb-po[data-v="Marketing"]'); /* 10 Dec: the team is a picker */ await p.click("[data-act=v1OnbNext]"); await p.waitForTimeout(700); ok(`onboarding ${w}: finishes, once`, await p.evaluate(() => !document.querySelector(".modal.onb") && store.get("onboarded") === true && S.role === "Marketing") && !errs.length, errs); await ctx.close(); }
console.log(bad ? `${bad} FAILED` : "ALL PASS"); await b.close(); process.exit(bad ? 1 : 0);
