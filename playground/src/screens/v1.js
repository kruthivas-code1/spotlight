/* V1: what makes Spotlight worth opening over Linear.
   1. Linear sync: a kit item's state, assignee and due day come from its Linear issue; nobody clicks "approved" twice.
   2. Message budget: what one user sees a day across every launch, and the queue that keeps it to one a day, three a week.
   3. My items: one team's items across every launch.
   4. Decision log: who moved a date, changed a level or kept a clash, and why.
   Everything here only runs in V1 (hook() answers only then). Example data, as in Original. */
var V1 = {};
(() => {
  const ROLES = ["All teams", "ToF pod", "Feature's pod", "Marketing", "Support", "Design", "Business and product"];
  const LSTATES = ["Backlog", "Todo", "In progress", "In review", "Done"];
  S.role = ROLES.includes(store.get("role")) ? store.get("role") : "All teams";
  S.linear = {};
  S.v1log = {};
  S.v1why = null;
  S.budget = { cohort: "early", day: null, queued: false };

  const you = () => (S.role === "All teams" ? "You" : `You · ${S.role}`);
  /* Who did it: the viewer's id when there is one (names are resolved when shown, never stored), else "You". */
  V1.actor = () => { const id = V1.sync && V1.sync.me && V1.sync.me.id; return id ? { uid: id, at: toISO(TODAY) } : { who: you(), at: toISO(TODAY) }; };
  V1.whoOf = (e) => (e.uid ? (V1.sync && V1.sync.names[e.uid]) || (V1.sync && V1.sync.me && e.uid === V1.sync.me.id ? "You" : "Someone") : e.who);
  V1.whenOf = (e) => (e.at ? (e.at === toISO(TODAY) ? "Today" : fmtDM(parseISO(e.at))) : e.when);

  /* ── 1. Linear sync ── */
  function seedState(item) {
    const key = `${item.launch.id}:${item.id}`;
    if ((S.kit[key] || {}).status === "approved") return "Done";
    if (item.launch.rollout) return "Done"; // it's out: its requests were delivered
    if (EMPTY) return "Todo"; // a real launch: until someone says otherwise here, or its Linear issue does (v1linear.js). Nothing made up (30 Nov).
    // A sample launch shows a spread of states, so its screens have something in progress and in review (11 Dec).
    const h = [...key].reduce((x, c) => (x * 31 + c.charCodeAt(0)) >>> 0, 7);
    if (item.due && daysFrom(item.due, TODAY) > 0) return ["Todo", "In progress", "In progress"][h % 3];
    if (item.due && daysFrom(TODAY, item.due) <= 7) return ["Todo", "In progress", "In review"][h % 3];
    return ["Backlog", "Todo", "Todo"][h % 3];
  }
  HOOKS.item = (item) => {
    const key = `${item.launch.id}:${item.id}`;
    const lstate = S.linear[key] || (typeof SAMPLE_DONE !== "undefined" && SAMPLE_DONE.has(item.launch.id) ? "Done" : seedState(item)); // sample launches whose work is all done
    const status = lstate === "Done" ? "approved" : lstate === "In review" ? "review" : "draft";
    return {
      ...item, status, lstate, lstate0: typeof SAMPLE_DONE !== "undefined" && SAMPLE_DONE.has(item.launch.id) ? "Done" : seedState(item), // 11 Dec: the sample's own state, for its made-up files
      late: !!item.due && daysFrom(item.due, TODAY) > 0 && status !== "approved",
      assignee: item.owner,
    };
  };
  const slug = (s) => s.toLowerCase().replace(/\s+/g, "-");
  const lpill = (k) => k.blocked
    ? `<span class="lin lin-blocked" title="">${icon("x", 11)}Blocked</span>`
    : `<span class="lin lin-${slug(k.lstate)}"><i></i>${k.lstate}</span>`;
  HOOKS.kitBadge = (k) => { const st = V1.itemSt(k); return `<span class="kl-dot" title="${k.late ? "Late" : k.lstate}">${st.replace(/<\/i>[^<]*<\/span>$/, "</i></span>")}</span>`; };
  const NEXT = { Backlog: ["In progress", "Start"], Todo: ["In progress", "Start"], "In progress": ["In review", "Send for review"], "In review": ["Done", "Approve"], Done: ["In progress", "Reopen"] };
  HOOKS.kitFoot = (l, k) => {
    const [to, label] = NEXT[k.lstate];
    return `<div class="lp-foot ke-foot v1-foot">
      <div class="v1-sync grow">
        <span class="row" style="gap:6px;flex-wrap:wrap">${linearMark()}<b>${k.real ? "From Linear" : "Not in Linear"}</b>${k.real ? `<span class="muted">· ${esc(k.linear)}</span>` : ""}</span>
        <span class="row" style="gap:8px;flex-wrap:wrap">${V1.itemSt(k)}<span class="muted">${esc(k.owner)}</span></span>
      </div>
      ${k.real ? `<button class="btn ghost" data-act="v1OpenLinear" data-id="${esc(k.linear)}" data-url="${esc(k.linUrl || "")}">Open in Linear</button>` : ""}
      <button class="btn ${to === "Done" || to === "In review" ? "primary" : ""}" data-act="v1State" data-key="${l.id}:${k.id}" data-to="${to}" data-name="${esc(k.name)}" data-lin="${k.linear}">${label}</button>
    </div>`;
  };
  const linearMark = () => `<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M3.3 13.9 10.1 20.7A9 9 0 0 1 3.3 13.9zM3 11.2 12.8 21a9 9 0 0 0 1.9-.4L3.4 9.3a9 9 0 0 0-.4 1.9zM4.2 7.6l12.2 12.2a9 9 0 0 0 1.5-1L5.2 6.1a9 9 0 0 0-1 1.5zM6.6 4.9A9 9 0 1 1 19.1 17.4z"/></svg>`;
  ACT.v1State = (el) => {
    S.linear[el.dataset.key] = el.dataset.to;
    toast(`${el.dataset.name || "It"} moved to ${el.dataset.to}`); // here only; moving a real issue goes through v1linear.js and a confirm
    if (el.dataset.to === "Done") HOOKS.log(el.dataset.key.split(":")[0], "approve", `Approved ${el.dataset.name}`, "");
  };
  // A real issue opens in Linear; an example one says so.
  ACT.v1OpenLinear = (el) => {
    const url = el.dataset.url;
    if (url) { window.open(url, "_blank", "noopener"); return false; }
    toast("Linear gave no link for this issue");
  };

  /* ── 3. My items ── */
  HOOKS.needsItems = (items) => (S.role === "All teams" ? items : items.filter((k) => k.owner === S.role));
  HOOKS.needsSub = () => (S.role === "All teams" ? "" : ` · ${esc(S.role)}`);
  HOOKS.needsRole = () => roleSelect();
  HOOKS.needBadge = (k) => `<span class="v1-need-meta">${V1.itemSt(k)}${k.real ? `<span class="muted">${esc(k.linear)}</span>` : ""}</span>`;
  const roleSelect = () => `<label class="v1-role"><span class="sr">Team</span><select data-in="v1Role" aria-label="Team">${ROLES.map((r) => `<option ${r === S.role ? "selected" : ""}>${r}</option>`).join("")}</select>${icon("chevD", 14)}</label>`;
  IN.v1Role = (el) => { S.role = el.value; store.set("role", S.role); return true; };
  ACT.v1RolePick = (el) => { S.role = el.dataset.role; store.set("role", S.role); };

  SCREENS.mine = () => {
    if (!isV1()) return SCREENS.launches({ name: "launches" });
    const all = LAUNCHES.filter((l) => !l.example).flatMap((l) => kitFor(l).map((k) => ({ ...k, l })));
    const items = S.role === "All teams" ? all : all.filter((k) => k.owner === S.role);
    const soon = addDays(TODAY, 7);
    const open = items.filter((k) => k.status !== "approved");
    const groups = [
      ["Late", open.filter((k) => k.late)],
      ["Due this week", open.filter((k) => !k.late && k.due && k.due <= soon)],
      ["Later", open.filter((k) => !k.late && k.due && k.due > soon)],
      ["No date yet", open.filter((k) => !k.due)],
      ["Done", items.filter((k) => k.status === "approved")],
    ].filter(([, ks]) => ks.length);
    groups.forEach(([, ks]) => ks.sort((a, b) => (a.due || 0) - (b.due || 0)));
    const row = (k) => `<a class="mi-row" href="#/l/${k.l.id}/plan/${k.id}">
      <span class="tile">${k.l.icon}</span>
      <span class="grow mi-main"><b>${esc(k.name)}</b><span class="muted ellipsis">${esc(k.l.name)} · ${esc(k.owner)}</span></span>
      <span class="mi-lin">${V1.itemSt(k)}</span>
      ${k.real ? `<span class="chip mi-id">${esc(k.linear)}</span>` : ""}
      <span class="tnum mi-due ${k.late ? "late-ink" : "muted"}">${k.due ? fmtDay(k.due) : V1.dueWords(k)}</span></a>`;
    return `<div class="page v1p">
      ${V1.head({ title: "My items", meta: S.role === "All teams" ? "Every team's touchpoints, what's late and due first" : `${esc(S.role)}'s touchpoints, what's late and due first` })}
      ${`
      <div class="seg hscroll mi-roles" role="group" aria-label="Team">${ROLES.map((r) => `<button data-act="v1RolePick" data-role="${r}" aria-pressed="${r === S.role}">${r}</button>`).join("")}</div>
      <div class="pills mi-sum"><span class="pill">Late <b>${open.filter((k) => k.late).length}</b></span><span class="pill">Due this week <b>${open.filter((k) => !k.late && k.due && k.due <= soon).length}</b></span><span class="pill">Done <b>${items.length - open.length}</b></span></div>
      <section class="card mi-card">${groups.map(([name, ks]) => `<h4 class="mi-group">${name} <span>${ks.length}</span></h4>${ks.map(row).join("")}`).join("") || (!all.length ? V1.blank({ ic: "inbox", title: "Nothing assigned yet", text: "When a launch is made, each team's touchpoints land here, with their ready-by dates." }) : "") || V1.blank({ ic: "check", title: `Nothing for ${S.role}`, text: "Every request for this team is done or not due yet. Their items show here when they are." })}</section>`}
    </div>`;
  };

  /* ── 2. Message budget ── */
  const REACH = {
    "teaser-card": ["early"], "teaser-email": ["early"], "early-bird-sms": ["early"], "ready-sms": ["early"], "launch-sms": ["early"],
    announcement: ["early", "everyone"], "launch-email": ["early", "everyone"], "reminder-card": ["early", "everyone"], "reminder-email": ["early", "everyone"],
  };
  const COHORTS = { early: "An early bird", everyone: "Everyone else" };
  const B_START = mondayOf(TODAY), B_WEEKS = 8;
  /* One unit = one launch reaching a user on one day; its card and email that day are one message on two channels. */
  function units(cohort) {
    const map = {};
    for (const l of LAUNCHES.filter((l) => launchDate(l) && !l.example)) {
      const d = launchDate(l);
      const tps = l.kind === "festival"
        ? [{ name: "Festival announcement", where: "home", date: d, day0: true }, { name: "Offer email", where: "inbox", date: d, day0: true }]
        : (V1.momentsFor ? V1.momentsFor(l) : touchpointsFor(levelOf(l) || "feature")).filter((tp) => (REACH[tp.id] || []).includes(cohort))
          .map((tp) => ({ name: tp.name, where: tp.where, date: tpDate(tp, l), draft: isDraftFor(tp, l), day0: tp.off === 0 }));
      for (const t of tps) {
        const k = `${l.id}|${toISO(t.date)}`;
        (map[k] ||= { l, date: t.date, tps: [], day0: false }).tps.push(t);
        if (t.day0) map[k].day0 = true;
      }
    }
    return Object.values(map).sort((a, b) => a.date - b.date || (b.day0 - a.day0) || LAUNCHES.indexOf(a.l) - LAUNCHES.indexOf(b.l));
  }
  // A unit is one launch on a day, its card and its email together, so it's held to the tighter of those limits.
  const lim = () => { const c = V1.caps ? V1.caps() : null; return c ? { day: Math.min(c.home.day, c.inbox.day, c.all.day), week: Math.min(c.home.week, c.inbox.week, c.all.week) } : { day: 1, week: 3 }; };
  function schedule(cohort, queued) {
    const us = units(cohort).map((u) => ({ ...u, at: u.date }));
    if (!queued) return { us, summary: [] };
    const day = {}, week = {}, summary = [], L = lim();
    const placed = [];
    /* Launch days are placed first, so a reminder never pushes a launch out of its own week. */
    const order = [...us.filter((u) => u.day0), ...us.filter((u) => !u.day0)];
    for (const u of order) {
      if (daysFrom(u.date, TODAY) > 0) { placed.push(u); continue; } // already sent
      let d = u.date, ok = false;
      for (let i = 0; i < 4; i++, d = addDays(d, 1)) {
        const wk = toISO(mondayOf(d));
        if ((day[toISO(d)] || 0) < L.day && (week[wk] || 0) < L.week) { ok = true; break; }
      }
      if (ok) { day[toISO(d)] = (day[toISO(d)] || 0) + 1; week[toISO(mondayOf(d))] = (week[toISO(mondayOf(d))] || 0) + 1; placed.push({ ...u, at: d, moved: !sameDay(d, u.date) }); }
      else summary.push(u);
    }
    return { us: placed, summary };
  }
  function budgetStats(cohort, queued, from = TODAY, days = 7 * B_WEEKS) {
    const { us, summary } = schedule(cohort, queued);
    const per = {};
    us.forEach((u) => (per[toISO(u.at)] ||= []).push(u));
    const over = Object.entries(per).filter(([iso, xs]) => xs.length > lim().day && daysFrom(from, parseISO(iso)) >= 0 && daysFrom(from, parseISO(iso)) < days);
    return { us, per, over, summary };
  }

  SCREENS.budget = () => {
    if (!isV1()) return SCREENS.launches({ name: "launches" });
    const { cohort, queued } = S.budget;
    const { per, over, summary } = budgetStats(cohort, queued, B_START);
    const futureOver = over.filter(([iso]) => daysFrom(TODAY, parseISO(iso)) >= 0);
    const weekOver = [];
    const sel = S.budget.day || (futureOver[0] && futureOver[0][0]) || toISO(TODAY);
    const rows = [...Array(B_WEEKS)].map((_, w) => {
      const mon = addDays(B_START, w * 7);
      let total = 0;
      const cells = [...Array(7)].map((_, i) => {
        const d = addDays(mon, i), iso = toISO(d), xs = per[iso] || [];
        total += xs.length;
        const cls = [xs.length > 1 ? "over" : "", daysFrom(d, TODAY) > 0 ? "past" : "", iso === sel ? "sel" : "", sameDay(d, TODAY) ? "today" : ""].join(" ");
        return `<button class="bg-cell ${cls}" data-act="v1Day" data-iso="${iso}" aria-label="${fmtDay(d)}: ${xs.length} launch messages">
          <span class="bg-d tnum">${d.getDate()}${d.getDate() === 1 || (w === 0 && i === 0) ? ` ${MON[d.getMonth()]}` : ""}</span>
          <span class="bg-icons">${xs.map((u) => `<span class="${u.moved ? "moved" : ""}">${u.l.icon}</span>`).join("")}</span></button>`;
      }).join("");
      if (total > 3) weekOver.push(mon);
      return `<div class="bg-row">${cells}<span class="bg-wk tnum ${total > 3 ? "late-ink" : "muted"}">${total}/3</span></div>`;
    }).join("");
    const xs = per[sel] || [];
    const selD = parseISO(sel);
    const none = V1.none();
    const detail = none ? `<section class="card bg-detail">${V1.blank({ ic: "inbox", title: "No launch messages yet", text: "Each launch's messages land on these days. The rule keeps it to one a day and three a week for each user, and queues the rest.", action: V1.newBtn("Plan a launch") })}</section>` : `<section class="card bg-detail">
      <div class="card-head"><div><h2>${fmtDay(selD)}</h2><p>${xs.length ? `${plural(xs.length, "launch message")} for ${COHORTS[cohort].toLowerCase()}` : "No launch messages"}</p></div></div>
      <div class="card-body">
        ${xs.map((u) => `<a class="bg-unit" href="#/l/${u.l.id}/preview"><span class="tile">${u.l.icon}</span><span class="grow"><b>${esc(u.l.name)}</b>
          <span class="bg-tps">${u.tps.map((t) => `<span class="chip">${icon(WHERE[t.where].icon, 12)}&nbsp;${esc(t.name)}${t.draft ? " · Draft" : ""}</span>`).join("")}</span>
          ${u.moved ? `<span class="muted" style="font-size:13px">Queued from ${fmtDay(u.date)}</span>` : ""}</span></a>`).join("") || `<p class="muted">A quiet day for this user.</p>`}
        ${xs.length > 1 ? `<div class="box late" style="margin-top:14px"><h4>Over the rule: one launch message a day</h4><ul><li>The queue keeps ${esc(xs[0].l.name)} today and moves the rest to the next free day that week; what doesn't fit goes into the weekly summary.</li></ul>
          ${queued ? "" : `<button class="btn sm" style="margin-top:10px;color:var(--ink)" data-act="v1Queue">Apply the queue</button>`}</div>` : ""}
        ${queued && summary.length ? `<div class="box quiet" style="margin-top:14px"><h4>Into the weekly summary</h4><ul>${summary.map((u) => `<li>${esc(u.l.name)}: ${esc(u.tps.map((t) => t.name).join(", "))}, ${fmtDay(u.date)}</li>`).join("")}</ul></div>` : ""}
      </div></section>`;
    return `<div class="page v1p">
      ${V1.head({ title: "Message budget", meta: "What one user gets a day: one launch message a day, three a week" })}
      ${none ? "" : `<div class="bg-bar">
        <div class="seg">${Object.entries(COHORTS).map(([k, v]) => `<button data-act="v1Cohort" data-c="${k}" aria-pressed="${k === cohort}">${v}</button>`).join("")}</div>
        <label class="check bg-q"><input type="checkbox" data-in="v1QueueTick" ${queued ? "checked" : ""}><span>Queue extras, as the rule says</span></label>
      </div>
      <div class="pills bg-sum"><span class="pill">Days over <b class="${futureOver.length ? "late-ink" : ""}">${futureOver.length}</b></span><span class="pill">Weeks over three <b class="${weekOver.length ? "late-ink" : ""}">${weekOver.length}</b></span><span class="pill">Into the weekly summary <b>${summary.length}</b></span></div>`}
      <div class="bg-grid">
        <section class="card bg-cal">
          <div class="bg-scroll hscroll" data-scroll="budget">
            <div class="bg-head">${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => `<span>${d}</span>`).join("")}<span>Week</span></div>${rows}</div>
          ${queued ? `<p class="faint bg-note">Dashed: moved by the queue.</p>` : ""}
        </section>
        ${detail}
      </div>
    </div>`;
  };
  ACT.v1Day = (el) => { S.budget.day = el.dataset.iso; };
  ACT.v1Cohort = (el) => { S.budget.cohort = el.dataset.c; S.budget.day = null; };
  const setQueue = (on) => {
    S.budget.queued = on;
    if (on) {
      const { us, summary } = schedule(S.budget.cohort, true);
      us.filter((u) => u.moved).forEach((u) => HOOKS.log(u.l.id, "queue", `Queued ${u.tps.map((t) => t.name).join(", ")} from ${fmtDay(u.date)} to ${fmtDay(u.at)}`, "One launch message a day"));
      summary.forEach((u) => HOOKS.log(u.l.id, "queue", `Moved ${u.tps.map((t) => t.name).join(", ")} on ${fmtDay(u.date)} into the weekly summary`, "Three launch messages a week"));
      toast("Queue applied: moves logged on each launch");
    }
  };
  ACT.v1Queue = () => setQueue(true);
  IN.v1QueueTick = (el) => { setQueue(el.checked); return true; };

  HOOKS.dashCard = () => {
    const { per, over } = budgetStats("early", S.budget.queued, TODAY, 14);
    const cells = [...Array(14)].map((_, i) => {
      const d = addDays(TODAY, i), n = (per[toISO(d)] || []).length;
      return `<span class="bm-cell ${n > 1 ? "over" : n ? "one" : ""}" title=""><b class="tnum">${n || ""}</b><i>${DOW[d.getDay()][0]}</i></span>`;
    }).join("");
    return `<section class="card">
      <div class="card-head" style="border:0;padding-bottom:10px"><div><h2>Message budget</h2><p>An early bird, the next two weeks</p></div><a class="btn" href="#/budget">Open</a></div>
      <div class="bm-strip">${cells}</div>
      <p class="bm-line ${over.length ? "late-ink" : "muted"}">${over.length ? `${plural(over.length, "day")} over one launch message a day` : "Within one launch message a day"}</p>
    </section>`;
  };

  /* ── 4. Decision log ── */
  function seedLog(l) {
    const p = l.planned || {};
    const lv = l.level;
    const out = [{ who: "Claude", when: p.on, what: "Started the plan", why: "Prioritised by the feature's product manager" }];
    if (l.kind !== "festival") out.push(lv ? { who: "Claude", when: p.on, what: `Set the level to ${LEVELS[lv].name}`, why: `The playbook means it when: ${LEVELS[lv].boxes.join("; ").toLowerCase()}` } : { who: "ToF pod", when: "10 Nov", what: "Left the level to decide", why: "The team hasn't agreed on its size yet" });
    if (l.id === "connectors") out.push({ who: "Feature's pod", when: "3 Nov", what: "Held the rollout at 1/16", why: "" });
    return out;
  }
  const logOf = (l) => (S.v1log[l.id] ||= seedLog(l));
  HOOKS.log = (id, kind, what, why) => {
    const l = launchById(id);
    if (!l) return;
    logOf(l).push({ ...V1.actor(), what, why: why || "", kind });
  };
  V1.updatesHtml = (l) => {
    const log = logOf(l);
    const entries = log.map((e, i) => ({ e, i })).reverse();
    return `<div class="v1-log">

      ${entries.map(({ e, i }) => {
        const key = `${l.id}:${i}`;
        const why = S.v1why && S.v1why.key === key
          ? `<div class="row v1-why-edit"><input class="input" data-in="v1WhyText" value="${esc(S.v1why.text)}" placeholder="Why, in a sentence" aria-label="Why"><button class="btn sm primary" data-act="v1WhySave">Save</button></div>`
          : e.why ? `<p class="muted">${esc(e.why)}</p>` : e.kind && !["date", "level", "priority", "target", "clash"].includes(e.kind) ? "" : `<button class="v1-add-why" data-act="v1Why" data-key="${key}">Add why</button>`;
        if (e.note) return `<div class="v1-entry note"><span class="v1-when tnum muted">${esc(V1.whenOf(e))}</span><div class="grow"><p><b>${esc(V1.whoOf(e))}</b> <span class="faint">to ${esc(e.to)}</span></p><p class="v1-note">${esc(e.what)}</p></div></div>`;
        return `<div class="v1-entry"><span class="v1-when tnum muted">${esc(V1.whenOf(e))}</span><div class="grow"><p><b>${esc(V1.whoOf(e))}</b> · ${esc(e.what)}</p>${why}</div></div>`;
      }).join("")}
    </div>`;
  };
  ACT.v1Why = (el) => { S.v1why = { key: el.dataset.key, text: "" }; };
  IN.v1WhyText = (el) => { S.v1why.text = el.value; };
  ACT.v1WhySave = () => {
    const [id, i] = S.v1why.key.split(":");
    const e = logOf(launchById(id))[+i];
    if (e && S.v1why.text.trim()) e.why = S.v1why.text.trim();
    S.v1why = null;
  };
  Object.assign(V1, { ROLES, lpill, logOf, you, budgetStats, schedule });
  AFTER.push(() => { const inp = document.querySelector(".v1-why-edit input"); if (inp && document.activeElement !== inp) inp.focus(); });

  HOOKS.reportExtra = () => {
    const { over } = budgetStats("early", S.budget.queued, TODAY, 14);
    const recent = LAUNCHES.filter((l) => !l.example).flatMap((l) => logOf(l).filter((e) => e.who !== "Claude" && !e.note).map((e) => ({ ...e, l }))).slice(-6);
    return `<h4>Message budget</h4><ul>${over.map(([iso, xs]) => `<li>${fmtDay(parseISO(iso))}: ${xs.map((u) => esc(u.l.name)).join(" and ")} reach early birds the same day</li>`).join("") || "<li>Within one launch message a day</li>"}</ul>
      <h4>Decisions</h4><ul>${recent.map((e) => `<li>${esc(e.l.name)}: ${esc(e.what.charAt(0).toLowerCase() + e.what.slice(1))} (${esc(V1.whoOf(e))})${e.why ? "" : " · no reason given"}</li>`).join("")}</ul>`;
  };
})();
