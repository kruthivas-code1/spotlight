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
      + field("Plans", group("Plans", Object.entries(V1.PLANS).map(([p, n]) => chip(a.plans && t.plans.includes(p), "box", "n3Pick", "plans", p, n)).join("")) + (a.plans ? adds("Paid plans only") : ""))
      + field("Platforms", group("Platforms", chip(a.plat && t.plat.includes("web"), "box", "n3Pick", "plat", "web", "Web") + chip(a.plat && t.plat.includes("mobile"), "box", "n3Pick", "plat", "mobile", "Mobile app")) + (a.plat ? adds("Mobile") : ""))
      + field("Regions", group("Regions", chip(a.region && t.regions.includes("Global"), "box", "n3Reg", "region", "all", "Everywhere") + V1.REGIONS.filter((g) => g !== "Global").map((g) => chip(a.region && t.regions.includes(g), "box", "n3Pick", "regions", g, g)).join("")) + (a.region ? adds("Regional") : ""));
  }
  function schedule(r, l) {
    const mode = r.n6when, d = dOf(r), sz = chosenSize(r), z = sz ? V1.req.sizeOf(sz) : null, sp = specOf(r);
    const modes = `<div class="n6-modes" role="radiogroup" aria-label="When do you want to launch?">${MODES.map(([v, n, ic]) => `<button class="n6-mode ${mode === v ? "on" : ""}" role="radio" aria-checked="${mode === v}" data-act="n6When" data-v="${v}">${icon(ic, 16)}<span>${n}</span></button>`).join("")}</div>`;
    let body = "";
    if (mode === "exact") {
      const month = parseISO(r.month), have = d ? daysFrom(TODAY, d) : null;
      body = `<div class="n6-cal"><div class="n6-calh"><b>${MON_LONG[month.getMonth()]} ${month.getFullYear()}</b><span class="grow"></span><button class="btn sm ghost icon" data-act="v1ReqMonth" data-by="-1" aria-label="Previous month">${icon("chevL", 16)}</button><button class="btn sm ghost icon" data-act="v1ReqMonth" data-by="1" aria-label="Next month">${icon("chevR", 16)}</button></div>${V1.monthGrid(month, { pick: true, selected: d ? r.date : null, exclude: "__req" })}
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

  /* ── The right: readiness, the recommended plan, what needs attention ── */
  function readiness(r) {
    const dn = doneOf(r), n = dn.filter(Boolean).length;
    return `<div class="n6-blk"><h2>Launch readiness</h2><p class="n6-sub">${n} of 3 sections completed</p>
      <div class="n6-bar" role="progressbar" aria-valuemin="0" aria-valuemax="3" aria-valuenow="${n}"><i style="width:${(n / 3) * 100}%"></i></div>
      <ul class="n6-rd">${SECS.map(([, t], i) => { const miss = missingOf(r, i), tot = need(r)[i].length, part = !dn[i] && miss.length < tot;
        return `<li class="${dn[i] ? "ok" : ""}"><button data-act="n6Open" data-s="${i}"><span class="n6-rc" aria-hidden="true">${dn[i] ? icon("check", 12) : ""}</span><span class="grow">${t}</span><span class="n6-rs">${dn[i] ? "Completed" : part ? `${miss.length} left` : "Pending"}</span></button>${!dn[i] && part ? `<span class="n6-rm">Still needed: ${esc(miss.join(", "))}</span>` : ""}</li>`; }).join("")}</ul></div>`;
  }
  function plan(r, l) {
    const sz = chosenSize(r);
    if (!sz) return `<div class="n6-blk n6-empty">${icon("layers", 24)}<span>Add a launch size to generate the plan.</span></div>`;
    const all = V1.allItems(l), picks = picksOf(r, l), on = all.filter((k) => picks.has(k.id)), teams = [...new Set(on.map((k) => k.owner))];
    const d = dOf(r), z = V1.req.sizeOf(sz), sp = specOf(r), openC = r.n6ch, rough = r.n6when === "approx" && r.rough ? parseISO(r.rough) : null;
    const added = on.filter((k) => k.why);
    const dates = d ? [["Work starts", fmtDay(addDays(d, -z.first))], ["Internal release", r.int6 === "out" ? "Already out" : r.int6Set ? fmtDay(addDays(d, -sp.intDays)) : "Not set"], ["Launch", `${fmtDay(d)}${r.time6 ? `, ${V1.clock(r.time)}` : ""}`]]
      : rough ? [["Work starts", `Around ${fmtDM(addDays(rough, -z.first))}`], ["Launch", `${MON_LONG[rough.getMonth()]}, estimated`]] : [];
    const rows = CHANNELS.map(([c, name, ic]) => {
      const ks = all.filter((k) => chOf(k) === c); if (!ks.length) return "";
      const kOn = ks.filter((k) => picks.has(k.id)), isOpen = openC === c;
      const list = isOpen ? `<ul class="n6-ks">${ks.map((k) => { const y = picks.has(k.id), late = y && d && !V1.feasible(k);
        return `<li class="${y ? "" : "off"}"><label><input type="checkbox" data-in="n6Pick" data-i="${k.id}" ${y ? "checked" : ""}>${box(y)}<span class="grow"><b>${esc(k.name)}</b><span>${esc(k.owner)}${k.optional ? " · Optional" : ""}</span></span>${d ? `<i class="tnum ${late ? "late" : ""}">${late ? "Overdue at start" : `Due ${fmtDM(k.due)}`}</i>` : ""}</label></li>`; }).join("")}</ul>` : "";
      return `<li class="n6-ch ${isOpen ? "open" : ""} ${kOn.length ? "" : "off"}"><button class="n6-cht" data-act="n6Ch" data-c="${c}" aria-expanded="${isOpen}"><span class="n6-chi">${icon(ic, 14)}</span><span class="grow">${esc(name)}</span><span class="tnum">${kOn.length} of ${ks.length}</span>${icon("chevD", 14)}</button>${list}</li>`;
    }).join("");
    return `<div class="n6-blk"><h2>Recommended plan</h2><p class="n6-sub">${plural(on.length, "task")} for ${plural(teams.length, "team")}, from the ${esc(SIZE[sz].name)} playbook</p>
      ${dates.length ? `<dl class="n6-dates">${dates.map(([k, v]) => `<div><dt>${k}</dt><dd class="tnum">${esc(v)}</dd></div>`).join("")}</dl>` : `<p class="n6-note">${r.n6when === "later" ? "Tasks get their dates when you set the launch day." : `Work starts ${z.first} days before launch day.`}</p>`}
      <ul class="n6-chs">${rows}</ul>
      ${added.length ? `<p class="n6-note">Added for this audience: ${esc(added.map((k) => k.name).join(", "))}</p>` : ""}
      <p class="n6-note">Teams: ${esc(teams.join(", "))}</p></div>`;
  }
  function attention(r, l) {
    const out = [], d = dOf(r), sz = chosenSize(r), R = (k) => (V1.dayRule ? V1.dayRule(k) : { on: true, days: 3 });
    let foot = "";
    if (d && sz) {
      const z = V1.req.sizeOf(sz), have = daysFrom(TODAY, d), late = lateOf(r, l);
      if (have < z.first && R("leadTime").on) {
        out.push(["warn", "Not enough time to prepare", `${SIZE[sz].name} recommends ${z.first} days. You have ${have}.${late.length ? ` ${plural(late.length, "task")} would start overdue.` : ""}`,
          late.length ? `<div class="n3-chips" role="radiogroup" aria-label="Late tasks">${chip(!r.lateOff, "radio", "n6Late", "late", "keep", "Keep them")}${chip(!!r.lateOff, "radio", "n6Late", "late", "off", "Leave them out")}</div>` : ""]);
        if (late.length) foot = r.lateOff ? `${plural(late.length, "late task")} ${late.length === 1 ? "is" : "are"} left out of the plan.` : "All recommended tasks will be kept.";
      }
    }
    if (d) {
      // Any launch that day is worth knowing; one that reaches the same people is a clash (one goes first).
      const { near } = V1.reqParts.dayArgs(r, l), others = V1.onDay(d, "__req"), clash = V1.audClash ? others.filter((x) => V1.audClash(x, l)) : others;
      if (others.length && R("oneADay").on) out.push([clash.length ? "bad" : "warn", "Overlapping launch", `${others.map((x) => x.name).join(" and ")} ${others.length > 1 ? "are" : "is"} also on ${fmtDM(d)}. ${clash.length ? "Same people, so one goes first." : "Different people, so both can go."}`]);
      const f0 = near[0], fDays = f0 ? daysFrom(d, parseISO(f0.date)) : 0;
      if (f0 && f0.type === "quiet" && fDays === 0 && R("quiet").on) out.push(["bad", "Quiet days", `${f0.name}: nothing launches on these days.`]);
      else if (f0 && Math.abs(fDays) <= (f0.custom ? R("events").days : R("festival").days) && (f0.custom ? R("events").on : R("festival").on)) out.push(["warn", `Close to ${f0.name}`, `${fmtDay(parseISO(f0.date))}${fDays ? `, ${Math.abs(fDays)} day${Math.abs(fDays) > 1 ? "s" : ""} ${fDays > 0 ? "after" : "before"}` : ", the same day"}. Busy for messages; fewer people may notice.`]);
      if (d.getDay() % 6 === 0 && R("weekend").on) out.push(["warn", "Weekend launch", "Fewer people are around to notice it."]);
    }
    if (r.n6when === "later") out.push(["info", "No launch date yet", "Tasks have no deadlines until you set the day."]);
    if (r.n6when === "approx" && r.rough) out.push(["info", "Estimated dates", "Deadlines are set when you pick the exact day."]);
    if (!out.length) return "";
    return `<div class="n6-blk"><h2>Needs attention</h2><ul class="n6-at">${out.map(([tone, t, s, x]) => `<li class="${tone}"><span class="n6-ai">${icon(tone === "info" ? "clock" : "alert", 16)}</span><span class="grow"><b>${esc(t)}</b><span>${esc(s)}</span>${x || ""}</span></li>`).join("")}</ul>${foot ? `<p class="n6-note">${foot}</p>` : ""}</div>`;
  }

  /* 19 Dec, the right side as a quiet panel on the page (the default): how close it is to ready, the plan in a few
     numbers with its tasks one click away, and what needs attention. ⌘K › New launch › Right side brings the card back. */
  function panel(r, l) {
    const dn = doneOf(r), n = dn.filter(Boolean).length, sz = chosenSize(r);
    const ready = `<div class="n6-blk"><div class="n6-ph"><h2>Ready to create</h2><span class="tnum">${n} of 3</span></div>
      <div class="n6-bar" role="progressbar" aria-valuemin="0" aria-valuemax="3" aria-valuenow="${n}"><i style="width:${(n / 3) * 100}%"></i></div>
      <ul class="n6-rd">${SECS.map(([, t], i) => { const miss = missingOf(r, i), tot = need(r)[i].length;
        return `<li class="${dn[i] ? "ok" : ""}"><button data-act="n6Open" data-s="${i}"><span class="n6-rc" aria-hidden="true">${dn[i] ? icon("check", 12) : ""}</span><span class="grow">${t}</span><span class="n6-rs">${dn[i] ? "Done" : miss.length === tot ? "To do" : `${miss.length} left`}</span></button></li>`; }).join("")}</ul></div>`;
    if (!sz) return ready + `<div class="n6-blk"><h2>The plan</h2><p class="n6-note">Pick a launch size and the playbook's plan shows here.</p></div>`;
    const all = V1.allItems(l), picks = picksOf(r, l), on = all.filter((k) => picks.has(k.id)), teams = [...new Set(on.map((k) => k.owner))];
    const d = dOf(r), z = V1.req.sizeOf(sz), sp = specOf(r), rough = r.n6when === "approx" && r.rough ? parseISO(r.rough) : null;
    const dates = d ? [["Work starts", fmtDay(addDays(d, -z.first))], ...(r.int6 ? [["Team gets it", r.int6 === "out" ? "Already has it" : r.int6Set ? fmtDay(addDays(d, -sp.intDays)) : "Not set"]] : []), ["Launch", `${fmtDay(d)}${r.time6 ? `, ${V1.clock(r.time)}` : ""}`]]
      : rough ? [["Work starts", `Around ${fmtDM(addDays(rough, -z.first))}`], ["Launch", `${MON_LONG[rough.getMonth()]}, estimated`]] : [];
    const counts = CHANNELS.map(([c, name, ic]) => [name, ic, on.filter((k) => chOf(k) === c).length]).filter(([, , x]) => x);
    const added = on.filter((k) => k.why);
    const planB = `<div class="n6-blk"><div class="n6-ph"><h2>The plan</h2><span>${esc(SIZE[sz].name)} playbook</span></div>
      <p class="n6-big"><b class="tnum">${on.length}</b> tasks for <b class="tnum">${teams.length}</b> teams</p>
      ${dates.length ? `<dl class="n6-dl">${dates.map(([k, v]) => `<div><dt>${k}</dt><dd class="tnum">${esc(v)}</dd></div>`).join("")}</dl>` : `<p class="n6-note">${r.n6when === "later" ? "Tasks get their dates when you set the launch day." : `Work starts ${z.first} days before launch day.`}</p>`}
      <ul class="n6-cc">${counts.map(([nm, ic, x]) => `<li>${icon(ic, 14)}<span class="grow">${esc(nm)}</span><b class="tnum">${x}</b></li>`).join("")}</ul>
      ${added.length ? `<p class="n6-note">Added for who it's for: ${esc(added.map((k) => k.name).join(", "))}</p>` : ""}
      <button class="n6-rev" data-act="n6Rev" aria-expanded="${!!r.n6rev}">${r.n6rev ? "Hide the tasks" : "Review the tasks"}${icon("chevD", 14)}</button>
      ${r.n6rev ? `<ul class="n6-chs">${chRows(r, l)}</ul>` : ""}</div>`;
    return ready + planB + attention(r, l);
  }
  function chRows(r, l) {
    const all = V1.allItems(l), picks = picksOf(r, l), d = dOf(r), openC = r.n6ch;
    return CHANNELS.map(([c, name, ic]) => {
      const ks = all.filter((k) => chOf(k) === c); if (!ks.length) return "";
      const kOn = ks.filter((k) => picks.has(k.id)), isOpen = openC === c;
      const list = isOpen ? `<ul class="n6-ks">${ks.map((k) => { const y = picks.has(k.id), late = y && d && !V1.feasible(k);
        return `<li class="${y ? "" : "off"}"><label><input type="checkbox" data-in="n6Pick" data-i="${k.id}" ${y ? "checked" : ""}>${box(y)}<span class="grow"><b>${esc(k.name)}</b><span>${esc(k.owner)}${k.optional ? " · Optional" : ""}</span></span>${d ? `<i class="tnum ${late ? "late" : ""}">${late ? "Overdue at start" : `Due ${fmtDM(k.due)}`}</i>` : ""}</label></li>`; }).join("")}</ul>` : "";
      return `<li class="n6-ch ${isOpen ? "open" : ""} ${kOn.length ? "" : "off"}"><button class="n6-cht" data-act="n6Ch" data-c="${c}" aria-expanded="${isOpen}"><span class="n6-chi">${icon(ic, 14)}</span><span class="grow">${esc(name)}</span><span class="tnum">${kOn.length} of ${ks.length}</span>${icon("chevD", 14)}</button>${list}</li>`;
    }).join("");
  }
  ACT.n6Rev = () => { S.req.n6rev = !S.req.n6rev; };
  S.n6Side = store.get("n6Side") === "card" ? "card" : "panel";

  function page(r, l) {
    const dn = doneOf(r), all3 = dn.every(Boolean), picks = picksOf(r, l), on = V1.allItems(l).filter((k) => picks.has(k.id));
    const fs = all3 ? `Creates ${plural(on.length, "task")} for ${plural(new Set(on.map((k) => k.owner)).size, "team")}` : "Complete all sections to create a launch";
    return `<div class="page v1p rqp nlp n6p">
      <div class="nl-top n6-top"><div class="nl-tt"><span class="nl-ic">${icon("plus", 16)}</span><span class="grow"><b class="ellipsis">New launch</b></span><button class="btn sm ghost" data-act="v1NlCancel">Cancel</button></div></div>
      <div class="n6-wrap ${S.n6Side === "card" ? "" : "flow"}"><div class="n6-main">${S.n6draft ? `<div class="n6-dr">${icon("file", 16)}<span class="grow">You have a draft from earlier: <b>${esc(S.n6draft.req.name.trim() || "Untitled launch")}</b></span><button class="btn sm ghost" data-act="n6Toss">Discard</button><button class="btn sm" data-act="n6Resume">Continue it</button></div>` : ""}${[0, 1, 2].map((i) => section(i, r, l)).join("")}</div>
        ${S.n6Side === "card" ? `<aside class="n6-side" aria-label="Launch readiness"><div class="n6-card">${readiness(r)}${plan(r, l)}${attention(r, l)}</div></aside>` : `<aside class="n6-side pan" aria-label="Launch readiness">${panel(r, l)}</aside>`}</div>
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
  const at = (i) => { if (STACK() && S.req) S.req.n6at = i; };
  const scrollTo = (i) => setTimeout(() => { const s = document.getElementById(`n6-s${i}`); if (s) s.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, 0);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && typeof S.menu === "string" && S.menu.startsWith("n6:")) { S.menu = null; render(); } });
  ACT.n6DdPick = (el) => { const fn = IN[el.dataset.in]; if (fn) fn({ value: el.dataset.v, dataset: el.dataset }); };
  // The open list starts at the pick (a launch time sits mid-list)
  AFTER.push(() => { if (typeof S.menu === "string" && S.menu.startsWith("n6:")) { const ul = document.querySelector(".n6-ddl"), on = ul && ul.querySelector(".on"); if (on) ul.scrollTop = on.offsetTop - ul.clientHeight / 2 + on.offsetHeight / 2; } });
  ACT.n6Open = (el) => { const i = Number(el.dataset.s); S.req.n6at = i; if (i >= 0) { S.req.n6shut = { ...(S.req.n6shut || {}), [i]: false }; scrollTo(i); } };
  // Any section folds from its title, done or not; open it again from the same place.
  ACT.n6Shut = (el) => { const i = Number(el.dataset.s), r = S.req; r.n6shut = { ...(r.n6shut || {}), [i]: true }; if (r.n6at === i) r.n6at = -1; };
  ACT.n6When = (el) => { const r = S.req, v = el.dataset.v; r.n6when = v; r.n6at = 2; r.picks = null;
    if (v === "exact") { r.nodate = false; r.rough = null; } else { r.nodate = true; r.picked = false; if (v === "later") r.rough = null; } };
  ACT.n6Rough = (el) => { S.req.rough = el.dataset.v; at(2); };
  ACT.n6IntOut = (el) => { S.req.int6 = el.dataset.v; at(2); };
  IN.n6Int = (el) => { const sp = specOf(S.req); sp.intAuto = false; sp.intDays = Number(el.value); S.req.int6Set = true; at(2); return true; };
  IN.n6Time = (el) => { S.req.time = el.value; S.req.time6 = true; at(2); return true; };
  IN.n6Tz = (el) => { S.req.tz = el.value; S.req.tz6 = true; at(2); return true; };
  IN.n6Owner = (el) => { S.req.owner = el.value; at(0); return true; };
  ACT.n6Late = (el) => { S.req.lateOff = el.dataset.v === "off"; S.req.picks = null; };
  ACT.n6Ch = (el) => { S.req.n6ch = S.req.n6ch === el.dataset.c ? null : el.dataset.c; };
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
