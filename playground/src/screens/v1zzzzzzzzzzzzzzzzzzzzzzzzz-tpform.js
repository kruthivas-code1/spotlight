/* 15 Dec: adding, removing and saving a touchpoint, on one set of rules.
   - The New touchpoint pop-up reads like the side panel: the same labels, filled fields, Where and "Goes out" as
     dropdowns with the stage that day lands in, a ready day per size, and for a team step its own three lines.
   - Any touchpoint can be taken out of the playbook by an admin, after a check. A built-in one is kept aside and can
     be brought back; one the team added is deleted. Launches already planned keep theirs either way.
   - Saving says no, with the reason, to: no name, a name already taken, no place for a customer one, no size, and a
     touchpoint that's ready after the day it goes out. Playground only. */
(() => {
  if (typeof V1 === "undefined") return;
  const LVS = [["big", "Big launch"], ["feature", "Feature"], ["improvement", "Improvement"]];
  const WHX = [["home", "On the home"], ["inbox", "Email"], ["phone", "Push or SMS"], ["social", "Social"], ["web", "Web page"]];
  const TEAMS = [POD, "Feature's pod", "Marketing", "Support", "Design", "Business and product"];
  const ALL = () => [...KIT_TEMPLATE, ...FESTIVAL_KIT, ...V1.EXTRA, ...V1.OPTIONAL];
  const isTeam = (d) => d.where === "support" || d.where === "team";

  /* ── The rules a save has to pass ── */
  V1.tpProblem = (d, o = {}) => {
    const name = (d.name || "").trim();
    if (!name) return "Add a name";
    if (o.renamed !== false) { const taken = ALL().find((x) => x.id !== o.id && (x.name || "").trim().toLowerCase() === name.toLowerCase()); if (taken) return `There's already a touchpoint called ${taken.name}`; }
    if (!isTeam(d) && !d.where) return "Pick where people see it";
    const sizes = Array.isArray(d.before) ? d.before : null;
    if (sizes && !sizes.some((x) => x != null) && d.fest == null && !d.optional) return "Tick at least one size, make it optional, or remove it";
    if (!isTeam(d) && d.out < 0) {
      const lead = -d.out, late = (sizes || []).findIndex((x) => x != null && x < lead);
      if (late >= 0) return `${LVS[late][1]} is ready ${sizes[late]} days before, but it goes out ${lead} days before. Make it ready earlier.`;
      if (!sizes && typeof d.before === "number" && d.before < lead) return `It's ready ${d.before} days before, but it goes out ${lead} days before. Make it ready earlier.`;
      if (d.fest != null && d.fest < lead) return `Festival is ready ${d.fest} days before, but it goes out ${lead} days before. Make it ready earlier.`;
    }
    return "";
  };
  const save0 = ACT.v1RuleSave;
  ACT.v1RuleSave = (el) => {
    const e = S.ruleEdit;
    if (e) { const cur = !e.isNew && V1.pbItem(e.id); const p = V1.tpProblem(e.d, { id: e.id, renamed: !cur || cur.name !== e.d.name }); if (p) { toast(p); return; } }
    return save0(el);
  };

  /* ── New touchpoint ── */
  const new0 = ACT.v1TpNew;
  ACT.v1TpNew = (el) => {
    new0(el); const d = S.ruleEdit.d; Object.assign(d, { people: "", done: "", slack: "" });
    // Added under a stage before launch, it starts ready a week before it goes out, so it never opens on an error.
    const ready = d.out < 0 ? -d.out + 7 : 7; d.before = d.before.map((x) => (x != null ? ready : null)); if (d.fest != null) d.fest = ready;
  };
  ACT.v1TfTrack = (el) => { const d = S.ruleEdit.d; if (el.dataset.v === "int") { d.where = "support"; d.out = 0; } else if (isTeam(d)) { d.where = null; d.out = -7; } };
  IN.v1TfWhereSel = (el) => { S.ruleEdit.d.where = el.value || null; return true; };
  IN.v1TfOutSel = (el) => { ACT.v1TfSign({ dataset: { v: el.value } }); return true; };
  IN.v1TfDay = (el) => { const d = S.ruleEdit.d, n = Math.max(0, Math.min(60, Math.round(Number(el.value) || 0))); if (el.dataset.i === "f") d.fest = n; else d.before[Number(el.dataset.i)] = n; return true; };
  ACT.v1TfFest = () => { const d = S.ruleEdit.d; d.fest = d.fest != null ? null : 7; };
  ACT.v1TfSave = () => {
    const d = S.ruleEdit.d, p = V1.tpProblem(d, { id: "__new" });
    if (p) { toast(p); return; }
    if (isTeam(d)) { d.where = "support"; d.out = 0; d.stops = ""; }
    S.modal = null; ACT.v1RuleSave();
  };
  MODALS.v1TpForm = () => {
    const d = S.ruleEdit && S.ruleEdit.d; if (!d) return "";
    const team = isTeam(d), fest = (S.pbLevel || "big") === "festival", lv = fest ? "festival" : S.pbLevel || "big";
    const outSign = d.out < 0 ? "before" : d.out > 0 ? "after" : "on";
    const sel = (inp, aria, opts, cur, ph) => `<label class="v1-role tf2-sel"><select data-in="${inp}" aria-label="${aria}">${ph ? `<option value="" ${cur ? "" : "selected"} disabled>${ph}</option>` : ""}${opts.map(([v, t]) => `<option value="${v}" ${v === cur ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>${icon("chevD", 14)}</label>`;
    const txt = (k, ph, lab, auto) => `<input class="input" value="${esc(d[k] || "")}" data-in="v1TfTxt" data-k="${k}" placeholder="${ph}" aria-label="${lab}" ${auto ? "autofocus" : ""}>`;
    const row = (label, ctl, cls = "") => `<div class="tf2-r ${cls}"><span class="tf2-l">${label}</span><div class="tf2-c">${ctl}</div></div>`;
    const stage = (() => { try { const id = V1.cpOf(d.out, lv, team), cp = V1.cpList(lv).find((x) => x.id === id); return cp ? cp.name : ""; } catch (_) { return ""; } })();
    const dayIn = (i, v, name) => `<span class="tf2-n"><input class="input re-n" type="number" min="0" max="60" value="${v}" data-in="v1TfDay" data-i="${i}" aria-label="${name}: days before launch"><span class="faint">days before</span></span>`;
    const sizeRow = (i, name, on, v, act) => `<div class="tf2-lc ${on ? "on" : ""}"><label class="check"><input type="checkbox" data-act="${act}" data-i="${i}" ${on ? "checked" : ""}><span>${name}</span></label>${on ? dayIn(i, v, name) : `<span class="faint">Not in it</span>`}</div>`;
    // Opened under a size, it's for that size: one ready day, no picking sizes again.
    const li = { big: 0, feature: 1, improvement: 2 }[lv];
    const sizes = `<span class="tf2-n">${fest ? dayIn("f", d.fest ?? 7, "Festival") : dayIn(li, d.before[li] ?? 7, LVS[li][1])}<span class="tf2-cap">for ${fest ? "Festival" : LVS[li][1]}</span></span>`;
    const stName = (V1.cpList(lv).find((c) => c.id === d.stage) || {}).name || "";
    const l = launchById("github") || { id: "sample", name: "Your feature", icon: "✨", kind: "feature", level: "feature" };
    const pv = !team && d.where && d.name.trim() && window.pvGeneric ? `<div class="tf2-pv"><span class="tf2-l">Preview</span><div class="pbtd-frame">${window.pvGeneric(l, d.where, { title: d.name, body: d.what })}</div></div>` : "";
    const problem = V1.tpProblem(d, { id: "__new" });
    return `<div class="modal tf tf2" role="dialog" aria-modal="true" aria-label="New touchpoint" style="width:min(640px,100%)">
      <div class="modal-head"><div><b>New touchpoint${stName ? ` · ${esc(stName)}` : ""}</b><span>For ${fest ? "Festival" : LVS[li][1]} plans. Its team finds it in Tasks.</span></div></div>
      <div class="modal-body tf2-b">
        ${row("Name", txt("name", "e.g. Webinar invite", "Name", true))}
        ${row("Track", `<span class="seg"><button data-act="v1TfTrack" data-v="ext" aria-pressed="${!team}">External</button><button data-act="v1TfTrack" data-v="int" aria-pressed="${team}">Internal</button></span><span class="tf2-cap">${team ? "A step the teams do, like a kickoff or a sign-off" : "Something people see, like an email or a card"}</span>`)}
        ${row("What it is", txt("what", team ? "One line: what the team does" : "One line, e.g. An invite to a live walkthrough", "What it is"))}
        ${team ? row("Who's in it", txt("people", "e.g. Product, Design, Engineering", "Who's in it")) + row("Done when", txt("done", "e.g. The PRD is shared", "Done when")) + row("In Slack", `<textarea class="input tf2-ta" rows="2" data-in="v1TfTxt" data-k="slack" placeholder="What to post, in a line or two" aria-label="In Slack">${esc(d.slack || "")}</textarea>`)
          : row("Where", sel("v1TfWhereSel", "Where", WHX, d.where, "Pick where people see it")) + row("Goes out", `<span class="tf2-n">${outSign === "on" ? "" : `<input class="input re-n" type="number" min="1" max="60" value="${Math.abs(d.out)}" data-in="v1TfOut" aria-label="Days"><span class="faint">days</span>`}${sel("v1TfOutSel", "Before, on or after launch", [["before", "before launch"], ["on", "on launch day"], ["after", "after launch"]], outSign)}</span>${stage ? `<span class="tf2-cap">In ${esc(stage)}</span>` : ""}`)}
        ${row(team ? "Happens" : "Ready by", sizes)}
        ${row(team ? "Led by" : "Made by", sel("v1TfOwner", "Team", TEAMS.map((t) => [t, t]), d.owner))}
        ${row("In new plans", `<span class="seg"><button data-act="v1TfOpt" data-v="0" aria-pressed="${!d.optional}">Suggested</button><button data-act="v1TfOpt" data-v="1" aria-pressed="${!!d.optional}">Optional</button></span>`)}
        ${pv}
      </div>
      <div class="cm-foot"><span class="faint tf2-why">${esc(problem)}</span><span class="grow"></span><button class="btn" data-act="v1TfClose">Cancel</button><button class="btn primary ${problem ? "n3-wait" : ""}" data-act="v1TfSave">Add touchpoint</button></div>
    </div>`;
  };
  // A tick in the size list is a checkbox; it goes through the same toggle the chips used.
  const lv0 = ACT.v1TfLv;
  ACT.v1TfLv = (el) => lv0(el);

  /* ── Taking one out of the playbook ── */
  const gone = () => new Set(Object.entries(S.rules || {}).filter(([, r]) => r && r.removed).map(([id]) => id));
  V1.isRemoved = (id) => isV1() && !!(S.rules && S.rules[id] && S.rules[id].removed);
  const planned = (id) => LAUNCHES.filter((l) => !l.example && launchDate(l) && daysFrom(TODAY, launchDate(l)) >= 0 && V1.picks(l).has(id));
  // New plans and the playbook leave it out; a launch that already has it keeps it.
  const kx = HOOKS.kitExtra;
  HOOKS.kitExtra = (l, items) => {
    const all = kx(l, items), g = gone(); if (!g.size) return all;
    const mine = l.id !== "__pbl" && S.pick[l.id];
    return all.filter((k) => !g.has(k.id) || (mine && mine.has(k.id)));
  };
  const lvi = V1.pbLevelItems;
  V1.pbLevelItems = (lv) => { const g = gone(); return lvi(lv).filter((k) => !g.has(k.id)); };
  const nameOf = (id) => { const c = S.customTps.find((x) => x.id === id); return c ? c.name : (V1.pbItem(id) || { name: id }).name; };
  ACT.v1TpAskRemove = (el) => { S.modal = { kind: "v1TpRemove", id: el.dataset.i }; };
  MODALS.v1TpRemove = (m) => {
    const custom = V1.isCustomTp(m.id), n = planned(m.id).length, name = nameOf(m.id);
    return `<div class="modal he-m" role="dialog" aria-modal="true" aria-label="Remove ${esc(name)}" style="width:min(440px,100%)">
      <div class="modal-head"><div><b>Remove ${esc(name)} from the playbook?</b><span>New launches won't get it.${n ? ` ${plural(n, "launch", "launches")} already planned keep ${n === 1 ? "its" : "theirs"}.` : ""} ${custom ? "Your team added it, so this can't be undone." : "You can bring it back from Removed, at the bottom of Set the rules."}</span></div></div>
      <div class="cm-foot"><span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button><button class="btn danger" data-act="v1TpRemoveGo" data-i="${esc(m.id)}">${custom ? "Delete" : "Remove"}</button></div></div>`;
  };
  ACT.v1TpRemoveGo = (el) => {
    const id = el.dataset.i, name = nameOf(id); S.modal = null; S.ruleEdit = null;
    if (V1.isCustomTp(id)) { ACT.v1TpDelete({ dataset: { i: id } }); return; }
    // A launch on its default plan keeps no list of its own, so write its current one down first: it keeps the touchpoint.
    for (const l of LAUNCHES.filter((x) => !x.example)) if (!S.pick[l.id] && V1.picks(l).has(id)) S.pick[l.id] = new Set(V1.picks(l));
    S.rules[id] = { ...(S.rules[id] || {}), removed: true };
    S.pbLog.push({ id, ...V1.actor(), what: `Removed ${name} from the playbook` });
    V1.applyRules(); location.hash = "#/playbook";
    toast(`${name} removed · bring it back from Removed, at the bottom`);
  };
  ACT.v1TpRestore = (el) => {
    const id = el.dataset.i, r = { ...(S.rules[id] || {}) }; delete r.removed;
    if (Object.keys(r).length) S.rules[id] = r; else delete S.rules[id];
    S.pbLog.push({ id, ...V1.actor(), what: `Brought ${nameOf(id)} back to the playbook` });
    V1.applyRules(); toast(`${nameOf(id)} is back in the playbook`);
  };
  // Set the rules lists what was removed, at the very bottom, each with Restore.
  V1.removedSection = () => {
    const ids = [...gone()]; if (!ids.length) return "";
    return `<section class="rs-st rs-gone"><div class="rs-sh"><h2>Removed</h2><span>Not in any new plan. Bring one back and it's suggested as before.</span></div>
      <div class="rs-l">${ids.map((id) => { const it = V1.pbItem(id) || { id, name: id }; return `<div class="rs-i rs-gi"><span class="rs-n"><span class="pc-tx"><b>${esc(it.name)}</b><span>${esc(it.owner || "")}</span></span></span><span class="rs-tk">${V1.trackTag(V1.trackOf({ id }))}</span><span class="grow"></span><button class="btn sm" data-act="v1TpRestore" data-i="${esc(id)}">Restore</button></div>`; }).join("")}</div></section>`;
  };
})();

/* 15 Dec, later: "Add touchpoint" under a stage first offers what the playbook already has and this size doesn't:
   a touchpoint from another size, or one that was removed. Each says which stage it would land in for this size,
   and the ones that land in the stage you clicked come first. "Create a new touchpoint" opens the form, which knows
   the size and the stage from where you clicked, so it asks only for that size's ready day. */
(() => {
  if (typeof V1 === "undefined") return;
  const IDX = { big: 0, feature: 1, improvement: 2 }, LVN = { big: "Big launch", feature: "Feature", improvement: "Improvement", festival: "Festival" };
  const num = (b) => (Array.isArray(b) ? b.find((x) => x != null) : b);
  const newForm = ACT.v1TpNew; // the form (with its defaults), from the file above
  const stageName = (lv, id) => (V1.cpList(lv).find((c) => c.id === id) || {}).name || "";
  // What it would be in this size: its ready day, the day it goes out, the stage that lands it in.
  const fit = (k, lv) => {
    const team = k.track === "int", other = num(k.before) ?? 7;
    let out = 0; try { out = V1.cat({ id: k.id }).out || 0; } catch (_) {}
    const ready = team ? Math.max(0, other) : Math.max(other, out < 0 ? -out : 0);
    const o = team ? -ready : out;
    return { ready, out: o, st: V1.cpOf(o, lv, false) };
  };
  const candidates = (lv) => {
    const i = IDX[lv]; if (i == null) return [];
    const gone = (id) => V1.isRemoved && V1.isRemoved(id);
    return KIT_TEMPLATE.filter((k) => k.before[i] == null || gone(k.id)).map((k) => ({ k, f: fit(k, lv), gone: gone(k.id), from: LVN[["big", "feature", "improvement"][k.before.findIndex((x) => x != null)]] || "" }));
  };
  ACT.v1TpNew = (el) => {
    const lv = S.pbLevel || "big";
    S.tpAdd = { out: el.dataset.out ?? "-7", st: el.dataset.st || "", lv, q: "" };
    if (IDX[lv] == null || !candidates(lv).length) { S.modal = null; newForm({ dataset: { out: S.tpAdd.out } }); S.ruleEdit.d.stage = S.tpAdd.st; return; }
    S.modal = { kind: "v1TpAdd" };
  };
  IN.v1TpAddQ = (el) => { S.tpAdd.q = el.value; return true; };
  ACT.v1TpAddNew = () => { const a = S.tpAdd; S.modal = null; newForm({ dataset: { out: a.out } }); S.ruleEdit.d.stage = a.st; };
  ACT.v1TpAddPick = (el) => {
    const a = S.tpAdd, id = el.dataset.i, i = IDX[a.lv], k = KIT_TEMPLATE.find((x) => x.id === id); if (!k) return;
    const f = fit(k, a.lv), name = k.name;
    if (V1.isRemoved && V1.isRemoved(id)) ACT.v1TpRestore({ dataset: { i: id } });
    if (k.before[i] == null) {
      const cu = S.customTps.find((x) => x.id === id);
      if (cu) { cu.before = [...(cu.before || [null, null, null])]; cu.before[i] = f.ready; S.pbLog.push({ id, ...V1.actor(), what: `${name}: added to ${LVN[a.lv]}` }); V1.applyRules(); }
      else { ACT.v1RuleEdit({ dataset: { i: id } }); S.ruleEdit.d.before[i] = f.ready; ACT.v1RuleSave(); S.ruleEdit = null; }
    }
    S.modal = null;
    toast(`${name} added to ${LVN[a.lv]} · in ${stageName(a.lv, f.st)}, ready ${plural(f.ready, "day")} before`);
  };
  MODALS.v1TpAdd = () => {
    const a = S.tpAdd; if (!a) return "";
    const q = a.q.trim().toLowerCase(), here = stageName(a.lv, a.st);
    const all = candidates(a.lv).filter((c) => !q || c.k.name.toLowerCase().includes(q));
    const mine = all.filter((c) => c.f.st === a.st), rest = all.filter((c) => c.f.st !== a.st);
    const row = (c) => { const it = V1.pbItem(c.k.id) || c.k, W = V1.WHERE[(V1.CAT[c.k.id] || {}).where] || V1.WHERE.home;
      return `<button class="ta-r" data-act="v1TpAddPick" data-i="${esc(c.k.id)}"><span class="pc-ic">${icon(it.ic || W.icon, 16)}</span>
        <span class="ta-tx"><b>${esc(c.k.name)}</b><span>${c.gone ? "Removed earlier" : c.from ? `In ${esc(c.from)} plans` : "In no plan yet"} · ${c.k.track === "int" ? esc(c.k.owner || "") : esc(W.name)} · ready ${plural(c.f.ready, "day")} before</span></span>
        ${V1.trackTag(c.k.track === "int" ? "int" : "ext")}<span class="ta-add">${icon("plus", 14)} Add</span></button>`; };
    const group = (title, xs) => (xs.length ? `<div class="ta-g"><span class="ta-gh">${esc(title)}</span>${xs.map(row).join("")}</div>` : "");
    return `<div class="modal ta" role="dialog" aria-modal="true" aria-label="Add a touchpoint to ${esc(here)}" style="width:min(560px,100%)">
      <div class="modal-head"><div><b>Add to ${esc(here)} · ${esc(LVN[a.lv])}</b><span>Reuse one the playbook already has, or create a new one</span></div></div>
      <div class="ta-top"><input class="input" value="${esc(a.q)}" data-in="v1TpAddQ" placeholder="Search touchpoints" aria-label="Search touchpoints" autofocus></div>
      <div class="modal-body ta-b">
        <button class="ta-r ta-new" data-act="v1TpAddNew"><span class="pc-ic">${icon("plus", 16)}</span><span class="ta-tx"><b>Create a new touchpoint</b><span>Starts in ${esc(here)}, for ${esc(LVN[a.lv])}</span></span></button>
        ${group(`Lands in ${here}`, mine)}${group(mine.length ? "Lands in another stage" : `From other sizes · they land by their own day`, rest)}
        ${all.length ? "" : `<p class="ta-none">${q ? `Nothing called “${esc(a.q)}”. Create it as a new touchpoint.` : `Every touchpoint is already in ${esc(LVN[a.lv])}.`}</p>`}
      </div>
      <div class="cm-foot"><span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button></div>
    </div>`;
  };
})();
