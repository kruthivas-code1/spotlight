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
  const tip = (title, sub, lines = []) => `data-tlo="1" data-th="${esc(title)}" data-ts="${esc(sub)}" data-tl="${esc(lines.filter(Boolean).join("\n"))}"`;
  const hh = (h) => `${h % 12 || 12}${h < 12 ? " AM" : h === 12 ? "" : " PM"}`.replace(/^12$/, "Midday");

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
  V1.msgLoad = (from, n) => {
    const us = unitsIn(from, n), ps = people(), cap = V1.caps();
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
  V1.weekStrip = (mon) => {
    const { SEND_AT, H0, H1, ROW, hourLabel, onDay, festOn } = V1.calParts;
    const { from, n } = range(mon), days = [...Array(n)].map((_, i) => addDays(from, i));
    const L = V1.msgLoad(from, n), cap = L.cap;
    const sends = days.map(() => ({}));
    LAUNCHES.filter((l) => !l.example && launchDate(l)).forEach((l) => kitFor(l).forEach((k) => {
      const c = V1.cat(k); if (c.team) return;
      const d = V1.outDate(l, k), di = d ? daysFrom(from, d) : -1;
      if (di < 0 || di >= n) return;
      const h = SEND_AT[c.where] ?? 10;
      (sends[di][h] ||= []).push({ l, k, where: c.where });
    }));
    const now = new Date(), nowH = now.getHours() + now.getMinutes() / 60;

    const wkRow = L.weeks.map((w, i) => {
      const m = addDays(from, i * 7), e = addDays(m, 6);
      const span = `${m.getDate()}${m.getMonth() !== e.getMonth() ? ` ${MON[m.getMonth()]}` : ""} – ${e.getDate()} ${MON[e.getMonth()]}`;
      const lines = w.got.length ? w.got.map((u) => `${DOW[u.d.getDay()]} ${u.d.getDate()} · ${unitWords(u)}`) : ["Nothing goes out to anyone this week"];
      return `<div class="wx-wk ${w.st} ${sameDay(m, mondayOf(TODAY)) ? "now" : ""}" style="grid-column:span 7" ${tip(`Week of ${fmtDM(m)}`, w.total ? `Up to ${plural(w.total, "message")} for one person; the limit is ${cap.all.week} a week${w.who && V1.audOf ? ` · most for ${whoWords(w.who)}` : ""}` : "No messages this week", lines)}>
        <span class="wx-wl"><b>${span}</b><span class="tnum">${w.total} of ${cap.all.week} this week</span></span></div>`;
    }).join("");
    const head = days.map((d) => `<button class="wt-dh ${sameDay(d, TODAY) ? "today" : ""} ${daysFrom(d, TODAY) > 0 ? "past" : ""}" data-act="v1CalDay" data-day="${toISO(d)}" aria-label="Open ${fmtDay(d)}"><span>${DOW[d.getDay()]}</span><b class="tnum">${d.getDate()}</b></button>`).join("");
    const msgs = L.days.map((x, di) => {
      const d = days[di];
      if (!x.any) return `<div class="wx-m none" aria-hidden="true"></div>`;
      const pills = CH.filter(([c]) => x.ch[c]).map(([c, name, ic]) => `<span class="wx-mc ${x.st(c) === "over" ? "over" : ""}" aria-label="${esc(name)}: ${x.ch[c]}">${icon(ic, 12)}<b class="tnum">${x.ch[c]}</b></span>`).join("");
      const sub = `Up to ${plural(x.total, "message")} for one person; the limit is ${cap.all.day} a day${x.who && V1.audOf ? ` · most for ${whoWords(x.who)}` : ""}`;
      const lines = [...CH.filter(([c]) => x.ch[c]).map(([c, name]) => `${name}: ${x.ch[c]} of ${cap[c].day}${x.st(c) === "over" ? ", over the limit" : x.st(c) === "full" ? ", at the limit" : ""}`), ...x.got.map(unitWords)];
      return `<button class="wx-m ${x.worst}" data-act="v1CalDay" data-day="${toISO(d)}" ${tip(fmtDay(d), sub, lines)} aria-label="${fmtDay(d)}: up to ${plural(x.total, "message")} for one person">${pills}</button>`;
    }).join("");
    const allDay = days.map((d) => {
      const ls = onDay(d), fs = festOn(d);
      return `<div class="wt-ad ${dayClash(ls) ? "clash" : ""}" data-day="${toISO(d)}">${ls.map((l) => {
        const others = ls.filter((o) => o !== l).map((o) => `With ${o.name}: ${overlapWhy(l, o)}`);
        const out = kitFor(l).filter((k) => { const od = V1.outDate(l, k); return od && sameDay(od, d) && !V1.cat(k).team; }).length;
        return `<a class="mg-chip l${V1.inClash && V1.inClash(l, ls) ? " clashes" : ""}" href="#/l/${l.id}" draggable="true" data-drag="${l.id}" aria-label="${esc(l.name)}" ${tip(l.name, `Launch day · ${audWords(l)}`, [out ? `${plural(out, "touchpoint")} go out that day` : "", ...others, V1.canPlan && V1.canPlan() ? "Drag to another day to move it" : ""])}><span class="mg-ic">${l.icon}</span><span class="mg-t">${esc(l.name)}</span></a>`;
      }).join("")}${fs.map((f) => V1.datedChip(f)).join("")}</div>`;
    }).join("");
    const lines = [...Array(H1 - H0)].map((_, i) => `<div class="wt-h" style="top:${i * ROW}px"></div>`).join("");
    const labels = [...Array(H1 - H0)].map((_, i) => (i ? `<span style="top:${i * ROW - 8}px">${hourLabel(H0 + i)}</span>` : "")).join("");
    const cols = days.map((d, di) => {
      const blocks = Object.entries(sends[di]).map(([h, xs]) => {
        const first = xs[0], more = xs.length - 1, where = [...new Set(xs.map((x) => WHERE[x.where] || "Out"))].join(", ");
        return `<a class="wt-ev" style="top:${(h - H0) * ROW + 2}px;height:${ROW - 4}px" href="#/l/${first.l.id}/plan/${first.k.id}" ${tip(`${fmtDay(d)} · ${hh(+h)}`, `${where} · ${plural(xs.length, "touchpoint")}`, xs.map((x) => `${x.k.name} · ${x.l.name} · ${audWords(x.l)}`))}>
          <b class="ellipsis">${first.l.icon} ${esc(first.k.name)}</b><span class="ellipsis">${more ? `+${more} more · ` : ""}${String(h).padStart(2, "0")}:00</span></a>`;
      }).join("");
      const nowLine = sameDay(d, TODAY) && nowH >= H0 && nowH < H1 ? `<i class="wt-now" style="top:${(nowH - H0) * ROW}px"></i>` : "";
      return `<div class="wt-col ${sameDay(d, TODAY) ? "today" : ""} ${d.getDay() === 1 ? "wk0" : ""}">${blocks}${nowLine}</div>`;
    }).join("");
    return `<div class="wt wx" style="--n:${n}" data-from="${toISO(from)}">
      <div class="wx-sc" data-scroll="wx:${toISO(from)}:${n}">
        <div class="wx-hd">
          <div class="wx-row wx-wkr"><div class="wt-g wx-gl"></div>${wkRow}</div>
          <div class="wx-row wt-top"><div class="wt-g"></div>${head}</div>
          <div class="wx-row wx-mr"><div class="wt-g wx-gl" title="What the most-messaged person gets that day">${icon("inbox", 14)}<span>Messages</span></div>${msgs}</div>
          <div class="wx-row wt-adrow"><div class="wt-g wt-adl">all-day</div>${allDay}</div>
        </div>
        <div class="wx-row wt-body" style="height:${(H1 - H0) * ROW}px">${lines}<div class="wt-g wx-gut">${labels}</div>${cols}</div>
      </div>
    </div>`;
  };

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
    S.vcal.week = toISO(mondayOf(first));
    const t = document.querySelector(".vc .vc-title"); if (t) t.innerHTML = titleFor(mid);
  };
  AFTER.push(() => {
    const sc = document.querySelector(".wx-sc"); if (!sc) return;
    const key = sc.dataset.scroll;
    if (S.vcal.wxKey !== key) { S.vcal.wxKey = key; S.vcal.wxGo = S.vcal.wxGo || S.vcal.week; sc.scrollTop = (8 - V1.calParts.H0) * V1.calParts.ROW - 12; }
    if (S.vcal.wxGo && goTo(S.vcal.wxGo, false)) S.vcal.wxGo = null;
    if (!sc.dataset.on) { sc.dataset.on = "1"; let raf = 0; sc.addEventListener("scroll", () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => follow(sc)); }, { passive: true }); }
    follow(sc);
  });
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
