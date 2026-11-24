// The simple playbook: sizes, one list with a ruler, a panel; admins edit and add in the panel.
import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out, w = "1512", scheme = "light", role = "admin"] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); let errs = 0;
const p = await (await b.newContext({ viewport: { width: +w, height: w === "390" ? 844 : 900 }, colorScheme: scheme })).newPage(); p.on("pageerror", (e) => { errs++; console.log("ERR", e.message); });
await p.goto(`file://${file}?sample&today=2026-11-12#/playbook`); await p.evaluate((role) => { localStorage.setItem("spotlight:onboarded", "true"); localStorage.setItem("spotlight:pbLook", '"simple"'); localStorage.setItem("spotlight:pbRole", JSON.stringify(role)); }, role); await p.reload(); await p.waitForTimeout(500);
const shot = (n) => p.waitForTimeout(300).then(() => p.screenshot({ path: `${out}/pb-${w}-${scheme}-${role}-${n}.png` }));
console.log("sizes:", await p.$$eval(".spb-size", (xs) => xs.map((x) => x.innerText.replace(/\s+/g, " ")).join(" | ")));
console.log("rows:", await p.$$eval(".spb-row", (xs) => xs.length), "| marks:", await p.$$eval(".spb-mk", (xs) => xs.length), "| panel:", await p.$eval(".spb-pane .spb-ph b", (x) => x.textContent).catch(() => "-"), "| page h", await p.evaluate(() => document.querySelector(".main").scrollHeight));
await shot(1);
await p.click(".spb-row:nth-of-type(2)"); await p.waitForTimeout(250); console.log("picked:", await p.evaluate(() => location.hash), "|", await p.$eval(".spb-pane .spb-ph b", (x) => x.textContent));
if (w === "390") { await shot("phone-detail"); await p.click(".spb-back"); await p.waitForTimeout(250); }
await p.click('.spb-size[data-v="improvement"]'); await p.waitForTimeout(250); console.log("improvement rows:", await p.$$eval(".spb-row", (xs) => xs.length), "| hash", await p.evaluate(() => location.hash));
if (role === "admin") {
  // Admins edit in place now; the old Edit switch is gone.
  if (await p.$('[data-act="pbMode"][data-v="edit"]')) { await p.click('[data-act="pbMode"][data-v="edit"]'); await p.waitForTimeout(200); }
  console.log("edit mode: add btn", !!(await p.$('.spb-list [data-act="v1TpAdd"]')), "| prio seg", !!(await p.$(".spb-prio")));
  if (w === "390") { await p.click(".spb-row"); await p.waitForTimeout(250); }
  await p.click('.spb-pane [data-act="v1RuleEdit"]'); await p.waitForTimeout(250); console.log("form:", await p.$eval(".spb-edit .spb-ph b", (x) => x.textContent), "| fields", await p.$$eval(".spb-edit .spb-f", (x) => x.length)); await shot(2);
  await p.click('[data-act="v1RuleCancel"]'); await p.waitForTimeout(200);
  if (w === "390") { await p.click(".spb-back"); await p.waitForTimeout(250); }
  await p.click('.spb-list [data-act="v1TpAdd"]'); await p.waitForTimeout(300); await p.click('[data-act="v1TpNew"]'); await p.waitForTimeout(300);
  // A new touchpoint is the short form now (v1zzzz-fb.js), in every playbook layout.
  await p.fill('.tf [data-k="name"]', "Webinar invite"); await p.fill('.tf [data-k="what"]', "A live walkthrough"); await p.click('.tf [data-act="v1TfWhere"][data-v="inbox"]'); await p.waitForTimeout(150); await shot(3);
  await p.click('.tf [data-act="v1TfSave"]'); await p.waitForTimeout(400);
  console.log("added:", await p.evaluate(() => location.hash), "| in list:", await p.$$eval(".spb-row b", (xs) => xs.some((x) => x.textContent.includes("Webinar invite"))), "| toast", await p.evaluate(() => S.toast));
} else {
  console.log("viewer: add", !!(await p.$('[data-act="v1TpAdd"]')), "| edit", !!(await p.$('.spb-pane [data-act="v1RuleEdit"]')));
}
console.log("errors", errs); await b.close();
