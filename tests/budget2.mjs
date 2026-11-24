// Message budget, by channel: plans, early birds, weeks, what to change, and the playbook's limits feeding it.
//   node tests/budget2.mjs dist/test.html <outdir> [width] [scheme]
import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out, w = "1440", scheme = "light"] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); let errs = 0;
const p = await b.newPage({ viewport: { width: +w, height: w === "390" ? 844 : 900 }, colorScheme: scheme }); p.on("pageerror", (e) => { errs++; console.log("ERR", e.message); });
const F = `file://${file}?sample&today=2026-11-12`;
await p.goto(F + "#/budget"); await p.evaluate(() => { store.set("mbLook", "channels"); store.set("msgCaps", null); }); await p.reload(); await p.waitForTimeout(500);
const read = () => p.evaluate(() => ({ wk: document.querySelector(".mb2-wk b").textContent, strip: [...document.querySelectorAll(".mb2-m")].map((m) => m.innerText.replace(/\n/g, " ")).join(" | "), recs: document.querySelectorAll(".mb2-rl li").length, plans: [...document.querySelectorAll(".mb2-p")].map((x) => x.innerText.replace(/\n/g, " ")).join(" | ") }));
console.log("pro:", JSON.stringify(await read())); await p.screenshot({ path: `${out}/mb2-${w}-${scheme}-1.png` });
await p.click('.mb2-who [data-v="free"]'); await p.waitForTimeout(200); console.log("free:", JSON.stringify(await read()));
await p.check(".mb2-early input"); await p.waitForTimeout(200); console.log("free + early:", JSON.stringify(await read()));
await p.click('[data-act="v1Mb2Wk"][data-by="1"]'); await p.waitForTimeout(200); console.log("next week:", JSON.stringify(await read()));
await p.goto(F + "#/playbook/limits"); await p.waitForTimeout(300);
await p.click('[data-act="v1CapNum"][data-k="inbox"][data-f="day"][data-by="1"]'); await p.waitForTimeout(150);
await p.goto(F + "#/budget"); await p.waitForTimeout(300); console.log("email limit 2 a day:", JSON.stringify(await read()));
console.log(errs ? `${errs} errors` : "no errors"); await b.close();
