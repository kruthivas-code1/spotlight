/* ── People: one list for everyone (10 Dec) ──
   Settings used to show two lists: who has access (signed in, with a role) and who can lead a launch (names an admin
   added). They were the same people twice. Now there is one table: everyone, their team, their role and when they were
   last in Spotlight, someone added but not signed in yet included. The counts on top filter it, like a workspace's
   members page. Everyone sees it; anyone but a viewer adds people; only admins change a role or a team, or remove
   someone. A person added here joins as a Viewer unless an admin picks a role. */
(() => {
  const P = V1.setPages;
  if (!P || !V1.people) return;
  const RN = { admin: "Admin", editor: "Member", member: "Viewer" }; // 11 Dec: Editor reads as Member
  const RD = { admin: "Runs the whole tool: playbook, rules, people, connections", editor: "Starts launches and runs the ones they own; works on their own team's tasks", member: "Sees everything and can comment; changes nothing" };
  // The role you really have (or View as): pages draw as an admin's and the grey rule disables the rest, so read it here.
  const role = () => (V1.role ? V1.role() : S.pbRole);
  const admin = () => role() === "admin" || !!(V1.can && V1.can("people")); // 12 Dec: or switched on for them
  const myEmail = () => ((V1.me && V1.me()) || {}).email || "kruthivas@emergent.sh";
  const TEAMS = () => V1.ROLES.filter((x) => x !== "All teams");
  const nameOf = (e) => e.split("@")[0].split(/[._-]/).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
  const ini = (n) => (n || "?").split(/\s+/).map((x) => x[0]).slice(0, 2).join("").toUpperCase();
  S.pp ||= { q: "", f: "all", team: "" };

  // Everyone in one list: the people (signed in, or added and waiting) and invites made from a launch's collaborators.
  const all = () => {
    S.set.invites ||= [];
    const ps = V1.people().map((p, i) => ({ ...p, i, pending: p.pending || /never/i.test(p.a || "") }));
    const seen = new Set(ps.map((p) => (p.e || "").toLowerCase()));
    const inv = S.set.invites.map((v, j) => ({ n: v.n || nameOf(v.e), e: v.e, t: v.t, r: v.r, j, pending: true })).filter((v) => !seen.has((v.e || "").toLowerCase()));
    return [...ps, ...inv];
  };
  const FILTERS = [["all", "All", () => true], ["admin", "Admins", (p) => p.r === "admin"], ["editor", "Members", (p) => p.r === "editor"], ["member", "Viewers", (p) => p.r === "member"], ["pending", "Not signed in", (p) => p.pending]];

  // A quiet picker: plain text with a chevron, a fill only on hover or focus, so the list reads as a list, not a form.
  const sel = (inAct, data, val, opts, label, off, cls = "pp-sel") => `<span class="${cls}"><select data-in="${inAct}" ${data} aria-label="${esc(label)}" ${off ? "disabled" : ""}>${opts.map(([v, n]) => `<option value="${esc(v)}" ${v === val ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>${icon("chevD", 12)}</span>`;

  function page() {
    const ps = all(), adm = admin(), me = myEmail().toLowerCase();
    const f = FILTERS[0], q = S.pp.q.trim().toLowerCase();
    const list = ps.filter(f[2]).filter((p) => !S.pp.team || p.t === S.pp.team).filter((p) => !q || `${p.n} ${p.e} ${p.t}`.toLowerCase().includes(q));
    const bar = `<div class="pp-bar">
      <span class="nl-namef ev-in ap-search pp-q">${icon("search", 14)}<input class="nl-namei" data-in="ppQ" value="${esc(S.pp.q)}" placeholder="Find someone" aria-label="Find someone"></span></div>`;
    const row = (p) => {
      const you = (p.e || "").toLowerCase() === me, key = p.j != null ? `data-j="${p.j}"` : `data-i="${p.i}"`;
      const status = p.pending ? `<span class="pp-wait">Not signed in yet</span>` : `<span class="pp-last">${esc(p.a || "")}</span>`;
      const role = adm && !you ? sel(p.j != null ? "ppInvRole" : "v1ApRole", key, p.r, Object.entries(RN), `Role for ${p.n}`) : `<span class="pp-rv">${RN[p.r] || "Viewer"}</span>`;
      const team = adm ? sel("ppTeam", key, p.t, [...(TEAMS().includes(p.t) ? [] : [[p.t || "", p.t || "No team yet"]]), ...TEAMS().map((t) => [t, t])], `Team for ${p.n}`) : `<span class="pp-rv">${esc(p.t || "No team yet")}</span>`;
      const act = adm && !you ? (p.j != null ? `<button class="btn sm ghost" data-act="v1ApUninvite" ${key}>Cancel invite</button>` : `<button class="btn sm ghost pp-rm" data-act="v1ApRemove" ${key} aria-label="Remove ${esc(p.n)}">Remove</button>`) : "";
      return `<div class="pp-r" role="row"><span class="pp-c pp-who" role="cell" ${p.j == null ? `data-act="ppPeek" data-i="${p.i}" tabindex="0" aria-label="Open ${esc(p.n)}"` : ""}><span class="ap-av ${p.pending ? "ghost" : ""}">${ini(p.n)}</span><span class="pp-nm"><b><span class="ellipsis">${esc(p.n)}</span>${you ? `<span class="ap-you">You</span>` : ""}${V1.extraOf && V1.extraOf(p) ? `<span class="ap-you pp-xa">+${V1.extraOf(p)} access</span>` : ""}</b><span class="ellipsis">${esc(p.e || "")}</span></span></span>
        <span class="pp-c" role="cell">${team}</span><span class="pp-c" role="cell">${role}</span><span class="pp-c" role="cell">${status}</span><span class="pp-c pp-act" role="cell">${act}</span></div>`;
    };
    const none = `<div class="pp-none"><b>Nobody here</b><span>${q ? `No one matches “${esc(S.pp.q)}”.` : "No one in this group yet."}</span><button class="btn sm" data-act="ppClear">Show everyone</button></div>`;
    // 12 Dec: the Connections page's layout. One card, its title and line on the left and the actions on the right,
    // then a line with the search and the count, then each person as an item row like each tool there.
    const waiting = ps.filter((p) => p.pending).length;
    return `<section class="nl-card cx-top pp pp2">
      <header class="cx-th"><span class="grow"><b class="t-section">People and roles</b><span>Everyone on Spotlight. Anyone with an @emergent.sh Google account signs in with the link.</span></span>
        <button class="btn" data-act="v1ApLink">${icon("link", 15)} Copy link</button><button class="btn primary" data-act="ppAdd">${icon("plus", 15)} Add person</button></header>
      <div class="pp2-bar">${bar}<span class="cx-pn">${plural(ps.length, "person", "people")}${waiting ? ` · ${waiting} not signed in yet` : ""}</span></div>
      <div class="pp-t" role="table" aria-label="People"><div class="pp-r pp-th" role="row"><span role="columnheader">Name</span><span role="columnheader">${sel("ppTeamF", "", S.pp.team, [["", "Team"], ...TEAMS().map((t) => [t, t])], "Filter by team", false, `pp-sel pp-hsel${S.pp.team ? " on" : ""}`)}</span><span role="columnheader" class="pp-rh">Role<span class="pp-tip" tabindex="0" aria-label="What each role can do">${icon("help", 14)}<span class="pp-tipb" role="tooltip">${Object.entries(RD).map(([k, d]) => `<span><b>${RN[k]}</b>${d}</span>`).join("")}</span></span></span><span role="columnheader">Last active</span><span role="columnheader" class="pp-act"></span></div>
        ${list.map(row).join("") || none}</div>
    </section>`;
  }
  P.people = page;

  IN.ppQ = (el) => { S.pp.q = el.value; return true; };
  IN.ppTeamF = (el) => { S.pp.team = el.value; return true; };
  ACT.ppF = (el) => { S.pp.f = el.dataset.f; };
  ACT.ppClear = () => { S.pp = { q: "", f: "all", team: "" }; };
  IN.ppTeam = (el) => {
    const x = el.dataset.j != null ? S.set.invites[+el.dataset.j] : V1.people()[+el.dataset.i]; if (!x) return true;
    x.t = el.value; toast(`${x.n || nameOf(x.e)} is now in ${x.t}`);
    if (el.dataset.i != null && (x.e || "").toLowerCase() === myEmail().toLowerCase()) S.role = x.t; // your own team is your profile's
    return true;
  };
  IN.ppInvRole = (el) => { const v = S.set.invites[+el.dataset.j]; if (v) { v.r = el.value; toast(`${v.n || nameOf(v.e)} joins as ${RN[v.r]}`); } return true; };

  // Add person: name, email, team, and (for an admin) the role they get when they sign in. They show in the list at once.
  ACT.ppAdd = () => { S.pp.add = { n: "", e: "", t: S.role && S.role !== "All teams" ? S.role : TEAMS()[0], r: "member" }; S.modal = { kind: "ppAdd" }; };
  MODALS.ppAdd = () => {
    const v = S.pp.add, e = v.e.trim().toLowerCase(), bad = e && !/^[^@\s]+@emergent\.sh$/.test(e), dup = e && all().some((p) => (p.e || "").toLowerCase() === e);
    const ok = v.n.trim() && e && !bad && !dup;
    return `<div class="modal he-m" role="dialog" aria-modal="true" aria-label="Add a person"><div class="modal-head"><div><b>Add a person</b><span>They sign in with their @emergent.sh Google account. Until then they show as not signed in yet, and can already be picked to lead a launch.</span></div><button class="btn sm" data-act="closeModal">Cancel</button></div>
      <div class="ap-form">
        <label class="ev-f"><span class="ap-fl">Name</span><span class="nl-namef ev-in ap-in"><input class="nl-namei" data-in="ppAddN" value="${esc(v.n)}" maxlength="40" placeholder="Their full name" autocomplete="off"></span></label>
        <label class="ev-f"><span class="ap-fl">Email</span><span class="nl-namef ev-in ap-in ${bad || dup ? "ap-bad" : ""}"><input class="nl-namei" data-in="ppAddE" value="${esc(v.e)}" placeholder="name@emergent.sh" autocomplete="off"></span>${bad ? `<span class="ap-err">Use an @emergent.sh address</span>` : dup ? `<span class="ap-err">They're already in the list</span>` : ""}</label>
        <label class="ev-f"><span class="ap-fl">Team</span><span class="nl-namef ev-in ap-in ap-sel"><select class="nl-namei" data-in="ppAddT" aria-label="Team">${TEAMS().map((t) => `<option ${t === v.t ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>${icon("chevD", 13)}</span></label>
        ${admin() ? `<div class="ev-f"><span class="ap-fl">Role</span><div class="ap-chips">${["member", "editor", "admin"].map((r) => `<button class="n3-chip ${v.r === r ? "on" : ""}" data-act="ppAddR" data-v="${r}" aria-pressed="${v.r === r}">${RN[r]}</button>`).join("")}</div><span class="ap-hint">${RD[v.r]}</span></div>` : `<span class="ap-hint">They join as a Viewer; an admin can change that.</span>`}
      </div>
      <div class="he-acts"><span class="grow"></span><button class="btn primary" data-act="ppAddGo" ${ok ? "" : "disabled"}>Add</button></div></div>`;
  };
  IN.ppAddN = (el) => { S.pp.add.n = el.value; return true; };
  IN.ppAddE = (el) => { S.pp.add.e = el.value; return true; };
  IN.ppAddT = (el) => { S.pp.add.t = el.value; };
  ACT.ppAddR = (el) => { S.pp.add.r = el.dataset.v; };
  ACT.ppAddGo = () => {
    const v = S.pp.add, n = v.n.trim(), e = v.e.trim().toLowerCase();
    if (!n || !/^[^@\s]+@emergent\.sh$/.test(e) || all().some((p) => (p.e || "").toLowerCase() === e)) return false;
    V1.people().push({ n, e, t: v.t, r: admin() ? v.r : "member", a: "Not signed in yet", pending: true });
    S.modal = null; S.pp.f = "all"; toast(`${n} added. Copy the link and send it to them to sign in`, { act: "v1ApLink", label: "Copy link" });
  };
  // The old Invite button (⌘K › Flows › Invite someone) opens the same form.
  ACT.v1ApInvite = ACT.ppAdd;

  // Everyone already sees People: every page draws as an admin's and the grey rule (v1zzzzzzzzz-system.js) disables
  // what a role can't change, so a viewer gets the list to look at and an editor can also add someone.
})();
