// Production's Overview: Coming up, right of the calendar, whatever is stored; no stroke on a chip (1 Dec).
//   node tests/upnext.mjs <abs test dist file> <outdir>
import { createRequire } from "node:module";
const { chromium } = createRequire("/Users/kruthivas/Emergent-Dc/package.json")("playwright");
const [file, out] = process.argv.slice(2), b = await chromium.launch({ channel: "chrome" }); let n = 0, bad = 0; const ok = (t, c, g) => { n++; if (!c) { bad++; console.log("FAIL", t, JSON.stringify(g)?.slice(0, 500)); } };
for (const role of ["admin", "editor", "member"]) for (const [w, dark] of [[1440, 0], [1440, 1], [768, 0], [390, 1]]) for (const data of [1, 0]) {
  const t = `${role} ${w}${dark ? "d" : ""} ${data ? "data" : "empty"}`, p = await b.newPage({ viewport: { width: w, height: 900 } }), errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(`file://${file}?today=2026-11-12#/launches`);
  await p.evaluate(([d, r]) => { localStorage.clear(); store.set("onboarded", true); store.set("role", "Marketing"); store.set("theme", d ? "dark" : "light"); store.set("pbRole", r); store.set("ovSide", "current"); }, [dark, role]);
  await p.reload(); await p.waitForTimeout(500);
  await p.evaluate((d) => { if (!d) { LAUNCHES.length = 0; S.events = []; } else S.events = [{ id: "e1", name: "Team webinar", type: Object.keys(V1.EV_TYPES)[0], from: "2026-11-20", to: "2026-11-20", status: "approved", where: "Everywhere", note: "", by: "Marketing" }, { id: "e2", name: "Old meetup", type: Object.keys(V1.EV_TYPES)[0], from: "2026-11-02", to: "2026-11-02", status: "approved", where: "Everywhere", note: "", by: "Marketing" }, { id: "e3", name: "Pending talk", type: Object.keys(V1.EV_TYPES)[0], from: "2026-11-21", to: "2026-11-21", status: "pending", where: "Everywhere", note: "", by: "Marketing" }]; render(); }, data);
  await p.waitForTimeout(250);
  const r = await p.evaluate(() => { const s = document.querySelector(".hm-sidecol").getBoundingClientRect(), o = [...document.querySelector(".hm-top").children].find((x) => !x.matches(".hm-sidecol") && x.getBoundingClientRect().width > 300)?.getBoundingClientRect() || { x: 0, height: 0 }; return { role: S.pbRole, n: LAUNCHES.filter((l) => !l.example && !l.archived).length, x: [o.x, s.x, o.height, s.height].map(Math.round), up: document.querySelector(".hm-up")?.innerText, perf: /Launch performance/.test(document.body.innerText), hs: document.documentElement.scrollWidth - innerWidth, st: [...document.querySelectorAll(".wt-ev")].map((e) => getComputedStyle(e).borderLeftWidth), out: V1.byPriority().filter((l) => l.rollout || RESULTS[l.id]).map((l) => l.name) }; });
  ok(`${t} role`, r.role === role, r.role); ok(`${t} Coming up, no Launch performance`, !!r.up && !r.perf, r); ok(`${t} nothing out`, !r.out.some((x) => r.up.includes(x)), r); ok(`${t} no sideways scroll`, r.hs <= 0, r.hs); ok(`${t} no stroke`, r.st.every((x) => x === "0px"), r.st); ok(`${t} no errors`, !errs.length, errs);
  ok(`${t} events`, data ? /Team webinar/.test(r.up) && !/Old meetup|Pending talk/.test(r.up) : /Nothing planned/.test(r.up), r.up);
  if (w === 1440) ok(`${t} right of the calendar`, r.x[1] > r.x[0] && r.x[2] === r.x[3], r.x);
  if (w === 1440 && !dark && data) { await p.click(".up-ev"); await p.waitForTimeout(200); ok(`${t} the event opens`, !!(await p.$(".ev-m, .modal")), 0); console.log(role, "launches in the test:", r.n); await p.screenshot({ path: `${out}/pu-open-${role}.png` }); await p.keyboard.press("Escape"); await p.waitForTimeout(250); }
  if (dark || data) await p.screenshot({ path: `${out}/pu-${t.replace(/ /g, "-")}.png` });
  await p.close();
}
console.log(bad ? `${bad} of ${n} FAILED` : `ALL ${n} PASS`); await b.close();
