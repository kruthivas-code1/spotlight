/* A launch's page, three tabs instead of five (25 Nov). Each thing shows once:
   - Overview is the leadership summary on one screen: one status line with the reason, the dates, one ready
     bar split by team, what needs action (with its buttons for whoever can act) and the results headline;
     before launch, Results is one line saying when it starts. The rollout and who it's for move to the header line.
   - Plan is the team's work: every touchpoint once (List, or Previews as a gallery); a touchpoint's drawer has
     its preview and its own words; Words edits the launch's shared words. It takes in Content and Preview.
   - Results stays as it was.
   The previous five tabs stay one switch away: ⌘K › This launch › Layout. */
(() => {
  if (typeof isV1 !== "function") return;
  S.lpLook = store.get("lpLook") === "previous" ? "previous" : "new";
  S.lpView ||= {};
  const prev = SCREENS.launch;
  const PV_SKIP = ["support-brief", "translations", "rollout-note", "pricing"]; const noPv = (k) => PV_SKIP.includes(k.id) || V1.isInt(k);

  /* What needs action: the old To do, with names instead of a pointer to the Teams card. */
  /* Needs action, only when a person has to decide (27 Nov). New launch settles the rest before a launch exists (its
     size, its day check, the message budget), Linear reminds the teams of their own dates, and the brief sends itself.
     What's left is rare: a clash that appeared after planning, no day yet, launch-day work that won't be ready, a week
     pushed over the message limit by a later change, a rollout with results below target, a team's request for more
     time, and a touchpoint that missed its day. Editors and admins only. */
  function todos(l) {
    if (V1.isMember && V1.isMember()) return [];
    const out = [], kit = kitFor(l), c = conflictFor(l), d = launchDate(l), until = d ? daysFrom(TODAY, d) : null;
    if (!d && !l.rollout && l.kind !== "festival") out.push({ t: "No launch day yet", sub: "Teams plan their dates from it", btn: `<button class="btn sm" data-act="planEdit" data-id="${l.id}">Pick a day</button>` });
    if (c && !c.resolved) out.push({ t: `Another launch reaches the same people on ${fmtDay(c.date)}`, sub: "Say which goes first, or move one", btn: `<a class="btn sm" href="#/l/${l.id}/plan">Decide</a>` });
    const dayLate = d && until >= 0 && until <= 3 ? kit.filter((k) => k.late && V1.cat(k).out === 0) : []; // only what goes out on the day itself
    if (dayLate.length) out.push({ t: `${plural(dayLate.length, "touchpoint")} won't be ready for launch day`, sub: `${dayLate.slice(0, 2).map((k) => k.name).join(", ")}${dayLate.length > 2 ? ` and ${dayLate.length - 2} more` : ""}: move the day, or launch without them`, btn: `<a class="btn sm" href="#/l/${l.id}/plan">Open the plan</a>` });
    if (V1.workTodos) out.push(...V1.workTodos(l)); // a team asks for more time, or something meant to be out isn't: only a person can answer
    const busy = V1.health(l).reasons.find((x) => x.href === "#/budget");
    if (busy && d && until >= 0) out.push({ t: "Over the message limit that week", sub: "A later change pushed it over; move one message", btn: S.mbPage === "page" ? `<a class="btn sm" href="#/budget">See the budget</a>` : `<button class="btn sm" data-act="v1GoWeek" data-week="${toISO(mondayOf(d))}">See that week</button>` });
    const below = RESULTS[l.id] ? RESULTS[l.id].metrics.filter((m) => m.value != null && m.value < m.target) : [];
    if (l.rollout && below.length) out.push({ t: `${plural(below.length, "result")} below target`, sub: `Keep the rollout at ${l.rollout}, or widen it anyway`, btn: `<a class="btn sm" href="#/l/${l.id}/results">See results</a>` });
    return out;
  }

  /* ── Overview: the leadership summary ── */
  function overview(l) {
    const h = V1.health(l), d = launchDate(l), kit = kitFor(l), ok = kit.filter((k) => k.status === "approved").length, late = kit.filter((k) => k.late).length;
    const viewer = V1.isMember && V1.isMember();
    const reason = h.reasons[0] && h.reasons[0].t;
    const head = reason ? `${reason}${h.reasons.length > 1 ? `, and ${plural(h.reasons.length - 1, "more thing")}` : ""}` : h.status === "none" ? "No launch day yet. It gets a health once it has one." : l.rollout ? "Rolling out with nothing late." : "Everything is on track.";
    const next = kit.map((k) => ({ k, t: V1.outDate(l, k) })).filter((x) => x.t && daysFrom(TODAY, x.t) >= 0 && !V1.cat(x.k).team).sort((a, b) => a.t - b.t)[0];
    const cell = (label, value, sub = "", tone = "") => `<div class="lo-c"><span class="lo-cl">${label}</span><b class="tnum ${tone}">${value}</b>${sub ? `<span class="lo-cs">${sub}</span>` : ""}</div>`;
    const status = `<section class="card lo-st ${h.status}">
      <div class="lo-sh"><b>${esc(head)}</b>${h.reasons.length ? `<button class="linkish" data-act="modal" data-modal="v1HealthHow">How health is decided</button>` : ""}</div>
      <div class="lo-cells">
        ${cell(l.rollout ? "Rolling out" : "Launch day", l.rollout ? `At ${esc(l.rollout)}` : d ? fmtDay(d) : "Not set", l.rollout ? "To the rest after results" : d ? esc(inDays(d)) : "")}
        ${cell("People see next", next ? esc(next.k.name) : !d && !l.rollout ? "Not yet" : "Everything's out", next ? `${fmtDay(next.t)} · ${esc(inDays(next.t))}` : !d && !l.rollout ? "Dates come with the launch day" : "")}
        ${cell("Ready", `${ok} of ${kit.length}`, "", ok === kit.length ? "good-ink" : "")}
        ${cell("Late", late ? String(late) : "None", late ? "See them in the plan" : "", late ? "late-ink" : "")}
      </div>
    </section>`;
    // The day before and the day itself: what goes out, and whether it's ready.
    const until = d ? daysFrom(TODAY, d) : null, dayKs = until === 0 || until === 1 ? kit.filter((k) => V1.cat(k).out === 0) : [], dayReady = dayKs.filter((k) => k.status === "approved").length;
    const day = dayKs.length ? `<section class="card lo-day"><div class="ch"><h2>Going out ${until === 0 ? "today" : "tomorrow"}</h2><span class="tnum ${dayReady === dayKs.length ? "good-ink" : "late-ink"}">${dayReady} of ${dayKs.length} ready</span></div>
      <div class="lo-dl">${dayKs.map((k) => `<a class="lo-dr" href="#/l/${l.id}/plan/${k.id}"><span class="tile sm">${icon(V1.WHERE[V1.cat(k).where].icon, 13)}</span><span class="grow ellipsis">${esc(k.name)}</span>${V1.itemSt(k)}</a>`).join("")}</div></section>` : "";
    /* Needs action and Results stand side by side at one height, about six rows each; longer lists scroll inside
       their card, with a fade at the foot while there's more below. Each has a state for nothing to show. */
    /* 9 Dec: one layout for every launch. The status card, then Needs action and Results side by side at one height.
       Each card has one shape for every state: a header, then either its rows or a state block (an icon, a line that
       says why, and what to do), then a short list under a small heading. Nothing repeats the health; the header has it. */
    const res = RESULTS[l.id];
    const isOut = !!(l.rollout || (d && until < 0));
    const mineOnly = (k) => !viewer || !S.role || S.role === "All teams" || k.owner === S.role;
    const team = viewer && S.role && S.role !== "All teams" ? S.role : "";
    // Results below target are the Results card's to show; Needs action doesn't repeat them.
    const list = todos(l).filter((x) => !/result.*below target/.test(x.t));
    const state = (ic, tone, title, line, btn = "") => `<div class="lo-es ${tone}"><span class="lo-es-ic">${icon(ic, 16)}</span><span class="grow"><b>${esc(title)}</b><span>${line}</span></span>${btn}</div>`;
    const box = (cls, title, sub, right, body) => `<section class="card lo-box ${cls}"><div class="ch"><span class="grow"><h2>${title}</h2><span class="faint">${sub}</span></span>${right || ""}</div>${body}</section>`;

    // Needs action: decisions, or a state that says why there are none; then what goes out next.
    const soon = kit.map((k) => ({ k, t: V1.outDate(l, k) })).filter((x) => x.t && daysFrom(TODAY, x.t) >= 0 && !V1.cat(x.k).team && mineOnly(x.k)).sort((a, b) => a.t - b.t).slice(0, 4);
    const soonRow = ({ k, t }) => `<a class="lo-nx" href="#/l/${l.id}/plan/${k.id}"><span class="tile sm">${icon(V1.WHERE[V1.cat(k).where].icon, 13)}</span><span class="grow"><b class="ellipsis">${esc(k.name)}</b><span class="faint">${esc(k.owner)}</span></span><span class="faint tnum">${fmtDay(t)}</span>${V1.itemSt(k)}</a>`;
    const needRow = (x) => `<div class="td-row"><span class="grow"><b>${esc(x.t)}</b>${x.sub ? `<span class="faint">${esc(x.sub)}</span>` : ""}</span>${viewer ? "" : x.btn || ""}</div>`;
    const actState = viewer ? state("check", "good", "Nothing waiting on you", `Nothing of ${team ? esc(team) : "your team"}'s is late or waiting.`)
      : l.rollout ? state("flag", "good", `Live for ${esc(l.rollout)} of users`, "Nothing to decide. Widen the rollout once results reach their targets.")
      : isOut ? state("flag", "good", `Launched ${fmtDay(d)}`, "Every touchpoint has gone out. Nothing to decide.")
      : !d ? state("calendar", "", "Waiting on a launch day", "Teams plan their dates from it.")
      : state("check", "good", "Nothing needs a decision", late ? `${plural(late, "late item")} ${late > 1 ? "are" : "is"} with ${late > 1 ? "their teams" : "its team"} in Linear; no clash, no missed day.` : "Nothing is late, no clash, and every team has its usual time.");
    const soonList = soon.length ? `<div class="lo-sub">Coming up</div>${soon.map(soonRow).join("")}` : "";
    const action = box("lo-act", "Needs action", list.length ? `${plural(list.length, "thing")} only a person can decide` : "Only what a person has to decide", "",
      `${list.length ? list.map(needRow).join("") : actState}${soonList}`);

    // Results: the same rows in every state; before there are numbers, each target waits on an empty bar.
    const targets = (S.tgt && S.tgt[l.id]) || [["Knows what it does", 60, "7 days"], ["Tried it in 7 days", 40, "7 days"], ["Came back in 14 days", 50, "14 days"]];
    const metric = (m) => { if (m.value == null) return `<div class="lo-m"><span class="grow">${esc(m.name)}</span><span class="faint tnum">${m.target != null ? `Target ${m.target}% · ` : ""}at ${esc(m.at || "14 days")}</span><span class="lo-mb wait"><em style="left:${Math.min(100, m.target || 0)}%"></em></span></div>`;
      const good = m.value >= m.target; return `<div class="lo-m"><span class="grow">${esc(m.name)}</span><b class="tnum ${good ? "good-ink" : "late-ink"}">${m.value}%</b><span class="faint tnum">of ${m.target}%</span><span class="lo-mb"><i class="${good ? "good" : "bad"}" style="width:${Math.min(100, m.value)}%"></i><em style="left:${Math.min(100, m.target)}%"></em></span></div>`; };
    const rows = res ? res.metrics : targets.map(([name, target, at]) => ({ name, target, at, value: null }));
    const got = rows.filter((m) => m.value != null), below = got.filter((m) => m.value < m.target).length;
    const tgtBtn = viewer ? "" : `<button class="btn sm" data-act="v1ApTgt" data-id="${l.id}">Set targets</button>`;
    const resState = got.length ? (below ? "" : state("check", "good", "Every result on target", `Day ${res.day}${got.length < rows.length ? `; ${plural(rows.length - got.length, "result")} still collecting` : ""}.`))
      : EMPTY ? state("chart", "", "Results aren't measured yet", "Its targets, for who heard about it, tried it and came back.", tgtBtn)
      : isOut && !l.rollout && !(V1.lifeLaunched && V1.lifeLaunched(l)) ? state("clock", "", "Waiting to hear it went out", `${fmtDay(d)} has passed. Results start once someone confirms it went out.`)
      : isOut ? state("clock", "", "Collecting", `Live since ${fmtDay(d)}.`)
      : d ? state("chart", "", `Starts ${fmtDay(d)}`, `In ${plural(until, "day")}. Each result is measured against its target.`, tgtBtn)
      : state("chart", "", "Starts on launch day", "Each result is measured against its target.", tgtBtn);
    const results = box("lo-res", "Results",
      got.length ? `Day ${res.day} · ${below ? `${below} below target` : "on target"}${res.example !== false ? " · example numbers" : ""}` : "Against the targets set for this launch",
      res ? `<a class="btn sm ghost" href="#/l/${l.id}/results">All results</a>` : "",
      `${resState}${resState ? `<div class="lo-sub">${got.length ? "Results" : "Targets"}</div>` : ""}<div class="lo-scroll" data-scroll="lo">${rows.map(metric).join("")}</div>`);
    // Decisions and updates was removed (26 Nov); the day card folded into Coming up (9 Dec).
    return `${status}<div class="lo-two"><div class="lo-col">${action}</div><div class="lo-col">${results}</div></div>`;
  }

  /* ── Plan: the touchpoints, as a list or as previews; Words for the shared words ── */
  const drawer = (l, title, body) => `<a class="pp-scrim" href="#/l/${l.id}/plan" aria-label="Close"></a>
    <aside class="drawer pp lp-words" role="dialog" aria-label="${esc(title)}"><div class="pp-head"><span class="tile">${icon("wand", 18)}</span><div class="grow"><b>${esc(title)}</b><div class="faint">Every touchpoint starts from these. Change one touchpoint's words from its own drawer.</div></div><a class="btn sm" href="#/l/${l.id}/plan">Close</a></div>
    <div class="pp-body" data-scroll="pp">${body}</div></aside>`;
  function gallery(l) {
    const kit = kitFor(l).filter((k) => !noPv(k) && !V1.cat(k).team);
    if (!kit.length) return `<p class="empty">Nothing to preview yet.</p>`;
    const by = []; kit.forEach((k) => { const t = V1.outDate(l, k), key = t ? toISO(t) : "none"; let g = by.find((x) => x.key === key); if (!g) by.push((g = { key, t, ks: [] })); g.ks.push(k); });
    by.sort((a, b) => (a.t && b.t ? a.t - b.t : a.t ? -1 : 1));
    return `<div class="lpg">${by.map((g) => `<div class="lpg-g"><div class="lpg-h"><b>${g.t ? fmtDay(g.t) : "No date"}</b><span class="faint">${(() => { const o = V1.cat(g.ks[0]).out; return o === 0 ? "Launch day" : `${Math.abs(o)} day${Math.abs(o) > 1 ? "s" : ""} ${o < 0 ? "before" : "after"}`; })()}</span></div>
      <div class="lpg-cs">${g.ks.map((k) => { const w = V1.WHERE[V1.cat(k).where]; return `<a class="lpg-c" href="#/l/${l.id}/plan/${k.id}"><span class="lpg-f ke-frame">${KIT.preview(l, k)}</span><span class="lpg-t"><b class="ellipsis">${esc(k.name)}</b>${V1.itemSt(k)}</span><span class="faint lpg-s">${icon(w.icon, 12)} ${esc(w.name)} · ${esc(k.owner)}</span></a>`; }).join("")}</div></div>`).join("")}</div>`;
  }
  // The fade at the foot of a scrolling list shows while there's more below, and goes at the end.
  AFTER.push(() => { document.querySelectorAll(".lo-scroll").forEach((el) => { const f = () => el.classList.toggle("more", el.scrollTop + el.clientHeight < el.scrollHeight - 2); f(); if (!el.dataset.lo) { el.dataset.lo = "1"; el.addEventListener("scroll", f, { passive: true }); } }); });
  ACT.v1LpView2 = (el) => { const id = el.dataset.id, v = el.dataset.v; S.lpView[id] = v === "previews" ? "previews" : "list"; S.tlMode[`plan-${id}`] = v === "timeline" ? "overview" : "list"; };
  S.lpTrack = "both";
  ACT.lpTrack = (el) => { S.lpTrack = el.dataset.v; };
  ACT.v1LpView = (el) => { S.lpView[el.dataset.id] = el.dataset.v; };

  SCREENS.launch = (r) => {
    if (!isV1() || S.lpLook === "previous") return prev(r);
    const l = launchById(r.id); if (!l) return prev(r);
    let raw = r.tab || "overview", sub = r.sub || null;
    if (raw === "preview") { raw = "plan"; sub = null; } // the previews are in the list now (27 Nov)
    if (raw === "content") { raw = "plan"; sub = "__words"; }
    if (["kit", "assets"].includes(raw)) raw = "plan";
    const tab = raw === "results" ? "results" : raw === "plan" ? "plan" : "overview";
    const out = prev({ ...r, tab: tab === "overview" ? "overview" : tab, sub: sub === "__words" ? null : sub });
    if (typeof out !== "string") return out;
    const navAt = out.indexOf('<nav class="vt" aria-label="Sections">'); if (navAt < 0) return out;
    const navEnd = out.indexOf("</nav>", navAt) + 6, end = out.lastIndexOf("</div>");
    const kit = kitFor(l), ok = kit.filter((k) => k.status === "approved").length;
    const nav = `<nav class="vt" aria-label="Sections">${[["overview", "Overview"], ["plan", "Plan"], ["results", "Results"]].map(([k, name]) => `<a href="#/l/${l.id}/${k}" ${tab === k ? 'aria-current="page"' : ""}>${name}${k === "plan" ? `<span class="vt-n tnum">${ok} of ${kit.length} ready</span>` : ""}</a>`).join("")}</nav>`;
    // The header line carries who it's for, so no Facts card is needed.
    let head = out.slice(0, navAt).replace(/(<p class="vh-meta">)([\s\S]*?)(<\/p>)/, (_, a, m, c) => `${a}${m} · ${esc(V1.targetLine ? V1.targetLine(V1.target(l)) : "")}${c}`);
    let body = out.slice(navEnd, end);
    if (tab === "overview") body = overview(l);
    if (tab === "plan") {
      /* One toolbar: the three ways to look at the plan on the left (List, Timeline with other launches, Previews),
         what you can do on the right (Linear, Words, Add touchpoint). A clash is one decision card above it.
         The touchpoints are the cards themselves, with no box around them; a card opens its drawer, where its
         preview and words are, so there's no Preview button on each row. */
      const canEdit = !(V1.isMember && V1.isMember()), isAdm = S.pbRole !== "member" && S.pbRole !== "editor", key = `plan-${l.id}`, d = launchDate(l);
      /* 27 Nov: List and Previews are one view, as the playbook shows touchpoints: each row has its picture beside its
         words, and opens its side panel. 30 Nov: Calendar is the second view; With other launches (the dots on a
         line) is off, and ⌘K › This launch › Plan's second view brings it back, alone or beside it. */
      const hasCal = d && V1.launchCal && S.lpCal !== "timeline", hasTl = d && (!hasCal || S.lpCal === "both");
      const view = !d || !["overview", "cal"].includes(S.tlMode[key]) ? "list" : S.tlMode[key] === "overview" ? (hasTl ? "timeline" : "cal") : hasCal ? "cal" : "timeline";
      const seg = `<span class="seg" role="group" aria-label="View">${[["list", "List"], ...(hasTl ? [["timeline", "With other launches"]] : []), ...(hasCal ? [["cal", "Calendar"]] : [])].map(([v, t]) => `<button data-act="v1LpView2" data-id="${l.id}" data-v="${v}" aria-pressed="${view === v}">${t}</button>`).join("")}</span>`;
      const two = V1.pbNew(l) && kit.some(V1.isInt), tr = two ? S.lpTrack : "both", onTrack = (k) => tr === "both" || V1.trackOf(k) === tr; // 14 Dec: what users see, what the teams do, or both
      // 17 Dec: what users see, what the teams do, or both, as one dropdown on the left (it was three buttons)
      const TR = [["both", "Both", kit.length], ["ext", "External", kit.filter((k) => V1.trackOf(k) === "ext").length], ["int", "Internal", kit.filter((k) => V1.trackOf(k) === "int").length]], cur = TR.find((x) => x[0] === tr) || TR[0];
      const trSeg = two && kit.length ? `<details class="lp-ask lp-trk"><summary class="btn sm lp-askb" aria-label="Show: ${cur[1]}">${tr === "both" ? "" : `<i class="pc-dot ${tr}"></i>`}${cur[1]}<span class="pc-n tnum">${cur[2]}</span>${icon("chevD", 14)}</summary><section class="lp-askp lp-trkp" role="menu">${TR.map(([v, t, c]) => `<button class="lp-trko" role="menuitemradio" aria-checked="${tr === v}" data-act="lpTrack" data-v="${v}">${v === "both" ? `<i class="pc-dot both"></i>` : `<i class="pc-dot ${v}"></i>`}<span class="grow">${t}${v === "both" ? `<em>Everything</em>` : v === "ext" ? `<em>What users see</em>` : `<em>What the teams do</em>`}</span><span class="pc-n tnum">${c}</span>${tr === v ? icon("check", 14) : ""}</button>`).join("")}</section></details>` : "";
      // 17 Dec: Add touchpoint isn't live, so it is hidden for everyone, admins too; V1.addTp = true brings it back.
      const tools = `<div class="lp-bar">${seg}${trSeg}<span class="grow"></span>${V1.syncChip ? V1.syncChip(l) : ""}${V1.addTp && isAdm ? `<button class="btn sm" data-act="v1Add" data-id="${l.id}">${icon("plus", 14)} Add touchpoint</button>` : ""}</div>`; // 10 Dec: Words moved into each touchpoint's panel; adding one is for admins
      const c = conflictFor(l), decide = [];
      if (canEdit && c && !c.resolved) { const to = addDays(c.date, 1);
        decide.push(`<details class="lp-ask"><summary class="btn sm lp-askb"><span class="td-dot bad"></span>${c.launches.length} launches on ${fmtDay(c.date)}${icon("chevD", 14)}</summary><section class="lp-askp"><div class="lp-dch"><span class="grow"><b>${c.launches.length} launches on ${fmtDay(c.date)}</b><span>Each person sees one launch a day. Move one to ${fmtDay(to)}, or keep both and say who goes first.</span></span></div>
          <div class="lp-dco"><span class="lp-dg"><span class="lp-dl">Move to ${fmtDay(to)}</span>${c.launches.map((x) => `<button class="btn sm" data-act="planMove" data-id="${x.id}" data-to="${toISO(to)}">${x.icon} ${esc(x.name)}</button>`).join("")}</span>
            <span class="lp-dg"><span class="lp-dl">Keep both, first</span>${c.launches.map((x) => `<button class="btn sm" data-act="planFirst" data-iso="${c.iso}" data-id="${x.id}">${x.icon} ${esc(x.name)}</button>`).join("")}</span></div></section></details>`); }
      if (canEdit && l.kind !== "festival" && !levelOf(l)) decide.push(`<details class="lp-ask"><summary class="btn sm lp-askb"><span class="td-dot"></span>Size to decide${icon("chevD", 14)}</summary><section class="lp-askp"><div class="lp-dch"><span class="grow"><b>Size to decide</b><span>It decides which touchpoints the plan suggests.</span></span></div><div class="lp-dco"><button class="btn sm" data-act="planEdit" data-id="${l.id}">Set size</button></div></section></details>`);
      const dw = (body.match(/<a class="pp-scrim"[\s\S]*$/) || [""])[0];
      let main;
      if (!kit.length) main = `<div class="lo-empty lp-none">${icon("plus", 18)}<b>No touchpoints yet</b><span>${V1.addTp && isAdm ? "Add some, or switch them back on, to start the plan." : "Switch them on in the playbook to start the plan."}</span>${V1.addTp && isAdm ? `<button class="btn" data-act="v1Add" data-id="${l.id}">Add touchpoint</button>` : ""}</div>`;
      else {
        const brief = kit.find((k) => k.id === "support-brief");
        const rows = kit.filter((k) => onTrack(k)).map((k) => { const cc = V1.cat(k), w = V1.WHERE[cc.where];
          return { id: k.id, name: k.name, out: cc.out, date: V1.outDate(l, k), rel: V1.outLabel(l, k), late: !!k.late, lateNote: false, sel: sub === k.id, go: `#/l/${l.id}/plan/${k.id}`, thumb: !cc.team && !noPv(k) ? KIT.preview(l, k) : "",
            meta: (() => { // 10 Dec: where it shows and when it's due on the sub line; who has it as an avatar with their team, beside the status
              const team = S.tpLook === "linear" && V1.teamOf ? V1.teamOf(k) : k.owner;
              let who = ""; try { const L = V1.tpStep && V1.tpStep(k) ? V1.tpLinear(l, k) : null; who = L && L.assigned !== false ? L.who : ""; } catch (e) {}
              const due = k.due ? `Ready ${fmtDay(k.due)}` : V1.dueWords(k);
              return `<span class="tvm">${two ? V1.trackTag(V1.trackOf(k)) : ""}${cc.where === "team" ? "" : `<span class="tvm-w">${icon(w.icon || "home", 12)}${esc(w.name)}</span>`}${two && V1.isInt(k) && !k.late ? "" : `<span class="tvm-d ${k.late ? "late-ink" : ""}">${icon("clock", 12)}${due}</span>`}</span><span class="tv-own ${who ? "" : "none"}" title=""><span class="tv-av" aria-hidden="true">${who ? esc(who.trim()[0].toUpperCase()) : ""}</span><span class="tv-ot"><b>${who ? esc(who) : "Not assigned"}</b><i>${esc(team)}</i></span></span>`;
            })(),
            side: `${V1.itemSt(k)}${k.late && canEdit && (!EMPTY || k.real) ? `<button class="btn sm" data-act="v1Nudge" data-team="${esc(k.owner)}">Nudge</button>` : ""}` }; });
        if (brief && !["linear", "neat", "focus", "flow"].includes(S.tpLook)) rows.push({ id: "brief", name: "Brief Support and Marketing", out: -99, date: brief.due || null, rel: "Before launch", sel: sub === "brief", go: `#/l/${l.id}/plan/brief`,
          meta: `Email · ${esc(POD)} · what's coming and what they do`, side: S.planX.sent[l.id] ? V1.st("Sent", "good") : brief.late ? V1.st("Late", "bad") : V1.st("Not sent", "quiet") });
        main = view === "cal" ? V1.launchCal(l, rows) : V1.tlView({ key, l, d, time: l.time && V1.clock ? `${V1.clock(l.time)} ${l.tz || "IST"}` : "", rows, mode: view === "timeline" ? "overview" : "list" });
      }
      body = `${decide.length ? tools.replace('<span class="grow"></span>', `<span class="grow"></span>${decide.join("")}`) : tools}<div class="lp-main">${main}</div>${dw}`;
      if (sub === "__words" && canEdit) body += drawer(l, "Words for every touchpoint", V1.contentEditor(l, { noPreview: true }));
    }
    return `${head}${nav}${body}</div>`;
  };
})();

/* A decision chip's popover closes when you click anywhere else, or press Escape (9 Dec). */
(() => {
  if (typeof document === "undefined") return;
  const shut = (keep) => document.querySelectorAll("details.lp-ask[open]").forEach((d) => { if (d !== keep) d.open = false; });
  document.addEventListener("click", (e) => shut(e.target.closest && e.target.closest("details.lp-ask")));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") shut(null); });
})();
