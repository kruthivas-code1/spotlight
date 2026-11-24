/* A launch's page, three tabs instead of five (25 Nov). Each thing shows once:
   - Overview is the leadership summary on one screen: one status line with the reason, the dates, one ready
     bar split by team, what needs action (with its buttons for whoever can act), the results headline and
     decisions and updates. The rollout and who it's for move to the header line.
   - Plan is the team's work: every touchpoint once (List, or Previews as a gallery); a touchpoint's drawer has
     its preview and its own words; Words edits the launch's shared words. It takes in Content and Preview.
   - Results stays as it was.
   The previous five tabs stay one switch away: ⌘K › This launch › Layout. */
(() => {
  if (typeof isV1 !== "function") return;
  S.lpLook = store.get("lpLook") === "previous" ? "previous" : "new";
  S.lpView ||= {};
  const prev = SCREENS.launch;
  const PV_SKIP = ["support-brief", "translations", "rollout-note", "pricing"];

  /* What needs action: the old To do, with names instead of a pointer to the Teams card. */
  function todos(l) {
    const out = [], kit = kitFor(l), c = conflictFor(l);
    if (c && !c.resolved) out.push({ t: `${c.launches.length} launches on ${fmtDay(c.date)}`, sub: "Move one, or keep both and say who goes first", btn: `<a class="btn sm" href="#/l/${l.id}/plan">Decide</a>`, owner: true, tone: "bad" });
    if (l.kind !== "festival" && !levelOf(l)) out.push({ t: "Size to decide", sub: "It decides which touchpoints the plan suggests", btn: `<button class="btn sm" data-act="planEdit" data-id="${l.id}">Set size</button>`, owner: true });
    const lateBy = {}; kit.filter((k) => k.late).forEach((k) => (lateBy[k.owner] ||= []).push(k));
    for (const [team, ks] of Object.entries(lateBy)) out.push({ t: `${plural(ks.length, "touchpoint")} late · ${team}`, sub: ks.map((k) => k.name).slice(0, 3).join(", ") + (ks.length > 3 ? ` and ${ks.length - 3} more` : ""), tone: "bad", btn: `<button class="btn sm" data-act="v1Nudge" data-team="${esc(team)}">Nudge</button>`, owner: true });
    const brief = kit.find((k) => k.id === "support-brief");
    if (brief && brief.due && daysFrom(brief.due, TODAY) > 0 && !S.planX.sent[l.id]) out.push({ t: "The brief to Support and Marketing hasn't gone", btn: `<a class="btn sm" href="#/l/${l.id}/plan/brief">See brief</a>`, owner: true });
    if (!RESULTS[l.id]) belowTarget().filter((m) => m.launch.id === l.id).forEach((m) => out.push({ t: `${m.name}: ${m.value}% of ${m.target}%`, tone: "bad", btn: `<a class="btn sm" href="#/l/${l.id}/results">Results</a>`, owner: true }));
    V1.health(l).reasons.filter((x) => x.soon).forEach((x) => out.push({ t: x.t, sub: "Not started yet", btn: `<a class="btn sm" href="${x.href}">Open</a>` }));
    if (V1.festTodos) out.push(...V1.festTodos(l));
    const busy = V1.health(l).reasons.find((x) => x.href === "#/budget");
    if (busy) out.push({ t: busy.t, btn: `<a class="btn sm" href="#/budget">Budget</a>`, owner: true });
    return V1.isMember && V1.isMember() ? out.filter((x) => !x.owner) : out;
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
      <div class="lo-sh">${V1.healthSt(h)}<b>${esc(head)}</b>${h.reasons.length ? `<button class="linkish" data-act="modal" data-modal="v1HealthHow">How health is decided</button>` : ""}</div>
      <div class="lo-cells">
        ${cell(l.rollout ? "Rolling out" : "Launch day", l.rollout ? `At ${esc(l.rollout)}` : d ? fmtDay(d) : "Not set", l.rollout ? "To the rest after results" : d ? esc(inDays(d)) : "")}
        ${cell("Next to go out", next ? fmtDay(next.t) : !d && !l.rollout ? "Not yet" : "Nothing", next ? esc(next.k.name) : !d && !l.rollout ? "Touchpoints get dates with the launch day" : "Every touchpoint has gone out")}
        ${cell("Ready", `${ok} of ${kit.length}`, "", ok === kit.length ? "good-ink" : "")}
        ${cell("Late", late ? String(late) : "None", late ? (viewer ? "Across the teams" : "Nudge from Needs action") : "", late ? "late-ink" : "")}
      </div>
    </section>`;
    // The day before and the day itself: what goes out, and whether it's ready.
    const until = d ? daysFrom(TODAY, d) : null, dayKs = until === 0 || until === 1 ? kit.filter((k) => V1.cat(k).out === 0) : [], dayReady = dayKs.filter((k) => k.status === "approved").length;
    const day = dayKs.length ? `<section class="card lo-day"><div class="ch"><h2>Going out ${until === 0 ? "today" : "tomorrow"}</h2><span class="tnum ${dayReady === dayKs.length ? "good-ink" : "late-ink"}">${dayReady} of ${dayKs.length} ready</span></div>
      <div class="lo-dl">${dayKs.map((k) => `<a class="lo-dr" href="#/l/${l.id}/plan/${k.id}"><span class="tile sm">${icon(V1.WHERE[V1.cat(k).where].icon, 13)}</span><span class="grow ellipsis">${esc(k.name)}</span>${V1.itemSt(k)}</a>`).join("")}</div></section>` : "";
    /* Needs action and Results stand side by side at one height, about six rows each; longer lists scroll inside
       their card, with a fade at the foot while there's more below. Each has a state for nothing to show. */
    const list = todos(l);
    // Things that need a person but aren't problems yet: no day to plan against, a rollout waiting on its results.
    if (!viewer && !d && !l.rollout && l.kind !== "festival") list.unshift({ t: "Pick a launch day", sub: "Teams can't plan their dates, and health can't be checked, until it has one", btn: `<button class="btn sm" data-act="planEdit" data-id="${l.id}">Pick a day</button>`, tone: "" });
    const resBelow = RESULTS[l.id] ? RESULTS[l.id].metrics.filter((m) => m.value != null && m.value < m.target) : [];
    if (!viewer && l.rollout && resBelow.length) list.unshift({ t: `${plural(resBelow.length, "result")} below target`, sub: `Keep the rollout at ${l.rollout} until they recover; widen it once they're on target`, btn: `<a class="btn sm" href="#/l/${l.id}/results">Results</a>`, tone: "bad" });
    const scrollBox = (rows) => `<div class="lo-scroll" data-scroll="lo">${rows}</div>`;
    const row = (x) => `<div class="td-row"><span class="td-dot ${x.tone || ""}"></span><span class="grow"><b>${esc(x.t)}</b>${x.sub ? `<span class="faint">${esc(x.sub)}</span>` : ""}</span>${viewer ? "" : x.btn || ""}</div>`;
    /* All clear isn't an empty box: it says why it's clear, then what's coming next, so the card stays useful. */
    const mineOnly = (k) => !viewer || !S.role || S.role === "All teams" || k.owner === S.role;
    const upcoming = kit.filter((k) => k.status !== "approved" && mineOnly(k) && k.due).sort((x, y) => x.due - y.due).slice(0, 5);
    const isOut = !!(l.rollout || (d && daysFrom(d, TODAY) > 0));
    const clearWhy = viewer ? `Nothing of ${S.role && S.role !== "All teams" ? esc(S.role) : "your team"}'s is late or waiting on you.` : isOut ? "It's out, and nothing is late." : d ? "Nothing is late, no clash, and every team has its usual time." : "Nothing is late yet.";
    const clear = `<div class="lo-ok">${icon("check", 16)}<span class="grow"><b>Nothing needs action</b><span>${clearWhy}</span></span></div>${upcoming.length ? `<div class="lo-sub">Next up</div>${upcoming.map((k) => `<a class="lo-nx" href="#/l/${l.id}/plan/${k.id}"><span class="tile sm">${icon(V1.WHERE[V1.cat(k).where].icon, 13)}</span><span class="grow"><b class="ellipsis">${esc(k.name)}</b><span class="faint">${esc(k.owner)} · ready by ${fmtDay(k.due)}</span></span>${V1.itemSt(k)}</a>`).join("")}` : `<p class="lo-note">${isOut ? "Results come in daily; they're on the right." : "Every touchpoint is ready."}</p>`}`;
    // Under a short list, what's next fills the room: the next touchpoints due, so the card never ends in a blank.
    const nextUp = upcoming.length ? `<div class="lo-sub">Next up</div>${upcoming.map((k) => `<a class="lo-nx" href="#/l/${l.id}/plan/${k.id}"><span class="tile sm">${icon(V1.WHERE[V1.cat(k).where].icon, 13)}</span><span class="grow"><b class="ellipsis">${esc(k.name)}</b><span class="faint">${esc(k.owner)} · ready by ${fmtDay(k.due)}</span></span>${V1.itemSt(k)}</a>`).join("")}`
      : !d && !l.rollout ? (() => { // No day yet: what the plan will ask of each team, so they can see it coming.
          const by = {}; kit.forEach((k) => { const x = (by[k.owner] ||= { n: 0, lead: 0 }); x.n++; x.lead = Math.max(x.lead, k.before || 0); });
          return `<div class="lo-sub">What the plan will ask of each team</div>${Object.entries(by).sort((a, b) => b[1].n - a[1].n).map(([t, x]) => `<div class="lo-past"><span class="grow"><b>${esc(t)}</b><span class="faint">${plural(x.n, "touchpoint")} · starts ${x.lead} days before launch</span></span></div>`).join("")}<p class="lo-note">Each gets its date once the launch has a day.</p>`; })()
      : `<p class="lo-note">${isOut ? "Every touchpoint has gone out; results come in daily." : "Every touchpoint is ready."}</p>`;
    const action = `<section class="card lo-box lo-act"><div class="ch"><span class="grow"><h2>Needs action</h2><span class="faint">${list.length ? (viewer ? "Your team's items" : "Act on these first") : upcoming.length ? "All clear · what's next" : "All clear"}</span></span>${list.length ? `<span class="lo-n tnum">${list.length}</span>` : ""}</div>
      ${scrollBox(list.length ? list.map(row).join("") + (list.length < 4 ? nextUp : "") : clear)}</section>`;
    const res = RESULTS[l.id];
    const targets = (S.tgt && S.tgt[l.id]) || [["Heard about it", 60, "7 days"], ["Tried it in 7 days", 40, "7 days"], ["Came back in 14 days", 50, "14 days"]];
    const metric = (m) => { if (m.value == null) return `<div class="lo-m"><span class="grow">${esc(m.name)}</span><span class="faint tnum">Collecting · at ${esc(m.at || "14 days")}</span><span class="lo-mb wait"><em style="left:${Math.min(100, m.target || 0)}%"></em></span></div>`;
      const good = m.value >= m.target; return `<div class="lo-m"><span class="grow">${esc(m.name)}</span><b class="tnum ${good ? "good-ink" : "late-ink"}">${m.value}%</b><span class="faint tnum">of ${m.target}%</span><span class="lo-mb"><i class="${good ? "good" : "bad"}" style="width:${Math.min(100, m.value)}%"></i><em style="left:${Math.min(100, m.target)}%"></em></span></div>`; };
    const below = res ? res.metrics.filter((m) => m.value != null && m.value < m.target).length : 0;
    // Before launch the card has the same rows it will fill: each target on an empty bar, and when it starts.
    const startLine = d ? (until < 0 ? (V1.lifeLaunched && V1.lifeLaunched(l) ? `Out since ${fmtDay(d)} · collecting` : "Starts once it's confirmed out") : `Starts ${fmtDay(d)}${until > 0 ? ` · in ${plural(until, "day")}` : ""}`) : "Starts on launch day";
    const results = res
      ? `<section class="card lo-box lo-res"><div class="ch"><span class="grow"><h2>Results</h2><span class="faint">Day ${res.day} · ${below ? `${below} below target` : "on target"} · example numbers</span></span><a class="btn sm ghost" href="#/l/${l.id}/results">All results</a></div>
        ${scrollBox(res.metrics.map(metric).join(""))}</section>`
      : `<section class="card lo-box lo-res"><div class="ch"><span class="grow"><h2>Results</h2><span class="faint">${startLine}</span></span><a class="btn sm ghost" href="#/l/${l.id}/results">${viewer ? "Targets" : "Edit targets"}</a></div>
        ${scrollBox(`${targets.map(([n, t, by]) => `<div class="lo-m"><span class="grow">${esc(n)}</span><span class="faint tnum">Target ${t}% by ${esc(by)}</span><span class="lo-mb wait"><em style="left:${Math.min(100, t)}%"></em></span></div>`).join("")}
          <p class="lo-note">${icon("chart", 14)} ${d ? "Fills in from launch day" : "Fills in once it launches"}: who heard about it from MoEngage, who tried it and came back from PostHog.</p>
          ${(V1.pastResults || []).length ? `<div class="lo-sub">How earlier launches did <span class="faint">· example numbers</span></div>${V1.pastResults.map((p) => `<div class="lo-past"><span class="tile sm">${p.icon}</span><span class="grow"><b>${esc(p.name)}</b><span class="faint">${esc(p.level)} · ${p.res.map(([n, v, t]) => `${v}%`).join(" · ")}</span></span>${p.res.every(([, v, t]) => v >= t) ? `<span class="good-ink lo-pt">On target</span>` : `<span class="late-ink lo-pt">Below target</span>`}</div>`).join("")}` : ""}`)}</section>`;
    // Decisions and updates are a log: folded, opened when someone needs the history.
    const nLog = V1.logOf ? V1.logOf(l).length : 0, open = !!(S.loHist && S.loHist[l.id]);
    const updates = `<section class="card lo-hist ${open ? "open" : ""}"><button class="lo-hh" data-act="v1LoHist" data-id="${l.id}" aria-expanded="${open}"><span class="grow"><b>Decisions and updates</b><span class="faint">${nLog ? `${plural(nLog, "entry", "entries")}: what changed and why` : "Nothing logged yet"}</span></span>${icon("chevD", 16)}</button>
      ${open ? `<div class="ov-feed lo-hb">${nLog ? V1.updatesHtml(l) : `<p class="lo-empty-s">Changes to the day, the size, the priority and who it's for land here, with why.</p>`}</div>` : ""}</section>`;
    return `${status}${day}<div class="lo-two"><div class="lo-col">${action}</div><div class="lo-col">${results}</div></div>${updates}`;
  }

  /* ── Plan: the touchpoints, as a list or as previews; Words for the shared words ── */
  const drawer = (l, title, body) => `<a class="pp-scrim" href="#/l/${l.id}/plan" aria-label="Close"></a>
    <aside class="drawer pp lp-words" role="dialog" aria-label="${esc(title)}"><div class="pp-head"><span class="tile">${icon("wand", 18)}</span><div class="grow"><b>${esc(title)}</b><div class="faint">Every touchpoint starts from these. Change one touchpoint's words from its own drawer.</div></div><a class="btn sm" href="#/l/${l.id}/plan">Close</a></div>
    <div class="pp-body" data-scroll="pp">${body}</div></aside>`;
  function gallery(l) {
    const kit = kitFor(l).filter((k) => !PV_SKIP.includes(k.id) && !V1.cat(k).team);
    if (!kit.length) return `<p class="empty">Nothing to preview yet.</p>`;
    const by = []; kit.forEach((k) => { const t = V1.outDate(l, k), key = t ? toISO(t) : "none"; let g = by.find((x) => x.key === key); if (!g) by.push((g = { key, t, ks: [] })); g.ks.push(k); });
    by.sort((a, b) => (a.t && b.t ? a.t - b.t : a.t ? -1 : 1));
    return `<div class="lpg">${by.map((g) => `<div class="lpg-g"><div class="lpg-h"><b>${g.t ? fmtDay(g.t) : "No date"}</b><span class="faint">${(() => { const o = V1.cat(g.ks[0]).out; return o === 0 ? "Launch day" : `${Math.abs(o)} day${Math.abs(o) > 1 ? "s" : ""} ${o < 0 ? "before" : "after"}`; })()}</span></div>
      <div class="lpg-cs">${g.ks.map((k) => { const w = V1.WHERE[V1.cat(k).where]; return `<a class="lpg-c" href="#/l/${l.id}/plan/${k.id}"><span class="lpg-f ke-frame">${KIT.preview(l, k)}</span><span class="lpg-t"><b class="ellipsis">${esc(k.name)}</b>${V1.itemSt(k)}</span><span class="faint lpg-s">${icon(w.icon, 12)} ${esc(w.name)} · ${esc(k.owner)}</span></a>`; }).join("")}</div></div>`).join("")}</div>`;
  }
  ACT.v1LoHist = (el) => { S.loHist ||= {}; S.loHist[el.dataset.id] = !S.loHist[el.dataset.id]; };
  // The fade at the foot of a scrolling list shows while there's more below, and goes at the end.
  AFTER.push(() => { document.querySelectorAll(".lo-scroll").forEach((el) => { const f = () => el.classList.toggle("more", el.scrollTop + el.clientHeight < el.scrollHeight - 2); f(); if (!el.dataset.lo) { el.dataset.lo = "1"; el.addEventListener("scroll", f, { passive: true }); } }); });
  ACT.v1LpView2 = (el) => { const id = el.dataset.id, v = el.dataset.v; S.lpView[id] = v === "previews" ? "previews" : "list"; S.tlMode[`plan-${id}`] = v === "timeline" ? "overview" : "list"; };
  ACT.v1LpView = (el) => { S.lpView[el.dataset.id] = el.dataset.v; };

  SCREENS.launch = (r) => {
    if (!isV1() || S.lpLook === "previous") return prev(r);
    const l = launchById(r.id); if (!l) return prev(r);
    let raw = r.tab || "overview", sub = r.sub || null;
    if (raw === "preview") { S.lpView[l.id] = "previews"; raw = "plan"; sub = null; }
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
      const canEdit = !(V1.isMember && V1.isMember()), key = `plan-${l.id}`, d = launchDate(l);
      const view = S.lpView[l.id] === "previews" ? "previews" : S.tlMode[key] === "overview" && d ? "timeline" : "list";
      const seg = `<span class="seg" role="group" aria-label="View">${[["list", "List"], ...(d ? [["timeline", "With other launches"]] : []), ["previews", "Previews"]].map(([v, t]) => `<button data-act="v1LpView2" data-id="${l.id}" data-v="${v}" aria-pressed="${view === v}">${t}</button>`).join("")}</span>`;
      const tools = `<div class="lp-bar">${seg}<span class="grow"></span>${V1.syncChip ? V1.syncChip() : ""}${canEdit ? `<a class="btn sm" href="#/l/${l.id}/content">${icon("wand", 14)} Words</a><button class="btn sm" data-act="v1Add" data-id="${l.id}">${icon("plus", 14)} Add touchpoint</button>` : ""}</div>`;
      const c = conflictFor(l), decide = [];
      if (canEdit && c && !c.resolved) { const to = addDays(c.date, 1);
        decide.push(`<section class="card lp-dc"><div class="lp-dch"><span class="td-dot bad"></span><span class="grow"><b>${c.launches.length} launches on ${fmtDay(c.date)}</b><span>Each person sees one launch a day. Move one to ${fmtDay(to)}, or keep both and say who goes first.</span></span></div>
          <div class="lp-dco"><span class="lp-dg"><span class="lp-dl">Move to ${fmtDay(to)}</span>${c.launches.map((x) => `<button class="btn sm" data-act="planMove" data-id="${x.id}" data-to="${toISO(to)}">${x.icon} ${esc(x.name)}</button>`).join("")}</span>
            <span class="lp-dg"><span class="lp-dl">Keep both, first</span>${c.launches.map((x) => `<button class="btn sm" data-act="planFirst" data-iso="${c.iso}" data-id="${x.id}">${x.icon} ${esc(x.name)}</button>`).join("")}</span></div></section>`); }
      if (canEdit && l.kind !== "festival" && !levelOf(l)) decide.push(`<section class="card lp-dc"><div class="lp-dch"><span class="td-dot"></span><span class="grow"><b>Size to decide</b><span>It decides which touchpoints the plan suggests.</span></span><button class="btn sm" data-act="planEdit" data-id="${l.id}">Set size</button></div></section>`);
      const dw = (body.match(/<a class="pp-scrim"[\s\S]*$/) || [""])[0];
      let main;
      if (view === "previews") main = gallery(l);
      else if (!kit.length) main = `<div class="lo-empty lp-none">${icon("plus", 18)}<b>No touchpoints yet</b><span>Add some, or switch them back on, to start the plan.</span>${canEdit ? `<button class="btn" data-act="v1Add" data-id="${l.id}">Add touchpoint</button>` : ""}</div>`;
      else {
        const brief = kit.find((k) => k.id === "support-brief");
        const rows = kit.map((k) => { const cc = V1.cat(k), w = V1.WHERE[cc.where];
          return { id: k.id, name: k.name, out: cc.out, date: V1.outDate(l, k), rel: V1.outLabel(l, k), late: !!k.late, lateNote: false, sel: sub === k.id, go: `#/l/${l.id}/plan/${k.id}`,
            meta: `${esc(w.name)} · ${esc(k.owner)} · ready ${k.due ? fmtDay(k.due) : `${k.before}d before`}`,
            side: `${V1.itemSt(k)}${k.late && canEdit ? `<button class="btn sm" data-act="v1Nudge" data-team="${esc(k.owner)}">Nudge</button>` : ""}` }; });
        if (brief) rows.push({ id: "brief", name: "Brief Support and Marketing", out: -99, date: brief.due || null, rel: "Before launch", sel: sub === "brief", go: `#/l/${l.id}/plan/brief`,
          meta: `Email · ${esc(POD)} · what's coming and what they do`, side: S.planX.sent[l.id] ? V1.st("Sent", "good") : brief.late ? V1.st("Late", "bad") : V1.st("Not sent", "quiet") });
        main = V1.tlView({ key, l, d, time: l.time && V1.clock ? `${V1.clock(l.time)} ${l.tz || "IST"}` : "", rows, mode: view === "timeline" ? "overview" : "list" });
      }
      body = `${decide.join("")}${tools}<div class="lp-main">${main}</div>${dw}`;
      if (sub === "__words" && canEdit) body += drawer(l, "Words for every touchpoint", V1.contentEditor(l, { noPreview: true }));
    }
    return `${head}${nav}${body}</div>`;
  };
})();
