/* ── Launch roles (11 Dec) ──
   Who you are in Spotlight: Admin (everything), Member (starts launches, runs the ones they own, works on their own
   team's tasks) or Viewer (looks and comments). What you are on a launch:
   - Owner, the PM: edits the whole launch, assigns people, and is the one who approves (admins can too).
   - Team member: on a touchpoint's team. Picks it up, adds the work, sends it for review; Marketing doesn't edit a
     Support task, and so on. The person picked under On it can work on it too, whatever their team.
   - Other team: sees it and comments, changes nothing on it.
   Collaborators are gone: the owner and the task's team cover it, with no list to keep by hand.
   An admin previews any of these on one launch from View as, beside the launch's (i). "You" follows the account's own
   View as switch; a preview only applies on that launch and ends when you leave it. The rules themselves live in
   v1zzzzzzzzz-system.js (who()); this file answers the two questions it asks: who owns it, and may this person work
   on this touchpoint. */
(() => {
  if (typeof V1 === "undefined" || !V1.role || !V1.realRole) return;
  const AS = [
    ["owner", "Owner", "Runs this launch: edits it, assigns people, approves the work"],
    ["team", "Team member", "On a touchpoint's team: picks it up, adds the work, sends it for review"],
    ["other", "Other team", "Another team: sees it and comments, changes nothing"],
    ["viewer", "Viewer", "Looks and comments, changes nothing anywhere"],
  ];
  const NAME = Object.fromEntries(AS.map(([k, n]) => [k, n]));
  const AS_WHO = { owner: "its owner", team: "someone on the task's team", other: "someone on another team", viewer: "a viewer" };
  const ROLE_NAME = { admin: "Admin", editor: "Member", member: "Viewer" };
  S.lv = null; // { id, as }: not kept, so a reload is you again
  const here = () => { const r = parseRoute(); return r && r.name === "launch" ? r.id : null; };
  const active = (id) => (S.lv && V1.realRole() === "admin" && S.lv.id === (id || here()) && here() === S.lv.id ? S.lv.as : null);
  const tpOf = (key) => { try { const [lid, kid] = String(key || "").split(":"), l = launchById(lid); return [l, l && kitFor(l).find((x) => x.id === kid)]; } catch (e) { return [null, null]; } };
  const teamOf = (k) => (k && (k.team || k.owner)) || "";

  // The hooks who() asks.
  V1.previewRole = () => { const a = active(); return !a ? null : a === "viewer" ? "member" : "editor"; };
  V1.previewOwner = (l) => { const a = l && active(l.id); return a ? a === "owner" : null; };
  // On the touchpoint's team: your team (Settings › Profile, or the onboarding) is the touchpoint's.
  V1.onTeam = (key) => {
    const [l, k] = tpOf(key); if (!k) return false;
    const a = active(l.id); if (a) return a === "team";
    return !!S.role && S.role !== "All teams" && S.role === teamOf(k);
  };
  // A preview stands in for someone else, so your own name on a touchpoint doesn't count while it's on.
  const onIt0 = V1.onIt;
  V1.onIt = (key) => (active(String(key || "").split(":")[0]) ? false : onIt0 ? onIt0(key) : false);
  V1.mayWork = (key) => V1.onIt(key) || V1.onTeam(key);

  // View as, beside the (i): the ⋯ menu's look. "You" first, then the four; a tick on the one in use.
  ACT.lvPick = (el) => {
    const id = here(), v = el.dataset.v; S.menu = null; if (!id) return;
    S.lv = v ? { id, as: v } : null;
  };
  AFTER.push(() => {
    if (S.lv && here() !== S.lv.id) S.lv = null; // left the launch: the preview ends
    const iw = document.querySelector(".lh2-iw");
    if (!iw || V1.realRole() !== "admin" || document.querySelector(".lv-w")) return;
    const a = active(), you = `You · ${ROLE_NAME[S.viewAs && S.viewAs !== "admin" ? S.viewAs : "admin"]}`;
    const item = (v, n, d) => `<button role="menuitemradio" aria-checked="${(a || "") === v}" data-act="lvPick" data-v="${v}"><span class="lv-tx"><b>${esc(n)}</b>${d ? `<span>${esc(d)}</span>` : ""}</span>${(a || "") === v ? icon("check", 14) : ""}</button>`;
    iw.insertAdjacentHTML("afterend", `<span class="mn lv-w"><button class="btn lv-b${a ? " on" : ""}" data-act="v1Menu" data-m="lv" aria-haspopup="menu" aria-expanded="${S.menu === "lv"}">${icon("eye", 16)}<span>${a ? NAME[a] : "View as"}</span>${icon("chevD", 12)}</button>
      ${S.menu === "lv" ? `<div class="mn-pop lv-pop" role="menu" aria-label="View this launch as">${item("", you, "What you see now")}<hr>${AS.map(([v, n, d]) => item(v, n, d)).join("")}</div>` : ""}</span>`);
  });
  // 11 Dec: no bar or toast while previewing a launch; the View as button already says who you're seeing it as.
  AFTER.push(() => { if (active()) { const bar = document.querySelector(".rb-bar"); if (bar) bar.remove(); } });
})();
