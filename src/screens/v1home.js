/* V1 frame and home.
   Every V1 page has the same sticky header: title and one line of facts on the left, one main button and a ⋯ menu on the right.
   Status is always a dot and one word. Nothing explains itself in a sentence unless the page is empty. */
(() => {
  /* ── Shared pieces ── */
  const TONE = { on: "good", risk: "warn", off: "bad", none: "quiet", Done: "good", "In review": "ink", "In progress": "ink", Todo: "quiet", Backlog: "quiet", Late: "bad" };
  V1.st = (word, tone) => `<span class="st st-${tone || TONE[word] || "quiet"}"><i></i>${esc(word)}</span>`;
  V1.healthSt = (h) => V1.st(h.label, TONE[h.status]);
  V1.itemSt = (k) => (k.late ? V1.st("Late", "bad") : V1.st(k.lstate === "Todo" || k.lstate === "Backlog" ? "Not started" : k.lstate === "Done" ? "Approved" : k.lstate, TONE[k.lstate]));

  /* A ⋯ menu: items are { label, act?, href?, data?, danger? }. */
  V1.menu = (id, items, label = "More") => `<span class="mn">
      <button class="btn icon ${id.startsWith("row:") ? "ghost" : ""}" data-act="v1Menu" data-m="${id}" aria-label="${label}" aria-expanded="${S.menu === id}">${icon("more", 18)}</button>
      ${S.menu === id ? `<div class="mn-pop" role="menu">${items.map((it) => it.sep ? `<hr>` : it.href
        ? `<a role="menuitem" href="${it.href}">${esc(it.label)}</a>`
        : `<button role="menuitem" data-act="${it.act}" ${Object.entries(it.data || {}).map(([k, v]) => `data-${k}="${esc(v)}"`).join(" ")}>${esc(it.label)}</button>`).join("")}</div>` : ""}
    </span>`;
  ACT.v1Menu = (el) => { S.menu = S.menu === el.dataset.m ? null : el.dataset.m; };

  V1.head = ({ icon: ic, title, status = "", meta = "", action = "", menu = "" }) => `<header class="vh">
      <div class="vh-l">${ic ? `<span class="vh-ic">${ic}</span>` : ""}<div class="vh-t"><div class="vh-row"><h1>${esc(title)}</h1>${status}</div>${meta ? `<p class="vh-meta">${meta}</p>` : ""}</div></div>
      <div class="vh-r">${action}${menu}</div>
    </header>`;

  /* ── Sidebar: launches with a health dot, the rest folded under More, the version switch at the foot. ── */
  S.moreOpen ??= false;
  /* The left navigation. Fixed top: search, work and the playbook. Scrolling middle: launches, folded by when.
     Fixed bottom: you, theme and version. Folds are remembered on this device. */
  S.sbOpen = { launches: true, upcoming: true, rolling: true, nodate: false, example: false, ...(store.get("sbOpen") || {}) };
  ACT.v1Sb = (el) => { S.sbOpen[el.dataset.k] = !S.sbOpen[el.dataset.k]; store.set("sbOpen", S.sbOpen); };
  HOOKS.sidebar = (r) => {
    const at = (n) => r.name === n;
    const link = (href, label, cur, lead, tail = "") => `<a class="sb-item ${cur ? "on" : ""}" href="${href}" ${cur ? 'aria-current="page"' : ""}>${lead}<span class="sb-t">${esc(label)}</span>${tail}</a>`;
    const count = (n, tone = "") => (n ? `<span class="sb-n ${tone}">${n}</span>` : "");
    const all = V1.byPriority(), ex = LAUNCHES.filter((l) => l.example);
    const hs = Object.fromEntries(all.concat(ex).map((l) => [l.id, V1.health(l)]));
    const attention = all.filter((l) => ["off", "risk"].includes(hs[l.id].status)).length;
    const mine = needsYou().filter((k) => S.role === "All teams" || k.owner === S.role).length;
    const row = (l, tail) => link(`#/l/${l.id}`, l.name, r.name === "launch" && r.id === l.id, `<span class="sb-emo">${l.icon}</span>`, `<span class="sb-meta">${tail}<span class="sd sd-${hs[l.id].status}" aria-label="${hs[l.id].label}"></span></span>`);
    const date = (l) => (launchDate(l) ? `<span class="sb-d tnum">${fmtDM(launchDate(l))}</span>` : "");
    const groups = [
      ["upcoming", "Upcoming", all.filter((l) => launchDate(l) && !l.rollout).sort((a, b) => launchDate(a) - launchDate(b)), date],
      ["rolling", "Rolling out", all.filter((l) => l.rollout), (l) => `<span class="sb-d tnum">${esc(l.rollout)}</span>`],
      ["nodate", "No date yet", all.filter((l) => !launchDate(l) && !l.rollout), () => ""],
      ["example", "Example", ex, date],
    ].filter(([, , ls]) => ls.length);
    const fold = (key, label, n, cls = "") => {
      const open = S.sbOpen[key];
      // The section's name first, as Emergent's "Projects" and "Recents"; its count, then a chevron that shows on hover.
      return `<button class="sb-fold ${cls}" data-act="v1Sb" data-k="${key}" aria-expanded="${!!open}"><span>${label}</span>${n ? `<span class="sb-c tnum">${n}</span>` : ""}${icon("chevD", 14, open ? "" : 'style="transform:rotate(-90deg)"')}</button>`;
    };
    const launchesOpen = S.sbOpen.launches;
    const body = groups.map(([key, label, ls, tail]) => {
      const holdsCurrent = r.name === "launch" && ls.some((l) => l.id === r.id);
      const open = S.sbOpen[key] || holdsCurrent;
      return `${fold(key, label, ls.length, "sub")}${open ? `<div class="sb-list">${ls.map((l) => row(l, tail(l))).join("")}</div>` : ""}`;
    }).join("") || `<p class="sb-none">No launches yet</p>`;
    // Collapsed: the same full-height column, narrow. Icons only, each with its word beside it on hover; the
    // launches as their icons with the health dot. The glyph at the top opens it again.
    const tip = (t) => `<span class="sb-tip" role="tooltip">${esc(t)}</span>`;
    const glyph = `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M7.5 17.49c-1.28-.02-2.08-.11-2.73-.44a3.33 3.33 0 0 1-1.82-1.82c-.45-.9-.45-2.06-.45-4.4V9.17c0-2.34 0-3.5.45-4.4a3.33 3.33 0 0 1 1.82-1.82c.65-.33 1.45-.42 2.73-.44h3.33c2.34 0 3.5 0 4.4.45.78.4 1.42 1.04 1.82 1.82.45.9.45 2.06.45 4.4v1.66c0 2.34 0 3.5-.45 4.4a3.33 3.33 0 0 1-1.82 1.82c-.9.45-2.06.45-4.4.45H7.5Zm0-14.98v14.98" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 6.67h.01M5 10h.01M5 13.33h.01" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`;
    const toggle = `<button class="sb-tog" data-act="v1SbMini" aria-label="${S.sbMini ? "Open the sidebar" : "Collapse the sidebar"}" aria-expanded="${!S.sbMini}">${glyph}${tip(S.sbMini ? "Open sidebar" : "Collapse sidebar")}</button>`;
    if (S.sbMini) {
      const mi = (href, label, cur, ic, n = 0, tone = "") => `<a class="sb-mi ${cur ? "on" : ""}" href="${href}" ${cur ? 'aria-current="page"' : ""} aria-label="${esc(label)}">${ic}${n ? `<span class="sb-mn ${tone}" aria-hidden="true"></span>` : ""}${tip(n ? `${label} · ${n}` : label)}</a>`;
      const ls = groups.filter(([k]) => k !== "example").flatMap(([, , xs]) => xs);
      return `<aside class="side sb sb2 sb-rail" aria-label="Spotlight">
        <div class="sb-rtop">${toggle}</div>
        <div class="sb-rcol">
          <button class="sb-mi" data-act="v1CmdOpen" aria-label="Search">${icon("search", 16)}${tip("Search")}</button>
          ${mi("#/launches", "Overview", at("launches"), icon("list", 16), attention, "warn")}
          ${mi("#/mine", "My items", at("mine"), icon("check", 16), mine, "bad")}
          ${mi("#/budget", "Message budget", at("budget"), icon("inbox", 16))}
          ${mi("#/playbook", "The playbook", at("playbook"), icon("grid", 16))}
          ${mi("#/how", "How it works", at("how"), icon("help", 16))}
          <span class="sb-rsep" aria-hidden="true"></span>
          <a class="sb-mi" href="#/new" aria-label="New launch">${icon("plus", 16)}${tip("New launch")}</a>
          ${ls.map((l) => `<a class="sb-mi sb-ml ${r.name === "launch" && r.id === l.id ? "on" : ""}" href="#/l/${l.id}" aria-label="${esc(l.name)}"><span class="sb-emo">${l.icon}</span><span class="sd sd-${hs[l.id].status}" aria-hidden="true"></span>${tip(l.name)}</a>`).join("")}
        </div>
      </aside>`;
    }
    return `<aside class="side sb sb2" aria-label="Spotlight">
      <div class="sb-fix">
        <div class="sb-top"><div class="brand">${LOGO()}<span>Spotlight</span><i class="sb-pg" title="The playground: every idea and alternative lives here; production has only the chosen ones">Playground</i></div>${toggle}</div>
        <nav class="sb-group" aria-label="Work">
          <button class="sb-item" data-act="v1CmdOpen">${icon("search", 16)}<span class="sb-t">Search</span><kbd class="kbd">/</kbd></button>
          ${link("#/launches", "Overview", at("launches"), icon("list", 16), count(attention, "warn"))}
          ${link("#/mine", "My items", at("mine"), icon("check", 16), count(mine, "bad"))}
          ${link("#/budget", "Message budget", at("budget"), icon("inbox", 16))}
          ${link("#/playbook", "The playbook", at("playbook"), icon("grid", 16))}
          ${link("#/how", "How it works", at("how"), icon("help", 16))}
        </nav>
      </div>
      <div class="sb-scroll" data-scroll="sb">
        <div class="sb-h2">${fold("launches", "Launches", all.length + ex.length)}<a class="sb-add" href="#/new" aria-label="New launch">${icon("plus", 16)}${tip("New launch")}</a></div>
        ${launchesOpen ? body : ""}
      </div>
      <div class="sb-foot sb-fix-b">
        ${S.me && S.me.name.trim() ? `<div class="sb-me"><span class="sb-av" aria-hidden="true">${esc(S.me.name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase())}</span><b class="ellipsis">${esc(S.me.name.trim())}</b>${V1.DOES ? `<span class="faint ellipsis">${esc((V1.DOES.find(([v]) => v === S.me.does) || [, ""])[1])}</span>` : ""}</div>` : ""}<label class="sb-team"><span>Your team</span><span class="sb-team-v"><select data-in="v1Team" aria-label="Your team">${V1.ROLES.map((x) => `<option ${x === S.role ? "selected" : ""} value="${esc(x)}">${x === "All teams" ? "Everyone" : esc(x)}</option>`).join("")}</select>${icon("chevD", 13)}</span></label>
        ${V1.syncLine ? V1.syncLine() : ""}
        <div class="sb-sw">${themeSwitch()}${verSwitch()}</div>
      </div>
    </aside>`;
  };
  S.sbMini = store.get("sbMini") === true;
  ACT.v1SbMini = () => { S.sbMini = !S.sbMini; store.set("sbMini", S.sbMini); };
  ACT.v1More = () => { S.moreOpen = !S.moreOpen; };

  /* ── Home ── */
  const WEEKS = 8;
  function timeline() {
    const start = mondayOf(TODAY);
    const cols = [...Array(WEEKS)].map((_, w) => {
      const mon = addDays(start, w * 7), end = addDays(mon, 6);
      const inWk = (d) => d && d >= mon && d <= end;
      const ls = LAUNCHES.filter((l) => !l.example && inWk(launchDate(l))).sort((a, b) => launchDate(a) - launchDate(b));
      const fs = FESTIVALS.filter((f) => inWk(parseISO(f.date)));
      return `<div class="tl-wk ${w === 0 ? "now" : ""}">
        <span class="tl-lab">${w === 0 ? "This week" : fmtDM(mon)}</span>
        <div class="tl-items">${ls.map((l) => {
          const c = conflictFor(l);
          return `<a class="tl-l ${c && !c.resolved ? "clash" : ""}" href="#/l/${l.id}" title="${esc(l.name)} · ${fmtDay(launchDate(l))}${c && !c.resolved ? " · same day as another launch" : ""}" aria-label="${esc(l.name)}">${l.icon}</a>`;
        }).join("")}${fs.map((f) => `<span class="tl-f" title="${esc(f.name)} · ${fmtDay(parseISO(f.date))}" aria-label="${esc(f.name)}"></span>`).join("")}</div>
      </div>`;
    }).join("");
    return `<section class="card tl"><div class="tl-strip hscroll" data-scroll="tl">${cols}</div></section>`;
  }

  function row(l, list) {
    const h = V1.health(l), d = launchDate(l), p = V1.prioOf(l);
    const when = l.rollout ? `Rolling out, at ${l.rollout}` : d ? `${fmtDay(d)}${l.time && V1.clock ? `, ${V1.clock(l.time)} ${l.tz || "IST"}` : ""} · ${inDays(d)}` : "No date yet";
    const why = h.status === "off" || h.status === "risk" ? h.reasons[0]?.t : "";
    const i = list.indexOf(l);
    const canUp = list[i - 1] && V1.prioOf(list[i - 1]) === p, canDown = list[i + 1] && V1.prioOf(list[i + 1]) === p;
    const items = [
      ...["P0", "P1", "P2"].filter((x) => x !== p).map((x) => ({ label: `Move to ${x}`, act: "v1SetPrio", data: { id: l.id, p: x } })),
      ...(canUp ? [{ label: "Move up", act: "v1Move", data: { id: l.id, by: -1 } }] : []),
      ...(canDown ? [{ label: "Move down", act: "v1Move", data: { id: l.id, by: 1 } }] : []),
      { sep: true }, { label: "Open launch", href: `#/l/${l.id}` },
    ];
    return `<div class="hr">
      <a class="hr-main" href="#/l/${l.id}"><span class="tile">${l.icon}</span>
        <span class="hr-t"><b>${esc(l.name)}</b><span class="hr-sub">${esc(when)}</span></span></a>
      <span class="hr-st">${V1.healthSt(h)}</span>
      <span class="hr-prog" aria-label="${h.ready} of ${h.total} ready"><span class="bar"><i style="width:${h.total ? Math.round((h.ready / h.total) * 100) : 0}%"></i></span><span class="tnum">${h.ready}/${h.total}</span></span>
      <span class="hr-menu">${V1.menu(`row:${l.id}`, items, `More for ${l.name}`)}</span>
    </div>`;
  }

  /* Beside the calendar: what needs a hand, then what's next. Second to the calendar, so it stays short. */
  /* Beside the calendar: every issue, highest priority first, each a click from its fix. */
  function side(list) {
    if (V1.teamSide && S.role && S.role !== "All teams") return V1.teamSide();
    const rows = list.map((l) => ({ l, h: V1.health(l) })).filter((x) => x.h.status === "off" || x.h.status === "risk")
      .flatMap(({ l, h }) => h.reasons.map((r) => ({ l, h, r })));
    return `<section class="card hm-side">
      <div class="ch"><h2>Needs attention</h2><span class="faint tnum">${rows.length}</span></div>
      <div class="hs-list" data-scroll="hs">${rows.map(({ l, h, r }) => `<a class="hs-row" href="${r.href}"><span class="tile sm">${l.icon}</span><span class="grow"><b>${esc(r.t)}</b><span class="faint">${esc(l.name)} · ${V1.prioOf(l)}</span></span><span class="sd sd-${h.status}"></span></a>`).join("") || `<p class="empty">${icon("check", 16)} Nothing late or at risk.</p>`}</div>
    </section>`;
  }

  const origLaunches = SCREENS.launches;
  SCREENS.launches = (r) => {
    if (!isV1()) return origLaunches(r);
    const list = V1.byPriority();
    const shown = V1.filterLaunches ? V1.filterLaunches(list) : list;
    const groups = ["P0", "P1", "P2"].map((p) => [p, shown.filter((l) => V1.prioOf(l) === p)]).filter(([, ls]) => ls.length);
    const attention = list.filter((l) => ["off", "risk"].includes(V1.health(l).status)).length;
    return `<div class="page v1p">
      ${V1.head({
        title: "Overview",
        meta: V1.none() ? `${fmtLong(TODAY)} · No launches yet` : `${fmtLong(TODAY)}${V1.reportLine && !(V1.isMember && V1.isMember()) ? ` · ${V1.reportLine()}` : ""}`,
        action: `<a class="btn primary" href="#/new">${icon("plus", 16)}<span class="lbl">New launch</span></a>`,
        menu: V1.menu("home", [{ label: "Search  /", act: "v1CmdOpen" }, { label: "Weekly report", act: "modal", data: { modal: "report" } }, { label: "Message budget", href: "#/budget" }, { label: "My items", href: "#/mine" }, { sep: true }, { label: "Linear team map", act: "v1LinMapOpen" }]),
      })}
      ${!V1.none() && store.get("role") == null ? `<div class="team-ask"><span class="grow"><b>Which team are you on?</b><span class="faint">Your items come first. Change it any time in the sidebar.</span></span>
        <span class="team-ask-opts">${V1.ROLES.filter((x) => x !== "All teams").map((x) => `<button class="tchip" data-act="v1RolePick" data-role="${esc(x)}">${esc(x)}</button>`).join("")}<button class="tchip" data-act="v1RolePick" data-role="All teams">Everyone</button></span></div>` : ""}
      <div class="hm-top">${V1.calCard()}${V1.none() ? V1.firstRun() : side(list)}</div>
      ${V1.none() ? "" : `<section class="card hl">${V1.filterBar ? V1.filterBar(shown.length, list.length) : ""}
        <div class="hl-head"><span>Launch</span><span>Health</span><span>Ready</span><span></span></div>
        ${groups.length ? "" : `<p class="empty">No launches with this health. <button class="linkish" data-act="v1Hf" data-f="all">Show all</button></p>`}${groups.map(([p, ls]) => `<div class="hl-group"><span class="pchip p-${p}">${p}</span><span class="faint">${ls.length}</span></div>${ls.map((l) => row(l, list)).join("")}`).join("")}
      </section>`}
    </div>`;
  };
  ACT.v1SetPrio = (el) => {
    const l = launchById(el.dataset.id), from = V1.prioOf(l);
    S.prio.p[l.id] = el.dataset.p;
    HOOKS.log(l.id, "priority", `Changed priority from ${from} to ${el.dataset.p}`, "");
    toast(`${l.name} is now ${el.dataset.p}`);
  };
})();
