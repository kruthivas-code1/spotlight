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
    const teams = {}; kit.forEach((k) => { const x = (teams[k.owner] ||= { n: 0, ready: 0, late: 0 }); x.n++; if (k.status === "approved") x.ready++; if (k.late) x.late++; });
    const cell = (label, value, sub = "", tone = "") => `<div class="lo-c"><span class="lo-cl">${label}</span><b class="tnum ${tone}">${value}</b>${sub ? `<span class="lo-cs">${sub}</span>` : ""}</div>`;
    const bar = `<span class="lo-tb" aria-hidden="true">${Object.entries(teams).map(([, x]) => `<i style="flex:${x.n}" class="${x.late ? "late" : ""}"><b style="width:${Math.round((x.ready / x.n) * 100)}%"></b></i>`).join("")}</span>`;
    const status = `<section class="card lo-st ${h.status}">
      <div class="lo-sh">${V1.healthSt(h)}<b>${esc(head)}</b>${h.reasons.length ? `<button class="linkish" data-act="modal" data-modal="v1HealthHow">How health is decided</button>` : ""}</div>
      <div class="lo-cells">
        ${cell(l.rollout ? "Rolling out" : "Launch day", l.rollout ? `At ${esc(l.rollout)}` : d ? fmtDay(d) : "Not set", l.rollout ? "To the rest after results" : d ? esc(inDays(d)) : "")}
        ${cell("Next to go out", next ? fmtDay(next.t) : "Nothing", next ? esc(next.k.name) : "Every touchpoint has gone out")}
        ${cell("Ready", `${ok} of ${kit.length}`, "", ok === kit.length ? "good-ink" : "")}
        ${cell("Late", late ? String(late) : "None", late ? "Nudge from Needs action" : "", late ? "late-ink" : "")}
      </div>
      <div class="lo-teams">${bar}<span class="lo-tl">${Object.entries(teams).map(([n, x]) => `<span>${esc(n)} <b class="tnum ${x.late ? "late-ink" : ""}">${x.ready}/${x.n}</b></span>`).join("")}</span></div>
    </section>`;
    // The day before and the day itself: what goes out, and whether it's ready.
    const until = d ? daysFrom(TODAY, d) : null, dayKs = until === 0 || until === 1 ? kit.filter((k) => V1.cat(k).out === 0) : [], dayReady = dayKs.filter((k) => k.status === "approved").length;
    const day = dayKs.length ? `<section class="card lo-day"><div class="ch"><h2>Going out ${until === 0 ? "today" : "tomorrow"}</h2><span class="tnum ${dayReady === dayKs.length ? "good-ink" : "late-ink"}">${dayReady} of ${dayKs.length} ready</span></div>
      <div class="lo-dl">${dayKs.map((k) => `<a class="lo-dr" href="#/l/${l.id}/plan/${k.id}"><span class="tile sm">${icon(V1.WHERE[V1.cat(k).where].icon, 13)}</span><span class="grow ellipsis">${esc(k.name)}</span>${V1.itemSt(k)}</a>`).join("")}</div></section>` : "";
    const list = todos(l);
    const action = `<section class="card lo-act"><div class="ch"><h2>Needs action</h2>${list.length ? `<span class="faint tnum">${list.length}</span>` : ""}</div>
      ${list.length ? `<div class="td">${list.slice(0, 6).map((x) => `<div class="td-row"><span class="td-dot ${x.tone || ""}"></span><span class="grow"><b>${esc(x.t)}</b>${x.sub ? `<span class="faint">${esc(x.sub)}</span>` : ""}</span>${viewer ? "" : x.btn || ""}</div>`).join("")}${list.length > 6 ? `<p class="faint td-more">and ${list.length - 6} more in the plan</p>` : ""}</div>` : `<p class="empty">${icon("check", 16)} Nothing needs action.</p>`}</section>`;
    const res = RESULTS[l.id];
    const targets = (S.tgt && S.tgt[l.id]) || [["Heard about it", 60, "7 days"], ["Tried it in 7 days", 40, "7 days"], ["Came back in 14 days", 50, "14 days"]];
    const results = res ? `<section class="card lo-res"><div class="ch"><span class="grow"><h2>Results</h2><span class="faint">Day ${res.day} · example numbers</span></span><a class="btn sm ghost" href="#/l/${l.id}/results">All results</a></div>
        ${res.metrics.filter((m) => m.value != null).slice(0, 3).map((m) => { const good = m.value >= m.target; return `<div class="lo-m"><span class="grow">${esc(m.name)}</span><b class="tnum ${good ? "good-ink" : "late-ink"}">${m.value}%</b><span class="faint tnum">of ${m.target}%</span><span class="lo-mb"><i class="${good ? "good" : "bad"}" style="width:${Math.min(100, m.value)}%"></i><em style="left:${Math.min(100, m.target)}%"></em></span></div>`; }).join("")}</section>`
      : `<section class="card lo-res"><div class="ch"><span class="grow"><h2>Results</h2><span class="faint">Start ${d ? `on ${fmtDay(d)}` : "on launch day"}</span></span><a class="btn sm ghost" href="#/l/${l.id}/results">Targets</a></div>
        ${targets.map(([n, t, by]) => `<div class="lo-m"><span class="grow">${esc(n)}</span><span class="faint tnum">target ${t}% by ${esc(by)}</span></div>`).join("")}</section>`;
    const updates = `<section class="card lo-up"><div class="ch"><h2>Decisions and updates</h2></div><div class="ov-feed">${V1.updatesHtml(l)}</div></section>`;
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
      const view = S.lpView[l.id] === "previews" ? "previews" : "list", canEdit = !(V1.isMember && V1.isMember());
      const bar = `<div class="lp-bar"><span class="seg" role="group" aria-label="View">${[["list", "List"], ["previews", "Previews"]].map(([v, t]) => `<button data-act="v1LpView" data-id="${l.id}" data-v="${v}" aria-pressed="${view === v}">${t}</button>`).join("")}</span><span class="grow"></span>${canEdit ? `<a class="btn sm" href="#/l/${l.id}/content">${icon("wand", 14)} Words</a>` : ""}</div>`;
      if (view === "previews") { const dw = (body.match(/<a class="pp-scrim"[\s\S]*$/) || [""])[0]; body = gallery(l) + dw; }
      body = bar + body;
      if (sub === "__words" && canEdit) body += drawer(l, "Words for every touchpoint", V1.contentEditor(l, { noPreview: true }));
    }
    return `${head}${nav}${body}</div>`;
  };
})();
