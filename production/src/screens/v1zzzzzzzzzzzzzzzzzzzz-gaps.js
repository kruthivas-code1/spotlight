/* Gaps the 12 Dec audit found, closed in one place.
   People (Settings › People and roles):
   - Add person, and Team or Role changes, didn't stick on real data: the list there is built fresh on every read
     (you, the people added here, whoever has signed in), so a change to a copy was lost. Now every change lands
     on the kept record, and someone who has only signed in gets one the first time an admin changes them.
   - The Role picker had no handler, so a role never changed, and "the only admin can't be demoted" never ran.
   - Remove did nothing (the row passed its place in the list; the old handler looked for an id). Now it removes
     that person, with Undo, never you or the only admin, and says what they still hold (launches they lead,
     tasks they're on) so someone moves those.
   Tasks:
   - Start on a task someone else is on started it for you but left them on it. Now the button says "Take it and
     start", and it moves the task to you the same way On it does (logged, they hear, Undo).
   - The same link could be added twice. A task link that no longer exists opened the plan with no word; now it
     says so. A send-back note left open no longer follows you to another task. */
(() => {
  if (typeof V1 === "undefined" || !V1.people) return;
  const RN = { admin: "Admin", editor: "Member", member: "Viewer" };
  const first = (n) => String(n || "").split(" ")[0];
  const meN = () => (V1.me ? V1.me().name : "");
  S.set ||= {}; S.set.roster ||= [];
  const same = (a, b) => ((a.e && b.e && a.e.toLowerCase() === b.e.toLowerCase()) || (a.n || "").trim().toLowerCase() === (b.n || "").trim().toLowerCase());

  // Real data: the people added here come back as themselves, roles kept, so a change to them is kept.
  const people0 = V1.people;
  V1.people = () => {
    const list = people0(); if (!EMPTY) return list;
    return list.map((p) => { if (p.you) return p; const r = S.set.roster.find((x) => same(x, p)); if (r) { r.r ||= "member"; return r; } return { ...p, r: p.r || "member" }; });
  };
  // The record a change should land on (making one for someone who has only signed in).
  const rec = (i) => {
    const p = V1.people()[i]; if (!p) return null; if (!EMPTY || p.you) return p;
    let r = S.set.roster.find((x) => same(x, p)); if (!r) { r = { id: `p${Date.now().toString(36)}`, n: p.n, e: p.e || "", t: p.t || "", r: p.r || "member" }; S.set.roster.push(r); }
    return r;
  };
  const admins = () => V1.people().filter((x) => x.r === "admin" || (x.you && (S.pbRole || "admin") === "admin"));
  const holds = (n) => {
    const L = LAUNCHES.filter((l) => !l.example && V1.leadOf && V1.leadOf(l) === n).length;
    let T = 0; for (const l of LAUNCHES.filter((l) => !l.example)) for (const k of kitFor(l)) { try { const x = V1.tpLinear(l, k); if (x.assigned !== false && x.who === n && V1.taskState(l, k) !== "Done") T++; } catch (e) { /* skip */ } }
    return [L ? plural(L, "launch", "launches") + " they lead" : "", T ? plural(T, "open task") + " they're on" : ""].filter(Boolean).join(" and ");
  };

  IN.ppTeam = (el) => {
    const x = el.dataset.j != null ? S.set.invites[+el.dataset.j] : rec(+el.dataset.i); if (!x) return true;
    x.t = el.value; if (x.you || (el.dataset.i != null && x.n === meN())) S.role = x.t;
    toast(`${x.n || x.e} is now in ${x.t}`); return true;
  };
  IN.v1ApRole = (el) => {
    const x = rec(+el.dataset.i); if (!x) return true;
    if (x.you) { toast("Your own role is set by another admin"); return true; }
    const realAdmin = V1.role && V1.role() === "admin";
    if (!realAdmin && (el.value === "admin" || x.r === "admin")) { toast("Only an admin can make someone an admin, or change one"); return true; }
    if (x.r === "admin" && el.value !== "admin" && admins().length === 1) { toast(`${x.n} is the only admin. Make someone else an admin first`); return true; }
    const was = x.r; x.r = el.value; S.ppUndo = { kind: "role", x, was };
    toast(`${first(x.n)} is now ${/^[AEIOU]/.test(RN[x.r]) ? "an" : "a"} ${RN[x.r]}`, { act: "ppUndo", label: "Undo" }); return true;
  };
  ACT.v1ApRemove = (el) => {
    const i = +el.dataset.i, p = V1.people()[i]; if (!p) return false;
    if (p.you || p.n === meN()) { toast("You can't remove yourself"); return false; }
    if (p.r === "admin" && !(V1.role && V1.role() === "admin")) { toast("Only an admin can remove an admin"); return false; }
    if (p.r === "admin" && admins().length === 1) { toast(`${p.n} is the only admin and can't be removed`); return false; }
    const h = holds(p.n);
    if (EMPTY) { const j = S.set.roster.findIndex((x) => same(x, p)); if (j < 0) { toast(`${first(p.n)} has signed in to Spotlight. Who gets in is the page's sharing in claude.ai`); return false; } S.ppUndo = { kind: "rm", list: S.set.roster, j, x: S.set.roster.splice(j, 1)[0] }; }
    else { const list = V1.people(); S.ppUndo = { kind: "rm", list, j: i, x: list.splice(i, 1)[0] }; }
    toast(`${p.n} is off the list.${h ? ` Move the ${h}` : ""}`, { act: "ppUndo", label: "Undo" });
  };
  ACT.ppUndo = () => { const u = S.ppUndo; if (!u) return false; if (u.kind === "rm") u.list.splice(u.j, 0, u.x); else u.x.r = u.was; S.ppUndo = null; toast("Undone"); };
  const add0 = ACT.ppAddGo;
  ACT.ppAddGo = () => {
    if (!EMPTY) return add0();
    const v = S.pp.add, n = v.n.trim(), e = v.e.trim().toLowerCase();
    if (!n || !/^[^@\s]+@emergent\.sh$/.test(e) || V1.people().some((p) => (p.e || "").toLowerCase() === e)) return false;
    S.set.roster.push({ id: `p${Date.now().toString(36)}`, n, e, t: v.t, r: V1.role && V1.role() === "admin" ? v.r : "member", a: "Not signed in yet", pending: true });
    S.modal = null; S.pp.f = "all"; toast(`${n} added. Copy the link and send it to them to sign in`, { act: "v1ApLink", label: "Copy link" });
  };

  // Start on a task someone else holds takes it, said plainly on the button.
  const pk0 = V1.itemPanel;
  V1.itemPanel = (l, k) => {
    let h = pk0(l, k); if (!h || !h.includes('data-act="tfStart"')) return h;
    const L = V1.tpLinear(l, k);
    return L.assigned !== false && L.who && L.who !== meN() ? h.replace(/(data-act="tfStart"[^>]*>)Start</, "$1Take it and start<") : h;
  };
  const start0 = ACT.tfStart;
  ACT.tfStart = (el) => {
    const key = el.dataset.key; if (!key) return false;
    const i = key.indexOf(":"), l = launchById(key.slice(0, i)), k = l && kitFor(l).find((x) => x.id === key.slice(i + 1)), L = l && k ? V1.tpLinear(l, k) : null;
    const other = L && L.assigned !== false && L.who && L.who !== meN() ? L.who : "";
    const r = start0(el);
    if (other) { S.tpWho[key] = meN(); store.set("tpWho", S.tpWho); if (V1.tpSay) V1.tpSay(key, `Took it over from ${other}`); toast(`It's yours and started. ${first(other)} hears in Slack`, { act: "tfUndo", label: "Undo" }); }
    return r;
  };
  // One link once.
  const link0 = ACT.lh4Link;
  ACT.lh4Link = (el) => {
    const key = el.dataset.key, v = (S.lh4Url && S.lh4Url.key === key ? S.lh4Url.v : "").trim(), url = /^https?:/.test(v) ? v : `https://${v}`;
    if (v && (S.tpLinks[key] || []).some((a) => a.url === url)) { toast("That link is already on this task"); return false; }
    return link0(el);
  };
  // A task link that no longer exists says so; a send-back note stays on its own task.
  let lastKey = "";
  addEventListener("hashchange", () => {
    const m = location.hash.match(/^#\/l\/([^/]+)\/plan\/([^/?]+)/);
    if (S.tpAsk && (!m || S.tpAsk.key !== `${m[1]}:${m[2]}`)) S.tpAsk = null;
    if (!m) { lastKey = ""; return; }
    const l = launchById(m[1]); if (!l) return;
    if (!kitFor(l).some((k) => k.id === m[2]) && lastKey !== m[2]) { lastKey = m[2]; setTimeout(() => { toast("That task isn't on this plan any more"); location.hash = `#/l/${l.id}/plan`; }, 0); }
  });
})();
