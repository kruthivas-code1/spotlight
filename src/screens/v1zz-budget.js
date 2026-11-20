/* Message budget, as weeks rather than a calendar. The question it answers is how much one person hears from
   us, so each week is a row with its load: a bar per day (one block per launch message, red past one a day)
   and the week's count against three. Pick a week and the panel names every message, day by day, with what the
   queue would do. Weeks with nothing fold into one quiet line. Same data and queue as before. */
(() => {
  const COH = { early: "Signed up early", everyone: "Everyone else" };
  const WEEKS = 8, DAY_MAX = 1, WEEK_MAX = 3;
  const base = SCREENS.budget;
  SCREENS.budget = (r) => {
    if (!isV1() || V1.none()) return base(r);
    const { cohort, queued } = S.budget;
    const start = mondayOf(TODAY);
    const { per, summary, us } = V1.budgetStats(cohort, queued, start, 7 * WEEKS);
    const weeks = [...Array(WEEKS)].map((_, w) => {
      const mon = addDays(start, w * 7), days = [...Array(7)].map((_, i) => { const d = addDays(mon, i); return { d, xs: per[toISO(d)] || [] }; });
      const total = days.reduce((n, x) => n + x.xs.length, 0), overDays = days.filter((x) => x.xs.length > DAY_MAX).length;
      const launches = [...new Map(days.flatMap((x) => x.xs.map((u) => [u.l.id, u.l]))).values()];
      return { w, mon, days, total, overDays, over: total > WEEK_MAX || overDays > 0, launches };
    });
    const daysOver = weeks.reduce((n, wk) => n + wk.overDays, 0), weeksOver = weeks.filter((wk) => wk.total > WEEK_MAX).length;
    const moved = us.filter((u) => u.moved && daysFrom(start, u.at) >= 0).length;
    const selW = S.budget.week != null ? S.budget.week : (weeks.find((wk) => wk.over) || weeks[0]).w;
    const sel = weeks[selW];
    const wkName = (wk) => (wk.w === 0 ? "This week" : wk.w === 1 ? "Next week" : `Week of ${fmtDM(wk.mon)}`);
    const range = (wk) => `${fmtDM(wk.mon)} – ${fmtDM(addDays(wk.mon, 6))}`;
    const bars = (wk) => `<span class="mb-bars" aria-hidden="true">${wk.days.map(({ d, xs }) => `<span class="mb-day ${xs.length > DAY_MAX ? "over" : ""} ${sameDay(d, TODAY) ? "today" : ""} ${daysFrom(d, TODAY) > 0 ? "past" : ""}"><span class="mb-stack">${xs.slice(0, 4).map((u) => `<i class="${u.moved ? "moved" : ""}"></i>`).join("")}</span><b>${DOW[d.getDay()][0]}</b></span>`).join("")}</span>`;
    const meter = (wk) => `<span class="mb-meter ${wk.total > WEEK_MAX ? "over" : ""}"><b class="tnum">${wk.total}<small> of ${WEEK_MAX}</small></b><span class="mb-track"><span style="width:${Math.min(100, (wk.total / WEEK_MAX) * 100)}%"></span></span></span>`;
    // Weeks with nothing fold into one line, so the list is about the busy ones.
    const rows = []; let quiet = [];
    const flush = () => { if (quiet.length) rows.push(`<div class="mb-quiet">${icon("check", 14)} No launch messages · ${fmtDM(quiet[0].mon)} – ${fmtDM(addDays(quiet[quiet.length - 1].mon, 6))}</div>`); quiet = []; };
    for (const wk of weeks) {
      if (!wk.total && wk.w !== selW) { quiet.push(wk); continue; }
      flush();
      rows.push(`<button class="mb-wk ${wk.w === selW ? "on" : ""} ${wk.over ? "over" : ""}" data-act="mbWeek" data-w="${wk.w}" aria-pressed="${wk.w === selW}">
        <span class="mb-wl"><b>${wkName(wk)}</b><span>${range(wk)}</span></span>
        ${bars(wk)}
        ${meter(wk)}
        <span class="mb-ls">${wk.launches.map((l) => `<span title="${esc(l.name)}">${l.icon}</span>`).join("") || `<i>Quiet</i>`}</span>
      </button>`);
    }
    flush();
    // The week's detail: each day with messages, named; the rule broken, said plainly, with the fix.
    const dayBlocks = sel.days.filter((x) => x.xs.length).map(({ d, xs }) => `<div class="mb-dd ${xs.length > DAY_MAX ? "over" : ""}">
        <div class="mb-ddh"><b>${fmtDay(d)}</b><span>${xs.length > DAY_MAX ? `${xs.length} on one day, the limit is ${DAY_MAX}` : "1 message"}</span></div>
        ${xs.map((u, i) => `<a class="mb-u ${u.moved ? "moved" : ""}" href="#/l/${u.l.id}/preview"><span class="tile">${u.l.icon}</span><span class="grow"><b>${esc(u.l.name)}</b>
          <span class="mb-tps">${u.tps.map((t) => `<span class="chip">${icon(WHERE[t.where].icon, 12)}&nbsp;${esc(t.name)}${t.draft ? " · Draft" : ""}</span>`).join("")}</span>
          ${u.moved ? `<span class="mb-mv">Moved by the queue from ${fmtDay(u.date)}</span>` : xs.length > DAY_MAX && i > 0 && !queued ? `<span class="mb-mv warn">The queue would move this to the next free day</span>` : ""}</span></a>`).join("")}
      </div>`).join("");
    const sum = summary.filter((u) => daysFrom(sel.mon, u.date) >= 0 && daysFrom(u.date, addDays(sel.mon, 6)) >= 0);
    const banner = sel.over && !queued
      ? V1.nlBanner({ tone: "bad", ic: "inbox", title: sel.total > WEEK_MAX ? `${sel.total} messages this week, the limit is ${WEEK_MAX}` : `${plural(sel.overDays, "day")} with more than one message`, text: "The queue keeps each launch day, moves the rest to the next free day that week, and puts what doesn't fit into the weekly summary.", action: `<button class="btn sm" data-act="v1Queue">Turn on the queue</button>` })
      : queued && (sel.days.some((x) => x.xs.some((u) => u.moved)) || sum.length) ? V1.nlBanner({ tone: "ok", ic: "check", title: "The queue is on for this week", text: `${plural(sel.days.reduce((n, x) => n + x.xs.filter((u) => u.moved).length, 0), "message")} moved${sum.length ? `, ${sum.length} into the weekly summary` : ""}. Each move is logged on its launch.` }) : "";
    return `<div class="page v1p">
      ${V1.head({ title: "Message budget", meta: `How much one person hears from us: at most ${DAY_MAX} launch message a day and ${WEEK_MAX} a week.` })}
      <div class="mb-bar">
        <span class="seg" role="group" aria-label="Who">${Object.entries(COH).map(([k, v]) => `<button data-act="v1Cohort" data-c="${k}" aria-pressed="${k === cohort}">${v}</button>`).join("")}</span>
        <label class="mb-q"><span class="sw"><input type="checkbox" role="switch" data-in="v1QueueTick" ${queued ? "checked" : ""} aria-label="Hold extra messages"><i></i></span><span><b>Hold extra messages</b><i>Move what's over the limit, as the rule says</i></span></label>
      </div>
      <section class="nl-card mb-stats">
        <span><i>Days over ${DAY_MAX}</i><b class="tnum ${daysOver ? "bad" : ""}">${daysOver}</b></span>
        <span><i>Weeks over ${WEEK_MAX}</i><b class="tnum ${weeksOver ? "bad" : ""}">${weeksOver}</b></span>
        <span><i>Moved by the queue</i><b class="tnum">${queued ? moved : "–"}</b></span>
        <span><i>Into the weekly summary</i><b class="tnum">${queued ? summary.length : "–"}</b></span>
      </section>
      <div class="mb-grid">
        <section class="nl-card mb-list"><div class="mb-h"><b>Next ${WEEKS} weeks</b><span>For ${COH[cohort].toLowerCase()}</span></div>${rows.join("")}
          <div class="n3g-key"><span><i class="k-msg"></i>A launch message</span><span><i class="k-msg over"></i>Over one a day</span>${queued ? `<span><i class="k-msg moved"></i>Moved by the queue</span>` : ""}</div></section>
        <section class="nl-card mb-detail"><div class="mb-h"><b>${wkName(sel)}</b><span>${range(sel)} · ${plural(sel.total, "message")}</span></div>
          ${banner ? `<div class="mb-bn">${banner}</div>` : ""}
          ${dayBlocks || `<p class="mb-none">${icon("check", 16)} Nothing reaches ${COH[cohort].toLowerCase()} this week.</p>`}
          ${sum.length ? `<div class="mb-dd"><div class="mb-ddh"><b>Into the weekly summary</b></div>${sum.map((u) => `<div class="mb-u"><span class="tile">${u.l.icon}</span><span class="grow"><b>${esc(u.l.name)}</b><span class="mb-mv">${esc(u.tps.map((t) => t.name).join(", "))}, from ${fmtDay(u.date)}</span></span></div>`).join("")}</div>` : ""}
        </section>
      </div>
    </div>`;
  };
  ACT.mbWeek = (el) => { S.budget.week = Number(el.dataset.w); };
  // Another person, another load: the panel goes back to their busiest week.
  const cohortOnce = ACT.v1Cohort;
  ACT.v1Cohort = (el) => { S.budget.week = null; return cohortOnce(el); };
})();
