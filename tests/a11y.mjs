// Batch 4: setup list, the phone Overview, focus in pop-ups and drawers, field names, quiet-text contrast.
import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const out = process.argv[2];
const base = "file:///Users/kruthivas/Spotlight/playground/dist/test.html";
const b = await chromium.launch({ channel: "chrome" }); let errs = 0;
const page = async (q, role = "admin", w = 1366, dark = false) => { const p = await b.newPage({ viewport: { width: w, height: w === 390 ? 844 : 900 } }); p.on("pageerror", (e) => { errs++; console.log("ERR", e.message); });
  await p.goto(`${base}?${q}#/launches`); await p.evaluate(([role, dark]) => { localStorage.clear(); store.set("onboarded", true); store.set("pbRole", role); store.set("role", "All teams"); store.set("theme", dark ? "dark" : "light"); }, [role, dark]); await p.reload(); await p.waitForTimeout(400); return p; };
const txt = (p, sel) => p.evaluate((sel) => { const e = document.querySelector(sel); return e ? e.innerText.replace(/\s+/g, " ").trim() : null; }, sel);
const focusIs = (p) => p.evaluate(() => { const a = document.activeElement; return a ? `${a.tagName.toLowerCase()}${a.dataset.act ? "[" + a.dataset.act + "]" : ""}${a.closest(".modal") ? " (in pop-up)" : a.closest(".drawer") ? " (in drawer)" : ""} "${(a.getAttribute("aria-label") || a.textContent || "").trim().slice(0, 30)}"` : "none"; });

// Empty workspace, admin
let p = await page("empty"); console.log("setup:", await txt(p, ".fr3")); await p.screenshot({ path: `${out}/a11y-setup.png` });
await p.evaluate(() => (location.hash = "#/playbook")); await p.waitForTimeout(300); await p.evaluate(() => (location.hash = "#/launches")); await p.waitForTimeout(300);
console.log("after playbook visit:", await txt(p, ".fr3-h")); await p.close();
// Phone Overview
p = await page("sample", "admin", 390);
console.log("phone order:", await p.evaluate(() => [...document.querySelector(".hm-top").children].filter((x) => getComputedStyle(x).display !== "none").map((x) => x.className.split(" ").slice(0, 2).join(".") + "@" + Math.round(x.getBoundingClientRect().top)).join(" , ")));
console.log("agenda:", (await txt(p, ".vc-ag")).slice(0, 200)); await p.screenshot({ path: `${out}/a11y-phone.png`, fullPage: true });
await p.click('[data-act="v1PhCal"]'); await p.waitForTimeout(250); console.log("calendar shown:", await p.evaluate(() => getComputedStyle(document.querySelector(".vc")).display !== "none"));
await p.close();
p = await page("sample"); console.log("desktop agenda hidden:", await p.evaluate(() => getComputedStyle(document.querySelector(".vc-ag")).display === "none"), "| calendar shown:", await p.evaluate(() => getComputedStyle(document.querySelector(".vc")).display !== "none"));
// Focus: open the weekly report with the keyboard, Tab cycles inside, Escape returns focus
await p.focus('[data-modal="report"]'); await p.keyboard.press("Enter"); await p.waitForTimeout(300); console.log("focus in report:", await focusIs(p));
for (let i = 0; i < 12; i++) await p.keyboard.press("Tab"); console.log("after 12 tabs:", await focusIs(p));
await p.keyboard.press("Escape"); await p.waitForTimeout(300); console.log("after Escape:", await focusIs(p));
// Launch menu → Cancel pop-up by keyboard
await p.evaluate(() => (location.hash = "#/l/sma")); await p.waitForTimeout(300);
await p.evaluate(() => { ACT.v1LifeAsk({ dataset: { id: "sma", k: "postpone" } }); render(); }); await p.waitForTimeout(250); console.log("postpone pop-up focus:", await focusIs(p));
await p.keyboard.press("Escape"); await p.waitForTimeout(200);
// Drawer focus + field names
await p.evaluate(() => (location.hash = "#/l/sma/plan/announcement")); await p.waitForTimeout(400); console.log("drawer focus:", await focusIs(p));
console.log("unnamed fields:", await p.evaluate(() => [...document.querySelectorAll(".main input:not([type=hidden]), .main textarea, .main select, .drawer input, .drawer textarea, .drawer select")].filter((el) => !(el.getAttribute("aria-label") || el.closest("label"))).map((el) => el.dataset.in || el.className).join(", ") || "none"));
// Contrast of quiet text
console.log("faint ink:", await p.evaluate(() => { const e = document.querySelector(".faint"); const c = getComputedStyle(e).color; return c; }));
await p.close();
// Other screens: unnamed fields anywhere
for (const h of ["#/new", "#/settings/profile", "#/settings/people", "#/playbook/limits", "#/budget"]) {
  p = await page("sample"); await p.evaluate((h) => (location.hash = h), h); await p.waitForTimeout(400);
  console.log(h, "unnamed:", await p.evaluate(() => [...document.querySelectorAll(".main input:not([type=hidden]):not([type=checkbox]):not([type=radio]), .main textarea, .main select")].filter((el) => !(el.getAttribute("aria-label") || el.closest("label"))).map((el) => el.dataset.in || el.className).join(", ") || "none"));
  await p.close();
}
p = await page("empty", "admin", 1366, true); await p.screenshot({ path: `${out}/a11y-setup-dark.png` }); await p.close();
p = await page("sample", "admin", 390, true); await p.screenshot({ path: `${out}/a11y-phone-dark.png` }); await p.close();
console.log(errs ? `${errs} errors` : "no errors"); await b.close();
