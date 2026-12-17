/* ── Results, set up first (16 Dec, a mock with example events and numbers; third pass) ──
   One page, no tabs. On the left, the numbers: a card for each thing this launch counts (the first is the main
   outcome; add, rename or remove cards, and the grid re-flows by how many there are), then one table for the
   touchpoints in the product and one for emails and push (sent, opened, clicked), since the two are counted
   differently and are never added up. Touchpoints sit in one table per kind (on the home, web pages, emails,
   push), each with its own columns, since each succeeds differently; one not linked yet is a grey row in its
   table with a Link button, so the page is also the setup. A toggle shows all kinds (each person once) or one
   kind, and the cards follow it. An email picks its campaign. A touchpoint in the product is a funnel of any
   length: each step is an event, narrowed if it needs to be by one of its values ("action is join"), since one
   click event often carries every button in a modal. Linking picks a suggested funnel, or builds one. Clicking a
   touchpoint opens its detail: the funnel with its drop-offs, where it was seen, everything people did in it
   (steps or not), and the last 30 days; anything deeper opens in PostHog.
   Spotlight keeps only the events picked here and asks Redash for those, never all of a launch's events. */
(() => {
  if (typeof isV1 !== "function" || !V1.stKit) return;
  const { catalogue, suggest, rnd, slug, short } = V1.stKit;
  S.su = store.get("su") || {};
  S.suUi = {};
  const keep = () => store.set("su", S.su);
  /* 17 Dec: the playground shows a filled page. A launch nobody has set up yet comes with two outcomes picked and
     most of its touchpoints linked (a few left to link, so Link still shows); a launch with no day, or one that hasn't
     launched, is drawn as if it launched ten days ago, and says so. Anything changed by hand is kept. */
  V1.exDay = (l) => { const d = launchDate(l); return d && d <= TODAY ? { d, as: false } : { d: addDays(TODAY, -10), as: true }; };
  const example = (l, c) => {
    if (c.ex) return; c.ex = 1;
    if (c.outcomes.length || Object.values(c.tps).some((t) => t.campaign || (t.steps && t.steps.length))) return;
    suggest(l, "success").slice(0, 2).forEach((x, i) => c.outcomes.push({ event: x.e, label: x.label, main: !i }));
    c.back = true;
    const d0 = V1.exDay(l).d, r = rnd(`${l.id}:ex`);
    kitFor(l).filter((k) => isCamp(k) || isEv(k)).forEach((k, i) => {
      if (i > 1 && r() < 0.25) return; // a few left to link
      c.tps[k.id] = isCamp(k) ? { campaign: `${fmtDM(d0)}: ${short(l)} · ${k.name}` } : { steps: funnels(l, k)[0].steps.map((x) => ({ ...x, f: [...x.f] })) };
    });
  };
  const cfg = (l) => { const c = (S.su[l.id] ||= { outcomes: [], back: false, tps: {} }); if (c.reached == null) c.reached = true; example(l, c); return c; };
  const n = (v) => (typeof v === "number" ? v.toLocaleString() : "–");
  const pc = (a, b) => (b ? `${Math.round((1000 * a) / b) / 10}%` : "–");
  const where = (k) => V1.cat(k).where;
  const isCamp = (k) => ["inbox", "phone"].includes(where(k)), isEv = (k) => ["home", "web"].includes(where(k));
  const evInfo = (l, e) => catalogue(l).find((x) => x.e === e);
  const viewer = () => S.suAs === "viewer" || (!S.suAs && V1.role && V1.role() === "member");
  const ICON = { inbox: "inbox", phone: "phone", home: "home", web: "globe" };

  // Example values some events carry (made up): where something was shown, and which button was pressed. One
  // click event holds every button in a modal, so a step can be narrowed to some of its values.
  const PROPS = (l) => {
    const s = slug(l), place = ["home_strip", "home_pill", "chat", "sidebar", "ready_screen"];
    return {
      [`${s}.card_shown`]: { prop: "place", values: place }, [`${s}.strip_shown`]: { prop: "place", values: place }, [`${s}.modal_shown`]: { prop: "place", values: place },
      [`${s}.action_clicked`]: { prop: "action", values: ["dismiss", "join", "view_rules", "enter", "submit", "share", "open_entry", "view_board", "retry", "copy_link"] },
      nudge_clicked: { prop: "nudge", values: ["try_it", "later", "learn_more"] },
    };
  };
  const propOf = (l, e) => PROPS(l)[e] || null;
  // How many people each value has: made up, steady per launch, the first values the most used.
  const valPeople = (l, e, v) => { const p = propOf(l, e); if (!p) return 0; const i = p.values.indexOf(v), x = evInfo(l, e); return Math.round(((x ? x.people : 20000) * (i === 0 ? 0.55 : 0.32 / (i + 0.6))) * (0.8 + rnd(`${e}:${v}`)() * 0.4)); };
  const fText = (l, st) => { const p = propOf(l, st.event); return st.f && st.f.length && p ? `${p.prop} is ${st.f.join(" or ")}` : ""; };
  const st = (label, event, f = []) => ({ label, event, f });
  // Suggested funnels for a touchpoint in the product, from its kind; the PM can change any of it.
  const funnels = (l, k) => {
    const s = slug(l), modal = /modal|pop|announce/i.test(k.name), web = where(k) === "web", flow = /tour|experience|walk|onboard|flow/i.test(k.name);
    const shown = web ? `${s}.strip_shown` : modal ? `${s}.modal_shown` : `${s}.card_shown`, ck = `${s}.action_clicked`;
    if (flow) return [
      { name: "Started, then finished", steps: [st("Started", `${s}.started`), st("Finished", `${s}.completed`)] },
      { name: "Shown, started, finished", steps: [st("Shown", shown), st("Started", `${s}.started`), st("Finished", `${s}.completed`)] },
      { name: "Shown, then clicked", steps: [st("Shown", shown), st("Clicked", ck, ["join", "enter"])] }];
    return [
      { name: "Shown, joined, entered, submitted", steps: [st("Shown", shown), st("Joined", ck, ["join"]), st("Entered", ck, ["enter"]), st("Submitted", ck, ["submit"])] },
      { name: "Shown, then joined", steps: [st("Shown", shown), st("Joined", ck, ["join"])] },
      { name: "Shown, then any button but close", steps: [st("Shown", shown), st("Pressed", ck, PROPS(l)[ck].values.filter((v) => v !== "dismiss"))] }];
  };
  const tp = (l, k) => {
    const c = cfg(l);
    if (!c.tps[k.id]) c.tps[k.id] = isCamp(k) ? {} : { steps: [] };
    const t = c.tps[k.id]; if (isEv(k) && !t.steps) t.steps = [];
    return t;
  };
  const linked = (l, k) => { const t = tp(l, k); return isCamp(k) ? !!t.campaign : t.steps.length > 1 && t.steps.every((x) => x.event); };
  const kit = (l) => kitFor(l).filter((k) => isCamp(k) || isEv(k));
  const notHere = (l) => kitFor(l).filter((k) => !isCamp(k) && !isEv(k));
  const mainOf = (l) => cfg(l).outcomes.find((o) => o.main) || cfg(l).outcomes[0] || null;
  const dayOf = (l) => daysFrom(V1.exDay(l).d, TODAY) + 1; // 17 Dec: every launch has a day to count from in the playground
  
  // Example numbers: stable per launch, only for what's linked. A funnel: each step keeps a share of the one before.
  function funnel(l, k) {
    const r = rnd(`${l.id}:${k.id}:f`), t = tp(l, k);
    const labels = isCamp(k) ? (where(k) === "phone" ? ["Sent", "Opened"] : ["Sent", "Opened", "Clicked"]) : t.steps.map((x) => x.label);
    const vals = [Math.round(20000 + r() * 80000)];
    for (let i = 1; i < labels.length; i++) vals.push(Math.round(vals[i - 1] * (isCamp(k) ? (i === 1 ? 0.18 + r() * 0.2 : 0.06 + r() * 0.1) : 0.18 + r() * 0.4)));
    const times = vals.map((v, i) => Math.round(v * (i ? 1.2 + r() * 1.8 : 2 + r() * 2)));
    return { labels, vals, times };
  }
  const KINDS = [["home", "On the home", "PostHog"], ["web", "Web pages", "PostHog"], ["inbox", "Emails", "MoEngage"], ["phone", "Push", "MoEngage"]];
  const kindName = (w) => (KINDS.find((x) => x[0] === w) || [w, w])[1];
  S.suKind = S.suKind || {};
  const kindOf = (l) => { const v = S.suKind[l.id] || "all"; return v === "all" || kit(l).some((k) => where(k) === v) ? v : "all"; };
  function numbers(l, kind = "all") {
    const c = cfg(l), r = rnd(`${l.id}:su`), m = mainOf(l), all = [];
    for (const k of kit(l)) {
      if (!linked(l, k)) { r(); continue; }
      const f = funnel(l, k);
      all.push({ k, ...f, did: m ? Math.round(f.vals[f.vals.length - 1] * (0.15 + r() * 0.35)) : null });
    }
    const rows = (kind === "all" ? all : all.filter((x) => where(x.k) === kind)).sort((a, b) => (b.did || 0) - (a.did || 0));
    const one = kind !== "all";
    // All kinds: each person once, so less than the kinds added up. One kind: only what it reached.
    const reached = Math.round(rows.reduce((a, x) => a + x.vals[0], 0) * (one ? 0.85 : 0.62));
    const did = m ? Math.round(rows.reduce((a, x) => a + (x.did || 0), 0) * (one ? 1 : 1.4) + (one ? 0 : 800)) : null;
    const people = (o) => (o === m ? did : Math.round((did || 0) * (0.15 + rnd(o.event)() * 0.6)));
    const day = dayOf(l), back = m && c.back ? (day >= 8 ? Math.round(did * (0.2 + r() * 0.25)) : null) : undefined;
    return { rows, reached, did, people, back, day, one };
  }

  function spark(e, first) {
    const r = rnd(`${e}:7`), age = first ? daysFrom(first, TODAY) : 99;
    const v = [...Array(7)].map((_, i) => (6 - i > age ? 0 : 0.4 + r() * 0.6));
    const max = Math.max(...v, 0.01), pts = v.map((y, i) => `${(i * 64 / 6).toFixed(1)},${(18 - (y / max) * 16).toFixed(1)}`).join(" ");
    return `<svg class="rsu-sp" viewBox="0 0 64 20" aria-label="Last 7 days"><polyline points="${pts}"/></svg>`;
  }
  const btn = (act, l, label, extra = "", cls = "btn sm") => `<button class="${cls}" data-act="${act}" data-id="${l.id}" ${extra}>${label}</button>`;
  const sk = (w) => `<span class="ms-sk" style="width:${w}px"></span>`;

  // Undo: the launch's setup as it was, one step back.
  const snap = (l, msg) => { S.suUndo = { id: l.id, json: JSON.stringify(cfg(l)) }; toast(msg, { act: "suUndo", label: "Undo" }); };
  ACT.suUndo = () => { const u = S.suUndo; if (!u) return false; S.su[u.id] = JSON.parse(u.json); keep(); S.suUndo = null; S.toast = null; };

  /* ── The cards: what this launch counts ── */
  function cards(l, nb, live, kind) {
    const c = cfg(l), m = mainOf(l), ed = !viewer(), list = [];
    const by = nb.one ? ` after ${kindName(kind).toLowerCase().replace(/^on the home$/, "the home")}` : "";
    c.outcomes.forEach((o, i) => list.push({ key: `o${i}`, label: o.label, main: o === m, val: live ? n(nb.people(o)) : null, sub: live && nb.reached ? `${pc(nb.people(o), nb.reached)} of reached` : "" }));
    if (c.reached) list.push({ key: "reached", label: "People reached", val: live ? n(nb.reached) : null, sub: nb.one ? "" : "Each person once" });
    if (c.back && m) list.push({ key: "back", label: "Came back", val: live ? (nb.back == null ? "–" : n(nb.back)) : null, sub: live && nb.back == null ? "From day 8" : "Again on days 8–14" });
    if (!c.outcomes.length && ed) {
      const sugg = suggest(l, "success").slice(0, 3);
      return `<section class="card rsu-ask"><div class="rsu-askh"><b>What should ${esc(short(l))} count?</b><span class="t-meta">Pick what people do when it worked. Each pick becomes a card here; the first is the main outcome.</span></div>
        <div class="rsu-chips">${sugg.map((x) => `<button class="btn sm" data-act="suUseOut" data-id="${l.id}" data-e="${esc(x.e)}">${icon("plus", 14)}${esc(x.label)}</button>`).join("")}${btn("suPick", l, `${icon("search", 14)}Something else`, `data-w="outcome"`, "btn sm ghost")}</div></section>`;
    }
    const total = list.length, cols = total <= 4 ? Math.max(total, 2) : total <= 6 ? 3 : 4;
    const card = (x) => `<${ed ? "button" : "div"} class="card rsu-cd${x.main ? " main" : ""}" ${ed ? `data-act="suCard" data-id="${l.id}" data-k="${x.key}" aria-label="Edit ${esc(x.label)}"` : ""}>
      <span class="rsu-cl"><span class="ellipsis">${esc(x.label)}</span>${x.main ? `<span class="otl-hc on">Main</span>` : ""}</span>
      <b class="tnum">${x.val == null ? sk(72) : x.val}</b>${x.sub ? `<span class="rsu-cs">${x.sub}</span>` : ""}</${ed ? "button" : "div"}>`;
    const head = `<div class="rsu-ch"><span class="grow"><b>What counts</b></span>${ed ? btn("suPick", l, `${icon("plus", 14)}Add`, `data-w="outcome"`) : ""}</div>`;
    const kinds = KINDS.filter(([w]) => kit(l).some((k) => where(k) === w));
    const tog = `<div class="rsu-kt"><span class="seg" role="group" aria-label="Show">${[["all", "All"], ...kinds].map(([w, t]) => { const ks = w === "all" ? kit(l) : kit(l).filter((k) => where(k) === w); return `<button data-act="suKind" data-id="${l.id}" data-v="${w}" aria-pressed="${kind === w}">${esc(t)} ${ks.some((k) => linked(l, k)) ? `<span class="vt-n tnum">${ks.filter((k) => linked(l, k)).length}</span>` : ""}</button>`; }).join("")}</span></div>`;
    return `<div class="rsu-ch">${tog}<span class="grow"></span>${ed ? btn("suPick", l, `${icon("plus", 14)}Add`, `data-w="outcome"`) : ""}</div><section class="rsu-cards" style="--c:${cols}">${list.map(card).join("")}</section>`;
  }

  /* ── One table per kind, each with its own columns. Linked rows open their detail; one not linked yet is a grey
     row with its Link button, yours first. ── */
  function tables(l, nb, live, kind) {
    const m = mainOf(l), ed = !viewer(), then = "Main outcome";
    const mine = (k) => S.role && S.role !== "All teams" && k.owner === S.role;
    const cell = (val, sub, of) => `<span class="rsu-v"><b class="tnum">${live ? n(val) : sk(48)}</b>${live && (sub || of) ? `<i>${[sub && esc(sub), of && pc(val, of)].filter(Boolean).join(" · ")}</i>` : ""}</span>`;
    const best = (rows, x) => live && rows.length > 1 && x === rows[0];
    const name = (k, sub, tag = "") => `<span class="lh2-tn"><span class="grow"><span class="lh2-tnr"><b class="ellipsis">${esc(k.name)}</b>${tag}</span><i class="ellipsis">${sub}</i></span></span>`;
    const open = (x) => `data-act="suDetail" data-id="${l.id}" data-tp="${esc(x.k.id)}" title="Open ${esc(x.k.name)}"`;
    const section = ([w, title, sub]) => {
      const all = kit(l).filter((k) => where(k) === w); if (!all.length) return "";
      const rows = nb.rows.filter((x) => where(x.k) === w), off = all.filter((k) => !linked(l, k)).sort((a, b) => mine(b) - mine(a));
      const cols = w === "inbox" ? ["Campaign", "Sent", "Opened", "Clicked", then] : w === "phone" ? ["Push", "Sent", "Opened", then] : ["Touchpoint", "First step", "Last step", then];
      const live1 = rows.map((x) => { const z = x.vals.length - 1, tag = best(rows, x) ? `<span class="otl-hc on">Best</span>` : "";
        const nums = w === "inbox" ? `${cell(x.vals[0], "")}${cell(x.vals[1], "", x.vals[0])}${cell(x.vals[2], "", x.vals[0])}` : w === "phone" ? `${cell(x.vals[0], "")}${cell(x.vals[1], "", x.vals[0])}` : `${cell(x.vals[0], x.labels[0])}${cell(x.vals[z], x.labels[z], x.vals[0])}`;
        return `<div class="lh2-tr rsu-row" role="row" ${open(x)}>${name(x.k, isCamp(x.k) ? esc(tp(l, x.k).campaign || "") : esc(x.k.owner || ""), tag)}${nums}${cell(x.did, "", x.vals[z])}</div>`; }).join("");
      const off1 = off.map((k) => { const t = tp(l, k);
        return `<div class="lh2-tr rsu-off" role="row">${name(k, `${mine(k) ? "Yours" : esc(k.owner || "No owner yet")} · <span class="rsu-nl">Not linked</span>`, t.asked ? `<span class="ds-tag risk">Asked</span>` : "")}<span class="rsu-ul" style="grid-column: span ${cols.length - 1}">${ed ? btn("suLink", l, "Link", `data-tp="${esc(k.id)}"`) : `<span class="t-meta">Not counted yet</span>`}</span></div>`; }).join("");
      const ask = ed ? off.filter((k) => !tp(l, k).asked) : [], owners = new Set(ask.map((k) => k.owner || "?")).size;
      return `<section class="card lh2-box lh2-res"><div class="lh2-bh"><span class="grow"><h2>${title}</h2><span class="lh2-bs">${sub}</span></span><span class="rsu-bhr">${owners ? `<button class="linkish" data-act="suRemind" data-id="${l.id}" data-w="${w}">Ask ${owners} owner${owners > 1 ? "s" : ""}</button>` : ""}${off.length ? `<span class="t-meta tnum">${all.length - off.length} of ${all.length} linked</span>` : ""}</span></div><div class="lh2-sb">
        <div class="lh2-tp ms-tp ${cols.length === 5 ? "rsu-t5" : "rsu-t4"}" role="table"><div class="lh2-tr h" role="row">${cols.map((h) => `<span><span class="ellipsis">${h}</span></span>`).join("")}</div>${live1}${off1}</div></div></section>`;
    };
    return KINDS.filter(([w]) => kind === "all" || kind === w).map(section).join("");
  }

  /* ── A touchpoint's detail: the whole funnel, where it was seen, everything people did in it, 30 days ── */
  function detail(l) {
    const d = S.suDetail; if (!d || d.id !== l.id) return "";
    const k = K(l, d.tp); if (!k || !linked(l, k)) return "";
    const t = tp(l, k), f = funnel(l, k), m = mainOf(l), ed = !viewer(), nb = numbers(l), row = nb.rows.find((x) => x.k === k);
    const all = [...f.labels.map((label, i) => ({ label, v: f.vals[i], times: f.times[i], code: isCamp(k) ? "" : t.steps[i].event, ft: isCamp(k) ? "" : fText(l, t.steps[i]) })), ...(m && row ? [{ label: `Then ${m.label}`, v: row.did, code: m.event, ft: "", then: true }] : [])];
    const fun = `<div class="tp-card rsu-fn">${all.map((x, i) => { const w = Math.max(2, Math.round((100 * x.v) / all[0].v)), drop = i && !x.then ? Math.round(100 - (100 * x.v) / all[i - 1].v) : null;
      return `<div class="rsu-fs${x.then ? " then" : ""}"><span class="rsu-fl"><b>${esc(x.label)}</b>${x.code ? `<code class="ellipsis">${esc(x.code)}</code>` : ""}${x.ft ? `<code class="ellipsis">${esc(x.ft)}</code>` : ""}</span><span class="rsu-fb"><i style="width:${w}%"></i></span><span class="rsu-v"><b class="tnum">${n(x.v)}</b><i>${i ? pc(x.v, all[0].v) : "people"}</i></span>${drop != null ? `<span class="rsu-dr t-meta tnum">−${drop}%</span>` : `<span></span>`}</div>`; }).join("")}</div>`;
    // Where it was seen: the first step's place, when its event has one.
    const p0 = !isCamp(k) && propOf(l, t.steps[0].event), r = rnd(`${l.id}:${k.id}:p`);
    const places = p0 && p0.prop === "place" ? p0.values.map((v) => { const a = Math.round(f.vals[0] * (0.08 + r() * 0.4)); return { v, a, z: Math.round(a * (f.vals[f.vals.length - 1] / f.vals[0]) * (0.5 + r())) }; }).sort((a, b) => b.z / b.a - a.z / a.a) : [];
    const plc = places.length ? `<section class="tp-sec"><h3>By place</h3><div class="tp-card rsu-dt rsu-dt3"><span class="h">Place</span><span class="h r">${esc(f.labels[0])}</span><span class="h r">${esc(f.labels[f.labels.length - 1])}</span>${places.map((x, i) => `<span class="rsu-dn"><code>${esc(x.v)}</code>${i === 0 ? `<span class="otl-hc on">Best</span>` : ""}</span><span class="r tnum">${n(x.a)}</span><span class="r tnum">${n(x.z)} <i>· ${pc(x.z, x.a)}</i></span>`).join("")}</div></section>` : "";
    // Everything people did: every value of the click event, a step or not.
    const ce = !isCamp(k) && t.steps.map((x) => x.event).find((e) => propOf(l, e) && propOf(l, e).prop !== "place");
    const inStep = (v) => t.steps.findIndex((x) => x.event === ce && (x.f || []).includes(v));
    const acts = ce ? `<section class="tp-sec"><h3>Every ${esc(propOf(l, ce).prop)}</h3><div class="tp-card rsu-dt rsu-dt4"><span class="h">${esc(propOf(l, ce).prop.replace(/^./, (c) => c.toUpperCase()))}</span><span class="h r">People</span><span class="h r">Times</span><span class="h"></span>${propOf(l, ce).values.map((v) => { const pp = valPeople(l, ce, v), j = inStep(v);
      return `<span class="rsu-dn"><code>${esc(v)}</code>${v === "dismiss" ? `<span class="t-meta">closed it</span>` : ""}</span><span class="r tnum">${n(pp)}</span><span class="r tnum">${n(Math.round(pp * (1.2 + rnd(v)() * 2)))}</span><span class="rsu-da">${j >= 0 ? `<span class="ds-tag plain">Step ${j + 1}</span>` : ed ? `<button class="btn sm ghost" data-act="suAddVal" data-v="${esc(v)}" data-e="${esc(ce)}">${icon("plus", 12)}Step</button>` : ""}</span>`; }).join("")}</div></section>` : "";
    // The last 30 days: the first and last step, per day.
    const days = Math.min(30, Math.max(2, nb.day)), rr = rnd(`${k.id}:30`), a0 = [...Array(days)].map((_, i) => (i < 3 ? 1 - i * 0.2 : 0.35 + rr() * 0.3)), a1 = a0.map((v) => v * (f.vals[f.vals.length - 1] / f.vals[0]) * (0.8 + rr() * 0.4));
    const line = (a, cls) => `<polyline class="${cls}" points="${a.map((y, i) => `${((i * 300) / (days - 1)).toFixed(1)},${(78 - y * 70).toFixed(1)}`).join(" ")}"/>`;
    const trend = `<section class="tp-sec"><h3>Last ${days} days</h3><div class="tp-card rsu-tc"><span class="t-meta"><span class="rsu-k a"></span>${esc(f.labels[0])} <span class="rsu-k b"></span>${esc(f.labels[f.labels.length - 1])} · per day</span><svg class="rsu-tr" viewBox="0 0 300 80" preserveAspectRatio="none" aria-label="Per day">${line(a0, "a")}${line(a1, "b")}</svg></div></section>`;
    // The four facts, in the playbook panel's strip: first step, last step, the main outcome, the best place.
    const last = f.vals.length - 1, cl = (label, val, sub) => `<div class="lo-c"><span class="lo-cl">${esc(label)}</span><b class="tnum">${val}</b><span class="lo-cs">${sub}</span></div>`;
    const facts = `<div class="lo-cells tp-cells">${cl(f.labels[0], n(f.vals[0]), "people")}${cl(f.labels[last], n(f.vals[last]), `${pc(f.vals[last], f.vals[0])} of ${esc(f.labels[0].toLowerCase())}`)}${m && row ? cl(m.label, n(row.did), `${pc(row.did, f.vals[last])} of ${esc(f.labels[last].toLowerCase())}`) : cl("Main outcome", "–", "Pick one above")}${places.length ? cl("Best place", `<code>${esc(places[0].v)}</code>`, `${pc(places[0].z, places[0].a)} ${esc(f.labels[last].toLowerCase())}`) : cl("Steps", String(f.labels.length), isCamp(k) ? "From MoEngage" : "From PostHog")}</div>`;
    return `<button class="pp-scrim" data-act="suDetailClose" aria-label="Close"></button>
      <aside class="drawer pp tp tp3 rsu-pp" role="dialog" aria-label="${esc(k.name)}">
        <div class="pp-head tp-head"><span class="tile">${icon(ICON[where(k)], 18)}</span><div class="grow"><b>${esc(k.name)}</b><div class="tp-sub">${V1.st ? V1.st("Linked", "good") : ""}<span class="faint">${esc(k.owner || "No owner yet")} · ${isCamp(k) ? esc(t.campaign) : esc(V1.WHERE[where(k)].name)}</span></div></div><button class="btn sm" data-act="suDetailClose">Close</button></div>
        <div class="pp-body tp-body rsu-pb" data-scroll="pp">${facts}<section class="tp-sec"><h3>Funnel</h3>${fun}</section>${plc}${acts}${trend}</div>
        <div class="pp-foot"><div class="tp-foot">${ed ? `<button class="btn" data-act="suLink" data-id="${l.id}" data-tp="${esc(k.id)}" data-edit="1">${isCamp(k) ? "Change campaign" : "Edit steps"}</button>` : ""}<span class="grow"></span><button class="btn ghost" data-act="suPosthog">Open in ${isCamp(k) ? "MoEngage" : "PostHog"}${icon("arrowR", 14)}</button></div></div>
      </aside>`;
  }

  /* ── To link: one row, one button, for each touchpoint not linked yet ── */
  V1.suKit = { funnels, PROPS };
  V1.suTab = (l) => {
    const ks = kit(l), kind = kindOf(l), nb = numbers(l, kind), out = dayOf(l) > 0, live = out && nb.rows.length > 0 && !!mainOf(l), ed = !viewer();
    const todo = ks.filter((k) => !linked(l, k)).length;
    const note = out
      ? `<p class="ap-note lh2-note st-note"><span class="otl-hc none">Example numbers</span><span>${V1.exDay(l).as ? `As if it launched ${esc(fmtDay(V1.exDay(l).d))} · ` : ""}Day ${nb.day} · updated 12 min ago${!ed && todo ? ` · ${todo} touchpoints not linked yet, their owners have been asked` : ""}</span></p>`
      : (launchDate(l) // 17 Dec: a launch with no day yet said "goes out ;"
        ? `<p class="ap-note lh2-note ms-skn">${esc(short(l))} goes out ${esc(fmtDay(launchDate(l)))}; numbers start that day. Link everything before then so day one counts.</p>`
        : `<p class="ap-note lh2-note ms-skn">${esc(short(l))} has no launch day yet; numbers start on it. Link everything before then so day one counts.</p>`);
    // 17 Dec: Set up + adoption adds the before-and-after card (v1zzz…-adopt.js) between the numbers and the tables.
    const both = S.resSteps === "both" && V1.adBox;
    const main = `<div class="rsu-main">${both ? V1.adTop(l, note) : note}${cards(l, nb, live, kind)}${both ? V1.adBox(l, (k) => { try { return linked(l, k); } catch { return false; } }) : ""}${tables(l, nb, live, kind)}<p class="ms-f">${notHere(l).length ? `Not counted here: ${notHere(l).map((k) => esc(k.name)).join(", ")}. ` : ""}Spotlight asks Redash only for the events linked here, from launch day. Example events and numbers: a mock in the playground.</p></div>`;
    return `<div class="rsu-page">${main}</div>${detail(l)}`;
  };

  /* ── Acts: cards ── */
  const L = (el) => launchById(el.dataset.id || (S.modal && S.modal.id));
  const K = (l, id) => kitFor(l).find((x) => x.id === id);
  const addOut = (l, e, label) => { const c = cfg(l); if (c.outcomes.some((o) => o.event === e)) return; c.outcomes.push({ event: e, label, main: !c.outcomes.length }); keep(); };
  ACT.suUseOut = (el) => { const l = L(el), x = evInfo(l, el.dataset.e); if (!x) return false; addOut(l, x.e, x.label); S.modal = null; toast(`Counting “${x.label}”`); };
  ACT.suCard = (el) => { S.suUi = { label: "" }; S.modal = { kind: "suCard", id: el.dataset.id, k: el.dataset.k }; };
  MODALS.suCard = (m) => {
    const l = launchById(m.id), c = cfg(l), i = m.k[0] === "o" ? +m.k.slice(1) : -1, o = i >= 0 ? c.outcomes[i] : null;
    const title = o ? o.label : m.k === "reached" ? "People reached" : "Came back";
    const x = o && evInfo(l, o.event);
    return `<div class="modal ms-m rsu-cm" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="modal-head"><div><b>${esc(title)}</b><span>${o ? `Counts <code>${esc(o.event)}</code>${x ? ` · ${n(x.people)} people in the last 30 days` : ""}` : m.k === "reached" ? "Everyone a linked touchpoint reached, each person once" : "Who did the main outcome again on days 8 to 14"}</span></div><button class="btn sm" data-act="closeModal">Close</button></div>
      <div class="modal-body">${o ? `<label class="st-lab"><span>Call it</span><input class="input" data-in="suRename" value="${esc(o.label)}" aria-label="Card name"></label>` : ""}
        <div class="rsu-cma">${o && !o.main ? `<button class="btn sm" data-act="suMain" data-i="${i}">Make it the main outcome</button>` : ""}<span class="grow"></span><button class="btn sm ghost" data-act="suDropCard">Remove card</button>${o ? `<button class="btn sm primary" data-act="suRenameSave">Save</button>` : ""}</div></div></div>`;
  };
  IN.suRename = (el) => { S.suUi.label = el.value; return false; };
  ACT.suRenameSave = () => { const m = S.modal, l = launchById(m.id), o = cfg(l).outcomes[+m.k.slice(1)]; if (S.suUi.label.trim()) o.label = S.suUi.label.trim(); keep(); S.modal = null; };
  ACT.suMain = (el) => { const m = S.modal, c = cfg(launchById(m.id)), i = +el.dataset.i; c.outcomes.forEach((o, j) => (o.main = j === i)); c.outcomes.unshift(...c.outcomes.splice(i, 1)); keep(); S.modal = null; };
  ACT.suDropCard = () => {
    const m = S.modal, l = launchById(m.id), c = cfg(l);
    snap(l, "Card removed");
    if (m.k === "reached") c.reached = false; else if (m.k === "back") c.back = false;
    else { const [o] = c.outcomes.splice(+m.k.slice(1), 1); if (o && o.main && c.outcomes[0]) c.outcomes[0].main = true; if (!c.outcomes.length) c.back = false; }
    keep(); S.modal = null;
  };
  ACT.suAddKind = (el) => { const l = L(el), c = cfg(l); if (el.dataset.v === "reached") c.reached = true; else c.back = true; keep(); S.modal = null; };

  /* ── Acts: linking, and a touchpoint's detail ── */
  ACT.suDetail = (el) => { S.suDetail = { id: el.dataset.id, tp: el.dataset.tp }; };
  ACT.suDetailClose = () => { S.suDetail = null; };
  ACT.suPosthog = () => { toast("In the real tool, this opens the same funnel in PostHog, from launch day"); };
  ACT.suLink = (el) => { const l = launchById(el.dataset.id), k = K(l, el.dataset.tp); S.suUi = { manual: !!el.dataset.edit, draft: isEv(k) ? clone(tp(l, k).steps) : [] }; S.modal = { kind: "suLink", id: l.id, tp: k.id }; };
  ACT.suManual = () => { const m = S.modal, l = launchById(m.id), k = K(l, m.tp); if (!S.suUi.draft.length) S.suUi.draft = funnels(l, k)[1].steps.map((x) => ({ ...x, event: "", f: [] })); S.suUi.manual = true; };
  const clone = (a) => (a || []).map((x) => ({ ...x, f: [...(x.f || [])] }));
  // The step editor: each step a name, an event, and, when the event has one, which of its values count.
  const editor = (l, k, t) => `<div class="rsu-sts">${t.steps.map((x, i) => { const p = x.event && propOf(l, x.event);
    return `<div class="rsu-se"><span class="rsu-sn">${i + 1}</span><div class="rsu-sb">
      <div class="rsu-st"><input class="input" data-in="suStepLabel" data-i="${i}" value="${esc(x.label)}" aria-label="Step ${i + 1} name"><button class="rsu-ev${x.event ? "" : " empty"}" data-act="suPick" data-id="${l.id}" data-w="step" data-tp="${esc(k.id)}" data-i="${i}">${x.event ? `<code class="ellipsis">${esc(x.event)}</code>` : `<span>${icon("plus", 14)}Pick an event</span>`}</button></div>
      ${p ? `<div class="rsu-fv"><span class="t-meta">${esc(p.prop)}:</span>${p.values.map((v) => `<button class="rsu-fc${(x.f || []).includes(v) ? " on" : ""}" data-act="suF" data-i="${i}" data-v="${esc(v)}" aria-pressed="${(x.f || []).includes(v)}">${esc(v)} <i>${n(valPeople(l, x.event, v))}</i></button>`).join("")}<span class="t-meta">${(x.f || []).length ? "" : `any ${esc(p.prop)}`}</span></div>` : ""}
      </div><span class="rsu-sx">${i ? `<button class="btn sm ghost" data-act="suUp" data-i="${i}" aria-label="Move up">${icon("chevD", 14)}</button>` : ""}${t.steps.length > 2 ? `<button class="btn sm ghost" data-act="suDropStep" data-i="${i}" aria-label="Remove step">${icon("x", 14)}</button>` : ""}</span></div>`; }).join("")}</div>
    <button class="linkish rsu-mm" data-act="suAddStep">${icon("plus", 14)} Add a step</button>`;
  MODALS.suLink = (m) => {
    const l = launchById(m.id), k = K(l, m.tp), t = tp(l, k), on = linked(l, k), d0 = launchDate(l) || TODAY, r = rnd(`${l.id}:${k.id}:c`);
    let body, done = "";
    if (isCamp(k)) {
      const cs = [[`${fmtDM(d0)}: ${short(l)} · ${k.name}`, d0, true], [`${fmtDM(addDays(d0, 3))}: ${short(l)} reminder`, addDays(d0, 3), false], [`${fmtDM(addDays(d0, -5))}: Weekly digest`, addDays(d0, -5), false]];
      body = `<p class="rsu-mq">Which campaign is it?</p><div class="ms-list">${cs.map(([name, d, best]) => { const sel = t.campaign === name; return `<div class="ms-c${sel ? " best" : ""}"><span class="grow"><span class="ms-cn"><b class="ellipsis">${esc(name)}</b>${best && !sel ? `<span class="otl-hc on">Likely</span>` : ""}</span><i>Sent ${esc(fmtDay(d))} to ${n(Math.round(20000 + r() * 60000))} people · counts sent, opened, clicked</i></span>${sel ? `<span class="ds-tag on">Linked</span>` : `<button class="btn sm" data-act="suCampSet" data-name="${esc(name)}">Link</button>`}</div>`; }).join("")}</div>`;
    } else if (!S.suUi.manual) {
      body = `<p class="rsu-mq">What should count, step by step?</p><p class="t-meta rsu-mh">Suggested from its name and the events new near launch day. Each step is an event; a click event is narrowed to the buttons that count. Use one, then change any step.</p>
        <div class="ms-list">${funnels(l, k).map((fu, i) => `<div class="ms-c${i ? "" : " best"}"><span class="grow"><span class="ms-cn"><b>${esc(fu.name)}</b><span class="t-meta">${fu.steps.length} steps</span></span><ol class="rsu-sl2">${fu.steps.map((x) => `<li><b>${esc(x.label)}</b><code class="ellipsis">${esc(x.event)}</code>${fText(l, x) ? `<em class="ellipsis">${esc(fText(l, x).length > 40 ? `${propOf(l, x.event).prop} is any but dismiss` : fText(l, x))}</em>` : ""}</li>`).join("")}</ol></span><button class="btn sm${i ? "" : " primary"}" data-act="suFunSet" data-i="${i}">Use</button></div>`).join("")}</div>
        <button class="linkish rsu-mm" data-act="suManual">None of these? Build the steps yourself</button>`;
    } else {
      const dr = { steps: S.suUi.draft };
      body = `<p class="rsu-mq">Steps</p><p class="t-meta rsu-mh">In order; people count at a step only if they did the one before. Narrow a click to the buttons that count, or leave it on any.</p>${editor(l, k, dr)}`;
      done = `<span class="grow"></span><button class="btn sm primary" data-act="suEditDone"${dr.steps.every((x) => x.event) && dr.steps.length > 1 ? "" : " disabled"}>Save</button>`;
    }
    const ask = !on ? (t.asked ? `<span class="t-meta">${esc(k.owner || "Its team")} has been asked</span>` : `<button class="btn sm ghost" data-act="suAsk">Not sure? Ask ${esc(k.owner || "its team")}</button>`) : `<button class="btn sm ghost" data-act="suUnlink">Unlink</button>`;
    return `<div class="modal ms-m rsu-lm" role="dialog" aria-modal="true" aria-label="Link ${esc(k.name)}">
      <div class="modal-head"><div><b>${on ? "" : "Link "}${esc(k.name)}</b><span>${esc(V1.WHERE[where(k)].name)} · ${esc(k.owner || "No owner yet")} · example ${isCamp(k) ? "campaigns" : "events"}</span></div><button class="btn sm" data-act="closeModal">Close</button></div>
      <div class="modal-body">${body}<div class="rsu-cma">${ask}${done}</div></div></div>`;
  };
  const cur = () => { const m = S.modal, l = launchById(m.id), k = K(l, m.tp); return { m, l, k, t: tp(l, k), dr: { steps: S.suUi.draft } }; };
  ACT.suCampSet = (el) => { const { l, t } = cur(); t.campaign = el.dataset.name; keep(); S.modal = null; toast("Linked: its numbers show from launch day"); };
  ACT.suFunSet = (el) => { const { l, k, t } = cur(); t.steps = funnels(l, k)[+el.dataset.i].steps.map((x) => ({ ...x, f: [...x.f] })); keep(); S.modal = null; toast("Linked: its numbers show from launch day"); };
  IN.suStepLabel = (el) => { cur().dr.steps[+el.dataset.i].label = el.value; return false; };
  ACT.suF = (el) => { const x = cur().dr.steps[+el.dataset.i], v = el.dataset.v; x.f = (x.f || []).includes(v) ? x.f.filter((y) => y !== v) : [...(x.f || []), v]; };
  ACT.suUp = (el) => { const a = cur().dr.steps, i = +el.dataset.i; [a[i - 1], a[i]] = [a[i], a[i - 1]]; };
  ACT.suAddStep = () => { const a = cur().dr.steps; a.push({ label: `Step ${a.length + 1}`, event: "", f: [] }); };
  ACT.suDropStep = (el) => { cur().dr.steps.splice(+el.dataset.i, 1); };
  ACT.suEditDone = () => { const { l, t, dr } = cur(); if (!dr.steps.every((x) => x.event) || dr.steps.length < 2) return false; snap(l, "Saved: the numbers follow the new steps"); t.steps = clone(dr.steps); keep(); S.modal = null; };
  ACT.suAddVal = (el) => { const d = S.suDetail, l = launchById(d.id), t = tp(l, K(l, d.tp)); snap(l, `Added “${el.dataset.v}” as step ${t.steps.length + 1}`); t.steps.push({ label: el.dataset.v.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()), event: el.dataset.e, f: [el.dataset.v] }); keep(); };
  ACT.suUnlink = () => { const { l, k, t } = cur(); snap(l, `${k.name} unlinked`); if (isCamp(k)) delete t.campaign; else t.steps = []; keep(); S.modal = null; S.suDetail = null; };
  ACT.suAsk = () => { const { l, k, t } = cur(); t.asked = true; keep(); S.modal = null; toast(`Asked ${k.owner || "its team"}: a task on the launch, “Link ${k.name}”`); };
  ACT.suKind = (el) => { S.suKind[el.dataset.id] = el.dataset.v; };
  ACT.suRemind = (el) => { const l = L(el), ks = kit(l).filter((k) => !linked(l, k) && !tp(l, k).asked && (!el.dataset.w || where(k) === el.dataset.w)); ks.forEach((k) => (tp(l, k).asked = true)); keep(); toast(`Asked ${new Set(ks.map((k) => k.owner || "?")).size} owners: a task each, to link ${ks.length} touchpoints`); };

  /* ── The event picker: for a new card, or one event by hand ── */
  ACT.suPick = (el) => { const l = L(el), back = S.modal && S.modal.kind === "suLink" ? S.modal : null; S.suUi = { ...S.suUi, q: "", label: "", back }; S.modal = { kind: "suPick", id: l.id, w: el.dataset.w, tp: el.dataset.tp || "", i: +el.dataset.i || 0 }; };
  IN.suQ = (el) => { S.suUi.q = el.value; const box = document.querySelector(".rsu-plist"); if (box) box.innerHTML = plist(); };
  IN.suLabel = (el) => { S.suUi.label = el.value; };
  const plist = () => {
    const m = S.modal, l = launchById(m.id), k = m.tp ? K(l, m.tp) : null, kind = m.w === "outcome" ? "success" : m.i === 0 ? "seen" : "acted";
    const q = (S.suUi.q || "").trim().toLowerCase(), used = m.w === "outcome" ? cfg(l).outcomes.map((o) => o.event) : [], all = suggest(l, kind, k).filter((x) => !used.includes(x.e)); // a card already counting it isn't offered again
    const row = (x) => `<div class="ms-c"><span class="grow"><span class="ms-cn"><b class="ellipsis">${esc(m.w === "outcome" ? x.label : x.e)}</b>${x.isNew ? `<span class="otl-hc on">New</span>` : ""}</span><i>${m.w === "outcome" ? `${esc(x.e)} · ` : ""}${n(x.people)} people in 30 days</i></span>${spark(x.e, x.first)}<button class="btn sm" data-act="suSet" data-e="${esc(x.e)}">Use</button></div>`;
    if (!q) return `<p class="st-lh">Suggested for ${esc(short(l))}</p>${all.slice(0, 4).map(row).join("")}<p class="st-lh">Everything else</p>${all.slice(4).sort((a, b) => b.people - a.people).map(row).join("")}`;
    const hit = all.filter((x) => x.e.includes(q) || x.label.toLowerCase().includes(q)), raw = S.suUi.q.trim();
    const fresh = !all.some((x) => x.e === q) ? `<div class="ms-c rsu-warn"><span class="grow"><span class="ms-cn"><b class="ellipsis">${esc(raw)}</b></span><i>Nobody has done this in the last 30 days. It reads 0 until it ships; use it only if it ships with this launch.</i></span><button class="btn sm" data-act="suSet" data-e="${esc(raw)}">Use anyway</button></div>` : "";
    return hit.map(row).join("") + fresh;
  };
  MODALS.suPick = (m) => {
    const l = launchById(m.id), c = cfg(l), k = m.tp ? K(l, m.tp) : null, st = k && S.suUi.draft ? S.suUi.draft[m.i] : null;
    const title = m.w === "outcome" ? "Count something else" : `Which event is “${st ? st.label : "this step"}”?`;
    const quick = m.w === "outcome" && (!c.reached || (!c.back && c.outcomes.length)) ? `<div class="rsu-chips rsu-qk">${!c.reached ? `<button class="btn sm" data-act="suAddKind" data-id="${l.id}" data-v="reached">${icon("plus", 14)}People reached</button>` : ""}${!c.back && c.outcomes.length ? `<button class="btn sm" data-act="suAddKind" data-id="${l.id}" data-v="back">${icon("plus", 14)}Came back</button>` : ""}</div>` : "";
    return `<div class="modal ms-m" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="modal-head"><div><b>${esc(title)}</b><span>${k ? esc(k.name) : `${esc(short(l))} · counted from launch day`} · example events</span></div><button class="btn sm" data-act="closeModal">Close</button></div>
      <div class="modal-body">${quick}
        <input class="input" data-in="suQ" value="${esc(S.suUi.q || "")}" placeholder="Search events, e.g. ${esc(slug(l))}" aria-label="Search events">
        <div class="ms-list rsu-plist">${plist()}</div></div></div>`;
  };
  ACT.suSet = (el) => {
    const m = S.modal, l = launchById(m.id), e = el.dataset.e, x = evInfo(l, e), label = (S.suUi.label || "").trim();
    if (m.w === "outcome") { addOut(l, e, label || (x ? x.label : e)); S.modal = null; return; }
    S.suUi.draft[m.i] = { ...S.suUi.draft[m.i], event: e, f: [] };
    S.modal = S.suUi.back || null; // back to the link dialog, to pick the other event
  };
})();
