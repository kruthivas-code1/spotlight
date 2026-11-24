/* ── The playbook, simple (⌘K › Playbook › Layout) ──
   One question on the page: what does a launch of this size get, and when? So the page is a size picker, one
   list of touchpoints in the order people meet them (with a ruler of the days above it), and a panel beside it
   for the one you pick: what people see, when, and who makes it. For an admin in Edit, that panel is the form;
   adding a touchpoint opens in the same place. No thumbnails in the list, no explainer block, no rules card:
   the Launch day rules tab and the panel carry what those said. The current layout stays as it is. */
(() => {
  S.pbLook = store.get("pbLook") === "simple" ? "simple" : "current"; // the grid and list design is the default; Simple is an option in ⌘K
  const SIZES = [["big", "Big launch", 0], ["feature", "Feature", 1], ["improvement", "Improvement", 2], ["festival", "Festival", -1]];
  const WH = [["home", "On the home"], ["inbox", "Email"], ["phone", "Phone"], ["social", "Social"], ["web", "Web page"], ["support", "For a team"]];
  const TEAMS = ["ToF pod", "Feature's pod", "Marketing", "Support", "Design", "Business and product"];
  const LVS = ["Big launch", "Feature", "Improvement"];
  const WHY = { "Staged rollout": "When it rolls out in stages", Mobile: "When it's on mobile", "Paid plans only": "When it's for paid plans", Regional: "When it's regional" };
  const rel = (o) => (o === 0 ? "Launch day" : `${Math.abs(o)} day${Math.abs(o) > 1 ? "s" : ""} ${o < 0 ? "before" : "after"}`);
  const tpl = (k) => KIT_TEMPLATE.find((x) => x.id === k.id);
  const sample = () => launchById("github") || { id: "sample", name: "Your feature", icon: "✨", kind: "feature", level: "feature" };

  function itemsOf(lv) {
    const idx = (SIZES.find(([k]) => k === lv) || SIZES[0])[2];
    if (lv === "festival") return { main: V1.pbCatalogue("festival"), extra: [] };
    const feat = V1.pbCatalogue("feature"), mine = V1.pbLevelAll ? V1.pbLevelAll(lv) : [];
    const pool = [...feat, ...mine.filter((k) => !feat.some((f) => f.id === k.id))];
    return { main: pool.filter((k) => { const t = tpl(k); return t && t.before[idx] != null; }), extra: pool.filter((k) => !tpl(k)), idx };
  }
  const readyOf = (k, lv, idx) => {
    if (lv === "festival") return (FESTIVAL_KIT.find((f) => f.id === k.id) || k).before;
    const t = tpl(k); return t ? t.before[idx] : k.before;
  };
  const badge = (k) => (V1.isCustomTp(k.id) ? `<span class="spb-tag">Yours</span>` : S.rules && S.rules[k.id] ? `<span class="spb-tag">Edited</span>` : "");

  /* The ruler: every touchpoint as a mark on the days around launch, so the shape of the plan reads at a glance. */
  function ruler(list, sel) {
    const outs = list.map((k) => V1.cat(k).out);
    const lo = Math.min(-14, ...outs), hi = Math.max(7, ...outs), span = hi - lo || 1;
    const x = (o) => ((o - lo) / span) * 100;
    const seen = {};
    const marks = list.map((k) => { const o = V1.cat(k).out, n = (seen[o] = (seen[o] || 0) + 1) - 1; return `<a class="spb-mk ${k.id === sel ? "on" : ""}" href="#/playbook/${k.id}" style="left:${x(o)}%;bottom:${4 + Math.min(n, 3) * 10}px" aria-label="${esc(k.name)}, ${rel(o).toLowerCase()}"><span class="tip" role="tooltip">${esc(k.name)} · ${esc(rel(o))}</span></a>`; }).join("");
    return `<div class="spb-ruler" aria-hidden="false"><div class="spb-rl-track">${marks}<span class="spb-rl-day" style="left:${x(0)}%"><i>Launch</i></span></div>
      <div class="spb-rl-ends"><span>${Math.abs(lo)} days before</span><span>${hi} days after</span></div></div>`;
  }

  function listCard(lv, can, sel) {
    const { main, extra, idx } = itemsOf(lv);
    const phases = V1.phases(lv);
    const phaseOf = (k) => { const c = V1.cat(k); return V1.cpOf(c.out, lv, c.team); };
    const row = (k, sub) => {
      const c = V1.cat(k), w = V1.WHERE[c.where];
      return `<a class="spb-row ${k.id === sel ? "on" : ""}" href="#/playbook/${k.id}" ${k.id === sel ? 'aria-current="true"' : ""}>
        <span class="spb-ic">${icon(w.icon, 14)}</span>
        <span class="spb-n"><b>${esc(k.name)}${badge(k)}</b><span>${esc(sub)}</span></span>
        <span class="spb-when tnum">${esc(c.team ? "For the team" : rel(c.out))}</span></a>`;
    };
    const groups = phases.map(([pk, pn]) => [pn, main.filter((k) => phaseOf(k) === pk).sort((a, b) => V1.cat(a).out - V1.cat(b).out)]).filter(([, ks]) => ks.length);
    const body = groups.map(([pn, ks]) => `<div class="spb-g"><div class="spb-gh"><b>${esc(pn)}</b><span class="tnum">${ks.length}</span></div>${ks.map((k) => { const b = readyOf(k, lv, idx); return row(k, `${k.owner}${b != null ? ` · ready ${b === 0 ? "on the day" : `${b} days before`}` : ""}`); }).join("")}</div>`).join("")
      + (extra.length ? `<div class="spb-g"><div class="spb-gh"><b>Added when it fits</b><span class="tnum">${extra.length}</span></div>${extra.map((k) => row(k, `${k.owner} · ${k.optional ? "optional" : WHY[k.why] || "when it fits"}`)).join("")}</div>` : "");
    return `<section class="nl-card spb-list">
      <div class="spb-lh"><span class="grow"><b>${plural(main.length, "touchpoint")}</b><span>In the order people meet them</span></span>${can ? `<button class="btn sm" data-act="v1TpAdd" data-out="-7" data-cp="">${icon("plus", 14)} Add touchpoint</button>` : ""}</div>
      ${ruler(main, sel)}
      <div class="spb-lb">${body || `<p class="spb-none">No touchpoints for this size yet.</p>`}</div>
    </section>`;
  }

  /* The panel: one touchpoint. Read: what people see, then four facts. Edit (admins in Edit mode): the same
     panel as a short form, with the picture following what you type. */
  function preview(k, c) {
    const l = sample(), ms = k.id === "__new" ? [] : V1.momentsOf(k);
    return `<div class="spb-pv">${ms.length && window.pvFrame ? window.pvFrame(l, ms[0]) : window.pvGeneric ? window.pvGeneric(l, c.where, { title: k.name || "New touchpoint", body: c.what }) : ""}</div>`;
  }
  function panel(k, lv, can) {
    if (!k) return `<aside class="nl-card spb-pane spb-empty"><p>Pick a touchpoint to see what people get and when.</p></aside>`;
    const e = S.ruleEdit && S.ruleEdit.id === k.id ? S.ruleEdit : null;
    if (e) return form(k, e);
    const c = V1.cat(k), w = V1.WHERE[c.where], t = tpl(k), fest = FESTIVAL_KIT.find((x) => x.id === k.id);
    const sizes = t ? LVS.map((n, i) => (t.before[i] == null ? "" : `<span class="spb-chip">${n} <b class="tnum">${t.before[i] === 0 ? "on the day" : `${t.before[i]}d`}</b></span>`)).join("") + (fest && fest.custom ? `<span class="spb-chip">Festival <b class="tnum">${fest.before}d</b></span>` : "")
      : `<span class="spb-chip">${k.optional ? "Optional, added by hand" : esc(WHY[k.why] || "Festival kit")}</span>`;
    const hist = (S.pbLog || []).filter((x) => x.id === k.id).slice(-3).reverse();
    return `<aside class="nl-card spb-pane" aria-label="${esc(k.name)}">
      <div class="spb-ph"><span class="spb-ic lg">${icon(w.icon, 16)}</span><span class="grow"><b>${esc(k.name)}${badge(k)}</b><span>${esc(c.what || w.name)}</span></span>
        ${can ? `<button class="btn sm" data-act="v1RuleEdit" data-i="${k.id}">Edit</button>` : ""}</div>
      ${preview(k, c)}
      <dl class="spb-kv">
        <dt>Reaches people</dt><dd>${esc(c.team ? `For the team, ${rel(c.out).toLowerCase()}` : rel(c.out))} · ${esc(w.name)}</dd>
        <dt>Ready by</dt><dd><span class="spb-chips">${sizes}</span></dd>
        <dt>Made by</dt><dd>${esc(k.owner)}</dd>
        <dt>Stops when</dt><dd>${esc(V1.stopsOf(k.id) || "It's shown, once")}</dd>
      </dl>
      ${hist.length ? `<div class="spb-hist">${hist.map((x) => `<span><b>${esc(V1.whoOf(x))}</b> ${esc(x.what)} · ${esc(V1.whenOf(x))}</span>`).join("")}</div>` : ""}
      ${!can && V1.canAdminPb && V1.canAdminPb() ? `<p class="spb-hint">Switch to Edit above to change it.</p>` : ""}
    </aside>`;
  }
  function form(k, e) {
    const d = e.d, isNew = !!e.isNew, perSize = Array.isArray(d.before), custom = isNew || V1.isCustomTp(k.id);
    const out = d.out < 0 ? "before" : d.out > 0 ? "after" : "on";
    const num = (key, val, min = 0, max = 60) => `<span class="nl-namef ev-in spb-num"><input class="nl-namei tnum" type="number" min="${min}" max="${max}" value="${val}" data-in="v1RuleNum" data-k="${key}" aria-label="${key}"></span>`;
    const field = (label, inner) => `<div class="spb-f"><span class="spb-fl">${label}</span>${inner}</div>`;
    const ready = perSize ? `<div class="spb-sizes">${LVS.map((n, i) => `<label class="spb-sz ${d.before[i] != null ? "on" : ""}"><input type="checkbox" data-in="v1RuleLv" data-k="lv${i}" ${d.before[i] != null ? "checked" : ""}><span class="grow">${n}</span>${d.before[i] != null ? `${num(`b${i}`, d.before[i])}<span class="spb-u">days before</span>` : `<span class="spb-u">Not in it</span>`}</label>`).join("")}
        ${custom ? `<label class="spb-sz ${d.fest != null ? "on" : ""}"><input type="checkbox" data-in="v1RuleFest" ${d.fest != null ? "checked" : ""}><span class="grow">Festival</span>${d.fest != null ? `${num("fest", d.fest)}<span class="spb-u">days before</span>` : `<span class="spb-u">Not in it</span>`}</label>` : ""}</div>`
      : `<span class="spb-inline">${num("b", d.before)}<span class="spb-u">days before launch</span></span>`;
    const c = { where: d.where, what: d.what };
    return `<aside class="nl-card spb-pane spb-edit" aria-label="${isNew ? "New touchpoint" : `Edit ${esc(k.name)}`}">
      <div class="spb-ph"><span class="grow"><b>${isNew ? "New touchpoint" : `Edit ${esc(d.name || k.name)}`}</b><span>Changes apply to every new plan</span></span></div>
      <div class="spb-fb">
        ${preview({ id: isNew ? "__new" : k.id, name: d.name }, c)}
        ${field("Name", `<span class="nl-namef ev-in"><input class="nl-namei" value="${esc(d.name)}" data-in="v1RuleTxt" data-k="name" placeholder="e.g. Webinar invite"></span>`)}
        ${field("What people get", `<span class="nl-namef ev-in"><input class="nl-namei" value="${esc(d.what)}" data-in="v1RuleTxt" data-k="what" placeholder="One line"></span>`)}
        ${field("Where they see it", `<div class="spb-chips">${WH.map(([v, t]) => `<button class="n3-chip ${d.where === v ? "on" : ""}" data-act="v1RuleWhere" data-v="${v}" aria-pressed="${d.where === v}">${t}</button>`).join("")}</div>`)}
        ${field("When it reaches them", `<span class="spb-inline"><span class="seg">${[["before", "Before"], ["on", "Launch day"], ["after", "After"]].map(([v, t]) => `<button data-act="v1RuleOut" data-v="${v}" aria-pressed="${out === v}">${t}</button>`).join("")}</span>${out === "on" ? "" : `${num("out", Math.abs(d.out), 1)}<span class="spb-u">days</span>`}</span>`)}
        ${field("Ready by, for each size", ready)}
        ${field("Made by", `<span class="nl-namef ev-in spb-sel"><select class="nl-namei" data-in="v1RuleOwner">${TEAMS.map((t) => `<option ${t === d.owner ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>${icon("chevD", 13)}</span>`)}
        ${field("Stops when", `<span class="nl-namef ev-in"><input class="nl-namei" value="${esc(d.stops)}" data-in="v1RuleTxt" data-k="stops" placeholder="e.g. Used it, or shown 3 times"></span>`)}
        ${field("In new plans", `<span class="seg"><button data-act="v1RuleOpt" data-v="0" aria-pressed="${!d.optional}">Suggested</button><button data-act="v1RuleOpt" data-v="1" aria-pressed="${d.optional}">Optional</button></span>`)}
      </div>
      <div class="spb-ff">${isNew ? "" : V1.isCustomTp(k.id) ? `<button class="btn ghost" data-act="v1TpDelete" data-i="${k.id}">Delete</button>` : S.rules[k.id] ? `<button class="btn ghost" data-act="v1RuleReset" data-i="${k.id}">Reset</button>` : ""}<span class="grow"></span>
        <button class="btn" data-act="v1RuleCancel">Cancel</button><button class="btn primary" data-act="v1RuleSave">${isNew ? "Add touchpoint" : "Save"}</button></div>
    </aside>`;
  }

  function page(sub) {
    const lv = S.pbLevel || "big", can = V1.canEditRules();
    const { main, extra } = itemsOf(lv);
    const all = [...main, ...extra];
    let k = sub === "__new" ? (S.ruleEdit && S.ruleEdit.isNew ? { id: "__new", name: S.ruleEdit.d.name } : null) : all.find((x) => x.id === sub) || V1.pbCatalogue("feature").concat(V1.pbCatalogue("festival")).find((x) => x.id === sub);
    if (!k && sub !== "__new") k = main[0];
    if (sub === "__new" && !k) setTimeout(() => { if (location.hash === "#/playbook/__new") location.hash = "#/playbook"; });
    const sizes = `<div class="spb-sizes-pick" role="tablist" aria-label="Size">${SIZES.map(([key, name]) => { const n = itemsOf(key).main.length, on = lv === key; return `<button class="spb-size ${on ? "on" : ""}" role="tab" aria-selected="${on}" data-act="v1PbLevel" data-v="${key}"><b>${name}</b><span>${key === "festival" ? "Its own kit · " : `${V1.prioOfLevel(key)} · `}<span class="tnum">${plural(n, "touchpoint")}</span></span></button>`; }).join("")}</div>`;
    const L = LEVELS[lv];
    const def = lv === "festival" ? "A season or event the product dresses up for." : `${lv === "big" ? "Ticks all of" : "Ticks any of"}: ${L.boxes.map((b) => b.replace(/^Or (\w)/, (_, c) => c.toUpperCase())).join(" · ")}`;
    const prio = can && lv !== "festival" ? `<span class="seg spb-prio" role="group" aria-label="Priority">${["P0", "P1", "P2"].map((x) => `<button data-act="v1PbPrio" data-p="${x}" aria-pressed="${V1.prioOfLevel(lv) === x}">${x}</button>`).join("")}</span>` : "";
    const tabs = `<nav class="vt pb-tabs" aria-label="Playbook"><a href="#/playbook" aria-current="page">Touchpoints</a><a href="#/playbook/rules">Launch day rules</a></nav>`;
    return `<div class="page v1p spb-page ${sub && k ? "has-sel" : ""}">
      ${V1.head({ title: "The playbook", meta: "What a launch of each size gets, and when. Every new plan starts from it.", action: V1.pbModeBar ? V1.pbModeBar() : "" })}
      ${tabs}
      ${sizes}
      <p class="spb-def">${esc(def)}${prio}</p>
      <div class="spb">
        ${listCard(lv, can, k && k.id)}
        ${panel(k, lv, can)}
      </div>
      ${sub && k ? `<a class="spb-back" href="#/playbook">${icon("chevL", 14)} All touchpoints</a>` : ""}
    </div>`;
  }

  const prev = SCREENS.playbook;
  SCREENS.playbook = (r) => (!isV1() || S.pbLook !== "simple" || r.sub === "rules" ? prev(r) : page(r.sub));
  // Picking another size forgets the open touchpoint, so the panel shows the new size's first.
  const prevLevel = ACT.v1PbLevel;
  ACT.v1PbLevel = (el, e) => { const out = prevLevel(el, e); if (S.pbLook === "simple" && isV1()) { S.ruleEdit = null; if (/^#\/playbook\/(?!rules)/.test(location.hash)) location.hash = "#/playbook"; } return out; };
})();
