/* V1 plan model and the parts the launch page and New launch share:
   what each touchpoint is, where users meet it, when it goes out and when its team must have it ready; the content editor; the touchpoint and brief panels. */
(() => {
  /* Checkpoints: the stretches a level's plan is grouped by. Each level has its own list, every one editable:
     rename it, give it a one-line note, move when it starts, remove it, or add another. A touchpoint falls in the
     latest checkpoint it has reached; a team-facing one goes to the team checkpoint while there is one. Shared. */
  const CP_DEFAULT = {
    common: [
      { id: "before", name: "Before launch", day: null, note: "Build interest with the people who'll get it first." },
      { id: "launch", name: "Launch day", day: 0, note: "It's out: tell everyone who has it and help them start." },
      { id: "after", name: "After launch", day: 1, note: "Help them come back, succeed and find what's next." },
      { id: "team", name: "For the teams", team: true, note: "What Support and Marketing need before users ask." },
    ],
    festival: [
      { id: "before", name: "Before the festival", day: null, note: "Dress the product and line up the offer and the pieces to share." },
      { id: "launch", name: "Festival days", day: 0, note: "The season across the product, in its own words." },
    ],
  };
  S.cpByLevel ||= {};
  V1.lvKey = (l) => (!l ? "big" : l.kind === "festival" ? "festival" : levelOf(l) || "feature");
  // Read-only: the editor copies before it changes anything.
  V1.cpList = (lv = "big") => S.cpByLevel[lv] || (lv === "festival" ? CP_DEFAULT.festival : CP_DEFAULT.common);
  V1.cpSetList = (lv, list) => { S.cpByLevel[lv] = list; };
  const timeCps = (lv) => V1.cpList(lv).filter((c) => !c.team).sort((a, b) => (a.day ?? -1e9) - (b.day ?? -1e9));
  V1.cpOf = (out, lv = "big", team = false) => {
    const list = V1.cpList(lv);
    if (team) { const t = list.find((c) => c.team); if (t) return t.id; }
    const ts = timeCps(lv);
    if (!ts.length) return list[0] ? list[0].id : "before";
    let pick = ts[0];
    for (const c of ts) if ((c.day ?? -1e9) <= out) pick = c;
    return pick.id;
  };
  // The page's order is the list's order (the team reorders it); grouping still follows start days.
  V1.phases = (lv = "big") => V1.cpList(lv).map((c) => [c.id, c.name, c]);
  Object.defineProperty(V1, "PHASES", { get: () => V1.phases("feature"), configurable: true });
  V1.WHERE = {
    home: { name: "On the home", icon: "home" }, inbox: { name: "Email", icon: "inbox" }, phone: { name: "Phone", icon: "phone" },
    social: { name: "Social", icon: "globe" }, web: { name: "Web page", icon: "web" }, support: { name: "Support team", icon: "help" },
  };
  /* out = days from launch day it reaches users (or the team). */
  const CAT = {
    "early-bird-page": { phase: "before", out: -14, where: "web", what: "A page where people sign up to get it first." },
    "teaser-card": { phase: "before", out: -14, where: "home", what: "A card on the home: something new is coming." },
    "teaser-email": { phase: "before", out: -14, where: "inbox", what: "An email to the people who'll get it first." },
    "special-offer": { phase: "before", out: -7, where: "home", what: "A limited offer that nudges an upgrade around launch." },
    sms: { phase: "launch", out: 0, where: "phone", what: "A text to early birds when it's ready." },
    push: { phase: "launch", out: 0, where: "phone", what: "A push notification on the mobile app." },
    announcement: { phase: "launch", out: 0, where: "home", what: "The big card on the home on launch day." },
    "launch-email": { phase: "launch", out: 0, where: "inbox", what: "The launch email to everyone who has it." },
    fte: { phase: "launch", out: 0, where: "home", what: "The guided intro the first time they open it." },
    "in-moment": { phase: "launch", out: 0, where: "home", what: "A tip on the page where it helps." },
    tour: { phase: "launch", out: 0, where: "home", what: "A short tour, if something moved places." },
    "new-places": { phase: "launch", out: 0, where: "home", what: "“New” labels where it lives in the product." },
    social: { phase: "launch", out: 0, where: "social", what: "Posts on X, LinkedIn and Instagram." },
    "pr-kit": { phase: "launch", out: 0, where: "web", what: "The press pack: the story, screenshots and a quote." },
    seo: { phase: "launch", out: 0, where: "web", what: "A blog post people find through search." },
    pricing: { phase: "launch", out: 0, where: "web", what: "The pricing page lists it." },
    "store-shots": { phase: "launch", out: 0, where: "web", what: "New screenshots on the app stores." },
    "next-step": { phase: "after", out: 1, where: "home", what: "After first use: what to try next." },
    upsell: { phase: "after", out: 2, where: "home", what: "A card for free users: upgrade to get it." },
    reminder: { phase: "after", out: 3, where: "inbox", what: "A card and an email if they haven't tried it." },
    "weekly-mention": { phase: "after", out: 4, where: "inbox", what: "A line in Monday's summary email." },
    "cross-sell": { phase: "after", out: 7, where: "home", what: "When they succeed, the feature that builds on it." },
    "knows-it": { phase: "after", out: 14, where: "home", what: "One question: do they know what it does?" },
    "support-brief": { phase: "team", out: -7, where: "support", what: "A note for Support: what it does, who has it, what people may ask." },
    "rollout-note": { phase: "team", out: -7, where: "support", what: "Tells Support who has it while it rolls out." },
    "help-article": { phase: "team", out: 0, where: "web", what: "The help page people find from the product and search." },
    translations: { phase: "team", out: -7, where: "support", what: "The copy, translated for each region." },
    "festival-theme": { phase: "launch", out: 0, where: "home", what: "The product dressed for the season." },
    "viral-piece": { phase: "before", out: -7, where: "social", what: "One piece made to be shared." },
    "landing-page": { phase: "before", out: -7, where: "web", what: "The season's page: offer, ideas and sign-up." },
    "across-product": { phase: "launch", out: 0, where: "home", what: "Greetings and lines across home, chat, Manage and Support." },
    "agent-voice": { phase: "launch", out: 0, where: "home", what: "The agent's name and voice for the season." },
    placeholders: { phase: "launch", out: 0, where: "home", what: "Placeholders and tooltips, in the season's words." },
    templates: { phase: "launch", out: 0, where: "home", what: "Ideas users can make in one prompt." },
  };
  V1.CAT = CAT;
  /* A touchpoint's timing, with the playbook's edited rule on top. */
  V1.cat = (k) => {
    const c0 = CAT[k.id] || { phase: "launch", out: 0, where: "home", what: "" };
    const o = isV1() && S.rules && S.rules[k.id];
    const c = o && (o.out != null || o.what || o.where) ? { ...c0, ...(o.out != null ? { out: o.out } : {}), ...(o.what ? { what: o.what } : {}), ...(o.where ? { where: o.where } : {}) } : c0;
    const team = c0.phase === "team", phase = V1.cpOf(c.out, V1.lvKey(k.launch), team);
    return phase === c.phase && c.team === team ? c : { ...c, phase, team };
  };
  V1.outDate = (l, k) => { const d = launchDate(l); return d ? addDays(d, V1.cat(k).out) : null; };
  V1.outLabel = (l, k) => { const d = V1.outDate(l, k), o = V1.cat(k).out; return d ? fmtDay(d) : o === 0 ? "Launch day" : `${Math.abs(o)}d ${o < 0 ? "before" : "after"}`; };
  V1.feasible = (k) => !k.due || daysFrom(TODAY, k.due) >= 0;
  V1.suggested = (l, k) => (k.optional ? "Optional" : k.why ? V1.whyAsked(l, k) : l.kind === "festival" ? "Festival kit" : `For a ${levelName(levelOf(l) || "feature")}`);
  const STEP_WORDS = ["Not started", "In progress", "In review", "Approved"];
  const stepOf = (k) => ({ Backlog: 0, Todo: 0, "In progress": 1, "In review": 2, Done: 3 }[k.lstate] ?? 0);
  const ACTION = { Backlog: ["In progress", "Mark as started"], Todo: ["In progress", "Mark as started"], "In progress": ["In review", "Send for review"], "In review": ["Done", "Approve"], Done: ["In progress", "Reopen"] };

  /* ── Content: write once; each field and picture says where it's used. ── */
  const SHAPES = [
    { key: "wide", name: "Wide picture", ratio: "16:9", ids: ["teaser", "teaser-card", "announcement", "launch-email", "social", "seo", "pr-kit", "early-bird-page", "help-article", "landing-page", "festival-theme"] },
    { key: "square", name: "Square picture", ratio: "1:1", ids: ["social", "paid-social", "viral-piece"] },
    { key: "tall", name: "Tall video", ratio: "9:16", ids: ["social", "store-shots", "viral-piece"] },
  ];
  S.pics ||= {};
  S.cpv ||= {};
  S.usedOpen = {};
  ACT.v1UsedIn = (el) => { S.usedOpen[el.dataset.k] = !S.usedOpen[el.dataset.k]; };
  V1.contentEditor = (l, opts = {}) => {
    const picked = kitFor(l);
    const c = sharedCopy(l);
    const used = (ids) => picked.filter((k) => ids === "*" || ids.includes(k.id));
    // Where each word or picture goes is a count until asked: a row of tags under every field was most of the page.
    const usedIn = (key, ks) => {
      if (!ks.length) return `<div class="cf-used"><span class="faint">Not used by this plan</span></div>`;
      const open = S.usedOpen[`${l.id}:${key}`];
      return `<div class="cf-used"><button class="cf-n" data-act="v1UsedIn" data-k="${l.id}:${key}" aria-expanded="${!!open}">Used in ${plural(ks.length, "touchpoint")}${icon("chevD", 12, open ? 'style="transform:rotate(180deg)"' : "")}</button>
        ${open ? `<span class="ui">${ks.map((k) => `<a class="chip" href="#/l/${l.id}/plan/${k.id}">${icon(V1.WHERE[V1.cat(k).where].icon, 12)}&nbsp;${esc(k.name)}</a>`).join("")}</span>` : ""}</div>`;
    };
    const fields = copyFields(l).map((f) => {
      const v = c[f.key] ?? "", ks = used(f.fills);
      const ctl = f.area
        ? `<textarea class="textarea" rows="3" data-in="v1Copy" data-l="${l.id}" data-k="${f.key}" maxlength="${f.max}">${esc(v)}</textarea>`
        : `<input class="input" value="${esc(v)}" data-in="v1Copy" data-l="${l.id}" data-k="${f.key}" maxlength="${f.max}">`;
      return `<div class="cf ${ks.length ? "" : "unused"}"><div class="cf-top"><b>${esc(f.label)}</b><span class="faint tnum">${String(v).length}/${f.max}</span></div>${ctl}${V1.vocabHtml ? V1.vocabHtml(String(v), "copy", l.id, "", f.key) : ""}${usedIn(f.key, ks)}</div>`;
    }).join("");
    const pics = SHAPES.map((s) => ({ ...s, ks: used(s.ids) })).filter((s) => s.ks.length).map((s) => {
      const p = (S.pics[l.id] || {})[s.key];
      return `<div class="pc"><label class="pc-slot ${p ? "has" : ""}" style="aspect-ratio:${s.ratio.replace(":", "/")}">${p ? `<img src="${p}" alt="">` : `${icon("upload", 18)}<span>Add</span>`}<input type="file" accept="image/*,video/*" data-in="v1Pic" data-l="${l.id}" data-k="${s.key}" hidden></label>
        <div class="grow"><b>${s.name}</b><span class="faint"> · ${s.ratio}</span>${usedIn("pic-" + s.key, s.ks)}</div></div>`;
    }).join("");
    const comms = picked.filter((k) => k.id !== "support-brief" && !V1.isInt(k) && !["translations", "rollout-note", "pricing"].includes(k.id));
    const cur = comms.find((k) => k.id === S.cpv[l.id]) || comms[0];
    if (opts.noPreview) return `<div class="ce ce-solo"><div class="ce-main">
        <section class="card"><div class="ch"><h2>Words</h2>${V1.vocabSummary ? V1.vocabSummary(l) : `<span class="faint">Every touchpoint starts from these</span>`}</div><div class="ce-fields">${fields}</div></section>
        ${pics ? `<details class="nl-later"><summary><span class="nl-later-ic">${icon("image", 16)}</span><span class="grow"><b>Pictures</b><span>Only the shapes your plan needs. Add them now or after creating the launch.</span></span><span class="nl-later-t">Do this later ${icon("chevD", 14)}</span></summary><div class="ce-pics">${pics}</div></details>` : ""}
      </div></div>`;
    return `<div class="ce">
      <div class="ce-main">${V1.aiCard ? V1.aiCard(l) : ""}
        <section class="card"><div class="ch"><h2>Words</h2>${V1.vocabSummary ? V1.vocabSummary(l) : `<span class="faint">Every touchpoint starts from these</span>`}</div><div class="ce-fields">${fields}</div></section>
        ${pics ? (opts.later
          // In New launch, pictures are a "do this later" fold, as Manage's Overview puts what can wait: words come first.
          ? `<details class="nl-later"><summary><span class="nl-later-ic">${icon("image", 16)}</span><span class="grow"><b>Pictures</b><span>Only the shapes your plan needs. Add them now or after creating the launch.</span></span><span class="nl-later-t">Do this later ${icon("chevD", 14)}</span></summary><div class="ce-pics">${pics}</div></details>`
          : `<section class="card"><div class="ch"><h2>Pictures</h2><span class="faint">Only the shapes your plan needs</span></div><div class="ce-pics">${pics}</div></section>`) : ""}
      </div>
      <section class="card ce-prev">
        <div class="ch"><h2>Preview</h2></div>
        ${cur ? (() => { const i = comms.indexOf(cur), n = comms.length;
          // One touchpoint at a time, large, with Previous and Next: the row of chips ran off the side and the frame was too small to read.
          return `<div class="ce-nav"><span class="grow"><b>${esc(cur.name)}</b><span>${icon(V1.WHERE[V1.cat(cur).where].icon, 13)} ${V1.WHERE[V1.cat(cur).where].name} · ${esc(V1.outLabel(l, cur))}</span></span>
            <span class="ce-n tnum">${i + 1} of ${n}</span>
            <button class="btn sm icon" data-act="v1CpvStep" data-l="${l.id}" data-d="-1" ${i === 0 ? "disabled" : ""} aria-label="Previous touchpoint">${icon("chevL", 16)}<span class="tip" role="tooltip">Previous</span></button>
            <button class="btn sm icon" data-act="v1CpvStep" data-l="${l.id}" data-d="1" ${i === n - 1 ? "disabled" : ""} aria-label="Next touchpoint">${icon("chevR", 16)}<span class="tip" role="tooltip">Next</span></button></div>
          <div class="ke-frame ce-frame">${KIT.preview(l, cur)}</div>`; })() : `<p class="empty">Pick touchpoints in the plan to preview them.</p>`}
      </section>
    </div>`;
  };
  IN.v1Copy = (el) => { (S.copy[el.dataset.l] ||= {})[el.dataset.k] = el.value; return true; };
  IN.v1Pic = (el) => { const f = el.files && el.files[0]; if (!f) return; (S.pics[el.dataset.l] ||= {})[el.dataset.k] = URL.createObjectURL(f); toast(`${f.name} added`); return true; };
  ACT.v1Cpv = (el) => { S.cpv[el.dataset.l] = el.dataset.i; };
  ACT.v1CpvStep = (el) => {
    const l = launchById(el.dataset.l) || (el.dataset.l === "__req" && V1.reqDraft ? V1.reqDraft() : null); if (!l) return false;
    const comms = kitFor(l).filter((k) => k.id !== "support-brief" && !V1.isInt(k) && !["translations", "rollout-note", "pricing"].includes(k.id));
    const i = Math.max(0, comms.findIndex((k) => k.id === S.cpv[l.id]));
    const nx = comms[Math.min(comms.length - 1, Math.max(0, i + Number(el.dataset.d)))]; if (nx) S.cpv[l.id] = nx.id;
  };

  /* ── Plan rows, grouped by phase ── */
  V1.planGroups = (items, l) => V1.phases(V1.lvKey(l)).map(([key, name]) => [key, name, items.filter((k) => V1.cat(k).phase === key).sort((a, b) => V1.cat(a).out - V1.cat(b).out)]).filter(([, , ks]) => ks.length);

  /* A strip from the first touchpoint to the last: launch day, today and every touchpoint on one line. */
  /* The plan strip: each touchpoint is a block stacked on the day it reaches users, coloured by its state,
     so how many go out when, and how they're doing, reads without numbers. Launch and today sit on their own rows. */
  /* The plan as a timeline: each touchpoint is a pill on the day it reaches users (its ready-by date is in its
     tooltip and drawer). Seven days fill the width, starting with the first touchpoint; scroll sideways for the
     rest. Pills share a row when they fit, so there's no scrolling down; every name sits inside its pill. */
  /* One touchpoint as a card, the same in New launch, the Plan tab and Preview: the day it reaches users as a
     block, its name and a line on what it is, and where it shows. The right side is the place's own (a switch,
     a status, nothing). */
  V1.tpDate = (dt, label) => (dt ? `<div class="pk4-date"><span class="pk4-d tnum">${dt.getDate()}</span><span class="pk4-w">${DOW[dt.getDay()]}</span><span class="pk4-mo">${MON[dt.getMonth()]}</span></div>` : `<div class="pk4-date"><span class="pk4-w">${esc(label || "No date")}</span></div>`);
  V1.tpCard = (l, k, { on = true, chip = "", note = "", side = "", go = "", cls = "" } = {}) => {
    const c = V1.cat(k);
    return `<div class="pk4 ${on ? "on" : ""} ${cls}" ${go ? `data-go="${go}"` : ""}>
      ${V1.tpDate(V1.outDate(l, k), V1.outLabel(l, k))}
      <div class="pk4-main"><b>${esc(k.name)}</b>${chip}
        <p>${esc(c.what || "")}</p>
        <span class="pk4-where">${icon(V1.WHERE[c.where].icon, 12)} ${esc(V1.WHERE[c.where].name)}${note}</span></div>
      <div class="pk4-acts">${side}</div>
    </div>`;
  };
  V1.planStrip = (l, items, opts = {}) => {
    const d = launchDate(l);
    if (!items.length) return "";
    if (!d) return `<p class="empty gt-none">Pick a launch day to see the plan on a timeline.</p>`;
    const link = l.id !== "__req";
    const outD = (k) => addDays(d, V1.cat(k).out), dueD = (k) => k.due || addDays(d, -(k.before || 0));
    let ks = items.slice().sort((a, b) => outD(a) - outD(b) || a.name.localeCompare(b.name));
    let lo = new Date(Math.min(...ks.map(outD))), hi = addDays(new Date(Math.max(...ks.map(outD), d)), 1);
    // On Overview: just the next seven days from today, fixed, with the rest a click away.
    const week = !!opts.week;
    if (week) {
      lo = new Date(TODAY); hi = addDays(lo, 6);
      ks = ks.filter((k) => outD(k) >= lo && outD(k) <= hi);
      if (!ks.length) { const nx = items.map(outD).filter((t) => t > hi).sort((a, b) => a - b)[0]; return `<p class="empty gt-none">Nothing reaches users in the next 7 days.${nx ? ` The next touchpoint goes out ${fmtDay(nx)}.` : ""}</p>`; }
    }
    const days = week ? 7 : Math.max(7, daysFrom(lo, hi) + 1);
    const x = (dt) => `${((daysFrom(lo, dt) / days) * 100).toFixed(3)}%`;
    const col = (n) => `${((n / days) * 100).toFixed(3)}%`;
    const tIn = TODAY >= lo && TODAY < addDays(lo, days);
    const tone = (k) => (k.late ? "late" : k.status === "approved" ? "done" : "");
    const head = [...Array(days)].map((_, i) => { const dt = addDays(lo, i); return `<span class="tl3-day ${sameDay(dt, d) ? "launch" : ""} ${sameDay(dt, TODAY) ? "today" : ""} ${[0, 6].includes(dt.getDay()) ? "we" : ""}" style="left:${col(i)};width:${col(1)}"><b class="tnum">${dt.getDate()}</b><span>${DOW[dt.getDay()]}${dt.getDate() === 1 || i === 0 ? `<i class="tl3-m"> · ${MON[dt.getMonth()]}</i>` : ""}</span></span>`; }).join("");
    const bar = (k) => {
      const a = dueD(k), b = outD(k);
      const tip = `${k.name} · reaches users ${fmtDay(b)} · ready by ${fmtDay(a)} · ${k.owner}${k.late ? " · late" : ""}`;
      const cls = `tl3-bar ${tone(k)}`, st = `left:${x(b)};min-width:calc(${col(1)} - 6px)`, inner = `<b>${esc(k.name)}</b>`;
      return link ? `<a class="${cls}" style="${st}" href="#/l/${l.id}/plan/${k.id}" title="${esc(tip)}">${inner}</a>` : `<span class="${cls}" style="${st}" title="${esc(tip)}">${inner}</span>`;
    };
    // Bars share a row when they don't overlap (counting the room the name needs), so the chart stays short.
    const lanes = [];
    for (const k of ks) {
      const st = daysFrom(lo, outD(k)), len = Math.max(1, Math.ceil((k.name.length * 7 + 40) / 150));
      let lane = lanes.find((ln) => ln.end < st);
      if (!lane) { lane = { end: -1, ks: [] }; lanes.push(lane); }
      lane.ks.push(k); lane.end = st + len;
    }
    const id = `tl3-${l.id}`;
    return `<div class="tl3">
      ${week ? `<div class="tl3-top"><span class="faint">Next 7 days · ${fmtDay(lo)} – ${fmtDay(addDays(lo, 6))}</span></div>` : `<div class="tl3-top"><span class="faint">${fmtDay(lo)} – ${fmtDay(addDays(lo, days - 1))} · scroll sideways for more days</span><span class="grow"></span>
        <button class="btn sm ghost" data-act="v1TlScroll" data-t="${id}" data-d="-1" aria-label="Earlier">${icon("chevL", 14)}<span class="tip" role="tooltip">Earlier</span></button><button class="btn sm ghost" data-act="v1TlScroll" data-t="${id}" data-d="0">First</button><button class="btn sm ghost" data-act="v1TlScroll" data-t="${id}" data-d="1" aria-label="Later">${icon("chevR", 14)}<span class="tip" role="tooltip">Later</span></button></div>`}
      <div class="tl3-scroll" id="${id}" data-scroll="${id}">
        <div class="tl3-in" style="width:${((days / 7) * 100).toFixed(2)}%">
          <div class="tl3-head">${head}</div>
          <div class="tl3-body">
            ${[...Array(days)].map((_, i) => `<span class="tl3-grid ${[0, 6].includes(addDays(lo, i).getDay()) ? "we" : ""}" style="left:${col(i)};width:${col(1)}"></span>`).join("")}
            <span class="tl3-launch" style="left:calc(${x(d)} + ${col(0.5)})"><span class="tl3-flag">Launch</span></span>
            ${tIn ? `<span class="tl3-today" style="left:calc(${x(TODAY)} + ${col(0.5)})"></span>` : ""}
            <div class="tl3-rows">${lanes.map((ln) => `<div class="tl3-row">${ln.ks.map(bar).join("")}</div>`).join("")}</div>
          </div>
        </div>
      </div>
      <div class="tl2-key"><span><i class="k-bar"></i>The day it reaches users</span><span><i class="k-bar late"></i>Late</span><span><i class="k-launch"></i>Launch day</span>${tIn ? `<span><i class="k-today"></i>Today</span>` : ""}</div>
    </div>`;
  };
  ACT.v1TlScroll = (el) => { const sc = document.getElementById(el.dataset.t); if (!sc) return false; const dd = Number(el.dataset.d); if (dd === 0) sc.scrollTo({ left: 0, behavior: "smooth" }); else sc.scrollBy({ left: dd * sc.clientWidth, behavior: "smooth" }); return false; };

  /* ── The touchpoint panel ── */
  V1.itemPanel = (l, k) => {
    const cat = V1.cat(k), w = V1.WHERE[cat.where];
    const [to, label] = ACTION[k.lstate];
    const si = stepOf(k);
    const fields = KIT.fieldsFor(l, k).map((f) => {
      const v = KIT.valOf(l, k, f);
      const ctl = f.area
        ? `<textarea class="textarea" rows="3" aria-label="${esc(f.label)}" data-in="kitField" data-l="${l.id}" data-i="${k.id}" data-k="${f.key}" data-max="${f.max}">${esc(v)}</textarea>`
        : `<input class="input" aria-label="${esc(f.label)}" value="${esc(v)}" data-in="kitField" data-l="${l.id}" data-i="${k.id}" data-k="${f.key}" data-max="${f.max}">`;
      const own = S.kitX.fields[`${l.id}:${k.id}:${f.key}`] != null;
      return `<div class="cf"><div class="cf-top"><b>${esc(f.label)}</b><span class="faint tnum"><span data-own="${f.key}">${own ? `Changed here · <button class="kf-reset" data-act="kitReset" data-key="${l.id}:${k.id}:${f.key}">Use shared</button> · ` : ""}</span><span data-count="${f.key}">${v.length} / ${f.max}</span></span></div>${ctl}<div data-vocab="${f.key}">${V1.vocabHtml ? V1.vocabHtml(v, "kit", l.id, k.id, f.key) : ""}</div></div>`;
    }).join("");
    return panel(l, `${icon(w.icon, 18)}`, k.name, V1.itemSt(k), `
      <p class="pp-what">${esc(cat.what)}</p>
      <dl class="kv pp-kv"><dt>Shows up</dt><dd class="pl-ins">${V1.placesInline ? V1.placesInline(l, k) : esc(w.name)}</dd><dt>Reaches users</dt><dd>${esc(V1.outLabel(l, k))}</dd><dt>Ready by</dt><dd class="${k.late ? "late-ink" : ""}">${k.due ? fmtDay(k.due) : V1.dueWords(k)}${k.late ? " · late" : ""}</dd><dt>Made by</dt><dd>${esc(k.owner)}</dd></dl>
      <div class="pp-pv"><h3>Preview</h3><div class="ke-frame">${KIT.preview(l, k)}</div></div>
      ${V1.isMember && V1.isMember() ? "" : `<details class="pp-fold"><summary>Change the words for this touchpoint only</summary><div class="pp-fold-b"><div class="row" style="justify-content:space-between"><h3>Words</h3>${V1.rewriteBtn ? V1.rewriteBtn(l, k) : ""}</div><p class="faint pp-note">Filled from the launch's content; change them here for this touchpoint only.</p><div class="pp-fields">${fields}</div>
        </div></details>`}`,
      `<div class="pp-steps">${STEP_WORDS.map((s, i) => `<span class="${i <= si ? "on" : ""}">${s}</span>`).join("<i></i>")}</div>
       <p class="faint pp-lin">${k.real ? `Its Linear issue is ${esc(k.linear)}.` : "Not in Linear."}</p>
       <div class="row pp-acts">${V1.commentBtn ? V1.commentBtn() : ""}<button class="btn ghost" data-act="v1Unpick" data-l="${l.id}" data-i="${k.id}">Remove from plan</button><span class="grow"></span>
         <button class="btn ${to === "Done" || to === "In review" ? "primary" : ""}" data-act="v1State" data-key="${l.id}:${k.id}" data-to="${to}" data-name="${esc(k.name)}" data-lin="${k.linear}">${label}</button></div>`);
  };
  /* The brief panel shows exactly what goes out before it's sent. */
  V1.briefPanel = (l) => {
    const kit = kitFor(l), c = sharedCopy(l), d = launchDate(l);
    const said = S.copy[l.id] || {}; // only words someone wrote: the brief leaves Spotlight, so no placeholder goes in it
    const brief = kit.find((k) => k.id === "support-brief");
    const sent = S.planX.sent[l.id];
    const team = (name) => kit.filter((k) => k.team === name || k.owner === name);
    const list = (name) => { const ks = team(name); return ks.length ? `<p><b>${name}</b></p><ul>${ks.map((k) => `<li>${esc(k.name)}, ready by ${k.due ? fmtDay(k.due) : V1.dueWords(k)}</li>`).join("")}</ul>` : ""; };
    return panel(l, icon("inbox", 18), "Brief Support and Marketing", sent ? V1.st("Sent", "good") : brief && brief.late ? V1.st("Late", "bad") : V1.st("Not sent", "quiet"), `
      <p class="pp-what">For Support and Marketing, so they hear about it before users do. Spotlight doesn't send it: copy it, send it, then mark it as sent.</p>
      <div class="bp">
        <dl class="kv bp-kv"><dt>To</dt><dd>Support, Marketing, the product manager</dd><dt>Subject</dt><dd>Coming ${d ? fmtDay(d) : "soon"}: ${esc(c.name || l.name)}</dd></dl>
        <div class="bp-body">${said.desc || said.line ? `<p>${esc(said.desc || said.line)}</p>` : ""}<p><b>Who has it:</b> ${esc(said.who || V1.targetLine(V1.target(l)))}</p><p><b>Launch day:</b> ${d ? fmtDay(d) : "not set yet"}</p>${list("Support")}${list("Marketing")}<p class="faint">Full plan: Spotlight › ${esc(l.name)}</p></div>
      </div>`,
      `<div class="row pp-acts">${V1.commentBtn ? V1.commentBtn() : ""}<span class="faint grow">${sent ? "Marked as sent. Send it again if the plan changes." : brief && brief.due ? `Send by ${fmtDay(brief.due)}` : ""}</span><button class="btn" data-act="v1BriefCopy" data-id="${l.id}">Copy brief</button>${sent ? "" : `<button class="btn primary" data-act="planBrief" data-id="${l.id}">Mark as sent</button>`}</div>`);
  };
  ACT.v1BriefCopy = (el) => {
    const body = document.querySelector(".pp .bp-body"), subj = document.querySelector(".pp .bp-kv dd:last-child"); if (!body) return false;
    const t = `${subj ? subj.innerText.trim() : ""}\n\n${body.innerText.trim()}`, done = () => toast("Brief copied"), no = () => toast("Couldn't copy here. Select the text instead");
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, no); else no();
    return false;
  };
  function panel(l, ic, title, st, body, foot) {
    return `<a class="pp-scrim" href="#/l/${l.id}/plan" aria-label="Close"></a>
      <aside class="drawer pp" role="dialog" aria-label="${esc(title)}">
        <div class="pp-head"><span class="tile">${ic}</span><div class="grow"><b>${esc(title)}</b><div>${st}</div></div><a class="btn sm" href="#/l/${l.id}/plan">Close</a></div>
        <div class="pp-body" data-scroll="pp">${body}</div>
        <div class="pp-foot">${foot}</div>
      </aside>`;
  }
  ACT.v1Unpick = (el) => {
    const l = launchById(el.dataset.l), set = new Set(V1.picks(l));
    set.delete(el.dataset.i); S.pick[l.id] = set;
    const k = V1.allItems(l).find((x) => x.id === el.dataset.i);
    HOOKS.log(l.id, "plan", `Removed ${k ? k.name : el.dataset.i} from the plan`, "");
    toast(`${k ? k.name : "It"} removed. Add it back from Add touchpoint.`);
    go(`#/l/${l.id}/plan`);
    return false;
  };

  /* ── Add touchpoints back ── */
  ACT.v1Add = (el) => { S.modal = { kind: "v1Add", id: el.dataset.id }; S.addSel = new Set(); };
  IN.v1AddTick = (el) => { if (el.checked) S.addSel.add(el.dataset.i); else S.addSel.delete(el.dataset.i); };
  MODALS.v1Add = (m) => {
    const l = launchById(m.id), have = V1.picks(l), rest = V1.allItems(l).filter((k) => !have.has(k.id));
    return `<div class="modal" role="dialog" aria-modal="true" aria-label="Add touchpoint" style="width:min(620px,100%)">
      <div class="modal-head"><div><b>Add touchpoint</b><span>${esc(l.name)}</span></div><button class="btn sm" data-act="closeModal">Close</button></div>
      <div class="modal-body">${rest.length ? V1.planGroups(rest, l).map(([, name, ks]) => `<h4 class="pk-h">${name}</h4>${ks.map((k) => `<label class="pk-row"><input type="checkbox" class="pk-cb" data-in="v1AddTick" data-i="${k.id}"><span class="tile sm">${icon(V1.WHERE[V1.cat(k).where].icon, 14)}</span><span class="grow"><b>${esc(k.name)}</b><span class="faint" title="${esc(V1.cat(k).what)}">${esc(V1.placeLine ? V1.placeLine(k) : V1.cat(k).what)}</span></span><span class="faint tnum">${esc(V1.outLabel(l, k))}</span></label>`).join("")}`).join("") : `<p class="empty">Everything is already in the plan.</p>`}
        <div class="row" style="justify-content:flex-end;margin-top:18px;gap:8px"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="v1AddSave" data-id="${l.id}">Add to plan</button></div></div></div>`;
  };
  ACT.v1AddSave = (el) => {
    const l = launchById(el.dataset.id), set = new Set(V1.picks(l));
    const all = V1.allItems(l), added = [...S.addSel];
    added.forEach((id) => set.add(id)); S.pick[l.id] = set; S.modal = null;
    if (added.length) { HOOKS.log(l.id, "plan", `Added ${added.map((id) => all.find((k) => k.id === id)?.name).join(", ")} to the plan`, ""); toast(`${plural(added.length, "touchpoint")} added to the plan`); }
  };
})();
