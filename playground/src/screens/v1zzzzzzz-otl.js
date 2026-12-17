/* ── The Overview's Timeline (9 Dec, third pass) ──
   A second way to see the Overview, beside the calendar, in the calendar's own language: the same card, title, ‹ Today ›,
   day heads (today in a pill, past days quieter), a line for every day, festival, event and quiet-day marks, the red day
   for two launches, hover cards on everything, and the full height of the page.
   Like the calendar's Week, the days are laid end to end in one scroller: a week (or a month, or three) fills the card
   and the rest is a swipe away; ‹ › and Today glide, and the title follows the scroll. The rows follow it too: only the
   launches whose plan or launch day is in view are listed, so scrolling into January lists January's launches.
   A row is the launch on the left and its plan on the right: a bar from the first due day to launch day, its ready part
   filled, each touchpoint on its due day (a named chip in Week, a dot zoomed out; a click opens that touchpoint), and
   launch day. Calendar | Timeline sits in the Overview's header (and ⌘K › Overview › View); the calendar is the default. */
(() => {
  if (typeof V1 === "undefined" || !V1.calCard) return;
  /* Festivals wear their emoji (11 Dec): a dot and a name were easy to miss beside the dates. Our own events and quiet
     days keep their square, so a festival still reads apart from them. */
  const FEST_E = [[/thanksgiving/i, "🦃"], [/black friday|cyber monday/i, "🛍️"], [/hanukkah/i, "🕎"], [/christmas eve/i, "🎄"], [/christmas/i, "🎅"], [/boxing day/i, "🎁"],
    [/new year/i, "🎉"], [/sankranti|pongal|lohri/i, "🪁"], [/martin luther king/i, "🕊️"], [/republic day|independence day/i, "🇮🇳"], [/diwali|deepavali/i, "🪔"],
    [/holi\b/i, "🎨"], [/eid|ramadan/i, "🌙"], [/valentine/i, "💝"], [/halloween/i, "🎃"], [/easter/i, "🐣"], [/mother's day|father's day/i, "💐"]];
  V1.festEmoji = (f) => (f && !f.custom ? (FEST_E.find(([re]) => re.test(f.name)) || [])[1] || "" : "");
  const fe = (f) => `<span class="fe" aria-hidden="true">${V1.festEmoji(f)}</span>`;
  const chip0 = V1.datedChip;
  if (chip0) V1.datedChip = (f, pick) => { const h = chip0(f, pick); return V1.festEmoji(f) ? h.replace("<i></i>", fe(f)) : h; };
  S.ovView ||= store.get("ovView") === "cal" ? "cal" : "timeline"; // the timeline is the Overview since 9 Dec; ⌘K brings back the calendar
  S.ovSwitch ||= store.get("ovSwitch") === "shown" ? "shown" : "hidden"; // the Calendar / Timeline switch on the page
  S.ovReport ||= store.get("ovReport") === "shown" ? "shown" : "hidden"; // the Weekly report button
  S.otl ||= { span: ["month", "quarter"].includes(store.get("otlView")) ? store.get("otlView") : "week", at: null, go: null }; // a week is the default (9 Dec)
  // The launch list under the Overview is off on a computer (9 Dec): the sidebar already lists every launch and its health,
  // so the calendar or the timeline takes the whole page. ⌘K › Overview › Launch list brings it back. The phone keeps it.
  S.ovList ||= store.get("ovList") === "shown" ? "shown" : "hidden";
  // Coming up is gone from the Overview (9 Dec): the calendar fills the row. ⌘K › Overview › Side card brings it back.
  if (!["right", "left", "current"].includes(store.get("ovSide"))) S.ovSide = "none";

  const on = () => S.ovView === "timeline" && parseRoute().name === "launches"; // the empty view too: it gets its own empty timeline
  const first = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
  const day = (x) => { const d = new Date(+new Date(x)); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
  const kit = (l) => (typeof kitFor === "function" ? kitFor(l) : []).filter((k) => k.due);
  const startOf = (l) => { const ds = kit(l).map((k) => +day(k.due)); return ds.length ? new Date(Math.min(...ds, +launchDate(l))) : addDays(launchDate(l), -21); };
  const tip = (title, sub, lines = [], ic = "") => `data-tlo="1" data-th="${esc(title)}" data-ts="${esc(sub)}" data-tl="${esc(lines.filter(Boolean).join("\n"))}"${ic ? ` data-ti="${esc(ic)}"` : ""}`;
  const when = (d) => { const n = daysFrom(TODAY, d); return n === 0 ? "Today" : n === 1 ? "Tomorrow" : n === -1 ? "Yesterday" : n > 0 ? `In ${n} days` : `${-n} days ago`; };
  const state = (k) => (k.status === "approved" ? "ready" : k.late ? "late" : (k.lstate || "To do").toLowerCase());
  const phone = () => (typeof isPhone === "function" ? isPhone() : innerWidth < 768);
  // How many days fill the card: a week, a month, four months, as the calendar has them (three days, two weeks and a month on a phone).
  const perView = () => ({ week: phone() ? 3 : 7, month: phone() ? 14 : 31, quarter: phone() ? 31 : 122 })[S.otl.span];

  // The whole run of days: two months before today (or the earliest plan) to six months after (or the latest launch).
  function range() {
    const ls = LAUNCHES.filter((l) => !l.example && launchDate(l));
    const a = Math.min(+addDays(TODAY, -61), ...ls.map((l) => +addDays(startOf(l), -14)));
    const z = Math.max(+addDays(TODAY, 183), ...ls.map((l) => +addDays(launchDate(l), 45)));
    const from = first(new Date(a)), end = new Date(new Date(z).getFullYear(), new Date(z).getMonth() + 1, 0);
    return { from, end, n: daysFrom(from, end) + 1 };
  }

  function card() {
    const { from, end, n } = range(), week = S.otl.span === "week", quarter = S.otl.span === "quarter";
    const col = (d) => daysFrom(from, d) + 2; // grid column: 1 is the launch column
    const inR = (d) => daysFrom(from, d) >= 0 && daysFrom(d, end) >= 0;
    const all = LAUNCHES.filter((l) => !l.example);
    const rows = all.filter((l) => l.rollout || launchDate(l)).sort((a, b) => (launchDate(a) || TODAY) - (launchDate(b) || TODAY));

    // Day by day, once: what the columns behind every row say.
    const days = [...Array(n)].map((_, i) => {
      const d = addDays(from, i), marks = V1.festOn ? V1.festOn(d) : [];
      const ls = V1.onDay ? V1.onDay(d) : [];
      return { d, i, marks, quiet: marks.some((m) => m.custom && m.type === "quiet"), clash: ls.length > 1 && (V1.dayClash ? V1.dayClash(ls) : true) };
    });
    // Messages a day, the calendar's own count (up to how many one person gets, by channel, amber at the limit, red over it).
    const mf = mondayOf(from), off = daysFrom(mf, from); // load from a Monday, so its weeks are our weeks
    const L0 = V1.msgLoad ? V1.msgLoad(mf, n + off) : null, L = L0 && { ...L0, days: L0.days.slice(off) }, CH = [["home", "In the product", "home"], ["inbox", "Email", "inbox"], ["phone", "Push and SMS", "phone"]];
    const msgTip = (x, d) => { const lines = CH.filter(([c]) => x.ch[c]).map(([c, name]) => `${name}: ${x.ch[c]} of ${L.cap[c].day}${x.st(c) === "over" ? ", over the limit" : x.st(c) === "full" ? ", at the limit" : ""}`); return tip(fmtDay(d), `Up to ${plural(x.total, "message")} for one person; the limit is ${L.cap.all.day} a day`, lines); };
    const msgs = L && S.ovMsgs === "shown" ? L.days.map((x, i) => {
      const d = days[i].d; if (!x.any) return "";
      const lines = CH.filter(([c]) => x.ch[c]).map(([c, name]) => `${name}: ${x.ch[c]} of ${L.cap[c].day}${x.st(c) === "over" ? ", over the limit" : x.st(c) === "full" ? ", at the limit" : ""}`);
      const inner = week ? CH.filter(([c]) => x.ch[c]).map(([c, name, ic]) => `<span class="wx-mc ${x.st(c) === "over" ? "over" : x.st(c) === "full" ? "full" : ""}" aria-label="${esc(name)}: ${x.ch[c]}">${icon(ic, 12)}<b class="tnum">${x.ch[c]}</b></span>`).join("") : quarter ? "" : `<b class="tnum">${x.total}</b>`;
      return `<button class="wx-m otl-m ${x.worst || ""}" style="grid-column:${i + 2}" data-act="otlGoDay" data-day="${toISO(d)}" ${tip(fmtDay(d), `Up to ${plural(x.total, "message")} for one person; the limit is ${L.cap.all.day} a day`, lines)}>${inner}</button>`;
    }).join("") : "";
    const now = V1.tz && V1.tz.now ? V1.tz.now() : { min: 12 * 60 };
    const cols = days.map(({ d, i, quiet, clash }) => `<i class="otl-c${d.getDay() % 6 === 0 ? " we" : ""}${sameDay(d, TODAY) ? " today" : ""}${quiet ? " quiet" : ""}${clash ? " clash" : ""}${d.getDay() === 1 ? " wk0" : ""}${d.getDate() === 1 ? " mo0" : ""}" data-day="${toISO(d)}" style="grid-column:${i + 2}${sameDay(d, TODAY) ? `;--now:${((now.min / 1440) * 100).toFixed(1)}%` : ""}"></i>`).join("");

    // The heads: weeks (months, three at a time) over days (Mondays, three at a time).
    const spans = [];
    days.forEach(({ d, i }) => { const k = quarter ? `${d.getFullYear()}-${d.getMonth()}` : toISO(mondayOf(d)); if (!spans.length || spans[spans.length - 1].k !== k) spans.push({ k, a: i }); spans[spans.length - 1].z = i; });
    const top = spans.map((s) => {
      const a = addDays(from, s.a), z = addDays(from, s.z);
      const words = quarter ? `${MON_LONG[a.getMonth()]}${a.getFullYear() !== TODAY.getFullYear() ? ` ${a.getFullYear()}` : ""}` : `${a.getDate()}${a.getMonth() !== z.getMonth() ? ` ${MON[a.getMonth()]}` : ""} – ${z.getDate()} ${MON[z.getMonth()]}`;
      const ls = rows.filter((l) => launchDate(l) && daysFrom(a, launchDate(l)) >= 0 && daysFrom(launchDate(l), z) >= 0).length;
      // The week's limit, as the calendar's week row says it: up to how many messages one person gets, amber at it, red over.
      const w = !quarter && L0 ? L0.weeks[Math.floor(daysFrom(mf, mondayOf(a)) / 7)] : null, cap = L0 && L0.cap.all.week;
      const t = w ? tip(`Week of ${fmtDM(mondayOf(a))}`, w.total ? `Up to ${plural(w.total, "message")} for one person; the limit is ${cap} a week` : "No messages this week", [ls ? `${plural(ls, "launch", "launches")} this week` : "No launches this week"]) : "";
      return `<div class="otl-wk${w ? ` ${w.st}` : ""}${daysFrom(z, TODAY) > 0 ? " past" : ""}${daysFrom(a, TODAY) >= 0 && daysFrom(TODAY, z) >= 0 ? " now" : ""}" style="grid-column:${s.a + 2} / ${s.z + 3}" ${t}><span class="otl-wl"><b>${words}</b>${w && S.ovMsgs === "shown" ? `<span class="otl-lim tnum">${w.total} of ${cap} this week</span>` : ""}${ls && (!w || S.ovMsgs !== "shown" || (week && !phone())) ? `<span class="tnum">${plural(ls, "launch", "launches")}</span>` : ""}</span></div>`;
    }).join("");
    const heads = quarter
      ? days.filter(({ d }) => d.getDay() === 1).map(({ d, i }) => `<button class="otl-dh wkd${daysFrom(addDays(d, 6), TODAY) > 0 ? " past" : ""}" style="grid-column:${i + 2} / span ${Math.min(7, n - i)}" data-act="otlGoWeek" data-day="${toISO(d)}" ${tip(`Week of ${fmtDM(d)}`, "Open this week in the calendar")}><b class="tnum">${d.getDate()}</b></button>`).join("")
      : days.map(({ d, i, marks: ms, clash }) => {
        // Week: the day's head says what is on it (a festival, our event) and the messages that go out, amber at the
        // day's limit, red over it; two launches ring the date. Each names itself on hover. Zoomed out, the row under it does.
        let info = "", dmOf = "";
        if (week) {
          const kind = ms.some((m) => m.custom && m.type === "quiet") ? "quiet" : ms.some((m) => m.custom) ? "ev" : "fest";
          const dn = ms.length ? `<span class="otl-dn ${kind}" ${tip(fmtDay(d), ms.map((m) => (m.custom ? V1.EV_TYPES[m.type][0] : "Festival")).filter((x, j, a) => a.indexOf(x) === j).join(" · "), ms.map((m) => `${m.name}${m.pending ? " · waiting for review" : ""}`))}>${kind === "fest" && V1.festEmoji(ms[0]) ? fe(ms[0]) : "<i></i>"}<span class="ellipsis">${esc(ms[0].name)}</span>${ms.length > 1 ? `<em class="tnum">+${ms.length - 1}</em>` : ""}</span>` : "";
          const x = L && L.days[i], dm = x && x.any ? `<span class="otl-dm ${x.worst || ""}" ${msgTip(x, d)} aria-label="${plural(x.total, "message")}">${icon("inbox", 12)}<b class="tnum">${x.total}</b></span>` : ""; // the total; the channels on hover
          info = `<span class="otl-di">${dn}</span>`; dmOf = S.ovMsgs === "shown" ? dm : "";
        }
        const t = clash && week ? tip(fmtLong(d), "Two launches on one day", (V1.onDay ? V1.onDay(d) : []).map((x) => x.name)) : tip(fmtLong(d), "Open this day in the calendar");
        return `<button class="otl-dh${week ? " wk" : ""}${sameDay(d, TODAY) ? " today" : ""}${daysFrom(d, TODAY) > 0 ? " past" : ""}${clash && week ? " clash" : ""}" style="grid-column:${i + 2}" data-act="otlGoDay" data-day="${toISO(d)}" ${t}><span class="otl-dd"><span>${week ? DOW[d.getDay()] : DOW[d.getDay()][0]}</span><b class="tnum">${d.getDate()}</b>${dmOf}</span>${info}</button>`;
      }).join("");
    // Dates: festivals, our events and quiet days. Named chips in Week; zoomed out, a mark that names them on hover.
    const clashes = days.filter((x) => x.clash).map(({ d, i }) => `<i class="otl-mkc" style="grid-column:${i + 2}" ${tip(fmtDay(d), "Two launches on one day", (V1.onDay ? V1.onDay(d) : []).map((x) => x.name))}></i>`).join("");
    const marks = days.filter((x) => x.marks.length).map(({ d, i, marks: ms }) => {
      if (week) return `<div class="otl-mkd" style="grid-column:${i + 2}">${ms.map((m) => V1.datedChip(m)).join("")}</div>`;
      const kind = ms.some((m) => m.custom && m.type === "quiet") ? "quiet" : ms.some((m) => m.custom) ? "ev" : "fest";
      return `<span class="otl-mk ${kind}" style="grid-column:${i + 2}" ${tip(fmtDay(d), ms.map((m) => (m.custom ? V1.EV_TYPES[m.type][0] : "Festival")).filter((x, j, a) => a.indexOf(x) === j).join(" · "), ms.map((m) => `${m.name}${m.pending ? " · waiting for review" : ""}`))}>${kind === "fest" && !quarter && V1.festEmoji(ms[0]) ? fe(ms[0]) : "<i></i>"}</span>`;
    }).join("");

    // One launch. data-a / data-z say which days it spans, so the scroller can list only what is in view.
    const row = (l) => {
      const h = V1.health(l), d = launchDate(l), ks = kit(l), past = (d && daysFrom(d, TODAY) > 0) || (V1.lifeLaunched && V1.lifeLaunched(l));
      const sub = l.rollout ? `Rolling out, at ${l.rollout}` : d ? fmtDay(d) : "No date"; // the size is on the launch, the day is what the lane is about
      const byTeam = [...new Set(ks.map((k) => k.team || k.owner))].map((t) => { const tk = ks.filter((k) => (k.team || k.owner) === t); return `${t}: ${tk.filter((k) => k.status === "approved").length} of ${tk.length} ready`; });
      const s0 = !l.rollout && d ? startOf(l) : null;
      const lateN = ks.filter((k) => k.status !== "approved" && k.late).length;
      const left = `<a class="otl-l" href="#/l/${l.id}" aria-label="${esc(l.name)}, ${esc(h.label)}"><span class="otl-lc"><span class="otl-lh"><span class="tile sm">${l.icon}</span><span class="otl-lt"><b>${esc(l.name)}</b><span class="tnum">${esc(sub)}${!l.rollout && d ? `<em> · ${inDays(d)}</em>` : ""}</span></span><i class="sd sd-${h.status} otl-ld" aria-label="${esc(h.label)}"></i></span>
        <span class="otl-lf"><span class="otl-lfr"><span class="otl-hc ${h.status}">${esc(h.label)}</span>${lateN ? `<span class="otl-ll tnum">${lateN} late</span>` : ""}</span><span class="otl-lr" aria-label="${h.ready} of ${h.total} ready"><span class="otl-lrt"><span>Ready</span><span class="tnum">${h.ready} of ${h.total}</span></span><span class="otl-bar4"><i style="width:${h.total ? Math.max(h.ready ? 4 : 0, Math.round((h.ready / h.total) * 100)) : 0}%"></i></span></span></span></span></a>`;
      if (l.rollout) {
        return `<div class="otl-r roll" data-a="0" data-z="${n - 1}">${left}<div class="otl-bar roll" style="grid-column:2 / ${n + 2}" ${tip(l.name, `Rolling out, at ${l.rollout}`, (h.reasons || []).map((x) => x.t), l.icon)}><span class="otl-bt">Rolling out, at ${esc(l.rollout)}</span></div></div>`;
      }
      const s = startOf(l), pct = h.total ? Math.round((h.ready / h.total) * 100) : 0;
      const teams = [...new Set(ks.map((k) => k.team || k.owner))].map((t) => { const tk = ks.filter((k) => (k.team || k.owner) === t); return `${t}: ${tk.filter((k) => k.status === "approved").length} of ${tk.length} ready`; });
      const bar = `<div class="otl-bar st-${h.status}" style="grid-column:${col(s)} / ${col(d) + 1}" ${tip(l.name, `Plan ${fmtDay(s)} – ${fmtDay(d)} · ${h.ready} of ${h.total} ready`, [h.label + (h.reasons && h.reasons[0] ? `: ${h.reasons[0].t}` : ""), ...teams], l.icon)}><span class="otl-fill" style="width:${pct}%"></span></div>`;
      // Touchpoints, one mark a day; a late one first, so the click opens it.
      // A touchpoint sits on the day it goes out, as in the calendar (team work, which goes to no one, on its due day).
      const outOf = (k) => { const c = V1.cat ? V1.cat(k) : {}; const o = !c.team && V1.outDate ? V1.outDate(l, k) : null; return o ? day(o) : day(k.due); };
      const by = new Map(); ks.forEach((k) => { const x = outOf(k); if (inR(x) && (week || !sameDay(x, d))) { const key = toISO(x); (by.get(key) || by.set(key, []).get(key)).push(k); } });
      const clash = days[daysFrom(from, d)]?.clash, lw = V1.tz && V1.tz.launchWords ? V1.tz.launchWords(l) : "";
      const la = V1.tz && V1.tz.launch ? V1.tz.launch(l) : null, lt = la && la.iso === toISO(d) ? V1.tz.clock(la.min) : "";
      const drag = V1.canPlan && V1.canPlan() && !past; // as on the calendar: drag launch day to another day to move it
      const dragA = drag ? `draggable="true" data-drag="${l.id}"` : `draggable="false"`;
      // Week: a lane a launch. Each day stacks its touchpoints as small cards, the name first and the time under it, so
      // nothing hides behind a "+3"; launch day leads its own day. Zoomed out, a mark a day on the plan's line.
      const launchCard = `<a class="otl-tc launch${clash ? " clash" : ""}" href="#/l/${l.id}" ${dragA} ${tip(l.name, `Launch day · ${fmtDay(d)}${lw ? `, ${lw}` : ""}`, [when(d), clash ? "Two launches that day" : "", drag ? "Drag to another day to move it" : ""], l.icon)}><span class="otl-ic">${l.icon}</span><span class="otl-tx"><b>Launch day</b><span class="tnum">${lt || when(d)}</span></span></a>`;
      const dots = [...by].map(([iso, xs]) => {
        const x = parseISO(iso), late = xs.some((k) => k.late), done = xs.every((k) => k.status === "approved");
        const at = (k) => { const c = V1.cat ? V1.cat(k) : {}; if (c.team || !V1.sendAt) return null; const a = V1.sendAt(l, k, c.where); return a && a.iso === iso ? a.min : null; };
        xs.sort((p, q) => (q.late ? 1 : 0) - (p.late ? 1 : 0) || (at(p) ?? 1e4) - (at(q) ?? 1e4)); // a late one first, then by the time it goes out
        const clockOf = (k) => (at(k) != null ? V1.tz.clock(at(k)) : "");
        const t = tip(`${fmtDay(x)} · ${l.name}`, `${plural(xs.length, "touchpoint")} ${xs.some((k) => clockOf(k)) ? "go out" : "due"}${late ? " · late" : ""}`, [...xs.map((k) => `${clockOf(k) ? `${clockOf(k)} · ` : ""}${k.name} · ${k.team || k.owner} · ${state(k)}${sameDay(day(k.due), x) ? "" : `, due ${fmtDM(day(k.due))}`}`), xs.length > 1 ? "Click to open the first" : "Click to open it"]);
        if (week) {
          const cap = xs.length > 3 ? 2 : 3, isL = sameDay(x, d);
          const cards = xs.map((k, j) => `<a class="otl-tc${k.late ? " late" : k.status === "approved" ? " done" : ""}${j >= cap ? " x" : ""}" href="#/l/${l.id}/plan/${k.id}" ${tip(k.name, `${fmtDay(x)}${clockOf(k) ? `, ${clockOf(k)} ${V1.tz.code()}` : ""} · ${l.name}`, [`${k.team || k.owner} · ${state(k)}`, sameDay(day(k.due), x) ? "" : `Due ${fmtDay(day(k.due))}`, "Click to open it"], l.icon)}><b class="ellipsis">${esc(k.name)}</b><span class="tnum ellipsis">${clockOf(k) || "Team work"}${k.late ? " · late" : ""}</span></a>`).join("");
          // The rest open in place: every card is already there, "+N more" only shows them.
          const more = xs.length > cap ? `<button class="otl-tc more" data-act="otlMore" data-n="${xs.length - cap}" aria-expanded="false">+${xs.length - cap} more</button>` : "";
          return `<div class="otl-cell" style="grid-column:${col(x)}">${isL ? launchCard : ""}${cards}${more}</div>`;
        }
        if (week) return `<a class="otl-tp${late ? " late" : done ? " done" : ""}" href="#/l/${l.id}/plan/${xs[0].id}" style="grid-column:${col(x)}" ${t}><i></i>${clockOf(xs[0]) ? `<span class="otl-at tnum">${clockOf(xs[0])}</span>` : ""}<span class="ellipsis">${esc(xs[0].name)}</span>${xs.length > 1 ? `<b class="tnum">+${xs.length - 1}</b>` : ""}</a>`;
        return `<a class="otl-dot${late ? " late" : done ? " done" : ""}${xs.length > 1 ? " n" : ""}" href="#/l/${l.id}/plan/${xs[0].id}" style="grid-column:${col(x)}" ${t}>${xs.length > 1 ? `<b class="tnum">${xs.length}</b>` : ""}</a>`;
      }).join("") + (week && inR(d) && !by.has(toISO(d)) ? `<div class="otl-cell" style="grid-column:${col(d)}">${launchCard}</div>` : "");
      const dayMark = week ? "" : `<a class="otl-day${week ? " wk" : ""}${clash ? " clash" : ""}" href="#/l/${l.id}" style="grid-column:${col(d)}" ${drag ? `draggable="true" data-drag="${l.id}"` : `draggable="false"`} ${tip(l.name, `Launch day · ${fmtDay(d)}${lw ? `, ${lw}` : ""}`, [when(d), clash ? "Two launches that day" : "", ...ks.filter((k) => sameDay(day(k.due), d)).map((k) => `${k.name} · ${state(k)}`), drag ? "Drag to another day to move it" : ""], l.icon)}>${l.icon}${week ? `<span>Launch${lt ? ` <em class="tnum">${lt}</em>` : " day"}</span>` : ""}</a>`;
      // When it is, after launch day, unless touchpoints after launch need that space (the hover card says it too).
      const room = week ? 2 : quarter ? 12 : 5, busy = [...by.keys()].some((iso) => { const g = daysFrom(d, parseISO(iso)); return g > 0 && g <= room; });
      const after = busy || week ? "" : `<span class="otl-w" style="grid-column:${col(d) + 1} / span ${room}">${when(d)}</span>`;
      // A tall lane (three cards or more on its busiest day) gets the full card; a short one, the one-line card.
      const most = Math.max(1, ...[...by].map(([iso, xs]) => Math.min(3, xs.length) + (iso === toISO(d) ? 1 : 0)));
      // A launch stays listed until its last touchpoint has gone out (follow-ups after launch day keep it in view).
      const endD = new Date(Math.max(+d, ...ks.map((k) => +outOf(k))));
      return `<div class="otl-r${past ? " past" : ""}${week && most >= 3 ? " big" : ""}" data-a="${daysFrom(from, s)}" data-z="${daysFrom(from, endD)}" data-d="${toISO(d)}" data-name="${esc(l.name)}">${left}${bar}${dots}${dayMark}${after}</div>`;
    };

    // 11 Dec (second pass): empty days stay empty. Festivals to plan for sit as small chips in the launch column,
    // under the launches, so they're there when you look and never in the way.
    const none = "";
    const seg = `<div class="seg">${[["week", "Week"], ["month", "Month"], ["quarter", "4 months"]].map(([k, v]) => `<button data-act="otlSpan" data-s="${k}" aria-pressed="${S.otl.span === k}">${v}</button>`).join("")}</div>`;
    const nav = `<div class="vc-nav"><button data-act="otlShift" data-by="-1" aria-label="Earlier">${icon("chevL", 16)}</button><button data-act="otlToday">Today</button><button data-act="otlShift" data-by="1" aria-label="Later">${icon("chevR", 16)}</button></div>`;
    return `<section class="card vc otl ${S.otl.span}" style="--n:${n};--pv:${perView()}" data-from="${toISO(from)}">
      <div class="vc-head2"><h2 class="vc-title otl-title"><b>${MON_LONG[TODAY.getMonth()]}</b> ${TODAY.getFullYear()}</h2><div class="row vc-ctl">${V1.evHead && V1.evHead() ? `<div class="ev-head">${V1.evHead()}</div>` : ""}${S.otlTzAt === "toolbar" && V1.tz ? `<button class="tz-b otl-tzb otl-tzt" data-act="otlTz" aria-haspopup="menu" aria-label="Time zone: ${esc(V1.tz.name())}">${icon("clock", 14)}<b>${V1.tz.code()}</b><span class="tnum">${esc(V1.tz.offset(toISO(TODAY)))}</span>${icon("chevD", 14)}</button>` : ""}${seg}${nav}</div></div>
      <div class="vc-body otl-body"><div class="otl-sc">
        <div class="otl-hd">
          <div class="otl-g otl-wkr"><div class="otl-corner"><b class="tnum otl-count">${plural(rows.length, "launch", "launches")}</b></div>${top}</div>
          <div class="otl-g otl-dhr"><div class="otl-corner otl-tzc">${V1.tz && S.otlTzAt !== "toolbar" ? `<button class="tz-b otl-tzb" data-act="otlTz" aria-haspopup="menu" aria-label="Time zone: ${esc(V1.tz.name())}">${icon("clock", 14)}<b>${V1.tz.code()}</b><span class="tnum">${esc(V1.tz.offset(toISO(TODAY)))}</span>${icon("chevD", 14)}</button>` : ""}</div>${heads}</div>
          ${week ? "" : `<div class="otl-g otl-mkr one"><div class="otl-corner otl-mkl">${S.ovMsgs === "shown" ? "Messages, dates" : "Dates"}</div>${clashes}${msgs}${marks}</div>`}
        </div>
        <div class="otl-rows"><div class="otl-g otl-cols" aria-hidden="true"><div class="otl-corner"></div>${cols}</div>${rows.map(row).join("")}<div class="otl-none" hidden>${none}</div><div class="otl-fz" aria-label="Festivals coming up"></div></div>
      </div></div>
      <div class="vc-key"><span><i class="otl-k ld"></i>Launch day</span>${week ? "" : `<span><i class="otl-k plan"></i>Plan, ready part filled</span>`}${week ? `<span><i class="otl-k tp"></i>Touchpoint, with the time it goes out</span>` : `<span><i class="otl-k dot"></i>Goes out</span><span><i class="otl-k dot n">3</i>Three that day</span>`}<span><i class="otl-k dot late"></i>Late</span><span><i class="kf"></i>Festival</span><span><i class="ke"></i>Our event</span><span><i class="kq"></i>Quiet day</span><span><i class="kc"></i>Two launches, one day</span><span class="vc-note">Hover for more</span></div>
    </section>`;
  }

  /* The scroller: where it is, what it shows. */
  const dayW = (sc) => sc.querySelector(".otl-c")?.getBoundingClientRect().width || 1;
  const lwOf = (sc) => sc.querySelector(".otl-corner")?.getBoundingClientRect().width || 0;
  const fromOf = (sc) => parseISO(sc.closest(".otl").dataset.from);
  const goTo = (sc, iso, smooth) => {
    const i = daysFrom(fromOf(sc), parseISO(iso));
    sc.scrollTo({ left: Math.max(0, i * dayW(sc)), behavior: smooth && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "auto" });
  };
  const view = (sc) => { const w = dayW(sc), a = Math.round(sc.scrollLeft / w); return { a, z: a + Math.max(1, Math.round((sc.clientWidth - lwOf(sc)) / w)) - 1 }; };
  function follow(sc) {
    const card = sc.closest(".otl"); if (!card) return;
    const from = fromOf(sc), { a, z } = view(sc), A = addDays(from, a), Z = addDays(from, z);
    S.otl.at = toISO(A); // a re-render comes back to the same place
    const t = card.querySelector(".otl-title");
    t.innerHTML = A.getMonth() === Z.getMonth() ? `<b>${MON_LONG[A.getMonth()]}</b> ${A.getFullYear()}` : `<b>${MON[A.getMonth()]} – ${MON[Z.getMonth()]}</b> ${Z.getFullYear()}`;
    // Only the launches in view; the rest fold away until they scroll in.
    let shown = 0, next = null;
    sc.querySelectorAll(".otl-r").forEach((r) => {
      const inView = +r.dataset.z >= a && +r.dataset.a <= z; r.hidden = !inView; if (inView) shown++;
      if (!inView && +r.dataset.a > z && r.dataset.d && (!next || +r.dataset.a < +next.dataset.a)) next = r;
    });
    card.querySelector(".otl-count").textContent = plural(shown, "launch", "launches");
    const nn = card.querySelector(".otl-none"); nn.hidden = shown > 0;
    nn.hidden = true;
    chips(card, A, Z);
  }
  /* Festival chips (11 Dec, second pass), how many by what you're looking at:
     Week: the festivals in this week, three at most; none, then next week's, the week after's, then the next month's.
     Month: every festival in the month in view. 4 months: five at most. Never one already past, never one with a
     launch within two days of it (that launch is already there for it). A chip opens New launch on its day. */
  function chips(card, A, Z) {
    const box = card.querySelector(".otl-fz"); if (!box) return;
    const span = S.otl.span, plan = V1.canPlan ? V1.canPlan() : true;
    const near = (d) => LAUNCHES.some((l) => !l.example && launchDate(l) && Math.abs(daysFrom(d, launchDate(l))) <= 2);
    const all = (typeof FESTIVALS !== "undefined" ? FESTIVALS : []).map((x) => ({ ...x, d: parseISO(x.date) })).filter((x) => daysFrom(TODAY, x.d) >= 0 && !near(x.d)).sort((x, y) => x.d - y.d);
    const inR = (a, z) => all.filter((x) => daysFrom(a, x.d) >= 0 && daysFrom(x.d, z) >= 0);
    let fs;
    if (span === "week") {
      const tries = [[A, Z], [addDays(Z, 1), addDays(Z, 7)], [addDays(Z, 8), addDays(Z, 14)], [addDays(Z, 15), addDays(Z, 45)]];
      fs = []; for (const [a, z] of tries) { fs = inR(a, z); if (fs.length) break; }
      fs = fs.slice(0, 3);
    } else fs = span === "quarter" ? inR(A, Z).slice(0, 5) : inR(A, Z);
    const html = fs.map((f) => {
      const inner = `<span class="otl-fe" aria-hidden="true">${V1.festEmoji(f) || icon("calendar", 14)}</span><span class="otl-ft"><b class="ellipsis">${esc(f.name)}</b><span class="tnum">${fmtDay(f.d)} · ${inDays(f.d)}</span></span>`;
      return plan ? `<button class="otl-fc" data-act="otlFest" data-d="${f.date}" ${tip(f.name, `${fmtDay(f.d)}${f.where ? ` · ${f.where}` : ""}`, ["Nothing planned for it yet", "Click to plan a launch for this day"])} aria-label="Plan a launch for ${esc(f.name)}, ${fmtDay(f.d)}">${inner.replace(` · ${inDays(f.d)}`, "")}<span class="btn sm otl-fcta" aria-hidden="true">${icon("plus", 14)}Plan</span></button>`
        : `<span class="otl-fc" ${tip(f.name, fmtDay(f.d), [f.where || ""])}>${inner}</span>`;
    }).join("");
    if (box.innerHTML !== html) box.innerHTML = html;
    box.hidden = !html;
  }
  // 12 Dec: a festival card carries a visible "Plan a launch", so an empty Overview doesn't read as one with launches in it.
  ACT.otlFest = (el) => { V1.prefill = { date: el.dataset.d }; go("#/new"); return false; };

  AFTER.push(() => {
    const sc = document.querySelector(".otl .otl-sc"); if (!sc) return;
    if (S.otl.go) { const [iso, smooth] = S.otl.go; S.otl.go = null; goTo(sc, iso, smooth); }
    else goTo(sc, S.otl.at || toISO(S.otl.span === "week" && !phone() ? mondayOf(TODAY) : addDays(TODAY, -1)), false);
    if (!sc.dataset.on) { sc.dataset.on = "1"; let raf = 0; sc.addEventListener("scroll", () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => follow(sc)); }, { passive: true }); }
    follow(sc);
  });

  // The card runs to the foot of the window with the page's own 32px under it, however tall the header above it wraps.
  // The height lives on the card body (the calendar's --vc-h), so Calendar and Timeline stay the same height.
  const fit = () => {
    const top = document.querySelector(".hm-top.ov-fill"), card = top && top.querySelector(".vc"), body = card && card.querySelector(".vc-body");
    if (!body || innerWidth < 768) { if (card) card.style.removeProperty("--vc-h"); return; }
    const m = top.closest(".main"), sc = m && /auto|scroll/.test(getComputedStyle(m).overflowY) ? m : document.scrollingElement, y = body.getBoundingClientRect().top - (sc.getBoundingClientRect ? sc.getBoundingClientRect().top : 0) + (sc.scrollTop || 0);
    const below = card.getBoundingClientRect().bottom - body.getBoundingClientRect().bottom;
    card.style.setProperty("--vc-h", `${Math.max(456, Math.floor((sc.clientHeight || innerHeight) - y - below - 32))}px`);
  };
  AFTER.push(fit);
  addEventListener("resize", fit);

  const cal0 = V1.calCard;
  V1.calCard = () => (on() ? card() : cal0());
  const perf0 = V1.perfCard;
  V1.perfCard = (list) => (on() || S.ovSide === "none" ? "" : perf0 ? perf0(list) : "");

  const screen0 = SCREENS.launches;
  SCREENS.launches = (r) => {
    const html = screen0(r);
    if (typeof html !== "string" || !isV1()) return html;
    const sw = `<div class="seg ov-view" role="group" aria-label="Overview view">${[["cal", "Calendar"], ["timeline", "Timeline"]].map(([k, v]) => `<button data-act="ovView" data-v="${k}" aria-pressed="${S.ovView === k}">${v}</button>`).join("")}</div>`;
    const out = S.ovReport === "shown" ? html : html.replace(/<button class="btn" data-act="modal" data-modal="report">[\s\S]*?<\/button>/, "");
    return out.replace('<div class="vh-r">', `<div class="vh-r">${S.ovSwitch === "shown" ? sw : ""}`).replace('class="hm-top', `class="hm-top${on() || S.ovSide === "none" ? " ov-full" : ""}${S.ovList === "hidden" ? " ov-fill" : ""}`).replace('<section class="card hl', `<section class="card hl${S.ovList === "hidden" ? " ov-off" : ""}`);
  };

  // ‹ › glide a period from where the view starts (to its start, when it is part way in); Today glides home.
  const sc = () => document.querySelector(".otl .otl-sc");
  const startOfSpan = (d) => (S.otl.span === "week" && !phone() ? mondayOf(d) : S.otl.span === "week" ? d : first(d));
  ACT.otlShift = (el) => {
    const s = sc(); if (!s) return false;
    const by = Number(el.dataset.by), A = addDays(fromOf(s), view(s).a), st = startOfSpan(A);
    let to;
    if (S.otl.span === "week") to = by < 0 && daysFrom(st, A) > 0 ? st : addDays(st, by * perView());
    else { const m = S.otl.span === "quarter" ? 3 : 1; to = by < 0 && daysFrom(st, A) > 0 ? st : new Date(st.getFullYear(), st.getMonth() + by * m, 1); }
    goTo(s, toISO(to), true); return false;
  };
  ACT.otlToday = () => { const s = sc(); if (s) goTo(s, toISO(startOfSpan(TODAY)), true); return false; };
  ACT.otlJump = (el) => { const s = sc(); if (s && el.dataset.to) goTo(s, toISO(addDays(parseISO(el.dataset.to), -(perView() >> 1))), true); return false; };
  ACT.otlSpan = (el) => { const s = sc(); const keep = s ? addDays(fromOf(s), view(s).a) : TODAY; S.otl.span = el.dataset.s; store.set("otlView", S.otl.span); S.otl.go = [toISO(startOfSpan(keep)), false]; };
  ACT.ovView = (el) => { S.ovView = el.dataset.v; store.set("ovView", S.ovView); };
  // A day or a week head opens it in the calendar, the way the calendar's own heads do.
  const inPlace = (el) => { if (S.ovSwitch === "shown") return false; if (S.otl.span !== "week") { S.otl.span = "week"; store.set("otlView", "week"); S.otl.go = toISO(mondayOf(parseISO(el.dataset.day))); return true; } return "stay"; };
  ACT.otlGoDay = (el) => { const k = inPlace(el); if (k) return k === "stay" ? false : undefined; S.ovView = "cal"; store.set("ovView", "cal"); Object.assign(S.vcal, { mode: "day", day: el.dataset.day, week: toISO(mondayOf(parseISO(el.dataset.day))) }); };
  ACT.otlGoWeek = (el) => { const k = inPlace(el); if (k) return k === "stay" ? false : undefined; S.ovView = "cal"; store.set("ovView", "cal"); Object.assign(S.vcal, { mode: "week", week: el.dataset.day, wxGo: el.dataset.day }); };
  addEventListener("resize", () => { const s = sc(); if (s && S.otl.at) goTo(s, S.otl.at, false); });
  ACT.otlMore = (el) => { const c = el.closest(".otl-cell"), open = !c.classList.contains("open");
    // 17 Dec: the row may grow to show the whole day, but the launch's card on the left keeps the height it had.
    const r = c.closest(".otl-r"), lc = r && r.querySelector(".otl-lc");
    if (lc && open && !lc.style.height) lc.style.height = `${lc.offsetHeight}px`;
    c.classList.toggle("open", open);
    if (lc && !open && !r.querySelector(".otl-cell.open")) lc.style.height = ""; el.setAttribute("aria-expanded", open); el.textContent = open ? "Show less" : `+${el.dataset.n} more`; return false; };

  /* The zone the times are in: the IST cell opens a list of zones (the calendar's and the timeline's alike). The list is
     drawn on the page, not in the scroller, so scrolling never clips it; it closes on a pick, a click away, Esc or scroll. */
  const ZONES = [["IST", "India time"], ["UTC", "UTC"], ["GMT", "London time"], ["ET", "New York time"], ["PT", "California time"]];
  const cell0 = V1.tzCell;
  if (cell0) V1.tzCell = (iso) => cell0(iso).replace(/^<div class="wt-g wt-tz"/, '<button class="wt-g wt-tz tz-b" data-act="otlTz" aria-haspopup="menu" aria-label="Time zone"').replace(/>([A-Z]{2,3})<\/div>$/, `>$1${icon("chevD", 12)}</button>`);
  const closeTz = () => document.querySelectorAll(".tz-pop").forEach((x) => x.remove());
  ACT.otlTz = (el) => {
    if (document.querySelector(".tz-pop")) { closeTz(); return false; }
    const r = el.getBoundingClientRect(), pop = document.createElement("div");
    pop.className = "mn-pop tz-pop"; pop.setAttribute("role", "menu");
    pop.innerHTML = `<span class="tz-h">Show times in</span>${ZONES.map(([z, name]) => `<button role="menuitemradio" aria-checked="${V1.tz.code() === z}" data-act="otlTzPick" data-z="${z}"><b>${z}</b><span>${name}</span>${V1.tz.code() === z ? icon("check", 16) : ""}</button>`).join("")}`;
    document.body.appendChild(pop);
    pop.style.left = `${Math.min(innerWidth - pop.offsetWidth - 8, Math.max(8, r.left))}px`; pop.style.top = `${r.bottom + 6}px`;
    return false;
  };
  ACT.otlTzPick = (el) => { S.set ||= {}; S.set.tz = el.dataset.z; closeTz(); toast(`Times now in ${el.dataset.z}`); };
  document.addEventListener("pointerdown", (e) => { if (!e.target.closest(".tz-pop, .tz-b")) closeTz(); }, true);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeTz(); });
  document.addEventListener("scroll", () => closeTz(), true);
  AFTER.push(closeTz);
  // While launch day is dragged, the day columns come up over the bars to take the drop (the move itself is the calendar's).
  document.addEventListener("dragstart", (e) => { const c = e.target.closest && e.target.closest(".otl"); if (c && e.target.closest("[data-drag]")) c.classList.add("dragging"); });
  document.addEventListener("dragend", () => document.querySelectorAll(".otl.dragging").forEach((c) => c.classList.remove("dragging")));
})();
