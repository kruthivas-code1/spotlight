// New launch › Design, second pass (27 Nov): no Touchpoint dropdown; two optional sections that open in place.
// Product: What's new (Upfront card ⇄ panel) and the Feature modal, 16:9 only, live previews. Social media: post, 1:1, 16:9.
//   node tests/n3design3.mjs <abs dist file> <outdir> [width] [dark]   (needs wide.png and square.png in <outdir>)
import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out, w = "1440", dark = ""] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); const p = await b.newPage({ viewport: { width: +w, height: +w < 500 ? 844 : 900 } });
const errs = []; p.on("pageerror", (e) => errs.push(e.message));
await p.goto(`file://${file}?sample&today=2026-11-12#/new`); await p.evaluate((d) => { localStorage.clear(); store.set("onboarded", true); if (d) store.set("theme", "dark"); }, dark); await p.reload(); await p.waitForTimeout(1000);
const tag = `${w}${dark ? "d" : ""}`;
const closed = await p.evaluate(() => ({ select: !!document.querySelector("#n3a-design select"), sections: [...document.querySelectorAll("#n3a-design .n3d-ah b")].map((x) => x.textContent), open: document.querySelectorAll("#n3a-design .n3d-ab").length }));
await p.evaluate(() => document.querySelector("#n3a-design").scrollIntoView({ block: "start" })); await p.waitForTimeout(300); await p.screenshot({ path: `${out}/d3-closed-${tag}.png` });
await p.click('#n3a-design [data-act=n3DesOpen][data-k=product]'); await p.waitForTimeout(400);
await p.fill('#n3a-design [data-k=head]', "Build apps together");
await p.fill('#n3a-design [data-k=desc]', "Invite your team to one workspace and build side by side.");
await p.fill('#n3a-design [data-k=button]', "Invite your team");
await (await p.$('#n3a-design input[data-k=wide]')).setInputFiles(`${out}/wide.png`); await p.waitForTimeout(700);
await p.fill('#n3a-design [data-in=n3TpCopy][data-k=title]', "Meet team workspaces"); await p.waitForTimeout(400);
const hosts = () => p.evaluate(() => [...document.querySelectorAll("#n3a-design .ek-host")].map((h) => ({ surf: h.dataset.ek, text: h.shadowRoot ? h.shadowRoot.textContent.replace(/\s+/g, " ").slice(0, 70) : null, blobs: h.shadowRoot ? [...h.shadowRoot.querySelectorAll("img")].filter((i) => i.src.startsWith("blob:")).length : 0 })));
const product = await hosts();
await p.evaluate(() => document.querySelector("#n3a-design .n3d-acc").scrollIntoView({ block: "start" })); await p.waitForTimeout(300); await p.screenshot({ path: `${out}/d3-product-${tag}.png` });
await p.click('#n3a-design [data-act=n3DesView][data-v=whats-new]'); await p.waitForTimeout(600);
const panel = (await hosts())[0];
await p.click('#n3a-design [data-act=n3DesOpen][data-k=social]'); await p.waitForTimeout(400);
await (await p.$('#n3a-design input[data-k=square]')).setInputFiles(`${out}/square.png`); await p.waitForTimeout(500);
const social = await p.evaluate(() => ({ ratios: [...document.querySelectorAll("#n3a-design .n3d-acc:last-child .n3d-pic b, #n3a-design .n3d-acc:last-child .n3d-pic img")].length, count: [...document.querySelectorAll("#n3a-design .n3d-an")].map((x) => x.textContent) }));
await p.evaluate(() => document.querySelectorAll("#n3a-design .n3d-acc")[1].scrollIntoView({ block: "start" })); await p.waitForTimeout(300); await p.screenshot({ path: `${out}/d3-social-${tag}.png` });
console.log(tag, JSON.stringify({ closed, product, panel, social }), errs.length ? errs : "no errors");
await b.close();
