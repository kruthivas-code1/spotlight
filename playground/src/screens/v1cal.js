/* V1 calendar: one widget for the home (Week · Month · Quarter) and for picking a launch day.
   Each day shows our launches (icons) and festivals (a dot and a name). Two launches on a day are tinted, so a clash is seen before it's made. */
(() => {
  S.vcal ||= { mode: "week", day: toISO(TODAY), month: toISO(new Date(TODAY.getFullYear(), TODAY.getMonth(), 1)), week: toISO(mondayOf(TODAY)) };
  const MONTHS = MON_LONG;
  const onDay = (d, exclude) => LAUNCHES.filter((l) => !l.example && l.id !== exclude && launchDate(l) && sameDay(launchDate(l), d));
  const festOn = (d) => [...FESTIVALS.filter((f) => f.date === toISO(d)), ...(V1.eventsOn ? V1.eventsOn(d) : [])]; // festivals, then our own events
  V1.onDay = onDay;
  // A day's launches clash only when two of them reach the same people (v1zzzzzz-aud.js says who meets whom).
  V1.dayClash = (ls) => ls.length > 1 && (!V1.audClash || ls.some((a, i) => ls.some((b, j) => j > i && V1.audClash(a, b))));
  // One launch on a clashing day: red only when it meets another launch there, not because the day is busy.
  V1.inClash = (l, ls) => ls.some((o) => o !== l && (!V1.audClash || V1.audClash(l, o)));
  V1.festOn = festOn;

  /* A month. pick: days are buttons that choose a launch day. */
  /* A month, laid out like a desk calendar: one grid with hairlines, the day's number top-right,
     each launch and festival a named pill inside its day. pick: days are buttons that choose a launch day. */
  V1.monthGrid = (month, { pick = false, selected = null, exclude = null } = {}) => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const start = mondayOf(first);
    const MAX = 2;
    // Always six weeks, as a wall calendar is printed: every month is the same height, so the page never jumps
    // when you move between months. Days from the months either side are faded and carry no month name.
    const cells = [...Array(42)].map((_, i) => {
      const d = addDays(start, i), iso = toISO(d);
      const ls = onDay(d, exclude), fs = festOn(d);
      const clash = V1.dayClash(ls);
      const cls = ["mg-day", d.getMonth() !== month.getMonth() ? "out" : "", sameDay(d, TODAY) ? "today" : "", selected && iso === selected ? "sel" : "", clash ? "clash" : "", daysFrom(d, TODAY) > 0 ? "past" : ""].join(" ");
      const chips = [
        ...ls.map((l) => pick
          ? `<span class="mg-chip l${V1.inClash(l, ls) ? " clashes" : ""}" title="${esc(l.name)}"><span class="mg-ic">${l.icon}</span><span class="mg-t">${esc(l.name)}</span></span>`
          : `<a class="mg-chip l${V1.inClash(l, ls) ? " clashes" : ""}" href="#/l/${l.id}" title="${esc(l.name)} · drag to move" draggable="true" data-drag="${l.id}"><span class="mg-ic">${l.icon}</span><span class="mg-t">${esc(l.name)}</span></a>`),
        ...fs.map((f) => V1.datedChip(f, pick)),
      ];
      const all = [...ls.map((l) => l.name), ...fs.map((f) => f.name)];
      const inner = `<span class="mg-n tnum">${d.getDate()}</span>
        <span class="mg-items">${chips.slice(0, MAX).join("")}${chips.length > MAX ? `<span class="mg-more" title="${esc(all.slice(MAX).join(", "))}">+${chips.length - MAX}<span class="mg-mw"> more</span></span>` : ""}</span>`;
      return pick && daysFrom(d, TODAY) <= 0
        ? `<button class="${cls}" data-act="v1PickDay" data-iso="${iso}" aria-pressed="${selected === iso}" aria-label="${fmtDay(d)}${ls.length ? `, ${ls.map((l) => l.name).join(" and ")} launch` : ""}">${inner}</button>`
        : `<div class="${cls}" data-day="${iso}">${inner}</div>`;
    }).join("");
    return `<div class="mg"><div class="mg-head">${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((x) => `<span>${x}</span>`).join("")}</div><div class="mg-grid">${cells}</div></div>`;
  };

  /* Week, like a desk calendar's week: launches and festivals in the all-day row, and each touchpoint at
     the hour it reaches users. Times are each channel's usual send time until the touchpoint has its own. */
  const SEND_AT = { home: 9, web: 9, inbox: 10, phone: 11, social: 12 };
  const H0 = 6, H1 = 22, ROW = 44;
  const hourLabel = (h) => (h === 12 ? "Midday" : `${h % 12 || 12}<small>${h < 12 ? "am" : "pm"}</small>`);
  function weekView(mon) { return timeGrid([...Array(7)].map((_, i) => addDays(mon, i))); }
  // The scrolling week (v1zzzzzz-week.js) draws with the same parts; ⌘K › Calendar › Week can bring this fixed one back.
  V1.calParts = { SEND_AT, H0, H1, ROW, hourLabel, onDay, festOn };
  function dayView(d) { return timeGrid([d]); }
  function timeGrid(days) {
    const mon = days[0], one = days.length === 1;
    const sends = days.map(() => ({}));
    LAUNCHES.filter((l) => !l.example && launchDate(l)).forEach((l) => kitFor(l).forEach((k) => {
      const c = V1.cat(k); if (c.team) return;
      if (!V1.outDate(l, k)) return;
      const at = V1.sendAt(l, k, c.where), ai = daysFrom(mon, parseISO(at.iso));
      if (ai < 0 || ai >= days.length) return;
      (sends[ai][Math.floor(at.min / 60)] ||= []).push({ l, k, at });
    }));
    const { H0, H1 } = V1.calHours(sends.flatMap((x) => Object.keys(x).map(Number)));
    const tzOf = (xs) => [...new Set(xs.map((x) => x.at.min))].sort((a, b) => a - b).map((m) => V1.tz.clock(m)).join(", ");
    const now = V1.tz.now(), nowH = now.min / 60;
    const head = days.map((d) => `<button class="wt-dh ${sameDay(d, TODAY) ? "today" : ""} ${daysFrom(d, TODAY) > 0 ? "past" : ""}" ${one ? "disabled" : `data-act="v1CalDay" data-day="${toISO(d)}" aria-label="Open ${fmtDay(d)}"`}><span>${one ? DOW_LONG[d.getDay()] : DOW[d.getDay()]}</span><b class="tnum">${d.getDate()}</b></button>`).join("");
    const allDay = days.map((d) => {
      const ls = onDay(d), fs = festOn(d);
      return `<div class="wt-ad ${V1.dayClash(ls) ? "clash" : ""}" data-day="${toISO(d)}">${ls.map((l) => `<a class="mg-chip l${V1.inClash(l, ls) ? " clashes" : ""}" href="#/l/${l.id}" draggable="true" data-drag="${l.id}" title="${esc(l.name)} · drag to move"><span class="mg-ic">${l.icon}</span><span class="mg-t">${esc(l.name)}</span></a>`).join("")}${fs.map((f) => V1.datedChip(f)).join("")}</div>`;
    }).join("");
    const hours = [...Array(H1 - H0)].map((_, i) => `<div class="wt-h" style="top:${i * ROW}px"><span>${i ? hourLabel(H0 + i) : ""}</span></div>`).join("");
    const cols = days.map((d, di) => {
      const blocks = Object.entries(sends[di]).map(([h, xs]) => {
        // One day has room for every touchpoint side by side; a week groups each hour into one block.
        if (one) {
          // A day: one block per launch at each hour; a launch with one touchpoint then shows it by name.
          const byL = [...new Set(xs.map((x) => x.l))].map((l) => ({ l, ks: xs.filter((x) => x.l === l).map((x) => x.k) }));
          return byL.map(({ l, ks }, j) => `<a class="wt-ev" style="top:${(h - H0) * ROW + 2}px;height:${ROW - 4}px;left:calc(${(j / byL.length) * 100}% + 3px);right:auto;width:calc(${100 / byL.length}% - 6px)" href="#/l/${l.id}/plan${ks.length === 1 ? `/${ks[0].id}` : ""}" title="${esc(ks.map((k) => k.name).join("\n"))}">
            <b class="ellipsis">${l.icon} ${ks.length === 1 ? esc(ks[0].name) : `${esc(l.name)} · ${ks.length} touchpoints`}</b><span class="ellipsis">${tzOf(xs.filter((x) => x.l === l))} ${V1.tz.code()} · ${ks.length === 1 ? esc(l.name) : esc(ks.map((k) => k.name).join(", "))}</span></a>`).join("");
        }
        const first = xs[0], more = xs.length - 1;
        return `<a class="wt-ev" style="top:${(h - H0) * ROW + 2}px;height:${ROW - 4}px" href="#/l/${first.l.id}/plan/${first.k.id}" title="${esc(xs.map((x) => `${x.k.name} · ${x.l.name}`).join("\n"))}">
          <b class="ellipsis">${first.l.icon} ${esc(first.k.name)}</b><span class="ellipsis">${tzOf(xs)}${more ? ` · +${more} more` : ""}</span></a>`;
      }).join("");
      const nowLine = sameDay(d, now.d) && nowH >= H0 && nowH < H1 ? `<i class="wt-now" style="top:${(nowH - H0) * ROW}px"></i>` : "";
      return `<div class="wt-col ${sameDay(d, TODAY) ? "today" : ""}">${blocks}${nowLine}</div>`;
    }).join("");
    return `<div class="wt ${one ? "wt-one" : ""}">
      <div class="wt-top">${V1.tzCell(toISO(mon))}${head}</div>
      <div class="wt-top wt-adrow"><div class="wt-g wt-adl">all-day</div>${allDay}</div>
      <div class="wt-scroll" data-h0="${H0}" data-scroll="wt:${one ? "d" : "w"}${toISO(mon)}"><div class="wt-body" style="height:${(H1 - H0) * ROW}px">${hours}<div class="wt-g"></div>${cols}</div></div>
    </div>`;
  }
  // Open the week at 8 AM the first time, not at the top of the day.
  AFTER.push(() => {
    const sc = document.querySelector(".wt-scroll");
    if (sc && S.vcal.tInit !== sc.dataset.scroll) { S.vcal.tInit = sc.dataset.scroll; sc.scrollTop = (8 - Number(sc.dataset.h0 || H0)) * ROW - 12; }
  });

  /* Four months, two by two: the next stretch at a glance. A launch day is a filled number, a festival a dot
     under it, a clash red. Click a day for its week, a month's name for the month. */
  function quarterView(start) {
    const mini = (m) => {
      const first = new Date(m.getFullYear(), m.getMonth(), 1), s0 = mondayOf(first);
      const cells = [...Array(42)].map((_, i) => {
        const d = addDays(s0, i), out = d.getMonth() !== m.getMonth();
        const ls = out ? [] : onDay(d), fs = out ? [] : festOn(d);
        const cls = ["qm-d", out ? "out" : "", sameDay(d, TODAY) ? "today" : "", ls.length ? "has" : "", V1.dayClash(ls) ? "clash" : ""].join(" ");
        const tip = [...ls.map((l) => l.name), ...fs.map((f) => f.name)].join(", ");
        return out ? `<span class="${cls}">${d.getDate()}</span>` : `<button class="${cls}" data-act="v1CalWeek" data-week="${toISO(mondayOf(d))}" ${tip ? `title="${esc(tip)}"` : ""} aria-label="${fmtDay(d)}${tip ? `: ${esc(tip)}` : ""}"><span class="tnum">${d.getDate()}</span>${fs.length ? "<i></i>" : ""}</button>`;
      }).join("");
      return `<div class="qm"><button class="qm-t" data-act="v1CalMonth" data-month="${toISO(first)}">${MONTHS[m.getMonth()]}${m.getFullYear() !== TODAY.getFullYear() ? ` <span>${m.getFullYear()}</span>` : ""}</button>
        <div class="qm-g">${["M", "T", "W", "T", "F", "S", "S"].map((x) => `<span class="qm-h">${x}</span>`).join("")}${cells}</div></div>`;
    };
    return `<div class="qv4">${[0, 1, 2, 3].map((i) => mini(new Date(start.getFullYear(), start.getMonth() + i, 1))).join("")}</div>`;
  }

  V1.calCard = () => {
    const c = S.vcal, month = parseISO(c.month), mon = parseISO(c.week), day = parseISO(c.day || toISO(TODAY));
    const title = c.mode === "day" ? `<b>${day.getDate()} ${MONTHS[day.getMonth()]}</b> ${day.getFullYear()}` : c.mode === "month" ? `<b>${MONTHS[month.getMonth()]}</b> ${month.getFullYear()}` : c.mode === "week" ? `<b>${MONTHS[mon.getMonth()]}</b> ${mon.getFullYear()}` : (() => { const e = new Date(month.getFullYear(), month.getMonth() + 3, 1); return `<b>${MON[month.getMonth()]} – ${MON[e.getMonth()]}</b> ${e.getFullYear()}`; })();
    const seg = `<div class="seg">${[["day", "Day"], ["week", "Week"], ["month", "Month"], ["quarter", "4 months"]].map(([k, v]) => `<button data-act="v1CalMode" data-m="${k}" aria-pressed="${c.mode === k}">${v}</button>`).join("")}</div>`;
    const nav = `<div class="vc-nav"><button data-act="v1CalShift" data-by="-1" aria-label="Previous">${icon("chevL", 16)}</button><button data-act="v1CalToday">Today</button><button data-act="v1CalShift" data-by="1" aria-label="Next">${icon("chevR", 16)}</button></div>`;
    return `<section class="card vc">
      <div class="vc-head2"><h2 class="vc-title">${title}</h2><div class="row vc-ctl">${V1.evHead && V1.evHead() ? `<div class="ev-head">${V1.evHead()}</div>` : ""}${seg}${nav}</div></div>
      <div class="vc-body vc-${c.mode}">${c.mode === "month" ? V1.monthGrid(month) : c.mode === "week" ? (V1.weekStrip && S.wkLook !== "fixed" ? V1.weekStrip(mon) : weekView(mon)) : c.mode === "day" ? dayView(day) : quarterView(month)}</div>
      <div class="vc-key"><span><span class="tile sm">📣</span>Launch</span><span><i class="kf"></i>Festival</span><span><i class="ke"></i>Our event</span><span><i class="kq"></i>Quiet day</span><span><i class="kc"></i>Two launches, one day</span>${c.mode === "week" || c.mode === "day" ? `<span class="vc-note">All times ${V1.tz.code()}</span>` : ""}${V1.evSuggest ? V1.evSuggest() : ""}</div>
    </section>`;
  };
  ACT.v1CalMode = (el) => { S.vcal.mode = el.dataset.m; };
  ACT.v1CalMonth = (el) => { S.vcal.month = el.dataset.month; S.vcal.mode = "month"; };
  ACT.v1CalWeek = (el) => { S.vcal.week = el.dataset.week; S.vcal.mode = "week"; };
  ACT.v1CalDay = (el) => { S.vcal.day = el.dataset.day; S.vcal.mode = "day"; };
  ACT.v1CalToday = () => { S.vcal.day = toISO(TODAY); S.vcal.week = toISO(mondayOf(TODAY)); S.vcal.month = toISO(new Date(TODAY.getFullYear(), TODAY.getMonth(), 1)); };
  ACT.v1CalShift = (el) => {
    const by = Number(el.dataset.by);
    if (S.vcal.mode === "day") { const d = addDays(parseISO(S.vcal.day || toISO(TODAY)), by); S.vcal.day = toISO(d); S.vcal.week = toISO(mondayOf(d)); return; }
    if (S.vcal.mode === "week") S.vcal.week = toISO(addDays(parseISO(S.vcal.week), 7 * by));
    else { const m = parseISO(S.vcal.month); S.vcal.month = toISO(new Date(m.getFullYear(), m.getMonth() + by, 1)); }
  };
})();
