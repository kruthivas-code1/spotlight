/* ── Results, on the launch's own numbers (12 Dec) ──
   The overview tracks what each launch's Results tab tracks, nothing else: People reached, Opened, Tried it in 7
   days, Came back in 14 days, and the touchpoint that worked best. One number a cell, no targets (the launch page
   has none), and a launch that has no numbers yet says why in one line. A row opens that launch's Results tab.
   Styles in v1zzzzzzzzzzzzzzzzz-results.css. */
(() => {
  if (typeof isV1 !== "function") return;
  const prev = SCREENS.results;
  const out = (l) => !!(l.rollout || (V1.lifeLaunched && V1.lifeLaunched(l)));
  const num = (v) => Number(v).toLocaleString("en-GB");
  SCREENS.results = (r) => {
    if (!isV1() || S.resLook === "cards" || !V1.lhNumbers) return prev(r);
    const seen = new Set();
    const ls = [...(V1.resLaunched ? V1.resLaunched() : []), ...LAUNCHES.filter((l) => !l.example && launchDate(l) && daysFrom(launchDate(l), TODAY) >= 0)]
      .filter((l) => l && !l.example && !seen.has(l.id) && seen.add(l.id));
    const size = (l) => (l.kind === "festival" ? "Festival" : levelOf(l) ? levelName(levelOf(l)) : "");
    let rows = ls.map((l) => {
      const nb = V1.lhNumbers(l), d0 = launchDate(l), day = nb ? nb.day : d0 ? daysFrom(d0, TODAY) + 1 : null;
      const why = nb ? "" : out(l) ? "Not measured yet: link its MoEngage campaigns and PostHog event" : "Waiting for someone to say it went out";
      return { l, nb, day, why, size: size(l), dec: V1.lhWiden && V1.lhWiden(l) ? 1 : 0, best: nb && nb.tp && nb.tp[0] ? nb.tp[0].k.name : "" };
    });
    const all = rows, sizes = [...new Set(all.map((x) => x.size).filter(Boolean))];
    if (S.resSize) rows = rows.filter((x) => x.size === S.resSize);
    rows.sort((a, b) => (b.nb ? 1 : 0) - (a.nb ? 1 : 0) || (a.day || 0) - (b.day || 0));
    const measured = all.filter((x) => x.nb), reached = measured.reduce((a, x) => a + x.nb.reached, 0);
    const triedAvg = measured.length ? Math.round(measured.reduce((a, x) => a + (x.nb.tried || 0), 0) / measured.length) : null;
    const decN = all.reduce((a, x) => a + x.dec, 0);

    const val = (v, sub) => `<div role="cell" class="lx-c rs-v"><span class="rs-n tnum">${v}</span>${sub ? `<span class="t-meta">${sub}</span>` : ""}</div>`;
    const row = (x) => {
      const href = `#/l/${x.l.id}/results`;
      const name = `<div role="cell" class="lx-c lx-name"><a href="${href}"><span class="tile">${x.l.icon}</span><span class="lx-tx"><b class="ellipsis">${esc(x.l.name)}</b><span class="ellipsis">${x.day ? `Day ${x.day}` : "Not out"}${x.size ? ` · ${esc(x.size)}` : ""}${x.dec ? `<span class="rs-decm"> · ${plural(x.dec, "decision")}</span>` : ""}</span></span></a>${x.dec ? `<a class="ds-tag risk rs-dec" href="#/l/${x.l.id}">${plural(x.dec, "decision")}</a>` : ""}</div>`;
      const cells = x.nb
        ? val(num(x.nb.reached)) + val(`${x.nb.open}%`) + val(`${x.nb.tried}%`) + (x.nb.kept == null ? val("—", `Day 14${14 - x.day > 0 ? ` · in ${plural(14 - x.day, "day")}` : ""}`) : val(`${x.nb.kept}%`))
          + `<div role="cell" class="lx-c"><span class="ellipsis">${x.best ? esc(x.best) : `<span class="t-meta">Not ranked yet</span>`}</span></div>`
        : `<div role="cell" class="lx-c rs-why"><span class="t-body-sm">${esc(x.why)}</span></div>`;
      return `<div class="lx-r rs-r" role="row" data-go="${href}">${name}${cells}<div role="cell" class="lx-c mt-go">${icon("chevR", 16)}</div></div>`;
    };
    const tile = (v, label) => `<div class="rs-t"><span class="t-caption">${label}</span><span class="t-stat">${v}</span></div>`;
    const meta = `What each launch reached, and who tried it${EMPTY ? "" : " · example numbers"} · from MoEngage and PostHog`;
    const empty = V1.blank({ ic: "chart", title: all.length ? "No launch matches" : "No launch is live yet", text: all.length ? "Try Any size." : "A launch's results start on its launch day: who it reached, who tried it and who came back." });
    return `<div class="page v1p lp-page rt-page rs-page">
      <div class="lx-top rt-top">${V1.head({ title: "Results", meta })}
        <section class="card rs-tiles">${tile(measured.length, "Measured")}${tile(reached ? num(reached) : "—", "People reached")}${tile(triedAvg == null ? "—" : `${triedAvg}%`, "Tried it, on average")}${tile(decN, "Decisions open")}</section>
        ${sizes.length > 1 ? `<div class="mt-bar"><span class="mt-team"><select data-in="resSize" aria-label="Size"><option value="" ${S.resSize ? "" : "selected"}>Any size</option>${sizes.map((z) => `<option ${z === S.resSize ? "selected" : ""}>${esc(z)}</option>`).join("")}</select>${icon("chevD", 14)}</span></div>` : ""}</div>
      <section class="card lx-card">${rows.length ? `<div class="lx-sc hscroll"><div class="lx rsx" role="table" aria-label="Results">
        <div class="lx-r lx-h" role="row"><div role="columnheader" class="lx-name">Launch</div><div role="columnheader">People reached</div><div role="columnheader">Opened</div><div role="columnheader">Tried it in 7 days</div><div role="columnheader">Came back in 14 days</div><div role="columnheader">Best touchpoint</div><div role="columnheader" class="mt-go" aria-label="Open"></div></div>
        <div role="rowgroup">${rows.map(row).join("")}</div></div></div>` : empty}</section>
    </div>`;
  };
})();
