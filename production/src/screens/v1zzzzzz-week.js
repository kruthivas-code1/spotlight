/* The Overview's Week, scrolling (27 Nov). It looks as the week did (day heads, all-day launches, touchpoints at
   their usual send times) but runs on sideways through the weeks: two back, eight ahead, seven days to a view on a
   computer and three on a phone. ‹ › and Today glide to a week; the title follows the scroll.
   It also holds what the Message budget page used to: under each day, what the most-messaged person gets from us
   by channel (amber at the playbook's limit, red over it), and over each week, how many of the week's limit that
   person gets. "The most-messaged person" is worked out, not picked: every plan, platform and region a launch can
   reach is tried and the one who gets the most is the one counted, so two launches for different people never add
   up. A first rollout counts as if that person were in it, so the numbers are "at most".
   Every block, chip and count says more on hover. ⌘K › Calendar › Week brings back the fixed seven-day week. */
(() => {
  if (typeof V1 === "undefined") return;
  S.wkLook ||= store.get("wkLook") === "fixed" ? "fixed" : "scroll"; // production pins it first (v1zzzz-prod.js)
  // Production has no audience model yet: there every launch reaches everyone, as its clash rule already says.
  const EVERYONE = { aud: "all", plans: ["free", "pro", "teams"], plat: ["web", "mobile"], regions: ["Global"] };
  const audOf = (l) => (V1.audOf ? V1.audOf(l) : EVERYONE);
  const dayClash = (ls) => (V1.dayClash ? V1.dayClash(ls) : ls.length > 1);
  const overlapWhy = (a, b) => (V1.audOverlap ? V1.audOverlap(a, b).why : "Both reach everyone");
  const audWords = (l) => (V1.audWords ? V1.audWords(l) : "Everyone");
  const BACK = 2, AHEAD = 8;
  const CH = [["home", "In the product", "home"], ["inbox", "Email", "inbox"], ["phone", "Push and SMS", "phone"]];
  const WHERE = { home: "In the product", web: "On the website", inbox: "Email", phone: "Push and SMS", social: "Social media" };
  const EARLY_ONLY = new Set(["teaser-card", "teaser-email", "early-bird-sms", "ready-sms", "launch-sms", "sms"]);
  const FREE_ONLY = new Set(["upsell", "special-offer"]);
  const tip = (title, sub, lines = [], ic = "") => `data-tlo="1" data-th="${esc(title)}" data-ts="${esc(sub)}" data-tl="${esc(lines.filter(Boolean).join("\n"))}"${ic ? ` data-ti="${esc(ic)}"` : ""}`;

  /* ── Who gets what: one unit per email or push, one a day per launch in the product ── */
  function unitsIn(from, n) {
    const end = addDays(from, n - 1), out = [], seen = new Map();
    for (const l of LAUNCHES.filter((x) => !x.example && (launchDate(x) || x.rollout))) {
      const t = audOf(l);
      for (const k of kitFor(l)) {
        const c = V1.cat(k); if (c.team || !CH.some(([w]) => w === c.where)) continue;
        const d = V1.outDate(l, k); if (!d || daysFrom(from, d) < 0 || daysFrom(d, end) < 0) continue;
        const early = EARLY_ONLY.has(k.id), plans = FREE_ONLY.has(k.id) ? ["free"] : t.plans;
        const key = c.where === "home" ? `${l.id}|${toISO(d)}` : `${l.id}|${k.id}|${toISO(d)}`;
        let u = seen.get(key);
        if (!u) { u = { l, t, ch: c.where, d, di: daysFrom(from, d), items: [], early, plans: [...plans] }; seen.set(key, u); out.push(u); }
        else { u.early = u.early && early; plans.forEach((p) => u.plans.includes(p) || u.plans.push(p)); }
        u.items.push(k.name);
      }
    }
    return out;
  }
  // Everyone a launch can reach, one kind of person at a time. Early birds and first rollouts are assumed in.
  const people = () => Object.keys(V1.PLANS).flatMap((plan) => Object.keys(V1.PLATFORMS).flatMap((plat) => V1.REGIONS.filter((g) => g !== "Global").map((region) => ({ plan, plat, region }))));
  const reaches = (u, p) => u.plans.includes(p.plan) && u.t.plat.includes(p.plat) && (u.t.regions.includes("Global") || u.t.regions.includes(p.region));
  const whoWords = (p) => (V1.audOf ? `${V1.PLANS[p.plan]} · ${V1.PLATFORMS[p.plat]} · ${p.region}` : "everyone"); // without the audience model everyone gets the same
  const unitWords = (u) => `${u.l.name}: ${u.ch === "home" ? `in the product (${u.items.join(", ")})` : u.items.join(", ")}${u.early ? " · early birds" : ""}${u.t.aud === "rollout" ? ` · ${u.t.rollout} first` : ""}`;
  // For each day and each week: the most one person gets, by channel and in all, and who that is.
  V1.msgLoad = (from, n, l = null) => { // with a launch: only the people it reaches
    const t0 = l && audOf(l), us = unitsIn(from, n), cap = V1.caps();
    const ps = people().filter((p) => !t0 || (t0.plans.includes(p.plan) && t0.plat.includes(p.plat) && (t0.regions.includes("Global") || t0.regions.includes(p.region))));
    const days = [...Array(n)].map((_, di) => {
      const mine = us.filter((u) => u.di === di);
      const ch = {}; CH.forEach(([c]) => { ch[c] = Math.max(0, ...ps.map((p) => mine.filter((u) => u.ch === c && reaches(u, p)).length)); });
      let best = null, top = 0;
      ps.forEach((p) => { const n2 = mine.filter((u) => reaches(u, p)).length; if (n2 > top) { top = n2; best = p; } });
      const got = best ? mine.filter((u) => reaches(u, best)) : [];
      // A channel is red only over its limit; reaching a limit of one is ordinary, so only the whole day can be amber.
      const st = (c) => (ch[c] > cap[c].day ? "over" : ch[c] && ch[c] === cap[c].day ? "full" : "");
      const all = top > cap.all.day ? "over" : top && top === cap.all.day ? "full" : "";
      const worst = all === "over" || CH.some(([c]) => st(c) === "over") ? "over" : all === "full" ? "full" : "";
      return { ch, st, total: top, all, worst, who: best, got, any: mine.length };
    });
    const weeks = [...Array(Math.ceil(n / 7))].map((_, w) => {
      const mine = us.filter((u) => u.di >= w * 7 && u.di < w * 7 + 7);
      let best = null, top = 0;
      ps.forEach((p) => { const n2 = mine.filter((u) => reaches(u, p)).length; if (n2 > top) { top = n2; best = p; } });
      return { total: top, who: best, st: top > cap.all.week ? "over" : top && top === cap.all.week ? "full" : "", got: best ? mine.filter((u) => reaches(u, best)) : [] };
    });
    return { days, weeks, cap };
  };
  /* A launch's health (v1model.js): is the most-messaged person it reaches over a limit within a week of its day, on a
     day this launch sends something? Same count as the Week, so the two never disagree. Kept until the next render. */
  let memo = {};
  AFTER.push(() => { memo = {}; });
  V1.overNear = (l, d) => {
    const key = `${l.id}|${toISO(d)}|${JSON.stringify(V1.caps())}`;
    if (key in memo) return memo[key];
    const from = addDays(d, -7), L = V1.msgLoad(from, 15, l), wk = V1.msgLoad(mondayOf(d), 7, l).weeks[0];
    const i = L.days.findIndex((x, n) => x.worst === "over" && daysFrom(TODAY, addDays(from, n)) >= 0 && x.got.some((u) => u.l.id === l.id)); // a day that's gone is history
    return (memo[key] = i >= 0 ? `Over the message limit on ${fmtDay(addDays(from, i))}` : wk && daysFrom(TODAY, addDays(mondayOf(d), 6)) >= 0 && wk.st === "over" && wk.got.some((u) => u.l.id === l.id) ? "Over the message limit that week" : null);
  };
  // The first week from today that goes over, for links that used to open the Message budget page.
  V1.firstOverWeek = () => {
    const from = mondayOf(TODAY), L = V1.msgLoad(from, AHEAD * 7);
    const w = L.weeks.findIndex((x, i) => x.st === "over" || L.days.slice(i * 7, i * 7 + 7).some((d) => d.worst === "over"));
    return addDays(from, Math.max(0, w) * 7);
  };

  /* ── The strip ── */
  const range = (mon) => {
    let from = addDays(mondayOf(TODAY), -7 * BACK), to = addDays(mondayOf(TODAY), 7 * AHEAD);
    if (daysFrom(from, mon) < 0) from = mondayOf(mon);
    if (daysFrom(addDays(mon, 7), to) < 0) to = addDays(mon, 7);
    return { from, n: daysFrom(from, to) };
  };
  /* one: a launch's own calendar (v1zzzzzz-lcal.js): { l, from, n, rows }. Its blocks lead, other launches' are
     quiet, its team work sits in the all-day row, and the counts are for the people it reaches. */
  V1.weekStrip = (mon, one = null) => {
    const { ROW, hourLabel, onDay, festOn } = V1.calParts, me = one && one.l;
    const { from, n } = one || range(mon), days = [...Array(n)].map((_, i) => addDays(from, i));
    const L = V1.msgLoad(from, n, me), cap = L.cap;
    // 17 Dec: a launch's calendar is as plain as the timeline: no Messages row and no "N of M this week" unless the
    // message budget marks are switched on (the same control the timeline follows).
    const mb = !one || S.ovMsgs === "shown";
    const apart = (g) => !!me && g.id !== me.id && !!V1.audOverlap && V1.audOverlap(me, g).kind === "none";
    const sends = days.map(() => ({}));
    LAUNCHES.filter((l) => !l.example && launchDate(l)).forEach((l) => kitFor(l).forEach((k) => {
      const c = V1.cat(k); if (c.team) return;
      if (!V1.outDate(l, k)) return;
      const at = V1.sendAt(l, k, c.where), ai = daysFrom(from, parseISO(at.iso));
      if (ai < 0 || ai >= n) return;
      (sends[ai][Math.floor(at.min / 60)] ||= []).push({ l, k, where: c.where, at });
    }));
    const { H0, H1 } = V1.calHours(sends.flatMap((x) => Object.keys(x).map(Number)));
    const now = V1.tz.now(), nowH = now.min / 60;

    const wkRow = L.weeks.map((w, i) => {
      const m = addDays(from, i * 7), e = addDays(m, 6);
      const span = `${m.getDate()}${m.getMonth() !== e.getMonth() ? ` ${MON[m.getMonth()]}` : ""} – ${e.getDate()} ${MON[e.getMonth()]}`;
      const lines = w.got.length ? w.got.map((u) => `${DOW[u.d.getDay()]} ${u.d.getDate()} · ${unitWords(u)}`) : ["Nothing goes out to anyone this week"];
      return `<div class="wx-wk ${w.st} ${sameDay(m, mondayOf(TODAY)) ? "now" : ""}" style="grid-column:span 7" ${tip(`Week of ${fmtDM(m)}`, w.total ? `Up to ${plural(w.total, "message")} for one person; the limit is ${cap.all.week} a week${w.who && V1.audOf ? ` · most for ${whoWords(w.who)}` : ""}` : "No messages this week", lines)}>
        <span class="wx-wl"><b>${span}</b>${mb ? `<span class="tnum">${w.total} of ${cap.all.week} this week</span>` : ""}</span></div>`;
    }).join("");
    const head = days.map((d) => one ? `<div class="wt-dh ${sameDay(d, TODAY) ? "today" : ""} ${daysFrom(d, TODAY) > 0 ? "past" : ""} ${sameDay(d, launchDate(me)) ? "launch" : ""}"><span>${DOW[d.getDay()]}</span><b class="tnum">${d.getDate()}</b></div>` : `<button class="wt-dh ${sameDay(d, TODAY) ? "today" : ""} ${daysFrom(d, TODAY) > 0 ? "past" : ""}" data-act="v1CalDay" data-day="${toISO(d)}" aria-label="Open ${fmtDay(d)}"><span>${DOW[d.getDay()]}</span><b class="tnum">${d.getDate()}</b></button>`).join("");
    const msgs = L.days.map((x, di) => {
      const d = days[di];
      if (one ? !x.total : !x.any) return `<div class="wx-m none" aria-hidden="true"></div>`;
      const pills = CH.filter(([c]) => x.ch[c]).map(([c, name, ic]) => `<span class="wx-mc ${x.st(c) === "over" ? "over" : ""}" aria-label="${esc(name)}: ${x.ch[c]}">${icon(ic, 12)}<b class="tnum">${x.ch[c]}</b></span>`).join("");
      const sub = `Up to ${plural(x.total, "message")} for one person; the limit is ${cap.all.day} a day${x.who && V1.audOf ? ` · most for ${whoWords(x.who)}` : ""}`;
      const lines = [...CH.filter(([c]) => x.ch[c]).map(([c, name]) => `${name}: ${x.ch[c]} of ${cap[c].day}${x.st(c) === "over" ? ", over the limit" : x.st(c) === "full" ? ", at the limit" : ""}`), ...x.got.map(unitWords)];
      const say = `aria-label="${fmtDay(d)}: up to ${plural(x.total, "message")} for one person"`;
      return one ? `<div class="wx-m ${x.worst}" role="img" ${tip(fmtDay(d), sub, lines)} ${say}>${pills}</div>` : `<button class="wx-m ${x.worst}" data-act="v1CalDay" data-day="${toISO(d)}" ${tip(fmtDay(d), sub, lines)} ${say}>${pills}</button>`;
    }).join("");
    const allDay = days.map((d) => {
      const ls = onDay(d), fs = festOn(d);
      const team = one ? one.rows.filter((x) => x.date && sameDay(x.date, d) && (x.id === "brief" || V1.cat({ id: x.id }).team)) : [];
      const teamChip = team.length ? `<a class="mg-chip lc-team" href="${team[0].go}" ${tip(fmtDay(d), "For your teams, no user sees these", team.map((x) => `${x.name}${x.late ? " (too late)" : ""}`))}><span class="mg-t">${esc(team.length === 1 ? team[0].name : `${team.length} for your teams`)}</span></a>` : "";
      return `<div class="wt-ad ${(one ? ls.some((l) => l.id === me.id) && V1.inClash && V1.inClash(me, ls) : dayClash(ls)) ? "clash" : ""}" ${one ? "" : `data-day="${toISO(d)}"`}>${ls.map((l) => {
        const others = one ? (l.id === me.id ? ls.filter((o) => o !== l) : [me]).map((o) => `With ${o.name}: ${l.id === me.id ? overlapWhy(me, o) : overlapWhy(me, l)}`) : ls.filter((o) => o !== l).map((o) => `With ${o.name}: ${overlapWhy(l, o)}`);
        const out = kitFor(l).filter((k) => { const od = V1.outDate(l, k); return od && sameDay(od, d) && !V1.cat(k).team; }).length;
        const when = V1.tz.launchWords(l);
        if (one && l.id === me.id) return `<a class="otl-tc launch wt-ld" href="#/l/${l.id}" draggable="false" aria-label="${esc(l.name)}, launch day" ${tip(l.name, `Launch day${when ? `, ${when}` : ""} · ${audWords(l)}`, [out ? `${plural(out, "touchpoint")} go out that day` : "", ...others])}><span class="otl-ic">${l.icon}</span><span class="otl-tx"><b>Launch day</b><span class="tnum">${when ? esc(when) : esc(l.name)}${sameDay(d, TODAY) ? " · Today" : ""}</span></span></a>`;
        return `<a class="mg-chip l${V1.inClash && V1.inClash(l, ls) ? " clashes" : ""}${one ? (l.id === me.id ? " me" : apart(l) ? " apart" : "") : ""}" href="#/l/${l.id}" ${one ? `draggable="false"` : `draggable="true" data-drag="${l.id}"`} aria-label="${esc(l.name)}" ${tip(l.name, `Launch day${when ? `, ${when}` : ""} · ${audWords(l)}`, [out ? `${plural(out, "touchpoint")} go out that day` : "", ...others, !one && V1.canPlan && V1.canPlan() ? "Drag to another day to move it" : ""])}><span class="mg-ic">${l.icon}</span><span class="mg-t">${esc(l.name)}</span></a>`;
      }).join("")}${fs.map((f) => V1.datedChip(f)).join("")}${teamChip}</div>`;
    }).join("");
    /* 17 Dec: a launch's calendar draws the timeline's way. Every touchpoint is its own block (name, then time), this
       launch's in ink and the other launches' greyed out; three to an hour, then "+N more", which opens the rest right
       there. An hour is as tall as its fullest day, so nothing hides behind a count. */
    const CELL = 44, CAP = 3, opened = (S.lc && S.lc.more) || {};
    const at = (di, h) => { const xs = (sends[di][h] || []).slice().sort((a, b) => (b.l.id === me.id) - (a.l.id === me.id) || apart(a.l) - apart(b.l) || a.at.min - b.at.min);
      const key = `${toISO(days[di])}:${h}`, open = !!opened[key], vis = open || xs.length <= CAP ? xs : xs.slice(0, CAP - 1);
      return { xs, vis, key, open, tog: xs.length > CAP }; };
    const hs = [...Array(H1 - H0)].map((_, i) => H0 + i);
    const rowH = hs.map((h) => !one ? ROW : Math.max(ROW, ...days.map((_, di) => { const c = at(di, h); return 4 + c.vis.length * CELL + (c.tog ? 24 : 0); })));
    const tops = rowH.reduce((a, x, i) => (a.push(i ? a[i - 1] + rowH[i - 1] : 0), a), []), bodyH = tops.length ? tops[tops.length - 1] + rowH[rowH.length - 1] : 0;
    const lines = hs.map((_, i) => `<div class="wt-h" style="top:${tops[i]}px"></div>`).join("");
    const labels = hs.map((h, i) => (i ? `<span style="top:${tops[i] - 8}px">${hourLabel(h)}</span>` : "")).join("");
    const cols = days.map((d, di) => {
      const blocks = Object.entries(sends[di]).map(([h, xs]) => {
        const block = (bs, cls = "", half = 0) => {
          const first = bs[0], more = bs.length - 1, where = [...new Set(bs.map((x) => WHERE[x.where] || "Out"))].join(", ");
          const mins = [...new Set(bs.map((x) => x.at.min))].sort((a, b) => a - b), at = mins.map((m) => V1.tz.clock(m)).join(", "), mine = V1.tz.mine(toISO(d), mins[0]);
          const late = one && bs.some((x) => x.l.id === me.id && x.k.late);
          const top = (h - H0) * ROW + (half === 2 ? ROW / 2 + 1 : 2), ht = half ? ROW / 2 - 3 : ROW - 4;
          const why = bs.some((x) => x.at.from === "launch") ? "from the launch time" : "the usual hour";
          // On the Overview a block is a card (9 Dec, after the reference): the launch's tile, then what goes out and when,
          // tinted by how the launch stands, so a glance at the week says where the trouble is.
          const card = !one, st = card ? ` card st-${V1.health(first.l).status}` : "";
          return `<a class="wt-ev ${cls}${st} ${late ? "late" : ""} ${half ? "half" : ""}" style="top:${top}px;height:${ht}px" href="#/l/${first.l.id}/plan/${first.k.id}" ${tip(`${fmtDay(d)} · ${at} ${V1.tz.code()}`, one ? [plural(bs.length, "touchpoint"), where, mine].filter(Boolean).join(" · ") : [mine, why, where, plural(bs.length, "touchpoint")].filter(Boolean).join(" · "), [...bs.map((x) => `${x.k.name}${one && x.l.id === me.id ? `${x.k.late ? " (too late)" : ""}` : ` · ${x.l.name}${one ? "" : ` · ${audWords(x.l)}`}`}`), one ? `Click to open ${first.k.name}` : ""], first.l.icon)}>
          ${card ? `<span class="wt-ic">${first.l.icon}</span><span class="wt-tx"><b class="ellipsis">${esc(first.k.name)}</b><span class="ellipsis tnum">${at}${more ? ` · +${more} more` : ` · ${esc(first.l.name)}`}</span></span>` : `<b class="ellipsis">${first.l.icon} ${half ? `${at} · ` : ""}${esc(first.k.name)}${half && more ? ` +${more}` : ""}</b>${half ? "" : `<span class="ellipsis">${at}${more ? ` · +${more} more` : ""}</span>`}`}</a>`;
        };
        if (!one) return block(xs);
        const hi = Number(h) - H0, c = at(di, Number(h));
        return c.vis.map((x, i) => { const own = x.l.id === me.id, late = own && x.k.late, t = V1.tz.clock(x.at.min);
          return `<a class="otl-tc wt-it ${own ? "me" : `oth${apart(x.l) ? " apart" : ""}`}${late ? " late" : ""}" style="top:${tops[hi] + 2 + i * CELL}px" href="#/l/${x.l.id}/plan/${x.k.id}" ${tip(x.k.name, `${fmtDay(d)} · ${t} ${V1.tz.code()} · ${WHERE[x.where] || "Out"}`, [own ? (late ? "Too late: it's ready after it goes out" : "") : `${x.l.name} · ${audWords(x.l)}`, `Click to open ${x.k.name}`], x.l.icon)}><b class="ellipsis">${own ? "" : `${x.l.icon} `}${esc(x.k.name)}</b><span class="ellipsis tnum">${t}${late ? " · late" : own ? "" : ` · ${esc(x.l.name)}`}</span></a>`; }).join("")
          + (c.tog ? `<button class="otl-tc more wt-more" style="top:${tops[hi] + 2 + c.vis.length * CELL}px" data-act="lcMore" data-k="${c.key}" aria-expanded="${c.open}">${c.open ? "Show less" : `+${c.xs.length - c.vis.length} more`}</button>` : "");
        // This launch on top, the others under it; a launch that shares none of its people is fainter still.
        const own = xs.filter((x) => x.l.id === me.id), rest = xs.filter((x) => x.l.id !== me.id).sort((a, b) => apart(a.l) - apart(b.l)), faint = rest.length && rest.every((x) => apart(x.l));
        return `${own.length ? block(own, "me", rest.length ? 1 : 0) : ""}${rest.length ? block(rest, `oth ${faint ? "apart" : ""}`, own.length ? 2 : 0) : ""}`;
      }).join("");
      const nowLine = sameDay(d, now.d) && nowH >= H0 && nowH < H1 ? `<i class="wt-now" style="top:${tops[Math.floor(nowH) - H0] + (nowH % 1) * rowH[Math.floor(nowH) - H0]}px"></i>` : "";
      return `<div class="wt-col ${sameDay(d, TODAY) ? "today" : ""} ${one && sameDay(d, launchDate(me)) ? "launch" : ""} ${d.getDay() === 1 ? "wk0" : ""}">${blocks}${nowLine}</div>`;
    }).join("");
    return `<div class="wt wx${one ? " wx-one" : ""}" style="--n:${n}" data-from="${toISO(from)}" data-h0="${H0}" ${one ? `data-own="${me.id}"` : ""}>
      <div class="wx-sc" data-scroll="wx:${one ? `${me.id}:` : ""}${toISO(from)}:${n}" ${one ? `tabindex="0" role="region" aria-label="${esc(me.name)} and other launches, week by week"` : ""}>
        <div class="wx-hd">
          <div class="wx-row wx-wkr"><div class="wt-g wx-gl"></div>${mb ? wkRow : wkRow.replace(/ data-t(lo|h|s|l|i)="[^"]*"/g, "")}</div>
          <div class="wx-row wt-top">${V1.tzCell(toISO(one ? launchDate(me) : TODAY))}${head}</div>
          ${mb ? `<div class="wx-row wx-mr"><div class="wt-g wx-gl" title="What the most-messaged person gets that day">${icon("inbox", 14)}<span>Messages</span></div>${msgs}</div>` : ""}
          <div class="wx-row wt-adrow"><div class="wt-g wt-adl">all-day</div>${allDay}</div>
        </div>
        <div class="wx-row wt-body" style="height:${bodyH}px">${lines}<div class="wt-g wx-gut">${labels}</div>${cols}</div>
      </div>
    </div>`;
  };

  ACT.lcMore = (el) => { S.lc.more ||= {}; S.lc.more[el.dataset.k] = !S.lc.more[el.dataset.k]; }; // S.lc.open is the day it opens on

  /* ── Moving through it ── */
  const colW = (sc) => { const c = sc.querySelector(".wt-col"); return c ? c.getBoundingClientRect().width : 1; };
  const goTo = (iso, smooth) => {
    const sc = document.querySelector(".wx-sc"), wx = document.querySelector(".wx"); if (!sc || !wx) return false;
    const di = daysFrom(parseISO(wx.dataset.from), parseISO(iso)), n = Number(wx.style.getPropertyValue("--n"));
    if (di < 0 || di > n - 1 || colW(sc) < 2) return false; // hidden (a phone with the calendar closed): try again when shown
    sc.scrollTo({ left: di * colW(sc), behavior: smooth ? "smooth" : "auto" });
    return true;
  };
  const titleFor = (d) => `<b>${MON_LONG[d.getMonth()]}</b> ${d.getFullYear()}`;
  const follow = (sc) => {
    const wx = sc.closest(".wx"), from = parseISO(wx.dataset.from), w = colW(sc);
    if (w < 2) return;
    const first = addDays(from, Math.round(sc.scrollLeft / w)), mid = addDays(first, Math.floor(sc.clientWidth / w / 2));
    if (wx.dataset.own) { S.lc.week = toISO(mondayOf(first)); const t = document.querySelector(".lc-title"); if (t) t.innerHTML = titleFor(mid); return; }
    S.vcal.week = toISO(mondayOf(first));
    const t = document.querySelector(".vc .vc-title"); if (t) t.innerHTML = titleFor(mid);
  };
  AFTER.push(() => {
    const sc = document.querySelector(".wx-sc");
    // A calendar that isn't on the page forgets it was placed, so coming back to it goes to its week again (30 Nov:
    // it came back at the strip's start, two weeks ago).
    if (!sc || sc.closest(".wx").dataset.own) S.vcal.wxKey = null;
    if (!sc || !sc.closest(".wx").dataset.own) S.lc && (S.lc.key = null);
    if (!sc) return;
    const key = sc.dataset.scroll, h0 = Number(sc.closest(".wx").dataset.h0);
    if (sc.closest(".wx").dataset.own) { // a launch's own calendar keeps its own place; the Overview's stays where it was
      if (S.lc.key !== key) { S.lc.key = key; S.lc.go = S.lc.go || (S.lc.week === S.lc.home ? S.lc.open : S.lc.week); sc.scrollTop = (8 - h0) * V1.calParts.ROW - 12; }
      if (S.lc.go && goTo(S.lc.go, false)) S.lc.go = null;
      if (!sc.dataset.on) { sc.dataset.on = "1"; let raf = 0; sc.addEventListener("scroll", () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => follow(sc)); }, { passive: true }); }
      return follow(sc);
    }
    if (S.vcal.wxKey !== key) { S.vcal.wxKey = key; S.vcal.wxGo = S.vcal.wxGo || S.vcal.week; sc.scrollTop = (8 - h0) * V1.calParts.ROW - 12; }
    if (S.vcal.wxGo && goTo(S.vcal.wxGo, false)) S.vcal.wxGo = null;
    if (!sc.dataset.on) { sc.dataset.on = "1"; let raf = 0; sc.addEventListener("scroll", () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => follow(sc)); }, { passive: true }); }
    follow(sc);
  });
  V1.wxGoTo = goTo;
  const scrolling = () => S.vcal.mode === "week" && S.wkLook !== "fixed" && document.querySelector(".wx-sc");
  const prevShift = ACT.v1CalShift;
  ACT.v1CalShift = (el) => {
    if (!scrolling()) return prevShift(el);
    const to = toISO(addDays(parseISO(S.vcal.week), 7 * Number(el.dataset.by)));
    S.vcal.week = to;
    if (goTo(to, true)) return false;
    S.vcal.wxGo = to; // past the strip's ends: draw a longer one
  };
  const prevToday = ACT.v1CalToday;
  ACT.v1CalToday = (el) => { prevToday(el); if (!scrolling()) return; if (goTo(S.vcal.week, true)) return false; S.vcal.wxGo = S.vcal.week; };
  const prevWeek = ACT.v1CalWeek;
  ACT.v1CalWeek = (el) => { prevWeek(el); S.vcal.wxGo = S.vcal.week; };
  const prevMode = ACT.v1CalMode;
  ACT.v1CalMode = (el) => { prevMode(el); if (S.vcal.mode === "week") S.vcal.wxGo = S.vcal.week; };
  // From anywhere (Needs action's "Over the message limit"): the Overview, its Week, that week.
  ACT.v1GoWeek = (el) => {
    const w = el.dataset.week || toISO(V1.firstOverWeek());
    Object.assign(S.vcal, { mode: "week", week: w, wxGo: w }); S.phCal = true; // a phone opens its calendar too
    if (location.hash !== "#/launches") { location.hash = "#/launches"; return false; }
  };

  /* ── The Message budget page, retired: its links land on the Overview's week; ⌘K › Calendar can show it again ── */
  S.mbPage ||= store.get("mbPage") === "page" ? "page" : "week";
  const prevBudget = SCREENS.budget;
  SCREENS.budget = (r) => {
    if (!isV1() || S.mbPage === "page") return prevBudget(r);
    const w = toISO(V1.firstOverWeek());
    Object.assign(S.vcal, { mode: "week", week: w, wxGo: w }); S.phCal = true;
    setTimeout(() => { location.replace("#/launches"); }, 0);
    return `<div class="page v1p"></div>`;
  };
})();
