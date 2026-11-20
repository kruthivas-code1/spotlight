import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: 1512, height: 900 } });
await p.goto(`file://${file}?sample&today=2026-11-12#/new`); await p.waitForTimeout(500);
await p.fill('[data-in="v1ReqName"]', "Team workspaces");
for (const [i, name] of [[0, "what"], [1, "when"], [2, "plan"], [3, "content"]]) {
  await p.evaluate((i) => { Object.assign(S.req, { step: i, picked: true }); if (i >= 2 && !S.req.picks) S.req.picks = null; render(); }, i); await p.waitForTimeout(350);
  await p.screenshot({ path: `${out}/nl-${name}.png`, fullPage: false });
  const h = await p.evaluate(() => document.querySelector(".main").scrollHeight); console.log(name, "page height", h);
}
await b.close();
