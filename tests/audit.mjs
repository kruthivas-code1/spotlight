import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const [file, out] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" });
const screens = [["overview", "#/launches"], ["mine", "#/mine"], ["budget", "#/budget"], ["playbook", "#/playbook"], ["how", "#/how"], ["launch", "#/l/sma"], ["plan", "#/l/sma/plan"], ["content", "#/l/sma/content"], ["preview", "#/l/sma/preview"], ["new", "#/new"]];
const report = [];
for (const [w, h, tag] of [[1512, 900, "d"], [390, 844, "m"]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  for (const [name, hash] of screens) {
    await p.goto(`file://${file}?sample&today=2026-11-12${hash}`); await p.waitForTimeout(700);
    await p.screenshot({ path: `${out}/${tag}-${name}.png` });
    const m = await p.evaluate(() => {
      const els = [...document.querySelectorAll("#root *")].filter((e) => e.offsetParent !== null && e.childElementCount === 0 && e.textContent.trim());
      const fam = new Set(), sizes = {}, overflow = [];
      els.forEach((e) => { const cs = getComputedStyle(e); fam.add(cs.fontFamily.split(",")[0]); const k = `${cs.fontSize}/${cs.lineHeight}/${cs.fontWeight}`; sizes[k] = (sizes[k] || 0) + 1; if (e.scrollWidth > e.clientWidth + 1 && cs.overflow !== "hidden" && cs.textOverflow !== "ellipsis") overflow.push(e.textContent.trim().slice(0, 30)); });
      const page = document.querySelector(".page"); const pr = page && page.getBoundingClientRect();
      return { fam: [...fam], styles: Object.keys(sizes).length, hscroll: document.documentElement.scrollWidth > innerWidth, pageW: pr && Math.round(pr.width), overflow: overflow.slice(0, 4) };
    });
    report.push(`${tag} ${name.padEnd(9)} styles:${m.styles} hscroll:${m.hscroll} pageW:${m.pageW} fonts:${m.fam.join("|")}${m.overflow.length ? " clipped:" + m.overflow.join("; ") : ""}`);
  }
}
console.log(report.join("\n")); await b.close();
