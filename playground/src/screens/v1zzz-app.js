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
    return { name: own || real || (EMPTY ? "You" : "Kruthivas"), email: sy.email || (real && !own ? "Signed in with claude.ai" : EMPTY ? "" : "kruthivas@emergent.sh") }; };
  V1.me = me;
  const ROLE_NAME = { admin: "Admin", editor: "Editor", member: "Viewer" };
  const EX = (x) => (EMPTY ? "" : x); // a made-up detail (who connected a tool, when) shows only with sample data on
  const chip = (label, tone = "") => `<span class="ap-chip ${tone}">${esc(label)}</span>`;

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
        <button class="ap-mi" data-act="v1SignOut" role="menuitem">${icon("logout", 16)}Sign out</button>
      </div>` : ""}
      <button class="ap-acct" data-act="v1Acct" aria-expanded="${S.acct}" aria-haspopup="menu"><span class="ap-av">${initials(m.name)}</span><span class="grow"><b class="ellipsis">${esc(m.name)}</b><span class="ellipsis">${esc(S.role && S.role !== "All teams" ? S.role : "No team")} · ${role}</span></span>${icon("chevD", 14)}</button>
    </div>`;
  };

  /* ── Settings ── */
  const TABS = [["profile", "Profile", "user"], ["notifications", "Notifications", "bell"], ["people", "People and roles", "users", true], ["connections", "Connections", "plug", true], ["general", "General", "gear", true]];
  const CONN = ["linear", "slack", "posthog", "moengage", "claude", "email"];
  S.set ||= { notif: {}, slack: store.get("slackOn") === true, invites: [], people: null, limits: { day: 1, week: 3 }, tz: "IST", map: {} };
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
  V1.setPages = PAGES; // Settings › Connections setup (10 Dec) draws some of these
  PAGES.profile = () => {
    const m = me();
    return `<section class="nl-card ap-card2">
      <div class="ap-prof"><span class="ap-av xl">${initials(m.name)}</span><span class="grow"><b>${esc(m.name)}</b><span>${esc(m.email)} · from your Google account</span></span><button class="btn" data-act="v1SignOut">${icon("logout", 16)} Sign out</button></div>
      ${row("Name", `<span class="nl-namef ev-in ap-in"><input class="nl-namei" data-in="v1ApName" value="${esc(S.me ? S.me.name : "")}" placeholder="${esc(m.name)}"></span>`, "How people see you on launches and events")}
      ${row("Team", `<span class="nl-namef ev-in ap-in ap-sel"><select class="nl-namei" data-in="v1Team">${V1.ROLES.filter((x) => x !== "All teams").map((x) => `<option ${x === S.role ? "selected" : ""}>${esc(x)}</option>`).join("")}</select>${icon("chevD", 13)}</span>`, "My items shows this team's work first")}
      ${row("What you mostly do", `<div class="ap-chips">${(V1.DOES || []).map(([v, n]) => `<button class="n3-chip ${S.me && S.me.does === v ? "on" : ""}" data-act="v1OnbDoes" data-v="${v}" ${v === "plan" && isViewer() ? "disabled" : ""}>${n}</button>`).join("")}</div>`, "Decides what you see first")}
      ${row("Role", `${chip(ROLE_NAME[S.pbRole] || "Admin")}<span class="ap-hint">${isAdmin() ? "You can change roles in People and roles." : "Set by the admins. Ask one to change it."}</span>`)}
    </section>`;
  };
  IN.v1ApName = (el) => { S.me.name = el.value.slice(0, 40); store.set("me", S.me); return true; };
  const NOTIF = [["due", "A touchpoint of yours is due in 2 days", true, false], ["late", "Something of yours is late", true, true], ["review", "Someone asks you to review", true, true], ["day", "Launch day for a launch you're on", false, true], ["weekly", "The weekly report, on Mondays", true, false], ["event", "An event is suggested", false, false, true]];
  PAGES.notifications = () => `<section class="nl-card ap-card2"><div class="ap-th"><span class="grow"><b>What you hear about</b><span>Pick where each one reaches you.</span></span><span class="ap-colh">Email</span><span class="ap-colh">Slack</span></div>
      ${NOTIF.filter((n) => !n[4] || isAdmin()).map(([k, t, e, s]) => { const v = S.set.notif[k] || { e, s }; return `<div class="ap-nr"><span class="grow">${esc(t)}</span><span class="ap-colc">${sw(v.e, "v1ApNotif", `data-k="${k}" data-c="e"`, `${t} by email`)}</span><span class="ap-colc">${S.set.slack ? sw(v.s, "v1ApNotif", `data-k="${k}" data-c="s"`, `${t} in Slack`) : `<span class="ap-hint">Not connected</span>`}</span></div>`; }).join("")}
    </section>`;
  IN.v1ApNotif = (el) => { const k = el.dataset.k, d = NOTIF.find((n) => n[0] === k); const v = (S.set.notif[k] ||= { e: d[2], s: d[3] }); v[el.dataset.c] = el.checked; toast("Saved"); return true; };
  const SAMPLE_PEOPLE = () => [
    ["Kruthivas", "kruthivas", "Design", "admin", "Now"], ["Priya Shah", "priya.shah", "Marketing", "editor", "Today"], ["Arjun Mehta", "arjun.mehta", "ToF pod", "editor", "2 hours ago"], ["Sara Kim", "sara.kim", "Feature's pod", "editor", "Yesterday"],
    ["Dev Patel", "dev.patel", "Support", "member", "Today"], ["Lena Fischer", "lena.fischer", "Design", "member", "3 days ago"], ["Omar Haddad", "omar.haddad", "Business and product", "editor", "Today"],
    ["Mei Lin", "mei.lin", "Marketing", "editor", "Last week"], ["Tom Becker", "tom.becker", "ToF pod", "member", "Never signed in"],
  ].map(([n, e, t, r, a]) => ({ n, e: `${e}@emergent.sh`, t, r, a }));
  // An empty workspace starts with only you in it; the example team is for sample data.
  const PEOPLE = () => (S.set.people ||= EMPTY ? [{ n: me().name, e: me().email, t: S.role && S.role !== "All teams" ? S.role : "Marketing", r: S.pbRole || "admin", a: "Now" }] : SAMPLE_PEOPLE());
  V1.people = PEOPLE; // who can lead a launch, who keeps the playbook
  PAGES.people = () => {
    const ps = PEOPLE(), q = (S.set.pq || "").toLowerCase(), list = ps.filter((p) => !q || p.n.toLowerCase().includes(q) || p.t.toLowerCase().includes(q));
    const count = (r) => ps.filter((p) => p.r === r).length;
    return `<section class="nl-card ap-card2">
      <div class="ap-th"><span class="grow"><b>${plural(ps.length, "person", "people")}</b><span>${plural(count("admin"), "admin")} · ${plural(count("editor"), "editor")} · ${plural(count("member"), "viewer")}</span></span>
        <span class="nl-namef ev-in ap-search">${icon("search", 14)}<input class="nl-namei" data-in="v1ApPq" value="${esc(S.set.pq || "")}" placeholder="Find someone"></span>
        <button class="btn primary" data-act="v1ApInvite">${icon("plus", 15)} Invite</button></div>
      <div class="ap-roles">${[["Admin", "Runs the whole tool: playbook, rules, people, connections"], ["Editor", "Adds and runs launches, adds events"], ["Viewer", "Sees launches, the calendar and their team's items"]].map(([a, b]) => `<span><b>${a}</b>${b}</span>`).join("")}</div>
      ${list.map((p, i) => `<div class="ap-pr"><span class="ap-av">${initials(p.n)}</span><span class="grow"><b>${esc(p.n)}${p.e === me().email ? ` <span class="ap-you">You</span>` : ""}</b><span>${esc(p.e)} · ${esc(p.t)}</span></span><span class="ap-last">${esc(p.a)}</span>
        <span class="nl-namef ev-in ap-sel ap-rsel"><select class="nl-namei" data-in="v1ApRole" data-i="${ps.indexOf(p)}" ${p.e === me().email ? "disabled" : ""} aria-label="Role for ${esc(p.n)}">${["admin", "editor", "member"].map((r) => `<option value="${r}" ${p.r === r ? "selected" : ""}>${ROLE_NAME[r]}</option>`).join("")}</select>${icon("chevD", 13)}</span>
        <button class="btn sm ghost" data-act="v1ApRemove" data-i="${ps.indexOf(p)}" ${p.e === me().email ? "disabled" : ""} aria-label="Remove ${esc(p.n)}">Remove</button></div>`).join("") || `<p class="ap-hint ap-pad">Nobody matches “${esc(S.set.pq)}”.</p>`}
      ${S.set.invites.length ? `<div class="ap-sub">Invited, not signed in yet</div>${S.set.invites.map((v, i) => `<div class="ap-pr"><span class="ap-av ghost">${icon("inbox", 14)}</span><span class="grow"><b>${esc(v.e)}</b><span>${ROLE_NAME[v.r]} · ${esc(v.t)} · invited today</span></span><button class="btn sm ghost" data-act="v1ApUninvite" data-i="${i}">Cancel invite</button></div>`).join("")}` : ""}
    </section>`;
  };
  IN.v1ApPq = (el) => { S.set.pq = el.value; return true; };
  IN.v1ApRole = (el) => { const p = PEOPLE()[+el.dataset.i]; const was = p.r; p.r = el.value; toast(`${p.n} is now ${ROLE_NAME[p.r]} (was ${ROLE_NAME[was]})`, { act: "v1ApRoleUndo", label: "Undo" }); S.set.undoRole = { i: +el.dataset.i, r: was }; return true; };
  ACT.v1ApRoleUndo = () => { const u = S.set.undoRole; if (u) { PEOPLE()[u.i].r = u.r; toast("Role change undone"); } };
  ACT.v1ApRemove = (el) => { S.modal = { kind: "v1ApRemove", i: +el.dataset.i }; };
  MODALS.v1ApRemove = (m) => { const p = PEOPLE()[m.i]; return `<div class="modal he-m" role="dialog" aria-modal="true" aria-label="Remove ${esc(p.n)}"><div class="modal-head"><div><b>Remove ${esc(p.n)}?</b><span>They lose access straight away. Their launches, history and comments stay.</span></div><button class="btn sm" data-act="closeModal">Keep</button></div><div class="he-acts"><span class="grow"></span><button class="btn primary ap-danger" data-act="v1ApRemoveYes" data-i="${m.i}">Remove</button></div></div>`; };
  ACT.v1ApRemoveYes = (el) => { const ps = PEOPLE(), p = ps.splice(+el.dataset.i, 1)[0]; S.modal = null; toast(`${p.n} removed`, { act: "v1ApRemoveUndo", label: "Undo" }); S.set.undoRemove = { i: +el.dataset.i, p }; };
  ACT.v1ApRemoveUndo = () => { const u = S.set.undoRemove; if (u) { PEOPLE().splice(u.i, 0, u.p); toast(`${u.p.n} is back`); } };
  ACT.v1ApInvite = () => { S.set.inv = { e: "", r: "member", t: "Marketing" }; // everyone joins as a Viewer; an admin raises them (10 Dec)
  S.modal = { kind: "v1ApInvite" }; };
  MODALS.v1ApInvite = () => { const v = S.set.inv; const bad = v.e && !/^[^@\s]+@emergent\.sh$/i.test(v.e.trim());
    return `<div class="modal he-m" role="dialog" aria-modal="true" aria-label="Invite someone"><div class="modal-head"><div><b>Invite someone</b><span>They get an email and sign in with Google.</span></div><button class="btn sm" data-act="closeModal">Cancel</button></div>
      <div class="ap-form"><label class="ev-f"><span class="ap-fl">Email</span><span class="nl-namef ev-in ap-in ${bad ? "ap-bad" : ""}"><input class="nl-namei" data-in="v1ApInvE" value="${esc(v.e)}" placeholder="name@emergent.sh" autocomplete="off"></span>${bad ? `<span class="ap-err">Use an emergent.sh address</span>` : ""}</label>
        <div class="ev-f"><span class="ap-fl">Role</span><div class="ap-chips">${["member", "editor", "admin"].map((r) => `<button class="n3-chip ${v.r === r ? "on" : ""}" data-act="v1ApInvR" data-v="${r}">${ROLE_NAME[r]}</button>`).join("")}</div></div>
        <label class="ev-f"><span class="ap-fl">Team</span><span class="nl-namef ev-in ap-in ap-sel"><select class="nl-namei" data-in="v1ApInvT">${V1.ROLES.filter((x) => x !== "All teams").map((x) => `<option ${x === v.t ? "selected" : ""}>${esc(x)}</option>`).join("")}</select>${icon("chevD", 13)}</span></label></div>
      <div class="he-acts"><span class="grow"></span><button class="btn primary" data-act="v1ApInvSend" ${!v.e || bad ? "disabled" : ""}>Send invite</button></div></div>`; };
  IN.v1ApInvE = (el) => { S.set.inv.e = el.value; return true; };
  IN.v1ApInvT = (el) => { S.set.inv.t = el.value; };
  ACT.v1ApInvR = (el) => { S.set.inv.r = el.dataset.v; };
  ACT.v1ApInvSend = () => { const v = S.set.inv; S.set.invites.push({ ...v, e: v.e.trim() }); S.modal = null; toast(`Invite sent to ${v.e.trim()}`); };
  ACT.v1ApUninvite = (el) => { const v = S.set.invites.splice(+el.dataset.i, 1)[0]; toast(`Invite to ${v.e} cancelled`); };

  /* Connections: one card each, its state in words, and a page of its own. */
  const CONNS = () => ({
    linear: { name: "Linear", ic: "link", what: "Each touchpoint becomes an issue for its team; status comes back.", st: S.conn && S.conn.linear === "off" ? ["Not connected", "bad"] : ["Connected", "good"], by: EX("Omar Haddad · 12 Nov") },
    slack: { name: "Slack", ic: "chat", what: "Launch day posts, nudges, the weekly report.", st: S.set.slack ? ["Connected", "good"] : ["Not connected", ""], by: S.set.slack ? `${me().name} · today` : "" },
    posthog: { name: "PostHog", ic: "chart", what: "Who tried the feature and who kept using it.", st: S.set.ph === "off" ? ["Not connected", ""] : ["Connected", "good"], by: EX("Omar Haddad · 10 Nov") },
    moengage: { name: "MoEngage", ic: "inbox", what: "Sent, opened and clicked, for each touchpoint.", st: S.conn && S.conn.moe === "off" ? ["Not connected", ""] : ["Needs reconnecting", "warn"], by: EX("Arjun Mehta · 2 Oct") },
    claude: { name: "Claude", ic: "sparkle", what: "Ask Claude about launches, what's due and results.", st: ["On for everyone", "good"], by: EX("4 people connected") },
  });
  PAGES.connections = () => `<div class="ap-grid">${Object.entries(CONNS()).map(([k, c]) => `<a class="nl-card ap-conn" href="#/settings/${k}"><span class="ap-cic">${icon(c.ic, 18)}</span><span class="grow"><b>${c.name}</b><span>${esc(c.what)}</span></span>${chip(c.st[0], c.st[1])}${c.by ? `<span class="ap-by">${esc(c.by)}</span>` : ""}</a>`).join("")}</div>`;
  const connHead = (k, extra = "") => { const c = CONNS()[k]; return `<a class="ap-back" href="#/settings/connections">${icon("chevL", 14)} Connections</a><section class="nl-card ap-card2"><div class="ap-prof"><span class="ap-cic lg">${icon(c.ic, 20)}</span><span class="grow"><b>${c.name}</b><span>${esc(c.what)}</span></span>${chip(c.st[0], c.st[1])}${extra}</div>`; };
  const SPOT_TEAMS = ["ToF pod", "Feature's pod", "Marketing", "Support", "Design", "Business and product"];
  const LIN_TEAMS = ["Growth EN", "Wingman", "Conversion", "Customer Success", "Design", "Operations"];
  PAGES.linear = () => connHead("linear", `<button class="btn sm ghost" data-act="v1ApSyncNow">Sync now</button>`) + `
      ${row("Workspace", "Emergent · connected by Omar Haddad on 12 Nov")}
      ${row("Last sync", `2 minutes ago · <b>146 issues</b> in sync across 9 launches${S.set.syncErr === false ? "" : ` · <span class="late-ink">1 failed</span> <button class="linkish" data-act="v1ApSyncOpen">See it</button>`}`)}
      <div class="ap-sub">Teams</div><p class="ap-hint ap-pad">Each Spotlight team's touchpoints become issues in this Linear team.</p>
      ${SPOT_TEAMS.map((t, i) => row(t, `<span class="nl-namef ev-in ap-sel ap-in"><select class="nl-namei" data-in="v1ApMap" data-k="${esc(t)}">${LIN_TEAMS.map((x) => `<option ${(S.set.map[t] || LIN_TEAMS[i]) === x ? "selected" : ""}>${x}</option>`).join("")}</select>${icon("chevD", 13)}</span>`)).join("")}
      <div class="ap-sub">What stays in sync</div>
      <ul class="ap-list"><li><b>Create a launch</b> → a Linear project and one issue per touchpoint, due when it has to be ready</li><li><b>Change the day</b> → every issue's due date moves</li><li><b>Remove a touchpoint</b> → its issue is cancelled, not deleted</li><li><b>Status in Linear</b> → shows on the touchpoint within seconds</li><li><b>Both changed</b> → Spotlight asks which one to keep</li></ul>
      <div class="ap-danger-row"><span class="grow"><b>Disconnect Linear</b><span>Issues stay in Linear; Spotlight stops updating them.</span></span><button class="btn ap-danger-ghost" data-act="v1ApDisc" data-k="linear">Disconnect</button></div></section>`;
  IN.v1ApMap = (el) => { S.set.map[el.dataset.k] = el.value; toast("Team mapping saved"); return true; };
  ACT.v1ApSyncNow = () => { toast("Synced with Linear just now"); };
  ACT.v1ApDisc = (el) => { S.modal = { kind: "v1ApDisc", k: el.dataset.k }; };
  MODALS.v1ApDisc = (m) => `<div class="modal he-m" role="dialog" aria-modal="true" aria-label="Disconnect"><div class="modal-head"><div><b>Disconnect ${CONNS()[m.k].name}?</b><span>Spotlight stops reading and writing to it for everyone. You can connect it again any time.</span></div><button class="btn sm" data-act="closeModal">Keep it</button></div><div class="he-acts"><span class="grow"></span><button class="btn primary ap-danger" data-act="v1ApDiscYes" data-k="${m.k}">Disconnect</button></div></div>`;
  ACT.v1ApDiscYes = (el) => { const k = el.dataset.k; if (k === "slack") { S.set.slack = false; store.set("slackOn", false); } if (k === "linear") S.conn.linear = "off"; if (k === "moengage") S.conn.moe = "off"; if (k === "posthog") S.set.ph = "off"; S.modal = null; toast(`${CONNS()[k].name} disconnected`); };
  const SLACK_MSGS = [["launchday", "Launch day post", "#launches", "Today: Team workspaces goes out at 10 am. 9 touchpoints, 8 ready. Launch email still in review (ToF pod)."], ["nudge", "Nudges", "Each team's channel", "@ToF pod: Teaser card for Social Media Agent is 2 days late. Open in Spotlight."], ["weekly", "Weekly report", "#launches", "This week: 3 launches. 2 late items. Connectors is below target on Tried it in 7 days (31% of 40%)."], ["asks", "Asks for admins", "Direct message", "Arjun suggested an event: Partner webinar, 9 Dec. Approve or turn down."]];
  PAGES.slack = () => connHead("slack", S.set.slack ? "" : `<button class="btn primary" data-act="v1ApSlackOn">Connect Slack</button>`) + (S.set.slack ? `
      ${row("Workspace", "emergent.slack.com · connected today")}
      <div class="ap-sub">Messages</div>
      ${SLACK_MSGS.map(([k, n, ch, txt]) => `<div class="ap-slack"><div class="ap-sl-h"><span class="grow"><b>${n}</b><span>${ch}</span></span>${sw(S.set["sl_" + k] !== false, "v1ApSl", `data-k="${k}"`, n)}</div><div class="ap-bubble"><span class="ap-bot">${LOGO(14)}</span><span><b>Spotlight</b> <i>app</i><br>${esc(txt)}</span></div></div>`).join("")}
      <div class="ap-danger-row"><span class="grow"><b>Disconnect Slack</b><span>No more messages from Spotlight.</span></span><button class="btn ap-danger-ghost" data-act="v1ApDisc" data-k="slack">Disconnect</button></div>` : `<div class="ap-empty in"><p>Connect Slack to get launch day posts, nudges in each team's channel and the weekly report. You choose which ones after connecting. A Slack admin may need to approve the app.</p></div>`) + `</section>`;
  ACT.v1ApSlackOn = () => { S.set.slack = true; store.set("slackOn", true); toast("Slack connected"); };
  IN.v1ApSl = (el) => { S.set["sl_" + el.dataset.k] = el.checked; toast("Saved"); return true; };
  PAGES.posthog = () => connHead("posthog") + `
      ${row("Project", "Emergent production · events from the app")}
      ${row("How a launch is measured", "Each launch names its feature's event (for example <code>workspace_created</code>). Spotlight counts the people who did it after launch day.")}
      ${row("What Spotlight shows", "Tried it in 7 and 28 days · came back in week 1 to 4 · which touchpoint led to trying it")}
      ${row("Refreshes", "Every hour; Results say when they were last updated")}
      <div class="ap-danger-row"><span class="grow"><b>Disconnect PostHog</b><span>Results stop updating; what's there stays.</span></span><button class="btn ap-danger-ghost" data-act="v1ApDisc" data-k="posthog">Disconnect</button></div></section>`;
  PAGES.moengage = () => connHead("moengage", `<button class="btn primary" data-act="v1ApMoeFix">Reconnect</button>`) + `
      <div class="ap-warn">${icon("clock", 16)}<span><b>The MoEngage key expired on 18 Nov.</b> Results since then show the last numbers we had. Reconnect to bring them up to date.</span></div>
      ${row("Matching campaigns", "Campaigns tagged <code>spotlight:&lt;launch&gt;</code> count toward that launch. 12 campaigns matched this month.")}
      ${row("What Spotlight shows", "Sent, delivered, opened and clicked, for each touchpoint; messages per person per week")}
      <div class="ap-danger-row"><span class="grow"><b>Disconnect MoEngage</b><span>Reach stops updating.</span></span><button class="btn ap-danger-ghost" data-act="v1ApDisc" data-k="moengage">Disconnect</button></div></section>`;
  ACT.v1ApMoeFix = () => { toast("MoEngage reconnected"); S.conn.moe = "real"; };
  PAGES.claude = () => connHead("claude") + `
      <div class="ap-sub">Use Spotlight from Claude</div>
      <ol class="ap-steps"><li>In Claude, open <b>Settings › Connectors › Add</b>.</li><li>Paste the Spotlight address: <span class="ap-code">https://spotlight.emergent.sh/mcp</span> <button class="btn sm ghost" data-act="v1ApCopy">Copy</button></li><li>Sign in with your emergent.sh Google account. Claude sees only what your role can see.</li></ol>
      <div class="ap-sub">Try asking</div>
      <div class="ap-chips ap-ask">${["What's launching this week?", "What's late for Marketing?", "How did Connectors do against its targets?", "Is 25 Nov a good day for a feature launch?", "Draft a launch for Team workspaces on 15 Dec"].map((q) => `<span class="ap-q">${esc(q)}</span>`).join("")}</div>
      <p class="ap-hint ap-pad">Reading works for everyone. Drafting a launch needs Editor or Admin, and still waits for you to review it in Spotlight.</p>
      ${isAdmin() ? `<div class="ap-sub">Connected</div>${[["Priya Shah", "Today"], ["Arjun Mehta", "Yesterday"], ["Sara Kim", "18 Nov"], ["Omar Haddad", "15 Nov"]].map(([n, w]) => `<div class="ap-pr"><span class="ap-av">${initials(n)}</span><span class="grow"><b>${n}</b><span>Last used ${w}</span></span><button class="btn sm ghost" data-act="v1ApRevoke">Revoke</button></div>`).join("")}` : ""}</section>`;
  ACT.v1ApCopy = () => { try { navigator.clipboard.writeText("https://spotlight.emergent.sh/mcp"); } catch {} toast("Address copied"); };
  ACT.v1ApRevoke = () => { toast("Access revoked; they can connect again"); };
  PAGES.general = () => `<section class="nl-card ap-card2">
      ${row("Workspace", "Emergent", "Shown on sign in and in emails")}
      ${row("Messages per person", `<span class="ap-inline">${[["day", "a day"], ["week", "a week"]].map(([k, n]) => `<span class="dr-step"><button class="btn sm icon" data-act="v1ApLim" data-k="${k}" data-by="-1" aria-label="Fewer">${icon("minus", 14)}</button><b class="tnum">${S.set.limits[k]}</b><button class="btn sm icon" data-act="v1ApLim" data-k="${k}" data-by="1" aria-label="More">${icon("plus", 14)}</button></span><span class="ap-hint">${n}</span>`).join("")}</span>`, "The message budget and the launch day check use these")}
      ${row("Default launch time", `<span class="ap-hint">10 am, ${esc(S.set.tz)}. Each launch can change it.</span>`)}
      ${row("Data", `<span class="ap-hint">Spotlight keeps every launch's history. Removed launches can be restored for 30 days.</span>`)}
    </section>`;
  ACT.v1ApLim = (el) => { const k = el.dataset.k; S.set.limits[k] = Math.max(1, Math.min(k === "day" ? 3 : 7, S.set.limits[k] + +el.dataset.by)); toast("Saved"); };

  /* ── Linear sync, from a launch's Plan ── */
  ACT.v1ApSyncOpen = () => { S.modal = { kind: "v1ApSync" }; };
  MODALS.v1ApSync = () => `<div class="modal ap-sync" role="dialog" aria-modal="true" aria-label="Linear sync"><div class="modal-head"><div><b>Linear sync</b><span>Spotlight and Linear, checked every few seconds.</span></div><button class="btn sm" data-act="closeModal">Close</button></div>
      <div class="ap-stats3"><span><b class="tnum">18</b>In sync</span><span><b class="tnum ${S.set.conflict === false ? "" : "warn-ink"}">${S.set.conflict === false ? 0 : 1}</b>Changed in both</span><span><b class="tnum ${S.set.syncErr === false ? "" : "late-ink"}">${S.set.syncErr === false ? 0 : 1}</b>Failed</span></div>
      ${S.set.conflict === false ? "" : `<div class="ap-cf"><span class="grow"><b>Launch email: due date changed in both</b><span>Spotlight says <b>Thu 19 Nov</b> (Priya, 10:12) · Linear says <b>Fri 20 Nov</b> (Arjun, 10:14)</span></span><button class="btn sm" data-act="v1ApKeep" data-v="Spotlight">Keep Spotlight's</button><button class="btn sm" data-act="v1ApKeep" data-v="Linear">Keep Linear's</button></div>`}
      ${S.set.syncErr === false ? "" : `<div class="ap-cf bad"><span class="grow"><b>Viral piece for reach: couldn't create the issue</b><span>Linear said the Marketing team doesn't exist. Check the team mapping.</span></span><a class="btn sm" href="#/settings/linear">Team mapping</a><button class="btn sm" data-act="v1ApRetry">Retry</button></div>`}
      <div class="ap-sub">Recent</div>
      <ul class="ap-log">${[["10:14", "Arjun Mehta in Linear", "Teaser card moved to In review"], ["10:12", "Priya Shah", "Launch day moved to Thu 19 Nov: 18 due dates updated"], ["Yesterday", "Spotlight", "Created the project and 19 issues"]].map(([t, w, x]) => `<li><span class="tnum">${t}</span><span><b>${w}</b> · ${x}</span></li>`).join("")}</ul></div>`;
  ACT.v1ApKeep = (el) => { S.set.conflict = false; toast(`Kept ${el.dataset.v}'s date; the other side is updated`); };
  ACT.v1ApRetry = () => { S.set.syncErr = false; toast("Issue created in Linear"); };
  V1.syncChip = () => `<button class="ap-syncchip" data-act="v1ApSyncOpen"><i class="${S.set.syncErr === false && S.set.conflict === false ? "ok" : "warn"}"></i>Linear · ${S.set.syncErr === false && S.set.conflict === false ? "in sync" : "2 need you"}</button>`;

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
    return `<div class="page v1p">${V1.head({ title: "Results", meta: `How each launch did against its targets · ${EMPTY ? "nothing launched yet" : "example numbers"} · MoEngage and PostHog` })}
      ${rows.length || true ? `<div class="ap-tiles"><span><b class="tnum">${rows.length}</b>Launched</span><span><b class="tnum">${st.filter((s) => s === "On target").length}</b>On target</span><span><b class="tnum ${st.includes("Below target") ? "late-ink" : ""}">${st.filter((s) => s === "Below target").length}</b>Below target</span><span><b class="tnum">${st.filter((s) => s === "Collecting").length}</b>Still collecting</span></div>
      <section class="nl-card ap-res">${rows.length ? "" : `<div class="ap-rnone"><b>No launch is out yet</b><span>A launch's results start on its launch day: who knows what it does, who tried it and who came back, against its targets.</span></div>`}${rows.map((x) => { const [s, tone] = statusOf(x.ms); return `<${x.href ? `a href="${x.href}"` : "div"} class="ap-rr"><span class="tile sm">${x.l.icon}</span><span class="ap-rn"><b>${esc(x.l.name)}</b><span>Day ${x.day} since launch${x.past ? " · example" : ""}</span></span>
          <span class="ap-rms">${x.ms.slice(0, 3).map((m) => `<span class="ap-rm"><span>${esc(m.name)}</span><span class="ap-rmv">${bar(m.value, m.target)}<b class="tnum">${m.value == null ? "–" : m.value + "%"}</b></span></span>`).join("")}</span>${chip(s, tone)}</${x.href ? "a" : "div"}>`; }).join("")}</section>`
      : `<section class="nl-card ap-empty"><span class="ap-ic">${icon("chart", 18)}</span><b>No results yet</b><p>A launch's results start on its launch day: who knows what it does, who tried it and who came back, against its targets.</p></section>`}
    </div>`;
  };
  V1.resultsTab = (l) => {
    const d = launchDate(l), res = RESULTS[l.id], can = !isViewer();
    const targets = (S.tgt && S.tgt[l.id]) || [["Knows what it does", 60, "7 days"], ["Tried it in 7 days", 40, "7 days"], ["Came back in 14 days", 50, "14 days"]];
    // Before launch (27 Nov): the same tiles and cards it will fill, each empty with its target, so nothing moves on day one.
    if (!res) { const when = d ? fmtDay(d) : "launch day", t = (n) => (targets.find(([x]) => x === n) || [])[1];
      return `<p class="ap-note">${chip("Not started")} Numbers start ${d ? `on ${when}` : "on launch day"}: reach from MoEngage, trying and coming back from PostHog.</p>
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
  const KNOWN = ["launches", "launch", "mine", "budget", "playbook", "how", "new", "settings", "results", "notfound"];
  AFTER.push((r) => { if (isV1() && r && !KNOWN.includes(r.name) && location.hash) { location.hash = "#/notfound"; } });
  // The page draws the banners at the top of the content.
  AFTER.push(() => { if (!isV1()) return; const m = document.querySelector(".main > .page"); if (!m) return; const html = V1.banner(); let b = document.querySelector(".main > .ap-banners"); if (!html) { if (b) b.remove(); return; } if (!b) { b = document.createElement("div"); b.className = "ap-banners"; m.before(b); } if (b.innerHTML !== html) b.innerHTML = html; });
  V1.loading = () => { S.loadingDemo = true; render(); setTimeout(() => { S.loadingDemo = false; render(); }, 1600); };
  AFTER.push(() => { const m = document.querySelector(".main"); if (m) m.classList.toggle("ap-loading", !!S.loadingDemo); });
})();
