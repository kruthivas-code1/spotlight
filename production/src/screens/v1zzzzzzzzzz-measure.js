/* ── Where a launch's numbers come from (10 Dec) ──
   Spotlight can't tell ten emails apart by itself, so a person links each touchpoint to the MoEngage campaign
   that carried it; Spotlight only suggests the likely one (channel, the day it was due, words in its name).
   "Tried it" is one PostHog event a person picks per launch; a Redash saved query can add the team's own number.
   Numbers are fetched, never typed: on Refresh, and when the page opens if they're over 10 minutes old.
   The setup travels with the launch (shared); the last numbers are kept on this device with when they were read. */
(() => {
  if (typeof isV1 !== "function") return;
  const MOE = "MoEngage MCP", PH = "PostHog", RD = "Redash", AGE = 10 * 60 * 1000;
  /* 15 Dec: on Spotlight's own server every number comes through Redash, from MoEngage's export and PostHog's events
     in BigQuery, so one Redash key replaces MoEngage and PostHog access. The server runs only Spotlight's three saved
     queries and checks every value it passes. Elsewhere (claude.ai, the artifacts) the numbers still come from the
     viewer's MoEngage and PostHog connectors, as before. */
  const viaRd = () => typeof claude !== "undefined" && !!claude && claude.host === "spotlight";
  const rdq = (query, params, force) => mcp().callTool(RD, "spotlight", { query, params, max_age: force ? 0 : 1800 });
  const rows = (res) => ((res && res.payload && res.payload.rows) || []);
  const iso = (d) => toISO(d);
  const safe = (t) => String(t || "").replace(/[^\w .:/\[\]()&+-]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
  S.meas = store.get("meas") || {};
  S.measData = store.get("measData") || {};
  S.msUi = {};
  const mcp = () => (V1.sync && V1.sync.mcp) || null;
  const setup = (l) => (S.meas[l.id] ||= { links: {} });
  const has = (l) => { const s = S.meas[l.id]; return !!s && (Object.keys(s.links || {}).length > 0 || !!s.event || !!(s.redash && s.redash.q)); };
  const dat = (l) => (S.measData[l.id] ||= { moe: {}, ph: null, rd: null, at: 0, err: {} });
  const keep = () => { store.set("meas", S.meas); store.set("measData", S.measData); };
  const busy = {};
  V1.measSetup = (id) => S.meas[id]; // for sync

  // MoEngage's channels for each place a touchpoint shows.
  const CHAN = { inbox: ["EMAIL"], phone: ["PUSH", "SMS", "WHATSAPP", "RCS", "MMS"], home: ["IN_APP", "ON_SITE", "WEBP"] }; // web pages and help articles aren't MoEngage campaigns
  const CNAME = { EMAIL: "Email", PUSH: "Push", SMS: "SMS", MMS: "MMS", RCS: "RCS", WHATSAPP: "WhatsApp", IN_APP: "In-app", ON_SITE: "On-site", WEBP: "Web push" };
  const linkable = (l) => kitFor(l).filter((k) => CHAN[V1.cat(k).where]);
  /* Grouped by the team that makes each touchpoint (10 Dec), so each team finds and links its own campaigns. The
     viewer's team comes first; the rest keep the playbook's team order. */
  const TEAM_ORDER = ["ToF pod", "Feature's pod", "Marketing", "Support", "Design", "Business and product"];
  const byTeam = (tps) => {
    const g = new Map();
    tps.forEach((k) => { const t = k.owner || "No team yet"; if (!g.has(t)) g.set(t, []); g.get(t).push(k); });
    const rank = (t) => (t === S.role ? -1 : TEAM_ORDER.indexOf(t) < 0 ? 99 : TEAM_ORDER.indexOf(t));
    return [...g.entries()].sort((x, y) => rank(x[0]) - rank(y[0]));
  };
  const n = (v) => (typeof v === "number" ? v.toLocaleString() : "–");
  const pct = (v) => (typeof v === "number" && isFinite(v) ? `${Math.round(v * 10) / 10}%` : "–");
  const ago = (t) => { if (!t) return "Not read yet"; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? "Updated just now" : m < 60 ? `Updated ${m} min ago` : m < 1440 ? `Updated ${Math.round(m / 60)} h ago` : `Updated ${fmtDay(new Date(t))}`; };
  const why = (e, who) => {
    const c = e && e.code;
    if (!mcp()) return `${who} is read from the Emergent app or claude.ai, not from a downloaded copy.`;
    if (c === "not_in_manifest" && who !== "MoEngage") return `${who} works in the Emergent app, where its key sits on Spotlight's server.`;
    if (c === "server_not_connected" || c === "not_in_manifest") return `${who} isn't connected. An admin adds its keys in Settings › Connections.`;
    if (c === "needs_reauth") return e.message && e.message.length > 24 ? e.message : `${who} turned the key down. An admin checks it in Settings › Connections.`;
    if (c === "rate_limited") return `${who} asked us to slow down. Try Refresh in a minute.`;
    return (e && e.message) || `${who} didn't answer. Try Refresh.`;
  };

  // A campaign as Spotlight keeps it: the few fields it shows, never the whole message.
  const slim = (c) => ({ id: String(c.campaign_id || c.id || ""), name: c.name || (c.basic_details && c.basic_details.name) || String(c.campaign_id || c.id || "Untitled"), channel: c.channel || "", status: c.status || "", when: String(c.sent_time || (c.scheduling_details && c.scheduling_details.start_time) || c.created_at || "").slice(0, 10) });
  const words = (s) => String(s || "").toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 4 && !/^(launch|email|page|card|with|from|this|that|your)$/.test(w));
  function score(l, k, c) {
    let s = 0; const r = [];
    if ((CHAN[V1.cat(k).where] || []).includes(c.channel)) { s += 2; r.push("the right channel"); }
    const nm = c.name.toLowerCase(), hit = [...new Set([...words(k.name), ...words(l.name)])].filter((w) => nm.includes(w)).slice(0, 2);
    if (hit.length) { s += hit.length; r.push(`its name has “${hit.join("”, “")}”`); }
    const od = V1.outDate(l, k);
    if (od && c.when) {
      const dd = Math.abs(daysFrom(od, new Date(`${c.when}T00:00:00`)));
      if (dd <= 2) { s += 2; r.push(dd === 0 ? "sent the day it was due" : `sent ${dd} day${dd > 1 ? "s" : ""} from when it was due`); }
      else if (dd <= 7) { s += 1; r.push("sent the same week"); }
    }
    return { s, why: r.join(" · ") };
  }

  // The first object in a stats answer that carries counts: MoEngage's shape differs by route, the numbers don't.
  function counts(node, id) {
    if (!node || typeof node !== "object") return null;
    if (Array.isArray(node)) { const own = id && node.find((x) => x && (x.campaign_id === id || x.id === id)); return counts(own || null, id) || node.map((x) => counts(x, id)).find(Boolean) || null; }
    if (typeof node.sent === "number" || typeof node.attempted === "number") return node;
    for (const k of ["all_variations", "performance_stats", "campaigns", "data", "stats"]) if (node[k]) { const got = counts(node[k], id); if (got) return got; }
    for (const v of Object.values(node)) { const got = counts(v, id); if (got) return got; }
    return null;
  }

  async function moe(l, force) {
    const d = dat(l), links = Object.values(setup(l).links || {}), today = TODAY;
    await Promise.all(links.map(async (c) => {
      const start = c.when ? new Date(`${c.when}T00:00:00`) : addDays(launchDate(l) || today, -14);
      const end = new Date(Math.min(addDays(start, 29).getTime(), today.getTime()));
      if (start > today) { d.moe[c.id] = { wait: `Sends ${fmtDay(start)}`, at: Date.now() }; return; }
      try {
        const res = await mcp().callTool(MOE, "get_campaign_stats", { campaign_ids: [c.id], start_date: toISO(start), end_date: toISO(end), context: "Spotlight: numbers for a touchpoint's linked campaign", intent: "performance_analysis" }, force ? {} : { cache: { staleTime: AGE, gcTime: 3600000 } });
        const s = counts(res && res.payload, c.id);
        d.moe[c.id] = s ? { sent: s.sent ?? s.attempted, open: c.channel === "EMAIL" ? +s.open_rate : null, click: +s.ctr, clicks: s.click, at: Date.now() } : { wait: "No numbers for it yet", at: Date.now() };
      } catch (e) { d.err.moe = why(e, "MoEngage"); }
    }));
  }
  async function ph(l) {
    const d = dat(l), ev = setup(l).event, d0 = launchDate(l);
    if (!d0 || d0 > TODAY) { d.ph = { wait: "Counts start on launch day" }; return; }
    const day = `${toISO(d0)} 00:00:00`, e = String(ev).replace(/\\/g, "\\\\").replace(/'/g, "\\'");
    try {
      const res = await mcp().callTool(PH, "query", { query: `SELECT uniq(person_id), uniqIf(person_id, timestamp < toDateTime('${day}') + INTERVAL 7 DAY) FROM events WHERE event = '${e}' AND timestamp >= toDateTime('${day}')` });
      const row = ((res && res.payload && res.payload.results) || [])[0] || [];
      d.ph = { all: +row[0] || 0, d7: +row[1] || 0, at: Date.now() };
    } catch (er) { d.err.ph = why(er, "PostHog"); }
  }
  async function rd(l, force) {
    const d = dat(l), q = setup(l).redash;
    try {
      const res = await mcp().callTool(RD, "query_result", { query_id: String(q.q), max_age: force ? 0 : 1800 });
      const p = (res && res.payload) || {}, row = (p.rows || [])[0] || {}, col = q.col && q.col in row ? q.col : (p.columns || Object.keys(row)).find((k) => typeof row[k] === "number");
      d.rd = col ? { value: row[col], col, name: p.name || "", ran: p.retrieved_at || "", at: Date.now() } : { wait: "The query has no number in its first row" };
    } catch (e) { d.err.rd = why(e, "Redash"); }
  }
  // Every linked campaign, who tried it and who came back, in one saved query (Spotlight · Launch numbers).
  async function rdLaunch(l, force) {
    const d = dat(l), st = setup(l), links = Object.values(st.links || {}), d0 = launchDate(l);
    const whens = links.map((c) => String(c.when || "").slice(0, 10)).filter((w) => /^\d{4}-\d{2}-\d{2}$/.test(w)).sort();
    let start = whens[0] || iso(addDays(d0 || TODAY, -14)), end = whens[whens.length - 1] || iso(d0 && d0 < TODAY ? d0 : TODAY);
    if (end < start) end = start;
    if (daysFrom(new Date(`${start}T00:00:00`), new Date(`${end}T00:00:00`)) > 62) end = iso(addDays(new Date(`${start}T00:00:00`), 62));
    try {
      const res = await rdq("launch", { campaign_ids: links.map((c) => c.id).join(","), start, end, event: st.event || "", launch_day: iso(d0 || TODAY) }, force);
      const all = rows(res), at = Date.now();
      for (const c of links) {
        const r = all.find((x) => x.kind === "campaign" && x.id === c.id);
        if (!r) { d.moe[c.id] = { wait: new Date(`${start}T00:00:00`) > TODAY ? `Sends ${fmtDay(new Date(`${start}T00:00:00`))}` : "Nothing sent from it in those days", at }; continue; }
        if (/^Campaign /.test(c.name || "") && r.name) { c.name = r.name; c.channel = r.channel || c.channel; }
        const sent = +r.sent || 0;
        d.moe[c.id] = { sent, open: r.channel === "EMAIL" && sent ? (100 * r.opened) / sent : null, click: sent ? (100 * r.clicked) / sent : 0, clicks: +r.clicked || 0, tried: +r.tried_7d || 0, at };
      }
      const t = all.find((x) => x.kind === "launch") || {};
      d.rdl = { reached: +t.sent || 0, opened: +t.opened || 0, clicked: +t.clicked || 0, at };
      d.ph = !st.event ? null : !d0 || d0 > TODAY ? { wait: "Counts start on launch day" } : { all: +t.tried_all || 0, d7: +t.tried_7d || 0, back: daysFrom(d0, TODAY) >= 7 ? +t.came_back || 0 : null, at };
    } catch (e) { d.err.moe = why(e, "Redash"); }
  }
  async function refresh(l, force) {
    if (busy[l.id]) return;
    const st = setup(l), d = dat(l);
    busy[l.id] = 1; d.err = {}; render();
    if (!mcp()) d.err.all = why(null, viaRd() ? "Redash" : "MoEngage");
    else if (viaRd()) await Promise.allSettled([(Object.keys(st.links || {}).length || st.event) && rdLaunch(l, force), st.redash && st.redash.q && rd(l, force)].filter(Boolean));
    else await Promise.allSettled([Object.keys(st.links || {}).length && moe(l, force), st.event && ph(l), st.redash && st.redash.q && rd(l, force)].filter(Boolean));
    d.at = Date.now(); busy[l.id] = 0; keep(); render();
  }
  V1.measRefresh = refresh;
  // 17 Dec: Set up + adoption (v1zzz…-adopt.js) builds on these.
  V1.measWhy = why; V1.measLinkable = linkable; V1.measHas = has; V1.measViaRd = viaRd;

  /* ── The card: one row per touchpoint, then Tried it, then the team's own number ── */
  const btn = (act, l, label, extra = "") => `<button class="btn sm" data-act="${act}" data-id="${l.id}" ${extra}>${label}</button>`;
  function card(l) {
    const st = setup(l), d = dat(l), b = busy[l.id];
    if (has(l) && mcp() && !b && Date.now() - (d.at || 0) > AGE) setTimeout(() => refresh(l), 0);
    const tps = linkable(l);
    // 12 Dec: each source is a real table, Touchpoint · Campaign · Status, like Tasks. A touchpoint with nothing linked
    // has its Link button in the Campaign column, where the campaign will go; the status is a tag, not a circle; the
    // pods are group rows inside one table, set as titles; each source's heading uses the section style.
    const links = st.links || {}, done = (ks) => ks.filter((k) => links[k.id]).length;
    const tag = (on, yes = "Linked", no = "Not linked") => `<span class="ds-tag ${on ? "on" : "plain"}">${on ? yes : no}</span>`;
    const pick = (act, label, extra = "") => `<button class="btn sm" data-act="${act}" data-id="${l.id}" ${extra}>${icon("plus", 14)}${label}</button>`;
    const cellTx = (b1, i1) => `<span class="lx-tx"><b class="ellipsis">${b1}</b>${i1 ? `<span class="ellipsis">${i1}</span>` : ""}</span>`;
    const row = (name, meta, val, on, act, yes, no) => `<div class="lx-r msx-r" role="row"><div role="cell" class="lx-c lx-name">${cellTx(name, meta)}</div><div role="cell" class="lx-c">${val}</div><div role="cell" class="lx-c">${tag(on, yes, no)}</div><div role="cell" class="lx-c msx-a">${act}</div></div>`;
    const tpRow = (k) => {
      const c = links[k.id], s = c && d.moe[c.id], tp = `data-tp="${esc(k.id)}"`;
      const meta = `${esc(V1.WHERE[V1.cat(k).where].name)} · ${esc(V1.outLabel(l, k))}`;
      if (!c) return row(esc(k.name), meta, pick("msLink", "Link a campaign", `${tp} aria-label="Link a campaign to ${esc(k.name)}"`), false, "");
      const sub = s && s.wait ? esc(s.wait) : s ? `Sent ${n(s.sent)}${s.open != null ? ` · Opened ${pct(s.open)}` : ""} · Clicked ${pct(s.click)}${s.tried != null ? ` · ${n(s.tried)} then tried it` : ""}` : b ? "Reading…" : "Refresh to read it";
      return row(esc(k.name), meta, cellTx(esc(c.name), sub), true,
        `<button class="btn sm ghost" data-act="msLink" data-id="${l.id}" ${tp}>Change</button><button class="btn sm ghost" data-act="msUnlink" data-id="${l.id}" ${tp}>Unlink</button>`);
    };
    const phSub = d.ph && d.ph.wait ? esc(d.ph.wait) : d.ph ? `${n(d.ph.all)} people since launch day · ${n(d.ph.d7)} in the first 7 days${d.ph.back != null ? ` · ${n(d.ph.back)} came back` : ""}` : b ? "Reading…" : "Refresh to read it";
    const ph = row("The event that means someone tried it", "Counted from launch day",
      st.event ? cellTx(esc(st.event), phSub) : pick("msEvent", "Pick an event"), !!st.event,
      st.event ? `<button class="btn sm ghost" data-act="msEvent" data-id="${l.id}">Change</button>` : "", "Picked", "Not picked");
    const rq = st.redash || {}, rdSub = d.rd && d.rd.wait ? esc(d.rd.wait) : d.rd ? `${n(d.rd.value)} · ${esc(d.rd.col)}${d.rd.ran ? ` · Redash ran it ${esc(fmtDay(new Date(d.rd.ran)))}` : ""}` : b ? "Reading…" : "Refresh to read it";
    const rd = row("A saved query's first number", "Paid users, revenue, anything the team already tracks",
      rq.q ? cellTx(esc(rq.label || (d.rd && d.rd.name) || `Query ${rq.q}`), rdSub) : pick("msRd", "Add a query"), !!rq.q,
      rq.q ? `<button class="btn sm ghost" data-act="msRd" data-id="${l.id}">Change</button><button class="btn sm ghost" data-act="msRdDel" data-id="${l.id}">Remove</button>` : "", "Added", "Optional");
    const err = Object.values(d.err || {}).filter((x, i, a) => x && a.indexOf(x) === i);
    const head = (t, sub) => `<div class="msx-gh"><h3 class="t-section">${t}</h3><span class="t-meta">${sub}</span></div>`;
    const table = (c1, c2, body) => `<section class="card lx-card"><div class="lx-sc hscroll"><div class="lx msx" role="table" aria-label="${c1}">
      <div class="lx-r lx-h" role="row"><div role="columnheader" class="lx-name">${c1}</div><div role="columnheader">${c2}</div><div role="columnheader">Status</div><div role="columnheader" aria-label="Actions"></div></div>
      <div role="rowgroup">${body}</div></div></div></section>`;
    const teams = byTeam(tps).map(([t, ks]) => `<div class="msx-tg" role="row"><span class="t-title">${esc(t)}</span>${t === S.role ? `<span class="ds-tag plain">Your team</span>` : ""}<span class="t-meta tnum">${done(ks)} of ${ks.length} linked</span></div>${ks.map(tpRow).join("")}`).join("");
    return `<section class="ms ms2 msx-w" aria-label="Where the numbers come from">
      <header class="ms2-h"><span class="grow"><h2 class="t-section">Where the numbers come from</h2><p class="t-body-sm">Link each touchpoint to the campaign that carried it. Spotlight suggests one; you pick.</p></span>
        <span class="ms-up">${b ? "Reading…" : ago(d.at)}</span>${btn("msRefresh", l, b ? "Refreshing" : "Refresh", b || !has(l) ? "disabled" : "")}</header>
      ${err.length ? `<p class="ms-err" role="status">${err.map(esc).join(" ")}</p>` : ""}
      <div class="ms2-g">${head("Campaigns", `${viaRd() ? "From MoEngage, through Redash" : "From MoEngage"} · <span class="tnum">${done(tps)} of ${tps.length}</span> linked`)}
        ${tps.length ? table("Touchpoint", "Campaign", teams) : `<div class="card ms2-c"><p class="ms-none">This plan has no email, push or in-app touchpoints to link.</p></div>`}</div>
      <div class="ms2-g">${head("Tried it", viaRd() ? "From PostHog, through Redash" : "From PostHog")}${table("Measure", "Event", ph)}</div>
      <div class="ms2-g">${head("Your own number", "From Redash · optional")}${table("Measure", "Query", rd)}</div>
      <p class="ms-f">Spotlight reads these again when you open this page and they're over 10 minutes old, or when you press Refresh. ${viaRd() ? "MoEngage's export in Redash is refreshed once a day." : "MoEngage's own numbers can run a few hours behind."}</p></section>`;
  }
  V1.measCard = card;

  /* ── Real numbers, once any are read: the strip and the touchpoint table, no examples ── */
  function real(l) {
    const st = setup(l), d = dat(l), rows = [];
    for (const k of linkable(l)) { const c = (st.links || {})[k.id], s = c && d.moe[c.id]; if (s && typeof s.sent === "number") rows.push({ k, c, s }); }
    const sent = rows.reduce((a, x) => a + (x.s.sent || 0), 0), em = rows.filter((x) => x.s.open != null), emSent = em.reduce((a, x) => a + x.s.sent, 0);
    const open = emSent ? em.reduce((a, x) => a + x.s.open * x.s.sent, 0) / emSent : null, click = sent ? rows.reduce((a, x) => a + (x.s.click || 0) * x.s.sent, 0) / sent : null;
    const p = d.ph && typeof d.ph.all === "number" ? d.ph : null, r = d.rd && typeof d.rd.value === "number" ? d.rd : null;
    if (!rows.length && !p && !r) return "";
    const cell = (a, v, s) => `<div class="lh2-c"><span class="lh2-cl">${a}</span><b class="tnum">${v}</b><span class="lh2-cs">${s}</span></div>`;
    const cells = [cell("People reached", rows.length ? n(sent) : "–", rows.length ? `Sent, from ${rows.length} linked campaign${rows.length > 1 ? "s" : ""}` : "Link campaigns below"),
      cell("Opened", pct(open), em.length ? "Of emails sent" : "Email only"), cell("Clicked", pct(click), "Of everything sent"),
      cell("Tried it", p ? n(p.all) : "–", p ? "People, since launch day" : viaRd() ? "Pick its event below" : "Pick a PostHog event below")];
    if (viaRd() && p) cells.push(cell("Came back", p.back == null ? "–" : n(p.back), p.back == null ? "Counts from day 8" : "Built again on days 8 to 14"));
    if (r) cells.push(cell(esc(st.redash.label || r.name || "Redash"), n(r.value), `From Redash · ${esc(r.col)}`));
    rows.sort((a, b) => (b.s.click || 0) - (a.s.click || 0));
    const table = rows.length ? `<section class="card lh2-box lh2-res"><div class="lh2-bh"><span class="grow"><h2>Which touchpoint worked</h2><span class="lh2-bs">${viaRd() ? "Ranked by who clicked · from Redash · tried it is people it reached who used it within 7 days" : "Ranked by who clicked · from MoEngage · who then tried it needs the campaign on PostHog's events, which isn't there yet"}</span></span></div><div class="lh2-sb">
      <div class="lh2-tp ms-tp${viaRd() ? " tried" : ""}" role="table"><div class="lh2-tr h" role="row"><span>Touchpoint</span><span>Sent</span><span>Opened</span><span>Clicked</span>${viaRd() ? "<span>Tried it</span>" : ""}</div>
      ${rows.map((x, i) => `<div class="lh2-tr" role="row"><span class="lh2-tn"><span class="grow"><span class="lh2-tnr"><b class="ellipsis">${esc(x.k.name)}</b>${i === 0 && rows.length > 1 ? `<span class="otl-hc on">Best</span>` : ""}</span><i>${esc(x.c.name)}</i></span></span><span class="tnum">${n(x.s.sent)}</span><span class="tnum">${x.s.open == null ? "–" : pct(x.s.open)}</span><span class="tnum">${pct(x.s.click)}</span>${viaRd() ? `<span class="tnum">${x.s.tried == null ? "–" : n(x.s.tried)}</span>` : ""}</div>`).join("")}</div></div></section>` : "";
    return `<p class="ap-note lh2-note">Real numbers · ${ago(d.at)}</p><section class="card lh2-strip lh2-rstrip ms-strip" style="--ms-n:${cells.length}">${cells.join("")}</section>${table}`;
  }
  V1.measReal = real;
  const lhBase = V1.lhNumbers;
  V1.lhNumbers = (l) => {
    const d = viaRd() && S.measData[l.id], t = d && d.rdl;
    if (!t || !t.reached) return lhBase ? lhBase(l) : null;
    // Tried it is a share of everyone reached; Came back is a share of those who tried it in week one.
    const d0 = launchDate(l), of = (v) => (v == null ? null : Math.round((10000 * v) / t.reached) / 100), links = setup(l).links || {};
    const tp = linkable(l).filter((k) => links[k.id] && d.moe[links[k.id].id] && d.moe[links[k.id].id].sent)
      .map((k) => { const s = d.moe[links[k.id].id]; return { k, sent: s.sent, open: Math.round(s.open || 0), click: Math.round(s.click * 10) / 10, led: Math.round((10000 * (s.tried || 0)) / s.sent) / 100 }; })
      .sort((a, b) => b.led - a.led);
    return { day: d0 ? daysFrom(d0, TODAY) + 1 : 1, reached: t.reached, open: of(t.opened), click: of(t.clicked), tried: of(d.ph && d.ph.d7), kept: d.ph && d.ph.back != null && d.ph.d7 ? Math.round((10000 * d.ph.back) / d.ph.d7) / 100 : null, trend: [], tp, real: true };
  };

  /* ── Nothing read yet (10 Dec): the same strip, chart, funnel and table, in grey, so nothing made-up shows and
     nothing moves when the numbers arrive. One line says what fills it. ── */
  function skeleton(l) {
    const st = setup(l), b = busy[l.id], sk = (w) => `<span class="ms-sk" style="width:${w}px"></span>`;
    const say = b ? "Reading the numbers…" : !has(l) ? "Nothing linked yet · these fill in once a campaign is linked to a touchpoint below" : "Linked · press Refresh to read the numbers";
    const cell = (a, sub) => `<div class="lh2-c"><span class="lh2-cl">${a}</span><b>${sk(72)}</b><span class="lh2-cs">${sub}</span></div>`;
    const cells = [cell("People reached", "From MoEngage"), cell("Opened", "Of emails sent"), cell("Clicked", "Of everything sent"), cell("Tried it", st.event ? esc(st.event) : "From PostHog")];
    const W = 560, H = 160, grid = [0, 1, 2, 3].map((i) => `<line class="g" x1="0" x2="${W}" y1="${16 + i * 40}" y2="${16 + i * 40}"/>`).join("");
    const tps = linkable(l).slice(0, 6);
    return `<p class="ap-note lh2-note ms-skn">${say}</p>
      <section class="card lh2-strip lh2-rstrip ms-strip ms-skel" style="--ms-n:4">${cells.join("")}</section>
      <div class="lh2-rtwo ms-skel">
        <section class="card lh2-box"><div class="lh2-bh"><span class="grow"><h2>Tried it, day by day</h2><span class="lh2-bs">Share of people reached who used it</span></span></div><div class="lh2-chw"><svg class="lh2-ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="No numbers yet">${grid}</svg></div></section>
        <section class="card lh2-box"><div class="lh2-bh"><span class="grow"><h2>From hearing to using</h2><span class="lh2-bs">Of everyone it was for</span></span></div>
          <div class="lh2-fun">${["Reached", "Opened", "Clicked", "Tried it", "Came back"].map((a) => `<div class="lh2-fr"><span>${a}</span><span class="lh2-tbar"><i style="width:0"></i></span><b class="tnum">–</b></div>`).join("")}</div></section>
      </div>
      ${tps.length ? `<section class="card lh2-box lh2-res ms-skel"><div class="lh2-bh"><span class="grow"><h2>Which touchpoint worked</h2><span class="lh2-bs">Ranked by who clicked, once its campaign is linked</span></span></div><div class="lh2-sb">
        <div class="lh2-tp ms-tp" role="table"><div class="lh2-tr h" role="row"><span>Touchpoint</span><span>Sent</span><span>Opened</span><span>Clicked</span></div>
        ${tps.map((k) => `<div class="lh2-tr" role="row"><span class="lh2-tn"><span class="grow"><span class="lh2-tnr"><b class="ellipsis">${esc(k.name)}</b></span><i>${esc(k.owner || "")}</i></span></span><span>${sk(48)}</span><span>${sk(40)}</span><span>${sk(40)}</span></div>`).join("")}</div></div></section>` : ""}`;
  }
  V1.measSkel = skeleton;


  // The Results tab: real numbers when there are some, else the grey skeleton; the card always, to link things.
  V1.resultsTab = (l) => {
    // Real numbers, or the grey skeleton: never example numbers or a made-up chart while nothing is linked.
    return (real(l) || skeleton(l)) + card(l);
  };
  // The Overview: once numbers are read, they take the place of "Not measured yet", with a way in to link more.
  const launch0 = SCREENS.launch;
  SCREENS.launch = (r) => {
    let out = launch0(r);
    const l = r && launchById(r.id);
    if (!l || typeof out !== "string" || r.sub || !EMPTY) return out;
    const at = out.indexOf("<b>Not measured yet</b>");
    if (at < 0) return out;
    const s0 = out.lastIndexOf('<section class="card lh2-box lh2-res">', at), s1 = out.indexOf("</section>", at) + 10;
    if (s0 < 0 || s1 < 10) return out;
    const d = dat(l), rows = linkable(l).map((k) => ({ k, c: (setup(l).links || {})[k.id] })).filter((x) => x.c && d.moe[x.c.id] && typeof d.moe[x.c.id].sent === "number");
    const go = `<a class="btn sm" href="#/l/${l.id}/results">${has(l) ? "All results" : "Link campaigns"}</a>`;
    const body = rows.length
      ? `<div class="lh2-tp ms-tp" role="table"><div class="lh2-tr h" role="row"><span>Touchpoint</span><span>Sent</span><span>Opened</span><span>Clicked</span></div>${rows.sort((a, b) => (d.moe[b.c.id].click || 0) - (d.moe[a.c.id].click || 0)).slice(0, 5).map(({ k, c }) => { const s = d.moe[c.id]; return `<div class="lh2-tr" role="row"><span class="lh2-tn"><span class="grow"><b class="ellipsis">${esc(k.name)}</b><i>${esc(V1.WHERE[V1.cat(k).where].name)}</i></span></span><span class="tnum">${n(s.sent)}</span><span class="tnum">${s.open == null ? "–" : pct(s.open)}</span><span class="tnum">${pct(s.click)}</span></div>`; }).join("")}</div>`
      : `<div class="lh2-es"><span class="lh2-ei">${icon("chart", 20)}</span><b>Not measured yet</b><span>${has(l) ? "Linked. Numbers show once MoEngage or PostHog has them." : "Link each touchpoint to the MoEngage campaign that carried it, and pick the PostHog event that means someone tried it."}</span></div>`;
    const sub = rows.length ? `<span class="lh2-bs">Ranked by who clicked · from MoEngage · ${ago(d.at)}</span>` : "";
    return out.slice(0, s0) + `<section class="card lh2-box lh2-res"><div class="lh2-bh"><span class="grow"><h2>Which touchpoint worked</h2>${sub}</span>${go}</div><div class="lh2-sb">${body}</div></section>` + out.slice(s1);
  };

  /* ── Linking a campaign: search MoEngage, rank what it finds, a person picks ── */
  const listOf = (res) => { const p = (res && res.payload) || {}; const a = (p.data && p.data.campaigns) || p.campaigns || []; return Array.isArray(a) ? a : []; };
  ACT.msLink = (el) => {
    const l = launchById(el.dataset.id), k = kitFor(l).find((x) => x.id === el.dataset.tp); if (!l || !k) return false;
    S.msUi = { q: k.name, res: null, busy: false, err: "", id: "" };
    S.modal = { kind: "msLink", id: l.id, tp: k.id };
    setTimeout(() => ACT.msSearch());
  };
  IN.msLinkQ = (el) => { S.msUi.q = el.value; };
  IN.msIdQ = (el) => { S.msUi.id = el.value.trim(); };
  ACT.msSearch = () => {
    const m = S.modal, l = m && launchById(m.id), k = l && kitFor(l).find((x) => x.id === m.tp);
    if (!k || S.msUi.busy) return false;
    if (!mcp()) { S.msUi.err = why(null, viaRd() ? "Redash" : "MoEngage"); S.msUi.res = []; render(); return false; }
    S.msUi.busy = true; S.msUi.err = ""; render();
    if (viaRd()) {
      // The campaigns sent in the two weeks either side of the day it was due, on its channel.
      const od = V1.outDate(l, k) || launchDate(l) || TODAY, ch = (CHAN[V1.cat(k).where] || [])[0];
      let from = addDays(od, -14), to = addDays(od, 14);
      if (to > TODAY) to = TODAY;
      if (from > to) from = addDays(to, -14);
      // Everything sent on its channel in those weeks, and, when words are typed, the ones whose name has them.
      const base = { start: iso(from), end: iso(to), channel: ch === "EMAIL" || ch === "PUSH" ? ch : "ALL" }, q = safe(S.msUi.q);
      Promise.all([q ? rdq("campaigns", { ...base, name: q }, false).catch(() => null) : null, rdq("campaigns", { ...base, name: "" }, false)])
        .then(([named, any]) => { const seen = new Set(); S.msUi.res = [...rows(named), ...rows(any)].filter((r) => !seen.has(r.id) && seen.add(r.id)).map((r) => ({ id: String(r.id), name: r.name || String(r.id), channel: r.channel || "", status: "SENT", when: r.first_sent || "" })).map((c) => ({ ...c, ...score(l, k, c) })).sort((a, b) => b.s - a.s || String(b.when).localeCompare(String(a.when))); },
          (e) => { S.msUi.res = []; S.msUi.err = why(e, "Redash"); })
        .finally(() => { S.msUi.busy = false; render(); });
      return false;
    }
    const base = { limit: 10, status: ["SENT", "ACTIVE", "SCHEDULED", "SENDING"], context: "Spotlight: find the campaign that carried a launch's touchpoint", intent: "campaign_discovery" };
    const q = S.msUi.q.trim(), calls = [mcp().callTool(MOE, "search_campaigns", { ...base, channels: CHAN[V1.cat(k).where] })];
    if (q) calls.unshift(mcp().callTool(MOE, "search_campaigns", { ...base, name: q }));
    Promise.allSettled(calls).then((rs) => {
      const seen = new Set(), all = [];
      for (const r of rs) if (r.status === "fulfilled") for (const c of listOf(r.value).map(slim)) if (c.id && !seen.has(c.id)) { seen.add(c.id); all.push({ ...c, ...score(l, k, c) }); }
      all.sort((a, b) => b.s - a.s || String(b.when).localeCompare(String(a.when)));
      S.msUi.res = all;
      const bad = rs.find((r) => r.status === "rejected" && r.reason && r.reason.code !== "tool_error");
      if (!all.length && bad) S.msUi.err = why(bad.reason, "MoEngage");
    }).finally(() => { S.msUi.busy = false; render(); });
    return false;
  };
  MODALS.msLink = (m) => {
    const l = launchById(m.id), k = kitFor(l).find((x) => x.id === m.tp), u = S.msUi, cur = (setup(l).links || {})[m.tp];
    const res = u.res || [], best = res[0] && res[0].s >= 3 ? res[0].id : null;
    return `<div class="modal ms-m" role="dialog" aria-modal="true" aria-label="Link a campaign to ${esc(k.name)}">
      <div class="modal-head"><div><b>Link a campaign to ${esc(k.name)}</b><span>${esc(V1.WHERE[V1.cat(k).where].name)} · due ${esc(V1.outLabel(l, k))} · read-only, from MoEngage${viaRd() ? ", through Redash" : ""}</span></div><button class="btn sm" data-act="closeModal">Close</button></div>
      <div class="modal-body"><div class="ms-sr"><input class="input" data-in="msLinkQ" value="${esc(u.q)}" placeholder="Campaign name" aria-label="Campaign name"><button class="btn" data-act="msSearch" data-id="${l.id}">${u.busy ? "Searching…" : "Search"}</button></div>
        <div class="ms-list">${u.err ? `<p class="ms-err">${esc(u.err)}</p>` : ""}
          ${res.map((c) => `<div class="ms-c${c.id === best ? " best" : ""}"><span class="grow"><span class="ms-cn"><b class="ellipsis">${esc(c.name)}</b>${c.id === best ? `<span class="otl-hc on">Best match</span>` : ""}</span><i>${esc(CNAME[c.channel] || c.channel || "–")} · ${esc(String(c.status))}${c.when ? ` · ${esc(fmtDay(new Date(`${c.when}T00:00:00`)))}` : ""}${c.why ? ` · ${esc(c.why)}` : ""}</i></span>
            ${cur && cur.id === c.id ? `<span class="faint">Linked</span>` : `<button class="btn sm" data-act="msPick" data-id="${l.id}" data-c="${esc(c.id)}">Link</button>`}</div>`).join("")}
          ${u.res && !res.length && !u.err ? `<p class="ms-none">No sent, sending or scheduled campaigns match. Try fewer words, or paste its ID.</p>` : ""}
          ${!u.res ? `<p class="ms-none">${u.busy ? "Searching MoEngage…" : ""}</p>` : ""}</div>
        <div class="ms-sr ms-id"><input class="input" data-in="msIdQ" value="${esc(u.id || "")}" placeholder="Or paste its campaign ID from MoEngage" aria-label="Campaign ID"><button class="btn" data-act="msPickId" data-id="${l.id}">Link by ID</button></div></div></div>`;
  };
  const link = (l, tp, c) => {
    const k = kitFor(l).find((x) => x.id === tp);
    setup(l).links[tp] = { id: c.id, name: c.name, channel: c.channel, when: c.when };
    delete dat(l).moe[c.id]; dat(l).at = 0;
    HOOKS.log(l.id, "results", `Linked the MoEngage campaign “${c.name}” to ${k ? k.name : "a touchpoint"}`, "");
    keep(); S.modal = null; toast(`${c.name} linked to ${k ? k.name : "the touchpoint"}`);
  };
  ACT.msPick = (el) => { const m = S.modal, l = launchById(m.id), c = (S.msUi.res || []).find((x) => x.id === el.dataset.c); if (l && c) link(l, m.tp, c); };
  ACT.msPickId = () => {
    const m = S.modal, l = launchById(m.id), id = S.msUi.id; if (!l || !id) return false;
    if (!mcp() || viaRd()) { link(l, m.tp, { id, name: `Campaign ${id}`, channel: "", when: "" }); return; } // its name arrives with its numbers
    mcp().callTool(MOE, "search_campaigns", { id, limit: 1, context: "Spotlight: link a campaign by its ID", intent: "campaign_discovery" })
      .then((res) => { const c = listOf(res).map(slim)[0]; link(l, m.tp, c || { id, name: `Campaign ${id}`, channel: "", when: "" }); }, () => link(l, m.tp, { id, name: `Campaign ${id}`, channel: "", when: "" }))
      .finally(() => render());
    return false;
  };
  ACT.msUnlink = (el) => {
    const l = launchById(el.dataset.id), c = (setup(l).links || {})[el.dataset.tp]; if (!c) return false;
    delete setup(l).links[el.dataset.tp]; delete dat(l).moe[c.id];
    HOOKS.log(l.id, "results", `Unlinked the MoEngage campaign “${c.name}”`, ""); keep(); toast("Unlinked");
  };
  ACT.msRefresh = (el) => { const l = launchById(el.dataset.id); if (l) refresh(l, true); return false; };

  /* ── Picking the PostHog event ── */
  ACT.msEvent = (el) => {
    const l = launchById(el.dataset.id); if (!l) return false;
    S.msUi = { q: setup(l).event || "", ev: null, busy: false, err: "" }; S.modal = { kind: "msEvent", id: l.id };
    if (!mcp()) { S.msUi.err = why(null, viaRd() ? "Redash" : "PostHog"); S.msUi.ev = []; return; }
    S.msUi.busy = true;
    if (viaRd()) {
      rdq("events", { name: "" }, false).then((res) => { S.msUi.ev = rows(res).map((r) => ({ e: String(r.event), n: +r.people || 0, who: 1 })); }, (e) => { S.msUi.ev = []; S.msUi.err = why(e, "Redash"); })
        .finally(() => { S.msUi.busy = false; render(); });
      return;
    }
    mcp().callTool(PH, "query", { query: "SELECT event, count() AS n FROM events WHERE timestamp > now() - INTERVAL 30 DAY AND event NOT LIKE '$%' GROUP BY event ORDER BY n DESC LIMIT 300" })
      .then((res) => { S.msUi.ev = ((res && res.payload && res.payload.results) || []).map((r) => ({ e: String(r[0]), n: +r[1] || 0 })); }, (e) => { S.msUi.ev = []; S.msUi.err = why(e, "PostHog"); })
      .finally(() => { S.msUi.busy = false; render(); });
  };
  IN.msEvQ = (el) => { S.msUi.q = el.value; const box = document.querySelector(".ms-list"); if (box) box.innerHTML = evList(); };
  const evList = () => {
    const u = S.msUi, q = u.q.trim().toLowerCase(), list = (u.ev || []).filter((x) => !q || x.e.toLowerCase().includes(q)).slice(0, 40);
    const exact = q && (u.ev || []).some((x) => x.e.toLowerCase() === q);
    return `${u.err ? `<p class="ms-err">${esc(u.err)}</p>` : ""}${u.busy ? `<p class="ms-none">Reading PostHog's events from the last 30 days…</p>` : ""}
      ${list.map((x) => `<div class="ms-c"><span class="grow"><span class="ms-cn"><b class="ellipsis">${esc(x.e)}</b></span><i>${n(x.n)} ${x.who ? "people" : "times"} in the last 30 days</i></span><button class="btn sm" data-act="msEvPick" data-v="${esc(x.e)}">Use</button></div>`).join("")}
      ${q && !exact ? `<div class="ms-c"><span class="grow"><span class="ms-cn"><b class="ellipsis">${esc(u.q.trim())}</b></span><i>Not seen in the last 30 days. Use it if it's new with this launch.</i></span><button class="btn sm" data-act="msEvPick" data-v="${esc(u.q.trim())}">Use</button></div>` : ""}`;
  };
  MODALS.msEvent = (m) => {
    const l = launchById(m.id), cur = setup(l).event;
    return `<div class="modal ms-m" role="dialog" aria-modal="true" aria-label="Pick the event that means someone tried it">
      <div class="modal-head"><div><b>Which event means someone tried it?</b><span>${esc(l.name)} · Spotlight counts the people who did it from launch day</span></div><button class="btn sm" data-act="closeModal">Close</button></div>
      <div class="modal-body"><input class="input" data-in="msEvQ" value="${esc(S.msUi.q)}" placeholder="Search events, or type a new one" aria-label="Event name">
        <div class="ms-list">${evList()}</div>
        ${cur ? `<div class="ms-foot"><button class="btn sm ghost" data-act="msEvPick" data-v="">Stop counting ${esc(cur)}</button></div>` : ""}</div></div>`;
  };
  ACT.msEvPick = (el) => {
    const l = launchById(S.modal.id), v = el.dataset.v; if (!l) return false;
    if (v) setup(l).event = v; else delete setup(l).event;
    dat(l).ph = null; dat(l).at = 0;
    HOOKS.log(l.id, "results", v ? `Counts “tried it” from the PostHog event ${v}` : "Stopped counting a PostHog event", "");
    keep(); S.modal = null; toast(v ? `Counting ${v}` : "Stopped counting");
  };

  /* ── The team's own number from a Redash saved query ── */
  ACT.msRd = (el) => { const l = launchById(el.dataset.id); if (!l) return false; const q = setup(l).redash || {}; S.msUi = { q: q.q || "", col: q.col || "", label: q.label || "" }; S.modal = { kind: "msRd", id: l.id }; };
  IN.msRdId = (el) => { S.msUi.q = el.value.replace(/[^0-9]/g, ""); };
  IN.msRdCol = (el) => { S.msUi.col = el.value.trim(); };
  IN.msRdLabel = (el) => { S.msUi.label = el.value; };
  MODALS.msRd = (m) => {
    const l = launchById(m.id), u = S.msUi;
    return `<div class="modal ms-m" role="dialog" aria-modal="true" aria-label="Add a Redash number">
      <div class="modal-head"><div><b>Add a number from Redash</b><span>${esc(l.name)} · Spotlight reads the saved query's first row</span></div><button class="btn sm" data-act="closeModal">Close</button></div>
      <div class="modal-body ms-form">
        <label><span>Query number</span><input class="input" data-in="msRdId" value="${esc(u.q)}" inputmode="numeric" placeholder="1234, from redash…/queries/1234"></label>
        <label><span>What to call it</span><input class="input" data-in="msRdLabel" value="${esc(u.label)}" placeholder="Paid users from this launch"></label>
        <label><span>Column <i>optional</i></span><input class="input" data-in="msRdCol" value="${esc(u.col)}" placeholder="The first number if empty"></label>
        <p class="ms-none">Save the query in Redash with the launch's dates in it. Spotlight runs it again when the numbers are over 30 minutes old, or on Refresh.</p>
        <div class="ms-foot"><button class="btn sm" data-act="closeModal">Cancel</button><button class="btn sm primary" data-act="msRdSave" data-id="${l.id}">Save</button></div></div></div>`;
  };
  ACT.msRdSave = () => {
    const l = launchById(S.modal.id), u = S.msUi; if (!l) return false;
    if (!u.q) { toast("Add the query's number first"); return false; }
    setup(l).redash = { q: u.q, col: u.col, label: u.label.trim() }; dat(l).rd = null; dat(l).at = 0;
    HOOKS.log(l.id, "results", `Added Redash query ${u.q}${u.label.trim() ? ` (${u.label.trim()})` : ""}`, ""); keep(); S.modal = null; toast("Redash query added");
  };
  ACT.msRdDel = (el) => { const l = launchById(el.dataset.id); if (!l) return false; delete setup(l).redash; dat(l).rd = null; keep(); toast("Redash query removed"); };
})();
