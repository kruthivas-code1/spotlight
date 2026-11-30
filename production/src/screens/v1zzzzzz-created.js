/* After New launch's Create (27 Nov): a moment that says it worked and where it went. Confetti over the calendar,
   with the new launch on it, and a small modal: what happened (on the calendar, its plan, the teams' requests) and a
   button to the launch's Overview. Reduced motion gets the modal without the confetti. */
(() => {
  if (typeof isV1 !== "function") return;
  const create = ACT.v1ReqCreate;
  if (!create) return;
  ACT.v1ReqCreate = (el, e) => {
    const before = LAUNCHES.length, out = create(el, e);
    if (LAUNCHES.length > before) {
      const l = LAUNCHES[LAUNCHES.length - 1];
      // The calendar behind shows it: the launch's week, month and day.
      const cd = launchDate(l); if (cd) Object.assign(S.vcal, { week: toISO(mondayOf(cd)), wxGo: toISO(mondayOf(cd)), month: toISO(new Date(cd.getFullYear(), cd.getMonth(), 1)), day: toISO(cd) });
      setTimeout(() => { location.hash = "#/launches"; }, 0);
      setTimeout(() => { S.modal = { kind: "v1Created", id: l.id }; render(); document.querySelectorAll(".toast").forEach((t) => t.remove()); confetti(); }, 160); // the modal says it; no toast as well
    }
    return out;
  };
  MODALS.v1Created = (m) => {
    const l = launchById(m.id); if (!l) return "";
    const kit = kitFor(l), teams = new Set(kit.map((k) => k.owner)).size, d = launchDate(l);
    // Creating a launch sends nothing to Linear by itself: its issues are made from the Plan, after a confirm.
    const made = S.lin && S.lin.links && S.lin.links[l.id] && S.lin.links[l.id].issues, sent = !!made && Object.keys(made).length > 0;
    const row = (ic, b, say) => `<li><span class="cr-i">${icon(ic, 14)}</span><span class="grow"><b>${b}</b><span class="faint">${say}</span></span></li>`;
    return `<div class="modal cr" role="dialog" aria-modal="true" aria-label="${esc(l.name)} is planned">
      <div class="cr-b"><span class="cr-ok">${icon("check", 22)}</span>
        <h2>${esc(l.icon || "")} ${esc(l.name)} is planned</h2>
        <p class="muted">Here's what happened, and where to find it.</p>
        <ul class="cr-l">${row("calendar", d ? `On the calendar for ${fmtDay(d)}` : "On the calendar, with no day yet", d ? "On the Overview, behind this" : "Pick a day from its Overview")}${row("list", `${plural(kit.length, "touchpoint")} in its plan`, "Each with its day and the team that makes it")}${sent ? row("check", `${plural(teams, "team")} got their requests`, "As Linear issues, with their ready-by dates") : row("check", `${plural(teams, "team")} ${teams === 1 ? "has" : "have"} a part in it`, "Create their Linear issues from its Plan, when you're ready")}</ul></div>
      <div class="cr-f"><button class="btn" data-act="closeModal">Stay on the calendar</button><a class="btn primary" href="#/l/${esc(l.id)}">Open the launch ${icon("arrowR", 14)}</a></div></div>`;
  };
  // A short burst of confetti in the brand's own colours, drawn on one canvas and gone in about two seconds.
  function confetti() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cs = getComputedStyle(document.documentElement), col = ["--accent", "--positive", "--caution", "--content-primary", "--on-accent-subtle"].map((v) => cs.getPropertyValue(v).trim() || "#888");
    const c = Object.assign(document.createElement("canvas"), { className: "cr-cf" }), x = c.getContext("2d"), dpr = devicePixelRatio || 1;
    c.width = innerWidth * dpr; c.height = innerHeight * dpr; document.body.appendChild(c); x.scale(dpr, dpr);
    const ps = [...Array(140)].map(() => { const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.6, v = 7 + Math.random() * 8;
      return { x: innerWidth / 2, y: innerHeight * 0.42, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3, w: 6 + Math.random() * 6, h: 3 + Math.random() * 4, c: col[(Math.random() * col.length) | 0] }; });
    const t0 = performance.now();
    const step = (t) => {
      const k = (t - t0) / 2200; x.clearRect(0, 0, innerWidth, innerHeight);
      if (k >= 1) { c.remove(); return; }
      for (const p of ps) { p.vy += 0.28; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        x.save(); x.globalAlpha = Math.min(1, 1.6 - k * 1.6); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); x.restore(); }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  V1.confetti = confetti;
})();
