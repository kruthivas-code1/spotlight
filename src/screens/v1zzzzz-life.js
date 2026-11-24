/* A launch's life after it's planned (24 Nov). The plan could only be made; now it can be lived with:
   - Postpone takes the day off (back to "No date"), Cancel keeps it as a record of what didn't happen, Remove takes
     away one made by mistake; both can be restored, Remove for 30 days. Each asks first and logs who and why.
   - Changing the day or the size shows what it does to the plan before it's saved (touchpoints added, removed,
     already started, dates that move), and can be undone after.
   - Priority follows the size unless someone set it by hand, and the header says so when they did.
   - Once launch day has passed, the launch asks whether it went out, so health and results stop counting down to a
     day that's gone; a clash on a day that's gone is history, not a decision. */
(() => {
  if (typeof isV1 !== "function") return;
  S.life ||= {};        // launch id → { st: "postponed" | "cancelled" | "removed" | "launched", at, by, why, from }
  S.prioSet ||= {};     // launch id → true when someone set its priority by hand
  V1.parked = [];       // cancelled and removed launches, out of LAUNCHES so no list, calendar or count sees them
  const KEEP_DAYS = 30;
  const can = () => !(V1.isMember && V1.isMember());
  const who = () => (V1.me ? V1.me().name : "You");
  const lifeOf = (id) => S.life[id] || null;
  const parkedById = (id) => V1.parked.find((l) => l.id === id);
  V1.lifeOf = lifeOf;
  V1.parkedById = parkedById;

  /* Keep LAUNCHES and the lifecycle in step: a cancelled or removed launch leaves it, a restored one comes back, a
     postponed one has no day. Runs after every change and after the shared store loads. */
  function reconcile() {
    let moved = false;
    for (const [id, x] of Object.entries(S.life)) {
      if (x.st === "removed" && x.at && daysFrom(parseISO(x.at), TODAY) > KEEP_DAYS) { delete S.life[id]; V1.parked = V1.parked.filter((l) => l.id !== id); continue; }
      const l = launchById(id);
      if ((x.st === "cancelled" || x.st === "removed") && l) { LAUNCHES.splice(LAUNCHES.indexOf(l), 1); if (!parkedById(id)) V1.parked.push(l); moved = true; }
      if (x.st === "postponed") { const ll = l || parkedById(id); if (ll && (ll.date || S.dates[id])) { ll.date = null; delete S.dates[id]; moved = true; } }
    }
    for (const l of V1.parked.slice()) { const x = S.life[l.id]; if (!x || (x.st !== "cancelled" && x.st !== "removed")) { V1.parked.splice(V1.parked.indexOf(l), 1); if (!launchById(l.id)) LAUNCHES.push(l); moved = true; } }
    return moved;
  }
  V1.reconcileLife = reconcile;
  AFTER.push(() => { if (reconcile()) render(); });

  const set = (l, st, extra = {}) => { S.life[l.id] = { st, at: toISO(TODAY), by: who(), ...extra }; };
  const goTo = (h) => { if (location.hash !== h) location.hash = h; };

  /* ── The menu: what to do with the whole launch, at the foot ── */
  const menu0 = V1.menu;
  V1.menu = (id, items, label) => {
    // A Viewer sees the launch, not its controls: only Linear, where their requests are.
    if (id === "launch" && !can()) return menu0(id, items.filter((it) => it.act === "v1LinOpen"), label).replace(/<button role="menuitem" data-act="v1SaveTpl"[^>]*>[^<]*<\/button>/, "");
    if (id !== "launch") return menu0(id, items, label);
    const l = launchById(parseRoute().id); if (!l) return menu0(id, items, label);
    const d = launchDate(l), extra = [{ sep: true }];
    if (d && !l.rollout && l.kind !== "festival") extra.push({ label: "Postpone", act: "v1LifeAsk", data: { id: l.id, k: "postpone" } });
    if (l.kind !== "festival") extra.push({ label: "Cancel launch", act: "v1LifeAsk", data: { id: l.id, k: "cancel" } });
    extra.push({ label: "Remove", act: "v1LifeAsk", data: { id: l.id, k: "remove" } });
    // Save as template belongs with the plan's own actions, above the line; postpone, cancel and remove sit at the foot.
    const html = menu0(id, [...items, ...extra], label), tpl = (html.match(/<button role="menuitem" data-act="v1SaveTpl"[^>]*>[^<]*<\/button>/) || [""])[0];
    if (!tpl) return html;
    const without = html.replace(tpl, ""), at = without.lastIndexOf("<hr>");
    return at < 0 ? html : without.slice(0, at) + tpl + without.slice(at);
  };

  /* ── Asking first: what each one does, in plain words, with a place to say why ── */
  ACT.v1LifeAsk = (el) => { S.menu = null; S.lifeAsk = { id: el.dataset.id, k: el.dataset.k, why: "" }; S.modal = { kind: "v1Life" }; };
  IN.v1LifeWhy = (el) => { S.lifeAsk.why = el.value.slice(0, 200); return false; };
  MODALS.v1Life = () => {
    const a = S.lifeAsk, l = launchById(a.id); if (!l) return "";
    const kit = kitFor(l), started = kit.filter((k) => k.lstate && !["Todo", "Backlog"].includes(k.lstate)).length, d = launchDate(l);
    const T = {
      postpone: [`Postpone ${l.name}?`, "It goes back to No date. Pick a new day when you know it.",
        [`The touchpoints stay, without dates; nothing is late while it has no day`, `Teams are told it's postponed${d ? ` from ${fmtDay(d)}` : ""}`, `Its place on the calendar and in the message budget frees up`], "Postpone", ""],
      cancel: [`Cancel ${l.name}?`, "It isn't happening. It's kept as a record and can be restored any time.",
        [`${plural(kit.length, "touchpoint")} stop${started ? `; ${plural(started, "is", "are")} already started, and their Linear requests are closed` : ""}`, "Teams are told it's cancelled", "It leaves the calendar, the budget and every list"], "Cancel launch", "ap-danger"],
      remove: [`Remove ${l.name}?`, `For a launch made by mistake. An admin can restore it for ${KEEP_DAYS} days, until ${fmtDay(addDays(TODAY, KEEP_DAYS))}.`,
        ["It and its plan leave every list", started ? `${plural(started, "touchpoint")} already started in Linear; their requests are closed` : "Nothing was started in Linear", "After 30 days it's gone for good"], "Remove", "ap-danger"],
    }[a.k];
    return `<div class="modal he-m lf-m" role="dialog" aria-modal="true" aria-label="${esc(T[0])}"><div class="modal-head"><div><b>${esc(T[0])}</b><span>${esc(T[1])}</span></div><button class="btn sm" data-act="closeModal">Keep it</button></div>
      <ul class="lf-what">${T[2].map((x) => `<li><i class="lf-b" aria-hidden="true"></i><span>${esc(x)}</span></li>`).join("")}</ul>
      <label class="lf-why"><span class="ap-fl">Why <span class="faint">· goes in its history${a.k === "remove" ? "" : " and to the teams"}</span></span><span class="nl-namef ev-in ap-in"><input class="nl-namei" data-in="v1LifeWhy" value="${esc(a.why)}" placeholder="${a.k === "postpone" ? "e.g. waiting on the pricing decision" : a.k === "cancel" ? "e.g. folded into the January release" : "e.g. made twice by mistake"}" aria-label="Why"></span></label>
      <div class="he-acts"><span class="grow"></span><button class="btn primary ${T[4]}" data-act="v1LifeDo">${esc(T[3])}</button></div></div>`;
  };
  ACT.v1LifeDo = () => {
    const a = S.lifeAsk, l = launchById(a.id); if (!l) return;
    const d = launchDate(l), why = (a.why || "").trim();
    S.modal = null;
    if (a.k === "postpone") {
      S.lifeUndo = { id: l.id, st: S.life[l.id] || null, date: d ? toISO(d) : null, raw: l.date };
      set(l, "postponed", { why, from: d ? toISO(d) : null }); l.date = null; delete S.dates[l.id];
      HOOKS.log(l.id, "date", `Postponed${d ? ` from ${fmtDay(d)}` : ""}; no date for now`, why);
      toast(`${l.name} postponed · no date for now`, { act: "v1LifeUndo", label: "Undo" });
    } else {
      S.lifeUndo = { id: l.id, st: S.life[l.id] || null };
      set(l, a.k === "cancel" ? "cancelled" : "removed", { why, from: d ? toISO(d) : null });
      HOOKS.log(l.id, "life", a.k === "cancel" ? "Cancelled the launch" : "Removed the launch", why);
      reconcile();
      toast(`${l.name} ${a.k === "cancel" ? "cancelled" : "removed"}`, { act: "v1LifeUndo", label: "Undo" });
      goTo("#/launches");
    }
  };
  ACT.v1LifeUndo = () => {
    const u = S.lifeUndo; if (!u) return;
    if (u.st) S.life[u.id] = u.st; else delete S.life[u.id];
    reconcile();
    const l = launchById(u.id);
    if (l && u.date) { S.dates[u.id] = u.date; l.date = u.raw; }
    if (l) { HOOKS.log(l.id, "life", "Undid that", ""); toast(`${l.name} is back`); goTo(`#/l/${l.id}`); }
    S.lifeUndo = null;
  };
  /* Restore: a cancelled or removed launch comes back as it was, with its plan. */
  ACT.v1LifeRestore = (el) => {
    const id = el.dataset.id, l = parkedById(id); if (!l) return;
    const x = S.life[id]; delete S.life[id]; reconcile();
    HOOKS.log(id, "life", `Restored the launch (it was ${x ? x.st : "away"})`, "");
    toast(`${l.name} restored`); goTo(`#/l/${id}`);
  };

  /* ── A launch that's away: its page says what happened, by whom, and how to bring it back ── */
  const launch0 = SCREENS.launch;
  SCREENS.launch = (r) => {
    if (!isV1()) return launch0(r);
    const p = !launchById(r.id) && parkedById(r.id);
    if (p) {
      const x = lifeOf(p.id) || {}, gone = x.st === "removed", until = x.at ? addDays(parseISO(x.at), KEEP_DAYS) : null;
      return `<div class="page v1p">${V1.head({ icon: p.icon, title: p.name, status: V1.st(gone ? "Removed" : "Cancelled", gone ? "bad" : "quiet"), meta: `${esc(levelName(levelOf(p)))}${x.from ? ` · was ${fmtDay(parseISO(x.from))}` : ""}` })}
        <section class="nl-card ap-empty lf-away"><span class="ap-ic">${icon(gone ? "x" : "clock", 18)}</span><b>${gone ? "This launch was removed" : "This launch was cancelled"}</b>
          <p>${esc(x.by || "Someone")} ${gone ? "removed" : "cancelled"} it on ${x.at ? fmtDay(parseISO(x.at)) : "an earlier day"}${x.why ? `: “${esc(x.why)}”` : "."}${gone && until ? ` It can be restored until ${fmtDay(until)}.` : " Restoring brings back its plan as it was."}</p>
          <span class="lf-acts">${can() ? `<button class="btn primary" data-act="v1LifeRestore" data-id="${p.id}">Restore</button>` : ""}<a class="btn" href="#/launches">Go to the Overview</a></span></section></div>`;
    }
    // An old link to a launch that isn't here at all is the not-found page, not the Overview.
    if (r.id && !launchById(r.id) && SCREENS.notfound) return SCREENS.notfound(r);
    let out = launch0(r);
    const l = launchById(r.id);
    if (l && typeof out === "string") out = out.replace(/(<div class="lo-st|<section class="card lo-st)/, (m) => checkIn(l) + m);
    return out;
  };

  /* ── After launch day: did it go out? ── */
  const passed = (l) => { const d = launchDate(l); return !!d && !l.rollout && l.kind !== "festival" && daysFrom(d, TODAY) > 0; };
  const unconfirmed = (l) => passed(l) && !(lifeOf(l.id) && lifeOf(l.id).st === "launched");
  V1.lifeUnconfirmed = unconfirmed;
  V1.lifeLaunched = (l) => !!(lifeOf(l.id) && lifeOf(l.id).st === "launched");
  function checkIn(l) {
    if (!unconfirmed(l)) return "";
    const d = launchDate(l);
    if (!can()) return `<section class="card lf-in"><span class="td-dot"></span><span class="grow"><b>Launch day was ${fmtDay(d)}</b><span>Waiting for the launch's owner to say whether it went out.</span></span></section>`;
    return `<section class="card lf-in"><span class="td-dot bad"></span><span class="grow"><b>${fmtDay(d)} has passed. Did it go out?</b><span>Say how it went so health stops counting down and results start from the right day.</span></span>
      <span class="lf-acts"><button class="btn sm primary" data-act="v1LifeOut" data-id="${l.id}">It went out</button><button class="btn sm" data-act="planEdit" data-id="${l.id}">It slipped: pick a day</button><button class="btn sm ghost" data-act="v1LifeAsk" data-id="${l.id}" data-k="cancel">It's cancelled</button></span></section>`;
  }
  ACT.v1LifeOut = (el) => {
    const l = launchById(el.dataset.id), d = launchDate(l);
    set(l, "launched", { from: toISO(d) });
    HOOKS.log(l.id, "life", `Confirmed it went out on ${fmtDay(d)}`, "");
    toast(`${l.name} is out · results count from ${fmtDay(d)}`);
  };
  // Health: a day that's gone without a word is a risk, and the first reason; once it's out, lateness before the day no longer counts.
  const health0 = V1.health;
  V1.health = (l) => {
    // The check is cached for the whole draw, so work on a copy rather than adding to the cached one each call.
    const h0 = health0(l), h = { ...h0, reasons: [...h0.reasons] };
    if (unconfirmed(l)) {
      h.reasons.unshift({ t: `Not confirmed out since ${fmtDay(launchDate(l))}`, href: `#/l/${l.id}` });
      if (h.status === "on") { h.status = "risk"; h.label = "At risk"; }
    } else if (V1.lifeLaunched(l)) {
      h.reasons = h.reasons.filter((x) => !/late in Linear/.test(x.t));
      h.status = h.reasons.some((x) => /below target/.test(x.t)) ? "risk" : "on"; h.label = h.status === "on" ? "Out" : "At risk";
    }
    return h;
  };

  /* ── Priority follows the size, unless someone set it by hand ── */
  const setPrio0 = ACT.v1SetPrio;
  ACT.v1SetPrio = (el) => { S.prioSet[el.dataset.id] = true; return setPrio0(el); };
  V1.prioLabel = (l) => {
    const p = V1.prioOf(l), lv = levelOf(l), def = lv && lv !== "festival" ? V1.prioOfLevel(lv) : null;
    return S.prioSet[l.id] && def && def !== p ? `${p} (set by hand; ${levelName(lv)} is ${def})` : p;
  };

  /* ── Changing the day or the size: what it does to the plan, before it's saved ── */
  function simulate(l, e) {
    const keep = { lv: S.levels[l.id], has: l.id in S.levels, dt: S.dates[l.id], hasD: l.id in S.dates, raw: l.date };
    try {
      if (l.kind !== "festival" && e.level) S.levels[l.id] = e.level;
      if (e.date) S.dates[l.id] = e.date;
      return kitForRaw(l);
    } finally {
      if (keep.has) S.levels[l.id] = keep.lv; else delete S.levels[l.id];
      if (keep.hasD) S.dates[l.id] = keep.dt; else delete S.dates[l.id];
      l.date = keep.raw;
    }
  }
  function diffOf(l, e) {
    const now = kitForRaw(l), next = simulate(l, e);
    const ids = new Set(next.map((k) => k.id));
    const gone = now.filter((k) => !ids.has(k.id)), was = new Set(now.map((k) => k.id)), added = next.filter((k) => !was.has(k.id));
    const started = gone.filter((k) => k.lstate && !["Todo", "Backlog"].includes(k.lstate));
    const d0 = launchDate(l), d1 = e.date ? parseISO(e.date) : d0, shift = d0 && d1 ? daysFrom(d0, d1) : 0;
    const moved = d0 && d1 && shift ? next.filter((k) => was.has(k.id)).length : 0;
    const lvChange = l.kind !== "festival" && e.level && e.level !== levelOf(l);
    const dayChange = !!e.date && (!d0 || toISO(d0) !== e.date);
    const prioTo = lvChange && !S.prioSet[l.id] ? V1.prioOfLevel(e.level) : null;
    return { gone, added, started, moved, shift, lvChange, dayChange, prioTo, prioFrom: V1.prioOf(l), none: !lvChange && !dayChange };
  }
  const planEdit0 = MODALS.planEdit;
  MODALS.planEdit = (m) => {
    let out = planEdit0(m);
    const e = S.planX.edit, l = e && launchById(e.id);
    if (!l || typeof out !== "string") return out;
    const x = diffOf(l, e);
    const line = (ic, tone, text) => `<li class="${tone}">${icon(ic, 14)}<span>${text}</span></li>`;
    const items = [];
    if (x.dayChange && x.moved) items.push(line("calendar", "", `${plural(x.moved, "date")} move ${Math.abs(x.shift)} day${Math.abs(x.shift) > 1 ? "s" : ""} ${x.shift > 0 ? "later" : "earlier"}`));
    if (x.dayChange && !launchDate(l)) items.push(line("calendar", "", "Every touchpoint gets its date from this day"));
    if (x.added.length) items.push(line("plus", "", `${plural(x.added.length, "touchpoint")} added: ${esc(x.added.slice(0, 3).map((k) => k.name).join(", "))}${x.added.length > 3 ? ` and ${x.added.length - 3} more` : ""}`));
    if (x.gone.length) items.push(line("x", x.started.length ? "bad" : "", `${plural(x.gone.length, "touchpoint")} removed${x.started.length ? `; ${x.started.length} of them already started, and their Linear requests close` : ""}`));
    if (x.prioTo && x.prioTo !== x.prioFrom) items.push(line("flag", "", `Priority goes from ${x.prioFrom} to ${x.prioTo}, as the playbook has it for this size`));
    else if (x.lvChange && S.prioSet[l.id]) items.push(line("flag", "", `Priority stays ${x.prioFrom}: it was set by hand`));
    const box = x.none ? `<p class="pe-diff-none faint">Change the day or the size to see what it does to the plan.</p>`
      : `<div class="pe-diff"><b>What this changes</b><ul>${items.join("") || line("check", "", "Nothing in the plan changes")}</ul>${x.started.length ? `<p class="faint">Started work isn't lost: it stays in its team's Linear, closed, and Undo brings it back here.</p>` : ""}</div>`;
    const label = x.none ? "No changes" : x.started.length ? `Save and close ${plural(x.started.length, "request")}` : "Save";
    out = out.replace(/(<div class="row" style="justify-content:flex-end;gap:8px;margin-top:14px">)/, `${box}$1`)
      .replace(/<button class="btn primary" data-act="planSave">[^<]*<\/button>/, `<button class="btn primary ${x.started.length ? "ap-danger" : ""}" data-act="planSave" ${x.none ? "disabled" : ""}>${label}</button>`);
    return out;
  };
  const save0 = ACT.planSave;
  ACT.planSave = (el) => {
    const e = S.planX.edit, l = launchById(e.id);
    const x = diffOf(l, e); if (x.none) { S.modal = null; return; }
    const d0 = launchDate(l);
    S.planUndo = { id: l.id, date: d0 ? toISO(d0) : null, hadD: l.id in S.dates, dt: S.dates[l.id], raw: l.date, hasLv: l.id in S.levels, lv: S.levels[l.id], prio: V1.prioOf(l), life: S.life[l.id] || null };
    save0(el);
    if (x.prioTo && x.prioTo !== x.prioFrom) { S.prio.p[l.id] = x.prioTo; HOOKS.log(l.id, "priority", `Priority followed the size: ${x.prioFrom} to ${x.prioTo}`, ""); }
    // A new day for a postponed or passed launch starts its life again.
    if (x.dayChange && lifeOf(l.id) && ["postponed", "launched"].includes(lifeOf(l.id).st)) delete S.life[l.id];
    const bits = [x.dayChange ? `day ${fmtDay(parseISO(e.date))}` : "", x.lvChange ? levelName(e.level) : "", x.gone.length ? `${x.gone.length} removed` : "", x.added.length ? `${x.added.length} added` : ""].filter(Boolean);
    toast(`${l.name}: ${bits.join(" · ")}`, { act: "v1PlanUndo", label: "Undo" });
  };
  ACT.v1PlanUndo = () => {
    const u = S.planUndo; if (!u) return; const l = launchById(u.id); if (!l) return;
    if (u.hadD) S.dates[u.id] = u.dt; else delete S.dates[u.id];
    l.date = u.raw;
    if (u.hasLv) S.levels[u.id] = u.lv; else delete S.levels[u.id];
    S.prio.p[u.id] = u.prio;
    if (u.life) S.life[u.id] = u.life; else delete S.life[u.id];
    HOOKS.log(u.id, "date", "Undid the day and size change", "");
    toast(`${l.name}: back as it was`); S.planUndo = null;
  };
})();
