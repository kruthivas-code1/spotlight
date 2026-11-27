/*
  The Emergent home's own touchpoints, built from its code (~/Emergent-Dc/src/home) so Spotlight previews a launch
  exactly as the home draws it. Nothing here is a copy: each surface is the home's component, given the launch's
  heading, line, button and pictures as the props the home gives its own updates.

  Each preview renders into a shadow root, with the home's stylesheet and token bindings inside it, so the home's
  Tailwind and Spotlight's styles never meet. `npm run kit:pull` (in ~/Spotlight) rebuilds this from the home's
  current code.
*/
import { createRoot, type Root } from "react-dom/client";
import { createElement as h, useRef, type ReactNode } from "react";
import baseCss from "@/index.css?inline";
import homeCss from "@/home/home.css?inline";
// The shared kit's own stylesheets, which its components import beside themselves (a button's states, a field's).
import buttonCss from "@/shared/ui/button.css?inline";
import fieldCss from "@/shared/ui/field.css?inline";
const css = `${baseCss}\n${buttonCss}\n${fieldCss}\n${homeCss}`;
import tokensJson from "@/tokens/tokens.json";
import { tokensToCss } from "@/tokens/css";
import type { Tokens } from "@/tokens/schema";
import { UpdatesPanel, UpfrontCard } from "@/home/Updates";
import { UpdateCover } from "@/home/UpdateCover";
import { PromoNudge } from "@/home/PromoNudge";
import { UPDATES, type Update } from "@/home/data";
import { UPDATES_LAYOUT } from "@/home/layout";

type Data = { name?: string; title?: string; line?: string; action?: string; image?: string; card?: string; when?: string };
type Opts = { mode?: "light" | "dark" };

const tokens = tokensJson as unknown as Tokens;
// The token bindings, keyed to the shadow host instead of the page's root.
const tokenCss = tokensToCss(tokens).replace(/:root\[data-mode="[^"]+"\],\n/g, "").replace(/:root/g, ":host");
const scope = (mode: "light" | "dark") => `${tokens.default.theme}-${mode}`;

// A picture that says what's missing, so an empty slot reads as a slot and not as art.
const slot = (w: number, hgt: number, label: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${hgt}" viewBox="0 0 ${w} ${hgt}"><rect width="100%" height="100%" fill="#e9ebee"/><text x="50%" y="50%" fill="#8a9099" font-family="Inter, sans-serif" font-size="${Math.round(hgt / 9)}" font-weight="500" text-anchor="middle" dominant-baseline="middle">${label}</text></svg>`)}`;

function updateOf(d: Data): Update {
  const image = d.image || slot(1120, 630, "Add a 16:9 image");
  return {
    id: "spotlight-launch",
    title: d.title || d.name || "Your launch",
    line: d.line || "What it does for people, in a line or two.",
    when: d.when || "Just now",
    image,
    card: d.card || d.image || slot(600, 600, "Add a 1:1 image"),
    action: d.action || "Try it",
  } as Update;
}
// The older updates the panel shows under the launch: the home's own, with their own mini cards.
const OLDER = () => UPDATES.filter((u) => ["jev", "gpt-5-6", "e3"].includes(u.id));
const noop = () => undefined;

function Cover({ u }: { u: Update }) {
  const cta = useRef<HTMLButtonElement>(null);
  const F = UPDATES_LAYOUT.feature;
  return h("div", { className: "relative overflow-clip bg-[var(--surface-raised)] [box-shadow:var(--elevation-3)]", style: { width: F.width, borderRadius: F.radius } },
    h(UpdateCover, { pitch: { art: u.image, title: u.title, line: u.line, cta: u.action || "Try it" } as never, sheet: "stretch", titleId: "ek-title", ctaRef: cta, onAct: noop, onMore: noop }));
}

export const SURFACES = [
  { id: "whats-new", name: "What's new panel", where: "home", w: 400, h: 600, uses: ["title", "line", "image"], say: "The newest update leads the panel, with its 16:9 picture" },
  { id: "upfront", name: "Upfront card", where: "home", w: 400, h: 140, uses: ["title", "card", "action"], say: "A card that waits on the home, with its 1:1 picture and button" },
  { id: "feature-modal", name: "Feature modal", where: "home", w: 800, h: 600, uses: ["title", "line", "action", "image"], say: "The big card that opens over the home" },
  { id: "promo", name: "Sidebar promo", where: "home", w: 232, h: 168, uses: ["title", "action", "image"], say: "The card at the foot of the sidebar, with the heading and CTA copy" },
] as const;

function view(id: string, d: Data): ReactNode {
  const u = updateOf(d);
  switch (id) {
    // On the home the panel opens in a popover: its card, its corners and its shadow come with it.
    case "whats-new": return h("div", { className: "overflow-clip rounded-[16px] bg-[var(--surface-raised)] [box-shadow:var(--elevation-3)]", style: { width: 400 } }, h(UpdatesPanel, { updates: [u, ...OLDER()], unread: [u.id], onOpen: noop, onClose: noop, maxHeight: 600 }));
    case "upfront": return h("div", { style: { width: 400 } }, h(UpfrontCard, { update: u, unread: true, onExpand: noop, onOpen: noop, onAction: noop, onDismiss: noop }));
    case "feature-modal": return h(Cover, { u });
    // The promo's second line is short on the home ("Save up to 55%"): the launch's button copy fits it, its line doesn't.
    case "promo": return h(PromoNudge, { title: u.title, sub: d.action || "Try it", cover: u.image });
    default: return null;
  }
}

const roots = new WeakMap<HTMLElement, Root>();
// One stylesheet, parsed once and shared by every preview's shadow root, however many are on the page.
let sheet: CSSStyleSheet | null = null;
const shared = () => {
  if (!sheet) { sheet = new CSSStyleSheet(); sheet.replaceSync(`${tokenCss}\n${css}\n:host{display:block}.ek{font-family:"Inter Variable","Inter",ui-sans-serif,system-ui,sans-serif;-webkit-font-smoothing:antialiased;color:var(--content-primary);display:inline-block}`); }
  return sheet;
};
function mount(host: HTMLElement, id: string, d: Data = {}, o: Opts = {}) {
  let root = roots.get(host);
  if (!root) {
    const sh = host.shadowRoot || host.attachShadow({ mode: "open" });
    sh.adoptedStyleSheets = [shared()];
    sh.innerHTML = `<div class="ek" data-desktop></div>`;
    root = createRoot(sh.querySelector(".ek") as HTMLElement);
    roots.set(host, root);
  }
  const box = host.shadowRoot!.querySelector(".ek") as HTMLElement;
  box.setAttribute("data-mode-scope", scope(o.mode || "light"));
  box.setAttribute("data-scheme-scope", o.mode || "light");
  root.render(view(id, d));
}
function unmount(host: HTMLElement) { const r = roots.get(host); if (r) { r.unmount(); roots.delete(host); } }

(window as unknown as { EmergentKit: unknown }).EmergentKit = { surfaces: SURFACES, mount, unmount, built: __KIT_BUILT__ };
declare const __KIT_BUILT__: string;
