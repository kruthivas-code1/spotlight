/* ── A task, from picking it up to approved (11 Dec) ──
   Who does what: the person on it (or anyone on its team) adds the work and sends it for review; the launch's owner
   approves it or asks for changes, and moves a missed day; an admin can do all of it; everyone signed in comments.
   Where: the Tasks page leads with Needs you (an owner's reviews from every launch they run, and each maker's next
   step), Slack tells people and links straight to the task, and this panel holds the detail.
   The panel ("Flow", the default; ⌘K › A launch › Touchpoint panel keeps Neat and the ones before):
   - The header says where it goes, which team makes it and who's on it (the owner picks who from there).
   - No step track: Linear's states were why it was there. One Next step card says what's true and holds only the
     buttons you can press; missed or late sits in that same card, so nothing above it moves.
   - Ready by, Goes out, Who sees it.
   - The work: every link with who added it and when. Your own link can go until the task is approved; the approved
     one is marked. The first link starts the task, so there's no Start button.
   - History: comments and every step, by name and time, in one list, with a box to comment at the foot.
   Saving: each change is saved at once to the launch's shared record (v1sync.js), with the name and the time.
   Each step can be undone for six seconds from its message; after that, it's a step of its own (take it back,
   reopen with a reason), and History keeps both. */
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

  const prev = V1.itemPanel;
  V1.itemPanel = (l, k) => {
    if (S.tpLook !== "flow" || (typeof isV1 === "function" && !isV1())) return prev(l, k);
    const cat = V1.cat(k), w = V1.WHERE[cat.where], L = V1.tpLinear(l, k), key = L.key, si = stepOf(k), out = V1.outDate(l, k);
    const missed = V1.isMissed ? V1.isMissed(l, k) : false, late = k.late && k.status !== "approved", gone = S.tpRemoved[key], ask = S.tpAsk && S.tpAsk.key === key ? S.tpAsk : null;
    const due = k.due ? fmtDay(k.due) : `${k.before} days before`, lateBy = k.due ? daysFrom(k.due, TODAY) : 0, mine = !!(V1.onIt && V1.onIt(key));
    const c = can(l, key), owner = L.owner, chg = si < 2 ? openAsk(key) : null, work = L.att.length > 0;
    const D = `data-key="${key}" data-name="${esc(k.name)}" data-lin="${esc(k.linear || "")}"`;
    const btn = (label, act, cls = "", extra = "") => `<button class="btn sm ${cls}" data-act="${act}" ${D} ${extra}>${label}</button>`;
    const lateTag = late ? `<span class="late-ink">${plural(lateBy, "day")} late</span> · ` : "";

    /* Next step: what's true now, and only what you can press */
    let ic = "", tone = "", line = "", fact = "", acts = "";
    if (gone) { ic = "x"; line = "Removed from the plan"; fact = `${esc(gone.by)}: “${esc(gone.why)}”`; acts = c.own ? btn("Restore", "lh4Restore") : ""; }
    else if (missed && si < 3) { ic = "alert"; tone = "bad"; line = `Missed ${fmtDay(out)}`; fact = "It wasn't ready in time";
      acts = c.own ? (S.wkMove !== key ? `<button class="btn sm primary" data-act="v1MissMove" data-key="${key}">Move to a new day</button>${btn("Send late", "v1MissLate")}` : "")
        : c.work ? btn(`Ask ${esc(first(owner))} for more time`, "tfAskTime", "", `data-owner="${esc(owner)}"`) : `<span class="tn-wait">${esc(owner)} decides</span>`; }
    else if (si === 2) { ic = "eye"; tone = "go"; const s = sentAt(key);
      line = "In review";
      fact = c.own ? (work ? `${esc(s ? s.by : L.who)} sent ${esc(L.att[0].title)}. Approve it or ask for changes` : "No work is attached, so it can't be approved") : `With ${esc(owner)}${s ? ` since ${when(s).toLowerCase()}` : ""}`;
      acts = c.own ? `${work ? btn("Approve", "lh4Approve", "primary") : ""}${btn("Ask for changes", "lh4Ask", work ? "" : "primary", 'data-kind="changes"')}` : c.work ? btn("Take it back", "tfTake", "ghost") : ""; }
    else if (si === 3) { ic = "check"; tone = "ok"; line = "Approved"; fact = out && daysFrom(TODAY, out) < 0 ? `Went out ${fmtDay(out)}` : `Goes out ${out ? fmtDay(out) : "on its day"}`; }
    else {
      if (chg) { ic = "chat"; tone = "bad"; line = `${esc(chg.by === me() ? "You" : first(chg.by))} asked for changes`; fact = `${lateTag}“${esc(chg.why || "")}”`; }
      else if (si === 1) { line = mine ? "You're on it" : `${esc(L.who)} is on it`; fact = lateTag + (c.work ? (work ? "Send it for review when it's ready" : "Add a link to the work, then send it for review") : `Ready by ${due}`); }
      else { line = "Not started"; fact = lateTag + (c.work ? "Add a link to the work to start it" : `${esc(mine ? "You start" : `${first(L.who)} starts`)} it by ${due}`); }
      if (c.work && !fold(key, "add")) acts = work && si === 1 ? `<button class="btn sm primary" data-act="v1SendReview" ${D}>Send for review</button>` : `<button class="btn sm primary" data-act="tfAddX" data-key="${key}">Add the work</button>`;
      if (late && c.own && !mine) acts += btn(`Nudge ${esc(first(L.who))}`, "tpNudge", "", `data-who="${esc(L.who)}"`);
    }
    const form = ask ? `<div class="tn-form"><input class="input" data-in="lh4Why" value="${esc(ask.why || "")}" placeholder="${ask.kind === "remove" ? "Why skip it? It goes to the launch's Slack channel" : `What needs to change? ${esc(first(L.who))} gets it in Slack`}" aria-label="Why"><button class="btn sm primary" data-act="lh4Do" ${D}>${ask.kind === "remove" ? "Skip it" : ask.kind === "changes" ? "Send back" : "Reopen"}</button>${btn("Cancel", "lh4Cancel", "ghost")}</div>`
      : missed && c.own && S.wkMove === key ? `<div class="tn-form"><input class="input" type="date" min="${toISO(TODAY)}" value="${esc(S.wkMoveDay || toISO(addDays(TODAY, 2)))}" data-in="v1MissDay" aria-label="New day it reaches people"><button class="btn sm primary" data-act="v1MissMoveDo" data-key="${key}">Move it</button><button class="btn sm ghost" data-act="tfMoveCancel">Cancel</button></div>` : "";
    const card = `<section class="tp-card tn fl-next ${tone}">${form || `<div class="tn-row ${tone}">${ic ? `<span class="tn-ic">${icon(ic, 16)}</span>` : ""}<span class="grow tn-tx"><b>${line}</b><span>${fact}</span></span>${acts ? `<span class="tn-acts">${acts}</span>` : ""}</div>`}</section>`;

    /* Ready by, Goes out, Who sees it */
    const sb = !late && !si && k.status !== "approved" && V1.startBy ? V1.startBy(k) : null, behind = sb && daysFrom(sb, TODAY) > 0;
    const t = V1.target ? V1.targetLine(V1.target(l)).split(" · ") : ["All users"];
    const cell = (label, val, sub = "", cls = "") => `<div class="lo-c"><span class="lo-cl">${label}</span><b class="${cls}">${val}</b>${sub ? `<span class="lo-cs ${cls}">${sub}</span>` : ""}</div>`;
    const facts = `<div class="lo-cells tp-cells fl-cells">${cell("Ready by", due, k.status === "approved" ? "Approved" : late ? `${plural(lateBy, "day")} late` : behind ? `Start was ${fmtDay(sb)}` : sb ? `Start by ${fmtDay(sb)}` : "", late || behind ? "late-ink" : "")}${cell("Goes out", out ? fmtDay(out) : esc(V1.outLabel(l, k)), esc(w.name), missed && si < 3 ? "late-ink" : "")}${cell("Who sees it", cat.team ? "The team" : esc(t[0]), cat.team ? "Before it goes out" : esc(t.slice(1, 3).join(" · ")))}</div>`;

    /* The work: every link, who added it and when */
    const ownLinks = S.tpLinks[key] || [], all = fold(key, "work");
    const att = (a, i) => { const id = a.id != null ? a.id : null, rm = c.work && si < 3 && !gone && id != null && a.by === me();
      const tag = i === 0 && si === 3 ? `<span class="fl-tag ok">Approved version</span>` : i === 0 && L.att.length > 1 ? `<span class="fl-tag">Latest</span>` : "";
      const inner = `<span class="tf-ai">${icon(a.kind === "figma" ? "image" : "link", 14)}</span><span class="grow"><b class="ellipsis">${esc(a.title)}</b><span>${esc(a.src)} · ${esc(a.by === me() ? "You" : a.by)} · ${when(a)}</span></span>${tag}`;
      const open = a.url && a.id != null ? `<a class="fl-open" href="${esc(/^https?:/.test(a.url) ? a.url : `https://${a.url}`)}" target="_blank" rel="noopener noreferrer">${inner}${icon("arrowR", 14)}</a>` : `<a class="fl-open" href="#" data-act="lh4Open" data-src="${esc(a.src)}">${inner}${icon("arrowR", 14)}</a>`;
      return `<div class="tf-att fl-att">${open}${rm ? `<button class="btn icon sm ghost fl-rm" data-act="tfRmLink" data-key="${key}" data-id="${id}" aria-label="Remove ${esc(a.title)}">${icon("x", 14)}<span class="rb-tipl" aria-hidden="true">Remove</span></button>` : ""}</div>`; };
    const list = all ? L.att : L.att.slice(0, 3);
    const adding = fold(key, "add") && c.work && !gone && si < 3;
    const workSec = `<section class="tn-sec fl-work"><div class="tn-sh"><b>The work</b>${L.att.length ? `<span class="tf-n">${L.att.length}</span>` : ""}<span class="grow"></span>${c.work && !gone && si < 3 && !adding ? `<button class="tn-lk" data-act="tfAddX" data-key="${key}">${icon("plus", 12)}Add link</button>` : ""}</div>
      ${adding ? `<div class="tf-add"><input class="input" data-in="lh4Url" data-key="${key}" value="${esc(S.lh4Url && S.lh4Url.key === key ? S.lh4Url.v : "")}" placeholder="Paste a link: a Figma file, a doc, a draft" aria-label="Link to the work"><button class="btn sm primary" data-act="lh4Link" data-key="${key}">Add</button><button class="btn sm ghost" data-act="tfAddX" data-key="${key}" data-off="1">Cancel</button></div>` : ""}
      ${L.att.length ? list.map(att).join("") : `<p class="tf-none">${c.work ? "Nothing yet. Add a link to the Figma file or doc you're working in" : "Nothing yet"}</p>`}
      ${L.att.length > 3 ? `<button class="tn-lk fl-more" data-act="tfAll" data-key="${key}" data-f="work">${all ? "Show fewer" : `Show all ${L.att.length}`}</button>` : ""}</section>`;
    void ownLinks;

    /* History: comments and steps, oldest first, the newest at the foot by the comment box */
    const items = [
      ...L.notes.map((n) => ({ ...n, kind: "comment" })),
      ...L.log.filter((x) => x.kind !== "comment"),
    ].sort((a, b) => atOf(a) - atOf(b));
    const showAll = fold(key, "hist"), shown = showAll ? items : items.slice(-4);
    const row = (x) => x.kind === "comment"
      ? `<li class="fl-c"><span class="ap-av sm">${ini(x.by)}</span><div class="grow"><div class="tf-ch"><b>${esc(x.by === me() ? "You" : x.by)}</b><span>${when(x)}</span></div><p>${esc(x.t)}</p></div></li>`
      : `<li class="fl-e ${x.kind === "changes" ? "bad" : x.kind === "approved" ? "ok" : ""}"><i></i><span class="grow"><span>${esc(x.t)}${x.why ? `: “${esc(x.why)}”` : ""}</span><span class="faint">${x.by ? `${esc(x.by === me() ? "You" : x.by)} · ` : ""}${when(x)}</span></span></li>`;
    const hist = `<section class="tn-sec fl-hist"><div class="tn-sh"><b>History</b><span class="tf-n">${items.length}</span><span class="grow"></span></div>
      ${items.length > 4 ? `<button class="tn-lk fl-more" data-act="tfAll" data-key="${key}" data-f="hist">${showAll ? "Show fewer" : `Show ${items.length - 4} earlier`}</button>` : ""}
      <ol class="fl-list">${shown.map(row).join("")}</ol>
      <div class="tf-add fl-say"><input class="input" data-in="lh4Note" data-key="${key}" value="${esc(S.lh4Note && S.lh4Note.key === key ? S.lh4Note.v : "")}" placeholder="Comment; the people on it hear in Slack" aria-label="Comment"><button class="btn sm" data-act="lh4Comment" data-key="${key}">Post</button></div></section>`;

    /* The header: where it goes, which team, who's on it */
    const whoEl = c.own && !gone && V1.whoPick ? V1.whoPick(key, L.who, L.team) : `<span>${esc(mine ? "You" : L.who)}</span>`;
    const more = V1.menu(`tp:${key}`, [
      ...(c.own && !gone ? [
        ...(si === 3 && !missed ? [{ label: "Reopen", act: "lh4Ask", data: { key, kind: "reopen", name: k.name, lin: k.linear || "" } }] : []),
        { label: missed ? "Skip it (remove from plan)" : "Remove from plan", act: "lh4Ask", data: { key, kind: "remove", name: k.name, lin: k.linear || "" } }] : []),
      { label: "Copy link to this task", act: "tfCopy", data: { key } },
    ], `More for ${k.name}`);
    return `<a class="pp-scrim" href="#/l/${l.id}/plan" aria-label="Close"></a>
      <aside class="drawer pp tp tp3 lh4 tn-p fl-p ${gone ? "gone" : ""}" role="dialog" aria-label="${esc(k.name)}">
        <div class="pp-head tp-head"><span class="tile">${icon(w.icon, 18)}</span><div class="grow"><b>${esc(k.name)}</b><div class="tp-sub fl-sub">${gone ? V1.st("Removed", "quiet") : V1.itemSt(k)}<span class="faint">${esc(w.name)} · ${esc(L.team)} ·</span>${whoEl}</div></div>
          <span class="tn-hr">${more}<a class="btn sm" href="#/l/${l.id}/plan">Close</a></span></div>
        <div class="pp-body tp-body tn-body fl-body" data-scroll="pp">${card}${facts}${workSec}${hist}</div>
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
  ACT.v1SendReview = (el) => {
    const key = el.dataset.key; if (!key) return false;
    if (!hasWork(key)) { toast("Add a link to the work first, so there's something to review"); return false; }
    const { l } = parts(key), owner = l && V1.leadOf ? V1.leadOf(l) || "the owner" : "the owner";
    undoable(key, `Sent to ${first(owner)} for review. They hear in Slack`, () => { S.linear[key] = "In review"; say(key, "sent", "Sent it for review"); });
  };
  ACT.tfTake = (el) => { const key = el.dataset.key; undoable(key, "Taken back. It's yours to change, then send again", () => { S.linear[key] = "In progress"; say(key, "back", "Took it back from review"); }); };
  ACT.lh4Approve = (el) => {
    const key = el.dataset.key; if (!hasWork(key)) { toast("There's no work to approve yet. Ask for changes instead"); return false; }
    const { l, k } = parts(key), who = l && k ? V1.tpLinear(l, k).who : "";
    undoable(key, `${nameOf(el)} approved. ${first(who) || "The person on it"} hears in Slack`, () => { S.linear[key] = "Done"; S.tpOk[key] = 1; say(key, "approved", "Approved it"); if (l) HOOKS.log(l.id, "approve", `Approved ${nameOf(el)}`, ""); });
  };
  ACT.lh4Do = (el) => {
    const a = S.tpAsk; if (!a) return;
    const why = (a.why || "").trim(); if (!why) { toast("Say why first: it goes to them with the change"); return false; }
    const key = a.key;
    if (a.kind === "remove") undoable(key, `${nameOf(el)} removed. The reason went to the launch's Slack channel`, () => { S.tpRemoved[key] = { why, by: me(), at: fmtDay(TODAY) }; say(key, "removed", "Removed it from the plan", why); });
    else undoable(key, a.kind === "changes" ? "Sent back with your note. They hear in Slack" : "Reopened. They hear in Slack", () => { S.linear[key] = "In progress"; delete S.tpOk[key]; say(key, a.kind === "changes" ? "changes" : "reopen", a.kind === "changes" ? "Asked for changes" : "Reopened it", why); });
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

  /* ── Tasks: Needs you leads ──
     An owner's reviews from every launch they run, with Approve on the row; then each maker's next step on the tasks
     they're on (add the work, send it, answer changes); missed days on your launches, to decide. The rest of the page
     (Late, This week, Later) stays as it is. */
  const mine0 = SCREENS.mine;
  SCREENS.mine = (r) => {
    const out = mine0(r);
    if (typeof out !== "string" || S.mtLook !== "new" || !out.includes("mt-page")) return out;
    const role = V1.role ? V1.role() : "admin", meN = me(), rows = [];
    for (const l of LAUNCHES.filter((x) => !x.example)) {
      const own = V1.mineLaunch && V1.mineLaunch(l);
      for (const k of kitFor(l).filter((x) => !x.removed)) {
        const key = `${l.id}:${k.id}`; if (S.tpRemoved && S.tpRemoved[key]) continue;
        const si = stepOf(k), L = V1.tpLinear(l, k), missed = V1.isMissed && V1.isMissed(l, k) && si < 3, work = L.att.length > 0;
        const D = `data-key="${key}" data-name="${esc(k.name)}"`;
        if (own && si === 2) rows.push({ o: 0, l, k, key, line: `${esc(first(sentAt(key) ? sentAt(key).by : L.who))} sent it for review`, sub: work ? esc(L.att[0].title) : "No work attached",
          acts: `${work ? `<button class="btn sm primary" data-act="lh4Approve" ${D}>Approve</button>` : ""}<button class="btn sm" data-act="tfGoAsk" ${D}>Ask for changes</button>` });
        else if (own && missed) rows.push({ o: 1, l, k, key, line: `Missed ${fmtDay(V1.outDate(l, k))}`, sub: `${esc(L.who === meN ? "You" : L.who)} · it wasn't ready in time`, bad: true, acts: `<button class="btn sm" data-act="tfGo" ${D}>Decide</button>` });
        else if (role !== "member" && L.who === meN && si < 2) { const chg = openAsk(key);
          rows.push({ o: 2, l, k, key, line: chg ? `${esc(first(chg.by))} asked for changes` : work ? "Ready to send?" : si ? "Add the work" : "Not started", sub: chg ? `“${esc(chg.why || "")}”` : k.due ? `Ready by ${fmtDay(k.due)}${k.late ? ` · ${plural(daysFrom(k.due, TODAY), "day")} late` : ""}` : "", bad: !!chg || k.late,
            acts: work && si === 1 && !chg ? `<button class="btn sm primary" data-act="v1SendReview" ${D}>Send for review</button>` : `<button class="btn sm" data-act="tfGoAdd" ${D}>Add the work</button>` }); }
      }
    }
    if (!rows.length) return out;
    rows.sort((a, b) => a.o - b.o || (a.k.due || 0) - (b.k.due || 0));
    const shown = S.mtNeedAll ? rows : rows.slice(0, 5);
    const sec = `<section class="card fl-need" aria-label="Needs you"><div class="fl-nh"><b>Needs you</b><span class="tf-n">${rows.length}</span><span class="grow"></span>${rows.length > 5 ? `<button class="tn-lk" data-act="tfNeedAll">${S.mtNeedAll ? "Show fewer" : `Show all ${rows.length}`}</button>` : ""}</div>
      ${shown.map((x) => `<div class="fl-nr" data-id="${x.l.id}"><a class="fl-nn" href="#/l/${x.l.id}/plan/${x.k.id}"><span class="tile">${x.l.icon}</span><span class="lx-tx"><b class="ellipsis">${esc(x.k.name)}</b><span class="ellipsis">${esc(x.l.name)}</span></span></a><span class="fl-nw grow"><b class="${x.bad ? "late-ink" : ""}">${x.line}</b><span class="ellipsis">${x.sub}</span></span><span class="fl-na">${x.acts}</span></div>`).join("")}</section>`;
    return out.replace(/(<section class="card lx-card">)/, `${sec}$1`);
  };
  ACT.tfNeedAll = () => { S.mtNeedAll = !S.mtNeedAll; };
})();
