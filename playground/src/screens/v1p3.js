/* V1 phase 3: faster to work in.
   Drag a launch on the calendar · search, filters and ⌘K · plan templates · a home for your team. */
(() => {
  /* ── Drag a launch to another day ── */
  let dragging = null;
  document.addEventListener("dragstart", (e) => {
    const a = e.target.closest && e.target.closest("[data-drag]");
    if (!a || !isV1()) return;
    dragging = a.dataset.drag;
    e.dataTransfer.setData("text/plain", dragging);
    e.dataTransfer.effectAllowed = "move";
    document.documentElement.classList.add("is-dragging");
  });
  document.addEventListener("dragover", (e) => {
    const d = dragging && e.target.closest && e.target.closest("[data-day]");
    document.querySelectorAll(".drop-on").forEach((x) => x !== d && x.classList.remove("drop-on"));
    if (!d) return;
    e.preventDefault();
    d.classList.add("drop-on");
  });
  document.addEventListener("drop", (e) => {
    const d = dragging && e.target.closest && e.target.closest("[data-day]");
    if (!d) return;
    e.preventDefault();
    const id = dragging; dragging = null;
    V1.moveLaunch(id, d.dataset.day);
  });
  document.addEventListener("dragend", () => { dragging = null; document.documentElement.classList.remove("is-dragging"); document.querySelectorAll(".drop-on").forEach((x) => x.classList.remove("drop-on")); });

  V1.moveLaunch = (id, iso, confirmed) => {
    const l = launchById(id), from = launchDate(l), to = parseISO(iso);
    if (!l || (from && sameDay(from, to))) return;
    if (daysFrom(TODAY, to) <= 0) { toast("Pick a day from tomorrow on"); return; }
    const others = V1.onDay(to, id);
    if (others.length && !confirmed) { S.modal = { kind: "v1Move", id, iso }; render(); return; }
    S.dates[id] = iso;
    HOOKS.log(id, "date", `Moved launch day from ${from ? fmtDay(from) : "no date"} to ${fmtDay(to)}`, others.length ? "" : "Dragged on the calendar");
    const late = kitFor(l).filter((k) => k.late).length;
    toast(`${l.name} moved to ${fmtDay(to)}${late ? ` · ${plural(late, "touchpoint")} now late` : ""}`);
    S.modal = null; render();
  };
  MODALS.v1Move = (m) => {
    const l = launchById(m.id), to = parseISO(m.iso), others = V1.onDay(to, m.id);
    return `<div class="modal" role="dialog" aria-modal="true" aria-label="Same day" style="width:min(460px,100%)">
      <div class="modal-head"><div><b>Move ${esc(l.name)} to ${fmtDay(to)}?</b><span>${others.map((x) => esc(x.name)).join(" and ")} ${others.length > 1 ? "launch" : "launches"} that day</span></div><button class="btn sm" data-act="closeModal">Close</button></div>
      <div class="modal-body"><p>Each user sees one launch a day. Move it to a free day, or keep both and choose who goes first in the plan.</p>
        ${V1.bestBlock ? `<div class="pe-best">${V1.bestBlock(l, m.iso, "v1MoveYes", `data-id="${m.id}"`)}</div>` : ""}
        <div class="row" style="justify-content:flex-end;margin-top:20px;gap:8px"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="v1MoveYes" data-id="${m.id}" data-iso="${m.iso}">Keep both</button></div></div></div>`;
  };
  ACT.v1MoveYes = (el) => { V1.moveLaunch(el.dataset.id, el.dataset.iso, true); return false; };

  /* ── Search and filters on the home list ── */
  S.hq ??= ""; S.hf ??= "all";
  const teamOf = (l) => new Set(kitFor(l).map((k) => k.owner));
  V1.filterLaunches = (list) => list.filter((l) => {
    if (S.hf !== "all" && V1.health(l).status !== S.hf) return false;
    // Your team decides what needs you, not which launches exist: the list always shows every launch.
    return true;
  });
  V1.filterBar = (n, total) => `<div class="hf">
      <div class="seg hscroll">${[["all", "All"], ["off", "Off track"], ["risk", "At risk"], ["on", "On track"], ["none", "No date"]].map(([k, v]) => `<button data-act="v1Hf" data-f="${k}" aria-pressed="${S.hf === k}">${v}</button>`).join("")}</div>
      ${n !== total ? `<span class="faint tnum hf-n">${n} of ${total}</span>` : ""}
    </div>`;
  IN.v1Q = (el) => { S.hq = el.value; return true; };
  ACT.v1Hf = (el) => { S.hf = el.dataset.f; };
  IN.v1Team = (el) => { S.role = el.value; store.set("role", S.role); return true; };

  /* ── Your team's home: their open items across every launch, late first ── */
  V1.teamSide = () => {
    const soon = addDays(TODAY, 7);
    const items = V1.byPriority().flatMap((l) => kitFor(l).filter((k) => k.owner === S.role && k.status !== "approved" && (k.late || (k.due && k.due <= soon))).map((k) => ({ k, l })))
      .sort((a, b) => (b.k.late - a.k.late) || (a.k.due - b.k.due));
    return `<section class="card hm-side">
      <div class="ch"><h2>Needs attention</h2><a class="btn sm ghost" href="#/mine">All ${esc(S.role)} items</a></div>
      <p class="faint hs-note">${esc(S.role)} · late or due in the next 7 days</p>
      <div class="hs-list" data-scroll="hs">${items.slice(0, 5).map(({ k, l }) => `<a class="hs-row" href="#/l/${l.id}/plan/${k.id}"><span class="tile sm">${l.icon}</span><span class="grow"><b>${esc(k.name)}</b><span class="faint">${esc(l.name)} · ${fmtDay(k.due)}</span></span>${V1.itemSt(k)}</a>`).join("") || `<p class="empty">${icon("check", 16)} Nothing due for ${esc(S.role)} this week.</p>`}${items.length > 5 ? `<a class="hs-more" href="#/mine">See all ${items.length}</a>` : ""}</div>
    </section>`;
  };

  /* ── Search ( / or the sidebar): jump to any launch, touchpoint or page. ⌘K is the prototype's controls. ── */
  S.cmd = { q: "", i: 0 };
  const PAGES = [
    { t: "New launch", sub: "Start a launch", href: "#/new", ic: "plus" },
    { t: "Overview", sub: "Home: calendar and every launch", href: "#/launches", ic: "list" },
    { t: "Tasks", sub: "Your touchpoints first, then everyone's", href: "#/mine", ic: "check" },
    { t: "Message budget", sub: "What one user gets a day", href: "#/budget", ic: "inbox" },
    { t: "The playbook", sub: "Every touchpoint", href: "#/playbook", ic: "grid" },
    { t: "How it works", sub: "Spotlight on one page", href: "#/how", ic: "help" },
    { t: "Weekly report", sub: "What goes out on Monday", act: "report", ic: "calendar" },
  ];
  function results() {
    const q = S.cmd.q.trim().toLowerCase();
    const hit = (s) => !q || s.toLowerCase().includes(q);
    const ls = V1.byPriority().concat(LAUNCHES.filter((l) => l.example)).filter((l) => hit(l.name)).map((l) => ({ t: l.name, sub: `${V1.health(l).label} · ${launchDate(l) ? fmtDay(launchDate(l)) : "no date"}`, href: `#/l/${l.id}`, emo: l.icon }));
    const tps = q.length > 1 ? V1.byPriority().flatMap((l) => kitFor(l).filter((k) => hit(k.name)).map((k) => ({ t: k.name, sub: `${l.name} · ${k.owner}`, href: `#/l/${l.id}/plan/${k.id}`, ic: V1.WHERE[V1.cat(k).where].icon }))).slice(0, 6) : [];
    const pg = PAGES.filter((p) => hit(p.t));
    return [...ls.slice(0, 7), ...tps, ...pg];
  }
  const open = () => { S.cmd = { q: "", i: 0 }; S.modal = { kind: "v1Cmd" }; render(); setTimeout(() => document.querySelector(".cmd input")?.focus()); };
  ACT.v1CmdOpen = () => { open(); return false; };
  MODALS.v1Cmd = () => {
    const rs = results(), i = Math.min(S.cmd.i, Math.max(0, rs.length - 1));
    return `<div class="modal cmd" role="dialog" aria-modal="true" aria-label="Search" style="width:min(560px,100%)">
      <label class="cmd-q">${icon("search", 17)}<input data-in="v1CmdQ" value="${esc(S.cmd.q)}" placeholder="Search launches, touchpoints and pages" aria-label="Search" autocomplete="off"><kbd class="kbd">esc</kbd></label>
      <div class="cmd-list" role="listbox">${rs.map((x, n) => `${x.run && !(rs[n - 1] || {}).run ? `<div class="cmd-sec">Prototype · flows and states</div>` : ""}<a class="cmd-row ${n === i ? "on" : ""}" role="option" aria-selected="${n === i}" ${x.run ? `href="#" data-act="v1CmdRun" data-k="${x.run}"` : x.act ? `href="#" data-act="v1CmdReport"` : `href="${x.href}" data-act="v1CmdGo" data-href="${x.href}"`}>
        <span class="tile sm">${x.emo || icon(x.ic, 14)}</span><span class="grow"><b>${esc(x.t)}</b><span class="faint">${esc(x.sub)}</span></span>${n === i ? `<kbd class="kbd">↵</kbd>` : ""}</a>`).join("") || `<p class="empty">Nothing matches “${esc(S.cmd.q)}”.</p>`}</div>
    </div>`;
  };
  IN.v1CmdQ = (el) => { S.cmd.q = el.value; S.cmd.i = 0; return true; };
  ACT.v1CmdReport = () => { S.modal = "report"; };
  ACT.v1CmdRun = (el) => { S.modal = null; V1.protoRun(el.dataset.k); };
  ACT.v1CmdGo = (el) => { S.modal = null; go(el.dataset.href); return false; };
  document.addEventListener("keydown", (e) => {
    if (!isV1()) return;
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "");
    if (e.key === "/" && !typing && !S.modal) { e.preventDefault(); open(); return; }
    if (S.modal && S.modal.kind === "v1Cmd") {
      const rs = results();
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); S.cmd.i = (S.cmd.i + (e.key === "ArrowDown" ? 1 : -1) + rs.length) % Math.max(1, rs.length); render(); }
      if (e.key === "Enter") { e.preventDefault(); const x = rs[Math.min(S.cmd.i, rs.length - 1)]; if (!x) return; if (x.run) { S.modal = null; V1.protoRun(x.run); render(); return; } S.modal = x.act ? "report" : null; if (x.href) go(x.href); else render(); }
    }
  });

  /* ── Plan templates ── */
  S.templates ||= [];
  ACT.v1SaveTpl = (el) => { const l = launchById(el.dataset.id); S.tplName = `${l.name} plan`; S.modal = { kind: "v1Tpl", id: l.id }; };
  IN.v1TplName = (el) => { S.tplName = el.value; };
  MODALS.v1Tpl = (m) => {
    const l = launchById(m.id), n = kitFor(l).length;
    return `<div class="modal" role="dialog" aria-modal="true" aria-label="Save plan as template" style="width:min(460px,100%)">
      <div class="modal-head"><div><b>Save plan as template</b><span>${plural(n, "touchpoint")} from ${esc(l.name)} · shared with the team</span></div><button class="btn sm" data-act="closeModal">Close</button></div>
      <div class="modal-body"><label class="field"><span class="fl">Name</span><input class="input" data-in="v1TplName" value="${esc(S.tplName)}" maxlength="48"></label>
        <div class="row" style="justify-content:flex-end;margin-top:20px;gap:8px"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="v1TplSave" data-id="${l.id}">Save template</button></div></div></div>`;
  };
  ACT.v1TplSave = (el) => {
    const l = launchById(el.dataset.id), name = (S.tplName || "").trim() || `${l.name} plan`;
    S.templates = [...S.templates.filter((t) => t.name !== name), { id: `t${Date.now().toString(36)}`, name, ids: kitFor(l).map((k) => k.id), from: l.name, kind: l.kind }];
    HOOKS.log(l.id, "plan", `Saved the plan as the template “${name}”`, "");
    S.modal = null; toast(`Template “${name}” saved for the team`);
  };
  V1.planFrom = (r, l) => {
    const tpls = S.templates.filter((t) => t.kind === r.kind);
    const others = V1.byPriority().filter((x) => x.kind === r.kind);
    return `<div class="pf"><span class="faint">Start from</span>
      <button class="tchip sm" data-act="v1FromReset" aria-pressed="${!S.req.from}">Suggested</button>
      ${tpls.map((t) => `<button class="tchip sm" data-act="v1From" data-k="tpl" data-v="${t.id}" aria-pressed="${S.req.from === "tpl:" + t.id}" title="Saved from ${esc(t.from)}">${esc(t.name)}</button>`).join("")}
      <label class="v1-role"><select data-in="v1FromLaunch" aria-label="Copy the plan from a launch"><option value="">Copy from a launch…</option>${others.map((x) => `<option value="${x.id}" ${S.req.from === "l:" + x.id ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select>${icon("chevD", 14)}</label>
    </div>`;
  };
  const applyFrom = (ids, from, label) => {
    const r = S.req, all = V1.allItems(V1.reqDraft()).map((k) => k.id);
    r.picks = all.filter((id) => ids.includes(id)); r.from = from;
    toast(`Plan from ${label}: ${plural(r.picks.length, "touchpoint")}`);
  };
  ACT.v1From = (el) => { const t = S.templates.find((x) => x.id === el.dataset.v); if (t) applyFrom(t.ids, "tpl:" + t.id, `“${t.name}”`); };
  IN.v1FromLaunch = (el) => { const l = launchById(el.value); if (!l) return; applyFrom(kitFor(l).map((k) => k.id), "l:" + l.id, l.name); return true; };
  ACT.v1FromReset = (el) => { S.req.from = null; return ACT.v1PickReset(el); };

  /* Add "Save plan as template" to a launch's ⋯ menu. */
  const menu = V1.menu;
  V1.menu = (id, items, label) => menu(id, id === "launch" ? [...items, { label: "Save plan as template", act: "v1SaveTpl", data: { id: parseRoute().id } }] : items, label);
})();
