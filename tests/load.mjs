import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: 1512, height: 900 } });
await p.goto(`file://${process.argv[2]}?sample&today=2026-11-12#/new`); await p.waitForTimeout(500);
for (const [i, n] of [[0, "What"], [1, "When"], [2, "Plan"], [3, "Content"]]) {
  await p.evaluate((i) => { Object.assign(S.req, { name: "Team workspaces", step: i, picked: i > 1 }); render(); }, i); await p.waitForTimeout(400);
  const m = await p.evaluate(() => {
    const body = document.querySelector(".nl-body");
    const vis = (e) => e.offsetParent !== null;
    const controls = [...body.querySelectorAll("button, input, textarea, select, a[href]")].filter(vis).length;
    const words = body.innerText.split(/\s+/).filter(Boolean).length;
    const numbers = (body.innerText.match(/\b\d[\d.,k%]*\b/g) || []).length;
    const jargon = ["touchpoint", "playbook", "Linear", "P0", "P1", "P2", "rollout", "1/16", "message budget", "cohort", "launch week", "checkpoint"].reduce((s, w) => s + (body.innerText.match(new RegExp(w, "gi")) || []).length, 0);
    const warnings = body.querySelectorAll(".nl-banner, .late-ink, .bad, .wh-clash").length;
    return { controls, words, numbers, jargon, warnings, height: document.querySelector(".main").scrollHeight };
  });
  console.log(n.padEnd(8), JSON.stringify(m));
}
await b.close();
