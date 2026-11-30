/* New launch, drawn with Manage's patterns (Emergent's workspace Manage panel, every tab and state):
   · a stat strip, as Analytics' dashboard: what this launch adds up to, at a glance;
   · an insight banner, as Analytics' "Traffic is growing" and SEO's "works only for custom domains": the one
     thing to know on this step, with its one action;
   · "Most common questions" closing every step, as every Manage tab does;
   · a finish card, as Monitoring's status card plus Secrets' key/value rows with Edit: what you chose, and that
     it's ready to create. */
(() => {
  const kn = (n) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, "")}k` : String(n));

  /* ── The stat strip ── */
  V1.nlStats = (cells) => `<div class="nl-stats">${cells.map((c) => `<div class="nl-stat ${c.tone || ""}"><span class="nl-sk">${esc(c.label)}</span><b class="tnum">${esc(c.value)}</b>${c.sub ? `<span class="nl-ss">${esc(c.sub)}</span>` : ""}</div>`).join("")}</div>`;

  /* ── The insight banner ── */
  V1.nlBanner = ({ tone = "info", ic = "sparkle", title, text = "", action = "" }) => `<div class="nl-banner ${tone}" role="${tone === "bad" ? "alert" : "status"}">
      <span class="nl-bic">${icon(ic, 18)}</span>
      <span class="grow"><b>${esc(title)}</b>${text ? `<span>${esc(text)}</span>` : ""}</span>${action}</div>`;

  /* What the launch adds up to, from the draft. */
  const facts = (r, l) => {
    const kit = V1.allItems(l).filter((k) => !k.optional);
    const picks = r.picks ? kit.filter((k) => r.picks.includes(k.id)) : kit.filter((k) => V1.feasible(k));
    const teams = new Set(picks.map((k) => k.owner)).size;
    const z = V1.reqSize ? V1.reqSize(r) : { first: 0 };
    const b = V1.nlBudget ? V1.nlBudget(r) : null;
    const late = r.picked && !r.nodate ? V1.allItems(l).filter((k) => !k.optional && !V1.feasible(k) && (!r.picks || r.picks.includes(k.id))).length : 0;
    return { picks, teams, z, b, late, reach: V1.reachOf ? V1.reachOf(r.t) : 0 };
  };

  V1.nlTop = (step, r, l) => {
    const f = facts(r, l);
    const dayKnown = r.picked && !r.nodate;
    const firstDue = dayKnown ? fmtDay(addDays(parseISO(r.date), -f.z.first)) : `${f.z.first} days before`;
    if (step === "what") {
      const over = f.b && f.b.over;
      return over ? V1.nlBanner({ tone: "warn", ic: "inbox", title: `${f.b.total} launch messages that week, over the rule of 3`, text: "The queue will move the extras to free days or the weekly summary. A smaller audience or another day avoids it." }) : "";
    }
    if (step === "plan") {
      return f.late ? V1.nlBanner({ tone: "bad", ic: "clock", title: `${plural(f.late, "touchpoint")} can't be ready by ${fmtDay(parseISO(r.date))}`, text: "They're left out of the plan unless you add them. A later day gives every team its time.", action: `<button class="btn sm" data-act="v1Step" data-s="1">Change the day</button>` }) : "";
    }
    return "";
  };

  /* ── The plan by day, for the right column: a vertical timeline, each day with what reaches users ── */
  V1.nlAgenda = (r, l, picked) => {
    if (r.nodate || !r.picked) return `<p class="nl-empty">${icon("calendar", 16)} Pick a launch day to see the plan by day.</p>`;
    const d = parseISO(r.date);
    const by = {};
    picked.forEach((k) => { const dt = V1.outDate(l, k); if (!dt) return; (by[toISO(dt)] ||= []).push(k); });
    const days = Object.keys(by).sort();
    return `<ol class="nl-ag">${days.map((iso) => { const dt = parseISO(iso), launch = sameDay(dt, d), ks = by[iso]; const off = daysFrom(d, dt);
      return `<li class="${launch ? "launch" : ""}"><span class="nl-agd tnum"><b>${dt.getDate()}</b><span>${DOW[dt.getDay()]} ${MON[dt.getMonth()]}</span></span>
        <span class="nl-agb"><span class="nl-agw">${launch ? "Launch day" : `${Math.abs(off)} day${Math.abs(off) > 1 ? "s" : ""} ${off < 0 ? "before" : "after"}`}</span>${ks.map((k) => `<span class="nl-agp ${V1.feasible(k) ? "" : "late"}">${icon(V1.WHERE[V1.cat(k).where].icon, 12)}${esc(k.name)}</span>`).join("")}</span></li>`; }).join("")}</ol>`;
  };
  V1.nlPlanSide = (r, l, picked) => {
    const teams = new Set(picked.map((k) => k.owner)).size, z = V1.reqSize ? V1.reqSize(r) : { first: 0 };
    const dayKnown = r.picked && !r.nodate;
    return `<aside class="nl-side">
      <div class="nl-sstats"><div><span>Touchpoints</span><b class="tnum">${picked.length}</b></div><div><span>Teams</span><b class="tnum">${teams}</b></div><div><span>First due</span><b class="tnum">${dayKnown ? fmtDM(addDays(parseISO(r.date), -z.first)) : "–"}</b></div></div>
      <div class="nl-sh"><b>By day</b><span>When each reaches users</span></div>
      ${V1.nlAgenda(r, l, picked)}
    </aside>`;
  };

  /* ── The day's verdict (New launch › Launch day): a big date, one headline for how good the day is, three
     checks (other launches, festivals, time to get ready), and a better day only when there is one. ── */
  /* Launch time: the hour it goes live, in one time zone for everyone. Launch-day touchpoints go out from it. */
  const TZS = [["IST", "IST, India"], ["UTC", "UTC"], ["GMT", "GMT, London"], ["ET", "ET, New York"], ["PT", "PT, California"]];
  // Shown as people read a clock (2:30 pm), the same as the time field.
  V1.clock = (t = "10:00") => { const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "am" : "pm"}`; };
  V1.launchTime = (x) => (x && x.date && !x.nodate ? `${V1.clock(x.time || "10:00")} ${x.tz || "IST"}` : "");
  IN.v1ReqTime = (el) => { if (el.value) S.req.time = el.value; return true; };
  IN.v1ReqTz = (el) => { S.req.tz = el.value; return true; };
  /* The launch time as one field (the time and its zone) that opens a picker in place: the usual launch hours as
     chips, a quarter-hour stepper for any other time, and the zones as chips. No browser time popup. */
  const QUICK = ["09:00", "10:00", "11:00", "12:00", "14:00", "16:00", "18:00", "20:00"];
  const shift = (t, by) => { const [h, m] = t.split(":").map(Number); const n = (((h * 60 + m + by) % 1440) + 1440) % 1440; return `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`; };
  ACT.v1TimeOpen = () => { S.req.tOpen = !S.req.tOpen; };
  ACT.v1TimePick = (el) => { S.req.time = el.dataset.t; };
  ACT.v1TimeStep = (el) => { S.req.time = shift(S.req.time || "10:00", Number(el.dataset.by)); };
  ACT.v1TzPick = (el) => { S.req.tz = el.dataset.z; };
  const timeRow = (r) => {
    const t = r.time || "10:00", z = r.tz || "IST", open = !!r.tOpen;
    const zn = (TZS.find(([k]) => k === z) || [, z])[1];
    return `<div class="dv-time ${open ? "open" : ""}">
      <span class="dv-tl"><b>Launch time</b><span>Launch-day touchpoints go out from it</span></span>
      <button class="dv-tf" data-act="v1TimeOpen" aria-expanded="${open}" aria-label="Launch time, ${esc(V1.clock(t))} ${esc(z)}">${icon("clock", 16)}<b class="tnum">${esc(V1.clock(t))}</b><i aria-hidden="true"></i><span>${esc(zn)}</span>${icon("chevD", 14)}</button>
      ${open ? `<div class="dv-tp" role="group" aria-label="Pick a launch time">
        <div class="dv-tq">${QUICK.map((q) => `<button class="dv-tc ${q === t ? "on" : ""}" data-act="v1TimePick" data-t="${q}" aria-pressed="${q === t}">${V1.clock(q)}</button>`).join("")}</div>
        <div class="dv-ts"><span>Other time</span><span class="dv-step"><button class="btn sm icon" data-act="v1TimeStep" data-by="-15" aria-label="15 minutes earlier">${icon("minus", 14)}</button><b class="tnum">${esc(V1.clock(t))}</b><button class="btn sm icon" data-act="v1TimeStep" data-by="15" aria-label="15 minutes later">${icon("plus", 14)}</button></span></div>
        <div class="dv-tzl"><span>Time zone</span><div class="dv-tzc">${TZS.map(([k, n]) => `<button class="dv-tc ${k === z ? "on" : ""}" data-act="v1TzPick" data-z="${k}" aria-pressed="${k === z}">${esc(n)}</button>`).join("")}</div></div>
        <div class="dv-tdone"><span class="faint">${esc(V1.clock(t))} ${esc(z)} on launch day</span><button class="btn sm primary" data-act="v1TimeOpen">Done</button></div>
      </div>` : ""}
    </div>`;
  };
  V1.timeRow = timeRow; // the steps-on-the-left layout asks the time as its own question
  V1.dayVerdict = (r, l, { d, others, near, late, free }) => {
    // The playbook's launch day rules decide what is checked here (Playbook › Launch day rules).
    const R = (k) => (V1.dayRule ? V1.dayRule(k) : { on: true, days: 3, alts: 2 });
    if (!R("oneADay").on) { others = []; free = []; }
    if (!R("leadTime").on) late = 0;
    near = near.filter((f) => (f.type === "quiet" ? R("quiet").on : f.custom ? R("events").on : R("festival").on));
    const chk = (tone, text, sub = "") => `<li class="dv-c ${tone}"><span class="dv-ci">${icon(tone === "ok" ? "check" : tone === "bad" ? "x" : "clock", 13)}</span><span class="grow"><b>${text}</b>${sub ? `<span>${sub}</span>` : ""}</span></li>`;
    const bestOf = (rr) => (V1.bestDays && R("suggest").on ? V1.bestDays(rr, l, 1 + (R("suggest").alts ?? 2)) : []);
    const suggest = (best, title) => best.length ? `<div class="dv-best"><span class="dv-bl">${title}</span>
        <div class="dv-bm"><span class="dv-bd tnum"><b>${best[0].d.getDate()}</b><span>${DOW[best[0].d.getDay()]} ${MON[best[0].d.getMonth()]}</span></span><span class="grow"><b>${fmtLong(best[0].d)}</b><span>${esc(best[0].why.join(" · "))}</span></span><button class="btn sm primary" data-act="v1PickDay" data-iso="${best[0].iso}">Use it</button></div>
        ${best.length > 1 ? `<div class="dv-alts"><span>Also good</span>${best.slice(1).map((b) => `<button class="tchip sm" data-act="v1PickDay" data-iso="${b.iso}" title="${esc(b.why.join(" · "))}">${fmtDay(b.d)}</button>`).join("")}</div>` : ""}</div>` : "";
    if (r.nodate) return `<div class="dv-h"><span class="dv-day none">${icon("calendar", 18)}</span><span class="grow"><span class="dv-k">Launch day</span><b>No date yet</b><span>The plan keeps its order and gets dates when you pick one.</span></span></div>`;
    if (!d) return `<div class="dv-h"><span class="dv-day none">${icon("calendar", 18)}</span><span class="grow"><span class="dv-k">Launch day</span><b>Not picked yet</b><span>Click a day on the calendar, or start from our pick.</span></span></div>${suggest(bestOf({ ...r, nodate: true }), "Our pick")}`;
    const f0 = near[0];
    const fDays = f0 ? daysFrom(d, parseISO(f0.date)) : 0;
    const close = f0 && Math.abs(fDays) <= (f0.custom ? R("events").days : R("festival").days); // past the rule's window it's worth knowing, not a warning
    const wkend = R("weekend").on && d.getDay() % 6 === 0;
    const quiet = f0 && f0.type === "quiet" && fDays === 0; // a quiet day set by leadership: no launches at all
    const tone = quiet || others.length || late ? "bad" : close || wkend ? "warn" : "ok";
    const head = quiet ? `${f0.name}: no launches` : others.length ? `${others.length + 1} launches that day` : late ? `Too soon for ${plural(late, "thing")}` : close ? `Close to ${f0.name}` : wkend ? "A weekend day" : "A good day to launch";
    const line = quiet ? "These are set as quiet days, with nothing launching. Pick a day outside them." : others.length ? "Each person sees one launch a day. Keep both, or move to a free day." : late ? "Some teams wouldn't have their usual time. A later day fixes it." : close ? "Festival days are busy for messages; fewer people may notice it." : wkend ? "Fewer people are around to notice. A weekday nearby is better." : "Nothing else that day, no festival close by, and every team has its time.";
    const best = bestOf(r), isBest = best[0] && best[0].iso === toISO(d);
    return `<div class="dv-h"><span class="dv-day tnum"><b>${d.getDate()}</b><span>${MON[d.getMonth()]}</span></span><span class="grow"><span class="dv-k">Launch day</span><b>${fmtLong(d)}</b><span>${inDays(d)} · ${esc(V1.launchTime(r) || "")}</span></span></div>
      ${timeRow(r)}
      <div class="dv-v ${tone}"><span class="dv-vi">${icon(tone === "ok" ? "check" : tone === "bad" ? "x" : "clock", 16)}</span><span class="grow"><b>${head}</b><span>${line}</span></span></div>
      <ul class="dv-cs">
        ${!R("oneADay").on ? "" : others.length ? chk("bad", `${esc(others.map((x) => x.name).join(" and "))} ${others.length > 1 ? "launch" : "launches"} that day`, "Already on the calendar") : chk("ok", "Nothing else launches that day")}
        ${f0 ? chk(quiet ? "bad" : close ? "warn" : "ok", `${esc(f0.name)}, ${fmtDay(parseISO(f0.date))}`, `${f0.custom ? `${V1.EV_TYPES[f0.type][0]} · ` : ""}${fDays === 0 ? (quiet ? "Inside the quiet days" : "The same day") : `${Math.abs(fDays)} day${Math.abs(fDays) > 1 ? "s" : ""} ${fDays > 0 ? "after" : "before"}`} · ${esc(f0.where)}${near.length > 1 ? ` · and ${near.length - 1} more nearby` : ""}`) : chk("ok", "No festival or event nearby")}
        ${!R("leadTime").on ? "" : late ? chk("bad", `${plural(late, "thing")} can't be ready in time`, "They're left out unless you add them") : chk("ok", "Every team has its usual time")}
        ${wkend ? chk("warn", `${DOW_LONG[d.getDay()]}, a weekend`, "Fewer people are around") : ""}
        ${(() => { const b = V1.nlBudget ? V1.nlBudget(r) : null; return b && b.over ? chk("warn", `${b.total} messages per person that week`, "Over the limit of 3: extras wait or go into the weekly summary") : b ? chk("ok", "Within the message limit that week") : ""; })()}
      </ul>
      ${others.length ? `<div class="dv-opts"><button class="dv-opt ${r.sameDay ? "on" : ""}" data-act="v1Same" aria-pressed="${r.sameDay}"><span class="nl-radio ${r.sameDay ? "on" : ""}"></span><span class="grow"><b>Keep ${fmtDay(d)}</b><span>Both launch; choose who goes first in the plan</span></span></button>${free.map((x) => `<button class="dv-opt" data-act="v1PickDay" data-iso="${toISO(x)}"><span class="nl-radio"></span><span class="grow"><b>Move to ${fmtDay(x)}</b><span>Nothing else launches that day</span></span></button>`).join("")}</div>` : ""}
      ${!R("suggest").on ? "" : isBest ? `<p class="dv-isbest">${icon("check", 14)} ${tone === "ok" ? "This is the best day nearby." : "Still the best day nearby."}</p>` : suggest(best, tone === "ok" ? "Another good day" : "A better day nearby")}
      <a class="dv-rules" href="#/playbook/rules">${icon("grid", 14)} Rules for picking a day</a>`;
  };

  /* ── Most common questions, per step ── */
  const FAQ = {
    what: [
      ["How do I pick the size?", "Big launch is a new product or new revenue; Feature is something new users can click; Improvement is a fix or a small upgrade. Not sure? Use Not sure? under the sizes and answer the first yes."],
      ["What does who it's for change?", "How many people get it, how many launch messages they get that week, and a few touchpoints: a rollout adds a note for Support, paid plans add an upsell card, mobile adds a push."],
      ["Can I change these later?", "Yes. The name, audience and size can all change from the launch's menu; the plan and its dates move with it."],
    ],
    when: [
      ["What if another launch is on that day?", "Each user sees one launch a day. Keep both and choose who goes first in the plan, or take one of the free days offered."],
      ["What if I don't know the day yet?", "Tick No date yet. The plan keeps its order and every touchpoint gets its date when you pick one."],
      ["Why does a festival matter?", "Festivals are busy weeks for messages; a launch next to one reaches fewer people. They're marked on the calendar for the regions you chose."],
    ],
    plan: [
      ["Where do these touchpoints come from?", "From the playbook for this size and audience. Admins keep the playbook; every launch follows it."],
      ["What happens to each touchpoint?", "When you create the launch, each one goes to its team's My items, due when it has to be ready. Linear issues are made later, from the launch's Plan, if you want them."],
      ["Can I add one later?", "Yes. Add touchpoint on the launch's Plan tab adds one from the playbook or a new one."],
    ],
    content: [
      ["Do I have to write this now?", "No. Create the launch now; the words and pictures can be finished from its Content tab before teams need them."],
      ["Where do these words go?", "Every touchpoint starts from them: the name, the one line and the button word fill the cards, emails and tips. Change a single touchpoint only when it needs it."],
      ["What does creating the launch do?", "It puts the launch on the calendar and each team's touchpoints in My items, with their ready-by dates. It sends nothing to Linear."],
    ],
  };
  S.nlFaq ||= {};
  ACT.nlFaq = (el) => { S.nlFaq[el.dataset.k] = !S.nlFaq[el.dataset.k]; };
  V1.nlFaq = (step) => {
    const qs = FAQ[step]; if (!qs) return "";
    return `<section class="nl-faq"><h2>Most common questions</h2><div class="nl-faqs">${qs.map(([q, a], i) => { const k = `${step}-${i}`, open = !!S.nlFaq[k]; return `<div class="nl-q ${open ? "open" : ""}"><button data-act="nlFaq" data-k="${k}" aria-expanded="${open}"><span class="grow">${esc(q)}</span>${icon("chevD", 16)}</button><div class="nl-a"><div><p>${esc(a)}</p></div></div></div>`; }).join("")}</div></section>`;
  };

  /* ── The finish card ── */
  V1.finishCard = (r, l) => {
    const f = facts(r, l);
    const lvName = r.kind === "festival" ? "Festival" : levelName(r.level);
    const rows = [
      ["Name and size", `${r.icon} ${r.name || "New launch"} · ${lvName} · ${V1.prioOfLevel ? V1.prioOfLevel(r.kind === "festival" ? "festival" : r.level) : ""}`, 0],
      ["Who it's for", V1.targetLine(r.t), 0],
      ["Launch day", r.nodate ? "No date yet" : r.picked ? fmtLong(parseISO(r.date)) : "Not picked", 1],
      ["Touchpoints", `${plural(f.picks.length, "touchpoint")} for ${plural(f.teams, "team")}`, 2],
    ];
    const ready = r.name.trim() && (r.nodate || r.picked);
    return `<section class="nl-finish ${ready ? "ok" : ""}">
      <div class="nl-fh"><span class="nl-dot"></span><span class="grow"><b>${ready ? `${esc(r.name)} is ready to create` : "Almost ready"}</b><span>${ready ? `Creating it puts it on the calendar and ${plural(f.picks.length, "touchpoint")} in My items for ${plural(f.teams, "team")}, each with its ready-by date.` : "Give it a name and a day (or No date yet) to create it."}</span></span></div>
      <div class="nl-kv">${rows.map(([k, v, s]) => `<div class="nl-kvr"><span class="nl-k">${esc(k)}</span><span class="nl-v">${esc(v)}</span><button class="btn sm ghost" data-act="v1Step" data-s="${s}">Edit</button></div>`).join("")}</div>
    </section>`;
  };

  /* ── The playbook's two views ──
     Everyone sees what the playbook is and what each size gets, read-only. Playbook admins can switch to
     editing. Who is an admin is a role (⌘K › Spotlight › Playbook role, to preview either). */
  // Three roles (⌘K › View): an admin runs the whole tool (the playbook, its rules, reviewing events); an editor
  // adds and runs launches and adds events; a viewer only looks. Stored as admin · editor · member.
  S.pbRole = ["admin", "editor", "member"].includes(store.get("pbRole")) ? store.get("pbRole") : "admin";
  S.pbMode = store.get("pbMode") === "edit" ? "edit" : "view";
  S.evRole = S.pbRole === "member" ? "viewer" : "editor";  // admins and editors add events; a viewer only looks
  const baseCan = V1.canEditRules;
  V1.canAdminPb = () => baseCan() && S.pbRole === "admin";
  V1.canEditRules = () => V1.canAdminPb() && S.pbMode === "edit";
  ACT.pbMode = (el) => { S.pbMode = el.dataset.v; store.set("pbMode", S.pbMode); };
  V1.pbModeBar = () => V1.canAdminPb()
    ? `<span class="seg pb-mode" role="group" aria-label="Playbook view"><button data-act="pbMode" data-v="view" aria-pressed="${S.pbMode !== "edit"}">Everyone's view</button><button data-act="pbMode" data-v="edit" aria-pressed="${S.pbMode === "edit"}">${icon("wand", 14)} Edit</button></span>`
    : `<span class="pb-ro">${icon("check", 14)} Kept by the playbook admins</span>`;
  V1.pbExplain = () => `<section class="pb-how">
      <div class="pb-how-h"><b>How the playbook works</b><span>${V1.canAdminPb() ? "This is what everyone sees. Switch to Edit to change it." : "Every launch follows it. Ask a playbook admin to change it."}</span></div>
      <ol class="pb-how-s">
        <li><span class="nl-n">1</span><span><b>A launch picks its size</b><span>Big launch, Feature or Improvement, from what it is and who it's for.</span></span></li>
        <li><span class="nl-n">2</span><span><b>The size sets its touchpoints</b><span>Each size gets its own set below, every one on its day before or after launch.</span></span></li>
        <li><span class="nl-n">3</span><span><b>Teams get their part in My items</b><span>Each touchpoint goes to the team that makes it, due when it has to be ready.</span></span></li>
      </ol>
    </section>`;

  // Leaving New launch forgets the last step, so coming back doesn't slide in from a stale direction.
  AFTER.push((route) => { if (route && route.name !== "new") S.nlLast = null; });
})();
