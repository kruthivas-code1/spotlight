// New launch's summary card keeps one shape (27 Nov): the launch, Who and Day (one line each, words not step numbers),
// the three counts, then the open step's part. Answering never moves what's above that part.
//   node tests/n3card.mjs <abs dist file> <outdir> [width] [dark]
import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out, w = "1440", dark = ""] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); const p = await b.newPage({ viewport: { width: +w, height: +w < 500 ? 844 : 900 } });
const errs = []; p.on("pageerror", (e) => errs.push(e.message));
await p.goto(`file://${file}?sample&today=2026-11-12#/new`);
await p.evaluate((d) => { localStorage.clear(); store.set("onboarded", true); if (d) store.set("theme", "dark"); }, dark); await p.reload(); await p.waitForTimeout(900);
const tag = `${w}${dark ? "d" : ""}`;
const look = (label) => p.evaluate((label) => {
  const c = document.querySelector(".n3c"); if (!c) return { label, none: true };
  const y = (sel) => { const e = c.querySelector(sel); return e ? Math.round(e.getBoundingClientRect().top - c.getBoundingClientRect().top) : null; };
  const hgt = (sel) => { const e = c.querySelector(sel); return e ? Math.round(e.getBoundingClientRect().height) : null; };
  return { label, facts: y(".n3c-fs"), factsH: hgt(".n3c-fs"), tiles: y(".n3c-t"), tilesH: hgt(".n3c-t"), part: y(".n3c-b"), text: [...c.querySelectorAll(".n3c-fv")].map((x) => x.textContent).join(" | "), step: /Step \d/.test(c.textContent) };
}, label);
const rows = [];
rows.push(await look("start"));
await p.fill(".nl-namei", "Team workspaces"); await p.waitForTimeout(200);
await p.click('[data-act="n3Size"][data-v="feature"], .n3z[data-v="feature"]').catch(() => p.evaluate(() => { S.req.manual = true; S.req.level = "feature"; render(); }));
await p.waitForTimeout(300); rows.push(await look("size"));
await p.screenshot({ path: `${out}/card-1-${tag}.png` });
await p.evaluate(() => { ACT.ctlRun({ dataset: { id: "new-who" } }); S.req.ans = {}; render(); }); await p.waitForTimeout(400); rows.push(await look("who empty"));
await p.screenshot({ path: `${out}/card-2a-${tag}.png` });
for (const [act, label] of [["n3Aud", "audience"], ["n3Plan", "plans"], ["n3Plat", "platform"], ["n3Reg", "region"]]) {
  const el = await p.$(`[data-act="${act}"]`); if (el) { await el.click(); await p.waitForTimeout(300); }
  rows.push(await look(label));
}
await p.screenshot({ path: `${out}/card-2b-${tag}.png` });
await p.evaluate(() => { ACT.ctlRun({ dataset: { id: "new-when" } }); render(); }); await p.waitForTimeout(400); rows.push(await look("day empty"));
await p.evaluate(() => { ACT.ctlRun({ dataset: { id: "new-when-day" } }); render(); }); await p.waitForTimeout(400); rows.push(await look("day picked"));
await p.screenshot({ path: `${out}/card-3-${tag}.png` });
await p.evaluate(() => { ACT.ctlRun({ dataset: { id: "new-plan" } }); render(); }); await p.waitForTimeout(400); rows.push(await look("plan"));
const ys = (k) => [...new Set(rows.filter((r) => !r.none).map((r) => r[k]))];
console.log(tag, rows.map((r) => `${r.label}: facts ${r.facts}/${r.factsH} tiles ${r.tiles}/${r.tilesH} part ${r.part} · ${r.text}`).join("\n"));
console.log("stable facts:", ys("facts"), "tiles:", ys("tiles"), "part:", ys("part"), "step numbers:", rows.some((r) => r.step), errs.length ? errs : "no errors");
await b.close();
