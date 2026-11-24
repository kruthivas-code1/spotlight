import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" });
for (const [w,h] of [[1512,900],[1440,800],[390,844]]) {
const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage();
await p.goto(`file://${file}?sample&today=2026-11-12#/new`); await p.evaluate(()=>localStorage.setItem("spotlight:onboarded","true")); await p.reload(); await p.waitForTimeout(400);
const m = async (tag) => console.log(w+"x"+h, tag, await p.evaluate(() => { const sc=[...document.querySelectorAll("*")].filter(e=>{const s=getComputedStyle(e);return /auto|scroll/.test(s.overflowY)&&e.scrollHeight>e.clientHeight+4&&e.clientHeight>300;}).sort((a,b)=>b.clientHeight-a.clientHeight)[0]||document.scrollingElement; return `content ${sc.scrollHeight} / visible ${sc.clientHeight} → overflow ${Math.max(0,sc.scrollHeight-sc.clientHeight)}`; }));
await m("1 What (empty)");
await p.fill('[data-in="v1ReqName"]', "X"); await p.click('.n3-opt[data-lv="feature"]'); for (const s of ['[data-act="n3Aud"][data-v="all"]','[data-act="n3Pick"][data-f="plans"][data-v="pro"]','[data-act="n3Pick"][data-f="plat"][data-v="web"]','[data-act="n3Reg"][data-v="all"]']) await p.click(s).catch(()=>{});
await m("1 What (filled)");
await p.click('[data-act="n3Words"]').catch(()=>{}); await p.waitForTimeout(150); await m("1 What (+words open)");
await p.click('[data-act="n3Next"]'); await p.waitForTimeout(250); await m("2 When (no day)");
await p.evaluate(() => { const el=document.createElement("button"); el.dataset.iso="2026-11-25"; ACT.v1PickDay(el); render(); }); await p.waitForTimeout(150); await m("2 When (day picked)");
await p.click('[data-act="n3Next"]'); await p.waitForTimeout(250); await m("3 How");
await p.click('[data-act="n3Next"]'); await p.waitForTimeout(250); await m("4 Review");
}
await b.close();
