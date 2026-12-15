/* ── Results, set up first (16 Dec, a mock with example events and numbers) ──
   Until something is linked, linking is the job, so Results opens on Set up: one screen where each touchpoint's
   owner links theirs (an email or push to its MoEngage campaign; anything in the product to the PostHog events for
   its steps) and the launch names what success looks like. Steps aren't fixed names: a touchpoint starts from a
   template that fits it (a pop-up is shown, then clicked; a tour is started, then finished) and its owner can rename,
   add or drop steps, so a new kind of touchpoint never breaks the table. Success is a list: one main outcome, more if
   they help. Once something is linked, Results opens on Numbers, and what isn't linked yet is one line, not a wall.
   Spotlight keeps only the events each launch picked, so Redash counts those few, never all of a launch's events. */
(() => {
  if (typeof isV1 !== "function" || !V1.stKit) return;
  const { catalogue, suggest, rnd, slug, short } = V1.stKit;
  S.su = store.get("su") || {};
  S.suView = {}; S.suOpen = {}; S.suUi = {}; S.suFilter = "all";
  const keep = () => store.set("su", S.su);
  const cfg = (l) => (S.su[l.id] ||= { outcomes: [], back: false, tps: {} });
  const n = (v) => (typeof v === "number" ? v.toLocaleString() : "–");
  const pc = (a, b) => (b ? `${Math.round((1000 * a) / b) / 10}%` : "–");
  const where = (k) => V1.cat(k).where;
  const isCamp = (k) => ["inbox", "phone"].includes(where(k)), isEv = (k) => ["home", "web"].includes(where(k));

  // Templates: where a touchpoint's steps start. Its owner can rename, add or drop any of them.
  const TEMPL = { shown: ["Shown", "Clicked"], seen: ["Seen", "Clicked"], flow: ["Started", "Finished"], visit: ["Visited", "Clicked through"], own: ["Step 1"] };
  const TNAME = { shown: "Shown → Clicked", seen: "Seen → Clicked", flow: "Started → Finished", visit: "Visited → Clicked through", own: "Your own steps" };
  const guess = (k) => (where(k) === "web" ? "visit" : /modal|pop|announce/i.test(k.name) ? "shown" : /tour|experience|walk|onboard|flow/i.test(k.name) ? "flow" : "seen");
  const tp = (l, k) => {
    const c = cfg(l);
    if (!c.tps[k.id]) c.tps[k.id] = isCamp(k) ? {} : { t: guess(k), steps: TEMPL[guess(k)].map((label) => ({ label, event: "" })) };
    return c.tps[k.id];
  };
  const linked = (l, k) => { const t = tp(l, k); return isCamp(k) ? !!t.campaign : t.steps.length > 0 && t.steps.every((x) => x.event); };
  const kit = (l) => kitFor(l).filter((k) => isCamp(k) || isEv(k));
  const notHere = (l) => kitFor(l).filter((k) => !isCamp(k) && !isEv(k));
  const mainOf = (l) => cfg(l).outcomes.find((o) => o.main) || cfg(l).outcomes[0] || null;
  const dayOf = (l) => { const d0 = launchDate(l); return d0 ? daysFrom(d0, TODAY) + 1 : 0; };

  // Example numbers: stable per launch, only for what's linked.
  function numbers(l) {
    const c = cfg(l), r = rnd(`${l.id}:su`), m = mainOf(l), rows = [];
    for (const k of kit(l)) {
      if (!linked(l, k)) continue;
      const t = tp(l, k), labels = isCamp(k) ? (where(k) === "phone" ? ["Sent", "Opened"] : ["Sent", "Opened", "Clicked"]) : t.steps.map((x) => x.label);
      const vals = [Math.round(20000 + r() * 80000)];
      for (let i = 1; i < labels.length; i++) vals.push(Math.round(vals[i - 1] * (isCamp(k) ? (i === 1 ? 0.18 + r() * 0.2 : 0.06 + r() * 0.1) : 0.2 + r() * 0.35)));
      rows.push({ k, labels, vals, did: m ? Math.round(vals[vals.length - 1] * (0.15 + r() * 0.35)) : null });
    }
    rows.sort((a, b) => (b.did || 0) - (a.did || 0));
    const reached = rows.reduce((a, x) => a + x.vals[0], 0), acted = rows.reduce((a, x) => a + x.vals[x.vals.length - 1], 0);
    const did = m ? Math.round(rows.reduce((a, x) => a + (x.did || 0), 0) * 1.4 + 800) : null;
    const outs = c.outcomes.map((o) => ({ o, people: o === m ? did : Math.round((did || 0) * (0.15 + rnd(o.event)() * 0.6)) }));
    const day = dayOf(l), back = m && c.back ? (day >= 8 ? Math.round(did * (0.2 + r() * 0.25)) : null) : undefined;
    return { rows, reached, acted, did, outs, back, day };
  }

  // A 7-day trend for an event, so a picker can tell a live event from a dead one.
  function spark(e, first) {
    const r = rnd(`${e}:7`), age = first ? daysFrom(first, TODAY) : 99;
    const v = [...Array(7)].map((_, i) => (6 - i > age ? 0 : 0.4 + r() * 0.6));
    const max = Math.max(...v, 0.01), pts = v.map((y, i) => `${(i * 64 / 6).toFixed(1)},${(18 - (y / max) * 16).toFixed(1)}`).join(" ");
    return `<svg class="rsu-sp" viewBox="0 0 64 20" aria-hidden="true"><polyline points="${pts}"/></svg>`;
  }
  const evInfo = (l, e) => catalogue(l).find((x) => x.e === e);

  const tag = (cls, t) => `<span class="ds-tag ${cls}">${t}</span>`;
  const btn = (act, l, label, extra = "", cls = "btn sm") => `<button class="${cls}" data-act="${act}" data-id="${l.id}" ${extra}>${label}</button>`;

  /* ── Set up: what success looks like, then each touchpoint ── */
  function setup(l) {
    const c = cfg(l), ks = kit(l), done = ks.filter((k) => linked(l, k)).length, day = dayOf(l), d0 = launchDate(l);
    const missing = new Set(ks.filter((k) => !linked(l, k) && !tp(l, k).asked).map((k) => k.owner || "?")).size;
    const say = day > 0
      ? (done ? `${esc(short(l))} went out ${fmtDay(d0)}. What's linked is counted under Numbers; the rest isn't counted yet.` : `${esc(short(l))} went out ${fmtDay(d0)}. Link each touchpoint and say what success looks like, and its numbers start showing.`)
      : `${esc(short(l))} goes out ${d0 ? fmtDay(d0) : "soon"}. Set it up before then, so day one is counted.`;
    const head = `<header class="rsu-h"><span class="grow"><h2 class="t-section">Set up tracking</h2><p class="t-body-sm">${say}</p></span>
      <span class="rsu-prog"><span class="t-meta"><b class="tnum">${done} of ${ks.length}</b> linked</span><span class="rsu-bar"><i style="width:${ks.length ? Math.round((100 * done) / ks.length) : 0}%"></i></span></span>
      ${missing ? btn("suRemind", l, `Ask ${missing} owner${missing > 1 ? "s" : ""} to link`) : ""}</header>`;

    // What success looks like: a list, one main.
    const outRow = (o, i) => { const x = evInfo(l, o.event); return `<div class="rsu-r rsu-o">
      <span class="rsu-n grow"><b class="ellipsis">${esc(o.label)}</b><code class="ellipsis">${esc(o.event)}</code></span>
      <span class="rsu-m">${spark(o.event, x && x.first)}<span class="t-meta tnum">${x ? `${n(x.people)} people · 30 days` : "Not seen yet"}</span></span>
      <span class="rsu-s">${o.main ? tag("on", "Main") : btn("suMain", l, "Make main", `data-i="${i}"`, "btn sm ghost")}</span>
      <span class="rsu-a"><button class="btn sm ghost" data-act="suDropOut" data-id="${l.id}" data-i="${i}" aria-label="Remove ${esc(o.label)}">${icon("x", 14)}</button></span></div>`; };
    const sugg = suggest(l, "success").filter((x) => !c.outcomes.some((o) => o.event === x.e)).slice(0, 3);
    const addOut = `<div class="rsu-r rsu-add"><span class="rsu-n grow"><b>${c.outcomes.length ? "Add another outcome" : "What do people do when this launch worked?"}</b><span class="t-meta">${c.outcomes.length ? "Optional: anything else worth counting" : "Pick one to start; it becomes the main outcome"}</span></span>
      <span class="rsu-chips">${sugg.map((x) => `<button class="btn sm" data-act="suUseOut" data-id="${l.id}" data-e="${esc(x.e)}" title="${esc(x.e)} · ${esc(x.why.join(" · "))}">${icon("plus", 14)}${esc(x.label)}</button>`).join("")}${btn("suPick", l, `${icon("search", 14)}Find an event`, `data-w="outcome"`, "btn sm ghost")}</span></div>`;
    const back = `<div class="rsu-r"><span class="rsu-n grow"><b>Came back</b><span class="t-meta">Did the main outcome again on days 8 to 14</span></span>
      <span class="rsu-a"><label class="sw"><input type="checkbox" role="switch" data-in="suBack" data-id="${l.id}" ${c.back ? "checked" : ""} ${c.outcomes.length ? "" : "disabled"} aria-label="Count who came back"><i></i></label></span></div>`;

    // Each touchpoint: its owner links it.
    const tpRow = (k) => {
      const t = tp(l, k), ok = linked(l, k), meta = `${esc(V1.WHERE[where(k)].name)} · ${esc(k.owner || "No owner yet")}`;
      const st = ok ? tag("on", "Linked") : t.asked ? tag("risk", "Asked") : isEv(k) && t.steps.some((x) => x.event) ? tag("plain", `${t.steps.filter((x) => x.event).length} of ${t.steps.length}`) : tag("plain", "Not linked");
      let body, act = "", sel = "";
      if (isCamp(k)) {
        body = t.campaign ? `<span class="rsu-camp"><b class="ellipsis">${esc(t.campaign)}</b><span class="t-meta">Sent → Opened${where(k) === "phone" ? "" : " → Clicked"} · from MoEngage</span></span>` : `<span class="rsu-camp">${btn("suCamp", l, `${icon("link", 14)}Link a campaign`, `data-tp="${esc(k.id)}"`)}</span>`;
        act = t.campaign ? btn("suUnlink", l, "Unlink", `data-tp="${esc(k.id)}"`, "btn sm ghost") : "";
      } else {
        const chips = t.steps.map((x, i) => `${i ? `<span class="rsu-arr">${icon("chevR", 12)}</span>` : ""}<button class="rsu-ev${x.event ? "" : " empty"}" data-act="suPick" data-id="${l.id}" data-w="step" data-tp="${esc(k.id)}" data-i="${i}" aria-label="${esc(x.label)}: ${x.event ? esc(x.event) : "pick an event"}"><i>${esc(x.label)}</i><code class="ellipsis">${x.event ? esc(x.event) : "Pick an event"}</code></button>`).join("");
        sel = `<select class="rsu-sel" data-in="suT" data-id="${l.id}" data-tp="${esc(k.id)}" aria-label="Steps for ${esc(k.name)}">${Object.keys(TEMPL).map((key) => `<option value="${key}" ${t.t === key ? "selected" : ""}>${TNAME[key]}</option>`).join("")}</select>`;
        body = `<span class="rsu-steps"><span class="rsu-chain">${chips}${t.steps.length < 4 ? `<button class="btn sm ghost" data-act="suAddStep" data-id="${l.id}" data-tp="${esc(k.id)}">${icon("plus", 14)}Step</button>` : ""}</span></span>`;
      }
      if (!ok && !t.asked) act = btn("suAsk", l, `Ask ${esc(k.owner || "its team")}`, `data-tp="${esc(k.id)}"`, "btn sm ghost");
      return `<div class="rsu-r rsu-tp"><span class="rsu-n"><b class="ellipsis">${esc(k.name)}</b><span class="t-meta ellipsis">${meta}</span>${sel}</span>${body}<span class="rsu-s">${st}</span><span class="rsu-a">${act}</span></div>`;
    };
    const f = S.suFilter, shown = ks.filter((k) => (f === "todo" ? !linked(l, k) : f === "done" ? linked(l, k) : true));
    const filt = `<span class="seg" role="group" aria-label="Show">${[["all", `All ${ks.length}`], ["todo", `To link ${ks.length - done}`], ["done", `Linked ${done}`]].map(([v, t]) => `<button data-act="suFilter" data-v="${v}" aria-pressed="${f === v}">${t}</button>`).join("")}</span>`;
    const others = notHere(l);
    return `<div class="rsu">${head}
      <div class="rsu-g"><div class="rsu-gh"><span class="grow"><h3 class="t-section">What success looks like</h3><span class="t-meta">One main outcome, more if they help · from PostHog</span></span></div>
        <div class="card rsu-list">${c.outcomes.map(outRow).join("")}${addOut}${back}</div></div>
      <div class="rsu-g"><div class="rsu-gh"><span class="grow"><h3 class="t-section">Touchpoints</h3><span class="t-meta">Each owner links their own · emails and push from MoEngage, the rest from PostHog</span></span>${filt}</div>
        <div class="card rsu-list">${shown.map(tpRow).join("") || `<div class="rsu-r"><span class="t-meta">Nothing here.</span></div>`}</div>
        ${others.length ? `<p class="ms-f">Not counted here: ${others.map((k) => esc(k.name)).join(", ")}. Their numbers stay in their own tools.</p>` : ""}
        <p class="ms-f">Spotlight keeps only the events picked here and asks Redash for those, from launch day. Example events and numbers: a mock in the playground.</p></div></div>`;
  }

  /* ── Numbers: what's linked, counted; what isn't, one line ── */
  function chart(nb) {
    const W = 560, H = 160, grid = [0, 1, 2, 3].map((i) => `<line class="g" x1="0" x2="${W}" y1="${16 + i * 40}" y2="${16 + i * 40}"/>`).join("");
    const days = Math.min(Math.max(nb.day, 2), 14), share = nb.reached ? nb.did / nb.reached : 0, pts = [...Array(days)].map((_, i) => share * (1 - Math.exp(-(i + 1) / 3)));
    const max = Math.max(share * 1.15, 0.0001), x = (i) => (i / (days - 1)) * W, y = (v) => 136 - (v / max) * 120;
    return `<svg class="lh2-ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="Day by day">${grid}<path class="ln" d="${pts.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ")}"/><circle class="end" cx="${x(days - 1)}" cy="${y(pts[days - 1])}" r="4"/></svg>`;
  }
  function numbersView(l) {
    const c = cfg(l), ks = kit(l), nb = numbers(l), m = mainOf(l), todo = ks.filter((k) => !linked(l, k)).length;
    if (!nb.rows.length || !m) return `<section class="card rsu-none"><b>Nothing to count yet</b><span class="t-meta">${!m ? "Say what success looks like" : "Link a touchpoint"} under Set up, and its numbers show here.</span>${btn("suView", l, "Set up", `data-v="setup"`)}</section>`;
    const lab = esc(m.label);
    const nag = todo ? `<div class="rsu-nag"><span class="t-meta"><b class="tnum">${todo} of ${ks.length}</b> touchpoints aren't linked yet, so they aren't counted.</span>${btn("suView", l, "Set up", `data-v="setup"`, "btn sm ghost")}</div>` : "";
    const cell = (a, v, sub) => `<div class="lh2-c"><span class="lh2-cl">${a}</span><b class="tnum">${v}</b><span class="lh2-cs">${sub}</span></div>`;
    const cells = [cell("People reached", n(nb.reached), `First step, ${nb.rows.length} touchpoint${nb.rows.length > 1 ? "s" : ""}`), cell("Acted on it", pc(nb.acted, nb.reached), `${n(nb.acted)} did the last step`), cell(lab, n(nb.did), "Main outcome, since launch day")];
    if (c.back) cells.push(cell("Came back", nb.back == null ? "–" : n(nb.back), nb.back == null ? "Counts from day 8" : "Did it again on days 8 to 14"));
    const top = Math.max(...nb.outs.map((x) => x.people), 1);
    const outs = nb.outs.map(({ o, people }) => `<div class="lh2-fr"><span class="ellipsis">${esc(o.label)}</span><span class="lh2-tbar"><i style="width:${Math.max(2, Math.round((100 * people) / top))}%"></i></span><b class="tnum">${n(people)}</b></div>`).join("");
    const open = S.suOpen[l.id];
    const rows = nb.rows.map((x, i) => {
      const steps = x.labels.map((t, j) => `${j ? `<span class="rsu-arr">${icon("chevR", 12)}</span>` : ""}<span class="st-st"><i>${esc(t)}</i><b class="tnum">${n(x.vals[j])}</b></span>`).join("");
      return `<div class="lh2-tr rsu-row${open === x.k.id ? " open" : ""}" role="row" data-act="suRow" data-id="${l.id}" data-tp="${esc(x.k.id)}" aria-expanded="${open === x.k.id}">
        <span class="lh2-tn"><span class="grow"><span class="lh2-tnr"><b class="ellipsis">${esc(x.k.name)}</b>${i === 0 && nb.rows.length > 1 ? `<span class="otl-hc on">Best</span>` : ""}</span><i class="ellipsis">${esc(V1.WHERE[where(x.k)].name)} · ${x.labels.map(esc).join(" → ")}</i></span></span>
        <span class="tnum">${n(x.vals[0])}</span><span class="tnum">${pc(x.vals[x.vals.length - 1], x.vals[0])}</span><span class="tnum">${n(x.did)}</span></div>
        ${open === x.k.id ? `<div class="rsu-x" role="row"><span class="rsu-xs">${steps}<span class="rsu-arr">${icon("chevR", 12)}</span><span class="st-st"><i>Then ${lab}</i><b class="tnum">${n(x.did)}</b></span></span></div>` : ""}`;
    }).join("");
    return `<p class="ap-note lh2-note st-note"><span class="otl-hc none">Example numbers</span><span>Day ${nb.day} since launch · main outcome is ${lab}</span></p>${nag}
      <section class="card lh2-strip lh2-rstrip ms-strip" style="--ms-n:${cells.length}">${cells.join("")}</section>
      <div class="lh2-rtwo">
        <section class="card lh2-box"><div class="lh2-bh"><span class="grow"><h2>${lab}, day by day</h2><span class="lh2-bs">Share of people reached who did it</span></span></div><div class="lh2-chw">${chart(nb)}</div></section>
        <section class="card lh2-box"><div class="lh2-bh"><span class="grow"><h2>Outcomes</h2><span class="lh2-bs">People who did each, since launch day</span></span></div><div class="lh2-fun st-fun">${outs}</div></section>
      </div>
      <section class="card lh2-box lh2-res"><div class="lh2-bh"><span class="grow"><h2>Which touchpoint worked</h2><span class="lh2-bs">Reached is its first step, Acted its last · press a row for every step</span></span></div><div class="lh2-sb">
        <div class="lh2-tp ms-tp st-tp4" role="table"><div class="lh2-tr h" role="row"><span>Touchpoint</span><span>Reached</span><span>Acted</span><span><span class="ellipsis">Then ${lab}</span></span></div>${rows}</div></div></section>`;
  }

  V1.suTab = (l) => {
    const ks = kit(l), any = ks.some((k) => linked(l, k)) && mainOf(l), out = dayOf(l) > 0;
    const v = S.suView[l.id] || (any && out ? "numbers" : "setup"), done = ks.filter((k) => linked(l, k)).length;
    const tabs = `<div class="rsu-tabs"><span class="seg" role="group" aria-label="Results view">
      <button data-act="suView" data-id="${l.id}" data-v="numbers" aria-pressed="${v === "numbers"}" ${out ? "" : `disabled title="Numbers start on ${esc(fmtDay(launchDate(l)))}"`}>Numbers</button>
      <button data-act="suView" data-id="${l.id}" data-v="setup" aria-pressed="${v === "setup"}">Set up <span class="tnum rsu-cnt">${done}/${ks.length}</span></button></span></div>`;
    return tabs + (v === "numbers" && out ? numbersView(l) : setup(l));
  };

  /* ── Acts ── */
  const L = (el) => launchById(el.dataset.id);
  const K = (l, id) => kitFor(l).find((x) => x.id === id);
  ACT.suView = (el) => { S.suView[el.dataset.id || (S.modal && S.modal.id)] = el.dataset.v; };
  ACT.suFilter = (el) => { S.suFilter = el.dataset.v; };
  ACT.suRow = (el) => { S.suOpen[el.dataset.id] = S.suOpen[el.dataset.id] === el.dataset.tp ? null : el.dataset.tp; };
  ACT.suMain = (el) => { const c = cfg(L(el)); c.outcomes.forEach((o, i) => (o.main = i === +el.dataset.i)); keep(); };
  ACT.suDropOut = (el) => { const c = cfg(L(el)); const [o] = c.outcomes.splice(+el.dataset.i, 1); if (o && o.main && c.outcomes[0]) c.outcomes[0].main = true; if (!c.outcomes.length) c.back = false; keep(); };
  const addOut = (l, e, label) => { const c = cfg(l); if (c.outcomes.some((o) => o.event === e)) return; c.outcomes.push({ event: e, label, main: !c.outcomes.length }); keep(); };
  ACT.suUseOut = (el) => { const l = L(el), x = evInfo(l, el.dataset.e); if (!x) return false; addOut(l, x.e, x.label); toast(`Counting “${x.label}”`); };
  IN.suBack = (el) => { cfg(L(el)).back = el.checked; keep(); render(); };
  IN.suT = (el) => { const l = L(el), t = tp(l, K(l, el.dataset.tp)); const old = t.steps; t.t = el.value; t.steps = TEMPL[el.value].map((label, i) => ({ label, event: (old[i] && old[i].event) || "" })); keep(); render(); };
  ACT.suAddStep = (el) => { const l = L(el), t = tp(l, K(l, el.dataset.tp)); t.steps.push({ label: `Step ${t.steps.length + 1}`, event: "" }); t.t = "own"; keep(); };
  ACT.suAsk = (el) => { const l = L(el), k = K(l, el.dataset.tp); tp(l, k).asked = true; keep(); toast(`Asked ${k.owner || "its team"} to link ${k.name}: it's a task on the launch`); };
  ACT.suRemind = (el) => { const l = L(el), ks = kit(l).filter((k) => !linked(l, k) && !tp(l, k).asked); ks.forEach((k) => (tp(l, k).asked = true)); keep(); toast(`Asked ${new Set(ks.map((k) => k.owner || "?")).size} owners to link ${ks.length} touchpoints: a task each, on the launch`); };
  ACT.suUnlink = (el) => { const l = L(el); delete tp(l, K(l, el.dataset.tp)).campaign; keep(); };

  // Picking a MoEngage campaign: the likeliest first, by name and send day.
  ACT.suCamp = (el) => { S.modal = { kind: "suCamp", id: el.dataset.id, tp: el.dataset.tp }; };
  MODALS.suCamp = (m) => {
    const l = launchById(m.id), k = K(l, m.tp), d0 = launchDate(l) || TODAY, r = rnd(`${l.id}:${k.id}:c`);
    const cs = [[`${fmtDM(d0)}: ${short(l)} · ${k.name}`, d0, true], [`${fmtDM(addDays(d0, 3))}: ${short(l)} reminder`, addDays(d0, 3), true], [`${fmtDM(addDays(d0, -5))}: Weekly digest`, addDays(d0, -5), false], [`${fmtDM(addDays(d0, -12))}: Product updates`, addDays(d0, -12), false]];
    return `<div class="modal ms-m" role="dialog" aria-modal="true" aria-label="Link a campaign"><div class="modal-head"><div><b>Link a campaign</b><span>${esc(k.name)} · ${esc(V1.WHERE[where(k)].name)} · example campaigns</span></div><button class="btn sm" data-act="closeModal">Close</button></div>
      <div class="modal-body"><div class="ms-list">${cs.map(([name, d, best]) => `<div class="ms-c${best ? "" : ""}"><span class="grow"><span class="ms-cn"><b class="ellipsis">${esc(name)}</b>${best ? `<span class="otl-hc on">Matches</span>` : ""}</span><i>Sent ${esc(fmtDay(d))} to ${n(Math.round(20000 + r() * 60000))} people · MoEngage</i></span><button class="btn sm" data-act="suCampSet" data-name="${esc(name)}">Link</button></div>`).join("")}</div></div></div>`;
  };
  ACT.suCampSet = (el) => { const m = S.modal, l = launchById(m.id); tp(l, K(l, m.tp)).campaign = el.dataset.name; keep(); S.modal = null; toast("Campaign linked"); };

  // Picking an event, for an outcome or one step: suggested first, each with its people, first day and a 7-day trend.
  ACT.suPick = (el) => {
    const l = L(el), w = el.dataset.w, i = +el.dataset.i || 0, k = el.dataset.tp ? K(l, el.dataset.tp) : null;
    const step = k ? tp(l, k).steps[i] : null;
    S.suUi = { q: "", label: step ? step.label : "" };
    S.modal = { kind: "suPick", id: l.id, w, tp: el.dataset.tp || "", i };
  };
  IN.suQ = (el) => { S.suUi.q = el.value; const box = document.querySelector(".rsu-plist"); if (box) box.innerHTML = plist(); };
  IN.suLabel = (el) => { S.suUi.label = el.value; };
  const plist = () => {
    const m = S.modal, l = launchById(m.id), k = m.tp ? K(l, m.tp) : null, steps = k ? tp(l, k).steps : [];
    const kind = m.w === "outcome" ? "success" : m.i === 0 ? "seen" : "acted";
    const q = S.suUi.q.trim().toLowerCase(), all = suggest(l, kind, k);
    const row = (x) => `<div class="ms-c"><span class="grow"><span class="ms-cn"><b class="ellipsis">${esc(x.e)}</b>${x.isNew ? `<span class="otl-hc on">New</span>` : ""}</span><i>${n(x.people)} people · 30 days · first seen ${esc(fmtDay(x.first))}${x.why.length && !q ? ` · ${esc(x.why.filter((w) => !/^new since/.test(w)).join(" · "))}` : ""}</i></span>${spark(x.e, x.first)}<button class="btn sm" data-act="suSet" data-e="${esc(x.e)}">Use</button></div>`;
    if (!q) return `<p class="st-lh">Suggested for ${esc(short(l))}</p>${all.slice(0, 4).map(row).join("")}<p class="st-lh">Everything else</p>${all.slice(4).sort((a, b) => b.people - a.people).map(row).join("")}`;
    const hit = all.filter((x) => x.e.includes(q) || x.label.toLowerCase().includes(q));
    return `${hit.map(row).join("")}${!all.some((x) => x.e === q) ? `<div class="ms-c"><span class="grow"><span class="ms-cn"><b class="ellipsis">${esc(S.suUi.q.trim())}</b></span><i>Not seen in the last 30 days. Use it if it ships with this launch.</i></span><button class="btn sm" data-act="suSet" data-e="${esc(S.suUi.q.trim())}">Use</button></div>` : ""}`;
  };
  MODALS.suPick = (m) => {
    const l = launchById(m.id), k = m.tp ? K(l, m.tp) : null, steps = k ? tp(l, k).steps : [];
    const title = m.w === "outcome" ? "Add an outcome" : `Pick the event for “${steps[m.i] ? steps[m.i].label : "this step"}”`;
    const sub = k ? `${esc(k.name)} · step ${m.i + 1} of ${steps.length}` : `${esc(short(l))} · counted from launch day`;
    return `<div class="modal ms-m" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="modal-head"><div><b>${esc(title)}</b><span>${sub} · example events</span></div><button class="btn sm" data-act="closeModal">Close</button></div>
      <div class="modal-body"><label class="st-lab"><span>Call it</span><input class="input" data-in="suLabel" value="${esc(S.suUi.label)}" placeholder="${m.w === "outcome" ? "e.g. Made a video" : "e.g. Shown"}" aria-label="What Results calls it"></label>
        <input class="input" data-in="suQ" value="${esc(S.suUi.q)}" placeholder="Search events, e.g. ${esc(slug(l))}" aria-label="Event name">
        <div class="ms-list rsu-plist">${plist()}</div>
        ${k && steps.length > 1 ? `<div class="rsu-mf"><button class="btn sm ghost" data-act="suDropStep">Remove this step</button></div>` : ""}</div></div>`;
  };
  ACT.suSet = (el) => {
    const m = S.modal, l = launchById(m.id), e = el.dataset.e, x = evInfo(l, e), label = S.suUi.label.trim();
    if (m.w === "outcome") addOut(l, e, label || (x ? x.label : e));
    else { const t = tp(l, K(l, m.tp)); t.steps[m.i] = { label: label || t.steps[m.i].label, event: e }; keep(); }
    S.modal = null;
  };
  ACT.suDropStep = () => { const m = S.modal, l = launchById(m.id), t = tp(l, K(l, m.tp)); t.steps.splice(m.i, 1); t.t = "own"; keep(); S.modal = null; };
})();
