// The design-system check: does every style in Spotlight stay on Emergent's system?
//   node checks/ds-check.mjs            report, exit 0
//   node checks/ds-check.mjs --strict   report, exit 1 if anything is off the system
// What it holds to (from ~/Emergent-Dc: src/tokens/*.json, .claude/rules/type.md, src/shared/ui/buttonSpec.ts):
//   colour      a token (var(--…)), never a literal, outside the token block at the top of styles.css
//   type        Emergent's 22 styles: sizes 12 13 14 16 18 20 24, each with its own line heights
//   corners     6 8 10 12 16 for controls, 24 for containers; 4 or less for marks, round for pills and dots
//   spacing     the 4px grid (1–3px allowed for hairline offsets)
//   surfaces    flat: no drop shadows except the elevation tokens, no hover lifts
// A rule may stand apart with a reason, written in it: /* ds: literal — <why> */
// Miniatures drawn to scale (the product previews) and presenter furniture (the ⌘K sheet) are exempt, like
// the repo's own presenter files.
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "src");
const strict = process.argv.includes("--strict");
const files = ["styles.css", ...readdirSync(join(root, "screens")).filter((f) => f.endsWith(".css")).sort().map((f) => `screens/${f}`)];
const EXEMPT_FILES = new Set(["screens/preview.css"]);                     // product miniatures, drawn to scale
const EXEMPT_SEL = /\.pv|\.m-|mini|thumb|frame|\.ctl|kp-|bm-cell|onb-dots|\.emo|-ic\b|\.tile|emp-e|mg-ic|sb-emo|\.brand/;
const SIZES = { 12: [14, 16, 20], 13: [18], 14: [16, 24], 16: [20, 24], 18: [28], 20: [28], 24: [32] };
const RADII = new Set([6, 8, 10, 12, 16, 24]);

const found = [];
const off = (file, line, sel, kind, what) => found.push({ file, line, sel: sel.trim().replace(/\s+/g, " ").slice(0, 60), kind, what });

for (const file of files) {
  if (EXEMPT_FILES.has(file)) continue;
  const css = readFileSync(join(root, file), "utf8");
  // The token block is where literals belong: everything up to the first plain rule after the root blocks.
  const tokenEnd = file === "styles.css" ? css.indexOf("* { box-sizing") : 0;
  const re = /([^{}]+)\{([^{}]*)\}/g; let m;
  while ((m = re.exec(css))) {
    const [all, selRaw, body] = m;
    const start = m.index; if (start < tokenEnd) continue;
    const sel = selRaw.replace(/\/\*[\s\S]*?\*\//g, "");
    if (EXEMPT_SEL.test(sel) || /@keyframes|from|to\s*$|^\s*\d+%/.test(sel.trim()) || /ds: literal/.test(body) || /ds: literal/.test(selRaw)) continue;
    const line = css.slice(0, start).split("\n").length + (selRaw.match(/^\s*\n*/)[0].split("\n").length - 1);
    // colour: literals outside the token block
    for (const c of body.match(/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)/g) || []) if (!/var\(/.test(c)) off(file, line, sel, "colour", c);
    // type
    const fs = body.match(/font-size:\s*([\d.]+)px/), lh = body.match(/line-height:\s*([\d.]+)px/);
    const fontShort = body.match(/font:\s*\d+\s+([\d.]+)px\/([\d.]+)px/);
    const size = fs ? +fs[1] : fontShort ? +fontShort[1] : null, lead = lh ? +lh[1] : fontShort ? +fontShort[2] : null;
    if (size != null && size <= 24) {
      if (!SIZES[size]) off(file, line, sel, "type", `${size}px is not on the scale`);
      else if (lead != null && !SIZES[size].includes(lead)) off(file, line, sel, "type", `${size}/${lead} (wants ${size}/${SIZES[size].join(" or ")})`);
    }
    const fw = body.match(/font-weight:\s*(\d+)/); if (fw && ![450, 480, 500, 520, 600].includes(+fw[1])) off(file, line, sel, "type", `weight ${fw[1]}`);
    // corners
    const br = body.match(/border-radius:\s*([^;}]+)/);
    if (br) for (const v of br[1].match(/[\d.]+px/g) || []) { const n = parseFloat(v); if (n > 4 && n < 40 && !RADII.has(n)) off(file, line, sel, "corner", `${n}px`); }
    // spacing
    for (const d of body.match(/(?<![\w-])(?:padding|margin|gap|row-gap|column-gap)(?:-[a-z]+)?\s*:[^;}]+/g) || [])
      for (const v of d.match(/-?\d+px/g) || []) { const n = Math.abs(parseInt(v)); if (n > 3 && n % 4) off(file, line, sel, "spacing", `${d.split(":")[0].trim()} ${n}px`); }
    // surfaces
    const sh = body.match(/box-shadow:\s*([^;}]+)/);
    if (sh && /\b0 [1-9]\d*px [1-9]/.test(sh[1]) && !/var\(--elevation|var\(--action/.test(sh[1])) off(file, line, sel, "surface", "a drop shadow that isn't an elevation token");
    if (/:hover/.test(sel) && /transform:\s*(scale|translate)/.test(body)) off(file, line, sel, "surface", "a hover lift");
  }
}

const by = found.reduce((o, f) => ((o[f.kind] ||= []).push(f), o), {});
const kinds = ["colour", "type", "corner", "spacing", "surface"];
console.log(`Design system check · ${files.length - EXEMPT_FILES.size} files · ${found.length ? found.length + " off the system" : "all on the system"}`);
for (const k of kinds) if (by[k]) { console.log(`\n${k} (${by[k].length})`); for (const f of by[k].slice(0, 40)) console.log(`  ${f.file}:${f.line}  ${f.sel}  →  ${f.what}`); if (by[k].length > 12) console.log(`  … ${by[k].length - 12} more`); }
if (strict && found.length) process.exit(1);
