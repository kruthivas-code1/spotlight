/* ── Launches, a page of its own (9 Dec) ──
   The sidebar no longer lists every launch: one item, Launches, under My items, opens a page that is the list the
   Overview used to carry under its calendar (each launch by priority, its health and how much is ready, filtered by
   health). A launch's own pages keep Launches lit. The previous sidebar list is in ⌘K › Look › Launches in the sidebar. */
(() => {
  if (typeof isV1 !== "function") return;
  S.sbLaunch = store.get("sbLaunch") === "list" ? "list" : "page";
  const asPage = () => S.sbLaunch !== "list";

  const base = HOOKS.sidebar;
  HOOKS.sidebar = (r) => {
    const out = base(r);
    if (!isV1() || typeof out !== "string" || !asPage()) return out;
    // Collapsed, the rail follows the same order as the open sidebar: Search, Overview, Launches, My items, then the
    // playbook (a dot while it is work in progress) and Results. No launch icons: Launches is one page.
    if (S.sbMini) {
      const at = (n) => r.name === n, curL = (r.name === "launches" && r.sub === "all") || r.name === "launch";
      const attention = V1.byPriority().filter((l) => ["off", "risk"].includes(V1.health(l).status)).length;
      const mine = needsYou().filter((k) => S.role === "All teams" || k.owner === S.role).length;
      const wip = S.pbProc !== "built", tip = (t) => `<span class="sb-tip" role="tooltip">${esc(t)}</span>`;
      const mi = (href, label, cur, ic, n = 0, tone = "", tipText = "") => `<a class="sb-mi ${cur ? "on" : ""}" href="${href}" ${cur ? 'aria-current="page"' : ""} aria-label="${esc(label)}">${ic}${n ? `<span class="sb-mn ${tone}" aria-hidden="true"></span>` : ""}${tip(tipText || (n ? `${label} · ${n}` : label))}</a>`;
      const col = `<div class="sb-rcol">
          <button class="sb-mi" data-act="v1CmdOpen" aria-label="Search">${icon("search", 16)}${tip("Search")}</button>
          ${mi("#/launches", "Overview", at("launches") && r.sub !== "all", icon("list", 16), attention, "warn")}
          ${mi("#/launches/all", "Launches", curL, icon("flag", 16))}
          ${mi("#/mine", "Tasks", at("mine"), icon("check", 16), mine, "bad")}
          <span class="sb-rsep" aria-hidden="true"></span>
          ${mi("#/playbook", "The playbook", at("playbook"), icon("grid", 16), wip ? 1 : 0, "warn", wip ? "The playbook · Work in progress" : "")}
          ${S.mbPage === "page" ? mi("#/budget", "Message budget", at("budget"), icon("inbox", 16)) : ""}
          ${mi("#/results", "Results", at("results"), icon("chart", 16))}
        </div>`;
      const a0 = out.indexOf('<div class="sb-rcol">'), a1 = out.lastIndexOf("</aside>");
      return a0 < 0 || a1 < 0 ? out : `${out.slice(0, a0)}${col}\n      ${out.slice(a1)}`;
    }
    const n = V1.byPriority().length, cur = (r.name === "launches" && r.sub === "all") || r.name === "launch";
    const item = `<a class="sb-item ${cur ? "on" : ""}" href="#/launches/all" ${cur ? 'aria-current="page"' : ""}>${icon("flag", 16)}<span class="sb-t">Launches</span>${n ? `<span class="sb-n">${n}</span>` : ""}</a>`;
    let s = cur ? out.replace(/(<a class="sb-item) on(" href="#\/launches")([^>]*?) aria-current="page"/, "$1$2$3") : out;
    s = s.replace(/(<a class="sb-item[^"]*" href="#\/mine")/, `${item}$1`); // above My items: the launches first, then your part in them
    const a = s.indexOf('<div class="sb-scroll" data-scroll="sb">'), b = a < 0 ? -1 : s.indexOf('<div class="sb-foot', a);
    if (a >= 0 && b > a) s = `${s.slice(0, a)}<div class="sb-scroll" data-scroll="sb"></div>${s.slice(b)}`;
    return s;
  };

  /* The page: a table of every launch. The health filter sits above it, apart; no priority groups (priority is a
     column). Sort by the columns people compare: the launch, its day, priority, health, how much is ready, and late
     work. Click a sortable heading to sort, again to flip it. */
  S.lpSort = S.lpSort && S.lpSort.k !== "health" && S.lpSort.k !== "lead" ? S.lpSort : { k: "prio", dir: 1 }; /* health and owner no longer sort */
  const HEALTH = { off: 0, risk: 1, on: 2, none: 3 };
  const open = (k) => k.status !== "approved";
  const facts = (l) => {
    const h = V1.health(l), d = launchDate(l), ks = kitFor(l);
    const late = ks.filter((k) => open(k) && k.late).length;
    const next = ks.filter((k) => open(k) && k.due).sort((a, b) => a.due - b.due)[0]; // the earliest open item, late or not
    return { l, h, d, ks, late, next, pct: h.total ? h.ready / h.total : 0, prio: V1.prioOf(l) };
  };
  const KEYS = {
    name: (f) => f.l.name.toLowerCase(),
    // Soonest first: what's coming in order, then what's rolling out, then what went out (latest first), then no day.
    day: (f) => { const t = f.d ? f.d.getTime() : 0, past = f.d && daysFrom(TODAY, f.d) < 0;
      return f.l.rollout ? 1e15 : !f.d ? 4e15 : past ? 2e15 - t : t; },
    prio: (f) => f.prio,
    // Worst first, and inside one health, the one with most late work, then the least ready.
    health: (f) => (HEALTH[f.h.status] ?? 4) * 1e6 - Math.min(f.late, 999) * 1e3 + Math.round(f.pct * 100),
    ready: (f) => f.pct,
    late: (f) => f.late,
  };
  const sortBy = (fs) => {
    const { k, dir } = S.lpSort, key = KEYS[k] || KEYS.prio;
    const last = (f) => (k === "day" && !f.d && !f.l.rollout) || (k === "health" && f.h.status === "none") ? 1 : 0; // no day, not scheduled: always at the end
    return fs.slice().sort((a, b) => { const x = key(a), y = key(b); return last(a) - last(b) || (x < y ? -1 : x > y ? 1 : 0) * dir || (KEYS.day(a) - KEYS.day(b)); });
  };
  ACT.lpSort = (el) => { const k = el.dataset.k; S.lpSort = S.lpSort.k === k ? { k, dir: -S.lpSort.dir } : { k, dir: k === "late" ? -1 : 1 }; };

  // 18 Dec: filter by owner, from the Owner heading (like Tasks' headings). "You" first, then everyone who runs a launch.
  S.lpOwn = store.get("lpOwn") || "any";
  ACT.lpOwn = (el) => { S.lpOwn = el.dataset.v; store.set("lpOwn", S.lpOwn); S.menu = null; };
  const ownerOf = (l) => (V1.leadOf ? V1.leadOf(l) : "") || "";
  const ownerMenu = (list) => {
    const me = V1.me ? V1.me().name : "", names = [...new Set(list.map(ownerOf).filter((n) => n && n !== me))].sort(), n = (f) => list.filter(f).length;
    const opts = [["any", "Any owner", null], ...(list.some((l) => ownerOf(l) === me) ? [[me, "You", n((l) => ownerOf(l) === me)]] : []), ...names.map((x) => [x, x, n((l) => ownerOf(l) === x)]), ...(list.some((l) => !ownerOf(l)) ? [["none", "No owner", n((l) => !ownerOf(l))]] : [])];
    const cur = opts.find(([v]) => v === S.lpOwn) || opts[0], open = S.menu === "lpown";
    return `<span class="mn mt-hf lp-own"><button class="mt-hb ${cur[0] !== "any" ? "on" : ""}" data-act="v1Menu" data-m="lpown" aria-expanded="${open}" aria-haspopup="menu">${cur[0] === "any" ? "Owner" : `<span class="mt-hl1">${esc(cur[1])}</span>`}${icon("chevD", 12)}</button>${open ? `<div class="mn-pop mt-hpop" role="menu">${opts.map(([v, label, c]) => `<button role="menuitemradio" aria-checked="${v === cur[0]}" data-act="lpOwn" data-v="${esc(v)}"><span class="mt-hk">${v === cur[0] ? icon("check", 14) : ""}</span>${esc(label)}${c != null ? `<span class="mt-hc tnum">${c}</span>` : ""}</button>`).join("")}</div>` : ""}</span>`;
  };
  // 18 Dec: health and the name sort live in the Launch heading, like every filter on this table.
  ACT.lpHf = (el) => { S.hf = el.dataset.v; S.menu = null; };
  ACT.lpName = (el) => { S.lpSort = { k: "name", dir: Number(el.dataset.v) }; S.menu = null; };
  const launchMenu = (list) => {
    const H = [["all", "All"], ["off", "Off track"], ["risk", "At risk"], ["on", "On track"], ["none", "No date"]], open = S.menu === "lphf", cur = H.find(([v]) => v === S.hf) || H[0];
    const n = (v) => list.filter((l) => V1.health(l).status === v).length, item = (act, v, label, on, c) => `<button role="menuitemradio" aria-checked="${on}" data-act="${act}" data-v="${v}"><span class="mt-hk">${on ? icon("check", 14) : ""}</span>${esc(label)}${c != null ? `<span class="mt-hc tnum">${c}</span>` : ""}</button>`;
    const sorted = S.lpSort.k === "name";
    return `<span class="mn mt-hf lp-own"><button class="mt-hb ${cur[0] !== "all" || sorted ? "on" : ""}" data-act="v1Menu" data-m="lphf" aria-expanded="${open}" aria-haspopup="menu">${cur[0] === "all" ? "Launch" : `<span class="mt-hl1">Launch · ${esc(cur[1])}</span>`}${sorted ? icon(S.lpSort.dir > 0 ? "arrowUp" : "arrowDown", 12) : ""}${icon("chevD", 12)}</button>${open ? `<div class="mn-pop mt-hpop" role="menu"><div class="mt-hsep t-caption">Sort</div>${item("lpName", 1, "A to Z", sorted && S.lpSort.dir > 0)}${item("lpName", -1, "Z to A", sorted && S.lpSort.dir < 0)}<div class="mt-hsep t-caption">Health</div>${H.map(([v, label]) => item("lpHf", v, label, v === cur[0], v === "all" ? null : n(v))).join("")}</div>` : ""}</span>`;
  };
  const byOwner = (l) => S.lpOwn === "any" || (S.lpOwn === "none" ? !ownerOf(l) : ownerOf(l) === S.lpOwn);
  const page = () => {
    const list = V1.byPriority(), shown = (V1.filterLaunches ? V1.filterLaunches(list) : list).filter(byOwner);
    const fs = sortBy(shown.map(facts));
    const th = (k, label, cls = "") => {
      if (!k) return `<div role="columnheader" class="${cls}">${label}</div>`;
      const on = S.lpSort.k === k, dir = on ? (S.lpSort.dir > 0 ? "ascending" : "descending") : "none";
      return `<div role="columnheader" class="${cls}" aria-sort="${dir}"><button class="lx-s${on ? " on" : ""}" data-act="lpSort" data-k="${k}">${label}<span class="lx-a" aria-hidden="true">${on ? icon(S.lpSort.dir > 0 ? "arrowUp" : "arrowDown", 12) : icon("sortV", 12)}</span></button></div>`;
    };
    const menu = (l, p) => V1.menu(`row:${l.id}`, [...["P0", "P1", "P2"].filter((x) => x !== p).map((x) => ({ label: `Move to ${x}`, act: "v1SetPrio", data: { id: l.id, p: x } })), { sep: true }, { label: "Open launch", href: `#/l/${l.id}` }], `More for ${l.name}`);
    const row = ({ l, h, d, late, next, pct, prio }) => {
      const dd = d ? daysFrom(TODAY, d) : null;
      const day = l.rollout ? ["Rolling out", `${l.day ? `Day ${l.day} · ` : ""}${esc(l.rollout)} of users`] : d ? [fmtDay(d), dd === 0 ? "Today" : dd > 0 ? inDays(d) : `${plural(-dd, "day")} ago`] : ["No date", "Pick a day to plan it"];
      // Health: a tinted tag, then the one reason that matters most, and how many more there are.
      const rs = h.reasons || [], why = h.status === "on" ? `${h.ready} of ${h.total} ready, nothing late` : h.status === "none" ? "Plan starts once it has a day" : rs[0] ? rs[0].t : "";
      const more = h.status !== "on" && rs.length > 1 ? ` · +${rs.length - 1} more` : "";
      const lead = V1.leadOf ? V1.leadOf(l) : "";
      return `<div class="lx-r" role="row">
        <div role="cell" class="lx-c lx-name"><a href="#/l/${l.id}"><span class="tile">${l.icon}</span><span class="lx-tx"><span class="lx-nm"><b class="ellipsis">${esc(l.name)}</b><span class="otl-hc ${h.status}" title="${esc(rs.map((x) => x.t).join(" · ") || why)}">${esc(h.label)}</span></span><span class="ellipsis">${esc(l.rollout ? "Rolling out" : levelName(levelOf(l)) || "Launch")}</span></span></a></div>
        <div role="cell" class="lx-c"><span class="lx-tx"><b class="tnum">${day[0]}</b><span>${day[1]}</span></span></div>
        <div role="cell" class="lx-c tnum">${prio}</div>
        <div role="cell" class="lx-c"><span class="ellipsis">${lead ? esc(lead) : `<span class="lx-q">No owner</span>`}</span></div>
        <div role="cell" class="lx-c lx-rd"><span class="lx-ready" aria-label="${h.ready} of ${h.total} ready"><span class="bar"><i style="width:${Math.round(pct * 100)}%"></i></span><span class="tnum">${h.ready}/${h.total}</span></span></div>
      </div>`;
    };
    const empty = V1.none()
      ? V1.blank({ ic: "flag", title: "No launches yet", text: "Each launch shows here with its day, health, how much is ready and what's next.", action: `<a class="btn primary" href="#/new">${icon("plus", 16)}New launch</a>` })
      : `<p class="empty">No launches match these filters. <button class="linkish" data-act="lpAll">Show all</button></p>`;
    return `<div class="page v1p lp-page">
      <div class="lx-top">${V1.head({ title: "Launches", meta: V1.none() ? "No launches yet" : shown.length !== list.length ? `${shown.length} of ${plural(list.length, "launch", "launches")} · filtered from the headings` : `${plural(list.length, "launch", "launches")} · their day, health and owner`, action: `<a class="btn primary" href="#/new">${icon("plus", 16)}<span class="lbl">New launch</span></a>` })}
      </div>
      <section class="card lx-card">${fs.length ? `<div class="lx-sc hscroll"><div class="lx" role="table" aria-label="Launches">
        <div class="lx-r lx-h" role="row"><div role="columnheader" class="lx-name">${launchMenu(list)}</div>${th("day", "Launch day")}${th("prio", "Priority")}<div role="columnheader">${ownerMenu(list)}</div>${th("ready", "Ready")}</div>
        <div role="rowgroup">${fs.map(row).join("")}</div></div></div>` : empty}</section>
    </div>`;
  };
  ACT.lpAll = () => { S.hf = "all"; S.lpOwn = "any"; store.set("lpOwn", "any"); };
  const overview = SCREENS.launches;
  SCREENS.launches = (r) => (!isV1() || !r || r.sub !== "all" ? overview(r) : page());
})();
