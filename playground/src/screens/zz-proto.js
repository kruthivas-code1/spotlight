/* ⌘K: the prototype's controls, and the onboarding.
   The controls are presenter furniture, laid out like Emergent-DC's ⌘K sheet: tabs float over one card
   (Control panel · Go to · Flows · Settings). Flows lays out every flow's checkpoints so any screen
   is one click; Settings lists the ones that decide what the app shows (empty or sample, first visit,
   your team, connectors, theme) with each one's options beside it. The page isn't dimmed, so you watch it
   change. Every flow and setting also opens from the link with ?state=<id>.
   The onboarding is a product flow: a new team sees it once, on its first visit to an empty Spotlight. */
(() => {
  const reloadWith = (q, hash) => { const base = location.search.replace(/([?&])(empty|sample|state=[^&]*)\b&?/g, "$1").replace(/[?&]$/, ""); const sep = base ? "&" : "?"; location.href = location.pathname + base + (q ? sep + q : "") + (hash || location.hash || "#/launches"); };
  const dataTo = (empty, next) => { try { localStorage.setItem("spotlight:empty", String(empty)); } catch {} reloadWith((empty ? "empty" : "sample") + (next ? `&state=${next}` : ""), next || parseRoute().name === "launch" ? "#/launches" : null); };
  V1.protoData = dataTo; // stays on the page you're on; a launch's page goes to the Overview, since empty has no launches
  // A flow that needs sample launches switches to them first, then opens on reload.
  const needSample = (id, fn) => () => { if (EMPTY) return dataTo(false, id); fn(); };
  const needEmpty = (id, fn) => () => { if (!EMPTY) return dataTo(true, id); fn(); };
  /* New launch, at any step (27 Nov): a step that needs earlier answers gets them filled in first (a name and a size,
     then who gets it, then a day), so the flow opens where you asked instead of stopping at what's missing. */
  const freeDay = () => { for (let i = 14; i < 90; i++) { const d = addDays(TODAY, i); if (d.getDay() % 6 && !(V1.onDay && V1.onDay(d, "__req").length)) return d; } return addDays(TODAY, 21); };
  const newStep = (rs, o = {}) => {
    location.hash = "#/new";
    const r = S.req;
    r.name = r.name && r.name.trim() ? r.name : "Team workspaces";
    if (rs >= 1) { r.spec ||= {}; if (!(r.spec.goal || "").trim()) r.spec.goal = "Use it for the first time"; }
    if (rs >= 1 || o.size) { r.manual = true; if (r.kind === "festival") r.kind = "feature"; r.level = r.level || "feature"; }
    if (rs >= 2) Object.assign((r.ans ||= {}), { aud: true, plans: true, plat: true, region: true });
    if (rs === 2 && !o.day) { r.picked = false; r.nodate = false; }
    if (rs >= 3 || o.day) {
      // Another launch that day: the next launch still ahead that reaches the same people, so the day can be picked.
      const clashDay = () => { const me = { id: "__req", name: r.name }; const ls = LAUNCHES.filter((g) => !g.example && launchDate(g) && daysFrom(TODAY, launchDate(g)) >= 7 && (!V1.audClash || V1.audClash(me, g))).sort((a, b) => launchDate(a) - launchDate(b)); return ls.length ? launchDate(ls[0]) : null; };
      const d = o.clash ? clashDay() || freeDay() : freeDay();
      Object.assign(r, { date: toISO(d), month: toISO(new Date(d.getFullYear(), d.getMonth(), 1)), nodate: false, picked: true, sameDay: !!o.keep, picks: null });
    }
    r.rs = rs; r.rsMax = Math.max(r.rsMax || 0, rs); r.ss = [0, 1, 1, 2][rs]; r.ssMax = Math.max(r.ssMax || 0, r.ss); r.whoSeen = rs > 0;
    r.f = [0, 0, 1, 3][rs]; r.f3max = Math.max(r.f3max || 0, r.f); r.step = [0, 0, 1, 2][rs];
  };
  const onb = (step) => { S.onb = { step }; S.modal = { kind: "v1Onb" }; };
  V1.onb = onb; // the new sign-in opens the onboarding after Continue
  const WEL_BG = [["calendar", "Calendar"], ["rings", "Rings"], ["dots", "Dots"], ["none", "None"]];
  S.welBg = store.get("welBg") || "calendar"; // Calendar is the default (27 Nov)

  /* ── Connectors, as a viewer would have them: real (the claude.ai connector), sample (a fake Linear with
     made-up issues, nothing leaves the page) or not connected. Kept per browser. ── */
  const FAKE_ISSUES = [
    { id: "GRO-501", title: "Launch email · Social Media Agent", status: "Done", statusType: "completed", dueDate: "2026-11-15", url: "" },
    { id: "CON-77", title: "Teaser card", status: "In Review", statusType: "started", dueDate: "2026-11-10", url: "" },
    { id: "CON-81", title: "Announcement Modal", status: "In Progress", statusType: "started", dueDate: "2026-11-17", url: "" },
  ];
  const fakeLinear = async (tool, input) => {
    if (tool === "list_projects") return { payload: { projects: [{ id: "P-SMA-1", name: "Social Media Agent launch", status: { name: "Started" }, targetDate: "2026-11-19" }] } };
    if (tool === "list_issues") return { payload: { issues: FAKE_ISSUES } };
    if (tool === "list_teams") return { payload: { teams: ["Conversion", "Wingman", "Growth EN", "Customer Success", "Design", "Operations", "Retention"].map((name) => ({ name })) } };
    return { payload: { id: input.id || "SAMPLE-1" } }; // a write in sample mode goes nowhere
  };
  S.conn = { linear: store.get("connLinear") || "real", moe: store.get("connMoe") || "real" };
  const wrapMcp = () => {
    const sy = V1.sync; if (!sy) return;
    if (!("_real" in sy)) sy._real = sy.mcp || null;
    if (sy.mcp && sy.mcp !== sy._wrap) sy._real = sy.mcp; // the real one arrived after boot
    const real = sy._real, L = S.conn.linear, M = S.conn.moe;
    if (L === "real" && M === "real") { sy.mcp = real; return; }
    if (L === "off" && M === "off") { sy.mcp = null; return; }
    const key = `${L}|${M}`;
    if (sy._wrap && sy._wrapKey === key && sy._wrapReal === real) { sy.mcp = sy._wrap; return; }
    sy._wrapKey = key; sy._wrapReal = real;
    sy._wrap = {
      callTool: (server, tool, input, opts) => {
        if (server === "Linear") { if (L === "sample") return fakeLinear(tool, input); if (L === "off" || !real) return Promise.reject({ code: "server_not_connected" }); }
        if (server === "MoEngage MCP" && (M === "off" || !real)) return Promise.reject({ code: "server_not_connected" });
        return real ? real.callTool(server, tool, input, opts) : Promise.reject({ code: "server_not_connected" });
      },
    };
    sy.mcp = sy._wrap;
  };
  // Set before the first draw, and again whenever the real connector arrives (it connects after boot).
  try { wrapMcp(); } catch (e) {}
  AFTER.unshift(() => { const was = V1.sync && V1.sync.mcp; try { wrapMcp(); } catch (e) {} if (V1.sync && V1.sync.mcp !== was) setTimeout(render, 0); });

  /* ── Brand: Emergent's themes. Blue is the default; Green is the other. ── */
  const BRANDS = [["blue", "Blue", "#006be8"], ["green", "Green", "#4a6b12"]];
  const brandNow = () => (BRANDS.some(([k]) => k === store.get("brand")) ? store.get("brand") : "blue");
  const applyBrand = () => { document.documentElement.dataset.brand = brandNow(); };
  applyBrand();

  /* ── What the sheet holds ── */
  const PAGES = [["#/launches", "Overview", "The calendar and every launch", "list"], ["#/mine", "Tasks", "Your team's items across launches", "check"], ["#/budget", "Message budget", "What one user gets a day", "inbox"], ["#/playbook", "The playbook", "The rules every plan is made from", "grid"], ["#/results", "Results", "How each launch did", "chart"], ["#/how", "How it works", "Spotlight on one page", "help"], ["#/settings/profile", "Settings", "Profile, people, connections", "gear"], ["#/new", "New launch", "Start a launch", "plus"]];
  const FLOWS = [
    { id: "f-onb", name: "Onboarding", sub: "A new team's first visit", steps: [["onboarding", "Welcome", () => onb(0)], ["onb-what", "What it is", () => onb(1)], ["onb-how", "How Spotlight works", () => onb(2)], ["onb-team", "About you", () => onb(3)]] },
    { id: "f-new", name: "New launch", sub: "From a name to a plan", steps: [["new-what", "What", () => newStep(0)], ["new-who", "Who and when", () => newStep(1)], ["new-when", "Who and when · no day", () => newStep(2)], ["new-when-day", "Who and when · day picked", () => newStep(2, { day: true })], ["new-when-clash", "Who and when · another launch that day", needSample("new-when-clash", () => newStep(2, { day: true, clash: true }))], ["new-plan", "Plan", () => newStep(3)]] },
    { id: "f-run", name: "Run a launch", sub: "Social Media Agent · sample data", steps: [["sma", "Overview", needSample("sma", () => (location.hash = "#/l/sma"))], ["sma-plan", "Plan", needSample("sma-plan", () => (location.hash = "#/l/sma/plan"))], ["sma-content", "Words", needSample("sma-content", () => (location.hash = "#/l/sma/content"))], ["sma-preview", "Previews", needSample("sma-preview", () => (location.hash = "#/l/sma/preview"))], ["linear-link", "Link to Linear", needSample("linear-link", () => { location.hash = "#/l/sma/plan"; setTimeout(() => { S.linUi = { id: "sma", q: "", found: null, step: "main" }; S.modal = { kind: "v1Lin" }; render(); }, 0); })], ["change-day", "Change day", needSample("change-day", () => { location.hash = "#/l/sma"; setTimeout(() => { ACT.planEdit && ACT.planEdit({ dataset: { id: "sma" } }); render(); }, 0); })]] },
    { id: "f-pb", name: "The playbook", sub: "One level at a time", steps: [["pb-big", "Big launch", () => { S.pbLevel = "big"; location.hash = "#/playbook"; }], ["pb-feature", "Feature", () => { S.pbLevel = "feature"; location.hash = "#/playbook"; }], ["pb-improvement", "Improvement", () => { S.pbLevel = "improvement"; location.hash = "#/playbook"; }], ["pb-festival", "Festival", () => { S.pbLevel = "festival"; location.hash = "#/playbook"; }]] },
    { id: "f-acct", name: "Account and settings", sub: "From signing in to signing out", steps: [["acct-signin", "Sign in", () => V1.setAuth("out")], ["acct-busy", "Signing in", () => V1.setAuth("busy")], ["acct-denied", "No access", () => V1.setAuth("denied")], ["acct-sent", "Access requested", () => V1.setAuth("sent")], ["acct-menu", "Account menu", () => { V1.setAuth("in"); location.hash = "#/launches"; S.acct = true; }], ["set-profile", "Profile", () => (location.hash = "#/settings/profile")], ["set-notif", "Notifications", () => (location.hash = "#/settings/notifications")], ["set-people", "People and roles", () => (location.hash = "#/settings/people")], ["set-invite", "Invite someone", () => { location.hash = "#/settings/people"; setTimeout(() => { ACT.v1ApInvite(); render(); }, 0); }], ["set-conn", "Connections", () => (location.hash = "#/settings/connections")], ["set-linear", "Linear", () => (location.hash = "#/settings/linear")], ["set-slack", "Slack", () => (location.hash = "#/settings/slack")], ["set-posthog", "PostHog", () => (location.hash = "#/settings/posthog")], ["set-moe", "MoEngage", () => (location.hash = "#/settings/moengage")], ["set-claude", "Claude (MCP)", () => (location.hash = "#/settings/claude")], ["set-general", "General", () => (location.hash = "#/settings/general")]] },
    { id: "f-results", name: "Results and states", sub: "Performance, the budget, the weekly report, sync and states", steps: [["res-all", "Results", () => (location.hash = "#/results")], ["budget-over", "Message budget over the limit", needSample("budget-over", () => { location.hash = "#/budget"; if (S.mb2) S.mb2.w = null; })], ["weekly", "Weekly report", needSample("weekly", () => { S.modal = "report"; })], ["res-launch", "A launch's results", needSample("res-launch", () => (location.hash = "#/l/connectors/results"))], ["res-before", "Results before launch", needSample("res-before", () => (location.hash = "#/l/sma/results"))], ["res-targets", "Edit targets", needSample("res-targets", () => { location.hash = "#/l/connectors/results"; setTimeout(() => { ACT.v1ApTgt({ dataset: { id: "connectors" } }); render(); }, 0); })], ["sync", "Linear sync", needSample("sync", () => { location.hash = "#/l/sma/plan"; setTimeout(() => { ACT.v1ApSyncOpen(); render(); }, 0); })], ["st-offline", "Offline", needEmpty("st-offline", () => { S.net = "off"; })], ["st-peer", "Someone else changed it", needSample("st-peer", () => { location.hash = "#/l/sma"; S.peer = "Social Media Agent"; })], ["st-loading", "Loading", () => V1.loading()], ["st-404", "Page not found", () => (location.hash = "#/nothing-here")], ["st-noperm", "No permission (Viewer)", () => { S.pbRole = "member"; S.evRole = "viewer"; store.set("pbRole", "member"); location.hash = "#/new"; }]] },
    { id: "f-empty", name: "Empty states", sub: "What a new team sees · empty data", steps: [["empty-home", "Overview", needEmpty("empty-home", () => (location.hash = "#/launches"))], ["empty-mine", "My items", needEmpty("empty-mine", () => (location.hash = "#/mine"))], ["empty-budget", "Message budget", needEmpty("empty-budget", () => (location.hash = "#/budget"))]] },
  ];
  /* 27 Nov: the flows by screen, each step saying where it is (a page, a tab, the button or pop-up that opens it),
     so a state is found where it lives rather than in a mixed list. Same steps and ids as before. */
  {
    const BY = Object.fromEntries(FLOWS.flatMap((f) => f.steps.map((x) => [x[0], x])));
    const st = (id, label, where) => (BY[id] ? [id, label || BY[id][1], BY[id][2], where] : null);
    const pbPop = (k) => needSample(`pb-${k}`, () => { location.hash = "#/playbook"; setTimeout(() => { S.modal = { kind: "v1PbPop", k }; render(); }, 0); });
    const pbTp = needSample("pb-tp", () => { S.pbLevel = "big"; location.hash = "#/playbook/teaser-card"; });
    // The new sign-in's flow: each step turns the new page on, then sets the state (5 Dec).
    const signNew = (a, back) => () => { S.signLook = "new"; store.set("signLook", "new"); store.set("onboarded", back ? true : store.get("onboarded")); if (!back && a === "out") store.set("onboarded", null); V1.setAuth(a); };
    const G = [
      { id: "f-onb", name: "Onboarding", sub: "A pop-up on a new team's first visit", steps: [st("onboarding", "Welcome", "Pop-up · screen 1"), st("onb-what", 0, "Pop-up · screen 2"), st("onb-how", 0, "Pop-up · screen 3"), st("onb-team", 0, "Pop-up · screen 4")] },
      { id: "f-overview", name: "Overview", sub: "The calendar, what's coming up and every launch", steps: [st("empty-home", "A new team's Overview", "Overview page · empty"), S.ovReport === "shown" && st("weekly", 0, "Overview › Weekly report button")] },
      { id: "f-new", name: "New launch", sub: "The New launch page, step by step", steps: [st("new-what", 0, "Step 1"), st("new-who", 0, "Step 2"), st("new-when", 0, "Step 3"), st("new-when-day", 0, "Step 3 · the day check"), st("new-when-clash", 0, "Step 3 · the day check"), st("new-plan", 0, "Step 4")] },
      { id: "f-run", name: "A launch", sub: "Social Media Agent and Connectors · sample data", steps: [st("sma", "Overview", "Launch › Overview tab"), st("sma-plan", "Plan", "Launch › Plan tab"), ["sma-tp", "A touchpoint", needSample("sma-tp", () => (location.hash = "#/l/sma/plan/announcement")), "Plan tab › a touchpoint's panel, with its words"], st("change-day", "Change day or size", "Day and size pop-up"), st("res-launch", "Results", "Launch › Results tab"), st("res-before", "Results before launch", "Results tab, before launch day"), st("res-targets", "Edit targets", "Results tab › Set targets"), st("st-peer", 0, "Banner on a launch")] },
      { id: "f-pb", name: "The playbook", sub: "Sizes, a touchpoint, the rules", steps: [st("pb-big", 0, "Playbook › Big launch"), st("pb-feature", 0, "Playbook › Feature"), st("pb-improvement", 0, "Playbook › Improvement"), st("pb-festival", 0, "Playbook › Festival"), ["pb-tp", "A touchpoint", pbTp, "Playbook › Teaser card's side panel"], ["pb-rules", "Launch day rules", pbPop("rules"), "Playbook header › Launch day rules"], ["pb-limits", "Message limits", pbPop("limits"), "Playbook header › Message limits"]] },
      { id: "f-budget", when: () => S.mbPage === "page", name: "Message budget", sub: "What one person gets in a week", steps: [st("budget-over", "Over the limit", "Message budget page"), st("empty-budget", "A new team's budget", "Message budget page · empty")] },
      { id: "f-mine", name: "Tasks and Results", sub: "A team's work, and how launches did", steps: [st("empty-mine", "A new team's Tasks", "Tasks page · empty"), st("res-all", "Every launch's results", "Results page")] },
      { id: "f-sign", name: "Sign in, new", sub: "The launch wall, before the welcome", steps: [["si-out", "Sign in", signNew("out"), "Sign-in page · new"], ["si-busy", "Opening Google", signNew("busy"), "Sign-in page · new"], ["si-denied", "No access", signNew("denied"), "Sign-in page · new"], ["si-sent", "Access requested", signNew("sent"), "Sign-in page · new"], ["si-back", "Signed out", signNew("out", true), "Sign-in page · new, after a visit"]] },
      { id: "f-acct", name: "Account and settings", sub: "From signing in to signing out", steps: [st("acct-signin", 0, "Sign-in page"), st("acct-busy", 0, "Sign-in page"), st("acct-denied", 0, "Sign-in page"), st("acct-sent", 0, "Sign-in page"), st("acct-menu", 0, "Sidebar › your avatar"), st("set-profile", 0, "Settings › Profile"), st("set-notif", 0, "Settings › Notifications"), st("set-people", 0, "Settings › People"), st("set-invite", 0, "Settings › People › Invite"), st("set-conn", 0, "Settings › Connections"), st("set-slack", 0, "Settings › Slack"), st("set-posthog", 0, "Settings › PostHog"), st("set-moe", 0, "Settings › MoEngage"), st("set-claude", 0, "Settings › Claude"), st("set-general", 0, "Settings › General")] },
      { id: "f-states", name: "States", sub: "Anywhere in Spotlight", steps: [st("st-offline", 0, "A banner on every page"), st("st-loading", 0, "Any page, while it loads"), st("st-404", 0, "A link that goes nowhere"), st("st-noperm", 0, "New launch, as a Viewer")] },
    ].map((f) => ({ ...f, steps: f.steps.filter(Boolean) }));
    FLOWS.splice(0, FLOWS.length, ...G);
  }
  const ROLES_ALL = ["All teams", "ToF pod", "Feature's pod", "Marketing", "Support", "Design", "Business and product"];
  const SETTINGS = [
    { g: "Who is looking", id: "data", name: "Data", desc: "What's in Spotlight: nothing yet, as a new team sees it, or nine sample launches in different states. Empty is the default.", where: "Everywhere", opts: [["empty", "Empty"], ["sample", "Sample"]], def: "empty", get: () => (EMPTY ? "empty" : "sample"), set: (v) => dataTo(v === "empty") },
    { g: "Who is looking", id: "visit", name: "Visit", desc: "A first visit to an empty Spotlight opens the onboarding, once. Been here means it's done.", where: "On load", opts: [["first", "First visit"], ["back", "Been here"]], def: "first", get: () => (store.get("onboarded") ? "back" : "first"), set: (v) => { if (v === "first") { store.set("onboarded", null); onb(0); } else store.set("onboarded", true); } },
    { g: "Who is looking", id: "team", name: "Team", desc: "Which team is looking: Tasks puts that team's work first.", where: "Overview · Tasks", opts: ROLES_ALL.map((r) => [r, r]), def: "All teams", get: () => S.role || "All teams", set: (v) => { S.role = v; store.set("role", v); } },
    { g: "Who is looking", id: "view", name: "View as", desc: "You stay the admin; this shows the app as an editor or a viewer would see it, with a bar and Back to Admin. Three roles. Admin runs the whole tool: edits the playbook and its launch day rules, reviews events, and does everything an editor does. Editor adds and runs launches (New launch, the plan, nudges, sharing updates) and adds events. Viewer only looks: their team's items, launch days and the calendar, with nothing to add or change.", where: "Everywhere", opts: [["admin", "Admin"], ["editor", "Editor"], ["member", "Viewer"]], def: "admin", get: () => (["editor", "member"].includes(S.viewAs) ? S.viewAs : "admin"), set: (v) => { S.viewAs = v === "admin" ? null : v; store.set("viewAs", S.viewAs || ""); S.modal = null; } },
    { g: "Look", id: "onbhow", name: "Onboarding: How it works", desc: "Hidden, the default since 10 Dec: the onboarding goes Welcome, What it is, About you. Shown puts the How Spotlight works screen back between them.", where: "Onboarding", opts: [["hidden", "Hidden"], ["shown", "Shown"]], def: "hidden", get: () => S.onbHow || "hidden", set: (v) => { S.onbHow = v; store.set("onbHow", v); } },
    { g: "Look", id: "onbteam", name: "Onboarding: Your team", desc: "A dropdown, the default since 10 Dec: the teams and Other in one field. Cards is the grid of team cards it replaced.", where: "Onboarding › About you", opts: [["dropdown", "Dropdown"], ["cards", "Cards"]], def: "dropdown", get: () => S.onbTeamLook || "dropdown", set: (v) => { S.onbTeamLook = v; store.set("onbTeamLook", v); } },
    { g: "Look", id: "canvas", name: "Content area", desc: "Flat, the default since 10 Dec: the content runs to the window's edges, no rounded canvas, and the sidebar ends in a plain right border. Card is the inset rounded canvas it replaced.", where: "Every page", opts: [["flat", "Flat"], ["card", "Card"]], def: "flat", get: () => S.canvas || "flat", set: (v) => { S.canvas = v; store.set("canvas", v); document.documentElement.setAttribute("data-canvas", v); } },
    { g: "Look", id: "sbshape", name: "Sidebar corners", desc: "Rounded, the default: 12px items, pill counts. Slight is 6px items and 4px small parts; Square has no curve. Only the sidebar's own parts.", where: "Sidebar", opts: [["rounded", "Rounded"], ["sharp", "Slight"], ["square", "Square"]], def: "rounded", get: () => S.sbShape || "rounded", set: (v) => { S.sbShape = v; store.set("sbShape", v); document.documentElement.setAttribute("data-sbshape", v); } },
    { g: "Account", id: "howpage", name: "How it works", desc: "Hidden, the default since 10 Dec: parked until the playbook is redesigned. The page doesn't open and its links are gone from the account menu, sidebar, search and page titles, for every role. Shown brings it back.", where: "Account menu", opts: [["hidden", "Hidden"], ["shown", "Shown"]], def: "hidden", get: () => S.howPage || "hidden", set: (v) => { S.howPage = v; store.set("howPage", v); } },
    { g: "The playbook", id: "pbguide", name: "Explainer", desc: "Doc, the default: it reads like an article, a contents list on the left that follows the scroll. Two tracks is a size at a time, with what users see (external) and what the teams do (internal) side by side. Guide is the cards version; Steps is the six-step card.", where: "The playbook", opts: [["article", "Doc"], ["tracks", "Two tracks"], ["guide", "Guide"], ["steps", "Steps"]], def: "article", get: () => S.pbGuide || "article", set: (v) => { S.pbGuide = v; store.set("pbGuide", v); } },
    { g: "The playbook", id: "pbsetlook", name: "Set the rules", desc: "Headings, the default since 15 Dec: each stage a heading over its list, on the page. Stages in a card is the 14 Dec look with the stages down the side; List is the editor before both.", where: "The playbook › Set the rules", opts: [["heads", "Headings"], ["tracks", "Stages in a card"], ["list", "List"]], def: "heads", get: () => S.pbSetLook || "heads", set: (v) => { S.pbSetLook = v; store.set("pbSetLook", v); } },
    { g: "Results", id: "reslook", name: "Look", desc: "Table, the default since 10 Dec: one row per launch, the same three measures with their targets, below target first, filters pinned. Cards is the page as it was.", where: "Results", opts: [["table", "Table"], ["cards", "Cards"]], def: "table", get: () => S.resLook || "table", set: (v) => { S.resLook = v; store.set("resLook", v); } },
    { g: "Who is looking", id: "mtlook", name: "Touchpoints page", desc: "New opens on Yours (assigned to you, and everything on launches you run), with My team and Every team beside it, as a table like Launches with the switches pinned. Previous is My items as it was: team tabs first.", where: "Touchpoints", opts: [["new", "New"], ["previous", "Previous"]], def: "new", get: () => S.mtLook || "new", set: (v) => { S.mtLook = v; store.set("mtLook", v); } },
    { g: "Who is looking", id: "auth", name: "Signed in", desc: "Before the app: signed in, signed out, signing in, no access (not an emergent.sh account), or access requested.", where: "Sign in", opts: [["in", "Signed in"], ["out", "Signed out"], ["busy", "Signing in"], ["denied", "No access"], ["sent", "Access requested"]], def: "in", get: () => S.auth || "in", set: (v) => V1.setAuth(v) },
    { g: "Connections", id: "cxlook", name: "Settings page", desc: "Setup is one checklist: an admin connects each tool once for everyone (Google by signing in, Slack by adding the app, PostHog and MoEngage with a key), in steps, and each tool says what it can do and who connected it. Previous is the page as it was.", where: "Settings › Connections", opts: [["setup", "Setup"], ["previous", "Previous"]], def: "setup", get: () => S.cxLook || "setup", set: (v) => { S.cxLook = v; store.set("cxLook", v); } },
    { g: "Connections", id: "cxstate", when: () => (S.cxLook || "setup") === "setup", name: "What's connected", desc: "Nothing yet is where Spotlight really is today. Some has a few tools connected. All has everything. One broken has everything, with MoEngage's key expired.", where: "Settings › Connections", opts: [["none", "Nothing yet"], ["some", "Some"], ["all", "All"], ["broken", "One broken"]], def: "none", get: () => (V1.cxPreset ? V1.cxPreset() : "none"), set: (v) => V1.cxSet && V1.cxSet(v) },
    { g: "Connections", id: "slack", name: "Slack", desc: "Whether Slack is connected, for Settings › Connections and Notifications.", where: "Settings", opts: [["off", "Not connected"], ["on", "Connected"]], def: "off", get: () => (S.set && S.set.slack ? "on" : "off"), set: (v) => { S.set.slack = v === "on"; store.set("slackOn", v === "on"); } },
    // 10 Dec: no Linear, so no Linear control.
    false && { g: "Connections", id: "linear", name: "Linear", desc: "Real reads the viewer's Linear connector. Sample is a made-up Linear (nothing leaves the page), so linked states show without one. Not connected shows what's missing.", where: "A launch's Plan tab", opts: [["real", "Real"], ["sample", "Sample"], ["off", "Not connected"]], def: "real", get: () => S.conn.linear, set: (v) => { S.conn.linear = v; store.set("connLinear", v); if (V1.lin) { Object.values(V1.lin.watching).forEach((w) => w && w.stop && w.stop()); V1.lin.watching = {}; V1.lin.live = {}; V1.lin.err = {}; } wrapMcp(); } },
    { g: "Connections", id: "moe", name: "MoEngage", desc: "Results for a launch's campaigns come from MoEngage. Not connected shows the message that asks for it.", where: "A launch's results", opts: [["real", "Real"], ["off", "Not connected"]], def: "real", get: () => S.conn.moe, set: (v) => { S.conn.moe = v; store.set("connMoe", v); wrapMcp(); } },
    { g: "The playbook", id: "pblook", when: () => (S.pbProc || "process") === "built", name: "Layout", desc: "Current is the page as it was: size tabs, three-up cards with pictures, an explainer and a rules card. Timeline is one page: pick a size, then every touchpoint it gets, day by day, with its picture. Simple is a size picker, one list in the order people meet them with a ruler of the days, and a panel for the one you pick; admins edit and add touchpoints in that panel.", where: "The playbook", opts: [["flow", "Timeline"], ["current", "Grid and list"], ["simple", "Simple"]], def: "flow", get: () => S.pbLook || "flow", set: (v) => { S.pbLook = v; store.set("pbLook", v); store.set("pbLayout", v); S.ruleEdit = null; S.pbStep = "size"; } },
    { g: "A launch", id: "tllook", when: () => S.lpLook === "previous", name: "Timeline", desc: "New is one timeline everywhere a plan shows (New launch › How, a launch's Plan tab and its Overview card): the days top to bottom with their touchpoints, or With other launches, the days left to right with a faded lane for each launch nearby. Previous keeps the two cards and the sideways strip.", where: "New launch › How · a launch's Plan · Overview", opts: [["new", "New"], ["previous", "Previous"]], def: "new", get: () => S.tlLook || "new", set: (v) => { S.tlLook = v; store.set("tlLook", v); } },
    { g: "Overview", id: "wklook", when: () => (S.ovView || "timeline") === "cal", name: "Calendar week", desc: "Scrolling is the Overview's Week as one long strip: two weeks back, eight ahead, with what one person gets each day and each week. Fixed is the seven-day week it was, with ‹ › to move.", where: "Overview › calendar › Week", opts: [["scroll", "Scrolling"], ["fixed", "Fixed"]], def: "scroll", get: () => S.wkLook || "scroll", set: (v) => { S.wkLook = v; store.set("wkLook", v); } },
    { g: "Overview", id: "mbpage", name: "Message budget", desc: "In the week is the default: the budget lives in the Overview's Week (a Messages row and a week band), and links to it land there. Its own page brings back the sidebar's Message budget.", where: "Overview › Week, or the sidebar", opts: [["week", "In the week"], ["page", "Its own page"]], def: "week", get: () => S.mbPage || "week", set: (v) => { S.mbPage = v; store.set("mbPage", v); } },
    { g: "Look", id: "sblaunch", name: "Launches in the sidebar", desc: "A page, the default since 9 Dec: one Launches item under Tasks opens every launch with its health and how much is ready, filtered by health. Listed is the previous sidebar: every launch by name with its date and health dot.", where: "Sidebar", opts: [["page", "A Launches page"], ["list", "Every launch listed (previous)"]], def: "page", get: () => S.sbLaunch || "page", set: (v) => { S.sbLaunch = v; store.set("sbLaunch", v); } },
    { g: "Overview", id: "ovswitch", name: "Calendar / Timeline switch", desc: "Hidden, the default since 9 Dec: the Overview is the timeline, and View here picks the calendar. Shown puts the switch back beside the page title.", where: "Overview", opts: [["hidden", "Hidden"], ["shown", "Shown"]], def: "hidden", get: () => S.ovSwitch || "hidden", set: (v) => { S.ovSwitch = v; store.set("ovSwitch", v); } },
    { g: "Overview", id: "ovreport", name: "Weekly report button", desc: "Hidden, the default since 9 Dec. Shown puts the Weekly report button back beside New launch.", where: "Overview", opts: [["hidden", "Hidden"], ["shown", "Shown"]], def: "hidden", get: () => S.ovReport || "hidden", set: (v) => { S.ovReport = v; store.set("ovReport", v); } },
    { g: "The playbook", id: "pbproc", name: "Page", desc: "The process, the default since 9 Dec: the playbook is being reworked, so the page only explains how a launch runs, as a picture, with a work in progress tag (and one in the sidebar). The built playbook is the page as it was, with the layout picked under Layout.", where: "The playbook · sidebar", opts: [["process", "The process (work in progress)"], ["built", "The built playbook"]], def: "process", get: () => S.pbProc || "process", set: (v) => { S.pbProc = v; store.set("pbProc", v); } },
    { g: "Overview", id: "ovlist", name: "Launch list", desc: "The list of launches under the calendar or the timeline. Hidden by default since 9 Dec on a computer, so the calendar or the timeline takes the page; the sidebar's Launches page has the same list. The phone always keeps it.", where: "Overview", opts: [["hidden", "Hidden"], ["shown", "Shown"]], def: "hidden", get: () => S.ovList || "hidden", set: (v) => { S.ovList = v; store.set("ovList", v); } },
      { g: "Overview", id: "ovmsgs", name: "Message budget marks", desc: "Hidden, the default since 10 Dec: the timeline's day heads and week strip don't show how many messages go out (it read as a warning and led nowhere). Shown brings back the envelope count on each day and the week's \"N of M\".", where: "Overview · timeline", opts: [["hidden", "Hidden"], ["shown", "Shown"]], def: "hidden", get: () => S.ovMsgs || "hidden", set: (v) => { S.ovMsgs = v; store.set("ovMsgs", v); } },
    { g: "Overview", id: "addev", name: "Add event", desc: "Hidden, the default since 10 Dec: the Overview's header has no Add event button. Shown puts back Add event and events to review, for admins.", where: "Overview · header", opts: [["hidden", "Hidden"], ["shown", "Shown"]], def: "hidden", get: () => S.addEv || "hidden", set: (v) => { S.addEv = v; store.set("addEv", v); } },
    { g: "Overview", id: "otltz", name: "Time zone menu", desc: "Where the zone menu sits on the timeline: in the corner over the launches (as it is), or in the toolbar beside Week and Today, with the other view controls (suggested).", where: "Overview · timeline", opts: [["corner", "Corner, over the launches"], ["toolbar", "Toolbar, beside Today"]], def: "corner", get: () => S.otlTzAt || "corner", set: (v) => { S.otlTzAt = v; store.set("otlTzAt", v); } },
    { g: "Overview", id: "ovview", name: "View", desc: "Timeline, the default since 9 Dec: every launch as a lane, its touchpoints by day. Calendar is the previous Overview: launches and touchpoints in a week, a day or a month.", where: "Overview", opts: [["timeline", "Timeline"], ["cal", "Calendar"]], def: "timeline", get: () => S.ovView || "timeline", set: (v) => { S.ovView = v; store.set("ovView", v); } },
    { g: "Overview", id: "ovside", when: () => (S.ovView || "timeline") === "cal", name: "Side card", desc: "None, the default since 9 Dec, lets the calendar fill the row. Coming up lists every launch and event still ahead and nothing that's out, right or left of the calendar. Launch performance is the previous card, right of the calendar: what's out with its results, then the next six.", where: "Overview", opts: [["none", "None, the calendar fills the row"], ["right", "Coming up, right"], ["left", "Coming up, left"], ["current", "Launch performance (previous)"]], def: "none", get: () => S.ovSide || "none", set: (v) => { S.ovSide = v; store.set("ovSide", v); } },
    { g: "Look", id: "welbg", name: "Welcome background", desc: "What moves behind the welcome's picture: rings that ripple out from the launch, a faint dot grid that drifts, or a month whose launch days light up in turn. None is a plain area.", where: "Onboarding · Welcome", opts: WEL_BG, def: "calendar", get: () => S.welBg, set: (v) => { S.welBg = v; store.set("welBg", v); } },
    { g: "Look", id: "brand", name: "Brand", desc: "Emergent's brand colours: Blue, the default, or Green. Every colour in the app comes from the brand's tokens, light and dark.", where: "Everywhere", opts: BRANDS.map(([k, n]) => [k, n]), def: "blue", get: brandNow, set: (v) => { store.set("brand", v); applyBrand(); } },
    { g: "Look", id: "theme", name: "Theme", desc: "Light or dark, or follow the system.", where: "Everywhere", opts: [["light", "Light"], ["dark", "Dark"], ["auto", "System"]], def: "auto", get: () => S.theme, set: (v) => { S.theme = v; store.set("theme", v); applyTheme(); } },
    { g: "Look", id: "searchui", name: "Search", desc: "Launches only, the default since 10 Dec: search finds a launch by name, with its day; four rows and a half show, the rest scroll. Previous is the palette it replaced: launches with their health, touchpoints and pages.", where: "Search ( / or the sidebar)", opts: [["launches", "Launches only"], ["previous", "Previous"]], def: "launches", get: () => S.searchUi || "launches", set: (v) => { S.searchUi = v; store.set("searchUi", v); } },
    { g: "Look", id: "typesys", name: "Type", desc: "One scale, the default since 10 Dec: 24 for the page's title, 18 for a region's title and a stat's number, 16 for a card's title, 14 and 12 for the rest, at 450, 500 and 600. Previous is the mix it replaced (cards at 16 to 24, stats at 18 to 24, bold at 700).", where: "Everywhere", opts: [["unified", "One scale"], ["previous", "Previous"]], def: "unified", get: () => S.typeSys || "unified", set: (v) => { S.typeSys = v; store.set("typeSys", v); V1.applySystem && V1.applySystem(); } },
    { g: "Look", id: "branduse", name: "Brand colour", desc: "Main action and today, the default since 10 Dec: the screen's one main button and today's date are the brand colour; everything selected stays ink. Previous keeps both ink.", where: "Everywhere", opts: [["main", "Main action and today"], ["previous", "Previous (ink)"]], def: "main", get: () => S.brandUse || "main", set: (v) => { S.brandUse = v; store.set("brandUse", v); V1.applySystem && V1.applySystem(); } },
    { g: "Look", id: "version", name: "Version", desc: "V1 is the current design; Original is where it started.", where: "Everywhere", opts: [["v1", "V1"], ["original", "Original"]], def: "v1", get: () => S.version, set: (v) => { S.version = v; store.set("version", v); document.documentElement.dataset.version = v; } },
    { g: "A launch", id: "lpcal", when: () => S.lpLook !== "previous", name: "Plan's second view", desc: "Calendar, the default, is the Overview's scrolling Week for one launch, with its times. With other launches is the view it replaced: a lane of dots a launch, and what one person gets each day. Both shows the two beside List.", where: "A launch's Plan tab", opts: [["cal", "Calendar"], ["timeline", "With other launches"], ["both", "Both"]], def: "cal", get: () => S.lpCal || "cal", set: (v) => { S.lpCal = v; store.set("lpCal", v); } },
    { g: "Who is looking", id: "signlook", name: "Sign-in page", desc: "New is a plain page with the launch wall behind it: days light up as a spotlight drifts over them (and follows your pointer), with one card and Continue with Google. A problem shows as a note above the button. Previous is the sign-in before, a centred card on a plain page.", where: "Before the app · Sign in", opts: [["previous", "Previous"], ["new", "New"]], def: "previous", get: () => S.signLook || "previous", set: (v) => { S.signLook = v; store.set("signLook", v); } },
    { g: "A launch", id: "resmeas", name: "Results measures", desc: "Set up + adoption, the default since 17 Dec: Set up first with the before-and-after card between its numbers and its link tables, each touchpoint a dot that turns solid once linked. Set up first, the default from 16 Dec: what the launch counts as cards, one table per kind with Link in its grey rows, a toggle for one kind. Fixed: every launch shows People reached, Opened, Clicked and Tried it. Each launch picks (16 Dec, a mock with example events and numbers) asks what success looks like for this launch first, with suggested events; each touchpoint has its own steps by where it shows (an email is sent, opened, clicked; a card in the product is seen, then acted on); Came back is optional; a touchpoint with no event can ask its team for one. With adoption (17 Dec, a mock with example numbers): four numbers at a glance, the product's use day by day from two weeks before launch with launch day and each touchpoint marked, which touchpoint worked, and a link out to the team's full dashboard.", where: "A launch › Results", opts: [["fixed", "Fixed"], ["steps", "Each launch picks"], ["setup", "Set up first"], ["both", "Set up + adoption"], ["adopt", "With adoption"]], def: "both", get: () => S.resSteps || "both", set: (v) => { S.resSteps = v; store.set("resSteps", v); } },
    { g: "A launch", id: "tplook", name: "Touchpoint panel", desc: "Flow (11 Dec): no step track; one Next step card says what you can do on it, by your role, and missed or late sits in that same card; who's on it is in the header; Ready by, Goes out, Who sees it; every link shows who added it and when, your own can be removed until it's approved; comments and steps are one History; adding a link starts it; Undo after each step. Neat (10 Dec): the four-step track and four facts, less to read; a suggestion or decision always sits in the status card's last row; reopen, skip and remove in ⋯; who's on it is picked from People; the work shows its latest file; comments and activity fold. Focused (10 Dec): one Now card leads, with the sentence and its buttons; a decision opens inside it, never above; the facts are a short list; the work shows its latest file; comments and activity fold to one line. Linear (10 Dec): the work, comments and state come from its Linear issue; only the owner and collaborators approve, reopen or remove, and those ask why. Clear (10 Dec) puts every panel, the brief too, in one order: what it is, where it's at with its one button beside the sentence that explains it, the four facts, the work, what people see. 2 Dec pins a decision that's waiting (missed, more time asked) under the title, shows where it's at as one track with its Linear issue, the four facts as cells, and one main button at the foot. Previous is the panel before, with the decisions inside the Linear card and the steps at the foot.", where: "A launch › Plan › a touchpoint", opts: [["flow", "Flow"], ["neat", "Neat"], ["focus", "Focused"], ["linear", "Linear"], ["new", "Clear"], ["dec2", "2 Dec"], ["previous", "Previous"]], def: "flow", get: () => S.tpLook || "flow", set: (v) => { S.tpLook = v; store.set("tpLook", v); } },
    { g: "A launch", id: "tplist", name: "Touchpoint list", desc: "Compact, the default since 10 Dec: each touchpoint is one quiet row, name, where and who, ready-by and its status, the same rows New launch shows; the picture is in its panel. With pictures keeps a preview on every row.", where: "A launch › Touchpoints › List", opts: [["compact", "Compact"], ["pictures", "With pictures"]], def: "compact", get: () => S.tpList || "compact", set: (v) => { S.tpList = v; store.set("tpList", v); } },
    { g: "A launch", id: "lpv2", when: () => S.lpLook !== "previous", name: "Page", desc: "Clear, the default since 10 Dec: the header shows the name with its health, then owner, priority and size; the rest is behind Details. The Overview has four facts, Decisions (only what a person must answer) and Results (which touchpoint worked, once it's out). The Plan tab is called Touchpoints. Previous is the page before: the long header line, the status card that changes its title, Needs action with Coming up, and targets.", where: "This launch", opts: [["new", "Clear"], ["previous", "Previous"]], def: "new", get: () => S.lpV2 || "new", set: (v) => { S.lpV2 = v; store.set("lpV2", v); } },
    { g: "A launch", id: "lplook", name: "Layout", desc: "Overview, Plan and Results: the Overview is a leadership summary on one screen, Plan holds every touchpoint once with its preview and words, and Results is as before. Previous is the five tabs: Overview, Plan, Content, Preview and Results.", where: "This launch", opts: [["new", "Overview · Plan · Results"], ["previous", "Previous (five tabs)"]], def: "new", get: () => S.lpLook || "new", set: (v) => { S.lpLook = v; store.set("lpLook", v); } },
    { g: "Overview", id: "mblook", when: () => S.mbPage === "page", name: "Message budget page", desc: "By channel shows what one person on a plan gets in a week, channel by channel, against the playbook's message limits, with what to change. Weeks is the previous page: eight weeks for early birds or everyone else, against one limit.", where: "Message budget", opts: [["channels", "By channel"], ["weeks", "Weeks (previous)"]], def: "channels", get: () => S.mbLook || "channels", set: (v) => { S.mbLook = v; store.set("mbLook", v); } },
    { g: "New launch", id: "n3fit", when: () => S.nlFlow !== "previous", name: "Layout", desc: "Sections, the default since 19 Dec: Launch details, Audience and rollout, Launch schedule stacked on the left, each folding to one line once done; on the right, readiness, the recommended plan and what needs attention. Nothing is chosen for you and Create waits for all three. Steps on the left asks four steps (the launch, who gets it, launch day, plan and create) with the steps on the left, the questions in the middle, and the launch taking shape on the right. Two boxes, the default since 18 Dec: the questions on the left, and on the right the launch with a section a step that opens to what was chosen; the steps are tabs on top, and Back and Continue sit at the foot of the launch box.", where: "New launch", opts: [["stack", "Sections"], ["split", "Two boxes"], ["rail", "Steps on the left"]], def: "stack", get: () => S.n3Fit || "stack", set: (v) => { S.n3Fit = v; store.set("n3Fit2", v); } },
    { g: "New launch", id: "n6side", when: () => S.nlFlow !== "previous" && S.n3Fit === "stack", name: "Right side", desc: "Panel, the default since 19 Dec: no box; how close it is to ready, the plan as a few numbers (tasks, teams, dates, a count per channel) with its tasks one click away, and what needs attention. Card is the 18 Dec version: readiness, the recommended plan with every channel open to its tasks, and needs attention, in one box.", where: "New launch · right", opts: [["panel", "Panel"], ["card", "Card"]], def: "panel", get: () => S.n6Side || "panel", set: (v) => { S.n6Side = v; store.set("n6Side", v); } },
    { g: "New launch", id: "n3design", when: () => S.nlFlow !== "previous", name: "Design", desc: "Hidden, the default since 9 Dec: step 1 asks the name, description, link or PRD and size; the words and pictures are added later, on the launch. Shown puts the Design card back under step 1.", where: "New launch · step 1", opts: [["hidden", "Hidden (add it later)"], ["shown", "Shown in step 1"]], def: "hidden", get: () => S.n3Design || "hidden", set: (v) => { S.n3Design = v; store.set("n3Design", v); } },
    { g: "New launch", id: "nlflow", name: "Flow", desc: "The new four short steps (name and size, who gets it, launch day, review and create) or the previous flow, to compare.", where: "New launch", opts: [["new", "Four short steps"], ["previous", "Previous"]], def: "new", get: () => S.nlFlow || "new", set: (v) => { S.nlFlow = v; store.set("nlFlow", v); } },
    { g: "New launch", id: "what-layout", when: () => S.nlFlow === "previous", name: "What step", desc: "The What step's layout: the new one (who it's for first, a summary beside it) or the previous one, to compare.", where: "New launch · step 1", opts: [["new", "New"], ["current", "Previous"]], def: "new", get: () => S.whatV, set: (v) => { S.whatV = v; store.set("whatV", v); } },
  ].filter(Boolean);
  // In the order you'd look for them. A setting that does nothing with the others as they are (the step bar with
  // steps on the left, the budget page's layout with no budget page) is left out until it does (1 Dec).
  const GROUPS = ["Who is looking", "Overview", "New launch", "A launch", "The playbook", "Connections", "Look"];
  const FIRST = ["data", "view", "team", "visit", "auth", "signlook", "ovside", "wklook", "mbpage", "mblook", "nlflow", "n3fit", "what-layout", "lplook", "lpcal", "tplook", "tllook"];
  const at = (x) => GROUPS.indexOf(x.g) * 100 + (FIRST.indexOf(x.id) + 1 || 50);
  SETTINGS.sort((a, b) => at(a) - at(b));
  // Who a control is about (10 Dec): Admin, Editor, Viewer, tagged in the list so a reviewer sees whose view it changes.
  const WHO = { data: "aev", visit: "aev", team: "aev", view: "aev", auth: "aev", slack: "a", linear: "a", moe: "a", pblook: "aev", pbproc: "aev", tllook: "aev", lpcal: "aev", tplook: "aev", lplook: "aev", wklook: "aev", mbpage: "aev", mblook: "aev", ovswitch: "aev", ovreport: "ae", ovlist: "aev", ovview: "aev", ovside: "aev", ovmsgs: "aev", addev: "a", otltz: "aev", sblaunch: "aev", welbg: "aev", brand: "aev", theme: "aev", typesys: "aev", branduse: "aev", version: "aev", signlook: "aev", n3fit: "ae", n3design: "ae", nlflow: "ae", "what-layout": "ae" };
  const whoTags = (id) => { const w = WHO[id] || "aev"; return w === "aev" ? `<span class="ctl-who">Everyone</span>` : [["a", "Admin"], ["e", "Editor"], ["v", "Viewer"]].filter(([k]) => w.includes(k)).map(([, t]) => `<span class="ctl-who ${t.toLowerCase()}">${t}</span>`).join(""); };
  const SHOWN = () => SETTINGS.filter((x) => !x.when || x.when());
  const sById = Object.fromEntries(SETTINGS.map((x) => [x.id, x]));
  const STEPS_BY_ID = Object.fromEntries(FLOWS.flatMap((f) => f.steps.map(([id, label, run]) => [id, { label, run, flow: f }])));
  V1.protoRun = (id) => { const x = STEPS_BY_ID[id]; if (x) x.run(); };

  /* ── The sheet ── */
  const pages = () => PAGES.filter(([h]) => (h !== "#/budget" || S.mbPage === "page") && (h !== "#/how" || S.howPage === "shown")); // How it works is parked (10 Dec) unless shown in Settings // the budget is in the Overview's week, unless its own page is on
  const TABS = [["panel", "Control panel"], ["goto", "Go to"], ["flows", "Flows"], ["app", "Settings"]];
  S.ctl = null; // { tab, sel, opt, q }
  const open = () => { S.ctl = { tab: TABS.some(([k]) => k === store.get("ctlTab")) ? store.get("ctlTab") : "panel", sel: 0, opt: null, q: "" }; S.modal = null; draw(); setTimeout(() => document.querySelector(".ctl [data-ctl-q]")?.focus(), 0); };
  const close = () => { S.ctl = null; draw(); };
  const changed = () => SHOWN().filter((x) => x.get() !== x.def && x.id !== "visit").length;

  const tile = (on, ic, name, val, act, data = "") => `<button class="ctl-tile ${on ? "on" : ""}" data-act="${act}" ${data}><span class="ctl-ic">${icon(ic, 15)}</span><span><b>${name}</b><span>${val}</span></span></button>`;
  /* Control panel, as Emergent's: quick tiles, rows that open their setting, the brand, Go to, and below them
     the settings that matter on the page you're on. */
  const HERE = { launches: ["ovview", "ovside", "wklook", "mbpage"], mine: ["team"], budget: ["mbpage", "mblook"], playbook: ["pblook"], new: ["nlflow", "n3fit", "what-layout"], launch: ["lplook", "lpcal", "tplook", "tllook", "moe", "resmeas"], results: ["reslook"], settings: ["slack", "auth", "signlook"], how: [] };
  const PLACE = { launches: "Overview", mine: "Tasks", budget: "Message budget", playbook: "The playbook", new: "New launch", launch: "This launch", results: "Results", settings: "Settings", how: "How it works" };
  const row = (x) => { const v = (x.opts.find(([k]) => k === x.get()) || [, ""])[1]; return `<button class="ctl-prow" data-act="ctlTab" data-t="app" data-sel="${x.id}"><span class="grow"><b>${x.name}</b><span>${esc(v)}</span></span>${icon("chevR", 14)}</button>`; };
  function panel() {
    const dark = themeNow() === "dark";
    const r = parseRoute();
    const view = sById.view, vv = (view.opts.find(([k]) => k === view.get()) || [, ""])[1];
    const here = (HERE[r.name] || HERE.launches).map((id) => sById[id]).filter((x) => x && (!x.when || x.when()));
    return `<div class="ctl-grid">
      <div class="ctl-mod">
        <div class="ctl-tiles">
          ${tile(dark, dark ? "moon" : "sun", "Dark mode", dark ? "On" : "Off", "ctlSet", `data-s="theme" data-v="${dark ? "light" : "dark"}"`)}
          ${tile(view.get() !== "admin", "user", "View", vv, "ctlTab", `data-t="app" data-sel="view"`)}
          ${tile(!EMPTY, "grid", "Data", EMPTY ? "Empty" : "Sample", "ctlSet", `data-s="data" data-v="${EMPTY ? "sample" : "empty"}"`)}
        </div>
        ${["team", "auth"].filter((id) => sById[id]).map((id) => row(sById[id])).join("")}
        <div class="ctl-brand"><b>Brand <span>${BRANDS.find(([k]) => k === brandNow())[1]}</span></b><div>${BRANDS.map(([k, n, c]) => `<button class="ctl-sw ${brandNow() === k ? "on" : ""}" data-act="ctlSet" data-s="brand" data-v="${k}" aria-pressed="${brandNow() === k}"><span class="ctl-sw-pg"><i></i><i></i><em style="background:${c}"></em></span>${n}</button>`).join("")}</div></div>
      </div>
      <div class="ctl-mod"><div class="ctl-mh"><b>Go to</b><button class="ctl-link" data-act="ctlTab" data-t="goto">Every launch</button></div>
        ${pages().slice(0, 7).map(([h, t, sub, ic]) => { const on = location.hash === h || (h === "#/launches" && r.name === "launches") || (h.startsWith("#/settings") && r.name === "settings"); return `<button class="ctl-row ${on ? "here" : ""}" data-act="ctlGo" data-h="${h}"><span class="ctl-ic">${icon(ic, 14)}</span><span class="grow"><b>${t}</b><span>${on ? "You are here" : sub}</span></span>${icon("chevR", 14)}</button>`; }).join("")}
      </div>
      <div class="ctl-mod ctl-here"><div class="ctl-mh"><b>${PLACE[r.name] || "Overview"}</b><button class="ctl-link" data-act="ctlTab" data-t="app">Every setting</button></div>
        <div class="ctl-hrows">${here.map(row).join("")}<button class="ctl-prow" data-act="ctlTab" data-t="flows"><span class="grow"><b>Flows</b><span>${FLOWS.filter((f) => !f.when || f.when()).length} flows, every screen in order</span></span>${icon("chevR", 14)}</button></div>
      </div>
    </div>`;
  }
  function gotoTab() {
    const ls = LAUNCHES.filter((l) => !l.example);
    const q = (S.ctl.q || "").trim().toLowerCase();
    const find = `<label class="ctl-find">${icon("search", 15)}<input data-ctl-q value="${esc(S.ctl.q)}" placeholder="Search pages, launches, flows and settings" aria-label="Search everything"></label>`;
    if (q) return find + searchAll(q);
    return `${find}<div class="ctl-cols2"><div class="ctl-mod"><div class="ctl-mh"><b>Pages</b></div>${pages().map(([h, t, sub, ic]) => `<button class="ctl-row" data-act="ctlGo" data-h="${h}"><span class="ctl-ic">${icon(ic, 14)}</span><span class="grow"><b>${t}</b><span>${sub}</span></span></button>`).join("")}</div>
      <div class="ctl-mod"><div class="ctl-mh"><b>Launches</b><span class="ctl-faint">${ls.length}</span></div>${ls.length ? ls.map((l) => `<button class="ctl-row" data-act="ctlGo" data-h="#/l/${l.id}"><span class="ctl-ic emo">${l.icon}</span><span class="grow"><b>${esc(l.name)}</b><span>${launchDate(l) ? fmtDay(launchDate(l)) : "No date yet"}</span></span></button>`).join("") : `<p class="ctl-faint ctl-pad">No launches in empty data. <button class="ctl-link" data-act="ctlSet" data-s="data" data-v="sample">Switch to sample</button></p>`}</div></div>`;
  }
  function flowsTab() {
    const q = (S.ctl.q || "").toLowerCase();
    const fs = FLOWS.filter((f) => !f.when || f.when()).map((f, n) => ({ ...f, n: n + 1, steps: !q || f.name.toLowerCase().includes(q) ? f.steps : f.steps.filter(([, l, , w]) => l.toLowerCase().includes(q) || (w || "").toLowerCase().includes(q)) })).filter((f) => f.steps.length);
    return `<label class="ctl-find">${icon("search", 15)}<input data-ctl-q value="${esc(S.ctl.q)}" placeholder="Find a flow or a screen" aria-label="Find a flow"></label>
      <div class="ctl-flowlist">${fs.map((f) => `<div class="ctl-mod ctl-flow"><div class="ctl-mh"><span class="ctl-n">${f.n}</span><b>${esc(f.name)}</b><span class="ctl-faint">${esc(f.sub)}</span></div>
        <div class="ctl-steps">${f.steps.map(([id, label, , where], i) => `<button class="ctl-step" data-act="ctlRun" data-id="${id}" title="?state=${id}"><span class="ctl-sn">${i + 1}</span><span class="ctl-st"><span>${esc(label)}</span>${where ? `<i>${esc(where)}</i>` : ""}</span></button>`).join("")}</div></div>`).join("") || `<p class="ctl-faint ctl-pad">Nothing matches.</p>`}</div>`;
  }
  const OPEN = { ovside: "#/launches", wklook: "#/launches", mbpage: "#/launches", lpcal: "#/l/sma/plan", tplook: "#/l/sma/plan/announcement", team: "#/mine", view: "#/playbook", data: "#/launches", nlflow: "#/new", "what-layout": "#/new", n3fit: "#/new", pblook: "#/playbook", mblook: "#/budget", lplook: "#/l/sma", tllook: "#/l/sma/plan", linear: "#/l/sma/plan", moe: "#/l/connectors/results", slack: "#/settings/slack", auth: "#/launches", signlook: "#/launches" };
  function appTab() {
    const sel = SHOWN()[S.ctl.sel] || SHOWN()[0];
    let lastG = "";
    const list = SHOWN().map((x, i) => { const g = x.g !== lastG ? `<div class="ctl-g">${x.g}</div>` : ""; lastG = x.g; const v = x.opts.find(([k]) => k === x.get()); return `${g}<button class="ctl-set ${i === S.ctl.sel ? "on" : ""}" data-act="ctlSel" data-i="${i}"><span class="grow">${x.name}${(WHO[x.id] || "aev") !== "aev" ? whoTags(x.id) : ""}</span><span class="ctl-faint ellipsis">${v ? esc(v[1]) : ""}</span>${x.get() !== x.def && x.id !== "visit" ? `<i class="ctl-dot" title="Changed from the default"></i>` : ""}</button>`; }).join("");
    const cur = sel.get(), hi = S.ctl.opt == null ? -1 : S.ctl.opt;
    return `<div class="ctl-split"><div class="ctl-list" data-scroll="ctl-list">${list}</div>
      <div class="ctl-detail"><div class="ctl-mh"><h3>${sel.name}</h3>${cur !== sel.def && sel.id !== "visit" ? `<button class="ctl-link" data-act="ctlSet" data-s="${sel.id}" data-v="${esc(sel.def)}">Reset</button>` : ""}</div>
        <p>${sel.desc}</p><p class="ctl-faint">${sel.where}</p><p class="ctl-whos">For ${whoTags(sel.id)}</p>
        <div class="ctl-opts ${sel.opts.length > 4 ? "wrap" : ""}" role="radiogroup" aria-label="${sel.name}">${sel.opts.map(([k, label], i) => `<button class="ctl-opt ${i === hi ? "hi" : ""}" role="radio" aria-checked="${k === cur}" data-act="ctlSet" data-s="${sel.id}" data-v="${esc(k)}">${esc(label)}${k === cur ? `<i class="ctl-in"></i>` : ""}</button>`).join("")}</div>
        <div class="ctl-dfoot">${OPEN[sel.id] ? `<button class="ctl-btn" data-act="ctlGo" data-h="${OPEN[sel.id]}">Open where it shows ${icon("arrowR", 14)}</button>` : ""}<span class="ctl-faint">Link: ?state=${sel.id}-${esc(cur)}</span></div>
      </div></div>`;
  }
  function searchAll(q) {
    const hit = (s) => s.toLowerCase().includes(q);
    const rows = [
      ...FLOWS.flatMap((f) => f.steps.filter(([, l, , w]) => hit(l) || hit(f.name) || hit(w || "")).map(([id, l, , w]) => ({ t: l, sub: `${f.name}${w ? ` · ${w}` : ""}`, act: `data-act="ctlRun" data-id="${id}"`, ic: "bolt" }))),
      ...SHOWN().filter((x) => hit(x.name) || hit(x.g)).map((x) => ({ t: x.name, sub: `Setting · ${x.g} · ${(x.opts.find(([k]) => k === x.get()) || [, ""])[1]}`, act: `data-act="ctlTab" data-t="app" data-sel="${x.id}"`, ic: "grid" })),
      ...pages().filter(([, t]) => hit(t)).map(([h, t]) => ({ t, sub: "Page", act: `data-act="ctlGo" data-h="${h}"`, ic: "list" })),
      ...LAUNCHES.filter((l) => !l.example && hit(l.name)).map((l) => ({ t: l.name, sub: "Launch", act: `data-act="ctlGo" data-h="#/l/${l.id}"`, emo: l.icon })),
    ].slice(0, 40);
    return `<div class="ctl-results">${rows.map((x) => `<button class="ctl-row" ${x.act}><span class="ctl-ic ${x.emo ? "emo" : ""}">${x.emo || icon(x.ic, 14)}</span><span class="grow"><b>${esc(x.t)}</b><span>${esc(x.sub)}</span></span></button>`).join("") || `<p class="ctl-faint ctl-pad">Nothing matches.</p>`}</div>`;
  }
  const FOOT = { panel: "", goto: `<span>Find</span><kbd>type</kbd>`, flows: `<span>Find</span><kbd>type</kbd>`, app: `<span>Setting</span><kbd>↑</kbd><kbd>↓</kbd><span>Option</span><kbd>←</kbd><kbd>→</kbd><span>Use</span><kbd>↵</kbd>` };
  function sheet() {
    const t = S.ctl.tab, n = changed();
    const body = t === "goto" ? gotoTab() : t === "flows" ? flowsTab() : t === "app" ? appTab() : panel();
    return `<div class="ctl" role="dialog" aria-label="Prototype controls" data-ctl>
      <div class="ctl-tabs" role="tablist">${TABS.map(([k, name]) => `<button role="tab" aria-selected="${t === k}" data-act="ctlTab" data-t="${k}">${name}${k === "app" && n ? `<i class="ctl-dot"></i>` : ""}</button>`).join("")}</div>
      <div class="ctl-card ctl-t-${t}">${body}
        <div class="ctl-foot"><span>Close</span><kbd>esc</kbd>${FOOT[t]}<span>Next tab</span><kbd>⇥</kbd><span class="grow"></span>${n ? `<button class="ctl-link" data-act="ctlReset">Reset all</button>` : ""}</div>
      </div></div>`;
  }
  function draw() {
    let host = document.getElementById("ctl-host");
    if (!host) { host = document.createElement("div"); host.id = "ctl-host"; document.body.appendChild(host); }
    const keepQ = document.activeElement && document.activeElement.hasAttribute && document.activeElement.hasAttribute("data-ctl-q");
    const caret = keepQ ? document.activeElement.selectionStart : null;
    const scroll = host.querySelector(".ctl-list")?.scrollTop;
    // Nothing on screen points at the controls: ⌘K (Ctrl+K) is the way in.
    host.innerHTML = S.ctl ? sheet() : "";
    if (scroll != null) { const l = host.querySelector(".ctl-list"); if (l) l.scrollTop = scroll; }
    if (keepQ) { const i = host.querySelector("[data-ctl-q]"); if (i) { i.focus(); try { i.setSelectionRange(caret, caret); } catch {} } }
  }
  AFTER.push(draw);

  ACT.ctlOpen = () => { open(); return false; };
  ACT.ctlTab = (el) => { S.ctl.tab = el.dataset.t; S.ctl.q = ""; S.ctl.opt = null; store.set("ctlTab", S.ctl.tab); if (el.dataset.sel) S.ctl.sel = Math.max(0, SHOWN().findIndex((x) => x.id === el.dataset.sel)); setTimeout(() => document.querySelector(".ctl [data-ctl-q]")?.focus(), 0); };
  ACT.ctlSel = (el) => { S.ctl.sel = +el.dataset.i; S.ctl.opt = null; };
  ACT.ctlSet = (el) => { const x = sById[el.dataset.s]; if (!x) return; const open = SHOWN()[S.ctl.sel]; x.set(el.dataset.v); S.ctl.opt = null; S.ctl.sel = Math.max(0, SHOWN().indexOf(open)); };
  ACT.ctlRun = (el) => { const id = el.dataset.id; S.ctl = null; draw(); V1.protoRun(id); };
  ACT.ctlGo = (el) => { S.ctl = null; draw(); go(el.dataset.h); return false; };
  ACT.ctlReset = () => { for (const x of SETTINGS) if (x.id !== "visit" && x.id !== "data" && x.get() !== x.def) x.set(x.def); if (sById.data.get() !== sById.data.def) sById.data.set(sById.data.def); };
  IN.ctlQ = () => {};
  document.addEventListener("input", (e) => { if (e.target.hasAttribute && e.target.hasAttribute("data-ctl-q") && S.ctl) { S.ctl.q = e.target.value; draw(); } });

  // ⌘K opens and closes the sheet before any screen's own shortcut; Esc closes; ⇥ moves between tabs.
  window.addEventListener("keydown", (e) => {
    if (!isV1()) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); e.stopImmediatePropagation(); S.ctl ? close() : open(); return; }
    if (!S.ctl) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); if (S.ctl.q) { S.ctl.q = ""; draw(); } else close(); return; }
    if (e.key === "Tab") { e.preventDefault(); const i = TABS.findIndex(([k]) => k === S.ctl.tab); S.ctl.tab = TABS[(i + (e.shiftKey ? -1 : 1) + TABS.length) % TABS.length][0]; S.ctl.q = ""; S.ctl.opt = null; store.set("ctlTab", S.ctl.tab); draw(); setTimeout(() => document.querySelector(".ctl [data-ctl-q]")?.focus(), 0); return; }
    if (S.ctl.tab === "app") {
      const sel = SHOWN()[S.ctl.sel] || SHOWN()[0], cur = sel.opts.findIndex(([k]) => k === sel.get());
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); S.ctl.sel = (S.ctl.sel + (e.key === "ArrowDown" ? 1 : -1) + SHOWN().length) % SHOWN().length; S.ctl.opt = null; draw(); }
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); const base = S.ctl.opt == null ? cur : S.ctl.opt; S.ctl.opt = (base + (e.key === "ArrowRight" ? 1 : -1) + sel.opts.length) % sel.opts.length; draw(); }
      if (e.key === "Enter" && S.ctl.opt != null) { e.preventDefault(); sel.set(sel.opts[S.ctl.opt][0]); S.ctl.opt = null; S.ctl.sel = Math.max(0, SHOWN().indexOf(sel)); render(); }
    }
    if ((S.ctl.tab === "flows" || S.ctl.tab === "goto") && e.key === "Enter") { const b = document.querySelector(".ctl .ctl-step, .ctl .ctl-results .ctl-row"); if (b) { e.preventDefault(); b.click(); } }
  }, true);
  // A press outside the sheet closes it; the press still does its job on the page.
  document.addEventListener("mousedown", (e) => { if (S.ctl && !e.target.closest("[data-ctl]")) close(); }, true);

  /* ?state=<id>: a flow's screen, or a setting as <setting>-<option>, opens once after the first draw. */
  const want = (location.search.match(/[?&]state=([a-z0-9-]+)/i) || [])[1];
  let done = false;
  AFTER.push(() => {
    if (done || !isV1()) return; done = true;
    if (want) {
      const s = SETTINGS.find((x) => want.startsWith(x.id + "-") && x.opts.some(([k]) => want === `${x.id}-${String(k).toLowerCase().replace(/[^a-z0-9]+/g, "-")}`));
      if (s && s.id !== "data") { const o = s.opts.find(([k]) => want === `${s.id}-${String(k).toLowerCase().replace(/[^a-z0-9]+/g, "-")}`); setTimeout(() => { s.set(o[0]); render(); }, 0); return; }
      if (STEPS_BY_ID[want]) { setTimeout(() => { V1.protoRun(want); render(); }, 0); return; }
    }
    // A new team's first visit to an empty Spotlight: the onboarding, once.
    if (EMPTY && !store.get("onboarded")) setTimeout(() => { onb(0); render(); }, 0);
  });

  /* The onboarding: a welcome, then three short steps: what it is · how Spotlight works · your name and team (27 Nov:
     About you comes last; no Skip; the welcome has no progress, its button in the middle).
     (26 Nov: a welcome comes first; What you mostly do, Your access and You're set were removed; everyone joins
     as an Editor for now, so access isn't shown; a team can be one that isn't listed.) */
  const STEPS = ["Welcome", "What it is", "How it works", "About you"];
  const finish = () => { store.set("onboarded", true); S.modal = null; };
  /* How Spotlight works (step 2) is parked (10 Dec): Next and Back skip it and the dots leave it out.
     ⌘K › Look › Onboarding: How it works brings it back. */
  S.onbHow = store.get("onbHow") === "shown" ? "shown" : "hidden";
  const howOff = () => S.onbHow !== "shown";
  const shownSteps = () => [1, 2, 3].filter((n) => n !== 2 || !howOff());
  /* About you: what Spotlight needs to know before it can put your work first. Name, team and what you do here are
     required; access is not asked, it is given by the playbook admins, so it is only shown. */
  const DOES = [["plan", "Plan launches", "Start launches and pick their day"], ["make", "Make touchpoints", "Write, design or build what people see"], ["review", "Review and approve", "Sign off plans, words and events"], ["follow", "Keep an eye", "Follow what's coming and when"]];
  V1.DOES = DOES;
  S.me = store.get("me") && typeof store.get("me") === "object" ? store.get("me") : { name: "", does: "" };
  const saveMe = () => store.set("me", S.me);
  const aboutMissing = () => [!S.me.name.trim() && "your name", (!store.get("role") || !String(S.role || "").trim() || S.role === "All teams") && "your team"].filter(Boolean);
  ACT.v1OnbNext = () => {
    if (S.onb.step === 3) { const miss = aboutMissing(); if (miss.length) { S.onb.tried = true; return; } }
    if (S.onb.step >= STEPS.length - 1) return finish(); S.onb.step++;
    if (S.onb.step === 2 && howOff()) S.onb.step = 3;
  };
  IN.v1OnbName = (el) => { S.me.name = el.value.slice(0, 40); saveMe(); return true; };
  ACT.v1OnbDoes = (el) => { S.me.does = el.dataset.v; saveMe(); };
  ACT.v1OnbBack = () => { S.onb.step = Math.max(0, S.onb.step - 1); if (S.onb.step === 2 && howOff()) S.onb.step = 1; };
  ACT.v1OnbSkip = () => finish();
  ACT.v1OnbMine = () => { finish(); location.hash = "#/mine"; };
  ACT.v1OnbTeam = (el) => { S.onbOther = false; S.role = el.dataset.t; store.set("role", S.role); };
  // A team that isn't listed: pick Other, then type its name.
  ACT.v1OnbOther = () => { S.onbOther = true; if (ROLES.includes(S.role)) { S.role = ""; store.set("role", ""); } setTimeout(() => document.querySelector(".onb-otheri")?.focus(), 0); };
  S.onbTeamLook = store.get("onbTeamLook") === "cards" ? "cards" : "dropdown";
  ACT.v1OnbMenu = () => { S.onbMenu = !S.onbMenu; };
  ACT.v1OnbPick = (el) => { S.onbMenu = false; if (el.dataset.v === "__other") ACT.v1OnbOther(); else ACT.v1OnbTeam({ dataset: { t: el.dataset.v } }); };
  addEventListener("pointerdown", (e) => { if (S.onbMenu && !e.target.closest(".onb-pick")) { S.onbMenu = false; render(); } });
  addEventListener("keydown", (e) => { if (S.onbMenu && e.key === "Escape") { S.onbMenu = false; render(); } });
  IN.v1OnbTeamSel = (el) => { if (el.value === "__other") ACT.v1OnbOther(); else ACT.v1OnbTeam({ dataset: { t: el.value } }); return true; };
  IN.v1OnbOther = (el) => { S.role = el.value.slice(0, 40); store.set("role", S.role.trim()); return true; };
  ACT.v1OnbNew = () => { finish(); location.hash = "#/new"; };
  ACT.v1OnbSample = () => { finish(); dataTo(false); };
  ACT.v1OnbLook = () => { finish(); location.hash = "#/launches"; };

  const ROLES = ["ToF pod", "Feature's pod", "Marketing", "Support", "Design", "Business and product"];
  // About you leaves out the two pods (27 Nov); they're still teams elsewhere, and Other covers anyone not listed.
  const ONB_HIDE = ["ToF pod", "Feature's pod"];
  const ROLE_SAY = { "ToF pod": "Home cards, emails, SMS", "Feature's pod": "In-product tips and tours", Marketing: "Pages, posts, PR", Support: "Help articles and briefs", Design: "Art and screenshots", "Business and product": "Offers and pricing" };
  const step = (s) => {
    // A welcome to the tool first (no name yet): one launch, and the touchpoints it hands to each team.
    if (s === 0) {
      const chip = (cls, ic, t, team) => `<span class="onb-vc ${cls}"><span class="onb-vi">${icon(ic, 12)}</span><span><b>${t}</b><i>${team}</i></span></span>`;
      // The modal's base layout (Figma 🚀 Modals 2716:41020): a 16:9 picture area across the top with the visual in
      // its middle, then a sheet with the title, a two-line line and one button, all centred. No close button.
      // Behind the visual, a quiet moving background (⌘K › Look › Welcome background): rings, dots or a calendar.
      const bg = WEL_BG.some(([k]) => k === S.welBg) ? S.welBg : "calendar";
      const bgHtml = bg === "rings" ? `<span class="onb-bg rings" aria-hidden="true">${[0, 1, 2, 3].map((i) => `<i style="--i:${i}"></i>`).join("")}</span>`
        : bg === "dots" ? `<span class="onb-bg dots" aria-hidden="true"></span>`
        : bg === "calendar" ? `<span class="onb-bg cal" aria-hidden="true">${[...Array(42)].map((_, i) => `<i class="${[9, 17, 24, 31].includes(i) ? "on" : ""}" style="--d:${[9, 17, 24, 31].indexOf(i)}"></i>`).join("")}</span>` : "";
      return `<div class="onb-wel"><div class="onb-art">${bgHtml}<div class="onb-vis" aria-hidden="true">
          <svg class="onb-vl" viewBox="0 0 560 208" fill="none"><path d="M280 104 C210 104 200 40 144 40"/><path d="M280 104 C350 104 360 40 416 40"/><path d="M280 104 C210 104 200 168 144 168"/><path d="M280 104 C350 104 360 168 416 168"/></svg>
          ${chip("tl", "inbox", "Teaser email", "ToF pod")}${chip("tr", "home", "Announcement Modal", "Feature's pod")}${chip("bl", "help", "Help article", "Support")}${chip("br", "globe", "Social post", "Marketing")}
          <span class="onb-vk"><span class="onb-vkh"><span class="onb-vki">${icon("bolt", 14)}</span><span><b>Team workspaces</b><i>Big launch · Thu 19 Nov</i></span></span><span class="onb-vkb"><i style="width:64%"></i></span><span class="onb-vkf"><i>12 of 19 ready</i><i>On track</i></span></span>
        </div></div>
        <div class="onb-sheet"><h2>Welcome to Spotlight</h2>
        <p class="muted">Where Emergent plans every launch together,<br class="onb-br"> so each team knows its part.</p></div></div>`;
    }
    if (s === 1) return `<div class="onb-hero"><span class="onb-mark">${icon("bolt", 20)}</span>
        <h2>Every launch, planned in one place</h2>
        <p class="muted">What goes out, on which day, and which team makes it.</p></div>
      <div class="onb-ks">${kcard(skCal(), "One calendar", "Every launch on its day")}${kcard(skList(), "A plan from the playbook", "Its size picks the touchpoints")}${kcard(skTeams(), "Teams get their part", "Each part has an owner and a status")}</div>`;
    if (s === 3) {
      if (!S.me.name && V1.sync && V1.sync.me && V1.sync.me.name) S.me.name = V1.sync.me.name; // the signed-in name, when there is one, as a start
      const miss = S.onb.tried ? aboutMissing() : [];
      const bad = (k) => (miss.includes(k) ? "bad" : "");
      const other = !!S.onbOther || (!!store.get("role") && !!S.role && S.role !== "All teams" && !ROLES.includes(S.role));
      return `<div class="onb-hero"><h2>About you</h2><p class="muted">So your team's work comes first. You can change it later.</p></div>
      <div class="onb-form">
        <label class="onb-f ${bad("your name")}"><span class="onb-l">Your name</span>
          <span class="nl-namef ev-in"><input class="nl-namei" data-in="v1OnbName" maxlength="40" value="${esc(S.me.name)}" placeholder="e.g. Priya Shah" autocomplete="name" aria-label="Your name"></span></label>
        <div class="onb-f ${bad("your team")}"><span class="onb-l">Your team</span>
          ${S.onbTeamLook === "cards" ? `<div class="onb-teams">${ROLES.filter((r) => !ONB_HIDE.includes(r)).map((r) => `<button class="onb-team" data-act="v1OnbTeam" data-t="${esc(r)}" aria-pressed="${!other && !!store.get("role") && S.role === r}"><b>${esc(r)}</b><span class="faint">${ROLE_SAY[r]}</span></button>`).join("")}<button class="onb-team" data-act="v1OnbOther" aria-pressed="${other}"><b>Other</b><span class="faint">A team that isn't listed</span></button></div>`
          // A dropdown (10 Dec): the same teams and Other, in one field. ⌘K › Look › Onboarding: Your team brings back the cards.
          : (() => {
            // 10 Dec: a picker, not a plain select: each team with its icon and what it makes; the menu opens under the field.
            const TIC = { Marketing: "globe", Support: "help", Design: "image", "Business and product": "chart", __other: "plus" };
            const list = [...ROLES.filter((r) => !ONB_HIDE.includes(r)).map((r) => [r, r, ROLE_SAY[r]]), ["__other", "Other", "A team that isn't listed"]];
            const cur = other ? "__other" : (store.get("role") && ROLES.includes(S.role) ? S.role : "");
            const sel = list.find(([v]) => v === cur);
            const face = (v, t, d) => `<span class="onb-pi">${icon(TIC[v] || "user", 16)}</span><span class="onb-pt"><b>${esc(t)}</b><i>${esc(d)}</i></span>`;
            return `<div class="onb-pick ${S.onbMenu ? "open" : ""}"><button class="onb-pb ${sel ? "" : "empty"}" data-act="v1OnbMenu" aria-haspopup="listbox" aria-expanded="${!!S.onbMenu}">${sel ? face(...sel) : `<span class="onb-pt"><b>Pick your team</b><i>So your team's work comes first</i></span>`}<span class="onb-pc">${icon("chevD", 14)}</span></button>
              ${S.onbMenu ? `<div class="onb-pm" role="listbox" aria-label="Your team">${list.map(([v, t, d]) => `<button class="onb-po" role="option" aria-selected="${v === cur}" data-act="v1OnbPick" data-v="${esc(v)}">${face(v, t, d)}${v === cur ? `<span class="onb-pk">${icon("check", 14)}</span>` : ""}</button>`).join("")}</div>` : ""}</div>`;
          })()}
          ${other ? `<span class="nl-namef ev-in onb-other"><input class="nl-namei onb-otheri" data-in="v1OnbOther" maxlength="40" value="${esc(ROLES.includes(S.role) ? "" : S.role || "")}" placeholder="Your team's name, e.g. Growth" aria-label="Your team's name"></span>` : ""}</div>
      </div>`;
    }
    // How a launch works: three skeleton drawings, the words under them.
    const caps = V1.caps ? V1.caps() : null, perDay = caps && caps.home ? caps.home.day : 1, perWeek = caps && caps.home ? caps.home.week : 4;
    return `<div class="onb-hero"><span class="onb-mark">${icon("sparkle", 20)}</span><h2>How Spotlight works</h2><p class="muted">From a launch's size to its plan, without anyone hearing too much.</p></div>
      <div class="onb-ks">${kcard(skSizes(), "Pick a size", "Big, Feature or Improvement")}${kcard(skLine(), "Touchpoints get days", "Counted back from launch")}${kcard(skWeek(perWeek), "No one hears too much", `${perDay} a day, ${perWeek} a week`)}</div>`;
  };
  /* The cards both screens share: one size, a skeleton drawing inside, the words outside. Drawn in grey bars, so
     they read as pictures of the idea, not as content to read. */
  const kcard = (vis, t, d) => `<div class="onb-k"><div class="onb-kv" aria-hidden="true">${vis}</div><b>${t}</b><span class="faint">${d}</span></div>`;
  const bar = (w, cls = "") => `<i class="sk-b ${cls}" style="width:${w}%"></i>`;
  // A month, so it reads as a calendar and not a keyboard: the month and weekdays on top, five weeks starting mid-week,
  // launch day lit, and the plan's touchpoints in the days before it.
  const skCal = () => `<div class="sk-mo"><span class="sk-mh"><i></i><i></i></span><span class="sk-wd">${"<i></i>".repeat(7)}</span><div class="sk-cal">${[...Array(35)].map((_, i) => `<span class="${i < 2 || i > 31 ? "off" : i === 19 ? "on" : [9, 12, 15, 17, 22].includes(i) ? "on2" : ""}"></span>`).join("")}</div></div>`;
  const skList = () => `<div class="sk-rows">${[80, 64, 72].map((w, i) => `<span class="sk-r"><i class="sk-sq ${i < 2 ? "on" : ""}"></i>${bar(w)}</span>`).join("")}</div>`;
  const skTeams = () => `<div class="sk-rows">${[[70, 32], [56, 40], [64, 28]].map(([w, t]) => `<span class="sk-r"><i class="sk-av"></i>${bar(w)}<i class="sk-tag" style="width:${t}px"></i></span>`).join("")}</div>`;
  const skSizes = () => `<div class="sk-rows">${[76, 60, 68].map((w, i) => `<span class="sk-r sk-pill ${i === 0 ? "on" : ""}">${bar(w, i === 0 ? "inv" : "")}<i class="sk-n ${i === 0 ? "inv" : ""}"></i></span>`).join("")}</div>`;
  const skLine = () => `<div class="sk-tl">${[66, 52, 74].map((w, i) => `<span class="sk-r"><i class="sk-dot ${i === 2 ? "on" : ""}"></i>${bar(w)}</span>`).join("")}</div>`;
  const skWeek = (n) => { const on = [0, 2, 4, 6, 1, 3, 5].slice(0, Math.min(7, n)); return `<div class="sk-wk">${[...Array(7)].map((_, i) => `<i class="${on.includes(i) ? "on" : ""}"></i>`).join("")}</div>`; };
  MODALS.v1Onb = () => {
    const s = S.onb.step, last = s === STEPS.length - 1;
    // The welcome takes focus on itself, not its button, so Get started shows no focus ring until someone tabs to it (11 Dec).
    return `<div class="modal onb ${s === 0 ? "w0" : ""}" ${s === 0 ? 'data-focus="self"' : ""} role="dialog" aria-modal="true" aria-label="Welcome to Spotlight">
      <div class="onb-body" data-step="${s}">${step(s)}</div>
      ${s === 0
        // The welcome: its one button, in the middle; no progress yet.
        ? `<div class="onb-foot onb-foot0"><button class="btn primary" data-act="v1OnbNext">Get started</button></div>`
        // The three steps after it: where you are, bottom left; Back and Next together on the right.
        : `<div class="onb-foot"><span class="onb-dots" aria-label="Step ${Math.max(1, shownSteps().indexOf(s) + 1)} of ${shownSteps().length}">${shownSteps().map((n) => `<i class="${n === s ? "on" : n < s ? "done" : ""}"></i>`).join("")}</span>${s === 3 && S.onb.tried && aboutMissing().length ? `<span class="onb-miss" role="alert">Still to fill: ${aboutMissing().join(", ")}</span>` : `<span class="grow"></span>`}<span class="onb-nav"><button class="btn" data-act="v1OnbBack">Back</button><button class="btn primary" data-act="v1OnbNext" autofocus>${last ? "Start planning" : "Next"}</button></span></div>`}
    </div>`;
  };
})();
