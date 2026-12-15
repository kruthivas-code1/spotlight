/* ── Set the rules, redesigned (14 Dec) ──
   The playbook page is the doc again; this is where its lists live and change. It takes the flat list the rules always
   had and the two tracks' look: a size, then its stages down the side, and in each stage its touchpoints and team steps
   in the order they happen. A row's colour says external or internal, with the word beside it. The two things people
   change most, who makes it and when it's ready, change on the row and save at once, with an Undo; everything else is in
   the side panel the name opens. ⌘K › The playbook › Set the rules › List brings back the one before. Playground only.
   15 Dec: by default the stages are headings over their lists, on the page itself, not columns in a card ("heads");
   the card with the stages down the side is still there as "tracks". */
(() => {
  if (typeof isV1 !== "function") return;
  S.pbSetLook = ["list", "tracks"].includes(store.get("pbSetLook")) ? store.get("pbSetLook") : "heads";
  const SIZES = [["big", "Big launch"], ["feature", "Feature"], ["improvement", "Improvement"], ["festival", "Festival"]];
  const TEAMS = [POD, "Feature's pod", "Marketing", "Support", "Design", "Business and product"];
  const admin = () => (V1.role ? V1.role() === "admin" : true);
  const on = (r) => isV1() && S.pbSet && admin() && S.pbSetLook !== "list" && !(r && (r.sub === "rules" || r.sub === "limits"));
  const size = () => (SIZES.some(([k]) => k === S.pbLevel) ? S.pbLevel : "big");
  const bare = (t) => String(t || "").replace(/\.$/, "");
  const NEED = { Mobile: "When it's on mobile", "Paid plans only": "When only paid plans get it", Regional: "When it goes out in chosen regions" };

  /* A row's days, from the rule itself: a size has its own, a festival and the as-needed ones have one. */
  const draft = (id) => { ACT.v1RuleEdit({ dataset: { i: id } }); return S.ruleEdit.d; };
  const daysKey = (d) => (Array.isArray(d.before) ? (size() === "festival" ? "fest" : { big: 0, feature: 1, improvement: 2 }[size()]) : "one");
  const getDays = (d) => { const k = daysKey(d); return k === "one" ? d.before : k === "fest" ? d.fest : d.before[k]; };
  const setDays = (d, v) => { const k = daysKey(d); if (k === "one") d.before = v; else if (k === "fest") d.fest = v; else d.before[k] = v; };

  const row = (k, o = {}) => {
    const t = V1.trackOf(k), c = V1.cat(k), it = V1.pbItem(k.id) || k, after = k.before < 0 || it.after, b = Math.abs(k.before || 0);
    const when = t === "int" ? it.people || "" : `${V1.outWords(k, c.out)} · ${(V1.WHERE[c.where] || {}).name || ""}`;
    const edited = V1.isCustomTp(k.id) ? "Yours" : S.rules && S.rules[k.id] ? "Edited" : "";
    return `<div class="rs-i ${t}"><a class="rs-n" href="#/playbook/${k.id}"><span class="pc-ic">${icon(it.ic || (V1.WHERE[c.where] || V1.WHERE.home).icon, 16)}</span>
        <span class="pc-tx"><b>${esc(k.name)}${edited ? `<span class="chip rs-ed">${edited}</span>` : ""}</b><span>${esc(o.need || when)}</span></span></a>
      <span class="rs-tk">${V1.trackTag(t)}</span>
      <label class="v1-role rs-o"><select data-in="v1PbOwner" data-i="${k.id}" aria-label="${esc(`${k.name}: made by`)}">${(TEAMS.includes(k.owner) ? TEAMS : [k.owner, ...TEAMS]).map((x) => `<option ${x === k.owner ? "selected" : ""}>${esc(x)}</option>`).join("")}</select>${icon("chevD", 14)}</label>
      <label class="rs-d"><input class="input tnum" type="number" inputmode="numeric" min="0" max="60" value="${b}" data-rs-day="${k.id}" aria-label="${esc(`${k.name}: days ${after ? "after" : "before"} launch`)}"><span>${b === 0 ? "launch day" : `${b === 1 ? "day" : "days"} ${after ? "after" : "before"}`}</span></label>
      <a class="rs-go" href="#/playbook/${k.id}" aria-label="${esc(`Edit ${k.name}`)}">${icon("chevR", 16)}<span class="tip" role="tooltip">Edit</span></a></div>`;
  };

  /* Each stage a heading with its line under it, then its rows; one quiet line of column names above them all. */
  const empty = (tr) => (tr === "int" ? "No team step here" : tr === "ext" ? "Users see nothing yet" : "Nothing here yet");
  const heads = (stages, tr, outOf) => `<div class="rs-flat" aria-label="Stage by stage">
      <div class="rs-cols" aria-hidden="true"><span>What happens</span><span>Track</span><span>Made by</span><span>Ready by</span><span></span></div>
      ${stages.map((s) => `<section class="rs-st"><div class="rs-sh"><h2>${esc(s.name)}</h2><span>${esc(bare(s.c.note))}</span></div>
        <div class="rs-l">${s.ks.map((k) => row(k)).join("") || `<p class="rs-none">${empty(tr)}</p>`}</div>
        <button class="rs-add" data-act="v1TpNew" data-out="${outOf(s.c)}">${icon("plus", 14)} Add to ${esc(s.name)}</button></section>`).join("")}
    </div>`;

  const page = (r) => {
    const lv = size(), tr = S.pcTrack, show = (k) => tr === "both" || V1.trackOf(k) === tr;
    if (!r.sub && S.ruleEdit && !S.ruleEdit.isNew) S.ruleEdit = null; // a draft nobody is looking at is let go
    const ks = V1.pbLevelItems(lv).filter((k) => !k.optional), n = { ext: ks.filter((k) => !V1.isInt(k)).length }; n.int = ks.length - n.ext;
    const seg = (act, cur, opts, label) => `<div class="seg" role="group" aria-label="${label}">${opts.map(([v, w]) => `<button data-act="${act}" data-v="${v}" aria-pressed="${cur === v}">${w}</button>`).join("")}</div>`;
    const num = (t) => `<span class="pc-n tnum">${n[t]}</span>`;
    const stages = V1.phases(lv).map(([id, name, c]) => ({ id, name, c, ks: ks.filter((k) => V1.cat(k).phase === id && show(k)).sort((a, b) => (b.before || 0) - (a.before || 0)) }));
    const extra = lv === "festival" ? [] : V1.pbLevelAll(lv).filter((k) => !ks.some((x) => x.id === k.id) && show(k));
    const needOf = (k) => { const it = V1.pbItem(k.id) || k; return it.need ? `When ${it.need.charAt(0).toLowerCase()}${it.need.slice(1)}` : NEED[k.why] || "Added by hand"; };
    const p = V1.prioOfLevel ? V1.prioOfLevel(lv) : "P1";
    const outOf = (c) => (c.day == null ? (lv === "festival" ? -14 : -21) : c.day);
    return `<div class="page v1p pc-page rs-page">
      <div class="lx-top pc-top">${V1.head({ title: "Set the rules", meta: "The plan every new launch starts from. Changes save as you make them, for everyone.",
        action: `<button class="btn sm" data-act="v1PbPop" data-k="rules">${icon("calendar", 14)} Launch day rules</button><button class="btn sm" data-act="v1PbPop" data-k="limits">${icon("inbox", 14)} Message limits</button><button class="btn sm primary" data-act="pbSetDone">Done</button>` })}
        <div class="pc-bar">${seg("v1Pb5Lv", lv, SIZES, "Launch size")}${seg("pcTrack", tr, [["both", "Both"], ["ext", `<i class="pc-dot ext"></i>External${num("ext")}`], ["int", `<i class="pc-dot int"></i>Internal${num("int")}`]], "Track")}</div></div>
      <div class="rs-meta"><span class="rs-p">Priority on a shared day</span><span class="seg" role="group" aria-label="Priority">${["P0", "P1", "P2"].map((x) => `<button data-act="v1PbPrio" data-p="${x}" aria-pressed="${p === x}">${x}</button>`).join("")}</span><span class="grow"></span><button class="btn sm ghost" data-act="v1CpEdit" data-id="${stages[0] ? stages[0].id : ""}">Edit stages</button></div>
      ${S.pbSetLook === "heads" ? heads(stages, tr, outOf) : `<section class="card rs-card" aria-label="${esc(SIZES.find(([k]) => k === lv)[1])}, stage by stage">
        <div class="rs-h" aria-hidden="true"><span>Stage</span><div class="rs-i"><span>What happens</span><span>Track</span><span>Made by</span><span>Ready by</span><span></span></div></div>
        ${stages.map((s) => `<div class="rs-s"><div class="pc-s"><h2>${esc(s.name)}</h2><span>${esc(bare(s.c.note))}</span></div><div class="rs-l">${s.ks.map((k) => row(k)).join("") || `<p class="rs-none">${tr === "int" ? "No team step here" : tr === "ext" ? "Users see nothing yet" : "Nothing here yet"}</p>`}
          <button class="rs-add" data-act="v1TpNew" data-out="${outOf(s.c)}">${icon("plus", 14)} Add to ${esc(s.name)}</button></div></div>`).join("")}
      </section>`}
      ${extra.length ? `<section class="pc-sec"><h2>Only when it's needed</h2><p>Not in every plan. These join when the launch calls for them.</p><div class="${S.pbSetLook === "heads" ? "rs-flat" : "card rs-card"} rs-x">${extra.map((k) => row(k, { need: needOf(k) })).join("")}</div></section>` : ""}
      ${r.sub && V1.pbDrawer ? V1.pbDrawer(r.sub) : ""}
    </div>`;
  };
  const prev = SCREENS.playbook;
  SCREENS.playbook = (r) => (on(r) ? page(r) : prev(r));

  /* Saving from a row: the same save the side panel uses, with what it was kept for Undo. */
  const keep = (id) => JSON.stringify({ id, rule: (S.rules || {})[id] || null, custom: (S.customTps || []).find((x) => x.id === id) || null, log: S.pbLog.length });
  const save = (id, change) => {
    if (!admin()) return false;
    const was = keep(id), d = draft(id); change(d); ACT.v1RuleSave();
    if (S.pbLog.length > JSON.parse(was).log || V1.isCustomTp(id)) { S.rsUndo = was; const n = LAUNCHES.filter((l) => !l.example && kitFor(l).some((k) => k.id === id)).length; toast(`${(V1.pbItem(id) || {}).name || "Rule"} saved${n ? ` · ${plural(n, "launch", "launches")} updated` : ""}`, { act: "v1PbUndo", label: "Undo" }); }
    if (/^#\/playbook\/./.test(location.hash)) location.hash = "#/playbook"; // a saved custom one would open its panel
    return true;
  };
  ACT.v1PbUndo = () => {
    if (!S.rsUndo || !admin()) return; const u = JSON.parse(S.rsUndo); S.rsUndo = null;
    if (u.custom) Object.assign(S.customTps.find((x) => x.id === u.id) || {}, u.custom); else if (u.rule) S.rules[u.id] = u.rule; else delete S.rules[u.id];
    S.pbLog.length = u.log; V1.applyRules(); toast("Put back as it was");
  };
  IN.v1PbOwner = (el) => save(el.dataset.i, (d) => { d.owner = el.value; });
  // A day saves when you leave the field or press Enter, not on every digit.
  document.addEventListener("change", (e) => {
    const el = e.target; if (!el.dataset || !el.dataset.rsDay || !admin()) return;
    const id = el.dataset.rsDay, d = draft(id), was = getDays(d), it = V1.pbItem(id) || {}, after = was < 0 || it.after;
    const n = Math.max(0, Math.min(60, Math.round(Number(el.value)))), v = after ? -n : n;
    S.ruleEdit = null;
    if (el.value === "" || Number.isNaN(n) || v === was) { el.value = Math.abs(was); return; }
    if (!V1.isInt({ id }) && d.out <= 0 && n < -d.out) { el.value = Math.abs(was); toast(`It goes out ${plural(-d.out, "day")} before launch, so it has to be ready by then`); render(); return; }
    save(id, (x) => setDays(x, v)); render();
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.dataset && e.target.dataset.rsDay) e.target.blur(); });
})();
