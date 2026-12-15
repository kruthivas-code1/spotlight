/* 15 Dec: Edit stages, in the side panel's look. One way out (Cancel, or Esc), Save at the foot. Each stage shows its
   one line (the words under its heading on the page), when it starts as "14 days · before launch", and how many
   touchpoints it holds. What would go wrong is said on the row and holds Save: no name, two stages starting the same
   day, and an order that doesn't follow the days (one click sorts it). Removing a stage says where its touchpoints go. */
(() => {
  if (typeof V1 === "undefined" || !MODALS.v1CpMgr) return;
  const LVN = { big: "Big launch", feature: "Feature", improvement: "Improvement", festival: "Festival" };
  const kindOf = (c) => (c.team ? "team" : c.day == null ? "start" : c.day < 0 ? "before" : c.day === 0 ? "on" : "after");
  const t0 = (c) => (c.day == null ? -1e9 : c.day);
  // Which stage each touchpoint lands in with the draft: the last timed stage whose start is on or before its day.
  const land = (lv, L) => {
    const ts = L.filter((c) => !c.team).sort((a, b) => t0(a) - t0(b)), team = L.find((c) => c.team), n = {};
    for (const k of V1.pbLevelItems ? V1.pbLevelItems(lv) : []) {
      const c = V1.cat(k); let id;
      if ((c.team || V1.isInt(k)) && team) id = team.id;
      else { let pick = ts[0]; for (const s of ts) if (t0(s) <= c.out) pick = s; id = pick && pick.id; }
      if (id) n[id] = (n[id] || 0) + 1;
    }
    return n;
  };
  const problems = (L) => {
    const p = {}, seen = {};
    L.forEach((c) => {
      if (!c.name.trim()) { p[c.id] = "Give it a name"; return; }
      if (c.team) return;
      const k = c.day ?? "start";
      if (seen[k]) p[c.id] = `Starts the same day as ${seen[k].name.trim() || "another stage"}`; else seen[k] = c;
    });
    const ts = L.filter((c) => !c.team);
    const bad = ts.findIndex((c, i) => i > 0 && t0(c) < t0(ts[i - 1]));
    return { row: p, order: bad > 0 ? `${ts[bad].name.trim() || "A stage"} starts before ${ts[bad - 1].name.trim() || "the one above it"}, but sits below it` : "" };
  };
  ACT.v1CmSort = () => { const L = S.cpMgr.list, team = L.filter((c) => c.team), ts = L.filter((c) => !c.team).sort((a, b) => t0(a) - t0(b)); S.cpMgr.list = [...ts, ...team]; };
  IN.v1CmOut = (el) => IN.v1CmKind(el);
  IN.v1CmName = (el) => { S.cpMgr.list[Number(el.dataset.i)].name = el.value; return true; };
  IN.v1CmNote = (el) => { S.cpMgr.list[Number(el.dataset.i)].note = el.value; };

  MODALS.v1CpMgr = () => {
    const m = S.cpMgr, L = m.list, hasTeam = L.some((c) => c.team), counts = land(m.lv, L), pr = problems(L);
    const timed = L.filter((c) => !c.team).length;
    // If a stage went, where its touchpoints would land.
    const goesTo = (c) => { if (!counts[c.id]) return ""; const rest = L.filter((x) => x !== c), n = land(m.lv, rest), to = rest.find((x) => (n[x.id] || 0) > (counts[x.id] || 0)); return to ? to.name.trim() : ""; };
    const opts = (c) => [["start", "From the start"], ["before", "days before launch"], ["on", "On launch day"], ["after", "days after launch"], ...(!hasTeam || c.team ? [["team", "For the teams"]] : [])];
    const rowH = (c, i) => {
      const k = kindOf(c), n = counts[c.id] || 0, to = goesTo(c), err = pr.row[c.id];
      return `<li class="cm2-r cm3-r ${m.focus === c.id ? "on" : ""} ${err ? "bad" : ""}" draggable="true" data-i="${i}">
        <span class="cm2-h" aria-hidden="true">${icon("grip", 14)}</span>
        <span class="cm3-f">
          <input class="input cm3-n" value="${esc(c.name)}" data-in="v1CmName" data-i="${i}" placeholder="Name, e.g. Early access" aria-label="Stage name" ${m.focus === c.id && c.isNew ? "autofocus" : ""}>
          <input class="input cm3-note" value="${esc(c.note || "")}" data-in="v1CmNote" data-i="${i}" placeholder="One line under its heading, e.g. Say something is coming" aria-label="${esc(c.name || "Stage")}: one line">
          <span class="cm3-cap">${err ? `<span class="cm3-err">${esc(err)}</span>` : `${plural(n, "touchpoint")}`}</span>
        </span>
        <span class="cm3-w">${k === "before" || k === "after" ? `<input class="input re-n" type="number" min="1" max="90" value="${Math.abs(c.day)}" data-in="v1CmDays" data-i="${i}" aria-label="Days">` : ""}
          <label class="v1-role cm3-sel"><select data-in="v1CmOut" data-i="${i}" aria-label="Starts">${opts(c).map(([v, t]) => `<option value="${v}" ${k === v ? "selected" : ""}>${t}</option>`).join("")}</select>${icon("chevD", 14)}</label></span>
        <button class="cm2-x" data-act="v1CmRemove" data-i="${i}" ${!c.team && timed <= 1 ? "disabled" : ""} aria-label="Remove ${esc(c.name || "stage")}">${icon("x", 14)}<span class="tip" role="tooltip">${!c.team && timed <= 1 ? "A size needs one stage" : n ? `Remove · its ${plural(n, "touchpoint")} move to ${esc(to || "the next stage")}` : "Remove"}</span></button></li>`;
    };
    const why = Object.values(pr.row)[0] || pr.order;
    return `<div class="modal cm2 cm3" role="dialog" aria-modal="true" aria-label="Stages, ${esc(LVN[m.lv] || m.lv)}" style="width:min(680px,100%)">
      <div class="modal-head"><div><b>Stages · ${esc(LVN[m.lv] || m.lv)}</b><span>The headings on Set the rules. A touchpoint sits in the stage its day falls in.</span></div></div>
      <div class="modal-body cm3-b">
        ${pr.order ? `<div class="cm3-warn"><span>${esc(pr.order)}.</span><button class="btn sm" data-act="v1CmSort">Sort by day</button></div>` : ""}
        <div class="cm3-head" aria-hidden="true"><span></span><span>Stage</span><span>Starts</span><span></span></div>
        <ol class="cm2-l cm3-l">${L.map(rowH).join("")}</ol>
        <button class="cm3-add" data-act="v1CmAdd">${icon("plus", 14)} Add stage</button>
      </div>
      <div class="cm-foot"><span class="cm3-why ${why ? "" : "hint"}">${why ? esc(why) : "Drag to reorder"}</span><span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary ${why ? "n3-wait" : ""}" data-act="v1CmSave">Save</button></div>
    </div>`;
  };
  const save0 = ACT.v1CmSave;
  ACT.v1CmSave = (el) => {
    const L = S.cpMgr.list.filter((c) => !(c.isNew && !c.name.trim() && !(c.note || "").trim())), pr = problems(L), why = Object.values(pr.row)[0] || pr.order;
    if (why) { toast(why); return; }
    return save0(el);
  };
})();
