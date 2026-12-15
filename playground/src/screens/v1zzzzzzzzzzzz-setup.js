/* ── Results, set up first (16 Dec, a mock with example events and numbers; reworked after a heuristic check) ──
   Two short steps for an owner: say what success looks like (one question, suggestions first), then link your
   touchpoints. Each touchpoint is one row, like Connectors in Settings: its name, what it counts in plain words, a
   status and one button. The details (a campaign, or each step's event) open in a side panel, so the list stays calm.
   Steps start from a template that fits the touchpoint and can be renamed, added or dropped, so a new kind of
   touchpoint never breaks the table. A Viewer sees Numbers only. Numbers lead with the main outcome and group
   touchpoints by kind, since an email's "sent" and a card's "shown" aren't the same thing and aren't added up.
   Spotlight keeps only the events picked here and asks Redash for those, never all of a launch's events. */
(() => {
  if (typeof isV1 !== "function" || !V1.stKit) return;
  const { catalogue, suggest, rnd, slug, short } = V1.stKit;
  S.su = store.get("su") || {};
  S.suView = {}; S.suOpen = {}; S.suUi = {}; S.suPanel = null; S.suHide = false;
  const keep = () => store.set("su", S.su);
  const cfg = (l) => (S.su[l.id] ||= { outcomes: [], back: false, tps: {} });
  const n = (v) => (typeof v === "number" ? v.toLocaleString() : "–");
  const pc = (a, b) => (b ? `${Math.round((1000 * a) / b) / 10}%` : "–");
  const where = (k) => V1.cat(k).where;
  const isCamp = (k) => ["inbox", "phone"].includes(where(k)), isEv = (k) => ["home", "web"].includes(where(k));
  const viewer = () => S.suAs === "viewer" || (!S.suAs && V1.role && V1.role() === "member");
  const ICON = { inbox: "inbox", phone: "phone", home: "home", web: "globe" };

  // Templates: where a touchpoint's steps start. Its owner can rename, add or drop any step.
  const TEMPL = { shown: ["Shown", "Clicked"], flow: ["Started", "Finished"], seen: ["Seen", "Clicked"], visit: ["Visited", "Clicked through"], own: ["Step 1"] };
  const TNAME = { shown: "Shown, then clicked", flow: "Started, then finished", seen: "Seen, then clicked", visit: "Visited, then clicked through", own: "My own steps" };
  const guess = (k) => (where(k) === "web" ? "visit" : /modal|pop|announce/i.test(k.name) ? "shown" : /tour|experience|walk|onboard|flow/i.test(k.name) ? "flow" : "seen");
  const tp = (l, k) => {
    const c = cfg(l);
    if (!c.tps[k.id]) c.tps[k.id] = isCamp(k) ? {} : { t: guess(k), steps: TEMPL[guess(k)].map((label) => ({ label, event: "" })) };
    return c.tps[k.id];
  };
  const missingOf = (l, k) => { const t = tp(l, k); return isCamp(k) ? (t.campaign ? 0 : 1) : t.steps.filter((x) => !x.event).length + (t.steps.length ? 0 : 1); };
  const linked = (l, k) => missingOf(l, k) === 0;
  const kit = (l) => kitFor(l).filter((k) => isCamp(k) || isEv(k));
  const notHere = (l) => kitFor(l).filter((k) => !isCamp(k) && !isEv(k));
  const mainOf = (l) => cfg(l).outcomes.find((o) => o.main) || cfg(l).outcomes[0] || null;
  const dayOf = (l) => { const d0 = launchDate(l); return d0 ? daysFrom(d0, TODAY) + 1 : 0; };
  const steps = (l, k) => (isCamp(k) ? (where(k) === "phone" ? ["Sent", "Opened"] : ["Sent", "Opened", "Clicked"]) : tp(l, k).steps.map((x) => x.label));
  const mine = (k) => S.role && S.role !== "All teams" && k.owner === S.role;

  // Example numbers: stable per launch, only for what's linked.
  function numbers(l) {
    const c = cfg(l), r = rnd(`${l.id}:su`), m = mainOf(l), rows = [];
    for (const k of kit(l)) {
      if (!linked(l, k)) continue;
      const labels = steps(l, k), vals = [Math.round(20000 + r() * 80000)];
      for (let i = 1; i < labels.length; i++) vals.push(Math.round(vals[i - 1] * (isCamp(k) ? (i === 1 ? 0.18 + r() * 0.2 : 0.06 + r() * 0.1) : 0.2 + r() * 0.35)));
      rows.push({ k, labels, vals, did: m ? Math.round(vals[vals.length - 1] * (0.15 + r() * 0.35)) : null });
    }
    rows.sort((a, b) => (b.did || 0) - (a.did || 0));
    // People reached, each counted once: someone sent the email and shown the card is one person, not two.
    const reached = Math.round(rows.reduce((a, x) => a + x.vals[0], 0) * 0.62);
    const did = m ? Math.round(rows.reduce((a, x) => a + (x.did || 0), 0) * 1.4 + 800) : null;
    const outs = c.outcomes.map((o) => ({ o, people: o === m ? did : Math.round((did || 0) * (0.15 + rnd(o.event)() * 0.6)) }));
    const day = dayOf(l), back = m && c.back ? (day >= 8 ? Math.round(did * (0.2 + r() * 0.25)) : null) : undefined;
    return { rows, reached, did, outs, back, day };
  }

  function spark(e, first) {
    const r = rnd(`${e}:7`), age = first ? daysFrom(first, TODAY) : 99;
    const v = [...Array(7)].map((_, i) => (6 - i > age ? 0 : 0.4 + r() * 0.6));
    const max = Math.max(...v, 0.01), pts = v.map((y, i) => `${(i * 64 / 6).toFixed(1)},${(18 - (y / max) * 16).toFixed(1)}`).join(" ");
    return `<svg class="rsu-sp" viewBox="0 0 64 20" aria-label="Last 7 days"><polyline points="${pts}"/></svg>`;
  }
  const evInfo = (l, e) => catalogue(l).find((x) => x.e === e);
  const tag = (cls, t) => `<span class="ds-tag ${cls}">${t}</span>`;
  const btn = (act, l, label, extra = "", cls = "btn sm") => `<button class="${cls}" data-act="${act}" data-id="${l.id}" ${extra}>${label}</button>`;
  const status = (l, k) => { const t = tp(l, k), m = missingOf(l, k); return !m ? tag("on", "Linked") : t.asked ? tag("risk", "Asked") : isEv(k) && t.steps.some((x) => x.event) ? tag("plain", `Needs ${m} event${m > 1 ? "s" : ""}`) : tag("plain", "Not linked"); };
  const summary = (l, k) => { const t = tp(l, k); return isCamp(k) ? (t.campaign ? esc(t.campaign) : "An email campaign: sent, opened, clicked") : t.steps.map((x) => esc(x.label)).join(" → ") || "No steps yet"; };

  // Undo: keep the launch's setup as it was, one step back.
  const snap = (l, msg) => { S.suUndo = { id: l.id, json: JSON.stringify(cfg(l)) }; toast(msg, { act: "suUndo", label: "Undo" }); };
  ACT.suUndo = () => { const u = S.suUndo; if (!u) return false; S.su[u.id] = JSON.parse(u.json); keep(); S.suUndo = null; S.toast = null; };

  /* ── Set up: 1, what success looks like; 2, link your touchpoints ── */
  function setup(l) {
    const c = cfg(l), ks = kit(l), done = ks.filter((k) => linked(l, k)).length, day = dayOf(l), d0 = launchDate(l);
    const owners = new Set(ks.filter((k) => !linked(l, k) && !tp(l, k).asked).map((k) => k.owner || "?")).size;
    const when = day > 0 ? `${esc(short(l))} went out ${fmtDay(d0)}.` : `${esc(short(l))} goes out ${d0 ? fmtDay(d0) : "soon"}; set it up before then so day one counts.`;

    // 1. One question first; the answer becomes the main outcome.
    const sugg = suggest(l, "success").filter((x) => !c.outcomes.some((o) => o.event === x.e)).slice(0, 3);
    const outRow = (o, i) => { const x = evInfo(l, o.event); return `<div class="rsu-r rsu-o">
      <span class="rsu-n"><span class="rsu-nr"><b class="ellipsis">${esc(o.label)}</b>${o.main ? tag("on", "Main") : ""}</span><span class="t-meta">${x ? `${n(x.people)} people did it in the last 30 days` : "Nobody has done it yet"}</span></span>
      ${spark(o.event, x && x.first)}
      <span class="rsu-a">${o.main ? "" : btn("suMain", l, "Make main", `data-i="${i}"`, "btn sm ghost")}<button class="btn sm ghost" data-act="suDropOut" data-id="${l.id}" data-i="${i}" aria-label="Remove ${esc(o.label)}">${icon("x", 14)}</button></span></div>`; };
    const one = c.outcomes.length
      ? `${c.outcomes.map(outRow).join("")}
        <div class="rsu-r rsu-o"><span class="rsu-n"><b>Came back</b><span class="t-meta">Did the main outcome again on days 8 to 14</span></span><span></span>
          <span class="rsu-a"><label class="sw"><input type="checkbox" role="switch" data-in="suBack" data-id="${l.id}" ${c.back ? "checked" : ""} aria-label="Count who came back"><i></i></label></span></div>
        <div class="rsu-more">${btn("suPick", l, `${icon("plus", 14)}Add another outcome`, `data-w="outcome"`, "btn sm ghost")}</div>`
      : `<div class="rsu-q"><span class="t-body-sm">Pick what people do when this launch worked. It's counted from launch day.</span>
        <span class="rsu-chips">${sugg.map((x) => `<button class="btn sm" data-act="suUseOut" data-id="${l.id}" data-e="${esc(x.e)}">${esc(x.label)}</button>`).join("")}${btn("suPick", l, `${icon("search", 14)}Something else`, `data-w="outcome"`, "btn sm ghost")}</span></div>`;

    // 2. Each touchpoint is one row; its details open in a side panel.
    const row = (k) => `<div class="rsu-r rsu-tp" data-act="suOpen" data-id="${l.id}" data-tp="${esc(k.id)}" role="button" tabindex="0" aria-label="${esc(k.name)}: ${linked(l, k) ? "linked" : "not linked"}">
      <span class="tile">${icon(ICON[where(k)], 16)}</span>
      <span class="rsu-n"><b class="ellipsis">${esc(k.name)}</b><span class="t-meta ellipsis">${esc(V1.WHERE[where(k)].name)} · ${esc(k.owner || "No owner yet")}</span></span>
      <span class="rsu-sum t-meta ellipsis">${summary(l, k)}</span>
      <span class="rsu-s">${status(l, k)}</span>
      <span class="rsu-a">${btn("suOpen", l, linked(l, k) ? "Edit" : "Link", `data-tp="${esc(k.id)}"`, linked(l, k) ? "btn sm ghost" : "btn sm")}</span></div>`;
    const vis = ks.filter((k) => !(S.suHide && linked(l, k)));
    const yours = vis.filter(mine), rest = vis.filter((k) => !mine(k));
    const group = (title, list) => (list.length ? `${title ? `<p class="rsu-gl">${title}</p>` : ""}<div class="card rsu-list">${list.map(row).join("")}</div>` : "");
    const others = notHere(l);

    return `<div class="rsu">
      <p class="t-body-sm rsu-lead">${when} Two steps, and its numbers start showing.</p>
      <section class="rsu-g"><header class="rsu-gh"><span class="rsu-num tnum">1</span><span class="grow"><h3 class="t-section">What does success look like?</h3><span class="t-meta">One main outcome; add others if they help</span></span></header>
        <div class="card rsu-list">${one}</div></section>
      <section class="rsu-g"><header class="rsu-gh"><span class="rsu-num tnum">2</span><span class="grow"><h3 class="t-section">Link the touchpoints</h3><span class="t-meta"><b class="tnum">${done} of ${ks.length}</b> linked · each owner links their own</span></span>
        <button class="linkish" data-act="suHide">${S.suHide ? "Show linked" : "Hide linked"}</button>${owners ? btn("suRemind", l, `Ask ${owners} owner${owners > 1 ? "s" : ""}`, "", "btn sm") : ""}</header>
        ${yours.length ? group(`Yours · ${esc(S.role)}`, yours) + group(rest.length ? "Everyone else" : "", rest) : group("", rest)}
        ${!vis.length ? `<div class="card rsu-list"><div class="rsu-r"><span class="t-meta">Everything is linked.</span></div></div>` : ""}
        ${others.length ? `<p class="ms-f">Not counted here: ${others.map((k) => esc(k.name)).join(", ")}. Their numbers stay in their own tools.</p>` : ""}</section>
      <p class="ms-f">Spotlight asks Redash only for the events picked here, from launch day. Example events and numbers: a mock in the playground.</p></div>`;
  }

  /* ── The side panel: one touchpoint's campaign, or its steps ── */
  function panel(l) {
    const p = S.suPanel; if (!p || p.id !== l.id) return "";
    const k = kitFor(l).find((x) => x.id === p.tp); if (!k) return "";
    const t = tp(l, k), d0 = launchDate(l) || TODAY, r = rnd(`${l.id}:${k.id}:c`);
    let body;
    if (isCamp(k)) {
      const cs = [[`${fmtDM(d0)}: ${short(l)} · ${k.name}`, d0, true], [`${fmtDM(addDays(d0, 3))}: ${short(l)} reminder`, addDays(d0, 3), true], [`${fmtDM(addDays(d0, -5))}: Weekly digest`, addDays(d0, -5), false], [`${fmtDM(addDays(d0, -12))}: Product updates`, addDays(d0, -12), false]];
      body = `<p class="ap-fl">Which campaign is this?</p><p class="ap-hint">MoEngage counts it: sent, opened${where(k) === "phone" ? "" : ", clicked"}. Likeliest first, by name and send day.</p>
        <div class="ms-list rsu-pl">${cs.map(([name, d, best]) => { const on = t.campaign === name; return `<div class="ms-c${on ? " best" : ""}"><span class="grow"><span class="ms-cn"><b class="ellipsis">${esc(name)}</b>${best && !on ? `<span class="otl-hc on">Likely</span>` : ""}</span><i>Sent ${esc(fmtDay(d))} to ${n(Math.round(20000 + r() * 60000))} people</i></span>${on ? btn("suUnlink", l, "Unlink", `data-tp="${esc(k.id)}"`, "btn sm ghost") : `<button class="btn sm" data-act="suCampSet" data-id="${l.id}" data-tp="${esc(k.id)}" data-name="${esc(name)}">Link</button>`}</div>`; }).join("")}</div>`;
    } else {
      const stepRow = (x, i) => { const ev = x.event && evInfo(l, x.event); return `<div class="rsu-st"><span class="rsu-num tnum">${i + 1}</span>
        <input class="input" data-in="suStepLabel" data-id="${l.id}" data-tp="${esc(k.id)}" data-i="${i}" value="${esc(x.label)}" aria-label="Step ${i + 1} name">
        <button class="rsu-ev${x.event ? "" : " empty"}" data-act="suPick" data-id="${l.id}" data-w="step" data-tp="${esc(k.id)}" data-i="${i}">${x.event ? `<code class="ellipsis">${esc(x.event)}</code><i>${ev ? `${n(ev.people)} people · 30 days` : "Not seen yet"}</i>` : `<span>${icon("plus", 14)}Pick its event</span>`}</button>
        ${t.steps.length > 1 ? `<button class="btn sm ghost" data-act="suDropStep" data-id="${l.id}" data-tp="${esc(k.id)}" data-i="${i}" aria-label="Remove step ${i + 1}">${icon("x", 14)}</button>` : "<span></span>"}</div>`; };
      body = `<p class="ap-fl">What does someone do here?</p><p class="ap-hint">Start from the shape that fits; rename, add or remove steps. PostHog counts each step's event.</p>
        <div class="ap-chips rsu-tm">${Object.keys(TEMPL).map((key) => `<button class="n3-chip ${t.t === key ? "on" : ""}" data-act="suT" data-id="${l.id}" data-tp="${esc(k.id)}" data-v="${key}" aria-pressed="${t.t === key}">${TNAME[key]}</button>`).join("")}</div>
        <p class="ap-fl">Steps</p><div class="rsu-sts">${t.steps.map(stepRow).join("")}</div>
        ${t.steps.length < 4 ? `<div>${btn("suAddStep", l, `${icon("plus", 14)}Add a step`, `data-tp="${esc(k.id)}"`, "btn sm ghost")}</div>` : ""}`;
    }
    const ask = !linked(l, k) && !t.asked ? btn("suAsk", l, `Ask ${esc(k.owner || "its team")} to ${isCamp(k) ? "link it" : "add the events"}`, `data-tp="${esc(k.id)}"`, "btn sm ghost") : t.asked && !linked(l, k) ? `<span class="t-meta">${esc(k.owner || "Its team")} has been asked</span>` : "";
    return `<button class="pp-scrim" data-act="suClose" aria-label="Close"></button>
      <aside class="drawer pp rsu-pp" role="dialog" aria-label="${esc(k.name)}">
        <div class="pp-head"><span class="tile">${icon(ICON[where(k)], 18)}</span><div class="grow rsu-ph"><b>${esc(k.name)}</b><span class="rsu-phs">${status(l, k)}<span class="t-meta">${esc(V1.WHERE[where(k)].name)} · ${esc(k.owner || "No owner yet")}</span></span></div><button class="btn sm" data-act="suClose">Close</button></div>
        <div class="pp-body rsu-pb">${body}</div>
        <div class="pp-foot"><div class="tp-foot">${ask}<span class="grow"></span><button class="btn sm primary" data-act="suClose">Done</button></div></div>
      </aside>`;
  }

  /* ── Numbers: the main outcome first; touchpoints grouped by kind ── */
  function chart(nb) {
    const W = 560, H = 160, grid = [0, 1, 2, 3].map((i) => `<line class="g" x1="0" x2="${W}" y1="${16 + i * 40}" y2="${16 + i * 40}"/>`).join("");
    const days = Math.min(Math.max(nb.day, 2), 14), share = nb.reached ? nb.did / nb.reached : 0, pts = [...Array(days)].map((_, i) => share * (1 - Math.exp(-(i + 1) / 3)));
    const max = Math.max(share * 1.15, 0.0001), x = (i) => (i / (days - 1)) * W, y = (v) => 136 - (v / max) * 120;
    return `<svg class="lh2-ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="Day by day">${grid}<path class="ln" d="${pts.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ")}"/><circle class="end" cx="${x(days - 1)}" cy="${y(pts[days - 1])}" r="4"/></svg>`;
  }
  function numbersView(l) {
    const c = cfg(l), ks = kit(l), nb = numbers(l), m = mainOf(l), todo = ks.filter((k) => !linked(l, k)).length, v = viewer();
    if (!nb.rows.length || !m) return `<section class="card rsu-none"><b>Nothing to count yet</b><span class="t-meta">${v ? `${esc(short(l))}'s owners are still setting up what's counted.` : `${!m ? "Say what success looks like" : "Link a touchpoint"} under Set up, and its numbers show here.`}</span>${v ? "" : btn("suView", l, "Set up", `data-v="setup"`)}</section>`;
    const lab = esc(m.label), labLow = esc(m.label.toLowerCase());
    const fresh = `<p class="ap-note lh2-note st-note rsu-note"><span class="otl-hc none">Example numbers</span><span>Day ${nb.day} since launch · updated 12 min ago · emails run about a day behind</span>${!v && !todo ? `<button class="linkish" data-act="suView" data-id="${l.id}" data-v="setup">Edit tracking</button>` : ""}</p>`;
    const nag = todo ? `<div class="rsu-nag"><span class="t-meta"><b class="tnum">${todo} of ${ks.length}</b> touchpoints aren't linked yet, so they aren't counted${v ? "; their owners have been asked" : ""}.</span>${v ? "" : btn("suView", l, "Set up", `data-v="setup"`, "btn sm ghost")}</div>` : "";
    const best = nb.rows[0];
    const cell = (a, val, sub, cls = "") => `<div class="lh2-c ${cls}"><span class="lh2-cl">${a}</span><b class="tnum">${val}</b><span class="lh2-cs">${sub}</span></div>`;
    const cells = [cell(lab, n(nb.did), "People, since launch day · the main outcome"), cell("People reached", n(nb.reached), "Each person counted once"), cell("Worked best", `<span class="ellipsis">${esc(best.k.name)}</span>`, `${n(best.did)} then ${labLow}`)];
    if (c.back) cells.push(cell("Came back", nb.back == null ? "–" : n(nb.back), nb.back == null ? "Counts from day 8" : "Did it again on days 8 to 14"));
    const top = Math.max(...nb.outs.map((x) => x.people), 1);
    const outs = nb.outs.map(({ o, people }) => `<div class="lh2-fr"><span class="ellipsis">${esc(o.label)}</span><span class="lh2-tbar"><i style="width:${Math.max(2, Math.round((100 * people) / top))}%"></i></span><b class="tnum">${n(people)}</b></div>`).join("");
    const open = S.suOpen[l.id];
    const pv = (lbl, val, of) => { const sub = [lbl && esc(lbl), of && pc(val, of)].filter(Boolean).join(" · "); return `<span class="rsu-v"><b class="tnum">${n(val)}</b>${sub ? `<i>${sub}</i>` : ""}</span>`; };
    // In the product: first step, last step; a row with more steps opens to show them all.
    const prod = nb.rows.filter((x) => isEv(x.k)), mail = nb.rows.filter((x) => isCamp(x.k));
    const prodRow = (x) => { const more = x.labels.length > 2, on = open === x.k.id; return `<div class="lh2-tr${more ? " rsu-row" : ""}" role="row" ${more ? `data-act="suRow" data-id="${l.id}" data-tp="${esc(x.k.id)}" aria-expanded="${on}"` : ""}>
      <span class="lh2-tn"><span class="grow"><span class="lh2-tnr"><b class="ellipsis">${esc(x.k.name)}</b>${x === best && nb.rows.length > 1 ? `<span class="otl-hc on">Best</span>` : ""}</span><i class="ellipsis">${esc(V1.WHERE[where(x.k)].name)}${more ? ` · ${x.labels.length} steps` : ""}</i></span></span>
      ${pv(x.labels[0], x.vals[0])}${pv(x.labels[x.labels.length - 1], x.vals[x.vals.length - 1], x.vals[0])}${pv("", x.did)}</div>
      ${more && on ? `<div class="rsu-x" role="row"><span class="rsu-xs">${x.labels.map((t, j) => `${j ? `<span class="rsu-arr">${icon("chevR", 12)}</span>` : ""}<span class="st-st"><i>${esc(t)}</i><b class="tnum">${n(x.vals[j])}</b></span>`).join("")}</span></div>` : ""}`; };
    const mailRow = (x) => `<div class="lh2-tr" role="row"><span class="lh2-tn"><span class="grow"><span class="lh2-tnr"><b class="ellipsis">${esc(x.k.name)}</b>${x === best && nb.rows.length > 1 ? `<span class="otl-hc on">Best</span>` : ""}</span><i class="ellipsis">${esc(V1.WHERE[where(x.k)].name)} · MoEngage</i></span></span>
      ${[0, 1, 2].map((j) => (x.vals[j] != null ? pv("", x.vals[j], j ? x.vals[0] : 0) : `<span class="t-meta">–</span>`)).join("")}${pv("", x.did)}</div>`;
    const table = (title, sub, head, cls, rows) => (rows ? `<section class="card lh2-box lh2-res"><div class="lh2-bh"><span class="grow"><h2>${title}</h2><span class="lh2-bs">${sub}</span></span></div><div class="lh2-sb"><div class="lh2-tp ms-tp ${cls}" role="table"><div class="lh2-tr h" role="row">${head.map((h) => `<span><span class="ellipsis">${h}</span></span>`).join("")}</div>${rows}</div></div></section>` : "");
    return `${fresh}${nag}
      <section class="card lh2-strip lh2-rstrip ms-strip rsu-strip" style="--ms-n:${cells.length}">${cells.join("")}</section>
      <div class="lh2-rtwo">
        <section class="card lh2-box"><div class="lh2-bh"><span class="grow"><h2>${lab}, day by day</h2><span class="lh2-bs">Share of people reached who did it</span></span></div><div class="lh2-chw">${chart(nb)}</div></section>
        <section class="card lh2-box"><div class="lh2-bh"><span class="grow"><h2>Outcomes</h2><span class="lh2-bs">People who did each, since launch day</span></span></div><div class="lh2-fun st-fun">${outs}</div></section>
      </div>
      ${table("In the product", `Each touchpoint's first and last step, then how many did ${lab}`, ["Touchpoint", "First step", "Last step", `Then ${lab}`], "rsu-t4", prod.map(prodRow).join(""))}
      ${table("Emails and push", `From MoEngage, then how many did ${lab}`, ["Campaign", "Sent", "Opened", "Clicked", `Then ${lab}`], "rsu-t5", mail.map(mailRow).join(""))}`;
  }

  V1.suTab = (l) => {
    const ks = kit(l), out = dayOf(l) > 0, done = ks.filter((k) => linked(l, k)).length, all = done === ks.length && mainOf(l);
    if (viewer()) return out ? numbersView(l) : `<section class="card rsu-none"><b>Numbers start ${esc(fmtDay(launchDate(l)))}</b><span class="t-meta">That's when ${esc(short(l))} goes out.</span></section>`;
    const auto = done && mainOf(l) && out ? "numbers" : "setup", v = out ? S.suView[l.id] || auto : "setup";
    // Tabs only while something is left to set up; once it's all linked, Edit tracking sits by the numbers instead.
    const tabs = !all || v === "setup" ? `<nav class="vt rsu-vt" aria-label="Results view">
      ${out ? `<a href="#/l/${l.id}/results" data-act="suView" data-id="${l.id}" data-v="numbers" ${v === "numbers" ? 'aria-current="page"' : ""}>Numbers</a>` : ""}
      <a href="#/l/${l.id}/results" data-act="suView" data-id="${l.id}" data-v="setup" ${v === "setup" ? 'aria-current="page"' : ""}>Set up${all ? "" : `<span class="vt-n tnum">${ks.length - done + (mainOf(l) ? 0 : 1)} to do</span>`}</a></nav>` : "";
    return tabs + (v === "numbers" ? numbersView(l) : setup(l)) + panel(l);
  };

  /* ── Acts ── */
  const L = (el) => launchById(el.dataset.id || (S.modal && S.modal.id));
  const K = (l, id) => kitFor(l).find((x) => x.id === id);
  ACT.suView = (el) => { S.suView[el.dataset.id] = el.dataset.v; };
  ACT.suHide = () => { S.suHide = !S.suHide; };
  ACT.suRow = (el) => { S.suOpen[el.dataset.id] = S.suOpen[el.dataset.id] === el.dataset.tp ? null : el.dataset.tp; };
  ACT.suOpen = (el) => { S.suPanel = { id: el.dataset.id, tp: el.dataset.tp }; };
  ACT.suClose = () => { S.suPanel = null; };
  ACT.suMain = (el) => { const c = cfg(L(el)); c.outcomes.forEach((o, i) => (o.main = i === +el.dataset.i)); keep(); };
  ACT.suDropOut = (el) => { const l = L(el), c = cfg(l); snap(l, `Removed “${c.outcomes[+el.dataset.i].label}”`); const [o] = c.outcomes.splice(+el.dataset.i, 1); if (o && o.main && c.outcomes[0]) c.outcomes[0].main = true; if (!c.outcomes.length) c.back = false; keep(); };
  const addOut = (l, e, label) => { const c = cfg(l); if (c.outcomes.some((o) => o.event === e)) return; c.outcomes.push({ event: e, label, main: !c.outcomes.length }); keep(); };
  ACT.suUseOut = (el) => { const l = L(el), x = evInfo(l, el.dataset.e); if (!x) return false; addOut(l, x.e, x.label); toast(`Main outcome: “${x.label}”`); };
  IN.suBack = (el) => { cfg(L(el)).back = el.checked; keep(); render(); };
  ACT.suT = (el) => { const l = L(el), t = tp(l, K(l, el.dataset.tp)), old = t.steps; t.t = el.dataset.v; t.steps = TEMPL[el.dataset.v].map((label, i) => ({ label, event: (old[i] && old[i].event) || "" })); keep(); };
  IN.suStepLabel = (el) => { const l = L(el), t = tp(l, K(l, el.dataset.tp)); t.steps[+el.dataset.i].label = el.value; keep(); return false; };
  ACT.suAddStep = (el) => { const l = L(el), t = tp(l, K(l, el.dataset.tp)); t.steps.push({ label: `Step ${t.steps.length + 1}`, event: "" }); t.t = "own"; keep(); };
  ACT.suDropStep = (el) => { const l = L(el), t = tp(l, K(l, el.dataset.tp)); snap(l, `Removed “${t.steps[+el.dataset.i].label}”`); t.steps.splice(+el.dataset.i, 1); t.t = "own"; keep(); };
  ACT.suAsk = (el) => { const l = L(el), k = K(l, el.dataset.tp); tp(l, k).asked = true; keep(); toast(`Asked ${k.owner || "its team"}: a task on the launch, “Link ${k.name}”`); };
  ACT.suRemind = (el) => { const l = L(el), ks = kit(l).filter((k) => !linked(l, k) && !tp(l, k).asked); ks.forEach((k) => (tp(l, k).asked = true)); keep(); toast(`Asked ${new Set(ks.map((k) => k.owner || "?")).size} owners: a task each, to link ${ks.length} touchpoints`); };
  ACT.suUnlink = (el) => { const l = L(el); snap(l, "Campaign unlinked"); delete tp(l, K(l, el.dataset.tp)).campaign; keep(); };
  ACT.suCampSet = (el) => { const l = L(el); tp(l, K(l, el.dataset.tp)).campaign = el.dataset.name; keep(); toast("Campaign linked"); };

  // Picking an event, for an outcome or a step: suggested first, each with its people, first day and a 7-day trend.
  ACT.suPick = (el) => { const l = L(el); S.suUi = { q: "", label: "" }; S.modal = { kind: "suPick", id: l.id, w: el.dataset.w, tp: el.dataset.tp || "", i: +el.dataset.i || 0 }; };
  IN.suQ = (el) => { S.suUi.q = el.value; const box = document.querySelector(".rsu-plist"); if (box) box.innerHTML = plist(); };
  IN.suLabel = (el) => { S.suUi.label = el.value; };
  const plist = () => {
    const m = S.modal, l = launchById(m.id), k = m.tp ? K(l, m.tp) : null, kind = m.w === "outcome" ? "success" : m.i === 0 ? "seen" : "acted";
    const q = S.suUi.q.trim().toLowerCase(), all = suggest(l, kind, k);
    const row = (x) => `<div class="ms-c"><span class="grow"><span class="ms-cn"><b class="ellipsis">${esc(m.w === "outcome" ? x.label : x.e)}</b>${x.isNew ? `<span class="otl-hc on">New</span>` : ""}</span><i>${m.w === "outcome" ? `${esc(x.e)} · ` : ""}${n(x.people)} people in 30 days · first seen ${esc(fmtDay(x.first))}</i></span>${spark(x.e, x.first)}<button class="btn sm" data-act="suSet" data-e="${esc(x.e)}">Use</button></div>`;
    if (!q) return `<p class="st-lh">Suggested for ${esc(short(l))}</p>${all.slice(0, 4).map(row).join("")}<p class="st-lh">Everything else</p>${all.slice(4).sort((a, b) => b.people - a.people).map(row).join("")}`;
    const hit = all.filter((x) => x.e.includes(q) || x.label.toLowerCase().includes(q)), raw = S.suUi.q.trim();
    const fresh = !all.some((x) => x.e === q) ? `<div class="ms-c rsu-warn"><span class="grow"><span class="ms-cn"><b class="ellipsis">${esc(raw)}</b></span><i>Nobody has done this in the last 30 days. It reads 0 until it ships; use it only if it ships with this launch.</i></span><button class="btn sm" data-act="suSet" data-e="${esc(raw)}">Use anyway</button></div>` : "";
    return hit.map(row).join("") + fresh;
  };
  MODALS.suPick = (m) => {
    const l = launchById(m.id), k = m.tp ? K(l, m.tp) : null, st = k ? tp(l, k).steps[m.i] : null;
    const title = m.w === "outcome" ? (cfg(l).outcomes.length ? "Add an outcome" : "What does success look like?") : `Which event is “${st ? st.label : "this step"}”?`;
    const sub = k ? `${esc(k.name)} · step ${m.i + 1}` : `${esc(short(l))} · counted from launch day`;
    return `<div class="modal ms-m" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="modal-head"><div><b>${esc(title)}</b><span>${sub} · example events</span></div><button class="btn sm" data-act="closeModal">Close</button></div>
      <div class="modal-body">${m.w === "outcome" ? `<label class="st-lab"><span>Call it (optional)</span><input class="input" data-in="suLabel" value="${esc(S.suUi.label)}" placeholder="e.g. Made a video" aria-label="What Results calls it"></label>` : ""}
        <input class="input" data-in="suQ" value="${esc(S.suUi.q)}" placeholder="Search events, e.g. ${esc(slug(l))}" aria-label="Search events">
        <div class="ms-list rsu-plist">${plist()}</div></div></div>`;
  };
  ACT.suSet = (el) => {
    const m = S.modal, l = launchById(m.id), e = el.dataset.e, x = evInfo(l, e), label = S.suUi.label.trim();
    if (m.w === "outcome") addOut(l, e, label || (x ? x.label : e));
    else { const t = tp(l, K(l, m.tp)); t.steps[m.i] = { ...t.steps[m.i], event: e }; keep(); }
    S.modal = null;
  };
})();
