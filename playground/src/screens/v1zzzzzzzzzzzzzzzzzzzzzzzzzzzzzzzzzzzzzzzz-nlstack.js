/* ── New launch, Sections (19 Dec, the default) ──
   Three sections on the left, stacked: Launch details, Audience & rollout, Launch schedule. Nothing is chosen for you;
   each required answer is asked on purpose, and a finished section folds to one line you can open again.
   On the right, one card: how ready it is, the plan the playbook recommends for what you chose, and what needs
   attention (too little time, another launch that day, a festival, a weekend). Create waits for all three sections.
   The schedule asks two things: when everyone gets it (a day, a month, or decide later) and whether the team already
   has it internally, and if not, how long before.
   ⌘K › New launch › Layout keeps Two boxes and Steps on the left. */
(() => {
  if (typeof V1 === "undefined" || !V1.nl3) return;
  const STACK = () => S.n3Fit === "stack" && S.nlFlow !== "previous";
  const { chosenSize, ans, specOf, SIZE, ROLLS, CHANNELS, chOf, box, radio, draft } = V1.nl3;
  ICONS.layers ||= '<path d="m12 3.5 8.5 4.5-8.5 4.5L3.5 8z"/><path d="m3.5 12 8.5 4.5 8.5-4.5"/><path d="m3.5 16 8.5 4.5 8.5-4.5"/>';

  const SECS = [["details", "Launch details"], ["aud", "Audience & rollout"], ["when", "Launch schedule"]];
  const MODES = [["exact", "Exact date", "calendar"], ["approx", "Approximate", "calendar"], ["later", "Decide later", "clock"]];
  const INT = [[0, "Same day"], [3, "3 days before"], [7, "1 week before"], [14, "2 weeks before"]];
  const TZ = [["IST", "IST (GMT+5:30)"], ["UTC", "UTC (GMT+0)"], ["GMT", "London (GMT+0)"], ["ET", "New York (GMT−5)"], ["PT", "California (GMT−8)"]];
  const TIMES = [...Array(30)].map((_, i) => { const m = 7 * 60 + i * 30; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; });
  const INTERNAL = ["product-uat", "design-uat", "internal-beta"]; // what "already out internally" means is done

  const dOf = (r) => (r.n6when === "exact" && r.picked && !r.nodate ? parseISO(r.date) : null);
  const people = () => (V1.people ? V1.people() : []).filter((p) => p.r !== "member");
  // The recommended plan: every task the playbook gives this size and audience, optional ones aside. Tasks that can't
  // be ready in time stay in unless you leave them out.
  const lateOf = (r, l) => (dOf(r) ? V1.allItems(l).filter((k) => !k.optional && !V1.feasible(k)) : []);
  const picksOf = (r, l) => {
    if (r.picks) return new Set(r.picks);
    const late = new Set(r.lateOff ? lateOf(r, l).map((k) => k.id) : []);
    return new Set(V1.allItems(l).filter((k) => !k.optional && !late.has(k.id)).map((k) => k.id));
  };

  /* What each section needs, and whether it has it */
  const intDone = (r) => r.int6 === "out" || (r.int6 === "before" && !!r.int6Set);
  const need = (r) => [
    [[!!r.name.trim(), "launch name"], [!!((S.copy.__req || {}).line || "").trim(), "description"], [!!r.owner, "owner"], [!!chosenSize(r), "launch size"]],
    [[!!ans(r).aud, "rollout"], [!!ans(r).plans, "plans"], [!!ans(r).plat, "platforms"], [!!ans(r).region, "regions"]],
    [[!!r.n6when, "when to launch"],
      ...(r.n6when === "exact" ? [[!!dOf(r), "launch date"], [!!r.time6, "launch time"], [!!r.tz6, "timezone"]] : r.n6when === "approx" ? [[!!r.rough, "month"]] : []),
      [intDone(r), "internal release"]],
  ];
  const doneOf = (r) => need(r).map((xs) => xs.every(([ok]) => ok));
  const missingOf = (r, i) => need(r)[i].filter(([ok]) => !ok).map(([, n]) => n);

  /* Small parts */
  const field = (label, ctl, { req = true, note = "", id = "" } = {}) => `<div class="n6-f" ${id ? `id="${id}"` : ""}><div class="n6-fl"><b>${label}</b>${note ? `<span class="n6-fn">${note}</span>` : ""}</div>${ctl}</div>`;
  const chip = (on, kind, act, f, v, label) => `<button class="n3-chip ${on ? "on" : ""}" role="${kind === "radio" ? "radio" : "checkbox"}" aria-checked="${on}" data-act="${act}" data-f="${f}" data-v="${v}"><span>${esc(label)}</span>${on ? icon("check", 14) : ""}</button>`;
  const select = (inp, label, opts, val, ph) => `<span class="n6-sel ${val == null || val === "" ? "none" : ""}"><select data-in="${inp}" aria-label="${esc(label)}">${val == null || val === "" ? `<option value="" selected disabled>${esc(ph)}</option>` : ""}${opts.map(([v, n]) => `<option value="${esc(String(v))}" ${String(v) === String(val) ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>${icon("chevD", 16)}</span>`;
  /* 19 Dec: our own dropdown in place of the browser's: the owner shows a face and a team, the open list marks the
     pick with a tick, and it looks the same in light and dark and on every browser. One open at a time (S.menu). */
  const dd = (inp, label, opts, val, ph) => {
    const m = `n6:${inp}`, open = S.menu === m, cur = opts.find((o) => String(o.v) === String(val));
    const lead = (o) => (o.lead ? `<span class="n6-ddi" aria-hidden="true">${o.lead}</span>` : "");
    const btn = `<button class="n6-ddb ${cur ? "" : "none"}" data-act="v1Menu" data-m="${m}" aria-haspopup="listbox" aria-expanded="${open}" aria-label="${esc(label)}">${cur ? `${lead(cur)}<span class="grow ellipsis">${esc(cur.n)}</span>${cur.sub ? `<span class="n6-dds">${esc(cur.sub)}</span>` : ""}` : `<span class="grow">${esc(ph)}</span>`}${icon("chevD", 16)}</button>`;
    const list = open ? `<ul class="n6-ddl" role="listbox" aria-label="${esc(label)}">${opts.map((o) => { const on = cur === o;
      return `<li><button role="option" aria-selected="${on}" class="${on ? "on" : ""}" data-act="n6DdPick" data-in="${inp}" data-v="${esc(String(o.v))}">${lead(o)}<span class="grow ellipsis">${esc(o.n)}</span>${o.sub ? `<span class="n6-dds">${esc(o.sub)}</span>` : ""}${on ? icon("check", 16) : ""}</button></li>`; }).join("")}</ul>` : "";
    return `<div class="n6-dd ${open ? "open" : ""}">${btn}${list}</div>`;
  };
  const ini = (n) => n.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const sizeLine = (lv) => { const z = V1.req.sizeOf(lv); return `${plural(z.n, "task")} · ${z.first} days`; };
  const whoSum = (r) => { const t = r.t; return [t.aud === "rollout" ? `${ROLLS[t.rollout]}% rollout` : "Everyone", t.plans.length === Object.keys(V1.PLANS).length ? "Every plan" : t.plans.map((p) => V1.PLANS[p]).join(", "), t.plat.map((x) => (x === "mobile" ? "Mobile app" : "Web")).join(" and "), t.regions.includes("Global") ? "Everywhere" : t.regions.join(", ")].join(" · "); };
  const whenSum = (r) => {
    const d = dOf(r), sp = specOf(r), int = r.int6 === "out" ? "Already out internally" : `Internal ${d ? fmtDM(addDays(d, -sp.intDays)) : (INT.find(([v]) => v === sp.intDays) || [, ""])[1].toLowerCase()}`;
    const day = d ? `${fmtDay(d)}, ${V1.clock(r.time)} ${r.tz}` : r.n6when === "approx" && r.rough ? `Around ${MON_LONG[parseISO(r.rough).getMonth()]} ${parseISO(r.rough).getFullYear()}` : "Date decided later";
    return `${day} · ${int}`;
  };

  /* ── The left: one section each ── */
  function details(r) {
    const sz = chosenSize(r), c = S.copy.__req || {};
    const name = `<div class="n6-name"><div class="rq-emo"><button class="n6-emo" data-act="v1EmoOpen" aria-label="Change the icon" aria-expanded="${!!r.emo}">${esc(r.icon)}<span class="tip" role="tooltip">Change the icon</span></button>${r.emo ? V1.req.emojiPicker(r) : ""}</div>
      <span class="nl-namef n6-in"><input id="n6-name" class="nl-namei" data-in="v1ReqName" maxlength="48" value="${esc(r.name)}" placeholder="e.g. Team workspaces" aria-label="Launch name"></span></div>`;
    const desc = `<span class="nl-namef n6-in n6-ta"><textarea class="nl-namei" rows="5" data-in="v1Copy" data-l="__req" data-k="line" maxlength="280" placeholder="What are we launching, and why?" aria-label="Description">${esc(c.line || "")}</textarea></span>`;
    const me = V1.me ? V1.me().name : "";
    const owner = dd("n6Owner", "Owner", people().map((p) => ({ v: p.n, n: `${p.n}${p.n === me ? " (you)" : ""}`, sub: p.t || "", lead: esc(ini(p.n)) })), r.owner || "", "Choose who runs it");
    const size = `<div class="n6-szs" role="radiogroup" aria-label="Launch size">${["big", "feature", "improvement"].map((k) => { const on = sz === k;
      return `<button class="n6-sz ${on ? "on" : ""}" role="radio" aria-checked="${on}" data-act="v1ReqLevel" data-lv="${k}"><span class="n6-szt"><b>${SIZE[k].name}</b>${radio(on)}</span><span class="n6-szs2">${esc(SIZE[k].line)}</span><span class="n6-szn tnum">${sizeLine(k)}</span></button>`; }).join("")}</div>`;
    return field("Launch name", name, { id: "n6-f-name" }) + field("Description", desc) + field("Owner", owner, { note: "Runs the launch and approves its work" }) + field("Launch size", size, { note: `<a href="#/playbook" target="_blank" rel="noopener">What each size gets</a>` });
  }
  function audience(r) {
    const t = r.t, a = ans(r), group = (label, html) => `<div class="n3-chips" role="group" aria-label="${label}">${html}</div>`;
    const audOn = (v) => a.aud && (v === "all" ? t.aud === "all" : t.aud === "rollout" && t.rollout === v);
    const roll = `<div class="n6-seg" role="radiogroup" aria-label="Rollout">${[["all", "Everyone"], ...V1.ROLLOUTS.map((x) => [x, `${ROLLS[x]}%`])].map(([v, n]) => `<button class="n6-sb ${audOn(v) ? "on" : ""}" role="radio" aria-checked="${audOn(v)}" data-act="n3Aud" data-v="${v}">${esc(n)}${audOn(v) ? icon("check", 14) : ""}</button>`).join("")}</div>`;
    const adds = (why) => { const es = V1.EXTRA.filter((e) => e.why === why && e.when(t)); return es.length ? `<p class="n6-adds">${icon("plus", 12)}Adds ${esc(es.map((e) => e.name).join(" and "))} to the plan</p>` : ""; };
    return `<p class="n6-ask">Who is this launch for?</p>`
      + field("Rollout", roll + (a.aud && t.aud === "rollout" ? `<p class="n6-adds quiet">The rest get it later; the plan stays the same.</p>` : ""))
      + field("Plans", group("Plans", Object.entries(V1.PLANS).map(([p, n]) => chip(a.plans && t.plans.includes(p), "box", "n3Pick", "plans", p, n)).join("")))
      + field("Platforms", group("Platforms", chip(a.plat && t.plat.includes("web"), "box", "n3Pick", "plat", "web", "Web") + chip(a.plat && t.plat.includes("mobile"), "box", "n3Pick", "plat", "mobile", "Mobile app")))
      + field("Regions", group("Regions", chip(a.region && t.regions.includes("Global"), "box", "n3Reg", "region", "all", "Everywhere") + V1.REGIONS.filter((g) => g !== "Global").map((g) => chip(a.region && t.regions.includes(g), "box", "n3Pick", "regions", g, g)).join("")));
  }
  function schedule(r, l) {
    const mode = r.n6when, d = dOf(r), sz = chosenSize(r), z = sz ? V1.req.sizeOf(sz) : null, sp = specOf(r);
    const modes = `<div class="n6-modes" role="radiogroup" aria-label="When do you want to launch?">${MODES.map(([v, n, ic]) => `<button class="n6-mode ${mode === v ? "on" : ""}" role="radio" aria-checked="${mode === v}" data-act="n6When" data-v="${v}">${icon(ic, 16)}<span>${n}</span></button>`).join("")}</div>`;
    let body = "";
    if (mode === "exact") {
      const month = parseISO(r.month), have = d ? daysFrom(TODAY, d) : null;
      body = `<div class="n6-cal"><div class="n6-calh"><b>${MON_LONG[month.getMonth()]} ${month.getFullYear()}</b><span class="grow"></span><button class="btn sm ghost icon" data-act="v1ReqMonth" data-by="-1" aria-label="Previous month">${icon("chevL", 16)}</button><button class="btn sm ghost icon" data-act="v1ReqMonth" data-by="1" aria-label="Next month">${icon("chevR", 16)}</button></div>${markRecs(V1.monthGrid(month, { pick: true, selected: d ? r.date : null, exclude: "__req" }), r, l)}
        <div class="n6-calf"><div><span>Selected launch date</span><b>${d ? `${icon("calendar", 16)}${fmtLong(d)}` : `<i>Pick a day above</i>`}</b></div><div><span>Available lead time</span><b class="tnum ${d && z && have < z.first ? "short" : ""}">${d ? plural(have, "day") : "–"}${z ? ` <small>recommended ${z.first}</small>` : ""}</b></div></div></div>
        <div class="n6-two">${field("Launch time", dd("n6Time", "Launch time", TIMES.map((t) => ({ v: t, n: V1.clock(t) })), r.time6 ? r.time : "", "Pick a time"))}${field("Timezone", dd("n6Tz", "Timezone", TZ.map(([v, n]) => { const [a, b] = n.split(" ("); return { v, n: a, sub: b ? b.replace(")", "") : "" }; }), r.tz6 ? r.tz : "", "Pick a timezone"))}</div>`;
    } else if (mode === "approx") {
      const months = [1, 2, 3, 4, 5, 6].map((i) => new Date(TODAY.getFullYear(), TODAY.getMonth() + i, 1));
      body = field("Which month", `<div class="n3-chips" role="radiogroup" aria-label="Month">${months.map((m) => chip(r.rough === toISO(m), "radio", "n6Rough", "rough", toISO(m), `${MON[m.getMonth()]} ${m.getFullYear()}`)).join("")}</div>`, { note: "Tasks are dated once you pick the day" });
    } else if (mode === "later") {
      body = `<div class="n6-later">${icon("calendar", 24)}<b>Schedule later</b><span>Teams can start on the plan now. Task deadlines are set when you confirm a launch date.</span></div>`;
    }
    const intAsk = mode ? field("Internal release", `<div class="n3-chips" role="radiogroup" aria-label="Is it out internally?">${chip(r.int6 === "out", "radio", "n6IntOut", "int", "out", "Already out internally")}${chip(r.int6 === "before", "radio", "n6IntOut", "int", "before", "Not yet")}</div>
        ${r.int6 === "before" ? `<div class="n6-intw">${dd("n6Int", "Internal release", INT.map(([v, n]) => ({ v, n, sub: d ? fmtDM(addDays(d, -v)) : "" })), r.int6Set ? sp.intDays : "", "When does the team get it?")}</div>` : ""}
        ${r.int6 === "out" ? `<p class="n6-adds quiet">${INTERNAL.length} internal tasks (UAT and internal beta) are marked done.</p>` : ""}`, { note: "Does the team already have it?" }) : "";
    return `<p class="n6-ask">When do you want to launch?</p>${modes}${body}${intAsk}`;
  }
  function section(i, r, l) {
    const [key, title] = SECS[i], ok = doneOf(r)[i], open = !(r.n6shut || {})[i] && (!ok || r.n6at === i);
    const miss = missingOf(r, i), sum = !ok ? (miss.length === need(r)[i].length ? "Not started" : `Still needed: ${miss.join(", ")}`) : i === 0 ? `${esc(r.name.trim())} · ${SIZE[chosenSize(r)].name} (${plural(V1.req.sizeOf(chosenSize(r)).n, "task")}) · ${esc(r.owner)}` : i === 1 ? esc(whoSum(r)) : esc(whenSum(r));
    const n = `<span class="n6-n ${ok ? "ok" : ""}" aria-hidden="true">${ok ? icon("check", 12) : `<span class="tnum">${i + 1}</span>`}</span>`;
    if (!open) return `<section class="n6-s shut" id="n6-s${i}"><button class="n6-sh" data-act="n6Open" data-s="${i}" aria-expanded="false">${n}<span class="grow"><b>${title}</b><span class="n6-sum ellipsis">${sum}</span></span>${icon("chevD", 16)}</button></section>`;
    const body = key === "details" ? details(r) : key === "aud" ? audience(r) : schedule(r, l);
    const nextI = doneOf(r).findIndex((x, j) => !x && j !== i);
    const foot = ok ? `<div class="n6-sf"><button class="btn sm" data-act="n6Open" data-s="${nextI >= 0 ? nextI : -1}">${nextI >= 0 ? `Next: ${SECS[nextI][1]}` : "Done"}</button></div>` : "";
    return `<section class="n6-s ${ok ? "ok" : ""}" id="n6-s${i}"><button class="n6-sh" data-act="n6Shut" data-s="${i}" aria-expanded="true">${n}<span class="grow"><b>${title}</b></span>${ok ? `<span class="n6-st">Completed</span>` : ""}${icon("chevD", 16)}</button><div class="n6-sb2">${body}${foot}</div></section>`;
  }

  /* ── The right: a planning companion (19 Dec) ──
     Three layers, steadiest first. The plan: what you are signing up for, always on top. Now: what Spotlight sees for
     the section you are working in, so it helps with the decision in front of you. Still open: risks from another
     section, so nothing unresolved goes out of sight. Fixes move the date; tasks are never dropped for you. */
  const WHY = { "Staged rollout": "A rollout below 100%", Mobile: "Mobile app", "Paid plans only": "Paid plans only (no Free)", Regional: "Chosen regions, not Everywhere" };
  const DOW_L = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const R = (k) => (V1.dayRule ? V1.dayRule(k) : { on: true, days: 3 });
  const regionHit = (t, f) => t.regions.includes("Global") || !f.where || f.where === "Everywhere" || t.regions.some((g) => String(f.where).includes(g));
  const sameAud = (l) => (x) => (V1.audClash ? V1.audClash(x, l) : true);
  const planOn = (r, l) => { const picks = picksOf(r, l); return V1.allItems(l).filter((k) => picks.has(k.id)); };
  const teamsOf = (r, l) => memo(`n6t:${GEN}`, () => [...new Set(planOn(r, l).map((k) => k.owner))]);

  // What other launches already have due, by week and team. Commitments, not capacity: a count of their tasks.
  const commits = () => memo(`n6c:${GEN}`, () => {
    const by = {};
    LAUNCHES.filter((x) => !x.example && launchDate(x)).forEach((x) => {
      const set = S.pick[x.id];
      kitFor(x).forEach((k) => {
        if (!k.due || (set && !set.has(k.id)) || (!set && k.optional) || k.status === "approved" || S.linear[`${x.id}:${k.id}`] === "Done") return;
        const w = toISO(mondayOf(k.due)), t = ((by[w] ||= {})[k.owner] ||= { n: 0, ls: new Set() });
        t.n++; t.ls.add(x.name);
      });
    });
    return by;
  });
  const weekLoad = (d, teams) => { const w = commits()[toISO(mondayOf(d))] || {}; return teams.map((t) => [t, w[t]]).filter(([, v]) => v && v.n).sort((a, b) => b[1].n - a[1].n); };

  // Is this a good launch day for this plan? Full prep, an allowed weekday, no festival or holiday, nobody else
  // reaching the same people that day. The reasons are the ones shown to the PM.
  function judge(day, r, l, sz) {
    const z = V1.req.sizeOf(sz), dow = day.getDay(), miss = [], load = weekLoad(day, teamsOf(r, l)).reduce((s, [, v]) => s + v.n, 0);
    const prep = daysFrom(TODAY, day) >= z.first;
    if (!prep && R("leadTime").on) miss.push(`${daysFrom(TODAY, day)} of ${z.first} days prep`);
    const wd = R("weekdays").on ? R("weekdays").days : [1, 2, 3, 4, 5], weekend = dow % 6 === 0;
    if (weekend && R("weekend").on) miss.push("a weekend");
    else if (!wd.includes(dow)) miss.push(`a ${DOW_L[dow]}`);
    const fw = R("festival").on ? Math.min(R("festival").days, 3) : -1;
    const fest = [...(fw >= 0 ? FESTIVALS.filter((f) => Math.abs(daysFrom(day, parseISO(f.date))) <= fw) : []), ...(V1.eventsNear ? V1.eventsNear(day, R("events").on ? Math.min(R("events").days, 3) : 0) : [])].filter((f) => regionHit(r.t, f));
    const quiet = fest.find((f) => f.type === "quiet");
    if (quiet) miss.push(`${quiet.name}, a quiet day`); else if (fest.length) miss.push(`${fest[0].name} nearby`);
    const same = V1.onDay(day, "__req").filter(sameAud(l));
    if (same.length && R("oneADay").on) miss.push(`${same[0].name} reaches the same people`);
    else { const wk = LAUNCHES.filter((x) => !x.example && launchDate(x) && !sameDay(launchDate(x), day) && toISO(mondayOf(launchDate(x))) === toISO(mondayOf(day))).filter(sameAud(l)); if (wk.length) miss.push(`${wk[0].name} the same week`); }
    // The reasons lead with what tells days apart (the weekday, how busy your teams are), then what they share.
    const why = [wd.includes(dow) ? `A ${DOW_L[dow]}` : "", load ? `${plural(load, "other task")} due for your teams that week` : "A clear week for your teams", `Full ${z.first} days to prepare`, "No launch for the same people that week", fest.length ? "" : "No holiday nearby"].filter(Boolean);
    return { iso: toISO(day), d: day, ok: !miss.length && !quiet, miss, why, load, quiet: !!quiet, fest, same };
  }
  // The best days: good ones, the lightest week for your teams first, then the earliest. None in eight weeks: the
  // closest calls, each saying what it misses.
  const recsOf = (r, l) => memo(`n6r:${GEN}`, () => {
    const sz = chosenSize(r); if (!sz) return [];
    const z = V1.req.sizeOf(sz), start = Math.max(3, z.first), out = [];
    for (let i = start; i <= start + 56; i++) out.push(judge(addDays(TODAY, i), r, l, sz));
    const ok = out.filter((x) => x.ok).sort((a, b) => a.load - b.load || a.d - b.d);
    return ok.length ? ok.slice(0, 3) : out.filter((x) => !x.quiet).sort((a, b) => a.miss.length - b.miss.length || a.d - b.d).slice(0, 3);
  });
  // The fix for a risky day: the nearest good day after it (or before, if that is closer and still has full prep).
  function nearestGood(d, r, l) {
    const sz = chosenSize(r); if (!sz) return null;
    for (let i = 1; i <= 60; i++) for (const s of [1, -1]) { const day = addDays(d, s * i); if (daysFrom(TODAY, day) < 3) continue; const j = judge(day, r, l, sz); if (j.ok) return j; }
    return null;
  }

  // Every unresolved risk, worst first. Each knows its section, so it shows under Now there and under Still open
  // elsewhere.
  function risks(r, l) {
    const out = [], sz = chosenSize(r), d = dOf(r);
    if (d && sz) {
      const z = V1.req.sizeOf(sz), have = daysFrom(TODAY, d), late = lateOf(r, l).filter((k) => picksOf(r, l).has(k.id));
      const fix = () => { const rec = recsOf(r, l).filter((x) => x.ok); return rec.length ? rec.slice().sort((a, b) => a.d - b.d)[0] : null; };
      if (late.length && R("leadTime").on) { const g = fix(); out.push({ s: 2, rank: 1, tone: "bad", t: `${plural(late.length, "task")} would start overdue`, b: `${SIZE[sz].name} recommends ${z.first} days to prepare; ${fmtDM(d)} leaves ${have}. They stay in the plan.`, list: late, fix: g }); }
      const j = judge(d, r, l, sz);
      if (j.same.length && R("oneADay").on) out.push({ s: 2, rank: 2, tone: "bad", t: `${j.same[0].name} reaches the same people that day`, b: "One of them should go first.", fix: nearestGood(d, r, l) });
      if (j.quiet) out.push({ s: 2, rank: 2, tone: "bad", t: "A quiet day", b: `${j.fest.find((f) => f.type === "quiet").name}: nothing launches on these days.`, fix: nearestGood(d, r, l) });
      else if (j.fest.length) { const f = j.fest[0], fd = daysFrom(d, parseISO(f.date)); out.push({ s: 2, rank: 3, tone: "warn", t: `${fd ? "Close to" : "On"} ${f.name}`, b: `${fmtDay(parseISO(f.date))}. Festival weeks are busy for messages.`, fix: nearestGood(d, r, l) }); }
      if (d.getDay() % 6 === 0 && R("weekend").on) out.push({ s: 2, rank: 3, tone: "warn", t: "A weekend launch", b: "Fewer people are around to notice it.", fix: nearestGood(d, r, l) });
      const wk = LAUNCHES.filter((x) => !x.example && launchDate(x) && x.id !== "__req" && !sameDay(launchDate(x), d) && toISO(mondayOf(launchDate(x))) === toISO(mondayOf(d))).filter(sameAud(l));
      if (wk.length) out.push({ s: 2, rank: 4, tone: "warn", t: `${wk[0].name} reaches the same people that week`, b: `${fmtDay(launchDate(wk[0]))}. Two announcements to one audience in a week.` });
    }
    if (r.n6when === "approx" && r.rough && sz) {
      const m = parseISO(r.rough), z = V1.req.sizeOf(sz), by = addDays(m, -z.first);
      if (daysFrom(TODAY, by) < 0) { const first = addDays(TODAY, z.first); out.push({ s: 2, rank: 1, tone: "bad", t: `Early ${MON_LONG[m.getMonth()]} no longer has full prep`, b: `The first day with ${z.first} days to prepare is ${fmtDay(first)}.` }); }
    }
    // One fix per day: when two risks point at the same better day, only the first carries the button.
    const seen = new Set(); return out.sort((a, b) => a.rank - b.rank).map((x) => { if (x.fix && seen.has(x.fix.iso)) return { ...x, fix: null }; if (x.fix) seen.add(x.fix.iso); return x; });
  }
  const fixBtn = (g) => (g ? `<button class="n6-fx" data-act="n6UseDay" data-iso="${g.iso}">Move to ${fmtDay(g.d)}</button>` : "");
  const riskRow = (x, full) => `<li class="n6-r ${x.tone}"><span class="n6-rk" aria-hidden="true">${icon("alert", 14)}</span><span class="grow"><b>${esc(x.t)}</b>${full ? `<span>${esc(x.b)}</span>` : ""}
      ${full && x.list ? `<span class="n6-rl">${esc(x.list.slice(0, 3).map((k) => `${k.name} (${k.owner})`).join(", "))}${x.list.length > 3 ? ` and ${x.list.length - 3} more` : ""}</span>` : ""}
      ${full ? fixBtn(x.fix) : ""}</span>${full ? "" : `<button class="n6-go" data-act="n6Open" data-s="${x.s}" aria-label="Go to ${SECS[x.s][1]}">${icon("chevR", 14)}</button>`}</li>`;

  /* The plan: what you are signing up for */
  function head(r, l) {
    const sz = chosenSize(r);
    if (!sz) return `<div class="n6-hd"><p class="n6-hk">The plan</p><p class="n6-hn quiet">Pick a launch size to see the plan.</p></div>`;
    const on = planOn(r, l), teams = new Set(on.map((k) => k.owner)).size, z = V1.req.sizeOf(sz), d = dOf(r), sp = specOf(r);
    let line = `Work starts ${z.first} days before launch`;
    if (d) line = `Starts ${fmtDM(addDays(d, -z.first))}${r.int6 === "before" && r.int6Set ? ` · Team gets it ${fmtDM(addDays(d, -sp.intDays))}` : ""} · Launch ${fmtDM(d)}`;
    else if (r.n6when === "approx" && r.rough) line = `Around ${MON_LONG[parseISO(r.rough).getMonth()]} · work starts about ${fmtDM(addDays(parseISO(r.rough), -z.first))}`;
    else if (r.n6when === "later") line = "No date yet · tasks get dates when you pick one";
    return `<div class="n6-hd"><p class="n6-hk">The plan · ${esc(SIZE[sz].name)}</p><p class="n6-hn"><b class="tnum">${on.length}</b> tasks · <b class="tnum">${teams}</b> teams</p><p class="n6-hl tnum">${esc(line)}</p></div>`;
  }

  /* Now: Launch details */
  const SZS = ["big", "feature", "improvement"];
  const itemsAt = (l, lv) => V1.allItems({ ...l, level: lv, date: null });
  function nowDetails(r, l) {
    const sz = chosenSize(r);
    if (!sz) {
      const big = itemsAt(l, "big"), feat = new Set(itemsAt(l, "feature").map((k) => k.id)), only = big.filter((k) => !feat.has(k.id) && !k.optional);
      return `<p class="n6-q">What each size commits the team to</p>
        <table class="n6-cmp"><thead><tr><th>Size</th><th>Tasks</th><th>Teams</th><th>Prep</th></tr></thead><tbody>${SZS.map((k) => { const z = V1.req.sizeOf(k); return `<tr><td>${SIZE[k].name}</td><td class="tnum">${z.n}</td><td class="tnum">${z.teams}</td><td class="tnum">${z.first}d</td></tr>`; }).join("")}</tbody></table>
        ${only.length ? `<p class="n6-p">Only a Big launch adds ${esc(only.slice(0, 3).map((k) => k.name).join(", "))}${only.length > 3 ? ` and ${only.length - 3} more` : ""}.</p>` : ""}`;
    }
    const mine = itemsAt(l, sz).filter((k) => !k.optional), ids = new Set(mine.map((k) => k.id)), zs = V1.req.sizeOf(sz);
    const vs = SZS.filter((k) => k !== sz && Math.abs(SZS.indexOf(k) - SZS.indexOf(sz)) === 1).map((k) => {
      const th = itemsAt(l, k).filter((x) => !x.optional), tids = new Set(th.map((x) => x.id)), z = V1.req.sizeOf(k);
      const add = th.filter((x) => !ids.has(x.id)), drop = mine.filter((x) => !tids.has(x.id)), dn = th.length - mine.length, dd = z.first - zs.first;
      const names = (xs) => esc(xs.slice(0, 2).map((x) => x.name).join(", ")) + (xs.length > 2 ? ` +${xs.length - 2}` : "");
      return `<li><b>${SIZE[k].name}</b><span class="tnum">${dn > 0 ? "+" : "−"}${Math.abs(dn)} tasks · ${dd > 0 ? "+" : "−"}${Math.abs(dd)} days${add.length ? ` · adds ${names(add)}` : ""}${drop.length ? ` · drops ${names(drop)}` : ""}</span></li>`;
    }).join("");
    return `<p class="n6-q">Against the size next to it</p><ul class="n6-vs">${vs}</ul>${teamsBlock(r, l)}`;
  }
  function teamsBlock(r, l) {
    const all = V1.allItems(l), picks = picksOf(r, l), d = dOf(r), teams = [...new Set(all.filter((k) => !k.optional || picks.has(k.id)).map((k) => k.owner))];
    const rows = teams.map((t) => ({ t, ks: all.filter((k) => k.owner === t), on: all.filter((k) => k.owner === t && picks.has(k.id)).length })).sort((a, b) => b.on - a.on);
    return `<p class="n6-q">Teams involved</p><ul class="n6-tm">${rows.map(({ t, ks, on }) => { const open = r.n6tm === t;
      return `<li class="${open ? "open" : ""}"><button class="n6-tmt" data-act="n6Team" data-t="${esc(t)}" aria-expanded="${open}"><span class="grow ellipsis">${esc(t)}</span><span class="tnum">${on} ${on === 1 ? "task" : "tasks"}</span>${icon("chevD", 14)}</button>
        ${open ? `<ul class="n6-ks">${ks.map((k) => { const y = picks.has(k.id), late = y && d && !V1.feasible(k);
          return `<li class="${y ? "" : "off"}"><label><input type="checkbox" data-in="n6Pick" data-i="${k.id}" ${y ? "checked" : ""}>${box(y)}<span class="grow"><b>${esc(k.name)}</b>${k.optional ? "<span>Optional</span>" : k.why ? `<span>For ${esc(WHY[k.why] || k.why)}</span>` : ""}</span>${d ? `<i class="tnum ${late ? "late" : ""}">${late ? "Overdue at start" : fmtDM(k.due)}</i>` : ""}</label></li>`; }).join("")}</ul>` : ""}</li>`; }).join("")}</ul>`;
  }

  /* Now: Audience & rollout */
  function nowAudience(r, l) {
    const t = r.t, a = ans(r), groups = {};
    V1.EXTRA.forEach((e) => (groups[e.why] ||= []).push(e));
    const rows = Object.entries(groups).map(([why, es]) => { const on = a.aud || a.plans || a.plat || a.region ? es[0].when(t) : false;
      return `<li class="${on ? "on" : ""}"><span class="n6-xk">${on ? icon("check", 14) : icon("plus", 14)}</span><span class="grow"><b>${esc(WHY[why] || why)}</b><span>${on ? "Adds" : "Would add"} ${esc(es.map((e) => `${e.name} (${e.owner})`).join(", "))}</span></span></li>`; }).join("");
    let ov = "";
    if (a.aud && a.plans) {
      const d = dOf(r), from = d ? addDays(d, -14) : TODAY, to = d ? addDays(d, 14) : addDays(TODAY, 56);
      const near = LAUNCHES.filter((x) => !x.example && launchDate(x) && launchDate(x) >= from && launchDate(x) <= to).filter(sameAud(l)).sort((x, y) => launchDate(x) - launchDate(y));
      ov = `<p class="n6-q">Same people, nearby</p>${near.length ? `<ul class="n6-ov">${near.slice(0, 3).map((x) => `<li><span class="grow ellipsis">${x.icon} ${esc(x.name)}</span><span class="tnum">${fmtDM(launchDate(x))}</span></li>`).join("")}</ul><p class="n6-p">${d ? "Within two weeks of your day." : "In the next eight weeks. Keep a few days between announcements to one audience."}</p>` : `<p class="n6-p">No other launch reaches these people ${d ? "within two weeks of your day" : "in the next eight weeks"}.</p>`}`;
    }
    return `<p class="n6-q">Tasks your audience adds</p><ul class="n6-xs">${rows}</ul>${a.aud && t.aud === "rollout" ? `<p class="n6-p">A ${ROLLS[t.rollout]}% rollout keeps the same plan; the rest get it later.</p>` : ""}${ov}`;
  }

  /* Now: Launch schedule */
  function nowSchedule(r, l, rs) {
    const sz = chosenSize(r), mode = r.n6when, d = dOf(r);
    if (!sz) return `<p class="n6-p">Pick a launch size first: it decides how much time the teams need, and so which days work.</p>`;
    const z = V1.req.sizeOf(sz);
    const recBlock = (title) => { const rec = recsOf(r, l); if (!rec.length) return "";
      return `<p class="n6-q">${title}</p><ul class="n6-rec">${rec.map((x) => `<li class="${d && x.iso === r.date ? "on" : ""}"><span class="grow"><b class="tnum">${fmtDay(x.d)}</b><span>${esc(x.ok ? x.why.slice(0, 3).join(" · ") : `Misses: ${x.miss.join(", ")}`)}</span></span>${d && x.iso === r.date ? `<span class="n6-cur">${icon("check", 14)}Chosen</span>` : `<button class="n6-fx" data-act="n6UseDay" data-iso="${x.iso}">Use this date</button>`}</li>`).join("")}</ul>`; };
    if (!mode) return `<p class="n6-p">The earliest day with the full ${z.first} days to prepare is <b>${fmtDay(addDays(TODAY, z.first))}</b>. Pick Exact date to see the best days and why.</p>`;
    if (mode === "later") return `<p class="n6-p">Teams can start on the plan now. Tasks get their deadlines when you pick the day.</p>`;
    if (mode === "approx") {
      if (!r.rough) return `<p class="n6-p">Pick a month. The earliest with full prep starts ${fmtDay(addDays(TODAY, z.first))}.</p>`;
      const m = parseISO(r.rough), by = addDays(m, -z.first), left = daysFrom(TODAY, by);
      if (left < 0) return `<ul class="n6-rs">${rs.map((x) => riskRow(x, true)).join("")}</ul>`;
      return left <= 42 ? `<p class="n6-q">Decide by</p><p class="n6-p"><b>${fmtDay(by)}</b>, in ${plural(left, "day")}: pick the day by then to launch any time in ${MON_LONG[m.getMonth()]} with the full ${z.first} days to prepare.</p>` : `<p class="n6-p">Plenty of time: work for ${MON_LONG[m.getMonth()]} starts around ${fmtDM(by)}.</p>`;
    }
    if (!d) return recBlock("Recommended dates") + `<p class="n6-p">Marked on the calendar with a dot. Point at one to see why.</p>`;
    const j = judge(d, r, l, sz), have = daysFrom(TODAY, d), teams = [...new Set(planOn(r, l).map((k) => k.owner))], load = weekLoad(d, teams);
    const verdict = j.ok ? `<p class="n6-ok">${icon("check", 14)}<span><b>A good day.</b> ${esc(j.why.slice(0, 3).join(" · "))}</span></p>` : "";
    const prep = `<div class="n6-prep"><span>Time to prepare</span><b class="tnum ${have < z.first ? "short" : ""}">${have} days <span>· ${z.first} recommended</span></b></div><div class="n6-pb" aria-hidden="true"><i style="width:${Math.min(100, (have / z.first) * 100)}%"></i></div>`;
    const lw = load.length ? `<p class="n6-q">Your teams that week</p><ul class="n6-ld">${load.slice(0, 4).map(([t, v]) => `<li><b>${esc(t)}</b><span>${plural(v.n, "task")} due for ${esc([...v.ls].join(", "))}</span></li>`).join("")}</ul>` : `<p class="n6-q">Your teams that week</p><p class="n6-p">No other launch has work due for these teams that week.</p>`;
    return verdict + prep + (rs.length ? `<ul class="n6-rs">${rs.map((x) => riskRow(x, true)).join("")}</ul>` : "") + lw + (j.ok ? "" : recBlock("Better days nearby"));
  }

  function intel(r, l) {
    const dn = doneOf(r), now = r.n6now != null && r.n6now >= 0 ? r.n6now : Math.max(0, dn.findIndex((x) => !x)), rs = risks(r, l);
    const mineR = rs.filter((x) => x.s === now), other = rs.filter((x) => x.s !== now).slice(0, 3);
    const body = now === 0 ? nowDetails(r, l) : now === 1 ? nowAudience(r, l) : nowSchedule(r, l, mineR);
    return `${head(r, l)}<div class="n6-now"><p class="n6-nk">Now · ${SECS[now][1]}</p>${body}</div>${other.length ? `<div class="n6-open"><p class="n6-nk">Still open</p><ul class="n6-rs">${other.map((x) => riskRow(x, false)).join("")}</ul></div>` : ""}`;
  }
  // The calendar marks the recommended days: a dot under the date, and why when you point at it.
  function markRecs(html, r, l) {
    recsOf(r, l).filter((x) => x.ok).forEach((x) => { html = html.replace(new RegExp(`(<button class="mg-day[^"]*") (data-act="v1PickDay" data-iso="${x.iso}"[^>]*>)`), `$1 data-rec="1" $2<span class="n6-rtip" role="tooltip"><b>Recommended</b>${esc(x.why.slice(0, 3).join(" · "))}</span>`); });
    return html;
  }
  ACT.n6UseDay = (el) => { const r = S.req, iso = el.dataset.iso; r.month = iso.slice(0, 8) + "01"; r.n6when = "exact"; r.nodate = false; r.rough = null; r.picks = null; r.n6now = 2; r.n6at = 2; return ACT.v1PickDay(el); };
  ACT.n6Team = (el) => { S.req.n6tm = S.req.n6tm === el.dataset.t ? null : el.dataset.t; };

  /* Setup progress lives at the foot of the sidebar while New launch is open (a slim bar above the actions on a phone). */
  const progress = (r, cls) => { const dn = doneOf(r), n = dn.filter(Boolean).length;
    return `<div class="${cls}" aria-label="Launch setup"><div class="n6-sbh"><b>Launch setup</b><span class="tnum">${n} of 3</span></div><div class="n6-sbb" role="progressbar" aria-valuemin="0" aria-valuemax="3" aria-valuenow="${n}"><i style="width:${(n / 3) * 100}%"></i></div>
      <ul>${SECS.map(([, t], i) => `<li class="${dn[i] ? "ok" : ""}"><button data-act="n6Open" data-s="${i}"><span class="n6-sbk" aria-hidden="true">${dn[i] ? icon("check", 10) : ""}</span><span class="grow">${t}</span></button></li>`).join("")}</ul></div>`; };
  AFTER.push((route) => {
    document.querySelectorAll(".n6-sbc").forEach((e) => e.remove());
    if (!route || route.name !== "new" || !isV1() || !STACK()) return;
    const foot = document.querySelector(".sb3-foot, .sb-foot"); if (foot) foot.insertAdjacentHTML("afterbegin", progress(S.req, "n6-sbc"));
  });

  function page(r, l) {
    const dn = doneOf(r), all3 = dn.every(Boolean), picks = picksOf(r, l), on = V1.allItems(l).filter((k) => picks.has(k.id));
    const fs = all3 ? `Creates ${plural(on.length, "task")} for ${plural(new Set(on.map((k) => k.owner)).size, "team")}` : "Complete all sections to create a launch";
    return `<div class="page v1p rqp nlp n6p">
      <div class="nl-top n6-top"><div class="nl-tt"><span class="nl-ic">${icon("plus", 16)}</span><span class="grow"><b class="ellipsis">New launch</b></span><button class="btn sm ghost" data-act="v1NlCancel">Cancel</button></div></div>
      <div class="n6-wrap flow"><div class="n6-main">${S.n6draft ? `<div class="n6-dr">${icon("file", 16)}<span class="grow">You have a draft from earlier: <b>${esc(S.n6draft.req.name.trim() || "Untitled launch")}</b></span><button class="btn sm ghost" data-act="n6Toss">Discard</button><button class="btn sm" data-act="n6Resume">Continue it</button></div>` : ""}${[0, 1, 2].map((i) => section(i, r, l)).join("")}</div>
        <aside class="n6-side pan n6-ai2" aria-label="Planning">${intel(r, l)}</aside></div>
      ${progress(r, "n6-mbar")}
      <div class="n6-foot"><span class="n6-fs">${fs}</span><span class="grow"></span><button class="btn" data-act="n6Draft">Save draft</button><button class="btn primary" data-act="v1ReqCreate" ${all3 ? "" : 'disabled aria-disabled="true"'}>Create launch</button></div>
    </div>`;
  }

  const started = (r) => !!(r && ((r.name && r.name.trim()) || r.manual || r.owner || r.n6when || Object.values(r.ans || {}).some(Boolean)));
  AFTER.push((route) => { if (!route || route.name !== "new") S.n6in = false; });
  ACT.n6Resume = () => { const d = S.n6draft; if (!d) return; S.req = d.req; if (d.copy) S.copy.__req = d.copy; S.n6draft = null; };
  ACT.n6Toss = () => { const n = S.n6draft && S.n6draft.req.name.trim(); S.n6draft = null; store.set("nlDraft", null); toast(`${n || "The draft"} discarded`); };
  const prev = SCREENS.new;
  SCREENS.new = (route) => {
    if (!isV1() || !STACK()) return prev(route);
    if (V1.prefill) { const p = V1.prefill; Object.assign(S.req, p, { picked: !!p.date, month: p.date ? p.date.slice(0, 8) + "01" : S.req.month }); if (p.date) { S.req.n6when = "exact"; S.req.nodate = false; } V1.prefill = null; }
    // New launch opens empty, every time. Anything from before (a draft kept on this device, or one left open) waits
    // in one line at the top, to continue or discard: nothing is filled in unless you ask for it.
    if (!S.n6in) { S.n6in = true; if (started(S.req)) { S.n6draft = { req: S.req, copy: S.copy.__req }; S.req = V1.reqFresh(); delete S.copy.__req; delete S.pick.__req; } }
    const r = S.req; if (r.n6at == null) r.n6at = -1;
    if (r.picks) S.pick.__req = new Set(r.picks); else delete S.pick.__req;
    return page(r, draft());
  };

  /* ── Actions ── */
  const at = (i) => { if (STACK() && S.req) { S.req.n6at = i; S.req.n6now = i; } };
  const scrollTo = (i) => setTimeout(() => { const s = document.getElementById(`n6-s${i}`); if (s) s.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, 0);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && typeof S.menu === "string" && S.menu.startsWith("n6:")) { S.menu = null; render(); } });
  ACT.n6DdPick = (el) => { const fn = IN[el.dataset.in]; if (fn) fn({ value: el.dataset.v, dataset: el.dataset }); };
  // The open list starts at the pick (a launch time sits mid-list)
  AFTER.push(() => { if (typeof S.menu === "string" && S.menu.startsWith("n6:")) { const ul = document.querySelector(".n6-ddl"), on = ul && ul.querySelector(".on"); if (on) ul.scrollTop = on.offsetTop - ul.clientHeight / 2 + on.offsetHeight / 2; } });
  ACT.n6Open = (el) => { const i = Number(el.dataset.s); S.req.n6at = i; if (i >= 0) S.req.n6now = i; if (i >= 0) { S.req.n6shut = { ...(S.req.n6shut || {}), [i]: false }; scrollTo(i); } };
  // Any section folds from its title, done or not; open it again from the same place.
  ACT.n6Shut = (el) => { const i = Number(el.dataset.s), r = S.req; r.n6shut = { ...(r.n6shut || {}), [i]: true }; if (r.n6at === i) r.n6at = -1; };
  ACT.n6When = (el) => { const r = S.req, v = el.dataset.v; r.n6when = v; r.n6at = 2; r.n6now = 2; r.picks = null;
    // Exact date opens the calendar on the month of the first recommended day, so its dots are in view.
    if (v === "exact") { r.nodate = false; r.rough = null; if (!r.picked) { const rec = recsOf(r, draft()); if (rec[0]) r.month = rec.slice().sort((a, b) => a.d - b.d)[0].iso.slice(0, 8) + "01"; } } else { r.nodate = true; r.picked = false; if (v === "later") r.rough = null; } };
  ACT.n6Rough = (el) => { S.req.rough = el.dataset.v; at(2); };
  ACT.n6IntOut = (el) => { S.req.int6 = el.dataset.v; at(2); };
  IN.n6Int = (el) => { const sp = specOf(S.req); sp.intAuto = false; sp.intDays = Number(el.value); S.req.int6Set = true; at(2); return true; };
  IN.n6Time = (el) => { S.req.time = el.value; S.req.time6 = true; at(2); return true; };
  IN.n6Tz = (el) => { S.req.tz = el.value; S.req.tz6 = true; at(2); return true; };
  IN.n6Owner = (el) => { S.req.owner = el.value; at(0); return true; };
  IN.n6Pick = (el) => { const r = S.req, set = picksOf(r, draft()); el.checked ? set.add(el.dataset.i) : set.delete(el.dataset.i); r.picks = [...set]; return true; };
  ACT.n6Draft = () => { if (!S.req.name.trim()) { toast("Give it a name to keep it as a draft"); return false; } toast(`${S.req.name.trim()} is kept as a draft on this device`); go("#/launches"); return false; };
  // Working in a section keeps it open; finishing one doesn't fold it under your cursor.
  [["IN", "v1ReqName", 0], ["IN", "v1Copy", 0], ["ACT", "v1ReqLevel", 0], ["ACT", "v1EmoOpen", 0], ["ACT", "n3Aud", 1], ["ACT", "n3Pick", 1], ["ACT", "n3Reg", 1], ["ACT", "v1PickDay", 2], ["ACT", "v1ReqMonth", 2]].forEach(([o, k, i]) => {
    const T = o === "IN" ? IN : ACT, f = T[k]; if (!f) return;
    T[k] = (el, e) => { if (STACK() && /^#\/new/.test(location.hash) && (k !== "v1Copy" || (el.dataset && el.dataset.l === "__req"))) at(i); return f(el, e); };
  });

  // Create: only when all three sections are done. The plan is what the right card shows; the schedule decides the day.
  const create0 = ACT.v1ReqCreate;
  ACT.v1ReqCreate = (el, e) => {
    if (!STACK() || !/^#\/new/.test(location.hash)) return create0(el, e);
    const r = S.req, l = draft();
    if (!doneOf(r).every(Boolean)) { const m = [0, 1, 2].flatMap((i) => missingOf(r, i)); toast(`Still to add: ${m.join(", ")}`); return false; }
    r.picks = [...picksOf(r, l)];
    if (r.n6when !== "exact") { r.nodate = true; r.picked = false; }
    const rough = r.n6when === "approx" ? r.rough : null, intOut = r.int6 === "out", n = LAUNCHES.length;
    const out = create0(el, e);
    if (LAUNCHES.length > n) {
      const nl = LAUNCHES[LAUNCHES.length - 1];
      if (rough) nl.rough = rough;
      if (intOut) {
        nl.intOut = true; nl.intDays = null; if (nl.spec) nl.spec.intDays = null;
        const set = S.pick[nl.id] || new Set(), done = INTERNAL.filter((id) => set.has(id));
        done.forEach((id) => { const key = `${nl.id}:${id}`; S.linear[key] = "Done"; (S.tpOk ||= {})[key] = 1; });
        if (done.length) HOOKS.log(nl.id, "plan", "Already out internally", `${plural(done.length, "internal task")} marked done`);
      }
    }
    return out;
  };
})();
