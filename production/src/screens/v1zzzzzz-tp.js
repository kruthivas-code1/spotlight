/* ── A touchpoint's panel, redone (2 Dec) ──
   What changed, and why:
   - A decision that's waiting (it was missed, someone asked for more time) is a banner pinned under the title, so it
     stays in view while you scroll, with its one main button first. Two decisions stack in that one place. A status
     that asks nothing of you (late, sent for review) isn't a banner: it sits on the fact it's about.
   - Where it's at reads as one track: the four steps with the current one marked, and its Linear issue beside them.
   - The four facts are the same cells as a launch's status card: ready by, reaches users, shows up, made by, each
     saying how far off it is.
   - One row of buttons at the foot, with one main button: the next step, unless a banner holds the decision.
   - The empty "Your part" row is gone; its buttons are in the foot.
   Production has this one only (the playground keeps the previous one in its controls). */
(() => {
  if (typeof V1 === "undefined" || !V1.itemPanel) return;
  ICONS.alert ||= '<path d="M10.3 4.3 3.2 16.6a2 2 0 0 0 1.7 3h14.2a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0z"/><path d="M12 9.5v4"/><path d="M12 17h.01" stroke-width="2.4"/>';
  const prev = V1.itemPanel;
  const STEPS = ["Not started", "In progress", "In review", "Approved"];
  const stepOf = (k) => ({ Backlog: 0, Todo: 0, "In progress": 1, "In review": 2, Done: 3 }[k.lstate] ?? 0);
  const NEXT = { Backlog: ["In progress", "Mark as started"], Todo: ["In progress", "Mark as started"], "In progress": ["In review", "Send for review"], "In review": ["Done", "Approve"], Done: ["In progress", "Reopen"] };
  const member = () => !!(V1.isMember && V1.isMember());
  const ago = (d) => { const n = daysFrom(d, TODAY); return n === 0 ? "today" : n === 1 ? "yesterday" : n > 0 ? `${n} days ago` : n === -1 ? "tomorrow" : `in ${-n} days`; };

  V1.itemPanel = (l, k) => {
    if (!isV1()) return prev(l, k);
    const cat = V1.cat(k), w = V1.WHERE[cat.where], key = `${l.id}:${k.id}`;
    const runs = !member(), can = V1.canWork ? V1.canWork(k) : runs;
    const missed = V1.isMissed ? V1.isMissed(l, k) : false, out = V1.outDate(l, k);
    const ask = (S.askX || {})[key], asking = ask && ask.st === "asked";
    const work = (S.work || {})[key];

    /* Decisions, pinned under the title */
    const alerts = [];
    if (missed) alerts.push(`<div class="tp-al bad" role="alert"><span class="tp-ali">${icon("alert", 16)}</span><span class="grow"><b>Missed: people didn't get it on ${fmtDay(out)}</b>
        <span>${runs ? `It was meant to reach users ${ago(out)}. Move it to a new day, send it as soon as it's ready, or skip it.` : "Someone running the launch decides: move it, send it late, or skip it."}</span>
        ${runs && S.wkMove === key ? `<span class="tp-form"><label class="tp-f"><span>New day it reaches users</span><input class="input" type="date" min="${toISO(TODAY)}" value="${esc(S.wkMoveDay || toISO(addDays(TODAY, 2)))}" data-in="v1MissDay" aria-label="New day it reaches users"></label><button class="btn sm primary" data-act="v1MissMoveDo" data-key="${key}">Move</button><button class="btn sm ghost" data-act="v1MissMove" data-key="">Cancel</button></span>` : ""}</span>
        ${runs && S.wkMove !== key ? `<span class="tp-ala"><button class="btn sm primary" data-act="v1MissMove" data-key="${key}">Move to a new day</button><button class="btn sm" data-act="v1MissLate" data-key="${key}">Send late</button><button class="btn sm ghost" data-act="v1Unpick" data-l="${l.id}" data-i="${k.id}">Skip it</button></span>` : ""}</div>`);
    if (asking) alerts.push(`<div class="tp-al"><span class="tp-ali">${icon("clock", 16)}</span><span class="grow"><b>${esc(k.owner)} asked for more time: ready by ${fmtDay(parseISO(ask.to))}</b>
        <span>${esc(ask.by)} · instead of ${k.due ? fmtDay(k.due) : "its day"}${ask.why ? ` · “${esc(ask.why)}”` : ""}</span></span>
        ${runs ? `<span class="tp-ala"><button class="btn sm primary" data-act="v1AskOk" data-key="${key}">Give the time</button><button class="btn sm ghost" data-act="v1AskNo" data-key="${key}">Decline</button></span>` : `<span class="tp-wait">Waiting for the launch's editors</span>`}</div>`);
    if (S.wkAsk === key) { const max = out ? toISO(addDays(out, -1)) : "", v = S.wkAskV || {};
      alerts.push(`<div class="tp-al"><span class="tp-ali">${icon("clock", 16)}</span><span class="grow"><b>Ask for more time</b><span>The launch's editors see it in Needs action.${out ? ` It has to be ready before ${fmtDay(out)}, when it reaches users.` : ""}</span>
        <span class="tp-form"><label class="tp-f"><span>Ready by</span><input class="input" type="date" min="${toISO(addDays(TODAY, 1))}" ${max ? `max="${max}"` : ""} value="${esc(v.to || "")}" data-in="v1AskTo" aria-label="New ready-by day"></label>
          <label class="tp-f grow"><span>Why</span><input class="input" data-in="v1AskWhy" value="${esc(v.why || "")}" placeholder="e.g. waiting on the final copy" aria-label="Why"></label>
          <button class="btn sm primary" data-act="v1AskSend" data-key="${key}" ${v.to ? "" : "disabled"}>Send</button><button class="btn sm ghost" data-act="v1AskOpen" data-key="">Cancel</button></span></span></div>`); }
    const viewOnly = !!(V1.viewOnly && V1.viewOnly());
    if (viewOnly && S.role && k.owner === S.role && k.status !== "approved") alerts.push(`<div class="tp-al"><span class="tp-ali">${icon("eye", 16)}</span><span class="grow"><b>Your access is view only</b><span>Ask the page's owner for access that can save, to update it here.</span></span></div>`);
    const decides = runs && (missed || asking);

    /* Where it's at: the steps, and its issue */
    const si = stepOf(k);
    // Linear says what's there: the issue, or why there's none and, for whoever runs the launch, where to link it.
    const linked = !!(S.lin && S.lin.links && S.lin.links[l.id]);
    const linLine = k.real ? `<div class="tp-lin"><span class="grow">Tracked in Linear as <b>${esc(k.linear)}</b> · ${esc(k.lstate || "")}</span><button class="btn sm ghost" data-act="v1OpenLinear" data-id="${esc(k.linear)}" data-url="${esc(k.linUrl || "")}">Open in Linear</button></div>`
      : `<div class="tp-lin"><span class="grow">${!linked ? "This launch isn't linked to Linear" : !(V1.sync && V1.sync.mcp) ? "Its issue shows in claude.ai, with your Linear connector" : V1.lin && V1.lin.err[l.id] ? "Linear can't be read right now" : V1.lin && !V1.lin.live[l.id] ? "Reading Linear…" : "No issue matches this touchpoint"}</span>${runs ? `<button class="btn sm ghost" data-act="v1LinOpen" data-id="${l.id}">${linked ? "Linear settings" : "Link to Linear"}</button>` : ""}</div>`;
    const track = `<section class="tp-card tp-track"><ol class="tp-steps" aria-label="Where it's at: ${STEPS[si]}">${STEPS.map((s, i) => `<li class="${i < si ? "done" : i === si ? "now" : ""}" ${i === si ? 'aria-current="step"' : ""}><i>${i < si ? icon("check", 12) : ""}</i><span>${s}</span></li>`).join("")}</ol>
      ${linLine}</section>`;

    /* The four facts */
    const late = k.late && k.status !== "approved";
    const cell = (label, val, sub, cls = "") => `<div class="lo-c"><span class="lo-cl">${label}</span><b class="${cls}">${val}</b>${sub ? `<span class="lo-cs ${cls}">${sub}</span>` : ""}</div>`;
    const facts = `<div class="lo-cells tp-cells">
      ${cell("Ready by", k.due ? fmtDay(k.due) : `${k.before} days before`, k.status === "approved" ? "Approved" : late ? `${plural(daysFrom(k.due, TODAY), "day")} late` : k.due ? `Due ${ago(k.due)}` : "", late ? "late-ink" : "")}
      ${cell("Reaches users", out ? fmtDay(out) : esc(V1.outLabel(l, k)), missed ? `Missed · ${ago(out)}` : out ? (daysFrom(TODAY, out) < 0 ? `Went out ${ago(out)}` : ago(out).replace(/^in/, "In").replace(/^today/, "Today").replace(/^tomorrow/, "Tomorrow")) : "", missed ? "late-ink" : "")}
      ${cell("Shows up", esc(w.name), "")}
      ${cell("Made by", esc(k.owner), "")}</div>`;
    const places = V1.placesInline && V1.momentsOf && V1.momentsOf(k).length > 1 ? `<div class="tp-places"><span>Where people meet it</span>${V1.placesInline(l, k)}</div>` : "";

    /* The work */
    let host = ""; try { host = work ? new URL(work.url).host.replace(/^www\./, "") : ""; } catch (e) { host = ""; }
    const workRow = work
      ? `<div class="tp-work"><a class="tp-wl" href="${esc(work.url)}" target="_blank" rel="noopener noreferrer"><span class="tp-wi">${icon("link", 14)}</span><span class="grow"><b class="ellipsis">${esc(host || work.url)}</b><span>Added by ${esc(work.by)} · ${fmtDay(parseISO(work.at))}</span></span>${icon("arrowR", 14)}</a>${can ? `<button class="btn sm ghost" data-act="v1WorkDel" data-key="${key}">Remove</button>` : ""}</div>`
      : can ? `<div class="tp-work tp-add"><input class="input" data-in="v1WorkUrl" value="${esc(S.wkUrl && S.wkUrl.key === key ? S.wkUrl.v : "")}" data-key="${key}" placeholder="Paste a link to the work: a Figma frame, a doc, a draft" aria-label="Link to the work"><button class="btn" data-act="v1WorkAdd" data-key="${key}">Add link</button></div>`
      : `<p class="tp-none">No link yet. ${esc(k.owner)} adds it here.</p>`;

    // The words, from the panel before: the same fold, so changing them works as it did.
    const words = (prev(l, k).match(/<details class="pp-fold">[\s\S]*?<\/details>/) || [""])[0];

    /* The foot: one main button */
    const nx = NEXT[k.lstate] || NEXT.Todo;
    let step = "";
    if (runs) step = `<button class="btn ${decides ? "" : "primary"}" data-act="v1State" data-key="${key}" data-to="${nx[0]}" data-name="${esc(k.name)}" data-lin="${esc(k.linear)}">${nx[1]}</button>`;
    else if (can && nx[0] !== "Done" && k.lstate !== "Done") step = `<button class="btn primary" data-act="v1WorkState" data-key="${key}" data-to="${nx[0]}" data-name="${esc(k.name)}" data-lin="${esc(k.linear)}">${nx[1]}</button>`;
    else if (can && k.lstate === "In review") step = `<span class="tp-wait">Sent for review · the launch's editors approve it</span>`;
    const more = can && k.due && k.status !== "approved" && !asking && !missed && S.wkAsk !== key ? `<button class="btn ghost" data-act="v1AskOpen" data-key="${key}">Need more time</button>` : "";
    const foot = `<div class="tp-foot">${V1.commentBtn ? V1.commentBtn() : ""}${runs ? `<button class="btn ghost" data-act="v1Unpick" data-l="${l.id}" data-i="${k.id}">Remove from plan</button>` : ""}<span class="grow"></span>${more}${step}</div>`;

    return `<a class="pp-scrim" href="#/l/${l.id}/plan" aria-label="Close"></a>
      <aside class="drawer pp tp" role="dialog" aria-label="${esc(k.name)}">
        <div class="pp-head tp-head"><span class="tile">${icon(w.icon, 18)}</span><div class="grow"><b>${esc(k.name)}</b><div class="tp-sub">${V1.itemSt(k)}<span class="faint">${esc(cat.what)}</span></div></div><a class="btn sm" href="#/l/${l.id}/plan">Close</a></div>
        ${alerts.length ? `<div class="tp-alerts">${alerts.join("")}</div>` : ""}
        <div class="pp-body tp-body" data-scroll="pp">
          ${track}
          ${facts}${places}
          <section class="tp-sec"><h3>The work</h3>${workRow}</section>
          <section class="tp-sec"><h3>Preview</h3><div class="ke-frame tp-pv">${KIT.preview(l, k)}</div></section>
          ${words}
        </div>
        <div class="pp-foot">${foot}</div>
      </aside>`;
  };
})();
