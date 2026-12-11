/* Who's on it, safely (12 Dec). Changing "On it" is never silent when someone already holds the task:
   - Nobody on it: pick anyone; it's theirs at once (with Undo).
   - Someone on it: a short confirm under the row says what happens to their work before it moves. The words follow
     the state: not started yet, started (their links stay with the task), or sent for review (it stays in review).
   - "No one yet" takes them off: a started task goes back to To do and to the team's queue. Not while it waits
     for review (someone has to answer the review), and nothing moves once it's Done or removed.
   - The list puts the task's own team first; anyone else is under "Other teams", and the confirm says so.
   - Each change is written in the task's history, says who hears in Slack, and can be undone. */
(() => {
  const NONE = "No one yet";
  const KEEP = ["linear", "tpOk", "tpLinks", "tpLog", "tpNotes", "tpRemoved", "tpWho"];
  const meN = () => (V1.me ? V1.me().name : "");
  const first = (n) => String(n || "").split(" ")[0];
  const find = (key) => { const i = key.indexOf(":"), l = LAUNCHES.find((x) => x.id === key.slice(0, i)); return { l, k: l && kitFor(l).find((x) => x.id === key.slice(i + 1)) }; };
  const info = (key) => {
    const { l, k } = find(key); if (!l || !k) return null;
    const L = V1.tpLinear(l, k), st = V1.taskState ? V1.taskState(l, k) : "To do";
    return { l, k, L, st, who: L.assigned === false ? "" : L.who, team: k.owner || L.team, links: (L.att || []).length };
  };

  // Taken off on purpose: the sample would otherwise put its made-up person back.
  const lin0 = V1.tpLinear;
  V1.tpLinear = (l, k) => { const L = lin0(l, k), key = `${l.id}:${k.id}`; return S.tpWho && S.tpWho[key] === "" ? { ...L, who: NONE, assigned: false } : L; };

  V1.whoPick = (key, cur) => {
    const i = info(key); if (!i) return `<span>${esc(cur)}</span>`;
    if (i.st === "Done" || i.st === "Removed") return `<span>${esc(i.who || NONE)}</span>`;
    const all = (V1.people ? V1.people() : []).filter((p) => p && p.n), mine = all.filter((p) => p.t === i.team), rest = all.filter((p) => p.t !== i.team);
    const pend = S.tpRe && S.tpRe.key === key ? S.tpRe.to : null;
    const o = (n, label, extra = "") => `<option value="${esc(n)}" ${n === (i.who || NONE) ? "selected" : ""} ${extra}>${esc(label || n)}${n === meN() ? " (you)" : ""}</option>`;
    const gone = i.who && !all.some((p) => p.n === i.who) ? o(i.who, EMPTY ? `${i.who} · not in People` : i.who) : "";
    const waits = i.st === "In review";
    return `<span class="pp-sel tp-who${pend !== null ? " pk-pend" : ""}"><select data-in="tpWho" data-key="${esc(key)}" aria-label="Who's on it">
      ${o(NONE, waits && i.who ? "No one yet (not while in review)" : NONE, waits && i.who ? "disabled" : "")}${gone}
      ${mine.length ? `<optgroup label="${esc(i.team)}">${mine.map((p) => o(p.n)).join("")}</optgroup>` : ""}
      ${rest.length ? `<optgroup label="Other teams">${rest.map((p) => o(p.n)).join("")}</optgroup>` : ""}
    </select>${icon("chevD", 12)}</span>`;
  };

  // The confirm, a full-width row right under "On it".
  V1.whoAsk = (key) => {
    const r = S.tpRe; if (!r || r.key !== key) return "";
    const i = info(key); if (!i || !i.who) { S.tpRe = null; return ""; }
    const F = first(i.who), T = r.to ? (r.to === meN() ? "you" : first(r.to)) : "", off = !r.to;
    const ppl = V1.people ? V1.people() : [], teamHas = ppl.some((p) => p.t === i.team);
    const other = r.to && teamHas && !(V1.people ? V1.people() : []).some((p) => p.n === r.to && p.t === i.team) ? ` ${r.to === meN() ? "You're not" : `${T} isn't`} on ${esc(i.team)}.` : "";
    const work = i.links ? `${i.links === 1 ? "The link" : `All ${i.links} links`} ${F} added stay${i.links === 1 ? "s" : ""} with the task.` : "";
    const [tone, head, body] =
      i.st === "To do" ? ["", off ? `Take ${F} off this?` : `Hand this to ${T}?`, off ? `${F} hasn't started. It goes back to ${esc(i.team)}'s queue for anyone to pick up.` : `${F} is on it but hasn't started.`]
      : i.st === "In review" ? ["warn", `Hand this to ${T}?`, `${F} sent it for review. It stays in review, and ${T === "you" ? "you answer" : `${T} answers`} any changes you ask for. ${work}`]
      : ["warn", off ? `Take ${F} off this?` : `Hand this to ${T}?`, off ? `${F} has started it. It goes back to To do and to ${esc(i.team)}'s queue. ${work}` : `${F} has started it. ${T === "you" ? "You carry" : `${T} carries`} on from where ${F} left it. ${work}`];
    const hear = off ? `${F} hears in Slack.` : r.to === meN() ? `${F} hears in Slack.` : `${F} and ${T} hear in Slack.`;
    const yes = off ? `Take ${F} off` : r.to === meN() ? "Take it over" : `Hand to ${T}`;
    return `<div class="pk-re ${tone}" role="alert">${icon("user", 16)}<span><b>${head}</b><span>${body}${other} ${hear}</span>
      <span class="pk-re-b"><button class="btn sm primary" data-act="tpReYes" data-key="${esc(key)}">${yes}</button><button class="btn sm ghost" data-act="tpReNo">Keep ${esc(F)}</button></span></span></div>`;
  };

  const apply = (key, to) => {
    const i = info(key); if (!i) return;
    const before = Object.fromEntries(KEEP.map((m) => [m, S[m] && key in S[m] ? JSON.parse(JSON.stringify(S[m][key])) : undefined]));
    const from = i.who, F = first(from);
    S.tpWho[key] = to || "";
    if (!to && /In progress|Changes asked/.test(i.st)) S.linear[key] = "Todo"; // nobody is working on it now
    store.set("tpWho", S.tpWho);
    if (V1.tpSay) V1.tpSay(key, !to ? `Took ${from} off${/In progress|Changes/.test(i.st) ? "; back to To do" : ""}` : from ? `Moved from ${from} to ${to}` : `Assigned to ${to}`);
    S.tpRe = null; S.tfUndo = { key, before, t: Date.now() };
    const msg = !to ? `${F} is off it. It's in ${i.team}'s queue` : to === meN() ? `It's yours now, in My tasks${from ? `. ${F} hears in Slack` : ""}` : from === meN() ? `${first(to)} is on it now. It's out of your My tasks` : `${first(to)} is on it now${from ? `. ${F} and ${first(to)} hear in Slack` : " and hears in Slack"}`;
    toast(msg, { act: "tfUndo", label: "Undo" });
  };

  IN.tpWho = (el) => {
    const key = el.dataset.key, to = el.value === NONE ? "" : el.value, i = info(key); if (!i) return true;
    if (to === (i.who || "")) { S.tpRe = null; return true; }
    if (!i.who) { apply(key, to); return true; }            // nobody held it: no one to warn
    S.tpRe = { key, to };                                      // someone holds it: ask first
    if (!el.closest(".pk")) location.hash = `#/l/${i.l.id}/plan/${i.k.id}`; // the confirm lives on the task's panel
    return true;
  };
  ACT.tpReYes = (el) => { const r = S.tpRe; if (r && r.key === el.dataset.key) apply(r.key, r.to); };
  ACT.tpReNo = () => { S.tpRe = null; };
  // Undo puts who's on it back for good, not only until the next reload.
  const undo0 = ACT.tfUndo; ACT.tfUndo = (el) => { const r = undo0(el); store.set("tpWho", S.tpWho); return r; };
  // A confirm left open doesn't follow you to another task.
  window.addEventListener("hashchange", () => { if (S.tpRe && !location.hash.includes(S.tpRe.key.split(":").pop())) S.tpRe = null; });
})();
