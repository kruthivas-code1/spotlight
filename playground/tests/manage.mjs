import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [base, out] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: 1512, height: 900 } });
await p.goto(`${base}/?scenario=manage&page=blue-light`); await p.waitForTimeout(4000);
await p.getByText("Manage", { exact: true }).first().click(); await p.waitForTimeout(1500);
if (process.argv[4] === "live") {
  await p.keyboard.press("Meta+k"); await p.waitForTimeout(800);
  const br = p.getByRole("tab", { name: "Browse" }).or(p.getByRole("radio", { name: "Browse" })).first(); if (await br.count()) { await br.click(); await p.waitForTimeout(400); }
  await p.keyboard.type("After 1st publish"); await p.waitForTimeout(600); await p.keyboard.press("Enter"); await p.waitForTimeout(800);
  const opt = p.getByText("After 1st publish", { exact: true }).first(); if (await opt.count()) { await opt.click().catch(() => {}); await p.waitForTimeout(800); }
  await p.keyboard.press("Escape"); await p.waitForTimeout(400); await p.keyboard.press("Escape"); await p.waitForTimeout(1500);
  await p.screenshot({ path: `${out}/after-stage.png` });
}
const names = await p.evaluate(() => [...document.querySelectorAll("nav button, aside button, [role=navigation] button")].map((x) => x.innerText.trim()).filter((t) => t && t.length < 24));

const tabs = ["Overview", "Analytics", "Monitoring", "Security", "Domain", "Connectors", "Payments", "Secrets", "Users & Auth", "Scheduled jobs", "Social media", "SEO & AI Search", "E-mails", "Videos", "Database", "Resources", "Usage", "Billing", "Files"];
for (const t of tabs) {
  const el = p.getByText(t, { exact: true }).first();
  if (!(await el.count())) { console.log("missing", t); continue; }
  await el.click().catch(() => {}); await p.waitForTimeout(900);
  const f = t.replace(/[^a-z]+/gi, "-").toLowerCase();
  await p.screenshot({ path: `${out}/m-${f}.png` });
  const info = await p.evaluate(() => { const main = [...document.querySelectorAll("h1,h2,h3")].map((h) => h.innerText.trim()).filter(Boolean).slice(0, 8); return main.join(" / "); });
  console.log(t, "→", info.slice(0, 200));
}
await b.close();
