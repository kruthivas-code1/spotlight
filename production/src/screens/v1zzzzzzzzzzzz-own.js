/* No Linear (10 Dec). Spotlight keeps each touchpoint's status itself and Slack is how people hear.
   - Who's on a touchpoint: the owner or a collaborator picks anyone from People; it starts as the team's person.
   - The person on it presses Start, adds the work, then Send for review; the owner approves or asks for changes.
   - Late: the owner nudges the person in Slack from the panel. Nothing is made or read in Linear any more:
     its connection, the team map, the project dialog and every "Open in Linear" are gone. */
(() => {
  S.tpWho ||= store.get("tpWho") || {};
  const everyone = () => [...new Set((V1.people ? V1.people() : []).map((p) => p.n || p[0]).filter(Boolean))];
  // The "On it" cell: a quiet picker, the same look as People's.
  V1.whoPick = (key, cur, team) => {
    const names = everyone(), opts = names.includes(cur) ? names : [cur, ...names];
    return `<span class="pp-sel tp-who"><select data-in="tpWho" data-key="${esc(key)}" aria-label="Who's on it">${opts.map((n) => `<option ${n === cur ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>${icon("chevD", 12)}</span>`;
  };
  IN.tpWho = (el) => {
    const key = el.dataset.key, n = el.value; S.tpWho[key] = n; store.set("tpWho", S.tpWho);
    if (V1.tpSay) V1.tpSay(key, `Assigned to ${n}`);
    toast(`${n} is on it now and hears in Slack`); return true;
  };
  ACT.tpStart = (el) => {
    const key = el.dataset.key; S.linear[key] = "In progress";
    if (V1.tpSay) V1.tpSay(key, "Started");
    toast(`Started ${el.dataset.name}. Add the work, then send it for review`);
  };
  ACT.tpNudge = (el) => {
    const key = el.dataset.key; if (V1.tpSay) V1.tpSay(key, `Nudged ${el.dataset.who} in Slack`);
    toast(`Nudged ${el.dataset.who.split(" ")[0]} in Slack about ${el.dataset.name}`); return false;
  };
  ACT.v1LaunchLink = (el) => {
    const url = `${location.href.split("#")[0]}#/l/${el.dataset.id}`;
    try { navigator.clipboard && navigator.clipboard.writeText(url); } catch (e) { /* the toast still says it */ }
    toast("Link copied. Paste it in Slack"); return false;
  };
  // Old ways in: the Linear settings page and the launch's Linear dialog now land on Connections and nothing.
  const set0 = SCREENS.settings;
  SCREENS.settings = (r) => set0(r && r.sub === "linear" ? { ...r, sub: "connections" } : r);
  V1.linLine = () => ""; V1.syncChip = () => ""; // the "Linear · in sync" chip on a plan
  ACT.v1LinOpen = ACT.v1OpenLinear = () => false;
  ACT.v1Nudge = (el) => { toast(el.dataset.team ? `Nudged ${el.dataset.team} in Slack` : "Nudged everyone late on this launch, in Slack"); return false; };
})();
// Is the signed-in person the one on this touchpoint? (key is "launch:touchpoint")
V1.onIt = (key) => {
  try { const [lid, kid] = key.split(":"), l = launchById(lid), k = l && kitFor(l).find((x) => x.id === kid); const me = V1.me ? V1.me().name : "";
    return !!(k && me && V1.tpLinear(l, k).who === me); } catch (e) { return false; }
};

// No work, no review (10 Dec): Send for review and Approve need at least one link under The work.
V1.hasWork = (key) => { try { const [lid, kid] = key.split(":"), l = launchById(lid), k = l && kitFor(l).find((x) => x.id === kid); return !!(k && V1.tpLinear(l, k).att.length); } catch (e) { return false; } };
(() => {
  const send0 = ACT.v1SendReview, ok0 = ACT.lh4Approve;
  ACT.v1SendReview = (el) => { if (!V1.hasWork(el.dataset.key)) { toast("Add a link to the work first"); return false; } return send0(el); };
  ACT.lh4Approve = (el) => { if (!V1.hasWork(el.dataset.key)) { toast("There's no work to approve yet. Ask for changes instead"); return false; } return ok0(el); };
})();

// A link added closes the box, so the next step (Send for review) is the one thing in view.
(() => { const link0 = ACT.lh4Link; ACT.lh4Link = (el) => { const r = link0(el); const k = el.dataset.key; if (S.tpLinks[k] && S.tpLinks[k].length && S.tpFold && S.tpFold[k]) S.tpFold[k].add = false; return r; }; })();
