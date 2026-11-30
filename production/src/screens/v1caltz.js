/* What time the calendar is in (30 Nov). Every hour the calendar shows is in one zone, the team's (Settings, IST
   unless changed), and says so. A launch keeps its own time and zone; the calendar converts it. New launch says
   "launch-day touchpoints go out from" the launch time, so nothing on launch day is drawn before it: a channel's
   usual hour still holds when it is later (social at midday for a 10 am launch). Other days use the usual hour.
   Zones are real ones, so summer time is right on the day itself. */
(() => {
  if (typeof V1 === "undefined") return;
  const ZONES = { IST: ["Asia/Kolkata", "India time"], UTC: ["UTC", "UTC"], GMT: ["Europe/London", "London time"], ET: ["America/New_York", "New York time"], PT: ["America/Los_Angeles", "California time"] };
  const iana = (z) => (ZONES[z] || ZONES.IST)[0];
  const pad = (n) => String(n).padStart(2, "0");
  // The clock on the wall in a zone, at an instant. No zone is the viewer's own.
  const wall = (ms, zone) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { ...(zone ? { timeZone: zone } : {}), hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
    return { iso: `${p.year}-${p.month}-${p.day}`, min: Number(p.hour) * 60 + Number(p.minute) };
  };
  const asUtc = ({ iso, min }) => Date.parse(`${iso}T00:00:00Z`) + min * 60000;
  // The instant a wall clock names. Twice, so a day the clocks change settles on the right side.
  const instant = (iso, min, zone) => {
    const want = asUtc({ iso, min });
    let ms = want;
    for (let i = 0; i < 2; i++) ms += want - asUtc(wall(ms, zone));
    return ms;
  };
  const code = () => (S.set && ZONES[S.set.tz] ? S.set.tz : "IST");
  const clock = (min) => V1.clock(`${pad(Math.floor(min / 60))}:${pad(min % 60)}`);
  const dayOf = (iso) => fmtDay(parseISO(iso));
  V1.tz = {
    code, clock,
    name: () => ZONES[code()][1],
    // "UTC+5:30" on a given day.
    offset: (iso) => { const m = Math.round((asUtc(wall(instant(iso, 720, iana(code())), iana(code()))) - instant(iso, 720, iana(code()))) / 60000), a = Math.abs(m); return `UTC${m < 0 ? "−" : "+"}${Math.floor(a / 60)}${a % 60 ? `:${pad(a % 60)}` : ""}`; },
    // A launch's own time, on the calendar's clock.
    launch: (l) => (l.date || launchDate(l)) && l.time ? wall(instant(toISO(launchDate(l)), l.time.split(":").reduce((h, m) => Number(h) * 60 + Number(m)), iana(l.tz || "IST")), iana(code())) : null,
    // "10 am IST", or "8 pm PT (9:30 am IST, Fri 18 Dec)" when the launch is set in another zone.
    launchWords: (l) => {
      const at = V1.tz.launch(l); if (!at) return "";
      const own = `${V1.clock(l.time)} ${l.tz || "IST"}`;
      return (l.tz || "IST") === code() ? own : `${own} (${clock(at.min)} ${code()}${at.iso !== toISO(launchDate(l)) ? `, ${dayOf(at.iso)}` : ""})`;
    },
    // What the viewer's own clock says then; nothing when it's the same.
    mine: (iso, min) => { const w = wall(instant(iso, min, iana(code()))); return w.iso === iso && w.min === min ? "" : `${clock(w.min)}${w.iso !== iso ? `, ${dayOf(w.iso)}` : ""} your time`; },
    // Now, on the calendar's clock. The day is counted from TODAY, so a pinned date still works.
    now: () => { const z = wall(Date.now(), iana(code())), v = wall(Date.now()); return { d: addDays(TODAY, daysFrom(parseISO(v.iso), parseISO(z.iso))), min: z.min }; },
  };
  /* When a touchpoint goes out: a day and minutes past midnight on the calendar's clock. */
  V1.sendAt = (l, k, where) => {
    const d = V1.outDate(l, k); if (!d) return null;
    const usual = { iso: toISO(d), min: (V1.calParts.SEND_AT[where] ?? 10) * 60 };
    const at = launchDate(l) && sameDay(d, launchDate(l)) ? V1.tz.launch(l) : null;
    return at && asUtc(at) > asUtc(usual) ? { ...at, from: "launch" } : { ...usual, from: at && asUtc(at) === asUtc(usual) ? "launch" : "usual" };
  };
  // Blocks: hour slots, with the earliest and every time in them. The grid opens up only when something is outside it.
  V1.calHours = (slots) => ({ H0: Math.min(V1.calParts.H0, ...slots), H1: Math.max(V1.calParts.H1, ...slots.map((h) => h + 1)) });
  V1.tzCell = (iso) => {
    const now = V1.tz.mine(iso, 9 * 60);
    return `<div class="wt-g wt-tz" data-tlo="1" data-th="All times are ${esc(V1.tz.name())}" data-ts="${esc(`${V1.tz.code()}, ${V1.tz.offset(iso)}`)}" data-tl="${esc([now ? `9 am ${V1.tz.code()} is ${now}` : "The same as your clock", "On launch day, touchpoints go out from the launch time", "Other days, at each channel's usual hour"].join("\n"))}">${V1.tz.code()}</div>`;
  };
})();
