/* ── One timeline, two views (⌘K › Timeline › Layout) ──
   List: the plan as days, top to bottom, each day a heading on a thin line and its touchpoints under it, as the
   chat's History and the reference draw it. One row a touchpoint: its name, a quiet line (where, who, why), and
   on the right whatever this place needs (a switch, a status, Preview). Another launch on one of these days is a
   faded row in that day, so a crowded week shows without a second chart.
   Overview: the same days left to right, one lane for this launch and a faded lane for each other launch nearby,
   so the whole calendar's load reads at a glance. It is the "grid" to the list, as on the playbook.
   Used by New launch › How, a launch's Plan tab and its Overview card. Previous keeps the old cards and strip. */
(() => {
  S.tlLook = store.get("tlLook") === "previous" ? "previous" : "new";
  S.tlMode ||= {};
  V1.tlNew = () => isV1() && S.tlLook !== "previous";
  ACT.tlMode = (el) => { S.tlMode[el.dataset.k] = el.dataset.v; };
  const relOf = (d, t) => { if (!d || !t) return ""; const n = daysFrom(d, t); return n === 0 ? "Launch day" : `${Math.abs(n)} day${Math.abs(n) > 1 ? "s" : ""} ${n < 0 ? "before" : "after"}`; };
  const nearby = (l, lo, hi) => LAUNCHES.filter((g) => !g.example && g.id !== l.id && g.id !== "__req" && launchDate(g) && daysFrom(addDays(lo, -3), launchDate(g)) >= 0 && daysFrom(launchDate(g), addDays(hi, 3)) >= 0);

  V1.tlSeg = (key) => {
    const m = S.tlMode[key] || "list";
    return `<span class="seg tv-seg" role="group" aria-label="Timeline view"><button data-act="tlMode" data-k="${key}" data-v="list" aria-pressed="${m === "list"}">${icon("list", 14)} List</button><button data-act="tlMode" data-k="${key}" data-v="overview" aria-pressed="${m === "overview"}">${icon("calendar", 14)} With other launches</button></span>`;
  };

  /* rows: [{ id, name, meta, date (Date|null), rel (label when there's no date), on, late, side, go, sel }] */
  V1.tlView = ({ key, l, d, time = "", rows, others = true, mode }) => {
    mode = mode || S.tlMode[key] || "list";
    const dated = rows.filter((x) => x.date);
    const lo = dated.length ? new Date(Math.min(...dated.map((x) => +x.date), d ? +d : Infinity)) : d;
    const hi = dated.length ? new Date(Math.max(...dated.map((x) => +x.date), d ? +d : -Infinity)) : d;
    const near = others && d && lo ? nearby(l, lo, hi) : [];
    return mode === "overview" && d ? overview({ l, d, rows, near, lo, hi }) : list({ l, d, time, rows, near });
  };

  function list({ l, d, time, rows, near }) {
    const groups = new Map();
    const keyOf = (x) => (x.date ? toISO(x.date) : `rel:${x.rel}`);
    rows.slice().sort((a, b) => (a.date && b.date ? a.date - b.date : (a.out ?? 0) - (b.out ?? 0)) || a.name.localeCompare(b.name)).forEach((x) => { const k = keyOf(x); if (!groups.has(k)) groups.set(k, { date: x.date, rel: x.rel, rows: [], ghosts: [] }); groups.get(k).rows.push(x); });
    near.forEach((g) => { const t = launchDate(g), k = toISO(t); if (!groups.has(k)) groups.set(k, { date: t, rows: [], ghosts: [] }); groups.get(k).ghosts.push(g); });
    const ordered = [...groups.values()].sort((a, b) => (a.date && b.date ? a.date - b.date : 0));
    if (d && !ordered.some((g) => g.date && sameDay(g.date, d))) { ordered.push({ date: d, rows: [], ghosts: [], launchOnly: true }); ordered.sort((a, b) => (a.date && b.date ? a.date - b.date : 0)); }
    const row = (x) => `<div class="tv-r ${x.on === false ? "off" : ""} ${x.late ? "late" : ""} ${x.sel ? "sel" : ""}" ${x.go ? `data-go="${x.go}"` : ""}>
        <span class="tv-dot" aria-hidden="true"></span>
        <span class="tv-n"><b>${esc(x.name)}</b><span>${x.meta}${x.late && x.lateNote !== false ? ` · <em>${x.lateNote || "Too late for this day"}</em>` : ""}</span></span>
        ${x.side ? `<span class="tv-side">${x.side}</span>` : ""}</div>`;
    const ghost = (g) => `<a class="tv-r ghost" href="#/l/${g.id}"><span class="tv-dot" aria-hidden="true"></span><span class="tv-n"><b><span class="tv-emo">${g.icon}</span>${esc(g.name)} launches</b><span>Another launch on this day · ${esc(V1.prioOf ? V1.prioOf(g) : "")}</span></span></a>`;
    return `<div class="tv">${ordered.map((g) => {
      const launch = d && g.date && sameDay(g.date, d), today = g.date && sameDay(g.date, TODAY);
      const when = g.date ? `${DOW[g.date.getDay()]} ${g.date.getDate()} ${MON[g.date.getMonth()]}` : g.rel;
      const rel = g.date && d ? relOf(d, g.date) : "";
      const n = g.rows.filter((x) => x.on !== false).length;
      return `<section class="tv-day ${launch ? "launch" : ""}">
        <div class="tv-h"><span class="tv-hd" aria-hidden="true"></span><b class="tnum">${esc(when)}</b>${rel ? `<span>${launch ? `Launch day${time ? ` · ${esc(time)}` : ""}` : rel}</span>` : ""}${today ? `<span class="tv-today">Today</span>` : ""}<span class="grow"></span>${g.rows.length ? `<span class="tv-c tnum">${n}</span>` : ""}</div>
        ${g.rows.map(row).join("")}${g.ghosts.map(ghost).join("")}${g.launchOnly ? `<div class="tv-r quiet"><span class="tv-dot" aria-hidden="true"></span><span class="tv-n"><span>Nothing else goes out on launch day</span></span></div>` : ""}
      </section>`;
    }).join("")}</div>`;
  }

  /* Overview: days as columns, lanes as rows. This launch is the solid lane; each other launch nearby is a faded
     lane with its own touchpoints, its launch day flagged. Hover a mark for what it is. */
  function overview({ l, d, rows, near, lo, hi }) {
    const from = addDays(lo, -2), to = addDays(new Date(Math.max(+hi, ...near.map((g) => +launchDate(g)))), 2);
    const days = Math.max(14, daysFrom(from, to) + 1);
    const cols = [...Array(days)].map((_, i) => addDays(from, i));
    const lane = (name, sub, items, launchDay, cls, href) => {
      const by = {}; items.forEach((x) => { (by[toISO(x.date)] ||= []).push(x); });
      return `<div class="tlo-lane ${cls}">
        <a class="tlo-lab" ${href ? `href="${href}"` : ""}><b>${name}</b><span>${sub}</span></a>
        <div class="tlo-cells">${cols.map((c) => { const xs = by[toISO(c)] || [], isL = launchDay && sameDay(c, launchDay);
          return `<span class="tlo-cell ${[0, 6].includes(c.getDay()) ? "we" : ""} ${isL ? "launch" : ""}" ${xs.length ? `title="${esc(fmtDay(c))}: ${esc(xs.map((x) => x.name).join(", "))}"` : isL ? `title="${esc(name)} launches ${esc(fmtDay(c))}"` : ""}>
            ${(() => { const live = xs.filter((x) => x.on !== false), late = live.some((x) => x.late); return live.length ? `<i class="tlo-n tnum ${late ? "late" : ""}">${live.length}</i>` : xs.length ? `<i class="tlo-n off tnum">${xs.length}</i>` : ""; })()}</span>`; }).join("")}</div></div>`;
    };
    const mine = rows.filter((x) => x.date);
    const theirs = near.slice(0, 6).map((g) => ({ g, items: kitFor(g).map((k) => ({ name: k.name, date: V1.outDate(g, k), late: false })).filter((x) => x.date) }));
    const head = `<div class="tlo-lane tlo-head"><span class="tlo-lab"></span><div class="tlo-cells">${cols.map((c, i) => `<span class="tlo-cell ${[0, 6].includes(c.getDay()) ? "we" : ""} ${sameDay(c, d) ? "launch" : ""} ${sameDay(c, TODAY) ? "today" : ""}"><b class="tnum">${c.getDate()}</b><span>${i === 0 || c.getDate() === 1 ? MON[c.getMonth()] : DOW[c.getDay()].slice(0, 1)}</span></span>`).join("")}</div></div>`;
    // How busy each day is across every launch here: the number people could hear from us.
    const load = cols.map((c) => mine.filter((x) => x.on !== false && sameDay(x.date, c)).length + theirs.reduce((n, t) => n + t.items.filter((x) => sameDay(x.date, c)).length, 0));
    const loadRow = `<div class="tlo-lane tlo-load"><span class="tlo-lab"><b>Every launch</b><span>Things going out</span></span><div class="tlo-cells">${cols.map((c, i) => `<span class="tlo-cell ${[0, 6].includes(c.getDay()) ? "we" : ""} ${load[i] >= 4 ? "busy" : ""}">${load[i] ? `<em class="tnum">${load[i]}</em>` : ""}</span>`).join("")}</div></div>`;
    return `<div class="tlo"><div class="tlo-sc" data-scroll="tlo-${l.id}"><div class="tlo-in" style="--days:${days}">
        ${head}
        ${lane(`${l.icon || ""} ${esc(l.name)}`, `${mine.filter((x) => x.on !== false).length} touchpoints`, mine, d, "mine")}
        ${theirs.map((t) => lane(`${t.g.icon} ${esc(t.g.name)}`, `Launches ${fmtDay(launchDate(t.g))}`, t.items, launchDate(t.g), "ghost", `#/l/${t.g.id}`)).join("")}
        ${theirs.length ? loadRow : ""}
      </div></div>
      <div class="tlo-key"><span><i class="tlo-n tnum">2</i>Touchpoints that day</span><span><i class="tlo-lk"></i>Launch day</span><span><i class="tlo-n ghostk tnum">2</i>Another launch's</span><span><i class="tlo-n late tnum">1</i>Too late</span>${theirs.length ? `<span><em class="tlo-busyk tnum">4</em>Busy day, 4 or more</span>` : `<span>No other launches in these weeks</span>`}</div>
    </div>`;
  }
})();
