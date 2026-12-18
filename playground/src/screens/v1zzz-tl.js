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
    /* 17 Dec: a row reads in two parts. Left, what it is: the name, with a Late tag beside it when it's behind (so
       an Off track launch shows which items made it so), and one quiet line, where and when. Right, in columns
       that line up row to row like the playbook's table: External or Internal, who has it, the status. Only the
       days carry a dot on the line; the rows don't. */
    const row = (x) => {
      let meta = x.meta || "", trk = "", own = "";
      meta = meta.replace(/<span class="pc-tag [^"]*">[\s\S]*?<\/span>/, (m) => { trk = m; return ""; });
      meta = meta.replace(/<span class="tv-own[\s\S]*$/, (m) => { own = m; return ""; });
      const lateWord = x.late && !/>Late</.test(x.side || "") ? (x.lateNote === false ? "Overdue" : "Too late") : "";
      const lateTip = x.late && x.lateNote !== false ? x.lateNote || "Too late for this day" : "Its ready day has passed";
      return `<div class="tv-r ${x.on === false ? "off" : ""} ${x.late ? "late" : ""} ${x.sel ? "sel" : ""}" ${x.go ? `data-go="${x.go}"` : ""}>
        ${x.thumb ? `<span class="tv-th" aria-hidden="true"><span class="tv-thi ke-frame">${x.thumb}</span></span>` : ""}
        <span class="tv-n"><b><span class="tv-nm">${esc(x.name)}</span>${lateWord ? `<span class="tv-late" title="${esc(lateTip)}">${lateWord}</span>` : ""}</b><span>${meta}${x.ask && V1.isMember && V1.isMember() ? ` · <em>Ask ${esc(x.ask)}</em>` : ""}</span></span>
        ${trk || own ? `<span class="tv-cols">${trk ? `<span class="tv-trk">${trk}</span>` : ""}${own}</span>` : ""}
        ${x.side ? `<span class="tv-side">${x.side}</span>` : ""}</div>`;
    };
    const ghost = (g) => `<a class="tv-r ghost" href="#/l/${g.id}"><span class="tv-n"><b><span class="tv-emo">${g.icon}</span>${esc(g.name)} launches</b><span>Another launch on this day · ${esc(V1.prioOf ? V1.prioOf(g) : "")}</span></span></a>`;
    return `<div class="tv">${ordered.map((g) => {
      const launch = d && g.date && sameDay(g.date, d), today = g.date && sameDay(g.date, TODAY);
      const when = g.date ? `${DOW[g.date.getDay()]} ${g.date.getDate()} ${MON[g.date.getMonth()]}` : g.rel;
      const rel = g.date && d ? relOf(d, g.date) : "";
      const n = g.rows.filter((x) => x.on !== false).length;
      return `<section class="tv-day ${launch ? "launch" : ""}">
        <div class="tv-h"><span class="tv-hd" aria-hidden="true"></span><b class="tnum">${esc(when)}</b>${rel ? `<span>${launch ? `Launch day${time ? ` · ${esc(time)}` : ""}` : rel}</span>` : ""}${today ? `<span class="tv-today">Today</span>` : ""}<span class="grow"></span>${g.rows.length ? `<span class="tv-c tnum">${n}</span>` : ""}</div>
        ${g.rows.map(row).join("")}${g.ghosts.map(ghost).join("")}${g.launchOnly ? `<div class="tv-r quiet"><span class="tv-n"><span>Nothing else goes out on launch day</span></span></div>` : ""}
      </section>`;
    }).join("")}</div>`;
  }

  /* Overview (27 Nov, redrawn to read at a glance): days left to right in weeks, with Today and Launch as lines.
     This launch's lane first: a dot a day something goes out, its number inside when more than one does, red when
     too late. Then each other launch nearby, labelled by how much of this launch's audience it reaches too (the
     same people, a share, or different people), its dots as strong as that overlap. A day where the same people get
     both is tinted. The last row is what one person in this audience gets that day, as a number, red past the
     playbook's daily limit. Hovering anything shows what goes out. */
  const tipAttr = (title, sub, lines) => `data-tlo="1" data-th="${esc(title)}" data-ts="${esc(sub)}" data-tl="${esc(lines.join("\n"))}"`;
  function overview({ l, d, rows, near, lo, hi }) {
    const from = mondayOf(addDays(lo, -2)), end = new Date(Math.max(+hi, +TODAY, ...near.map((g) => +launchDate(g))));
    const days = Math.max(21, Math.ceil((daysFrom(from, end) + 3) / 7) * 7);
    const cols = [...Array(days)].map((_, i) => addDays(from, i));
    const pos = (c) => `${(((daysFrom(from, c) + 0.5) / days) * 100).toFixed(3)}%`;
    const at = (c) => `calc(var(--lab) + (100% - var(--lab)) * ${(((daysFrom(from, c) + 0.5) / days)).toFixed(4)})`;
    const mine = rows.filter((x) => x.date), live = mine.filter((x) => x.on !== false);
    const REL = { full: ["same", "Same people"], part: ["part", ""], none: ["apart", "Different people"] };
    const theirs = near.slice(0, 6).map((g) => { const o = V1.audOverlap ? V1.audOverlap(l, g) : { kind: "full", why: "" };
      return { g, o, items: kitFor(g).map((k) => ({ id: k.id, name: k.name, date: V1.outDate(g, k) })).filter((x) => x.date) }; });
    // A message is what the budget counts: in the product (one per launch a day, however many cards), an email, a push.
    // Team work (the brief, a support note) reaches no user, so it is never a message.
    const whereOf = (x) => { const c = x.id === "brief" ? null : V1.cat({ id: x.id }); return c && !c.team ? c.where : null; };
    const msgs = (name, xs, c) => { const on = xs.filter((x) => sameDay(x.date, c)), home = on.filter((x) => whereOf(x) === "home"), rest = on.filter((x) => ["inbox", "phone"].includes(whereOf(x)));
      return [...(home.length ? [`${name}: in the product (${home.map((x) => x.name).join(", ")})`] : []), ...rest.map((x) => `${name}: ${x.name}`)]; };
    const byDay = (xs) => { const m = {}; xs.forEach((x) => { (m[toISO(x.date)] ||= []).push(x); }); return m; };
    const mineBy = byDay(live), allMine = byDay(mine);
    // Days the same people get this launch and another one: tinted across the chart.
    const sameDays = (load) => load.filter(({ c, xs }) => xs.length > cap && msgs("", live, c).length && theirs.some((t) => t.o.kind === "full" && msgs("", t.items, c).length)).map((x) => x.c);
    const mark = (c, xs, cls, title, sub, isL) => { const n = xs.length;
      return `<span class="tlx-dot ${cls} ${n >= 2 ? "n" : ""} ${isL ? "launch" : ""}" style="left:${pos(c)}" ${tipAttr(title, sub, xs.map((x) => x.label || x.name))}>${n >= 2 ? `<b class="tnum">${n}</b>` : ""}</span>`; };
    const mineLane = `<div class="tlx-lane mine"><span class="tlx-lab"><b>${l.icon || ""} ${esc(l.name)}</b><span>This launch · ${plural(live.length, "touchpoint")}</span></span>
      <div class="tlx-track"><i class="tlx-line"></i>${Object.entries(allMine).map(([iso, xs]) => { const c = parseISO(iso), on = xs.filter((x) => x.on !== false), late = on.some((x) => x.late), isL = sameDay(c, d);
        return mark(c, (on.length ? on : xs).map((x) => ({ name: x.name, label: `${x.name}${x.on === false ? " (off)" : x.late ? " (too late)" : ""}` })), `${late ? "late" : ""} ${on.length ? "" : "off"}`, `${fmtDay(c)}${isL ? " · Launch day" : ""}`, `${l.name} · ${plural(on.length, "touchpoint")}`, isL); }).join("")}
        ${allMine[toISO(d)] ? "" : `<span class="tlx-dot ring launch" style="left:${pos(d)}" ${tipAttr(`${fmtDay(d)} · Launch day`, l.name, ["Nothing else goes out that day"])}></span>`}</div></div>`;
    const otherLane = (t) => { const [cls, word] = REL[t.o.kind], by = byDay(t.items), gd = launchDate(t.g);
      const chip = `<span class="tlx-rel ${cls}">${esc(t.o.kind === "full" && t.o.who ? `${t.o.who} get both` : word || `At most ${V1.audPc ? V1.audPc(t.o.share) : `${Math.round(t.o.share * 100)}%`} get both`)}</span>`;
      return `<div class="tlx-lane other ${cls}"><a class="tlx-lab" href="#/l/${t.g.id}"><b>${t.g.icon} ${esc(t.g.name)}</b><span>Launches ${fmtDay(gd)}</span>${chip}</a>
        <div class="tlx-track"><i class="tlx-line"></i>${Object.entries(by).map(([iso, xs]) => { const c = parseISO(iso); return mark(c, xs, "", fmtDay(c), `${t.g.name} · ${t.o.why}`, sameDay(c, gd)); }).join("")}
        ${by[toISO(gd)] ? "" : `<span class="tlx-dot ring launch" style="left:${pos(gd)}" ${tipAttr(`${fmtDay(gd)} · ${t.g.name} launches`, t.o.why, [])}></span>`}</div></div>`; };
    // What one person in this audience gets each day: this launch, plus the launches that reach them too.
    const cap = V1.caps ? V1.caps().all.day : 2;
    const meet = theirs.filter((t) => t.o.kind !== "none");
    const load = cols.map((c) => ({ c, xs: [...msgs(l.name, live, c), ...meet.flatMap((t) => msgs(t.g.name, t.items, c).map((x) => `${x}${t.o.kind === "part" ? " (some people)" : ""}`))] }));
    const same = sameDays(load);
    const loadRow = `<div class="tlx-lane load"><span class="tlx-lab"><b>One person gets</b><span>Messages, in this audience</span></span><div class="tlx-track">${load.filter((x) => x.xs.length).map(({ c, xs }) => `<span class="tlx-n tnum ${xs.length > cap ? "over" : xs.length === cap ? "full" : ""}" style="left:${pos(c)}" ${tipAttr(fmtDay(c), `${plural(xs.length, "message")} for one person${xs.length > cap ? `, over the limit of ${cap}` : ""}`, xs)}>${xs.length}</span>`).join("")}</div></div>`;
    const wk = [...Array(days / 7)].map((_, w) => addDays(from, w * 7));
    const head = `<div class="tlx-lane head"><span class="tlx-lab"></span><div class="tlx-track">
        ${wk.map((m, w) => `<span class="tlx-wk ${w % 2 ? "alt" : ""}" style="left:${((w * 7) / days * 100).toFixed(3)}%;width:${(7 / days * 100).toFixed(3)}%"><b>${w === 0 || m.getDate() <= 7 ? `${MON[m.getMonth()]} ` : ""}${m.getDate()}</b></span>`).join("")}
        ${cols.map((c) => `<span class="tlx-d tnum ${sameDay(c, d) ? "launch" : ""} ${sameDay(c, TODAY) ? "today" : ""} ${c.getDay() % 6 === 0 ? "we" : ""}" style="left:${pos(c)}">${c.getDate()}</span>`).join("")}</div></div>`;
    const inRange = (c) => daysFrom(from, c) >= 0 && daysFrom(c, addDays(from, days - 1)) >= 0;
    const past = "";
    const lines = `${past}${same.map((c) => `<i class="tlx-same" style="left:${at(c)}" aria-hidden="true"></i>`).join("")}
      <i class="tlx-v launch" style="left:${at(d)}"><span>Launch</span></i>${inRange(TODAY) && !sameDay(TODAY, d) ? `<i class="tlx-v today" style="left:${at(TODAY)}"><span>Today</span></i>` : ""}`;
    const sameN = theirs.filter((t) => t.o.kind === "full").length;
    const busiest = load.reduce((a, x) => (x.xs.length > a.xs.length ? x : a), { xs: [] });
    const facts = `<div class="tlx-facts">
      <span><b class="tnum">${plural(live.length, "touchpoint")}</b><span>from ${mine.length ? fmtDay(new Date(Math.min(...mine.map((x) => +x.date)))) : "–"} to ${mine.length ? fmtDay(new Date(Math.max(...mine.map((x) => +x.date)))) : "–"}</span></span>
      <span class="${sameN ? "bad" : ""}"><b>${theirs.length ? (sameN ? `${plural(sameN, "launch", "launches")} ${sameN === 1 ? "reaches" : "reach"} the same people` : "No launch reaches the same people") : "No other launches nearby"}</b><span>${theirs.length ? `${plural(theirs.length, "other launch", "other launches")} in these weeks` : "These weeks are yours"}</span></span>
      <span class="${busiest.xs.length > cap ? "bad" : ""}"><b class="tnum">${busiest.xs.length ? `${busiest.xs.length} on ${fmtDay(busiest.c)}` : "Nothing"}</b><span>The most messages one person gets in a day; the limit is ${cap}</span></span></div>`;
    return `<div class="tlx">${facts}<div class="tlx-sc" data-scroll="tlo-${l.id}"><div class="tlx-in" style="--days:${days}">
        ${head}${lines}${mineLane}${theirs.map(otherLane).join("")}${loadRow}
      </div></div>
      <div class="tlx-key"><span><i class="tlx-dot k"></i>Goes out</span><span><i class="tlx-dot k n"><b>3</b></i>Three that day</span><span><i class="tlx-dot k late"></i>Too late</span><span><i class="tlx-dot k ring"></i>Launch day</span><span><i class="tlx-same k"></i>Same people, over the day's limit</span><span class="tlo-hint">Point at anything for what goes out</span></div>
    </div>`;
  }
  // One hover card for every dot and bar, placed by the pointer so the scrolling chart never clips it.
  const tip = () => document.getElementById("tlo-tip") || Object.assign(document.body.appendChild(document.createElement("div")), { id: "tlo-tip", className: "tlo-tip", role: "tooltip" });
  document.addEventListener("mouseover", (e) => {
    const m = e.target.closest && e.target.closest("[data-tlo]"); const t = document.getElementById("tlo-tip");
    if (!m) { if (t) t.classList.remove("on"); return; }
    const el = tip(), lines = (m.dataset.tl || "").split("\n").filter(Boolean);
    el.innerHTML = V1.tipCard ? V1.tipCard(m.dataset, lines) : `<b>${esc(m.dataset.th)}</b><span>${esc(m.dataset.ts)}</span>`;
    const r = m.getBoundingClientRect(); el.classList.add("on");
    const w = el.offsetWidth, h = el.offsetHeight;
    el.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2))}px`;
    el.style.top = `${r.top - h - 8 < 8 ? r.bottom + 8 : r.top - h - 8}px`;
  });
})();
