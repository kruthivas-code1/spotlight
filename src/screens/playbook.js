/* The playbook: every touchpoint by scope: where it lands, which levels get it, when, who, what stops it and who makes it. */
(() => {
  S.pbX ||= { scope: "all", level: "all" };
  const LV = ["big", "feature", "improvement"];
  const mark = (c) => (c === "y" ? '<span class="pb-dot" aria-label="Gets it"></span>' : c === "d" ? '<span class="pb-dot hollow" aria-label="Gets it, draft"></span>' : '<span class="faint" aria-label="Doesn\'t get it">–</span>');

  SCREENS.playbook = () => {
    const f = S.pbX;
    const rows = SCOPES.filter((s) => f.scope === "all" || String(s.n) === f.scope).map((s) => {
      const tps = TOUCHPOINTS.filter((t) => t.scope === s.n && (f.level === "all" || t.lv[LV.indexOf(f.level)] !== "-"));
      if (!tps.length) return "";
      return `<tr class="pb-scope"><td colspan="11"><b>Scope ${s.n} · ${esc(s.name)}</b> <span class="muted">· ${esc(s.sub)}</span></td></tr>` + tps.map((t) => `
        <tr>
          <td class="pb-name"><b>${esc(t.name)}</b>${t.lv.includes("d") ? ' <span class="chip draft">Draft</span>' : ""}<span class="muted">${esc(t.stage)}</span></td>
          <td><span class="row pb-where">${icon(WHERE[t.where].icon, 15)}${esc(WHERE[t.where].name)}</span></td>
          ${[0, 1, 2].map((i) => `<td class="pb-c">${mark(t.lv[i])}</td>`).join("")}
          <td>${esc(t.when)}</td><td>${esc(t.who)}</td><td>${esc(t.stops)}</td><td>${esc(t.by)}</td>
          <td class="muted tnum">${esc(t.prd)}</td>
          <td><a class="btn sm" href="#/l/github/preview/${t.id}">Open</a></td>
        </tr>`).join("");
    }).join("");
    const segBtn = (act, key, v, label) => `<button data-act="${act}" data-v="${v}" aria-pressed="${f[key] === v}">${label}</button>`;
    return `<div class="page">
      <div class="page-head"><div><h1>The playbook</h1>
        <p class="sub">Every touchpoint of the playbook, in four scopes: 24 in all. A Big launch gets 24, a Feature 18, an Improvement 8.</p></div></div>
      <section class="card pb-card">
        <div class="pb-head"><div class="grow"><h2>Touchpoints</h2><p class="muted">Drafts are marked; they wait for the PRD walkthrough.</p></div>
          <div class="pb-filters">
            <div class="seg hscroll">${segBtn("pbScope", "scope", "all", "All scopes")}${[1, 2, 3, 4].map((n) => segBtn("pbScope", "scope", String(n), `Scope ${n}`)).join("")}</div>
            <div class="seg hscroll">${segBtn("pbLevel", "level", "all", "Every level")}${LV.map((l) => segBtn("pbLevel", "level", l, LEVELS[l].name)).join("")}</div>
          </div></div>
        <div class="pb-wrap" data-scroll="pb">
          <table class="pb-table">
            <thead><tr><th>Touchpoint</th><th>Where</th><th class="pb-c">Big</th><th class="pb-c">Feature</th><th class="pb-c">Improv.</th><th>When</th><th>Who gets it</th><th>Stops when</th><th>Made by</th><th>PRD</th><th></th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </section>
    </div>`;
  };
  ACT.pbScope = (el) => { S.pbX.scope = el.dataset.v; };
  ACT.pbLevel = (el) => { S.pbX.level = el.dataset.v; };
})();
