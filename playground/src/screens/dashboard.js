/* Launches: every launch among the festivals, a week at a time, with the weekly report and what needs the pod beside it. */

const STRIP_START = mondayOf(TODAY);
const STRIP_WEEKS = 12;
const LAST_DAY = new Date(2027, 0, 31);

function weekDots(mon) {
  const end = addDays(mon, 6);
  const inWeek = (d) => d && d >= mon && d <= end;
  const ours = LAUNCHES.filter((l) => inWeek(launchDate(l))).length;
  const fest = FESTIVALS.filter((f) => inWeek(parseISO(f.date))).length;
  return `${'<i class="d"></i>'.repeat(ours)}${'<i class="d fest"></i>'.repeat(fest)}`;
}

function rangeTitle(mon) {
  const end = addDays(mon, 6);
  if (mon.getMonth() === end.getMonth()) return `${mon.getDate()} – ${end.getDate()} ${MON_LONG[mon.getMonth()]} ${end.getFullYear()}`;
  const y = mon.getFullYear() === end.getFullYear() ? "" : ` ${mon.getFullYear()}`;
  return `${mon.getDate()} ${MON_LONG[mon.getMonth()]}${y} – ${end.getDate()} ${MON_LONG[end.getMonth()]} ${end.getFullYear()}`;
}

function launchCell(l, compact) {
  return `<a class="cal-launch" href="#/l/${l.id}/plan">
    <span class="tile">${l.icon}</span>
    <b>${esc(l.name)}</b>
    ${levelChip(l)}
  </a>`;
}

function weekGrid(mon) {
  const days = [...Array(7)].map((_, i) => addDays(mon, i));
  const cols = days.map((d) => {
    const iso = toISO(d);
    const ls = LAUNCHES.filter((l) => sameDay(launchDate(l), d));
    const fs = FESTIVALS.filter((f) => f.date === iso);
    const c = conflicts().find((x) => x.iso === iso);
    const isToday = sameDay(d, TODAY);
    const past = daysFrom(d, TODAY) > 0;
    let clash = "";
    if (c && !c.resolved) {
      clash = `<div class="clash"><span class="dot"></span><p>${c.launches.length} on one day: each user sees one</p>
        <a class="btn sm" href="#/l/${c.launches[0].id}/plan">Resolve</a></div>`;
    } else if (c) {
      clash = `<p class="clash-ok faint">${esc(c.launches[0].name)} first</p>`;
    }
    return `<div class="cal-day ${isToday ? "today" : ""} ${past ? "past" : ""}">
      <div class="cal-date"><span>${DOW[d.getDay()]}</span><b>${d.getDate()}</b></div>
      ${fs.map((f) => `<p class="cal-fest"><span class="dot"></span>${esc(f.name)}</p>`).join("")}
      ${ls.map((l) => launchCell(l)).join("")}
      ${clash}
    </div>`;
  }).join("");
  return `<div class="cal-week hscroll" data-scroll="calweek:${toISO(mon)}" data-week="${toISO(mon)}">${cols}</div>`;
}

function agenda() {
  const items = [
    ...LAUNCHES.filter((l) => launchDate(l) && !l.example).map((l) => ({ d: launchDate(l), l })),
    ...FESTIVALS.map((f) => ({ d: parseISO(f.date), f })),
  ].filter((x) => daysFrom(TODAY, x.d) >= 0 && x.d <= LAST_DAY);
  const rank = (x) => (x.l ? LAUNCHES.indexOf(x.l) : 100 + FESTIVALS.indexOf(x.f));
  items.sort((a, b) => a.d - b.d || rank(a) - rank(b));
  let lastWeek = "";
  const rows = items.map((x) => {
    const wk = toISO(mondayOf(x.d));
    const head = wk !== lastWeek ? `<h4 class="ag-week">${esc(rangeTitle(mondayOf(x.d)))}</h4>` : "";
    lastWeek = wk;
    const body = x.l
      ? `<a class="ag-row" href="#/l/${x.l.id}/plan"><span class="ag-date tnum">${fmtDay(x.d)}</span><span class="tile">${x.l.icon}</span><b class="grow ellipsis">${esc(x.l.name)}</b>${levelChip(x.l)}</a>`
      : `<div class="ag-row fest"><span class="ag-date tnum">${fmtDay(x.d)}</span><span class="tile"><span class="dot"></span></span><span class="grow">${esc(x.f.name)} <span class="faint">· ${esc(x.f.where)}</span></span></div>`;
    return head + body;
  }).join("");
  return `<div class="agenda" data-scroll="agenda">${rows}</div>`;
}

function noDate() {
  const ls = LAUNCHES.filter((l) => !launchDate(l) && !l.example);
  if (!ls.length) return "";
  return `<div class="nodate"><h4>No date yet</h4><div class="nodate-row hscroll">${ls.map((l) => `
    <a class="nodate-item" href="#/l/${l.id}/plan"><span class="tile">${l.icon}</span>
      <span class="grow"><b>${esc(l.name)}</b><span class="row" style="gap:6px;margin-top:4px">${levelChip(l)}${l.rollout ? `<span class="muted">Rolling out, at ${esc(l.rollout)}</span>` : ""}</span></span></a>`).join("")}
  </div></div>`;
}

function reportCard() {
  const rep = nextReport();
  const pill = (label, n) => `<button class="pill" data-act="modal" data-modal="report">${label} <b>${n}</b></button>`;
  return `<section class="card">
    <div class="card-head" style="border:0;padding-bottom:12px"><div><h2>Weekly report</h2>
      <p>${DOW_LONG[rep.getDay()]} ${fmtDM(rep)}, 9:00 · to ${REPORT_TO.join(", ")}</p></div>
      <button class="btn" data-act="modal" data-modal="report">Preview</button></div>
    <div class="pills">${pill("Live now", outNow().length)}${pill("Coming in the next two weeks", comingSoon().length)}${pill("Below target", belowTarget().length)}${pill("Late", needsYou().length)}</div>
  </section>`;
}

function needsCard() {
  const items = hook("needsItems", needsYou()) || needsYou();
  const launches = new Set(items.map((i) => i.launch.id)).size;
  return `<section class="card needs">
    <div class="card-head"><div><h2>Needs you</h2><p>${items.length ? `${items.length} across ${plural(launches, "launch", "launches")}` : "Nothing yet"}${hook("needsSub") || ""}</p></div>${hook("needsRole") || ""}</div>
    <div class="needs-list" data-scroll="needs">${items.length ? items.map((k) => `
      <a class="need" href="#/l/${k.launch.id}/kit/${k.id}">
        <span class="tile">${k.launch.icon}</span>
        <span class="grow"><b>${esc(k.name)}</b><span class="late-ink ellipsis">${esc(k.launch.name)} · Late since ${fmtDay(k.due)} · ${esc(k.owner)}</span>${hook("needBadge", k) || ""}</span>
      </a>`).join("") : `<p class="muted" style="padding:20px 22px">${LAUNCHES.length ? "Nothing late. Every kit item is on time." : "Late kit items from your launches show here."}</p>`}
    </div>
  </section>`;
}

SCREENS.launches = () => {
  const mon = parseISO(S.cal.week);
  const dated = datedLaunches().filter((l) => launchDate(l) <= LAST_DAY);
  const next = datedLaunches().filter((l) => launchDate(l) > TODAY).sort((a, b) => launchDate(a) - launchDate(b))[0];
  const strip = [...Array(STRIP_WEEKS)].map((_, i) => {
    const w = addDays(STRIP_START, i * 7);
    const on = sameDay(w, mon);
    return `<button class="strip-wk ${on ? "on" : ""}" data-act="week" data-week="${toISO(w)}" aria-pressed="${on}">
      <span>${fmtDM(w)}</span><span class="dots">${weekDots(w)}</span></button>`;
  }).join("");
  const isWeek = S.cal.view === "week";
  return `<div class="page dash">
    <div class="page-head">
      <div><h1>Good morning, ToF pod</h1>
        <p class="sub">${LAUNCHES.length ? `${fmtLong(TODAY)} · ${plural(dated.length + LAUNCHES.filter((l) => !launchDate(l) && !l.example).length, "launch", "launches")} to the end of January${next ? ` · next: ${esc(next.name)}, ${inDays(launchDate(next))}` : ""}. Pick a launch to open it.` : `${fmtLong(TODAY)} · No launches yet. Start one with New launch.`}</p></div>
      ${hook("dashHead") || `<a class="btn primary lg" href="#/new">New launch</a>`}
    </div>
    <div class="dash-grid">
      <section class="card cal">
        <div class="cal-head">
          <h2>${isWeek ? esc(rangeTitle(mon)) : "Agenda"}</h2>
          <div class="row cal-ctl">
            <div class="seg"><button data-act="view" data-view="week" aria-pressed="${isWeek}">Week</button><button data-act="view" data-view="agenda" aria-pressed="${!isWeek}">Agenda</button></div>
            ${isWeek ? `<button class="btn" data-act="today">Today</button>
            <button class="btn ghost icon" data-act="shift" data-by="-1" aria-label="Previous week" ${sameDay(mon, STRIP_START) ? "disabled" : ""}>${icon("arrowL", 18)}</button>
            <button class="btn ghost icon" data-act="shift" data-by="1" aria-label="Next week" ${sameDay(mon, addDays(STRIP_START, (STRIP_WEEKS - 1) * 7)) ? "disabled" : ""}>${icon("chevR", 18)}</button>` : ""}
          </div>
        </div>
        ${isWeek ? `<div class="strip hscroll" data-scroll="strip">${strip}</div>${weekGrid(mon)}` : agenda()}
        ${noDate()}
      </section>
      <div class="dash-side">${reportCard()}${hook("dashCard") || ""}${needsCard()}</div>
    </div>
  </div>`;
};

ACT.week = (el) => { S.cal.week = el.dataset.week; };
ACT.view = (el) => { S.cal.view = el.dataset.view; };
ACT.today = () => { S.cal.week = toISO(mondayOf(TODAY)); };
ACT.shift = (el) => {
  const w = addDays(parseISO(S.cal.week), 7 * Number(el.dataset.by));
  if (w >= STRIP_START && w <= addDays(STRIP_START, (STRIP_WEEKS - 1) * 7)) S.cal.week = toISO(w);
};
/* Keep the chosen week in view in the strip. */
AFTER.push((r) => {
  if (r.name !== "launches") return;
  const on = document.querySelector(".strip-wk.on");
  const strip = document.querySelector(".strip");
  if (on && strip) {
    const a = on.offsetLeft, b = a + on.offsetWidth;
    if (a < strip.scrollLeft || b > strip.scrollLeft + strip.clientWidth) strip.scrollLeft = a - 8;
  }
  /* On a phone the week is a swipe row: when the week changes, start at its first busy day (or today). */
  const wk = document.querySelector(".cal-week");
  if (wk && wk.scrollWidth > wk.clientWidth && wk.dataset.week !== lastWeekShown) {
    const days = [...wk.children];
    const busy = days.find((d) => d.classList.contains("today")) || days.find((d) => d.querySelector(".cal-launch, .cal-fest"));
    wk.scrollLeft = busy ? busy.offsetLeft : 0;
  }
  lastWeekShown = wk ? wk.dataset.week : null;
});
let lastWeekShown = null;

/* The weekly report, as it lands in an inbox on Monday. */
MODALS.report = () => {
  const rep = nextReport();
  const li = (s) => `<li>${s}</li>`;
  const late = needsYou();
  return `<div class="modal" role="dialog" aria-modal="true" aria-label="Weekly report">
    <div class="modal-head"><div><b>Spotlight weekly: ${fmtDM(rep)}</b><span>From Spotlight · to ${REPORT_TO.join(", ")}</span></div>
      <button class="btn sm" data-act="closeModal">Close</button></div>
    <div class="modal-body report">${hook("reportActions") || ""}
      <h2>This week in launches</h2>
      <h4>Live now</h4><ul>${outNow().map((l) => li(`${esc(l.name)}${l.rollout ? `, rolling out, at ${esc(l.rollout)}` : ""}`)).join("") || li("Nothing new is live")}</ul>
      <h4>Coming in the next two weeks</h4><ul>${comingSoon().map((l) => li(`${esc(l.name)}, ${fmtDay(launchDate(l))}`)).join("") || li("Nothing")}</ul>
      <h4>Below target</h4><ul>${belowTarget().map((m) => li(`${esc(m.launch.name)}: ${esc(m.name.toLowerCase())} ${m.value}% against ${m.target}%`)).join("") || li("Everything on target")}</ul>
      <h4>Late</h4><ul>${late.map((k) => li(`${esc(k.name)} · ${esc(k.launch.name)}`)).join("") || li("Nothing late")}</ul>
      ${hook("reportExtra") || ""}
      <p class="faint" style="margin-top:20px;font-size:13px">Each launch's page has its plan, assets and kit. Example numbers until analytics is connected.</p>
    </div>
  </div>`;
};
