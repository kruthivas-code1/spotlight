// Builds the home's touchpoints (kit/entry.tsx) from ~/Emergent-Dc into one script Spotlight carries.
// Run from ~/Spotlight with `npm run kit:pull`; it uses Emergent-Dc's own packages, Tailwind and tokens.
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const HOME = process.env.EMERGENT_DC || path.join(process.env.HOME, "Emergent-Dc");
const req = createRequire(path.join(HOME, "package.json"));
const { defineConfig } = req("vite");
const react = req("@vitejs/plugin-react").default;
const hoverPolicy = (await import(path.join(HOME, "scripts/hover-policy.mjs"))).default;
const KIT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(KIT, "..", "playground", "vendor");

// The home's art for its own updates isn't needed (a preview shows the launch's pictures), so pictures and clips
// become empty strings, except the three mini cards the What's new panel shows under the launch.
const KEEP = /assets\/updates\/cards\/(jev|gpt|e3)\.jpg$/;
const stubArt = () => ({
  name: "stub-art",
  enforce: "pre",
  load(id) {
    const f = id.split("?")[0];
    if (!/\.(png|jpe?g|webp|gif|mp4|webm|mov|woff2?|ttf|otf)$/i.test(f)) return null;
    if (KEEP.test(f)) return `export default ${JSON.stringify(`data:image/jpeg;base64,${readFileSync(f).toString("base64")}`)};`;
    return "export default \"\";";
  },
});

// The stylesheets come in as text (to go inside each preview's shadow root). Their own pictures and fonts are the
// home's backdrop and Brockmann, which a preview doesn't draw, so they're dropped rather than carried as megabytes.
const dropCssArt = () => ({
  name: "drop-css-art",
  enforce: "post",
  transform(code, id) {
    if (!id.includes("?inline")) return null;
    return { code: code.replace(/url\((\\?["']?)data:[^)]*?\1\)/g, "none"), map: null };
  },
});

export default defineConfig({
  root: HOME,
  configFile: false,
  plugins: [stubArt(), react(), dropCssArt()],
  publicDir: false,
  resolve: { alias: { "@": path.join(HOME, "src"), react: path.join(HOME, "node_modules/react"), "react-dom": path.join(HOME, "node_modules/react-dom") }, dedupe: ["react", "react-dom"] },
  css: { postcss: { plugins: [req("tailwindcss")({ config: path.join(KIT, "tailwind.config.ts") }), req("autoprefixer")(), hoverPolicy()] } },
  define: { "process.env.NODE_ENV": JSON.stringify("production"), __KIT_BUILT__: JSON.stringify(new Date().toISOString()), __REPO_ROOT__: "\"\"", __HANDOVER__: "null", __SOCIAL_DIRECTIONS__: "null" },
  build: {
    outDir: OUT,
    emptyOutDir: false,
    assetsInlineLimit: 0,
    cssCodeSplit: false,
    minify: true,
    lib: { entry: path.join(KIT, "entry.tsx"), name: "EmergentKitBundle", formats: ["iife"], fileName: () => "emergent-kit.js" },
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
  logLevel: "warn",
});
