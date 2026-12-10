/* The people who make the touchpoints can act on them (24 Nov). A Viewer used to only look, but the Viewer is who
   makes the work. On their own team's touchpoints they now can:
   - open its issue in Linear, and add a link to the work itself (a Figma frame, a doc, a draft);
   - move it along (start it, send it for review). Approving stays with the launch's editors;
   - ask for more time with a new ready-by day and a reason; the launch's editors accept or decline it from the
     drawer or from Needs action.
   A touchpoint whose day to reach users has passed, still not approved, is Missed, not just Late, and someone who
   runs the launch picks what happens: skip it, move it to a new day, or send it late.
   A Viewer who hasn't said which team they're on is asked in My items, instead of seeing every team's items. */
(() => {
  if (typeof isV1 !== "function") return;
  S.work ||= {};   // "launch:touchpoint" → { url, by, at }
  S.dueX ||= {};   // → ISO ready-by day, when more time was given or it was moved
  S.outX ||= {};   // → ISO day it reaches users, when a missed one was moved
  S.askX ||= {};   // → { to, why, by, at, st: "asked" | "ok" | "no" }
  S.missX ||= {};  // → "late" when it was agreed to send it late
  const keyOf = (l, k) => `${l.id}:${k.id}`;
  const member = () => !!(V1.isMember && V1.isMember());
  const who = () => (V1.me ? V1.me().name : "You");
  // Who can act on a touchpoint: whoever runs launches, or a Viewer on the team that makes it.
  // Someone whose account can't save gets no control that would look saved and not be (30 Nov).
  const viewOnly = () => !!(V1.sync && V1.sync.db && V1.sync.canWrite === false);
  V1.viewOnly = viewOnly;
  const canWork = (k) => !viewOnly() && (!member() || (S.role && S.role !== "All teams" && k.owner === S.role));
  V1.canWork = canWork;

  /* ── Dates: more time and moved touchpoints ── */
  const item0 = HOOKS.item;
  HOOKS.item = (item) => {
    let it = item0 ? item0(item) : item;
    const due = S.dueX[`${item.launch.id}:${item.id}`];
    if (due) { it = { ...it, due: parseISO(due) }; it.late = daysFrom(it.due, TODAY) > 0 && it.status !== "approved"; }
    return it;
  };
  const out0 = V1.outDate;
  V1.outDate = (l, k) => { const o = S.outX[`${l.id}:${k.id}`]; return o ? parseISO(o) : out0(l, k); };

  /* Missed: meant to reach users already, not approved, and nobody has said to send it late. */
  const missed = (l, k) => { if (k.status === "approved" || l.rollout || (V1.cat(k) || {}).team) return false; const o = V1.outDate(l, k); return !!o && daysFrom(o, TODAY) > 0 && S.missX[keyOf(l, k)] !== "late"; };
  V1.isMissed = missed;
  const st0 = V1.itemSt;
  V1.itemSt = (k) => (k.launch && missed(k.launch, k) ? V1.st("Missed", "bad") : st0(k));

  /* ── The drawer: the work, its issue, and what its maker can do ── */
  const panel0 = V1.itemPanel;
  V1.itemPanel = (l, k) => {
    let html = panel0(l, k);
    if (typeof html !== "string") return html;
    const key = keyOf(l, k), work = S.work[key], ask = S.askX[key], can = canWork(k), runs = !member();
    const bits = [];
    if (missed(l, k)) {
      const o = V1.outDate(l, k);
      bits.push(`<div class="wk-card bad"><span class="grow"><b>Missed: it was meant to reach users ${fmtDay(o)}</b><span>${runs ? "Pick what happens to it. Late is only about being ready; missed means people didn't get it." : "Someone running the launch picks what happens: skip it, move it, or send it late."}</span></span>
        ${runs ? `<span class="wk-acts"><button class="btn sm" data-act="v1MissMove" data-key="${key}">Move it</button><button class="btn sm" data-act="v1MissLate" data-key="${key}">Send it late</button><button class="btn sm ghost" data-act="v1Unpick" data-l="${l.id}" data-i="${k.id}">Skip it</button></span>` : ""}
        ${runs && S.wkMove === key ? `<span class="wk-form"><label class="wk-f"><span class="ap-fl">Reaches users</span><input class="input" type="date" min="${toISO(TODAY)}" value="${toISO(addDays(TODAY, 2))}" data-in="v1MissDay" aria-label="New day it reaches users"></label><button class="btn sm primary" data-act="v1MissMoveDo" data-key="${key}">Move</button><button class="btn sm ghost" data-act="v1MissMove" data-key="">Cancel</button></span>` : ""}</div>`);
    }
    if (ask && ask.st === "asked") {
      bits.push(`<div class="wk-card"><span class="grow"><b>${esc(k.owner)} asked for more time: ready by ${fmtDay(parseISO(ask.to))}</b><span>${esc(ask.by)} · instead of ${k.due ? fmtDay(k.due) : "its day"}${ask.why ? ` · “${esc(ask.why)}”` : ""}</span></span>
        ${runs ? `<span class="wk-acts"><button class="btn sm primary" data-act="v1AskOk" data-key="${key}">Give the time</button><button class="btn sm ghost" data-act="v1AskNo" data-key="${key}">Decline</button></span>` : `<span class="faint">Waiting for the launch's editors</span>`}</div>`);
    }
    // Linear's row says what is there: the touchpoint's issue, or that there is none and, for whoever runs the launch, where to link it.
    const linked = !!(S.lin && S.lin.links && S.lin.links[l.id]);
    const lin = k.real ? `<div class="wk-row"><span class="wk-l">In Linear</span><span class="grow wk-v"><b>${esc(k.linear)}</b><span class="faint">${esc(k.lstate || "")}</span></span><button class="btn sm ghost" data-act="v1OpenLinear" data-id="${esc(k.linear)}" data-url="${esc(k.linUrl || "")}">Open in Linear</button></div>`
      : `<div class="wk-row"><span class="wk-l">Linear</span><span class="grow faint">${!linked ? "This launch isn't linked to Linear" : !(V1.sync && V1.sync.mcp) ? "Its issue shows in claude.ai, with your Linear connector" : V1.lin.err[l.id] ? "Linear can't be read right now" : !V1.lin.live[l.id] ? "Reading Linear…" : "No issue matches this touchpoint"}</span>${runs ? `<button class="btn sm ghost" data-act="v1LinOpen" data-id="${l.id}">${linked ? "Linear settings" : "Link to Linear"}</button>` : ""}</div>`;
    let host = ""; try { host = work ? new URL(work.url).host.replace(/^www\./, "") : ""; } catch (e) { host = ""; }
    const wl = work
      ? `<div class="wk-row"><span class="wk-l">The work</span><span class="grow wk-v"><a class="wk-link" href="${esc(work.url)}" target="_blank" rel="noopener noreferrer">${icon("link", 13)}<span class="ellipsis">${esc(host || work.url)}</span></a><span class="faint">${esc(work.by)} · ${fmtDay(parseISO(work.at))}</span></span>${can ? `<button class="btn sm ghost" data-act="v1WorkDel" data-key="${key}">Remove</button>` : ""}</div>`
      : can ? `<div class="wk-row"><span class="wk-l">The work</span><span class="grow wk-add"><span class="nl-namef ev-in ap-in wk"><input class="nl-namei" data-in="v1WorkUrl" value="${esc(S.wkUrl && S.wkUrl.key === key ? S.wkUrl.v : "")}" data-key="${key}" placeholder="Paste a link: a Figma frame, a doc, a draft" aria-label="Link to the work"></span><button class="btn sm" data-act="v1WorkAdd" data-key="${key}">Add</button></span></div>`
      : `<div class="wk-row"><span class="wk-l">The work</span><span class="grow faint">No link yet. ${esc(k.owner)} adds it here.</span></div>`;
    const ro = viewOnly() && S.role && k.owner === S.role && k.status !== "approved" ? `<div class="wk-row"><span class="wk-l">Your part</span><span class="grow faint">Your access is view only. Ask the page's owner for access that can save, to update it here.</span></div>` : "";
    const next = { Backlog: ["In progress", "Mark as started"], Todo: ["In progress", "Mark as started"], "In progress": ["In review", "Send for review"] }[k.lstate];
    const doRow = can && k.status !== "approved" ? `<div class="wk-row wk-do"><span class="wk-l">Your part</span><span class="grow wk-acts">
        ${member() && next ? `<button class="btn sm primary" data-act="v1WorkState" data-key="${key}" data-to="${next[0]}" data-name="${esc(k.name)}" data-lin="${esc(k.linear)}">${next[1]}</button>` : member() && k.lstate === "In review" ? `<span class="faint">Sent for review · the launch's editors approve it</span>` : ""}
        ${k.due && !(ask && ask.st === "asked") && !missed(l, k) ? `<button class="btn sm ${member() && next ? "" : ""}" data-act="v1AskOpen" data-key="${key}">Need more time</button>` : ""}</span></div>` : "";
    const o = V1.outDate(l, k), max = o ? toISO(addDays(o, -1)) : "";
    const form = S.wkAsk === key ? `<div class="wk-card wk-askc"><span class="grow"><b>Ask for more time</b><span>The launch's editors see it in Needs action, and here.${o ? ` It has to be ready before ${fmtDay(o)}, when it reaches users.` : ""}</span>
        <span class="wk-form"><label class="wk-f"><span class="ap-fl">Ready by</span><input class="input" type="date" min="${toISO(addDays(TODAY, 1))}" ${max ? `max="${max}"` : ""} value="${esc((S.wkAskV || {}).to || "")}" data-in="v1AskTo" aria-label="New ready-by day"></label>
          <label class="wk-f grow"><span class="ap-fl">Why</span><span class="nl-namef ev-in ap-in wk"><input class="nl-namei" data-in="v1AskWhy" value="${esc((S.wkAskV || {}).why || "")}" placeholder="e.g. waiting on the final copy" aria-label="Why"></span></label></span></span>
        <span class="wk-acts"><button class="btn sm primary" data-act="v1AskSend" data-key="${key}" ${(S.wkAskV || {}).to ? "" : "disabled"}>Send</button><button class="btn sm ghost" data-act="v1AskOpen" data-key="">Cancel</button></span></div>` : "";
    const sec = `<section class="wk-sec">${bits.join("")}${lin}${wl}${doRow}${ro}${form}</section>`;
    html = html.replace(/(<p class="pp-what">[\s\S]*?<\/p>)/, `$1${sec}`);
    // The old line about Linear says the same as the row above.
    html = html.replace(/<p class="faint pp-lin">[\s\S]*?<\/p>/, "");
    return html;
  };

  /* ── Actions ── */
  const at = () => toISO(TODAY);
  const lk = (key) => { const [id, tid] = key.split(":"); const l = launchById(id); const k = l && kitFor(l).find((x) => x.id === tid); return { l, k }; };
  IN.v1WorkUrl = (el) => { S.wkUrl = { key: el.dataset.key, v: el.value }; return false; };
  ACT.v1WorkAdd = (el) => {
    const key = el.dataset.key, raw = ((S.wkUrl && S.wkUrl.key === key && S.wkUrl.v) || "").trim();
    if (!raw) { toast("Paste a link first"); return false; }
    const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    try { new URL(url); } catch (e) { toast("That doesn't look like a link"); return false; }
    S.work[key] = { url, by: who(), at: at() }; S.wkUrl = null;
    const { l, k } = lk(key); if (l && k) HOOKS.log(l.id, "work", `Added the work for ${k.name}`, url);
    toast("Link added · everyone on the launch sees it");
  };
  ACT.v1WorkDel = (el) => { const key = el.dataset.key, w = S.work[key]; delete S.work[key]; S.wkUndo = { key, w }; toast("Link removed", { act: "v1WorkUndo", label: "Undo" }); };
  ACT.v1WorkUndo = () => { const u = S.wkUndo; if (u) { S.work[u.key] = u.w; S.wkUndo = null; } };
  // A Viewer moves their own touchpoint along; approving stays with the launch's editors.
  ACT.v1WorkState = (el) => { if (el.dataset.to === "Done") return false; return ACT.v1State(el); };
  ACT.v1AskOpen = (el) => { S.wkAsk = el.dataset.key || null; S.wkAskV = {}; };
  IN.v1AskTo = (el) => { (S.wkAskV ||= {}).to = el.value; return true; };
  IN.v1AskWhy = (el) => { (S.wkAskV ||= {}).why = el.value.slice(0, 140); return false; };
  ACT.v1AskSend = (el) => {
    const key = el.dataset.key, v = S.wkAskV || {}; if (!v.to) return false;
    S.askX[key] = { to: v.to, why: (v.why || "").trim(), by: who(), at: at(), st: "asked" }; S.wkAsk = null; S.wkAskV = {};
    const { l, k } = lk(key); if (l && k) HOOKS.log(l.id, "time", `${k.owner} asked for more time on ${k.name}: ready by ${fmtDay(parseISO(v.to))}`, v.why || "");
    toast("Asked · the launch's editors see it in Needs action");
  };
  ACT.v1AskOk = (el) => {
    const key = el.dataset.key, a = S.askX[key]; if (!a) return false;
    S.dueX[key] = a.to; a.st = "ok";
    const { l, k } = lk(key); if (l && k) HOOKS.log(l.id, "time", `Gave ${k.owner} until ${fmtDay(parseISO(a.to))} for ${k.name}`, a.why || "");
    toast(`More time given: ready by ${fmtDay(parseISO(a.to))}`);
  };
  ACT.v1AskNo = (el) => {
    const key = el.dataset.key, a = S.askX[key]; if (!a) return false; a.st = "no";
    const { l, k } = lk(key); if (l && k) HOOKS.log(l.id, "time", `Kept ${k.name}'s day; more time declined`, "");
    toast("Declined · they keep the day they had");
  };
  ACT.v1MissMove = (el) => { S.wkMove = el.dataset.key || null; S.wkMoveDay = toISO(addDays(TODAY, 2)); };
  IN.v1MissDay = (el) => { S.wkMoveDay = el.value; return false; };
  ACT.v1MissMoveDo = (el) => {
    const key = el.dataset.key, { l, k } = lk(key); if (!l || !k || !S.wkMoveDay) return false;
    const o0 = V1.outDate(l, k), gap = k.due && o0 ? Math.max(0, daysFrom(k.due, o0)) : 2, day = parseISO(S.wkMoveDay);
    const due = addDays(day, -gap);
    S.outX[key] = S.wkMoveDay; S.dueX[key] = toISO(daysFrom(due, TODAY) > 0 ? TODAY : due); S.wkMove = null;
    HOOKS.log(l.id, "plan", `Moved ${k.name}, which was missed, to reach users ${fmtDay(day)}`, "");
    toast(`${k.name} now reaches users ${fmtDay(day)}`);
  };
  ACT.v1MissLate = (el) => {
    const key = el.dataset.key, { l, k } = lk(key); S.missX[key] = "late";
    if (l && k) HOOKS.log(l.id, "plan", `${k.name} goes out late, as soon as it's ready`, "");
    toast("It goes out as soon as it's ready");
  };

  /* ── Needs action: asks for time and missed touchpoints, for whoever runs the launch ── */
  const fest0 = V1.festTodos;
  // Its own list too (30 Nov): a launch's Needs action shows only what a person has to decide, and these are.
  V1.workTodos = (l) => {
    const out = [], kit = kitFor(l);
    for (const k of kit) { const a = S.askX[keyOf(l, k)]; if (a && a.st === "asked") out.push({ t: `${k.owner} asks for more time · ${k.name}`, sub: `Ready by ${fmtDay(parseISO(a.to))} instead of ${k.due ? fmtDay(k.due) : "its day"}${a.why ? ` · ${a.why}` : ""}`, btn: `<button class="btn sm" data-act="v1AskOk" data-key="${keyOf(l, k)}">Give it</button>`, owner: true, tone: "" }); }
    const miss = kit.filter((k) => missed(l, k));
    if (miss.length) out.unshift({ t: `${plural(miss.length, "touchpoint")} missed`, sub: `Meant to reach users already: ${miss.slice(0, 3).map((k) => k.name).join(", ")}${miss.length > 3 ? ` and ${miss.length - 3} more` : ""}. Skip, move or send late.`, btn: `<a class="btn sm" href="#/l/${l.id}/plan/${miss[0].id}">Decide</a>`, owner: true, tone: "bad" });
    return out;
  };
  V1.festTodos = (l) => [...V1.workTodos(l), ...(fest0 ? fest0(l) : [])];

  /* ── My items: a Viewer who hasn't said their team is asked, instead of seeing every team's items ── */
  const mine0 = SCREENS.mine;
  SCREENS.mine = (r) => {
    const out = mine0(r);
    return out; // 27 Nov: a Viewer gets the same team tabs as everyone, not a separate question card
    if (!isV1() || !member() || typeof out !== "string" || (S.role && S.role !== "All teams")) return out;
    const ask = `<section class="card wk-team"><span class="grow"><b>Which team are you on?</b><span>My items shows your team's touchpoints, and lets you act on them. You can change it in Settings › Profile.</span></span>
      <span class="wk-chips">${V1.ROLES.filter((x) => x !== "All teams").map((x) => `<button class="n3-chip" data-act="v1RolePick" data-role="${esc(x)}">${esc(x)}</button>`).join("")}</span></section>`;
    return out.replace(/(<div class="pills mi-sum">)/, `${ask}$1`);
  };
})();
