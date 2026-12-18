/* Feedback round, 24 Nov: the Overview, the message budget, the playbook and Settings.
   - Overview: a launch performance card beside the calendar, as tall as it (Needs attention removed 26 Nov); Add event is the admins' (v1events.js); the ⋯ menu is gone (v1home.js).
   - Message limits live in the playbook, per channel, and the message budget reads them: what one person on a
     plan gets in a week, channel by channel, what overlaps, and what to move.
   - The playbook is one page with one switch (Touchpoints · Launch day rules · Message limits); admins edit in
     place, so there's no Everyone's view; checkpoints are a short list you drag; a new touchpoint is a short form.
   - Settings: Emergent's profile, a Preferences page with the theme, and a flat list with no group titles. */
(() => {
  if (typeof isV1 !== "function") return;
  Object.assign(ICONS, {
    grip: '<circle cx="9" cy="6" r="1.2"/><circle cx="15" cy="6" r="1.2"/><circle cx="9" cy="12" r="1.2"/><circle cx="15" cy="12" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="18" r="1.2"/>',
    monitor: '<rect x="3.5" y="4.5" width="17" height="11.5" rx="2"/><path d="M9 20h6M12 16v4"/>',
  });
  // Settings › Linear's team map is the one Spotlight uses (it was also in the Overview's ⋯ menu).
  const apMap = IN.v1ApMap;
  IN.v1ApMap = (el) => { const out = apMap ? apMap(el) : true; S.lin = S.lin || {}; S.lin.map = { ...(S.lin.map || {}), [el.dataset.k]: el.value }; return out; };

  /* ── Message limits: per channel, per person. The playbook keeps them; the budget checks against them. ── */
  const CH = [["home", "In the product", "home", "Launches shown in the product: all of one launch's cards and tips on a day count once"], ["inbox", "Email", "inbox", "Launch, reminder and offer emails"], ["phone", "Push and SMS", "phone", "Notifications on the phone"]];
  // In the product counts launches: all of one launch's cards and tips on a day are one. Email and push count each one.
  const CAPS_DEF = { home: { day: 1, week: 4 }, inbox: { day: 1, week: 2 }, phone: { day: 1, week: 2 }, all: { day: 2, week: 6 } };
  const loadCaps = () => { const s = store.get("msgCaps") || {}, out = JSON.parse(JSON.stringify(CAPS_DEF)); for (const k of Object.keys(out)) if (s[k]) Object.assign(out[k], s[k]); return out; };
  S.caps = loadCaps();
  V1.caps = () => S.caps;
  V1.capsDef = () => JSON.parse(JSON.stringify(CAPS_DEF));
  const capsEdited = () => JSON.stringify(S.caps) !== JSON.stringify(CAPS_DEF);
  ACT.v1CapNum = (el) => { const c = S.caps[el.dataset.k], f = el.dataset.f; c[f] = Math.max(1, Math.min(f === "day" ? 5 : 20, c[f] + Number(el.dataset.by))); if (c.week < c.day) c.week = c.day; store.set("msgCaps", S.caps); };
  ACT.v1CapReset = () => { S.caps = JSON.parse(JSON.stringify(CAPS_DEF)); store.set("msgCaps", S.caps); toast("Message limits are back to the defaults"); };

  /* ── Who gets what: one person on a plan, signed up early or not, by channel and day ── */
  const EARLY_ONLY = new Set(["teaser-card", "teaser-email", "early-bird-sms", "ready-sms", "launch-sms", "sms"]);
  const FREE_ONLY = new Set(["upsell", "special-offer"]); // upgrade nudges go to people who can upgrade
  // Who a sample launch is for; a launch made in New launch carries its own plans.
  const SAMPLE_PLANS = { ads: ["pro", "teams"], connectors: ["pro", "teams"], "black-friday": ["free"] };
  const plansOf = (l) => (l.t && l.t.plans) || SAMPLE_PLANS[l.id] || ["free", "pro", "teams"];
  V1.msgsFor = (plan, early) => {
    const out = [];
    for (const l of LAUNCHES.filter((x) => !x.example && (launchDate(x) || x.rollout))) {
      const forPlan = plansOf(l).includes(plan);
      for (const k of kitFor(l)) {
        const c = V1.cat(k); if (c.team || !CH.some(([w]) => w === c.where)) continue;
        const d = V1.outDate(l, k); if (!d) continue;
        if (EARLY_ONLY.has(k.id) && !early) continue;
        if (FREE_ONLY.has(k.id) ? plan !== "free" : !forPlan) continue;
        out.push({ l, k, ch: c.where, d, early: EARLY_ONLY.has(k.id) });
      }
    }
    return out;
  };

  /* ── The message budget, by channel ── */
  S.mb2 ||= { plan: "pro", early: false, w: null };
  S.mbLook = store.get("mbLook") === "weeks" ? "weeks" : "channels";
  const prevBudget = SCREENS.budget;
  const dayKey = (d) => toISO(d);
  function weekOf(plan, early, mon) {
    const ms = V1.msgsFor(plan, early).filter((m) => daysFrom(mon, m.d) >= 0 && daysFrom(mon, m.d) < 7);
    const days = [...Array(7)].map((_, i) => addDays(mon, i));
    // One unit per email or push; in the product, one per launch per day, however many cards and tips it has.
    const unitsOf = (xs) => { const g = new Map(); for (const m of xs) { const key = m.ch === "home" ? `${m.l.id}|${toISO(m.d)}` : `${m.l.id}|${m.k.id}|${toISO(m.d)}`; if (!g.has(key)) g.set(key, { ...m, items: [] }); g.get(key).items.push(m.k.name); } return [...g.values()]; };
    const us = unitsOf(ms);
    const cell = (d, ch) => us.filter((m) => sameDay(m.d, d) && m.ch === ch);
    const cap = V1.caps();
    const perCh = Object.fromEntries(CH.map(([ch]) => [ch, us.filter((m) => m.ch === ch).length]));
    const overs = [];
    for (const d of days) {
      for (const [ch] of CH) { const xs = cell(d, ch); if (xs.length > cap[ch].day) overs.push({ kind: "day", d, ch, xs, cap: cap[ch].day }); }
      const all = us.filter((m) => sameDay(m.d, d)); if (all.length > cap.all.day) overs.push({ kind: "all", d, xs: all, cap: cap.all.day });
    }
    for (const [ch] of CH) if (perCh[ch] > cap[ch].week) overs.push({ kind: "week", ch, n: perCh[ch], cap: cap[ch].week });
    if (us.length > cap.all.week) overs.push({ kind: "allweek", n: us.length, cap: cap.all.week });
    return { ms: us, days, cell, perCh, overs, total: us.length };
  }
  const chName = (ch) => (CH.find(([w]) => w === ch) || [, ch])[1];
  // A free day near the one that's full, for that channel, inside the limits, not in the past.
  function freeDayFor(wk, m) {
    const cap = V1.caps();
    for (const s of [1, -1, 2, -2, 3]) {
      const d = addDays(m.d, s); if (daysFrom(TODAY, d) < 0) continue;
      const sameCh = wk.ms.filter((x) => sameDay(x.d, d) && x.ch === m.ch).length, all = wk.ms.filter((x) => sameDay(x.d, d)).length;
      if (sameCh < cap[m.ch].day && all < cap.all.day) return d;
    }
    return null;
  }
  function recs(wk) {
    const out = [];
    for (const o of wk.overs) {
      if (o.kind === "day") {
        const move = o.xs.slice().sort((a, b) => (V1.prioOf(b.l) > V1.prioOf(a.l) ? 1 : -1))[0], to = freeDayFor(wk, move);
        out.push({ tone: "bad", title: `${fmtDay(o.d)}: ${o.xs.length} ${o.ch === "home" ? "launches in the product" : `${chName(o.ch).toLowerCase()} messages`}, the limit is ${o.cap}`, text: to ? `Move ${move.l.name}'s ${move.ch === "home" ? "cards and tips" : move.k.name.toLowerCase()} to ${fmtDay(to)}, which has room.` : `${move.l.name}'s ${move.ch === "home" ? "cards and tips" : move.k.name.toLowerCase()} can go into the weekly summary instead.`, href: `#/l/${move.l.id}/plan` });
      } else if (o.kind === "all") {
        const ls = [...new Set(o.xs.map((m) => m.l.name))];
        if (!wk.overs.some((x) => x.kind === "day" && sameDay(x.d, o.d))) out.push({ tone: "warn", title: `${fmtDay(o.d)}: ${o.xs.length} messages across channels, the limit is ${o.cap}`, text: ls.length > 1 ? `${ls.join(" and ")} both reach people that day. Keep one launch's messages, move the other's by a day.` : "Spread this launch's messages over two days.", href: `#/l/${o.xs[0].l.id}/plan` });
      } else if (o.kind === "week") {
        out.push({ tone: "warn", title: `${chName(o.ch)}: ${o.n} this week, the limit is ${o.cap}`, text: "Make the reminders optional, or let the extras go into the weekly summary.", href: "#/playbook/limits" });
      } else out.push({ tone: "warn", title: `${o.n} messages this week, the limit is ${o.cap}`, text: "Two launches share the week. Moving the smaller one a week later keeps both noticed.", href: "#/launches" });
    }
    return out.slice(0, 4);
  }
  SCREENS.budget = (r) => {
    if (!isV1() || V1.none() || S.mbLook === "weeks") return prevBudget(r);
    const st = S.mb2, start = mondayOf(TODAY);
    if (st.w == null) { st.w = 0; for (let w = 0; w < 8; w++) if (weekOf(st.plan, st.early, addDays(start, w * 7)).overs.length) { st.w = w; break; } }
    const mon = addDays(start, st.w * 7), wk = weekOf(st.plan, st.early, mon), cap = V1.caps();
    const plan = V1.PLANS[st.plan], wkName = st.w === 0 ? "This week" : st.w === 1 ? "Next week" : `Week of ${fmtDM(mon)}`;
    const meter = (n, c, label, ic) => `<div class="mb2-m ${n > c ? "over" : ""}"><span class="mb2-ml">${icon(ic, 14)}${label}</span><b class="tnum">${n}<small> of ${c}</small></b></div>`; // the number says it; no bar under it
    const strip = `<div class="mb2-strip">${CH.map(([ch, n, ic]) => meter(wk.perCh[ch], cap[ch].week, n, ic)).join("")}${meter(wk.total, cap.all.week, "All channels", "bell")}</div>`;
    const chipOf = (m) => `<a class="mb2-c ${m.early ? "early" : ""}" href="#/l/${m.l.id}/plan" title="${esc(m.l.name)}: ${esc(m.items.join(", "))}${m.early ? " · early birds only" : ""}"><span>${m.l.icon}</span><span class="ellipsis">${esc(m.ch === "home" ? m.l.name : m.k.name)}</span>${m.items.length > 1 ? `<i class="tnum">${m.items.length}</i>` : ""}</a>`;
    const grid = `<div class="mb2-grid" role="table" aria-label="${esc(wkName)}, by channel">
      <div class="mb2-r mb2-hd" role="row"><span role="columnheader"></span>${wk.days.map((d) => { const n = wk.ms.filter((m) => sameDay(m.d, d)).length; return `<span role="columnheader" class="${sameDay(d, TODAY) ? "today" : ""} ${n > cap.all.day ? "over" : ""}"><b>${DOW[d.getDay()]}</b><span class="tnum">${d.getDate()}</span></span>`; }).join("")}</div>
      ${CH.map(([ch, n, ic]) => `<div class="mb2-r" role="row"><span class="mb2-rh" role="rowheader">${icon(ic, 14)}<span><b>${n}</b><i>${cap[ch].day} a day${ch === "home" ? ", by launch" : ""}</i></span></span>${wk.days.map((d) => { const xs = wk.cell(d, ch); return `<span class="mb2-cell ${xs.length > cap[ch].day ? "over" : ""} ${daysFrom(d, TODAY) > 0 ? "past" : ""}" role="cell">${xs.map(chipOf).join("")}</span>`; }).join("")}</div>`).join("")}
    </div>`;
    // On a phone the week is a list of the days that have messages, not seven narrow columns to swipe through.
    const dayList = `<div class="mb2-days">${wk.days.filter((d) => wk.ms.some((m) => sameDay(m.d, d))).map((d) => { const n = wk.ms.filter((m) => sameDay(m.d, d)).length;
      return `<div class="mb2-dy ${daysFrom(d, TODAY) > 0 ? "past" : ""}"><div class="mb2-dyh"><b>${fmtDay(d)}</b><span class="faint tnum ${n > cap.all.day ? "late-ink" : ""}">${plural(n, "message")}</span></div>${CH.map(([ch, nm, ic]) => { const xs = wk.cell(d, ch); return xs.length ? `<div class="mb2-dyr ${xs.length > cap[ch].day ? "over" : ""}"><span class="mb2-dyc">${icon(ic, 14)}${nm}${xs.length > cap[ch].day ? `<span class="mb2-dyo">${xs.length} of ${cap[ch].day}</span>` : ""}</span><span class="mb2-dyx">${xs.map(chipOf).join("")}</span></div>` : ""; }).join("")}</div>`; }).join("") || `<p class="mb2-ok">${icon("check", 14)} No messages this week.</p>`}</div>`;
    const rs = recs(wk);
    const plansCmp = `<div class="mb2-plans">${Object.entries(V1.PLANS).map(([p, n]) => { const w = weekOf(p, st.early, mon); return `<button class="mb2-p ${p === st.plan ? "on" : ""}" data-act="v1Mb2Plan" data-v="${p}"><span>${n}</span><b class="tnum ${w.overs.length ? "late-ink" : ""}">${w.total}</b><i>${w.overs.length ? `${plural(w.overs.length, "issue")}` : "fits"}</i></button>`; }).join("")}</div>`;
    return `<div class="page v1p mb2p">
      ${V1.head({ title: "Message budget", meta: "What one person gets from us in a week, by channel, against the playbook's limits." })}
      <div class="mb2-bar">
        <span class="mb2-who"><span class="faint">A person on</span><span class="seg" role="group" aria-label="Plan">${Object.entries(V1.PLANS).map(([p, n]) => `<button data-act="v1Mb2Plan" data-v="${p}" aria-pressed="${st.plan === p}">${n}</button>`).join("")}</span>
          <label class="check mb2-early"><input type="checkbox" data-in="v1Mb2Early" ${st.early ? "checked" : ""}><span>Signed up early</span></label></span>
        <span class="mb2-wk"><button class="btn sm icon" data-act="v1Mb2Wk" data-by="-1" ${st.w <= 0 ? "disabled" : ""} aria-label="Previous week">${icon("chevL", 16)}<span class="tip" role="tooltip">Previous week</span></button><b>${esc(wkName)}</b><span class="faint tnum">${fmtDM(mon)} – ${fmtDM(addDays(mon, 6))}</span><button class="btn sm icon" data-act="v1Mb2Wk" data-by="1" ${st.w >= 7 ? "disabled" : ""} aria-label="Next week">${icon("chevR", 16)}<span class="tip" role="tooltip">Next week</span></button></span>
      </div>
      ${strip}
      <section class="card mb2-main"><div class="ch"><span class="grow"><h2>What a ${esc(plan)} user gets</h2><span class="faint">${plural(wk.total, "message")}${st.early ? ", with the early-bird ones" : ""} · point at one for what's in it, click to open its plan</span></span></div>${grid}${dayList}
          <div class="mb2-key"><span><i class="k-over"></i>Over the day's limit</span><span><i class="k-early"></i>Early birds only</span></div></section>
      <div class="mb2-two">
          <section class="card mb2-rec"><div class="ch"><span class="grow"><h2>What to change</h2><span class="faint">${rs.length ? "Each one moves a launch's messages to a day with room" : "Every day is within its limits"}</span></span>${rs.length ? `<span class="lo-n tnum">${rs.length}</span>` : ""}</div>
            ${rs.length ? `<ul class="mb2-rl">${rs.map((x) => `<li class="${x.tone}"><span class="mb2-ri">${icon(x.tone === "bad" ? "x" : "clock", 13)}</span><span class="grow"><b>${esc(x.title)}</b><span>${esc(x.text)}</span></span><a class="btn sm ghost" href="${x.href}">Open</a></li>`).join("")}</ul>` : `<p class="mb2-ok">${icon("check", 14)} ${esc(wkName)} fits every limit for ${esc(plan)} users. Nothing to change.</p>`}</section>
          <aside class="mb2-side"><section class="card mb2-cmp"><div class="ch"><span class="grow"><h2>By plan</h2><span class="faint">Messages each plan gets ${esc(wkName.toLowerCase())}</span></span></div>${plansCmp}</section>
          <p class="mb2-src faint">Limits come from <a href="#/playbook/limits">the playbook › Message limits</a>.${EMPTY ? "" : " Who a sample launch is for is an example."}</p></aside>
      </div>
    </div>`;
  };
  ACT.v1Mb2Plan = (el) => { S.mb2.plan = el.dataset.v; };
  IN.v1Mb2Early = (el) => { S.mb2.early = el.checked; return true; };
  ACT.v1Mb2Wk = (el) => { S.mb2.w = Math.max(0, Math.min(7, (S.mb2.w || 0) + Number(el.dataset.by))); };

  /* ── Overview: no status banner on top (asked to remove it, 24 Nov); what needs attention is beside the calendar ── */
  V1.statusBanner = () => "";
  /* ── Overview: how launches are doing, beside the calendar ── */
  V1.perfCard = (list) => {
    // It has the calendar's height to itself now, so it lists every launch that's out and the next six coming up.
    const live = list.filter((l) => RESULTS[l.id]).slice(0, 4);
    const next = list.filter((l) => launchDate(l) && daysFrom(TODAY, launchDate(l)) > 0).sort((a, b) => launchDate(a) - launchDate(b)).slice(0, 6);
    const liveRow = (l) => { const ms = RESULTS[l.id].metrics.filter((m) => m.value != null), m = ms[ms.length - 1] || RESULTS[l.id].metrics[0], ok = m.value != null && m.value >= m.target;
      return `<a class="hp-r" href="#/l/${l.id}/results"><span class="tile sm">${l.icon}</span><span class="grow"><b>${esc(l.name)}</b><span class="faint">${esc(m.name)}</span></span><span class="hp-num"><b class="tnum ${m.value == null ? "" : ok ? "good-ink" : "late-ink"}">${m.value == null ? "–" : `${m.value}%`}</b><i class="tnum">of ${m.target}%</i></span></a>`; };
    const nextRow = (l) => { const h = V1.health(l), d = launchDate(l), n = daysFrom(TODAY, d);
      return `<a class="hp-r" href="#/l/${l.id}"><span class="hp-date"><b class="tnum">${d.getDate()}</b><i>${MON[d.getMonth()]}</i></span><span class="grow"><b>${esc(l.name)}</b><span class="faint tnum">${n === 1 ? "Tomorrow" : `In ${n} days`} · ${h.ready} of ${h.total} ready</span></span>${V1.healthSt(h)}</a>`; };
    // The same two groups with or without launches (27 Nov): each says when it has nothing, rather than the card changing.
    const body = `<div class="hp-g"><span class="hp-gh">Live now</span>${live.length ? live.map(liveRow).join("") : `<p class="hp-none faint">Nothing is live yet. Launches show here from their day, with their results.</p>`}</div>
        <div class="hp-g"><span class="hp-gh">Coming up</span>${next.length ? next.map(nextRow).join("") : `<p class="hp-none faint">Nothing planned yet. New launches show here with their health.</p>`}</div>`;
    return `<section class="card hm-perf"><div class="ch"><h2>Launch performance</h2><a class="btn sm ghost" href="#/results">All results</a></div>
      <div class="hp-body" data-scroll="hp">${body}</div></section>`;
  };
  // How a launch's health is decided, in plain words, from V1.health (v1model.js) and the early-risk check (v1smart.js).
  MODALS.v1HealthHow = () => `<div class="modal hh" role="dialog" aria-modal="true" aria-label="How health is decided" style="width:min(600px,100%)">
    <div class="modal-head"><div><b>How health is decided</b><span>Spotlight checks every launch each time the page draws</span></div><button class="btn sm" data-act="closeModal">Close</button></div>
    <div class="modal-body hh-b">
      <div class="hh-r"><span class="hb hb-off"><i></i>Off track</span><p>Touchpoints are late close to launch: <b>any late within 7 days</b> of launch day, or <b>3 or more late within 14 days</b>.</p></div>
      <div class="hh-r"><span class="hb hb-risk"><i></i>At risk</span><p>Any one of these: something late further out, two launches on the same day not settled, the size not decided, results below target, early birds getting more than one launch message on a day near launch, or a touchpoint due in the next 2 days that hasn't started.</p></div>
      <div class="hh-r"><span class="hb hb-on"><i></i>On track</span><p>It has a day and none of the above. <b>Ready counts only approved touchpoints</b>, and one that isn't due yet doesn't change health: a plan 2 of 19 ready, three weeks out, is on track.</p></div>
      <div class="hh-r"><span class="hb hb-none"><i></i>Not scheduled</span><p>No launch day yet. It gets a health once it has one.</p></div>
      <div class="hh-r"><span class="hb hb-on"><i></i>Rolling out</span><p>On track unless its results are below target.</p></div>
      <p class="hh-n">Each launch's page lists every reason behind an Off track or At risk launch. Statuses come from Linear when a launch is linked; otherwise they're examples.</p>
    </div></div>`;

  /* ── The playbook: one page, one switch ── */
  const baseCan = V1.canAdminPb;
  V1.canEditRules = () => (baseCan ? baseCan() : false); // admins edit in place; nobody needs a separate view
  V1.pbModeBar = () => (V1.canAdminPb && V1.canAdminPb() ? "" : `<span class="pb-ro">${icon("lock", 14)} Kept by the playbook admins</span>`);
  V1.pbExplain = () => "";
  const pbTabs = (on) => `<div class="pb4-sw"><span class="seg" role="group" aria-label="The playbook">${[["touch", "#/playbook", "Touchpoints"], ["rules", "#/playbook/rules", "Launch day rules"], ["limits", "#/playbook/limits", "Message limits"]].map(([k, h, t]) => `<a href="${h}" role="button" aria-pressed="${on === k}">${t}</a>`).join("")}</span><span class="pb4-say faint">${{ touch: "What each size of launch gets, and when", rules: "How a launch day is checked and suggested", limits: "How much one person hears from us" }[on]}</span></div>`;
  const stepper = (k, f, v, min, max) => `<span class="dr-step" role="group" aria-label="${f === "day" ? "A day" : "A week"}"><button data-act="v1CapNum" data-k="${k}" data-f="${f}" data-by="-1" ${v <= min ? "disabled" : ""} aria-label="Fewer">${icon("minus", 14)}</button><b class="tnum">${v}</b><button data-act="v1CapNum" data-k="${k}" data-f="${f}" data-by="1" ${v >= max ? "disabled" : ""} aria-label="More">${icon("plus", 14)}</button></span>`;
  V1.limitsPage = () => {
    const can = V1.canEditRules(), cap = V1.caps();
    const row = (k, name, ic, say) => `<div class="pl-r"><span class="tile sm">${icon(ic, 14)}</span><span class="grow"><b>${name}</b><span class="faint">${say}</span></span>
      <span class="pl-c"><span class="pl-l">A day</span>${can ? stepper(k, "day", cap[k].day, 1, 5) : `<b class="tnum">${cap[k].day}</b>`}</span><span class="pl-c"><span class="pl-l">A week</span>${can ? stepper(k, "week", cap[k].week, cap[k].day, 20) : `<b class="tnum">${cap[k].week}</b>`}</span></div>`;
    return `<section class="card pl">
      <div class="dr-h"><span class="grow"><b>Message limits</b><span>The most one person gets from all launches together, per channel. The message budget checks every week against these.</span></span>${can && capsEdited() ? `<button class="btn sm" data-act="v1CapReset">Reset to defaults</button>` : ""}</div>
      ${CH.map(([k, n, ic, say]) => row(k, n, ic, say)).join("")}${row("all", "All channels together", "bell", "Every launch message, wherever it shows")}
      ${can ? "" : `<p class="dr-note">Only playbook admins can change these.</p>`}
    </section>`;
  };
  /* The page: one list on the left (the four sizes, then the two rule sets), what you picked on the right. It
     replaces the two rows of tabs: a size's header holds its priority, when to pick it and its count, with Add
     checkpoint and the grid/list switch beside them. The Simple look (⌘K) keeps its own layout. */
  const prevPb = SCREENS.playbook;
  const LV4 = [["big", "Big launch"], ["feature", "Feature"], ["improvement", "Improvement"], ["festival", "Festival"]];
  const PRIO_SAY = { P0: "Goes first when launches share a day", P1: "Goes after any P0 on a shared day", P2: "Gives way to P0 and P1 launches" };
  ACT.v1Pb5Lv = (el) => { S.pbLevel = el.dataset.v; S.ruleEdit = null; if (location.hash !== "#/playbook") location.hash = "#/playbook"; };
  // The list holds the three things the playbook keeps; the four sizes are a switch inside Launch sizes.
  const pbNav = (on) => `<nav class="pb5-nav" aria-label="The playbook">
      ${[["touch", "#/playbook", "Launch sizes", "grid"], ["rules", "#/playbook/rules", "Launch day rules", "calendar"], ["limits", "#/playbook/limits", "Message limits", "inbox"]].map(([k, h, n, ic]) => `<a class="pb5-i ${on === k ? "on" : ""}" href="${h}" ${on === k ? 'aria-current="page"' : ""}><span class="pb5-il">${icon(ic, 16)}${n}</span></a>`).join("")}
    </nav>`;
  const sizeHead = () => {
    const lv = S.pbLevel || "big", name = (LV4.find(([k]) => k === lv) || LV4[0])[1], can = V1.canEditRules(), p = V1.prioOfLevel ? V1.prioOfLevel(lv) : "P1";
    const n = V1.pbLevelItems ? V1.pbLevelItems(lv).length : 0, L = LEVELS[lv];
    const when = lv === "festival" ? "A season or event the product dresses up for, with its own kit." : `Pick it when it's ${lv === "big" ? "all of these" : "any of these"}: ${L.boxes.map((x) => x.replace(/^Or (\w)/, (_, c) => c.toLowerCase())).join(" · ")}`;
    const sw = `<div class="pb5-sw"><span class="seg" role="group" aria-label="Launch size">${LV4.map(([k, n2]) => `<button data-act="v1Pb5Lv" data-v="${k}" aria-pressed="${lv === k}">${n2}<span class="tnum pb5-sc">${V1.pbLevelItems ? V1.pbLevelItems(k).length : ""}</span></button>`).join("")}</span></div>`;
    return `${sw}<div class="pb5-h"><span class="grow"><span class="pb5-t"><h2>${esc(name)}</h2><span class="tnum faint">${plural(n, "touchpoint")}</span></span><span class="pb5-w">${esc(when)}</span></span>
      <span class="pb5-acts">${can ? `<button class="btn sm" data-act="v1CpNew">${icon("plus", 14)} Add checkpoint</button>` : ""}<span class="seg pb-view" role="group" aria-label="View">${[["grid", "Grid"], ["list", "List"]].map(([v, t]) => `<button data-act="v1PbView" data-v="${v}" aria-pressed="${S.pbView === v}" aria-label="${t}">${icon(v, 16)}<span class="tip" role="tooltip">${t}</span></button>`).join("")}</span></span></div>
      <div class="pb5-p"><span class="pb5-pl"><b>Priority ${p}</b><span class="faint">${PRIO_SAY[p] || ""}</span></span>${can ? `<span class="seg" role="group" aria-label="Priority for ${esc(name)}">${["P0", "P1", "P2"].map((x) => `<button data-act="v1PbPrio" data-p="${x}" aria-pressed="${p === x}">${x}</button>`).join("")}</span>` : ""}</div>`;
  };
  // What used to be Settings › General and is about launches: the default launch time is a launch day rule.
  const defTime = () => `<section class="card pb5-dt"><span class="grow"><b>Default launch time</b><span class="faint">${esc(V1.clock ? V1.clock("10:00") : "10 am")} ${esc((S.set && S.set.tz) || "IST")}. New launches start here; each launch can change it.</span></span></section>`;
  SCREENS.playbook = (r) => {
    const out = prevPb(r);
    if (!isV1() || typeof out !== "string") return out;
    const meta = "Every launch's plan starts here: its size picks the touchpoints, and each one goes to the team that makes it.";
    const head = V1.head({ title: "The playbook", meta, action: V1.pbModeBar() });
    const page = (on, body) => `<div class="page v1p pb5p">${head}<div class="pb5">${pbNav(on)}<div class="pb5-main">${body}</div></div></div>`;
    if (r.sub === "limits") return page("limits", V1.limitsPage());
    if (r.sub === "rules") return page("rules", V1.dayRulesPage() + defTime());
    if (S.pbLook === "simple") return out.replace(/<nav class="vt pb-tabs"[\s\S]*?<\/nav>/, pbTabs("touch")).replace(/<section class="card pb3-rules">[\s\S]*?<\/section>/, "");
    // The size's content: everything after the old one-line definition (the checkpoints, the cards, the drawer).
    const i = out.indexOf('<div class="pb3-def">'), j = i >= 0 ? out.indexOf("</div>", i) + 6 : -1;
    const rest = j > 5 ? out.slice(j).replace(/<section class="card pb3-rules">[\s\S]*?<\/section>/, "").replace(/<\/div>\s*$/, "") : out;
    return page("touch", sizeHead() + rest);
  };

  /* ── Checkpoints: a short list. Drag to reorder, type a name, pick when it starts. No preview. ── */
  const kindOf = (c) => (c.team ? "team" : c.day == null ? "start" : c.day < 0 ? "before" : c.day === 0 ? "on" : "after");
  MODALS.v1CpMgr = () => {
    const m = S.cpMgr, L = m.list, hasTeam = L.some((c) => c.team), lvName = { big: "Big launch", feature: "Feature", improvement: "Improvement", festival: "Festival" }[m.lv] || m.lv;
    const kinds = (c) => [["start", "From the start"], ["before", "Before launch"], ["on", "On launch day"], ["after", "After launch"], ...(!hasTeam || c.team ? [["team", "For the teams"]] : [])];
    const rowH = (c, i) => `<li class="cm2-r ${m.focus === c.id ? "on" : ""}" draggable="true" data-i="${i}">
        <span class="cm2-h" aria-hidden="true">${icon("grip", 14)}</span>
        <input class="input cm2-n" value="${esc(c.name)}" data-in="v1CmName" data-i="${i}" placeholder="Name, e.g. Early access" aria-label="Stage name" ${m.focus === c.id && c.isNew ? "autofocus" : ""}>
        <label class="v1-role cm2-k"><select data-in="v1CmKind" data-i="${i}" aria-label="Starts">${kinds(c).map(([v, t]) => `<option value="${v}" ${kindOf(c) === v ? "selected" : ""}>${t}</option>`).join("")}</select>${icon("chevD", 14)}</label>
        ${kindOf(c) === "before" || kindOf(c) === "after" ? `<span class="cm2-d"><input class="input re-n" type="number" min="1" max="90" value="${Math.abs(c.day)}" data-in="v1CmDays" data-i="${i}" aria-label="Days"><span class="faint">days</span></span>` : `<span class="cm2-d"></span>`}
        <button class="cm2-x" data-act="v1CmRemove" data-i="${i}" aria-label="Remove ${esc(c.name || "stage")}">${icon("x", 14)}<span class="tip" role="tooltip">Remove</span></button></li>`;
    return `<div class="modal cm2" role="dialog" aria-modal="true" aria-label="Stages" style="width:min(600px,100%)">
      <div class="modal-head"><div><b>Stages · ${esc(lvName)}</b><span>Drag to reorder. Each touchpoint falls into the stage its day is in.</span></div><button class="btn sm" data-act="closeModal">Close</button></div>
      <div class="modal-body"><ol class="cm2-l">${L.map(rowH).join("")}</ol><button class="cm2-add" data-act="v1CmAdd">${icon("plus", 15)} Add stage</button></div>
      <div class="cm-foot"><span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="v1CmSave">Save</button></div>
    </div>`;
  };
  // Drag and drop: the handlers are bound after each draw; a drop reorders the draft and redraws.
  AFTER.push(() => {
    const list = document.querySelector(".cm2-l"); if (!list || list.dataset.dnd) return; list.dataset.dnd = "1";
    let from = null;
    list.addEventListener("dragstart", (e) => { const li = e.target.closest(".cm2-r"); if (!li) return; from = Number(li.dataset.i); li.classList.add("drag"); e.dataTransfer.effectAllowed = "move"; try { e.dataTransfer.setData("text/plain", String(from)); } catch {} });
    list.addEventListener("dragover", (e) => { const li = e.target.closest(".cm2-r"); if (from == null || !li) return; e.preventDefault(); list.querySelectorAll(".cm2-r").forEach((x) => x.classList.toggle("over", x === li)); });
    list.addEventListener("dragend", () => { list.querySelectorAll(".cm2-r").forEach((x) => x.classList.remove("drag", "over")); from = null; });
    list.addEventListener("drop", (e) => { const li = e.target.closest(".cm2-r"); if (from == null || !li) return; e.preventDefault(); const to = Number(li.dataset.i), L = S.cpMgr.list; const [x] = L.splice(from, 1); L.splice(to, 0, x); x.moved = true; S.cpMgr.focus = x.id; from = null; render(); });
  });

  /* ── A new touchpoint: a short form; the preview waits until you've said where people see it ── */
  const WH = [["home", "On the home"], ["inbox", "Email"], ["phone", "Push or SMS"], ["social", "Social"], ["web", "Web page"], ["support", "For a team"]];
  const LVS = [["big", "Big launch"], ["feature", "Feature"], ["improvement", "Improvement"]];
  const TEAMS = [POD, "Feature's pod", "Marketing", "Support", "Design", "Business and product"];
  ACT.v1TpNew = (el) => {
    const out = Number(el.dataset.out ?? -7), lv = S.pbLevel || "big", i = LVS.findIndex(([k]) => k === lv);
    S.ruleEdit = { id: "__new", isNew: true, d: { name: "", what: "", where: null, stops: "", owner: POD, before: LVS.map((_, j) => (j === i ? 7 : null)), fest: lv === "festival" ? 7 : null, optional: false, out } };
    S.modal = { kind: "v1TpForm" };
  };
  MODALS.v1TpForm = () => {
    const d = S.ruleEdit && S.ruleEdit.d; if (!d) return "";
    const outSign = d.out < 0 ? "before" : d.out > 0 ? "after" : "on", ready = d.before.find((x) => x != null) ?? 7;
    const q = (label, ctl, hint = "") => `<div class="tf-q"><span class="tf-l"><b>${label}</b>${hint ? `<span>${hint}</span>` : ""}</span>${ctl}</div>`;
    const l = launchById("github") || { id: "sample", name: "Your feature", icon: "✨", kind: "feature", level: "feature" };
    const pv = d.where && d.name.trim() && window.pvGeneric ? `<div class="tf-pv"><span class="tf-pvh">How it looks</span><div class="pbv-frame">${window.pvGeneric(l, d.where, { title: d.name, body: d.what })}</div></div>` : "";
    return `<div class="modal tf" role="dialog" aria-modal="true" aria-label="New touchpoint" style="width:min(640px,100%)">
      <div class="modal-head"><div><b>New touchpoint</b><span>Its team finds it in Tasks, for the sizes you pick</span></div><button class="btn sm" data-act="v1TfClose">Close</button></div>
      <div class="modal-body tf-b">
        ${q("What is it?", `<input class="input" value="${esc(d.name)}" data-in="v1TfTxt" data-k="name" placeholder="e.g. Webinar invite" aria-label="Name" autofocus>`)}
        ${q("What do people get?", `<input class="input" value="${esc(d.what)}" data-in="v1TfTxt" data-k="what" placeholder="One line, e.g. An invite to a live walkthrough" aria-label="What people get">`, "Optional")}
        ${q("Where do people see it?", `<div class="n3-chips">${WH.map(([v, t]) => `<button class="n3-chip ${d.where === v ? "on" : ""}" role="radio" aria-checked="${d.where === v}" data-act="v1TfWhere" data-v="${v}">${icon(V1.WHERE[v].icon, 14)}<span>${t}</span></button>`).join("")}</div>`)}
        ${q("When does it reach them?", `<span class="tf-in">${outSign === "on" ? "" : `<input class="input re-n" type="number" min="1" max="60" value="${Math.abs(d.out)}" data-in="v1TfOut" aria-label="Days"><span class="faint">days</span>`}<span class="seg">${[["before", "Before"], ["on", "Launch day"], ["after", "After"]].map(([v, t]) => `<button data-act="v1TfSign" data-v="${v}" aria-pressed="${outSign === v}">${t}</button>`).join("")}</span></span>`)}
        ${q("Which sizes get it?", `<span class="tf-col"><span class="n3-chips">${LVS.map(([k, n], i) => `<button class="n3-chip ${d.before[i] != null ? "on" : ""}" role="checkbox" aria-checked="${d.before[i] != null}" data-act="v1TfLv" data-i="${i}"><span class="nl-box ${d.before[i] != null ? "on" : ""}">${d.before[i] != null ? icon("check", 12) : ""}</span><span>${n}</span></button>`).join("")}</span><span class="tf-in tf-rdy"><span class="faint">Ready</span><input class="input re-n" type="number" min="0" max="60" value="${ready}" data-in="v1TfReady" aria-label="Ready days before launch"><span class="faint">days before launch, so the team has time</span></span></span>`)}
        ${q("Who makes it?", `<label class="v1-role"><select data-in="v1TfOwner" aria-label="Team">${TEAMS.map((t) => `<option ${t === d.owner ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>${icon("chevD", 14)}</label>`)}
        ${q("In new plans", `<span class="seg"><button data-act="v1TfOpt" data-v="0" aria-pressed="${!d.optional}">Suggested</button><button data-act="v1TfOpt" data-v="1" aria-pressed="${d.optional}">Optional</button></span>`)}
        ${pv}
      </div>
      <div class="cm-foot"><span class="faint">${d.where ? "" : "Say where people see it to add it"}</span><span class="grow"></span><button class="btn" data-act="v1TfClose">Cancel</button><button class="btn primary ${d.name.trim() && d.where ? "" : "n3-wait"}" data-act="v1TfSave">Add touchpoint</button></div>
    </div>`;
  };
  IN.v1TfTxt = (el) => { S.ruleEdit.d[el.dataset.k] = el.value; return true; };
  ACT.v1TfWhere = (el) => { S.ruleEdit.d.where = el.dataset.v; };
  ACT.v1TfSign = (el) => { const d = S.ruleEdit.d, n = Math.abs(d.out) || 7; d.out = el.dataset.v === "on" ? 0 : el.dataset.v === "before" ? -n : n; };
  IN.v1TfOut = (el) => { const d = S.ruleEdit.d, n = Math.max(1, Math.min(60, Math.round(Number(el.value) || 1))); d.out = d.out < 0 ? -n : n; };
  ACT.v1TfLv = (el) => { const d = S.ruleEdit.d, i = Number(el.dataset.i), r = d.before.find((x) => x != null) ?? 7; d.before[i] = d.before[i] != null ? null : r; };
  IN.v1TfReady = (el) => { const d = S.ruleEdit.d, n = Math.max(0, Math.min(60, Math.round(Number(el.value) || 0))); d.before = d.before.map((x) => (x != null ? n : null)); };
  IN.v1TfOwner = (el) => { S.ruleEdit.d.owner = el.value; };
  ACT.v1TfOpt = (el) => { S.ruleEdit.d.optional = el.dataset.v === "1"; };
  ACT.v1TfClose = () => { S.ruleEdit = null; S.modal = null; };
  ACT.v1TfSave = () => {
    const d = S.ruleEdit.d;
    if (!d.name.trim()) { toast("Give it a name"); return; }
    if (!d.where) { toast("Say where people see it"); return; }
    S.modal = null; ACT.v1RuleSave();
  };

  /* ── Settings: a flat list; Emergent's profile; Preferences with the theme ── */
  const prevSet = SCREENS.settings;
  const isAdm = () => S.pbRole !== "member" && S.pbRole !== "editor";
  const sRow = (label, desc, ctl) => `<div class="st-r"><span class="st-l"><b>${label}</b>${desc ? `<span>${desc}</span>` : ""}</span><span class="st-c">${ctl}</span></div>`;
  const themeCards = () => `<div class="st-th" role="radiogroup" aria-label="Theme">${[["light", "Light", "sun"], ["dark", "Dark", "moon"]].map(([t, n, ic]) => `<button class="st-tc ${themeNow() === t ? "on" : ""}" role="radio" aria-checked="${themeNow() === t}" data-act="v1Theme" data-t="${t}"><span class="st-mini ${t}" aria-hidden="true"><i></i><i></i><i></i></span><span class="st-tn">${icon(ic, 14)}${n}</span></button>`).join("")}</div>`;
  IN.v1PrefTz = (el) => { S.set ||= {}; S.set.tz = el.value; toast(`Times now in ${el.value}`); return true; };
  SCREENS.settings = (r) => {
    let sub = r.sub || "profile";
    if (sub === "notifications") sub = "preferences";
    if (sub === "general") sub = "people"; // its launch settings moved to the playbook; the workspace facts are on People and roles
    if (!isV1()) return prevSet(r);
    if (sub === "people" && !(V1.role ? V1.role() === "admin" || (V1.can && V1.can("people")) : isAdm())) sub = "profile"; // 10 Dec: the page is admins' only, by link too
    const m = V1.me();
    // 12 Dec: the menu follows the role the permission checks use (V1.role, which a preview changes too), and shows
    // People or Connections to someone an admin switched that on for.
    const eff = V1.role ? V1.role() === "admin" : isAdm(), can = (f) => eff || !!(V1.can && V1.can(f));
    const nav = [["profile", "Profile", "user"], ["preferences", "Preferences", "gear"], ...(can("people") ? [["people", "People and roles", "users"]] : []), ...(can("connections") ? [["connections", "Connections", "plug"]] : []), ...(eff ? [["system", "Design system", "grid"]] : [])]; // 12 Dec: the design system page, admins only, opens on its own route
    const conn = ["connections", "linear", "slack", "email", "posthog", "moengage", "claude"].includes(sub);
    const onNav = conn ? "connections" : sub;
    const navH = `<nav class="lg-snav st-nav" aria-label="Settings">${nav.map(([k, n, ic]) => `<a class="lg-si ${onNav === k ? "on" : ""}" href="${k === "system" ? "#/system" : `#/settings/${k}`}" ${onNav === k ? 'aria-current="page"' : ""}>${icon(ic, 16)}<span>${n}</span></a>`).join("")}</nav>`;
    let body;
    if (sub === "profile") {
      const ini = (m.name || "?").split(/\s+/).map((x) => x[0]).slice(0, 2).join("").toUpperCase();
      // Profile (10 Dec): the rows a workspace's profile has, each a label with one line under it and its control on
      // the right, no rule between rows; signing out sits apart, under a divider.
      body = `<section class="card st-card st2"><header class="st-h"><h2>Profile</h2></header>
        ${sRow("Profile picture", "From your Google account", `<span class="ap-av xl">${esc(ini)}</span>`)}
        ${sRow("Name", "Your full name, as shown on launches and comments", `<span class="nl-namef ev-in ap-in"><input class="nl-namei" data-in="v1ApName" value="${esc(S.me ? S.me.name : "")}" placeholder="${esc(m.name)}" aria-label="Name"></span>`)}
        ${sRow("Email", "The account you sign in with", `<span class="st-v st-mute">${esc(m.email || "Not signed in")}</span>`)}
        ${sRow("Team", "Tasks shows this team's work first", `<span class="nl-namef ev-in ap-in ap-sel"><select class="nl-namei" data-in="v1Team" aria-label="Team">${V1.ROLES.filter((x) => x !== "All teams").map((x) => `<option ${x === S.role ? "selected" : ""}>${esc(x)}</option>`).join("")}</select>${icon("chevD", 13)}</span>`)}
        ${sRow("Role", isAdm() ? "You can change roles in People and roles" : "Set by an admin", `<span class="st-v">${esc({ admin: "Admin", editor: "Editor", member: "Viewer" }[S.pbRole] || "Admin")}</span>`)}
        <div class="st-sep"></div>
        ${sRow("Sign out", "Of Spotlight on this device", `<button class="btn" data-act="v1SignOut">${icon("logout", 16)} Sign out</button>`)}
      </section>`;
    } else if (sub === "preferences") {
      // Preferences (10 Dec), kept to the basics: how it looks and which clock the times are in.
      const ZN = [["IST", "India time"], ["UTC", "UTC"], ["GMT", "London time"], ["ET", "New York time"], ["PT", "California time"]], tz = (S.set && S.set.tz) || "IST";
      const cards = `<div class="st-th" role="radiogroup" aria-label="Appearance">${[["light", "Light"], ["dark", "Dark"], ["auto", "Same as computer"]].map(([t, n]) => `<button class="st-tc ${(S.theme || "light") === t ? "on" : ""}" role="radio" aria-checked="${(S.theme || "light") === t}" data-act="v1Theme" data-t="${t}"><span class="st-mini ${t}" aria-hidden="true"><i></i><i></i><i></i></span><span class="st-tn">${n}</span></button>`).join("")}</div>`;
      body = `<section class="card st-card st2"><header class="st-h"><h2>Preferences</h2></header>
        <div class="st-r st-stack"><span class="st-l"><b>Appearance</b><span>Light, dark, or the same as your computer</span></span>${cards}</div>
        ${sRow("Time zone", "The clock times on the calendar and timeline", `<span class="nl-namef ev-in ap-in ap-sel"><select class="nl-namei" data-in="v1PrefTz" aria-label="Time zone">${ZN.map(([z, n]) => `<option value="${z}" ${z === tz ? "selected" : ""}>${n} (${z})</option>`).join("")}</select>${icon("chevD", 13)}</span>`)}
      </section>`;
    } else {
      const out = prevSet({ ...r, sub });
      const i = out.indexOf('<div class="lg-setc">');
      body = i >= 0 ? out.slice(i + 21).replace(/<section class="lg-sec lg-faqs">[\s\S]*$/, "").replace(/(<\/div>\s*){2,3}$/, "") : out;
      body = body.replace('class="ap-back lg-hide"', 'class="ap-back"');
      if (sub === "people") body = `${body}${(V1.parked || []).length ? `<section class="card st-card st-ws"><div class="st-park"><span class="st-parkh">Cancelled and removed</span>${V1.parked.map((l) => { const x = (V1.lifeOf && V1.lifeOf(l.id)) || {}; return `<div class="st-pr"><span class="tile sm">${l.icon}</span><span class="grow"><b>${esc(l.name)}</b><span class="faint">${x.st === "removed" ? "Removed" : "Cancelled"} · by ${esc(x.by || "someone")} on ${x.at ? fmtDay(parseISO(x.at)) : "an earlier day"}</span></span><button class="btn sm" data-act="v1LifeRestore" data-id="${l.id}">Restore</button></div>`; }).join("")}</div></section>` : ""}`;
    }
    return `<div class="page v1p ap-set">${V1.head({ title: "Settings", meta: "Your profile and preferences" + (isAdm() ? ", and the team's people and connections" : "") })}<div class="lg-set st-set">${navH}<div class="lg-setc">${body}</div></div></div>`;
  };
})();

/* ── The left navigation, grouped the way Emergent's is (25 Nov) ──
   No label on the everyday three (Search, Overview, My items); one group, Plan and measure: the rules every launch
   follows (the playbook, the message budget) and how launches did (results); then Launches as one flat list, soonest first, with no sub-groups.
   How it works and Settings live in the account menu only. The foot is just the avatar (it opens that menu)
   and, apart from it, a small light/dark switch; the theme leaves the menu so it shows once. */
(() => {
  if (typeof isV1 !== "function") return;
  const base = HOOKS.sidebar;
  HOOKS.sidebar = (r) => {
    const out = base(r);
    if (!isV1() || typeof out !== "string" || S.sbMini) return typeof out === "string" ? out.replace(/<a class="sb-mi[^"]*" href="#\/how"[\s\S]*?<\/a>/, "") : out;
    const at = (n) => r.name === n;
    const link = (href, label, cur, lead, tail = "") => `<a class="sb-item ${cur ? "on" : ""}" href="${href}" ${cur ? 'aria-current="page"' : ""}>${lead}<span class="sb-t">${esc(label)}</span>${tail}</a>`;
    const count = (n, tone = "") => (n ? `<span class="sb-n ${tone}">${n}</span>` : "");
    const all = V1.byPriority(), ex = LAUNCHES.filter((l) => l.example);
    const hs = Object.fromEntries(all.concat(ex).map((l) => [l.id, V1.health(l)]));
    const attention = all.filter((l) => ["off", "risk"].includes(hs[l.id].status)).length;
    const mine = needsYou().filter((k) => S.role === "All teams" || k.owner === S.role).length;
    const nav = `<nav class="sb-group" aria-label="Work">
        <button class="sb-item" data-act="v1CmdOpen">${icon("search", 16)}<span class="sb-t">Search</span><kbd class="kbd">/</kbd></button>
        ${link("#/launches", "Overview", at("launches"), icon("list", 16), count(attention, "warn"))}
        ${link("#/mine", "Tasks", at("mine"), icon("check", 16), count(mine, "bad"))}
      </nav>
      <nav class="sb-group sb3-g" aria-label="Plan and measure"><span class="sb3-gh">Plan and measure</span>
        ${link("#/playbook", "The playbook", at("playbook"), icon("grid", 16))}
        ${S.mbPage === "page" ? link("#/budget", "Message budget", at("budget"), icon("inbox", 16)) : ""}
        ${link("#/results", "Results", at("results"), icon("chart", 16))}
      </nav>`;
    // One list: dated launches soonest first, then rolling out, then no date, examples last.
    const rank = (l) => (l.example ? 3 : l.rollout ? 1 : launchDate(l) ? 0 : 2);
    const ls = all.concat(ex).sort((a, b) => rank(a) - rank(b) || (launchDate(a) && launchDate(b) ? launchDate(a) - launchDate(b) : 0));
    const meta = (l) => (l.example ? "Example" : l.rollout ? esc(l.rollout) : launchDate(l) ? fmtDM(launchDate(l)) : "No date");
    const list = ls.length ? `<div class="sb-list">${ls.map((l) => link(`#/l/${l.id}`, l.name, r.name === "launch" && r.id === l.id, `<span class="sb-emo">${l.icon}</span>`, `<span class="sb-meta"><span class="sb-d tnum ${launchDate(l) || l.rollout ? "" : "faint"}">${meta(l)}</span><span class="sd sd-${hs[l.id].status}" aria-label="${hs[l.id].label}"></span></span>`)).join("")}</div>` : `<p class="sb-none">No launches yet</p>`;
    const launches = `<div class="sb-scroll" data-scroll="sb"><div class="sb3-gh sb3-lh"><span>Launches</span><span class="sb-c tnum">${ls.length}</span><a class="sb-add" href="#/new" aria-label="New launch">${icon("plus", 16)}<span class="sb-tip" role="tooltip">New launch</span></a></div>${list}</div>`;
    const theme = `<span class="seg sb3-th" role="group" aria-label="Theme">${[["light", "sun", "Light"], ["dark", "moon", "Dark"]].map(([t, ic, n]) => `<button data-act="v1Theme" data-t="${t}" aria-pressed="${themeNow() === t}" aria-label="${n}">${icon(ic, 14)}<span class="sb-tip" role="tooltip">${n}</span></button>`).join("")}</span>`;
    const foot = `<div class="sb-foot sb-fix-b sb3-foot"><div class="sb3-fr">${V1.acctMenu ? V1.acctMenu() : ""}<span class="grow"></span>${theme}</div>${V1.syncLine ? V1.syncLine() : ""}</div>`;
    const navAt = out.indexOf('<nav class="sb-group" aria-label="Work">'), navEnd = out.indexOf("</nav>", navAt) + 6;
    const scAt = out.indexOf('<div class="sb-scroll"'), footAt = out.indexOf('<div class="sb-foot');
    if (navAt < 0 || scAt < 0 || footAt < 0) return out;
    return `${out.slice(0, navAt).replace('class="side sb sb2"', 'class="side sb sb2 sb3"')}${nav}</div>${launches}${foot}</aside>`;
  };
  // The account button is the avatar alone; the theme isn't repeated in its menu.
  const acct = V1.acctMenu;
  if (acct) V1.acctMenu = () => acct()
    .replace(/<div class="ap-mrow">[\s\S]*?<\/div>/, "")
    .replace(/(<button class="ap-acct")([^>]*)>[\s\S]*?<\/button>/, (_, a, attrs) => { const name = (V1.me ? V1.me().name : (S.me && S.me.name && S.me.name.trim())) || "You"; const ini = name.split(/\s+/).map((x) => x[0]).slice(0, 2).join("").toUpperCase();
      return `${a} sb3-av"${attrs.replace(/^ class="ap-acct"/, "")} aria-label="Account">${esc(ini)}<span class="sb-tip" role="tooltip">${esc(name)}</span></button>`; })
    .replace('<button class="ap-acct" sb3-av"', '<button class="ap-acct sb3-av"');
})();

/* ── The first run, brought up to date (25 Nov) ──
   The steps follow the New launch layout picked in ⌘K, so the card previews the flow the button opens; it says
   what a launch gets once it's made (Overview, Plan, Results); and an admin sees the three things the playbook
   keeps, to check before the first launch uses them. */
(() => {
  if (typeof V1 === "undefined" || !V1.firstRun) return;
  const prev = V1.firstRun;
  V1.firstRun = () => {
    // Someone who doesn't plan launches: how their part will reach them, step by step, and where to look meanwhile.
    if (V1.canPlan && !V1.canPlan()) {
      const team = S.role && S.role !== "All teams" ? S.role : "your team";
      const vs = [["A launch is planned", "Someone on the launch team picks its size, who gets it and its day"], [`${team === "your team" ? "Your team" : team} gets its part`, "Each touchpoint you make lands in Tasks, and in Linear"], ["You make it by its ready-by date", "My items puts what's late and due soon first"], ["Results come in after launch", "See how each launch did in Results"]];
      return `<section class="card fr fr2"><div class="fr-body"><h2>No launches yet</h2><p class="muted">When one is planned, here's how ${esc(team)}'s part reaches you:</p><a class="btn" href="#/mine">My items</a></div>
        <ol class="fr-steps fr-4">${vs.map(([t, d], i) => `<li class="fr-step"><span class="fr-n tnum">${i + 1}</span><span class="grow"><b>${esc(t)}</b><span class="faint">${esc(d)}</span></span></li>`).join("")}</ol>
        <div class="fr2-chk"><span class="fr2-l">Meanwhile, see what each launch size asks of ${esc(team)}</span><div class="fr2-cs"><a class="fr2-c" href="#/playbook">${icon("grid", 14)}Launch sizes</a><a class="fr2-c" href="#/how">${icon("help", 14)}How it works</a></div></div></section>`;
    }
    const rail = S.n3Fit === "rail" || S.n3Fit === "split";
    const steps = S.n3Fit === "stack"
      ? [["Launch details", "Name, owner and size"], ["Audience & rollout", "Rollout, plans, platforms, regions"], ["Launch schedule", "The day, or decide later, and the internal release"]]
      : S.n3Fit === "split"
      ? [["What", "Name, owner and size; that's all it needs"], ["Who and when", "Not sure is an answer: it's yours to confirm later"], ["Plan", "Where people hear about it, then create"]]
      : rail
      ? [["The launch", "Name and size"], ["Who", "Rollout, plans, platforms, regions"], ["When", "The team's day, then everyone's"], ["Channels", "Where people hear about it, then create"]]
      : [["What", "Name, size and who gets it"], ["When", "Pick a day; clashes are flagged"], ["How", "Switch off what it doesn't need"], ["Review", "Preview it all, then create"]];
    const admin = V1.canAdminPb && V1.canAdminPb();
    const checks = admin ? `<div class="fr2-chk"><span class="fr2-l">First, check what the playbook gives it</span>
        <div class="fr2-cs"><a class="fr2-c" href="#/playbook">Launch sizes</a><a class="fr2-c" href="#/playbook/rules">Launch day rules</a><a class="fr2-c" href="#/playbook/limits">Message limits</a></div></div>` : "";
    // Editors and admins plan launches and know the steps (27 Nov): the button, and for an admin the playbook to check.
    void steps;
    return `<section class="card fr fr2 fr-known">
      <div class="fr-body">
        <span class="tile">${icon("bolt", 16)}</span>
        <h2>No launches yet</h2>
        ${V1.newBtn()}
      </div>
      ${checks}
    </section>`;
  };
})();
