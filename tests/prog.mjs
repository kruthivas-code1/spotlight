import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" });
for (const [w, scheme] of [["1512", "light"], ["1512", "dark"], ["390", "light"]]) {
  const p = await b.newPage({ viewport: { width: +w, height: w === "390" ? 844 : 900 }, colorScheme: scheme });
  await p.goto(`file://${file}?sample&today=2026-11-12#/new`); await p.waitForTimeout(400);
  await (await p.$(".n3-nav, .n3-prog")).screenshot({ path: `${out}/prog-${w}-${scheme}-0.png` });
  await p.fill('[data-in="v1ReqName"]', "Team workspaces"); await p.click('.n3-opt[data-lv="feature"]');
  for (const s of ['[data-act="n3Aud"][data-v="all"]', '[data-act="n3Pick"][data-f="plans"][data-v="pro"]', '[data-act="n3Pick"][data-f="plat"][data-v="web"]', '[data-act="n3Reg"][data-v="all"]']) await p.click(s);
  await p.click('[data-act="n3Next"]'); await p.waitForTimeout(300); await p.click('.dv-best [data-act="v1PickDay"]'); await p.click('[data-act="n3Next"]'); await p.waitForTimeout(500);
  await (await p.$(".n3-nav, .n3-prog")).screenshot({ path: `${out}/prog-${w}-${scheme}-2.png` });
  console.log(w, scheme, await p.$$eval(".n3-nav .nl-step, .n3-ps", (xs) => xs.map((x) => x.className.replace("n3-ps ", "")).join(" | ")));
  await p.close();
}
await b.close();
