// Builds one self-contained HTML: styles, scripts and images inlined.
// node build.mjs [out.html]   (default: dist/spotlight.html)
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";
import { join, dirname, extname, basename } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const out = process.argv[2] || join(here, "dist/spotlight.html");
const src = join(here, "src");
const screens = join(src, "screens");
const read = (p) => readFileSync(p, "utf8");

// Two versions, two stylesheets, neither leaking into the other. V1 is built from src/ (Emergent's design
// system); Original keeps the styles it had before that work (original-styles/, as of v50). Each set is scoped
// to its version: every rule is prefixed with html[data-version="…"], and :root/html become that selector.
const v1css = [read(join(src, "tokens.css")), read(join(src, "styles.css")), ...readdirSync(screens).filter((f) => f.endsWith(".css")).sort().map((f) => read(join(screens, f)))].join("\n");
const orig = join(here, "original-styles");
const origcss = [read(join(orig, "styles.css")), ...readdirSync(join(orig, "screens")).filter((f) => f.endsWith(".css")).sort().map((f) => read(join(orig, "screens", f)))].join("\n");
function scope(text, version) {
  text = text.replace(/\/\*[\s\S]*?\*\//g, "");   // comments sit before selectors (some with commas); the build doesn't need them
  const P = `html[data-version="${version}"]`;
  const pre = (sel) => sel.split(/,(?![^(]*\))/).map((x) => {
    const t = x.trim(); if (!t) return t;
    if (t.startsWith(":root")) return P + t.slice(5);
    if (/^html(?![\w-])/.test(t)) return P + t.slice(4);
    return `${P} ${t}`;
  }).join(", ");
  let out = "", i = 0;
  const block = (start) => { let d = 0, j = start; for (; j < text.length; j++) { const c = text[j]; if (c === "/" && text[j + 1] === "*") { j = text.indexOf("*/", j + 2) + 1; continue; } if (c === "{") d++; else if (c === "}") { d--; if (d === 0) return j; } } return j; };
  const walk = (from, to) => {
    let r = "", k = from;
    while (k < to) {
      if (text[k] === "/" && text[k + 1] === "*") { const e = text.indexOf("*/", k + 2) + 2; r += text.slice(k, e); k = e; continue; }
      const open = text.indexOf("{", k); if (open < 0 || open >= to) { r += text.slice(k, to); break; }
      const head = text.slice(k, open), end = block(open), h = head.trim();
      if (h.startsWith("@media") || h.startsWith("@supports") || h.startsWith("@container")) r += head + "{" + walk(open + 1, end) + "}";
      else if (h.startsWith("@")) r += text.slice(k, end + 1);
      else r += pre(head) + "{" + text.slice(open + 1, end) + "}";
      k = end + 1;
    }
    return r;
  };
  return walk(0, text.length);
}
const css = scope(origcss, "original") + "\n" + scope(v1css, "v1");
// Spotlight opens empty, as a new team sees it; SPOTLIGHT_SAMPLE=1 builds the copy the tests run, which opens on the sample.
const defaults = `const DEFAULT_EMPTY = ${process.env.SPOTLIGHT_SAMPLE ? "false" : "true"};`;
const js = [defaults, read(join(src, "data.js")), read(join(src, "core.js")), ...readdirSync(screens).filter((f) => f.endsWith(".js")).sort().map((f) => read(join(screens, f)))].join("\n;\n");

// The home's own touchpoints, built from ~/Emergent-Dc by `node kit/pull.mjs` (kit/entry.tsx). Spotlight works without it:
// previews fall back to their drawn mock-ups.
import { existsSync } from "node:fs";
const kitFile = join(here, "vendor", "emergent-kit.js");
const kit = existsSync(kitFile) && !process.env.SPOTLIGHT_NO_KIT ? read(kitFile).replace(/<\/script/gi, "<\\/script") : "";

const mime = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml" };
const imgDir = join(here, "img");
const IMG = Object.fromEntries(readdirSync(imgDir).filter((f) => mime[extname(f)]).map((f) => [
  basename(f, extname(f)).replace(/[^a-z0-9]+(.)/gi, (_, c) => c.toUpperCase()),
  `data:${mime[extname(f)]};base64,${readFileSync(join(imgDir, f)).toString("base64")}`,
]));

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Spotlight Launch Playbook</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,100..900&display=swap">
<style>
${css}
</style>
</head>
<body>
<div id="root"></div>
${kit ? `<script>\n${kit}\n</script>\n` : ""}<script>
const IMG = ${JSON.stringify(IMG)};
${js}
;boot();
</script>
</body>
</html>
`;
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);
console.log(`${out}  ${(html.length / 1024).toFixed(0)} KB`);

// After every build, the design-system check (checks/ds-check.mjs) says whether the styles stayed on
// Emergent's system: a heads-up, never a block. SPOTLIGHT_STRICT=1 makes it hold the build instead.
import { spawnSync } from "node:child_process";
const ds = spawnSync(process.execPath, [join(here, "checks/ds-check.mjs"), ...(process.env.SPOTLIGHT_STRICT ? ["--strict"] : [])], { encoding: "utf8" });
const dsOut = (ds.stdout || "").trim();
console.log(dsOut.split("\n")[0]);
if (ds.status !== 0) { console.log(dsOut.split("\n").slice(1).join("\n")); process.exit(1); }
else if (!/all on the system/.test(dsOut)) console.log("  run: node checks/ds-check.mjs   to see where");
