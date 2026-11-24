/* 1 · Plan: what needs doing (rules, clashes, late kit, results, the brief) beside every date in order. */
(() => {
  S.planX ||= { sent: {}, edit: null };
  const BRIEF_BEFORE = { big: 14, feature: 7, improvement: 3 };

  const briefingDay = (l) => {
    if (l.kind === "festival") return null;
    const d = launchDate(l);
    const b = BRIEF_BEFORE[levelOf(l) || "feature"];
    return { before: b, date: d ? addDays(d, -b) : null };
  };
  const gone = (d) => d && daysFrom(d, TODAY) > 0;

  function datesList(l) {
    const d = launchDate(l);
    const kit = kitFor(l);
    const rows = kit.map((k) => ({ date: k.due, before: k.before, title: `${k.name} ready`, who: k.owner, chip: k.late ? "Late" : k.status === "approved" ? "Done" : "" }));
    const br = briefingDay(l);
    if (br) {
      const missed = gone(br.date) && !S.planX.sent[l.id];
      rows.push({ date: br.date, before: br.before, title: "Briefing with the product manager, Support and Marketing", who: "", chip: missed ? "Missed" : S.planX.sent[l.id] ? "Done" : "" });
    }
    if (levelOf(l) === "big") {
      const td = d ? addDays(d, -14) : null;
      const ready = ["teaser-card", "teaser-email"].every((id) => (S.kit[`${l.id}:${id}`] || {}).status === "approved");
      rows.push({ date: td, before: 14, title: "Teaser card, Teaser email", who: "", chip: gone(td) && !ready ? "Missed" : "", send: true });
    }
    if (d) rows.push({ date: d, before: 0, title: "Launch day", who: l.rollout ? `Rolling out, at ${l.rollout}` : "Everyone who has it", chip: "", launch: true });
    if (d) rows.sort((a, b) => a.date - b.date || (a.chip === "Missed") - (b.chip === "Missed"));
    else rows.sort((a, b) => b.before - a.before);
    let todayDone = !d;
    return rows.map((r) => {
      let pre = "";
      if (!todayDone && daysFrom(TODAY, r.date) >= 0) { todayDone = true; pre = `<div class="pl-today"><span>Today</span><i></i></div>`; }
      const when = d ? fmtDay(r.date) : r.before ? `${r.before} days before` : "Launch day";
      const chip = r.chip === "Late" || r.chip === "Missed" ? `<span class="chip late">${r.chip}</span>` : r.chip === "Done" ? `<span class="chip">Done</span>` : "";
      const past = d && daysFrom(r.date, TODAY) > 0;
      return `${pre}<div class="pl-date ${past ? "past" : ""} ${r.launch ? "launch" : ""}">
        <span class="when tnum">${when}</span>
        <span class="what"><b>${esc(r.title)}</b>${r.who ? `<span>${esc(r.who)}</span>` : ""}</span>${chip}</div>`;
    }).join("") + (todayDone ? "" : `<div class="pl-today"><span>Today</span><i></i></div>`);
  }

  function clashBox(l) {
    const c = conflictFor(l);
    if (!c || c.resolved) return c && c.resolved ? `<div class="box quiet pl-ok">${icon("check", 16)}<span>${esc(c.launches.map((x) => x.name).join(", then "))} on ${fmtDay(c.date)}. Each user sees ${esc(c.launches[0].name)} first.</span></div>` : "";
    const next = addDays(c.date, 1);
    const opts = [
      ...c.launches.map((x) => `<button class="pl-opt" data-act="planMove" data-id="${x.id}" data-to="${toISO(next)}">Move ${esc(x.name)} to ${fmtDay(next)}</button>`),
      ...c.launches.map((x) => `<button class="pl-opt" data-act="planFirst" data-iso="${c.iso}" data-id="${x.id}">Keep both, ${esc(x.name)} first</button>`),
    ];
    return `<div class="box late pl-clash"><h4>${c.launches.length} launches on ${fmtDay(c.date)}</h4>
      <ul><li>Each user sees one launch a day. Move one, or keep both and choose who goes first.</li></ul>
      <div class="pl-opts">${opts.join("")}</div></div>`;
  }

  function watchOut(l) {
    const d = launchDate(l);
    const items = [];
    const late = lateItems(l).length;
    if (late) items.push(`${late} steps' days have gone. Do them now, skip them, or move the date.`);
    const br = briefingDay(l);
    if (br && gone(br.date) && !S.planX.sent[l.id]) items.push("The briefing's day has gone. Book it now, so Support and Marketing hear before users do.");
    if (l.rollout) items.push(`Rolling out, at ${l.rollout}. Until it reaches 100%, only the users who have it hear about it.`);
    if (!d && !l.rollout) items.push("No date yet. The kit's dates count back from launch day once it has one.");
    for (const f of festivalsNear(d)) {
      const n = daysFrom(d, parseISO(f.date));
      const rel = n === 0 ? "on the same day" : n > 0 ? `${n} days after` : `${-n} days before`;
      const nm = f.name.includes("(") ? f.name : `${f.name} (${f.where})`;
      items.push(l.kind === "festival" ? `${nm} ${rel}: the season this kit dresses up for.` : `${nm} ${rel}: a chance for a festive launch, or days to keep clear.`);
    }
    if (!items.length) return "";
    return `<div class="box warn"><h4>Watch out</h4><ul>${items.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>`;
  }

  function lateBox(l) {
    const late = lateItems(l);
    if (!late.length) return "";
    return `<div class="box late pl-late"><h4>${plural(late.length, "kit item")} need${late.length === 1 ? "s" : ""} you</h4>
      ${late.map((k) => `<a class="pl-late-row" href="#/l/${l.id}/kit/${k.id}"><b>${esc(k.name)}</b><span>Late since ${fmtDay(k.due)} · ${esc(k.owner)}</span></a>`).join("")}</div>`;
  }

  function results(l) {
    const r = RESULTS[l.id];
    if (!r) return "";
    const below = r.metrics.filter((m) => m.value != null && m.value < m.target);
    const bars = r.metrics.map((m) => {
      const has = m.value != null;
      const low = has && m.value < m.target;
      return `<div class="pl-metric">
        <div class="row"><span class="grow">${esc(m.name)} <span class="muted">· scope ${m.scope}</span></span>
          <span class="tnum ${has ? (low ? "late-ink" : "good-ink") : "muted"}">${has ? `${m.value}% / ${m.target}%` : `At ${esc(m.at)}`}</span></div>
        <div class="pl-bar"><i class="${low ? "low" : "ok"}" style="width:${has ? m.value : 0}%"></i><b style="left:${m.target}%"></b></div></div>`;
    }).join("");
    return `<div class="pl-results">
      <div class="row"><h3 class="grow">Results so far</h3><span class="muted" style="font-size:13px">Day ${r.day} · example numbers</span></div>
      ${below.length ? `<div class="box late"><h4>Below target on ${below.length}</h4><ul>${below.map((m) => `<li>${esc(m.name)}: ${m.value}% against ${m.target}%, at ${esc(m.at)}.</li>`).join("")}</ul>
        <p style="margin-top:8px;font-size:13px">Claude flagged it and logged it in STATUS on ${esc(r.flaggedOn)}.</p></div>` : ""}
      ${bars}</div>`;
  }

  function brief(l) {
    if (l.kind === "festival") return "";
    const kit = kitFor(l);
    const br = briefingDay(l);
    const col = (team) => {
      const ks = kit.filter((k) => k.team === team);
      return `<div class="pl-team"><h4>${team}</h4>${ks.length ? ks.map((k) => `<a class="row" href="#/l/${l.id}/kit/${k.id}"><span class="grow">${esc(k.name)}</span><span class="tnum ${k.late ? "late-ink" : "muted"}">${k.due ? fmtDay(k.due) : `${k.before} days before`}</span></a>`).join("") : `<p class="muted">Nothing for ${team} at this level.</p>`}</div>`;
    };
    const sent = S.planX.sent[l.id];
    return `<div class="pl-brief">
      <div class="row" style="align-items:flex-start"><div class="grow"><h3>Brief Support and Marketing</h3>
        <p class="muted" style="font-size:13px">Briefing ${br.date ? fmtDay(br.date) : `${br.before} days before`} · What each team does for this launch, so they can do their part.</p></div>
        <button class="btn ${sent ? "" : "primary"} sm" data-act="planBrief" data-id="${l.id}">${sent ? `${icon("check", 14)} Sent · Send again` : "Send the brief"}</button></div>
      <div class="pl-teams">${col("Support")}${col("Marketing")}</div></div>`;
  }

  TABS.plan = (l) => {
    const p = l.planned || {};
    const noLevel = l.kind !== "festival" && !levelOf(l);
    return `<div class="lp-grid">
      <section class="card lp-card">
        <div class="card-head"><div><h2>What needs doing</h2><p>From the rules, the plan and the kit. Fix these first.</p></div>
          <button class="btn" data-act="planEdit" data-id="${l.id}">Edit day or level</button></div>
        <div class="lp-body pl-body" data-scroll="plan:${l.id}">
          <div class="box quiet pl-claude">${icon("wand", 16)}<div><b>Plan started by Claude</b>
            <p>When it was prioritised in Sprint ${p.sprint} in Linear, ${esc(p.on)}. ${l.kind === "festival" ? "Festival kit and dates" : "Level, assets and briefing"} planned from it.</p></div></div>
          ${noLevel ? `<div class="box warn"><h4>Level to decide</h4><ul><li>Take the level test: its level decides which touchpoints and kit items it gets. Until then it's planned as a Feature.</li></ul>
            <button class="btn sm" style="margin-top:10px" data-act="planEdit" data-id="${l.id}">Take the level test</button></div>` : ""}
          ${clashBox(l)}
          ${results(l)}
          ${watchOut(l)}
          ${lateBox(l)}
          ${brief(l)}
          ${hook("planExtra", l) || ""}
        </div>
        <div class="lp-foot"><a class="btn primary lg" href="#/l/${l.id}/assets">Next: its shared assets</a></div>
      </section>
      <section class="card lp-card pl-dates">
        <div class="card-head"><div><h2>Dates</h2><p>Every asset, the briefing and each touchpoint, in order.</p></div></div>
        <div class="lp-body" data-scroll="dates:${l.id}">${datesList(l)}</div>
      </section>
    </div>`;
  };

  ACT.planMove = (el) => {
    const l = launchById(el.dataset.id), from = launchDate(l);
    S.dates[el.dataset.id] = el.dataset.to; toast(`${l.name} moved to ${fmtDay(parseISO(el.dataset.to))}`);
    hook("log", l.id, "date", `Moved launch day from ${fmtDay(from)} to ${fmtDay(parseISO(el.dataset.to))}`, "Two launches on one day");
  };
  ACT.planFirst = (el) => {
    const l = launchById(el.dataset.id);
    S.resolved[el.dataset.iso] = el.dataset.id; toast(`${l.name} goes first`);
    for (const x of LAUNCHES.filter((x) => launchDate(x) && toISO(launchDate(x)) === el.dataset.iso)) hook("log", x.id, "clash", `Kept both on ${fmtDay(parseISO(el.dataset.iso))}; ${l.name} goes first`, "");
  };
  ACT.planBrief = (el) => { S.planX.sent[el.dataset.id] = true; toast("Brief sent to Support and Marketing"); hook("log", el.dataset.id, "brief", "Sent the brief to Support and Marketing", ""); };
  ACT.planEdit = (el) => {
    const l = launchById(el.dataset.id);
    const d = launchDate(l);
    S.planX.edit = { id: l.id, date: d ? toISO(d) : "", level: levelOf(l) || "", ticks: {} };
    S.modal = { kind: "planEdit" };
  };
  ACT.planLevel = (el) => { S.planX.edit.level = el.dataset.lv; };
  ACT.planSave = () => {
    const e = S.planX.edit, l = launchById(e.id);
    const fromD = launchDate(l), fromLv = levelOf(l);
    if (e.date) S.dates[l.id] = e.date;
    if (l.kind !== "festival" && e.level) S.levels[l.id] = e.level;
    if (e.date && (!fromD || toISO(fromD) !== e.date)) hook("log", l.id, "date", `Moved launch day from ${fromD ? fmtDay(fromD) : "no date"} to ${fmtDay(parseISO(e.date))}`, "");
    if (l.kind !== "festival" && e.level && e.level !== fromLv) hook("log", l.id, "level", `Changed level from ${levelName(fromLv)} to ${LEVELS[e.level].name}`, "");
    S.modal = null;
    toast("Plan updated: dates and kit replanned");
  };
  IN.planDate = (el) => { S.planX.edit.date = el.value; };
  IN.planTick = (el) => {
    const e = S.planX.edit;
    e.ticks[el.dataset.k] = el.checked;
    const any = (lv) => LEVELS[lv].boxes.some((_, i) => e.ticks[`${lv}${i}`]);
    const all = (lv) => LEVELS[lv].boxes.every((_, i) => e.ticks[`${lv}${i}`]);
    e.level = all("big") ? "big" : any("feature") ? "feature" : any("improvement") ? "improvement" : e.level;
    return true;
  };

  MODALS.planEdit = () => {
    const e = S.planX.edit, l = launchById(e.id);
    const festival = l.kind === "festival";
    const lvCard = (lv) => {
      const L = LEVELS[lv];
      return `<div class="pl-lv ${e.level === lv ? "on" : ""}"><button class="pl-lv-head" data-act="planLevel" data-lv="${lv}"><b>${L.name}</b><span class="muted">${L.rule === "ticks all" ? "Ticks all of these" : "Ticks any of these"}</span></button>
        ${L.boxes.map((b, i) => `<label class="check"><input type="checkbox" data-in="planTick" data-k="${lv}${i}" ${e.ticks[`${lv}${i}`] ? "checked" : ""}><span>${esc(b)}</span></label>`).join("")}</div>`;
    };
    return `<div class="modal" role="dialog" aria-modal="true" aria-label="Edit day or level" style="width:min(760px,100%)">
      <div class="modal-head"><div><b>Edit day or level</b><span>${esc(l.name)} · the kit's dates count back from launch day</span></div>
        <button class="btn sm" data-act="closeModal">Close</button></div>
      <div class="modal-body pl-edit">
        <div class="field"><div class="field-top"><b>Launch day</b></div><p class="help">The first users get it.</p>
          <input class="input" type="date" value="${e.date}" data-in="planDate" style="max-width:280px"></div>
        ${festival ? "" : `<div class="field" style="margin-top:22px"><div class="field-top"><b>What level is it?</b></div><p class="help">Tick what's true. It gets the highest level whose boxes it ticks.</p>
          <div class="pl-lvs">${["big", "feature", "improvement"].map(lvCard).join("")}</div>
          <div class="box quiet row" style="margin-top:10px"><b class="grow">${e.level ? `It's ${e.level === "improvement" ? "an" : "a"} ${LEVELS[e.level].name}` : "Level to decide"}</b>${e.level ? `<span class="muted">${LEVELS[e.level].touchpoints} touchpoints · kit of ${LEVELS[e.level].kitSize}</span>` : ""}</div></div>`}
        <div class="row" style="justify-content:flex-end;margin-top:22px;gap:8px"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="planSave">Save and replan</button></div>
      </div></div>`;
  };
})();
