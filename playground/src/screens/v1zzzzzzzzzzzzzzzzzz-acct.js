/* ── The account menu, slimmer (12 Dec) ──
   It used to list every Settings page, the same list the Settings page shows on its left. Now it is who you are
   (name, team and role), View as for an admin (added by the roles file), one Settings link, and How it works, which
   lives only here. The theme stays the switch beside the avatar, so it shows once. */
(() => {
  if (typeof isV1 !== "function" || !V1.acctMenu) return;
  const acct0 = V1.acctMenu;
  V1.acctMenu = () => {
    const out = acct0();
    if (!S.acct) return out;
    // Your team as the People list has it, so the menu and that list never disagree.
    const p = (V1.people ? V1.people() : []).find((x) => x.you || (x.n || "") === ((V1.me && V1.me().name) || ""));
    const team = (p && p.t && p.t !== "No team yet" && p.t) || (S.role && S.role !== "All teams" ? S.role : "");
    return out
      .replace(/(<div class="ap-who">[\s\S]*?)No team yet/, (m, a) => (team ? a + esc(team) : m))
      .replace(/(<div class="ap-who">[\s\S]*?<b>[\s\S]*?<\/b>)<span>[^<]*<\/span>/, "$1")
      .replace(/(?:<a class="ap-mi" href="#\/settings\/[a-z]+" role="menuitem">[\s\S]*?<\/a>\s*)+/, `<a class="ap-mi" href="#/settings/profile" role="menuitem">${icon("gear", 16)}Settings</a>`);
  };
})();
