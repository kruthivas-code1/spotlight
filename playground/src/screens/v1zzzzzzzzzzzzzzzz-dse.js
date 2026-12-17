/* ── #/system: edit the tokens (17 Dec) ──
   The design-system page could only show the tokens. Now it edits them: every primitive and every semantic of
   both brands, light and dark, from DS_TOKENS (generated next to tokens.css from Emergent's tokens.json).
   An edit repaints the whole app at once (the changed semantics are set on <html>, so they beat tokens.css),
   saves in this browser ("dsEdits"), and exports as a file in tokens.json's own shape, to hand back as the
   final one. Nothing here changes tokens.css: that stays Emergent's until an exported file is made the source.
   Tabs: Rules (the page as it was, still the default) · Colours · Primitives · Changes. Styles in -dse.css. */
(() => {
  if (typeof isV1 !== "function" || typeof DS_TOKENS !== "object" || !SCREENS.system) return;
  const BASE = DS_TOKENS, THEMES = ["blue", "green"], MODES = ["light", "dark"];
  const blank = () => ({ blue: { p: {}, s: { light: {}, dark: {} } }, green: { p: {}, s: { light: {}, dark: {} } } });
  const load = (e) => {
    const b = blank();
    if (e && typeof e === "object") for (const t of THEMES) if (e[t]) {
      Object.assign(b[t].p, e[t].p || {});
      for (const m of MODES) Object.assign(b[t].s[m], (e[t].s || {})[m] || {});
    }
    return b;
  };
  let E = load(store.get("dsEdits"));
  const save = () => store.set("dsEdits", E);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const brand = () => (V1.brand ? V1.brand() : "blue");
  const prims = (t) => ({ ...BASE.themes[t].primitives, ...E[t].p });
  const sems = (t, m) => ({ ...BASE.themes[t].modes[m].semantics, ...E[t].s[m] });
  const count = () => THEMES.reduce((n, t) => n + Object.keys(E[t].p).length + MODES.reduce((k, m) => k + Object.keys(E[t].s[m]).length, 0), 0);
  const HEX = /^#[0-9a-f]{6}$/i;

  // What tokens.css writes for a semantic (checks/tokens-from-emergent.py, the same rules): a hex or rgba for a
  // primitive, var(--…) for another semantic, color-mix for a mix, the text itself for a raw value.
  const KEY = { black: "#000000", white: "#ffffff" };
  function own(n, P, S) {
    if (n === "transparent") return n;
    if (KEY[n]) return KEY[n];
    if (!(n in S)) return P[n] || n;
    const s = S[n];
    if (s.alias) return `var(--${s.alias})`;
    if (s.ref) {
      const h = P[s.ref] || KEY[s.ref] || s.ref;
      if (s.alpha != null && HEX.test(h)) return `rgba(${parseInt(h.slice(1, 3), 16)}, ${parseInt(h.slice(3, 5), 16)}, ${parseInt(h.slice(5, 7), 16)}, ${s.alpha})`;
      return h;
    }
    if (s.mix) { const [a, p, b] = s.mix, side = (x) => (x in S ? `var(--${x})` : own(x, P, S)); return `color-mix(in srgb, ${side(a)} ${p}%, ${side(b)})`; }
    if (s.raw != null) return String(s.raw);
    if (s.value != null) return String(s.value);
    return "";
  }
  // Every var() inside resolved too: for the swatch of the mode that isn't on screen.
  function full(n, P, S, d = 0) {
    return own(n, P, S).replace(/var\(--([a-z0-9-]+)\)/g, (x, k) => (d > 10 || !(k in S) ? x : full(k, P, S, d + 1)));
  }

  /* ── Live: the changed semantics of the brand and mode on screen, on <html> ── */
  let applied = new Set();
  function apply() {
    const st = document.documentElement.style, next = new Set();
    if (isV1()) {
      const t = brand(), m = themeNow();
      const P0 = BASE.themes[t].primitives, S0 = BASE.themes[t].modes[m].semantics, P = prims(t), S1 = sems(t, m);
      for (const n of Object.keys(S1)) { const v = own(n, P, S1); if (v !== own(n, P0, S0)) { st.setProperty(`--${n}`, v); next.add(n); } }
    }
    for (const n of applied) if (!next.has(n)) st.removeProperty(`--${n}`);
    applied = next;
    contrast();
  }
  V1.dsApply = apply;
  AFTER.push(apply);
  try { matchMedia("(prefers-color-scheme: dark)").addEventListener("change", apply); } catch (e) {}
  apply();

  /* ── Contrast, measured on the page as it is painted ── */
  const parse = (c) => {
    let m = c.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/);
    if (m) return [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]];
    m = c.match(/color\(srgb\s+([\d.e-]+)\s+([\d.e-]+)\s+([\d.e-]+)(?:\s*\/\s*([\d.]+))?\)/);
    if (m) return [m[1] * 255, m[2] * 255, m[3] * 255, m[4] == null ? 1 : +m[4]];
    return null;
  };
  const over = (f, b) => [0, 1, 2].map((i) => f[i] * f[3] + b[i] * (1 - f[3])).concat(1);
  const lum = (c) => { const l = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]; };
  let probe;
  const paint = (v) => { probe.style.background = "none"; probe.style.backgroundColor = v; return parse(getComputedStyle(probe).backgroundColor); };
  function contrast() {
    const cells = document.querySelectorAll(".dse-cr[data-fg]");
    if (!cells.length) return;
    if (!probe || !probe.isConnected) { probe = document.createElement("i"); probe.style.cssText = "position:fixed;width:0;height:0;pointer-events:none"; document.body.appendChild(probe); }
    const card = paint("var(--surface-raised)") || [255, 255, 255, 1];
    cells.forEach((el) => {
      let bg = paint(`var(--${el.dataset.bg})`), fg = paint(`var(--${el.dataset.fg})`);
      if (!bg || !fg) { el.textContent = ""; return; }
      bg = over(bg, card); fg = over(fg, bg);
      const a = lum(fg), b = lum(bg), r = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), need = +el.dataset.need || 4.5;
      el.textContent = `${r.toFixed(1)}:1${r < need ? " · low" : ""}`;
      el.classList.toggle("low", r < need);
      el.title = `Against ${el.dataset.bg}. Needs ${need}:1.`;
    });
  }
  // Which semantic a text colour is read on, and how much contrast it needs.
  const pairFor = (n, S) => {
    if (/^content-(primary|secondary|tertiary|accent)$/.test(n)) return ["surface-raised", 4.5];
    if (/^content-(quaternary|disable|placeholder)$/.test(n)) return ["surface-raised", 3];
    if (n.startsWith("on-")) { const b = n.slice(3); if (b in S) return [b, 4.5]; }
    if (/^action-.*-fg$/.test(n)) { const b = n.replace(/-fg$/, "-bg"); if (b in S) return [b, 4.5]; }
    return null;
  };

  /* ── Words for a spec ── */
  const pct = (a) => `${Math.round(a * 100)}%`;
  const say = (s) => !s ? "–" : s.alias ? `→ ${s.alias}` : s.ref ? `${s.ref}${s.alpha != null ? ` at ${pct(s.alpha)}` : ""}` : s.mix ? `${s.mix[0]} ${s.mix[1]}% in ${s.mix[2]}` : s.raw != null ? String(s.raw) : String(s.value);
  const KIND = (s) => (s.alias ? "alias" : s.ref ? "ref" : s.mix ? "mix" : "raw");
  const looks = (n, v) => (/shadow|elevation/.test(n) ? "shadow" : /^-?[\d.]+$/.test(v.trim()) ? "number" : "paint");
  const sw = (n, v, live) => {
    const k = looks(n, v);
    if (k === "number") return `<i class="dse-sw num">${esc(v)}</i>`;
    const css = live ? `var(--${n})` : v.replace(/"/g, "'");
    return k === "shadow" ? `<i class="dse-sw sh"><b style="box-shadow:${esc(css)}"></b></i>` : `<i class="dse-sw"><b style="background:${esc(css)}"></b></i>`;
  };

  /* ── Tabs ── */
  const TABS = [["rules", "Rules"], ["colours", "Colours"], ["primitives", "Primitives"], ["changes", "Changes"]];
  S.dsTab = TABS.some(([k]) => k === store.get("dsTab")) ? store.get("dsTab") : "rules";
  S.dsQ = S.dsQ || "";
  ACT.dsTab = (el) => { S.dsTab = el.dataset.v; store.set("dsTab", S.dsTab); };

  const ORDER = ["surface", "content", "border", "accent", "positive", "negative", "caution", "on", "action", "tag", "manage", "edge", "elevation"];
  const GROUP = { surface: "Surfaces", content: "Text and icons", border: "Lines", accent: "Accent", positive: "Good", negative: "Late and errors", caution: "Caution", on: "On a colour", action: "Buttons", tag: "Tags", manage: "Manage", edge: "Edges", elevation: "Elevation" };
  // Where the big layers of a Spotlight screen take their colour (measured 17 Dec; the product does the same:
  // the nav is surface-sunken, the working area surface-canvas, cards surface-raised).
  const LAYERS = [
    ["Ground and left nav", "surface-sunken", "The app's ground; the nav sits on it, recessed. No token of its own, as in the product."],
    ["Working area", "surface-canvas", "The main area beside the nav (--bg)."],
    ["Cards", "surface-raised", "Every card and the side panels' cards (--z-card)."],
    ["Rows and tiles in a card", "surface-fill-strong", "A tint, so it reads the same on any card (--z-item)."],
    ["Text", "content-primary", "Names and values (--ink)."],
    ["Quiet text", "content-tertiary", "Dates, counts, hints (--muted, --faint)."],
    ["Lines", "border-subtle", "Hairlines between rows and around cards (--line)."],
    ["Accent", "accent", "Launch day, links, the one coloured thing (--accent)."],
  ];

  function bar() {
    const n = count();
    return `<section class="card ds-sec dse-bar">
      <div class="dse-tools">
        <span class="dse-on"><span class="t-caption">Editing</span>
          <span class="seg" role="group" aria-label="Brand">${[["blue", "Blue"], ["green", "Green"]].map(([k, v]) => `<button data-act="dsBrand" data-v="${k}" aria-pressed="${brand() === k}">${v}</button>`).join("")}</span>
          ${themeSwitch()}</span>
        <span class="t-meta">${n ? `${n} change${n > 1 ? "s" : ""}, saved in this browser` : "No changes yet. Edits save in this browser."}</span>
        <span class="dse-acts">
          ${n ? `<button class="btn sm ghost" data-act="dsResetAll">Reset all</button>` : ""}
          <button class="btn sm ghost" data-act="dsImport">Import</button>
          <button class="btn sm" data-act="dsCopy"${n ? "" : " disabled"}>Copy JSON</button>
          <button class="btn sm primary" data-act="dsExport"${n ? "" : " disabled"}>Export</button>
          <input type="file" id="dse-file" accept=".json,application/json" hidden>
        </span>
      </div>
    </section>`;
  }

  const opts = (list, cur) => list.map((x) => `<option value="${esc(x)}"${x === cur ? " selected" : ""}>${esc(x)}</option>`).join("");
  function editor(n, s, t, m, S) {
    const k = KIND(s), P = prims(t), sems_ = Object.keys(S).filter((x) => x !== n);
    const kind = `<select class="input dse-kind" data-in="dsKind" data-k="${n}" aria-label="Kind">${[["ref", "Primitive"], ["alias", "Another token"], ["mix", "Mix"], ["raw", "Value"]].map(([v, l]) => `<option value="${v}"${v === k ? " selected" : ""}>${l}</option>`).join("")}</select>`;
    let body = "";
    if (k === "ref") body = `<select class="input" data-in="dsRef" data-k="${n}" aria-label="Primitive">${opts([...Object.keys(P), "white", "black"], s.ref)}</select>
      <input class="input dse-num" type="number" min="0" max="100" step="1" data-in="dsAlpha" data-k="${n}" value="${s.alpha == null ? 100 : Math.round(s.alpha * 100)}" aria-label="Opacity, %">`;
    else if (k === "alias") body = `<select class="input" data-in="dsAlias" data-k="${n}" aria-label="Token">${opts(sems_, s.alias)}</select>`;
    else if (k === "mix") body = `<select class="input" data-in="dsMix" data-i="0" data-k="${n}" aria-label="Colour">${opts([...sems_, ...Object.keys(P), "white", "black", "transparent"], s.mix[0])}</select>
      <input class="input dse-num" type="number" min="0" max="100" step="1" data-in="dsMix" data-i="1" data-k="${n}" value="${s.mix[1]}" aria-label="Amount, %">
      <select class="input" data-in="dsMix" data-i="2" data-k="${n}" aria-label="Into">${opts([...sems_, ...Object.keys(P), "white", "black", "transparent"], s.mix[2])}</select>`;
    else body = `<input class="input dse-raw" data-in="dsRaw" data-k="${n}" value="${esc(String(s.raw != null ? s.raw : s.value))}" aria-label="Value" spellcheck="false">`;
    return `<div class="dse-ed">${kind}${body}</div>`;
  }

  function colours() {
    const t = brand(), m = themeNow(), S1 = sems(t, m), desc = BASE.themes[t].descriptions || {};
    const other = m === "light" ? "dark" : "light", Po = prims(t), So = sems(t, other), P = prims(t);
    const groups = {};
    for (const n of Object.keys(S1)) { const g = ORDER.includes(n.split("-")[0]) ? n.split("-")[0] : "other"; (groups[g] ||= []).push(n); }
    const row = (n) => {
      const s = S1[n], ed = n in E[t].s[m], pair = pairFor(n, S1), q = `${n} ${desc[n] || ""} ${say(s)} ${say(So[n])}`.toLowerCase();
      const cur = sw(n, own(n, P, S1), true), oth = sw(n, full(n, Po, So), false);
      return `<div class="dse-row${ed ? " ed" : ""}" id="dse-${n}" data-q="${esc(q)}">
        <div class="dse-sws">${m === "light" ? cur + oth : oth + cur}</div>
        <div class="ds-step"><span class="t-title dse-n">${n}${ed ? `<span class="dse-dot" aria-label="Changed"></span>` : ""}</span><span class="t-meta">${esc(desc[n] || "")}${(BASE.overrides || []).some(([ot, om, on]) => ot === t && om === m && on === n) ? " Spotlight sets this apart from Emergent's file." : ""}</span></div>
        ${editor(n, s, t, m, S1)}
        <div class="dse-end">${pair ? `<span class="dse-cr t-meta" data-fg="${n}" data-bg="${pair[0]}" data-need="${pair[1]}"></span>` : ""}${ed ? `<button class="btn sm ghost" data-act="dsReset" data-k="${n}">Reset</button>` : ""}</div>
      </div>`;
    };
    const layers = `<section class="card ds-sec">
      <header><h2 class="t-section">Where each layer comes from</h2><p>The same as the product: the nav has no token of its own. Change the token and every screen follows.</p></header>
      <div class="dse-layers">${LAYERS.map(([name, tok, why]) => `<button class="dse-layer" data-act="dsGo" data-k="${tok}">${sw(tok, "", true)}<span class="ds-step"><span class="t-title">${name}</span><span class="t-meta">${tok} · ${why}</span></span></button>`).join("")}</div>
    </section>`;
    const sp = `<section class="card ds-sec dse-grp" data-g="spotlight">
      <header><h2 class="t-section">Spotlight's names</h2><p>Screens paint with these. Each one points at a token above, so it follows your edit; change the token, not these.</p></header>
      <div class="dse-names">${BASE.spotlight.map(([n, v]) => `<div class="dse-name" data-q="${esc(`${n} ${v}`.toLowerCase())}">${sw(n, "", true)}<span class="ds-step"><span class="t-title">--${n}</span><span class="ds-code">${esc(v)}</span></span></div>`).join("")}</div>
    </section>`;
    return `${layers}
      <div class="dse-find"><input class="input" type="search" data-in="dsQ" placeholder="Find a token, a primitive or a word" value="${esc(S.dsQ)}" aria-label="Find a token"><span class="t-meta">Light and dark side by side; you edit ${m}. Switch the theme above to edit the other.</span></div>
      ${[...ORDER, "other"].filter((g) => groups[g]).map((g) => `<section class="card ds-sec dse-grp" data-g="${g}"><header><h2 class="t-section">${GROUP[g] || "Other"}</h2></header>
        <div class="dse-tbl"><div class="dse-th"><span>Light · Dark</span><span>Token</span><span>Made from</span><span>Contrast</span></div>${groups[g].map(row).join("")}</div></section>`).join("")}
      ${sp}`;
  }

  function primitives() {
    const t = brand(), P = prims(t), fam = {};
    for (const n of Object.keys(P)) (fam[n.replace(/-?\d+$/, "")] ||= []).push(n);
    const uses = (p) => MODES.reduce((k, m) => k + Object.values(sems(t, m)).filter((s) => s.ref === p || (s.mix && s.mix.includes(p))).length, 0);
    return `<section class="card ds-sec"><header><h2 class="t-section">${BASE.themes[t].label} primitives</h2>
        <p>The raw colours. Semantics point at these, so changing one changes every token made from it, in light and dark. Click a swatch to pick, or type a hex.</p></header></section>
      ${Object.entries(fam).map(([f, list]) => `<section class="card ds-sec"><header><h2 class="t-section">${f[0].toUpperCase() + f.slice(1)}</h2></header>
        <div class="dse-prims">${list.map((n) => { const ed = n in E[t].p, u = uses(n); return `<div class="dse-p${ed ? " ed" : ""}">
          <label class="dse-pick" style="background:${P[n]}"><input type="color" data-in="dsPrim" data-k="${n}" value="${P[n]}" aria-label="${n}"></label>
          <span class="t-title dse-n">${n}${ed ? `<span class="dse-dot" aria-label="Changed"></span>` : ""}</span>
          <input class="input dse-hex" data-in="dsPrimHex" data-k="${n}" value="${P[n]}" maxlength="7" spellcheck="false" aria-label="${n} hex">
          <span class="dse-pf">${u ? `<button class="dse-uses t-meta" data-act="dsUses" data-k="${n}">${u} use${u > 1 ? "s" : ""}</button>` : `<span class="t-meta">Not used</span>`}${ed ? `<button class="btn sm ghost" data-act="dsResetP" data-k="${n}">Reset</button>` : ""}</span>
        </div>`; }).join("")}</div></section>`).join("")}`;
  }

  function changes() {
    const list = changeList();
    if (!list.length) return `<section class="card ds-sec"><header><h2 class="t-section">No changes yet</h2><p>Edit a colour or a primitive. Each edit saves in this browser; Export makes the file to send back.</p></header></section>`;
    return `<section class="card ds-sec"><header><h2 class="t-section">${list.length} change${list.length > 1 ? "s" : ""}</h2><p>What Export will carry. Reset one to put it back to Emergent's.</p></header>
      <div class="dse-chg">${list.map((c) => `<div class="dse-c">
        <span class="ds-step"><span class="t-title">${c.token}</span><span class="t-meta">${c.brand === "blue" ? "Blue" : "Green"} · ${c.mode === "both" ? "primitive, light and dark" : c.mode}</span></span>
        <span class="ds-code">${esc(c.from)}</span><span class="t-meta">to</span><span class="ds-code dse-to">${esc(c.to)}</span>
        <button class="btn sm ghost" data-act="dsResetC" data-t="${c.brand}" data-m="${c.mode}" data-k="${c.token}">Reset</button></div>`).join("")}</div></section>`;
  }

  function changeList() {
    const out = [];
    for (const t of THEMES) {
      for (const [k, v] of Object.entries(E[t].p)) out.push({ brand: t, mode: "both", token: k, kind: "primitive", from: BASE.themes[t].primitives[k] || "new", to: v });
      for (const m of MODES) for (const [k, v] of Object.entries(E[t].s[m])) out.push({ brand: t, mode: m, token: k, kind: "semantic", from: say(BASE.themes[t].modes[m].semantics[k]), to: say(v), spec: v });
    }
    return out;
  }

  const base = SCREENS.system;
  SCREENS.system = () => {
    const html = base(), cut = html.indexOf('<div class="ds">');
    const tabs = `<div class="dse-tabs"><span class="seg" role="tablist" aria-label="Design system">${TABS.map(([k, v]) => `<button role="tab" data-act="dsTab" data-v="${k}" aria-pressed="${S.dsTab === k}">${v}${k === "changes" && count() ? `<span class="dse-dot" aria-label="Has changes"></span>` : ""}</button>`).join("")}</span></div>`;
    if (S.dsTab === "rules" || cut < 0) return cut < 0 ? html : html.slice(0, cut) + tabs + html.slice(cut);
    const body = S.dsTab === "colours" ? colours() : S.dsTab === "primitives" ? primitives() : changes();
    return `${html.slice(0, cut)}${tabs}<div class="ds dse">${bar()}${body}</div></div>`;
  };
  // The find box filters in place, so typing never re-renders the page.
  const filter = () => {
    const q = (S.dsQ || "").trim().toLowerCase();
    document.querySelectorAll(".dse-grp").forEach((g) => {
      let any = false;
      g.querySelectorAll("[data-q]").forEach((r) => { const on = !q || r.dataset.q.includes(q); r.hidden = !on; any ||= on; });
      g.hidden = !any;
    });
  };
  AFTER.push(() => { if (S.dsTab === "colours") filter(); });

  /* ── Edits ── */
  const setSem = (k, spec) => {
    const t = brand(), m = themeNow(), b = BASE.themes[t].modes[m].semantics[k];
    if (same(spec, b)) delete E[t].s[m][k]; else E[t].s[m][k] = spec;
    save(); apply();
  };
  const cur = (k) => ({ ...sems(brand(), themeNow())[k] });
  IN.dsQ = (el) => { S.dsQ = el.value; filter(); };
  IN.dsRef = (el) => { const s = cur(el.dataset.k), n = { ref: el.value }; if (s.alpha != null) n.alpha = s.alpha; setSem(el.dataset.k, n); return true; };
  IN.dsAlpha = (el) => {
    const v = Math.max(0, Math.min(100, +el.value)); if (el.value === "" || isNaN(v)) return;
    const s = cur(el.dataset.k), n = { ref: s.ref }; if (v < 100 || s.alpha != null) n.alpha = +(v / 100).toFixed(2);
    if (n.alpha === 1 && BASE.themes[brand()].modes[themeNow()].semantics[el.dataset.k].alpha == null) delete n.alpha;
    setSem(el.dataset.k, n);
  };
  IN.dsAlias = (el) => { setSem(el.dataset.k, { alias: el.value }); return true; };
  IN.dsMix = (el) => {
    const s = cur(el.dataset.k), mix = [...s.mix], i = +el.dataset.i;
    if (i === 1) { const v = +el.value; if (el.value === "" || isNaN(v)) return; mix[1] = Math.max(0, Math.min(100, Math.round(v))); } else mix[i] = el.value;
    setSem(el.dataset.k, { mix }); return el.tagName === "SELECT";
  };
  IN.dsRaw = (el) => { if (el.value.trim()) setSem(el.dataset.k, { raw: el.value.trim() }); };
  IN.dsKind = (el) => {
    const k = el.dataset.k, t = brand(), m = themeNow(), S1 = sems(t, m), P = prims(t), s = S1[k];
    // Start the new kind from what the token is now, so switching doesn't jump the colour more than it must.
    let root = s; for (let i = 0; i < 10 && root && root.alias; i++) root = S1[root.alias];
    const was = s.alias || (s.mix && s.mix[0] !== k && s.mix[0]) || "surface-raised";
    const next = el.value === "ref" ? { ref: (root && root.ref) || Object.keys(P)[0], ...(root && root.alpha != null ? { alpha: root.alpha } : {}) }
      : el.value === "alias" ? { alias: was !== k ? was : "content-primary" }
      : el.value === "mix" ? { mix: [was !== k ? was : "content-primary", 50, "transparent"] }
      : { raw: full(k, P, S1) };
    setSem(k, next); return true;
  };
  const setPrim = (k, v) => {
    const t = brand(); v = v.toLowerCase();
    if (v === BASE.themes[t].primitives[k].toLowerCase()) delete E[t].p[k]; else E[t].p[k] = v;
    save(); apply();
  };
  // Picking in the colour well paints as you drag; the page re-renders only when you let go (the change event).
  IN.dsPrim = (el) => {
    setPrim(el.dataset.k, el.value);
    const tile = el.closest(".dse-p"); if (tile) { tile.querySelector(".dse-pick").style.background = el.value; const h = tile.querySelector(".dse-hex"); if (h) h.value = el.value; }
  };
  document.addEventListener("change", (e) => { if (e.target.matches && e.target.matches('input[type="color"][data-in="dsPrim"]')) render(); });
  IN.dsPrimHex = (el) => {
    let v = el.value.trim(); if (!v.startsWith("#")) v = `#${v}`;
    if (!HEX.test(v)) return;
    setPrim(el.dataset.k, v);
    const tile = el.closest(".dse-p"); if (tile) { tile.querySelector(".dse-pick").style.background = v; tile.querySelector('input[type="color"]').value = v.toLowerCase(); }
  };
  ACT.dsReset = (el) => { delete E[brand()].s[themeNow()][el.dataset.k]; save(); apply(); };
  ACT.dsResetP = (el) => { delete E[brand()].p[el.dataset.k]; save(); apply(); };
  ACT.dsResetC = (el) => { const t = el.dataset.t, m = el.dataset.m, k = el.dataset.k; if (m === "both") delete E[t].p[k]; else delete E[t].s[m][k]; save(); apply(); };
  ACT.dsResetAll = () => { S.dsUndo = JSON.parse(JSON.stringify(E)); const n = count(); E = blank(); save(); apply(); toast(`Reset ${n} change${n > 1 ? "s" : ""}`, { act: "dsUndo", label: "Undo" }); };
  ACT.dsUndo = () => { if (S.dsUndo) { E = load(S.dsUndo); S.dsUndo = null; save(); apply(); } S.toast = null; S.toastAct = null; };
  ACT.dsUses = (el) => { S.dsTab = "colours"; store.set("dsTab", "colours"); S.dsQ = el.dataset.k; };
  ACT.dsGo = (el) => {
    const r = document.getElementById(`dse-${el.dataset.k}`); if (!r) return false;
    if (r.hidden) { S.dsQ = ""; const q = document.querySelector('[data-in="dsQ"]'); if (q) q.value = ""; filter(); }
    r.scrollIntoView({ block: "center", behavior: "smooth" }); r.classList.remove("flash"); void r.offsetWidth; r.classList.add("flash");
    return false;
  };

  /* ── Export, copy, import ── */
  function exported() {
    const themes = {};
    for (const t of THEMES) {
      const T = BASE.themes[t];
      themes[t] = { label: T.label, primitives: prims(t), modes: { light: { semantics: sems(t, "light") }, dark: { semantics: sems(t, "dark") } }, descriptions: T.descriptions };
    }
    return { version: BASE.version, default: BASE.default, source: "Spotlight #/system", exported: new Date().toISOString(), changes: changeList().map(({ spec, ...c }) => c), themes };
  }
  const json = () => JSON.stringify(exported(), null, 2);
  const fileName = () => `spotlight-tokens-${new Date().toISOString().slice(0, 10)}.json`;
  ACT.dsExport = () => {
    try {
      const a = document.createElement("a"), url = URL.createObjectURL(new Blob([json()], { type: "application/json" }));
      a.href = url; a.download = fileName(); document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      toast(`Exported ${fileName()}. If nothing downloaded, use Copy JSON.`);
    } catch (e) { toast("This page can't download here. Use Copy JSON."); }
  };
  ACT.dsCopy = () => {
    const text = json();
    const fallback = () => { const ta = document.createElement("textarea"); ta.value = text; ta.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand("copy"); } catch (e) {} ta.remove(); toast(ok ? "Copied the tokens as JSON" : "Couldn't copy here. Use Export."); render(); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => { toast("Copied the tokens as JSON"); render(); }, fallback);
    else fallback();
    return false;
  };
  ACT.dsImport = () => { const f = document.getElementById("dse-file"); if (f) f.click(); return false; };
  // A file in tokens.json's shape (an export from here, or Emergent's own): what differs from Emergent's becomes the edits.
  function fromFile(o) {
    if (o && o.blue && o.blue.s) return load(o);
    if (!o || !o.themes) throw new Error("not a tokens file");
    const e = blank();
    for (const t of THEMES) {
      const T = o.themes[t]; if (!T) continue;
      for (const [k, v] of Object.entries(T.primitives || {})) if (HEX.test(v) && v.toLowerCase() !== (BASE.themes[t].primitives[k] || "").toLowerCase()) e[t].p[k] = v.toLowerCase();
      for (const m of MODES) for (const [k, v] of Object.entries(((T.modes || {})[m] || {}).semantics || {})) if (k in BASE.themes[t].modes[m].semantics && !same(v, BASE.themes[t].modes[m].semantics[k])) e[t].s[m][k] = v;
    }
    return e;
  }
  document.addEventListener("change", (e) => {
    if (e.target.id !== "dse-file" || !e.target.files || !e.target.files[0]) return;
    const r = new FileReader();
    r.onload = () => {
      try { S.dsUndo = JSON.parse(JSON.stringify(E)); E = fromFile(JSON.parse(r.result)); save(); apply(); const n = count(); toast(`Imported ${n} change${n === 1 ? "" : "s"}`, { act: "dsUndo", label: "Undo" }); }
      catch (err) { toast("That file isn't a tokens file"); }
      render();
    };
    r.readAsText(e.target.files[0]);
    e.target.value = "";
  });
})();
