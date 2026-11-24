/* V1 smart: the best launch day, and risks called out before they turn late.
   Both are worked out from the facts on the page; no guessing. */
(() => {
  /* ── Best day: score the next 60 days for this launch ── */
  const regionHit = (t, f) => t.regions.includes("Global") || f.where === "Everywhere" || t.regions.some((g) => f.where.includes(g));
  V1.bestDays = (r, l, n = 3, self = "__req") => {
    const chosen = r.nodate ? null : parseISO(r.date);
    const out = [];
    S.target.__cand = r.t;
    const R = (k) => (V1.dayRule ? V1.dayRule(k) : { on: true, days: 3, ahead: 60 });
    const ahead = R("suggest").ahead || 60, fw = R("festival").on ? Math.min(R("festival").days, 3) : -1, ew = R("events").on ? Math.min(R("events").days, 3) : -1;
    const good = R("weekdays").on ? R("weekdays").days : [2, 3, 4], wk = R("weekend").on;
    for (let i = 3; i <= ahead; i++) {
      const d = addDays(TODAY, i), iso = toISO(d);
      const busy = V1.onDay(d, self);
      const fest = [...(fw >= 0 ? FESTIVALS.filter((f) => Math.abs(daysFrom(d, parseISO(f.date))) <= fw) : []), ...(V1.eventsNear && ew >= 0 ? V1.eventsNear(d, ew).filter((f) => f.type !== "quiet") : [])].filter((f) => regionHit(r.t, f));
      const quiet = R("quiet").on && V1.eventsNear ? V1.eventsNear(d, 0).find((f) => f.type === "quiet" && regionHit(r.t, f)) : null; // a quiet day is never a pick
      const cand = { ...l, id: "__cand", date: iso };
      const late = V1.allItems(cand).filter((k) => !k.optional && !V1.feasible(k)).length;
      const dow = d.getDay();
      let score = (busy.length && R("oneADay").on ? -6 : 4) + (fest.length ? -1 : 2) + (good.includes(dow) ? 1 : dow % 6 || !wk ? 0 : -3) + (late && R("leadTime").on ? -late : 3);
      if (chosen) score -= Math.abs(daysFrom(chosen, d)) * 0.08;
      if (quiet) continue;
      const why = [busy.length ? `${busy.map((x) => x.name).join(", ")} that day` : "No other launch", fest.length ? `${fest[0].name} nearby` : "no festival nearby", late ? `${late} touchpoint${late > 1 ? "s" : ""} too late` : "every touchpoint fits"];
      out.push({ iso, d, score, why, busy: busy.length, late, fest: fest.length });
    }
    delete S.target.__cand;
    return out.sort((a, b) => b.score - a.score).slice(0, n);
  };
  /* The same card for a launch that already exists: around a day it's being moved to, with its own buttons. */
  V1.bestFor = (l, iso, n = 3) => V1.bestDays({ date: iso, nodate: !iso, t: V1.target(l) }, l, n, l.id);
  V1.bestBlock = (l, iso, act, data = "") => {
    const best = V1.bestFor(l, iso, 3);
    if (!best.length) return "";
    const top = best[0];
    if (iso && top.iso === iso) return `<div class="wh-best ok">${icon("check", 15)}<span><b>This is the best day nearby.</b> <span class="faint">${top.why.join(" · ")}</span></span></div>`;
    return `<div class="wh-best">
      <div class="row" style="justify-content:space-between;align-items:flex-start;gap:10px"><span><span class="faint wh-k">Best day nearby</span><b>${fmtDay(top.d)}</b><span class="faint wh-why">${top.why.join(" · ")}</span></span>
        <button class="btn sm primary" data-act="${act}" data-iso="${top.iso}" ${data}>Use it</button></div>
      ${best.length > 1 ? `<div class="wh-alts">${best.slice(1).map((x) => `<button class="tchip sm" data-act="${act}" data-iso="${x.iso}" ${data} title="${esc(x.why.join(" · "))}">${fmtDay(x.d)}</button>`).join("")}</div>` : ""}
    </div>`;
  };
  V1.bestCard = (r, l) => {
    const best = V1.bestDays(r, l, 3);
    if (!best.length) return "";
    const top = best[0];
    if (!r.nodate && top.iso === r.date) return `<div class="wh-best ok">${icon("check", 15)}<span><b>This is the best day nearby.</b> <span class="faint">${top.why.join(" · ")}</span></span></div>`;
    return `<div class="wh-best">
      <div class="row" style="justify-content:space-between;align-items:flex-start;gap:10px"><span><span class="faint wh-k">Best day nearby</span><b>${fmtDay(top.d)}</b><span class="faint wh-why">${top.why.join(" · ")}</span></span>
        <button class="btn sm primary" data-act="v1PickDay" data-iso="${top.iso}">Use it</button></div>
      ${best.length > 1 ? `<div class="wh-alts">${best.slice(1).map((b) => `<button class="tchip sm" data-act="v1PickDay" data-iso="${b.iso}" title="${esc(b.why.join(" · "))}">${fmtDay(b.d)}</button>`).join("")}</div>` : ""}
    </div>`;
  };

  /* ── Early risk: due within two days and not started ── */
  const health = V1.health;
  V1.health = (l) => {
    const h = health(l);
    const d = launchDate(l);
    if (!d && !l.rollout) return h;
    const soon = kitFor(l).filter((k) => !k.late && k.due && daysFrom(TODAY, k.due) >= 0 && daysFrom(TODAY, k.due) <= 2 && (k.lstate === "Todo" || k.lstate === "Backlog"));
    if (!soon.length) return h;
    const first = soon.sort((a, b) => a.due - b.due)[0];
    const when = daysFrom(TODAY, first.due) === 0 ? "today" : daysFrom(TODAY, first.due) === 1 ? "tomorrow" : fmtDay(first.due);
    const t = soon.length === 1 ? `${first.name} due ${when}, not started` : `${soon.length} touchpoints due by ${fmtDay(soon[soon.length - 1].due)}, not started`;
    const reasons = [...h.reasons, { t, href: `#/l/${l.id}/plan/${first.id}`, soon: true }];
    const status = h.status === "on" ? "risk" : h.status;
    return { ...h, reasons, status, label: status === "risk" ? "At risk" : h.label };
  };
  /* Once per launch per redraw, and the budget once per question. */
  const healthOnce = V1.health;
  V1.health = (l) => (l.id.startsWith("__") ? healthOnce(l) : memo(`health:${l.id}`, () => healthOnce(l)));
  const budgetOnce = V1.budgetStats;
  V1.budgetStats = (...a) => memo(`budget:${a.map((x) => (x instanceof Date ? toISO(x) : String(x))).join("|")}`, () => budgetOnce(...a));
})();
