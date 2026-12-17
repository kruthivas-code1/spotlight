/* V1 sync: what the team changes is saved and shared (db), every update names its person (user), touchpoints take comments,
   pictures become shared files (assets), and Claude drafts the words (sample).
   Each capability is optional: without it the page works as before, on this device only. */
(() => {
  // A sandbox (the playground's empty view) never touches the team's shared launches. Production starts empty too,
  // but its launches are real, so it is not a sandbox: SANDBOX comes from data.js.
  const SANDBOX_ = typeof SANDBOX !== "undefined" ? SANDBOX : EMPTY;
  const SY = (V1.sync = { status: SANDBOX_ ? "empty" : "local", me: null, names: {}, canWrite: true, db: null, user: null, ai: null, comments: null, assets: null });
  const last = {};          // doc path → the JSON last read or written, so nothing is written twice
  let timer = null, applying = false, chain = Promise.resolve();
  /* Compare documents by content: the store hands them back with fields in its own order, so plain JSON text would
     differ from what we wrote, look "changed", and set off a save → echo → save loop. Sorted keys make them equal. */
  const canon = (v) => JSON.stringify(v, (k, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((key) => [key, x[key]])) : x));
  /* Merging, not overwriting (24 Nov). Each tab remembers the copy it last agreed with the store (its base). When
     it saves, or hears of a change, it keeps what it changed since the base and takes everything else from the
     store's latest copy. A tab left open on an old copy can no longer bring back a launch someone removed, or undo
     a day someone moved, just because its owner clicked something. Only when both sides changed the very same
     thing does this tab's edit win, as the latest. */
  const isObj = (x) => !!x && typeof x === "object" && !Array.isArray(x);
  const same = (a, b) => canon(a) === canon(b);
  const keyOf = (x) => (isObj(x) && "id" in x ? `id:${x.id}` : canon(x));
  function merge3(base, mine, theirs) {
    if (same(mine, base)) return theirs;
    if (same(theirs, base) || same(mine, theirs)) return mine;
    if (isObj(mine) && isObj(theirs)) {
      const b = isObj(base) ? base : {}, out = {};
      for (const k of new Set([...Object.keys(theirs), ...Object.keys(mine), ...Object.keys(b)])) { const v = merge3(b[k], mine[k], theirs[k]); if (v !== undefined) out[k] = v; }
      return out;
    }
    if (Array.isArray(mine) && Array.isArray(theirs)) {
      // Lists merge item by item: by id when items have one (launches, templates), else by content (logs).
      const B = new Map((Array.isArray(base) ? base : []).map((x) => [keyOf(x), x])), M = new Map(mine.map((x) => [keyOf(x), x])), T = new Map(theirs.map((x) => [keyOf(x), x]));
      const out = [];
      for (const k of new Set([...T.keys(), ...M.keys()])) { const v = merge3(B.get(k), M.get(k), T.get(k)); if (v !== undefined) out.push(v); }
      return out;
    }
    return mine;
  }
  V1.merge3 = merge3; // for the tests

  /* Write only after someone acts: opening the page never writes. */
  let acted = false;
  const mark = (e) => { if (e.target.closest && e.target.closest("[data-act], [data-in], [data-drag], [data-day]")) acted = true; };
  ["click", "input", "change", "drop"].forEach((t) => document.addEventListener(t, mark, true));
  const can = typeof claude !== "undefined" && claude && typeof claude.use === "function";

  /* ── What is saved: one document per launch, one for the board ── */
  const pre = (id) => id + ":";
  function launchState(id) {
    const o = {};
    if (S.dates[id] !== undefined) o.date = S.dates[id];
    if (id in S.levels) o.level = S.levels[id];
    if (S.target[id]) o.target = S.target[id];
    if (S.pick[id]) o.pick = [...S.pick[id]];
    if (S.copy[id] && Object.keys(S.copy[id]).length) o.copy = S.copy[id];
    const sub = (map) => { const out = {}; for (const [k, v] of Object.entries(map)) if (k.startsWith(pre(id))) out[k.slice(pre(id).length)] = v; return out; };
    const lin = sub(S.linear), kf = sub(S.kitX.fields);
    if (Object.keys(lin).length) o.linear = lin;
    if (Object.keys(kf).length) o.fields = kf;
    if (S.planX.sent[id]) o.briefSent = true;
    if (S.v1log[id]) o.log = S.v1log[id].slice(-200);
    if (S.camps && S.camps[id] && S.camps[id].length) o.camps = S.camps[id];
    if (S.meas && S.meas[id] && (Object.keys(S.meas[id].links || {}).length || S.meas[id].event || S.meas[id].redash || S.meas[id].dash)) o.meas = S.meas[id]; // 10 Dec: what each touchpoint is linked to
    if (S.retro && S.retro[id]) o.retro = S.retro[id];
    if (S.life && S.life[id]) o.life = S.life[id];
    if (S.pbMoved && S.pbMoved[id] && !S.pbMoved[id].probe) o.pbMoved = S.pbMoved[id]; // 17 Dec: moved onto the new playbook
    // The makers' part: links to the work, asks for time, given time, moved and send-late touchpoints.
    for (const name of ["work", "dueX", "outX", "askX", "missX", "tpWho", "tpLinks", "tpNotes", "tpLog", "tpRemoved", "tpOk"]) { const x = sub(S[name] || {}); if (Object.keys(x).length) o[name] = x; }
    const pics = Object.fromEntries(Object.entries(S.pics[id] || {}).filter(([, u]) => !String(u).startsWith("blob:")));
    if (Object.keys(pics).length) o.pics = pics;
    return o;
  }
  const boardState = () => ({ prio: S.prio, resolved: S.resolved, launches: [...LAUNCHES, ...(V1.parked || [])].filter((l) => l.custom), prioSet: S.prioSet || {}, lead: S.lead || {}, pbAsks: S.pbAsks || [], templates: S.templates || [], rules: S.rules || {}, pbLog: (S.pbLog || []).slice(-200), customTps: S.customTps || [], cpByLevel: S.cpByLevel || {}, lin: S.lin || {}, prioByLevel: S.prioByLevel || {} });

  function applyLaunch(id, o) {
    // The merged copy is the whole truth for this launch, so what it doesn't have is cleared, not kept.
    if ("date" in o) S.dates[id] = o.date; else delete S.dates[id];
    if ("level" in o) S.levels[id] = o.level; else delete S.levels[id];
    if (o.target) S.target[id] = o.target; else delete S.target[id];
    if (o.pick) S.pick[id] = new Set(o.pick); else delete S.pick[id];
    if (o.copy) S.copy[id] = { ...o.copy }; else delete S.copy[id];
    const put = (map, sub) => { for (const k of Object.keys(map)) if (k.startsWith(pre(id))) delete map[k]; for (const [k, v] of Object.entries(sub || {})) map[pre(id) + k] = v; };
    put(S.linear, o.linear);
    put(S.kitX.fields, o.fields);
    if (o.briefSent) S.planX.sent[id] = true; else delete S.planX.sent[id];
    if (o.log) S.v1log[id] = o.log.map((e) => ({ ...e })); else delete S.v1log[id];
    if (o.pics) S.pics[id] = { ...(S.pics[id] || {}), ...o.pics };
    if (o.camps) (S.camps ||= {})[id] = o.camps.map((c) => ({ ...c }));
    if (o.meas) (S.meas ||= {})[id] = JSON.parse(JSON.stringify(o.meas)); else if (S.meas) delete S.meas[id];
    if (o.retro) (S.retro ||= {})[id] = { ...o.retro };
    if (o.life) (S.life ||= {})[id] = { ...o.life }; else if (S.life) delete S.life[id];
    if (o.pbMoved) (S.pbMoved ||= {})[id] = { ...o.pbMoved }; else if (S.pbMoved) delete S.pbMoved[id];
    for (const name of ["work", "dueX", "outX", "askX", "missX", "tpWho", "tpLinks", "tpNotes", "tpLog", "tpRemoved", "tpOk"]) put((S[name] ||= {}), o[name]);
    splitTeaserLaunch(id);
  }
  /* The Teaser was one touchpoint from 14 to 15 Dec, then the card and the email again. What was saved on "teaser"
     (a rule, a pick, a launch's owner, notes or status) now belongs to both, unless one of them already has its own. */
  const TZ = ["teaser-card", "teaser-email"];
  function splitTeaserLaunch(id) {
    const p = S.pick[id]; if (p && p.has("teaser")) { p.delete("teaser"); TZ.forEach((t) => p.add(t)); }
    for (const name of ["work", "dueX", "outX", "askX", "missX", "tpWho", "tpLinks", "tpNotes", "tpLog", "tpRemoved", "tpOk"]) {
      const m = S[name], k = pre(id) + "teaser"; if (!m || !(k in m)) continue;
      for (const t of TZ) if (!(pre(id) + t in m)) m[pre(id) + t] = clone(m[k]);
      delete m[k];
    }
  }
  function splitTeaserRules() {
    const r = S.rules && S.rules.teaser; if (!r) return;
    for (const t of TZ) if (!S.rules[t]) S.rules[t] = clone(r);
    delete S.rules.teaser;
  }
  V1.splitTeaser = () => { splitTeaserRules(); Object.keys(S.pick || {}).forEach(splitTeaserLaunch); };
  function applyBoard(o) {
    if (o.prio && o.prio.order && o.prio.p) S.prio = { order: [...o.prio.order], p: { ...o.prio.p } };
    if (o.resolved) S.resolved = { ...o.resolved };
    for (const l of o.launches || []) if (!launchById(l.id) && !(V1.parkedById && V1.parkedById(l.id))) LAUNCHES.push({ ...l, custom: true });
    // A made launch the merged copy no longer lists was removed elsewhere: it goes here too.
    if (Array.isArray(o.launches)) { const keep = new Set(o.launches.map((l) => l.id)); for (let i = LAUNCHES.length - 1; i >= 0; i--) if (LAUNCHES[i].custom && !keep.has(LAUNCHES[i].id)) LAUNCHES.splice(i, 1); if (V1.parked) V1.parked = V1.parked.filter((l) => !l.custom || keep.has(l.id)); }
    if (o.templates) S.templates = o.templates.map((t) => ({ ...t }));
    if (o.rules) S.rules = JSON.parse(JSON.stringify(o.rules));
    if (o.customTps) S.customTps = JSON.parse(JSON.stringify(o.customTps));
    if (o.cpByLevel) S.cpByLevel = JSON.parse(JSON.stringify(o.cpByLevel));
    if (o.lin) S.lin = JSON.parse(JSON.stringify(o.lin));
    if (o.prioByLevel) S.prioByLevel = { ...o.prioByLevel };
    if (o.prioSet) S.prioSet = { ...o.prioSet };
    if (o.lead) S.lead = { ...o.lead };
    if (o.pbAsks) S.pbAsks = o.pbAsks.map((a) => ({ ...a }));
    if (o.pbLog) S.pbLog = o.pbLog.map((e) => ({ ...e }));
    splitTeaserRules();
    if (V1.applyRules) V1.applyRules();
  }

  /* What the whole team shares besides launches (30 Nov): the message limits, the launch day rules, our own calendar
     events, each launch's targets, and who can be picked to lead. They were kept on one person's device. A document
     of its own, so a copy of Spotlight from before this never sees it and can't drop it. Only what differs from the
     defaults is kept, so a reset clears it. */
  const TEAM = "spotlight/team";
  let teamRead = false; // nothing is written until the store's copy has been seen
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const differs = (v, d) => Object.fromEntries(Object.keys(d).filter((k) => canon(v[k]) !== canon(d[k])).map((k) => [k, clone(v[k])]));
  const teamState = () => {
    const o = {}, put = (k, v) => { if (Array.isArray(v) ? v.length : Object.keys(v || {}).length) o[k] = clone(v); };
    if (V1.capsDef) put("caps", differs(S.caps, V1.capsDef()));
    if (V1.dayRulesDef) put("dayRules", differs(S.dayRules, V1.dayRulesDef()));
    put("events", (S.events || []).map(({ mine, ...e }) => e));
    put("targets", Object.fromEntries(Object.entries(S.tgt || {}).map(([id, rows]) => [id, Object.fromEntries(rows.map(([n, t, by]) => [n, { t, by }]))])));
    put("people", (S.set && S.set.roster) || []);
    // Messages waiting for Slack, and whether an admin has turned sending on (15 Dec).
    put("slackOut", S.slackOut || []);
    if (S.slackSend) o.slackSend = true;
    return o;
  };
  function applyTeam(o) {
    if (V1.capsDef) S.caps = { ...V1.capsDef(), ...clone(o.caps || {}) };
    if (V1.dayRulesDef) S.dayRules = { ...V1.dayRulesDef(), ...clone(o.dayRules || {}) };
    S.events = clone(o.events || []);
    S.tgt = Object.fromEntries(Object.entries(o.targets || {}).map(([id, t]) => [id, V1.tgtDef().map(([n, d, by]) => (t[n] ? [n, t[n].t, t[n].by] : [n, d, by]))]));
    if (S.set) S.set.roster = clone(o.people || []);
    S.slackOut = clone(o.slackOut || []); S.slackSend = !!o.slackSend;
    // The copy on this device follows, for the next time the store can't be reached.
    store.set("msgCaps", S.caps); store.set("dayRules", S.dayRules); store.set("events", S.events);
  }
  V1.teamState = teamState; // for the tests
  const apply = (path, o) => (path === "spotlight/board" ? applyBoard(o) : path === TEAM ? applyTeam(o) : applyLaunch(path.slice("launches/".length), o));

  /* Save one document: read the store's latest copy, merge this tab's changes into it, write the result, and take
     in what others had changed. */
  const pending = new Set();
  const exists = (snap) => (typeof snap.exists === "function" ? snap.exists() : snap.exists);
  async function save(path, mine) {
    const base = last[path] ? JSON.parse(last[path]) : undefined;
    let theirs = base;
    try { const snap = await SY.db.doc(path).get(); theirs = exists(snap) ? snap.data() : undefined; } catch (e) { /* offline: merge against what we last knew */ }
    // A launch whose document someone deleted stays deleted unless this tab changed it since.
    const merged = theirs === undefined && base !== undefined ? merge3(base, mine, undefined) : merge3(base === undefined ? theirs : base, mine, theirs === undefined ? mine : theirs);
    if (merged === undefined) { last[path] = canon(mine); return; }
    const json = canon(merged);
    if (json !== canon(theirs)) await SY.db.doc(path).set(JSON.parse(json));
    last[path] = json;
    if (json !== canon(mine)) { applying = true; try { apply(path, merged); } finally { applying = false; } render(); }
  }
  /* A change the store refused is put back to what everyone else has, and said: it never looks saved when it isn't. */
  const REFUSED = ["invalid_argument", "not_granted", "permission_denied", "forbidden", "not_writer", "read_only", "unauthorized"];
  function refused(path) {
    SY.canWrite = false; SY.status = "readonly";
    const was = last[path];
    applying = true; try { if (was) apply(path, JSON.parse(was)); else if (path.startsWith("launches/")) applyLaunch(path.slice("launches/".length), {}); } finally { applying = false; }
    toast("Not saved. Your access to Spotlight is view only"); render();
  }

  /* Write what changed, a moment after the change, one write at a time. */
  function flush() {
    if (!SY.db || !SY.canWrite || !acted) return;
    const docs = { "spotlight/board": boardState() };
    for (const l of [...LAUNCHES, ...(V1.parked || [])]) if (!l.id.startsWith("__")) docs["launches/" + l.id] = launchState(l.id);
    if (teamRead) docs[TEAM] = teamState();
    let n = 0;
    for (const [path, data] of Object.entries(docs)) {
      const json = canon(data);
      if (json === last[path] || pending.has(path) || (json === "{}" && !(path in last))) continue;
      n++; pending.add(path);
      chain = chain.then(() => save(path, data)).catch((e) => {
        if (e && REFUSED.includes(e.code)) refused(path);
        else { SY.status = "offline"; toast(e && e.code === "quota_exceeded" ? "Not saved. The shared store is full" : "Not saved yet. Spotlight tries again with your next change"); applying = true; try { render(); } finally { applying = false; } } // drawn without setting off another save
      }).finally(() => pending.delete(path));
    }
    if (n) { SY.status = "saving"; paintLine(); chain.then(() => { if (SY.status === "saving") { SY.status = "live"; paintLine(); } }); }
  }
  AFTER.push(() => {
    if (SY.db && !applying) { clearTimeout(timer); timer = setTimeout(flush, 600); }
    refreshNames();
  });

  /* Names: resolve the ids the updates mention; re-draw only when a new name arrives. */
  let asking = false;
  function refreshNames() {
    if (!SY.user || asking) return;
    const ids = new Set();
    Object.values(S.v1log).forEach((log) => log.forEach((e) => e.uid && ids.add(e.uid)));
    const missing = [...ids].filter((id) => !(id in SY.names));
    if (!missing.length) return;
    asking = true;
    SY.user.profiles(missing).then((ps) => {
      asking = false;
      let changed = false;
      for (const id of missing) { SY.names[id] = (ps[id] && ps[id].name) || ""; changed = changed || !!SY.names[id]; }
      if (changed) render();
    }, () => { asking = false; });
  }

  /* The footer line: whether changes are saved for everyone. */
  const LINE = { local: "Changes stay on this device", connecting: "Connecting…", live: "Saved for everyone", saving: "Saving…", readonly: "View only", empty: "Empty view · stays on this device", offline: "Can't reach the shared store; showing what's here" };
  V1.syncLine = () => {
    // Just the state: who you are is the avatar above it (one name, not two).
    return `<div class="sync"><span class="sync-dot s-${SY.status}"></span><span class="grow"><span class="sync-t">${LINE[SY.status]}</span></span></div>`;
  };
  function paintLine() { const el = document.querySelector(".sync"); if (el) el.outerHTML = V1.syncLine(); }

  /* ── Comments: open claude.ai's own composer on the panel the viewer is looking at ── */
  V1.commentBtn = () => (SY.comments ? `<button class="btn ghost" data-act="v1Comment">${icon("chat", 14)} Comment</button>` : "");
  ACT.v1Comment = () => {
    const el = document.querySelector(".pp .pp-body");
    if (!SY.comments || !el) return false;
    SY.comments.openComposer({ element: el }).catch((e) => { if (e && e.code === "unavailable") { SY.comments = null; render(); } });
    return false;
  };

  /* ── Pictures: shared files when this viewer may upload ── */
  const localPic = IN.v1Pic;
  IN.v1Pic = (el) => {
    const f = el.files && el.files[0];
    if (!f || !SY.assets) return localPic(el);
    const id = el.dataset.l, key = el.dataset.k;
    toast(`Uploading ${f.name}…`);
    SY.assets.upload(f).then((r) => { (S.pics[id] ||= {})[key] = r.url; toast(`${f.name} added for everyone`); render(); }, () => localPic(el));
  };

  /* ── Claude drafts the words ── */
  S.ai ||= { brief: {}, busy: null, msg: {} };
  let ctl = null;
  const RULES = () => `Use the product's words: ${WORDS.map((w) => `say "${w.say}", not ${w.not.map((x) => `"${x}"`).join(" or ")}`).join("; ")}. Plain, warm and specific. No emoji, no exclamation marks, no hype words like "revolutionary" or "game-changing".`;
  const context = (l) => `Emergent is where people build apps by chatting with AI agents. You write launch copy for its team.
Launch: ${l.name} (${l.kind === "festival" ? "a festival" : levelName(levelOf(l) || "feature")}). Who it's for: ${V1.targetLine(V1.target(l))}. Launch day: ${launchDate(l) ? fmtLong(launchDate(l)) : "not set"}.
What it does, from the team: """${(S.ai.brief[l.id] || sharedCopy(l).desc || l.name).slice(0, 1500)}"""
${RULES()}`;
  const fieldsOf = (l, k) => KIT.fieldsFor(l, k).map((f) => ({ key: f.key, label: f.label, max: f.max }));
  const trim = (s, max) => String(s).replace(/\s+$/, "").slice(0, max);

  V1.aiCard = (l) => {
    if (!SY.ai) return "";
    const busy = S.ai.busy === l.id;
    return `<section class="card ai">
      <div class="ch"><h2>Draft with Claude</h2><span class="faint">Writes the shared words and every touchpoint in the plan</span></div>
      <div class="ai-body">
        <textarea class="textarea" rows="2" data-in="v1AiBrief" data-l="${l.id}" placeholder="What does it do, and for whom? One or two sentences." aria-label="What it does">${esc(S.ai.brief[l.id] || "")}</textarea>
        <div class="row ai-row"><span class="faint grow ai-status">${esc(S.ai.msg[l.id] || `${plural(kitFor(l).length, "touchpoint")} to write. You can change any word after.`)}</span>
          ${busy ? `<button class="btn" data-act="v1AiStop">Stop</button>` : `<button class="btn primary" data-act="v1AiDraft" data-l="${l.id}">${icon("wand", 14)} Draft all words</button>`}</div>
      </div></section>`;
  };
  IN.v1AiBrief = (el) => { S.ai.brief[el.dataset.l] = el.value; };
  ACT.v1AiStop = () => { if (ctl) ctl.abort(); };
  const status = (id, msg) => { S.ai.msg[id] = msg; const el = document.querySelector(".ai-status"); if (el) el.textContent = msg; };
  const failCopy = (e) => ({ not_granted: "Claude isn't allowed on this page for you.", sampling_disabled: "Claude isn't available on this account.", rate_limited: "Claude is busy for you right now. Try again in a minute.", refused: "Claude couldn't write this. Try describing it differently.", invalid_json: "Claude's answer didn't come back in the right shape. Try again.", cancelled: "Stopped." }[e && e.code] || "Something went wrong. Try again.");

  ACT.v1AiDraft = (el) => {
    const l = el.dataset.l === "__req" ? null : launchById(el.dataset.l);
    const L = l || (V1.reqDraft && V1.reqDraft());
    if (!L || !SY.ai) return false;
    const items = kitFor(L);
    if (!(S.ai.brief[L.id] || "").trim()) { toast("Say what it does first, in a sentence or two"); document.querySelector('[data-in="v1AiBrief"]')?.focus(); return false; }
    const tps = items.map((k) => ({ id: k.id, name: k.name, what: V1.cat(k).what, where: V1.WHERE[V1.cat(k).where].name, fields: fieldsOf(L, k) }));
    const shared = copyFields(L).map((f) => `${f.key} (${f.label}, at most ${f.max} characters)`).join(", ");
    const prompt = `${context(L)}

Write:
1. "copy": the launch's shared words, with keys ${shared}.
2. "touchpoints": for each touchpoint below, an object of its fields (field key → text, within its max). Write each for where people meet it: a home card is short, an email can say more, a support note is factual.
Touchpoints: ${JSON.stringify(tps)}

Reply with only JSON: {"copy": {...}, "touchpoints": {"<id>": {"<field key>": "..."}}}`;
    ctl = new AbortController();
    S.ai.busy = L.id; status(L.id, "Thinking…");
    render();
    SY.ai.json(prompt, { signal: ctl.signal, onText: ({ text }) => status(L.id, `Writing… ${text.length.toLocaleString()} characters so far`) })
      .then((out) => {
        let n = 0;
        const copy = (out && out.copy) || {};
        S.copy[L.id] ||= {};
        copyFields(L).forEach((f) => { if (typeof copy[f.key] === "string") S.copy[L.id][f.key] = trim(copy[f.key], f.max); });
        const tp = (out && out.touchpoints) || {};
        items.forEach((k) => {
          const got = tp[k.id];
          if (!got || typeof got !== "object") return;
          fieldsOf(L, k).forEach((f) => { if (typeof got[f.key] === "string") S.kitX.fields[`${L.id}:${k.id}:${f.key}`] = trim(got[f.key], f.max); });
          n++;
        });
        if (l) HOOKS.log(L.id, "content", `Drafted the words for ${plural(n, "touchpoint")} with Claude`, "");
        status(L.id, `Drafted ${plural(n, "touchpoint")}. Check each one in the plan before approving.`);
        toast(`Claude drafted ${plural(n, "touchpoint")}`);
      }, (e) => { status(L.id, failCopy(e)); if (e && (e.code === "not_granted" || e.code === "sampling_disabled")) SY.ai = null; })
      .finally(() => { S.ai.busy = null; ctl = null; render(); });
    return false;
  };

  /* One touchpoint, rewritten in the side panel. */
  V1.rewriteBtn = (l, k) => (SY.ai ? `<button class="btn sm ghost" data-act="v1AiOne" data-l="${l.id}" data-i="${k.id}" ${S.ai.busy ? "disabled" : ""}>${icon("wand", 13)} ${S.ai.busy === `${l.id}:${k.id}` ? "Writing…" : "Rewrite with Claude"}</button>` : "");
  ACT.v1AiOne = (el) => {
    const l = launchById(el.dataset.l), k = kitFor(l).find((x) => x.id === el.dataset.i) || V1.allItems(l).find((x) => x.id === el.dataset.i);
    if (!l || !k || !SY.ai) return false;
    const fields = fieldsOf(l, k);
    const now = Object.fromEntries(KIT.fieldsFor(l, k).map((f) => [f.key, KIT.valOf(l, k, f)]));
    const prompt = `${context(l)}

Rewrite one touchpoint: ${k.name}. ${V1.cat(k).what} People see it: ${V1.WHERE[V1.cat(k).where].name}.
Its fields: ${JSON.stringify(fields)}. What it says now: ${JSON.stringify(now)}.
Make it clearer and more specific to this launch, within each field's max.
Reply with only JSON: {"<field key>": "..."}`;
    S.ai.busy = `${l.id}:${k.id}`;
    render();
    SY.ai.json(prompt, { cache: false }).then((got) => {
      fields.forEach((f) => { if (got && typeof got[f.key] === "string") S.kitX.fields[`${l.id}:${k.id}:${f.key}`] = trim(got[f.key], f.max); });
      HOOKS.log(l.id, "content", `Rewrote ${k.name} with Claude`, "");
      toast(`${k.name} rewritten. Check it before approving.`);
    }, (e) => { toast(failCopy(e)); if (e && (e.code === "not_granted" || e.code === "sampling_disabled")) SY.ai = null; })
      .finally(() => { S.ai.busy = null; render(); });
    return false;
  };

  /* ── Connect ── */
  if (!can) return;
  (async () => {
    const [db, user, ai, comments, assets, mcp, dl] = await Promise.all(["db", "user", "sample", "comments", "assets", "mcp", "downloads"].map((n) => claude.use(n).catch(() => null)));
    SY.user = user; SY.ai = ai; SY.comments = comments; SY.assets = assets; SY.mcp = mcp; SY.dl = dl;
    if (user) {
      SY.me = await user.me();
      if (SY.me.id) SY.names[SY.me.id] = SY.me.name || "";
      if ((await user.can("data.write")) === false) SY.canWrite = false;
    }
    // Empty mode is a sandbox: it never reads or writes the team's shared launches.
    if (!db || SANDBOX_) { if (SANDBOX_) SY.status = "empty"; render(); return; }
    SY.db = db;
    SY.status = SY.canWrite ? "connecting" : "readonly";
    render();
    const slow = setTimeout(() => { if (SY.status === "connecting") { SY.status = "offline"; paintLine(); } }, 10000);
    const settle = (fromCache) => { if (!fromCache) { clearTimeout(slow); if (SY.status === "connecting" || SY.status === "offline") SY.status = SY.canWrite ? "live" : "readonly"; } };
    const merge = (fn) => { applying = true; try { fn(); } finally { applying = false; } render(); };
    db.doc("spotlight/board").onSnapshot((snap) => {
      settle(snap.metadata.fromCache);
      if (!snap.exists) { paintLine(); return; }
      const theirs = snap.data(), json = canon(theirs);
      if (json === last["spotlight/board"]) { paintLine(); return; }
      const base = last["spotlight/board"] ? JSON.parse(last["spotlight/board"]) : undefined;
      last["spotlight/board"] = json;
      merge(() => applyBoard(base === undefined ? theirs : merge3(base, boardState(), theirs)));
    }, () => { clearTimeout(slow); SY.status = "offline"; paintLine(); });
    db.doc(TEAM).onSnapshot((snap) => {
      if (snap.metadata.fromCache && !snap.exists) return; // not answered yet
      if (!snap.exists) {
        // Nothing shared yet. What an admin set on this device becomes the team's with their next change; anyone else starts from the defaults.
        if (!teamRead && S.pbRole !== "admin") merge(() => applyTeam({}));
        teamRead = true; return;
      }
      const theirs = snap.data(), j = canon(theirs);
      if (teamRead && j === last[TEAM]) return;
      const base = last[TEAM] ? JSON.parse(last[TEAM]) : undefined;
      last[TEAM] = j;
      merge(() => applyTeam(base === undefined ? theirs : merge3(base, teamState(), theirs)));
      teamRead = true;
    }, () => { SY.status = "offline"; paintLine(); });
    db.collection("launches").onSnapshot((snap) => {
      settle(snap.metadata.fromCache);
      const fresh = [];
      for (const d of snap.docs) {
        const path = "launches/" + d.id, theirs = d.data(), j = canon(theirs);
        if (j === last[path]) continue;
        const base = last[path] ? JSON.parse(last[path]) : undefined;
        last[path] = j;
        fresh.push([d.id, base === undefined ? theirs : merge3(base, launchState(d.id), theirs)]);
      }
      if (fresh.length) merge(() => fresh.forEach(([id, o]) => applyLaunch(id, o))); else paintLine();
    }, () => { clearTimeout(slow); SY.status = "offline"; paintLine(); });
  })();
})();
