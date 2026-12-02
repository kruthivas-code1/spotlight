/* A launch's Plan › Calendar (30 Nov): the Overview's scrolling Week, for this launch. It opens on the launch week.
   This launch's blocks are ink, other launches' are quiet, and the ones that share none of its people are fainter.
   Team work, which no user sees, is in the all-day row. The Messages row and the week band count what one person
   this launch reaches gets from everything, so they follow the same rule as the Overview. It replaced With other
   launches as the Plan's second view; S.lpCal (⌘K) is cal, timeline or both. */
(() => {
  if (typeof V1 === "undefined" || !V1.calParts) return;
  S.lpCal ||= ["timeline", "both"].includes(store.get("lpCal")) ? store.get("lpCal") : "cal";
  S.lc ||= { week: null, go: null, key: null, home: null };
  const span = (l, rows) => {
    const d = launchDate(l), all = [d, ...rows.filter((x) => x.date).map((x) => x.date)];
    const from = addDays(mondayOf(new Date(Math.min(...all.map(Number)))), -7);
    const n = Math.max(21, (Math.floor(daysFrom(from, new Date(Math.max(...all.map(Number)))) / 7) + 2) * 7);
    return { from, n };
  };
  V1.launchCal = (l, rows) => {
    const d = launchDate(l), { from, n } = span(l, rows), home = toISO(mondayOf(d)), open = innerWidth < 768 ? toISO(addDays(d, -1)) : home; // three days fit on a phone
    if (S.lc.id !== l.id || S.lc.home !== home) Object.assign(S.lc, { id: l.id, home, open, week: home, go: open, key: null });
    const when = V1.tz.launchWords(l), m = parseISO(S.lc.week);
    return `<section class="card lc">
      <div class="lc-head"><h2 class="lc-title"><b>${MON_LONG[m.getMonth()]}</b> ${m.getFullYear()}</h2>
        <span class="lc-when">${l.rollout ? `Rolling out since ${fmtDay(d)}` : daysFrom(TODAY, d) < 0 ? `Launched ${fmtDay(d)}` : `Launches ${fmtDay(d)}`}${when ? `, ${esc(when)}` : ""}</span><span class="grow"></span>
        <div class="vc-nav"><button data-act="v1LcShift" data-by="-1" aria-label="Previous week">${icon("chevL", 16)}</button><button data-act="v1LcHome">Launch week</button><button data-act="v1LcShift" data-by="1" aria-label="Next week">${icon("chevR", 16)}</button></div></div>
      <div class="lc-body">${V1.weekStrip(m, { l, from, n, rows })}</div>
      <div class="vc-key lc-key"><span><i class="lc-k me"></i>This launch</span><span><i class="lc-k oth"></i>Other launches</span><span><i class="lc-k apart"></i>Different people</span><span><i class="lc-k team-k"></i>For your teams</span><span><i class="kc"></i>Same people, same day</span><span class="vc-note">All times ${V1.tz.code()}</span></div>
    </section>`;
  };
  const go = (iso) => { const wx = document.querySelector(".wx-one"); if (!wx) return false; const last = addDays(parseISO(wx.dataset.from), Number(wx.style.getPropertyValue("--n")) - 7), first = parseISO(wx.dataset.from);
    const to = new Date(Math.min(+last, Math.max(+first, +parseISO(iso)))); S.lc.week = toISO(mondayOf(to)); V1.wxGoTo(toISO(to), true); return false; };
  ACT.v1LcShift = (el) => go(toISO(addDays(parseISO(S.lc.week), 7 * Number(el.dataset.by))));
  ACT.v1LcHome = () => go(S.lc.open);
  const prev = ACT.v1LpView2;
  ACT.v1LpView2 = (el) => { prev(el); if (el.dataset.v === "cal") { S.tlMode[`plan-${el.dataset.id}`] = "cal"; Object.assign(S.lc, { id: null }); } };
})();
/* A launch that's rolling out has no launch day, only how many days it's been out, so its Plan had no Calendar (2 Dec).
   While its Plan draws, it borrows the day it went out (day 1 of the rollout); nothing is saved, so the rest of the app
   still says "1/16" and "rolling out". */
(() => {
  if (typeof V1 === "undefined") return;
  const prev = SCREENS.launch;
  SCREENS.launch = (r) => {
    const l = launchById(r.id);
    if (!isV1() || !l || !l.rollout || launchDate(l) || !l.day || !["plan", "preview", "content"].includes(r.tab)) return prev(r);
    S.dates[l.id] = toISO(addDays(TODAY, 1 - l.day));
    try { return prev(r); } finally { delete S.dates[l.id]; }
  };
})();
