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
  const DEF = { "teaser-card": "whats-new", announcement: "feature-modal", reminder: "upfront", "special-offer": "promo", upsell: "promo", "cross-sell": "upfront" };
  const MOMENT = { "teaser-card": "whats-new", "what-moved": "whats-new", announcement: "feature-modal", "reminder-card": "upfront" };
  V1.kitOn = () => !!K();
  V1.kitSurfaces = () => (K() ? K().surfaces : []);
  V1.surfaceName = (id) => (V1.kitSurfaces().find((s) => s.id === id) || {}).name || "";
  V1.surfaceOf = (kId) => { const r = S.rules && S.rules[kId]; return r && r.surface !== undefined ? r.surface : DEF[kId] || ""; };

  // What a launch gives a surface: its Design card's words and pictures, or its name and line until they're added.
  const launchOf = (id) => (id === "__req" ? { id: "__req", name: (S.req && S.req.name) || "Your launch" } : launchById(id) || { id, name: "Your feature" });
  const dataOf = (l, extra = {}) => {
    const c = copyOf(l), p = S.pics[l.id] || {};
    return { name: c.name, title: extra.title || c.head || c.name, line: c.desc || c.line, action: c.button, image: p.wide || "", card: p.square || "", when: extra.when };
  };
  // A box for a surface, scaled to its column like the drawn previews, and drawn by the home's code once on the page.
  V1.kitHost = (sid, l, extra = {}) => {
    const s = V1.kitSurfaces().find((x) => x.id === sid);
    if (!s || !l) return "";
    return `<div class="ek-fit" data-w="${s.w}"><div class="ek-frame" style="width:${s.w}px"><div class="ek-host" data-ek="${sid}" data-l="${esc(l.id)}" data-x="${esc(JSON.stringify(extra))}"></div></div></div>`;
  };
  const dark = () => { const t = document.documentElement.dataset.theme; return t === "dark" || (t !== "light" && matchMedia("(prefers-color-scheme: dark)").matches); };
  // The Feature modal is held in light on the home, as the real one is; the rest follow the scheme.
  const modeFor = (sid) => (sid === "feature-modal" ? "light" : dark() ? "dark" : "light");
  const fitOne = (host) => {
    const box = host.closest(".ek-fit"), fr = host.closest(".ek-frame"); if (!box || !fr) return;
    const w = +box.dataset.w, s = Math.min(1, box.clientWidth / w);
    fr.style.transform = `scale(${s})`;
    fr.style.marginLeft = s < 1 ? "0" : `${(box.clientWidth - w) / 2}px`;
    box.style.height = `${Math.ceil(host.offsetHeight * s)}px`;
  };
  const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver((es) => es.forEach((e) => fitOne(e.target))) : null;
  function mountAll() {
    const kit = K(); if (!kit) return;
    document.querySelectorAll(".ek-host").forEach((host) => {
      const l = launchOf(host.dataset.l); if (!l) return;
      let extra = {}; try { extra = JSON.parse(host.dataset.x || "{}"); } catch (e) { /* none */ }
      try { kit.mount(host, host.dataset.ek, dataOf(l, extra), { mode: modeFor(host.dataset.ek) }); } catch (e) { console.warn("kit", e); }
      if (ro && !host.dataset.obs) { ro.observe(host); host.dataset.obs = "1"; }
      requestAnimationFrame(() => fitOne(host));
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
    const host = `<p class="ek-cap faint">${icon("home", 12)} ${esc(V1.surfaceName(sid))}, drawn by the home's own code</p>${V1.kitHost(sid, l, r.sub === "what-moved" ? { title: `What moved: ${copyOf(l).name}` } : {})}`;
    return out.slice(0, a) + host + out.slice(out.lastIndexOf("</div></div>", b) + 12);
  };

  /* New launch › Design: the pictures and words, previewed in each surface of the home. */
  S.kitPv ||= "whats-new";
  ACT.v1KitPv = (el) => { S.kitPv = el.dataset.v; };
  const des = V1.n3Design;
  if (des) V1.n3Design = (c) => {
    const out = des(c);
    if (!K()) return out;
    const ss = V1.kitSurfaces(), on = ss.find((s) => s.id === S.kitPv) || ss[0];
    const pv = `<div class="ek-pv"><div class="ek-pvh"><span class="n3d-fl">Preview</span><span class="seg ek-seg" role="group" aria-label="Where it shows">${ss.map((s) => `<button data-act="v1KitPv" data-v="${s.id}" aria-pressed="${s.id === on.id}">${esc(s.name)}</button>`).join("")}</span></div>
      <p class="faint ek-say">${esc(on.say)}. Drawn by the home's own code, with what you add here.</p>
      <div class="ek-stage">${V1.kitHost(on.id, launchOf("__req"))}</div></div>`;
    return out.replace(/<\/div><\/section>\s*$/, `</div>${pv}</section>`);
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
