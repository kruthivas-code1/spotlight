/* Preview, V1: only this launch's plan, in the order a user meets it, grouped like the Plan tab.
   Original's view lists every touchpoint in the playbook with a column per level; here the level is
   already decided, so the columns and the scopes go, and the count is this plan's. */
(() => {
  const SURFACE = { home: "On the home", inbox: "Email", phone: "Phone", social: "Social", web: "Web" };

  // Each moment once, with the plan touchpoint that makes it, earliest first.
  V1.pvMoments = (l) => {
    const seen = new Set(), out = [];
    kitFor(l).slice().sort((a, b) => V1.cat(a).out - V1.cat(b).out).forEach((k) => {
      const ms = V1.momentsOf(k);
      ms.forEach((tp) => { if (!seen.has(tp.id)) { seen.add(tp.id); out.push({ tp, k }); } });
      // A touchpoint with no scripted moment (the team's own, an offer) still shows, drawn from its name and line.
      const c = V1.cat(k);
      if (!ms.length && !c.team) out.push({ tp: { id: `k-${k.id}`, name: k.name, where: c.where === "support" ? "web" : c.where, off: c.out, generic: true }, k });
    });
    // Ordered and grouped by the day each moment reaches users, not by the touchpoint's own phase.
    const ld = launchDate(l);
    out.forEach((x) => {
      x.d = tpDate(x.tp, l) || V1.outDate(l, x.k);
      const cx = V1.cat(x.k);
      x.phase = cx.team ? cx.phase : ld && x.d ? V1.cpOf(daysFrom(ld, x.d), V1.lvKey(l)) : cx.phase;
    });
    return out.sort((a, b) => (a.d && b.d ? a.d - b.d : 0));
  };
  const whenOf = (l, x) => (x.d ? fmtDM(x.d) : V1.outLabel(l, x.k));

  V1.pvList = (l, cur) => {
    const ms = V1.pvMoments(l);
    const groups = V1.phases(V1.lvKey(l)).map(([key, name]) => [name, ms.filter((x) => x.phase === key)]).filter(([, xs]) => xs.length);
    const order = groups.flatMap(([, xs]) => xs), i = order.findIndex((x) => x.tp.id === cur.id);
    const prev = order[i - 1], next = i < 0 ? order[0] : order[i + 1];
    // The same family as the plan cards: a small date block, the name, and where it shows.
    const row = (x) => `<a class="vpv-row ${x.tp.id === cur.id ? "on" : ""}" href="#/l/${l.id}/preview/${x.tp.id}" data-tp="${x.tp.id}">
        ${x.d ? `<span class="vpv-date"><b class="tnum">${x.d.getDate()}</b><span>${MON[x.d.getMonth()]}</span></span>` : `<span class="vpv-date"><span>${esc(whenOf(l, x))}</span></span>`}
        <span class="grow vpv-t"><b class="ellipsis">${esc(x.tp.name)}</b><span class="faint">${icon(WHERE[x.tp.where].icon, 11)} ${esc({ home: "On the home", inbox: "Email", phone: "Phone", social: "Social", web: "Web page" }[x.tp.where] || "")}</span></span></a>`;
    return `<section class="card pv-list vpv">
      <div class="pv-scroll" data-scroll="pvlist:${l.id}">${groups.map(([name, xs]) => `<div class="pk4-sep vpv-sep"><span>${esc(name)}</span><i></i><span class="faint tnum">${xs.length}</span></div>${xs.map(row).join("")}`).join("") || `<p class="empty">Nothing in this plan reaches users yet.</p>`}</div>
      <div class="pv-foot">
        ${prev ? `<a class="btn" href="#/l/${l.id}/preview/${prev.tp.id}">Previous</a>` : `<button class="btn" disabled>Previous</button>`}
        <span class="muted tnum">${i < 0 ? "Not in this plan" : `${i + 1} of ${order.length}`}</span>
        ${next ? `<a class="btn primary" href="#/l/${l.id}/preview/${next.tp.id}">Next</a>` : `<button class="btn primary" disabled>Next</button>`}
      </div>
    </section>`;
  };

  V1.pvHead = (l, tp, when, draft) => {
    const x = V1.pvMoments(l).find((m) => m.tp.id === tp.id);
    return `<div class="pv-head vpv-head">
      <h2>${esc(tp.name)}</h2>${draft ? '<span class="chip draft">Draft</span>' : ""}
      <span class="pv-where muted">${icon(WHERE[tp.where].icon, 15)}${esc(SURFACE[tp.where] || "")} · ${esc(when)}</span>
      <span class="grow"></span>
      ${x ? `${V1.itemSt(x.k)}<a class="btn sm ghost" href="#/l/${l.id}/plan/${x.k.id}">Edit words</a>` : ""}
    </div>`;
  };
})();
