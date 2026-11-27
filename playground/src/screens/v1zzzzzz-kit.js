/* The home's real touchpoints in Spotlight's previews (27 Nov).
   window.EmergentKit is the Emergent home's own code (built from ~/Emergent-Dc by `node kit/pull.mjs`): its What's
   new panel, Upfront card, Feature modal and Sidebar promo, given a launch's heading, description, button and its
   16:9 and 1:1 pictures. A touchpoint that shows on the home is drawn by one of them; which one is its "Shows as",
   set by the playbook's admins in its drawer. New launch's Design card previews each, live, as you type and add
   pictures. Without the kit (an older build), every preview keeps its drawn mock-up. */
(() => {
  if (typeof isV1 !== "function") return;
  const K = () => window.EmergentKit || null;
  // Which surface each home touchpoint uses until an admin picks another; a moment of a touchpoint can have its own.
  const DEF = { "teaser-card": "whats-new", announcement: "feature-modal", reminder: "upfront", "cross-sell": "upfront" };
  const MOMENT = { "teaser-card": "whats-new", "what-moved": "whats-new", announcement: "feature-modal", "reminder-card": "upfront" };
  V1.kitOn = () => !!K();
  // The Sidebar promo isn't a touchpoint Spotlight plans (27 Nov), so it isn't offered anywhere.
  V1.kitSurfaces = () => (K() ? K().surfaces.filter((x) => x.id !== "promo") : []);
  V1.surfaceName = (id) => (V1.kitSurfaces().find((s) => s.id === id) || {}).name || "";
  V1.surfaceOf = (kId) => { const r = S.rules && S.rules[kId]; return r && r.surface !== undefined ? r.surface : DEF[kId] || ""; };

  // What a launch gives a surface: its Design card's words and pictures, or its name and line until they're added.
  const launchOf = (id) => (id === "__req" ? { id: "__req", name: (S.req && S.req.name) || "Your launch" } : launchById(id) || { id, name: "Your feature" });
  /* A launch's words and pictures for one surface: that touchpoint's own (New launch › Design › Touchpoint) where it
     has them, else the shared ones, else the launch's name and line. What's new's Upfront card and its panel share one
     set (the card is the panel's newest update, closed); the Feature modal has its own. */
  const TPK = { "whats-new": "wn", upfront: "wn", "feature-modal": "modal" };
  V1.kitTpKey = (sid) => TPK[sid] || "";
  const dataOf = (l, extra = {}, sid = "") => {
    const c = copyOf(l), p = S.pics[l.id] || {}, k = TPK[sid], t = (k && c.tp && c.tp[k]) || {};
    const wide = k === "modal" ? p["modal-art"] || p.wide : k === "wn" ? p["wn-wide"] || p.wide : p.wide;
    const card = k === "wn" ? p["wn-card"] || wide : p.square; // the product has 16:9 only; 1:1 is social
    return { name: c.name, title: extra.title || (t.title || "").trim() || c.head || c.name, line: (t.line || "").trim() || c.desc || c.line, action: (t.action || "").trim() || c.button, image: wide || "", card: card || "", when: extra.when };
  };
  /* How a surface sits in its place (27 Nov):
     - "contain": the whole component, scaled down to fit its box and centred, never cropped. Small places use it.
     - "width": as wide as its column, as tall as it is (New launch's Design preview, the popup).
     Outside a link, a preview opens the popup: the component at its own size, over an overlay. */
  V1.kitHost = (sid, l, extra = {}, o = {}) => {
    const s = V1.kitSurfaces().find((x) => x.id === sid);
    if (!s || !l) return "";
    const fit = o.fit || "contain";
    return `<div class="ek-fit ${fit}" data-w="${s.w}" data-fit="${fit}" data-ek="${sid}" data-l="${esc(l.id)}" data-x="${esc(JSON.stringify(extra))}"><div class="ek-frame" style="width:${s.w}px"><div class="ek-host" data-ek="${sid}" data-l="${esc(l.id)}" data-x="${esc(JSON.stringify(extra))}"></div></div></div>`;
  };
  // A card: the component whole, its name and what it is, and View to see it clearly.
  V1.kitCard = (sid, l, extra = {}) => {
    const s = V1.kitSurfaces().find((x) => x.id === sid);
    if (!s || !l) return "";
    return `<button class="ek-card" data-act="v1KitOpen" data-ek="${sid}" data-l="${esc(l.id)}" data-x="${esc(JSON.stringify(extra))}" aria-label="View ${esc(s.name)}">
      <span class="ek-cv">${V1.kitHost(sid, l, extra, { fit: "contain" })}</span>
      <span class="ek-cf"><span class="ek-ci">${icon("home", 14)}</span><span class="grow"><b>${esc(s.name)}</b><span class="faint">${esc(s.say)}</span></span><span class="ek-cb">${icon("eye", 14)} View</span></span></button>`;
  };
  ACT.v1KitOpen = (el) => { let x = {}; try { x = JSON.parse(el.dataset.x || "{}"); } catch (e) { /* none */ } S.modal = { kind: "v1KitView", sid: el.dataset.ek, l: el.dataset.l, x }; setTimeout(mountAll, 0); setTimeout(mountAll, 120); };
  /* The popup shows the component where it lives (27 Nov): on the home, in its place, at the home's scale. The What's
     new panel opens under the inbox, the Upfront card waits bottom right, the Feature modal sits over a dimmed home,
     and the Sidebar promo takes the sidebar's foot. */
  MODALS.v1KitView = (m) => {
    const s = V1.kitSurfaces().find((x) => x.id === m.sid), l = launchOf(m.l);
    if (!s || !l) return "";
    const home = window.pvHome ? window.pvHome(l) : "";
    return `<div class="modal ek-modal" role="dialog" aria-modal="true" aria-label="${esc(s.name)}" style="width:min(1100px,100%)">
      <div class="modal-head"><div><b>${esc(s.name)}</b><span>${esc(s.say)}. Drawn by the home's own code.</span></div><button class="btn sm" data-act="closeModal">Close</button></div>
      <div class="modal-body ek-mb"><div class="pv-fit home ekh ekh-${m.sid}" data-w="1180" data-h="700"><div class="pv-frame" style="width:1180px;height:700px">${home}${m.sid === "feature-modal" ? `<i class="ekh-scrim" aria-hidden="true"></i>` : ""}<div class="ekh-slot">${V1.kitHost(m.sid, l, m.x || {}, { fit: "none" })}</div></div></div>
        <p class="faint ekh-cap">${icon("home", 12)} On the home · ${esc(s.say)}</p></div></div>`;
  };

  // The home's own panel listens for Esc inside the preview; the popup hears it first, so Esc always closes it.
  window.addEventListener("keydown", (e) => { if (e.key === "Escape" && S.modal && S.modal.kind === "v1KitView") { e.stopImmediatePropagation(); S.modal = null; render(); } }, true);
  const dark = () => { const t = document.documentElement.dataset.theme; return t === "dark" || (t !== "light" && matchMedia("(prefers-color-scheme: dark)").matches); };
  // The Feature modal is held in light on the home, as the real one is; the rest follow the scheme.
  const modeFor = (sid) => (sid === "feature-modal" ? "light" : dark() ? "dark" : "light");
  const fitOne = (host) => {
    const box = host.closest(".ek-fit"), fr = host.closest(".ek-frame"); if (!box || !fr) return;
    const w = +box.dataset.w, bw = box.clientWidth, hh = host.offsetHeight;
    if (box.dataset.fit === "none") { fr.style.transform = "none"; box.style.width = `${w}px`; box.style.height = `${hh}px`; return; }
    if (box.dataset.fit === "contain") {
      const bh = box.clientHeight || hh, sc = Math.min(1, bw / w, hh ? bh / hh : 1);
      fr.style.transform = `scale(${sc})`;
      fr.style.marginLeft = `${Math.max(0, (bw - w * sc) / 2)}px`;
      fr.style.marginTop = `${Math.max(0, (bh - hh * sc) / 2)}px`;
      return;
    }
    const sc = Math.min(1, bw / w);
    fr.style.transform = `scale(${sc})`;
    fr.style.marginLeft = sc < 1 ? "0" : `${(bw - w) / 2}px`;
    box.style.height = `${Math.ceil(hh * sc)}px`;
  };
  const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver((es) => es.forEach((e) => fitOne(e.target))) : null;
  function mountAll() {
    const kit = K(); if (!kit) return;
    document.querySelectorAll(".ek-host").forEach((host) => {
      const l = launchOf(host.dataset.l); if (!l) return;
      let extra = {}; try { extra = JSON.parse(host.dataset.x || "{}"); } catch (e) { /* none */ }
      try { kit.mount(host, host.dataset.ek, dataOf(l, extra, host.dataset.ek), { mode: host.closest(".ekh") ? "light" : modeFor(host.dataset.ek) }); } catch (e) { console.warn("kit", e); }
      if (ro && !host.dataset.obs) { ro.observe(host); host.dataset.obs = "1"; }
      requestAnimationFrame(() => fitOne(host));
      const box = host.closest(".ek-fit");
      if (box && !box.closest("a, .ek-card, .ek-modal") && !box.dataset.act) { box.dataset.act = "v1KitOpen"; box.setAttribute("role", "button"); box.setAttribute("tabindex", "0"); box.setAttribute("aria-label", `View ${V1.surfaceName(host.dataset.ek)}`); }
    });
  }
  AFTER.push(() => mountAll());
  addEventListener("resize", () => document.querySelectorAll(".ek-host").forEach(fitOne));
  // Typing in the Design card redraws its previews straight away, without redrawing the page.
  document.addEventListener("input", (e) => { if (e.target.closest && e.target.closest("#n3a-design")) requestAnimationFrame(mountAll); });

  /* Previews that show on the home use the home's code. */
  const pf = window.pvFrame;
  if (pf) window.pvFrame = (l, tp) => (K() && MOMENT[tp.id] ? V1.kitHost(MOMENT[tp.id], l, tp.id === "what-moved" ? { title: `What moved: ${copyOf(l).name}` } : {}) : pf(l, tp));
  // Every other preview of a touchpoint (a launch's Plan › Previews, its drawer, Words, New launch's plan) goes
  // through KIT.preview: one that shows on the home is drawn by its surface.
  if (typeof KIT !== "undefined" && KIT.preview) { const kp = KIT.preview; KIT.preview = (l, k) => { const sid = K() && k && V1.surfaceOf(k.id); return sid ? V1.kitHost(sid, l) : kp(l, k); }; }
  const prevTab = TABS.preview;
  if (prevTab) TABS.preview = (l, r) => {
    const out = prevTab(l, r);
    if (!K() || typeof out !== "string") return out;
    const k = r.sub && r.sub.startsWith("k-") ? kitFor(l).find((x) => `k-${x.id}` === r.sub) : null;
    const sid = k ? V1.surfaceOf(k.id) : MOMENT[r.sub || ""] || "";
    if (!sid) return out;
    const a = out.lastIndexOf('<div class="pv-fit '), b = out.lastIndexOf("</section>");
    if (a < 0 || b < a) return out;
    const host = `<p class="ek-cap faint">${icon("home", 12)} ${esc(V1.surfaceName(sid))}, drawn by the home's own code</p>${V1.kitHost(sid, l, r.sub === "what-moved" ? { title: `What moved: ${copyOf(l).name}` } : {}, { fit: "width" })}`;
    return out.slice(0, a) + host + out.slice(out.lastIndexOf("</div></div>", b) + 12);
  };

  /* New launch › Design (27 Nov, second pass). Two optional sections that open in place, everything inside shown
     together:
     - Product: What's new (its Upfront card and its panel) and the Feature modal, each with its words, a 16:9
       picture and its live preview drawn by the home's own code. What's new's words are the launch's shared words,
       which other touchpoints start from; the modal's empty fields use them, and say so.
     - Social media: the post's words, and 1:1 and 16:9 pictures. */
  S.kitDes ||= {}; S.kitDes.open ||= { product: false, social: false }; S.kitDes.wn ||= "upfront";
  ACT.n3DesView = (el) => { S.kitDes[el.dataset.k] = el.dataset.v; };
  ACT.n3DesOpen = (el) => { const k = el.dataset.k; S.kitDes.open[k] = !S.kitDes.open[k]; };
  IN.n3TpCopy = (el) => { const c = (S.copy.__req ||= {}), t = ((c.tp ||= {})[el.dataset.tp] ||= {}); t[el.dataset.k] = el.value; return false; };
  const des = V1.n3Design;
  if (des) V1.n3Design = (c) => {
    if (!K()) return des(c);
    const st = S.kitDes, pics = S.pics.__req || {}, tm = (c.tp && c.tp.modal) || {}, l = launchOf("__req");
    const field = (k, label, ph, max, area, tp) => { const v = tp ? (tp === "modal" ? tm : {})[k] || "" : c[k] || "", inst = tp ? `data-in="n3TpCopy" data-tp="${tp}" data-k="${k}"` : `data-in="v1Copy" data-l="__req" data-k="${k}"`;
      return `<label class="n3d-f"><span class="n3d-fl">${label}${max ? `<i class="tnum">${v.length}/${max}</i>` : ""}</span><span class="nl-namef ev-in ${area ? "ev-ta" : ""}">${area ? `<textarea class="nl-namei" rows="2" ${inst} maxlength="${max}" placeholder="${esc(ph)}" aria-label="${esc(label)}">${esc(v)}</textarea>` : `<input class="nl-namei" ${inst} maxlength="${max}" value="${esc(v)}" placeholder="${esc(ph)}" aria-label="${esc(label)}">`}</span></label>`; };
    const pic = (k, ratio, say, fall) => { const u = pics[k], f = !u && fall ? pics[fall] : "";
      return `<label class="n3d-pic r${ratio.replace(":", "x")} ${u ? "has" : f ? "uses" : ""}">${u ? `<img src="${u}" alt="">` : f ? `<img src="${f}" alt=""><span class="n3d-use">Uses What's new's picture</span>` : `<span class="n3d-pe">${icon("upload", 16)}<b>${ratio}</b><span>${say}</span></span>`}<input type="file" accept="image/*" data-in="v1Pic" data-l="__req" data-k="${k}" aria-label="${esc(say)}, ${ratio}"></label>`; };
    const same = (k, ph) => ((c[k] || "").trim() ? `Same as What's new: ${c[k].trim()}` : ph);
    const preview = (sid, seg) => `<div class="ek-pv"><div class="ek-pvh"><span class="n3d-fl">Preview</span>${seg || ""}</div><div class="ek-stage">${V1.kitHost(sid, l, {}, { fit: "width" })}</div></div>`;
    const wnOn = st.wn === "whats-new" ? "whats-new" : "upfront";
    const wnSeg = `<span class="seg ek-seg" role="group" aria-label="Which view">${[["upfront", "Upfront card"], ["whats-new", "What's new panel"]].map(([v, n]) => `<button data-act="n3DesView" data-k="wn" data-v="${v}" aria-pressed="${v === wnOn}">${n}</button>`).join("")}</span>`;
    const filled = (ks) => ks.filter(Boolean).length;
    const nProduct = filled([c.head, c.desc, c.button, pics.wide, tm.title, tm.line, tm.action, pics["modal-art"]]), nSocial = filled([c.social, pics.square, pics["social-wide"]]);
    const sec = (k, ic, name, say, n, body) => `<div class="n3d-acc ${st.open[k] ? "open" : ""}">
        <button class="n3d-ah" data-act="n3DesOpen" data-k="${k}" aria-expanded="${!!st.open[k]}"><span class="n3d-ai">${icon(ic, 16)}</span><span class="grow"><b>${name}</b><span class="faint">${say}</span></span>${n ? `<span class="n3d-an tnum">${n} added</span>` : `<span class="n3-opt-l">Optional</span>`}${icon("chevD", 16)}</button>
        ${st.open[k] ? `<div class="n3d-ab">${body}</div>` : ""}</div>`;
    const product = `<div class="n3d-tp"><div class="n3d-tph"><b>What's new</b><span class="faint">The Upfront card on the home, and the newest update in the What's new panel</span></div>
        <div class="n3d-fs">${field("head", "Title", "e.g. Build apps together", 60)}${field("desc", "Description", "What it does for people, in a line or two", 300, true)}${field("button", "CTA copy", "e.g. Try it", 20)}
          <div class="n3d-ps"><span class="n3d-fl">Picture</span><div class="n3d-pr one">${pic("wide", "16:9", "The card's and the panel's picture")}</div></div></div>${preview(wnOn, wnSeg)}</div>
      <div class="n3d-tp"><div class="n3d-tph"><b>Feature modal</b><span class="faint">The big card that opens over the home on launch day</span></div>
        <div class="n3d-fs">${field("title", "Heading", same("head", "e.g. Build apps together"), 60, false, "modal")}${field("line", "Subheading", same("desc", "What it does for people, in a sentence or two"), 200, true, "modal")}${field("action", "CTA copy", same("button", "e.g. Try it"), 20, false, "modal")}
          <div class="n3d-ps"><span class="n3d-fl">Picture</span><div class="n3d-pr one">${pic("modal-art", "16:9", "The modal's art, across its top", "wide")}</div></div></div>${preview("feature-modal")}</div>`;
    const social = `<div class="n3d-fs">${field("social", "Post", "What the post says, e.g. Build apps together, with your whole team. Try it today.", 280, true)}
        <div class="n3d-ps"><span class="n3d-fl">Pictures</span><div class="n3d-pr">${pic("social-wide", "16:9", "Link previews, X and LinkedIn")}${pic("square", "1:1", "Instagram and feed posts")}</div></div></div>`;
    return `<section class="nl-card n3d n3d2" id="n3a-design"><header class="n3d-h"><span class="grow"><span class="n3d-t"><h2>Design</h2><span class="n3-opt-l">Optional</span></span><span class="faint">The words and pictures people see, in the product and on social media. Add them now or later.</span></span></header>
      ${sec("product", "home", "Product", "What's new and the Feature modal · 16:9", nProduct, product)}
      ${sec("social", "globe", "Social media", "The post · 1:1 and 16:9", nSocial, social)}</section>`;
  };

  /* The playbook: a touchpoint's drawer says how it shows, and an admin picks it. */
  IN.v1TpSurface = (el) => { if (S.ruleEdit) S.ruleEdit.d.surface = el.value; return true; };
  const save = ACT.v1RuleSave;
  if (save) ACT.v1RuleSave = (el) => {
    const e = S.ruleEdit; const id = e && !e.isNew ? e.id : null, want = e && e.d.surface;
    const res = save(el);
    if (id && want !== undefined && want !== V1.surfaceOf(id)) {
      S.rules[id] = { ...(S.rules[id] || {}), surface: want };
      if (!S.ruleEdit) toast(`Shows as ${V1.surfaceName(want) || "its drawn preview"}`);
    }
    return res;
  };
})();
