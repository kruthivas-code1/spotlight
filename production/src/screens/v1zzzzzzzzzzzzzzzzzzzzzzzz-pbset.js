/* ── Set the rules, redesigned (14 Dec) ──
   The playbook page is the doc again; this is where its lists live and change. It takes the flat list the rules always
   had and the two tracks' look: a size, then its stages down the side, and in each stage its touchpoints and team steps
   in the order they happen. A row's colour says external or internal, with the word beside it. The two things people
   change most, who makes it and when it's ready, change on the row and save at once, with an Undo; everything else is in
   the side panel the name opens. ⌘K › The playbook › Set the rules › List brings back the one before. Playground only.
   15 Dec: by default the stages are headings over their lists, on the page itself, not columns in a card ("heads");
   the card with the stages down the side is still there as "tracks".
   15 Dec, later: a row only reads. Who makes it and when it's ready are plain words; the row opens the side panel, where
   an admin changes them (only admins reach this page). The size is the one switch left: the track filter became the two
   counts, and the priority moved into Launch day rules, beside the other rules about a shared day. */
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

  const ready = (k) => { const it = V1.pbItem(k.id) || k, after = k.before < 0 || it.after, b = Math.abs(k.before || 0);
    return b === 0 ? "Launch day" : `${b} ${b === 1 ? "day" : "days"} ${after ? "after" : "before"}`; };
  const row = (k, o = {}) => {
    const t = V1.trackOf(k), c = V1.cat(k), it = V1.pbItem(k.id) || k;
    const when = t === "int" ? it.people || "" : `${V1.outWords(k, c.out)} · ${(V1.WHERE[c.where] || {}).name || ""}`;
    const edited = V1.isCustomTp(k.id) ? "Yours" : S.rules && S.rules[k.id] ? "Edited" : "";
    return `<a class="rs-i ${t}" href="#/playbook/${k.id}" aria-label="${esc(`${k.name}: made by ${k.owner}, ready ${ready(k).toLowerCase()}. Edit`)}"><span class="rs-n"><span class="pc-ic">${icon(it.ic || (V1.WHERE[c.where] || V1.WHERE.home).icon, 16)}</span>
        <span class="pc-tx"><b>${esc(k.name)}${edited ? `<span class="chip rs-ed">${edited}</span>` : ""}</b><span>${esc(o.need || when)}</span></span></span>
      <span class="rs-tk">${V1.trackTag(t)}</span><span class="rs-o">${esc(k.owner)}</span><span class="rs-d tnum">${ready(k)}</span><span class="rs-go">${icon("chevR", 16)}</span></a>`;
  };

  /* Filters on the column names (15 Dec): Track and Made by. External is on when the page opens, since users' side is
     what people check first. What's on is said twice: the column name turns into its value, and a line above the list
     says how many of how many show, with each filter as a chip that clears it. Stages with nothing left step aside. */
  S.rsF ||= { tr: "ext", team: "" };
  const TRN = { ext: "External", int: "Internal" };
  const fOn = () => S.pbSetLook === "heads";
  const pass = (k, f = S.rsF) => (!f.tr || V1.trackOf(k) === f.tr) && (!f.team || k.owner === f.team);
  IN.rsF = (el) => { S.rsF = { ...S.rsF, [el.dataset.k]: el.value }; return true; };
  ACT.rsFx = (el) => { const k = el.dataset.k; S.rsF = k === "all" ? { tr: "", team: "" } : { ...S.rsF, [k]: "" }; };
  const fSel = (k, name, opts) => { const v = S.rsF[k], on = !!v, cur = on ? (opts.find(([x]) => x === v) || [, v])[1] : name;
    return `<label class="rs-f ${on ? "on" : ""}"><span>${esc(on ? cur.replace(/ \(\d+\)$/, "") : name)}</span>${icon("chevD", 14)}<select data-in="rsF" data-k="${k}" aria-label="Filter by ${name.toLowerCase()}">${[["", k === "tr" ? "All tracks" : "All teams"], ...opts].map(([x, w]) => `<option value="${esc(x)}" ${x === v ? "selected" : ""}>${esc(w)}</option>`).join("")}</select></label>`; };
  const filters = (all) => {
    const nTr = (t) => all.filter((k) => pass(k, { ...S.rsF, tr: t })).length, nTeam = (t) => all.filter((k) => pass(k, { ...S.rsF, team: t })).length;
    const teams = [...new Set(all.map((k) => k.owner))].sort((a, b) => TEAMS.indexOf(a) - TEAMS.indexOf(b));
    if (S.rsF.team && !teams.includes(S.rsF.team)) teams.push(S.rsF.team);
    return { tr: fSel("tr", "Track", ["ext", "int"].map((t) => [t, `${TRN[t]} (${nTr(t)})`])), team: fSel("team", "Made by", teams.map((t) => [t, `${t} (${nTeam(t)})`])) };
  };
  const status = (all) => {
    const shown = all.filter((k) => pass(k)).length, chips = [["tr", TRN[S.rsF.tr]], ["team", S.rsF.team]].filter(([, v]) => v);
    if (!chips.length) return `<span class="rs-cnt tnum">All ${all.length} in this plan</span>`;
    return `<span class="rs-cnt tnum" role="status">Showing ${shown} of ${all.length}</span>${chips.map(([k, v]) => `<button class="rs-chip" data-act="rsFx" data-k="${k}" aria-label="${esc(`Remove filter: ${v}`)}">${k === "tr" ? `<i class="pc-dot ${S.rsF.tr}"></i>` : ""}${esc(v)}${icon("x", 12)}</button>`).join("")}${chips.length > 1 ? `<button class="rs-clr" data-act="rsFx" data-k="all">Clear all</button>` : ""}`;
  };

  /* Each stage a heading with its line under it, then its rows; one quiet line of column names above them all. */
  // 15 Dec: an empty stage still shows, so the page reads the same for every size; its line says why it's empty.
  const empty = (tr, s) => {
    const sz = (SIZES.find(([k]) => k === size()) || [, "launch"])[1], tk = S.rsF.tr ? `${TRN[S.rsF.tr].toLowerCase()} ` : "";
    if (fOn() && (S.rsF.tr || S.rsF.team)) return `No ${tk}touchpoints in ${s.name}${S.rsF.team ? ` made by ${S.rsF.team}` : ""}${s.all ? ` · ${s.all} hidden by the filter` : ""}`;
    return `Nothing in ${s.name} for ${/^[AEIOU]/.test(sz) ? "an" : "a"} ${sz} yet`;
  };
  const heads = (stages, tr, outOf, extra, needOf) => `<div class="rs-flat" aria-label="Stage by stage">
      ${stages.map((s) => `<section class="rs-st"><div class="rs-sh"><h2>${esc(s.name)}</h2><span>${esc(bare(s.c.note))}</span></div>
        <div class="rs-l">${s.ks.map((k) => row(k)).join("") || `<p class="rs-none">${esc(empty(tr, s))}</p>`}</div>
        <button class="rs-add" data-act="v1TpNew" data-out="${outOf(s.c)}" data-st="${esc(s.id)}">${icon("plus", 14)} Add touchpoint</button></section>`).join("")}
      ${!stages.some((s) => s.ks.length) && !extra.length ? `<div class="rs-empty"><b>Nothing matches these filters</b><span>No ${S.rsF.tr ? `${TRN[S.rsF.tr].toLowerCase()} ` : ""}steps${S.rsF.team ? ` made by ${esc(S.rsF.team)}` : ""} in this size.</span><button class="btn sm" data-act="rsFx" data-k="all">Clear filters</button></div>` : ""}
      ${extra.length ? `<section class="rs-st"><div class="rs-sh"><h2>Only when it's needed</h2><span>Not in every plan. These join when the launch calls for them.</span></div>
        <div class="rs-l">${extra.map((k) => row(k, { need: needOf(k) })).join("")}</div></section>` : ""}${V1.removedSection ? V1.removedSection() : ""}
    </div>`;

  const page = (r) => {
    const lv = size(), tr = fOn() ? "both" : S.pcTrack, show = (k) => (fOn() ? pass(k) : tr === "both" || V1.trackOf(k) === tr);
    if (!r.sub && S.ruleEdit && !S.ruleEdit.isNew) S.ruleEdit = null; // a draft nobody is looking at is let go
    const ks = V1.pbLevelItems(lv).filter((k) => !k.optional), n = { ext: ks.filter((k) => !V1.isInt(k)).length }; n.int = ks.length - n.ext;
    const seg = (act, cur, opts, label) => `<div class="seg" role="group" aria-label="${label}">${opts.map(([v, w]) => `<button data-act="${act}" data-v="${v}" aria-pressed="${cur === v}">${w}</button>`).join("")}</div>`;
    const num = (t) => `<span class="pc-n tnum">${n[t]}</span>`;
    const stages = V1.phases(lv).map(([id, name, c]) => ({ id, name, c, all: ks.filter((k) => V1.cat(k).phase === id).length, ks: ks.filter((k) => V1.cat(k).phase === id && show(k)).sort((a, b) => (b.before || 0) - (a.before || 0)) }));
    const extra = lv === "festival" ? [] : V1.pbLevelAll(lv).filter((k) => !ks.some((x) => x.id === k.id) && show(k));
    const needOf = (k) => { const it = V1.pbItem(k.id) || k; return it.need ? `When ${it.need.charAt(0).toLowerCase()}${it.need.slice(1)}` : NEED[k.why] || "Added by hand"; };
    const p = V1.prioOfLevel ? V1.prioOfLevel(lv) : "P1";
    const allRows = [...ks, ...(lv === "festival" ? [] : V1.pbLevelAll(lv).filter((k) => !ks.some((x) => x.id === k.id)))], fl = fOn() ? filters(allRows) : null;
    const outOf = (c) => (c.day == null ? (lv === "festival" ? -14 : -21) : c.day);
    return `<div class="page v1p pc-page rs-page">
      <div class="lx-top pc-top">${V1.head({ title: "Set the rules", meta: "The plan every new launch starts from. Changes save as you make them, for everyone.",
        action: `<button class="btn sm" data-act="v1PbPop" data-k="rules">${icon("calendar", 14)} Launch day rules</button><button class="btn sm" data-act="v1PbPop" data-k="limits">${icon("inbox", 14)} Message limits</button><button class="btn sm primary" data-act="pbSetDone">Done</button>` })}
        ${S.pbSetLook === "heads" ? `<div class="pc-bar">${seg("v1Pb5Lv", lv, SIZES, "Launch size")}<span class="rs-fs">${status(allRows)}</span><span class="grow"></span><button class="btn sm ghost" data-act="v1CpEdit" data-id="${(V1.phases(lv)[0] || [""])[0]}">Edit stages</button></div>
        <div class="rs-cols"><span>What happens</span>${fl.tr}${fl.team}<span>Ready by</span><span></span></div></div>`
        : `<div class="pc-bar">${seg("v1Pb5Lv", lv, SIZES, "Launch size")}${seg("pcTrack", tr, [["both", "Both"], ["ext", `<i class="pc-dot ext"></i>External${num("ext")}`], ["int", `<i class="pc-dot int"></i>Internal${num("int")}`]], "Track")}</div></div>
      <div class="rs-meta"><span class="rs-p">Priority on a shared day</span><span class="seg" role="group" aria-label="Priority">${["P0", "P1", "P2"].map((x) => `<button data-act="v1PbPrio" data-p="${x}" aria-pressed="${p === x}">${x}</button>`).join("")}</span><span class="grow"></span><button class="btn sm ghost" data-act="v1CpEdit" data-id="${stages[0] ? stages[0].id : ""}">Edit stages</button></div>`}
      ${S.pbSetLook === "heads" ? heads(stages, tr, outOf, extra, needOf) : `<section class="card rs-card" aria-label="${esc(SIZES.find(([k]) => k === lv)[1])}, stage by stage">
        <div class="rs-h" aria-hidden="true"><span>Stage</span><div class="rs-i"><span>What happens</span><span>Track</span><span>Made by</span><span>Ready by</span><span></span></div></div>
        ${stages.map((s) => `<div class="rs-s"><div class="pc-s"><h2>${esc(s.name)}</h2><span>${esc(bare(s.c.note))}</span></div><div class="rs-l">${s.ks.map((k) => row(k)).join("") || `<p class="rs-none">${tr === "int" ? "No team step here" : tr === "ext" ? "Users see nothing yet" : "Nothing here yet"}</p>`}
          <button class="rs-add" data-act="v1TpNew" data-out="${outOf(s.c)}">${icon("plus", 14)} Add touchpoint</button></div></div>`).join("")}
      </section>`}
      ${extra.length && S.pbSetLook !== "heads" ? `<section class="pc-sec"><h2>Only when it's needed</h2><p>Not in every plan. These join when the launch calls for them.</p><div class="${S.pbSetLook === "heads" ? "rs-flat" : "card rs-card"} rs-x">${extra.map((k) => row(k, { need: needOf(k) })).join("")}</div></section>` : ""}
      ${r.sub && V1.pbDrawer ? V1.pbDrawer(r.sub, { only: size() }) : ""}
    </div>`;
  };
  const prev = SCREENS.playbook;
  SCREENS.playbook = (r) => (on(r) ? page(r) : prev(r));

  /* Priority on a shared day, per size, now lives in Launch day rules: the same action, told which size. */
  ACT.rsPrio = (el) => { const was = S.pbLevel; S.pbLevel = el.dataset.lv; ACT.v1PbPrio(el); S.pbLevel = was; };
  const PRIO_SAY = { P0: "Goes first when launches share a day", P1: "Goes after any P0 on a shared day", P2: "Gives way to P0 and P1 launches" };
  // Only the size being edited: on Big launch you set Big launch's priority, not the others'. A festival has none.
  V1.prioCard = () => { const can = V1.canEditRules(), k = size(), name = (SIZES.find(([x]) => x === k) || [, ""])[1];
    if (k === "festival") return ""; const p = V1.prioOfLevel(k);
    return `<section class="card dr rs-pr"><ul class="dr-list"><li class="dr-r"><span class="grow"><span class="dr-t"><b>${esc(name)}: priority on a shared day</b></span><span class="dr-s">${PRIO_SAY[p]}. When two launches land on one day, the higher one goes first.</span></span>
      ${can ? `<span class="seg" role="group" aria-label="Priority for ${esc(name)}">${["P0", "P1", "P2"].map((x) => `<button data-act="rsPrio" data-lv="${k}" data-p="${x}" aria-pressed="${p === x}">${x}</button>`).join("")}</span>` : `<span class="chip">${p}</span>`}</li></ul></section>`; };
  const prevRules = V1.dayRulesPage;
  V1.dayRulesPage = () => prevRules() + V1.prioCard();
})();
