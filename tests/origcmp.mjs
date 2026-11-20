// Original, old build (v50) vs new build: same screens, same data, compared pixel by pixel.
import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [oldF, newF, out, version = "original"] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" });
const routes = ["#/launches", "#/l/sma", "#/l/sma/plan", "#/l/sma/kit", "#/new", "#/playbook", "#/how"];
for (const [tag, f] of [["old", oldF], ["new", newF]]) {
  for (const scheme of ["light", "dark"]) {
    const ctx = await b.newContext({ viewport: { width: 1512, height: 900 }, colorScheme: scheme });
    await ctx.addInitScript((v) => { try { localStorage.setItem("spotlight:version", JSON.stringify(v)); localStorage.setItem("spotlight:theme", JSON.stringify("auto")); localStorage.setItem("spotlight:onboarded", "true"); localStorage.setItem("spotlight:role", JSON.stringify("All teams")); } catch {} }, version);
    const p = await ctx.newPage();
    for (const r of routes) {
      await p.goto(`file://${f}?sample&today=2026-11-12${r}`); await p.waitForTimeout(600);
      if (r === "#/launches" && tag === "old" && scheme === "light") console.log("version on page:", await p.evaluate(() => document.documentElement.dataset.version));
      await p.screenshot({ path: `${out}/${tag}-${scheme}-${r.replace(/[#/]+/g, "_")}.png` });
    }
    await ctx.close();
  }
}
await b.close();
