// New launch step 1 (26 Nov): only a name and a size are needed; the Design card is optional.
//   node tests/nldesign.mjs <abs dist file> <outdir>
import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" });
for (const [w, h] of [[1440, 900], [1024, 800], [390, 844]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } }); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(`file://${file}?sample&today=2026-11-12#/launches`); await p.evaluate(() => { store.set("onboarded", true); });
  await p.goto(`file://${file}?sample&today=2026-11-12#/new`); await p.reload(); await p.waitForTimeout(400);
  // Fill name + size + design heading, attach a PRD name, then continue to step 2 to prove optional fields don't block.
  await p.fill("#n3-name", "Team workspaces");
  await p.fill('[data-k="head"]', "Build apps together"); await p.fill('[data-k="desc"][data-l="__req"]', "Invite your team.");
  await p.fill('[data-k="link"]', "https://example.com/prd");
  await p.evaluate(() => { const m = document.querySelector(".main"); m.scrollTop = m.scrollHeight; }); await p.waitForTimeout(200);
  await p.screenshot({ path: `${out}/design-${w}.png` });
  const info = await p.evaluate(() => ({ copy: S.copy.__req, rail: [...document.querySelectorAll(".n3r-sub li")].map((x) => x.textContent.trim()), sideways: document.querySelector(".main").scrollWidth - document.querySelector(".main").clientWidth }));
  await p.click('[data-lv="feature"]'); await p.waitForTimeout(150);
  await p.click('[data-act="n3RNext"]'); await p.waitForTimeout(250);
  const step = await p.evaluate(() => S.req.rs);
  console.log(w, JSON.stringify(info), "step after Continue:", step, errs.length ? errs : "no errors");
  await p.close();
}
await b.close();
