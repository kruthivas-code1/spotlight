/* ⌘K: the prototype's controls, and the onboarding.
   The controls are presenter furniture, laid out like Emergent-DC's ⌘K sheet: tabs float over one card
   (Control panel · Go to · Flows · Spotlight · Browse). Flows lays out every flow's checkpoints so any screen
   is one click; Spotlight lists the settings that decide what the app shows (empty or sample, first visit,
   your team, connectors, theme) with each one's options beside it. The page isn't dimmed, so you watch it
   change. Every flow and setting also opens from the link with ?state=<id>.
   The onboarding is a product flow: a new team sees it once, on its first visit to an empty Spotlight. */
(() => {
  const reloadWith = (q, hash) => { const base = location.search.replace(/([?&])(empty|sample|state=[^&]*)\b&?/g, "$1").replace(/[?&]$/, ""); const sep = base ? "&" : "?"; location.href = location.pathname + base + (q ? sep + q : "") + (hash || location.hash || "#/launches"); };
  const dataTo = (empty, next) => { try { localStorage.setItem("spotlight:empty", String(empty)); } catch {} reloadWith((empty ? "empty" : "sample") + (next ? `&state=${next}` : ""), "#/launches"); };
  // A flow that needs sample launches switches to them first, then opens on reload.
  const needSample = (id, fn) => () => { if (EMPTY) return dataTo(false, id); fn(); };
  const needEmpty = (id, fn) => () => { if (!EMPTY) return dataTo(true, id); fn(); };
  const newAt = (patch) => { location.hash = "#/new"; Object.assign(S.req, { name: S.req.name || "Team workspaces" }, patch); };
  const onb = (step) => { S.onb = { step }; S.modal = { kind: "v1Onb" }; };

  /* ── Connectors, as a viewer would have them: real (the claude.ai connector), sample (a fake Linear with
     made-up issues, nothing leaves the page) or not connected. Kept per browser. ── */
  const FAKE_ISSUES = [
    { id: "GRO-501", title: "Launch email · Social Media Agent", status: "Done", statusType: "completed", dueDate: "2026-11-15", url: "" },
    { id: "CON-77", title: "Teaser card", status: "In Review", statusType: "started", dueDate: "2026-11-10", url: "" },
    { id: "CON-81", title: "Announcement", status: "In Progress", statusType: "started", dueDate: "2026-11-17", url: "" },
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
  const PAGES = [["#/launches", "Overview", "The calendar and every launch", "list"], ["#/mine", "My items", "Your team's items across launches", "check"], ["#/budget", "Message budget", "What one user gets a day", "inbox"], ["#/playbook", "The playbook", "The rules every plan is made from", "grid"], ["#/results", "Results", "How each launch did", "chart"], ["#/how", "How it works", "Spotlight on one page", "help"], ["#/settings/profile", "Settings", "Profile, people, connections", "gear"], ["#/new", "New launch", "Start a launch", "plus"]];
  const FLOWS = [
    { id: "f-onb", name: "Onboarding", sub: "A new team's first visit", steps: [["onboarding", "Welcome", () => onb(0)], ["onb-team", "About you", () => onb(1)], ["onb-how", "How it works", () => onb(2)], ["onb-start", "Start", () => onb(3)]] },
    { id: "f-new", name: "New launch", sub: "From a name to a plan", steps: [["new-what", "What", () => newAt({ step: 0 })], ["new-when", "When · no day", () => newAt({ step: 1, picked: false, nodate: false, picks: null })], ["new-when-day", "When · day picked", () => newAt({ step: 1, picked: true, nodate: false, picks: null })], ["new-plan", "Plan", () => newAt({ step: 2, picked: true, picks: null })], ["new-content", "Content", () => newAt({ step: 3, picked: true })]] },
    { id: "f-run", name: "Run a launch", sub: "Social Media Agent · sample data", steps: [["sma", "Overview", needSample("sma", () => (location.hash = "#/l/sma"))], ["sma-plan", "Plan", needSample("sma-plan", () => (location.hash = "#/l/sma/plan"))], ["sma-content", "Content", needSample("sma-content", () => (location.hash = "#/l/sma/content"))], ["sma-preview", "Preview", needSample("sma-preview", () => (location.hash = "#/l/sma/preview"))], ["linear-link", "Link to Linear", needSample("linear-link", () => { location.hash = "#/l/sma/plan"; S.linUi = { id: "sma", q: "", found: null, step: "main" }; S.modal = { kind: "v1Lin" }; })], ["change-day", "Change day", needSample("change-day", () => { location.hash = "#/l/sma"; setTimeout(() => { ACT.planEdit && ACT.planEdit({ dataset: { id: "sma" } }); render(); }, 0); })]] },
    { id: "f-plan", name: "Planning across launches", sub: "Clashes, the budget, the report", steps: [["clash", "Two on one day", needSample("clash", () => (location.hash = "#/launches"))], ["move-busy", "Move onto a busy day", needSample("move-busy", () => { location.hash = "#/launches"; setTimeout(() => V1.moveLaunch("ads", "2026-11-19"), 0); })], ["budget-over", "Budget over the rule", needSample("budget-over", () => (location.hash = "#/budget"))], ["weekly", "Weekly report", () => { S.modal = "report"; }]] },
    { id: "f-pb", name: "The playbook", sub: "One level at a time", steps: [["pb-big", "Big launch", () => { S.pbLevel = "big"; location.hash = "#/playbook"; }], ["pb-feature", "Feature", () => { S.pbLevel = "feature"; location.hash = "#/playbook"; }], ["pb-improvement", "Improvement", () => { S.pbLevel = "improvement"; location.hash = "#/playbook"; }], ["pb-festival", "Festival", () => { S.pbLevel = "festival"; location.hash = "#/playbook"; }]] },
    { id: "f-acct", name: "Account and settings", sub: "From signing in to signing out", steps: [["acct-signin", "Sign in", () => V1.setAuth("out")], ["acct-busy", "Signing in", () => V1.setAuth("busy")], ["acct-denied", "No access", () => V1.setAuth("denied")], ["acct-sent", "Access requested", () => V1.setAuth("sent")], ["acct-menu", "Account menu", () => { V1.setAuth("in"); location.hash = "#/launches"; S.acct = true; }], ["set-profile", "Profile", () => (location.hash = "#/settings/profile")], ["set-notif", "Notifications", () => (location.hash = "#/settings/notifications")], ["set-people", "People and roles", () => (location.hash = "#/settings/people")], ["set-invite", "Invite someone", () => { location.hash = "#/settings/people"; setTimeout(() => { ACT.v1ApInvite(); render(); }, 0); }], ["set-conn", "Connections", () => (location.hash = "#/settings/connections")], ["set-linear", "Linear", () => (location.hash = "#/settings/linear")], ["set-slack", "Slack", () => (location.hash = "#/settings/slack")], ["set-posthog", "PostHog", () => (location.hash = "#/settings/posthog")], ["set-moe", "MoEngage", () => (location.hash = "#/settings/moengage")], ["set-claude", "Claude (MCP)", () => (location.hash = "#/settings/claude")], ["set-general", "General", () => (location.hash = "#/settings/general")]] },
    { id: "f-results", name: "Results and states", sub: "Performance, sync and what real data brings", steps: [["res-all", "Results", () => (location.hash = "#/results")], ["res-launch", "A launch's results", needSample("res-launch", () => (location.hash = "#/l/connectors/results"))], ["res-before", "Results before launch", needSample("res-before", () => (location.hash = "#/l/sma/results"))], ["res-targets", "Edit targets", needSample("res-targets", () => { location.hash = "#/l/connectors/results"; setTimeout(() => { ACT.v1ApTgt({ dataset: { id: "connectors" } }); render(); }, 0); })], ["sync", "Linear sync", needSample("sync", () => { location.hash = "#/l/sma/plan"; setTimeout(() => { ACT.v1ApSyncOpen(); render(); }, 0); })], ["st-offline", "Offline", () => { S.net = "off"; store.set("net", "off"); }], ["st-peer", "Someone else changed it", needSample("st-peer", () => { location.hash = "#/l/sma"; S.peer = "Social Media Agent"; })], ["st-loading", "Loading", () => V1.loading()], ["st-404", "Page not found", () => (location.hash = "#/nothing-here")], ["st-noperm", "No permission (Viewer)", () => { S.pbRole = "member"; S.evRole = "viewer"; store.set("pbRole", "member"); location.hash = "#/new"; }]] },
    { id: "f-empty", name: "Empty states", sub: "What a new team sees · empty data", steps: [["empty-home", "Overview", needEmpty("empty-home", () => (location.hash = "#/launches"))], ["empty-mine", "My items", needEmpty("empty-mine", () => (location.hash = "#/mine"))], ["empty-budget", "Message budget", needEmpty("empty-budget", () => (location.hash = "#/budget"))]] },
  ];
  const ROLES_ALL = ["All teams", "ToF pod", "Feature's pod", "Marketing", "Support", "Design", "Business and product"];
  const SETTINGS = [
    { g: "Who is looking", id: "data", name: "Data", desc: "What's in Spotlight: nothing yet, as a new team sees it, or nine sample launches in different states. Empty is the default.", where: "Everywhere", opts: [["empty", "Empty"], ["sample", "Sample"]], def: "empty", get: () => (EMPTY ? "empty" : "sample"), set: (v) => dataTo(v === "empty") },
    { g: "Who is looking", id: "visit", name: "Visit", desc: "A first visit to an empty Spotlight opens the onboarding, once. Been here means it's done.", where: "On load", opts: [["first", "First visit"], ["back", "Been here"]], def: "first", get: () => (store.get("onboarded") ? "back" : "first"), set: (v) => { if (v === "first") { store.set("onboarded", null); onb(0); } else store.set("onboarded", true); } },
    { g: "Who is looking", id: "team", name: "Team", desc: "Which team is looking: My items and Needs attention put that team's work first.", where: "Overview · My items", opts: ROLES_ALL.map((r) => [r, r]), def: "All teams", get: () => S.role || "All teams", set: (v) => { S.role = v; store.set("role", v); } },
    { g: "Who is looking", id: "view", name: "View", desc: "Three roles. Admin runs the whole tool: edits the playbook and its launch day rules, reviews events, and does everything an editor does. Editor adds and runs launches (New launch, the plan, nudges, sharing updates) and adds events. Viewer only looks: their team's items, launch days and the calendar, with nothing to add or change.", where: "Everywhere", opts: [["admin", "Admin"], ["editor", "Editor"], ["member", "Viewer"]], def: "admin", get: () => (["editor", "member"].includes(S.pbRole) ? S.pbRole : "admin"), set: (v) => { S.pbRole = v; store.set("pbRole", v); S.evRole = v === "member" ? "viewer" : "editor"; store.set("evRole", S.evRole); if (v !== "admin") { S.pbMode = "view"; store.set("pbMode", "view"); } S.modal = null; } },
    { g: "Account", id: "auth", name: "Signed in", desc: "Before the app: signed in, signed out, signing in, no access (not an emergent.sh account), or access requested.", where: "Sign in", opts: [["in", "Signed in"], ["out", "Signed out"], ["busy", "Signing in"], ["denied", "No access"], ["sent", "Access requested"]], def: "in", get: () => S.auth || "in", set: (v) => V1.setAuth(v) },
    { g: "Account", id: "net", name: "Network", desc: "Offline shows the banner that says changes are kept on this device until you're back.", where: "Every page", opts: [["on", "Online"], ["off", "Offline"]], def: "on", get: () => S.net || "on", set: (v) => { S.net = v; store.set("net", v); } },
    { g: "Account", id: "slack", name: "Slack", desc: "Whether Slack is connected, for Settings › Connections and Notifications.", where: "Settings", opts: [["off", "Not connected"], ["on", "Connected"]], def: "off", get: () => (S.set && S.set.slack ? "on" : "off"), set: (v) => { S.set.slack = v === "on"; store.set("slackOn", v === "on"); } },
    { g: "Connectors", id: "linear", name: "Linear", desc: "Real reads the viewer's Linear connector. Sample is a made-up Linear (nothing leaves the page), so linked states show without one. Not connected shows what's missing.", where: "A launch's Plan tab", opts: [["real", "Real"], ["sample", "Sample"], ["off", "Not connected"]], def: "real", get: () => S.conn.linear, set: (v) => { S.conn.linear = v; store.set("connLinear", v); if (V1.lin) { Object.values(V1.lin.watching).forEach((w) => w && w.stop && w.stop()); V1.lin.watching = {}; V1.lin.live = {}; V1.lin.err = {}; } wrapMcp(); } },
    { g: "Connectors", id: "moe", name: "MoEngage", desc: "Results for a launch's campaigns come from MoEngage. Not connected shows the message that asks for it.", where: "A launch's results", opts: [["real", "Real"], ["off", "Not connected"]], def: "real", get: () => S.conn.moe, set: (v) => { S.conn.moe = v; store.set("connMoe", v); wrapMcp(); } },
    { g: "Playbook", id: "pblook", name: "Layout", desc: "Current is the page as it was: size tabs, three-up cards with pictures, an explainer and a rules card. Simple is a size picker, one list in the order people meet them with a ruler of the days, and a panel for the one you pick; admins edit and add touchpoints in that panel.", where: "The playbook", opts: [["current", "Grid and list"], ["simple", "Simple"]], def: "current", get: () => S.pbLook || "current", set: (v) => { S.pbLook = v; store.set("pbLook", v); S.ruleEdit = null; } },
    { g: "Timeline", id: "tllook", name: "Layout", desc: "New is one timeline everywhere a plan shows (New launch › How, a launch's Plan tab and its Overview card): the days top to bottom with their touchpoints, or With other launches, the days left to right with a faded lane for each launch nearby. Previous keeps the two cards and the sideways strip.", where: "New launch › How · a launch's Plan · Overview", opts: [["new", "New"], ["previous", "Previous"]], def: "new", get: () => S.tlLook || "new", set: (v) => { S.tlLook = v; store.set("tlLook", v); } },
    { g: "Look", id: "brand", name: "Brand", desc: "Emergent's brand colours: Blue, the default, or Green. Every colour in the app comes from the brand's tokens, light and dark.", where: "Everywhere", opts: BRANDS.map(([k, n]) => [k, n]), def: "blue", get: brandNow, set: (v) => { store.set("brand", v); applyBrand(); } },
    { g: "Look", id: "theme", name: "Theme", desc: "Light or dark, or follow the system.", where: "Everywhere", opts: [["light", "Light"], ["dark", "Dark"], ["auto", "System"]], def: "auto", get: () => S.theme, set: (v) => { S.theme = v; store.set("theme", v); applyTheme(); } },
    { g: "Look", id: "version", name: "Version", desc: "V1 is the current design; Original is where it started.", where: "Everywhere", opts: [["v1", "V1"], ["original", "Original"]], def: "v1", get: () => S.version, set: (v) => { S.version = v; store.set("version", v); document.documentElement.dataset.version = v; } },
    { g: "New launch", id: "n3bar", name: "Step bar", desc: "The steps as tabs, the default, or as a progress line with green ticks.", where: "New launch", opts: [["tabs", "Tabs"], ["line", "Progress line"]], def: "tabs", get: () => S.n3Bar || "tabs", set: (v) => { S.n3Bar = v; store.set("n3Bar", v); } },
    { g: "This launch", id: "lplook", name: "Layout", desc: "Overview, Plan and Results: the Overview is a leadership summary on one screen, Plan holds every touchpoint once with its preview and words, and Results is as before. Previous is the five tabs: Overview, Plan, Content, Preview and Results.", where: "This launch", opts: [["new", "Overview · Plan · Results"], ["previous", "Previous (five tabs)"]], def: "new", get: () => S.lpLook || "new", set: (v) => { S.lpLook = v; store.set("lpLook", v); } },
    { g: "Message budget", id: "mblook", name: "Layout", desc: "By channel shows what one person on a plan gets in a week, channel by channel, against the playbook's message limits, with what to change. Weeks is the previous page: eight weeks for early birds or everyone else, against one limit.", where: "Message budget", opts: [["channels", "By channel"], ["weeks", "Weeks (previous)"]], def: "channels", get: () => S.mbLook || "channels", set: (v) => { S.mbLook = v; store.set("mbLook", v); } },
    { g: "New launch", id: "n3fit", name: "Layout", desc: "Current stacks each step and scrolls. One screen each fits every step in the window: What asks name, size and who side by side, the words move to Review beside the preview, and the plan's lists scroll inside their cards. Steps on the left asks four steps (the launch, who gets it, launch day, plan and create) with the steps on the left, the questions in the middle, and the launch taking shape on the right.", where: "New launch", opts: [["current", "Current"], ["fit", "One screen each"], ["rail", "Steps on the left"]], def: "current", get: () => S.n3Fit || "current", set: (v) => { S.n3Fit = v; store.set("n3Fit", v); } },
    { g: "New launch", id: "nlflow", name: "Flow", desc: "The new four short steps (name and size, who gets it, launch day, review and create) or the previous flow, to compare.", where: "New launch", opts: [["new", "Four short steps"], ["previous", "Previous"]], def: "new", get: () => S.nlFlow || "new", set: (v) => { S.nlFlow = v; store.set("nlFlow", v); } },
    { g: "New launch", id: "what-layout", name: "What step", desc: "The What step's layout: the new one (who it's for first, a summary beside it) or the previous one, to compare.", where: "New launch · step 1", opts: [["new", "New"], ["current", "Previous"]], def: "new", get: () => S.whatV, set: (v) => { S.whatV = v; } },
  ];
  const sById = Object.fromEntries(SETTINGS.map((x) => [x.id, x]));
  const STEPS_BY_ID = Object.fromEntries(FLOWS.flatMap((f) => f.steps.map(([id, label, run]) => [id, { label, run, flow: f }])));
  V1.protoRun = (id) => { const x = STEPS_BY_ID[id]; if (x) x.run(); };

  /* ── The sheet ── */
  const TABS = [["panel", "Control panel"], ["goto", "Go to"], ["flows", "Flows"], ["app", "Spotlight"], ["browse", "Browse"]];
  S.ctl = null; // { tab, sel, opt, q }
  const open = () => { S.ctl = { tab: store.get("ctlTab") || "panel", sel: 0, opt: null, q: "" }; S.modal = null; draw(); setTimeout(() => document.querySelector(".ctl [data-ctl-q]")?.focus(), 0); };
  const close = () => { S.ctl = null; draw(); };
  const changed = () => SETTINGS.filter((x) => x.get() !== x.def && !(x.id === "visit")).length;

  const tile = (on, ic, name, val, act, data = "") => `<button class="ctl-tile ${on ? "on" : ""}" data-act="${act}" ${data}><span class="ctl-ic">${icon(ic, 15)}</span><span><b>${name}</b><span>${val}</span></span></button>`;
  /* Control panel, as Emergent's: quick tiles, rows that open their setting, the brand, Go to, and below them
     the settings that matter on the page you're on. */
  const HERE = { launches: ["data", "view", "team"], mine: ["team", "view"], budget: ["mblook", "data", "view"], playbook: ["pblook", "view"], new: ["n3fit", "n3bar", "nlflow"], launch: ["lplook", "tllook", "linear", "moe", "view"], results: ["moe", "data"], settings: ["view", "slack", "auth"], how: ["data"] };
  const PLACE = { launches: "Overview", mine: "My items", budget: "Message budget", playbook: "The playbook", new: "New launch", launch: "This launch", results: "Results", settings: "Settings", how: "How it works" };
  const row = (x) => { const v = (x.opts.find(([k]) => k === x.get()) || [, ""])[1]; return `<button class="ctl-prow" data-act="ctlTab" data-t="app" data-sel="${x.id}"><span class="grow"><b>${x.name}</b><span>${esc(v)}</span></span>${icon("chevR", 14)}</button>`; };
  function panel() {
    const dark = themeNow() === "dark";
    const r = parseRoute();
    const view = sById.view, vv = (view.opts.find(([k]) => k === view.get()) || [, ""])[1];
    const here = (HERE[r.name] || HERE.launches).map((id) => sById[id]).filter(Boolean);
    return `<div class="ctl-grid">
      <div class="ctl-mod">
        <div class="ctl-tiles">
          ${tile(dark, dark ? "moon" : "sun", "Dark mode", dark ? "On" : "Off", "ctlSet", `data-s="theme" data-v="${dark ? "light" : "dark"}"`)}
          ${tile(view.get() !== "admin", "user", "View", vv, "ctlTab", `data-t="app" data-sel="view"`)}
          ${tile(!EMPTY, "grid", "Data", EMPTY ? "Empty" : "Sample", "ctlSet", `data-s="data" data-v="${EMPTY ? "sample" : "empty"}"`)}
        </div>
        ${["auth", "net", "linear"].map((id) => row(sById[id])).join("")}
        <div class="ctl-brand"><b>Brand <span>${BRANDS.find(([k]) => k === brandNow())[1]}</span></b><div>${BRANDS.map(([k, n, c]) => `<button class="ctl-sw ${brandNow() === k ? "on" : ""}" data-act="ctlSet" data-s="brand" data-v="${k}" aria-pressed="${brandNow() === k}"><span class="ctl-sw-pg"><i></i><i></i><em style="background:${c}"></em></span>${n}</button>`).join("")}</div></div>
      </div>
      <div class="ctl-mod"><div class="ctl-mh"><b>Go to</b><button class="ctl-link" data-act="ctlTab" data-t="goto">Every launch</button></div>
        ${PAGES.slice(0, 7).map(([h, t, sub, ic]) => { const on = location.hash === h || (h === "#/launches" && r.name === "launches") || (h.startsWith("#/settings") && r.name === "settings"); return `<button class="ctl-row ${on ? "here" : ""}" data-act="ctlGo" data-h="${h}"><span class="ctl-ic">${icon(ic, 14)}</span><span class="grow"><b>${t}</b><span>${on ? "You are here" : sub}</span></span>${icon("chevR", 14)}</button>`; }).join("")}
      </div>
      <div class="ctl-mod ctl-here"><div class="ctl-mh"><b>${PLACE[r.name] || "Overview"}</b><button class="ctl-link" data-act="ctlTab" data-t="app">Every setting</button></div>
        <div class="ctl-hrows">${here.map(row).join("")}<button class="ctl-prow" data-act="ctlTab" data-t="flows"><span class="grow"><b>Flows</b><span>${FLOWS.length} flows, every screen in order</span></span>${icon("chevR", 14)}</button></div>
      </div>
    </div>`;
  }
  function gotoTab() {
    const ls = LAUNCHES.filter((l) => !l.example);
    return `<div class="ctl-cols2"><div class="ctl-mod"><div class="ctl-mh"><b>Pages</b></div>${PAGES.map(([h, t, sub, ic]) => `<button class="ctl-row" data-act="ctlGo" data-h="${h}"><span class="ctl-ic">${icon(ic, 14)}</span><span class="grow"><b>${t}</b><span>${sub}</span></span></button>`).join("")}</div>
      <div class="ctl-mod"><div class="ctl-mh"><b>Launches</b><span class="ctl-faint">${ls.length}</span></div>${ls.length ? ls.map((l) => `<button class="ctl-row" data-act="ctlGo" data-h="#/l/${l.id}"><span class="ctl-ic emo">${l.icon}</span><span class="grow"><b>${esc(l.name)}</b><span>${launchDate(l) ? fmtDay(launchDate(l)) : "No date yet"}</span></span></button>`).join("") : `<p class="ctl-faint ctl-pad">No launches in empty data. <button class="ctl-link" data-act="ctlSet" data-s="data" data-v="sample">Switch to sample</button></p>`}</div></div>`;
  }
  function flowsTab() {
    const q = (S.ctl.q || "").toLowerCase();
    const fs = FLOWS.map((f, n) => ({ ...f, n: n + 1, steps: !q || f.name.toLowerCase().includes(q) ? f.steps : f.steps.filter(([, l]) => l.toLowerCase().includes(q)) })).filter((f) => f.steps.length);
    return `<label class="ctl-find">${icon("search", 15)}<input data-ctl-q value="${esc(S.ctl.q)}" placeholder="Find a flow or a screen" aria-label="Find a flow"></label>
      <div class="ctl-flowlist">${fs.map((f) => `<div class="ctl-mod ctl-flow"><div class="ctl-mh"><span class="ctl-n">${f.n}</span><b>${esc(f.name)}</b><span class="ctl-faint">${esc(f.sub)}</span></div>
        <div class="ctl-steps">${f.steps.map(([id, label], i) => `<button class="ctl-step" data-act="ctlRun" data-id="${id}" title="?state=${id}"><span class="ctl-sn">${i + 1}</span>${esc(label)}</button>`).join("")}</div></div>`).join("") || `<p class="ctl-faint ctl-pad">Nothing matches.</p>`}</div>`;
  }
  const OPEN = { team: "#/mine", view: "#/playbook", evrole: "#/launches", data: "#/launches", n3bar: "#/new", nlflow: "#/new", "what-layout": "#/new", n3fit: "#/new", pblook: "#/playbook", mblook: "#/budget", lplook: "#/l/sma", tllook: "#/l/sma/plan", linear: "#/l/sma/plan", moe: "#/l/connectors/results", slack: "#/settings/slack", auth: "#/launches" };
  function appTab() {
    const sel = SETTINGS[S.ctl.sel] || SETTINGS[0];
    let lastG = "";
    const list = SETTINGS.map((x, i) => { const g = x.g !== lastG ? `<div class="ctl-g">${x.g}</div>` : ""; lastG = x.g; const v = x.opts.find(([k]) => k === x.get()); return `${g}<button class="ctl-set ${i === S.ctl.sel ? "on" : ""}" data-act="ctlSel" data-i="${i}"><span class="grow">${x.name}</span><span class="ctl-faint ellipsis">${v ? esc(v[1]) : ""}</span>${x.get() !== x.def && x.id !== "visit" ? `<i class="ctl-dot" title="Changed from the default"></i>` : ""}</button>`; }).join("");
    const cur = sel.get(), hi = S.ctl.opt == null ? -1 : S.ctl.opt;
    return `<div class="ctl-split"><div class="ctl-list" data-scroll="ctl-list">${list}</div>
      <div class="ctl-detail"><div class="ctl-mh"><h3>${sel.name}</h3>${cur !== sel.def && sel.id !== "visit" ? `<button class="ctl-link" data-act="ctlSet" data-s="${sel.id}" data-v="${esc(sel.def)}">Reset</button>` : ""}</div>
        <p>${sel.desc}</p><p class="ctl-faint">${sel.where}</p>
        <div class="ctl-opts ${sel.opts.length > 4 ? "wrap" : ""}" role="radiogroup" aria-label="${sel.name}">${sel.opts.map(([k, label], i) => `<button class="ctl-opt ${i === hi ? "hi" : ""}" role="radio" aria-checked="${k === cur}" data-act="ctlSet" data-s="${sel.id}" data-v="${esc(k)}">${esc(label)}${k === cur ? `<i class="ctl-in"></i>` : ""}</button>`).join("")}</div>
        <div class="ctl-dfoot">${OPEN[sel.id] ? `<button class="ctl-btn" data-act="ctlGo" data-h="${OPEN[sel.id]}">Open where it shows ${icon("arrowR", 14)}</button>` : ""}<span class="ctl-faint">Link: ?state=${sel.id}-${esc(cur)}</span></div>
      </div></div>`;
  }
  function browseTab() {
    const q = (S.ctl.q || "").trim().toLowerCase();
    const hit = (s) => !q || s.toLowerCase().includes(q);
    const rows = [
      ...FLOWS.flatMap((f) => f.steps.filter(([, l]) => hit(l) || hit(f.name)).map(([id, l]) => ({ t: l, sub: `Flow · ${f.name}`, act: `data-act="ctlRun" data-id="${id}"`, ic: "bolt" }))),
      ...SETTINGS.filter((x) => hit(x.name) || hit(x.g)).map((x) => ({ t: x.name, sub: `Setting · ${x.g} · ${(x.opts.find(([k]) => k === x.get()) || [, ""])[1]}`, act: `data-act="ctlTab" data-t="app" data-sel="${x.id}"`, ic: "grid" })),
      ...PAGES.filter(([, t]) => hit(t)).map(([h, t]) => ({ t, sub: "Page", act: `data-act="ctlGo" data-h="${h}"`, ic: "list" })),
      ...LAUNCHES.filter((l) => !l.example && hit(l.name)).map((l) => ({ t: l.name, sub: "Launch", act: `data-act="ctlGo" data-h="#/l/${l.id}"`, emo: l.icon })),
    ].slice(0, q ? 40 : 14);
    const moved = SETTINGS.filter((x) => x.get() !== x.def && x.id !== "visit");
    return `<label class="ctl-find">${icon("search", 15)}<input data-ctl-q value="${esc(S.ctl.q)}" placeholder="Search flows, settings, pages and launches" aria-label="Search everything"></label>
      ${!q && moved.length ? `<div class="ctl-g">Changed from the default</div><div class="ctl-chips">${moved.map((x) => `<button class="ctl-chip" data-act="ctlTab" data-t="app" data-sel="${x.id}">${x.name}: ${esc((x.opts.find(([k]) => k === x.get()) || [, ""])[1])}</button>`).join("")}</div>` : ""}
      <div class="ctl-results">${rows.map((x) => `<button class="ctl-row" ${x.act}><span class="ctl-ic ${x.emo ? "emo" : ""}">${x.emo || icon(x.ic, 14)}</span><span class="grow"><b>${esc(x.t)}</b><span>${esc(x.sub)}</span></span></button>`).join("") || `<p class="ctl-faint ctl-pad">Nothing matches.</p>`}</div>`;
  }
  const FOOT = { panel: "", goto: "", flows: `<span>Find</span><kbd>type</kbd>`, app: `<span>Setting</span><kbd>↑</kbd><kbd>↓</kbd><span>Option</span><kbd>←</kbd><kbd>→</kbd><span>Use</span><kbd>↵</kbd>`, browse: `<span>Find</span><kbd>type</kbd>` };
  function sheet() {
    const t = S.ctl.tab, n = changed();
    const body = t === "goto" ? gotoTab() : t === "flows" ? flowsTab() : t === "app" ? appTab() : t === "browse" ? browseTab() : panel();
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
  ACT.ctlTab = (el) => { S.ctl.tab = el.dataset.t; S.ctl.q = ""; S.ctl.opt = null; store.set("ctlTab", S.ctl.tab); if (el.dataset.sel) S.ctl.sel = Math.max(0, SETTINGS.findIndex((x) => x.id === el.dataset.sel)); setTimeout(() => document.querySelector(".ctl [data-ctl-q]")?.focus(), 0); };
  ACT.ctlSel = (el) => { S.ctl.sel = +el.dataset.i; S.ctl.opt = null; };
  ACT.ctlSet = (el) => { const x = sById[el.dataset.s]; if (!x) return; x.set(el.dataset.v); S.ctl.opt = null; };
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
      const sel = SETTINGS[S.ctl.sel], cur = sel.opts.findIndex(([k]) => k === sel.get());
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); S.ctl.sel = (S.ctl.sel + (e.key === "ArrowDown" ? 1 : -1) + SETTINGS.length) % SETTINGS.length; S.ctl.opt = null; draw(); }
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); const base = S.ctl.opt == null ? cur : S.ctl.opt; S.ctl.opt = (base + (e.key === "ArrowRight" ? 1 : -1) + sel.opts.length) % sel.opts.length; draw(); }
      if (e.key === "Enter" && S.ctl.opt != null) { e.preventDefault(); sel.set(sel.opts[S.ctl.opt][0]); S.ctl.opt = null; render(); }
    }
    if ((S.ctl.tab === "flows" || S.ctl.tab === "browse") && e.key === "Enter") { const b = document.querySelector(".ctl .ctl-step, .ctl .ctl-results .ctl-row"); if (b) { e.preventDefault(); b.click(); } }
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

  /* The onboarding: four short steps. What it is · your team · how it works · start. */
  const STEPS = ["Welcome", "About you", "How it works", "Start"];
  const finish = () => { store.set("onboarded", true); S.modal = null; };
  /* About you: what Spotlight needs to know before it can put your work first. Name, team and what you do here are
     required; access is not asked, it is given by the playbook admins, so it is only shown. */
  const DOES = [["plan", "Plan launches", "Start launches and pick their day"], ["make", "Make touchpoints", "Write, design or build what people see"], ["review", "Review and approve", "Sign off plans, words and events"], ["follow", "Keep an eye", "Follow what's coming and when"]];
  V1.DOES = DOES;
  S.me = store.get("me") && typeof store.get("me") === "object" ? store.get("me") : { name: "", does: "" };
  const saveMe = () => store.set("me", S.me);
  const aboutMissing = () => [!S.me.name.trim() && "your name", (!store.get("role") || S.role === "All teams") && "your team", !S.me.does && "what you do"].filter(Boolean);
  ACT.v1OnbNext = () => {
    if (S.onb.step === 1) { const miss = aboutMissing(); if (miss.length) { S.onb.tried = true; return; } }
    if (S.onb.step >= STEPS.length - 1) return finish(); S.onb.step++;
  };
  IN.v1OnbName = (el) => { S.me.name = el.value.slice(0, 40); saveMe(); return true; };
  ACT.v1OnbDoes = (el) => { S.me.does = el.dataset.v; saveMe(); };
  ACT.v1OnbBack = () => { S.onb.step = Math.max(0, S.onb.step - 1); };
  ACT.v1OnbSkip = () => finish();
  ACT.v1OnbMine = () => { finish(); location.hash = "#/mine"; };
  ACT.v1OnbTeam = (el) => { S.role = el.dataset.t; store.set("role", S.role); };
  ACT.v1OnbNew = () => { finish(); location.hash = "#/new"; };
  ACT.v1OnbSample = () => { finish(); dataTo(false); };
  ACT.v1OnbLook = () => { finish(); location.hash = "#/launches"; };

  const ROLES = ["ToF pod", "Feature's pod", "Marketing", "Support", "Design", "Business and product"];
  const ROLE_SAY = { "ToF pod": "Home cards, emails, SMS", "Feature's pod": "In-product tips and tours", Marketing: "Pages, posts, PR", Support: "Help articles and briefs", Design: "Art and screenshots", "Business and product": "Offers and pricing" };
  const step = (s) => {
    if (s === 0) return `<div class="onb-hero"><span class="onb-mark">${icon("bolt", 20)}</span>
        <h2>Plan every launch in one place</h2>
        <p class="muted">Spotlight turns a launch into a plan: what users see, on which day, made by which team. So people hear about it once, at the right time.</p></div>
      <div class="onb-three">
        ${[["calendar", "One calendar", "Every launch and festival, so two never land on the same day"], ["list", "A plan from the playbook", "Each launch gets the touchpoints its size calls for"], ["check", "Teams get their part", "Each touchpoint is a Linear issue with its due date"]].map(([ic, t, d]) => `<div><span class="tile sm">${icon(ic, 14)}</span><b>${t}</b><span class="faint">${d}</span></div>`).join("")}
      </div>`;
    if (s === 1) {
      if (!S.me.name && V1.sync && V1.sync.me && V1.sync.me.name) S.me.name = V1.sync.me.name; // the signed-in name, when there is one, as a start
      const miss = S.onb.tried ? aboutMissing() : [];
      const bad = (k) => (miss.includes(k) ? "bad" : "");
      const role = S.pbRole === "member" ? "viewer" : S.pbRole === "editor" ? "editor" : "admin";
      const ACC = { admin: ["Admin", "wand", "You run the whole tool: the playbook and its rules, reviewing events, and every launch."], editor: ["Editor", "plus", "You add and run launches and add events to the calendar. The playbook is kept by the admins."], viewer: ["Viewer", "check", "You can see launches, the calendar and your team's items. Admins give more access."] };
      return `<div class="onb-hero"><h2>About you</h2><p class="muted">So your work comes first and people know who added what. You can change it later at the bottom of the sidebar.</p></div>
      <div class="onb-form">
        <label class="onb-f ${bad("your name")}"><span class="onb-l">Your name</span>
          <span class="nl-namef ev-in"><input class="nl-namei" data-in="v1OnbName" maxlength="40" value="${esc(S.me.name)}" placeholder="e.g. Priya Shah" autocomplete="name" aria-label="Your name"></span></label>
        <div class="onb-f ${bad("your team")}"><span class="onb-l">Your team</span>
          <div class="onb-teams">${ROLES.map((r) => `<button class="onb-team" data-act="v1OnbTeam" data-t="${esc(r)}" aria-pressed="${!!store.get("role") && S.role === r}"><b>${esc(r)}</b><span class="faint">${ROLE_SAY[r]}</span></button>`).join("")}</div></div>
        <div class="onb-f ${bad("what you do")}"><span class="onb-l">What you mostly do here</span>
          <div class="onb-does" role="radiogroup" aria-label="What you mostly do here">${DOES.map(([v, name, sub]) => { const off = v === "plan" && S.pbRole === "member"; return `<button class="onb-team ${off ? "onb-off" : ""}" role="radio" aria-checked="${S.me.does === v}" aria-pressed="${S.me.does === v}" ${off ? "disabled" : `data-act="v1OnbDoes" data-v="${v}"`}><b>${name}</b><span class="faint">${off ? "Editors and admins start launches" : sub}</span></button>`; }).join("")}</div></div>
        <div class="onb-acc"><span class="tile sm">${icon(ACC[role][1], 14)}</span><span class="grow"><b>Your access: ${ACC[role][0]}</b><span class="faint">${ACC[role][2]}</span></span></div>
      </div>`;
    }
    if (s === 2) {
      const lv = (k, name) => `<div class="onb-lv"><span class="row" style="gap:6px"><b>${name}</b><span class="chip tnum">${V1.prioOfLevel ? V1.prioOfLevel(k) : ""}</span></span><span class="faint tnum">${V1.req ? V1.req.sizeOf(k).n : ""} touchpoints</span></div>`;
      return `<div class="onb-hero"><h2>How a launch works</h2><p class="muted">Three ideas, in order.</p></div>
        <ol class="onb-how">
          <li><span class="onb-n">1</span><div><b>The level sets the plan</b><span class="faint">Big launch, Feature or Improvement. Each has a priority and a set of touchpoints, written in the playbook.</span><div class="onb-lvs">${lv("big", "Big launch")}${lv("feature", "Feature")}${lv("improvement", "Improvement")}</div></div></li>
          <li><span class="onb-n">2</span><div><b>Touchpoints reach users on their day</b><span class="faint">A teaser card, a launch email, a tip in the product. Each has the day it reaches users and the team that makes it.</span><div class="onb-pills"><span>Teaser card</span><span>Teaser email</span><span class="on">Announcement</span><span>Launch email</span><span>Tip</span></div></div></li>
          <li><span class="onb-n">3</span><div><b>One message a day, three a week</b><span class="faint">The message budget keeps any one user from hearing too much; the calendar shows when two launches collide.</span></div></li>
        </ol>`;
    }
    return `<div class="onb-hero"><h2>${S.me.name.trim() ? `${esc(S.me.name.trim().split(" ")[0])}, ${EMPTY ? "where do you want to start?" : "you're set"}` : EMPTY ? "Where do you want to start?" : "You're set"}</h2><p class="muted">${EMPTY ? "Plan your first launch, or look around with sample launches first." : "Everything is on the Overview. Press / to find any launch, touchpoint or page."}</p></div>
      <div class="onb-start">
        ${S.me.does === "make" || S.me.does === "review" ? `<button class="onb-opt" data-act="v1OnbMine"><span class="tile sm">${icon("check", 14)}</span><b>${S.me.does === "review" ? "See what needs your sign-off" : "See your team's items"}</b><span class="faint">${esc(S.role)}'s requests across launches, by due date.</span></button>` : ""}
        <button class="onb-opt" data-act="v1OnbNew"><span class="tile sm">${icon("plus", 14)}</span><b>Plan your first launch</b><span class="faint">A name, who it's for and a day. About two minutes.</span></button>
        ${EMPTY ? `<button class="onb-opt" data-act="v1OnbSample"><span class="tile sm">${icon("grid", 14)}</span><b>Look around with sample launches</b><span class="faint">Nine launches in different states.</span></button>`
          : `<button class="onb-opt" data-act="v1OnbLook"><span class="tile sm">${icon("list", 14)}</span><b>Go to the Overview</b><span class="faint">The calendar and every launch.</span></button>`}
      </div>`;
  };
  MODALS.v1Onb = () => {
    const s = S.onb.step, last = s === STEPS.length - 1;
    return `<div class="modal onb" role="dialog" aria-modal="true" aria-label="Welcome to Spotlight">
      <div class="onb-top"><span class="onb-dots" aria-label="Step ${s + 1} of ${STEPS.length}">${STEPS.map((_, i) => `<i class="${i === s ? "on" : i < s ? "done" : ""}"></i>`).join("")}</span>${s >= 2 ? `<button class="btn sm ghost" data-act="v1OnbSkip">Skip</button>` : ""}</div>
      <div class="onb-body" data-step="${s}">${step(s)}</div>
      <div class="onb-foot">${s ? `<button class="btn" data-act="v1OnbBack">Back</button>` : `<span></span>`}${s === 1 && S.onb.tried && aboutMissing().length ? `<span class="onb-miss" role="alert">Still to fill: ${aboutMissing().join(", ")}</span>` : `<span class="grow"></span>`}${last ? "" : `<button class="btn primary" data-act="v1OnbNext">Next</button>`}</div>
    </div>`;
  };
})();
