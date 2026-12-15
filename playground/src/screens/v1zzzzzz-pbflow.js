/* The playbook as one timeline (26 Nov; ⌘K › Playbook › Layout). Pick a size at the top; under it, every touchpoint
   that size gets, in the order people meet them, grouped by its day ("14 days before", "Launch day", "3 days
   after"), the same way New launch shows a plan, with set days instead of dates. Each card has its picture, its
   channel and the team that makes it, and opens its drawer as before. Everything inside is the playbook's own parts,
   so admins edit the same way.
   (26 Nov, later: less to read. No list on the left: Launch day rules and Message limits are two buttons in the
   header that open as pop-ups (27 Nov: beside "Kept by", styled like its buttons). Under the sizes, one line: the priority and the counts. Checkpoints show only their
   name; "Pick it when" lives on the size cards and in New launch.) */
(() => {
  if (typeof isV1 !== "function") return;
  // The timeline is the playbook's layout. Its own key, so an older pick of Grid and list doesn't hold it back.
  { const v = store.get("pbLayout"); S.pbLook = ["current", "simple", "flow"].includes(v) ? v : store.get("pbLook") === "simple" ? "simple" : "flow"; }
  const prev = SCREENS.playbook;
  const LV = [["big", "Big launch", "A new product, or new revenue"], ["feature", "Feature", "Something new people can click"], ["improvement", "Improvement", "A fix, or a small upgrade"], ["festival", "Festival", "A season the product dresses up for"]];
  const radio = (on) => `<span class="nl-radio ${on ? "on" : ""}" aria-hidden="true"></span>`;
  // What's inside the playbook page's main column, whichever part it is drawing.
  const inner = (out) => { const a = out.indexOf('<div class="pb5-main">'); return a < 0 ? "" : out.slice(a + 22).replace(/<\/div>\s*<\/div>\s*<\/div>\s*$/, ""); };
  const frag = (html) => { const t = document.createElement("template"); t.innerHTML = html; return t.content; };
  const txt = (el, sel) => { const x = el.querySelector(sel); return x ? x.textContent.replace(/\s+/g, " ").trim() : ""; };
  const html = (el, sel) => { const x = el.querySelector(sel); return x ? x.outerHTML : ""; };

  // Each checkpoint, read from the page's own cards: its name, what it's for, and its touchpoints.
  function sections(body) {
    return [...frag(body).querySelectorAll("section.pbg-sec")].map((s) => ({
      title: txt(s, ".pbg-tl b"), extra: s.classList.contains("pbg-extra"), say: txt(s, ".pbg-stack > .faint"), edit: html(s, ".pbg-edit"), add: html(s, ".pbg-add"),
      cards: [...s.querySelectorAll("a.pbg-card")].map((c) => {
        const m = c.querySelector(".pbg-m"), mt = m ? m.textContent.replace(/\s+/g, " ").trim() : "", [when, team = ""] = mt.split(" · ");
        return { href: c.getAttribute("href"), cls: c.className.replace("pbg-card", "").trim(), name: txt(c, ".pbg-t"), icon: m && m.querySelector("svg") ? m.querySelector("svg").outerHTML : "", when: when.trim(), team: team.trim(), ready: txt(c, ".pbg-r"), pv: c.querySelector(".pbg-pv") ? c.querySelector(".pbg-pv").innerHTML : "" };
      }),
    })).filter((s) => s.title);
  }
  const lead = (r) => { const m = /(\d+)\s+days?\s+before/.exec(r || ""); return m ? +m[1] : 0; };
  // Where a touchpoint shows, in words, from the playbook's catalogue.
  const whereOf = (href) => { try { const id = (href || "").split("/").pop(), w = V1.cat && V1.WHERE ? V1.WHERE[V1.cat({ id }).where] : null; return w ? w.name : ""; } catch (e) { return ""; } };

  // One checkpoint: a quiet title, then its touchpoints day by day on one line down the side.
  function checkpoint(s) {
    const by = []; s.cards.forEach((c) => { let g = by.find((x) => x.when === c.when); if (!g) by.push((g = { when: c.when, cs: [] })); g.cs.push(c); });
    const card = (c) => { const where = whereOf(c.href);
      return `<a class="pbt-c ${esc(c.cls)}" href="${esc(c.href)}"><span class="pbt-th pbg-pv">${c.pv}</span><span class="grow"><b>${esc(c.name)}</b><span class="faint">${c.icon}${esc([where, c.team].filter(Boolean).join(" · "))}</span><span class="faint pbt-rd2 tnum">${esc(c.ready)}</span></span><span class="pbt-rd faint tnum">${esc(c.ready)}</span>${icon("chevR", 16)}</a>`; };
    // A checkpoint whose touchpoints all share its own name as their day ("Launch day") needs no day line.
    const solo = by.length === 1 && by[0].when === s.title;
    return `<section class="pbt-sec ${solo ? "solo" : ""}"><div class="pbt-sh"><span class="grow"><span class="pbt-st"><h2>${esc(s.title)}</h2></span></span>${s.edit}</div>
      ${s.cards.length ? `<ol class="pbt-tl">${by.map((g) => `<li class="pbt-g">${solo ? "" : `<span class="pbt-gh"><i aria-hidden="true"></i><b>${esc(g.when)}</b></span>`}<div class="pbt-cs">${g.cs.map(card).join("")}</div></li>`).join("")}</ol>` : `<p class="pbt-none faint">No touchpoints here yet.</p>`}
      ${s.add ? `<div class="pbt-add">${s.add}</div>` : ""}</section>`;
  }

  function sizes() {
    const lv = S.pbLevel || "big";
    return `<div class="n3z-row pbt-szs" role="radiogroup" aria-label="Launch size">${LV.map(([k, n, line]) => { const on = lv === k, c = V1.pbLevelItems ? V1.pbLevelItems(k).length : 0;
      return `<button class="n3z ${on ? "on" : ""}" role="radio" aria-checked="${on}" data-act="v1Pb5Lv" data-v="${k}"><span class="n3z-t">${radio(on)}<b>${n}</b><span class="tnum faint pbt-szn">${c}</span></span><span class="n3z-l">${line}</span></button>`; }).join("")}</div>`;
  }

  const PRIO_SAY = { P0: "Goes first when launches share a day", P1: "Goes after any P0 on a shared day", P2: "Gives way to P0 and P1 launches" };
  // The two rule sets open over the page, so the playbook itself is only the sizes and their timeline.
  const pops = () => `<button class="btn sm" data-act="v1PbPop" data-k="rules">${icon("calendar", 14)} Launch day rules</button><button class="btn sm" data-act="v1PbPop" data-k="limits">${icon("inbox", 14)} Message limits</button>`;
  ACT.v1PbPop = (el) => { S.modal = { kind: "v1PbPop", k: el.dataset.k }; };
  const defTime = () => `<section class="card pb5-dt"><span class="grow"><b>Default launch time</b><span class="faint">${esc(V1.clock ? V1.clock("10:00") : "10 am")} ${esc((S.set && S.set.tz) || "IST")}. New launches start here; each launch can change it.</span></span></section>`;
  MODALS.v1PbPop = (m) => { const rules = m.k === "rules";
    return `<div class="modal pbpop" role="dialog" aria-modal="true" aria-label="${rules ? "Launch day rules" : "Message limits"}" style="width:min(720px,100%)">
      <div class="modal-body">${rules ? V1.dayRulesPage() + defTime() : V1.limitsPage()}</div>
      <div class="cm-foot"><span class="grow"></span><button class="btn" data-act="closeModal">Done</button></div></div>`; };

  // One line under the sizes: its priority (admins change it here) and what it adds up to.
  function meta(all, teams, first) {
    const lv = S.pbLevel || "big", can = V1.canEditRules(), p = V1.prioOfLevel ? V1.prioOfLevel(lv) : "P1";
    const prio = can ? `<span class="pbt-pr"><span class="faint">Priority</span><span class="seg" role="group" aria-label="Priority">${["P0", "P1", "P2"].map((x) => `<button data-act="v1PbPrio" data-p="${x}" aria-pressed="${p === x}">${x}<span class="tip" role="tooltip">${PRIO_SAY[x]}</span></button>`).join("")}</span></span>`
      : `<span class="chip pbt-pc" tabindex="0">Priority ${p}<span class="tip" role="tooltip">${PRIO_SAY[p] || ""}</span></span>`;
    const sum = `${plural(all, "touchpoint")} · ${plural(teams, "team")}${first ? ` · starts ${plural(first, "day")} before launch` : ""}`;
    return `<div class="pbt-meta">${prio}<span class="pbt-sum faint tnum">${sum}</span></div>`;
  }

  /* A touchpoint's drawer (27 Nov): one layout for everyone. The same rows, in the same order; an admin's rows are its
     controls, with Save at the foot, and everyone else reads them. The picture is small: it shows where, not how. */
  const LVN = ["Big launch", "Feature", "Improvement"];
  const WH = [["home", "On the home"], ["inbox", "Email"], ["phone", "Phone"], ["social", "Social"], ["web", "Web page"], ["support", "Internal"]];
  const days = (n) => (n < 0 ? `${plural(-n, "day")} after launch` : n === 0 ? "On launch day" : `${plural(n, "day")} before launch`);
  const findK = (id) => {
    for (const lv of ["big", "feature", "improvement", "festival"]) { const k = V1.pbLevelItems ? V1.pbLevelItems(lv).find((x) => x.id === id) : null; if (k) return k; }
    return [...(V1.EXTRA || []), ...(V1.OPTIONAL || []), ...KIT_TEMPLATE, ...FESTIVAL_KIT, ...(S.customTps || [])].find((x) => x.id === id) || null;
  };
  /* `o.only` (15 Dec): Set the rules passes the size being edited, and the panel shows that size alone. Editing Big
     launch, Feature and Improvement are not on the page, so they are not in the panel either. The timeline passes none. */
  function drawer(id, o = {}) {
    const isNew = id === "__new", can = V1.canEditRules();
    if (can && !isNew && (!S.ruleEdit || S.ruleEdit.id !== id) && ACT.v1RuleEdit) ACT.v1RuleEdit({ dataset: { i: id } });
    const e = can && S.ruleEdit && S.ruleEdit.id === id ? S.ruleEdit : null, d = e ? e.d : null;
    const k = isNew ? { id, name: d ? d.name : "", owner: d ? d.owner : "" } : findK(id);
    if (!k || (isNew && !d)) return "";
    const c = isNew ? { where: d.where, what: d.what, out: d.out } : V1.cat(k), where = d ? d.where : c.where, W = V1.WHERE[where] || V1.WHERE.home;
    const t = KIT_TEMPLATE.find((x) => x.id === id), fk = FESTIVAL_KIT.find((x) => x.id === id), custom = V1.isCustomTp && V1.isCustomTp(id);
    const fest = !t && !!fk && !custom;
    // The picture: each place it shows, small, with a switch when there's more than one.
    // Shows as: which of the home's own surfaces draws it (the home's code, via the kit), for one that shows on the home.
    const surf = where === "home" && V1.surfaceOf ? (d && d.surface !== undefined ? d.surface : V1.surfaceOf(id)) : "";
    const ms = isNew ? [] : V1.momentsOf(k), l = launchById("github") || { id: "sample", name: "Your feature", icon: "✨", kind: "feature", level: "feature" };
    const m = ms.find((x) => x.id === (S.pbPv || {})[id]) || ms[0];
    const pv = `<div class="pbtd-pv">${ms.length > 1 ? `<div class="pbv-tabs hscroll">${ms.map((x) => `<button class="chip-btn" data-act="v1PbPv" data-k="${id}" data-m="${x.id}" aria-pressed="${x.id === m.id}">${icon((V1.WHERE[x.where] || W).icon, 12)} ${esc(x.name)}</button>`).join("")}</div>` : ""}
      <div class="pbtd-frame ${surf && V1.kitOn && V1.kitOn() ? "card" : ""}">${surf && V1.kitOn && V1.kitOn() ? V1.kitCard(surf, l, { title: (d ? d.name : k.name) || undefined }) : m && window.pvFrame ? window.pvFrame(l, m) : window.pvGeneric ? window.pvGeneric(l, where, { title: (d ? d.name : k.name) || "New touchpoint", body: d ? d.what : c.what }) : ""}</div></div>`;
    const row = (label, read, edit) => `<div class="pbtd-r"><dt>${label}</dt><dd>${e ? edit : read}</dd></div>`;
    const n = (key, val, min = 0, max = 60, lab = key) => `<input class="input re-n" type="number" min="${min}" max="${max}" value="${val}" data-in="v1RuleNum" data-k="${key}" aria-label="${lab}">`;
    // Read: what it is, in words.
    const out = d ? d.out : c.out, team = !!c.team || where === "support";
    const outWords = out === 0 ? "On launch day" : `${plural(Math.abs(out), "day")} ${out < 0 ? "before" : "after"} launch`;
    const LI = { big: 0, feature: 1, improvement: 2 }[o.only], one = (i) => LI == null || i === LI, onlyFest = o.only === "festival";
    const readyLines = t && LI != null && t.before[LI] == null ? `<span class="faint">Not in ${LVN[LI]} plans</span>` : t && !onlyFest ? t.before.map((b, i) => (b == null || !one(i) ? "" : `<span class="pbtd-l"><b>${LVN[i]}</b><span>${days(b)}</span></span>`)).join("") + (fk && (fk.custom || custom) ? `<span class="pbtd-l"><b>Festival</b><span>${days(fk.before)}</span></span>` : "")
      : fk ? `<span class="pbtd-l"><b>Festival</b><span>${days(fk.before)}</span></span>` : `<span>${days(k.before || 0)}</span>`;
    const optional = V1.OPTIONAL && V1.OPTIONAL.some((x) => x.id === id) && !t ? "Optional: added by hand" : V1.EXTRA && V1.EXTRA.some((x) => x.id === id) ? "Suggested when the launch needs it" : k.optional ? "Optional" : "Suggested";
    // Edit: the same rows as controls.
    const outSign = d && (d.out < 0 ? "before" : d.out > 0 ? "after" : "on");
    const readyEdit = d && (Array.isArray(d.before) ? `<div class="pbtd-lv">${LVN.map((name, i) => !one(i) || onlyFest ? "" : `<label class="pbtd-lc ${d.before[i] != null ? "on" : ""}"><span class="check"><input type="checkbox" data-in="v1RuleLv" data-k="lv${i}" ${d.before[i] != null ? "checked" : ""}><span>${name}</span></span>${d.before[i] != null ? `<span class="pbtd-n">${n(`b${i}`, Math.abs(d.before[i]), 0, 60, `${name}: days ${d.before[i] < 0 ? "after" : "before"} launch`)}<span class="faint">days ${d.before[i] < 0 ? "after" : "before"}</span></span>` : `<span class="faint">Not suggested</span>`}</label>`).join("")}${custom && (LI == null) ? `<label class="pbtd-lc ${d.fest != null ? "on" : ""}"><span class="check"><input type="checkbox" data-in="v1RuleFest" ${d.fest != null ? "checked" : ""}><span>Festival</span></span>${d.fest != null ? `<span class="pbtd-n">${n("fest", d.fest, 0, 60, "Festival: days before launch")}<span class="faint">days before</span></span>` : `<span class="faint">Not in the kit</span>`}</label>` : ""}</div>`
      : `<span class="pbtd-n">${n("b", Math.abs(d.before), 0, 60, "Days from launch")}<span class="faint">days ${d.before < 0 ? "after" : "before"} launch</span></span>`);
    // Internal: a team step. A new one is internal once it's set to the team; a made one keeps its track.
    const inn = isNew ? where === "support" : k.track === "int" || (custom && where === "support");
    // Which stage it lands in, for the size being looked at: the stages are the checkpoints, and the day picks one.
    const lvS = o.only || S.pbLevel || "big";
    const stage = (() => { try { const id = V1.cpOf(out, lvS, team || inn), cp = V1.cpList(lvS).find((x) => x.id === id); return cp ? cp.name : ""; } catch (_) { return ""; } })();
    const sel = (inp, aria, opts, cur) => `<label class="v1-role pbtd-sel"><select data-in="${inp}" aria-label="${aria}">${opts.map(([v, tx]) => `<option value="${v}" ${v === cur ? "selected" : ""}>${tx}</option>`).join("")}</select>${icon("chevD", 14)}</label>`;
    const txt = (key, ph, lab, area) => area ? `<textarea class="input pbtd-ta" rows="2" data-in="v1RuleTxt" data-k="${key}" placeholder="${ph}" aria-label="${lab}">${esc((d && d[key]) || "")}</textarea>`
      : `<input class="input" value="${esc((d && d[key]) || "")}" data-in="v1RuleTxt" data-k="${key}" placeholder="${ph}" aria-label="${lab}">`;
    const goesOut = d ? `<span class="pbtd-go"><span class="pbtd-n">${outSign === "on" ? "" : `${n("out", Math.abs(d.out), 1, 60, "Days")}<span class="faint">days</span>`}${sel("v1RuleOutSel", "Before, on or after launch", [["before", "before launch"], ["on", "on launch day"], ["after", "after launch"]], outSign)}</span>${stage ? `<span class="pbtd-cap">In ${esc(stage)}</span>` : ""}</span>` : "";
    const name = e ? `<input class="pbtd-name" value="${esc(d.name)}" data-in="v1RuleTxt" data-k="name" placeholder="Name, e.g. Webinar invite" aria-label="Name" ${isNew ? "autofocus" : ""}>` : `<b>${esc(k.name)}</b>`;
    const hist = (S.pbLog || []).filter((x) => x.id === id).slice(-3).reverse();
    const close = isNew ? `data-act="v1RuleCancel"` : "";
    return `<a class="pp-scrim" href="#/playbook" ${close} aria-label="Close"></a>
      <aside class="drawer pp pbtd ${e ? "edit" : ""}" role="dialog" aria-label="${esc(k.name || "New touchpoint")}">
        <div class="pbtd-head"><span class="tile">${icon(W.icon, 16)}</span><div class="grow">${name}</div>${isNew ? `<button class="btn sm" data-act="v1RuleCancel">Close</button>` : `<a class="btn sm" href="#/playbook">Close</a>`}</div>
        <div class="pbtd-body">
          <dl class="pbtd-kv">
            ${row("What it is", esc(c.what || "–"), `<input class="input" value="${esc(d ? d.what : "")}" data-in="v1RuleTxt" data-k="what" placeholder="${inn ? "One line: what the team does" : "One line: what people get"}" aria-label="What it is">`)}
            ${isNew ? row("Track", "", `<span class="seg"><button data-act="v1RuleTrack" data-v="ext" aria-pressed="${!inn}">External</button><button data-act="v1RuleTrack" data-v="int" aria-pressed="${inn}">Internal</button></span>`) : row("Track", V1.trackTag(inn ? "int" : "ext"), V1.trackTag(inn ? "int" : "ext"))}
            ${inn ? [["Who's in it", "people", "Product, Design, Engineering"], ["Done when", "done", "The PRD is shared"], ["In Slack", "slack", "What to post, in a line or two", true]].map(([a, key, ph, area]) => (e || k[key] ? row(a, esc(k[key] || "–"), txt(key, ph, a, area)) : "")).join("")
              : row("Where", `<span class="pbtd-w">${icon(W.icon, 14)}${esc(W.name)}</span>`, sel("v1RuleWhereSel", "Where", WH.filter(([v]) => v !== "support"), where))}
            ${!inn && where === "home" && V1.kitOn && V1.kitOn() ? row("Shows as", esc(V1.surfaceName(surf) || "Its own drawn preview"), `<label class="v1-role pbtd-sel"><select data-in="v1TpSurface" aria-label="Shows as"><option value="" ${surf ? "" : "selected"}>Its own drawn preview</option>${V1.kitSurfaces().map((x) => `<option value="${x.id}" ${x.id === surf ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select>${icon("chevD", 14)}</label>`) : ""}
            ${inn ? "" : row("Goes out", `${esc(team ? `For the team, ${outWords.toLowerCase()}` : outWords)}${stage ? `<span class="pbtd-cap">In ${esc(stage)}</span>` : ""}`, goesOut)}
            ${row(inn ? "Happens" : "Ready by", `<span class="pbtd-ls">${readyLines}</span>`, readyEdit)}
            ${row(inn ? "Led by" : "Made by", esc(k.owner || "–"), d ? sel("v1RuleOwner", "Made by", [POD, "Feature's pod", "Marketing", "Support", "Design", "Business and product"].map((x) => [x, esc(x)]), d.owner) : "")}
            ${inn ? "" : row("Stops when", esc((V1.stopsOf && V1.stopsOf(id)) || "It's shown, once"), `<input class="input" value="${esc(d ? d.stops : "")}" data-in="v1RuleTxt" data-k="stops" placeholder="It's shown, once" aria-label="Stops when">`)}
            ${fest ? "" : row("In new plans", optional, d ? `<span class="seg"><button data-act="v1RuleOpt" data-v="0" aria-pressed="${!d.optional}">Suggested</button><button data-act="v1RuleOpt" data-v="1" aria-pressed="${!!d.optional}">Optional</button></span>` : "")}
          </dl>
          ${inn ? "" : `<div class="pbtd-pvw"><span class="pbtd-pvl">Preview</span>${pv}</div>`}
          ${hist.length ? `<div class="pbtd-hist"><span class="faint">Changes</span>${hist.map((x) => `<span class="pbtd-hr"><b>${esc(V1.whoOf ? V1.whoOf(x) : "")}</b><span class="faint">${esc(x.what)} · ${esc(V1.whenOf ? V1.whenOf(x) : "")}</span></span>`).join("")}</div>` : ""}
        </div>
        ${e ? `<div class="pbtd-foot"><span class="faint">Changes apply to the whole team</span><span class="grow"></span>${isNew ? "" : `<button class="btn ghost pbtd-rm" data-act="v1TpAskRemove" data-i="${id}">${custom ? "Delete" : "Remove"}</button>`}${!isNew && !custom && S.rules && S.rules[id] && Object.keys(S.rules[id]).some((x) => x !== "removed") ? `<button class="btn ghost" data-act="v1RuleReset" data-i="${id}">Reset</button>` : ""}<button class="btn" data-act="v1RuleCancel">Cancel</button><button class="btn primary" data-act="v1RuleSave">${isNew ? "Add to the playbook" : "Save"}</button></div>` : ""}
      </aside>`;
  }

  V1.pbDrawer = drawer;
  SCREENS.playbook = (r) => {
    if (!isV1() || S.pbLook !== "flow") return prev(r);
    // An old link to the rules or the limits opens the timeline with that pop-up on it.
    if (r.sub === "rules" || r.sub === "limits") { const k = r.sub; setTimeout(() => { history.replaceState(null, "", "#/playbook"); S.modal = { kind: "v1PbPop", k }; render(); }, 0); r = { ...r, sub: undefined }; }
    // The touchpoints are read from the grid, whichever view someone last picked.
    const view = S.pbView, mb = V1.pbModeBar; S.pbView = "grid"; V1.pbModeBar = () => `${mb ? mb() : ""}${pops()}`;
    let touch; try { touch = prev(r); } finally { S.pbView = view; V1.pbModeBar = mb; }
    if (typeof touch !== "string") return touch;
    const body = inner(touch); if (!body) return touch;
    const dw = (body.match(/<a class="pp-scrim"[\s\S]*$/) || [""])[0];
    // The drawer is drawn here, one layout for every role; a draft nobody is looking at is let go.
    const tp = r.sub && r.sub !== "rules" && r.sub !== "limits" ? r.sub : "";
    if (!tp && S.ruleEdit && !S.ruleEdit.isNew) S.ruleEdit = null;
    const mine = tp ? drawer(tp, { only: S.pbLevel || "big" }) : "";
    const secs = sections(body.replace(dw, ""));
    const main = secs.filter((s) => !s.extra), all = main.flatMap((s) => s.cards), teams = new Set(all.map((c) => c.team).filter(Boolean)), first = Math.max(0, ...all.map((c) => lead(c.ready)));
    // Admins add a checkpoint where the checkpoints end.
    const addCp = V1.canEditRules() ? `<button class="pbt-addcp" data-act="v1CpNew">${icon("plus", 14)} Add checkpoint</button>` : "";
    const out = `${sizes()}${meta(all.length, teams.size, first)}<div class="pbt">${secs.map(checkpoint).join("")}${addCp}</div>${mine || dw}`;
    return touch.replace(body, () => out).replace(/<nav class="pb5-nav"[\s\S]*?<\/nav>/, "")
      .replace("Every launch's plan starts here: its size picks the touchpoints, and each one goes to the team that makes it.", "What each launch size gets, and when.")
      .replace('class="page v1p pb5p"', 'class="page v1p pb5p pbtp"');
  };
})();
