/* First run, the phone, and keyboard and screen-reader basics (24 Nov).
   - An admin's empty workspace is a setup list (Linear, people, the playbook, the first launch), each with where it
     stands, instead of only pushing a first launch that would have nowhere to send its requests.
   - On a phone the Overview leads with what needs attention, and the month grid of emoji becomes a list of what's
     coming; the calendar is one tap away.
   - A pop-up takes the keyboard when it opens, keeps Tab inside it, and gives it back to what opened it when it
     closes. A drawer takes focus when it opens.
   - Every field has a name a screen reader can say. */
(() => {
  if (typeof isV1 !== "function") return;

  /* ── First run: get the workspace ready ── */
  const fr0 = V1.firstRun;
  V1.firstRun = () => {
    const html = fr0();
    if (!(V1.canAdminPb && V1.canAdminPb())) return html;
    const linOn = !(S.conn && S.conn.linear === "off"); // the same reading as Settings › Connections
    const ppl = (V1.people ? V1.people().length : 1) + ((S.set && S.set.invites) || []).length;
    const pbSeen = !!store.get("pbSeen") || (S.pbLog || []).length > 0;
    const steps = [
      [linOn, "Connect Linear", "Each touchpoint becomes an issue for the team that makes it", "#/settings/connections", "Connect"],
      [ppl > 1, "Invite your team", "Editors plan launches; Viewers make their team's part", "#/settings/people", "Invite"],
      [pbSeen, "Check the playbook", "What each launch size asks of each team, and when", "#/playbook", "Open"],
    ];
    const done = steps.filter((s) => s[0]).length;
    const list = `<div class="fr3"><div class="fr3-h"><b>Get Spotlight ready</b><span class="faint tnum">${done} of ${steps.length} done</span></div>
      <ol class="fr3-l">${steps.map(([ok, t, d, href, cta]) => `<li class="fr3-s ${ok ? "ok" : ""}"><span class="fr3-c" aria-hidden="true">${ok ? icon("check", 12) : ""}</span><span class="grow"><b>${t}</b><span class="faint">${d}</span></span>${ok ? `<span class="faint fr3-ok">Done</span>` : `<a class="btn sm" href="${href}">${cta}</a>`}</li>`).join("")}</ol></div>`;
    // The setup list takes the place of the playbook links, which it now includes.
    return html.replace(/<div class="fr2-chk">[\s\S]*?<\/div><\/div>/, "").replace(/<\/section>\s*$/, `${list}</section>`);
  };
  AFTER.push(() => { if (parseRoute().name === "playbook" && !store.get("pbSeen")) store.set("pbSeen", true); });

  /* ── The phone's Overview: what's coming, as a list ── */
  const cal0 = V1.calCard;
  V1.calCard = () => {
    const items = [], end = addDays(TODAY, 42);
    for (const l of LAUNCHES.filter((x) => !x.example)) { const d = launchDate(l); if (d && daysFrom(TODAY, d) >= 0 && d <= end) items.push({ d, ic: l.icon, t: l.name, sub: `${levelName(levelOf(l))}${V1.leadOf && V1.leadOf(l) ? ` · ${V1.leadOf(l)}` : ""}`, href: `#/l/${l.id}`, st: V1.healthSt(V1.health(l)) }); }
    for (const f of FESTIVALS || []) { const d = parseISO(f.date); if (d && daysFrom(TODAY, d) >= 0 && d <= end) items.push({ d, ic: "", t: f.name, sub: "Festival", href: "", st: "" }); }
    items.sort((a, b) => a.d - b.d);
    const by = []; items.forEach((x) => { const k = toISO(x.d); let g = by.find((y) => y.k === k); if (!g) by.push((g = { k, d: x.d, xs: [] })); g.xs.push(x); });
    const open = !!S.phCal;
    const ag = `<section class="card vc-ag"><div class="ch"><span class="grow"><h2>Coming up</h2><span class="faint">The next six weeks</span></span><button class="btn sm ghost" data-act="v1PhCal" aria-expanded="${open}">${open ? "Hide calendar" : "Calendar"}</button></div>
      ${by.length ? by.map((g) => `<div class="ag-d"><span class="ag-day"><b class="tnum">${g.d.getDate()}</b><span>${DOW[g.d.getDay()]}</span></span><span class="ag-xs">${g.xs.map((x) => `${x.href ? `<a class="ag-x" href="${x.href}">` : `<span class="ag-x quiet">`}<span class="ag-ic">${x.ic || icon("calendar", 13)}</span><span class="grow"><b>${esc(x.t)}</b><span class="faint">${esc(x.sub)}</span></span>${x.st}${x.href ? "</a>" : "</span>"}`).join("")}</span></div>`).join("") : `<p class="wr-e faint ag-none">Nothing in the next six weeks.</p>`}</section>`;
    return ag + cal0().replace('<section class="card vc"', `<section class="card vc ${open ? "vc-open" : ""}"`);
  };
  ACT.v1PhCal = () => { S.phCal = !S.phCal; };

  /* ── Pop-ups and drawers: where the keyboard goes ── */
  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const visible = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
  let opener = null, wasModal = false, wasDrawer = null;
  // What was pressed last, described so it can be found again after the page redraws.
  const describe = (el) => {
    if (!el || !el.closest) return null;
    const t = el.closest("[data-act], a[href], button"); if (!t) return null;
    const attrs = [...t.attributes].filter((a) => a.name.startsWith("data-") || a.name === "href").map((a) => `[${a.name}="${CSS.escape(a.value)}"]`).join("");
    return attrs ? `${t.tagName.toLowerCase()}${attrs}` : null;
  };
  let lastPress = null;
  document.addEventListener("pointerdown", (e) => { lastPress = describe(e.target); }, true);
  document.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") lastPress = describe(e.target); }, true);
  AFTER.push(() => {
    const m = document.querySelector(".scrim .modal, .scrim [role='dialog']");
    if (m && !wasModal) {
      opener = lastPress;
      if (!m.contains(document.activeElement)) {
        const first = m.querySelector("[autofocus]") || [...m.querySelectorAll(FOCUSABLE)].find((el) => visible(el) && !el.matches('[data-act="closeModal"]')) || m.querySelector(FOCUSABLE);
        if (!m.hasAttribute("tabindex")) m.setAttribute("tabindex", "-1");
        (first || m).focus({ preventScroll: true });
      }
    } else if (!m && wasModal && opener) {
      const back = document.querySelector(opener); if (back && visible(back)) back.focus({ preventScroll: true });
      opener = null;
    }
    wasModal = !!m;
    const d = document.querySelector(".drawer[role='dialog']"), key = d ? d.getAttribute("aria-label") : null;
    if (d && key !== wasDrawer && !d.contains(document.activeElement) && !m) { if (!d.hasAttribute("tabindex")) d.setAttribute("tabindex", "-1"); d.focus({ preventScroll: true }); }
    wasDrawer = key;
  });
  // Tab stays inside an open pop-up.
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Tab") return;
    const m = document.querySelector(".scrim .modal, .scrim [role='dialog']"); if (!m) return;
    const els = [...m.querySelectorAll(FOCUSABLE)].filter(visible); if (!els.length) { e.preventDefault(); return; }
    const first = els[0], last = els[els.length - 1];
    if (!m.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  /* ── Every field has a name: its visible label, or failing that its hint ── */
  AFTER.push(() => {
    document.querySelectorAll(".main input:not([type=hidden]), .main textarea, .main select, .drawer input, .drawer textarea, .drawer select, .scrim input, .scrim textarea, .scrim select").forEach((el) => {
      if (el.getAttribute("aria-label") || el.getAttribute("aria-labelledby") || el.closest("label") || (el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`))) return;
      const cf = el.closest(".cf, .field, .ev-f, .st-r, .n3q");
      const lab = cf && cf.querySelector(".cf-top b, .field-top b, .ap-fl, .st-l b, .n3q-t b, .fl");
      const name = (lab && lab.textContent.trim()) || el.getAttribute("placeholder") || el.getAttribute("title");
      if (name) el.setAttribute("aria-label", name.replace(/\s+/g, " ").slice(0, 80));
    });
  });
})();
