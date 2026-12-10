/* V1 launch page. One frame (name, health, facts, Share update, ⋯) and three tabs:
   Overview (what to do, facts, teams, updates) · Plan (every touchpoint from teaser to after launch; click one to write and approve it) · Content (write once, see where it's used). */
(() => {
  const TABS_V1 = [["overview", "Overview"], ["plan", "Plan"], ["content", "Content"], ["preview", "Preview"], ["results", "Results"]];
  S.note ||= { text: "", to: "All teams" };
  HOOKS.kitList = (l, r) => kitFor(l);

  const origLaunch = SCREENS.launch;
  SCREENS.launch = (r) => {
    if (!isV1()) return origLaunch(r);
    const l = launchById(r.id);
    if (!l) return SCREENS.launches(r);
    const raw = r.tab || "overview";
    const tab = ["kit", "assets"].includes(raw) ? "plan" : raw;
    const sub = ["kit", "assets", "plan"].includes(raw) ? r.sub : null;
    const h = V1.health(l), d = launchDate(l), kit = kitFor(l);
    const when = l.rollout ? `Rolling out, at ${l.rollout}` : d ? `${fmtDay(d)}${l.time && V1.clock ? `, ${V1.clock(l.time)} ${l.tz || "IST"}` : ""} · ${inDays(d)}` : "No date yet";
    const ok = kit.filter((k) => k.status === "approved").length;
    const body = raw === "results" && V1.resultsTab ? V1.resultsTab(l) : raw === "preview" ? previewAll(l, r) : tab === "plan" ? plan(l, sub) : tab === "content" ? V1.contentEditor(l) : overview(l);
    return `<div class="page v1p">
      ${V1.head({
        icon: l.icon, title: l.name, status: V1.healthSt(h),
        meta: `${esc(when)} · ${esc(levelName(levelOf(l)))} · ${esc(V1.prioLabel ? V1.prioLabel(l) : V1.prioOf(l))}${l.example ? " · Example" : ""}`,
        // Share update only wrote to a log nothing else read, so it's gone (26 Nov); Linear is where the requests are.
        action: (() => { const linked = !!(S.lin && S.lin.links && S.lin.links[l.id]), viewer = V1.isMember && V1.isMember(); return viewer && !linked ? "" : `<button class="btn" data-act="v1LinOpen" data-id="${l.id}" aria-label="${linked ? "Linear" : "Link to Linear"}">${icon("link", 16)}<span class="lbl">${linked ? "Linear" : "Link to Linear"}</span></button>`; })(),
        menu: V1.menu("launch", [
          { label: "Change day or level", act: "planEdit", data: { id: l.id } },
          { label: "Change who it's for", act: "v1Target", data: { id: l.id } },
          ...["P0", "P1", "P2"].filter((p) => p !== V1.prioOf(l)).map((p) => ({ label: `Move to ${p}`, act: "v1SetPrio", data: { id: l.id, p } })),

        ]),
      })}
      <nav class="vt" aria-label="Sections">${TABS_V1.map(([k, name]) => `<a href="#/l/${l.id}/${k}" ${tab === k ? 'aria-current="page"' : ""}>${name}${k === "plan" ? `<span class="vt-n tnum" title="${ok} of ${kit.length} approved">${ok} of ${kit.length} approved</span>` : ""}</a>`).join("")}</nav>
      ${body}
    </div>`;
  };

  /* ── Overview ── */
  function todos(l) {
    const out = [], kit = kitFor(l);
    const c = conflictFor(l);
    if (c && !c.resolved) out.push({ t: `${c.launches.length} launches on ${fmtDay(c.date)}`, btn: `<a class="btn sm" href="#/l/${l.id}/plan">Decide</a>`, owner: true });
    if (l.kind !== "festival" && !levelOf(l)) out.push({ t: "Level to decide", btn: `<button class="btn sm" data-act="planEdit" data-id="${l.id}">Set level</button>`, owner: true });
    const lateBy = {};
    kit.filter((k) => k.late).forEach((k) => (lateBy[k.owner] ||= []).push(k));
    // One row for everything late; the Teams card says who, with a Nudge each, so the list isn't repeated.
    const lateTeams = Object.keys(lateBy), lateN = kit.filter((k) => k.late).length;
    if (lateN) out.push({ t: `${lateN} touchpoint${lateN > 1 ? "s" : ""} late across ${lateTeams.length} team${lateTeams.length > 1 ? "s" : ""}`, tone: "bad", sub: "Who's late is in Teams", btn: !EMPTY || kit.some((k) => k.late && k.real) ? `<button class="btn sm" data-act="v1Nudge" data-team="${esc(lateTeams.length > 1 ? "every late team" : lateTeams[0])}">Nudge all</button>` : "", owner: true });
    const brief = kit.find((k) => k.id === "support-brief");
    if (brief && brief.due && daysFrom(brief.due, TODAY) > 0 && !S.planX.sent[l.id]) out.push({ t: "The brief to Support and Marketing hasn't gone", btn: `<a class="btn sm" href="#/l/${l.id}/plan/brief">See brief</a>`, owner: true });
    // Below-target results are marked in the Results card, so To do doesn't list them again.
    if (!RESULTS[l.id]) belowTarget().filter((m) => m.launch.id === l.id).forEach((m) => out.push({ t: `${m.name}: ${m.value}% of ${m.target}%`, tone: "bad", btn: "", owner: true }));
    V1.health(l).reasons.filter((x) => x.soon).forEach((x) => out.push({ t: x.t, sub: "Not started yet", btn: `<a class="btn sm" href="${x.href}">Open</a>` }));
    if (V1.festTodos) out.push(...V1.festTodos(l));
    const busy = V1.health(l).reasons.find((x) => x.href === "#/budget");
    if (busy) out.push({ t: busy.t, btn: `<a class="btn sm" href="#/budget">Budget</a>`, owner: true });
    // A member's To do is only what their touchpoints need: clashes, levels, nudges, the brief and the budget are the launch owner's.
    return V1.isMember && V1.isMember() ? out.filter((x) => !x.owner) : out;
  }
  function overview(l) {
    const t = V1.target(l), d = launchDate(l), kit = kitFor(l), list = todos(l);
    const teams = {};
    kit.forEach((k) => { const x = (teams[k.owner] ||= { n: 0, ready: 0, late: 0 }); x.n++; if (k.status === "approved") x.ready++; if (k.late) x.late++; if (k.late && (!EMPTY || k.real)) x.nudge = 1; });
    const facts = [
      ["Audience", t.aud === "rollout" ? `Rollout ${t.rollout}` : "All users"],
      ["Plans", t.plans.length === 3 ? "Every plan" : t.plans.map((p) => V1.PLANS[p]).join(", ")],
      ["Platform", t.plat.map((p) => V1.PLATFORMS[p]).join(", ")],
      ["Region", t.regions.join(", ")],
    ];
    const res = RESULTS[l.id];
    const results = res ? `<section class="card"><div class="ch"><h2>Results</h2><span class="faint">Day ${res.day} · example</span></div><div class="rs">${res.metrics.map((m) => {
      const tone = m.value == null ? "" : m.value < m.target ? "bad" : "good";
      return `<div class="rs-row"><span class="grow">${esc(m.name)}</span><span class="tnum ${tone === "bad" ? "late-ink" : tone === "good" ? "good-ink" : "faint"}">${m.value == null ? `At ${m.at}` : `${m.value}% / ${m.target}%`}</span><span class="bar rs-bar ${tone}"><i style="width:${Math.min(100, (m.value ?? 0) * 1.5)}%"></i><s style="left:${Math.min(100, m.target * 1.5)}%"></s></span></div>`;
    }).join("")}</div></section>` : "";
    // Once a launch is out, its results lead and its plan's dates are history: no Plan card, no empty To do.
    const isOutNow = !!(l.rollout || (d && daysFrom(d, TODAY) > 0));
    // The day before and the day itself, the page leads with what goes out that day and whether it's ready.
    const until = d ? daysFrom(TODAY, d) : null;
    const dayKs = until === 0 || until === 1 ? kit.filter((k) => V1.cat(k).out === 0) : [];
    const dayReady = dayKs.filter((k) => k.status === "approved").length;
    const dayCard = dayKs.length ? `<section class="card ld">
        <div class="ch"><h2>Going out ${until === 0 ? "today" : "tomorrow"}</h2><span class="${dayReady === dayKs.length ? "good-ink" : "late-ink"} tnum">${dayReady} of ${dayKs.length} ready</span></div>
        <div class="ld-bar"><i style="width:${Math.round((dayReady / dayKs.length) * 100)}%"></i></div>
        <div class="ld-list">${dayKs.map((k) => `<a class="ld-row" href="#/l/${l.id}/plan/${k.id}"><span class="tile sm">${icon(V1.WHERE[V1.cat(k).where].icon, 13)}</span><span class="grow"><b>${esc(k.name)}</b><span class="faint ellipsis">${esc(V1.placeLine ? V1.placeLine(k) : "")} · ${esc(k.owner)}</span></span>${V1.itemSt(k)}</a>`).join("")}</div>
        <div class="ld-foot"><a class="btn sm ghost" href="#/l/${l.id}/preview">See it as a user</a></div>
      </section>` : "";
    const todo = isOutNow && !list.length ? "" : `<section class="card">
          <div class="ch"><h2>To do</h2>${list.length ? `<span class="faint tnum">${list.length}</span>` : ""}</div>
          ${list.length ? `<div class="td">${[...list.filter((x) => x.tone !== "info").slice(0, 5), ...list.filter((x) => x.tone === "info")].map((x) => `<div class="td-row"><span class="td-dot ${x.tone || ""}"></span><span class="grow"><b>${esc(x.t)}</b>${x.sub ? `<span class="faint">${esc(x.sub)}</span>` : ""}</span>${x.btn}</div>`).join("")}
            ${list.filter((x) => x.tone !== "info").length > 5 ? `<p class="faint td-more">and ${list.filter((x) => x.tone !== "info").length - 5} more</p>` : ""}</div>`
          : `<p class="empty">${icon("check", 16)} Nothing to do. It's on track.</p>`}
        </section>`;
    return `<div class="ov">
      <div class="ov-main">
        ${isOutNow ? results : ""}
        ${dayCard}
        ${todo}
        ${isOutNow ? "" : `<section class="card"><div class="ch"><h2>Plan</h2><a class="btn sm ghost" href="#/l/${l.id}/plan">Open plan</a></div>${(V1.tlNew && V1.tlNew() ? V1.tlWeek(l, kit) : V1.planStrip(l, kit, { week: true })) || `<p class="empty">Set a launch day to see the plan's dates.</p>`}</section>`}
        ${V1.retroCard ? V1.retroCard(l) : ""}
        <section class="card"><div class="ch"><h2>Updates</h2></div><div class="ov-feed">${V1.updatesHtml(l)}</div></section>
      </div>
      <div class="ov-side">
        ${isOutNow ? "" : results}
        ${V1.campCard ? V1.campCard(l) : ""}
        <section class="card"><div class="ch"><h2>Facts</h2><button class="btn sm ghost" data-act="v1Target" data-id="${l.id}">Edit</button></div>
          <dl class="kv">${facts.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join("")}</dl></section>
        <section class="card"><div class="ch"><h2>Teams</h2></div>
          <div class="tm">${Object.entries(teams).filter(([name]) => !(V1.isMember && V1.isMember()) || S.allTeams || name === S.role || !teams[S.role]).map(([name, x]) => `<div class="tm-row"><span class="grow ellipsis">${esc(name)}</span>${x.late ? `<span class="late-ink tnum">${x.late} late</span>` : ""}<span class="bar"><i style="width:${Math.round((x.ready / x.n) * 100)}%"></i></span><span class="tnum faint">${x.ready}/${x.n}</span>${x.nudge ? `<button class="btn sm ghost tm-nudge" data-act="v1Nudge" data-team="${esc(name)}">Nudge</button>` : `<span class="tm-nudge"></span>`}</div>`).join("")}</div>${V1.isMember && V1.isMember() && teams[S.role] ? `<button class="linkish tm-all" data-act="v1AllTeams">${S.allTeams ? `Only ${esc(S.role)}` : "All teams"}</button>` : ""}</section>
      </div>
    </div>`;
  }
  ACT.v1Nudge = (el) => { toast(`Nudged ${el.dataset.team} in Linear`); };

  /* ── Plan ── */
  function plan(l, sub) {
    const kit = kitFor(l), ok = kit.filter((k) => k.status === "approved").length;
    const c = conflictFor(l);
    const decide = [];
    if (c && !c.resolved) decide.push(`<div class="dc-row"><span class="td-dot"></span><span class="grow"><b>${c.launches.length} launches on ${fmtDay(c.date)}</b><span class="faint">Each user sees one launch a day. Move one, or keep both and choose who goes first.</span></span>
      <span class="dc-btns">${c.launches.map((x) => `<button class="btn sm" data-act="planMove" data-id="${x.id}" data-to="${toISO(addDays(c.date, 1))}">Move ${esc(x.name)} to ${fmtDay(addDays(c.date, 1))}</button>`).join("")}${c.launches.map((x) => `<button class="btn sm" data-act="planFirst" data-iso="${c.iso}" data-id="${x.id}">Both, ${esc(x.name)} first</button>`).join("")}</span></div>`);
    if (l.kind !== "festival" && !levelOf(l)) decide.push(`<div class="dc-row"><span class="td-dot"></span><span class="grow"><b>Level to decide</b><span class="faint">It decides which touchpoints are suggested.</span></span><span class="dc-btns"><button class="btn sm" data-act="planEdit" data-id="${l.id}">Set level</button></span></div>`);
    const brief = kit.find((k) => k.id === "support-brief");
    // The same card as New launch; the right side is its Linear status and team, and the card opens its drawer.
    const pvId = (k) => { const ms = V1.momentsOf ? V1.momentsOf(k) : []; return ms.length ? ms[0].id : `k-${k.id}`; };
    const row = (k) => V1.tpCard(l, k, { go: `#/l/${l.id}/plan/${k.id}`, cls: `pk4-link ${sub === k.id ? "sel" : ""}`,
      note: ` · ${esc(k.owner)}, ready ${k.due ? fmtDay(k.due) : `${k.before}d before`}`,
      side: `${V1.itemSt(k)}${V1.cat(k).team ? "" : `<button class="btn sm ghost" data-act="go" data-href="#/l/${l.id}/preview/${pvId(k)}">Preview</button>`}` });
    const groups = V1.planGroups(kit, l).map(([key, name, ks]) => `<div class="pk4-sep"><span>${icon("calendar", 13)} ${esc(name)}</span><i></i><span class="faint tnum">${ks.length}</span></div>${ks.map(row).join("")}
      ${key === "team" && brief ? `<div class="pk4 on pk4-link ${sub === "brief" ? "sel" : ""}" data-go="#/l/${l.id}/plan/brief">${V1.tpDate(brief.due, "Before launch")}
        <div class="pk4-main"><b>Brief Support and Marketing</b><p>The email that tells them what's coming and what they do.</p><span class="pk4-where">${icon("inbox", 12)} Email · ${POD}</span></div>
        <div class="pk4-acts">${S.planX.sent[l.id] ? V1.st("Sent", "good") : brief.late ? V1.st("Late", "bad") : V1.st("Not sent", "quiet")}</div></div>` : ""}`).join("");
    const k = sub && sub !== "brief" ? kit.find((x) => x.id === sub) || V1.allItems(l).find((x) => x.id === sub) : null;
    if (V1.isMember && V1.isMember()) decide.length = 0; // the day and the level are the owner's decisions
    return `${decide.length ? `<section class="card dc-card">${decide.join("")}</section>` : ""}
      <section class="card">
        <div class="ch"><h2>${plural(kit.length, "touchpoint")}</h2><div class="row" style="gap:6px">${V1.syncChip ? V1.syncChip(l) : ""}<span class="faint tnum" style="margin-right:6px">${ok} approved</span><button class="btn sm" data-act="v1Add" data-id="${l.id}">${icon("plus", 14)} Add touchpoint</button></div></div>
        ${V1.linLine ? V1.linLine(l) : ""}
        ${V1.tlNew && V1.tlNew() ? planTl(l, kit, sub, brief, pvId) : `${V1.planStrip(l, kit)}
        <div class="pk4s">${groups || `<p class="empty">No touchpoints yet. Add some to start the plan.</p>`}</div>`}
      </section>
      ${sub === "brief" ? V1.briefPanel(l) : k ? V1.itemPanel(l, k) : ""}`;
  }
  /* The Plan tab on the shared timeline: each touchpoint on its day with its Linear status and Preview; a row
     opens its drawer, as the cards did. The brief to Support and Marketing is a row on its due day. */
  function planTl(l, kit, sub, brief, pvId) {
    if (!kit.length) return `<p class="empty">No touchpoints yet. Add some to start the plan.</p>`;
    const d = launchDate(l);
    const rows = kit.map((k) => { const c = V1.cat(k), w = V1.WHERE[c.where];
      return { id: k.id, name: k.name, out: c.out, date: V1.outDate(l, k), rel: V1.outLabel(l, k), late: !!k.late, lateNote: false, sel: sub === k.id, go: `#/l/${l.id}/plan/${k.id}`,
        meta: `${icon(w.icon, 12)} ${esc(w.name)} · ${esc(k.owner)} · ready ${k.due ? fmtDay(k.due) : `${k.before}d before`}`,
        side: `${V1.itemSt(k)}${k.late && (!EMPTY || k.real) ? `<button class="btn sm" data-act="v1Nudge" data-team="${esc(k.owner)}">Nudge</button>` : ""}${c.team ? "" : `<button class="btn sm ghost" data-act="go" data-href="#/l/${l.id}/preview/${pvId(k)}">Preview</button>`}`, ask: k.late ? k.owner : "" }; });
    if (brief) rows.push({ id: "brief", name: "Brief Support and Marketing", out: -99, date: brief.due || null, rel: "Before launch", sel: sub === "brief", go: `#/l/${l.id}/plan/brief`,
      meta: `${icon("inbox", 12)} Email · ${esc(POD)} · what's coming and what they do`, side: S.planX.sent[l.id] ? V1.st("Sent", "good") : brief.late ? V1.st("Late", "bad") : V1.st("Not sent", "quiet") });
    const time = l.time && V1.clock ? `${V1.clock(l.time)} ${l.tz || "IST"}` : "";
    return `<div class="tv-bar">${d ? V1.tlSeg(`plan-${l.id}`) : ""}</div>${V1.tlView({ key: `plan-${l.id}`, l, d, time, rows })}`;
  }
  /* The Overview card: the next seven days as the same list, nothing else. */
  V1.tlWeek = (l, kit) => {
    const d = launchDate(l); if (!d) return "";
    const end = addDays(TODAY, 6);
    const rows = kit.map((k) => ({ k, t: V1.outDate(l, k) })).filter(({ t }) => t && t >= TODAY && t <= end).map(({ k, t }) => { const w = V1.WHERE[V1.cat(k).where];
      return { id: k.id, name: k.name, out: V1.cat(k).out, date: t, late: !!k.late, lateNote: false, go: `#/l/${l.id}/plan/${k.id}`, meta: `${icon(w.icon, 12)} ${esc(w.name)} · ${esc(k.owner)}`, side: V1.itemSt(k) }; });
    if (!rows.length) { const nx = kit.map((k) => V1.outDate(l, k)).filter((t) => t && t > end).sort((a, b) => a - b)[0]; return `<p class="empty gt-none">Nothing reaches people in the next 7 days.${nx ? ` The next touchpoint goes out ${fmtDay(nx)}.` : ""}</p>`; }
    return `<p class="tv-sub faint">Next 7 days · ${fmtDay(TODAY)} – ${fmtDay(end)}</p>${V1.tlView({ key: `wk-${l.id}`, l, d, rows, others: false, mode: "list" })}`;
  };
  function previewAll(l, r) {
    return TABS.preview(l, r);
  }

  /* Share update: the page's main button. */
  ACT.v1Share = (el) => { S.modal = { kind: "v1Share", id: el.dataset.id }; };
  MODALS.v1Share = (m) => `<div class="modal" role="dialog" aria-modal="true" aria-label="Share update" style="width:min(520px,100%)">
      <div class="modal-head"><div><b>Share update</b><span>${esc(launchById(m.id).name)} · lands in Updates and in each team's inbox</span></div><button class="btn sm" data-act="closeModal">Close</button></div>
      <div class="modal-body">
        <textarea class="textarea" rows="4" data-in="v1NoteText" placeholder="A date change, a blocker, a link…" aria-label="Update">${esc(S.note.text)}</textarea>
        <div class="row" style="justify-content:space-between;margin-top:12px"><label class="v1-role"><select data-in="v1NoteTo" aria-label="Send to">${V1.ROLES.map((r) => `<option ${r === S.note.to ? "selected" : ""}>${r}</option>`).join("")}</select>${icon("chevD", 14)}</label>
          <button class="btn primary" data-act="v1Post" data-id="${m.id}">Share</button></div>
      </div></div>`;
  IN.v1NoteText = (el) => { S.note.text = el.value; };
  IN.v1NoteTo = (el) => { S.note.to = el.value; };
  ACT.v1Post = (el) => {
    const text = S.note.text.trim();
    if (!text) { toast("Write the update first"); return; }
    V1.logOf(launchById(el.dataset.id)).push({ note: true, ...V1.actor(), to: S.note.to, what: text });
    toast(`Shared with ${S.note.to === "All teams" ? "every team" : S.note.to}`);
    S.note.text = ""; S.modal = null;
  };

  /* ── Who it's for ── */
  ACT.v1Target = (el) => {
    const l = launchById(el.dataset.id);
    S.tEdit = { id: l.id, t: JSON.parse(JSON.stringify(V1.target(l))) };
    S.modal = { kind: "v1Target" };
  };
  MODALS.v1Target = () => {
    const e = S.tEdit, l = launchById(e.id);
    return `<div class="modal" role="dialog" aria-modal="true" aria-label="Who it's for" style="width:min(600px,100%)">
      <div class="modal-head"><div><b>Who it's for</b><span>${esc(l.name)} · suggestions follow this</span></div><button class="btn sm" data-act="closeModal">Close</button></div>
      <div class="modal-body">${V1.targetFields(e.t, "tEdit")}
        <div class="row" style="justify-content:flex-end;margin-top:22px;gap:8px"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="v1TargetSave">Save</button></div></div></div>`;
  };
  ACT.v1TargetSave = () => {
    const l = launchById(S.tEdit.id);
    const before = new Set(kitFor(l).map((k) => k.id));
    S.target[l.id] = S.tEdit.t;
    if (S.pick[l.id]) {
      const all = V1.allItems(l), ids = new Set(all.map((k) => k.id));
      const next = new Set([...S.pick[l.id]].filter((id) => ids.has(id)));
      all.filter((k) => k.why && !before.has(k.id)).forEach((k) => next.add(k.id));
      S.pick[l.id] = next;
    }
    const after = kitFor(l).map((k) => k.id);
    const added = after.filter((id) => !before.has(id)).length, removed = [...before].filter((id) => !after.includes(id)).length;
    HOOKS.log(l.id, "target", `Changed who it's for: ${V1.targetLine(S.tEdit.t)}`, "");
    S.modal = null;
    toast(added || removed ? `${added} touchpoint${added === 1 ? "" : "s"} added, ${removed} removed` : "Saved");
  };
  V1.targetFields = (t, obj) => {
    const tog = (field, val, label, type = "toggle") => `<button class="tchip" data-act="v1T" data-o="${obj}" data-f="${field}" data-v="${val}" data-type="${type}" aria-pressed="${type === "one" ? t[field] === val : t[field].includes(val)}">${label}</button>`;
    return `<div class="tf">
      <div class="tf-row"><b>Audience</b><div class="tf-ctl">${tog("aud", "all", "All users", "one")}${tog("aud", "rollout", "Rollout", "one")}${t.aud === "rollout" ? V1.ROLLOUTS.map((x) => tog("rollout", x, x, "one")).join("") : ""}</div></div>
      <div class="tf-row"><b>Plans</b><div class="tf-ctl">${Object.entries(V1.PLANS).map(([k, v]) => tog("plans", k, v)).join("")}</div></div>
      <div class="tf-row"><b>Platform</b><div class="tf-ctl">${Object.entries(V1.PLATFORMS).map(([k, v]) => tog("plat", k, v)).join("")}</div></div>
      <div class="tf-row"><b>Region</b><div class="tf-ctl">${V1.REGIONS.map((g) => tog("regions", g, g)).join("")}</div></div>
    </div>`;
  };
  /* The same choices as cards, each saying what it adds to the plan (the playbook's targeting rules). */
  const ADDS = { aud: "Staged rollout", plat: "Mobile", plans: "Paid plans only", regions: "Regional" };
  V1.targetCards = (t, obj) => {
    const tog = (field, val, label, type = "toggle") => `<button class="tchip" data-act="v1T" data-o="${obj}" data-f="${field}" data-v="${val}" data-type="${type}" aria-pressed="${type === "one" ? t[field] === val : t[field].includes(val)}">${label}</button>`;
    const adds = (f) => {
      const es = V1.EXTRA.filter((e) => e.why === ADDS[f]), on = es.filter((e) => e.when(t));
      const names = (xs) => xs.map((e) => e.name).join(" and ");
      return on.length ? `<p class="tc-adds">${icon("plus", 12)} Adds ${esc(names(on))}</p>` : `<p class="tc-adds faint">${esc({ aud: "A rollout", plat: "Mobile", plans: "Paid plans only", regions: "A region" }[f])} would add ${esc(names(es))}</p>`;
    };
    const card = (f, label, ctl) => `<div class="tc"><b>${label}</b><div class="tf-ctl">${ctl}</div>${adds(f)}</div>`;
    return `<div class="tcs">
      ${card("aud", "Audience", `${tog("aud", "all", "All users", "one")}${tog("aud", "rollout", "Rollout", "one")}${t.aud === "rollout" ? V1.ROLLOUTS.map((x) => tog("rollout", x, x, "one")).join("") : ""}`)}
      ${card("plans", "Plans", Object.entries(V1.PLANS).map(([k, v]) => tog("plans", k, v)).join(""))}
      ${card("plat", "Platform", Object.entries(V1.PLATFORMS).map(([k, v]) => tog("plat", k, v)).join(""))}
      ${card("regions", "Region", V1.REGIONS.map((g) => tog("regions", g, g)).join(""))}
    </div>`;
  };
  ACT.v1T = (el) => {
    const t = S[el.dataset.o].t, f = el.dataset.f, v = el.dataset.v;
    if (el.dataset.type === "one") t[f] = v;
    else {
      const has = t[f].includes(v);
      if (f === "regions") t[f] = v === "Global" ? ["Global"] : has ? t[f].filter((x) => x !== v) : [...t[f].filter((x) => x !== "Global"), v];
      else t[f] = has ? t[f].filter((x) => x !== v) : [...t[f], v];
      if (!t[f].length) t[f] = f === "regions" ? ["Global"] : [v];
    }
  };
})();
