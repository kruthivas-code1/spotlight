import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: 1512, height: 900 } });
await p.goto(`file://${process.argv[2]}?sample&today=2026-11-12#/new`); await p.waitForTimeout(500);
const tot = { controls: 0, words: 0, numbers: 0, jargon: 0 };
for (const [i, n] of [[0, "Name and size"], [1, "Who gets it"], [2, "Launch day"], [3, "Review"]]) {
  await p.evaluate((i) => { Object.assign(S.req, { name: "Team workspaces", manual: true, f: i, picked: i >= 2, f3max: 3 }); render(); }, i); await p.waitForTimeout(400);
  const m = await p.evaluate(() => {
    const scope = [document.querySelector(".n3-main"), document.querySelector(".n3-sum")].filter(Boolean);
    const vis = (e) => e.offsetParent !== null;
    const text = scope.map((s) => s.innerText).join(" ");
    const controls = scope.reduce((c, s) => c + [...s.querySelectorAll("button, input, textarea, select, a[href]")].filter(vis).length, 0);
    const jargon = ["touchpoint", "playbook", "Linear", "P0", "P1", "P2", "rollout", "1/16", "message budget", "cohort", "launch week", "checkpoint"].reduce((s, w) => s + (text.match(new RegExp(w, "gi")) || []).length, 0);
    return { controls, words: text.split(/\s+/).filter(Boolean).length, numbers: (text.match(/\b\d[\d.,k%]*\b/g) || []).length, jargon, height: document.querySelector(".main").scrollHeight };
  });
  for (const k of Object.keys(tot)) tot[k] += m[k];
  console.log(n.padEnd(14), JSON.stringify(m));
}
console.log("TOTAL         ", JSON.stringify(tot));
await b.close();
