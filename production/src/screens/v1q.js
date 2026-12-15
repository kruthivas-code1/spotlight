/* V1, quality and visibility: where each touchpoint shows up · the product's words · the shared words back ·
   the level test · festival chances · report counts · a playbook you can assess. */
(() => {
  /* ── Touchpoints ↔ the user moments they make ── */
  const SHOWS = {
    "teaser-card": ["teaser-card"], "teaser-email": ["teaser-email"], sms: ["early-bird-sms", "ready-sms", "launch-sms"],
    announcement: ["announcement", "what-moved"], "launch-email": ["launch-email"], "weekly-mention": ["weekly-summary"],
    social: ["social"], "pr-kit": ["pr"], seo: ["seo"], fte: ["fte"], "in-moment": ["in-moment"],
    reminder: ["reminder-card", "reminder-email"], "next-step": ["next-step"], "knows-it": ["knows-it"],
    "cross-sell": ["cross-sell"], "new-places": ["new-places"], tour: ["heads-up", "guided-tour", "signpost"], templates: ["festival-templates"],
    teaser: ["teaser-card", "teaser-email"], "new-label": ["new-places", "in-moment"], "one-tip": ["in-moment"], retention: ["next-step", "cross-sell"],
  };
  const tpById = (id) => TOUCHPOINTS.find((t) => t.id === id);
  V1.momentsOf = (k) => (SHOWS[k.id] || []).map(tpById).filter(Boolean);
  V1.madeIn = (tpId) => Object.keys(SHOWS).filter((id) => SHOWS[id].includes(tpId));
  const SURFACE = { home: "On the home", inbox: "Email", phone: "Phone", social: "Social", web: "Web" };
  V1.placeLine = (k) => {
    const ms = V1.momentsOf(k);
    if (!ms.length) return V1.WHERE[V1.cat(k).where].name;
    const surfaces = [...new Set(ms.map((m) => SURFACE[m.where]))].join(", ");
    return `${surfaces} · ${ms.map((m) => m.name).join(", ")}`;
  };
  V1.placesHtml = (l, k) => {
    const ms = V1.momentsOf(k);
    const rows = ms.length
      ? ms.map((m) => `<a class="pl-m" href="#/l/${l.id}/preview/${m.id}"><span class="tile sm">${icon(WHERE[m.where].icon, 13)}</span><span class="grow"><b>${esc(m.name)}</b><span class="faint">${esc(SURFACE[m.where])} · ${esc(m.when)} · ${esc(m.who)}</span></span><span class="pl-see">See it ${icon("chevR", 13)}</span></a>`).join("")
      : `<div class="pl-m"><span class="tile sm">${icon(V1.WHERE[V1.cat(k).where].icon, 13)}</span><span class="grow"><b>${esc(V1.WHERE[V1.cat(k).where].name)}</b><span class="faint">${esc(V1.cat(k).what)}</span></span></div>`;
    return `<div class="pl"><h3>Where people see it</h3>${rows}</div>`;
  };

  /* The same places as one line of links, for a facts list: a moment named like the touchpoint shows only its surface. */
  V1.placesInline = (l, k) => {
    const ms = V1.momentsOf(k);
    if (!ms.length) return esc(V1.WHERE[V1.cat(k).where].name);
    return ms.map((m) => {
      const same = m.name.toLowerCase() === k.name.toLowerCase();
      return `<a class="pl-in" href="#/l/${l.id}/preview/${m.id}">${same ? esc(SURFACE[m.where]) : `${esc(m.name)}<span class="faint"> · ${esc(SURFACE[m.where])}</span>`}${icon("chevR", 12)}</a>`;
    }).join("");
  };

  /* ── Words we use: flag the words the product doesn't use, with a one-click fix ── */
  const rx = (w) => new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi");
  V1.vocab = (text) => {
    const out = [];
    for (const w of WORDS) for (const n of w.not) if (rx(n).test(String(text || ""))) out.push({ not: n, say: w.say });
    return out;
  };
  V1.vocabHtml = (text, scope, l, i, k) => {
    const hits = V1.vocab(text);
    if (!hits.length) return "";
    return `<div class="vf">${hits.map((h) => `<span>Say “${esc(h.say)}”, not “${esc(h.not)}”<button class="vf-fix" data-act="v1VocabFix" data-scope="${scope}" data-l="${l}" data-i="${i}" data-k="${k}" data-not="${esc(h.not)}" data-say="${esc(h.say)}">Fix</button></span>`).join("")}</div>`;
  };
  const swap = (text, not, say) => String(text).replace(rx(not), (m) => (m[0] === m[0].toUpperCase() ? say[0].toUpperCase() + say.slice(1) : say));
  ACT.v1VocabFix = (el) => {
    const { scope, l, i, k, not, say } = el.dataset;
    if (scope === "copy") { const c = sharedCopy(launchById(l) || V1.reqDraft()); (S.copy[l] ||= {})[k] = swap(c[k], not, say); }
    else {
      const L = launchById(l), K = kitFor(L).find((x) => x.id === i) || V1.allItems(L).find((x) => x.id === i);
      const f = KIT.fieldsFor(L, K).find((x) => x.key === k);
      S.kitX.fields[`${l}:${i}:${k}`] = swap(KIT.valOf(L, K, f), not, say);
    }
    toast(`Changed “${not}” to “${say}”`);
  };
  /* While typing in a touchpoint field: keep the check and the "Changed here" note current without a redraw. */
  const kitField = IN.kitField;
  IN.kitField = (el, e) => {
    const r = kitField(el, e);
    const box = document.querySelector(`[data-vocab="${el.dataset.k}"]`);
    if (box) box.innerHTML = V1.vocabHtml(el.value, "kit", el.dataset.l, el.dataset.i, el.dataset.k);
    const own = document.querySelector(`[data-own="${el.dataset.k}"]`);
    if (own && !own.innerHTML) own.innerHTML = `Changed here · <button class="kf-reset" data-act="kitReset" data-key="${el.dataset.l}:${el.dataset.i}:${el.dataset.k}">Use shared</button> · `;
    return r;
  };
  V1.vocabSummary = (l) => {
    let n = 0;
    const c = sharedCopy(l);
    copyFields(l).forEach((f) => (n += V1.vocab(c[f.key]).length));
    kitFor(l).forEach((k) => KIT.fieldsFor(l, k).forEach((f) => { if (S.kitX.fields[`${l.id}:${k.id}:${f.key}`] != null) n += V1.vocab(KIT.valOf(l, k, f)).length; }));
    return n ? `<span class="vf-sum">${plural(n, "word")} to change to the product's words</span>` : `<span class="faint">${icon("check", 13)} In the product's words</span>`;
  };

  /* ── The level test, in New launch ── */
  const fromTicks = (t) => {
    const any = (lv) => LEVELS[lv].boxes.some((_, i) => t[`${lv}${i}`]);
    const all = (lv) => LEVELS[lv].boxes.every((_, i) => t[`${lv}${i}`]);
    return all("big") ? "big" : any("feature") || any("big") ? "feature" : any("improvement") ? "improvement" : null;
  };
  V1.levelTest = (r) => {
    r.ticks ||= { feature0: true };
    r.testLevel = fromTicks(r.ticks);
    if (!r.manual) r.level = r.testLevel || "feature";
    const col = (lv) => `<div class="lt-col ${r.level === lv ? "on" : ""}"><b>${LEVELS[lv].name}</b><span class="faint">${LEVELS[lv].rule === "ticks all" ? "Ticks all of these" : "Ticks any of these"}</span>
      ${LEVELS[lv].boxes.map((b, i) => `<label class="check"><input type="checkbox" data-in="v1LvTick" data-k="${lv}${i}" ${r.ticks[`${lv}${i}`] ? "checked" : ""}><span>${esc(b)}</span></label>`).join("")}</div>`;
    return `<p class="muted" style="margin:-6px 0 12px">Tick what's true. It gets the highest level whose boxes it ticks.</p>
      <div class="lt">${["big", "feature", "improvement"].map(col).join("")}</div>
      <div class="lt-res"><b>${r.level ? `It's ${r.level === "improvement" ? "an" : "a"} ${LEVELS[r.level].name}` : "Level to decide"}</b>
        <span class="faint">${r.manual ? `Set by the team; the test says ${r.testLevel ? LEVELS[r.testLevel].name : "nothing yet"}` : "From the test"} · ${V1.pbLevelItems(r.level || "feature").length} touchpoints suggested</span>
        <span class="grow"></span>${r.manual ? `<button class="btn sm ghost" data-act="v1LvAuto">Use the test</button>` : `<span class="lt-dis">The team disagrees: ${["big", "feature", "improvement"].filter((x) => x !== r.level).map((x) => `<button class="tchip sm" data-act="v1LvSet" data-lv="${x}">${LEVELS[x].name}</button>`).join("")}</span>`}</div>`;
  };
  IN.v1LvTick = (el) => { S.req.ticks[el.dataset.k] = el.checked; S.req.picks = null; return true; };
  ACT.v1LvSet = (el) => { S.req.level = el.dataset.lv; S.req.manual = true; S.req.picks = null; };
  ACT.v1LvAuto = () => { S.req.manual = false; S.req.picks = null; };
  V1.levelLog = (r, l) => {
    if (r.kind === "festival") return;
    V1.logOf(l).push({ ...V1.actor(), what: `Set the level to ${LEVELS[r.level].name}`, why: `The playbook means it when: ${LEVELS[r.level].boxes.join("; ").toLowerCase()}` });
  };

  /* ── Festival chances near a launch ── */
  S.festDis ||= {};
  V1.festTodos = (l) => {
    const d = launchDate(l);
    if (!d || l.kind === "festival") return [];
    const t = V1.target(l);
    return FESTIVALS.filter((f) => {
      const n = daysFrom(d, parseISO(f.date));
      if (Math.abs(n) > 10 || n === 0 || S.festDis[`${l.id}|${f.date}`]) return false;
      if (!(t.regions.includes("Global") || f.where === "Everywhere" || t.regions.some((g) => f.where.includes(g)))) return false;
      return !LAUNCHES.some((x) => x.kind === "festival" && launchDate(x) && Math.abs(daysFrom(launchDate(x), parseISO(f.date))) <= 3);
    }).slice(0, 2).map((f) => {
      const n = daysFrom(d, parseISO(f.date));
      return { t: `${f.name} is ${Math.abs(n)} days ${n > 0 ? "after" : "before"} launch`, sub: `A chance for a festive touch (${f.where})`, tone: "info",
        btn: `<span class="row" style="gap:4px"><button class="btn sm ghost" data-act="v1FestNo" data-k="${l.id}|${f.date}">Dismiss</button><button class="btn sm" data-act="v1PlanFest" data-name="${esc(f.name)}" data-date="${f.date}">Plan it</button></span>` };
    });
  };
  ACT.v1FestNo = (el) => { S.festDis[el.dataset.k] = true; };
  /* Plan it: start a festival launch for that day, name and date filled in. */
  ACT.v1PlanFest = (el) => { V1.prefill = { kind: "festival", name: `${el.dataset.name} on Emergent`, date: el.dataset.date, step: 0 }; go("#/new"); return false; };

  /* ── Report counts in the home header ── */
  V1.reportLine = () => `<button class="linkish" data-act="modal" data-modal="report" title="Open the weekly report">Live now ${outNow().length} · Next 2 weeks ${comingSoon().length} · Below target ${belowTarget().length} · Late ${needsYou().length}</button>`;

  /* ── The playbook: the touchpoints plans come from, how they're used, and where people see them ── */
  const ALL_ON = { aud: "rollout", rollout: "1/16", plans: ["pro", "teams"], plat: ["web", "mobile"], regions: ["US"] };
  function catalogue(kind) {
    const id = kind === "festival" ? "__pbf" : "__pb";
    S.target[id] = ALL_ON;
    const items = V1.allItems({ id, name: "Playbook", kind, level: kind === "festival" ? "festival" : "big", date: toISO(addDays(TODAY, 60)) });
    delete S.target[id];
    return kind === "festival" ? items.filter((k) => FESTIVAL_KIT.some((f) => f.id === k.id)) : items;
  }
  V1.pbCatalogue = (kind) => catalogue(kind); // the simple playbook (v1zzz-pb.js) reads the same lists
  // Everything one level's plan can hold (a touchpoint made for Improvement only is in Improvement's, not Big's).
  V1.pbLevelAll = (lv) => {
    S.target.__pbl = ALL_ON;
    const items = V1.allItems({ id: "__pbl", name: "Playbook", kind: "feature", level: lv, date: toISO(addDays(TODAY, 60)) });
    delete S.target.__pbl;
    return items;
  };
  const RULE = { "Staged rollout": "When rolling out", Mobile: "When on mobile", "Paid plans only": "When paid plans only", Regional: "When regional" };
  function levelsOf(k) {
    const t = KIT_TEMPLATE.find((x) => x.id === k.id);
    if (t) return t.before.map((b) => (b == null ? "-" : "y"));
    return null;
  }
  S.pbView ??= "touchpoints";
  const prevPb = SCREENS.playbook;
  /* The playbook: the rules plans are made from, one level at a time. It sets rules; it doesn't track launches
     (that's Launches and My items), so there's no usage or lateness here. A touchpoint's user moments live in its
     drawer, drawn as the product shows them. */
  const PB_LEVELS = [["big", "Big launch", 0], ["feature", "Feature", 1], ["improvement", "Improvement", 2], ["festival", "Festival", -1]];
  S.pbLevel ||= "big";
  S.pbView = ["grid", "list"].includes(store.get("pbView")) ? store.get("pbView") : "grid";
  ACT.v1PbView = (el) => { S.pbView = el.dataset.v; store.set("pbView", S.pbView); };
  ACT.v1PbLevel = (el) => { S.pbLevel = el.dataset.v; };
  /* Priority is a playbook rule, not a choice per launch: the level decides it, so a Big launch outranks an
     Improvement everywhere (who goes first on a shared day, the order on Overview). Shared with the team. */
  const PRIO_DEFAULT = { big: "P0", festival: "P0", feature: "P1", improvement: "P2" };
  S.prioByLevel ||= { ...PRIO_DEFAULT };
  V1.prioOfLevel = (lv) => (S.prioByLevel && S.prioByLevel[lv]) || PRIO_DEFAULT[lv] || "P1";
  ACT.v1PbPrio = (el) => {
    const lv = S.pbLevel, was = V1.prioOfLevel(lv), to = el.dataset.p; if (was === to) return false;
    S.prioByLevel = { ...S.prioByLevel, [lv]: to };
    const name = (PB_LEVELS.find(([k]) => k === lv) || [, lv])[1];
    S.pbLog.push({ id: "priority", ...V1.actor(), what: `${name} is now ${to} (was ${was})` });
    toast(`${name} launches are ${to} from now on`);
  };
  SCREENS.playbook = (r) => {
    if (!isV1()) return prevPb(r);
    const seg = `<div class="seg">${PB_LEVELS.map(([k, v]) => `<button data-act="v1PbLevel" data-v="${k}" aria-pressed="${S.pbLevel === k}">${v}</button>`).join("")}</div>`;
    const can = V1.canEditRules();
    return `<div class="page v1p">
      ${V1.head({ title: "The playbook", meta: "The rules every launch's plan is made from. Pick a level to see what it gets.", action: V1.pbModeBar ? V1.pbModeBar() : "" })}
      ${V1.pbExplain && !can ? V1.pbExplain() : ""}
      <div class="pb2-bar">${seg}<span class="pb-right">
        ${can ? `<button class="btn pb-cpadd" data-act="v1CpNew">${icon("plus", 15)} Add checkpoint</button>` : ""}
        <span class="seg pb-view" role="group" aria-label="View">${[["grid", "Grid"], ["list", "List"]].map(([v, t]) => `<button data-act="v1PbView" data-v="${v}" aria-pressed="${S.pbView === v}" aria-label="${t}">${icon(v, 16)}<span class="tip" role="tooltip">${t}</span></button>`).join("")}</span></span></div>${prioRow(can)}${touchpoints(r.sub)}</div>`;
  };
  const PRIO_SAY = { P0: "goes first when launches share a day", P1: "goes after any P0 on a shared day", P2: "gives way to P0 and P1 launches" };
  function prioRow(can) {
    const lv = S.pbLevel, p = V1.prioOfLevel(lv), name = (PB_LEVELS.find(([k]) => k === lv) || [, lv])[1];
    return `<div class="pb-prio"><span class="grow"><b>Priority</b><span class="faint">Every ${esc(name.toLowerCase())} is ${p}: it ${PRIO_SAY[p]}.</span></span>
      ${can ? `<span class="seg" role="group" aria-label="Priority for ${esc(name)}">${["P0", "P1", "P2"].map((x) => `<button data-act="v1PbPrio" data-p="${x}" aria-pressed="${p === x}">${x}</button>`).join("")}</span>` : `<span class="nl-p pb-p">${p}</span>`}</div>`;
  }

  /* The board: one column per checkpoint, left to right in the order users meet them, each touchpoint a card
     with what users see. It's the same grouping a launch's plan uses, so the playbook reads like a plan. */
  const SPAN = { before: "Until launch", launch: "The day", after: "From the day after", team: "Ready for Support and Marketing" };
  V1.pbLevelItems = (lv) => {
    if (lv === "festival") return catalogue("festival");
    const i = { big: 0, feature: 1, improvement: 2 }[lv];
    return V1.pbLevelAll(lv).filter((k) => { const t = KIT_TEMPLATE.find((x) => x.id === k.id); return t && t.before[i] != null; });
  };
  function touchpoints(sub) {
    const [key, name, idx] = PB_LEVELS.find(([k]) => k === S.pbLevel) || PB_LEVELS[0];
    const fest = key === "festival";
    const feat = catalogue("feature"), festK = catalogue("festival");
    const tpl = (k) => KIT_TEMPLATE.find((x) => x.id === k.id);
    const inLevel = fest ? festK : V1.pbLevelAll(key).filter((k) => { const t = tpl(k); return t && t.before[idx] != null; });
    const extras = fest ? [] : V1.pbLevelAll(key).filter((k) => !tpl(k));
    const readyOf = (k) => { const t = !fest && tpl(k); return t ? t.before[idx] : fest ? (FESTIVAL_KIT.find((f) => f.id === k.id) || k).before : k.before; };
    const days = (b) => (b < 0 ? `${-b} day${b < -1 ? "s" : ""} after` : b === 0 ? "launch day" : `${b} day${b > 1 ? "s" : ""} before`);
    const l = launchById("github") || SAMPLE;
    const thumb = (k) => {
      const ms = V1.momentsOf(k), c = V1.cat(k);
      if (k.track === "int") return `<span class="pbc-pv"><span class="pc-ic">${icon((V1.pbItem(k.id) || {}).ic || "users", 16)}</span></span>`; // a team step has nothing for users to see
      return `<span class="pbc-pv">${ms.length && window.pvFrame ? window.pvFrame(l, ms[0]) : window.pvGeneric ? window.pvGeneric(l, c.where, { title: k.name, body: c.what }) : ""}</span>`;
    };
    const tag = (k) => (V1.isCustomTp(k.id) ? `<span class="chip pb2-ed">Yours</span>` : S.rules && S.rules[k.id] ? `<span class="chip pb2-ed">Edited</span>` : "");
    const whenOf = (k) => { const c = V1.cat(k); return c.team && !k.track ? "For the team" : V1.outWords(k, c.out); };
    const subOf = (k, extra) => { const b = readyOf(k); return extra ? (k.optional ? "Optional · added by hand" : RULE[k.why] || k.why || "When it fits") : b == null ? "" : `Ready ${days(b)}`; };
    const gcard = (k, extra) => `<a class="pbg-card ${sub === k.id ? "on" : ""}" href="#/playbook/${k.id}">
        <span class="pbg-pv">${thumb(k).replace('class="pbc-pv"', 'class="pbg-in"')}</span>
        <span class="pbg-b"><span class="pbg-t"><b>${esc(k.name)}</b>${tag(k)}</span>
          <span class="pbg-m">${icon(V1.WHERE[V1.cat(k).where].icon, 14)}<span>${esc(whenOf(k))} · ${esc(k.owner)}</span></span>${subOf(k, extra) ? `<span class="pbg-r faint">${esc(subOf(k, extra))}</span>` : ""}</span></a>`;
    const lrow = (k, extra) => `<a class="pb3-row ${sub === k.id ? "on" : ""}" href="#/playbook/${k.id}">
        <span class="tile sm">${icon(V1.WHERE[V1.cat(k).where].icon, 14)}</span>
        <span class="pp-t"><b>${esc(k.name)} ${tag(k)}</b><span class="faint ellipsis">${esc(extra ? subOf(k, true) : V1.placeLine(k))}</span></span>
        <span class="pb3-c">${esc(whenOf(k))}</span>
        <span class="pb3-c">${esc(readyOf(k) == null ? "–" : days(readyOf(k)).replace(/^./, (c) => c.toUpperCase()))}</span>
        <span class="pb3-c">${esc(k.owner)}</span>
        <span class="pb3-c faint">${esc(V1.stopsOf(k.id) || "–")}</span></a>`;
    const card = (k, extra) => {
      const c = V1.cat(k), b = readyOf(k);
      return `<a class="pbc ${sub === k.id ? "on" : ""}" href="#/playbook/${k.id}">
        ${thumb(k)}
        <span class="pbc-b">
          <span class="pbc-t"><b>${esc(k.name)}</b>${V1.isCustomTp(k.id) ? `<span class="chip pb2-ed">Yours</span>` : S.rules && S.rules[k.id] ? `<span class="chip pb2-ed">Edited</span>` : ""}</span>
          <span class="pbc-m">${icon(V1.WHERE[c.where].icon, 12)} ${esc(c.team ? "For the team" : rel(c.out))} · ${esc(k.owner)}</span>
          <span class="pbc-r faint">${extra ? esc(k.optional ? "Optional · added by hand" : RULE[k.why] || k.why || "When it fits") : b == null ? "" : `Ready ${esc(days(b))}`}</span>
        </span></a>`;
    };
    const phases = V1.phases(key);
    const phaseOf = (k) => { const c = V1.cat(k); return V1.cpOf(c.out, key, c.team); };
    const outFor = (cp) => (cp.team ? -7 : cp.day == null ? Math.min(-14, ...phases.filter(([, , c]) => !c.team && c.day != null).map(([, , c]) => c.day - 7)) : cp.day);
    const can = V1.canEditRules();
    const cols = phases.map(([pk, pn, cp]) => [pk, pn, inLevel.filter((k) => phaseOf(k) === pk).sort((a, b) => V1.cat(a).out - V1.cat(b).out), cp]);
    // Grid: each checkpoint a section of three-up cards with what users see. List: the same, as rule rows.
    // Each checkpoint: its name, its one-line note, and a menu to rename, re-describe, move or remove it.
    // Name and its count on one line, split by a hairline; the one-line note under them.
    const secHead = (pk, pn, n, cp) => `<div class="pbg-h"><span class="grow pbg-stack"><span class="pbg-tl"><b>${esc(pn)}</b><i class="pbg-div" aria-hidden="true"></i><span class="faint tnum">${n}</span></span>${cp && cp.note ? `<span class="faint">${esc(cp.note)}</span>` : ""}</span>
        ${cp && can ? `<button class="btn sm ghost pbg-edit" data-act="v1CpEdit" data-id="${pk}">Edit</button>` : ""}</div>`;
    const addBtn = (pk, cp, cls) => (can ? `<button class="${cls}" data-act="v1TpAdd" data-cp="${pk}" data-out="${outFor(cp)}">${icon("plus", 16)}<span>Add touchpoint</span></button>` : "");
    const addCp = (cls) => (can ? `<button class="${cls}" data-act="v1CpNew">${icon("plus", 16)}<span>Add a checkpoint</span></button>` : "");
    const gridView = () => cols.map(([pk, pn, xs, cp]) => `<section class="pbg-sec">${secHead(pk, pn, xs.length, cp)}<div class="pbg">${xs.map((k) => gcard(k)).join("")}${addBtn(pk, cp, "pbg-add")}</div></section>`).join("")
      + (extras.length ? `<section class="pbg-sec pbg-extra"><div class="pbg-h"><span class="grow pbg-stack"><span class="pbg-tl"><b>Added when it fits</b><i class="pbg-div" aria-hidden="true"></i><span class="faint tnum">${extras.length}</span></span><span class="faint">Any level gets these when the launch needs them</span></span></div><div class="pbg">${extras.map((k) => gcard(k, true)).join("")}</div></section>` : "");
    const listView = () => `<section class="card pbl">
        <div class="pb3-head faint"><span></span><span>Touchpoint · where people see it</span><span>Reaches users</span><span>Ready by</span><span>Made by</span><span>Stops when</span></div>
        ${cols.map(([pk, pn, xs, cp]) => `<div class="pg">${secHead(pk, pn, xs.length, cp)}${xs.map((k) => lrow(k)).join("") || `<p class="pbcol-none faint">Nothing here yet</p>`}${addBtn(pk, cp, "pbl-add")}</div>`).join("")}
        ${extras.length ? `<div class="pg"><div class="pbg-h"><span class="grow pbg-stack"><span class="pbg-tl"><b>Added when it fits</b><i class="pbg-div" aria-hidden="true"></i><span class="faint tnum">${extras.length}</span></span><span class="faint">Any level, when the launch needs them</span></span></div>${extras.map((k) => lrow(k, true)).join("")}</div>` : ""}
      </section>`;
    const L = LEVELS[key];
    const def = fest ? `<span class="faint">A season or event the product dresses up for, with its own kit.</span>`
      : `<span class="faint">${key === "big" ? "Ticks all of these:" : "Ticks any of these:"}</span> ${L.boxes.map((b) => esc(b.replace(/^Or (\w)/, (_, c) => c.toUpperCase()))).join(" · ")}`;
    const all = [...feat, ...festK];
    const pick = sub === "__new" ? (S.ruleEdit && S.ruleEdit.isNew ? { id: "__new", name: S.ruleEdit.d.name || "New touchpoint", owner: S.ruleEdit.d.owner } : null) : sub && all.find((k) => k.id === sub);
    if (sub === "__new" && !pick) setTimeout(() => { if (location.hash === "#/playbook/__new") location.hash = "#/playbook"; });
    return `<div class="pb3-def"><b>${name}</b><span class="tnum">${plural(inLevel.length, "touchpoint")}</span>${def}</div>
      ${S.pbView === "list" ? listView() : gridView()}
      <section class="card pb3-rules"><div class="ch"><h2>Every launch follows these</h2></div>
        <div class="pb3-rl">${RULES.map((x) => `<div><b>${esc(x.t)}</b><span class="muted">${esc(x.d)}</span></div>`).join("")}</div></section>
      ${pick ? panel(pick) : ""}`;
  }
  const rel = (o) => (o === 0 ? "Launch day" : `${Math.abs(o)} day${Math.abs(o) > 1 ? "s" : ""} ${o < 0 ? "before" : "after"}`);
  /* The drawer leads with what users see: each place this touchpoint shows up, drawn as the product shows it,
     in the example launch's words (or a stand-in feature when there's no example). */
  S.pbPv ||= {};
  ACT.v1PbPv = (el) => { S.pbPv[el.dataset.k] = el.dataset.m; };
  const SAMPLE = { id: "sample", name: "Your feature", icon: "✨", kind: "feature", level: "feature" };
  V1.pbPreview = (k, ms) => {
    if (!ms.length) {
      const l = launchById("github") || SAMPLE, c = k.id === "__new" ? { where: S.ruleEdit.d.where, what: S.ruleEdit.d.what } : V1.cat(k);
      return `<div class="pbv"><h3>Where people see it</h3><div class="pbv-frame">${window.pvGeneric ? window.pvGeneric(l, c.where, { title: k.name, body: c.what }) : ""}</div>
        <p class="faint pbv-cap">${esc(V1.WHERE[c.where].name)}${c.what ? ` · ${esc(c.what)}` : ""} · ${l === SAMPLE ? "shown with a stand-in feature" : `shown with ${esc(l.name)}`}</p></div>`;
    }
    const m = ms.find((x) => x.id === S.pbPv[k.id]) || ms[0];
    const l = launchById("github") || SAMPLE;
    const tabs = ms.length > 1 ? `<div class="pbv-tabs hscroll">${ms.map((x) => `<button class="chip-btn" data-act="v1PbPv" data-k="${k.id}" data-m="${x.id}" aria-pressed="${x.id === m.id}">${icon(WHERE[x.where].icon, 12)} ${esc(x.name)}</button>`).join("")}</div>` : "";
    return `<div class="pbv"><h3>Where people see it</h3>${tabs}
      <div class="pbv-frame">${window.pvFrame ? window.pvFrame(l, m) : ""}</div>
      <p class="faint pbv-cap">${esc(SURFACE[m.where])} · ${esc(m.when)} · ${esc(m.who)} · stops: ${esc(m.stops)}${l === SAMPLE ? " · shown with a stand-in feature" : ` · shown with ${esc(l.name)}`}</p></div>`;
  };
  function panel(k) {
    const isNew = k.id === "__new";
    const ms = isNew ? [] : V1.momentsOf(k);
    const c = isNew ? { where: S.ruleEdit.d.where, what: S.ruleEdit.d.what, out: S.ruleEdit.d.out, phase: "" } : V1.cat(k);
    const t = KIT_TEMPLATE.find((x) => x.id === k.id), inFest = FESTIVAL_KIT.find((x) => x.id === k.id);
    const ready = t ? t.before.map((b, i) => (b == null ? null : `${["Big", "Feature", "Improvement"][i]} ${b}d before`)).filter(Boolean).concat(inFest && inFest.custom ? [`Festival ${inFest.before}d before`] : []).join(" · ") : `${k.before} days before`;
    const suggested = t ? ["Big launch", "Feature", "Improvement"].filter((_, i) => t.before[i] != null).concat(inFest && inFest.custom ? ["Festival"] : []).join(", ") || "No level" : k.optional ? "Optional: added by hand" : RULE[k.why] || k.why || "Festival kit";
    const facts = isNew ? "" : `<dl class="kv pp-kv"><dt>Reaches users</dt><dd>${esc(c.team ? `For the team, ${rel(c.out).toLowerCase()}` : rel(c.out))}</dd><dt>Ready by</dt><dd>${esc(ready)}</dd><dt>Made by</dt><dd>${esc(k.owner)}</dd><dt>Stops when</dt><dd>${esc(V1.stopsOf(k.id) || "–")}</dd><dt>Suggested</dt><dd>${esc(suggested)}</dd></dl>`;
    return `<a class="pp-scrim" href="#/playbook" ${isNew ? 'data-act="v1RuleCancel"' : ""} aria-label="Close"></a>
      <aside class="drawer pp" role="dialog" aria-label="${esc(k.name)}">
        <div class="pp-head"><span class="tile">${icon(V1.WHERE[c.where].icon, 18)}</span><div class="grow"><b>${esc(k.name)}</b><div class="faint">${esc(c.what || (isNew ? "Fill it in, and new plans for its levels will suggest it" : ""))}</div></div>${isNew ? "" : V1.ruleBtn ? V1.ruleBtn(k) : ""}${isNew ? `<button class="btn sm" data-act="v1RuleCancel">Close</button>` : `<a class="btn sm" href="#/playbook">Close</a>`}</div>
        <div class="pp-body">${S.ruleEdit && S.ruleEdit.id === k.id && V1.rulesEditor ? V1.rulesEditor(k) : ""}
          ${V1.pbPreview(k, ms)}
          ${facts}
          ${!(S.ruleEdit && S.ruleEdit.id === k.id) && V1.rulesEditor ? `<div class="pb-hist">${V1.rulesEditor(k)}</div>` : ""}
        </div>
      </aside>`;
  }

})();
