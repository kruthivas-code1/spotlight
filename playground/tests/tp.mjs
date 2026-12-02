// A touchpoint's panel, redone (2 Dec): every touchpoint opens, decisions are pinned, one main button, Previous in ⌘K.
//   node tests/tp.mjs <abs dist/test.html> <outdir>
import { createRequire } from "node:module";
const { chromium } = createRequire("/Users/kruthivas/Emergent-Dc/package.json")("playwright");
const [f, out] = process.argv.slice(2), b = await chromium.launch({ channel: "chrome" });
let n = 0, bad = 0; const ok = (t, c, g) => { n++; if (!c) { bad++; console.log("FAIL", t, JSON.stringify(g)?.slice(0, 400)); } };
const open = async ({ w = 1440, dark = 0, role = "admin", team = "Marketing", set = {} } = {}) => {
  const p = await (await b.newContext({ viewport: { width: w, height: 900 } })).newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(`file://${f}?sample&today=2026-11-12#/launches`);
  await p.evaluate(([d, r, t, s]) => { localStorage.clear(); store.set("onboarded", true); store.set("theme", d ? "dark" : "light"); store.set("pbRole", r); store.set("role", t); for (const k in s) store.set(k, s[k]); }, [dark, role, team, set]);
  await p.reload(); await p.waitForTimeout(400); p.errs = errs; return p;
};
const look = (p) => p.evaluate(() => {
  const d = document.querySelector(".drawer.pp"); if (!d) return null;
  const r = (s) => d.querySelector(s)?.getBoundingClientRect();
  const body = d.querySelector(".pp-body"), al = d.querySelector(".tp-alerts");
  return { tp: d.classList.contains("tp"), title: d.querySelector(".pp-head b")?.textContent, alerts: [...d.querySelectorAll(".tp-al b")].map((x) => x.textContent), alertIn: al ? al.parentElement === d : null,
    primaries: [...d.querySelectorAll(".btn.primary")].filter((x) => x.offsetParent).map((x) => x.textContent.trim()), foot: [...d.querySelectorAll(".pp-foot .btn")].filter((x) => x.offsetParent).map((x) => x.textContent.trim()),
    steps: [...d.querySelectorAll(".tp-steps li")].map((x) => x.className), cells: [...d.querySelectorAll(".tp-cells .lo-c")].map((x) => x.innerText.replace(/\s+/g, " ")),
    empty: [...d.querySelectorAll(".wk-row")].length, hs: d.scrollWidth - d.clientWidth, clipped: [...d.querySelectorAll(".tp-head b, .tp-al b, .lo-c b, .lo-cs, .btn")].filter((x) => x.offsetParent && x.scrollWidth > x.clientWidth + 1).map((x) => x.textContent.trim()), w: Math.round(d.getBoundingClientRect().width) };
});
// every touchpoint of every launch opens, as Admin
{
  const p = await open(), all = await p.evaluate(() => LAUNCHES.filter((l) => !l.example).flatMap((l) => kitFor(l).map((k) => [l.id, k.id, V1.isMissed(l, k)])));
  let opened = 0, missed = [];
  for (const [l, k, m] of all) { await p.evaluate((h) => { location.hash = h; }, `#/l/${l}/plan/${k}`); await p.waitForTimeout(60); const r = await look(p); if (r && r.tp) opened++; if (m) missed.push([l, k]); if (r) ok(`${l}/${k} one main button, no old rows`, r.primaries.length <= 1 && !r.empty && r.hs <= 0, r); }
  ok(`every touchpoint opens (${opened}/${all.length})`, opened === all.length, opened); console.log(all.length, "touchpoints,", missed.length, "missed");
  ok("no errors, Admin", !p.errs.length, p.errs); globalThis.MISSED = missed; await p.close();
}
const [ml, mk] = MISSED[0] || ["sma", "early-bird-page"];
for (const [w, dark, role] of [[1440, 0, "admin"], [1440, 1, "admin"], [1440, 0, "editor"], [1440, 0, "member"], [390, 1, "admin"], [390, 0, "member"], [1024, 0, "admin"]]) {
  const t = `${w}${dark ? "d" : ""} ${role}`, p = await open({ w, dark, role, team: "Marketing" });
  await p.evaluate((h) => { location.hash = h; }, `#/l/${ml}/plan/${mk}`); await p.waitForTimeout(300);
  let r = await look(p); const runs = role !== "member";
  ok(`${t} missed is a pinned banner`, r.alerts.some((x) => /^Missed/.test(x)) && r.alertIn, r);
  ok(`${t} one main button, the banner's when it decides`, runs ? r.primaries.length === 1 && r.primaries[0] === "Move to a new day" : r.primaries.length <= 1, r.primaries);
  ok(`${t} four cells, missed on reaches users`, r.cells.length === 4 && /Missed/.test(r.cells[1]), r.cells);
  ok(`${t} nothing clipped, no sideways scroll`, !r.clipped.length && r.hs <= 0, r);
  await p.screenshot({ path: `${out}/tp-missed-${t.replace(/ /g, "-")}.png` });
  if (runs) {
    await p.click(".tp-al [data-act=v1MissMove]"); await p.waitForTimeout(150); ok(`${t} move opens its day`, !!(await p.$(".tp-al input[type=date]")));
    await p.screenshot({ path: `${out}/tp-move-${t.replace(/ /g, "-")}.png` });
    await p.click(".tp-al [data-act=v1MissMoveDo]"); await p.waitForTimeout(250); r = await look(p);
    ok(`${t} moved: banner gone, next step is the main button`, !r.alerts.length && r.primaries.length === 1, r);
  }
  if (w === 1440 && !dark && role === "member") {
    // a Viewer on the making team asks for more time on a touchpoint that isn't missed
    const k2 = await p.evaluate(() => { const l = launchById("christmas") || LAUNCHES.find((x) => !x.example && !x.rollout); const k = kitFor(l).find((k) => k.owner === S.role && k.due && k.status !== "approved" && !V1.isMissed(l, k)); return k ? [l.id, k.id] : null; });
    if (k2) { await p.evaluate((h) => { location.hash = h; }, `#/l/${k2[0]}/plan/${k2[1]}`); await p.waitForTimeout(250); r = await look(p); ok("viewer: their next step, need more time", r.foot.includes("Need more time") && r.primaries.length === 1, r);
      await p.click(".pp-foot [data-act=v1AskOpen]"); await p.waitForTimeout(150); await p.fill("[data-in=v1AskTo]", "2026-12-10"); await p.waitForTimeout(100); await p.fill("[data-in=v1AskWhy]", "waiting on copy"); await p.click(".tp-al [data-act=v1AskSend]"); await p.waitForTimeout(250); r = await look(p);
      ok("viewer: asked shows as waiting", r.alerts.some((x) => /asked for more time/.test(x)) && !r.foot.includes("Need more time"), r); await p.screenshot({ path: `${out}/tp-asked-viewer.png` });
      await p.evaluate(() => { S.pbRole = "admin"; store.set("pbRole", "admin"); render(); }); await p.waitForTimeout(200); r = await look(p); ok("admin: give the time is the main button", r.primaries[0] === "Give the time", r.primaries); await p.screenshot({ path: `${out}/tp-ask-admin.png` });
      await p.click(".tp-al [data-act=v1AskOk]"); await p.waitForTimeout(200); r = await look(p); ok("given: banner gone", !r.alerts.length, r);
      // the work link
      await p.fill("[data-in=v1WorkUrl]", "figma.com/file/abc"); await p.click("[data-act=v1WorkAdd]"); await p.waitForTimeout(200); ok("link added", /figma\.com/.test(await p.textContent(".tp-wl"))); await p.screenshot({ path: `${out}/tp-link.png` }); }
  }
  ok(`${t} no errors`, !p.errs.length, p.errs); await p.close();
}
// Previous, from ⌘K
{ const p = await open({ set: { tpLook: "previous" } }); await p.evaluate((h) => { location.hash = h; }, `#/l/${ml}/plan/${mk}`); await p.waitForTimeout(250); const r = await look(p); ok("previous panel is back", r && !r.tp && r.empty > 0, r); await p.screenshot({ path: `${out}/tp-previous.png` });
  await p.keyboard.press("Meta+k"); await p.click('.ctl [role=tab][data-t="app"]'); ok("in ⌘K", (await p.$$eval(".ctl-set .grow", (x) => x.map((e) => e.textContent))).includes("Touchpoint panel")); await p.close(); }
console.log(bad ? `${bad} of ${n} FAILED` : `ALL ${n} PASS`); await b.close();
