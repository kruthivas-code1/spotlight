/* ── Inspect: press D (10 Dec) ──
   A simple inspector for designing in the playground. Point at anything to see its box: margin in orange, padding in
   green, the content in blue, the gap between a row's children in purple. A label says what it is (tag and class),
   its size, its type (size/line height and weight), its colour as a token, its corners, padding, margin and gap.
   Click to pin an element; then point at another to see the distance between the two in red, as in Figma.
   D or Esc leaves. Presenter furniture: its own colours, never in production. */
(() => {
  const TOKENS = ["content-primary", "content-secondary", "content-tertiary", "content-accent", "content-on-media", "surface-raised", "surface-default", "surface-fill-subtle", "surface-fill", "surface-fill-strong", "border-subtle", "border-default", "border-strong", "accent", "accent-subtle", "on-accent", "on-accent-subtle", "negative", "negative-subtle", "on-negative-subtle", "positive", "positive-subtle", "on-positive-subtle", "caution-subtle", "on-caution-subtle", "ink", "muted", "panel", "fill", "fill-strong", "line", "line-strong", "inverse", "on-inverse", "late", "late-bg", "bg"];
  let on = false, pinned = null, hovered = null, raf = 0, tokenMap = null;
  const root = document.createElement("div"); root.className = "insp"; root.hidden = true;
  root.innerHTML = `<style>
    .insp { position: fixed; inset: 0; z-index: 2147483000; pointer-events: none; font: 500 11px/16px "Inter Variable", Inter, system-ui, sans-serif; }
    .insp div { position: fixed; box-sizing: border-box; }
    .insp .m { background: rgba(246, 166, 82, 0.28); }
    .insp .p { background: rgba(120, 196, 120, 0.32); }
    .insp .c { background: rgba(110, 168, 254, 0.28); }
    .insp .g { background: repeating-linear-gradient(45deg, rgba(168, 120, 246, 0.42) 0 3px, rgba(168, 120, 246, 0.16) 3px 6px); }
    .insp .o { outline: 1px solid #3b82f6; }
    .insp .pin { outline: 2px solid #ef4444; }
    .insp .d { background: #ef4444; }
    .insp .dl { background: #ef4444; color: #fff; padding: 0 4px; border-radius: 4px; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .insp .lab { max-width: 340px; padding: 6px 8px; border-radius: 8px; background: #141411; color: #f4f4f0; box-shadow: 0 4px 16px rgba(0,0,0,.28); }
    .insp .lab b { display: block; font-weight: 600; color: #fff; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .insp .lab i { font-style: normal; color: #a8a8a0; }
    .insp .lab span { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .insp .lab em { font-style: normal; display: inline-block; width: 8px; height: 8px; margin-right: 4px; border-radius: 2px; vertical-align: -1px; box-shadow: inset 0 0 0 1px rgba(255,255,255,.3); }
    .insp .insp-tip { left: 12px; bottom: 12px; padding: 6px 10px; border-radius: 8px; background: #141411; color: #f4f4f0; }
    .insp .insp-tip i { font-style: normal; color: #a8a8a0; }
    html.insp-on, html.insp-on * { cursor: crosshair !important; }
  </style><div class="layer"></div><div class="insp-tip">Inspect <i>· click to pin, point at another for the distance · D or Esc to leave</i></div>`;
  const layer = () => root.querySelector(".layer");
  document.addEventListener("DOMContentLoaded", () => document.body.appendChild(root));
  if (document.body) document.body.appendChild(root);

  const px = (v) => parseFloat(v) || 0;
  const r4 = (a) => { const [t, r, b, l] = a.map((x) => Math.round(x)); return t === b && r === l ? (t === r ? `${t}` : `${t} ${r}`) : `${t} ${r} ${b} ${l}`; };
  const buildTokens = () => {
    const probe = document.createElement("i"); document.body.appendChild(probe); const map = {};
    for (const t of TOKENS) { probe.style.color = `var(--${t})`; const c = getComputedStyle(probe).color; if (c && !map[c]) map[c] = t; }
    probe.remove(); return map;
  };
  const tok = (c) => { if (!c || c === "rgba(0, 0, 0, 0)") return ""; tokenMap ||= buildTokens(); return tokenMap[c] ? `--${tokenMap[c]}` : c.replace(/ /g, ""); };
  const box = (cls, x, y, w, h) => (w > 0 && h > 0 ? `<div class="${cls}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"></div>` : "");
  const name = (el) => { const c = [...el.classList].filter((x) => !/^(on|hi)$/.test(x)).slice(0, 3).join("."); return `${el.tagName.toLowerCase()}${c ? "." + c : ""}`; };

  function boxes(el) {
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    const m = [cs.marginTop, cs.marginRight, cs.marginBottom, cs.marginLeft].map(px);
    const b = [cs.borderTopWidth, cs.borderRightWidth, cs.borderBottomWidth, cs.borderLeftWidth].map(px);
    const p = [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft].map(px);
    let h = "";
    // margin: four bands outside the box
    h += box("m", r.left - m[3], r.top - m[0], r.width + m[1] + m[3], m[0]) + box("m", r.left - m[3], r.bottom, r.width + m[1] + m[3], m[2]);
    h += box("m", r.left - m[3], r.top, m[3], r.height) + box("m", r.right, r.top, m[1], r.height);
    // padding: four bands inside the border
    const ix = r.left + b[3], iy = r.top + b[0], iw = r.width - b[1] - b[3], ih = r.height - b[0] - b[2];
    h += box("p", ix, iy, iw, p[0]) + box("p", ix, iy + ih - p[2], iw, p[2]) + box("p", ix, iy + p[0], p[3], ih - p[0] - p[2]) + box("p", ix + iw - p[1], iy + p[0], p[1], ih - p[0] - p[2]);
    h += box("c", ix + p[3], iy + p[0], iw - p[1] - p[3], ih - p[0] - p[2]);
    // gap: the space between visible children of a flex or grid row
    const gap = /flex|grid/.test(cs.display) ? [px(cs.rowGap), px(cs.columnGap)] : [0, 0];
    if (gap[0] || gap[1]) {
      const kids = [...el.children].filter((k) => k.offsetParent && getComputedStyle(k).position !== "absolute").map((k) => k.getBoundingClientRect()).filter((k) => k.width && k.height);
      for (let i = 0; i < kids.length - 1; i++) {
        const a = kids[i], n = kids[i + 1];
        if (n.left >= a.right - 1 && Math.abs(n.top - a.top) < a.height) h += box("g", a.right, Math.min(a.top, n.top), n.left - a.right, Math.max(a.height, n.height));
        else if (n.top >= a.bottom - 1) h += box("g", Math.min(a.left, n.left), a.bottom, Math.max(a.right, n.right) - Math.min(a.left, n.left), n.top - a.bottom);
      }
    }
    h += box("o", r.left, r.top, r.width, r.height);
    return { h, r, cs, m, p, gap };
  }

  function label(el, info) {
    const { r, cs, m, p, gap } = info;
    const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    const fg = tok(cs.color), bg = tok(cs.backgroundColor), bd = px(cs.borderTopWidth) ? tok(cs.borderTopColor) : "";
    const lines = [
      `<b>${name(el)}</b>`,
      `<span>${Math.round(r.width)} × ${Math.round(r.height)}${px(cs.borderTopLeftRadius) ? ` <i>· R</i> ${Math.round(px(cs.borderTopLeftRadius))}` : ""}</span>`,
      hasText || /^(B|SPAN|P|H\d|A|BUTTON|LABEL|EM|STRONG)$/.test(el.tagName) ? `<span><i>Type</i> ${Math.round(px(cs.fontSize))}/${cs.lineHeight === "normal" ? "normal" : Math.round(px(cs.lineHeight))} ${cs.fontWeight}${cs.letterSpacing !== "normal" ? ` <i>· ${cs.letterSpacing}</i>` : ""}</span>` : "",
      fg && hasText ? `<span><i>Ink</i> <em style="background:${cs.color}"></em>${fg}</span>` : "",
      bg ? `<span><i>Fill</i> <em style="background:${cs.backgroundColor}"></em>${bg}</span>` : "",
      bd ? `<span><i>Border</i> ${Math.round(px(cs.borderTopWidth))} <em style="background:${cs.borderTopColor}"></em>${bd}</span>` : "",
      p.some(Boolean) ? `<span><i>Padding</i> ${r4(p)}</span>` : "",
      m.some(Boolean) ? `<span><i>Margin</i> ${r4(m)}</span>` : "",
      gap[0] || gap[1] ? `<span><i>Gap</i> ${gap[0] === gap[1] ? Math.round(gap[0]) : `${Math.round(gap[0])} ${Math.round(gap[1])}`}</span>` : "",
    ].filter(Boolean).join("");
    const below = r.bottom + 8 + 150 < innerHeight;
    const x = Math.max(8, Math.min(innerWidth - 348, r.left));
    return `<div class="lab" style="left:${x}px;${below ? `top:${r.bottom + 8}px` : `bottom:${innerHeight - r.top + 8}px`}">${lines}</div>`;
  }

  // The distance between the pinned element and the one pointed at: the gaps between their edges, in red.
  function distance(a, b) {
    let h = "";
    const line = (x, y, w, hh, n, lx, ly) => box("d", x, y, Math.max(w, 1), Math.max(hh, 1)) + (n > 0 ? `<div class="dl" style="left:${lx}px;top:${ly}px">${Math.round(n)}</div>` : "");
    const midY = (Math.max(a.top, b.top) + Math.min(a.bottom, b.bottom)) / 2, midX = (Math.max(a.left, b.left) + Math.min(a.right, b.right)) / 2;
    const yIn = a.bottom > b.top && b.bottom > a.top, xIn = a.right > b.left && b.right > a.left;
    if (b.left >= a.right) h += line(a.right, yIn ? midY : b.top + b.height / 2, b.left - a.right, 1, b.left - a.right, a.right + (b.left - a.right) / 2 - 10, (yIn ? midY : b.top + b.height / 2) + 4);
    else if (a.left >= b.right) h += line(b.right, yIn ? midY : b.top + b.height / 2, a.left - b.right, 1, a.left - b.right, b.right + (a.left - b.right) / 2 - 10, (yIn ? midY : b.top + b.height / 2) + 4);
    if (b.top >= a.bottom) h += line(xIn ? midX : b.left + b.width / 2, a.bottom, 1, b.top - a.bottom, b.top - a.bottom, (xIn ? midX : b.left + b.width / 2) + 4, a.bottom + (b.top - a.bottom) / 2 - 8);
    else if (a.top >= b.bottom) h += line(xIn ? midX : b.left + b.width / 2, b.bottom, 1, a.top - b.bottom, a.top - b.bottom, (xIn ? midX : b.left + b.width / 2) + 4, b.bottom + (a.top - b.bottom) / 2 - 8);
    // one inside the other: the four insets
    if (!h && a.left <= b.left && a.right >= b.right && a.top <= b.top && a.bottom >= b.bottom) {
      const cy = b.top + b.height / 2, cx = b.left + b.width / 2;
      h += line(a.left, cy, b.left - a.left, 1, b.left - a.left, a.left + 2, cy + 4) + line(b.right, cy, a.right - b.right, 1, a.right - b.right, b.right + 2, cy + 4);
      h += line(cx, a.top, 1, b.top - a.top, b.top - a.top, cx + 4, a.top + 2) + line(cx, b.bottom, 1, a.bottom - b.bottom, a.bottom - b.bottom, cx + 4, b.bottom + 2);
    }
    return h;
  }

  function draw() {
    raf = 0; if (!on) return;
    let h = "";
    if (pinned && pinned.isConnected) { const pr = pinned.getBoundingClientRect(); h += box("pin", pr.left, pr.top, pr.width, pr.height); }
    if (hovered && hovered.isConnected) {
      const info = boxes(hovered); h += info.h;
      if (pinned && pinned.isConnected && pinned !== hovered) h += distance(pinned.getBoundingClientRect(), info.r);
      h += label(hovered, info);
    }
    layer().innerHTML = h;
  }
  const queue = () => { if (!raf) raf = requestAnimationFrame(draw); };
  const pick = (e) => { const el = document.elementFromPoint(e.clientX, e.clientY); return el && !root.contains(el) ? el : null; };

  const set = (v) => {
    on = v; root.hidden = !v; document.documentElement.classList.toggle("insp-on", v);
    if (!v) { pinned = hovered = null; layer().innerHTML = ""; } else { tokenMap = null; }
    if (typeof toast === "function") toast(v ? "Inspect on: point at anything. D to leave" : "Inspect off");
  };
  window.addEventListener("keydown", (e) => {
    const t = document.activeElement, typing = t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
    if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key.toLowerCase() === "d" && !(typeof S !== "undefined" && S.ctl)) { e.preventDefault(); e.stopImmediatePropagation(); set(!on); return; }
    if (on && e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); if (pinned) { pinned = null; queue(); } else set(false); }
  }, true);
  document.addEventListener("mousemove", (e) => { if (!on) return; const el = pick(e); if (el !== hovered) { hovered = el; queue(); } }, true);
  // While inspecting, a click pins instead of pressing: nothing on the page fires.
  for (const ev of ["click", "mousedown", "mouseup", "pointerdown", "pointerup", "dblclick"]) document.addEventListener(ev, (e) => {
    if (!on || root.contains(e.target)) return; e.preventDefault(); e.stopImmediatePropagation();
    if (ev === "click") { const el = pick(e); pinned = pinned === el ? null : el; queue(); }
  }, true);
  addEventListener("scroll", () => on && queue(), true);
  addEventListener("resize", () => on && queue());
  window.V1Inspect = { toggle: () => set(!on), get on() { return on; } };
})();
