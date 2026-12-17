/* ── A launch's Results: Set up + adoption, on real numbers (17 Dec) ──
   The playground's default, built on what production really reads. Top to bottom: what the numbers are and the way
   out to the team's full dashboard; the four numbers (MoEngage's reach and clicks, the picked PostHog event, came
   back); the before-and-after card, the picked event's people each day from two weeks before launch, launch day and
   today marked, a dot for each touchpoint MoEngage can carry, solid once its campaign is linked; which touchpoint
   worked; then where the numbers come from, where everything is linked.
   Nothing here is made up. Each day's count comes from PostHog (claude.ai, the viewer's connector) or, on Spotlight's
   own server, from Redash's "daily" saved query; until a source answers, the card says what it's waiting for. */
(() => {
  if (typeof isV1 !== "function" || !V1.measCard || !V1.measSkel) return;
  const BEFORE = 14, AFTER = 28, AGE = 10 * 60 * 1000, PH = "PostHog", RD = "Redash";
  const mcp = () => (V1.sync && V1.sync.mcp) || null;
  const setup = (l) => (S.meas[l.id] ||= { links: {} });
  const n = (v) => Math.round(v).toLocaleString();
  S.adSeries = store.get("adSeries") || {};
  const busy = {};
  const span = (l) => { const d0 = launchDate(l); if (!d0) return null; const start = addDays(d0, -BEFORE), last = addDays(d0, AFTER); return { d0, start, end: TODAY < last ? TODAY : last }; };

  // Each day's people for the picked event, from two weeks before launch to today (or day 28).
  async function series(l, force) {
    const st = setup(l), sp = span(l), ev = st.event;
    if (!sp || !ev || sp.start > TODAY || busy[l.id] || !mcp()) return;
    const old = S.adSeries[l.id];
    if (!force && old && old.ev === ev && old.from === toISO(sp.start) && Date.now() - (old.at || 0) < AGE) return;
    busy[l.id] = 1;
    const out = { ev, from: toISO(sp.start), days: {}, at: Date.now() };
    try {
      if (V1.measViaRd()) {
        const res = await mcp().callTool(RD, "spotlight", { query: "daily", params: { event: ev, start: toISO(sp.start), end: toISO(sp.end) }, max_age: force ? 0 : 1800 });
        for (const r of (res && res.payload && res.payload.rows) || []) out.days[String(r.day).slice(0, 10)] = +r.people || 0;
      } else {
        const e = String(ev).replace(/\\/g, "\\\\").replace(/'/g, "\\'");
        const res = await mcp().callTool(PH, "query", { query: `SELECT toDate(timestamp) AS d, uniq(person_id) FROM events WHERE event = '${e}' AND timestamp >= toDateTime('${toISO(sp.start)} 00:00:00') AND timestamp < toDateTime('${toISO(addDays(sp.end, 1))} 00:00:00') GROUP BY d ORDER BY d` });
        for (const r of (res && res.payload && res.payload.results) || []) out.days[String(r[0]).slice(0, 10)] = +r[1] || 0;
      }
    } catch (e) {
      out.err = e && e.code === "not_in_manifest" && V1.measViaRd()
        ? "Before and after needs Spotlight's daily saved query in Redash. An admin adds it once; nothing else changes."
        : V1.measWhy(e, V1.measViaRd() ? "Redash" : "PostHog");
    }
    S.adSeries[l.id] = out; store.set("adSeries", S.adSeries); busy[l.id] = 0; render();
  }

  function chart(l, sp, days, upto) {
    const W = 1100, H = 260, T = 16, B = 44, step = W / (BEFORE + AFTER + 1), bw = Math.max(3, step - 4), top = Math.max(1, ...days.map((x) => x.v)) * 1.1;
    const y = (v) => T + (H - T - B) * (1 - v / top), x0 = (i) => (i + BEFORE) * step, cx = (i) => (x0(i) + step / 2).toFixed(1);
    const bars = days.map((d) => `<rect class="${d.i < 0 ? "ad-pre" : "ad-post"}" x="${(x0(d.i) + (step - bw) / 2).toFixed(1)}" y="${y(d.v).toFixed(1)}" width="${bw.toFixed(1)}" height="${(H - B - y(d.v)).toFixed(1)}" rx="2"><title>${esc(fmtDay(addDays(sp.d0, d.i)))}: ${n(d.v)} people</title></rect>`).join("");
    const today = upto < AFTER ? `<line class="ad-today" x1="${(x0(upto) + step).toFixed(1)}" x2="${(x0(upto) + step).toFixed(1)}" y1="${T}" y2="${H - B}"/><text class="ax" x="${(x0(upto) + step + 6).toFixed(1)}" y="${T + 12}">Today</text>` : "";
    const links = setup(l).links || {};
    const marks = V1.measLinkable(l).map((k) => ({ k, d: V1.outDate(l, k) ? Math.round((V1.outDate(l, k) - sp.d0) / 864e5) : null })).filter((t) => t.d != null && t.d !== 0 && t.d >= -BEFORE && t.d <= AFTER)
      .map((t) => { const on = !!links[t.k.id]; return `<g class="ad-tp${on ? " on" : ""}"><line x1="${cx(t.d)}" x2="${cx(t.d)}" y1="${H - B + 6}" y2="${H - B + 14}"/><circle cx="${cx(t.d)}" cy="${H - B + 18}" r="4"><title>${esc(t.k.name)} · ${esc(fmtDay(addDays(sp.d0, t.d)))} · ${on ? `linked to ${esc(links[t.k.id].name || "a campaign")}` : "not linked yet"}</title></circle></g>`; }).join("");
    const ticks = [-BEFORE, -7, 0, 7, 14, 21, 28].map((i) => `<text class="ax" x="${(i === -BEFORE ? 0 : i === AFTER ? W : x0(i) + step / 2).toFixed(1)}" y="${H - 4}" text-anchor="${i === -BEFORE ? "start" : i === AFTER ? "end" : "middle"}">${i === 0 ? "Launch day" : i < 0 ? `${-i}d before` : `Day ${i}`}</text>`).join("");
    const grid = [0, 1, 2, 3].map((g) => `<line class="g" x1="0" x2="${W}" y1="${(T + g * (H - T - B) / 3).toFixed(1)}" y2="${(T + g * (H - T - B) / 3).toFixed(1)}"/>`).join("");
    return `<svg class="lh2-ch ad-ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="People who did it each day, ${BEFORE} days before launch to ${AFTER} days after">${grid}${bars}${today}<line class="ad-day" x1="${cx(0)}" x2="${cx(0)}" y1="${T - 8}" y2="${H - B}"/>${marks}${ticks}</svg>`;
  }

  function box(l) {
    const st = setup(l), sp = span(l), s = S.adSeries[l.id], lab = st.event ? esc(st.event) : "it";
    const head = (sub, right = "") => `<div class="lh2-bh"><span class="grow"><h2>Before and after launch</h2><span class="lh2-bs">${sub}</span></span>${right}</div>`;
    const wait = (ic, text, act = "") => `<section class="card lh2-box ad-box">${head(st.event ? `People who did ${lab}, each day` : "People who did the launch's event, each day")}<div class="ad-empty">${icon(ic, 20)}<span>${text}</span>${act}</div></section>`;
    if (!sp) return wait("calendar", `Give ${esc(l.name)} a launch day to compare the two weeks before it with the weeks after.`, `<a class="btn sm" href="#/l/${l.id}">Set the launch day</a>`);
    if (!st.event) return wait("chart", "Pick the event that means someone used it, under Where the numbers come from. Spotlight then draws who did it each day, before and after launch.", `<button class="btn sm" data-act="msEvent" data-id="${l.id}">Pick an event</button>`);
    if (sp.start > TODAY) return wait("clock", `Counting starts ${esc(fmtDay(sp.start))}, two weeks before launch.`);
    if (!mcp()) return wait("chart", esc(V1.measWhy(null, V1.measViaRd() ? "Redash" : "PostHog")));
    const fresh = s && s.ev === st.event && s.from === toISO(sp.start);
    if (!fresh || Date.now() - (s.at || 0) > AGE) setTimeout(() => series(l), 0);
    if (!fresh) return wait("chart", busy[l.id] ? "Reading each day's numbers…" : "Reading each day's numbers…");
    if (s.err) return wait("chart", esc(s.err), `<button class="btn sm" data-act="msRefresh" data-id="${l.id}">Try again</button>`);
    const upto = Math.min(AFTER, daysFrom(sp.d0, TODAY)), days = [];
    for (let i = -BEFORE; i <= upto; i++) days.push({ i, v: s.days[toISO(addDays(sp.d0, i))] || 0 });
    const avg = (a) => (a.length ? a.reduce((x, d) => x + d.v, 0) / a.length : 0), pre = avg(days.filter((d) => d.i < 0)), post = days.filter((d) => d.i >= 0 && d.i < 14);
    const right = post.length
      ? `<span class="ad-lift"><b class="tnum">${n(pre)} → ${n(avg(post))}</b><span>a day, before and after${pre ? ` · ${(avg(post) / pre).toFixed(1)}×` : ""}</span></span>`
      : `<span class="ad-lift"><b class="tnum">${n(pre)} a day</b><span>before launch · after starts ${esc(fmtDay(sp.d0))}</span></span>`;
    const lk = V1.measLinkable(l), on = lk.filter((k) => (st.links || {})[k.id]).length;
    return `<section class="card lh2-box ad-box">${head(`People who did ${lab}, each day, from two weeks before · ${on} of ${lk.length} touchpoints linked`, right)}<div class="lh2-chw ad-chw">${chart(l, sp, days, upto)}</div>
      <p class="ad-key"><span><i class="ad-dot on"></i>Linked</span><span><i class="ad-dot"></i>Not linked yet: link it below to see what it did</span><span>${esc(V1.measViaRd() ? "From PostHog, through Redash" : "From PostHog")} · ${esc(fmtDay(new Date(s.at)))}</span></p></section>`;
  }

  function top(l, note) {
    const dash = setup(l).dash;
    const out = dash
      ? `<a class="btn sm" href="${esc(dash.url)}" target="_blank" rel="noopener">${icon("link", 14)}${esc(dash.label || "Full dashboard")}</a><button class="btn sm ghost" data-act="msDash" data-id="${l.id}">Change</button>`
      : `<button class="btn sm" data-act="msDash" data-id="${l.id}">${icon("link", 14)}Add the full dashboard</button>`;
    return `<div class="ad-top">${note}${out}</div>`;
  }

  V1.resultsTab = (l) => {
    let body = V1.measReal(l) || V1.measSkel(l);
    const m = body.match(/^\s*(<p [^>]*>[\s\S]*?<\/p>)/), note = m ? m[1] : `<p class="ap-note lh2-note"></p>`;
    if (m) body = body.slice(m[0].length);
    body = body.replace(/<div class="lh2-rtwo ms-skel">[\s\S]*?<\/section>[\s\S]*?<\/section>\s*<\/div>/, ""); // the grey chart and funnel: the card below replaces them
    const at = body.indexOf('<section class="card lh2-box lh2-res');
    body = at < 0 ? body + box(l) : body.slice(0, at) + box(l) + body.slice(at);
    return top(l, note) + body + V1.measCard(l);
  };

  const refresh0 = ACT.msRefresh;
  ACT.msRefresh = (el) => { const l = launchById(el.dataset.id); if (l) { delete S.adSeries[l.id]; series(l, true); } return refresh0(el); }; // also Try again on the card

  // The full dashboard: any link the team already uses (a Redash dashboard, an Almanac page). It travels with the
  // launch, like its links; Spotlight never reads it, it only opens it.
  ACT.msDash = (el) => { const d = setup(launchById(el.dataset.id)).dash || {}; S.adUi = { url: d.url || "", label: d.label || "", err: "" }; S.modal = { kind: "msDash", id: el.dataset.id }; };
  IN.adUrl = (el) => { S.adUi.url = el.value.trim(); };
  IN.adLabel = (el) => { S.adUi.label = el.value; };
  ACT.msDashSave = (el) => {
    const l = launchById(el.dataset.id), u = S.adUi, st = setup(l);
    if (u.url && !/^https:\/\/\S+$/.test(u.url)) { u.err = "Paste the whole link, starting https://"; return; }
    if (u.url) st.dash = { url: u.url.slice(0, 500), label: u.label.trim().slice(0, 40) }; else delete st.dash;
    HOOKS.log(l.id, "results", u.url ? `Linked the full dashboard (${u.label.trim() || "Full dashboard"})` : "Removed the full dashboard link", "");
    store.set("meas", S.meas); S.modal = null; toast(u.url ? "Dashboard linked" : "Dashboard link removed");
  };
  MODALS.msDash = (m) => {
    const l = launchById(m.id), u = S.adUi;
    return `<div class="modal ms-m" role="dialog" aria-modal="true" aria-label="Link the full dashboard">
      <div class="modal-head"><div><b>Link the full dashboard</b><span>${esc(l.name)} · everything beyond its touchpoints, where the team already looks</span></div><button class="btn sm" data-act="closeModal">Close</button></div>
      <div class="modal-body ms-form">
        <label><span>Link</span><input class="input" data-in="adUrl" value="${esc(u.url)}" placeholder="https://… a Redash dashboard or Almanac page" aria-label="Dashboard link"></label>
        <label><span>Button name <i>optional</i></span><input class="input" data-in="adLabel" value="${esc(u.label)}" placeholder="Full dashboard" aria-label="Button name"></label>
        ${u.err ? `<p class="ms-err">${esc(u.err)}</p>` : ""}
        <p class="ms-none">It opens in a new tab with the viewer's own sign-in; Spotlight doesn't read it. Everyone on the launch sees it. Leave it empty to remove it.</p>
        <div class="ms-foot"><button class="btn sm" data-act="closeModal">Cancel</button><button class="btn sm primary" data-act="msDashSave" data-id="${l.id}">Save</button></div></div></div>`;
  };
})();
