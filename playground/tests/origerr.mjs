import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const b = await chromium.launch({ channel: "chrome" }); let errs = 0;
const ctx = await b.newContext({ viewport: { width: 1512, height: 900 } });
await ctx.addInitScript(() => localStorage.setItem("spotlight:version", JSON.stringify("original")));
const p = await ctx.newPage(); p.on("pageerror", (e) => { errs++; console.log("ERR", e.message); });
for (const r of ["#/launches", "#/l/sma", "#/l/sma/plan", "#/l/sma/kit", "#/new", "#/playbook", "#/how"]) { await p.goto(`file://${process.argv[2]}?sample&today=2026-11-12${r}`); await p.waitForTimeout(400); }
console.log("Original screens:", errs ? `${errs} errors` : "no errors"); await b.close();
