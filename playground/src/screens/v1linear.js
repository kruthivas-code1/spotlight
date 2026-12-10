/* Linear: the real tracker behind each launch's requests. Read-only until someone asks for more:
   - the team map says which Linear team makes each Spotlight team's touchpoints (shared, editable);
   - a launch links to a Linear project, and its issues' states feed the plan (Late, ready, health) live;
   - creating the project and issues, moving a state and nudging are writes: each sits behind a confirm,
     names what it will do, and never runs on load. Without the connector, the simulated states stay. */
(() => {
  const LIN = "Linear";
  const SY = () => V1.sync || {};
  const DEFAULT_MAP = { "ToF pod": "Conversion", "Feature's pod": "Wingman", Marketing: "Growth EN", Support: "Customer Success", Design: "Design", "Business and product": "Operations" };
  S.lin ||= { map: { ...DEFAULT_MAP }, links: {} };
  V1.lin = { live: {}, err: {}, at: {}, teams: null, watching: {} };
  const L = V1.lin;
  const teamFor = (owner) => (S.lin.map && S.lin.map[owner]) || DEFAULT_MAP[owner] || "";
  // With the sample Linear (⌘K › Spotlight › Linear), Social Media Agent is linked to its made-up project, without saving a link.
  const linkOf = (l) => (S.lin.links && S.lin.links[l.id]) || (S.conn && S.conn.linear === "sample" && l.id === "sma" ? { project: "Social Media Agent launch", projectId: "P-SMA-1", issues: {}, sample: true } : null);

  /* Linear's state, in Spotlight's words. */
  const stateOf = (iss) => {
    const t = (iss.statusType || "").toLowerCase(), n = (iss.status || "").toLowerCase();
    if (t === "completed") return "Done";
    if (t === "started") return /review/.test(n) ? "In review" : "In progress";
    if (t === "backlog") return "Backlog";
    if (t === "canceled" || t === "duplicate") return "Backlog";
    return "Todo";
  };
  // A touchpoint's issue: the one recorded when Spotlight made it, else the issue whose title starts with its name.
  const issueFor = (l, k) => {
    const live = L.live[l.id]; if (!live) return null;
    const id = linkOf(l)?.issues?.[k.id];
    if (id && live[id]) return live[id];
    const name = k.name.toLowerCase();
    return Object.values(live).find((i) => (i.title || "").toLowerCase().startsWith(name)) || null;
  };
  V1.linIssue = issueFor;

  /* Real states win over the simulated ones, wherever a plan item is built. */
  const prevItem = HOOKS.item;
  HOOKS.item = (item) => {
    const it = prevItem ? prevItem(item) : item;
    if (!isV1() || !it.launch) return it;
    const iss = issueFor(it.launch, it);
    if (!iss) return it;
    const lstate = stateOf(iss), status = lstate === "Done" ? "approved" : lstate === "In review" ? "review" : "draft";
    const due = iss.dueDate ? parseISO(iss.dueDate) : it.due;
    return { ...it, lstate, status, due, linear: iss.id, linUrl: iss.url || "", real: true, late: !!due && daysFrom(due, TODAY) > 0 && status !== "approved" };
  };

  /* Keep each linked launch's issues current: one watch per project, every two minutes. */
  const FIELDS = ["id", "title", "status", "statusType", "dueDate", "team", "url", "project", "assignee"]; // assignee: who has it, on each task row (10 Dec)
  function watch(l) {
    const mcp = SY().mcp, link = linkOf(l);
    const w = L.watching[l.id];
    if (!mcp || !link || (w && w.project === link.project)) return;
    if (w && w.stop) w.stop();
    const input = { project: link.projectId || link.project, limit: 250, fields: FIELDS };
    const onData = (payload, storedAt) => {
      const issues = (payload && payload.issues) || [];
      L.live[l.id] = Object.fromEntries(issues.map((i) => [i.id, i]));
      L.err[l.id] = null; L.at[l.id] = storedAt || Date.now();
      render();
    };
    const onErr = (e) => {
      L.err[l.id] = (e && e.code) || "upstream_error";
      if (["needs_reauth", "server_not_connected", "blocked_by_policy", "approval_required", "not_in_manifest"].includes(L.err[l.id])) delete L.live[l.id];
      render();
    };
    if (typeof mcp.watchTool === "function") {
      const stop = mcp.watchTool(LIN, "list_issues", input, (ev) => (ev.type === "data" ? onData(ev.result.payload, ev.result.cache && ev.result.cache.storedAt) : onErr(ev.error)), { refetchInterval: 120000 });
      L.watching[l.id] = { project: link.project, stop };
    } else {
      L.watching[l.id] = { project: link.project };
      mcp.callTool(LIN, "list_issues", input).then((r) => onData(r.payload), onErr);
    }
  }
  AFTER.push(() => { if (!isV1() || !SY().mcp) return; for (const l of LAUNCHES) if (linkOf(l)) watch(l); });
  ACT.v1LinRefresh = (el) => {
    const l = launchById(el.dataset.id), mcp = SY().mcp; if (!l || !mcp) return false;
    mcp.callTool(LIN, "list_issues", { project: linkOf(l).projectId || linkOf(l).project, limit: 250, fields: FIELDS }, { cache: { refresh: true } })
      .then((r) => { L.live[l.id] = Object.fromEntries(((r.payload && r.payload.issues) || []).map((i) => [i.id, i])); L.err[l.id] = null; L.at[l.id] = Date.now(); render(); toast("Synced from Linear"); },
        (e) => { L.err[l.id] = e.code; render(); });
    return false;
  };

  /* What a connector error means for the person, and what fixes it. */
  const errLine = (code) => ({
    server_not_connected: "Linear isn't connected for you. Add it in claude.ai › Settings › Connectors.",
    needs_reauth: "Linear needs signing in again: reconnect it in claude.ai › Settings › Connectors.",
    not_in_manifest: "Linear isn't allowed for this page. Allow it from the page's Permissions menu.",
    approval_required: "Linear needs your OK for this page. Press Sync to allow it.",
    blocked_by_policy: "Your organization blocks this Linear action.",
    server_unavailable: "Linear didn't answer just now. It will try again shortly.",
  }[code] || (code ? "Linear couldn't be read just now." : ""));

  /* A line on the Plan tab: what this launch's Linear link is doing. */
  V1.linLine = (l) => {
    if (!isV1()) return "";
    const link = linkOf(l), mcp = SY().mcp;
    if (!mcp) return store.get("linHide") ? "" : `<div class="lin-line"><span class="lin-dot off"></span><span class="grow">Linear states are examples here. Open Spotlight in claude.ai with Linear connected to use real ones.</span><button class="btn sm ghost" data-act="v1LinHide">Got it</button></div>`;
    if (!link) return `<div class="lin-line"><span class="lin-dot off"></span><span class="grow">Not linked to Linear yet; states are examples.</span><button class="btn sm" data-act="v1LinOpen" data-id="${l.id}">Link to Linear</button></div>`;
    const n = L.live[l.id] ? Object.keys(L.live[l.id]).length : 0, matched = L.live[l.id] ? kitFor(l).filter((k) => k.real).length : 0;
    const err = L.err[l.id];
    return `<div class="lin-line"><span class="lin-dot ${err ? "bad" : L.live[l.id] ? "on" : ""}"></span><span class="grow">${err ? esc(errLine(err)) : L.live[l.id] ? `Linear · ${esc(link.project)} · ${matched} of ${kitFor(l).length} touchpoints matched to ${n} issues · synced ${fmtAgo(L.at[l.id])}` : `Linear · ${esc(link.project)} · reading…`}</span>
      <button class="btn sm ghost" data-act="v1LinRefresh" data-id="${l.id}">Sync</button><button class="btn sm ghost" data-act="v1LinOpen" data-id="${l.id}">Settings</button></div>`;
  };
  const fmtAgo = (t) => { if (!t) return "just now"; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? "just now" : m < 60 ? `${m} min ago` : `${Math.round(m / 60)} h ago`; };

  /* The launch's Linear dialog: link an existing project (read-only), see the team map, or create (a write, confirmed). */
  ACT.v1LinOpen = (el) => { S.linUi = { id: el.dataset.id, q: "", found: null, step: "main" }; S.modal = { kind: "v1Lin" }; };
  IN.v1LinQ = (el) => { S.linUi.q = el.value; };
  ACT.v1LinFind = () => {
    const mcp = SY().mcp; if (!mcp) return false;
    S.linUi.found = "loading"; render();
    mcp.callTool(LIN, "list_projects", { query: S.linUi.q || undefined, limit: 20, fields: ["id", "name", "status", "targetDate"] }, { cache: { staleTime: 60000, gcTime: 300000 } })
      .then((r) => { S.linUi.found = (r.payload && r.payload.projects) || []; render(); }, (e) => { S.linUi.found = { err: e.code }; render(); });
    return false;
  };
  ACT.v1LinPick = (el) => {
    const l = launchById(S.linUi.id);
    S.lin.links[l.id] = { project: el.dataset.name, projectId: el.dataset.pid || "", issues: (linkOf(l) || {}).issues || {} };
    if (L.watching[l.id] && L.watching[l.id].stop) L.watching[l.id].stop();
    delete L.watching[l.id];
    V1.logOf(l).push({ ...V1.actor(), what: `Linked to the Linear project ${el.dataset.name}` });
    S.modal = null; toast(`Linked to ${el.dataset.name} · reading its issues`);
  };
  ACT.v1LinUnlink = () => {
    const l = launchById(S.linUi.id), was = linkOf(l);
    if (L.watching[l.id] && L.watching[l.id].stop) L.watching[l.id].stop();
    delete S.lin.links[l.id]; delete L.live[l.id]; delete L.watching[l.id];
    V1.logOf(l).push({ ...V1.actor(), what: `Unlinked from the Linear project ${was ? was.project : ""}` });
    S.modal = null; toast("Unlinked. Nothing changed in Linear");
  };
  ACT.v1LinCreateAsk = () => { S.linUi.step = "create"; };
  ACT.v1LinBack = () => { S.linUi.step = "main"; };

  // What creating would make: one project, one issue per touchpoint, each in its team's Linear team.
  const plan = (l) => kitFor(l).map((k) => ({ k, team: teamFor(k.owner), due: k.due ? toISO(k.due) : null }));
  MODALS.v1Lin = () => {
    const u = S.linUi, l = launchById(u.id), link = linkOf(l), mcp = SY().mcp;
    const head = `<div class="modal-head"><div><b>Linear · ${esc(l.name)}</b><span>Its project and issues</span></div><button class="btn sm" data-act="closeModal">Close</button></div>`;
    if (!mcp) return `<div class="modal" role="dialog" aria-modal="true" aria-label="Linear" style="width:min(560px,100%)">${head}<div class="modal-body"><p class="muted">Linear isn't available in this view. Open Spotlight in claude.ai with the Linear connector added (Settings › Connectors), then allow it for this page.</p></div></div>`;
    if (u.step === "create") {
      const rows = plan(l), byTeam = rows.reduce((m, r) => ((m[r.team || "No team mapped"] ||= []).push(r), m), {});
      const unmapped = rows.filter((r) => !r.team).length;
      return `<div class="modal" role="dialog" aria-modal="true" aria-label="Create in Linear" style="width:min(640px,100%)">${head}
        <div class="modal-body lin-create">
          <p><b>This writes to your Linear workspace.</b> It creates one project, <b>Launch: ${esc(l.name)}</b>, and <b>${rows.length} issues</b>, one per touchpoint, each with its due date and a line on what to make.</p>
          <div class="lin-teams">${Object.entries(byTeam).map(([t, rs]) => `<div><b>${esc(t)}</b><span class="faint">${rs.map((r) => esc(r.k.name)).join(", ")}</span></div>`).join("")}</div>
          ${unmapped ? `<p class="late-ink">${unmapped} touchpoints have no Linear team. Map their teams first.</p>` : ""}
          <div class="row" style="justify-content:space-between;margin-top:14px"><button class="btn ghost" data-act="v1LinBack">Back</button><button class="btn primary" data-act="v1LinCreate" ${unmapped || u.busy ? "disabled" : ""}>${u.busy ? "Creating…" : `Create ${rows.length} issues in Linear`}</button></div>
        </div></div>`;
    }
    const found = u.found;
    const list = found === "loading" ? `<p class="faint">Looking…</p>` : found && found.err ? `<p class="late-ink">${esc(errLine(found.err))}</p>` : Array.isArray(found) ? (found.length ? found.map((p) => `<div class="lin-p"><span class="grow"><b>${esc(p.name)}</b><span class="faint">${esc((p.status && (p.status.name || p.status)) || "")}${p.targetDate ? ` · target ${esc(p.targetDate)}` : ""}</span></span><button class="btn sm" data-act="v1LinPick" data-name="${esc(p.name)}" data-pid="${esc(p.id)}">Link</button></div>`).join("") : `<p class="faint">No projects match.</p>`) : "";
    return `<div class="modal" role="dialog" aria-modal="true" aria-label="Linear" style="width:min(640px,100%)">${head}
      <div class="modal-body lin-main">
        ${link ? `<div class="lin-now"><span class="lin-dot on"></span><span class="grow">Linked to <b>${esc(link.project)}</b>. Its issues' states feed this plan.</span><button class="btn sm ghost" data-act="v1LinUnlink">Unlink</button></div>` : ""}
        <h4>Link an existing Linear project</h4>
        <p class="faint">Reads its issues and matches them to touchpoints by name. Nothing in Linear changes.</p>
        <div class="row lin-q"><input class="input" data-in="v1LinQ" value="${esc(u.q)}" placeholder="Search projects, e.g. Social Media Agent launch" aria-label="Search Linear projects"><button class="btn" data-act="v1LinFind">Search</button></div>
        <div class="lin-list">${list}</div>
        <h4>Or create it in Linear</h4>
        <p class="faint">One project and an issue per touchpoint, in each team's Linear team. You'll see exactly what's created before anything is.</p>
        <div class="row" style="gap:8px"><button class="btn" data-act="v1LinCreateAsk" ${link ? "disabled" : ""}>Review what would be created</button><button class="btn ghost" data-act="v1LinMapOpen">Team map</button></div>
      </div></div>`;
  };

  /* The write itself: only from the confirm screen's button. Never on load, never retried unattended. */
  ACT.v1LinCreate = async () => {
    const u = S.linUi, l = launchById(u.id), mcp = SY().mcp; if (!mcp || u.busy) return false;
    u.busy = true; render();
    const rows = plan(l), teams = [...new Set(rows.map((r) => r.team))];
    const name = `Launch: ${l.name}`;
    try {
      await mcp.callTool(LIN, "save_project", { name, setTeams: teams, targetDate: launchDate(l) ? toISO(launchDate(l)) : null, summary: `${levelName(levelOf(l) || "feature")} · launches ${launchDate(l) ? fmtDay(launchDate(l)) : "with no date yet"} · planned in Spotlight` });
      const issues = {};
      for (const r of rows) {
        const res = await mcp.callTool(LIN, "save_issue", { team: r.team, project: name, title: `${r.k.name} · ${l.name}`, dueDate: r.due, description: `${V1.cat(r.k).what || ""}\n\nReaches users ${V1.outLabel(l, r.k)}. Made by ${r.k.owner}. Planned in Spotlight.` });
        const id = res.payload && (res.payload.id || res.payload.identifier || (res.payload.issue && res.payload.issue.id));
        if (id) issues[r.k.id] = id;
      }
      S.lin.links[l.id] = { project: name, projectId: "", issues };
      delete L.watching[l.id];
      V1.logOf(l).push({ ...V1.actor(), what: `Created ${rows.length} Linear issues in ${name}` });
      S.modal = null; toast(`Created ${rows.length} issues in Linear`);
    } catch (e) {
      u.busy = false;
      toast(e && e.code === "tool_error" ? `Linear refused: ${(e.message || "").slice(0, 120)}` : `Linear didn't confirm. Check Linear before trying again: some issues may exist.`);
    }
    u.busy = false; render();
  };

  /* The team map: which Linear team makes each Spotlight team's touchpoints. */
  ACT.v1LinMapOpen = () => {
    S.linMap = { draft: { ...DEFAULT_MAP, ...(S.lin.map || {}) } };
    S.modal = { kind: "v1LinMap" };
    const mcp = SY().mcp;
    if (mcp && !L.teams) mcp.callTool(LIN, "list_teams", { limit: 100 }, { cache: { staleTime: 600000, gcTime: 3600000 } }).then((r) => { L.teams = ((r.payload && r.payload.teams) || []).map((t) => t.name).sort(); render(); }, (e) => { L.teams = { err: e.code }; render(); });
  };
  IN.v1LinMap = (el) => { S.linMap.draft[el.dataset.t] = el.value; };
  MODALS.v1LinMap = () => {
    const d = S.linMap.draft, names = Array.isArray(L.teams) ? L.teams : [];
    const opts = (cur) => [...new Set([cur, ...names].filter(Boolean))].map((n) => `<option ${n === cur ? "selected" : ""}>${esc(n)}</option>`).join("");
    return `<div class="modal" role="dialog" aria-modal="true" aria-label="Team map" style="width:min(560px,100%)">
      <div class="modal-head"><div><b>Team map</b><span>Which Linear team makes each team's touchpoints</span></div><button class="btn sm" data-act="closeModal">Close</button></div>
      <div class="modal-body lin-map">
        ${L.teams && L.teams.err ? `<p class="late-ink">${esc(errLine(L.teams.err))}</p>` : !L.teams && SY().mcp ? `<p class="faint">Reading your Linear teams…</p>` : ""}
        ${Object.keys(d).map((t) => `<div class="lin-mrow"><b>${esc(t)}</b><label class="v1-role"><select data-in="v1LinMap" data-t="${esc(t)}" aria-label="Linear team for ${esc(t)}">${opts(d[t])}</select>${icon("chevD", 14)}</label></div>`).join("")}
        <div class="row" style="justify-content:flex-end;gap:8px;margin-top:12px"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="v1LinMapSave">Save map</button></div>
      </div></div>`;
  };
  ACT.v1LinMapSave = () => { S.lin.map = { ...S.linMap.draft }; S.pbLog.push({ id: "linear", ...V1.actor(), what: "Changed the Linear team map" }); S.modal = null; toast("Team map saved for everyone"); };

  /* Nudge: on a linked launch, a comment on each late issue of that team (a write, confirmed); else say what's missing. */
  ACT.v1Nudge = (el) => {
    const r = parseRoute(), l = r.name === "launch" ? launchById(r.id) : null;
    if (!l || !linkOf(l) || !SY().mcp) { toast(l && !linkOf(l) ? "Link this launch to Linear to nudge for real" : "Linear isn't connected here"); return; }
    const team = el.dataset.team, late = kitFor(l).filter((k) => k.late && k.real && (team === "every late team" || k.owner === team));
    if (!late.length) { toast("No late Linear issues to nudge"); return; }
    S.linNudge = { id: l.id, team, keys: late.map((k) => k.id) }; S.modal = { kind: "v1LinNudge" };
  };
  MODALS.v1LinNudge = () => {
    const n = S.linNudge, l = launchById(n.id), ks = kitFor(l).filter((k) => n.keys.includes(k.id));
    return `<div class="modal" role="dialog" aria-modal="true" aria-label="Nudge in Linear" style="width:min(520px,100%)">
      <div class="modal-head"><div><b>Nudge in Linear</b><span>Posts a comment on ${ks.length} late issue${ks.length > 1 ? "s" : ""}</span></div><button class="btn sm" data-act="closeModal">Close</button></div>
      <div class="modal-body"><div class="lin-teams">${ks.map((k) => `<div><b>${esc(k.linear)}</b><span class="faint">${esc(k.name)} · was due ${k.due ? fmtDay(k.due) : ""}</span></div>`).join("")}</div>
        <p class="faint" style="margin-top:10px">The comment: "${esc(l.name)} launches ${launchDate(l) ? fmtDay(launchDate(l)) : "soon"}; this was due on its date. Can it land today?"</p>
        <div class="row" style="justify-content:flex-end;gap:8px;margin-top:12px"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="v1LinNudgeGo" ${n.busy ? "disabled" : ""}>${n.busy ? "Posting…" : "Post comments"}</button></div></div></div>`;
  };
  ACT.v1LinNudgeGo = async () => {
    const n = S.linNudge, l = launchById(n.id), mcp = SY().mcp; if (!mcp || n.busy) return false;
    n.busy = true; render();
    let ok = 0;
    for (const k of kitFor(l).filter((x) => n.keys.includes(x.id))) {
      try { await mcp.callTool(LIN, "save_comment", { issueId: k.linear, body: `${l.name} launches ${launchDate(l) ? fmtDay(launchDate(l)) : "soon"}; this was due ${k.due ? fmtDay(k.due) : "already"}. Can it land today? (from Spotlight)` }); ok++; } catch (e) { /* counted below */ }
    }
    V1.logOf(l).push({ ...V1.actor(), what: `Nudged ${ok} late issue${ok === 1 ? "" : "s"} in Linear` });
    S.modal = null; toast(ok === n.keys.length ? `Nudged ${ok} issues in Linear` : `Nudged ${ok} of ${n.keys.length}; check Linear for the rest`);
  };

  /* Moving a state on a real issue writes to Linear: confirm first. */
  const prevState = ACT.v1State;
  ACT.v1State = (el) => {
    const [lid, kid] = el.dataset.key.split(":"), l = launchById(lid), k = l && kitFor(l).find((x) => x.id === kid);
    if (!k || !k.real || !SY().mcp) return prevState(el);
    S.linMove = { key: el.dataset.key, to: el.dataset.to, issue: k.linear, name: k.name }; S.modal = { kind: "v1LinMove" };
  };
  MODALS.v1LinMove = () => { const m = S.linMove; return `<div class="modal" role="dialog" aria-modal="true" aria-label="Move in Linear" style="width:min(460px,100%)">
      <div class="modal-head"><div><b>Move ${esc(m.issue)} to ${esc(m.to)}?</b><span>${esc(m.name)} · this changes it in Linear</span></div><button class="btn sm" data-act="closeModal">Close</button></div>
      <div class="modal-body"><div class="row" style="justify-content:flex-end;gap:8px"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="v1LinMoveGo">Move in Linear</button></div></div></div>`; };
  const TO_LINEAR = { "In progress": "In Progress", "In review": "In Review", Done: "Done", Todo: "Todo", Backlog: "Backlog" };
  ACT.v1LinMoveGo = async () => {
    const m = S.linMove, mcp = SY().mcp; if (!mcp) return false;
    S.modal = null; render();
    try {
      await mcp.callTool(LIN, "save_issue", { id: m.issue, state: TO_LINEAR[m.to] || m.to });
      const lid = m.key.split(":")[0];
      toast(`${m.issue} moved to ${m.to} in Linear`);
      if (typeof mcp.invalidate === "function") mcp.invalidate(LIN, "list_issues").catch(() => {});
      ACT.v1LinRefresh({ dataset: { id: lid } });
    } catch (e) { toast(e && e.code === "tool_error" ? `Linear refused the move` : `Linear didn't confirm the move; check it there`); }
  };
})();
