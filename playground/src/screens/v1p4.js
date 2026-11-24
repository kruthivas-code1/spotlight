/* V1 phase 4: close the loop.
   Campaign results from MoEngage (read-only, the viewer's own connector) · an auto retro once a launch is out ·
   the weekly report copied, downloaded or summarised · the playbook and How it works on the V1 design. */
(() => {
  const MOE = "MoEngage MCP";
  S.camps ||= {}; S.campStats ||= {}; S.retro ||= {};
  const SY = () => V1.sync || {};
  const pct = (n) => (typeof n === "number" ? `${Math.round(n * 10) / 10}%` : "–");
  const num = (n) => (typeof n === "number" ? n.toLocaleString() : "–");
  const mcpCopy = (e) => ({
    server_not_connected: "Add MoEngage in claude.ai Settings › Connectors to see results.",
    needs_reauth: "Reconnect MoEngage in claude.ai Settings › Connectors.",
    not_in_manifest: "MoEngage isn't allowed for this page for you.",
    blocked_by_policy: "Your organisation blocks this MoEngage tool.",
    selection_required: "Choose which MoEngage connector to use when claude.ai asks.",
    approval_required: "MoEngage needs your approval. Try again and allow it.",
  }[e && e.code] || "MoEngage didn't answer. Try again in a moment.");

  /* ── Campaign results: link a launch's campaigns, read their stats live ── */
  function fetchStats(l) {
    const camps = S.camps[l.id] || [], mcp = SY().mcp;
    if (!mcp || !camps.length) return;
    const now = new Date();
    for (const c of camps) {
      if (S.campStats[c.id]) continue;
      S.campStats[c.id] = { loading: true };
      const start = c.sent ? new Date(c.sent.slice(0, 10)) : addDays(now, -29);
      const end = new Date(Math.min(addDays(start, 29).getTime(), now.getTime()));
      mcp.callTool(MOE, "get_campaign_stats", { campaign_ids: [c.id], start_date: toISO(start), end_date: toISO(end), context: "Spotlight: results for a launch's linked campaign", intent: "performance_analysis" }, { cache: { staleTime: 600000, gcTime: 3600000 } })
        .then((res) => {
          const row = ((res.payload && res.payload.campaigns) || []).find((x) => x.campaign_id === c.id) || ((res.payload && res.payload.campaigns) || [])[0];
          S.campStats[c.id] = row && row.all_variations ? { s: row.all_variations, at: Date.now(), range: `${fmtDM(start)} – ${fmtDM(end)}` } : { err: "No numbers for this campaign yet." };
        }, (e) => { S.campStats[c.id] = { err: mcpCopy(e) }; })
        .finally(() => render());
    }
  }
  V1.campCard = (l) => {
    const mcp = SY().mcp, camps = S.camps[l.id] || [];
    if (!mcp && !camps.length) return "";
    fetchStats(l);
    const row = (c) => {
      const st = S.campStats[c.id] || {}, s = st.s;
      const email = c.channel === "EMAIL", push = c.channel === "PUSH";
      return `<div class="cp-row"><div class="row" style="gap:8px"><span class="chip">${esc(c.channel || "Campaign")}</span><b class="grow ellipsis">${esc(c.name)}</b>
          <button class="btn sm ghost icon" style="width:26px;height:26px" data-act="v1Unlink" data-l="${l.id}" data-c="${esc(c.id)}" aria-label="Unlink ${esc(c.name)}">${icon("x", 13)}</button></div>
        ${st.loading ? `<p class="faint cp-note">Loading from MoEngage…</p>` : st.err ? `<p class="faint cp-note">${esc(st.err)}</p>` : s ? `<div class="cp-stats">
          <span><b class="tnum">${num(s.sent)}</b><i>Sent</i></span><span><b class="tnum">${pct(s.delivery_rate)}</b><i>Delivered</i></span>
          ${email ? `<span><b class="tnum">${pct(s.open_rate)}</b><i>Opened</i></span>` : push ? `<span><b class="tnum">${num(s.impression)}</b><i>Seen</i></span>` : ""}
          <span><b class="tnum">${pct(s.ctr)}</b><i>Clicked</i></span></div><p class="faint cp-note">Live from MoEngage · ${esc(st.range)}</p>` : ""}
      </div>`;
    };
    return `<section class="card"><div class="ch"><h2>Campaign results</h2>${mcp ? `<button class="btn sm" data-act="v1Link" data-l="${l.id}">${icon("plus", 13)} Link</button>` : ""}</div>
      <div class="cp">${camps.map(row).join("") || `<p class="empty">Link the MoEngage campaigns that carry this launch to see how they did.</p>`}</div></section>`;
  };
  S.link = { q: "", res: null, busy: false, err: "" };
  ACT.v1Link = (el) => { const l = launchById(el.dataset.l); S.link = { q: l.name.split(":")[0], res: null, busy: false, err: "" }; S.modal = { kind: "v1Link", id: l.id }; setTimeout(() => ACT.v1LinkSearch()); };
  IN.v1LinkQ = (el) => { S.link.q = el.value; };
  ACT.v1LinkSearch = () => {
    const mcp = SY().mcp; if (!mcp || S.link.busy) return false;
    S.link.busy = true; S.link.err = ""; render();
    mcp.callTool(MOE, "search_campaigns", { name: S.link.q.trim() || null, limit: 10, status: ["SENT", "ACTIVE", "SCHEDULED", "SENDING"], context: "Spotlight: find the campaigns that carry a launch", intent: "campaign_discovery" })
      .then((res) => { S.link.res = ((res.payload && res.payload.data && res.payload.data.campaigns) || []).map((c) => ({ id: c.campaign_id, name: (c.basic_details && c.basic_details.name) || c.campaign_id, channel: c.channel || "", status: c.status || "", sent: c.sent_time || c.created_at || "" })); },
        (e) => { S.link.res = []; S.link.err = e && e.code === "tool_error" ? "No campaigns match that name." : mcpCopy(e); })
      .finally(() => { S.link.busy = false; render(); });
    return false;
  };
  MODALS.v1Link = (m) => {
    const l = launchById(m.id), have = new Set((S.camps[l.id] || []).map((c) => c.id));
    return `<div class="modal" role="dialog" aria-modal="true" aria-label="Link a MoEngage campaign" style="width:min(560px,100%)">
      <div class="modal-head"><div><b>Link a MoEngage campaign</b><span>${esc(l.name)} · read-only, from your MoEngage</span></div><button class="btn sm" data-act="closeModal">Close</button></div>
      <div class="modal-body"><div class="row" style="gap:8px"><input class="input" data-in="v1LinkQ" value="${esc(S.link.q)}" placeholder="Campaign name" aria-label="Campaign name"><button class="btn" data-act="v1LinkSearch">${S.link.busy ? "Searching…" : "Search"}</button></div>
        <div class="lk">${S.link.err ? `<p class="faint">${esc(S.link.err)}</p>` : ""}${(S.link.res || []).map((c) => `<div class="lk-row"><span class="chip">${esc(c.channel || "–")}</span><span class="grow"><b>${esc(c.name)}</b><span class="faint">${esc(c.status)}${c.sent ? ` · ${esc(c.sent.slice(0, 10))}` : ""}</span></span>
          ${have.has(c.id) ? `<span class="faint">Linked</span>` : `<button class="btn sm" data-act="v1LinkPick" data-l="${l.id}" data-c="${esc(c.id)}">Link</button>`}</div>`).join("")}
        ${S.link.res && !S.link.res.length && !S.link.err ? `<p class="faint">No sent or active campaigns match.</p>` : ""}</div></div></div>`;
  };
  ACT.v1LinkPick = (el) => {
    const c = (S.link.res || []).find((x) => x.id === el.dataset.c); if (!c) return;
    (S.camps[el.dataset.l] ||= []).push(c);
    HOOKS.log(el.dataset.l, "results", `Linked the MoEngage campaign “${c.name}”`, "");
    toast(`${c.name} linked`);
  };
  ACT.v1Unlink = (el) => { S.camps[el.dataset.l] = (S.camps[el.dataset.l] || []).filter((c) => c.id !== el.dataset.c); };

  /* ── Auto retro: once a launch is out, what happened and what to keep ── */
  const isOut = (l) => !!l.rollout || (launchDate(l) && daysFrom(launchDate(l), TODAY) >= 0);
  function facts(l) {
    const kit = kitFor(l), d = launchDate(l);
    const done = kit.filter((k) => k.status === "approved");
    const lateAtLaunch = kit.filter((k) => k.due && d && k.status !== "approved" && daysFrom(k.due, d) > 0);
    const res = (RESULTS[l.id] || { metrics: [] }).metrics.filter((m) => m.value != null);
    const decisions = V1.logOf(l).filter((e) => !e.note && e.who !== "Claude").length;
    const camps = (S.camps[l.id] || []).map((c) => ({ c, s: (S.campStats[c.id] || {}).s })).filter((x) => x.s);
    return { kit, done, lateAtLaunch, res, decisions, camps };
  }
  V1.retroCard = (l) => {
    if (!isOut(l)) return "";
    const f = facts(l), r = S.retro[l.id], busy = S.retroBusy === l.id;
    const days = l.rollout ? `Day ${l.day || "?"} of the rollout` : `${daysFrom(launchDate(l), TODAY)} days after launch`;
    return `<section class="card rt"><div class="ch"><h2>Retro</h2><span class="faint">${days}</span></div>
      <div class="rt-facts">
        <span><b class="tnum">${f.done.length}/${f.kit.length}</b><i>Touchpoints went out</i></span>
        <span><b class="tnum ${f.lateAtLaunch.length ? "late-ink" : ""}">${f.lateAtLaunch.length}</b><i>Still open at launch</i></span>
        <span><b class="tnum">${f.decisions}</b><i>Decisions logged</i></span>
        ${RESULTS[l.id] ? "" : `<span><b class="tnum">${f.res.filter((m) => m.value >= m.target).length}/${f.res.length}</b><i>Results on target</i></span>`}
      </div>
      ${r ? `<div class="rt-out"><p>${esc(r.summary || "")}</p>
          <div class="rt-cols"><div><h3>Keep</h3><ul>${(r.keep || []).map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div><div><h3>Change next time</h3><ul>${(r.change || []).map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div></div>
          <p class="faint" style="font-size:12px">Written with Claude from the facts above · ${esc(r.on || "")}</p></div>` : ""}
      ${SY().ai ? `<div class="rt-act"><button class="btn ${r ? "" : "primary"} sm" data-act="v1Retro" data-l="${l.id}" ${busy ? "disabled" : ""}>${icon("wand", 13)} ${busy ? "Writing…" : r ? "Write it again" : "Write the retro with Claude"}</button></div>` : ""}
    </section>`;
  };
  ACT.v1Retro = (el) => {
    const l = launchById(el.dataset.l), ai = SY().ai; if (!l || !ai) return false;
    const f = facts(l);
    const prompt = `You write short launch retros for Emergent's ToF pod. Plain, specific, no emoji, no hype.
Launch: ${l.name} (${levelName(levelOf(l) || "feature")}), ${l.rollout ? `rolling out at ${l.rollout}` : `launched ${fmtDay(launchDate(l))}`}.
Touchpoints approved and out: ${f.done.map((k) => k.name).join(", ") || "none"} (${f.done.length} of ${f.kit.length}).
Still open at launch day: ${f.lateAtLaunch.map((k) => `${k.name} (${k.owner})`).join(", ") || "none"}.
Results against targets (example numbers): ${f.res.map((m) => `${m.name} ${m.value}% vs ${m.target}%`).join("; ") || "none yet"}.
Campaigns (live from MoEngage): ${f.camps.map(({ c, s }) => `${c.name}: sent ${s.sent}, delivered ${s.delivery_rate}%, clicked ${s.ctr}%`).join("; ") || "none linked"}.
Decisions: ${V1.logOf(l).filter((e) => !e.note).map((e) => e.what + (e.why ? ` (${e.why})` : "")).slice(-10).join("; ") || "none"}.
Reply with only JSON: {"summary": "two sentences", "keep": ["up to 3 short points"], "change": ["up to 3 short points"]}`;
    S.retroBusy = l.id; render();
    ai.json(prompt, { cache: false }).then((out) => {
      S.retro[l.id] = { summary: String(out.summary || ""), keep: (out.keep || []).slice(0, 3).map(String), change: (out.change || []).slice(0, 3).map(String), on: fmtDM(TODAY) };
      HOOKS.log(l.id, "retro", "Wrote the retro with Claude", "");
    }, (e) => toast(e && e.code === "rate_limited" ? "Claude is busy for you; try again in a minute." : "Claude couldn't write the retro. Try again."))
      .finally(() => { S.retroBusy = null; render(); });
    return false;
  };

  /* ── Weekly report: copy for Slack, download, summarise ── */
  function reportText() {
    const rep = nextReport();
    const lines = [`*Spotlight weekly: ${fmtDM(rep)}*`, ""];
    if (S.repSum) lines.push(S.repSum, "");
    const sec = (t, xs) => { lines.push(`*${t}*`); (xs.length ? xs : ["Nothing"]).forEach((x) => lines.push(`• ${x}`)); lines.push(""); };
    sec("Out now", outNow().map((l) => `${l.name}${l.rollout ? `, rolling out at ${l.rollout}` : ""}`));
    sec("Coming in the next two weeks", comingSoon().map((l) => `${l.name}, ${fmtDay(launchDate(l))} (${V1.health(l).label})`));
    sec("Needs attention", V1.byPriority().filter((l) => ["off", "risk"].includes(V1.health(l).status)).map((l) => `${l.name}: ${V1.health(l).reasons.map((r) => r.t).join("; ")}`));
    sec("Late", needsYou().map((k) => `${k.name} · ${k.launch.name} (${k.owner})`));
    lines.push("Full plan in Spotlight.");
    return lines.join("\n");
  }
  HOOKS.reportActions = () => `<div class="ra">${S.repSum ? `<p class="ra-sum">${esc(S.repSum)}</p>` : ""}
      <div class="row ra-btns"><button class="btn sm" data-act="v1RepCopy">${icon("link", 13)} Copy for Slack</button>
        ${SY().dl ? `<button class="btn sm" data-act="v1RepDl">${icon("upload", 13, 'style="transform:rotate(180deg)"')} Download</button>` : ""}
        ${SY().ai ? `<button class="btn sm" data-act="v1RepSum" ${S.repBusy ? "disabled" : ""}>${icon("wand", 13)} ${S.repBusy ? "Writing…" : S.repSum ? "Summarise again" : "Summary with Claude"}</button>` : ""}</div>
      <p class="faint ra-note">Built from live data. Posting to Slack or email needs a connector, so copy it there for now.</p></div>`;
  ACT.v1RepCopy = () => {
    const t = V1.reportText ? V1.reportText() : reportText();
    const done = () => toast("Copied. Paste it into Slack.");
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, () => fallback(t, done)); else fallback(t, done);
    return false;
  };
  function fallback(t, done) { const ta = document.createElement("textarea"); ta.value = t; document.body.append(ta); ta.select(); try { document.execCommand("copy"); done(); } catch { toast("Couldn't copy here; use Download instead."); } ta.remove(); }
  ACT.v1RepDl = () => {
    const dl = SY().dl; if (!dl) return false;
    dl.save({ filename: `spotlight-weekly-${toISO(nextReport())}.md`, data: (V1.reportText ? V1.reportText() : reportText()).replace(/^\*(.+)\*$/gm, "## $1").replace(/^• /gm, "- ") })
      .then(() => toast("Report saved"), (e) => { if (!e || e.code !== "declined") toast("Couldn't save the report here."); });
    return false;
  };
  ACT.v1RepSum = () => {
    const ai = SY().ai; if (!ai) return false;
    S.repBusy = true; render();
    ai(`Summarise this weekly launch report for leadership in three plain sentences: what's out, what's coming, and the one thing that most needs help. No emoji, no greetings.\n\n${reportText()}`, { cache: false })
      .then((r) => { S.repSum = r.text.trim(); }, () => toast("Claude couldn't summarise right now."))
      .finally(() => { S.repBusy = false; render(); });
    return false;
  };

  /* ── The playbook and How it works, on the V1 design ── */
  const origPb = SCREENS.playbook, origHow = SCREENS.how;
  S.pbLv ??= "all";
  const DOT = { y: "●", d: "○", "-": "–" };
  SCREENS.playbook = (r) => {
    if (!isV1()) return origPb(r);
    const idx = { big: 0, feature: 1, improvement: 2 }[S.pbLv];
    const tps = TOUCHPOINTS.filter((t) => S.pbLv === "all" || t.lv[idx] !== "-");
    return `<div class="page v1p">
      ${V1.head({ title: "The playbook", meta: `24 touchpoints in four scopes · a Big launch gets 24, a Feature 18, an Improvement 8` })}
      <div class="vpb-bar"><div class="seg">${[["all", "Every level"], ["big", "Big launch"], ["feature", "Feature"], ["improvement", "Improvement"]].map(([k, v]) => `<button data-act="v1PbLv" data-v="${k}" aria-pressed="${S.pbLv === k}">${v}</button>`).join("")}</div><span class="faint">● gets it · ○ as a draft · – doesn't</span></div>
      <section class="card">${SCOPES.map((sc) => {
        const rows = tps.filter((t) => t.scope === sc.n);
        if (!rows.length) return "";
        return `<div class="pg"><div class="pg-h"><b>${esc(sc.name)}</b><span class="faint">${esc(sc.line)}</span></div>
          <div class="vpb-head faint"><span></span><span>Touchpoint</span><span>Big</span><span>Feature</span><span>Improv.</span><span>When</span><span>Stops when</span></div>
          ${rows.map((t) => `<a class="vpb-row" href="#/l/github/preview/${t.id}"><span class="tile sm">${icon(WHERE[t.where].icon, 14)}</span>
            <span class="pp-t"><b>${esc(t.name)}</b><span class="faint">${esc(t.who)}</span></span>
            ${t.lv.split("").map((c) => `<span class="vpb-dot ${c}">${DOT[c]}</span>`).join("")}
            <span class="faint vpb-when">${esc(t.when)}</span><span class="faint vpb-stop">${esc(t.stops)}</span></a>`).join("")}</div>`;
      }).join("")}</section>
    </div>`;
  };
  ACT.v1PbLv = (el) => { S.pbLv = el.dataset.v; };
  /* Levels and rules: one place, in the playbook, beside the touchpoints they decide. */
  V1.levelsRules = () => `<div class="vhw2">
      <section class="card"><div class="ch"><h2>Levels</h2></div><div class="vhw-list">${Object.values(LEVELS).map((L) => `<div><b>${L.name}</b> <span class="faint">· ${L.touchpoints} touchpoints</span><ul class="muted vhw-boxes">${L.boxes.map((b) => `<li>${esc(b.replace(/^Or (\w)/, (_, c) => c.toUpperCase()))}</li>`).join("")}</ul><p class="faint vhw-how">${L.name === "Big launch" ? "Ticks all of these" : "Ticks any of these"}</p></div>`).join("")}</div></section>
      <section class="card"><div class="ch"><h2>Rules that always hold</h2></div><div class="vhw-list">${RULES.map((x) => `<div><b>${esc(x.t)}</b><p class="muted">${esc(x.d)}</p></div>`).join("")}</div></section>
    </div>`;
  ACT.v1PbGo = () => { location.hash = "#/playbook"; };
  /* How it works: one place to understand the tool. Not a tour of every screen: the few ideas that make
     Spotlight different, each in a sentence on what it does and a sentence on why it helps, with a way in. */
  SCREENS.how = (r) => {
    if (!isV1()) return origHow(r);
    const ex = launchById("github");
    const exLink = (tab, label) => (ex ? { href: `#/l/${ex.id}/${tab}`, label } : null);
    const steps = [
      ["plus", "What", "Name it, pick its size and who gets it"],
      ["calendar", "When", "Pick the day and time; clashes are flagged"],
      ["list", "How", "Keep the touchpoints you need, on a timeline"],
      ["check", "Review", "Preview it all and add the words, then create"],
    ];
    const groups = [
      ["Plan it right", [
        ["grid", "The playbook", "Every touchpoint a launch can use, grouped by each level's checkpoints (Before launch, Launch day, After launch). The team can add touchpoints, edit any of them, and rename, reorder or add checkpoints.", "Nobody starts a plan from a blank page, and every launch follows the same proven steps.", { href: "#/playbook", label: "Open the playbook" }],
        ["bolt", "Levels", "You pick the size: Big launch, Feature, Improvement or Festival. Each shows how many touchpoints it gets and when the first is due.", "A bug fix doesn't get a press kit, and a big launch doesn't miss one.", { act: "v1PbGo", label: "See the levels" }],
        ["sparkle", "Suggested plan", "Say what it is, how big, who it's for and when. Spotlight suggests the plan; each touchpoint shows its day, where it appears and a preview, with a switch to keep or drop it.", "A full plan in minutes, and nothing forgotten.", { href: "#/new", label: "Start a launch" }],
        ["calendar", "Clashes and festivals", "Two launches on one day turn red, and festivals sit on the calendar.", "You see a crowded day before you pick it, not after users get two announcements.", { href: "#/launches", label: "Open the calendar" }],
      ]],
      ["Make it once", [
        ["wand", "Write once, used everywhere", "The launch's name, one line, description and pictures fill every touchpoint. Change the words for one touchpoint only when it needs it.", "One edit updates the email, the card and the help article together, so they never disagree.", exLink("content", "See an example")],
        ["link", "Each team gets its part in Linear", "Every touchpoint becomes a request for its team, with a due date. Its state flows back here: not started, in progress, in review, approved.", "Teams work where they already work; you see progress without chasing.", null],
        ["calendar", "Timeline", "Every touchpoint on the day it reaches people, day by day as a list, or beside every other launch nearby. On a launch's Overview it shows the next seven days.", "You see what lands when, and which days are crowded, at a glance.", exLink("plan", "See an example")],
        ["web", "Preview as a user", "Every touchpoint in the order a user meets it, drawn as the product shows it.", "You check the whole experience before it ships, not one piece at a time.", exLink("preview", "Open Preview")],
      ]],
      ["Keep it on track", [
        ["check", "Health", "Each launch is on track, at risk or off track, with the reason and the fix one click away.", "Problems show up days before launch, while there's time to act.", { href: "#/launches", label: "See every launch" }],
        ["inbox", "Your team's items", "Pick your team once. My items and Needs attention then show what's yours: late first, then due in the next 7 days.", "Each person opens Spotlight to their own to-do list, not everyone's.", { href: "#/mine", label: "Open My items" }],
        ["chat", "Message budget", "No user gets more than one launch message a day or three a week. Extras wait in a queue or go into the weekly summary.", "Users aren't flooded when several launches land in the same week.", { href: "#/budget", label: "Open the budget" }],
        ["arrowUp", "Launch day", "The day before and on the day, a launch opens with what goes out that day and whether each piece is ready.", "The last check is one list, not a hunt across pages.", null],
      ]],
      ["Share and learn", [
        ["upload", "Updates and the weekly report", "Share an update on a launch with any team, and send leadership a short weekly report.", "Everyone knows what changed without a meeting.", { act: "modal", data: "report", label: "Preview the report" }],
        ["trophy", "Results and retro", "After launch, results come in from MoEngage campaigns, and Claude writes the retro from the facts.", "The next launch keeps what worked and fixes what didn't.", null],
      ]],
    ];
    const who = [
      ["The ToF pod", "Plans launches, keeps the playbook and the calendar."],
      ["Every team", "Gets its requests in Linear and checks My items."],
      ["Leadership", "Reads the weekly report and each launch's health."],
    ];
    const link = (x) => !x ? "" : x.act ? `<button class="hw-go" data-act="${x.act}" ${x.data ? `data-modal="${x.data}"` : ""}>${esc(x.label)}${icon("chevR", 13)}</button>` : `<a class="hw-go" href="${x.href}">${esc(x.label)}${icon("chevR", 13)}</a>`;
    return `<div class="page v1p">
      ${V1.head({ title: "How it works", meta: "Every launch planned the same way, made once, and kept on track", action: ex ? `<a class="btn primary" href="#/l/${ex.id}">Walk through the example</a>` : "" })}
      <section class="card hwf">${steps.map(([ic, t, d]) => `<div class="hwf-step"><span class="tile">${icon(ic, 16)}</span><span class="grow"><b>${t}</b><span class="faint">${d}</span></span></div>`).join(`<span class="hwf-arrow">${icon("chevR", 16)}</span>`)}</section>
      ${groups.map(([g, items]) => `<h2 class="hw-g">${g}</h2><div class="hw-grid">${items.map(([ic, t, what, why, go]) => `<section class="card hw-card">
          <div class="hw-top"><span class="tile">${icon(ic, 16)}</span><h3>${t}</h3></div>
          <p>${esc(what)}</p><p class="hw-why">${esc(why)}</p>${link(go)}</section>`).join("")}</div>`).join("")}
      <h2 class="hw-g">Who uses it</h2>
      <section class="card hw-who">${who.map(([t, d]) => `<div><b>${t}</b><span class="muted">${d}</span></div>`).join("")}</section>
    </div>`;
  };
})();
