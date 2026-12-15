/* ── A task, simply (11 Dec, second pass) ──
   One task, four states, one button. The maker reads what to make, presses Start (In progress), adds links to the
   work, and presses Send for review (In review). The launch's owner approves it (Done) or asks for changes, with a
   reason that shows on top of the task until it's sent again. Late is the ready-by date in red, not a state.
   The panel, top to bottom: the launch and where it goes, the four steps, what to make, the dates, the work, and a
   footer with who's on it and the one button for whoever's looking (anyone else sees whose move it is).
   No history list, comment box or ⋯ menu: the steps are still written down (who, when, why) for the shared record
   and the Undo, but the panel doesn't list them. Moving a missed day is the owner's, from the launch's plan.
   Where people find their tasks: Tasks › My tasks (what you're on), My team's tasks (your team's) and Tasks › To review
   (work sent on launches you run). Slack messages will link to #/mine/mine and #/mine/review. */
(() => {
  if (typeof V1 === "undefined" || !V1.tpLinear) return;
  const was = store.get("tpLook");
  if (!was || was === "neat" || was === "focus") S.tpLook = "flow";
  S.tpFold ||= {};
  const me = () => (V1.me ? V1.me().name : "You");
  const first = (n) => String(n || "").split(" ")[0];
  const ini = (n) => esc(String(n || "?").split(/\s+/).filter(Boolean).map((x) => x[0]).join("").slice(0, 2).toUpperCase());
  const stepOf = (k) => V1.tpStep(k);
  const fold = (key, f) => !!(S.tpFold[key] && S.tpFold[key][f]);
  const setFold = (key, f, v) => { (S.tpFold[key] ||= {})[f] = v; };

  /* Time: steps carry the moment they happened; the sample's own carry "days ago", read from today. */
  const dayStart = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime(); };
  const seedAt = (d) => dayStart(addDays(TODAY, -d)) + 10 * 3600e3;
  const atOf = (x) => (typeof x.at === "number" ? x.at : typeof x.d === "number" ? seedAt(x.d) : dayStart(TODAY) + 20 * 3600e3);
  const clock = (t) => new Date(t).toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true }).replace(" ", " ").toLowerCase();
  const when = (x) => {
    const t = atOf(x), d = Math.round((dayStart(TODAY) - dayStart(t)) / 864e5), exact = typeof x.at === "number";
    if (d <= 0) return exact ? `Today ${clock(t)}` : "Today";
    if (d === 1) return exact ? `Yesterday ${clock(t)}` : "Yesterday";
    return fmtDay(new Date(t));
  };

  /* One place every step is written: who, when, what, and why if there was one. */
  const say = (key, kind, t, why) => { (S.tpLog[key] ||= []).push({ at: Date.now(), by: me(), kind, t, ...(why ? { why } : {}) }); };
  V1.tpSay = (key, t) => say(key, "note", t); // the older callers (assigning, nudging) get a name and a time too

  /* Undo: what this task looked like just before the step, for six seconds. */
  const KEEP = ["linear", "tpOk", "tpLinks", "tpLog", "tpNotes", "tpRemoved", "tpWho"];
  const snap = (key) => Object.fromEntries(KEEP.map((m) => [m, S[m] && key in S[m] ? JSON.parse(JSON.stringify(S[m][key])) : undefined]));
  const undoable = (key, msg, fn) => { const before = snap(key); fn(); S.tfUndo = { key, before, t: Date.now() }; toast(msg, { act: "tfUndo", label: "Undo" }); };
  ACT.tfUndo = () => {
    const u = S.tfUndo; if (!u || Date.now() - u.t > 8000) { toast("Too late to undo here. Take the step back from the task instead"); return; }
    for (const m of KEEP) { S[m] ||= {}; if (u.before[m] === undefined) delete S[m][u.key]; else S[m][u.key] = u.before[m]; }
    S.tfUndo = null; toast("Undone");
  };

  const parts = (key) => { const [lid, kid] = String(key).split(":"), l = launchById(lid), k = l && kitFor(l).find((x) => x.id === kid); return { l, k }; };
  const hasWork = (key) => { const { l, k } = parts(key); return !!(l && k && V1.tpLinear(l, k).att.length); };
  // The last "asked for changes" that nothing has answered yet (no send since).
  const openAsk = (key) => { const log = S.tpLog[key] || []; for (let i = log.length - 1; i >= 0; i--) { if (log[i].kind === "sent" || log[i].kind === "approved") return null; if (log[i].kind === "changes") return log[i]; } return null; };
  const sentAt = (key) => { const log = S.tpLog[key] || []; for (let i = log.length - 1; i >= 0; i--) if (log[i].kind === "sent") return log[i]; return null; };

  /* What you can do on this task, by the real rule (the page draws as you, so this is what you see). */
  const can = (l, key) => {
    const role = V1.role ? V1.role() : "admin", own = role === "admin" || (V1.mineLaunch && V1.mineLaunch(l));
    const work = role !== "member" && (own || (V1.mayWork ? V1.mayWork(key) : V1.onIt && V1.onIt(key)));
    return { own, work, viewer: role === "member" };
  };

  const linkTitle = (u) => {
    try { const x = new URL(u), seg = x.pathname.split("/").filter(Boolean).pop() || "", nice = decodeURIComponent(seg).replace(/[-_+]+/g, " ").trim();
      return nice && !/^[a-z0-9]{12,}$/i.test(nice) && nice.length < 48 ? nice.charAt(0).toUpperCase() + nice.slice(1) : x.host.replace(/^www\./, ""); } catch (e) { return u; }
  };
  const linkSrc = (host) => (/figma/.test(host) ? "Figma" : /docs\.google/.test(host) ? "Google Docs" : /notion/.test(host) ? "Notion" : /loom/.test(host) ? "Loom" : host);

  /* The four states (and Changes asked, which is In progress with the owner's note on it). */
  const WORDS = ["To do", "In progress", "In review", "Done"];
  const stateOf = (l, k) => { const key = `${l.id}:${k.id}`; if (S.tpRemoved && S.tpRemoved[key]) return "Removed"; const si = stepOf(k); return si === 1 && openAsk(key) ? "Changes asked" : WORDS[si]; };
  const TONES = { "To do": "quiet", "In progress": "ink", "Changes asked": "warn", "In review": "ink", Done: "good", Removed: "quiet" };
  V1.taskState = stateOf;
  const st0 = V1.itemSt;
  V1.itemSt = (k) => { const l = k.launch || k.l; if (S.tpLook !== "flow" || !l || (typeof isV1 === "function" && !isV1())) return st0(k); const w = stateOf(l, k); return V1.st(w, TONES[w]); };

  const prev = V1.itemPanel;
  V1.itemPanel = (l, k) => {
    if (S.tpLook !== "flow" || (typeof isV1 === "function" && !isV1())) return prev(l, k);
    const cat = V1.cat(k), w = V1.WHERE[cat.where], L = V1.tpLinear(l, k), key = L.key, si = stepOf(k), out = V1.outDate(l, k);
    const late = k.late && si < 3, gone = S.tpRemoved[key], ask = S.tpAsk && S.tpAsk.key === key ? S.tpAsk : null;
    const lateBy = k.due ? daysFrom(k.due, TODAY) : 0, c = can(l, key), owner = L.owner, chg = si === 1 ? openAsk(key) : null, work = L.att.length > 0;
    const inn = k.track === "int"; // a team step: a meeting, a check or a post
    const state = stateOf(l, k), mine = L.assigned !== false && L.who === me(), who = L.assigned === false ? "" : L.who;
    const D = `data-key="${key}" data-name="${esc(k.name)}" data-lin="${esc(k.linear || "")}"`;
    const btn = (label, act, cls = "", extra = "") => `<button class="btn ${cls}" data-act="${act}" ${D} ${extra}>${label}</button>`;

    /* A side peek, as a Notion database row opens (12 Dec): the title, a list of properties, what to make, the work,
       and the one thing to do. Status is a property you can change; the button at the foot is the usual next step. */
    const note = gone ? `<div class="pk-note">${icon("x", 16)}<span><b>Removed from the plan</b><span>${esc(gone.by)}: “${esc(gone.why)}”</span></span></div>`
      : chg ? `<div class="pk-note warn">${icon("chat", 16)}<span><b>${esc(c.own && chg.by === me() ? "You" : first(chg.by))} asked for changes</b><span>“${esc(chg.why || "")}”</span></span></div>` : "";
    // Who may set which state: the maker moves it up to review; the owner can set any, Done included.
    const opts = gone ? [] : c.own ? WORDS : c.work ? WORDS.slice(0, 3) : [];
    const word = gone ? "Removed" : WORDS[si];
    const stEl = opts.length && !ask
      ? `<span class="pp-sel pk-st pk-t-${(TONES[state] || "quiet")}"><i></i><select data-in="tfState" ${D} aria-label="Status">${(opts.includes(word) ? opts : [word, ...opts]).map((x) => `<option ${x === word ? "selected" : ""}>${x === "In progress" && chg ? "Changes asked" : x}</option>`).join("")}</select>${icon("chevD", 12)}</span>`
      : `<span class="pk-st pk-t-${TONES[state] || "quiet"}"><i></i>${esc(state)}</span>`;
    const whoEl = c.own && !gone && V1.whoPick ? V1.whoPick(key, who || "No one yet", L.team) : `<span>${esc(mine ? "You" : who || `No one yet · ${L.team} picks it up`)}</span>`;
    const t = V1.target ? V1.targetLine(V1.target(l)).split(" · ") : ["All users"];
    const prop = (ic, name, val) => `<div class="pk-k">${icon(ic, 14)}<span>${name}</span></div><div class="pk-v">${val}</div>`;
    // 12 Dec: three groups with a hairline between them, so the eye finds who, when and where at a glance. The launch
    // isn't a row any more: it's the first thing in the bar at the top, with its emoji.
    const grp = (rows) => `<div class="pk-props">${rows.join("")}</div>`;
    const props = `<section class="pk-sec pk-ps">
        ${grp([prop("check", "Status", stEl), prop("user", "On it", whoEl), V1.whoAsk ? V1.whoAsk(key) : "", prop("users", inn ? "Led by" : "Made by", esc(k.owner))])}
        ${grp([prop("clock", inn ? "Happens by" : "Ready by", `<span class="${late ? "late-ink" : ""}">${k.due ? fmtDay(k.due) : V1.dueWords(k)}${late ? ` · ${plural(lateBy, "day")} late` : ""}</span>`), ...(inn ? [] : [prop("calendar", "Goes out", out ? fmtDay(out) : esc(V1.outLabel(l, k)))])])}
        ${inn && k.people ? grp([prop("eye", "Track", V1.trackTag("int")), prop("users", "Who's in it", esc(k.people)), prop("check", "Done when", esc(k.done)), prop("chat", "In Slack", esc(k.slack))]) : grp([...(k.track ? [prop("eye", "Track", V1.trackTag("ext"))] : []), prop(w.icon, "Where", esc(w.name)), prop("eye", "Who sees it", cat.team ? "The team" : esc(t.slice(0, 2).join(" · ")))])}
      </section>`;
    const what = `<section class="pk-sec"><h3 class="t-title">What it is</h3><p class="t-body">${esc(cat.what || k.name)}</p></section>`;
    /* 15 Dec: the same picture the playbook's panel ends with, drawn with this launch's own words, so the person making
       it sees where it lands. Internal work has no picture. */
    const pvM = !inn && V1.momentsOf ? V1.momentsOf(k)[0] : null;
    const pvHtml = inn ? "" : pvM && window.pvFrame ? window.pvFrame(l, pvM) : window.pvGeneric ? window.pvGeneric(l, cat.where, { title: k.name, body: cat.what }) : "";
    const pvSec = pvHtml ? `<section class="pk-sec pk-pv"><h3 class="t-title">Preview</h3><div class="pbtd-frame">${pvHtml}</div></section>` : "";

    /* The work */
    const adding = (fold(key, "add") || (si === 1 && !work)) && c.work && !gone && si < 2;
    const att = (a, i) => { const id = a.id != null ? a.id : null, rm = c.work && si < 2 && !gone && id != null && a.by === me();
      const tag = i === 0 && si === 3 ? `<span class="ds-tag on">Approved</span>` : "";
      const inner = `<span class="pk-ai">${icon(a.kind === "figma" ? "image" : "link", 14)}</span><span class="grow pk-at"><span class="t-title ellipsis">${esc(a.title)}</span><span class="t-meta ellipsis">${esc(a.src)} · ${esc(a.by === me() ? "You" : a.by)} · ${when(a)}</span></span>${tag}`;
      const href = a.url && a.id != null ? `href="${esc(/^https?:/.test(a.url) ? a.url : `https://${a.url}`)}" target="_blank" rel="noopener noreferrer"` : `href="#" data-act="lh4Open" data-src="${esc(a.src)}"`;
      return `<div class="pk-att"><a class="pk-open" ${href}>${inner}${icon("arrowR", 14)}</a>${rm ? `<button class="btn icon sm ghost pk-rm" data-act="tfRmLink" data-key="${key}" data-id="${id}" aria-label="Remove ${esc(a.title)}">${icon("x", 14)}</button>` : ""}</div>`; };
    const workSec = `<section class="pk-sec"><div class="pk-hr"><h3 class="t-title">The work</h3><span class="grow"></span>${c.work && !gone && si === 1 && !adding ? `<button class="btn sm ghost" data-act="tfAddX" data-key="${key}">${icon("plus", 14)}Add a link</button>` : ""}</div>
      ${L.att.length ? L.att.map(att).join("") : !adding ? `<p class="t-body-sm pk-none">${si === 0 && c.work ? `Start it, then add a link to ${inn ? "the notes, the doc or the Slack post" : "the Figma file or doc you're working in"}.` : "Nothing yet."}</p>` : ""}
      ${adding ? `<div class="pk-add"><input class="input" data-in="lh4Url" data-key="${key}" value="${esc(S.lh4Url && S.lh4Url.key === key ? S.lh4Url.v : "")}" placeholder="${inn ? "Paste a link: the notes, the doc, the Slack post" : "Paste a link: a Figma file, a doc, a draft"}" aria-label="Link to the work"><button class="btn" data-act="lh4Link" data-key="${key}">Add</button>${fold(key, "add") ? `<button class="btn ghost" data-act="tfAddX" data-key="${key}">Cancel</button>` : ""}</div>` : ""}
    </section>`;

    /* The foot: when it moved, and the one button for whoever's looking */
    const started = (S.tpLog[key] || []).filter((x) => x.kind === "started").pop(), sent = sentAt(key);
    const since = si === 2 && sent ? `Sent ${when(sent).toLowerCase()}` : si === 1 && started ? `Started ${when(started).toLowerCase()}` : "";
    let acts = "", wait = "";
    if (ask) acts = `<div class="pk-ask"><input class="input" data-in="lh4Why" value="${esc(ask.why || "")}" placeholder="What needs to change? ${esc(first(who) || "They")} sees it on the task" aria-label="What needs to change"><button class="btn primary" data-act="lh4Do" ${D}>Send back</button>${btn("Cancel", "lh4Cancel", "ghost")}</div>`;
    else if (gone) acts = c.own ? btn("Restore", "lh4Restore") : "";
    else if (si === 0) c.work ? (acts = btn("Start", "tfStart", "primary")) : (wait = who ? `${first(who)} starts it` : `${L.team} picks it up`);
    else if (si === 1) c.work ? (acts = btn("Send for review", "v1SendReview", "primary")) : (wait = who ? `${first(who)} is on it` : "In progress");
    else if (si === 2) c.own ? (acts = `${btn("Ask for changes", "lh4Ask", "", 'data-kind="changes"')}${btn("Approve", "lh4Approve", "primary")}`) : (wait = `With ${first(owner)} for review`);
    else wait = `Approved${out && !inn ? ` · goes out ${fmtDay(out)}` : ""}`;
    const foot = `<div class="pp-foot pk-foot">${ask ? acts : `<span class="t-meta">${esc(wait || since)}</span><span class="grow"></span>${acts}`}</div>`;

    return `<a class="pp-scrim" href="#/l/${l.id}/plan" aria-label="Close"></a>
      <aside class="drawer pp ft-p pk ${gone ? "gone" : ""}" role="dialog" aria-label="${esc(k.name)}">
        <div class="pk-top"><span class="pk-crumb"><a class="pk-l" href="#/l/${l.id}"><span class="pk-le" aria-hidden="true">${l.icon}</span><span class="ellipsis">${esc(l.name)}</span></a><span class="t-meta">/</span><a class="t-meta pk-l2" href="#/l/${l.id}/plan">Tasks</a></span><span class="grow"></span><a class="btn icon sm ghost" href="#/l/${l.id}/plan" aria-label="Close">${icon("x", 16)}</a></div>
        <div class="pp-body pk-body" data-scroll="pp">
          <div class="pk-head"><div class="pk-title"><span class="tile">${icon(w.icon, 18)}</span><h2 class="t-page">${esc(k.name)}</h2></div>${note}</div>
          ${props}${what}${workSec}${pvSec}
        </div>
        ${foot}
      </aside>`;
  };

  /* The steps */
  const nameOf = (el) => el.dataset.name || (parts(el.dataset.key).k || {}).name || "It";
  ACT.tfAddX = (el) => { const key = el.dataset.key; setFold(key, "add", !el.dataset.off); if (el.dataset.off) S.lh4Url = null; else setTimeout(() => { const i = document.querySelector(".fl-p [data-in=lh4Url]"); if (i) i.focus(); }, 0); };
  ACT.tfAll = (el) => { const o = (S.tpFold[el.dataset.key] ||= {}); o[el.dataset.f] = !o[el.dataset.f]; };
  IN.lh4Url = (el) => { S.lh4Url = { key: el.dataset.key || (document.querySelector(".lh4 [data-act=lh4Link]") || {}).dataset?.key, v: el.value }; return false; };
  IN.lh4Note = (el) => { S.lh4Note = { key: el.dataset.key || (document.querySelector(".lh4 [data-act=lh4Comment]") || {}).dataset?.key, v: el.value }; return false; };
  ACT.lh4Link = (el) => {
    const key = el.dataset.key, v = (S.lh4Url && S.lh4Url.key === key ? S.lh4Url.v : "").trim();
    if (!/^https?:\/\/\S+\.\S+|^[\w-]+(\.[\w-]+)+\/?\S*$/.test(v)) { toast("Paste a link: a Figma file, a doc, a draft"); return false; }
    const url = /^https?:/.test(v) ? v : `https://${v}`; let host = v; try { host = new URL(url).host.replace(/^www\./, ""); } catch (e) { /* keep */ }
    const { k } = parts(key), start = k && stepOf(k) === 0;
    undoable(key, start ? "Link added, and it's started. Send it for review when it's ready" : "Link added. Send it for review when it's ready", () => {
      (S.tpLinks[key] ||= []).push({ id: Date.now(), kind: /figma/.test(host) ? "figma" : "doc", title: linkTitle(url), src: linkSrc(host), url, by: me(), at: Date.now() });
      if (start) { S.linear[key] = "In progress"; say(key, "started", "Started it"); }
      say(key, "link", `Added ${linkTitle(url)}`);
    });
    S.lh4Url = null; setFold(key, "add", false);
  };
  ACT.tfRmLink = (el) => {
    const key = el.dataset.key, id = +el.dataset.id, list = S.tpLinks[key] || [], i = list.findIndex((x) => x.id === id); if (i < 0) return false;
    const a = list[i]; if (a.by !== me()) { toast("Only the person who added it can remove it"); return false; }
    undoable(key, `Removed ${a.title}`, () => { list.splice(i, 1); say(key, "unlink", `Removed ${a.title}`); });
  };
  // Status as a property (12 Dec): each choice runs the step it stands for, so the same checks hold (work before
  // review, a note before sending back, only the owner approves).
  // Two glyphs the panel's properties need (a person, a team), drawn like the rest of the set.
  if (typeof ICONS !== "undefined") {
    ICONS.user ||= '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c1.2-3.6 3.9-5.5 7-5.5s5.8 1.9 7 5.5"/>';
    ICONS.users ||= '<circle cx="9" cy="9" r="3"/><path d="M3.5 19c.9-3 3-4.6 5.5-4.6s4.6 1.6 5.5 4.6"/><path d="M15 6.2a3 3 0 0 1 0 5.6M17 14.6c1.7.6 2.9 2.1 3.5 4.4"/>';
  }
  IN.tfState = (el) => {
    const key = el.dataset.key, v = el.value.replace("Changes asked", "In progress"), { l, k } = parts(key); if (!l || !k) return true;
    const si = stepOf(k), c = can(l, key), d = { dataset: { key, name: el.dataset.name } };
    if (v === "In review") ACT.v1SendReview(d);
    else if (v === "Done") { if (c.own) ACT.lh4Approve(d); }
    else if (v === "In progress") { if (si === 2 && c.own) { S.tpAsk = { key, kind: "changes", why: "" }; } else if (si === 2) ACT.tfTake(d); else ACT.tfStart(d); }
    else if (v === "To do") undoable(key, "Back to To do", () => { S.linear[key] = "Todo"; delete S.tpOk[key]; say(key, "todo", "Moved it back to To do"); });
    return true;
  };
  ACT.tfStart = (el) => {
    const key = el.dataset.key; if (!key) return false;
    const { l, k } = parts(key), L = l && k ? V1.tpLinear(l, k) : null, take = !L || L.assigned === false || !L.who;
    undoable(key, "Started. Add a link to the work, then send it for review", () => { S.linear[key] = "In progress"; if (take) { S.tpWho[key] = me(); store.set("tpWho", S.tpWho); } say(key, "started", "Started it"); });
  };
  ACT.v1SendReview = (el) => {
    const key = el.dataset.key; if (!key) return false;
    if (!hasWork(key)) { toast("Add a link to the work first, so there's something to review"); return false; }
    const { l } = parts(key), owner = l && V1.leadOf ? V1.leadOf(l) || "the owner" : "the owner";
    undoable(key, `Sent to ${first(owner)} for review. It's in their To review`, () => { S.linear[key] = "In review"; say(key, "sent", "Sent it for review"); });
  };
  ACT.tfTake = (el) => { const key = el.dataset.key; undoable(key, "Taken back. It's yours to change, then send again", () => { S.linear[key] = "In progress"; say(key, "back", "Took it back from review"); }); };
  ACT.lh4Approve = (el) => {
    const key = el.dataset.key; if (!hasWork(key)) { toast("There's no work to approve yet. Ask for changes instead"); return false; }
    const { l, k } = parts(key), who = l && k ? V1.tpLinear(l, k).who : "";
    undoable(key, `${nameOf(el)} approved. It's done`, () => { S.linear[key] = "Done"; S.tpOk[key] = 1; say(key, "approved", "Approved it"); if (l) HOOKS.log(l.id, "approve", `Approved ${nameOf(el)}`, ""); });
  };
  ACT.lh4Do = (el) => {
    const a = S.tpAsk; if (!a) return;
    const why = (a.why || "").trim(); if (!why) { toast("Say what needs to change first"); return false; }
    const key = a.key;
    if (a.kind === "remove") undoable(key, `${nameOf(el)} removed. The reason went to the launch's Slack channel`, () => { S.tpRemoved[key] = { why, by: me(), at: fmtDay(TODAY) }; say(key, "removed", "Removed it from the plan", why); });
    else undoable(key, a.kind === "changes" ? "Sent back. Your note shows on the task" : "Reopened", () => { S.linear[key] = "In progress"; delete S.tpOk[key]; say(key, a.kind === "changes" ? "changes" : "reopen", a.kind === "changes" ? "Asked for changes" : "Reopened it", why); });
    S.tpAsk = null;
  };
  ACT.lh4Restore = (el) => { const key = el.dataset.key; undoable(key, `${nameOf(el)} is back on the plan`, () => { delete S.tpRemoved[key]; say(key, "restored", "Put it back on the plan"); }); };
  ACT.lh4Comment = (el) => {
    const key = el.dataset.key, v = (S.lh4Note && S.lh4Note.key === key ? S.lh4Note.v : "").trim(); if (!v) return false;
    undoable(key, "Posted. The people on it hear in Slack", () => { (S.tpNotes[key] ||= []).push({ by: me(), at: Date.now(), t: v }); });
    S.lh4Note = null; setFold(key, "hist", S.tpFold[key] && S.tpFold[key].hist);
  };
  ACT.tfAskTime = (el) => { const key = el.dataset.key; say(key, "time", `Asked ${el.dataset.owner} for more time`); toast(`Asked ${first(el.dataset.owner)} for more time, in Slack`); };
  ACT.tpNudge = (el) => { const key = el.dataset.key; say(key, "nudge", `Nudged ${el.dataset.who} in Slack`); toast(`Nudged ${first(el.dataset.who)} in Slack about ${nameOf(el)}`); return true; };
  ACT.tfCopy = (el) => { const [lid, kid] = el.dataset.key.split(":"), url = `${location.href.split("#")[0]}#/l/${lid}/plan/${kid}`; S.menu = null; try { navigator.clipboard && navigator.clipboard.writeText(url); } catch (e) { /* the toast still says it */ } toast("Link copied. Paste it in Slack"); };
  // From the Tasks page: open the task with Ask for changes, or with the link box, ready.
  ACT.tfGoAsk = (el) => { S.tpAsk = { key: el.dataset.key, kind: "changes", why: "" }; const [lid, kid] = el.dataset.key.split(":"); go(`#/l/${lid}/plan/${kid}`); return false; };
  ACT.tfGoAdd = (el) => { setFold(el.dataset.key, "add", true); const [lid, kid] = el.dataset.key.split(":"); go(`#/l/${lid}/plan/${kid}`); return false; };
  ACT.tfGo = (el) => { const [lid, kid] = el.dataset.key.split(":"); go(`#/l/${lid}/plan/${kid}`); return false; };

  // A removed task stays on the plan, greyed out, so nobody wonders where it went.
  AFTER.push(() => { if (S.tpLook !== "flow") return; for (const key of Object.keys(S.tpRemoved || {})) { const [lid, kid] = key.split(":"); document.querySelectorAll(`[data-go="#/l/${lid}/plan/${kid}"]`).forEach((r) => r.classList.add("lh4-gone")); } });

})();
