/* Leadership and the playbook's keepers (24 Nov).
   - Every launch has a lead: the person to ask. It shows beside the date, on the Overview's list and in the weekly
     report, and anyone who runs launches can hand it on.
   - The weekly report says what it is as of today and when it goes out, and late work is grouped by team with how
     late each item is, so it reads as who needs help rather than a flat list.
   - Adding a touchpoint to the playbook asks whether launches already planned get it too, or only new ones.
   - The playbook names its admins, and anyone else can suggest a change; admins see the suggestions and close them. */
(() => {
  if (typeof isV1 !== "function") return;
  // Example leads for the sample launches (the same example people as Settings › People and roles).
  const SAMPLE_LEAD = { sma: "Arjun Mehta", connectors: "Sara Kim", ads: "Mei Lin", "video-fest": "Arjun Mehta", "black-friday": "Priya Shah", christmas: "Priya Shah", flash: "Sara Kim", "va-audio": "Mei Lin" };
  S.lead ||= {};     // launch id → person's name
  S.pbAsks ||= [];   // { id, text, size, by, at, st: "open" | "done" | "no", note }
  const member = () => !!(V1.isMember && V1.isMember());
  const me = () => (V1.me ? V1.me().name : "You");
  const people = () => (V1.people ? V1.people() : []);
  V1.leadOf = (l) => S.lead[l.id] || l.lead || SAMPLE_LEAD[l.id] || "";

  /* ── The lead ── */
  // A new launch is led by whoever made it.
  const create0 = ACT.v1ReqCreate;
  ACT.v1ReqCreate = (el) => {
    const before = new Set(LAUNCHES.map((l) => l.id)), r = create0(el);
    for (const l of LAUNCHES) if (!before.has(l.id)) S.lead[l.id] = me();
    return r;
  };
  const menu0 = V1.menu;
  V1.menu = (id, items, label) => {
    if (id === "launch" && !member()) {
      const l = launchById(parseRoute().id), at = items.findIndex((it) => it.act === "v1Target");
      if (l && at >= 0) items = [...items.slice(0, at + 1), { label: V1.leadOf(l) ? "Change the lead" : "Set the lead", act: "v1LeadAsk", data: { id: l.id } }, ...items.slice(at + 1)];
    }
    return menu0(id, items, label);
  };
  ACT.v1LeadAsk = (el) => { S.menu = null; S.modal = { kind: "v1Lead", id: el.dataset.id }; };
  MODALS.v1Lead = (m) => {
    const l = launchById(m.id); if (!l) return "";
    const cur = V1.leadOf(l), ps = people().filter((p) => p.r !== "member"); // someone from the list, or whoever has changed something; a Viewer looking isn't offered
    return `<div class="modal he-m ld-m" role="dialog" aria-modal="true" aria-label="Who leads ${esc(l.name)}"><div class="modal-head"><div><b>Who leads ${esc(l.name)}?</b><span>The person to ask about it. They're named on the launch, on the Overview and in the weekly report.</span></div><button class="btn sm" data-act="closeModal">Close</button></div>
      <div class="ld-list">${ps.map((p) => `<button class="ld-p ${p.n === cur ? "on" : ""}" data-act="v1LeadSet" data-id="${l.id}" data-n="${esc(p.n)}" aria-pressed="${p.n === cur}"><span class="ap-av">${p.n.split(" ").map((x) => x[0]).join("").slice(0, 2)}</span><span class="grow"><b>${esc(p.n)}</b><span class="faint">${esc([p.t, { admin: "Admin", editor: "Editor" }[p.r]].filter(Boolean).join(" · ") || "Has changed something here")}</span></span>${p.n === cur ? icon("check", 16) : ""}</button>`).join("")}</div>
      <p class="ld-note faint">Someone missing? An admin adds them in Settings › People and roles.</p></div>`;
  };
  ACT.v1LeadSet = (el) => {
    const l = launchById(el.dataset.id), from = V1.leadOf(l), to = el.dataset.n; S.modal = null;
    if (from === to) return;
    S.lead[l.id] = to; HOOKS.log(l.id, "lead", `${from ? `Handed the lead from ${from} to ${to}` : `${to} leads it`}`, "");
    toast(`${to} leads ${l.name}`);
  };
  // The launch's header line starts with who leads it.
  const launch0 = SCREENS.launch;
  SCREENS.launch = (r) => {
    let out = launch0(r);
    const l = r && launchById(r.id);
    if (!l || typeof out !== "string" || !V1.leadOf(l)) return out;
    return out.replace(/(<p class="vh-meta">)/, `$1Led by ${esc(V1.leadOf(l))} · `);
  };
  // The Overview's list: the lead under each launch's date.
  const home0 = SCREENS.launches;
  SCREENS.launches = (r) => {
    let out = home0(r);
    if (typeof out !== "string") return out;
    return out.replace(/<a class="hr-main" href="#\/l\/([^"]+)">([\s\S]*?)<span class="hr-sub">([^<]*)<\/span>/g, (m, id, mid, sub) => { const l = launchById(id), who = l && V1.leadOf(l); return `<a class="hr-main" href="#/l/${id}">${mid}<span class="hr-sub">${sub}${who ? ` · ${esc(who)}` : ""}</span>`; });
  };

  /* ── The weekly report ── */
  const lateBy = () => {
    const by = {};
    for (const k of needsYou()) (by[k.owner] ||= []).push({ k, days: k.due ? daysFrom(k.due, TODAY) : 0, missed: V1.isMissed ? V1.isMissed(k.launch, k) : false });
    return Object.entries(by).map(([team, xs]) => [team, xs.sort((a, b) => b.days - a.days)]).sort((a, b) => b[1].length - a[1].length);
  };
  const needs = () => V1.byPriority().filter((l) => ["off", "risk"].includes(V1.health(l).status));
  const late = (x) => `${plural(x.days, "day")} late${x.missed ? " · missed" : ""}`;
  V1.reportText = () => {
    const rep = nextReport(), L = [`*Spotlight weekly · as of ${fmtDay(TODAY)}*`, ""];
    if (S.repSum) L.push(S.repSum, "");
    const sec = (t, xs) => { L.push(`*${t}*`); (xs.length ? xs : ["Nothing"]).forEach((x) => L.push(`• ${x}`)); L.push(""); };
    sec("Needs attention", needs().map((l) => `${l.name} (${V1.health(l).label}, led by ${V1.leadOf(l) || "nobody yet"}): ${V1.health(l).reasons.slice(0, 2).map((r) => r.t).join("; ")}`));
    for (const [team, xs] of lateBy()) sec(`Late · ${team} (${xs.length})`, xs.map((x) => `${x.k.name} · ${x.k.launch.name} · ${late(x)}`));
    sec("Coming in the next two weeks", comingSoon().map((l) => `${l.name}, ${fmtDay(launchDate(l))} · ${V1.health(l).label} · ${V1.leadOf(l)}`));
    sec("Live now", outNow().map((l) => `${l.name}${l.rollout ? `, rolling out at ${l.rollout}` : ""}`));
    L.push("Full plan in Spotlight.");
    return L.join("\n");
  };
  MODALS.report = () => {
    if (!isV1()) return "";
    const rep = nextReport(), groups = lateBy(), nd = needs(), soon = comingSoon(), out = outNow(), below = belowTarget();
    const nLate = groups.reduce((s, [, xs]) => s + xs.length, 0);
    const cell = (label, n, tone = "") => `<div class="lo-c"><span class="lo-cl">${label}</span><b class="tnum ${tone}">${n}</b></div>`;
    const sec = (title, sub, body) => `<section class="wr-s"><div class="wr-h"><b>${title}</b>${sub ? `<span class="faint">${sub}</span>` : ""}</div>${body}</section>`;
    const row = (main, sub, side = "") => `<div class="wr-r"><span class="grow"><b>${main}</b>${sub ? `<span class="faint">${sub}</span>` : ""}</span>${side}</div>`;
    const empty = (t) => `<p class="wr-e faint">${t}</p>`;
    return `<div class="modal wr-m" role="dialog" aria-modal="true" aria-label="Weekly report">
      <div class="modal-head"><div><b>Spotlight weekly · as of ${fmtDay(TODAY)}</b><span>For ${esc(REPORT_TO.join(", "))}. Nothing sends it: copy it from here</span></div><button class="btn sm" data-act="closeModal">Close</button></div>
      <div class="modal-body wr-b">${hook("reportActions") || ""}
        <div class="lo-cells wr-cells">${cell("Need attention", nd.length, nd.length ? "late-ink" : "")}${cell("Late items", nLate, nLate ? "late-ink" : "")}${cell("Coming in 2 weeks", soon.length)}${cell("Live now", out.length)}</div>
        ${sec("Needs attention", nd.length ? "Off track or at risk, most important first" : "", nd.length ? nd.map((l) => { const h = V1.health(l); return row(`${l.icon} ${esc(l.name)}`, `Led by ${esc(V1.leadOf(l) || "nobody yet")} · ${esc(h.reasons.slice(0, 2).map((r) => r.t).join("; "))}`, V1.healthSt(h)); }).join("") : empty("Every launch is on track."))}
        ${sec("Late, by team", nLate ? "Who needs help, most late first" : "", groups.length ? groups.map(([team, xs]) => `<div class="wr-team"><div class="wr-th"><b>${esc(team)}</b><span class="lo-n tnum">${xs.length}</span></div>${xs.map((x) => row(esc(x.k.name), `${esc(x.k.launch.name)} · was ready by ${fmtDay(x.k.due)}`, `<span class="tnum late-ink wr-d">${late(x)}</span>`)).join("")}</div>`).join("") : empty("Nothing is late."))}
        ${sec("Coming in the next two weeks", "", soon.length ? soon.map((l) => row(`${l.icon} ${esc(l.name)}`, `${fmtDay(launchDate(l))} · led by ${esc(V1.leadOf(l) || "nobody yet")}`, V1.healthSt(V1.health(l)))).join("") : empty("Nothing in the next two weeks."))}
        ${sec("Live now", "", out.length ? out.map((l) => row(`${l.icon} ${esc(l.name)}`, l.rollout ? `Rolling out, at ${esc(l.rollout)}` : `Since ${fmtDay(launchDate(l))}`)).join("") : empty("Nothing new is live."))}
        ${sec("Below target", EMPTY ? "Not measured until PostHog is connected" : "Example numbers until analytics is connected", below.length ? below.map((m) => row(esc(m.launch.name), `${esc(m.name)}`, `<span class="tnum late-ink">${m.value}% of ${m.target}%</span>`)).join("") : empty(EMPTY ? "Nothing to show yet." : "Everything is on target."))}
      </div></div>`;
  };

  /* ── The playbook: who keeps it, and asking them for a change ── */
  const admins = () => people().filter((p) => p.r === "admin").map((p) => p.n);
  const names = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}` : xs[0] || "the admins");
  const open = () => S.pbAsks.filter((a) => a.st === "open");
  // Suggest a change is off for now (27 Nov: "that feature itself I don't need"); the code stays, so it can come back
  // by turning this on.
  V1.pbSuggestOn = false;
  V1.pbModeBar = () => {
    if (V1.canAdminPb && V1.canAdminPb()) return V1.pbSuggestOn && open().length ? `<button class="btn sm" data-act="modal" data-modal="v1PbAsks">${icon("chat", 14)} ${plural(open().length, "suggestion")}</button>` : "";
    return `<span class="pb-ro">${icon("lock", 14)} Kept by ${esc(names(admins()))}</span>${V1.pbSuggestOn ? `<button class="btn sm" data-act="v1PbSuggest">Suggest a change</button>` : ""}`;
  };
  ACT.v1PbSuggest = () => { S.pbSug = { text: "", size: S.pbLevel || "" }; S.modal = { kind: "v1PbSug" }; };
  IN.v1PbSugT = (el) => { S.pbSug.text = el.value.slice(0, 400); const b = document.querySelector('[data-act="v1PbSugSend"]'); if (b) b.disabled = !S.pbSug.text.trim(); return false; };
  ACT.v1PbSugSize = (el) => { S.pbSug.size = S.pbSug.size === el.dataset.v ? "" : el.dataset.v; };
  MODALS.v1PbSug = () => {
    const s = S.pbSug, mine = S.pbAsks.filter((a) => a.by === me()).slice(-3).reverse();
    return `<div class="modal he-m ld-m" role="dialog" aria-modal="true" aria-label="Suggest a change"><div class="modal-head"><div><b>Suggest a change to the playbook</b><span>${esc(names(admins()))} see it and reply here. The playbook changes every launch's plan, so they make the change.</span></div><button class="btn sm" data-act="closeModal">Cancel</button></div>
      <div class="ld-form"><div class="ap-chips">${[["big", "Big launch"], ["feature", "Feature"], ["improvement", "Improvement"], ["festival", "Festival"], ["rules", "Launch day rules"], ["limits", "Message limits"]].map(([v, n]) => `<button class="n3-chip ${s.size === v ? "on" : ""}" data-act="v1PbSugSize" data-v="${v}" aria-pressed="${s.size === v}">${n}</button>`).join("")}</div>
        <textarea class="textarea" rows="4" data-in="v1PbSugT" placeholder="What should change, and why? e.g. Features should get a Support brief: tickets doubled after the last two." aria-label="Your suggestion">${esc(s.text)}</textarea></div>
      ${mine.length ? `<div class="ld-mine"><span class="faint">Your suggestions</span>${mine.map((a) => `<div class="wr-r"><span class="grow"><b>${esc(a.text.slice(0, 80))}${a.text.length > 80 ? "…" : ""}</b><span class="faint">${fmtDay(parseISO(a.at))}${a.note ? ` · “${esc(a.note)}”` : ""}</span></span>${V1.st(a.st === "open" ? "Waiting" : a.st === "done" ? "Changed" : "Not now", a.st === "done" ? "good" : a.st === "no" ? "quiet" : "warn")}</div>`).join("")}</div>` : ""}
      <div class="he-acts"><span class="grow"></span><button class="btn primary" data-act="v1PbSugSend" ${s.text.trim() ? "" : "disabled"}>Send to the admins</button></div></div>`;
  };
  ACT.v1PbSugSend = () => {
    const s = S.pbSug; if (!s.text.trim()) return false;
    S.pbAsks.push({ id: `s${Date.now().toString(36)}`, text: s.text.trim(), size: s.size, by: me(), at: toISO(TODAY), st: "open" });
    S.modal = null; toast(`Sent to ${names(admins())}`);
  };
  const SZ = { big: "Big launch", feature: "Feature", improvement: "Improvement", festival: "Festival", rules: "Launch day rules", limits: "Message limits" };
  MODALS.v1PbAsks = () => {
    const xs = open(), done = S.pbAsks.filter((a) => a.st !== "open").slice(-5).reverse();
    return `<div class="modal he-m ld-m" role="dialog" aria-modal="true" aria-label="Suggestions"><div class="modal-head"><div><b>Suggestions for the playbook</b><span>From Editors and Viewers. Make the change in the playbook, then mark it changed, or say why not.</span></div><button class="btn sm" data-act="closeModal">Close</button></div>
      <div class="ld-list">${xs.map((a) => `<div class="ld-s"><span class="grow"><b>${esc(a.text)}</b><span class="faint">${esc(a.by)} · ${fmtDay(parseISO(a.at))}${a.size ? ` · ${SZ[a.size]}` : ""}</span></span><span class="wk-acts"><button class="btn sm primary" data-act="v1PbAskSet" data-id="${a.id}" data-st="done">Changed</button><button class="btn sm ghost" data-act="v1PbAskSet" data-id="${a.id}" data-st="no">Not now</button></span></div>`).join("") || `<p class="wr-e faint">No open suggestions.</p>`}</div>
      ${done.length ? `<div class="ld-mine"><span class="faint">Closed</span>${done.map((a) => `<div class="wr-r"><span class="grow"><b>${esc(a.text.slice(0, 80))}${a.text.length > 80 ? "…" : ""}</b><span class="faint">${esc(a.by)}</span></span>${V1.st(a.st === "done" ? "Changed" : "Not now", a.st === "done" ? "good" : "quiet")}</div>`).join("")}</div>` : ""}</div>`;
  };
  ACT.v1PbAskSet = (el) => {
    const a = S.pbAsks.find((x) => x.id === el.dataset.id); if (!a) return false;
    a.st = el.dataset.st; a.closedBy = me();
    S.pbLog.push({ id: "suggestion", ...V1.actor(), what: `${a.st === "done" ? "Made" : "Turned down"} ${a.by}'s suggestion: ${a.text.slice(0, 60)}` });
    toast(a.st === "done" ? `${a.by} hears it was changed` : `${a.by} hears it's not for now`);
    if (!open().length) S.modal = null;
  };

  /* ── Adding a touchpoint: launches already planned, or only new ones? ── */
  const planned = () => LAUNCHES.filter((l) => !l.example && !l.rollout && launchDate(l) && daysFrom(TODAY, launchDate(l)) >= 0);
  const save0 = ACT.v1RuleSave;
  ACT.v1RuleSave = (el) => {
    const was = new Set(S.customTps.map((c) => c.id)), r = save0(el);
    const added = S.customTps.find((c) => !was.has(c.id));
    if (added) {
      const ls = planned().filter((l) => V1.allItems(l).some((k) => k.id === added.id));
      // Saving moves to the new touchpoint's page, and moving closes pop-ups, so ask just after it lands.
      if (ls.length) setTimeout(() => { S.modal = { kind: "v1PbReach", id: added.id, name: added.name, ls: ls.map((l) => l.id) }; render(); }, 30);
    }
    return r;
  };
  MODALS.v1PbReach = (m) => {
    const ls = m.ls.map(launchById).filter(Boolean);
    return `<div class="modal he-m ld-m" role="dialog" aria-modal="true" aria-label="Add it to planned launches?"><div class="modal-head"><div><b>Add ${esc(m.name)} to launches already planned?</b><span>New launches of its sizes get it either way. ${plural(ls.length, "launch is", "launches are")} planned and could get it too; each team sees a new request.</span></div></div>
      <div class="ld-list">${ls.map((l) => `<div class="wr-r"><span class="tile sm">${l.icon}</span><span class="grow"><b>${esc(l.name)}</b><span class="faint">${fmtDay(launchDate(l))} · ${esc(levelName(levelOf(l)))} · led by ${esc(V1.leadOf(l) || "nobody yet")}</span></span></div>`).join("")}</div>
      <div class="he-acts"><button class="btn" data-act="v1PbReach" data-v="new" data-id="${m.id}">Only new launches</button><span class="grow"></span><button class="btn primary" data-act="v1PbReach" data-v="all" data-id="${m.id}">Add to ${plural(ls.length, "planned launch", "planned launches")}</button></div></div>`;
  };
  ACT.v1PbReach = (el) => {
    const m = S.modal, id = el.dataset.id, all = el.dataset.v === "all", ls = (m && m.ls ? m.ls : []).map(launchById).filter(Boolean);
    for (const l of ls) {
      const set = new Set(V1.picks(l));
      if (all) set.add(id); else set.delete(id);
      S.pick[l.id] = set;
      if (all) HOOKS.log(l.id, "plan", `Added ${m.name}: the playbook gained it`, "");
    }
    S.pbLog.push({ id, ...V1.actor(), what: all ? `${m.name} added to ${plural(ls.length, "planned launch", "planned launches")}` : `${m.name}: only for new launches` });
    S.modal = null;
    toast(all ? `${m.name} added to ${plural(ls.length, "planned launch", "planned launches")}` : `Only new launches get ${m.name}`);
  };
})();
