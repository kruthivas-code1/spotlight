/* ── The app around the plan: signing in, your account, settings, connections and results ──
   Everything a real tool needs from before you sign in to signing out, in the playground first. Example data
   is marked as such. ⌘K › Account and › Flows › Account and settings open every state.
   Routes: #/settings/<profile|notifications|people|connections|general|linear|slack|posthog|moengage|claude>,
   #/results, a launch's #/l/<id>/results. */
(() => {
  Object.assign(ICONS, {
    user: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 19.5c1.2-3.3 3.8-5 7-5s5.8 1.7 7 5"/>',
    users: '<circle cx="9" cy="9" r="3"/><path d="M3.5 18.5c.9-2.8 3-4.3 5.5-4.3s4.6 1.5 5.5 4.3"/><path d="M15.5 6.2a3 3 0 0 1 0 5.6M17.5 14.6c1.4.6 2.4 1.9 3 3.9"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6 18 18M6 18l1.4-1.4M16.6 7.4 18 6"/>',
    bell: '<path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 2h-14z"/><path d="M10 20.5h4"/>',
    logout: '<path d="M10 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H10"/><path d="M14 8l4 4-4 4M18 12H9"/>',
    plug: '<path d="M9 3.5v4M15 3.5v4M6.5 7.5h11v3a5.5 5.5 0 0 1-11 0zM12 16v4.5"/>',
    lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
    chart: '<path d="M4.5 19.5h15M7.5 16v-4M12 16V8M16.5 16v-6"/>',
    wifi: '<path d="M4 9.5a12 12 0 0 1 16 0M7 12.8a7.5 7.5 0 0 1 10 0M10 16a3 3 0 0 1 4 0"/><circle cx="12" cy="19" r=".9"/>',
  });
  const isAdmin = () => S.pbRole !== "member" && S.pbRole !== "editor";
  const isViewer = () => S.pbRole === "member";
  const initials = (n) => (n || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  // Signed in through claude.ai, you're you; on its own, the example person. One name everywhere.
  const me = () => { const sy = (V1.sync && V1.sync.me) || {}, own = S.me && S.me.name && S.me.name.trim(), real = sy.name && sy.name.trim();
    // The example person only when sample data is on; otherwise "You" until the account says who.
    return { name: own || real || (EMPTY ? "You" : "Priya Shah"), email: sy.email || (EMPTY ? (real ? "Signed in with claude.ai" : "") : "priya.shah@emergent.sh") }; };
  V1.me = me;
  const ROLE_NAME = { admin: "Admin", editor: "Editor", member: "Viewer" };
  const EX = (x) => (EMPTY ? "" : x); // a made-up detail (who connected a tool, when) shows only with sample data on
  const chip = (label, tone = "") => `<span class="ap-chip ${tone}">${esc(label)}</span>`;

  // Playground only: ⌘K can still show the old sign-in screens; by default (in) none is drawn, as in production.
  /* ── Signing in (before the app) ── */
  S.auth = ["in", "out", "denied", "busy", "sent"].includes(store.get("auth")) ? store.get("auth") : "in";
  V1.setAuth = (v) => { S.auth = v; store.set("auth", v); S.modal = v === "in" ? null : { kind: "v1Auth" }; };
  ACT.v1SignIn = () => { V1.setAuth("busy"); setTimeout(() => { V1.setAuth("in"); toast(me().email ? `Signed in as ${me().email}` : "Signed in"); render(); }, 900); };
  ACT.v1SignOut = () => { S.acct = false; V1.setAuth("out"); };
  ACT.v1AskAccess = () => { V1.setAuth("sent"); };
  MODALS.v1Auth = () => {
    const a = S.auth;
    const google = `<button class="btn ap-google" data-act="v1SignIn" ${a === "busy" ? "disabled" : ""}><span class="ap-g" aria-hidden="true">G</span>${a === "busy" ? "Signing in…" : "Sign in with Google"}</button>`;
    const body = a === "denied" ? `<span class="ap-ic bad">${icon("lock", 20)}</span><h1>You don't have access yet</h1><p>Spotlight is for Emergent's launch teams. You're signed in as <b>someone@gmail.com</b>, which isn't an emergent.sh account, or an admin hasn't added you.</p>
        <div class="ap-col"><button class="btn primary" data-act="v1AskAccess">Ask an admin for access</button><button class="btn ghost" data-act="v1SignIn">Use another account</button></div>`
      : a === "sent" ? `<span class="ap-ic">${icon("check", 20)}</span><h1>Request sent</h1><p>The Spotlight admins have your request. You'll get an email when you're added, usually the same day.</p><div class="ap-col"><button class="btn ghost" data-act="v1SignIn">Back to sign in</button></div>`
      : `<span class="ap-mark">${LOGO(28)}</span><h1>${a === "out" ? "You're signed out" : "Sign in to Spotlight"}</h1><p>Plan launches, see what's due and how each one did. Use your emergent.sh Google account.</p><div class="ap-col">${google}</div>
        <p class="ap-fine">Only emergent.sh accounts. Your role (Admin, Editor or Viewer) is set by the admins.</p>`;
    return `<div class="ap-auth" role="dialog" aria-modal="true" aria-label="Sign in"><div class="ap-card">${body}</div><p class="ap-foot">Spotlight · Emergent</p></div>`;
  };
  AFTER.push(() => { if (!isV1()) return; if (S.auth !== "in" && (!S.modal || S.modal.kind !== "v1Auth")) { S.modal = { kind: "v1Auth" }; setTimeout(render, 0); } });
  const closeModal = ACT.closeModal;
  if (closeModal) ACT.closeModal = (el, e) => (S.modal && S.modal.kind === "v1Auth" ? false : closeModal(el, e));
  /* Signing in is claude.ai's (30 Nov): Spotlight has no sign-in, sign-out or request-access of its own, so none is
     drawn. An older copy may have left this device "signed out"; that no longer covers the page. */
  /* ── The account menu: who you are, settings, theme, sign out ── */
  S.acct = false;
  ACT.v1Acct = () => { S.acct = !S.acct; };
  ACT.v1Theme = (el) => { S.theme = el.dataset.t; store.set("theme", S.theme); applyTheme(); };
  // A press outside closes the menu without redrawing the page, so that press still does its job.
  const shut = () => { S.acct = false; document.querySelector(".ap-menu")?.remove(); document.querySelector(".ap-acct")?.setAttribute("aria-expanded", "false"); };
  document.addEventListener("mousedown", (e) => { if (S.acct && !e.target.closest(".ap-acct, .ap-menu")) shut(); }, true);
  addEventListener("hashchange", () => { S.acct = false; });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && S.acct) shut(); });
  V1.acctMenu = () => {
    const m = me(), role = ROLE_NAME[S.pbRole] || "Admin";
    return `<div class="ap-acctw">
      ${S.acct ? `<div class="ap-menu" role="menu">
        <div class="ap-who"><span class="ap-av lg">${initials(m.name)}</span><span class="grow"><b>${esc(m.name)}</b><span>${esc(m.email)}</span><span>${esc(S.role && S.role !== "All teams" ? S.role : "No team yet")} · ${role}</span></span></div>
        <a class="ap-mi" href="#/settings/profile" role="menuitem">${icon("user", 16)}Profile</a>
        <a class="ap-mi" href="#/settings/preferences" role="menuitem">${icon("gear", 16)}Preferences</a>
        ${isAdmin() ? `<a class="ap-mi" href="#/settings/people" role="menuitem">${icon("users", 16)}People and roles</a><a class="ap-mi" href="#/settings/connections" role="menuitem">${icon("plug", 16)}Connections</a>` : ""}
        <div class="ap-mrow"><span>Theme</span><span class="seg ap-seg">${[["light", "Light"], ["dark", "Dark"]].map(([t, n]) => `<button data-act="v1Theme" data-t="${t}" aria-pressed="${themeNow() === t}">${n}</button>`).join("")}</span></div>
        <a class="ap-mi" href="#/how" role="menuitem">${icon("help", 16)}How it works</a>
      </div>` : ""}
      <button class="ap-acct" data-act="v1Acct" aria-expanded="${S.acct}" aria-haspopup="menu"><span class="ap-av">${initials(m.name)}</span><span class="grow"><b class="ellipsis">${esc(m.name)}</b><span class="ellipsis">${esc(S.role && S.role !== "All teams" ? S.role : "No team")} · ${role}</span></span>${icon("chevD", 14)}</button>
    </div>`;
  };

  /* ── Settings ── */
  const TABS = [["profile", "Profile", "user"], ["notifications", "Notifications", "bell"], ["people", "People and roles", "users", true], ["connections", "Connections", "plug", true], ["general", "General", "gear", true]];
  const CONN = ["linear", "slack", "posthog", "moengage", "claude"];
  S.set ||= { people: null, tz: "IST", roster: [] };
  SCREENS.settings = (r) => {
    const sub = r.sub || "profile", tab = CONN.includes(sub) ? "connections" : sub;
    const tabs = `<nav class="vt" aria-label="Settings">${TABS.filter((t) => !t[3] || isAdmin()).map(([k, n]) => `<a href="#/settings/${k}" ${tab === k ? 'aria-current="page"' : ""}>${n}</a>`).join("")}</nav>`;
    const page = (TABS.find((t) => t[0] === tab) || [])[3] && !isAdmin() ? noAccess("Only admins manage this", "Ask an admin if something here needs changing.") : PAGES[sub] ? PAGES[sub]() : PAGES.profile();
    return `<div class="page v1p ap-set">${V1.head({ title: "Settings", meta: "Your profile and notifications" + (isAdmin() ? ", and the team's people and connections" : "") })}${tabs}${page}</div>`;
  };
  const noAccess = (t, d) => `<section class="nl-card ap-empty"><span class="ap-ic">${icon("lock", 18)}</span><b>${esc(t)}</b><p>${esc(d)}</p></section>`;
  const row = (label, inner, hint = "") => `<div class="ap-row"><div class="ap-rl"><b>${label}</b>${hint ? `<span>${hint}</span>` : ""}</div><div class="ap-rc">${inner}</div></div>`;
  const sw = (on, act, data = "", label = "") => `<label class="sw"><input type="checkbox" role="switch" data-in="${act}" ${data} ${on ? "checked" : ""} aria-label="${esc(label)}"><i></i></label>`;
  const PAGES = {};
  V1.setPages = PAGES; // Settings › Connections (10 Dec) draws these in its new design
  PAGES.profile = () => ""; // drawn in v1zzzz-fb.js, with the rest of Settings
  IN.v1ApName = (el) => { S.me.name = el.value.slice(0, 40); store.set("me", S.me); return true; };
  PAGES.notifications = () => `<section class="nl-card ap-card2"><div class="ap-th"><span class="grow"><b>What you hear about</b><span>Spotlight doesn't send emails or Slack messages yet. What's late and due is in My items and on the Overview.</span></span></div></section>`;
  const SAMPLE_PEOPLE = () => [
    ["Priya Shah", "priya.shah", "Marketing", "admin", "Now"], ["Arjun Mehta", "arjun.mehta", "ToF pod", "editor", "2 hours ago"], ["Sara Kim", "sara.kim", "Feature's pod", "editor", "Yesterday"],
    ["Dev Patel", "dev.patel", "Support", "member", "Today"], ["Lena Fischer", "lena.fischer", "Design", "member", "3 days ago"], ["Omar Haddad", "omar.haddad", "Business and product", "admin", "Today"],
    ["Mei Lin", "mei.lin", "Marketing", "editor", "Last week"], ["Tom Becker", "tom.becker", "ToF pod", "member", "Never signed in"],
  ].map(([n, e, t, r, a]) => ({ n, e: `${e}@emergent.sh`, t, r, a }));
  /* Who Spotlight knows (30 Nov): you, the people an admin added here so they can be picked to lead a launch, and
     whoever has changed something (their names come from their accounts). Access isn't given here: it is the page's
     sharing in claude.ai, which is also what decides the role (v1zzzz-prod.js). */
  S.set.roster ||= [];
  const PEOPLE = () => {
    if (!EMPTY) return (S.set.people ||= SAMPLE_PEOPLE());
    const you = { n: me().name, e: me().email, t: S.role && S.role !== "All teams" ? S.role : "No team yet", r: S.pbRole || "admin", you: true };
    const seen = new Set([you.n.trim().toLowerCase()]), out = [you], add = (p) => { const k = (p.n || "").trim().toLowerCase(); if (k && !seen.has(k)) { seen.add(k); out.push(p); } };
    S.set.roster.forEach((p) => add({ ...p, r: "" }));
    const mine = V1.sync && V1.sync.me && V1.sync.me.id;
    for (const [id, n] of Object.entries((V1.sync && V1.sync.names) || {})) if (id !== mine) add({ n, t: "", r: "", log: true });
    return out;
  };
  V1.people = PEOPLE; // who can lead a launch, who keeps the playbook
  PAGES.people = () => {
    const ps = PEOPLE(), q = (S.set.pq || "").toLowerCase(), list = ps.filter((p) => !q || p.n.toLowerCase().includes(q) || (p.t || "").toLowerCase().includes(q));
    const what = (p) => [p.you ? p.t : p.log ? "Has changed something here" : p.t, p.you && p.e].filter(Boolean).join(" · ");
    return `<section class="nl-card ap-card2">
      <div class="ap-th"><span class="grow"><b>Who has access</b><span>Set in claude.ai: open the page's Share menu and add the person. Their role follows from what they can do there.</span></span><button class="btn" data-act="v1ApLink">${icon("link", 15)} Copy link</button></div>
    </section>
    <section class="nl-card ap-card2">
      <div class="ap-th"><span class="grow"><b>${plural(ps.length, "person", "people")}</b><span>Who can be picked to lead a launch. Being on this list gives no access.</span></span>
        <span class="nl-namef ev-in ap-search">${icon("search", 14)}<input class="nl-namei" data-in="v1ApPq" value="${esc(S.set.pq || "")}" placeholder="Find someone" aria-label="Find someone"></span>
        <button class="btn primary" data-act="v1ApInvite">${icon("plus", 15)} Add person</button></div>
      ${list.map((p) => `<div class="ap-pr"><span class="ap-av">${initials(p.n)}</span><span class="grow"><b>${esc(p.n)}${p.you ? ` <span class="ap-you">You</span>` : ""}</b><span>${esc(what(p) || "No team yet")}</span></span>${p.you ? `<span class="chip">${ROLE_NAME[S.pbRole] || "Admin"}</span>` : p.id ? `<button class="btn sm ghost" data-act="v1ApRemove" data-i="${esc(p.id)}" aria-label="Remove ${esc(p.n)}">Remove</button>` : ""}</div>`).join("") || `<p class="ap-hint ap-pad">Nobody matches “${esc(S.set.pq)}”.</p>`}
    </section>`;
  };
  ACT.v1ApLink = () => {
    // In claude.ai the page runs in a frame, so its own location isn't the link to share; hosted elsewhere, it is.
    const url = typeof claude !== "undefined" && claude && claude.use ? "https://claude.ai/artifact/N8HzWbUYhgJNbXDMEdYBXh" : location.href.split("#")[0], done = () => toast("Link copied"), no = () => toast("Couldn't copy here. Use claude.ai's Share menu");
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, no); else no();
    return false;
  };
  IN.v1ApPq = (el) => { S.set.pq = el.value; return true; };
  // Removing someone from the list asks nothing: it's one press to undo, and it doesn't touch their access.
  ACT.v1ApRemove = (el) => { const i = S.set.roster.findIndex((p) => p.id === el.dataset.i); if (i < 0) return false; const p = S.set.roster.splice(i, 1)[0]; S.set.undoRemove = { i, p }; toast(`${p.n} is off the list. Their access hasn't changed`, { act: "v1ApRemoveUndo", label: "Undo" }); };
  ACT.v1ApRemoveUndo = () => { const u = S.set.undoRemove; if (u) { S.set.roster.splice(u.i, 0, u.p); S.set.undoRemove = null; toast(`${u.p.n} is back on the list`); } };
  ACT.v1ApInvite = () => { S.set.inv = { n: "", t: "Marketing" }; S.modal = { kind: "v1ApInvite" }; };
  MODALS.v1ApInvite = () => { const v = S.set.inv, dup = PEOPLE().some((p) => p.n.trim().toLowerCase() === v.n.trim().toLowerCase());
    return `<div class="modal he-m" role="dialog" aria-modal="true" aria-label="Add a person"><div class="modal-head"><div><b>Add a person</b><span>They can be picked to lead a launch. To let them in, share the page with them in claude.ai.</span></div><button class="btn sm" data-act="closeModal">Cancel</button></div>
      <div class="ap-form"><label class="ev-f"><span class="ap-fl">Name</span><span class="nl-namef ev-in ap-in ${dup ? "ap-bad" : ""}"><input class="nl-namei" data-in="v1ApInvN" value="${esc(v.n)}" maxlength="40" placeholder="Their full name" autocomplete="off"></span>${dup ? `<span class="ap-err">They're already on the list</span>` : ""}</label>
        <label class="ev-f"><span class="ap-fl">Team</span><span class="nl-namef ev-in ap-in ap-sel"><select class="nl-namei" data-in="v1ApInvT">${V1.ROLES.filter((x) => x !== "All teams").map((x) => `<option ${x === v.t ? "selected" : ""}>${esc(x)}</option>`).join("")}</select>${icon("chevD", 13)}</span></label></div>
      <div class="he-acts"><span class="grow"></span><button class="btn primary" data-act="v1ApInvSend" ${!v.n.trim() || dup ? "disabled" : ""}>Add</button></div></div>`; };
  IN.v1ApInvN = (el) => { S.set.inv.n = el.value; return true; };
  IN.v1ApInvT = (el) => { S.set.inv.t = el.value; };
  ACT.v1ApInvSend = () => { const v = S.set.inv, n = v.n.trim(); if (!n) return false; S.set.roster.push({ id: `p${Date.now().toString(36)}`, n, t: v.t }); S.modal = null; toast(`${n} added`); };

  /* Connections: one card each, its state in words, and a page of its own. */
  const linLinks = () => Object.keys((S.lin && S.lin.links) || {}).map((id) => ({ l: launchById(id), x: S.lin.links[id] })).filter((y) => y.l);
  const CONNS = () => ({
    linear: { name: "Linear", ic: "link", what: "Link a launch to its Linear project, or create its issues from its Plan.", st: linLinks().length ? [`${plural(linLinks().length, "launch", "launches")} linked`, "good"] : ["No launch linked", ""], by: "" },
    moengage: { name: "MoEngage", ic: "inbox", what: "Sent, opened and clicked, for the campaign linked to each touchpoint.", st: ((n) => (n ? [`${plural(n, "launch", "launches")} linked`, "good"] : ["Nothing linked yet", ""]))(Object.values(S.meas || {}).filter((m) => Object.keys((m && m.links) || {}).length).length), by: "" }, // 10 Dec: linked from a launch's Results
    claude: { name: "Claude", ic: "sparkle", what: "Rewrites a touchpoint's words and sums up the weekly report.", st: V1.sync && V1.sync.ai ? ["Available", "good"] : ["Not available here", ""], by: "" },
    slack: { name: "Slack", ic: "chat", what: "Launch day posts and the weekly report.", st: ["Not built yet", ""], by: "" },
    posthog: { name: "PostHog", ic: "chart", what: "Who tried a feature, from the event picked on a launch's Results.", st: ["Works in the Emergent app", ""], by: "" },
    redash: { name: "Redash", ic: "chart", what: "A saved query's first number on a launch's Results.", st: ["Works in the Emergent app", ""], by: "" },
  });
  V1.connSt = () => CONNS(); // what each connection really is, for the new Connections list
  PAGES.connections = () => `<div class="ap-grid">${Object.entries(CONNS()).map(([k, c]) => `<a class="nl-card ap-conn" href="#/settings/${k}"><span class="ap-cic">${icon(c.ic, 18)}</span><span class="grow"><b>${c.name}</b><span>${esc(c.what)}</span></span>${chip(c.st[0], c.st[1])}${c.by ? `<span class="ap-by">${esc(c.by)}</span>` : ""}</a>`).join("")}</div>`;
  const connHead = (k, extra = "") => { const c = CONNS()[k]; return `<a class="ap-back" href="#/settings/connections">${icon("chevL", 14)} Connections</a><section class="nl-card ap-card2"><div class="ap-prof"><span class="ap-cic lg">${icon(c.ic, 20)}</span><span class="grow"><b>${c.name}</b><span>${esc(c.what)}</span></span>${chip(c.st[0], c.st[1])}${extra}</div>`; };
  PAGES.linear = () => connHead("linear") + `
      ${row("Your connection", `<span class="ap-hint">${V1.sync && V1.sync.mcp ? "Spotlight uses your own Linear connector from claude.ai. Connect or disconnect it in claude.ai › Settings › Connectors." : "Not available in this view. Open Spotlight in claude.ai with the Linear connector added (Settings › Connectors)."}</span>`)}
      ${row("Linked launches", linLinks().length ? linLinks().map(({ l, x }) => `<a href="#/l/${l.id}/plan">${esc(l.name)}</a><span class="ap-hint"> · ${esc(x.project)}</span>`).join("<br>") : `<span class="ap-hint">None yet. Link one from its page: Link to Linear.</span>`)}
      ${row("Team map", `<button class="btn sm" data-act="v1LinMapOpen">Edit the team map</button>`, "Which Linear team gets each team's issues when you create them")}
      <div class="ap-sub">What Spotlight does with Linear</div>
      <ul class="ap-list"><li><b>Link a project</b> → its issues' status and due dates show on the launch, read every two minutes</li><li><b>Create from a launch</b> → one project and an issue per touchpoint, after you confirm</li><li><b>Move a status, or nudge</b> → changes the issue or comments on it, after you confirm</li><li><b>Create a launch, move its day, remove a touchpoint</b> → nothing changes in Linear</li></ul></section>`;
  // Slack and PostHog aren't built. Their pages say so, and what to use meanwhile.
  PAGES.slack = () => connHead("slack") + `
      ${row("Today", `<span class="ap-hint">Spotlight doesn't post to Slack. Open the weekly report from the Overview and press Copy for Slack.</span>`)}
      ${row("When it's built", `<span class="ap-hint">Launch day posts, and the weekly report in a channel you pick.</span>`)}</section>`;
  PAGES.posthog = () => connHead("posthog") + `
      ${row("Today", `<span class="ap-hint">Spotlight doesn't read PostHog. A launch's targets can be set, but who tried it and who came back aren't measured yet.</span>`)}
      ${row("When it's built", `<span class="ap-hint">Who tried it in 7 days and who came back in 14, from the feature's own event.</span>`)}</section>`;
  PAGES.moengage = () => connHead("moengage") + `
      ${row("Today", `<span class="ap-hint">No page links a launch to its MoEngage campaigns, so no numbers from MoEngage show. The message budget is worked out from the plans, not from what MoEngage sent.</span>`)}
      ${row("When it's on a launch's page", `<span class="ap-hint">Sent, delivered, opened and clicked for each linked campaign, through your own MoEngage connector, only to read.</span>`)}</section>`;
  PAGES.claude = () => connHead("claude") + `
      ${row("Your connection", `<span class="ap-hint">${V1.sync && V1.sync.ai ? "Spotlight asks Claude as you, with your own claude.ai account. claude.ai asks you the first time." : "Not available in this view. Open Spotlight in claude.ai, signed in."}</span>`)}
      ${row("What it does here", `<span class="ap-hint">Rewrites one touchpoint's words, from its panel, and sums up the weekly report. You check each one before it's used.</span>`)}</section>`;
  PAGES.general = () => "";

  /* ── Linear, from a launch's Plan ── what its link is doing; it opens the launch's Linear dialog (v1linear.js). */
  V1.syncChip = (l) => {
    if (!l) return "";
    const link = S.lin && S.lin.links && S.lin.links[l.id], L = V1.lin || {}, live = L.live && L.live[l.id], err = L.err && L.err[l.id];
    if (!link) return V1.isMember && V1.isMember() ? "" : `<button class="ap-syncchip" data-act="v1LinOpen" data-id="${l.id}"><i class="off"></i>Linear · not linked</button>`;
    const kit = kitFor(l), n = kit.filter((k) => k.real).length;
    const say = err ? "can't be read" : !(V1.sync && V1.sync.mcp) ? "not available here" : live ? `${n} of ${kit.length} matched` : "reading…";
    return `<button class="ap-syncchip" data-act="v1LinOpen" data-id="${l.id}"><i class="${err ? "warn" : live ? "ok" : "off"}"></i>Linear · ${say}</button>`;
  };

  /* ── Results: how launches did ── */
  const seed = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return () => ((h = (h * 1103515245 + 12345) >>> 0) % 1000) / 1000; };
  const PAST = [
    { id: "past-teams", name: "Shared workspaces", icon: "🤝", day: 34, level: "Big launch", res: [["Knows what it does", 71, 60], ["Tried it in 7 days", 44, 40], ["Reached its success in 14 days", 31, 25], ["Came back in 14 days", 52, 50]] },
    { id: "past-mobile", name: "Mobile preview", icon: "📱", day: 21, level: "Feature", res: [["Knows what it does", 58, 60], ["Tried it in 7 days", 22, 30], ["Reached its success in 14 days", 14, 20], ["Came back in 14 days", 38, 45]] },
  ];
  V1.pastResults = EMPTY ? [] : PAST; // the launch page shows how a similar launch did, before this one has numbers
  const launched = () => LAUNCHES.filter((l) => RESULTS[l.id]);
  const statusOf = (ms) => { const done = ms.filter((m) => m.value != null); if (!done.length) return ["Collecting", ""]; return done.every((m) => m.value >= m.target) ? ["On target", "good"] : ["Below target", "bad"]; };
  const bar = (v, t) => `<span class="ap-bar"><i style="width:${Math.min(100, v || 0)}%" class="${v == null ? "" : v >= t ? "good" : "bad"}"></i><em style="left:${Math.min(100, t)}%"></em></span>`;
  V1.resStatus = statusOf; V1.resBar = bar; V1.resLaunched = launched;
  SCREENS.results = () => {
    if (!isV1()) return SCREENS.launches({ name: "launches" });
    const ls = launched(), rows = [...ls.map((l) => ({ l, ms: RESULTS[l.id].metrics, day: RESULTS[l.id].day, href: `#/l/${l.id}/results` })), ...(EMPTY ? [] : PAST.map((p) => ({ l: p, ms: p.res.map(([name, value, target]) => ({ name, value, target })), day: p.day, past: true })))];
    const st = rows.map((x) => statusOf(x.ms)[0]);
    return `<div class="page v1p">${V1.head({ title: "Results", meta: `How each launch did against its targets · ${EMPTY ? "targets are set; what people did isn't measured yet" : "example numbers"}` })}
      ${rows.length || true ? `<div class="ap-tiles"><span><b class="tnum">${rows.length}</b>${EMPTY ? "Measured" : "Launched"}</span><span><b class="tnum">${st.filter((s) => s === "On target").length}</b>On target</span><span><b class="tnum ${st.includes("Below target") ? "late-ink" : ""}">${st.filter((s) => s === "Below target").length}</b>Below target</span><span><b class="tnum">${st.filter((s) => s === "Collecting").length}</b>Still collecting</span></div>
      <section class="nl-card ap-res">${rows.length ? "" : `<div class="ap-rnone"><b>No results yet</b><span>How many people opened, tried or came back to a launch isn't measured yet: neither MoEngage nor PostHog feeds this page.</span></div>`}${rows.map((x) => { const [s, tone] = statusOf(x.ms); return `<${x.href ? `a href="${x.href}"` : "div"} class="ap-rr"><span class="tile sm">${x.l.icon}</span><span class="ap-rn"><b>${esc(x.l.name)}</b><span>Day ${x.day} since launch${x.past ? " · example" : ""}</span></span>
          <span class="ap-rms">${x.ms.slice(0, 3).map((m) => `<span class="ap-rm"><span>${esc(m.name)}</span><span class="ap-rmv">${bar(m.value, m.target)}<b class="tnum">${m.value == null ? "–" : m.value + "%"}</b></span></span>`).join("")}</span>${chip(s, tone)}</${x.href ? "a" : "div"}>`; }).join("")}</section>`
      : `<section class="nl-card ap-empty"><span class="ap-ic">${icon("chart", 18)}</span><b>No results yet</b><p>A launch's results start on its launch day: who knows what it does, who tried it and who came back, against its targets.</p></section>`}
    </div>`;
  };
  V1.resultsTab = (l) => {
    const d = launchDate(l), res = RESULTS[l.id], can = !isViewer();
    const targets = (S.tgt && S.tgt[l.id]) || [["Knows what it does", 60, "7 days"], ["Tried it in 7 days", 40, "7 days"], ["Came back in 14 days", 50, "14 days"]];
    // Before launch (27 Nov): the same tiles and cards it will fill, each empty with its target, so nothing moves on day one.
    if (!res) { const when = d ? fmtDay(d) : "launch day", t = (n) => (targets.find(([x]) => x === n) || [])[1];
      return `<p class="ap-note">${chip("Not measured yet")} Neither MoEngage nor PostHog feeds this page yet. The targets are kept for when they do.</p>
      <div class="ap-tiles">${[["People reached", "", ""], ["Opened", "", ""], ["Tried it in 7 days", "", `target ${t("Tried it in 7 days") ?? 40}%`], ["Came back in 14 days", "", `target ${t("Came back in 14 days") ?? 50}%`]].map(([n, , sub]) => `<span><b class="tnum faint">–</b>${n}${sub ? `<i>${sub}</i>` : ""}</span>`).join("")}</div>
      <div class="ap-two">
        <section class="nl-card ap-card2"><div class="ap-th"><span class="grow"><b>From hearing to using</b><span>Of everyone it was for</span></span></div>
          <div class="ap-funnel">${["Reached", "Opened", "Clicked", "Tried it", "Came back"].map((n) => `<div class="ap-fr"><span>${n}</span><span class="ap-fb"><i style="width:0"></i></span><b class="tnum faint">–</b></div>`).join("")}</div></section>
        <section class="nl-card ap-card2"><div class="ap-th"><span class="grow"><b>Its targets</b><span>From the playbook for its size${can ? "; change them for this launch" : ""}</span></span>${can ? `<button class="btn sm ghost" data-act="v1ApTgt" data-id="${l.id}">Edit targets</button>` : ""}</div>
          <div class="ap-tlist">${targets.map(([n, tv, by]) => `<span><b>${esc(n)}</b>${tv}% by ${by}</span>`).join("")}</div></section>
      </div>`; }
    const r = seed(l.id), kit = kitFor(l).filter((k) => !V1.cat(k).team);
    const reached = 48200, open = 52, click = 14, tried = res.metrics.find((m) => /7 days/.test(m.name)), kept = res.metrics.find((m) => /Came back/.test(m.name));
    const trend = [...Array(res.day)].map((_, i) => Math.round((tried.value || 0) * (1 - Math.exp(-(i + 1) / 3)) * (0.9 + r() * 0.2)));
    const W = 560, H = 120, max = Math.max(tried.target, ...trend) * 1.15, px = (i) => 24 + (i / Math.max(1, trend.length - 1)) * (W - 40), py = (v) => H - 20 - (v / max) * (H - 36);
    const tp = kit.slice(0, 8).map((k) => ({ k, sent: Math.round(8000 + r() * 30000), open: Math.round(30 + r() * 40), click: Math.round(4 + r() * 18), led: Math.round(2 + r() * 14) })).sort((a, b) => b.led - a.led);
    return `<p class="ap-note">${chip("Example numbers")} Day ${res.day} since launch · reach from MoEngage${S.conn && S.conn.moe !== "off" ? ` (last updated 18 Nov, <a href="#/settings/moengage">reconnect</a>)` : ""} · trying and coming back from PostHog, updated an hour ago</p>
      <div class="ap-tiles">${[["People reached", reached.toLocaleString("en-IN"), ""], ["Opened", `${open}%`, ""], ["Tried it in 7 days", `${tried.value}%`, `target ${tried.target}%`, tried.value < tried.target], ["Came back in 14 days", kept && kept.value != null ? `${kept.value}%` : "Collecting", kept ? `target ${kept.target}% · ready day 14` : ""]].map(([a, b, c, bad]) => `<span><b class="tnum ${bad ? "late-ink" : ""}">${b}</b>${a}${c ? `<i>${c}</i>` : ""}</span>`).join("")}</div>
      <div class="ap-two">
        <section class="nl-card ap-card2"><div class="ap-th"><span class="grow"><b>From hearing to using</b><span>Of everyone it was for</span></span></div>
          <div class="ap-funnel">${[["Reached", 100], ["Opened", open], ["Clicked", click + 10], ["Tried it", tried.value], ["Came back", kept && kept.value != null ? kept.value : null]].map(([n, v]) => `<div class="ap-fr"><span>${n}</span><span class="ap-fb"><i style="width:${v == null ? 0 : v}%"></i></span><b class="tnum">${v == null ? "Day 14" : v + "%"}</b></div>`).join("")}</div></section>
        <section class="nl-card ap-card2"><div class="ap-th"><span class="grow"><b>Tried it, day by day</b><span>Against the target of ${tried.target}% by day 7</span></span>${can ? `<button class="btn sm ghost" data-act="v1ApTgt" data-id="${l.id}">Edit targets</button>` : ""}</div>
          <svg class="ap-spark" viewBox="0 0 ${W} ${H}" role="img" aria-label="Tried it rises to ${trend[trend.length - 1]}% by day ${trend.length}"><line x1="24" x2="${W - 16}" y1="${py(tried.target)}" y2="${py(tried.target)}" class="tg"/><text x="${W - 16}" y="${py(tried.target) - 6}" text-anchor="end" class="tgl">Target ${tried.target}%</text><polyline class="ln" points="${trend.map((v, i) => `${px(i)},${py(v)}`).join(" ")}"/>${trend.map((v, i) => (i === trend.length - 1 ? `<circle cx="${px(i)}" cy="${py(v)}" r="4" class="pt"/><text x="${px(i) - 8}" y="${py(v) - 10}" text-anchor="end" class="vl">${v}%</text>` : "")).join("")}<text x="24" y="${H - 4}" class="ax">Day 1</text><text x="${W - 16}" y="${H - 4}" text-anchor="end" class="ax">Day ${trend.length}</text></svg></section>
      </div>
      <section class="nl-card ap-card2"><div class="ap-th"><span class="grow"><b>Which touchpoint worked</b><span>Clicked, then tried it within a day · open any one for its full report</span></span><span class="ap-th-acts"><button class="btn sm" data-act="v1ApOpen" data-tool="MoEngage" data-what="${esc(l.name)}'s campaigns">${icon("link", 14)} MoEngage</button><button class="btn sm" data-act="v1ApOpen" data-tool="PostHog" data-what="${esc(l.name)}'s feature events">${icon("link", 14)} PostHog</button></span></div>
        <div class="ap-tpt"><span class="h">Touchpoint</span><span class="h">Sent</span><span class="h">Opened</span><span class="h">Clicked</span><span class="h">Then tried it</span>
        ${tp.map((x, i) => `<span><button class="ap-ext" data-act="v1ApOpen" data-tool="MoEngage" data-what="${esc(x.k.name)}" aria-label="Open ${esc(x.k.name)} in MoEngage"><b>${esc(x.k.name)}</b>${icon("link", 12)}</button>${i === 0 ? ` ${chip("Best", "good")}` : ""}<i>${esc(V1.WHERE[V1.cat(x.k).where].name)}</i></span><span class="tnum">${x.sent.toLocaleString("en-IN")}</span><span class="tnum">${x.open}%</span><span class="tnum">${x.click}%</span><span class="tnum"><b>${x.led}%</b></span>`).join("")}</div></section>`;
  };
  // The full report lives in the tool it came from: reach and clicks in MoEngage, trying and coming back in
  // PostHog. With real campaigns tagged to the launch these open them; the playground's numbers are examples.
  ACT.v1ApOpen = (el) => { toast(`Opens ${el.dataset.what} in ${el.dataset.tool}. These are example numbers, so there's nothing to open yet.`); };
  S.tgt ||= {};
  V1.tgtDef = () => [["Knows what it does", 60, "7 days"], ["Tried it in 7 days", 40, "7 days"], ["Came back in 14 days", 50, "14 days"]];
  ACT.v1ApTgt = (el) => { const id = el.dataset.id; S.tgt[id] ||= [["Knows what it does", 60, "7 days"], ["Tried it in 7 days", 40, "7 days"], ["Came back in 14 days", 50, "14 days"]]; S.modal = { kind: "v1ApTgt", id }; };
  MODALS.v1ApTgt = (m) => `<div class="modal he-m" role="dialog" aria-modal="true" aria-label="Targets"><div class="modal-head"><div><b>Targets for ${esc(launchById(m.id).name)}</b><span>They start from the playbook's defaults for this size. Changing them here changes only this launch.</span></div><button class="btn sm" data-act="closeModal">Done</button></div>
      <div class="ap-form">${S.tgt[m.id].map(([n, t, by], i) => `<div class="ap-tg"><span class="grow"><b>${esc(n)}</b><span>by ${by}</span></span><span class="dr-step"><button class="btn sm icon" data-act="v1ApTg" data-id="${m.id}" data-i="${i}" data-by="-5" aria-label="Lower">${icon("minus", 14)}</button><b class="tnum">${t}%</b><button class="btn sm icon" data-act="v1ApTg" data-id="${m.id}" data-i="${i}" data-by="5" aria-label="Higher">${icon("plus", 14)}</button></span></div>`).join("")}</div></div>`;
  ACT.v1ApTg = (el) => { const r = S.tgt[el.dataset.id][+el.dataset.i]; r[1] = Math.max(5, Math.min(100, r[1] + +el.dataset.by)); toast("Target saved"); };

  /* ── States real data brings: offline, a change by someone else, loading, a page that isn't there, no permission ── */
  // Offline is a state to look at, not a setting (27 Nov): it lasts until a reload, and never shows on sample data.
  S.net = "on"; store.set("net", null);
  V1.banner = () => (S.net === "off" && EMPTY ? `<div class="ap-banner">${icon("wifi", 16)}<span><b>You're offline.</b> Changes are kept on this device and sync when you're back.</span></div>` : "") + (S.peer ? `<div class="ap-banner peer"><span class="ap-av sm">AM</span><span><b>Arjun Mehta</b> moved ${esc(S.peer)} to Fri 20 Nov a moment ago. You're seeing the new day.</span><button class="btn sm ghost" data-act="v1ApPeerOk">OK</button></div>` : "");
  ACT.v1ApPeerOk = () => { S.peer = null; };
  SCREENS.notfound = () => `<div class="page v1p">${V1.head({ title: "Page not found" })}<section class="nl-card ap-empty"><span class="ap-ic">${icon("search", 18)}</span><b>This page isn't here</b><p>The link may be old, or the launch was removed. Removed launches can be restored by an admin for 30 days.</p><a class="btn" href="#/launches">Go to the Overview</a></section></div>`;
  V1.noPermission = (what) => `<div class="page v1p">${V1.head({ title: what })}<section class="nl-card ap-empty"><span class="ap-ic">${icon("lock", 18)}</span><b>Only Editors and Admins can ${what === "New launch" ? "start a launch" : "open this"}</b><p>You're a Viewer. Ask an admin if you need to plan launches.</p><a class="btn" href="#/launches">Go to the Overview</a></section></div>`;
  const KNOWN = ["launches", "launch", "mine", "budget", "playbook", "how", "new", "settings", "results", "notfound", "system"];
  AFTER.push((r) => { if (isV1() && r && !KNOWN.includes(r.name) && location.hash) { location.hash = "#/notfound"; } });
  // The page draws the banners at the top of the content.
  AFTER.push(() => { if (!isV1()) return; const m = document.querySelector(".main > .page"); if (!m) return; const html = V1.banner(); let b = document.querySelector(".main > .ap-banners"); if (!html) { if (b) b.remove(); return; } if (!b) { b = document.createElement("div"); b.className = "ap-banners"; m.before(b); } if (b.innerHTML !== html) b.innerHTML = html; });
  V1.loading = () => { S.loadingDemo = true; render(); setTimeout(() => { S.loadingDemo = false; render(); }, 1600); };
  AFTER.push(() => { const m = document.querySelector(".main"); if (m) m.classList.toggle("ap-loading", !!S.loadingDemo); });
})();
