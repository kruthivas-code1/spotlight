/* Extra access, person by person (12 Dec). An admin can do five things nobody else can. Instead of making someone an
   admin for one of them, an admin opens the person (Settings › People and roles › their name) and switches that one
   on. Their role stays what it is; the row says "+1 access". Admins have all five, shown on and locked.
   What each switch lets them do is checked where the role is (v1zzzzzzzzz-system.js, who()). Granting access stays
   an admin's alone, and someone with "Manage people" still can't make or change an admin. */
(() => {
  if (typeof V1 === "undefined" || !V1.setPages) return;
  const FEATURES = [
    ["playbook", "grid", "Edit the playbook", "Add, change and remove touchpoints, rules, launch levels and limits"],
    ["launches", "flag", "Run any launch", "Change the day, lead or audience, postpone or cancel, and approve work on launches they don't lead"],
    ["events", "calendar", "Review calendar events", "Approve or turn down events and quiet days people suggest"],
    ["people", "users", "Manage people", "Change teams and roles and remove people. Never makes or changes an admin"],
    ["connections", "link", "Set up connections", "Connect Slack, Email, PostHog, MoEngage and Redash for everyone"],
  ];
  const RN = { admin: "Admin", editor: "Member", member: "Viewer" };
  S.grants = store.get("grants") || {};
  const keyOf = (p) => String((p && (p.e || p.n)) || "").toLowerCase();
  const meP = () => (V1.people ? V1.people() : []).find((x) => x.you || x.n === (V1.me ? V1.me().name : "")) || (V1.me ? { n: V1.me().name, e: V1.me().email } : null);
  const list = (p) => (S.grants[keyOf(p)] || []).filter((f) => FEATURES.some((x) => x[0] === f));
  // Yours: an admin has everything; anyone else has what was switched on for them.
  V1.can = (f) => { const p = meP(); return !!p && list(p).includes(f); };
  V1.extraOf = (p) => (p && p.r !== "admin" ? list(p).length : 0);
  V1.accessFeatures = FEATURES;

  const people = () => (V1.people ? V1.people() : []);
  const admin = () => V1.role && V1.role() === "admin";
  const panel = () => {
    const i = S.ppPeek; if (i == null) return "";
    const p = people()[i]; if (!p) { S.ppPeek = null; return ""; }
    const isAdm = p.r === "admin" || (p.you && admin()), me = p.you || p.n === (V1.me ? V1.me().name : ""), on = list(p), ini = (p.n || "?").split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
    const sw = (f) => `<label class="sw"><input type="checkbox" role="switch" data-in="v1ApGrant" data-i="${i}" data-f="${f}" ${isAdm || on.includes(f) ? "checked" : ""} ${isAdm || !admin() ? "disabled" : ""} aria-label="${esc(FEATURES.find((x) => x[0] === f)[2])}"><i></i></label>`;
    const note = isAdm ? `<p class="t-body-sm ac-note">${me ? "You're" : `${esc(p.n.split(" ")[0])} is`} an admin, so all of this is on. To limit it, change the role.</p>`
      : !admin() ? `<p class="t-body-sm ac-note">Only an admin turns these on or off.</p>`
      : `<p class="t-body-sm ac-note">Turn on one thing without making ${esc(p.n.split(" ")[0])} an admin. Their role stays ${RN[p.r] || "Viewer"}.</p>`;
    return `<a class="pp-scrim" href="javascript:void 0" data-act="ppPeekX" aria-label="Close"></a>
      <aside class="drawer pp ft-p pk ac-p" role="dialog" aria-label="${esc(p.n)}">
        <div class="pk-top"><span class="pk-crumb"><span class="t-meta">People and roles</span></span><span class="grow"></span><button class="btn icon sm ghost" data-act="ppPeekX" aria-label="Close">${icon("x", 16)}</button></div>
        <div class="pp-body pk-body">
          <div class="pk-head"><div class="pk-title ac-who"><span class="ap-av">${ini}</span><span class="ac-nm"><h2 class="t-page">${esc(p.n)}</h2><span class="t-meta">${esc(p.e || "")}</span></span></div></div>
          <section class="pk-sec pk-ps"><div class="pk-props">
            <div class="pk-k">${icon("users", 14)}<span>Team</span></div><div class="pk-v"><span>${esc(p.t || "No team yet")}</span></div>
            <div class="pk-k">${icon("user", 14)}<span>Role</span></div><div class="pk-v"><span>${RN[p.r] || (p.you ? "Admin" : "Viewer")}</span></div>
          </div></section>
          <section class="pk-sec"><h3 class="t-title">Extra access</h3>${note}
            <div class="ac-list">${FEATURES.map(([f, ic, t, d]) => `<div class="ac-r"><span class="ac-ic">${icon(ic, 16)}</span><span class="ac-tx"><b class="t-title">${t}</b><span class="t-meta">${d}</span></span>${sw(f)}</div>`).join("")}</div>
          </section>
        </div>
      </aside>`;
  };
  const page0 = V1.setPages.people;
  V1.setPages.people = () => page0() + panel();
  ACT.ppPeek = (el) => { S.ppPeek = +el.dataset.i; };
  ACT.ppPeekX = () => { S.ppPeek = null; return true; };
  IN.v1ApGrant = (el) => {
    if (!admin()) { toast("Only an admin turns access on or off"); return true; }
    const p = people()[+el.dataset.i], f = el.dataset.f; if (!p) return true;
    const k = keyOf(p), cur = list(p), name = FEATURES.find((x) => x[0] === f)[2];
    S.grants[k] = el.checked ? [...new Set([...cur, f])] : cur.filter((x) => x !== f);
    if (!S.grants[k].length) delete S.grants[k];
    store.set("grants", S.grants);
    toast(el.checked ? `${p.n.split(" ")[0]} can now ${name.toLowerCase().replace(/^edit/, "edit")}` : `${p.n.split(" ")[0]} can't ${name.toLowerCase()} any more`);
    return true;
  };
  addEventListener("hashchange", () => { if (!/settings\/people/.test(location.hash)) S.ppPeek = null; });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && S.ppPeek != null) { S.ppPeek = null; render(); } });
})();
