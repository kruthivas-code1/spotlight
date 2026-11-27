// New launch › Design by touchpoint (27 Nov): shared words and pictures, then What's new (Upfront card ⇄ panel) and
// the Feature modal with their own; an empty field uses the shared one. The preview is the home's own code.
//   node tests/n3design2.mjs <abs dist file> <outdir> [width] [dark]   (needs two images in <outdir>: wide.png, square.png)
import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out, w = "1440", dark = ""] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); const p = await b.newPage({ viewport: { width: +w, height: +w < 500 ? 844 : 900 } });
const errs = []; p.on("pageerror", (e) => errs.push(e.message));
await p.goto(`file://${file}?sample&today=2026-11-12#/new`); await p.evaluate((d) => { localStorage.clear(); store.set("onboarded", true); if (d) store.set("theme", "dark"); }, dark); await p.reload(); await p.waitForTimeout(1000);
const tag = `${w}${dark ? "d" : ""}`;
const pv = () => p.evaluate(() => { const h = document.querySelector("#n3a-design .ek-host"); const sr = h && h.shadowRoot; return sr ? { surf: h.dataset.ek, text: sr.textContent.replace(/\s+/g, " ").slice(0, 140), blobs: [...sr.querySelectorAll("img")].filter((i) => i.src.startsWith("blob:")).length } : null; });
const shot = async (n) => { await p.evaluate(() => document.querySelector("#n3a-design .ek-pv")?.scrollIntoView({ block: "center" })); await p.waitForTimeout(500); await p.screenshot({ path: `${out}/des-${n}-${tag}.png` }); };
await p.fill('#n3a-design [data-k=head]', "Build apps together");
await p.fill('#n3a-design [data-k=desc]', "Invite your team to one workspace and build side by side.");
await p.fill('#n3a-design [data-k=button]', "Invite your team");
await (await p.$('#n3a-design input[data-k=wide]')).setInputFiles(`${out}/wide.png`); await p.waitForTimeout(400);
const shared = await pv(); await shot("all");
// What's new: its own title and its own 1:1
await p.selectOption('#n3a-design [data-in=n3DesSec]', "wn"); await p.waitForTimeout(400);
const ph = await p.evaluate(() => document.querySelector('#n3a-design [data-in=n3TpCopy][data-k=title]').placeholder);
await p.fill('#n3a-design [data-in=n3TpCopy][data-k=title]', "Your team, in one place"); await p.waitForTimeout(300);
await (await p.$('#n3a-design input[data-k=wn-card]')).setInputFiles(`${out}/square.png`); await p.waitForTimeout(500);
const upfront = await pv(); await shot("wn-upfront");
await p.click('#n3a-design [data-act=n3DesView][data-v=whats-new]'); await p.waitForTimeout(600);
const panel = await pv(); await shot("wn-panel");
// Feature modal: shared words until it has its own
await p.selectOption('#n3a-design [data-in=n3DesSec]', "modal"); await p.waitForTimeout(500);
const modal = await pv(); await shot("modal");
const opts = await p.evaluate(() => [...document.querySelectorAll('#n3a-design [data-in=n3DesSec] option')].map((o) => o.value));
console.log(tag, JSON.stringify({ opts, shared, ph, upfront, panel, modal, promoOffered: await p.evaluate(() => V1.kitSurfaces().some((s) => s.id === "promo")) }), errs.length ? errs : "no errors");
await b.close();
