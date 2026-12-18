/* ── Back, type and brand colour (10 Dec) ──
   A deep page (a launch, its plan or words, Settings, How it works, a page not found) opens with a link back to the
   page you came from: Overview, Launches, My items, Results or the playbook. Reached from a link with no page behind
   it, it goes to the Overview. The type scale and the brand colour's use are in v1zzzzzzzzz-system.css; ⌘K can bring
   back the previous look of each. */
(() => {
  if (typeof V1 === "undefined" || !V1.head) return;
  const TOP = { launches: "Overview", "launches/all": "Launches", mine: "Tasks", budget: "Overview", results: "Results", playbook: "The playbook" };
  const keyOf = () => location.hash.replace(/^#\/?/, "").split("/").slice(0, 2).join("/");
  const topOf = () => { const k = keyOf(); return TOP[k] ? k : TOP[k.split("/")[0]] && k.split("/")[0] !== "launches" ? k.split("/")[0] : null; };
  S.backTo ||= { hash: "#/launches", label: "Overview" };
  const note = () => { const t = topOf(); if (t) S.backTo = { hash: `#/${t}`, label: TOP[t] }; };
  note(); addEventListener("hashchange", note);

  const deep = () => { const r = parseRoute(); return isV1() && (r.name === "launch" || r.name === "settings" || r.name === "how" || r.name === "notfound"); };
  const head = V1.head;
  V1.head = (o = {}) => {
    const html = head(o);
    if (!deep() || typeof html !== "string" || html.includes("vh-back")) return html;
    const b = S.backTo;
    return html.replace('<div class="vh-t">', `<div class="vh-t"><a class="vh-back" href="${b.hash}">${icon("arrowL", 14)}<span>${esc(b.label)}</span></a>`);
  };

  // The previous look of type and of the brand colour, kept to compare (⌘K › Look).
  S.typeSys = store.get("typeSys") === "previous" ? "previous" : "unified";
  S.brandUse = store.get("brandUse") === "previous" ? "previous" : "main";
  V1.applySystem = () => { document.documentElement.dataset.type = S.typeSys; document.documentElement.dataset.brandUse = S.brandUse; }; // 12 Dec: its own attribute, so it never overwrites the brand (Blue or Green)
  V1.applySystem();

  /* ── Overview (10 Dec) ── the message budget's marks and Add event are off unless ⌘K shows them; the zone menu
     sits in the corner over the launches (as it was) or in the toolbar beside Today. */
  S.ovMsgs = store.get("ovMsgs") === "shown" ? "shown" : "hidden";
  S.addEv = store.get("addEv") === "shown" ? "shown" : "hidden";
  S.otlTzAt = store.get("otlTzAt") === "toolbar" ? "toolbar" : "corner";
  if (V1.evHead) { const evHead = V1.evHead; V1.evHead = () => { const h = evHead(); return S.addEv === "shown" ? h : ""; /* events to review go with Add event: both are the calendar events, one switch */ }; }

  /* ── The hover card, one for every calendar and timeline (10 Dec) ──
     What it is (the launch's icon, the name, when), a tag for what needs attention (late, two launches, launch day),
     the details as rows (the first part of each the name, the rest quiet), and what a click does at its foot. */
  V1.tipCard = (ds, lines) => {
    const all = `${ds.ts} ${lines.join(" ")}`.toLowerCase();
    const hint = lines.filter((x) => /^(click|drag)/i.test(x));
    const body = lines.filter((x) => !hint.includes(x));
    const tag = /two launches/.test(all) ? ["clash", "Two launches"] : /\blate\b|too late|off track|over the limit/.test(all) ? ["late", /off track/.test(all) ? "Off track" : /over the limit/.test(all) ? "Over the limit" : "Late"] : /at risk|at the limit/.test(all) ? ["risk", /at risk/.test(all) ? "At risk" : "At the limit"] : /^launch day/i.test(ds.ts || "") ? ["launch", "Launch day"] : null;
    const sub = tag && tag[0] === "launch" ? (ds.ts || "").replace(/^launch day\s*·\s*/i, "") : ds.ts; // the tag already says it
    const quiet = (t) => (tag && tag[0] === "late" ? t.replace(/(^|\s·\s)late$/i, "").trim() : t); // so does Late
    const row = (x) => { x = quiet(x); if (!x) return ""; const lt = / \(too late\)$/.exec(x); if (lt) return `<li><span class="tc-a">${esc(x.slice(0, lt.index))}</span><em class="tc-lt">Late</em></li>`; /* 17 Dec: a tag, not words cut off */ const i = x.indexOf(" · "); const c = x.indexOf(": "); if (/^due /i.test(x)) return `<li class="tc-due">${icon("clock", 12)}<span>${esc(x)}</span></li>`; if (c > 0 && c < 24 && (i < 0 || c < i)) return `<li><span class="tc-a">${esc(x.slice(0, c))}</span><span class="tc-b">${esc(x.slice(c + 2))}</span></li>`; return i > 0 ? `<li><span class="tc-a">${esc(x.slice(0, i))}</span><span class="tc-b">${esc(x.slice(i + 3))}</span></li>` : `<li><span class="tc-a">${esc(x)}</span></li>`; };
    return `<div class="tc-h">${ds.ti ? `<span class="tc-ic">${esc(ds.ti)}</span>` : ""}<div class="tc-t"><b>${esc(ds.th)}</b>${sub ? `<span class="tc-s">${esc(sub)}</span>` : ""}</div>${tag ? `<em class="tc-tag ${tag[0]}">${tag[1]}</em>` : ""}</div>`
      + (body.length ? `<ul class="tc-l">${body.slice(0, 6).map(row).join("")}${body.length > 6 ? `<li class="tc-more">and ${body.length - 6} more</li>` : ""}</ul>` : "")
      + (hint.length ? `<div class="tc-f">${esc(hint.join(" · "))}</div>` : "");
  };
})();

/* ── Search, launches only (10 Dec) ──
   Search finds a launch, nothing else: a touchpoint opens from its launch, a page from the sidebar. Each row is the
   launch's icon, its name with the typed part in bold, and its day, so two launches with one name still read apart.
   About four and a half rows show; the half row says there is more below. ⌘K › Search › Previous brings back the old
   palette (launches, touchpoints and pages, with health). */
(() => {
  S.searchUi = store.get("searchUi") === "previous" ? "previous" : "launches";
  const all = () => V1.byPriority().concat(LAUNCHES.filter((l) => l.example));
  const dayOf = (l) => (l.rollout ? "Rolling out" : launchDate(l) ? fmtDay(launchDate(l)) : "No date");
  // Upcoming first, soonest at the top; then rolling out; then what's passed, latest first; then no date.
  const rank = (l) => { const d = launchDate(l); if (l.rollout) return 2e6; if (!d) return 4e6; const n = daysFrom(TODAY, d); return n >= 0 ? n : 3e6 - n; };
  const results = () => {
    const q = (S.cmd.q || "").trim().toLowerCase();
    const ls = all().filter((l) => !q || l.name.toLowerCase().includes(q));
    return ls.sort((a, b) => (q ? (a.name.toLowerCase().startsWith(q) ? 0 : 1) - (b.name.toLowerCase().startsWith(q) ? 0 : 1) : 0) || rank(a) - rank(b));
  };
  const mark = (name) => {
    const q = (S.cmd.q || "").trim(); if (!q) return esc(name);
    const i = name.toLowerCase().indexOf(q.toLowerCase()); if (i < 0) return esc(name);
    return `${esc(name.slice(0, i))}<mark>${esc(name.slice(i, i + q.length))}</mark>${esc(name.slice(i + q.length))}`;
  };
  const prev = MODALS.v1Cmd;
  MODALS.v1Cmd = (m) => {
    if (S.searchUi === "previous") return prev(m);
    const rs = results(), i = Math.min(S.cmd.i, Math.max(0, rs.length - 1)), q = (S.cmd.q || "").trim();
    return `<div class="modal cmd sx" role="dialog" aria-modal="true" aria-label="Search launches">
      <label class="sx-q">${icon("search", 16)}<input data-in="v1CmdQ" value="${esc(S.cmd.q)}" placeholder="Search launches" aria-label="Search launches" autocomplete="off" spellcheck="false"><kbd class="kbd">esc</kbd></label>
      ${rs.length ? `<div class="sx-list" role="listbox" aria-label="Launches">${rs.map((l, n) => `<a class="sx-row${n === i ? " on" : ""}" role="option" aria-selected="${n === i}" href="#/l/${l.id}" data-act="v1CmdGo" data-href="#/l/${l.id}"><span class="tile sm">${l.icon}</span><b class="ellipsis">${mark(l.name)}</b><span class="sx-d tnum">${dayOf(l)}</span></a>`).join("")}</div>`
        : `<div class="sx-none"><p>No launch called “${esc(q)}”</p><a class="btn sm" href="#/new" data-act="closeModal">${icon("plus", 14)}New launch</a></div>`}
      <div class="sx-f"><span><kbd class="kbd">↑</kbd><kbd class="kbd">↓</kbd> to move</span><span><kbd class="kbd">↵</kbd> to open</span><span class="sx-n tnum">${q ? `${rs.length} of ${all().length}` : plural(all().length, "launch", "launches")}</span></div>
    </div>`;
  };
  window.addEventListener("keydown", (e) => {
    if (S.searchUi === "previous" || !S.modal || S.modal.kind !== "v1Cmd") return;
    const rs = results(); if (!/^(ArrowDown|ArrowUp|Enter)$/.test(e.key)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.key === "Enter") { const l = rs[Math.min(S.cmd.i, rs.length - 1)]; if (!l) return; S.modal = null; go(`#/l/${l.id}`); return; }
    S.cmd.i = (Math.min(S.cmd.i, rs.length - 1) + (e.key === "ArrowDown" ? 1 : -1) + rs.length) % Math.max(1, rs.length);
    render(); document.querySelector(".sx-row.on")?.scrollIntoView({ block: "nearest" });
  }, true);
})();

/* The Launches table's headings stick right under the title and filter, whatever their height. */
(() => {
  let raf = 0;
  const fit = () => { raf = 0; const t = document.querySelector(".lx-top"), m = document.querySelector(".main"); if (t && m) m.style.setProperty("--lx-top", `${t.offsetHeight}px`); };
  new MutationObserver(() => { if (!raf) raf = requestAnimationFrame(fit); }).observe(document.documentElement, { childList: true, subtree: true });
  addEventListener("resize", fit);
})();

/* ── A launch's page, version 2 (10 Dec) ──
   Header: back, then the name with its health tag, then only what people act on (owner, priority, size); who it's for,
   which plans, where and which region sit behind Details. Overview: four facts that keep their names in every state,
   then Decisions (only what a person must answer, each with one button) and Results (which touchpoint worked, once
   it's out; one line before). The Plan tab is called Touchpoints. ⌘K › A launch › Page brings back the previous one. */
(() => {
  S.lpV2 = store.get("lpV2") === "previous" ? "previous" : "new";
  const viewer = () => !!(V1.isMember && V1.isMember());
  const seed = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return () => ((h = (h * 1103515245 + 12345) >>> 0) % 1000) / 1000; };
  const isOut = (l) => !!(l.rollout || (V1.lifeLaunched && V1.lifeLaunched(l)));
  const passedNoWord = (l) => { const d = launchDate(l); return !!d && !l.rollout && daysFrom(d, TODAY) > 0 && !isOut(l); };

  function header(l, oldHead) {
    const h = V1.health(l), back = (oldHead.match(/<a class="vh-back"[\s\S]*?<\/a>/) || [""])[0];
    const right = (oldHead.match(/<div class="vh-r">[\s\S]*<\/div>\s*<\/header>/) || ["</header>"])[0].replace(/<\/header>$/, "");
    const lead = V1.leadOf ? V1.leadOf(l) : "", lv = levelOf(l);
    const size = l.kind === "festival" ? "Festival" : lv ? levelName(lv) : "Size to decide";
    const parts = (V1.targetLine ? V1.targetLine(V1.target(l)) : "").split(" · ");
    const det = [["Who", parts[0]], ["Plans", parts[1]], ["Where", parts[2]], ["Region", parts[3]]].filter(([, v]) => v);
    const time = l.time && V1.clock ? `${V1.clock(l.time)} ${l.tz || "IST"}` : "";
    if (time) det.unshift(["Goes out", time]);
    return `<header class="vh lh2">
      ${back}
      <div class="lh2-row"><div class="lh2-t"><span class="tile">${l.icon}</span><h1>${esc(l.name)}</h1><span class="otl-hc ${h.status}">${esc(h.label)}</span></div>${right}</div>
      <div class="lh2-meta"><span>${lead ? `Owner <b>${esc(lead)}</b>` : `<span class="lx-q">No owner</span>`}</span><span>${esc(V1.prioOf(l))}</span><span>${esc(size)}</span>
        <details class="lp-ask lh2-det"><summary>Details${icon("chevD", 14)}</summary><dl class="lh2-dl">${det.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join("")}</dl></details></div>
    </header>`;
  }

  function strip(l) {
    const d = launchDate(l), kit = kitFor(l), ok = kit.filter((k) => k.status === "approved").length, late = kit.filter((k) => k.late).length;
    const next = kit.map((k) => ({ k, t: V1.outDate(l, k) })).filter((x) => x.t && daysFrom(TODAY, x.t) >= 0 && !V1.cat(x.k).team).sort((a, b) => a.t - b.t)[0];
    const cell = (label, value, sub, extra = "", tone = "") => `<div class="lh2-c"><span class="lh2-cl">${label}</span><b class="tnum ${tone}">${value}</b><span class="lh2-cs">${sub || ""}</span>${extra}</div>`;
    const day = l.rollout ? cell("Launch day", "Rolling out", `Day ${l.day || 1} · at ${esc(l.rollout)} of users`)
      : d ? cell("Launch day", fmtDay(d), esc(inDays(d)).replace(/^./, (c) => c.toUpperCase())) : cell("Launch day", "Not set", "Pick a day to plan it");
    const pct = kit.length ? Math.round((ok / kit.length) * 100) : 0;
    // 12 Dec: the same shape as the other three, a value and one line under it; the bar it had made it the odd one out.
    const ready = cell("Ready", `${ok} of ${kit.length}`, !kit.length ? "Nothing planned yet" : ok === kit.length ? "Everything's ready" : `${plural(kit.length - ok, "touchpoint")} to go`);
    const lateC = cell("Late", late ? String(late) : "None", late ? "With the people on them" : "Nothing behind", "", late ? "late-ink" : "");
    const nextC = next ? cell("Next out", esc(next.k.name), `${fmtDay(next.t)} · ${esc(inDays(next.t))}`) : cell("Next out", !d && !l.rollout ? "Not yet" : "Everything's out", !d && !l.rollout ? "Dates come with the launch day" : "Nothing left to send");
    return `<section class="card lh2-strip">${day}${ready}${lateC}${nextC}</section>`;
  }

  ACT.n5DecDone = (el) => { const l = launchById(el.dataset.id); if (!l || !l.decisions) return; l.decisions = l.decisions.filter((x) => x.what !== el.dataset.w); HOOKS.log(l.id, "lead", `Decided: ${el.dataset.w.toLowerCase()}`, ""); toast("Marked as decided"); };
  function decisions(l) {
    const out = [], d = launchDate(l), until = d ? daysFrom(TODAY, d) : null, kit = kitFor(l), c = conflictFor(l), act = !viewer();
    if (passedNoWord(l)) out.push({ t: `Did it go out on ${fmtDay(d)}?`, sub: "Results start once someone says it went out", btn: `<button class="btn sm" data-act="v1LifeOut" data-id="${l.id}">It went out</button><button class="btn sm" data-act="planEdit" data-id="${l.id}">Pick a new day</button>` });
    if (!d && !l.rollout && l.kind !== "festival") out.push({ t: "Pick a launch day", sub: "Teams plan their dates from it", btn: `<button class="btn sm" data-act="planEdit" data-id="${l.id}">Pick a day</button>` });
    if (l.kind !== "festival" && !levelOf(l)) out.push({ t: "Pick a size", sub: "It decides which touchpoints the plan suggests", btn: `<button class="btn sm" data-act="planEdit" data-id="${l.id}">Set size</button>` });
    if (c && !c.resolved) { const others = c.launches.filter((x) => x.id !== l.id).map((x) => x.name).join(" and "); out.push({ t: `Clash with ${others} on ${fmtDay(c.date)}`, sub: "Each person sees one launch a day: say which goes first, or move one", btn: `<a class="btn sm" href="#/l/${l.id}/plan">Decide</a>` }); }
    const w = widen(l); if (w) out.push(w);
    const work = V1.workTodos ? V1.workTodos(l) : [];
    let missed = false;
    for (const x of work) {
      const ask = /^(.*) asks for more time · (.*)$/.exec(x.t);
      if (ask) out.push({ t: `${ask[1]} asks for more time`, sub: `${ask[2]}: ${x.sub}`, btn: x.btn });
      else if (/missed$/.test(x.t)) { missed = true; out.push({ t: `${x.t} ${"their day"}`, sub: x.sub.replace(/^Meant to reach users already: /, ""), btn: x.btn }); }
    }
    const dayLate = !missed && d && until >= 0 && until <= 3 ? kit.filter((k) => k.late && V1.cat(k).out === 0) : [];
    if (dayLate.length) out.push({ t: `${plural(dayLate.length, "touchpoint")} won't make launch day`, sub: `${dayLate.slice(0, 2).map((k) => k.name).join(", ")}${dayLate.length > 2 ? ` and ${dayLate.length - 2} more` : ""}. Move the day, or launch without them`, btn: `<a class="btn sm" href="#/l/${l.id}/plan">Open touchpoints</a>` });
    // What New launch left for later: each one due when the first touchpoint that needs it is due. The day has its own row above.
    (l.decisions || []).filter((x) => x.what !== "Pick the launch day").forEach((x, i) => { const by = x.by ? parseISO(x.by) : null; out.push({ t: x.what, sub: `${x.why}. ${by ? (daysFrom(TODAY, by) <= 0 ? "Due now" : `Due ${fmtDay(by)}`) : "Due before work is dated"}`, btn: `<button class="btn sm" data-act="n5DecDone" data-id="${l.id}" data-w="${esc(x.what)}">Done</button>` }); });
    const rows = out.map((x) => `<div class="lh2-dr"><span class="grow"><b>${esc(x.t)}</b><span>${esc(x.sub)}</span></span>${act && x.btn ? `<span class="lh2-db">${x.btn}</span>` : ""}</div>`).join("");
    return `<section class="card lh2-box lh2-dec"><div class="lh2-bh"><h2>Decisions</h2>${out.length ? `<span class="lh2-n tnum">${out.length}</span>` : ""}</div>
      <div class="lh2-sb">${out.length ? rows : `<div class="lh2-es"><span class="lh2-ei">${icon("check", 20)}</span><b>Nothing to decide</b><span>Questions that need you show up here: a missed day, a clash, a rollout to widen.</span></div>`}</div></section>`;
  }

  // One set of example numbers per launch, shared by the Overview and the Results tab (the same seed the old tab used).
  function numbers(l) {
    // A launch confirmed out with no stored numbers yet gets example ones from its day, so Out never reads "not started".
    // Real launches (EMPTY) never do (10 Dec): made-up numbers on a real launch read as true. They wait for real ones.
    const d0 = launchDate(l), since = d0 ? daysFrom(d0, TODAY) + 1 : 0;
    const res = (EMPTY ? null : RESULTS[l.id]) || (!EMPTY && isOut(l) && since > 0 ? { day: since, metrics: [{ name: "Tried it in 7 days", value: 44, target: 40 }, { name: "Came back in 14 days", value: since >= 14 ? 52 : null, target: 50 }] } : null);
    if (!res) return null;
    const r = seed(l.id), tried = res.metrics.find((m) => /7 days/.test(m.name)) || { value: 0 }, kept = res.metrics.find((m) => /Came back/.test(m.name));
    const trend = [...Array(res.day)].map((_, i) => Math.round((tried.value || 0) * (1 - Math.exp(-(i + 1) / 3)) * (0.9 + r() * 0.2)));
    const tp = kitFor(l).filter((k) => !V1.cat(k).team).slice(0, 8).map((k) => ({ k, sent: Math.round(8000 + r() * 30000), open: Math.round(30 + r() * 40), click: Math.round(4 + r() * 18), led: Math.round(2 + r() * 14) })).sort((a, b) => b.led - a.led);
    return { res, day: res.day, reached: 48200, open: 52, click: 24, tried: tried.value, kept: kept && kept.value != null ? kept.value : null, trend, tp };
  }
  const n = (v) => v.toLocaleString("en-IN");

  // Which touchpoint worked: the same table on the Overview (top 5) and the Results tab (all of them).
  function tpTable(l, nb, limit) {
    const rows = limit ? nb.tp.slice(0, limit) : nb.tp, top = Math.max(...nb.tp.map((x) => x.led), 1);
    return `<div class="lh2-tp" role="table"><div class="lh2-tr h" role="row"><span>Touchpoint</span><span>Reached</span><span>Clicked</span><span>Then tried it</span></div>
      ${rows.map((x, i) => `<div class="lh2-tr" role="row"><span class="lh2-tn"><span class="grow"><span class="lh2-tnr"><b class="ellipsis">${esc(x.k.name)}</b>${i === 0 ? `<span class="otl-hc on">Best</span>` : ""}</span><i>${esc(V1.WHERE[V1.cat(x.k).where].name)}</i></span></span><span class="tnum">${n(x.sent)}</span><span class="tnum">${x.click}%</span><span class="lh2-tb"><span class="lh2-tbar"><i style="width:${Math.round((x.led / top) * 100)}%"></i></span><b class="tnum">${x.led}%</b></span></div>`).join("")}</div>`;
  }

  // Out, but nothing measured yet: say so, and what it waits on, instead of numbers nobody measured.
  const NOT_YET = "Its reach comes from the MoEngage campaigns linked to it, and who tried it from PostHog. Both connect in Settings › Connections.";
  const unmeasured = (l) => `<section class="card lh2-box lh2-res"><div class="lh2-bh"><span class="grow"><h2>Which touchpoint worked</h2></span></div><div class="lh2-sb"><div class="lh2-es"><span class="lh2-ei">${icon("chart", 20)}</span><b>Not measured yet</b><span>${NOT_YET}</span></div></div></section>`;
  V1.lhUnmeasured = (l) => EMPTY && isOut(l) && !numbers(l);

  // Overview: results show only once it's out. Before that the Launch day fact already says when they start.
  function results(l) {
    const nb = isOut(l) && numbers(l), d = launchDate(l);
    if (!nb && V1.lhUnmeasured(l)) return unmeasured(l);
    if (!nb) {
      const when = passedNoWord(l) ? "once someone says it went out" : d && daysFrom(TODAY, d) === 0 ? "today, once it goes out" : d ? `on ${fmtDay(d)}` : "on its launch day";
      return `<section class="card lh2-box lh2-res"><div class="lh2-bh"><span class="grow"><h2>Which touchpoint worked</h2></span></div><div class="lh2-sb"><div class="lh2-es"><span class="lh2-ei">${icon("chart", 20)}</span><b>Results start ${when}</b><span>Each touchpoint gets ranked by who clicked, then tried it, from MoEngage and PostHog.</span></div></div></section>`;
    }
    return `<section class="card lh2-box lh2-res"><div class="lh2-bh"><span class="grow"><h2>Which touchpoint worked</h2><span class="lh2-bs">Ranked by who clicked, then tried it within a day · example numbers</span></span><a class="btn sm ghost" href="#/l/${l.id}/results">All results</a></div><div class="lh2-sb">${tpTable(l, nb, 0)}</div></section>`;
  }

  // Tried it, day by day: the product's analytics chart (grid, axis, a point to hover for the day's number).
  function chart(nb) {
    const t = nb.trend, W = 640, H = 200, L = 40, R = 16, T = 16, B = 32, max = Math.max(10, Math.ceil(Math.max(...t) / 10) * 10);
    const x = (i) => L + (i / Math.max(1, t.length - 1)) * (W - L - R), y = (v) => T + (1 - v / max) * (H - T - B), step = (W - L - R) / Math.max(1, t.length - 1);
    const grid = [0, max / 2, max].map((v) => `<line class="g" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="ax" x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${v}%</text>`).join("");
    const pts = t.map((v, i) => { const tx = Math.min(Math.max(x(i), L + 56), W - R - 56); return `<g class="hp"><rect class="hit" x="${x(i) - step / 2}" y="${T}" width="${step}" height="${H - T - B}"/><line x1="${x(i)}" x2="${x(i)}" y1="${T}" y2="${H - B}"/><circle cx="${x(i)}" cy="${y(v)}" r="4"/><g class="tt"><rect x="${tx - 52}" y="${Math.max(0, y(v) - 52)}" width="104" height="40" rx="8"/><text x="${tx}" y="${Math.max(0, y(v) - 52) + 17}" text-anchor="middle" class="t1">Day ${i + 1}</text><text x="${tx}" y="${Math.max(0, y(v) - 52) + 32}" text-anchor="middle" class="t2">${v}% tried it</text></g></g>`; }).join("");
    return `<svg class="lh2-ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="Tried it rises to ${t[t.length - 1]}% by day ${t.length}">${grid}<text class="ax" x="${L}" y="${H - 8}">Day 1</text><text class="ax" x="${W - R}" y="${H - 8}" text-anchor="end">Day ${t.length}</text><polyline class="ln" points="${t.map((v, i) => `${x(i)},${y(v)}`).join(" ")}"/><circle class="end" cx="${x(t.length - 1)}" cy="${y(t[t.length - 1])}" r="4"/>${pts}</svg>`;
  }

  // The Results tab: nothing to measure before it's out, so one clear state instead of empty charts; no targets.
  const resultsTab1 = V1.resultsTab;
  V1.resultsTab = (l) => {
    if (S.lpV2 === "previous" || S.lpLook === "previous") return resultsTab1(l);
    const nb = isOut(l) && numbers(l), d = launchDate(l);
    if (!nb && V1.lhUnmeasured(l)) return `<section class="card lh2-empty"><span class="lh2-ei">${icon("chart", 20)}</span><h2>Not measured yet</h2><p>${NOT_YET}</p><a class="btn sm" href="#/settings/connections">Open Connections</a></section>`;
    if (!nb) {
      const when = passedNoWord(l) ? "once someone says it went out" : d && daysFrom(TODAY, d) === 0 ? "today, once it goes out" : d ? `on ${fmtDay(d)}, the day it launches` : "on its launch day";
      const what = [["People reached", "How many it reached, from MoEngage"], ["Tried it", "Who used the feature within 7 days, from PostHog"], ["Came back", "Who used it again within 14 days, from PostHog"], ["Which touchpoint worked", "Each touchpoint ranked by who clicked, then tried it"]];
      return `<section class="card lh2-empty"><span class="lh2-ei">${icon("chart", 20)}</span><h2>Results start ${when}</h2><p>Nothing has gone out yet, so there's nothing to measure. Here's what shows up from then.</p>
        <div class="lh2-will">${what.map(([a, b]) => `<span><b>${a}</b><i>${b}</i></span>`).join("")}</div>
        ${passedNoWord(l) ? `<a class="btn sm" href="#/l/${l.id}">Go to the decision</a>` : ""}</section>`;
    }
    const cell = (label, value, sub) => `<div class="lh2-c"><span class="lh2-cl">${label}</span><b class="tnum">${value}</b><span class="lh2-cs">${sub}</span></div>`;
    return `<p class="ap-note lh2-note"><span class="otl-hc none">Example numbers</span>Day ${nb.day} since launch · reach from MoEngage · trying and coming back from PostHog, updated an hour ago</p>
      <section class="card lh2-strip lh2-rstrip">${cell("People reached", n(nb.reached), `From ${nb.tp.length} touchpoints`)}${cell("Opened", `${nb.open}%`, `${n(Math.round(nb.reached * nb.open / 100))} people`)}${cell("Tried it in 7 days", `${nb.tried}%`, `${n(Math.round(nb.reached * nb.tried / 100))} people`)}${cell("Came back in 14 days", nb.kept == null ? "Collecting" : `${nb.kept}%`, nb.kept == null ? `Ready on day 14 · ${14 - nb.day > 0 ? `in ${plural(14 - nb.day, "day")}` : "today"}` : `${n(Math.round(nb.reached * nb.kept / 100))} people`)}</section>
      <div class="lh2-rtwo">
        <section class="card lh2-box"><div class="lh2-bh"><span class="grow"><h2>Tried it, day by day</h2><span class="lh2-bs">Share of people reached who used it · point at a day</span></span></div><div class="lh2-chw">${chart(nb)}</div></section>
        <section class="card lh2-box"><div class="lh2-bh"><span class="grow"><h2>From hearing to using</h2><span class="lh2-bs">Of everyone it was for</span></span></div>
          <div class="lh2-fun">${[["Reached", 100], ["Opened", nb.open], ["Clicked", nb.click], ["Tried it", nb.tried], ["Came back", nb.kept]].map(([a, v]) => `<div class="lh2-fr"><span>${a}</span><span class="lh2-tbar"><i style="width:${v || 0}%"></i></span><b class="tnum">${v == null ? "Day 14" : v + "%"}</b></div>`).join("")}</div></section>
      </div>
      <section class="card lh2-box lh2-res"><div class="lh2-bh"><span class="grow"><h2>Which touchpoint worked</h2><span class="lh2-bs">Ranked by people who clicked, then tried it within a day</span></span><span class="lh2-db"><button class="btn sm" data-act="v1ApOpen" data-tool="MoEngage" data-what="${esc(l.name)}'s campaigns">${icon("link", 14)} MoEngage</button><button class="btn sm" data-act="v1ApOpen" data-tool="PostHog" data-what="${esc(l.name)}'s feature events">${icon("link", 14)} PostHog</button></span></div>${tpTable(l, nb)}</section>`;
  };

  // Widening a rollout is a decision, not a result: it sits in Decisions with the reason in one line.
  const NEXT = { "1/16": "1/8", "1/8": "1/4", "1/4": "1/2", "1/2": "everyone" };
  ACT.lh2Widen = (el) => { const l = launchById(el.dataset.id); const to = NEXT[l.rollout] || "everyone"; l.rollout = to === "everyone" ? l.rollout : to; toast(`Widened to ${to === "everyone" ? "everyone" : `${to} of users`}`); };
  ACT.lh2Hold = (el) => { S.lh2Held = { ...(S.lh2Held || {}), [el.dataset.id]: 1 }; toast("Kept where it is. Spotlight asks again tomorrow."); };
  function widen(l) {
    if (!l.rollout || (S.lh2Held || {})[l.id]) return null;
    const nb = numbers(l); if (!nb) return null;
    const res = RESULTS[l.id], below = res.metrics.filter((m) => m.value != null && m.value < m.target), to = NEXT[l.rollout] || "everyone", toL = to === "everyone" ? "everyone" : `${to} of users`;
    const m = below.find((x) => /Tried/.test(x.name)) || below[0];
    const sub = m ? `${m.name} is ${m.value}% on day ${nb.day}; launches this size usually reach ${m.target}% first.` : "Its results are where they should be.";
    return { t: `Widen to ${toL}?`, sub, btn: `<button class="btn sm" data-act="lh2Hold" data-id="${l.id}">Not yet</button><button class="btn sm" data-act="lh2Widen" data-id="${l.id}">Widen</button>` };
  }

  V1.lhNumbers = (l) => (isOut(l) ? numbers(l) : null); V1.lhWiden = widen;
  const launch1 = SCREENS.launch;
  SCREENS.launch = (r) => {
    let out = launch1(r);
    const l = r && launchById(r.id);
    if (!isV1() || S.lpV2 === "previous" || S.lpLook === "previous" || !l || typeof out !== "string") return out;
    const navAt = out.indexOf('<nav class="vt"'); if (navAt < 0) return out;
    const headAt = out.indexOf('<header class="vh">'), headEnd = out.indexOf("</header>", headAt) + 9;
    if (headAt < 0 || headAt > navAt) return out;
    out = out.slice(0, headAt) + header(l, out.slice(headAt, headEnd)) + out.slice(headEnd);
    out = out.replace(/(<nav class="vt"[\s\S]*?>)Plan(<span class="vt-n)/, "$1Tasks$2"); // 10 Dec: Tasks, like the Tasks page; "touchpoint" is the playbook's word
    const tab = !r.tab || r.tab === "overview";
    if (tab) {
      const n2 = out.indexOf("</nav>", out.indexOf('<nav class="vt"')) + 6, end = out.lastIndexOf("</div>");
      const body = `${strip(l)}<div class="lh2-two">${decisions(l)}${results(l)}</div>`; // one order in every state: facts, decisions, then results once it's out
      out = out.slice(0, n2) + body + out.slice(end);
    }
    return out;
  };
})();

/* ── A touchpoint's panel, on Linear (10 Dec) ──
   Spotlight no longer makes the work; it follows it. Each touchpoint is a Linear issue for one team (Email marketing,
   Design, Product & SEO, Support…). The team works in Linear: its state, assignee, attached Figma or doc links and
   comments come back here. Spotlight adds what Linear can't: the launch's dates, Late and Missed, and the owner's
   approval. Only the launch's owner and collaborators approve, reopen or remove, and the last two ask why.
   ⌘K › A launch › Touchpoint panel: Clear (10 Dec), 2 Dec, Previous bring back the ones before.
   ⌘K › A launch › You, on this launch: Owner, Collaborator, Team or Viewer, to see each one's panel. */
(() => {
  if (typeof V1 === "undefined" || !V1.itemPanel) return;
  if (!store.get("tpLook")) S.tpLook = "linear";
  S.myRole = store.get("myRole") || "owner";
  S.tpRemoved ||= {}; S.tpLinks ||= {}; S.tpNotes ||= {}; S.tpLog ||= {}; S.tpAsk ||= null; S.tpOk ||= {};
  const TEAM = { inbox: "Email marketing", home: "Design", web: "Product & SEO", support: "Support", social: "Social", phone: "Lifecycle" };
  const PEOPLE = { "Email marketing": ["Ananya Rao", "Kabir Shah"], Design: ["Meera Iyer", "Rohan Das"], "Product & SEO": ["Ishaan Gupta", "Nisha Verma"], Support: ["Farah Khan", "Dev Patel"], Social: ["Tara Menon"], Lifecycle: ["Arjun Nair"] };
  V1.teamOf = (k) => TEAM[V1.cat(k).where] || "Product & SEO";
  const seed = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return () => ((h = (h * 1103515245 + 12345) >>> 0) % 1000) / 1000; };
  const power = () => S.myRole === "owner" || S.myRole === "collab";
  const worker = () => S.myRole === "team" || power();
  const ago = (n) => (n <= 0 ? "today" : n === 1 ? "yesterday" : `${n} days ago`);
  const STEPS = ["Not started", "In progress", "In review", "Approved"];
  const stepOf = (k) => ({ Backlog: 0, Todo: 0, "In progress": 1, "In review": 2, Done: 3 }[k.lstate] ?? 0);

  // What Linear would send back for this issue. The playground makes it up, the same way every time.
  // Production: only what Linear really sent and what people added here; nothing made up. No assignee yet → the
  // team's name stands in on the panel's sentences, and the row says "Not assigned" (assigned: false).
  function real(l, k) {
    // 10 Dec (no Linear): who's on it is whoever an owner picked in Spotlight; nobody until then.
    const key = `${l.id}:${k.id}`, name = (S.tpWho && S.tpWho[key]) || "";
    const team = V1.teamOf(k);
    const owner = V1.leadOf ? V1.leadOf(l) || "The owner" : "The owner";
    return { key, team: String(team), who: name || "No one yet", assigned: !!name, owner, att: [...(S.tpLinks[key] || [])], notes: [...(S.tpNotes[key] || [])],
      log: [{ d: "", t: "Created when the launch was planned" }, ...(S.tpLog[key] || [])], doneInLinear: false, updated: "" };
  }
  function linear(l, k) {
    if (EMPTY) return real(l, k);
    const key = `${l.id}:${k.id}`, r = seed(key), team = V1.teamOf(k), names = PEOPLE[team], who0 = names[Math.floor(r() * names.length)], who = (S.tpWho && S.tpWho[key]) || who0, si = stepOf(k);
    const owner = V1.leadOf ? V1.leadOf(l) || "The owner" : "The owner", slug = k.name.replace(/[^A-Za-z0-9]+/g, "-").toLowerCase();
    const att = [];
    // Made-up files only for the sample's own states; a touchpoint someone moved here has only the links they added.
    // 11 Dec: the sample's made-up files and comments follow its own starting state, so moving it on keeps them; a real launch has only what people add.
    const s0 = l.custom || k.real ? -1 : k.lstate0 ? stepOf({ lstate: k.lstate0 }) : si;
    if (s0 >= 1) att.push({ kind: "doc", title: `${k.name}: draft`, src: "Google Docs", by: who, d: 6 });
    if (s0 >= 2 && !V1.cat(k).team) att.unshift({ kind: "figma", title: `${k.name}: final`, src: "Figma", by: who, d: 2, url: `figma.com/design/${slug}` });
    (S.tpLinks[key] || []).forEach((x) => att.unshift(x));
    const notes = [];
    if (s0 >= 1) notes.push({ by: who, d: 5, t: "Picked this up. First draft by end of week." });
    if (s0 >= 2) notes.push({ by: who, d: 2, t: "Final is attached. Ready for a look." });
    if (s0 >= 3) notes.push({ by: owner, d: 1, t: "Approved. Thanks!" });
    (S.tpNotes[key] || []).forEach((x) => notes.push(x));
    const log = [{ d: 14, t: "Created when the launch was planned" }, { d: 13, t: `Assigned to ${who}` }];
    if (s0 >= 1) log.push({ d: 6, t: `${who} moved it to In progress` });
    if (s0 >= 2) log.push({ d: 2, t: `${who} moved it to In review` });
    if (s0 >= 3) log.push({ d: 1, t: `${owner} approved it` });
    (S.tpLog[key] || []).forEach((x) => log.push(x));
    const doneInLinear = false; // 10 Dec: no Linear. Only the person on it sends it for review, only the owner approves.
    return { key, team, who, owner, att, notes, log, doneInLinear, updated: si ? `${Math.max(1, Math.round(r() * 5))} hours ago` : "2 days ago" };
  }

  V1.tpLinear = linear; V1.tpStep = stepOf; V1.tpSay = (key, t) => { (S.tpLog[key] ||= []).push({ d: "just now", t }); };
  const panelPrev = V1.itemPanel;
  V1.itemPanel = (l, k) => {
    if (S.tpLook !== "linear" || !isV1()) return panelPrev(l, k);
    const cat = V1.cat(k), w = V1.WHERE[cat.where], L = linear(l, k), key = L.key, si = stepOf(k), out = V1.outDate(l, k);
    const missed = V1.isMissed ? V1.isMissed(l, k) : false, late = k.late && k.status !== "approved", gone = S.tpRemoved[key], ask = S.tpAsk && S.tpAsk.key === key ? S.tpAsk : null;
    const btn = (label, act, cls = "", extra = "") => `<button class="btn sm ${cls}" data-act="${act}" data-key="${key}" data-name="${esc(k.name)}" data-lin="${esc(k.linear)}" ${extra}>${label}</button>`;

    /* What needs the owner, pinned under the title */
    let banner = "";
    if (ask) banner = `<div class="tp-al"><span class="tp-ali">${icon(ask.kind === "remove" ? "x" : "clock", 16)}</span><span class="grow"><b>${ask.kind === "remove" ? "Remove it from the plan?" : ask.kind === "changes" ? "Ask for changes" : "Reopen it?"}</b>
        <span>${ask.kind === "remove" ? "It stays on the plan, greyed out, and its Linear issue is cancelled. The reason goes to Linear and the launch's Slack channel." : `It goes back to In progress in Linear. ${esc(L.who)} gets the reason as a comment.`}</span>
        <span class="tp-form"><label class="tp-f grow"><span>Why</span><input class="input" data-in="lh4Why" value="${esc(ask.why || "")}" placeholder="${ask.kind === "remove" ? "e.g. not needed for a feature this size" : "e.g. the headline needs the new name"}" aria-label="Why"></label>
          <button class="btn sm primary" data-act="lh4Do" data-key="${key}" data-name="${esc(k.name)}" data-lin="${esc(k.linear)}">${ask.kind === "remove" ? "Remove" : ask.kind === "changes" ? "Send back" : "Reopen"}</button>${btn("Cancel", "lh4Cancel", "ghost")}</span></span></div>`;
    else if (gone) banner = `<div class="tp-al"><span class="tp-ali">${icon("x", 16)}</span><span class="grow"><b>Removed from the plan</b><span>${esc(gone.by)} · ${esc(gone.at)} · “${esc(gone.why)}”. Its Linear issue is cancelled.</span></span>${power() ? `<span class="tp-ala">${btn("Restore", "lh4Restore")}</span>` : ""}</div>`;
    else if (missed) banner = `<div class="tp-al bad" role="alert"><span class="tp-ali">${icon("alert", 16)}</span><span class="grow"><b>Missed: people didn't get it on ${fmtDay(out)}</b><span>${power() ? "Move it to a new day, send it as soon as it's ready, or skip it." : "The launch's owner decides: move it, send it late, or skip it."}</span></span>${power() ? `<span class="tp-ala"><button class="btn sm primary" data-act="v1MissMove" data-key="${key}">Move to a new day</button><button class="btn sm" data-act="v1MissLate" data-key="${key}">Send late</button>${btn("Skip it", "lh4Ask", "ghost", 'data-kind="remove"')}</span>` : ""}</div>`;
    else if (L.doneInLinear) banner = `<div class="tp-al"><span class="tp-ali">${icon("check", 16)}</span><span class="grow"><b>${esc(L.who)} marked it Done in Linear</b><span>${power() ? "It counts as ready once you approve it." : `Waiting for ${esc(L.owner)} to approve it.`}</span></span>${power() ? `<span class="tp-ala">${btn("Approve", "lh4Approve", "primary")}${btn("Ask for changes", "lh4Ask", "", 'data-kind="changes"')}</span>` : ""}</div>`;

    /* Where it's at, and what's needed now */
    const due = k.due ? fmtDay(k.due) : V1.dueWords(k);
    const now = gone ? ["Removed", "Nothing to do here"] : si === 0 ? [`Not started`, `${esc(L.team)} picks it up in Linear · ready by ${due}`] : si === 1 ? [`${esc(L.who)} is on it`, `Ready by ${due}${late ? ` · ${plural(daysFrom(k.due, TODAY), "day")} late` : ""}`] : si === 2 ? [`In review`, power() ? "Look at the work below, then approve it or ask for changes" : `Waiting for ${esc(L.owner)} to approve it`] : [`Approved`, out && daysFrom(TODAY, out) < 0 ? `Went out ${fmtDay(out)}` : `Goes out ${out ? fmtDay(out) : "on its day"}`];
    const act = gone || L.doneInLinear || ask ? "" : si === 2 && power() ? `${btn("Ask for changes", "lh4Ask", "", 'data-kind="changes"')}${btn("Approve", "lh4Approve", "primary")}` : si === 3 && power() ? btn("Reopen", "lh4Ask", "ghost", 'data-kind="reopen"') : si < 2 ? `<span class="tp-wait">Updated in Linear</span>` : "";
    const status = `<section class="tp-card tp-now"><ol class="tp-steps" aria-label="Where it's at: ${STEPS[si]}">${STEPS.map((s, i) => `<li class="${i < si ? "done" : i === si ? "now" : ""}"><i>${i < si ? icon("check", 12) : ""}</i><span>${s}</span></li>`).join("")}</ol>
      <div class="tp-nowr"><span class="grow"><b>${now[0]}</b><span>${now[1]}</span></span>${act}</div>
      <div class="lh4-lin"><span class="lh4-dot"></span><span class="grow">${esc(k.linear)} in Linear · updated ${L.updated}${k.real ? "" : " · example"}</span><button class="btn sm ghost" data-act="v1OpenLinear" data-id="${esc(k.linear)}" data-url="${esc(k.linUrl || "")}">Open in Linear${icon("arrowR", 12)}</button></div></section>`;

    /* The facts */
    const cell = (label, val, sub = "", cls = "") => `<div class="lo-c"><span class="lo-cl">${label}</span><b class="${cls}">${val}</b>${sub ? `<span class="lo-cs ${cls}">${sub}</span>` : ""}</div>`;
    const facts = `<div class="lo-cells tp-cells">${(() => { const sb = !late && !si && k.status !== "approved" && V1.startBy ? V1.startBy(k) : null, behind = sb && daysFrom(sb, TODAY) > 0; return cell("Due date", due, k.status === "approved" ? "Approved" : late ? `${plural(daysFrom(k.due, TODAY), "day")} late` : behind ? `Should have started ${fmtDay(sb)}` : sb ? `Start by ${fmtDay(sb)}` : "", late || behind ? "late-ink" : ""); })()}${cell("Go-live date", out ? fmtDay(out) : esc(V1.outLabel(l, k)), esc(w.name), missed ? "late-ink" : "")}${cell("Team", esc(L.team))}${cell("Assignee", si && L.assigned !== false ? esc(L.who) : si ? "Not assigned" : "Not yet", si ? "" : `${esc(L.team)} assigns it`)}</div>`;

    /* The work: whatever is attached to the Linear issue */
    const thumb = (a) => (a.kind === "figma" && !cat.team ? `<span class="lh4-th">${KIT.preview(l, k).replace(/ek-fit contain" data-w="(\d+)" data-fit="contain"/, 'ek-fit width" data-w="$1" data-fit="width"')}</span>` : "");
    const work = `<section class="tp-sec"><div class="tp-sh"><h3>The work</h3><span class="lh4-cap">From the Linear issue</span></div>
      ${L.att.length ? `<div class="lh4-atts">${L.att.map((a, i) => `<a class="lh4-att ${i === 0 && a.kind === "figma" ? "big" : ""}" href="#" data-act="lh4Open" data-src="${esc(a.src)}">${i === 0 ? thumb(a) : ""}<span class="lh4-ar"><span class="lh4-ai">${icon(a.kind === "figma" ? "image" : "link", 14)}</span><span class="grow"><b class="ellipsis">${esc(a.title)}</b><span>${esc(a.src)} · added by ${esc(a.by)} · ${ago(a.d)}</span></span>${i === 0 ? `<span class="otl-hc none">Latest</span>` : ""}${icon("arrowR", 14)}</span></a>`).join("")}</div>`
        : `<p class="lh4-none">Nothing attached yet. When ${esc(L.team)} links a Figma file or a doc in the Linear issue, it shows here.</p>`}
      ${worker() && !gone ? `<div class="tp-work tp-add"><input class="input" data-in="lh4Url" value="${esc(S.lh4Url && S.lh4Url.key === key ? S.lh4Url.v : "")}" placeholder="Or paste a link here; it's added to the Linear issue too" aria-label="Link to the work"><button class="btn" data-act="lh4Link" data-key="${key}">Add link</button></div>` : ""}</section>`;

    /* Comments live in Linear */
    const notes = `<section class="tp-sec"><div class="tp-sh"><h3>Comments</h3><span class="lh4-cap">Synced with Linear</span></div>
      ${L.notes.length ? `<div class="lh4-notes">${L.notes.map((n) => `<div class="lh4-n"><span class="ap-av sm">${esc(n.by.split(" ").map((x) => x[0]).join("").slice(0, 2))}</span><span class="grow"><span class="lh4-nh"><b>${esc(n.by)}</b><span>${ago(n.d)}</span></span><span>${esc(n.t)}</span></span></div>`).join("")}</div>` : `<p class="lh4-none">No comments yet.</p>`}
      ${S.myRole !== "viewer" ? `<div class="tp-work tp-add"><input class="input" data-in="lh4Note" value="${esc(S.lh4Note && S.lh4Note.key === key ? S.lh4Note.v : "")}" placeholder="Write a comment; it's posted to Linear as you" aria-label="Comment"><button class="btn" data-act="lh4Comment" data-key="${key}">Comment</button></div>` : ""}</section>`;

    /* What happened, newest first */
    const log = `<details class="lh4-log"><summary>Activity<span class="tnum">${L.log.length}</span>${icon("chevD", 14)}</summary><ol>${[...L.log].reverse().map((x) => `<li><span>${esc(x.t)}</span><span class="faint">${typeof x.d === "number" ? ago(x.d) : esc(x.d)}</span></li>`).join("")}</ol></details>`;

    const foot = power() && !gone && !ask ? `<div class="pp-foot"><div class="tp-foot"><span class="grow"></span>${btn("Remove from plan", "lh4Ask", "ghost", 'data-kind="remove"')}</div></div>` : "";
    return `<a class="pp-scrim" href="#/l/${l.id}/plan" aria-label="Close"></a>
      <aside class="drawer pp tp tp3 lh4 ${gone ? "gone" : ""}" role="dialog" aria-label="${esc(k.name)}">
        <div class="pp-head tp-head"><span class="tile">${icon(w.icon, 18)}</span><div class="grow"><b>${esc(k.name)}</b><div class="tp-sub">${gone ? V1.st("Removed", "quiet") : V1.itemSt(k)}<span class="faint">${esc(L.team)} · ${esc(cat.what)}</span></div></div><a class="btn sm" href="#/l/${l.id}/plan">Close</a></div>
        ${banner ? `<div class="tp-alerts">${banner}</div>` : ""}
        <div class="pp-body tp-body" data-scroll="pp">${status}${facts}${work}${notes}${log}</div>
        ${foot}
      </aside>`;
  };

  const say = (key, t) => { (S.tpLog[key] ||= []).push({ d: "just now", t }); };
  ACT.lh4Ask = (el) => { S.tpAsk = { key: el.dataset.key, kind: el.dataset.kind, why: "" }; };
  ACT.lh4Cancel = () => { S.tpAsk = null; };
  IN.lh4Why = (el) => { if (S.tpAsk) S.tpAsk.why = el.value; return false; };
  ACT.lh4Do = (el) => {
    const a = S.tpAsk; if (!a) return;
    if (!a.why.trim()) { toast("Say why first: it goes to the team with the change"); return false; }
    if (a.kind === "remove") { S.tpRemoved[a.key] = { why: a.why.trim(), by: "You", at: fmtDay(TODAY) }; say(a.key, `You removed it: “${a.why.trim()}”`); toast(`${el.dataset.name} removed; the reason went to the launch's Slack channel`); }
    else { S.linear[a.key] = "In progress"; delete S.tpOk[a.key]; say(a.key, `You ${a.kind === "changes" ? "asked for changes" : "reopened it"}: “${a.why.trim()}”`); toast(`${el.dataset.name} is back in progress; the reason went to them in Slack`); }
    S.tpAsk = null;
  };
  ACT.lh4Restore = (el) => { delete S.tpRemoved[el.dataset.key]; say(el.dataset.key, "You restored it"); toast(`${el.dataset.name} is back on the plan`); };
  ACT.lh4Approve = (el) => { S.linear[el.dataset.key] = "Done"; S.tpOk[el.dataset.key] = 1; say(el.dataset.key, "You approved it"); HOOKS.log(el.dataset.key.split(":")[0], "approve", `Approved ${el.dataset.name}`, ""); toast(`${el.dataset.name} approved; the person on it hears in Slack`); };
  IN.lh4Url = (el) => { S.lh4Url = { key: (document.querySelector(".lh4 [data-act=lh4Link]") || {}).dataset?.key, v: el.value }; return false; };
  ACT.lh4Link = (el) => { const v = (S.lh4Url && S.lh4Url.v || "").trim(); if (!/^https?:\/\/|\./.test(v)) { toast("Paste a link: a Figma file, a doc, a draft"); return false; } let host = v; try { host = new URL(/^https?:/.test(v) ? v : `https://${v}`).host.replace(/^www\./, ""); } catch (e) { /* keep */ } (S.tpLinks[el.dataset.key] ||= []).push({ kind: /figma/.test(host) ? "figma" : "doc", title: host, src: /figma/.test(host) ? "Figma" : host, by: "You", d: 0 }); say(el.dataset.key, "You added a link"); S.lh4Url = null; toast("Link added. Send it for review when it\'s ready"); };
  IN.lh4Note = (el) => { S.lh4Note = { key: (document.querySelector(".lh4 [data-act=lh4Comment]") || {}).dataset?.key, v: el.value }; return false; };
  ACT.lh4Comment = (el) => { const v = (S.lh4Note && S.lh4Note.v || "").trim(); if (!v) return false; (S.tpNotes[el.dataset.key] ||= []).push({ by: "You", d: 0, t: v }); S.lh4Note = null; toast("Comment posted; the people on it hear in Slack"); };
  ACT.lh4Open = (el) => { toast(`Opens it in ${el.dataset.src}. These are example links.`); return false; };

  // A removed touchpoint stays on the plan, greyed out, so nobody wonders where it went.
  AFTER.push(() => { if (S.tpLook !== "linear") return; for (const key of Object.keys(S.tpRemoved)) { const [lid, kid] = key.split(":"); document.querySelectorAll(`[data-go="#/l/${lid}/plan/${kid}"]`).forEach((r) => r.classList.add("lh4-gone")); } });
})();

/* ── Who runs a launch (10 Dec) ──
   A launch has one owner, the PM who makes it, and any number of collaborators who share the owner's say: they
   approve, reopen and remove touchpoints. New launch asks for them under its size; the launch's header names them and
   opens the same list to change it. Anyone can be added from the directory, or by name or email if they aren't in it:
   Spotlight messages them on Slack (or email) and adds them to the launch's channel. The directory is the example
   team until the real list of PMs comes in. */
(() => {
  if (typeof V1 === "undefined" || !V1.leadOf) return;
  S.collab ||= {};
  const me = () => (V1.me ? V1.me().name : "You");
  const dir = () => (V1.people ? V1.people() : []);
  const ini = (n) => n.split(/[\s.@]+/).filter(Boolean).map((x) => x[0].toUpperCase()).join("").slice(0, 2);
  const ownerOf = (id) => (id === "__req" ? (S.req && S.req.owner) || me() : V1.leadOf(launchById(id)) || "");
  const collabOf = (id) => (id === "__req" ? ((S.req && (S.req.collab ||= [])) || []) : (S.collab[id] ||= []));
  V1.collabOf = (l) => collabOf(l.id);
  const findP = (n) => dir().find((p) => p.n === n || p.e === n);

  function box(id, cls) {
    const own = ownerOf(id), list = collabOf(id), q = (S.pplQ && S.pplQ.id === id ? S.pplQ.v : "");
    const owners = dir().filter((p) => p.r !== "member"), op = findP(own);
    const row = (p, i) => { const d = findP(p.n); return `<div class="ppl-r"><span class="ap-av sm">${ini(p.n)}</span><span class="grow"><b>${esc(p.n)}</b><span>${p.isNew ? `New · ${p.slack ? "gets a Slack message" : "gets an email"} when the launch is created` : esc(d ? `${d.t} · ${d.e}` : p.n)}</span></span><button class="btn sm ghost" data-act="pplDel" data-id="${id}" data-i="${i}" aria-label="Remove ${esc(p.n)}">Remove</button></div>`; };
    return `<div class="ppl ${cls || ""}" id="${id === "__req" ? "n3a-people" : ""}">
      <div class="ppl-r own"><span class="ap-av sm">${ini(own)}</span><span class="grow"><b>${esc(own)}${own === me() ? " (you)" : ""}</b><span>Owner${op ? ` · ${esc(op.t)}` : ""}</span></span>
        <label class="ppl-sel"><span class="sr">Change the owner</span><select data-in="pplOwner" data-id="${id}" aria-label="Owner">${owners.map((p) => `<option value="${esc(p.n)}" ${p.n === own ? "selected" : ""}>${esc(p.n)}</option>`).join("")}</select></label></div>
      <p class="ppl-note">The owner runs this launch and approves its work. Each touchpoint's team picks it up and sends it for review.</p></div>`;
  }
  IN.pplOwner = (el) => { const id = el.dataset.id, v = el.value; if (id === "__req") S.req.owner = v; else { const l = launchById(id), from = V1.leadOf(l); S.lead[id] = v; HOOKS.log(id, "lead", `${from} handed ownership to ${v}`, ""); toast(`${v} owns ${l.name} now`); } const c = collabOf(id), i = c.findIndex((x) => x.n === v); if (i >= 0) c.splice(i, 1); return true; };
  IN.pplQ = (el) => { S.pplQ = { id: el.dataset.id, v: el.value }; return false; };
  ACT.pplAdd = (el) => {
    const id = el.dataset.id, v = (S.pplQ && S.pplQ.id === id ? S.pplQ.v : "").trim(); if (!v) { toast("Type a name or an email"); return false; }
    const list = collabOf(id), p = findP(v);
    if ((p && (p.n === ownerOf(id) || list.some((x) => x.n === p.n))) || list.some((x) => x.n === v)) { toast("They're already on it"); return false; }
    if (p) list.push({ n: p.n });
    else { if (!/@/.test(v) && v.split(" ").length < 2) { toast("Not in the directory: use their full name or email"); return false; } list.push({ n: v, isNew: true, slack: /@emergent\.sh$/.test(v) || !/@/.test(v) }); }
    S.pplQ = null;
    if (id !== "__req") { const l = launchById(id), n = list[list.length - 1]; HOOKS.log(id, "lead", `Added ${n.n} as a collaborator`, ""); toast(n.isNew ? `${n.n} added. Spotlight messages them on Slack with a link to ${l.name}` : `${n.n} added. They get a Slack message and join the launch's channel`); }
  };
  ACT.pplDel = (el) => { const id = el.dataset.id, list = collabOf(id), [p] = list.splice(+el.dataset.i, 1); if (p && id !== "__req") HOOKS.log(id, "lead", `Removed ${p.n} as a collaborator`, ""); };
  document.addEventListener("keydown", (e) => { const t = e.target; if (e.key === "Enter" && t && t.dataset && t.dataset.in === "pplQ") { e.preventDefault(); const b = t.parentElement.querySelector("[data-act=pplAdd]"); if (b) b.click(); } }, true); // capture: New launch stops Enter on its own fields

  // New launch: who runs it, under the size; the summary card says it too.
  AFTER.push((r) => {
    if (!r || r.name !== "new" || !S.req) return;
    const size = document.getElementById("n3a-size"); if (!size) return;
    const html = box("__req"), old = document.getElementById("n3a-people-w");
    const lab = size.querySelector("h2, .nl-lab, label, b");
    const wrap = `<${size.tagName.toLowerCase()} class="${size.className.replace(/\bn3-szc\b/, "")} n3-ppl" id="n3a-people-w"><div class="n3-qh"><${lab ? lab.tagName.toLowerCase() : "h2"} class="${lab ? lab.className : ""}">Who's running it</${lab ? lab.tagName.toLowerCase() : "h2"}></div>${html}</${size.tagName.toLowerCase()}>`;
    const focus = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.in === "pplQ";
    if (old) old.outerHTML = wrap; else size.insertAdjacentHTML("afterend", wrap);
    if (focus) { const i = document.querySelector("#n3a-people-w [data-in=pplQ]"); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
    const fs = document.querySelector(".n3c-fs"); if (fs && !fs.querySelector(".n3c-ppl")) { const c = collabOf("__req"); fs.insertAdjacentHTML("afterbegin", `<div class="n3c-f n3c-ppl"><span class="n3c-fk">Owner</span><span class="n3c-fv">${esc(ownerOf("__req"))}${c.length ? ` +${c.length}` : ""}</span></div>`); }
  });
  // Creating the launch hands it to its owner and collaborators, and messages anyone new.
  const create1 = ACT.v1ReqCreate;
  ACT.v1ReqCreate = (el) => {
    const r0 = S.req ? { owner: S.req.owner || me(), collab: [...(S.req.collab || [])] } : null, before = new Set(LAUNCHES.map((l) => l.id)), res = create1(el);
    const l = LAUNCHES.find((x) => !before.has(x.id));
    if (l && r0) { S.lead[l.id] = r0.owner; S.collab[l.id] = r0.collab.map((x) => ({ ...x, isNew: false, invited: x.isNew })); const nw = r0.collab.filter((x) => x.isNew).length; if (r0.collab.length) setTimeout(() => toast(`${plural(r0.collab.length, "collaborator")} added${nw ? `; ${nw} new ${nw === 1 ? "person gets" : "people get"} a Slack message` : ""}`), 1800); }
    return res;
  };
  // The launch's header: the owner, then who works with them; either opens the list.
  MODALS.pplLaunch = (m) => { const l = launchById(m.id); return l ? `<div class="modal he-m ppl-m" role="dialog" aria-modal="true" aria-label="Who's running ${esc(l.name)}"><div class="modal-head"><div><b>Who's running ${esc(l.name)}</b><span>The owner runs it and approves its work; admins can too.</span></div><button class="btn sm" data-act="closeModal">Done</button></div>${box(l.id, "in-modal")}</div>` : ""; };
  ACT.pplOpen = (el) => { S.modal = { kind: "pplLaunch", id: el.dataset.id }; };
  const launch2 = SCREENS.launch;
  SCREENS.launch = (r) => {
    let out = launch2(r); const l = r && launchById(r.id);
    if (!l || typeof out !== "string" || !out.includes("lh2-meta")) return out;
    const c = collabOf(l.id), mem = V1.isMember && V1.isMember();
    return out.replace(/<span>(Owner <b>[^<]*<\/b>|<span class="lx-q">No owner<\/span>)<\/span>/, (m0, inner) => `<span>${mem ? inner : `<button class="lh2-ppl" data-act="pplOpen" data-id="${l.id}">${inner}</button>`}</span>`);
  };
})();

/* ── Roles: see everything, change only what's yours (10 Dec) ──
   Nobody loses sight of anything. Every page draws as it would for an admin, then whatever this person can't
   change is shown disabled, with a tip that says who can. One rule decides it:
   - Admin: everything. An admin can also look through an editor's or a viewer's eyes (account menu › View as)
     to check what they get; a bar says so and takes them back.
   - Editor (a PM): starts launches, and runs the ones they own or collaborate on. On anyone else's launch they're
     a viewer. Changing the owner and who collaborates is the owner's (or an admin's). The playbook, adding
     touchpoints, people and connections are the admins'.
   - Viewer: looks. Their own profile, preferences and notifications are always theirs.
   Invites join as viewers. */
(() => {
  if (typeof V1 === "undefined") return;
  const NAME = { admin: "Admin", editor: "Member", member: "Viewer" }; // 11 Dec: "Editor" reads as Member
  S.viewAs = store.get("viewAs") || null;
  let drawing = false, realNow = null;
  const real = () => (drawing ? realNow : S.pbRole); // while a page draws as an admin's, the real role is kept aside
  // 11 Dec: a launch's View as (v1zzzzzzzzzzzzz-roles.js) overrides it on that launch only.
  const eff = () => { const p = real() === "admin" && V1.previewRole ? V1.previewRole() : null; return p || (real() === "admin" && S.viewAs && S.viewAs !== "admin" ? S.viewAs : real()); };
  V1.role = eff; V1.realRole = real;
  const me = () => (V1.me ? V1.me().name : "You");
  const ownerOf = (l) => (V1.leadOf ? V1.leadOf(l) : "");
  const isOwner = (l) => { const p = l && V1.previewOwner ? V1.previewOwner(l) : null; return p != null ? p : !!l && ownerOf(l) === me(); };
  const isCollab = (l) => !!l && ((S.collab && S.collab[l.id]) || []).some((x) => x.n === me());
  V1.mineLaunch = (l) => isOwner(l); // 11 Dec: no collaborators; the owner runs the launch, each touchpoint's team does it

  // Looking, never changing: moving around, opening, filtering, switching views, copying, signing in or out.
  // 17 Dec: filters, sorts and views that only change what you see (the Plan's Both/External/Internal, Tasks' quick
  // filters and sort, the playbook's chapters and launch size, its rules panel), your theme, and the design system page
  // (it changes only your browser) are looking too.
  const READ = /^(lpTrack|mtQuick|mtSort|paGo|v1Pb5Lv|v1PbPop|setTheme|ds[A-Z]\w*|lvPick|v1LaunchLink|ppF|ppTeamF|ppClear|v1ApLink|msRefresh|v1OpenLinear|resF|resFaq|resSize|closeModal|ctl\w*|go|view|week|today|shift|nav|lpSort|mbWeek|ovView|tlMode|pvTimes|lh4Open|n3Rail|n3RGo|n3Go|n3Back|n3RBack|n3PvTab|n3SzOpen|n3QzOpen|n3QzBack|n3DesOpen|n3More|nlFaq|otl\w*|v1Acct|v1ApCopy|v1ApOpen|v1ApSyncOpen|v1Ask\w*|v1Cal\w*|v1Cmd\w*|v1Cohort|v1GoWeek|v1Hf|v1KitOpen|v1LinOpen|v1LinBack|v1LpView2|v1Menu|v1Mb2\w*|v1Mb3Wk|v1OpenLinear|v1PbView|v1PbPv|v1PkPv|v1PkPvM|v1PbLevel|v1PhCal|v1RepCopy|v1RepDl|v1RepSum|v1RolePick|v1Sb|v1SbMini|v1SignIn|v1SignOut|v1Theme|v1TlScroll|v1UsedIn|v1Cpv|v1CpvStep|v1EvOpen|v1Onb\w*|v1NlCancel|v1NlKeep|v1NlDiscard|tfFold|tfMoveCancel|lhInfo|mtScope|mtDone|mtTeam|mtF|mtClear|lpOwn|lpAll|pplOpen|rb\w*|v1EmoJump)$/;
  // Your own things: profile, preferences, notifications.
  const OWN = /^(v1ApName|v1Team|v1ApNotif|v1OnbDoes|v1PrefTz)$/;
  const SEARCH = /(Q|Search|Pq|Find|Filter)$/;
  // The admins' alone, wherever they appear.
  const ADMIN = /^(v1Add|v1AddSave|v1TpAdd\w*|v1TpNew|v1TpDelete|pbMode|v1Pb(?!View|Pv|Level)\w*|v1Rule\w*|v1Tf\w*|v1EvRev|v1EvYes|v1EvNo|v1Ap(?!Copy|Open|SyncOpen|Name|Notif)\w*|v1LinMap\w*|v1Cap\w*|v1Dr\w*|v1Lv\w*|kitReset)$/;
  const PERSONAL_PAGES = /^(profile|preferences|notifications)$/;

  const launchFor = (el, r) => {
    const id = (el.closest("[data-id]") || {}).dataset?.id || (S.modal && S.modal.id) || (r && r.name === "launch" ? r.id : null);
    return id && id !== "__req" ? launchById(id) : null;
  };
  // Who can do this: null if you can, else the words for who can.
  function who(el, r) {
    const name = el.dataset.act || el.dataset.in || "", role = eff();
    if (role === "admin" || READ.test(name) || OWN.test(name)) return null;
    // 12 Dec: what an admin switched on for this person, one feature at a time (Settings › People › a person).
    const G = V1.can || (() => false);
    if (/^ppPeek/.test(name)) return null; // opening a person is looking
    if (G("playbook") && (/^(pbMode|v1Pb\w*|v1Tp(Add\w*|New|Delete)|v1Rule\w*|v1Lv\w*|v1Dr\w*|v1Cap\w*|kitReset)$/.test(name) || (r && r.name === "playbook"))) return null;
    if (G("events") && /^v1Ev(Rev|Yes|No)$/.test(name)) return null;
    if (G("people") && /^(v1ApRole|v1ApRemove|v1ApRemoveUndo|v1ApUninvite|ppInvRole|ppTeam|ppUndo|ppAdd\w*)$/.test(name)) return null;
    if (G("connections") && r && r.name === "settings" && !/^(profile|preferences|notifications|people)$/.test(r.sub || "profile")) return null;
    if (G("launches") && !ADMIN.test(name) && launchFor(el, r)) return null;
    if (el.dataset.in && SEARCH.test(name) && name !== "pplQ") return null;
    if (/^(lh4Comment|lh4Note|tfAll|tfUndo|tfCopy|tfNeedAll|tfGo\w*)$/.test(name)) return null; // 11 Dec: anyone signed in comments; looking and undoing your own step are free
    if (role === "member") return /^(lh4Comment|lh4Note)$/.test(name) ? null : "Viewers can look and comment, not change. Ask an admin to make you a Member.";
    // 10 Dec (no Linear): the person on a touchpoint works on it, even on a launch they don't run.
    if (/^(tpStart|tfStart|tfState|v1SendReview|lh4Link|lh4Url|lh4Comment|lh4Note|tfFold|tfRmLink|tfTake|tfAskTime|tfAddX)$/.test(name) && (V1.mayWork || V1.onIt) && (V1.mayWork || V1.onIt)(el.dataset.key || ((el.closest(".drawer") || document).querySelector(".drawer [data-key]") || { dataset: {} }).dataset.key || "")) return null;
    if (/^ppAdd\w*$/.test(name)) return null; // 10 Dec: an editor adds people too (they join as Viewers); roles stay an admin's
    if (ADMIN.test(name)) return "Only admins can do this";
    if (r && r.name === "settings" && !PERSONAL_PAGES.test(r.sub || "profile")) return "Only admins can change this";
    if (r && r.name === "playbook") return "Only admins edit the playbook";
    if (r && r.name === "new") return null;
    const l = launchFor(el, r);
    if (!l) return null;
    if (name === "pplDel") return "Only admins can remove a person"; // 10 Dec: removing anyone is an admin's call
    if (/^ppl(Owner|Add)$/.test(name)) return isOwner(l) ? null : `Only ${ownerOf(l) || "the owner"} (the owner) or an admin can change this`;
    return V1.mineLaunch(l) ? null : `Only ${l.name}'s owner (${ownerOf(l) || "not set yet"}) or an admin can change this.`;
  }
  V1.canDo = (el) => !who(el, parseRoute());

  // Every page draws as an admin's would; what you can't change is disabled afterwards.
  const render0 = render;
  render = function () {
    const r0 = S.pbRole, m0 = S.myRole, limited = eff() !== "admin" || real() !== "admin";
    if (limited) { realNow = r0; drawing = true; S.pbRole = "admin"; S.myRole = "owner"; }
    try { return render0.apply(this, arguments); } finally { if (limited) { S.pbRole = r0; S.myRole = m0; drawing = false; } }
  };
  // The panel's say follows the real rule now (the ⌘K "You, on this launch" switch is gone: View as replaces it).
  Object.defineProperty(S, "myRole", { configurable: true, get() { return this.__myRole || "owner"; }, set(v) { this.__myRole = v; } });

  AFTER.push((r) => {
    document.querySelectorAll(".rb-off").forEach((x) => x.classList.remove("rb-off"));
    if (eff() !== "admin") {
      document.querySelectorAll("#root [data-act], #root [data-in], .modal [data-act], .modal [data-in]").forEach((el) => {
        const w = who(el, r); if (!w) return;
        el.classList.add("rb-off"); el.dataset.rbWhy = w; el.setAttribute("aria-disabled", "true");
        if (el.matches("input, select, textarea")) el.disabled = true;
      });
      document.querySelectorAll("#root [draggable=true]").forEach((el) => { if (eff() === "member") el.setAttribute("draggable", "false"); });
    }
    // The account menu says who you are now, and lets an admin look as someone else.
    const acct = document.querySelector(".ap-acctw");
    if (acct) {
      const label = NAME[eff()];
      acct.querySelectorAll(".ap-acct .grow > span, .ap-who .grow > span:last-child").forEach((s) => { s.textContent = s.textContent.replace(/· (Admin|Editor|Member|Viewer)( \(viewing as\))?$/, `· ${label}`); });
      const who0 = acct.querySelector(".ap-who");
      if (who0 && real() === "admin" && !acct.querySelector(".rb-as")) who0.insertAdjacentHTML("afterend", `<div class="ap-mrow rb-as"><span>View as</span><span class="seg ap-seg">${["admin", "editor", "member"].map((k) => `<button data-act="rbAs" data-v="${k}" aria-pressed="${eff() === k}">${NAME[k]}</button>`).join("")}</span></div>`);
    }
    const main = document.querySelector(".main");
    if (main && real() === "admin" && eff() !== "admin" && !main.querySelector(".rb-bar")) main.insertAdjacentHTML("afterbegin", `<div class="rb-bar">${icon("eye", 14)}<span class="grow">Viewing as ${eff() === "member" ? "a Viewer" : "a Member"}. What they can't change is greyed out.</span><button class="btn sm" data-act="rbAs" data-v="admin">Back to Admin</button></div>`);
  });
  ACT.rbAs = (el) => { const v = el.dataset.v; S.viewAs = v === "admin" ? null : v; store.set("viewAs", S.viewAs || ""); S.acct = false; toast(v === "admin" ? "Back to Admin" : `Viewing as ${NAME[v]}`); };

  // A press on something you can't change says who can, and does nothing.
  const tip = () => document.querySelector(".rb-tip") || document.body.appendChild(Object.assign(document.createElement("div"), { className: "rb-tip", role: "tooltip" }));
  addEventListener("click", (e) => { const el = e.target.closest && e.target.closest(".rb-off"); if (!el) return; e.preventDefault(); e.stopImmediatePropagation(); toast(el.dataset.rbWhy); }, true);
  addEventListener("dragstart", (e) => { if (eff() === "member" && e.target.closest && e.target.closest("#root")) e.preventDefault(); }, true);
  document.addEventListener("pointerover", (e) => {
    const el = e.target.closest && e.target.closest(".rb-off"), t = tip();
    if (!el) { t.classList.remove("on"); return; }
    const b = el.getBoundingClientRect(); t.textContent = el.dataset.rbWhy; t.classList.add("on");
    const w = t.offsetWidth; t.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, b.left + b.width / 2 - w / 2))}px`; t.style.top = `${b.top - t.offsetHeight - 8 < 8 ? b.bottom + 8 : b.top - t.offsetHeight - 8}px`;
  });
})();

/* ── Connections setup (10 Dec) ──
   An admin connects each tool once, for everyone. Linear and Google by signing in and approving, Slack by adding
   Spotlight's app, PostHog and MoEngage with a key. Each goes in short steps (approve, set it up, check), says
   what it lets Spotlight do, and afterwards who connected it and when. Keys go to Spotlight's server and are never
   kept in the page: only their last four characters show. In this prototype the connecting is simulated, and the
   page says so. ⌘K › Connections › Settings page brings back the page as it was. */
(() => {
  const P = V1.setPages; if (!P) return;
  S.cxLook = store.get("cxLook") || "setup";
  const on = () => S.cxLook !== "previous";
  // Production as a file has nothing to connect through yet: the list shows what each tool really is, and its page
  // is the honest one. Hosted on Spotlight's server, zzz-host.js fills the list from the server instead.
  const honest = () => EMPTY && !(typeof claude !== "undefined" && claude && claude.host === "spotlight") && !!V1.connSt;
  const me = () => (V1.me ? V1.me() : { name: "You", email: "" });
  const LIN_TEAMS = ["Growth EN", "Wingman", "Conversion", "Customer Success", "Design", "Operations"];
  const SPOT_TEAMS = ["ToF pod", "Feature's pod", "Marketing", "Support", "Design", "Business and product"];
  const T = {
    linear: { name: "Linear", ic: "link", kind: "oauth", via: "Linear", why: "One issue per touchpoint, in its team. Status comes back on its own.",
      who: "A Linear admin", can: ["Make a project per launch and an issue per touchpoint", "Read each issue's status, assignee and links", "Post comments, and move an issue when someone approves or reopens"],
      steps: ["Approve in Linear", "Match the teams", "Check"] },
    slack: { name: "Slack", ic: "chat", kind: "oauth", via: "Slack", why: "Launch news in #launches, a channel per launch, and messages to people.",
      who: "A Slack admin may need to approve the app", can: ["Post in the channels you pick", "Make a channel for each launch and invite its owner, collaborators and teams", "Message people directly: invites, nudges, asks to approve", "Find people by their emergent.sh email"],
      steps: ["Add to Slack", "Pick channels", "Send a test"] },
    email: { name: "Email", ic: "inbox", kind: "oauth", via: "Google", why: "Invites and nudges for anyone who isn't on Slack.",
      who: "A Google Workspace admin", can: ["Send email from one address, e.g. spotlight@emergent.sh", "Nothing else: it can't read anyone's mail"],
      steps: ["Approve in Google", "Pick the sender", "Send a test"] },
    posthog: { name: "PostHog", ic: "chart", kind: "key", why: "Who tried each feature after launch, and who came back.",
      who: "A PostHog personal API key with read access", can: ["Count the people who did a launch's event after launch day", "Read only: it can't change anything in PostHog"],
      fields: [["proj", "Project ID", "e.g. 12345"], ["key", "Personal API key", "phx_…", true], ["region", "Region", ["US cloud", "EU cloud"]]],
      steps: ["Paste the key", "Check"] },
    moengage: { name: "MoEngage", ic: "bell", kind: "key", why: "Sent, opened and clicked, for the campaign linked to each touchpoint.",
      who: "MoEngage's App ID and Data API key (MoEngage › Settings › APIs)", can: ["Find campaigns by name, and read the stats of the ones linked to a touchpoint", "Read only: it can't send or change campaigns"],
      fields: [["app", "App ID", "e.g. ABCD1234EFGH"], ["key", "Data API key", "Paste the key", true], ["dc", "Data centre", ["DC-01", "DC-02", "DC-03", "DC-04"]]],
      steps: ["Paste the key", "Check"] },
    redash: { name: "Redash", ic: "chart", kind: "key", why: "A saved query's first number on a launch's Results, like paid users.",
      who: "A Redash user API key (Redash › your profile › API key)", can: ["Run the saved queries a launch points at, and read their first row", "Read only: it can't change queries or dashboards"],
      fields: [["url", "Redash address", "https://redash.example.com"], ["key", "User API key", "Paste the key", true]],
      steps: ["Paste the key", "Check"] },
  };
  const ORDER = ["slack", "email", "posthog", "moengage", "redash"]; // 10 Dec: no Linear; Spotlight keeps the status itself
  S.cx = store.get("cx") || {};
  const save = () => store.set("cx", S.cx);
  const st = (k) => (S.cx[k] ||= { st: "off" });
  let secret = {}; // what's typed into a key field: kept only until it's sent, never saved
  const PRESET = {
    none: {},
    some: { linear: { st: "on", by: "Kruthivas", at: "8 Dec", cfg: { ws: "Emergent" } }, slack: { st: "on", by: "Kruthivas", at: "9 Dec", cfg: { gen: "#launches", alerts: "#launch-alerts", perLaunch: true, dm: true } } },
  };
  PRESET.all = { ...PRESET.some, email: { st: "on", by: "Kruthivas", at: "9 Dec", cfg: { from: "spotlight@emergent.sh" } }, posthog: { st: "on", by: "Kruthivas", at: "10 Dec", last4: "4f2a", cfg: { proj: "Emergent production", region: "US cloud" } }, moengage: { st: "on", by: "Kruthivas", at: "10 Dec", last4: "9c1d", cfg: { dc: "DC-01" } } };
  PRESET.broken = { ...PRESET.all, moengage: { ...PRESET.all.moengage, st: "broken", why: "MoEngage turned the key down on 18 Nov. It may have been rotated or removed." } };
  V1.cxPreset = () => store.get("cxPreset") || "none";
  V1.cxSet = (v) => { store.set("cxPreset", v); S.cx = JSON.parse(JSON.stringify(PRESET[v] || {})); save(); };
  const n = () => ORDER.filter((k) => st(k).st === "on").length;
  const chipOf = (k) => { const s = st(k).st; return s === "on" ? `<span class="ap-chip good">Connected</span>` : s === "broken" ? `<span class="ap-chip bad">Needs fixing</span>` : s === "setup" ? `<span class="ap-chip warn">Setting up</span>` : `<span class="ap-chip">Not connected</span>`; };
  const proto0 = `<span class="ap-chip cx-proto">Prototype: connecting is simulated</span>`;
  const back = `<a class="ap-back" href="#/settings/connections">${icon("chevL", 14)} Connections</a>`;
  const r2 = (label, inner) => `<div class="ap-row"><div class="ap-rl"><b>${label}</b></div><div class="ap-rc">${inner}</div></div>`;

  // The checklist: every tool, in the order to connect them.
  const realRow = (k, i) => { const c = (V1.connSt() || {})[k], t = T[k], st = c ? c.st : ["Not built yet", ""], ok = st[1] === "good";
    return `<a class="cx-r ${ok ? "on" : "off"}" href="#/settings/${k}"><span class="cx-n">${ok ? icon("check", 14) : i + 1}</span><span class="ap-cic">${icon(t.ic, 18)}</span><span class="grow"><b>${t.name}</b><span>${esc(t.why)}</span></span><span class="ap-chip ${ok ? "good" : ""}">${esc(st[0])}</span><span class="btn sm ghost">Open</span></a>`; };
  const realN = () => ORDER.filter((k) => ((V1.connSt() || {})[k] || { st: ["", ""] }).st[1] === "good").length;
  const overview = () => honest() ? `<section class="nl-card cx-top"><div class="cx-th"><span class="grow"><b>Spotlight's tools</b><span>What each one lets Spotlight do, and whether it works here yet. Nothing here is simulated.</span></span></div>
      <div class="cx-prog"><span class="cx-bar"><i style="width:${(realN() / ORDER.length) * 100}%"></i></span><span class="cx-pn">${realN()} of ${ORDER.length} working</span></div>
      <div class="cx-list">${ORDER.map(realRow).join("")}</div></section>
    <section class="nl-card cx-top cx-claude"><a class="cx-r" href="#/settings/claude"><span class="ap-cic">${icon("sparkle", 18)}</span><span class="grow"><b>Claude</b><span>Rewrites a touchpoint's words and sums up the weekly report.</span></span><span class="ap-chip">${esc(((V1.connSt() || {}).claude || { st: ["Not available here"] }).st[0])}</span></a></section>` : `<section class="nl-card cx-top"><div class="cx-th"><span class="grow"><b>Connect Spotlight's tools</b><span>An admin connects each one once, for everyone. Keys and sign-ins stay on Spotlight's server; nobody sees them again after saving.</span></span>${proto0}</div>
      <div class="cx-prog"><span class="cx-bar"><i style="width:${(n() / ORDER.length) * 100}%"></i></span><span class="cx-pn">${n()} of ${ORDER.length} connected</span></div>
      <div class="cx-list">${ORDER.map((k, i) => { const t = T[k], s = st(k); return `<a class="cx-r ${s.st}" href="#/settings/${k}"><span class="cx-n">${s.st === "on" ? icon("check", 14) : i + 1}</span><span class="ap-cic">${icon(t.ic, 18)}</span><span class="grow"><b>${t.name}</b><span>${s.st === "on" ? `Connected by ${esc(s.by || me().name)} · ${esc(s.at || "today")}` : s.st === "broken" ? esc(s.why || "It stopped working") : esc(t.why)}</span></span>${chipOf(k)}<span class="btn sm ${s.st === "on" ? "ghost" : s.st === "broken" ? "primary" : ""}">${s.st === "on" ? "Manage" : s.st === "broken" ? "Fix" : s.st === "setup" ? "Continue" : "Set up"}</span></a>`; }).join("")}</div></section>
    <section class="nl-card cx-top cx-claude"><a class="cx-r" href="#/settings/claude"><span class="ap-cic">${icon("sparkle", 18)}</span><span class="grow"><b>Claude</b><span>Ask Claude about launches. Comes once Spotlight has its own server; nothing to set up yet.</span></span><span class="ap-chip">Later</span></a></section>`;

  const stepper = (k) => { const t = T[k], s = st(k); return `<ol class="cx-steps">${t.steps.map((x, i) => `<li class="${i < s.step ? "done" : i === s.step ? "now" : ""}"><span>${i < s.step ? icon("check", 12) : i + 1}</span>${x}</li>`).join("")}</ol>`; };
  const checks = (k, list) => `<ul class="cx-checks">${list.map((x, i) => `<li class="${(st(k).ck || 0) > i ? "ok" : ""}"><span>${(st(k).ck || 0) > i ? icon("check", 12) : ""}</span>${x}</li>`).join("")}</ul>`;
  const CHECKS = {
    linear: ["Signed in to Emergent's Linear", "Found 6 teams and their statuses", "Can make issues (tried without making one)"],
    slack: ["Spotlight is in emergent.slack.com", "Can post in #launches", "Can make channels and invite people"],
    email: ["Google approved spotlight@emergent.sh", "A test email reached you"],
    posthog: ["The key works", "Found the project and its events"],
    moengage: ["The key works", "Found the account's campaigns"],
    redash: ["The key works", "Can run a saved query"],
  };

  function body(k) {
    const t = T[k], s = st(k), c = (s.cfg ||= {});
    if (s.st === "on") {
      const det = { linear: r2("Workspace", `${esc(c.ws || "Emergent")}`) + r2("Teams", `${SPOT_TEAMS.length} Spotlight teams matched to Linear teams <a class="linkish" href="#/settings/${k}" data-act="cxEdit" data-k="${k}">Change</a>`),
        slack: r2("Channels", `${esc(c.gen || "#launches")} for news · ${esc(c.alerts || "#launch-alerts")} for late and missed${c.perLaunch !== false ? " · a channel for each launch" : ""}`) + r2("Direct messages", c.dm !== false ? "On: invites, nudges, asks to approve" : "Off"),
        email: r2("Sends from", esc(c.from || "spotlight@emergent.sh")),
        posthog: r2("Project", esc(c.proj || "Emergent production") + " · " + esc(c.region || "US cloud")) + r2("Key", `Ending ${esc(s.last4 || "••••")}`),
        moengage: r2("Data centre", esc(c.dc || "DC-01")) + r2("Key", `Ending ${esc(s.last4 || "••••")}`) }[k];
      return `${r2("Connected", `By ${esc(s.by || me().name)} on ${esc(s.at || "today")}`)}${det}
        <div class="ap-sub">What Spotlight can do</div><ul class="ap-list">${t.can.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
        <div class="cx-acts"><button class="btn" data-act="cxTest" data-k="${k}">Check it works</button><button class="btn" data-act="cxEdit" data-k="${k}">Change settings</button><span class="grow"></span><button class="btn ap-danger-ghost" data-act="cxOff" data-k="${k}">Disconnect</button></div>`;
    }
    if (s.st === "broken") return `<div class="ap-warn">${icon("clock", 16)}<span><b>${esc(t.name)} stopped working.</b> ${esc(s.why || "")} Results show the last numbers Spotlight had.</span></div>
        <div class="cx-acts"><button class="btn primary" data-act="cxStart" data-k="${k}">${t.kind === "key" ? "Paste a new key" : `Reconnect ${t.name}`}</button><span class="grow"></span><button class="btn ap-danger-ghost" data-act="cxOff" data-k="${k}">Disconnect</button></div>`;
    if (s.st === "off") return `${r2("Who can connect it", esc(t.who))}
        <div class="ap-sub">What Spotlight can do with it</div><ul class="ap-list">${t.can.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
        <div class="cx-acts"><button class="btn primary" data-act="cxStart" data-k="${k}">${t.kind === "key" ? `Connect ${t.name}` : `Connect with ${t.via}`}</button><span class="cx-hint">${t.kind === "key" ? "Takes about a minute" : `${t.via} opens in a new window to approve`}</span></div>`;
    // Setting up: one step at a time.
    const last = s.step === t.steps.length - 1, foot = (label, ok = true) => `<div class="cx-acts"><button class="btn" data-act="cxCancel" data-k="${k}">Cancel</button><span class="grow"></span><button class="btn primary" data-act="cxNext" data-k="${k}" ${ok ? "" : "disabled"}>${label}</button></div>`;
    let inner = "";
    if (t.kind === "oauth" && s.step === 0) inner = s.wait ? `<div class="cx-wait"><span class="cx-spin"></span><span class="grow"><b>Waiting for ${t.via}…</b><span>Approve Spotlight in the window that opened. This page carries on by itself.</span></span></div>` : `<p class="cx-p">Approved in ${t.via}.</p>${foot("Continue")}`;
    else if (t.kind === "key" && s.step === 0) {
      inner = `<div class="cx-form">${t.fields.map(([f, label, ph, sec]) => `<label class="cx-f"><span>${label}</span>${Array.isArray(ph) ? `<span class="nl-namef ev-in ap-sel ap-in"><select class="nl-namei" data-in="cxField" data-k="${k}" data-f="${f}">${ph.map((o) => `<option ${c[f] === o ? "selected" : ""}>${o}</option>`).join("")}</select>${icon("chevD", 13)}</span>` : `<input class="input" ${sec ? 'type="password" autocomplete="off"' : ""} data-in="cxField" data-k="${k}" data-f="${f}" value="${sec ? "" : esc(c[f] || "")}" placeholder="${esc(ph)}">`}</label>`).join("")}
        <p class="cx-hint">${icon("lock", 12)} The key goes straight to Spotlight's server. This page never keeps it; afterwards only its last four characters show.</p></div>${foot("Check the key")}`;
    }
    else if (k === "linear" && s.step === 1) inner = `<p class="cx-p">Each Spotlight team's touchpoints become issues in this Linear team.</p>${SPOT_TEAMS.map((x, i) => r2(esc(x), `<span class="nl-namef ev-in ap-sel ap-in"><select class="nl-namei" data-in="cxMap" data-t="${esc(x)}">${LIN_TEAMS.map((o) => `<option ${((S.set.map || {})[x] || LIN_TEAMS[i]) === o ? "selected" : ""}>${o}</option>`).join("")}</select>${icon("chevD", 13)}</span>`)).join("")}${foot("Continue")}`;
    else if (k === "slack" && s.step === 1) inner = `${r2("News", `<input class="input cx-in" data-in="cxCfg" data-k="slack" data-f="gen" value="${esc(c.gen || "#launches")}">`)}${r2("Late and missed", `<input class="input cx-in" data-in="cxCfg" data-k="slack" data-f="alerts" value="${esc(c.alerts || "#launch-alerts")}">`)}
        ${r2("A channel for each launch", `<label class="sw"><input type="checkbox" role="switch" data-in="cxCfgB" data-k="slack" data-f="perLaunch" ${c.perLaunch !== false ? "checked" : ""} aria-label="A channel for each launch"><i></i></label><span class="cx-hint">#launch-name, with its owner, collaborators and teams invited</span>`)}
        ${r2("Message people directly", `<label class="sw"><input type="checkbox" role="switch" data-in="cxCfgB" data-k="slack" data-f="dm" ${c.dm !== false ? "checked" : ""} aria-label="Message people directly"><i></i></label><span class="cx-hint">Invites, nudges and asks to approve</span>`)}${foot("Continue")}`;
    else if (k === "email" && s.step === 1) inner = `${r2("Send from", `<input class="input cx-in" data-in="cxCfg" data-k="email" data-f="from" value="${esc(c.from || "spotlight@emergent.sh")}">`)}<p class="cx-hint">People reply to the launch's owner, not to this address.</p>${foot("Continue")}`;
    else if (last) {
      const test = k === "slack" ? `<div class="ap-bubble"><span class="ap-bot">${LOGO(14)}</span><span><b>Spotlight</b> <i>app</i><br>Spotlight is set up. Launch news will be posted here.</span></div>` : k === "email" ? `<p class="cx-p">A test email goes to ${esc(me().email || "you")}.</p>` : "";
      inner = `${test}${checks(k, CHECKS[k])}${(s.ck || 0) >= CHECKS[k].length ? foot("Finish") : `<div class="cx-acts"><button class="btn" data-act="cxCancel" data-k="${k}">Cancel</button><span class="grow"></span><button class="btn primary" data-act="cxRun" data-k="${k}" ${s.running ? "disabled" : ""}>${s.running ? "Checking…" : k === "slack" ? "Send the test" : k === "email" ? "Send the test" : "Check"}</button></div>`}`;
    }
    return stepper(k) + `<div class="cx-body">${inner}</div>`;
  }

  const page = (k) => () => on() && !honest() ? `${back}<section class="nl-card ap-card2"><div class="ap-prof"><span class="ap-cic lg">${icon(T[k].ic, 20)}</span><span class="grow"><b>${T[k].name}</b><span>${esc(T[k].why)}</span></span>${chipOf(k)}</div>${body(k)}</section>` : PREV[k] ? PREV[k]() : "";
  const PREV = { connections: P.connections, linear: P.linear, slack: P.slack, posthog: P.posthog, moengage: P.moengage,
    email: () => `${back}<section class="nl-card ap-card2"><div class="ap-prof"><span class="ap-cic lg">${icon("inbox", 20)}</span><span class="grow"><b>Email</b><span>${esc(T.email.why)}</span></span><span class="ap-chip">Not built yet</span></div>${r2("Status", "Spotlight can't send email yet. For now, share the link with people from People and roles.")}</section>` };
  P.connections = () => (on() ? overview() : PREV.connections());
  ORDER.forEach((k) => { P[k] = page(k); });

  const tick = (fn, ms) => setTimeout(() => { fn(); save(); render(); }, ms);
  ACT.cxStart = (el) => { const k = el.dataset.k, s = st(k); Object.assign(s, { st: "setup", step: 0, ck: 0, wait: T[k].kind === "oauth" }); secret[k] = {}; save(); if (T[k].kind === "oauth") tick(() => { if (s.st === "setup" && s.step === 0) s.wait = false; }, 1400); };
  ACT.cxNext = (el) => {
    const k = el.dataset.k, s = st(k), t = T[k];
    if (t.kind === "key" && s.step === 0) { const miss = t.fields.filter(([f, , ph]) => !Array.isArray(ph) && !(f === "key" ? (secret[k] || {}).key : s.cfg[f])); if (miss.length) { toast(`Still to fill: ${miss.map((x) => x[1]).join(", ")}`); return false; } s.last4 = String(secret[k].key).slice(-4); secret[k] = {}; }
    if (s.step >= t.steps.length - 1) { Object.assign(s, { st: "on", by: me().name, at: fmtDay(TODAY), wait: false, running: false }); save(); toast(`${t.name} connected`); return; }
    s.step++; s.ck = 0; save();
  };
  ACT.cxRun = (el) => { const k = el.dataset.k, s = st(k); s.running = true; s.ck = 0; const step = () => { s.ck++; if (s.ck < CHECKS[k].length) tick(step, 500); else { s.running = false; } }; tick(step, 500); };
  ACT.cxCancel = (el) => { const k = el.dataset.k, s = st(k); secret[k] = {}; s.st = s.by ? "on" : "off"; s.wait = false; save(); };
  ACT.cxEdit = (el) => { const k = el.dataset.k, s = st(k); Object.assign(s, { st: "setup", step: T[k].kind === "key" ? 0 : 1, ck: 0, wait: false }); save(); };
  ACT.cxTest = (el) => { toast(`${T[el.dataset.k].name} works`); return false; };
  ACT.cxOff = (el) => { S.modal = { kind: "cxOff", k: el.dataset.k }; };
  MODALS.cxOff = (m) => { const t = T[m.k]; const what = { linear: "Issues stay in Linear; Spotlight stops making and reading them.", slack: "No more posts, channels or messages from Spotlight.", email: "No more invite or nudge emails; Slack still works.", posthog: "Results stop updating; what's there stays.", moengage: "Reach stops updating; what's there stays." }[m.k]; return `<div class="modal he-m" role="dialog" aria-modal="true" aria-label="Disconnect ${t.name}"><div class="modal-head"><div><b>Disconnect ${t.name}?</b><span>${what} It's for everyone. You can connect it again any time.</span></div><button class="btn sm" data-act="closeModal">Keep it</button></div><div class="he-acts"><span class="grow"></span><button class="btn primary" data-act="cxOffYes" data-k="${m.k}">Disconnect</button></div></div>`; };
  ACT.cxOffYes = (el) => { const k = el.dataset.k; S.cx[k] = { st: "off" }; save(); S.modal = null; toast(`${T[k].name} disconnected`); };
  IN.cxField = (el) => { const k = el.dataset.k, f = el.dataset.f; if (f === "key") (secret[k] ||= {}).key = el.value; else { st(k).cfg[f] = el.value; save(); } return false; };
  IN.cxCfg = (el) => { st(el.dataset.k).cfg[el.dataset.f] = el.value; save(); return false; };
  IN.cxCfgB = (el) => { st(el.dataset.k).cfg[el.dataset.f] = el.checked; save(); return false; };
  IN.cxMap = (el) => { (S.set.map ||= {})[el.dataset.t] = el.value; return false; };
  // A tool left half set up when the page closed starts again from its first step.
  ORDER.forEach((k) => { const s = st(k); if (s.st === "setup") { s.wait = false; s.running = false; } });
})();

/* ── Small logic fixes (10 Dec) ──
   1. A removed touchpoint isn't part of the plan any more: it no longer counts toward "x of y ready", and it's never
      late. It still shows, greyed out, so anyone can see it was removed and why.
   2. Every touchpoint has a start day: its ready-by day minus how long its kind of work takes. Not started after
      that day reads "Should have started", before anything is late. How long each kind takes is a default until
      the playbook sets it per touchpoint.
   3. Slack switches in Notifications wait for Slack to be connected (Settings › Connections).
   4. New launch's last step says what creating it does: the Linear project and issues, the Slack channel, the post.
   5. Someone added as a collaborator who isn't in Spotlight yet is invited as a Viewer (People and roles lists them). */
(() => {
  if (typeof V1 === "undefined") return;
  const gone = (l, k) => !!(S.tpRemoved && S.tpRemoved[`${l.id}:${k.id}`]);
  // 1
  const item0 = HOOKS.item;
  HOOKS.item = (it) => { const x = item0 ? item0(it) : it; if (x && x.launch && gone(x.launch, x)) { x.removed = true; x.late = false; } return x; };
  const health0 = V1.health;
  V1.health = (l) => { const h = health0(l), off = kitFor(l).filter((k) => gone(l, k)); if (!off.length) return h; return { ...h, total: h.total - off.length, ready: h.ready - off.filter((k) => k.status === "approved").length, late: h.late.filter((k) => !gone(l, k)) }; };
  // 2: work days by kind, until the playbook says per touchpoint
  const DAYS = { email: 5, product: 7, marketing: 7, social: 3, support: 3, asset: 5 };
  V1.workDays = (k) => k.days || DAYS[k.group] || (V1.isAsset && V1.isAsset(k) ? DAYS.asset : 5);
  V1.startBy = (k) => (k.due ? addDays(k.due, -V1.workDays(k)) : null);
  // 3
  const syncSlack = () => { if ((S.cxLook || "setup") !== "previous" && S.cx) S.set.slack = !!(S.cx.slack && S.cx.slack.st === "on"); };
  syncSlack();
  const render1 = render; render = function () { syncSlack(); return render1.apply(this, arguments); };
  // 4
  AFTER.push((r) => {
    if (r && r.name === "launch") { const l = launchById(r.id), n = document.querySelector('.vt [href$="/plan"] .vt-n'); if (l && n) { const h = V1.health(l); n.textContent = n.textContent.replace(/\d+ of \d+/, `${h.ready} of ${h.total}`); } }
    if (!r || r.name !== "new" || !S.req) return;
    const btn = document.querySelector('[data-act="v1ReqCreate"]'); if (!btn || document.querySelector(".cx-makes")) return;
    const cx = S.cx || {}, onL = cx.linear && cx.linear.st === "on", onS = cx.slack && cx.slack.st === "on";
    const name = (S.req.name || "").trim() || "this launch", slug = "#launch-" + name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
    const ks = (() => { try { return kitFor({ ...S.req, id: "__req" }); } catch { return []; } })(), teams = new Set(ks.filter((k) => !S.pick.__req || S.pick.__req.has(k.id)).map((k) => k.owner));
    const ppl = 1 + ((S.req.collab || []).length);
    const lines = [
      [true, `${plural(ks.length || 0, "touchpoint")} for ${plural(teams.size, "team")}, each with someone on it and a ready-by day`],
      [onS, onS ? "Each person on one hears in Slack, with a link to it" : null],
      [onS, onS ? `${slug} in Slack, with ${plural(ppl, "person", "people")} and each team invited` : "Slack isn't connected yet: no channel or posts until it is"],
      [onS, onS ? `A post in ${(cx.slack.cfg && cx.slack.cfg.gen) || "#launches"}` : null],
    ].filter((x) => x[1]);
    const box = `<div class="cx-makes"><b>Creating it also makes</b>${lines.map(([ok, t]) => `<span class="${ok ? "" : "off"}">${icon(ok ? "check" : "clock", 12)}${esc(t)}</span>`).join("")}</div>`;
    const host = document.querySelector(".n3m-in") || document.querySelector(".n3r-side") || document.querySelector(".n3c") || btn.closest("section, .nl-card"); if (host) host.insertAdjacentHTML("beforeend", box);
  });
  // 5
  const create0 = ACT.v1ReqCreate;
  ACT.v1ReqCreate = (el, e) => {
    const fresh = ((S.req && S.req.collab) || []).filter((x) => x.isNew), out = create0(el, e);
    if (fresh.length && S.set) { S.set.invites ||= []; fresh.forEach((x) => { if (!S.set.invites.some((v) => v.e === x.n)) S.set.invites.push({ e: x.n, r: "member", t: "Collaborator on a launch" }); }); }
    return out;
  };
})();

/* ── One admin at least (10 Dec) ──
   Kruthivas (kruthivas@emergent.sh) is Spotlight's admin. Admins can make others admins, and each gets the same
   View as. Spotlight never ends up with none: the last admin can't be made an editor or viewer, or removed. */
(() => {
  if (!IN.v1ApRole || !ACT.v1ApRemove) return;
  const people = () => (V1.people ? V1.people() : []);
  const lastAdmin = (p) => p && p.r === "admin" && people().filter((x) => x.r === "admin").length === 1;
  const role0 = IN.v1ApRole;
  IN.v1ApRole = (el) => { const p = people()[+el.dataset.i]; if (lastAdmin(p) && el.value !== "admin") { toast(`${p.n} is the only admin. Make someone else an admin first.`); return true; } return role0(el); };
  const rm0 = ACT.v1ApRemove;
  ACT.v1ApRemove = (el) => { const p = people()[+el.dataset.i]; if (lastAdmin(p)) { toast(`${p.n} is the only admin and can't be removed`); return false; } return rm0(el); };
})();

/* ── A launch's touchpoint list, compact (10 Dec) ──
   The same quiet rows New launch shows: name, then where, team and ready-by, the status on the right. No picture on
   every row (it's in the touchpoint's panel), so a plan of 21 reads at a glance, and creating a launch and running it
   look like one thing. Nudge is a quiet button beside the status. ⌘K › A launch › Touchpoint list keeps the
   pictures. */
(() => {
  if (!V1.tlView) return;
  S.tpList = store.get("tpList") || "compact";
  const tl0 = V1.tlView;
  V1.tlView = (o) => {
    const r = parseRoute();
    if (S.tpList === "pictures" || !r || r.name !== "launch" || !o.rows) return tl0(o);
    const out = tl0({ ...o, rows: o.rows.map((x) => ({ ...x, thumb: "", side: (x.side || "").replace(/<button class="btn sm(?: ghost)?" data-act="v1Nudge"[^>]*>Nudge<\/button>/g, "") })) });
    return out.replace('<div class="tv">', '<div class="tv tv-compact">');
  };
})();

/* ── A launch's page: more room for the plan (10 Dec) ──
   The title, owner and size scroll away; the tabs and the List / Calendar bar stay pinned at the top, so the list gets
   the height. The calendar fills what's left of the window exactly, so the page itself never scrolls in that view:
   only the calendar's hours do. The launch's ⋯ menu keeps what changes the launch (day, who it's for, lead, postpone,
   cancel, remove); priority moves and Save plan as template are gone from it. */
(() => {
  const fit = () => {
    const main = document.querySelector(".main"), page = main && main.querySelector(".page:has(.vh.lh2)");
    if (!page) return;
    const tabs = page.querySelector(":scope > nav.vt"); if (tabs) page.style.setProperty("--lp-tabs", `${tabs.offsetHeight}px`);
    const body = page.querySelector(".lc-body");
    // In the calendar, its month and week arrows join the List / Calendar bar, so the hours get that row too.
    const head = page.querySelector(".lc-head"), bar = page.querySelector(":scope > .lp-bar");
    if (head && bar && !bar.querySelector(".lp-calh")) { const g = document.createElement("span"); g.className = "lp-calh"; while (head.firstChild) g.appendChild(head.firstChild); g.querySelectorAll(":scope > .grow").forEach((x) => x.remove()); (bar.querySelector(".lp-trk") || bar.querySelector(".seg"))?.after(g); const nav = g.querySelector(".vc-nav"); if (nav) { nav.classList.add("lp-caln"); bar.appendChild(nav); } head.remove(); } // 17 Dec: the month after the track picker, the week arrows last on the right
    if (body) {
      body.style.height = "";
      const pad = parseFloat(getComputedStyle(page).paddingBottom) || 0, lc = body.closest(".lc"), below = lc ? lc.getBoundingClientRect().bottom - body.getBoundingClientRect().bottom : 0;
      const top = body.getBoundingClientRect().top - main.getBoundingClientRect().top + main.scrollTop;
      body.style.height = `${Math.max(280, Math.floor(main.clientHeight - top - below - pad - 2))}px`;
    }
  };
  AFTER.push(fit);
  addEventListener("resize", () => requestAnimationFrame(fit));
  /* 17 Dec: fit again whenever what's above the calendar changes height after the first fit (the web font arriving
     unwraps the toolbar, a chip appears), or the window's room changes; on the Emergent host the calendar stayed at
     its first, shorter height. Fitting twice to the same height changes nothing, so this can't loop. */
  if (typeof ResizeObserver !== "undefined") {
    const ro = new ResizeObserver(() => requestAnimationFrame(fit));
    AFTER.push(() => { ro.disconnect(); const m = document.querySelector(".main"), pg = m && m.querySelector(".page:has(.vh.lh2)"); if (!pg || !pg.querySelector(".lc-body")) return; ro.observe(m); [pg.querySelector(":scope > nav.vt"), pg.querySelector(":scope > .lp-bar"), pg.querySelector(".vh.lh2"), pg.querySelector(".wt-top")].forEach((x) => x && ro.observe(x)); });
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => requestAnimationFrame(fit));
  if (V1.menu) {
    const menu0 = V1.menu;
    V1.menu = (id, items, label) => { const out = menu0(id, id === "launch" && Array.isArray(items) ? items.filter((x) => !(x && /^Move to P\d/.test(x.label || ""))) : items, label); return id === "launch" && typeof out === "string" ? out.replace(/<button[^>]*data-act="v1SaveTpl"[^>]*>[\s\S]*?<\/button>/g, "") : out; };
  }
})();

/* ── The admin can always change everything (10 Dec) ──
   The ⌘K "View" used to change your own role, so the page quietly went read-only with no way back on screen. Now it is
   a "View as" like the account menu's: you stay the admin and the bar says what you're looking as. A role picked the
   old way is moved over once. */
(() => {
  const old = store.get("pbRole");
  if (old === "editor" || old === "member") { store.set("pbRole", "admin"); S.pbRole = "admin"; S.evRole = "editor"; store.set("evRole", "editor"); S.viewAs = old; store.set("viewAs", old); }
})();


/* ── The touchpoint panel, focused (10 Dec) ──
   One thing leads: the Now card says where it's at in one sentence, with the one or two buttons that move it on. A
   decision (missed, done in Linear, an ask for a reason) happens inside that card, so nothing drops in above it and
   pushes the page down. Under it the facts sit as a short list, then the work, comments and activity, each folded to
   one line (the latest file, the latest comment) until you open it.
   ⌘K › A launch › Touchpoint panel › Linear brings back the panel before. */
(() => {
  if (!V1.tpLinear) return;
  if (!store.get("tpLook")) S.tpLook = "focus";
  S.tpFold ||= {};
  const STEPS = ["Not started", "In progress", "In review", "Approved"];
  const power = () => S.myRole === "owner" || S.myRole === "collab";
  const worker = () => S.myRole === "team" || power();
  const ago = (n) => (typeof n !== "number" ? n : n <= 0 ? "today" : n === 1 ? "yesterday" : `${n} days ago`);
  const ini = (n) => esc(n.split(" ").map((x) => x[0]).join("").slice(0, 2));
  const prev = V1.itemPanel;
  V1.itemPanel = (l, k) => {
    if (S.tpLook !== "focus" || (typeof isV1 === "function" && !isV1())) return prev(l, k);
    const cat = V1.cat(k), w = V1.WHERE[cat.where], L = V1.tpLinear(l, k), key = L.key, si = V1.tpStep(k), out = V1.outDate(l, k);
    const missed = V1.isMissed ? V1.isMissed(l, k) : false, late = k.late && k.status !== "approved", gone = S.tpRemoved[key], ask = S.tpAsk && S.tpAsk.key === key ? S.tpAsk : null;
    const due = k.due ? fmtDay(k.due) : V1.dueWords(k), lateBy = k.due ? daysFrom(k.due, TODAY) : 0;
    const btn = (label, act, cls = "", extra = "") => `<button class="btn ${cls}" data-act="${act}" data-key="${key}" data-name="${esc(k.name)}" data-lin="${esc(k.linear)}" ${extra}>${label}</button>`;
    const fold = (f) => !!(S.tpFold[key] && S.tpFold[key][f]);

    /* Now: the sentence, the one fact, the buttons. Every state uses this same card. */
    let tone = "", head, sub, acts = "";
    if (gone) { head = "Removed from the plan"; sub = `${esc(gone.by)} · ${esc(gone.at)} · “${esc(gone.why)}”`; acts = power() ? btn("Restore", "lh4Restore") : ""; }
    else if (missed) { tone = "bad"; head = `Missed: didn't reach people on ${fmtDay(out)}`; sub = power() ? "Pick a new day, send it once it's ready, or skip it" : `${esc(L.owner)} decides what happens next`;
      acts = power() ? (S.wkMove === key ? "" : `<button class="btn primary" data-act="v1MissMove" data-key="${key}">Move to a new day</button>${btn("Send late", "v1MissLate")}${btn("Skip", "lh4Ask", "ghost", 'data-kind="remove"')}`) : ""; }
    else if (L.doneInLinear) { tone = "go"; head = `${esc(L.who)} marked it Done in Linear`; sub = power() ? "It counts as ready once you approve it" : `Waiting for ${esc(L.owner)} to approve`; acts = power() ? `${btn("Approve", "lh4Approve", "primary")}${btn("Ask for changes", "lh4Ask", "", 'data-kind="changes"')}` : ""; }
    else if (si === 0) { tone = late ? "bad" : ""; head = "Not started yet"; sub = late ? `Was due ${due} · ${plural(lateBy, "day")} late` : `${esc(L.team)} picks it up in Linear · ready by ${due}`; }
    else if (si === 1) { tone = late ? "bad" : ""; head = `${esc(L.who)} is on it`; sub = late ? `Was due ${due} · ${plural(lateBy, "day")} late` : `Ready by ${due}`; }
    else if (si === 2) { tone = "go"; head = power() ? "Ready for your look" : "In review"; sub = power() ? "Check the work, then approve it or ask for changes" : `Waiting for ${esc(L.owner)} to approve`; acts = power() ? `${btn("Approve", "lh4Approve", "primary")}${btn("Ask for changes", "lh4Ask", "", 'data-kind="changes"')}` : ""; }
    else { tone = "ok"; head = out && daysFrom(TODAY, out) < 0 ? `Went out ${fmtDay(out)}` : `Ready · goes out ${out ? fmtDay(out) : "on its day"}`; sub = `Approved by ${esc(L.owner)}`; acts = power() ? btn("Reopen", "lh4Ask", "", 'data-kind="reopen"') : ""; }
    // A decision that needs words or a day opens in the card, in place of its buttons.
    const form = ask ? `<div class="tf-form"><label class="tf-f"><span>${ask.kind === "remove" ? "Why skip it? It's cancelled in Linear and the reason goes to Slack" : `Why? ${esc(L.who)} gets it as a Linear comment`}</span>
        <input class="input" data-in="lh4Why" value="${esc(ask.why || "")}" placeholder="${ask.kind === "remove" ? "e.g. not needed for a feature this size" : "e.g. the headline needs the new name"}" aria-label="Why"></label>
        <div class="tf-acts"><button class="btn primary" data-act="lh4Do" data-key="${key}" data-name="${esc(k.name)}" data-lin="${esc(k.linear)}">${ask.kind === "remove" ? "Skip it" : ask.kind === "changes" ? "Send back" : "Reopen"}</button>${btn("Cancel", "lh4Cancel", "ghost")}</div></div>`
      : missed && power() && S.wkMove === key ? `<div class="tf-form"><label class="tf-f"><span>New day it reaches people</span><input class="input" type="date" min="${toISO(TODAY)}" value="${esc(S.wkMoveDay || toISO(addDays(TODAY, 2)))}" data-in="v1MissDay" aria-label="New day"></label>
        <div class="tf-acts"><button class="btn primary" data-act="v1MissMoveDo" data-key="${key}">Move it</button><button class="btn ghost" data-act="tfMoveCancel">Cancel</button></div></div>` : "";
    const track = `<div class="tf-track" role="img" aria-label="Step ${si + 1} of 4: ${STEPS[si]}">${STEPS.map((x, i) => `<i class="${gone ? "" : i < si || (i === si && si === 3) ? "done" : i === si ? "now" : ""}"></i>`).join("")}</div>`;
    const now = `<section class="tf-now ${tone}">${track}<div class="tf-step">${gone ? "Removed" : `${STEPS[si]} · step ${si + 1} of 4`}</div>
      <div class="tf-row"><div class="grow"><b class="tf-h">${head}</b><span class="tf-s">${sub}</span></div>${form ? "" : acts ? `<div class="tf-acts">${acts}</div>` : ""}</div>${form}</section>`;

    /* The facts, one short list */
    const sb = !late && !si && k.status !== "approved" && V1.startBy ? V1.startBy(k) : null, behind = sb && daysFrom(sb, TODAY) > 0;
    const fact = (label, val, note = "", cls = "") => `<div class="tf-fact${label === "Linear" ? " wide" : ""}"><dt>${label}</dt><dd class="${cls}">${val}${note ? `<span class="tf-note">${note}</span>` : ""}</dd></div>`;
    const facts = `<dl class="tf-facts">
      ${fact("Due date", due, late ? `${plural(lateBy, "day")} late` : behind ? `start was ${fmtDay(sb)}` : sb ? `start by ${fmtDay(sb)}` : "", late || behind ? "late-ink" : "")}
      ${fact("Go-live date", out ? fmtDay(out) : esc(V1.outLabel(l, k)), esc(w.name), missed ? "late-ink" : "")}
      ${fact("Team", esc(L.team))}
      ${fact("Assignee", si && L.assigned !== false ? `<span class="ap-av xs">${ini(L.who)}</span>${esc(L.who)}` : `<span class="faint">Not yet</span>`)}
      ${fact("Linear", `<button class="tf-link" data-act="v1OpenLinear" data-id="${esc(k.linear)}" data-url="${esc(k.linUrl || "")}">${esc(k.linear)}${icon("arrowR", 12)}</button>`, `updated ${L.updated}${k.real ? "" : " · example"}`)}
    </dl>`;

    /* A fold: one line shut, the whole list open */
    const sec = (f, title, n, peek, body) => `<section class="tf-sec ${fold(f) ? "open" : ""}"><button class="tf-sh" data-act="tfFold" data-key="${key}" data-f="${f}" aria-expanded="${fold(f)}"><b>${title}</b>${n ? `<span class="tf-n">${n}</span>` : ""}<span class="grow tf-peek">${fold(f) ? "" : peek}</span>${icon("chevD", 14)}</button>${fold(f) ? `<div class="tf-body">${body}</div>` : ""}</section>`;
    const att = (a) => `<a class="tf-att" href="#" data-act="lh4Open" data-src="${esc(a.src)}"><span class="tf-ai">${icon(a.kind === "figma" ? "image" : "link", 14)}</span><span class="grow"><b class="ellipsis">${esc(a.title)}</b><span>${esc(a.src)} · ${esc(a.by)} · ${ago(a.d)}</span></span>${icon("arrowR", 14)}</a>`;
    const addLink = worker() && !gone ? `<div class="tf-add"><input class="input" data-in="lh4Url" value="${esc(S.lh4Url && S.lh4Url.key === key ? S.lh4Url.v : "")}" placeholder="Paste a link; it's added to the Linear issue too" aria-label="Link to the work"><button class="btn" data-act="lh4Link" data-key="${key}">Add</button></div>` : "";
    // The latest file always shows; older ones and the link field wait in the fold.
    const work = `<section class="tf-work"><div class="tf-wh"><b>The work</b><span class="tf-cap">From Linear</span></div>
      ${L.att.length ? att(L.att[0]) : `<p class="tf-none">Nothing yet. A Figma file or doc linked in Linear shows here.</p>`}
      ${L.att.length > 1 || addLink ? `<button class="tf-more" data-act="tfFold" data-key="${key}" data-f="work">${fold("work") ? "Show less" : L.att.length > 1 ? `${plural(L.att.length - 1, "earlier version")}${addLink ? " · add a link" : ""}` : "Add a link"}${icon("chevD", 12)}</button>` : ""}
      ${fold("work") ? `${L.att.slice(1).map(att).join("")}${addLink}` : ""}</section>`;
    const last = L.notes[L.notes.length - 1];
    const notes = sec("notes", "Comments", L.notes.length || "", last ? `<span class="tf-pk"><b>${esc(last.by.split(" ")[0])}</b> ${esc(last.t)}</span>` : `<span class="tf-pk faint">None yet</span>`,
      `${L.notes.map((n) => `<div class="tf-c"><span class="ap-av sm">${ini(n.by)}</span><div class="grow"><div class="tf-ch"><b>${esc(n.by)}</b><span>${ago(n.d)}</span></div><p>${esc(n.t)}</p></div></div>`).join("")}
       ${S.myRole !== "viewer" ? `<div class="tf-add"><input class="input" data-in="lh4Note" value="${esc(S.lh4Note && S.lh4Note.key === key ? S.lh4Note.v : "")}" placeholder="Write a comment; it posts to Linear as you" aria-label="Comment"><button class="btn" data-act="lh4Comment" data-key="${key}">Post</button></div>` : ""}`);
    const lastLog = L.log[L.log.length - 1];
    const log = sec("log", "Activity", L.log.length, `<span class="tf-pk faint">${esc(lastLog.t)} · ${ago(lastLog.d)}</span>`,
      `<ol class="tf-log">${[...L.log].reverse().map((x) => `<li><span class="grow">${esc(x.t)}</span><span class="faint">${ago(x.d)}</span></li>`).join("")}</ol>`);

    const foot = power() && !gone && !ask ? `<div class="pp-foot"><div class="tp-foot"><span class="grow"></span>${btn("Remove from plan", "lh4Ask", "ghost sm", 'data-kind="remove"')}</div></div>` : "";
    return `<a class="pp-scrim" href="#/l/${l.id}/plan" aria-label="Close"></a>
      <aside class="drawer pp tp tf ${gone ? "gone" : ""}" role="dialog" aria-label="${esc(k.name)}">
        <div class="pp-head tf-head"><span class="tile">${icon(w.icon, 18)}</span><div class="grow"><b class="tf-t">${esc(k.name)}</b><div class="tf-sub">${gone ? V1.st("Removed", "quiet") : V1.itemSt(k)}<span>${esc(cat.what)}</span></div></div><a class="btn sm" href="#/l/${l.id}/plan">Close</a></div>
        <div class="pp-body tf-body" data-scroll="pp">${now}${facts}${work}${notes}${log}</div>
        ${foot}
      </aside>`;
  };
  ACT.tfFold = (el) => { const o = (S.tpFold[el.dataset.key] ||= {}); o[el.dataset.f] = !o[el.dataset.f]; };
  ACT.tfMoveCancel = () => { S.wkMove = null; };
  AFTER.push(() => { if (S.tpLook !== "focus") return; for (const key of Object.keys(S.tpRemoved || {})) { const [lid, kid] = key.split(":"); document.querySelectorAll(`[data-go="#/l/${lid}/plan/${kid}"]`).forEach((r) => r.classList.add("lh4-gone")); } });
})();

/* ── A launch's details behind one button (10 Dec) ──
   Owner, collaborators, priority, size and who it's for move off the page into a small card that opens from an
   info button beside Open in Linear, so the title row is the only header and the plan gets the height. The card
   keeps the same controls (Owner opens Who's running), and the roles layer still disables what you can't change. */
(() => {
  if (typeof ICONS !== "undefined" && !ICONS.filter) ICONS.filter = '<path d="M4 6.5h16M7 12h10M10 17.5h4"/>';
  if (typeof ICONS !== "undefined" && !ICONS.rows) ICONS.rows = '<rect x="4" y="4.5" width="16" height="6" rx="1.5"/><rect x="4" y="13.5" width="16" height="6" rx="1.5"/>';
  if (typeof ICONS !== "undefined" && !ICONS.info) ICONS.info = '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5"/><path d="M12 7.6h.01" stroke-width="2.4"/>';
  S.lhInfo = false;
  let lastRoute = "";
  AFTER.push((r) => {
    const route = location.hash.split("/").slice(0, 3).join("/");
    if (route !== lastRoute) { lastRoute = route; if (S.lhInfo) { S.lhInfo = false; } }
    const head = document.querySelector(".vh.lh2"), meta = head && head.querySelector(".lh2-meta"), right = head && head.querySelector(".vh-r");
    if (!meta || !right || right.querySelector(".lh2-info")) return;
    const spans = [...meta.children].filter((x) => x.tagName === "SPAN");
    const own = spans[0] ? spans[0].innerHTML.replace(/(<button[^>]*>)\s*Owner\s*/, "$1").replace(/(<span class="lh2-with">)\s*·\s*/, "$1") : "", prio = spans[1] ? spans[1].textContent.trim() : "", size = spans[2] ? spans[2].textContent.trim() : "";
    const dl = meta.querySelector(".lh2-dl");
    const pairs = dl ? [...dl.children].reduce((a, x, i, all) => (x.tagName === "DT" ? [...a, [x.textContent, all[i + 1] ? all[i + 1].innerHTML : ""]] : a), []) : [];
    const row = (k, v) => `<div class="lh2-pr"><dt>${k}</dt><dd>${v}</dd></div>`;
    const pop = `<div class="lh2-pop" role="dialog" aria-label="Launch details" ${S.lhInfo ? "" : "hidden"}>
      <dl>${row("Owner", own)}${prio ? row("Priority", esc(prio)) : ""}${size ? row("Size", esc(size)) : ""}${pairs.map(([k, v]) => row(esc(k), v)).join("")}</dl>
      <p class="lh2-ph">Change the day, size or who it's for from ⋯</p></div>`;
    right.insertAdjacentHTML("afterbegin", `<span class="lh2-iw"><button class="btn icon lh2-info ${S.lhInfo ? "on" : ""}" data-act="lhInfo" aria-label="Launch details" aria-expanded="${!!S.lhInfo}">${icon("info", 16)}<span class="rb-tipl" aria-hidden="true">Details</span></button>${pop}</span>`);
    meta.remove();
  });
  ACT.lhInfo = () => { S.lhInfo = !S.lhInfo; };
  document.addEventListener("pointerdown", (e) => { if (!S.lhInfo || e.target.closest(".lh2-iw") || e.target.closest(".modal")) return; S.lhInfo = false; const w = document.querySelector(".lh2-pop"); if (w) w.hidden = true; const b = document.querySelector(".lh2-info"); if (b) { b.classList.remove("on"); b.setAttribute("aria-expanded", "false"); } }, true);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && S.lhInfo) { S.lhInfo = false; render(); } });

  /* A week whose label has only a sliver on screen hides it, so no clipped letters sit by the hours. */
  const trim = () => document.querySelectorAll(".wx-sc").forEach((sc) => { const L = sc.getBoundingClientRect().left + (parseFloat(getComputedStyle(sc).getPropertyValue("--wt-g")) || 56);
    sc.querySelectorAll(".wx-wk").forEach((w) => { const r = w.getBoundingClientRect(); w.classList.toggle("wx-nar", r.right - Math.max(r.left, L) < 200); }); });
  AFTER.push(() => { trim(); document.querySelectorAll(".wx-sc").forEach((sc) => { if (!sc.dataset.trim) { sc.dataset.trim = 1; sc.addEventListener("scroll", () => requestAnimationFrame(trim), { passive: true }); } }); });
})();

/* ── Touchpoints (was My items), yours first (10 Dec) ──
   "My items" read as if everything on it were yours, so the page is named for what it lists. It opens on Yours:
   what's assigned to you and everything on the launches you run. My team and Every team are one click away, and a
   team is picked only in My team. It's a table like Launches: the title and the switches stay at the top, the column
   heads stay under them, and groups (Late, This week, Later, No date, Done) are rows; Done stays folded.
   ⌘K › Who is looking › Touchpoints page: Previous brings back My items as it was. */
(() => {
  S.mtLook = store.get("mtLook") || "new";
  S.mtScope = store.get("mtScope") || ""; // empty until you pick: then the page opens on the first of My tasks, My team's tasks, To review, All tasks that has anything
  S.mtDone = false;
  const me = () => (V1.me ? V1.me().name : "You");
  const myTeam = () => { const p = (V1.people ? V1.people() : []).find((x) => (x.n || x[0]) === me()); return (p && (p.t || p[2])) || (S.role && S.role !== "All teams" ? S.role : V1.ROLES ? V1.ROLES[1] : "Marketing"); };
  /* 18 Dec: a task shows its own icon, the one the playbook gives it (where it goes out, or its team's), tinted for
     what users see and in ink for what the teams do; the launch is named under it. A row of one launch's tasks no
     longer reads as the same picture over and over. */
  V1.tpTile = (k) => { const it = (V1.pbItem && V1.pbItem(k.id)) || k, c = V1.cat(k), t = V1.trackOf ? V1.trackOf(k) : k.track;
    return `<span class="pc-ic mt-ic ${t === "int" ? "int" : "ext"}" aria-hidden="true">${icon(it.ic || (V1.WHERE[c.where] || V1.WHERE.home).icon, 16)}</span>`; };
  V1.myTeam = myTeam;
  // The team you said you're on, or nothing (12 Dec): My tasks asks, rather than guessing a team for you.
  const realTeam = () => { const p = (V1.people ? V1.people() : []).find((x) => (x.n || x[0]) === me()); const t = (p && (p.t || p[2])) || (S.role && S.role !== "All teams" ? S.role : ""); return t && t !== "No team yet" ? t : ""; };
  const who = (l, k) => { try { const L = V1.tpLinear(l, k); return L.assigned !== false ? L.who : ""; } catch (e) { return ""; } };
  const MT_ST = ["To do", "In progress", "In review"];
  const mtF = () => { const f = store.get("mtF") || {}; return { st: Array.isArray(f.st) && f.st.length ? f.st : [...MT_ST], when: f.when || "any", who: f.who || "any", sort: f.sort || "due", dir: f.dir === -1 ? -1 : 1, l: f.l || "any", tm: f.tm || "any", g: f.g || "none" }; };
  S.mtQ ??= "";
  const prev = SCREENS.mine;
  SCREENS.mine = (r) => {
    if (S.mtLook !== "new" || (typeof isV1 === "function" && !isV1())) return prev(r);
    const all = LAUNCHES.filter((l) => !l.example).flatMap((l) => kitFor(l).filter((k) => !k.removed).map((k) => ({ ...k, l, as: who(l, k) })));
    // 14 Dec: three plain tabs. My tasks is only what you're put on, and shows once you're on something. My team's tasks is your
    // whole team's. All tasks is every team's, always: it used to open on your own team, so a team with nothing in the
    // plan saw an empty page while other teams' work was late. Its Team heading still narrows it to one team.
    const mt = realTeam(), tf = "all";
    const team = tf === "all" ? "" : tf;
    // To review: work sent on launches you run (11 Dec).
    const runs = LAUNCHES.some((l) => !l.example && V1.mineLaunch && V1.mineLaunch(l));
    const pick = { mine: all.filter((k) => k.as === me()), team: mt ? all.filter((k) => k.owner === mt) : [], review: all.filter((k) => V1.mineLaunch && V1.mineLaunch(k.l) && V1.tpStep(k) === 2), all: team ? all.filter((k) => k.owner === team) : all };
    const has = (v) => pick[v].some((k) => k.status !== "approved");
    const want = ["mine", "team", "review", "all"].includes(r && r.sub) ? r.sub : S.mtScope, onAny = true; // 18 Dec: My tasks is always a tab, empty or not
    const scopeNow = (want === "mine" && onAny) || want === "team" || want === "all" || (want === "review" && runs) ? want : has("mine") ? "mine" : has("team") ? "team" : runs && has("review") ? "review" : "all";
    const items = pick[scopeNow], soon = addDays(TODAY, 7), open = items.filter((k) => k.status !== "approved");
    // 12 Dec: no group rows. Each heading sorts or filters its own column (Status, Ready by, Team, On it), and the
    // counts at the right are quick filters for Late, This week and Done. Done is hidden until you ask for it.
    const F = mtF(), WS = ["To do", "In progress", "In review", "Done"];
    const stOf = (k) => { const w = V1.taskState ? V1.taskState(k.l, k) : k.status === "approved" ? "Done" : "To do"; return w === "Changes asked" ? "In progress" : WS.includes(w) ? w : "To do"; };
    // The kind of touchpoint, under its name: where it goes out, or Internal.
    const typeOf = (k) => (V1.trackOf ? V1.trackOf(k) : k.track) === "int" ? "Internal" : ((V1.WHERE[V1.cat(k).where] || {}).name || "Touchpoint");
    const whenOf = (k) => (k.status === "approved" ? "done" : k.late ? "late" : !k.due ? "none" : k.due <= soon ? "week" : "later");
    const outOf = (k) => (V1.outDate ? V1.outDate(k.l, k) : null);
    const whoOk = (k) => F.who === "any" || (F.who === "you" ? k.as === me() : F.who === "none" ? !k.as : k.as === F.who);
    const lOk = (k) => F.l === "any" || k.l.id === F.l; // 17 Dec: one launch at a time, from the Touchpoint heading
    const q = S.mtQ.trim().toLowerCase(), qOk = (k) => !q || [k.name, k.l.name, k.owner, k.as || "", typeOf(k)].some((x) => x.toLowerCase().includes(q));
    const tmOk = (k) => F.tm === "any" || k.owner === F.tm;
    const list = items.filter((k) => F.st.includes(stOf(k)) && (F.when === "any" || whenOf(k) === F.when) && whoOk(k) && lOk(k) && tmOk(k) && qOk(k));
    const key = { due: (k) => (k.due ? +k.due : 9e15), out: (k) => { const o = outOf(k); return o ? +o : 9e15; }, name: (k) => k.name.toLowerCase() }[F.sort] || ((k) => +k.due || 9e15);
    list.sort((a, b) => { const x = key(a), y = key(b); return (x < y ? -1 : x > y ? 1 : 0) * F.dir || ((+a.due || 9e15) - (+b.due || 9e15)); });
    const groups = list.length || items.length ? [1] : [];
    const scope = (v, label, n) => `<button data-act="mtScope" data-v="${v}" aria-pressed="${scopeNow === v}">${label}<span class="mt-n tnum">${n}</span></button>`;
    const teams = (V1.ROLES || []).filter((x) => x !== "All teams");
    const sum = [["late", "Overdue", open.filter((k) => k.late).length, "bad", F.when === "late"], ["week", "Due this week", open.filter((k) => !k.late && k.due && k.due <= soon).length, "", F.when === "week"], ["done", "Completed", items.length - open.length, "", F.st.includes("Done")]];
    const dirty = F.when !== "any" || F.l !== "any" || F.who !== "any" || F.tm !== "any" || !!q || F.st.join() !== MT_ST.join() || F.sort !== "due" || F.dir !== 1 || (scopeNow === "all" && tf !== "all");
    const row = (k) => { const out = V1.outDate ? V1.outDate(k.l, k) : null, dd = k.due ? daysFrom(TODAY, k.due) : null;
      return `<div class="lx-r mt-r" role="row" data-go="#/l/${k.l.id}/plan/${k.id}">
      <div role="cell" class="lx-c lx-name"><a href="#/l/${k.l.id}/plan/${k.id}">${V1.tpTile(k)}<span class="lx-tx"><b class="ellipsis">${esc(k.name)}</b><span class="ellipsis">${esc(typeOf(k))}</span></span></a></div>
      <div role="cell" class="lx-c mt-lc"><span class="mt-le" aria-hidden="true">${k.l.icon}</span><span class="ellipsis">${esc(k.l.name)}</span></div>
      <div role="cell" class="lx-c"><span class="ellipsis">${esc(k.owner)}</span></div>
      <div role="cell" class="lx-c"><span class="ellipsis ${k.as === me() ? "mt-you" : k.as ? "" : "mt-q0"}">${k.as ? (k.as === me() ? "You" : esc(k.as)) : "Unassigned"}</span></div>
      <div role="cell" class="lx-c"><span class="lx-tx"><b class="tnum ${k.late ? "late-ink" : ""}">${k.due ? fmtDay(k.due) : "No date"}</b><span>${k.status === "approved" ? "Completed" : k.late ? `${plural(daysFrom(k.due, TODAY), "day")} overdue` : k.due ? (dd === 0 ? "Today" : dd > 0 ? `in ${plural(dd, "day")}` : "") : V1.dueWords(k)}</span></span></div>
      <div role="cell" class="lx-c"><span class="tnum">${out && k.track !== "int" ? fmtDay(out) : `<span class="mt-q0">—</span>`}</span></div>
      <div role="cell" class="lx-c">${V1.itemSt(k)}</div>
      <div role="cell" class="lx-c mt-go">${scopeNow === "review" ? `<a class="btn sm" href="#/l/${k.l.id}/plan/${k.id}">Review</a>` : icon("chevR", 16)}</div></div>`; };
    // Grouped: a quiet row names each group and how many are in it, in the order the table is sorted.
    const GBY = { launch: (k) => `${k.l.icon} ${k.l.name}`, team: (k) => k.owner, who: (k) => (k.as ? (k.as === me() ? "You" : k.as) : "Unassigned"), status: (k) => stOf(k) };
    const grouped = () => { const gs = new Map(); list.forEach((k) => { const g = GBY[F.g](k); if (!gs.has(g)) gs.set(g, []); gs.get(g).push(k); });
      const order = F.g === "status" ? [...gs.keys()].sort((a, b) => WS.indexOf(a) - WS.indexOf(b)) : [...gs.keys()];
      return order.map((g) => `<div class="lx-r mt-gh" role="row"><div role="cell" class="mt-ghc"><b>${esc(g)}</b><span class="tnum">${gs.get(g).length}</span></div></div>${gs.get(g).map(row).join("")}`).join(""); };
    const body = list.length ? (GBY[F.g] ? grouped() : list.map(row).join("")) : `<div class="mt-none" role="row"><span>Nothing matches these filters.</span><button class="btn sm ghost" data-act="mtClear">Clear filters</button></div>`;
    // A heading's menu: a list of choices with a tick on the chosen ones.
    const hpop = (id, label, on, n, opts) => `<span class="mn mt-hf"><button class="mt-hb ${on ? "on" : ""}" data-act="v1Menu" data-m="mth:${id}" aria-expanded="${S.menu === `mth:${id}`}" aria-haspopup="menu">${label}${n ? `<span class="mt-hn tnum">${n}</span>` : ""}${icon("chevD", 12)}</button>${S.menu === `mth:${id}` ? `<div class="mn-pop mt-hpop" role="menu">${opts.map((o) => o.sep ? `<div class="mt-hsep t-caption">${o.sep}</div>` : `<button role="menuitemcheckbox" aria-checked="${!!o.on}" data-act="mtF" data-k="${o.k}" data-v="${esc(o.v)}"><span class="mt-hk">${o.on ? icon("check", 14) : ""}</span>${esc(o.label)}${o.n != null ? `<span class="mt-hc tnum">${o.n}</span>` : ""}</button>`).join("")}</div>` : ""}</span>`;
    const sortB = (id, label) => `<button class="mt-hb ${F.sort === id ? "on" : ""}" data-act="mtSort" data-v="${id}" aria-label="Sort by ${label}">${label}${F.sort === id ? icon(F.dir === 1 ? "arrowUp" : "arrowDown", 12) : `<span class="mt-hs">${icon("sortV", 12)}</span>`}</button>`;
    const cnt = (f) => items.filter(f).length;
    // The Touchpoint heading sorts by name and narrows the table to one launch; its label names the launch picked.
    const lsIn = LAUNCHES.filter((l) => items.some((k) => k.l.id === l.id)), lPick = lsIn.find((l) => l.id === F.l);
    const tpH = hpop("l", lPick ? `<span class="mt-hl1">${lPick.icon} ${esc(lPick.name)}</span>` : "Launch", !!lPick, 0, [
      { k: "l", v: "any", label: "All launches", on: !lPick }, ...lsIn.map((l) => ({ k: "l", v: l.id, label: `${l.icon} ${l.name}`, on: F.l === l.id, n: cnt((k) => k.l.id === l.id && k.status !== "approved") || null }))]); // no count once a launch is all done
    const stH = hpop("st", "Status", F.st.join() !== MT_ST.join(), F.st.join() !== MT_ST.join() ? F.st.length : 0, WS.map((w) => ({ k: "st", v: w, label: w, on: F.st.includes(w), n: cnt((k) => stOf(k) === w) })));
    const tkH = hpop("tk", "Task", F.sort === "name", 0, [{ sep: "Sort" }, { k: "sort", v: "name:1", label: "A to Z", on: F.sort === "name" && F.dir === 1 }, { k: "sort", v: "name:-1", label: "Z to A", on: F.sort === "name" && F.dir === -1 }]);
    const dueH = hpop("due", "Due date", F.sort === "due" && F.dir === -1 || F.when !== "any", 0, [{ sep: "Sort" }, { k: "sort", v: "due:1", label: "Soonest first", on: F.sort === "due" && F.dir === 1 }, { k: "sort", v: "due:-1", label: "Latest first", on: F.sort === "due" && F.dir === -1 }, { sep: "Show" },
      ...[["any", "Any time"], ["late", "Overdue"], ["week", "Due this week"], ["later", "Later"], ["none", "No date yet"]].map(([v, label]) => ({ k: "when", v, label, on: F.when === v, n: v === "any" ? null : cnt((k) => whenOf(k) === v) }))]);
    const tmIn = teams.filter((t) => items.some((k) => k.owner === t));
    const teamO = [{ k: "tm", v: "any", label: "All teams", on: F.tm === "any" }, ...tmIn.map((t) => ({ k: "tm", v: t, label: t, on: F.tm === t, n: cnt((k) => k.owner === t && k.status !== "approved") || null }))];
    const teamH = hpop("team", "Team", F.tm !== "any", 0, teamO);
    const names = [...new Set(items.map((k) => k.as).filter((n) => n && n !== me()))].sort();
    const whoO = [{ k: "who", v: "any", label: "Anyone", on: F.who === "any" }, { k: "who", v: "you", label: "You", on: F.who === "you", n: cnt((k) => k.as === me()) }, { k: "who", v: "none", label: "Unassigned", on: F.who === "none", n: cnt((k) => !k.as) }, ...(names.length ? [{ sep: "People" }] : []), ...names.map((n) => ({ k: "who", v: n, label: n, on: F.who === n, n: cnt((k) => k.as === n) }))];
    const whoH = hpop("who", "Assignee", F.who !== "any", 0, whoO);
    // Search, then one Filter menu (launch, team, assignee, status) and Group by. The column heads filter too.
    const nF = (F.l !== "any") + (F.tm !== "any") + (F.who !== "any") + (F.st.join() !== MT_ST.join());
    const lO = [{ k: "l", v: "any", label: "All launches", on: !lPick }, ...lsIn.map((l) => ({ k: "l", v: l.id, label: `${l.icon} ${l.name}`, on: F.l === l.id }))];
    const stO = WS.map((w) => ({ k: "st", v: w, label: w, on: F.st.includes(w), n: cnt((k) => stOf(k) === w) }));
    const toolbar = () => `<label class="mt-search">${icon("search", 16)}<input class="input" data-in="mtQ" value="${esc(S.mtQ)}" placeholder="Search tasks, launches, people" aria-label="Search tasks"></label>
      ${hpop("flt", `${icon("filter", 14)}Filter`, nF > 0, nF, [{ sep: "Launch" }, ...lO, { sep: "Team" }, ...teamO, { sep: "Assignee" }, ...whoO, { sep: "Status" }, ...stO]).replace("mt-hf", "mt-hf mt-tb")}
      ${hpop("grp", `${icon("rows", 14)}${F.g === "none" ? "Group" : `Group: ${({ launch: "Launch", team: "Team", who: "Assignee", status: "Status" })[F.g]}`}`, F.g !== "none", 0, [["none", "No grouping"], ["launch", "Launch"], ["team", "Team"], ["who", "Assignee"], ["status", "Status"]].map(([v, label]) => ({ k: "g", v, label, on: F.g === v }))).replace("mt-hf", "mt-hf mt-tb")}
      <span class="grow"></span><span class="mt-shown tnum">${list.length === items.length ? plural(items.length, "task") : `${list.length} of ${items.length}`}</span>`;
    const empty = scopeNow === "mine"
      ? V1.blank({ ic: "check", title: "Nothing assigned to you", text: "When you're assigned a task on a launch, it shows here.", action: `<button class="btn" data-act="mtScope" data-v="all">See all tasks</button>` })
      : scopeNow === "review"
      ? V1.blank({ ic: "check", title: "Nothing to review", text: "When someone sends work on a launch you run, it shows here." })
      : scopeNow === "team" && !mt
      ? `<div class="mt-ask"><span class="t-title">Which team are you on?</span><span class="t-body-sm">My team's tasks shows everything your team makes, across launches.</span><div class="mt-ask-o">${teams.map((t) => `<button class="btn sm" data-act="v1RolePick" data-role="${esc(t)}">${esc(t)}</button>`).join("")}</div></div>`
      : scopeNow === "team"
      ? V1.blank({ ic: "check", title: `No tasks for ${mt} yet`, text: `No launch has a task for ${mt}. Tasks assigned to you show in My tasks.`, action: all.length ? `<button class="btn" data-act="mtTeamAll">See all tasks</button>` : "" })
      : scopeNow === "all" && team && all.length
      ? V1.blank({ ic: "check", title: `No tasks for ${team} yet`, text: "Every other team's tasks are one click away.", action: `<button class="btn" data-act="mtTeamAll">See all teams</button>` })
      : V1.blank({ ic: "inbox", title: "Nothing here", text: "When a launch is planned, each team's touchpoints land here." });
    const meta = (scopeNow === "review" ? "Work sent for review on the launches you run" : scopeNow === "mine" ? "Tasks assigned to you" : scopeNow === "team" ? (mt ? `Every ${esc(mt)} task, across launches` : "Your team's tasks, once you say which team you're on") : "Every team's tasks, across launches");
    return `<div class="page v1p lp-page mt-page">
      <div class="lx-top mt-top">${V1.head({ title: "Tasks", meta })}
        <div class="mt-bar"><div class="seg" role="group" aria-label="Whose">${onAny ? scope("mine", "My tasks", pick.mine.filter((k) => k.status !== "approved").length) : ""}${scope("team", "My team", pick.team.filter((k) => k.status !== "approved").length)}${runs ? scope("review", "To review", pick.review.length) : ""}${scope("all", "All tasks", pick.all.filter((k) => k.status !== "approved").length)}</div>${dirty ? `<button class="btn sm ghost" data-act="mtClear">${icon("x", 14)}Clear filters</button>` : ""}
        <span class="grow"></span><span class="mt-sum" role="group" aria-label="Quick filters">${sum.map(([v, t, n, c, on]) => `<button class="mt-q ${c && n ? "late-ink" : ""}" data-act="mtQuick" data-v="${v}" aria-pressed="${on}" title="${on ? "Show all" : `Show only ${t.toLowerCase()}`}">${t} <b class="tnum">${n}</b></button>`).join("")}</span></div>
        <div class="mt-tools">${toolbar()}</div></div>
      <section class="card lx-card">${groups.length ? `<div class="lx-sc hscroll"><div class="lx mt ${scopeNow === "review" ? "rv" : ""}" role="table" aria-label="Tasks">
        <div class="lx-r lx-h" role="row"><div role="columnheader" class="lx-name">${tkH}</div><div role="columnheader">${tpH}</div><div role="columnheader">${teamH}</div><div role="columnheader">${whoH}</div><div role="columnheader">${dueH}</div><div role="columnheader">${sortB("out", "Go-live date")}</div><div role="columnheader">${stH}</div><div role="columnheader" class="mt-go" aria-label="Open"></div></div>
        <div role="rowgroup">${body}</div></div></div>` : empty}</section>
    </div>`;
  };
  ACT.mtScope = (el) => { S.mtScope = el.dataset.v; store.set("mtScope", S.mtScope); go(`#/mine/${S.mtScope}`); return false; };
  IN.mtTeam = (el) => { store.set("mtTeam", el.value); return true; };
  ACT.mtTeamAll = () => { store.set("mtTeam", "all"); ACT.mtScope({ dataset: { v: "all" } }); return false; };
  ACT.mtDone = () => { S.mtDone = !S.mtDone; };
  ACT.mtF = (el) => {
    const F = mtF(), k = el.dataset.k, v = el.dataset.v;
    if (k === "st") { F.st = F.st.includes(v) ? F.st.filter((x) => x !== v) : [...F.st, v]; if (!F.st.length) F.st = [v]; S.menu = "mth:st"; } // several at once: the menu stays open
    else if (k === "sort") { const [a, d] = v.split(":"); F.sort = a; F.dir = +d; }
    else if (k === "team") { store.set("mtTeam", v); return; }
    else F[k] = v;
    store.set("mtF", F);
  };
  ACT.mtSort = (el) => { const F = mtF(), v = el.dataset.v; F.dir = F.sort === v ? -F.dir : 1; F.sort = v; store.set("mtF", F); };
  ACT.mtQuick = (el) => { const F = mtF(), v = el.dataset.v;
    if (v === "done") F.st = F.st.includes("Done") ? F.st.filter((x) => x !== "Done") : [...F.st, "Done"]; else F.when = F.when === v ? "any" : v;
    store.set("mtF", F); };
  ACT.mtClear = () => { store.set("mtF", null); store.set("mtTeam", "all"); S.mtQ = ""; };
  IN.mtQ = (el) => { S.mtQ = el.value; return true; };
  AFTER.push(() => { const r = parseRoute(); if (r.name !== "mine" || !S.mtQfocus) return; const i = document.querySelector("[data-in=mtQ]"); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } });
  document.addEventListener("focusin", (e) => { if (e.target && e.target.dataset && e.target.dataset.in === "mtQ") S.mtQfocus = true; });
  document.addEventListener("focusout", (e) => { if (e.target && e.target.dataset && e.target.dataset.in === "mtQ") setTimeout(() => { const a = document.activeElement; if (!a || a.dataset.in !== "mtQ") S.mtQfocus = false; }, 0); });
  // A heading's menu opens under its heading, above the table's scroll, so a short table never clips it.
  AFTER.push(() => { const p = document.querySelector(".mt-hpop"); if (!p) return; const b = p.previousElementSibling.getBoundingClientRect(), w = p.offsetWidth;
    p.style.left = `${Math.max(8, Math.min(b.left, innerWidth - w - 8))}px`; p.style.top = `${b.bottom + 6}px`; });
  // The column heads sit right under the title and switches, whatever their height.
  AFTER.push(() => { const t = document.querySelector(".mt-top"); if (t) t.closest(".page").style.setProperty("--lx-top", `${t.offsetHeight}px`); });
})();

/* ── The touchpoint panel, neat (10 Dec, second pass) ──
   Built on the Linear panel people liked: the four-step track and the four fact cells stay. What changed is how much
   there is to read. The header is the name, its status and its team, with Linear and the rarer moves (reopen, skip,
   remove) in one ⋯ menu. The status card's last row is the one place a suggestion or decision appears (missed, done
   in Linear, ready for review): a short line and its buttons, in the same slot in every state, so nothing pushes the
   page. The work shows its latest file; older ones, adding a link, comments and activity wait behind one click.
   ⌘K › A launch › Touchpoint panel: Focused and Linear bring back the two before. */
(() => {
  if (!V1.tpLinear) return;
  if (!store.get("tpLook") || store.get("tpLook") === "focus") S.tpLook = "neat";
  S.tpFold ||= {};
  const STEPS = ["Not started", "In progress", "In review", "Approved"];
  const power = () => S.myRole === "owner" || S.myRole === "collab";
  const worker = () => S.myRole === "team" || power();
  const ago = (n) => (typeof n !== "number" ? n : n <= 0 ? "today" : n === 1 ? "yesterday" : `${n} days ago`);
  const ini = (n) => esc(n.split(" ").map((x) => x[0]).join("").slice(0, 2));
  const prev = V1.itemPanel;
  V1.itemPanel = (l, k) => {
    if (S.tpLook !== "neat" || (typeof isV1 === "function" && !isV1())) return prev(l, k);
    const cat = V1.cat(k), w = V1.WHERE[cat.where], L = V1.tpLinear(l, k), key = L.key, si = V1.tpStep(k), out = V1.outDate(l, k);
    const missed = V1.isMissed ? V1.isMissed(l, k) : false, late = k.late && k.status !== "approved", gone = S.tpRemoved[key], ask = S.tpAsk && S.tpAsk.key === key ? S.tpAsk : null;
    const due = k.due ? fmtDay(k.due) : V1.dueWords(k), lateBy = k.due ? daysFrom(k.due, TODAY) : 0, first = L.who.split(" ")[0], sb0 = V1.startBy ? V1.startBy(k) : null, mine = !!(V1.onIt && V1.onIt(L.key));
    const D = `data-key="${key}" data-name="${esc(k.name)}" data-lin="${esc(k.linear)}"`;
    const btn = (label, act, cls = "", extra = "") => `<button class="btn sm ${cls}" data-act="${act}" ${D} ${extra}>${label}</button>`;
    const fold = (f) => !!(S.tpFold[key] && S.tpFold[key][f]);

    /* The status card's last row: what's true now, and the one decision if there is one */
    let ic = "", tone = "", line, fact, acts = "";
    if (gone) { ic = "x"; line = "Removed from the plan"; fact = `“${esc(gone.why)}”`; acts = power() ? btn("Restore", "lh4Restore") : ""; }
    else if (missed) { ic = "alert"; tone = "bad"; line = `Missed ${fmtDay(out)}`; fact = "It wasn't ready in time";
      acts = power() && S.wkMove !== key ? `<button class="btn sm primary" data-act="v1MissMove" data-key="${key}">Move to a new day</button>${btn("Send late", "v1MissLate")}` : power() ? "" : `<span class="tn-wait">${esc(L.owner)} decides</span>`; }
    else if (L.doneInLinear) { ic = "check"; tone = "go"; line = "Marked Done in Linear"; fact = `by ${esc(L.who)}`; acts = power() ? `${btn("Approve", "lh4Approve", "primary")}${btn("Ask for changes", "lh4Ask", "", 'data-kind="changes"')}` : ""; }
    else if (si === 2) { ic = "eye"; tone = "go"; line = "Ready for review";
      // 10 Dec: nothing is approved without the work to look at. No link: the owner can only send it back.
      fact = L.att.length ? `${mine ? "You" : esc(first)} shared ${esc(L.att[0].title)}` : "No work is attached, so it can't be approved";
      // Only someone who can approve sees the buttons; the person who sent it sees who has it.
      acts = power() && (!V1.role || V1.role() === "admin" || V1.mineLaunch(l)) ? `${L.att.length ? btn("Approve", "lh4Approve", "primary") : ""}${btn("Ask for changes", "lh4Ask", L.att.length ? "" : "primary", 'data-kind="changes"')}` : `<span class="tn-wait">With ${esc(L.owner)}</span>`; }
    else if (si === 1) { line = mine ? "You're on it" : `${esc(L.who)} is on it`;
      // 10 Dec: one next step at a time. No link yet: add the work. A link: send it for review.
      const step = L.att.length ? "Send it for review when it's ready" : "Add a link to the work (Figma, a doc), then send it for review";
      fact = late ? `<span class="late-ink">${plural(lateBy, "day")} late</span> · ${step.charAt(0).toLowerCase() + step.slice(1)}` : step;
      // 10 Dec: the person doing it sends it for review here; the owner hears in Slack and gets Approve / Ask for changes.
      if (worker()) acts = L.att.length ? `<button class="btn sm primary" data-act="v1SendReview" ${D}>Send for review</button>`
        : fold("add") ? "" : `<button class="btn sm primary" data-act="tfFold" data-key="${key}" data-f="add">Add the work</button>`; }
    else if (si === 0) { line = "Not started"; fact = late ? `<span class="late-ink">${plural(lateBy, "day")} late</span> · ${esc(first)} hasn't started` : (L.assigned === false ? (power() ? "No one is on it yet. Pick someone under On it" : "No one is on it yet") : (mine ? `Start by ${sb0 ? fmtDay(sb0) : due}` : `${esc(L.who)} starts it by ${sb0 ? fmtDay(sb0) : due}`));
      if (worker()) acts = `<button class="btn sm primary" data-act="tpStart" ${D}>Start</button>`; }
    else { ic = "check"; tone = "ok"; line = "Approved"; fact = out && daysFrom(TODAY, out) < 0 ? `Went out ${fmtDay(out)}` : `Goes out ${out ? fmtDay(out) : "on its day"}`; }
    // Late: the owner can nudge the person on it, in Slack, in one click.
    // 12 Dec: no Nudge. It only showed a toast; nothing reached anyone, so it promised what Spotlight can't do yet.
    const form = ask ? `<div class="tn-form"><input class="input" data-in="lh4Why" value="${esc(ask.why || "")}" placeholder="${ask.kind === "remove" ? "Why skip it? It goes to the launch's Slack channel" : `Why? ${esc(first)} gets it in Slack`}" aria-label="Why"><button class="btn sm primary" data-act="lh4Do" ${D}>${ask.kind === "remove" ? "Skip it" : ask.kind === "changes" ? "Send back" : "Reopen"}</button>${btn("Cancel", "lh4Cancel", "ghost")}</div>`
      : missed && power() && S.wkMove === key ? `<div class="tn-form"><input class="input" type="date" min="${toISO(TODAY)}" value="${esc(S.wkMoveDay || toISO(addDays(TODAY, 2)))}" data-in="v1MissDay" aria-label="New day it reaches people"><button class="btn sm primary" data-act="v1MissMoveDo" data-key="${key}">Move it</button><button class="btn sm ghost" data-act="tfMoveCancel">Cancel</button></div>` : "";
    const steps = `<ol class="tp-steps" aria-label="Where it's at: ${STEPS[si]}">${STEPS.map((s, i) => `<li class="${gone ? "" : i < si || (i === 3 && si === 3) ? "done" : i === si ? "now" : ""}"><i>${!gone && (i < si || (i === 3 && si === 3)) ? icon("check", 12) : ""}</i><span>${s}</span></li>`).join("")}</ol>`;
    const card = `<section class="tp-card tp-now tn">${steps}
      <div class="tn-row ${tone}">${ic ? `<span class="tn-ic">${icon(ic, 16)}</span>` : ""}<span class="grow tn-tx"><b>${line}</b><span>${fact}</span></span>${form ? "" : acts ? `<span class="tn-acts">${acts}</span>` : ""}</div>${form}</section>`;

    /* The four facts, as before */
    const sb = !late && !si && k.status !== "approved" && V1.startBy ? V1.startBy(k) : null, behind = sb && daysFrom(sb, TODAY) > 0;
    const cell = (label, val, sub = "", cls = "") => `<div class="lo-c"><span class="lo-cl">${label}</span><b class="${cls}">${val}</b>${sub ? `<span class="lo-cs ${cls}">${sub}</span>` : ""}</div>`;
    const facts = `<div class="lo-cells tp-cells">${cell("Due date", due, k.status === "approved" ? "Approved" : late ? `${plural(lateBy, "day")} late` : behind ? `Start was ${fmtDay(sb)}` : sb ? `Start by ${fmtDay(sb)}` : "", late || behind ? "late-ink" : "")}${cell("Go-live date", out ? fmtDay(out) : esc(V1.outLabel(l, k)), esc(w.name), missed ? "late-ink" : "")}${cell("Team", esc(L.team))}${cell("Assignee", power() && !gone ? V1.whoPick(key, L.who, L.team) : esc(L.who))}</div>`;

    /* The work: the latest file; the rest behind a click */
    const att = (a) => `<a class="tf-att" href="#" data-act="lh4Open" data-src="${esc(a.src)}"><span class="tf-ai">${icon(a.kind === "figma" ? "image" : "link", 14)}</span><span class="grow"><b class="ellipsis">${esc(a.title)}</b><span>${esc(a.src)} · ${ago(a.d)}</span></span>${icon("arrowR", 14)}</a>`;
    const adding = fold("add");
    const work = `<section class="tn-sec"><div class="tn-sh"><b>The work</b>${L.att.length > 1 ? `<button class="tn-lk" data-act="tfFold" data-key="${key}" data-f="work">${fold("work") ? "Latest only" : `All ${L.att.length}`}</button>` : ""}<span class="grow"></span>${worker() && !gone ? `<button class="tn-lk" data-act="tfFold" data-key="${key}" data-f="add">${icon("plus", 12)}Add link</button>` : ""}</div>
      ${adding ? `<div class="tf-add"><input class="input" data-in="lh4Url" value="${esc(S.lh4Url && S.lh4Url.key === key ? S.lh4Url.v : "")}" placeholder="Paste a link: a Figma file, a doc, a draft" aria-label="Link to the work"><button class="btn sm" data-act="lh4Link" data-key="${key}">Add</button></div>` : ""}
      ${L.att.length ? (fold("work") ? L.att : L.att.slice(0, 1)).map(att).join("") : `<p class="tf-none">Nothing yet</p>`}</section>`;

    /* Comments and activity: one line each until opened */
    const sec = (f, title, n, side, body) => `<section class="tf-sec ${fold(f) ? "open" : ""}"><button class="tf-sh" data-act="tfFold" data-key="${key}" data-f="${f}" aria-expanded="${fold(f)}"><b>${title}</b><span class="tf-n">${n}</span><span class="grow"></span>${side}${icon("chevD", 14)}</button>${fold(f) ? `<div class="tf-body">${body}</div>` : ""}</section>`;
    const people = [...new Set(L.notes.map((n) => n.by))].slice(0, 3);
    const notes = sec("notes", "Comments", L.notes.length || "None", "",
      `${L.notes.map((n) => `<div class="tf-c"><span class="ap-av sm">${ini(n.by)}</span><div class="grow"><div class="tf-ch"><b>${esc(n.by)}</b><span>${ago(n.d)}</span></div><p>${esc(n.t)}</p></div></div>`).join("")}
       ${S.myRole !== "viewer" ? `<div class="tf-add"><input class="input" data-in="lh4Note" value="${esc(S.lh4Note && S.lh4Note.key === key ? S.lh4Note.v : "")}" placeholder="Comment; the people on it hear in Slack" aria-label="Comment"><button class="btn sm" data-act="lh4Comment" data-key="${key}">Post</button></div>` : ""}`);
    const log = sec("log", "Activity", L.log.length, "", `<ol class="tf-log">${[...L.log].reverse().map((x) => `<li><span class="grow">${esc(x.t)}</span><span class="faint">${ago(x.d)}</span></li>`).join("")}</ol>`);

    /* The rarer moves, in one menu */
    const more = V1.menu(`tp:${key}`, [
      ...(power() && !gone ? [
        ...(si === 3 && !missed ? [{ label: "Reopen", act: "lh4Ask", data: { key, kind: "reopen", name: k.name, lin: k.linear } }] : []),
        { label: missed ? "Skip it (remove from plan)" : "Remove from plan", act: "lh4Ask", data: { key, kind: "remove", name: k.name, lin: k.linear } }] : []),
    ], `More for ${k.name}`);
    return `<a class="pp-scrim" href="#/l/${l.id}/plan" aria-label="Close"></a>
      <aside class="drawer pp tp tp3 lh4 tn-p ${gone ? "gone" : ""}" role="dialog" aria-label="${esc(k.name)}">
        <div class="pp-head tp-head"><span class="tile">${icon(w.icon, 18)}</span><div class="grow"><b>${esc(k.name)}</b><div class="tp-sub">${gone ? V1.st("Removed", "quiet") : V1.itemSt(k)}<span class="faint">${esc(L.team === w.name ? L.team : `${L.team} · ${w.name}`)}</span></div></div>
          <span class="tn-hr">${more}<a class="btn sm" href="#/l/${l.id}/plan">Close</a></span></div>
        <div class="pp-body tp-body tn-body" data-scroll="pp">${card}${facts}${work}${notes}${log}</div>
      </aside>`;
  };
})();

/* ── A launch's whole top stays (10 Dec) ──
   Back link, title, tabs and the List / Calendar bar all stay pinned; only the plan scrolls under them. */
(() => {
  AFTER.push(() => { const h = document.querySelector(".page > .vh.lh2"); if (h) h.parentElement.style.setProperty("--lp-head", `${h.offsetHeight}px`); });
})();

/* ── A panel slides in once (10 Dec) ──
   Every click inside a side panel redraws the page, and the panel used to slide in again each time, which read as a
   glitch. Now it slides in when it opens; a redraw of the same panel keeps it still. A fold that was just opened
   eases down to its height instead of popping in. */
(() => {
  let shown = "";
  AFTER.push(() => {
    const d = document.querySelector(".drawer.pp"), at = location.hash;
    if (d && shown === at) { d.classList.add("still"); document.querySelector(".pp-scrim")?.classList.add("still"); }
    shown = d ? at : "";
    const j = S.tfJust; S.tfJust = null;
    if (j) { const b = document.querySelector(`.tf-sh[data-f="${j}"][aria-expanded="true"] + .tf-body`); if (b && b.animate && !matchMedia("(prefers-reduced-motion: reduce)").matches) { const h = b.scrollHeight; b.style.overflow = "hidden"; b.animate([{ height: "0px", opacity: 0 }, { height: `${h}px`, opacity: 1 }], { duration: 200, easing: "cubic-bezier(.2,.8,.2,1)" }).onfinish = () => { b.style.overflow = ""; }; } }
  });
  const fold0 = ACT.tfFold;
  ACT.tfFold = (el) => { S.tfJust = el.dataset.f; return fold0(el); };
})();

/* ── A launch's Overview fits the screen (10 Dec) ──
   Decisions and Which touchpoint worked sit side by side and share the height left under the facts, so the page never
   scrolls; a long list scrolls inside its own card. Each card has an empty state, so the two always line up. */
(() => {
  const fit = () => {
    const two = document.querySelector(".lh2-two"); if (!two) return;
    if (innerWidth < 768) { two.style.height = ""; return; }
    const top = two.getBoundingClientRect().top + (document.querySelector(".main")?.scrollTop || 0) - (document.querySelector(".main")?.getBoundingClientRect().top || 0);
    const main = document.querySelector(".main"), h = (main ? main.clientHeight : innerHeight) - top - 16;
    two.style.height = `${Math.max(320, h)}px`;
  };
  AFTER.push(fit); addEventListener("resize", fit);
})();

/* ── Results as a table (10 Dec) ──
   The page compares launches, so it's a table like Launches and Tasks: one column per measure, the same three for every
   launch (Knows what it does, Tried it in 7 days, Reached its success, Came back in 14 days), each with its target written out. Below target comes
   first. A row opens the launch's Results tab; an open decision shows beside its name. The questions sit behind the i
   by the title, so the page fits. ⌘K › Results › Look: Cards brings back the cards. */
(() => {
  S.resLook = store.get("resLook") === "cards" ? "cards" : "table";
  S.resF = S.resF || "all"; S.resSize = S.resSize || "";
  const BEST = { "past-teams": "Launch email", "past-mobile": "App store listing" };
  // Black Friday went out two weeks ago: example numbers, kept with the others so its Results tab reads the same.
  if (!EMPTY && typeof RESULTS !== "undefined" && !RESULTS["black-friday"]) { const bf = LAUNCHES.find((l) => l.id === "black-friday"), d0 = bf && launchDate(bf); if (d0 && daysFrom(d0, TODAY) >= 0) RESULTS["black-friday"] = { day: daysFrom(d0, TODAY) + 1, metrics: [{ name: "Know what it does", scope: 1, value: 64, target: 60, at: "7 days" }, { name: "Tried it in 24 hours", scope: 2, value: 21, target: 15, at: "24 hours" }, { name: "Tried it in 7 days", scope: 2, value: 43, target: 40, at: "7 days" }, { name: "Reached its success in 14 days", scope: 2, value: 27, target: 25, at: "14 days" }, { name: "Came back in 14 days", scope: 2, value: 51, target: 50, at: "14 days" }] }; } // example launches have no plan to rank
  const COLS = [["Knows what it does", /^Know/], ["Tried it in 7 days", /^Tried it in 7/], ["Reached its success", /^Reached its success/], ["Came back in 14 days", /^Came back/]]; // the playbook's measures (About Spotlight, Success criteria)
  const prev = SCREENS.results;
  SCREENS.results = (r) => {
    if (!isV1() || S.resLook === "cards") return prev(r);
    // 10 Dec: every row is a launch in Spotlight whose day has come, and opens that launch's Results tab. The two
    // made-up past launches are gone (they opened nothing). A launch with no numbers yet says why: collecting since
    // today, or waiting for someone to say it went out.
    const past = [], ls = (V1.resLaunched ? V1.resLaunched() : []).concat(LAUNCHES.filter((l) => !l.example && !RESULTS[l.id] && launchDate(l) && daysFrom(launchDate(l), TODAY) >= 0));
    let rows = [
      ...ls.filter((l) => !RESULTS[l.id]).map((l) => { const d0 = launchDate(l), day = daysFrom(d0, TODAY) + 1, out = V1.lhNumbers(l); return { l, ms: [["Know", 60, 7], ["Tried it in 7", 40, 7], ["Reached its success", 25, 14], ["Came back", 50, 14]].map(([name, target]) => ({ name, value: null, target })), day, href: `#/l/${l.id}/results`, size: l.kind === "festival" ? "Festival" : levelOf(l) ? levelName(levelOf(l)) : "", best: "", dec: 0, ...(EMPTY && !out && (l.rollout || (V1.lifeLaunched && V1.lifeLaunched(l))) ? { wait: "Not measured", nm: true } : { wait: out ? "" : day > 1 ? "Not confirmed" : "" }) }; }),
      ...ls.filter((l) => RESULTS[l.id]).map((l) => { const nb = V1.lhNumbers(l); return { l, ms: RESULTS[l.id].metrics, day: RESULTS[l.id].day, href: `#/l/${l.id}/results`, size: l.kind === "festival" ? "Festival" : levelOf(l) ? levelName(levelOf(l)) : "", best: nb && nb.tp[0] ? nb.tp[0].k.name : "", dec: V1.lhWiden(l) ? 1 : 0 }; }),
      ...past.map((p) => ({ l: p, ms: p.res.map(([name, value, target]) => ({ name, value, target })), day: p.day, size: p.level, best: BEST[p.id] || "", past: true, dec: 0 })),
    ].map((x) => ({ ...x, st: x.wait ? [x.wait, "none"] : V1.resStatus(x.ms) }));
    const all = rows, rank = { "Below target": 0, "On target": 1, Collecting: 2, "Not measured": 3, "Not confirmed": 4 };
    const count = (s) => all.filter((x) => x.st[0] === s).length;
    if (S.resF === "below") rows = rows.filter((x) => x.st[0] === "Below target");
    if (S.resF === "on") rows = rows.filter((x) => x.st[0] === "On target");
    if (S.resSize) rows = rows.filter((x) => x.size === S.resSize);
    rows.sort((a, b) => rank[a.st[0]] - rank[b.st[0]] || b.day - a.day);
    const sizes = [...new Set(all.map((x) => x.size).filter(Boolean))];
    const cell = (x, re, label) => {
      const m = x.ms.find((m) => re.test(m.name));
      if (x.wait) return `<div role="cell" class="lx-c rt-m"><span class="rt-na">${x.nm ? "Not measured yet" : "Starts once it's out"}</span></div>`;
      if (!m) return `<div role="cell" class="lx-c rt-m"><span class="rt-na">Not measured</span></div>`;
      if (m.value == null) return `<div role="cell" class="lx-c rt-m"><span class="lx-tx"><b class="faint">Collecting</b><span class="tnum">target ${m.target}% · day ${/14|success/i.test(label) ? 14 : 7}</span></span></div>`;
      const ok = m.value >= m.target;
      return `<div role="cell" class="lx-c rt-m"><span class="rt-v"><b class="tnum ${ok ? "" : "late-ink"}">${m.value}%</b>${V1.resBar(m.value, m.target)}</span><span class="rt-t tnum">target ${m.target}%</span></div>`;
    };
    const chipOf = ([s, tone]) => `<span class="otl-hc ${tone === "good" ? "on" : tone === "bad" ? "off" : "none"}">${s}</span>`;
    const row = (x) => `<div class="lx-r rt-r" role="row" ${x.href ? `data-go="${x.href}"` : ""}>
      <div role="cell" class="lx-c lx-name">${x.href ? `<a href="${x.href}">` : "<span class=\"rt-a\">"}<span class="tile">${x.l.icon}</span><span class="lx-tx"><b class="ellipsis">${esc(x.l.name)}</b><span class="ellipsis">Day ${x.day}${x.size ? ` · ${esc(x.size)}` : ""}${x.past ? " · example" : ""}</span></span>${x.href ? "</a>" : "</span>"}${x.dec ? `<a class="rt-dec" href="#/l/${x.l.id}">${plural(x.dec, "decision")}</a>` : ""}</div>
      ${COLS.map(([label, re]) => cell(x, re, label)).join("")}
      <div role="cell" class="lx-c"><span class="ellipsis">${x.best ? esc(x.best) : `<span class="rt-na">Not ranked yet</span>`}</span></div>
      <div role="cell" class="lx-c">${chipOf(x.st)}</div></div>`;
    const seg = (v, t, n) => `<button data-act="resF" data-v="${v}" aria-pressed="${S.resF === v}">${t}<span class="tnum">${n}</span></button>`;
    const faq = (V1.FAQ && V1.FAQ.results) || [];
    const decN = all.reduce((a, x) => a + x.dec, 0);
    const meta = `How each launch did against its targets${EMPTY ? "" : " · example numbers"} · MoEngage and PostHog`; // production shows real numbers only
    const head = V1.head({ title: "Results", meta }).replace(/<\/h1>/, `</h1><span class="rt-iw"><button class="btn sm ghost rt-i" data-act="resFaq" aria-expanded="${!!S.resFaq}" aria-label="About these numbers">${icon("info", 16)}<span class="tip">About these numbers</span></button>${S.resFaq ? `<div class="lh2-pop rt-pop" role="dialog" aria-label="About these numbers">${faq.map(([q, a]) => `<div class="rt-q"><b>${esc(q)}</b><span>${esc(a)}</span></div>`).join("")}</div>` : ""}</span>`);
    const empty = V1.blank ? V1.blank({ ic: "chart", title: all.length ? "No launch matches" : "No launch is live yet", text: all.length ? "Try All, or another size." : "A launch's results start on its launch day: who knows what it does, who tried it and who came back, against its targets." }) : "";
    return `<div class="page v1p lp-page rt-page">
      <div class="lx-top rt-top">${head}
        <div class="ap-tiles rt-tiles"><span><b class="tnum">${all.filter((x) => !x.wait || x.nm).length}</b>Launched</span><span><b class="tnum">${count("On target")}</b>On target</span><span><b class="tnum ${count("Below target") ? "late-ink" : ""}">${count("Below target")}</b>Below target</span><span><b class="tnum">${decN}</b>Decisions open</span></div>
        <div class="mt-bar"><div class="seg" role="group" aria-label="Which">${seg("all", "All", all.length)}${seg("below", "Below target", count("Below target"))}${seg("on", "On target", count("On target"))}</div>
          ${sizes.length > 1 ? `<span class="mt-team"><select data-in="resSize" aria-label="Size"><option value="" ${S.resSize ? "" : "selected"}>Any size</option>${sizes.map((z) => `<option ${z === S.resSize ? "selected" : ""}>${esc(z)}</option>`).join("")}</select>${icon("chevD", 14)}</span>` : ""}</div></div>
      <section class="card lx-card">${rows.length ? `<div class="lx-sc hscroll"><div class="lx rt" role="table" aria-label="Results">
        <div class="lx-r lx-h" role="row"><div role="columnheader" class="lx-name">Launch</div>${COLS.map(([l]) => `<div role="columnheader">${l}</div>`).join("")}<div role="columnheader">Best touchpoint</div><div role="columnheader">Status</div></div>
        <div role="rowgroup">${rows.map(row).join("")}</div></div></div>` : empty}</section>
    </div>`;
  };
  ACT.resF = (el) => { S.resF = el.dataset.v; };
  IN.resSize = (el) => { S.resSize = el.value; return true; };
  ACT.resFaq = () => { S.resFaq = !S.resFaq; };
  AFTER.push(() => { const t = document.querySelector(".rt-top"); if (t) t.closest(".page").style.setProperty("--lx-top", `${t.offsetHeight}px`); });
  const shut = (e) => { if (!S.resFaq) return; if (e.type === "keydown" ? e.key === "Escape" : !e.target.closest(".rt-iw")) { S.resFaq = false; render(); } };
  addEventListener("pointerdown", shut); addEventListener("keydown", shut); addEventListener("hashchange", () => { S.resFaq = false; });
})();

/* ── No brief to send, and New launch is greyed for Viewers (10 Dec) ──
   Teams hear about a launch through their Linear issues now, so Spotlight sends no brief: the old "Brief Support and
   Marketing" step and its Send brief button are gone from the plan with the Linear-based panels (Neat, Focused, Linear).
   An old link to it opens the plan. A Viewer is never part of a launch, so New launch is greyed everywhere it shows, and
   its screen doesn't open for them. */
(() => {
  const noBrief = () => ["linear", "neat", "focus", "flow"].includes(S.tpLook);
  const brief0 = V1.briefPanel;
  V1.briefPanel = (l) => (noBrief() ? "" : brief0(l));
  addEventListener("hashchange", () => { const m = /^#\/l\/([^/]+)\/plan\/brief$/.exec(location.hash); if (m && noBrief()) location.replace(`#/l/${m[1]}/plan`); });
  const viewer = () => V1.role && V1.role() === "member";
  const WHY = "Viewers can't start a launch. Ask an admin to make you a Member.";
  AFTER.push(() => {
    if (!viewer()) return;
    document.querySelectorAll('a[href="#/new"]').forEach((a) => { a.classList.add("rb-off"); a.dataset.rbWhy = WHY; a.setAttribute("aria-disabled", "true"); });
  });
  const block = () => { if (viewer() && /^#\/new/.test(location.hash)) { location.replace("#/launches"); toast(WHY); } };
  addEventListener("hashchange", block); AFTER.push(block);
})();

/* ── How it works is parked (10 Dec) ──
   The page explained the tool while the playbook was still changing; it comes back with the playbook redesign. Parked
   means hidden for everyone (Admin, Editor, Viewer): the page doesn't open and every way to it is gone (the account
   menu, the sidebar, search, the "How this works" link under page titles, first-run links). ⌘K › Account › How it
   works brings it back to preview. Parked things don't go to production. */
(() => {
  S.howPage = store.get("howPage") === "shown" ? "shown" : "hidden";
  const off = () => S.howPage !== "shown";
  AFTER.push(() => {
    if (!off()) return;
    document.querySelectorAll('a[href="#/how"]').forEach((a) => {
      const prev = a.previousSibling;
      if (a.classList.contains("hd-help") && prev && prev.nodeType === 3) prev.textContent = prev.textContent.replace(/ · $/, "");
      a.remove();
    });
  });
  const block = () => { if (off() && /^#\/how/.test(location.hash)) location.replace("#/launches"); };
  addEventListener("hashchange", block); AFTER.push(block);
})();

/* ── The playbook, while it is reworked: what Spotlight is and how the playbook works (10 Dec) ──
   For someone new to Spotlight, on one page and from the About Spotlight doc: what it's for, the six steps of a launch,
   the three sizes and what each gets, the five stages a launch can run through, the promises every launch keeps, and
   what counts as success. Numbers come from the playbook's own data (touchpoints per size and per stage, the rules).
   ⌘K › The playbook › Explainer: Steps brings back the six-step card. */
(() => {
  S.pbGuide = store.get("pbGuide") === "steps" ? "steps" : "guide";
  const on = () => isV1() && S.pbProc !== "built" && S.pbGuide !== "steps";
  const FLOW = [["Pick a size", "Big launch, Feature or Improvement"], ["Set the day", "The plan counts back from it"], ["The plan is made", "Touchpoints with ready-by dates"], ["Teams make their parts", "Each with someone on it"], ["Launch day", "Within the message limits"], ["Results", "MoEngage and PostHog"]];
  const SIZES = [
    ["big", "Every stage in full: a teaser and early bird, email and SMS, public posts and PR"],
    ["feature", "Every stage; in the product and by email, posted publicly at General Access"],
    ["improvement", "In the product and the weekly summary, a tip on first use and one in the moment"],
  ];
  const STAGES = [
    [1, "Launch", "People know it exists and what it does", "Teaser, early bird, What's new, email, social, blog, weekly summary", "ToF pod"],
    [2, "First use", "People try it and reach real success", "A guided intro, a tip when it helps, one reminder, a next-step nudge", "ToF pod"],
    [3, "Cross-sell", "Lead people to the next feature", "One suggestion when they succeed, a New mark where it's useful", "ToF pod"],
    [4, "Migration", "Keep what people know when it moves", "A heads-up a week before, a tour after, a signpost for 30 days", "Its pod, with ToF"],
    [5, "Festivals", "Make big days feel special", "A theme and offer, festive touches, templates, a viral piece", "ToF pod, with Business"],
  ];
  const MEASURES = [["Knows what it does", "7 days, a one-question check"], ["Tried it", "within 24 hours and 7 days"], ["Reached its success", "within 14 days"], ["Came back", "within 14 days"]];
  const count = (sc) => (typeof TOUCHPOINTS !== "undefined" ? TOUCHPOINTS : []).filter((t) => t.scope === sc).length;
  const page = () => {
    const rules = typeof RULES !== "undefined" ? RULES : [];
    return `<div class="page v1p pg-page">
      ${V1.head({ title: "The playbook", status: V1.st ? V1.st("Work in progress", "warn") : "", meta: "One playbook for every launch, so what Emergent ships is noticed, tried and used" })}
      <section class="card pg-lead">
        <p class="pg-say">Spotlight plans every launch the same way. A PM picks a size and a day, the playbook suggests every touchpoint, each team makes its part and marks it here, and Spotlight shows how it did.</p>
        <ol class="pg-flow">${FLOW.map(([t, d], i) => `<li><span class="pg-n tnum">${i + 1}</span><span class="pg-ft"><b>${t}</b><span>${d}</span></span></li>`).join("")}</ol>
      </section>
      <section class="pg-sec"><h2 class="pg-h">Three sizes</h2><p class="pg-hs">The size decides how much of each stage a launch gets. Festivals use their own kit.</p>
        <div class="pg-sizes">${SIZES.map(([k, gets]) => { const L = LEVELS[k]; return `<div class="card pg-size"><div class="pg-sh"><b>${esc(L.name)}</b><span class="tnum">${L.touchpoints} touchpoints</span></div>
          <span class="pg-lbl">${L.rule === "ticks all" ? "All of these" : "Any of these"}</span><ul class="pg-when">${L.boxes.map((b) => `<li>${esc(b.replace(/^Or (.)/, (m, c) => c.toUpperCase()))}</li>`).join("")}</ul>
          <span class="pg-lbl">What it gets</span><p class="pg-gets">${esc(gets)}</p></div>`; }).join("")}</div></section>
      <section class="pg-sec"><h2 class="pg-h">Five stages</h2><p class="pg-hs">From first hearing about a feature to succeeding with it.</p>
        <div class="card pg-stages">${STAGES.map(([n, t, aim, see, who]) => { const c = n < 5 ? count(n) : 0; return `<div class="pg-stage"><span class="pg-sn tnum">${n}</span><b>${t}</b><span class="pg-aim">${aim}</span><span class="pg-see">${see}</span><span class="pg-who">${who}${c ? ` · ${c} touchpoints` : ""}</span></div>`; }).join("")}</div></section>
      <div class="pg-two">
        <section class="pg-sec"><h2 class="pg-h">Promises every launch keeps</h2>
          <ol class="card pg-rules">${rules.map((r, i) => `<li><span class="pg-n tnum">${i + 1}</span><span class="pg-ft"><b>${esc(r.t)}</b><span>${esc(r.d)}</span></span></li>`).join("")}</ol></section>
        <section class="pg-sec"><h2 class="pg-h">How we know it worked</h2>
          <div class="card pg-ms">${MEASURES.map(([t, d]) => `<div class="pg-m"><b>${t}</b><span>${d}</span></div>`).join("")}<p class="pg-mnote">Targets per size are being set. Each launch's numbers are on its Results tab.</p></div></section>
      </div>
      <p class="pg-wip">${icon("clock", 14)}<span>The full playbook, with every touchpoint and rule, is being reworked.</span></p>
    </div>`;
  };
  const prev = SCREENS.playbook;
  SCREENS.playbook = (r) => (on() && !(r && r.sub) ? page() : prev(r));
})();

/* ── A sharper sidebar (10 Dec) ──
   The left navigation read soft beside the rest of the app: 12px items, pill counts, a 10px theme switch. Sharp sets
   items to 6px and every small part (counts, the WIP tag, the Playground tag, the toggles, the avatar) to 4px; status
   dots stay round. Only the sidebar changes. ⌘K › Look › Sidebar corners › Rounded brings back the soft one. */
(() => {
  S.sbShape = ["square", "sharp"].includes(store.get("sbShape")) ? store.get("sbShape") : "rounded"; // rounded again (10 Dec): the curve that went is the content canvas, below
  /* Flat content (10 Dec): the content no longer sits in a rounded, inset canvas; it runs to the window's edges and the
     sidebar ends in a plain right border, like a normal navigation. ⌘K › Look › Content area › Card brings back the canvas. */
  S.canvas = store.get("canvas") === "card" ? "card" : "flat";
  const setC = () => document.documentElement.setAttribute("data-canvas", S.canvas);
  setC(); AFTER.push(setC);
  const set = () => document.documentElement.setAttribute("data-sbshape", S.sbShape);
  set(); AFTER.push(set);
})();

/* ── The playbook as an article (10 Dec) ──
   While the built playbook is reworked, the page reads like a blog post: a contents list on the left that follows your
   scroll, the article on the right. Written from the About Spotlight doc, leaving out what Spotlight doesn't do yet
   (the weekly report to leadership, the Support and Marketing brief, the guardrail signals, the review points, the
   roadmap). Sizes and touchpoint counts come from the playbook's data. ⌘K › The playbook › Explainer: Guide or Steps
   brings back the cards. */
(() => {
  S.pbGuide = ["guide", "steps", "article"].includes(store.get("pbGuide")) ? store.get("pbGuide") : "article";
  const on = () => isV1() && S.pbProc !== "built" && S.pbGuide === "article";
  const TP = () => (typeof TOUCHPOINTS !== "undefined" ? TOUCHPOINTS : []);
  const n = (sc) => TP().filter((t) => t.scope === sc).length;
  const rules = () => (typeof RULES !== "undefined" ? RULES : []).filter((r) => !/Support and Marketing/.test(r.t));
  const L = (k) => LEVELS[k];
  // Tables read faster as short lists: one fact per line, with a quiet label saying whether all or any must hold.
  const ul = (xs, lead = "") => `${lead ? `<span class="pa-lead">${lead}</span>` : ""}<ul class="pa-ul">${xs.map((x) => `<li>${x}</li>`).join("")}</ul>`;
  const name = (t, sub) => `<b>${t}</b>${[].concat(sub || []).map((x) => `<span class="pa-chip tnum">${x}</span>`).join("")}`;
  // The counts and the stages are read from the live list, so a rule changed in Set the rules shows here too.
  const both = (lv) => { const c = V1.pcCounts(lv); return [`${c.ext} external`, `${c.int} internal`]; };
  const stages = () => { const ks = V1.pbLevelItems("big").filter((k) => !k.optional).sort((a, b) => V1.cat(a).out - V1.cat(b).out);
    return V1.phases("big").map(([id, nm, c]) => { const of = (t) => ks.filter((k) => V1.cat(k).phase === id && V1.trackOf(k) === t).map((k) => esc(k.name)); return { name: nm, note: String(c.note || "").replace(/\.$/, ""), ext: of("ext"), int: of("int") }; }); };
  const SECS = [
    ["intro", "Introduction", () => `<p>Emergent ships something new almost every week. Spotlight makes sure each of those launches is noticed, tried and used: it meets people where they already are, guides their first use, and points them to what comes next.</p>
      <p>It does that with one playbook for every launch. A PM picks how big the launch is and the day it goes out. The playbook turns that into a plan: every touchpoint people will see, the team that makes it, and the day it has to be ready. Each team does its part and marks it here, and Spotlight shows where everything stands and how the launch did.</p>`],
    ["problem", "The problem we're solving", () => `<p>Today most people find a new feature by chance. Each launch is announced its own way, or not at all, and nothing follows up after launch day. Someone who tries a feature once gets no help reaching real success with it, and nothing points them to the feature that builds on what they just did.</p>
      <p>Spotlight gives every launch the same care, so what we build reaches the people it was built for, at a moment they can use it.</p>`],
    ["sizes", "Three sizes", () => `<p>Every launch gets a size, and the size decides how much of the playbook it gets. Festivals, like Christmas or Black Friday, use a kit of their own.</p>
      <table class="pa-t pa-t3"><thead><tr><th>Size</th><th>When to pick it</th><th>What it gets</th></tr></thead><tbody>
        <tr><td>${name("Big launch", both("big"))}</td><td>${ul(["A new product, or adds revenue directly", "A fixed launch date", "Reaches everyone within two weeks", "The team is aligned"], "All of these")}</td><td>${ul(["Every stage, in full", "A teaser and early bird sign-up", "Email and SMS", "Public posts and a press article", "A kickoff for every team, UAT and an internal beta"])}</td></tr>
        <tr><td>${name("Feature", both("feature"))}</td><td>${ul(["A major improvement or revamp", "Something new people can click: a button, menu, setting or page"], "Any of these")}</td><td>${ul(["Every stage but Pre-hype", "In the product and by email", "Posted publicly once everyone has it", "Kickoffs, UAT and an internal beta"])}</td></tr>
        <tr><td>${name("Improvement", both("improvement"))}</td><td>${ul(["A small improvement", "A bug fix"], "Any of these")}</td><td>${ul(["A line in What's new and the weekly summary", "One tip on first use", "Product and Design UAT"])}</td></tr>
      </tbody></table>`],
    ["stages", "Stage by stage", () => `<p>A launch runs on two tracks. External is what users see. Internal is what the teams do to get there. This is a Big launch; smaller ones get fewer of these, and festivals have a kit of their own.</p>
      <table class="pa-t pa-t3 pa-tst"><thead><tr><th>Stage</th><th>External: what users see</th><th>Internal: what the teams do</th></tr></thead><tbody>
        ${stages().map((s, i) => `<tr><td>${name(`${i + 1}. ${esc(s.name)}`)}<span class="pa-say">${esc(s.note)}</span></td><td>${s.ext.length ? ul(s.ext) : `<span class="pa-none">Nothing yet</span>`}</td><td>${s.int.length ? ul(s.int) : `<span class="pa-none">No team step</span>`}</td></tr>`).join("")}
      </tbody></table>`],
    ["run", "How a launch runs", () => `<ol class="pa-steps">
        <li><b>Pick a size.</b> The PM says what's launching and who it's for, and picks Big launch, Feature or Improvement.</li>
        <li><b>Set the day.</b> Launch day and its time. Everything in the plan counts back from it, and Spotlight warns when another launch already has that day.</li>
        <li><b>The plan is made.</b> Every touchpoint the size gets, each with its team and a ready-by date.</li>
        <li><b>Teams make their parts.</b> Each touchpoint has someone on it. They start it, add the work and send it for review here; Slack tells the owner. Anything late shows up on Tasks and as a decision for the owner.</li>
        <li><b>Launch day.</b> Touchpoints go out at their times, within each channel's message limits.</li>
        <li><b>Results.</b> How the launch did against its targets, from MoEngage and PostHog, and which touchpoint worked best.</li>
      </ol>`],
    ["promises", "Promises every launch keeps", () => `<p>Spotlight should feel like help, never like noise.</p>
      <ol class="pa-steps">${rules().map((r) => `<li><b>${esc(r.t)}.</b> ${esc(r.d)}</li>`).join("")}</ol>`],
    ["worked", "How we know it worked", () => `<p>A launch works when people know the feature exists, try it soon, succeed with it and come back. Every launch is measured the same way, so launches can be compared.</p>
      <table class="pa-t pa-tm"><thead><tr><th>Measure</th><th>When</th><th>How we check</th></tr></thead><tbody>
        <tr><td>${name("Knows what it does")}</td><td><span class="pa-chip tnum">7 days</span></td><td>A one-question check in What's new, asked once to a few people</td></tr>
        <tr><td>${name("Tried it")}</td><td><span class="pa-chip tnum">24 hours</span> <span class="pa-chip tnum">7 days</span></td><td>First use in product analytics, among people in the rollout</td></tr>
        <tr><td>${name("Reached its success")}</td><td><span class="pa-chip tnum">14 days</span></td><td>Each feature's success event</td></tr>
        <tr><td>${name("Came back")}</td><td><span class="pa-chip tnum">14 days</span></td><td>A second use on a different day</td></tr>
      </tbody></table>
      <p>Targets for each size are still being set. Each launch's numbers are on its Results tab, and every launch side by side is on Results.</p>`],
  ];
  const page = () => `<div class="page v1p pa-page">
      ${V1.head({ title: "The playbook", status: V1.st ? V1.st("Work in progress", "warn") : "", meta: "One playbook for every launch, so what Emergent ships is noticed, tried and used" })}
      <div class="pa-wrap">
        <nav class="pa-toc" aria-label="On this page">${SECS.map(([id, t], i) => `<button class="pa-tl ${i === 0 ? "on" : ""}" data-act="paGo" data-id="${id}">${t}</button>`).join("")}</nav>
        <article class="pa-art">${SECS.map(([id, t, body]) => `<section class="pa-sec" id="pa-${id}"><h2>${t}</h2>${body()}</section>`).join("")}
          <p class="pa-wip">${icon("clock", 14)}<span>The full playbook, with every touchpoint and rule, is being reworked.</span></p></article>
      </div>
    </div>`;
  const prev = SCREENS.playbook;
  SCREENS.playbook = (r) => (on() && !(r && r.sub) ? page() : prev(r));
  ACT.paGo = (el) => { const t = document.getElementById(`pa-${el.dataset.id}`), m = document.querySelector(".main"); if (t && m) { const head = document.querySelector(".pa-page > .vh"); m.scrollTo({ top: t.getBoundingClientRect().top - m.getBoundingClientRect().top + m.scrollTop - (head ? head.offsetHeight : 0) - 32, behavior: "smooth" }); } return false; };
  // The contents list follows the scroll: the last section whose top has passed a third of the way down is current.
  AFTER.push(() => {
    const m = document.querySelector(".main"); if (!m || !document.querySelector(".pa-page") || m._pa) return; m._pa = true;
    m.addEventListener("scroll", () => {
      if (!document.querySelector(".pa-page")) return;
      const line = m.getBoundingClientRect().top + 92 + (m.clientHeight - 92) / 3; // below the sticky title
      const secs = [...document.querySelectorAll(".pa-sec")]; let cur = secs[0];
      secs.forEach((s) => { if (s.getBoundingClientRect().top <= line) cur = s; });
      if (m.scrollTop + m.clientHeight >= m.scrollHeight - 4) cur = secs[secs.length - 1];
      document.querySelectorAll(".pa-tl").forEach((b) => b.classList.toggle("on", cur && `pa-${b.dataset.id}` === cur.id));
    }, { passive: true });
  });
})();


/* ── Send for review (10 Dec) ──
   How work gets approved: the work stays where it's made (Figma, Docs) and its link goes under The work (it's added to
   the Linear issue too). The person on it presses Send for review: the issue moves to In review in Linear, the owner
   hears in Slack, and the panel shows them Approve or Ask for changes. Moving the issue in Linear does the same. */
(() => {
  ACT.v1SendReview = (el) => {
    const key = el.dataset.key; if (!key) return;
    S.linear[key] = "In review";
    if (V1.tpSay) V1.tpSay(key, "Sent for review");
    toast("Sent for review. The owner hears in Slack and can approve it now.");
  };
})();

/* ── Setting the rules (10 Dec) ──
   The playbook page is the guide for everyone. An admin also gets "Set the rules" in its header: it opens the
   playbook's editor (every size's touchpoints, their days and teams, Launch day rules, Message limits) in Edit, and
   Done brings back the guide. What an admin saves there is the playbook every new plan, New launch, the launch-day
   checks and the budget read from. Editors and Viewers never see the switch, and the editor's actions are admins'
   only (the ADMIN list above). */
(() => {
  if (typeof isV1 !== "function" || !V1.canAdminPb) return;
  // V1.role is the role you really have (or View as): pages draw as an admin's, so S.pbRole can't say it.
  const adm = () => isV1() && (V1.role ? V1.role() === "admin" : V1.canAdminPb());
  S.pbSet = store.get("pbSet") === true;
  if (!adm()) S.pbMode = "view";
  const set = () => adm() && S.pbSet;
  const head = V1.head;
  V1.head = (o = {}) => o.title === "The playbook" && adm() && /^#\/playbook\/?$/.test(location.hash || "")
    ? head({ ...o, status: set() ? "" : o.status, meta: set() ? "Editing the rules every launch's plan is made from. Changes apply to new plans for everyone." : o.meta,
        action: `${o.action || ""}${set() ? `<button class="btn sm primary" data-act="pbSetDone">Done</button>` : `<button class="btn sm" data-act="pbSetOn">${icon("gear", 14)} Set the rules</button>`}` })
    : head(o);
  const prev = SCREENS.playbook;
  SCREENS.playbook = (r) => {
    if (!set() || r.sub) return prev(r);
    const proc = S.pbProc; S.pbProc = "built";
    try { return prev(r); } finally { S.pbProc = proc; }
  };
  ACT.pbSetOn = () => { if (!adm()) return false; S.pbSet = true; store.set("pbSet", true); S.pbMode = "edit"; store.set("pbMode", "edit"); };
  ACT.pbSetDone = () => { S.pbSet = false; store.set("pbSet", false); S.pbMode = "view"; store.set("pbMode", "view"); toast("Rules saved. New plans follow them"); };
  /* 17 Dec: opening an item (from the calendar, a link or the panel's arrows) brings its row into view in the list
     beside the panel, once per item, so the list never sits at the top while the panel shows something far down. */
  let seenSel = "";
  AFTER.push(() => {
    const row = document.querySelector(".main .tv-r.sel[data-go], .main [data-go].sel, .main [data-go][aria-current=\"true\"]");
    const key = row ? row.dataset.go : "";
    if (key === seenSel) return; seenSel = key; if (!row) return;
    const sc = row.closest(".main"), r = row.getBoundingClientRect(), v = sc ? sc.getBoundingClientRect() : { top: 0, bottom: innerHeight };
    if (r.top < v.top + 8 || r.bottom > v.bottom - 8) row.scrollIntoView({ block: "center", behavior: "smooth" });
  });
})();

