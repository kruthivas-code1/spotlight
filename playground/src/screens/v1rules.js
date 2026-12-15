/* V1 playbook rules: editors change which levels suggest a touchpoint, when it's ready and reaches users, who makes it,
   and whether it's suggested or optional. Edits sit on top of the defaults (kept untouched below), are shared, logged and resettable.
   Only V1 reads them; Original keeps the defaults. */
(() => {
  S.rules ||= {};
  S.pbLog ||= [];
  const TEAMS = [POD, "Feature's pod", "Marketing", "Support", "Design", "Business and product"];
  const LV = ["Big launch", "Feature", "Improvement"];
  const clone = (x) => JSON.parse(JSON.stringify(x));
  /* The defaults, as shipped. */
  const PRISTINE = { tpl: clone(KIT_TEMPLATE), extra: clone(V1.EXTRA.map(({ when, ...r }) => r)), opt: clone(V1.OPTIONAL), fest: clone(FESTIVAL_KIT) };
  /* Touchpoints the team adds. The record is the truth; it's laid into the template (and the festival kit) so
     launches get it like any other: suggested for the levels it's on, dated from its launch, owned by its team. */
  S.customTps ||= [];
  const drop = (arr, id) => { const i = arr.findIndex((x) => x.id === id && x.custom); if (i >= 0) arr.splice(i, 1); };
  V1.syncCustom = () => {
    const ids = new Set(S.customTps.map((c) => c.id));
    for (const arr of [KIT_TEMPLATE, FESTIVAL_KIT]) for (let i = arr.length - 1; i >= 0; i--) if (arr[i].custom && !ids.has(arr[i].id)) arr.splice(i, 1);
    for (const id of Object.keys(V1.CAT)) if (V1.CAT[id].custom && !ids.has(id)) delete V1.CAT[id];
    for (const c of S.customTps) {
      V1.CAT[c.id] = { phase: c.where === "support" ? "team" : c.out < 0 ? "before" : c.out === 0 ? "launch" : "after", out: c.out, where: c.where, what: c.what, custom: true, stops: c.stops };
      const put = (arr, before) => {
        let it = arr.find((x) => x.id === c.id);
        if (!it) { it = { id: c.id, custom: true, group: "product", type: c.where === "support" || c.where === "web" ? "asset" : "comms" }; arr.push(it); }
        Object.assign(it, { name: c.name, owner: c.owner, before, people: c.people || "", done: c.done || "", slack: c.slack || "" });
        if (c.optional) it.optional = true; else delete it.optional;
      };
      if (c.before && c.before.some((x) => x != null)) put(KIT_TEMPLATE, [...c.before]); else drop(KIT_TEMPLATE, c.id);
      if (c.fest != null) put(FESTIVAL_KIT, c.fest); else drop(FESTIVAL_KIT, c.id);
    }
  };
  const source = (id) => {
    const cu = S.customTps.find((x) => x.id === id);
    if (cu) return { kind: "custom", item: KIT_TEMPLATE.find((x) => x.id === id) || FESTIVAL_KIT.find((x) => x.id === id) || { id, name: cu.name, owner: cu.owner }, base: cu };
    let i = KIT_TEMPLATE.findIndex((x) => x.id === id); if (i >= 0) return { kind: "tpl", item: KIT_TEMPLATE[i], base: PRISTINE.tpl[i] };
    i = V1.EXTRA.findIndex((x) => x.id === id); if (i >= 0) return { kind: "extra", item: V1.EXTRA[i], base: PRISTINE.extra[i] };
    i = V1.OPTIONAL.findIndex((x) => x.id === id); if (i >= 0) return { kind: "opt", item: V1.OPTIONAL[i], base: PRISTINE.opt[i] };
    i = FESTIVAL_KIT.findIndex((x) => x.id === id); if (i >= 0) return { kind: "fest", item: FESTIVAL_KIT[i], base: PRISTINE.fest[i] };
    return null;
  };
  const ALL_IDS = () => [...KIT_TEMPLATE, ...V1.EXTRA, ...V1.OPTIONAL, ...FESTIVAL_KIT].map((x) => x.id);

  /* Put every touchpoint back to its default, then lay the edited rules on top (in V1 only). */
  V1.applyRules = () => {
    V1.syncCustom();
    for (const id of ALL_IDS()) {
      const s = source(id); if (!s || s.kind === "custom") continue;
      s.item.name = s.base.name;
      s.item.owner = s.base.owner;
      for (const f of ["people", "done", "slack"]) if (f in s.base) s.item[f] = s.base[f];
      s.item.before = Array.isArray(s.base.before) ? [...s.base.before] : s.base.before;
      if ("optional" in s.base) s.item.optional = s.base.optional; else delete s.item.optional;
      const r = isV1() && S.rules[id];
      if (!r) continue;
      if (r.owner) s.item.owner = r.owner;
      if (r.name) s.item.name = r.name;
      for (const f of ["people", "done", "slack"]) if (r[f]) s.item[f] = r[f];
      if (r.before != null && Array.isArray(r.before) === Array.isArray(s.base.before)) s.item.before = Array.isArray(r.before) ? [...r.before] : r.before;
      if (r.optional != null) s.item.optional = r.optional;
    }
  };
  const version = ACT.version;
  ACT.version = (el) => { const out = version(el); V1.applyRules(); return out; };

  /* Who may edit: editors in claude.ai; anyone when the page runs on its own. */
  V1.canEditRules = () => { const sy = V1.sync || {}; return !sy.user || !sy.me || sy.me.canEdit !== false; };

  /* ── The editor ── */
  const baseStops = (id) => { const ms = V1.momentsOf ? V1.momentsOf({ id }) : []; return ms.length ? [...new Set(ms.map((m) => m.stops))].join("; ") : ""; };
  V1.stopsOf = (id) => { const cu = S.customTps.find((x) => x.id === id); if (cu) return cu.stops || ""; const r = isV1() && S.rules[id]; return (r && r.stops) || baseStops(id); };
  const dflt = (id) => { const s = source(id), c = V1.CAT[id] || {}; return { name: s.base.name, what: c.what || "", where: c.where || "home", stops: baseStops(id), owner: s.base.owner, people: s.base.people || "", done: s.base.done || "", slack: s.base.slack || "", before: s.base.before, optional: !!s.base.optional, out: V1.isInt({ id }) ? V1.cat({ id }).out : c.out ?? 0 }; };
  const current = (id) => {
    const s = source(id), c = V1.cat({ id });
    if (s.kind === "custom") { const b = s.base; return { name: b.name, what: b.what, where: b.where, stops: b.stops || "", owner: b.owner, people: b.people || "", done: b.done || "", slack: b.slack || "", before: b.before ? [...b.before] : [null, null, null], fest: b.fest ?? null, optional: !!b.optional, out: b.out }; }
    return { name: s.item.name, what: c.what, where: c.where, stops: V1.stopsOf(id), owner: s.item.owner, people: s.item.people || "", done: s.item.done || "", slack: s.item.slack || "", before: Array.isArray(s.item.before) ? [...s.item.before] : s.item.before, optional: !!s.item.optional, out: c.out };
  };
  V1.isCustomTp = (id) => S.customTps.some((x) => x.id === id);
  V1.ruleBtn = (k) => (V1.canEditRules() && source(k.id) && S.ruleEdit?.id !== k.id ? `<button class="btn sm" data-act="v1RuleEdit" data-i="${k.id}">Edit</button>` : "");
  /* A new touchpoint starts from where you asked for it: its checkpoint's day, the level you're looking at. */
  ACT.v1TpNew = (el) => {
    S.modal = null;
    const out = Number(el.dataset.out ?? -7), lv = S.pbLevel || "big";
    const before = lv === "festival" ? [null, null, null] : ["big", "feature", "improvement"].map((x) => (x === lv ? 7 : null));
    S.ruleEdit = { id: "__new", isNew: true, d: { name: "", what: "", where: "home", stops: "", people: "", done: "", slack: "", owner: POD, before, fest: lv === "festival" ? 7 : null, optional: false, out } };
    location.hash = "#/playbook/__new";
  };
  ACT.v1RuleEdit = (el) => { S.ruleEdit = { id: el.dataset.i, d: current(el.dataset.i) }; };
  ACT.v1RuleCancel = () => { const wasNew = S.ruleEdit && S.ruleEdit.isNew; S.ruleEdit = null; if (wasNew) location.hash = "#/playbook"; };

  function affected(id) {
    return LAUNCHES.filter((l) => !l.example && kitFor(l).some((k) => k.id === id));
  }
  V1.rulesEditor = (k) => {
    const e = S.ruleEdit;
    const hist = S.pbLog.filter((x) => x.id === k.id).slice(-5).reverse();
    const histHtml = hist.length ? `<div class="re-hist"><h3>Rule changes</h3>${hist.map((x) => `<p><b>${esc(V1.whoOf(x))}</b> <span class="faint">· ${esc(V1.whenOf(x))}</span><br><span class="muted">${esc(x.what)}</span></p>`).join("")}</div>` : "";
    if (!e || e.id !== k.id) return S.rules[k.id] ? `<div class="re-note">${icon("wand", 13)} This touchpoint's rules were edited. ${V1.canEditRules() ? `<button class="linkish" data-act="v1RuleReset" data-i="${k.id}">Reset to default</button>` : ""}</div>${histHtml}` : histHtml;
    const isNew = !!e.isNew, s = isNew ? { kind: "custom", item: {}, base: {} } : source(k.id), d = e.d, tpl = s.kind === "tpl" || s.kind === "custom";
    const WH = [["home", "On the home"], ["inbox", "Email"], ["phone", "Phone"], ["social", "Social"], ["web", "Web page"], ["support", "Internal"]];
    const ident = `<div class="re-row"><b>Name</b><input class="input" value="${esc(d.name)}" data-in="v1RuleTxt" data-k="name" placeholder="e.g. Webinar invite" aria-label="Name"></div>
      <div class="re-row"><b>What it is</b><input class="input" value="${esc(d.what)}" data-in="v1RuleTxt" data-k="what" placeholder="One line: what users get" aria-label="What it is"></div>
      <div class="re-row"><b>Where users see it</b><span class="seg re-seg re-wrap">${WH.map(([v, t]) => `<button data-act="v1RuleWhere" data-v="${v}" aria-pressed="${d.where === v}">${t}</button>`).join("")}</span></div>`;
    const festRow = s.kind === "custom" ? `<div class="re-lvc ${d.fest != null ? "on" : ""}"><label class="check"><input type="checkbox" data-in="v1RuleFest" ${d.fest != null ? "checked" : ""}><span>Festival</span></label>
        ${d.fest != null ? `<span class="re-sub">ready ${`<input class="input re-n" type="number" min="0" max="60" value="${d.fest}" data-in="v1RuleNum" data-k="fest" aria-label="fest">`} days before</span>` : `<span class="faint re-sub">Not in the kit</span>`}</div>` : "";
    const outSign = d.out < 0 ? "before" : d.out > 0 ? "after" : "on";
    const n = (key, val, min = 0, max = 60) => `<input class="input re-n" type="number" min="${min}" max="${max}" value="${val}" data-in="v1RuleNum" data-k="${key}" aria-label="${key}">`;
    const levels = tpl ? `<div class="re-row"><b>Suggested for</b><div class="re-lv">${LV.map((name, i) => `<div class="re-lvc ${d.before[i] != null ? "on" : ""}">
        <label class="check"><input type="checkbox" data-in="v1RuleLv" data-k="lv${i}" ${d.before[i] != null ? "checked" : ""}><span>${name}</span></label>
        ${d.before[i] != null ? `<span class="re-sub">ready ${n(`b${i}`, d.before[i])} days before</span>` : `<span class="faint re-sub">Not suggested</span>`}</div>`).join("")}${festRow}</div></div>`
      : `<div class="re-row"><b>Ready by</b><span class="re-inline">${n("b", d.before)} days before launch</span></div>`;
    const where = s.kind === "extra" ? `<p class="faint re-hint">Suggested when: ${esc({ "Staged rollout": "the launch rolls out in stages", Mobile: "it's on mobile", "Paid plans only": "it's for paid plans only", Regional: "it's regional" }[s.item.why] || s.item.why)}.</p>` : "";
    const ls = isNew ? [] : affected(k.id);
    return `<section class="re">
      <div class="re-head"><h3>${isNew ? "New touchpoint" : "Edit touchpoint"}</h3><span class="faint">Changes apply to the whole team</span></div>
      ${ident}${levels}${where}
      <div class="re-row"><b>Reaches users</b><span class="re-inline">
        ${outSign === "on" ? "" : n("out", Math.abs(d.out), 1, 60) + " days"}
        <span class="seg re-seg">${[["before", "Before"], ["on", "Launch day"], ["after", "After"]].map(([v, t]) => `<button data-act="v1RuleOut" data-v="${v}" aria-pressed="${outSign === v}">${t}</button>`).join("")}</span></span></div>
      <div class="re-row"><b>Made by</b><label class="v1-role"><select data-in="v1RuleOwner" aria-label="Made by">${TEAMS.map((t) => `<option ${t === d.owner ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>${icon("chevD", 14)}</label></div>
      <div class="re-row"><b>Stops when</b><input class="input" value="${esc(d.stops)}" data-in="v1RuleTxt" data-k="stops" placeholder="e.g. Used it, or shown 3 times" aria-label="Stops when"></div>
      ${s.kind !== "fest" ? `<div class="re-row"><b>In new plans</b><span class="seg re-seg"><button data-act="v1RuleOpt" data-v="0" aria-pressed="${!d.optional}">Suggested</button><button data-act="v1RuleOpt" data-v="1" aria-pressed="${d.optional}">Optional</button></span></div>` : ""}
      <p class="faint re-hint">${ls.length ? `Dates and owner update on ${plural(ls.length, "launch", "launches")} that ${ls.length > 1 ? "have" : "has"} it: ${esc(ls.map((l) => l.name).join(", "))}. Levels and Suggested/Optional change suggestions for new plans and plans nobody has customised.` : "No launch has it yet; this changes what new plans suggest."}</p>
      <div class="row re-acts">${isNew ? "" : s.kind === "custom" ? `<button class="btn ghost" data-act="v1TpDelete" data-i="${k.id}">Delete</button>` : S.rules[k.id] ? `<button class="btn ghost" data-act="v1RuleReset" data-i="${k.id}">Reset to default</button>` : ""}<span class="grow"></span><button class="btn" data-act="v1RuleCancel">Cancel</button><button class="btn primary" data-act="v1RuleSave">${isNew ? "Add to the playbook" : "Save"}</button></div>
    </section>${histHtml}`;
  };
  IN.v1RuleTxt = (el) => { S.ruleEdit.d[el.dataset.k] = el.value; };
  ACT.v1RuleWhere = (el) => { S.ruleEdit.d.where = el.dataset.v; };
  IN.v1RuleFest = (el) => { S.ruleEdit.d.fest = el.checked ? 7 : null; return true; };
  IN.v1RuleNum = (el) => {
    const d = S.ruleEdit.d, n = Math.max(0, Math.min(60, Math.round(Number(el.value) || 0))), key = el.dataset.k;
    const v = key !== "out" && (V1.pbItem(S.ruleEdit.id) || {}).after ? -n : n; // a step after launch counts the other way
    if (key === "fest") { d.fest = v; return; }
    if (key === "out") d.out = d.out < 0 ? -Math.max(1, v) : Math.max(1, v);
    else if (key === "b") d.before = v;
    else d.before[Number(key.slice(1))] = v;
  };
  IN.v1RuleLv = (el) => {
    const d = S.ruleEdit.d, i = Number(el.dataset.k.slice(2)), src = !S.ruleEdit.isNew && source(S.ruleEdit.id), base = (src && Array.isArray(src.base.before) && src.base.before) || [];
    d.before[i] = el.checked ? (base[i] ?? d.before.find((x) => x != null) ?? 7) : null;
    return true;
  };
  ACT.v1RuleOut = (el) => { const d = S.ruleEdit.d, a = Math.abs(d.out) || 7; d.out = el.dataset.v === "on" ? 0 : el.dataset.v === "before" ? -a : a; };
  /* 15 Dec: the panel's dropdowns. Where is one choice of five; when it goes out is a number and before / on / after. */
  IN.v1RuleWhereSel = (el) => { S.ruleEdit.d.where = el.value; return true; };
  IN.v1RuleOutSel = (el) => { ACT.v1RuleOut({ dataset: { v: el.value } }); return true; };
  // A new one is for customers or for the team; the team's ones live on the Internal track.
  ACT.v1RuleTrack = (el) => { const d = S.ruleEdit.d; d.where = el.dataset.v === "int" ? "support" : d.where === "support" ? "home" : d.where; if (d.where === "support" && d.out > 0) d.out = 0; };
  IN.v1RuleOwner = (el) => { S.ruleEdit.d.owner = el.value; };
  ACT.v1RuleOpt = (el) => { S.ruleEdit.d.optional = el.dataset.v === "1"; };

  const rel = (o) => (o === 0 ? "launch day" : `${Math.abs(o)} days ${o < 0 ? "before" : "after"}`);
  const fmtBefore = (b) => (Array.isArray(b) ? b.map((x, i) => (x == null ? null : `${LV[i]} ${x < 0 ? `${-x}d after` : `${x}d`}`)).filter(Boolean).join(", ") || "no level" : `${b}d before`);
  const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 32) || "touchpoint";
  ACT.v1RuleSave = () => {
    const e = S.ruleEdit, d = e.d;
    if (e.isNew || V1.isCustomTp(e.id)) {
      if (!d.name.trim()) { toast("Give it a name"); return; }
      if ((!d.before || d.before.every((x) => x == null)) && d.fest == null && !d.optional) { toast("Suggest it for at least one level, or make it optional"); return; }
      const rec = { name: d.name.trim(), what: d.what.trim(), where: d.where, out: d.where === "support" ? Math.min(d.out, 0) : d.out, owner: d.owner, stops: d.stops.trim(), people: (d.people || "").trim(), done: (d.done || "").trim(), slack: (d.slack || "").trim(), before: d.before, fest: d.fest, optional: d.optional };
      let id = e.id;
      if (e.isNew) { id = `c-${slug(rec.name)}`; let n = 2; while (V1.CAT[id] || S.customTps.some((x) => x.id === id)) id = `c-${slug(rec.name)}-${n++}`; S.customTps.push({ id, ...rec }); }
      else Object.assign(S.customTps.find((x) => x.id === id), rec);
      S.pbLog.push({ id, ...V1.actor(), what: e.isNew ? `Added ${rec.name} to the playbook` : `${rec.name}: edited` });
      S.ruleEdit = null;
      V1.applyRules();
      toast(e.isNew ? `${rec.name} added · new plans for its levels suggest it` : `${rec.name} saved`);
      location.hash = `#/playbook/${id}`;
      return;
    }
    const id = e.id, def = dflt(id), was = current(id), k = source(id).item;
    if (Array.isArray(d.before) && d.before.every((x) => x == null)) { toast("Suggest it for at least one level, or make it optional"); return; }
    const changes = [];
    if (JSON.stringify(d.before) !== JSON.stringify(was.before)) changes.push(`ready by ${fmtBefore(was.before)} → ${fmtBefore(d.before)}`);
    if (d.out !== was.out) changes.push(`reaches users ${rel(was.out)} → ${rel(d.out)}`);
    if (d.owner !== was.owner) changes.push(`made by ${was.owner} → ${d.owner}`);
    if (d.optional !== was.optional) changes.push(d.optional ? "now optional" : "now suggested");
    for (const [f, label] of [["name", "name"], ["what", "description"], ["where", "where users see it"], ["stops", "stops when"], ["people", "who's in it"], ["done", "done when"], ["slack", "the Slack note"]]) if ((d[f] || "") !== (was[f] || "")) changes.push(`${label} changed`);
    if (!changes.length) { S.ruleEdit = null; return; }
    const r = {};
    if (JSON.stringify(d.before) !== JSON.stringify(def.before)) r.before = d.before;
    if (d.out !== def.out) r.out = d.out;
    if (d.owner !== def.owner) r.owner = d.owner;
    if (d.optional !== def.optional) r.optional = d.optional;
    for (const f of ["name", "what", "where", "stops", "people", "done", "slack"]) if ((d[f] || "").trim() && d[f].trim() !== (def[f] || "")) r[f] = d[f].trim();
    if (Object.keys(r).length) S.rules[id] = r; else delete S.rules[id];
    S.pbLog.push({ id, ...V1.actor(), what: `${k.name}: ${changes.join("; ")}` });
    S.ruleEdit = null;
    V1.applyRules();
    const n = affected(id).length;
    toast(`Rules saved${n ? ` · ${plural(n, "launch", "launches")} updated` : ""}`);
  };
  ACT.v1TpDelete = (el) => {
    const id = el.dataset.i, c = S.customTps.find((x) => x.id === id); if (!c) return;
    S.customTps = S.customTps.filter((x) => x.id !== id);
    S.pbLog.push({ id, ...V1.actor(), what: `Removed ${c.name} from the playbook` });
    S.ruleEdit = null; V1.applyRules();
    toast(`${c.name} removed from the playbook`);
    location.hash = "#/playbook";
  };

  /* Checkpoints, per level: add, rename, re-describe, move, remove. Any of them, the built-in ones too. */
  const LVN = { big: "Big launch", feature: "Feature", improvement: "Improvement", festival: "Festival" };
  /* The checkpoint manager: one place per level to add, rename, describe, move, reorder and remove checkpoints,
     with a small preview of how the page will read. Edits are a draft until Save. Order is the page's order;
     which checkpoint a touchpoint falls in still follows the start days. */
  const kindOf = (c) => (c.team ? "team" : c.day == null ? "start" : c.day < 0 ? "before" : c.day === 0 ? "on" : "after");
  const blank = () => ({ id: `new-${Math.random().toString(36).slice(2, 8)}`, name: "", note: "", day: -7, isNew: true });
  const openMgr = (lv, focus, addNew) => {
    const list = clone(V1.cpList(lv));
    if (addNew) { const b = blank(), ti = list.findIndex((c) => c.team); ti >= 0 ? list.splice(ti, 0, b) : list.push(b); focus = b.id; }
    S.cpMgr = { lv, list, focus }; S.modal = { kind: "v1CpMgr" };
  };
  ACT.v1CpNew = () => openMgr(S.pbLevel || "big", null, true);
  ACT.v1CpEdit = (el) => openMgr(S.pbLevel || "big", el.dataset.id, false);
  const row = (el) => S.cpMgr.list[Number(el.dataset.i)];
  IN.v1CmName = (el) => { row(el).name = el.value; };
  IN.v1CmNote = (el) => { row(el).note = el.value; };
  IN.v1CmKind = (el) => {
    const c = row(el), v = el.value, a = Math.abs(c.day || 0) || 7;
    if (v === "team") { c.team = true; delete c.day; } else { delete c.team; c.day = v === "start" ? null : v === "on" ? 0 : v === "before" ? -a : a; }
    S.cpMgr.focus = c.id; return true;
  };
  IN.v1CmDays = (el) => { const c = row(el), n = Math.max(1, Math.min(90, Math.round(Math.abs(Number(el.value)) || 1))); c.day = c.day < 0 ? -n : n; };
  ACT.v1CmFocus = (el) => { S.cpMgr.focus = S.cpMgr.list[Number(el.dataset.i)].id; };
  ACT.v1CmMove = (el) => { const L = S.cpMgr.list, i = Number(el.dataset.i), j = i + Number(el.dataset.d); if (j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]]; L[j].moved = true; S.cpMgr.focus = L[j].id; };
  ACT.v1CmRemove = (el) => {
    const L = S.cpMgr.list, i = Number(el.dataset.i), c = L[i];
    if (!c.team && L.filter((x) => !x.team).length <= 1) { toast("A level needs at least one checkpoint"); return; }
    L.splice(i, 1);
  };
  ACT.v1CmAdd = () => { const L = S.cpMgr.list, b = blank(), ti = L.findIndex((c) => c.team); ti >= 0 ? L.splice(ti, 0, b) : L.push(b); S.cpMgr.focus = b.id; };
  const startLabel = (c) => (c.team ? "Made for the teams" : c.day == null ? "From the start" : c.day === 0 ? "On launch day" : `From ${Math.abs(c.day)} day${Math.abs(c.day) > 1 ? "s" : ""} ${c.day < 0 ? "before" : "after"}`);
  // Where each touchpoint of the level would land with the draft, for the preview's counts.
  const draftCounts = (lv, L) => {
    const ts = L.filter((c) => !c.team).sort((a, b) => (a.day ?? -1e9) - (b.day ?? -1e9)), team = L.find((c) => c.team), n = {};
    for (const k of V1.pbLevelItems ? V1.pbLevelItems(lv) : []) {
      const c = V1.cat(k); let id;
      if (c.team && team) id = team.id;
      else { let pick = ts[0]; for (const t of ts) if ((t.day ?? -1e9) <= c.out) pick = t; id = pick && pick.id; }
      if (id) n[id] = (n[id] || 0) + 1;
    }
    return n;
  };
  MODALS.v1CpMgr = () => {
    const m = S.cpMgr, L = m.list, counts = draftCounts(m.lv, L), hasTeam = L.some((c) => c.team);
    const kinds = (c) => [["start", "From the start"], ["before", "Before launch"], ["on", "Launch day"], ["after", "After launch"], ...(!hasTeam || c.team ? [["team", "For the teams"]] : [])];
    const ed = (c, i) => `<div class="cm-row ${m.focus === c.id ? "on" : ""}">
        <div class="cm-ord"><button class="cm-ib" data-act="v1CmMove" data-i="${i}" data-d="-1" ${i === 0 ? "disabled" : ""} aria-label="Move up">${icon("arrowUp", 14)}<span class="tip" role="tooltip">Move up</span></button>
          <button class="cm-ib" data-act="v1CmMove" data-i="${i}" data-d="1" ${i === L.length - 1 ? "disabled" : ""} aria-label="Move down">${icon("arrowUp", 14, 'style="transform:rotate(180deg)"')}<span class="tip" role="tooltip">Move down</span></button></div>
        <div class="cm-f">
          <input class="input cm-name" value="${esc(c.name)}" data-in="v1CmName" data-i="${i}" placeholder="Checkpoint name, e.g. Early access" aria-label="Name" ${m.focus === c.id && c.isNew ? "autofocus" : ""}>
          <input class="input cm-note" value="${esc(c.note || "")}" data-in="v1CmNote" data-i="${i}" placeholder="In one line: what happens here" aria-label="In one line">
          <div class="cm-start"><label class="v1-role"><select data-in="v1CmKind" data-i="${i}" aria-label="Starts">${kinds(c).map(([v, t]) => `<option value="${v}" ${kindOf(c) === v ? "selected" : ""}>${t}</option>`).join("")}</select>${icon("chevD", 14)}</label>
            ${kindOf(c) === "before" || kindOf(c) === "after" ? `<input class="input re-n" type="number" min="1" max="90" value="${Math.abs(c.day)}" data-in="v1CmDays" data-i="${i}" aria-label="Days"><span class="faint">days ${kindOf(c)}</span>` : ""}
            <span class="grow"></span>
            <button class="btn sm ghost" data-act="v1CmRemove" data-i="${i}">Remove</button></div>
        </div></div>`;
    const pv = L.map((c, i) => `<button class="cmp-sec ${m.focus === c.id ? "on" : ""}" data-act="v1CmFocus" data-i="${i}">
        <span class="cmp-t"><b>${esc(c.name || "Untitled")}</b><i></i><span class="tnum">${counts[c.id] || 0}</span></span>
        <span class="cmp-n">${esc(c.note || startLabel(c))}</span>
        <span class="cmp-cards">${Array.from({ length: Math.min(counts[c.id] || 0, 6) }, () => "<i></i>").join("")}${(counts[c.id] || 0) > 6 ? `<em>+${counts[c.id] - 6}</em>` : ""}${counts[c.id] ? "" : "<em>Empty</em>"}</span></button>`).join("");
    return `<div class="modal cm" role="dialog" aria-modal="true" aria-label="Checkpoints" style="width:min(940px,100%)">
      <div class="modal-head"><div><b>Checkpoints · ${esc(LVN[m.lv])}</b><span>Name them, say what happens in each, set when they start, and put them in order</span></div><button class="btn sm" data-act="closeModal">Close</button></div>
      <div class="modal-body cm-body">
        <div class="cm-list">${L.map(ed).join("")}<button class="cm-add" data-act="v1CmAdd">${icon("plus", 15)} Add checkpoint</button></div>
        <aside class="cm-pv"><p class="cm-pvh faint">Preview · how the page reads</p>${pv}</aside>
      </div>
      <div class="cm-foot"><span class="faint">Touchpoints land in a checkpoint by their day; the order here is the page's order.</span><span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="v1CmSave">Save checkpoints</button></div>
    </div>`;
  };
  // Bring the checkpoint you're working on into view (a new one sits below the fold).
  AFTER.push(() => {
    if (!S.cpMgr || S.cpMgr.seen === S.cpMgr.focus) return;
    S.cpMgr.seen = S.cpMgr.focus;
    const el = document.querySelector(".cm-row.on");
    if (el) { el.scrollIntoView({ block: "nearest" }); const inp = S.cpMgr.list.find((c) => c.id === S.cpMgr.focus && c.isNew) && el.querySelector(".cm-name"); if (inp) inp.focus(); }
  });
  ACT.v1CmSave = () => {
    const m = S.cpMgr; let L = m.list.filter((c) => !(c.isNew && !c.name.trim() && !(c.note || "").trim()));
    if (L.some((c) => !c.name.trim())) { toast("Every checkpoint needs a name"); return; }
    const ts = L.filter((c) => !c.team), seen = new Set();
    for (const c of ts) { const k = c.day ?? "start"; if (seen.has(k)) { toast(`Two checkpoints start ${startLabel(c).toLowerCase()}`); return; } seen.add(k); }
    if (!ts.length) { toast("A level needs at least one checkpoint"); return; }
    const before = V1.cpList(m.lv), ids = new Set(before.map((c) => c.id));
    L = L.map((c) => {
      if (!c.isNew) return { id: c.id, name: c.name.trim(), note: (c.note || "").trim(), ...(c.team ? { team: true } : { day: c.day ?? null }) };
      let id = `cp-${slug(c.name)}`, n = 2; while (ids.has(id)) id = `cp-${slug(c.name)}-${n++}`; ids.add(id);
      return { id, name: c.name.trim(), note: (c.note || "").trim(), ...(c.team ? { team: true } : { day: c.day ?? null }) };
    });
    // A new checkpoint nobody moved takes its place in time, among the others that start by day.
    const fresh = L.filter((c) => !before.some((b) => b.id === c.id) && !m.list.find((x) => x.name.trim() === c.name && x.moved));
    for (const c of fresh) {
      if (c.team) continue;
      L.splice(L.indexOf(c), 1);
      const at = L.findIndex((x) => x.team || (x.day ?? -1e9) > (c.day ?? -1e9));
      at < 0 ? L.push(c) : L.splice(at, 0, c);
    }
    const added = L.filter((c) => !before.some((b) => b.id === c.id)).map((c) => c.name), removed = before.filter((b) => !L.some((c) => c.id === b.id)).map((c) => c.name);
    V1.cpSetList(m.lv, L);
    S.pbLog.push({ id: "checkpoints", ...V1.actor(), what: `${LVN[m.lv]}: checkpoints updated${added.length ? `; added ${added.join(", ")}` : ""}${removed.length ? `; removed ${removed.join(", ")}` : ""}` });
    S.modal = null; S.cpMgr = null;
    toast(`Checkpoints saved for ${LVN[m.lv]}`);
  };

  /* Add to a level: a new touchpoint, or one the playbook has that this level doesn't use yet. */
  const LIDX = { big: 0, feature: 1, improvement: 2 };
  ACT.v1TpAdd = (el) => { S.tpAdd = { out: Number(el.dataset.out ?? -7), cp: el.dataset.cp || "" }; S.modal = { kind: "v1TpAdd" }; };
  V1.addableFor = (lv) => {
    if (lv === "festival") return S.customTps.filter((c) => c.fest == null);
    const i = LIDX[lv];
    return KIT_TEMPLATE.filter((t) => t.before[i] == null);
  };
  MODALS.v1TpAdd = () => {
    const lv = S.pbLevel || "big", list = V1.addableFor(lv);
    const cp = V1.cpList(lv).find((c) => c.id === S.tpAdd.cp);
    return `<div class="modal" role="dialog" aria-modal="true" aria-label="Add a touchpoint" style="width:min(560px,100%)">
      <div class="modal-head"><div><b>Add a touchpoint</b><span>${esc(LVN[lv])}${cp ? ` · ${esc(cp.name)}` : ""}</span></div><button class="btn sm" data-act="closeModal">Close</button></div>
      <div class="modal-body tpa">
        <button class="tpa-new" data-act="v1TpNew" data-out="${S.tpAdd.out}"><span class="tile">${icon("plus", 16)}</span><span class="grow"><b>Create a new touchpoint</b><span class="faint">Name it, say where users see it and when</span></span>${icon("chevR", 14)}</button>
        <h4 class="tpa-h">From the playbook <span class="faint">Not in ${esc(LVN[lv])} yet</span></h4>
        <div class="tpa-list">${list.map((t) => { const c = V1.cat({ id: t.id }); return `<div class="tpa-row"><span class="tile sm">${icon(V1.WHERE[c.where].icon, 13)}</span><span class="grow"><b>${esc(t.name)}</b><span class="faint">${esc(c.what || "")}</span></span><button class="btn sm" data-act="v1TpAddExisting" data-i="${t.id}">Add</button></div>`; }).join("") || `<p class="faint">Every touchpoint in the playbook is already in ${esc(LVN[lv])}.</p>`}</div>
        <p class="faint tpa-note">A touchpoint lands in the checkpoint its day falls in.</p>
      </div></div>`;
  };
  ACT.v1TpAddExisting = (el) => {
    const lv = S.pbLevel || "big", id = el.dataset.i, cu = S.customTps.find((x) => x.id === id);
    if (lv === "festival") { if (cu) cu.fest = 7; }
    else {
      const i = LIDX[lv];
      if (cu) { cu.before = cu.before ? [...cu.before] : [null, null, null]; cu.before[i] = cu.before.find((x) => x != null) ?? 7; }
      else {
        const t = KIT_TEMPLATE.find((x) => x.id === id), before = [...t.before];
        before[i] = before.find((x) => x != null) ?? 7;
        S.rules[id] = { ...(S.rules[id] || {}), before };
      }
    }
    const name = cu ? cu.name : (KIT_TEMPLATE.find((x) => x.id === id) || {}).name;
    S.pbLog.push({ id, ...V1.actor(), what: `${name}: added to ${LVN[lv]}` });
    V1.applyRules(); S.modal = null;
    toast(`${name} added to ${LVN[lv]}`);
  };
  ACT.v1RuleReset = (el) => {
    const id = el.dataset.i, k = source(id).item;
    delete S.rules[id];
    S.pbLog.push({ id, ...V1.actor(), what: `${k.name}: reset to the default rules` });
    S.ruleEdit = null;
    V1.applyRules();
    toast(`${k.name} is back to its default rules`);
  };

  V1.applyRules();
})();
