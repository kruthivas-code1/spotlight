/* ── Results, each launch picks its own measures (16 Dec, a mock with example numbers) ──
   Opened, Clicked, Tried it and Came back fit an email; a card on the home is seen and acted on, and a launch can
   mean success by anything: sending a brief, connecting WhatsApp, upgrading. So a launch names its own success
   (a label and the event behind it), each touchpoint has its own steps by where it shows (an email is sent,
   opened, clicked; a card in the product is seen, then acted on), and Came back is optional. Nobody knows the
   product's three thousand events by heart, so Spotlight suggests: words from the launch's name, events that
   first appeared near launch day, how many people did them. A touchpoint with no event yet says so and can ask
   its team to add one. Everything here is example data, in the playground only; the current Results stay the
   default (A launch › Results measures in ⌘K). */
(() => {
  if (typeof isV1 !== "function") return;
  S.resSteps = ["fixed", "steps", "adopt", "setup", "both"].includes(store.get("resSteps")) ? store.get("resSteps") : "both"; // 17 Dec: Set up + adoption is the default (Set up first was, from 16 Dec)
  S.stm = store.get("stm") || {};
  S.stUi = {};
  const keep = () => store.set("stm", S.stm);
  const cfg = (l) => (S.stm[l.id] ||= { success: null, back: { on: false, event: "" }, tps: {} });
  const n = (v) => (typeof v === "number" ? v.toLocaleString() : "–");
  const pc = (a, b) => (b ? `${Math.round((1000 * a) / b) / 10}%` : "–");

  // How each place a touchpoint shows is measured, and from where.
  const STEPS = {
    inbox: { src: "MoEngage", steps: [["sent", "Sent"], ["open", "Opened"], ["click", "Clicked"]], link: "campaign" },
    phone: { src: "MoEngage", steps: [["sent", "Sent"], ["click", "Opened"]], link: "campaign" },
    home: { src: "PostHog", steps: [["seen", "Seen"], ["acted", "Acted on"]], link: "events" },
    web: { src: "PostHog", steps: [["seen", "Visited"], ["acted", "Clicked through"]], link: "events" },
  };
  const how = (k) => STEPS[V1.cat(k).where] || null;

  // A stable random per launch, so example numbers don't jump between renders.
  const rnd = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) % 10000) / 10000; };

  /* Example events: some made from the launch's name (new, from around its launch day), the rest the product's
     everyday ones. Each knows what it's likely for: seeing something, acting on it, or success. */
  const slug = (l) => (l.name || "launch").toLowerCase().replace(/ on emergent$/, "").split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !["the", "and", "for", "new", "now"].includes(w)).slice(0, 2).join("_") || "launch";
  const short = (l) => (l.name || "it").replace(/ on Emergent$/, "");
  function catalogue(l) {
    const s = slug(l), r = rnd(l.id), d0 = launchDate(l) || TODAY, nm = short(l);
    const mine = [
      [`${s}.card_shown`, "seen", `Saw the ${nm} card`], [`${s}.strip_shown`, "seen", `Saw the ${nm} strip`], [`${s}.modal_shown`, "seen", `Saw the ${nm} pop-up`],
      [`${s}.action_clicked`, "acted", `Clicked through`], [`${s}.modal_cta_clicked`, "acted", `Pressed the pop-up's button`], [`${s}.dismissed`, "acted", "Closed it"],
      [`${s}.started`, "success", `Started ${nm}`], [`${s}.completed`, "success", `Finished ${nm}`], [`${s}.shared`, "success", `Shared from ${nm}`],
    ].map(([e, kind, label], i) => ({ e, kind, label, people: Math.round((kind === "seen" ? 60000 : kind === "acted" ? 18000 : 6000) * (0.5 + r())), first: addDays(d0, -1 - (i % 3)), mine: true }));
    const every = [
      ["home_viewed", "seen", "Opened the home"], ["nudge_shown", "seen", "Saw a nudge"], ["popup_shown", "seen", "Saw a pop-up"],
      ["nudge_clicked", "acted", "Pressed a nudge"], ["prompt_box_clicked", "acted", "Clicked the prompt box"],
      ["prompt_sent", "success", "Sent a task"], ["app_built", "success", "Built an app"], ["app_published", "success", "Published an app"],
      ["plans_upgrade_clicked", "success", "Upgraded"], ["share_link_copied", "success", "Shared a link"], ["whatsapp_connected", "success", "Connected WhatsApp"],
    ].map(([e, kind, label]) => ({ e, kind, label, people: Math.round((kind === "seen" ? 900000 : kind === "acted" ? 300000 : 120000) * (0.4 + r())), first: addDays(TODAY, -400), mine: false }));
    return [...mine, ...every];
  }
  // Why an event is suggested, in words; the best first.
  function suggest(l, kind, k) {
    const words = [...new Set(`${short(l)} ${k ? k.name : ""}`.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2))];
    const d0 = launchDate(l) || TODAY;
    return catalogue(l).map((x) => {
      const hit = words.filter((w) => x.e.includes(w)), isNew = Math.abs(daysFrom(x.first, d0)) <= 7, why = [];
      let s = 0;
      if (hit.length) { s += 3; why.push(`its name has “${hit.join("”, “")}”`); }
      if (isNew) { s += 2; why.push(`new since ${fmtDay(x.first)}`); }
      if (x.kind === kind) { s += 2; why.push(kind === "seen" ? "it's a view" : kind === "acted" ? "it's a click" : "it's an outcome"); }
      return { ...x, s, why, isNew };
    }).sort((a, b) => b.s - a.s || b.people - a.people);
  }

  // Example numbers for what's set up: each touchpoint's steps, then how many of those it reached did the success.
  function numbers(l) {
    const c = cfg(l), r = rnd(`${l.id}:n`), rows = [];
    for (const k of kitFor(l)) {
      const h = how(k); if (!h) continue;
      const t = c.tps[k.id] || {};
      const ready = h.link === "campaign" ? !!t.campaign : !!(t.seen && t.acted);
      if (!ready) continue;
      const first = Math.round(20000 + r() * 80000), vals = [first];
      for (let i = 1; i < h.steps.length; i++) vals.push(Math.round(vals[i - 1] * (h.link === "campaign" ? (i === 1 ? 0.15 + r() * 0.2 : 0.05 + r() * 0.1) : 0.2 + r() * 0.3)));
      rows.push({ k, h, vals, did: c.success ? Math.round(vals[vals.length - 1] * (0.15 + r() * 0.35)) : null });
    }
    rows.sort((a, b) => (b.did || 0) - (a.did || 0));
    const reached = rows.reduce((a, x) => a + x.vals[0], 0), acted = rows.reduce((a, x) => a + x.vals[x.vals.length - 1], 0);
    const did = c.success ? Math.round(rows.reduce((a, x) => a + (x.did || 0), 0) * 1.4 + 800 + r() * 2000) : null;
    const d0 = launchDate(l), day = d0 ? daysFrom(d0, TODAY) + 1 : 0;
    const back = c.success && c.back.on ? (day >= 8 ? Math.round(did * (0.2 + r() * 0.25)) : null) : undefined;
    return { rows, reached, acted, did, back, day };
  }

  const btn = (act, l, label, extra = "") => `<button class="btn sm" data-act="${act}" data-id="${l.id}" ${extra}>${label}</button>`;
  const ghost = (act, l, label, extra = "") => `<button class="btn sm ghost" data-act="${act}" data-id="${l.id}" ${extra}>${label}</button>`;
  const tag = (on, yes, no, cls = "") => `<span class="ds-tag ${on ? "on" : cls || "plain"}">${on ? yes : no}</span>`;
  const tx = (b, i) => `<span class="lx-tx"><b class="ellipsis">${b}</b>${i ? `<span class="ellipsis">${i}</span>` : ""}</span>`;

  /* ── Today's Results layout, kept: the strip, the day-by-day chart, the funnel and the touchpoint table. What
     changes is what's in them: Opened and Clicked (email words) become Acted on it, Tried it becomes the launch's
     own success, Came back shows only when it's on, and each touchpoint row says what its steps are. Before success
     is picked, the line above the strip asks for it, with suggestions. ── */
  const sk = (w) => `<span class="ms-sk" style="width:${w}px"></span>`;
  function question(l) {
    const top = suggest(l, "success").slice(0, 3);
    return `<div class="card st-q"><span class="st-qt"><b>What counts as success for ${esc(short(l))}?</b><span>Pick what people do when it worked. Spotlight counts it from launch day.</span></span>
      <span class="st-qs">${top.map((x) => `<button class="btn sm" data-act="stUse" data-id="${l.id}" data-e="${esc(x.e)}" title="${esc(x.e)} · ${esc(x.why.join(" · "))}">${esc(x.label)}</button>`).join("")}<button class="btn sm ghost" data-act="stPick" data-id="${l.id}" data-w="success">${icon("search", 14)}Another event</button></span></div>`;
  }
  function chart(nb) {
    const W = 560, H = 160, grid = [0, 1, 2, 3].map((i) => `<line class="g" x1="0" x2="${W}" y1="${16 + i * 40}" y2="${16 + i * 40}"/>`).join("");
    if (!nb) return `<svg class="lh2-ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="No numbers yet">${grid}</svg>`;
    const days = 14, share = nb.reached ? nb.did / nb.reached : 0, pts = [...Array(days)].map((_, i) => share * (1 - Math.exp(-(i + 1) / 3)));
    const max = Math.max(share * 1.15, 0.0001), x = (i) => (i / (days - 1)) * W, y = (v) => 136 - (v / max) * 120;
    const d = pts.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
    return `<svg class="lh2-ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="Rises to ${pc(nb.did, nb.reached)} by day ${days}">${grid}<path class="ln" d="${d}"/><circle class="end" cx="${x(days - 1)}" cy="${y(pts[days - 1])}" r="4"/></svg>`;
  }
  function layout(l) {
    const c = cfg(l), s = c.success, nb0 = numbers(l), out = nb0.day > 0, nb = s && out && nb0.rows.length ? nb0 : null, lab = s ? esc(s.label) : "Success";
    const say = !s ? "" : nb ? `<p class="ap-note lh2-note st-note"><span class="otl-hc none">Example numbers</span><span>${nb.day > 0 ? `Day ${nb.day} since launch` : "Not out yet: how it will read"} · success is ${lab}, from ${esc(s.event)}</span></p>`
      : !out && launchDate(l) ? `<p class="ap-note lh2-note ms-skn">Success is ${lab} · out on ${fmtDay(launchDate(l))}, numbers start that day</p>`
      : `<p class="ap-note lh2-note ms-skn">Success is ${lab} · these fill in once a touchpoint is set up below</p>`;
    const cell = (a, v, sub) => `<div class="lh2-c"><span class="lh2-cl">${a}</span><b class="tnum">${nb ? v : sk(72)}</b><span class="lh2-cs">${sub}</span></div>`;
    const cells = [cell("People reached", nb && n(nb.reached), nb ? `Sent or seen, ${nb.rows.length} touchpoint${nb.rows.length > 1 ? "s" : ""}` : "Sent or seen"),
      cell("Acted on it", nb && pc(nb.acted, nb.reached), nb ? `${n(nb.acted)} clicked or pressed` : "Clicked or pressed"),
      cell(lab, nb && n(nb.did), s ? "People, since launch day" : "Pick it above")];
    if (c.back.on) cells.push(cell("Came back", nb && (nb.back == null ? "–" : n(nb.back)), nb && nb.back != null ? "Did it again on days 8 to 14" : "Counts from day 8"));
    const fun = [["Reached", nb && nb.reached], ["Acted on it", nb && nb.acted], [lab, nb && nb.did], ...(c.back.on ? [["Came back", nb && nb.back]] : [])];
    const top = (fun[0][1] || 1);
    const tps = kitFor(l).filter(how).slice(0, 8), byK = nb ? Object.fromEntries(nb.rows.map((x) => [x.k.id, x])) : {};
    const order = nb ? [...nb.rows.map((x) => x.k), ...tps.filter((k) => !byK[k.id])] : tps;
    const sk2 = nb ? "" : " ms-skel";
    return `${s ? say : question(l)}
      <section class="card lh2-strip lh2-rstrip ms-strip${sk2}" style="--ms-n:${cells.length}">${cells.join("")}</section>
      <div class="lh2-rtwo${sk2}">
        <section class="card lh2-box"><div class="lh2-bh"><span class="grow"><h2>${lab}, day by day</h2><span class="lh2-bs">Share of people reached who did it</span></span></div><div class="lh2-chw">${chart(nb)}</div></section>
        <section class="card lh2-box"><div class="lh2-bh"><span class="grow"><h2>From hearing to using</h2><span class="lh2-bs">Of everyone it reached</span></span></div>
          <div class="lh2-fun st-fun">${fun.map(([a, v]) => `<div class="lh2-fr"><span class="ellipsis">${a}</span><span class="lh2-tbar"><i style="width:${nb && v ? Math.max(2, Math.round((100 * v) / top)) : 0}%"></i></span><b class="tnum">${nb && v != null ? pc(v, top) : "–"}</b></div>`).join("")}</div></section>
      </div>
      ${order.length ? `<section class="card lh2-box lh2-res${sk2}"><div class="lh2-bh"><span class="grow"><h2>Which touchpoint worked</h2><span class="lh2-bs">${s ? `Ranked by the people it reached who then did: ${lab}` : "Ranked once success is picked and touchpoints are set up"}</span></span></div><div class="lh2-sb">
        <div class="lh2-tp ms-tp st-tp4" role="table"><div class="lh2-tr h" role="row"><span>Touchpoint</span><span>Reached</span><span>Acted on</span><span><span class="ellipsis">${s ? `Then ${lab}` : "Then success"}</span></span></div>
        ${order.map((k, i) => { const x = byK[k.id], h = how(k); return `<div class="lh2-tr" role="row"><span class="lh2-tn"><span class="grow"><span class="lh2-tnr"><b class="ellipsis">${esc(k.name)}</b>${x && i === 0 && nb.rows.length > 1 ? `<span class="otl-hc on">Best</span>` : ""}</span><i class="ellipsis">${esc(V1.WHERE[V1.cat(k).where].name)} · ${h.steps.map(([, t]) => t).join(" → ")}</i></span></span><span class="tnum">${x ? n(x.vals[0]) : sk(48)}</span><span class="tnum">${x ? pc(x.vals[x.vals.length - 1], x.vals[0]) : sk(40)}</span><span class="tnum">${x ? n(x.did) : sk(40)}</span></div>`; }).join("")}</div></div></section>` : ""}`;
  }

  /* ── What's measured: success, came back, and each touchpoint's steps ── */
  function setupCard(l) {
    const c = cfg(l), tps = kitFor(l).filter((k) => V1.cat(k).where in V1.WHERE);
    const row = (name, meta, val, st, act) => `<div class="lx-r msx-r" role="row"><div role="cell" class="lx-c lx-name">${tx(name, meta)}</div><div role="cell" class="lx-c">${val}</div><div role="cell" class="lx-c">${st}</div><div role="cell" class="lx-c ms-a">${act}</div></div>`;
    const table = (c1, c2, body) => `<section class="card lx-card"><div class="lx-sc hscroll"><div class="lx msx" role="table" aria-label="${c1}"><div class="lx-r lx-h" role="row"><div role="columnheader" class="lx-name">${c1}</div><div role="columnheader">${c2}</div><div role="columnheader">Status</div><div role="columnheader" aria-label="Actions"></div></div><div role="rowgroup">${body}</div></div></div></section>`;
    const pickBtn = (w, tp, label) => `<button class="btn sm" data-act="stPick" data-id="${l.id}" data-w="${w}" ${tp ? `data-tp="${esc(tp)}"` : ""}>${icon("plus", 14)}${label}</button>`;
    const evCell = (e, w, tp, label) => (e ? `<button class="st-ev" data-act="stPick" data-id="${l.id}" data-w="${w}" ${tp ? `data-tp="${esc(tp)}"` : ""} aria-label="Change ${label}"><i>${label}</i><code class="ellipsis">${esc(e)}</code></button>` : pickBtn(w, tp, label));
    const s = c.success;
    const succ = row("Success", "What people do when it worked", s ? tx(esc(s.label), `<code>${esc(s.event)}</code>`) : pickBtn("success", "", "Pick what success is"), tag(!!s, "Set", "Not set"),
      s ? ghost("stPick", l, "Change", `data-w="success"`) : "");
    const back = row("Came back", "Optional: did it again on days 8 to 14", `<label class="sw"><input type="checkbox" role="switch" data-in="stBack" data-id="${l.id}" ${c.back.on ? "checked" : ""} ${s ? "" : "disabled"} aria-label="Count who came back"><i></i></label><span class="t-meta st-bm">${s ? (c.back.event ? `Counts <code>${esc(c.back.event)}</code>` : "The success again") : "Pick success first"}</span>`,
      tag(c.back.on, "On", "Off"), c.back.on ? ghost("stPick", l, c.back.event ? "Change" : "Use another event", `data-w="back"`) : "");
    const tpRow = (k) => {
      const h = how(k), t = c.tps[k.id] || {}, meta = `${esc(V1.WHERE[V1.cat(k).where].name)} · ${esc(k.owner || "No team yet")}`;
      if (!h) return row(esc(k.name), meta, `<span class="t-meta">Not counted here. Its numbers stay in ${V1.cat(k).where === "social" ? "the social tool" : "its own tool"}.</span>`, tag(false, "", "Not measured"), "");
      if (h.link === "campaign") return row(esc(k.name), meta, t.campaign ? tx(esc(t.campaign), `${h.steps.map(([, x]) => x).join(" → ")} · from MoEngage`) : pickBtn("campaign", k.id, "Link a campaign"), tag(!!t.campaign, "Linked", "Not linked"), t.campaign ? ghost("stUnlink", l, "Unlink", `data-tp="${esc(k.id)}"`) : "");
      const ready = t.seen && t.acted, asked = t.asked;
      return row(esc(k.name), meta, `<span class="st-evs">${evCell(t.seen, "seen", k.id, h.steps[0][1])}${evCell(t.acted, "acted", k.id, h.steps[1][1])}</span>`,
        ready ? tag(true, "Tracked", "") : asked ? `<span class="ds-tag risk">Asked</span>` : tag(false, "", "Not tracked"),
        ready || asked ? "" : ghost("stAsk", l, `Ask ${esc(k.owner || "its team")}`, `data-tp="${esc(k.id)}"`));
    };
    const set = tps.filter((k) => { const h = how(k), t = c.tps[k.id] || {}; return h && (h.link === "campaign" ? t.campaign : t.seen && t.acted); }).length, can = tps.filter(how).length;
    return `<section class="ms ms2 msx-w st-w" aria-label="Where the numbers come from">
      <header class="ms2-h"><span class="grow"><h2 class="t-section">Where the numbers come from</h2><p class="t-body-sm">This launch's own success, and each touchpoint's steps by where it shows. Spotlight suggests; you pick.</p></span></header>
      <div class="ms2-g"><div class="msx-gh"><h3 class="t-section">The launch</h3><span class="t-meta">From PostHog</span></div>${table("Measure", "Event", succ + back)}</div>
      <div class="ms2-g"><div class="msx-gh"><h3 class="t-section">Each touchpoint</h3><span class="t-meta">An email is sent, opened, clicked; a card in the product is seen, then acted on · <span class="tnum">${set} of ${can}</span> set up</span></div>${table("Touchpoint", "Its steps", tps.map(tpRow).join(""))}</div>
      <p class="ms-f">A touchpoint with no event yet can ask its team for one; it becomes a task on the launch. Example events and numbers: this is a mock in the playground.</p></section>`;
  }

  /* ── The picker: suggested first, then search everything ── */
  const WHAT = { success: "success", back: "coming back", seen: "seeing it", acted: "acting on it" };
  ACT.stPick = (el) => {
    const l = launchById(el.dataset.id); if (!l) return false;
    const w = el.dataset.w, tp = el.dataset.tp || "";
    if (w === "campaign") { const k = kitFor(l).find((x) => x.id === tp); cfg(l).tps[tp] = { ...(cfg(l).tps[tp] || {}), campaign: `${fmtDM(launchDate(l) || TODAY)}: ${short(l)} · ${k ? k.name : "campaign"}` }; keep(); toast(`Example campaign linked to ${k ? k.name : "the touchpoint"}`); return; }
    const c = cfg(l);
    S.stUi = { q: "", label: w === "success" ? (c.success ? c.success.label : "") : "" };
    S.modal = { kind: "stPick", id: l.id, w, tp };
  };
  IN.stQ = (el) => { S.stUi.q = el.value; const box = document.querySelector(".st-list"); if (box) box.innerHTML = list(); };
  IN.stLabel = (el) => { S.stUi.label = el.value; };
  const list = () => {
    const m = S.modal, l = launchById(m.id), k = m.tp ? kitFor(l).find((x) => x.id === m.tp) : null, kind = m.w === "back" ? "success" : m.w;
    const q = S.stUi.q.trim().toLowerCase(), all = suggest(l, kind, k);
    const row = (x) => `<div class="ms-c"><span class="grow"><span class="ms-cn"><b class="ellipsis">${esc(x.e)}</b>${x.isNew ? `<span class="otl-hc on">New since ${esc(fmtDay(x.first))}</span>` : ""}</span><i>${n(x.people)} people in the last 30 days${x.why.length && !q ? ` · ${esc(x.why.filter((w) => !/^new since/.test(w)).join(" · "))}` : ""}</i></span><button class="btn sm" data-act="stSet" data-e="${esc(x.e)}">Use</button></div>`;
    if (!q) return `<p class="st-lh">Suggested for ${esc(short(l))}</p>${all.slice(0, 4).map(row).join("")}<p class="st-lh">Everything else</p>${all.slice(4).sort((a, b) => b.people - a.people).map(row).join("")}`;
    const hit = all.filter((x) => x.e.includes(q) || x.label.toLowerCase().includes(q)), exact = all.some((x) => x.e === q);
    return `${hit.map(row).join("")}${!exact ? `<div class="ms-c"><span class="grow"><span class="ms-cn"><b class="ellipsis">${esc(S.stUi.q.trim())}</b></span><i>Not seen in the last 30 days. Use it if it ships with this launch.</i></span><button class="btn sm" data-act="stSet" data-e="${esc(S.stUi.q.trim())}">Use</button></div>` : ""}`;
  };
  MODALS.stPick = (m) => {
    const l = launchById(m.id), k = m.tp ? kitFor(l).find((x) => x.id === m.tp) : null;
    const title = m.w === "success" ? "What does success look like?" : m.w === "back" ? "Which event means they came back?" : `Which event means someone is ${WHAT[m.w]}?`;
    const sub = k ? `${esc(k.name)} · ${esc(V1.WHERE[V1.cat(k).where].name)}` : `${esc(short(l))} · counted from launch day`;
    return `<div class="modal ms-m" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="modal-head"><div><b>${esc(title)}</b><span>${sub} · example events</span></div><button class="btn sm" data-act="closeModal">Close</button></div>
      <div class="modal-body">${m.w === "success" ? `<label class="st-lab"><span>Call it</span><input class="input" data-in="stLabel" value="${esc(S.stUi.label)}" placeholder="e.g. Sent a video brief" aria-label="What Results calls it"></label>` : ""}
        <input class="input" data-in="stQ" value="${esc(S.stUi.q)}" placeholder="Search every event, or type a new one" aria-label="Event name">
        <div class="ms-list st-list">${list()}</div></div></div>`;
  };
  ACT.stSet = (el) => {
    const m = S.modal, l = launchById(m.id), e = el.dataset.e; if (!l || !e) return false;
    const c = cfg(l), x = catalogue(l).find((y) => y.e === e);
    if (m.w === "success") c.success = { event: e, label: S.stUi.label.trim() || (x ? x.label : e) };
    else if (m.w === "back") c.back.event = e;
    else c.tps[m.tp] = { ...(c.tps[m.tp] || {}), [m.w]: e };
    keep(); S.modal = null;
  };
  ACT.stUse = (el) => { const l = launchById(el.dataset.id), x = l && catalogue(l).find((y) => y.e === el.dataset.e); if (!x) return false; cfg(l).success = { event: x.e, label: x.label }; keep(); toast(`Success is “${x.label}”`); };
  IN.stBack = (el) => { const l = launchById(el.dataset.id); if (!l) return; cfg(l).back.on = el.checked; keep(); render(); };
  ACT.stUnlink = (el) => { const l = launchById(el.dataset.id); if (!l) return false; delete (cfg(l).tps[el.dataset.tp] || {}).campaign; keep(); };
  ACT.stAsk = (el) => {
    const l = launchById(el.dataset.id), k = l && kitFor(l).find((x) => x.id === el.dataset.tp); if (!k) return false;
    cfg(l).tps[k.id] = { ...(cfg(l).tps[k.id] || {}), asked: true }; keep();
    toast(`Asked ${k.owner || "its team"} to add a tracking event for ${k.name}`);
  };

  // A switch on the tab itself, so the two can be compared without ⌘K (the playground only; this file isn't in production).
  const sw = () => `<div class="st-sw"><span class="t-meta">Measures</span><span class="seg" role="group" aria-label="Measures">${[["fixed", "Today"], ["steps", "Each launch picks"], ["setup", "Set up first"]].map(([k, t]) => `<button data-act="stMode" data-v="${k}" aria-pressed="${S.resSteps === k}">${t}</button>`).join("")}</span></div>`;
  ACT.stMode = (el) => { S.resSteps = el.dataset.v; store.set("resSteps", S.resSteps); };
  const prev = V1.resultsTab;
  V1.stKit = { catalogue, suggest, rnd, slug, short };
  V1.resultsTab = (l) => ( // 17 Dec: the switch lives in ⌘K only (Results measures)
    S.resSteps === "steps" ? layout(l) + setupCard(l) : S.resSteps === "setup" && V1.suTab ? V1.suTab(l) : prev(l));
})();
