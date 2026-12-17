/* ── A launch's Results, with adoption (17 Dec, a playground mock with example numbers) ──
   What an adoption page like the team's Redash ones shows, cut down to what Spotlight is for: the launch's touchpoints.
   Four numbers to read at a glance; the product's use day by day from two weeks before launch, with launch day and each
   touchpoint's day on it, so a bump lines up with what caused it; which touchpoint worked; and a way out to the team's
   own dashboard for everything else (a link saved on the launch, so it works before any live numbers do).
   The fourth choice of A launch › Results measures in ⌘K; the other three are untouched. Not in production. */
(() => {
  const BEFORE = 14, AFTER = 28;
  const n = (v) => Math.round(v).toLocaleString();
  // Made-up but steady: the same launch always draws the same numbers.
  const seed = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296; };
  const dashes = () => store.get("adDash") || {};

  function numbers(l) {
    const r = seed(l.id), day0 = launchDate(l) || TODAY;
    const tps = kitFor(l).filter((k) => k.due && k.track !== "int" && V1.outDate(l, k)).map((k) => ({ k, d: Math.round((V1.outDate(l, k) - day0) / 864e5) })).filter((x) => x.d >= -BEFORE && x.d <= AFTER);
    const base = 16 + r() * 10, days = [];
    for (let i = -BEFORE; i <= AFTER; i++) {
      let v = base * (0.8 + r() * 0.4);
      if (i >= 0) v += base * 6.5 * Math.exp(-i / 6) + base * 2.2; // the launch, then a settled level above the old one
      for (const t of tps) if (i >= t.d && i < t.d + 3 && t.d !== 0) v += base * (0.9 + r()) * (1 - (i - t.d) / 3); // a touchpoint's small bump
      days.push({ i, v: Math.round(v) });
    }
    const pre = days.filter((x) => x.i < 0), post = days.filter((x) => x.i >= 0 && x.i < 14);
    const avg = (a) => a.reduce((s, x) => s + x.v, 0) / a.length;
    const rows = tps.map(({ k, d }) => { const reach = Math.round(2000 + r() * 30000), act = reach * (0.04 + r() * 0.2); return { k, d, reach, act, tried: act * (0.15 + r() * 0.35) }; }).sort((a, b) => b.tried - a.tried);
    const reached = rows.reduce((s, x) => s + x.reach, 0), acted = rows.reduce((s, x) => s + x.act, 0);
    return { day0, days, tps, rows, reached, acted, started: post.reduce((s, x) => s + x.v, 0), pre: avg(pre), post: avg(post), active: post.reduce((s, x) => s + x.v, 0) * (0.45 + r() * 0.15) };
  }

  function chart(m) {
    const W = 1100, H = 260, T = 16, B = 44, step = W / m.days.length, bw = Math.max(3, step - 4), top = Math.max(...m.days.map((x) => x.v)) * 1.1;
    const y = (v) => T + (H - T - B) * (1 - v / top), x0 = (i) => (i + BEFORE) * step;
    const bars = m.days.map((d) => `<rect class="${d.i < 0 ? "ad-pre" : "ad-post"}" x="${(x0(d.i) + (step - bw) / 2).toFixed(1)}" y="${y(d.v).toFixed(1)}" width="${bw.toFixed(1)}" height="${(H - B - y(d.v)).toFixed(1)}" rx="2"><title>${esc(fmtDay(addDays(m.day0, d.i)))}: ${d.v} started</title></rect>`).join("");
    const lx = x0(0) + step / 2;
    const marks = m.tps.filter((t) => t.d !== 0).map((t) => `<g class="ad-tp"><line x1="${(x0(t.d) + step / 2).toFixed(1)}" x2="${(x0(t.d) + step / 2).toFixed(1)}" y1="${H - B + 6}" y2="${H - B + 14}"/><circle cx="${(x0(t.d) + step / 2).toFixed(1)}" cy="${H - B + 18}" r="4"><title>${esc(t.k.name)} · ${esc(fmtDay(addDays(m.day0, t.d)))}</title></circle></g>`).join("");
    const ticks = [-BEFORE, -7, 0, 7, 14, 21, 28].filter((i) => i <= AFTER).map((i) => `<text class="ax" x="${(i === -BEFORE ? 0 : i === AFTER ? W : x0(i) + step / 2).toFixed(1)}" y="${H - 4}" text-anchor="${i === -BEFORE ? "start" : i === AFTER ? "end" : "middle"}">${i === 0 ? "Launch day" : i < 0 ? `${-i}d before` : `Day ${i}`}</text>`).join("");
    const grid = [0, 1, 2, 3].map((g) => `<line class="g" x1="0" x2="${W}" y1="${(T + g * (H - T - B) / 3).toFixed(1)}" y2="${(T + g * (H - T - B) / 3).toFixed(1)}"/>`).join("");
    return `<svg class="lh2-ch ad-ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="People who started it each day, ${BEFORE} days before launch to ${AFTER} days after">${grid}${bars}<line class="ad-day" x1="${lx}" x2="${lx}" y1="${T - 8}" y2="${H - B}"/>${marks}${ticks}</svg>`;
  }

  function view(l) {
    const m = numbers(l), dash = dashes()[l.id], lift = m.pre ? m.post / m.pre : 0;
    const cell = (a, v, s) => `<div class="lh2-c"><span class="lh2-cl">${a}</span><b class="tnum">${v}</b><span class="lh2-cs">${s}</span></div>`;
    const out = dash
      ? `<a class="btn sm" href="${esc(dash.url)}" target="_blank" rel="noopener">${icon("link", 14)}${esc(dash.label || "Full dashboard")}</a><button class="btn sm ghost" data-act="adDash" data-id="${l.id}">Change</button>`
      : `<button class="btn sm" data-act="adDash" data-id="${l.id}">${icon("link", 14)}Add the full dashboard</button>`;
    const best = m.rows[0];
    return `<div class="ad-top"><p class="ap-note lh2-note grow">Example numbers · real ones come from the team's Redash once Spotlight can reach it</p>${out}</div>
      <section class="card lh2-strip ms-strip" style="--ms-n:4">
        ${cell("People reached", n(m.reached), `By ${m.rows.length} touchpoint${m.rows.length === 1 ? "" : "s"}`)}
        ${cell("Acted on it", n(m.acted), `${Math.round((m.acted / m.reached) * 1000) / 10}% of those reached`)}
        ${cell("Started it", n(m.started), "First 14 days from launch")}
        ${cell("Still using it", n(m.active), "Active in the last 7 days")}
      </section>
      <section class="card lh2-box ad-box"><div class="lh2-bh"><span class="grow"><h2>Started it, day by day</h2><span class="lh2-bs">From two weeks before launch · each dot is a touchpoint going out</span></span>
        <span class="ad-lift"><b class="tnum">${n(m.pre)} → ${n(m.post)}</b><span>a day, before and after · ${lift.toFixed(1)}×</span></span></div>
        <div class="lh2-chw ad-chw">${chart(m)}</div></section>
      <section class="card lh2-box lh2-res"><div class="lh2-bh"><span class="grow"><h2>Which touchpoint worked</h2><span class="lh2-bs">Ranked by who started it within 7 days of seeing it</span></span></div><div class="lh2-sb">
        <div class="lh2-tp ms-tp ad-tp5" role="table"><div class="lh2-tr h" role="row"><span>Touchpoint</span><span>Went out</span><span>Reached</span><span>Acted on</span><span>Then started</span></div>
        ${m.rows.map((x) => `<div class="lh2-tr" role="row"><span class="lh2-tn"><span class="grow"><span class="lh2-tnr"><b class="ellipsis">${esc(x.k.name)}</b>${x === best && m.rows.length > 1 ? `<span class="otl-hc on">Best</span>` : ""}</span><i>${esc(V1.WHERE[V1.cat(x.k).where].name)} · ${esc(x.k.owner || "")}</i></span></span><span class="tnum">${x.d === 0 ? "Launch day" : esc(fmtDay(addDays(m.day0, x.d)))}</span><span class="tnum">${n(x.reach)}</span><span class="tnum">${n(x.act)}</span><span class="tnum">${n(x.tried)}</span></div>`).join("") || `<p class="ms-none">No touchpoint goes out in these six weeks.</p>`}</div></div></section>`;
  }

  // The full dashboard: any link the team already uses (a Redash dashboard, an Almanac page). Saved on this device.
  ACT.adDash = (el) => { const d = dashes()[el.dataset.id] || {}; S.adUi = { url: d.url || "", label: d.label || "", err: "" }; S.modal = { kind: "adDash", id: el.dataset.id }; };
  IN.adUrl = (el) => { S.adUi.url = el.value.trim(); };
  IN.adLabel = (el) => { S.adUi.label = el.value; };
  ACT.adSave = (el) => {
    const u = S.adUi, all = dashes();
    if (u.url && !/^https:\/\/\S+$/.test(u.url)) { u.err = "Paste the whole link, starting https://"; return; }
    if (u.url) all[el.dataset.id] = { url: u.url, label: u.label.trim().slice(0, 40) }; else delete all[el.dataset.id];
    store.set("adDash", all); S.modal = null; toast(u.url ? "Dashboard linked" : "Dashboard link removed");
  };
  MODALS.adDash = (m) => {
    const l = launchById(m.id), u = S.adUi;
    return `<div class="modal ms-m" role="dialog" aria-modal="true" aria-label="Link the full dashboard">
      <div class="modal-head"><div><b>Link the full dashboard</b><span>${esc(l.name)} · everything beyond its touchpoints, where the team already looks</span></div><button class="btn sm" data-act="closeModal">Close</button></div>
      <div class="modal-body ms-form">
        <label><span>Link</span><input class="input" data-in="adUrl" value="${esc(u.url)}" placeholder="https://… a Redash dashboard or Almanac page" aria-label="Dashboard link"></label>
        <label><span>Button name <i>optional</i></span><input class="input" data-in="adLabel" value="${esc(u.label)}" placeholder="Full dashboard" aria-label="Button name"></label>
        ${u.err ? `<p class="ms-err">${esc(u.err)}</p>` : ""}
        <p class="ms-none">It opens in a new tab with the viewer's own sign-in; Spotlight doesn't read it. Leave it empty to remove the link.</p>
        <div class="ms-foot"><button class="btn sm" data-act="closeModal">Cancel</button><button class="btn sm primary" data-act="adSave" data-id="${l.id}">Save</button></div></div></div>`;
  };

  // 17 Dec: the four Results views on the tab itself, so nobody has to find them in ⌘K (the artifact's frame can keep
  // ⌘K from reaching the page). Playground furniture: its action name starts ctl, so every role may switch.
  const MODES = [["setup", "Set up first"], ["adopt", "With adoption"], ["steps", "Each launch picks"], ["fixed", "Fixed"]];
  const sw = () => `<div class="ad-sw"><span>Results view · playground</span><span class="seg" role="group" aria-label="Results view">${MODES.map(([k, t]) => `<button data-act="ctlResView" data-v="${k}" aria-pressed="${(S.resSteps || "setup") === k}">${t}</button>`).join("")}</span></div>`;
  ACT.ctlResView = (el) => { S.resSteps = el.dataset.v; store.set("resSteps", S.resSteps); };
  const prev = V1.resultsTab;
  V1.resultsTab = (l) => sw() + (S.resSteps === "adopt" ? view(l) : prev(l));
})();
