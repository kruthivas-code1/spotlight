/* Calendar events of our own: a summit, a PR moment, a holiday, a quiet day with no launches.
   Two flows: people with access (leadership, marketing leads, PR) add an event straight to the calendar and review
   suggestions; everyone else suggests one, which waits, dashed and marked Pending, until someone with access approves it.
   Approved events count like festivals: the launch-day card and the best-day pick both see them. */
(() => {
  const TYPES = {
    event: ["Our event", "A summit, webinar or meetup"],
    pr: ["PR moment", "Press, an interview, an announcement"],
    holiday: ["Holiday", "The office is closed, or a local holiday"],
    quiet: ["Quiet day", "No launches on these days"],
  };
  const REGIONS = ["US", "EU", "UK", "India"];
  V1.EV_TYPES = TYPES;
  V1.EV_ACCESS = "Leadership, marketing leads and PR";
  // Sample data only (labelled sample in the ⌘K data switch); an empty Spotlight starts with none.
  const SAMPLE = [
    { id: "ev-summit", name: "Emergent Summit", type: "event", from: "2026-12-10", to: "2026-12-10", where: "Everywhere", note: "Keynote at 10am PT, streamed.", status: "approved", by: "Leadership" },
    { id: "ev-freeze", name: "Year-end freeze", type: "quiet", from: "2026-12-21", to: "2026-12-23", where: "Everywhere", note: "Nothing ships while the team is out.", status: "approved", by: "Leadership" },
    { id: "ev-tc", name: "TechCrunch interview", type: "pr", from: "2026-12-03", to: "2026-12-03", where: "US", note: "Embargo until 9am ET.", status: "pending", by: "Marketing" },
  ];
  S.events = Array.isArray(store.get("events")) ? store.get("events") : EMPTY ? [] : SAMPLE.map((e) => ({ ...e }));
  S.evRole = ["editor", "viewer"].includes(store.get("evRole")) ? store.get("evRole") : "editor";
  const save = () => store.set("events", S.events);
  const can = () => S.evRole === "editor";
  V1.evCan = can;
  const end = (e) => e.to && e.to >= e.from ? e.to : e.from;
  const covers = (e, iso) => e.from <= iso && iso <= end(e);
  const pending = () => S.events.filter((e) => e.status === "pending");
  const span = (e) => { const a = parseISO(e.from), b = parseISO(end(e)); return e.from === end(e) ? fmtDay(a) : `${fmtDay(a)} to ${fmtDay(b)}`; };

  /* For the calendars: what's on a day, pending ones included (drawn dashed). */
  V1.eventsOn = (d) => { const iso = toISO(d); return S.events.filter((e) => e.status !== "declined" && covers(e, iso)).map((e) => ({ date: iso, name: e.name, where: e.where, custom: true, type: e.type, pending: e.status === "pending", id: e.id })); };
  /* For judging a day: approved events only, shaped like festivals, dated at the event's closest day. */
  V1.eventsNear = (d, within = 7) => S.events.filter((e) => e.status === "approved").map((e) => {
    const a = parseISO(e.from), b = parseISO(end(e)), c = daysFrom(a, d) < 0 ? a : daysFrom(b, d) > 0 ? b : d;
    return { date: toISO(c), name: e.name, where: e.where, custom: true, type: e.type, id: e.id };
  }).filter((f) => Math.abs(daysFrom(d, parseISO(f.date))) <= within);
  /* Festivals and our events together, closest first; a quiet day on the day itself leads. */
  V1.datedNear = (d, within = 7) => [...festivalsNear(d, within), ...V1.eventsNear(d, within)].sort((x, y) => {
    const dx = Math.abs(daysFrom(d, parseISO(x.date))), dy = Math.abs(daysFrom(d, parseISO(y.date)));
    return dx - dy || (y.type === "quiet") - (x.type === "quiet");
  });

  /* A chip on a calendar day. In the launch-day picker the day itself is the button, so the chip stays a span. */
  V1.datedChip = (f, pick = false) => {
    if (!f.custom) return `<span class="mg-chip f" title="${esc(f.name)} · ${esc(f.where)}"><i></i><span class="mg-t">${esc(f.name)}</span></span>`;
    const cls = `mg-chip e ${f.type}${f.pending ? " pend" : ""}`, tip = `${esc(f.name)} · ${TYPES[f.type][0]}${f.pending ? " · waiting for review" : ""}`;
    const inner = `<i></i><span class="mg-t">${esc(f.name)}${f.pending ? " · Pending" : ""}</span>`;
    return pick ? `<span class="${cls}" title="${tip}">${inner}</span>` : `<button class="${cls}" data-act="v1EvOpen" data-id="${f.id}" title="${tip}">${inner}</button>`;
  };

  /* The calendar's own buttons, for admins only: add an event, and what's waiting for review. */
  V1.evHead = () => {
    const n = pending().length;
    // Adding an event is the admins' job only: editors run launches, admins keep the calendar's events.
    return can() && S.pbRole === "admin"
      ? `${n && S.pbRole === "admin" ? `<button class="btn sm ev-rev" data-act="v1EvRev">${plural(n, "event")} to review</button>` : ""}<button class="btn sm" data-act="v1EvNew">${icon("plus", 14)} Add event</button>`
      : ""; // adding is the admins' job: a member gets no button here, only the quiet suggest link in the key
  };
  // Members can still tell the admins about an event; it waits for review before it shows.
  // A viewer only looks, so there is nothing to add or suggest from the calendar.
  V1.evSuggest = () => "";

  const blank = () => ({ id: null, name: "", type: "event", from: "", to: "", where: "Everywhere", note: "" });
  ACT.v1EvNew = () => { if (S.pbRole !== "admin") { toast("Only admins add events"); return; } S.evDraft = blank(); S.modal = { kind: "v1Ev" }; };
  ACT.v1EvOpen = (el, e) => {
    e?.preventDefault?.(); e?.stopPropagation?.();
    const ev = S.events.find((x) => x.id === el.dataset.id); if (!ev) return false;
    if (can()) { S.evDraft = { ...ev }; S.modal = { kind: "v1Ev" }; } else S.modal = { kind: "v1EvView", id: ev.id };
  };
  ACT.v1EvRev = () => { S.modal = { kind: "v1EvRev" }; };

  const regionsOf = (w) => (w === "Everywhere" ? [] : w.split(" · "));
  const typeCards = (d) => `<div class="ev-types" role="radiogroup" aria-label="Type">${Object.entries(TYPES).map(([k, [name, sub]]) => `<button class="ev-type ${d.type === k ? "on" : ""} ${k}" role="radio" aria-checked="${d.type === k}" data-act="v1EvType" data-v="${k}"><span class="nl-radio ${d.type === k ? "on" : ""}" aria-hidden="true"></span><span class="grow"><b>${name}</b><span>${sub}</span></span></button>`).join("")}</div>`;
  const regionChips = (d) => { const rs = regionsOf(d.where); return `<div class="n3-chips">
      <button class="n3-chip ${d.where === "Everywhere" ? "on" : ""}" role="radio" aria-checked="${d.where === "Everywhere"}" data-act="v1EvWhere" data-v="Everywhere"><span class="nl-radio ${d.where === "Everywhere" ? "on" : ""}" aria-hidden="true"></span><span>Everywhere</span></button>
      ${REGIONS.map((g) => `<button class="n3-chip ${rs.includes(g) ? "on" : ""}" role="checkbox" aria-checked="${rs.includes(g)}" data-act="v1EvWhere" data-v="${g}"><span class="nl-box ${rs.includes(g) ? "on" : ""}" aria-hidden="true">${rs.includes(g) ? icon("check", 12) : ""}</span><span>${g}</span></button>`).join("")}</div>`; };

  MODALS.v1Ev = () => {
    const d = S.evDraft || blank(), editing = !!d.id, mine = can();
    const title = editing ? "Edit event" : mine ? "Add an event" : "Suggest an event";
    const sub = mine ? "It goes on everyone's calendar, and launch days near it are flagged." : `${V1.EV_ACCESS} review suggestions. It shows on the calendar once approved.`;
    return `<div class="modal ev-m" role="dialog" aria-modal="true" aria-label="${title}">
      <div class="modal-head"><div><b>${title}</b><span>${sub}</span></div><button class="btn sm" data-act="closeModal">Close</button></div>
      <div class="modal-body ev-body">
        <label class="ev-f"><span class="ev-l">Name</span><span class="nl-namef ev-in"><input class="nl-namei" data-in="v1EvName" maxlength="48" value="${esc(d.name)}" placeholder="e.g. Emergent Summit"></span></label>
        <div class="ev-f"><span class="ev-l">Type</span>${typeCards(d)}</div>
        <div class="ev-f"><span class="ev-l">When</span><div class="ev-dates">
          <label><span>From</span><span class="nl-namef ev-in"><input type="date" class="nl-namei" data-in="v1EvFrom" value="${d.from}" min="${toISO(TODAY)}"></span></label>
          <label><span>To <i>(optional)</i></span><span class="nl-namef ev-in"><input type="date" class="nl-namei" data-in="v1EvTo" value="${d.to && d.to !== d.from ? d.to : ""}" min="${d.from || toISO(TODAY)}"></span></label>
        </div></div>
        <div class="ev-f"><span class="ev-l">Where</span>${regionChips(d)}</div>
        <label class="ev-f"><span class="ev-l">Note <i>(optional)</i></span><span class="nl-namef ev-in ev-ta"><textarea class="nl-namei" data-in="v1EvNote" rows="2" maxlength="160" placeholder="Anything launch owners should know">${esc(d.note)}</textarea></span></label>
      </div>
      <div class="ev-foot">${editing ? `<button class="btn sm ev-del" data-act="v1EvDel" data-id="${d.id}">Remove</button>` : ""}<span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="v1EvSave">${editing ? "Save" : mine ? "Add to calendar" : "Send for review"}</button></div>
    </div>`;
  };
  IN.v1EvName = (el) => { S.evDraft.name = el.value; return false; };
  IN.v1EvNote = (el) => { S.evDraft.note = el.value; return false; };
  IN.v1EvFrom = (el) => { S.evDraft.from = el.value; if (S.evDraft.to && S.evDraft.to < el.value) S.evDraft.to = ""; return true; };
  IN.v1EvTo = (el) => { S.evDraft.to = el.value; return false; };
  ACT.v1EvType = (el) => { S.evDraft.type = el.dataset.v; };
  ACT.v1EvWhere = (el) => {
    const v = el.dataset.v, d = S.evDraft;
    if (v === "Everywhere") { d.where = "Everywhere"; return; }
    const rs = new Set(regionsOf(d.where)); rs.has(v) ? rs.delete(v) : rs.add(v);
    d.where = rs.size ? REGIONS.filter((g) => rs.has(g)).join(" · ") : "Everywhere";
  };
  ACT.v1EvSave = () => {
    const d = S.evDraft;
    if (!d.name.trim() || !d.from) { toast(!d.name.trim() ? "Give it a name" : "Pick the day it starts"); return false; }
    const ev = { ...d, name: d.name.trim(), to: d.to && d.to > d.from ? d.to : d.from };
    if (d.id) { S.events = S.events.map((x) => (x.id === d.id ? { ...x, ...ev } : x)); toast("Event saved"); }
    else { ev.id = `ev-${Date.now().toString(36)}`; ev.status = can() ? "approved" : "pending"; ev.by = (S.me && S.me.name.trim()) || "You"; ev.mine = true; S.events = [...S.events, ev]; toast(can() ? `${ev.name} is on the calendar` : "Sent for review. It shows as Pending until it's approved"); }
    save(); S.modal = null; S.evDraft = null;
  };
  ACT.v1EvDel = (el) => { S.events = S.events.filter((x) => x.id !== el.dataset.id); save(); S.modal = null; toast("Event removed"); };

  /* Without access: an event's details; your own suggestion can be withdrawn while it waits. */
  MODALS.v1EvView = (m) => {
    const e = S.events.find((x) => x.id === m.id); if (!e) return "";
    const own = e.status === "pending" && (e.mine || e.by === "You");
    return `<div class="modal ev-m sm" role="dialog" aria-modal="true" aria-label="${esc(e.name)}">
      <div class="modal-head"><div><b>${esc(e.name)}</b><span>${TYPES[e.type][0]}${e.status === "pending" ? " · waiting for review" : ""}</span></div><button class="btn sm" data-act="closeModal">Close</button></div>
      <div class="modal-body ev-body"><dl class="ev-dl"><dt>When</dt><dd>${span(e)}</dd><dt>Where</dt><dd>${esc(e.where)}</dd>${e.note ? `<dt>Note</dt><dd>${esc(e.note)}</dd>` : ""}<dt>Added by</dt><dd>${esc(e.by)}</dd></dl>
        ${e.status === "pending" ? "" : `<p class="ev-hint">Only ${V1.EV_ACCESS.toLowerCase()} can change it.</p>`}</div>
      ${own ? `<div class="ev-foot"><span class="grow"></span><button class="btn" data-act="v1EvDel" data-id="${e.id}">Withdraw</button></div>` : ""}
    </div>`;
  };

  /* With access: suggestions waiting for a yes or no. */
  MODALS.v1EvRev = () => {
    const ps = pending();
    return `<div class="modal ev-m" role="dialog" aria-modal="true" aria-label="Events to review">
      <div class="modal-head"><div><b>Events to review</b><span>Suggested by people without access. Approved ones go on everyone's calendar.</span></div><button class="btn sm" data-act="closeModal">Close</button></div>
      <div class="modal-body ev-body">${ps.length ? `<ul class="ev-rl">${ps.map((e) => `<li class="ev-r">
          <span class="ev-rt ${e.type}"><i></i>${TYPES[e.type][0]}</span>
          <span class="grow"><b>${esc(e.name)}</b><span>${span(e)} · ${esc(e.where)} · suggested by ${esc(e.by)}</span>${e.note ? `<span class="ev-rn">${esc(e.note)}</span>` : ""}</span>
          <span class="ev-ra"><button class="btn sm" data-act="v1EvNo" data-id="${e.id}">Turn down</button><button class="btn sm primary" data-act="v1EvYes" data-id="${e.id}">Approve</button></span></li>`).join("")}</ul>`
        : `<p class="ev-empty">${icon("check", 16)} Nothing waiting. New suggestions show here.</p>`}</div>
    </div>`;
  };
  const decide = (id, status) => { const e = S.events.find((x) => x.id === id); if (!e) return; e.status = status; save(); toast(status === "approved" ? `${e.name} is on the calendar` : `${e.name} turned down`); if (!pending().length) S.modal = null; };
  ACT.v1EvYes = (el) => decide(el.dataset.id, "approved");
  ACT.v1EvNo = (el) => decide(el.dataset.id, "declined");
})();
