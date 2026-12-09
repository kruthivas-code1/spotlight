/* ── Production: one design, and who you are comes from your account ──
   The playground lets anyone flip roles, layouts and versions from ⌘K. Production has none of that:
   - the V1 design only;
   - one layout per screen, the chosen one (listed below so a change is one line and a reviewed PR);
   - your role from the signed-in account: the owner is an Admin, people who can edit are Editors, everyone else a
     Viewer. Until the account answers, you're a Viewer, so nothing can be changed by mistake. Opened as a plain
     file (local development, no account), you're an Admin. */
(() => {
  S.version = "v1"; document.documentElement.dataset.version = "v1";
  // The designs chosen in the playground (24 Nov): New launch with steps on the left, the playbook's grid and list, the
  // budget by channel, a launch page in three tabs.
  const CHOSEN = { n3Fit: "rail", tlLook: "new", pbLook: "flow", nlFlow: "new", n3Bar: "tabs", whatV: "new", mbLook: "channels", lpLook: "new", wkLook: "scroll", mbPage: "week", lpCal: "cal", ovView: "timeline", ovSwitch: "hidden", ovReport: "hidden", ovSide: "none", sbLaunch: "page", pbProc: "process", n3Design: "hidden" }; // 27 Nov: the Week scroll. 10 Dec: the Overview timeline, the Launches page, the playbook's process page, New launch without Designs and holds the message budget. 30 Nov: a launch's Plan is List and Calendar
  Object.assign(S, CHOSEN);
  const setRole = (role) => { S.pbRole = role; S.evRole = role === "member" ? "viewer" : "editor"; if (role !== "admin") S.pbMode = "view"; };
  const can = typeof claude !== "undefined" && claude && typeof claude.use === "function";
  // The test build may set a role, so the same checks run as Admin, Editor and Viewer.
  setRole(TEST_BUILD && ["admin", "editor", "member"].includes(store.get("pbRole")) ? store.get("pbRole") : can ? "member" : "admin");
  if (can && !TEST_BUILD) claude.use("user").then((u) => {
    if (!u) return;
    setRole(u.isOwner() ? "admin" : u.canEdit() ? "editor" : "member");
    render();
  }).catch(() => {});
  // Nothing in production may switch these back, even an old link or a stored choice from the playground.
  for (const k of ["version"]) ACT[k] = () => false;
  V1.protoRun = (id) => { if (TEST_BUILD && id === "onboarding" && V1.testOnb) V1.testOnb(0); }; // no flow shortcuts here; the test build can open onboarding
})();
