/* ── Sign in, redone (5–6 Dec) ──
   The first screen, before the welcome. Always dark, with one card on a calendar wall: months in a loose grid, dark
   until your pointer lights the days around it (a slow light drifts when there's no pointer), and a card for any day
   you point at. Now and then a route of light runs from the card to a touchpoint.
   The card: the places a launch reaches orbiting Emergent's logo, one line on what it is, Continue with Google (56 tall),
   and the @emergent.sh hint at its foot. A problem shows as a note above the button.
   Continue with Google signs you in and opens the onboarding (the welcome, then its three steps). No real sign-in.
   ⌘K › Who is looking › Sign-in page: Previous brings back the one before. The new one is also its own flow. */
(() => {
  if (typeof MODALS === "undefined" || !MODALS.v1Auth) return;
  S.signLook ||= store.get("signLook") === "new" ? "new" : "previous";
  const prev = MODALS.v1Auth;
  const G = '<svg class="si-g" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
  const PLACES = [
    ["Email", '<path d="M3.5 6.5h17v11h-17z"/><path d="m4 7 8 6 8-6"/>'],
    ["Push", '<path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>'],
    ["Banner", '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M3.5 10h17"/>'],
    ["Social", '<path d="M4 12.5 18.5 6v12L4 12.5z"/><path d="M8 14v4.5"/>'],
    ["In-app", '<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M10.5 17.5h3"/>'],
    ["Blog", '<path d="M5 4.5h14v15H5z"/><path d="M8.5 9h7M8.5 12.5h7M8.5 16h4"/>'],
  ];
  // Emergent's "e", as on the Emergent app's own sign-in (E1ectron src/assets/LoginLogo.svg).
  const EM = '<svg width="32" height="32" viewBox="20 20 40 40" fill="currentColor" aria-hidden="true"><path d="M58.6989 39.5425C58.749 46.7476 54.6071 53.6427 47.6038 56.7608C40.6005 59.8788 32.7049 58.3432 27.384 53.4847L33.2294 50.8822C36.7687 53.0175 41.2601 53.4459 45.3227 51.6371C49.3852 49.8284 52.0723 46.2039 52.8536 42.1449L58.6989 39.5425Z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M57.0785 32.0786L57.8389 33.7865L23.682 48.9941L22.9408 47.3294L22.9214 47.2861C18.722 37.8539 22.9639 26.8033 32.3961 22.6038C41.8283 18.4043 52.879 22.6464 57.0785 32.0786ZM27.0193 41.3687C26.2904 35.7762 29.2617 30.1384 34.6773 27.7272C40.0929 25.316 46.2708 26.8803 49.9391 31.1642L27.0193 41.3687Z"/></svg>';
  let shown = null;

  MODALS.v1Auth = (m) => {
    if (S.signLook !== "new") return prev(m);
    const a = S.auth, busy = a === "busy";
    const google = (label) => `<button class="btn si-btn" data-act="v1SignIn" ${busy ? "disabled" : ""}>${busy ? '<span class="si-spin" aria-hidden="true"></span>Opening Google…' : G + label}</button>`;
    const act = a === "denied"
      ? `<div class="si-note bad" role="alert">${icon("alert", 16)}<div><b>You don't have access yet</b><span>someone@gmail.com isn't an Emergent account, or an admin hasn't added you.</span></div></div>${google("Choose another account")}<button class="btn ghost si-more" data-act="v1AskAccess">Ask an admin for access</button>`
      : a === "sent"
      ? `<div class="si-note ok" role="status">${icon("check", 16)}<div><b>Request sent</b><span>The Spotlight admins have it. You'll get an email when you're added, usually the same day.</span></div></div>${google("Continue with Google")}`
      : `${a === "out" && store.get("onboarded") ? `<div class="si-note">${icon("clock", 16)}<div><b>You're signed out</b><span>Sign in again to pick up where you left off.</span></div></div>` : ""}${google("Continue with Google")}`;
    const R = typeof innerWidth !== "undefined" && innerWidth < 768 ? 64 : 78;
    const orbit = PLACES.map(([n, d], i) => { const ang = (i / PLACES.length) * Math.PI * 2 - Math.PI / 2, deg = (ang * 180) / Math.PI;
      return `<span class="si-spoke" style="width:${R - 40}px; transform: rotate(${deg}deg) translateX(34px)"></span><span class="si-chip" style="transform: translate(${Math.cos(ang) * R}px, ${Math.sin(ang) * R}px)"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-label="${n}">${d}</svg></span>`; }).join("");
    const enter = shown === null; shown = a;
    return `<div class="si" role="dialog" aria-modal="true" aria-labelledby="si-t"><canvas class="si-wall" aria-hidden="true"></canvas>
      <section class="si-card ${enter ? "in" : ""}">
        <div class="si-hero" aria-hidden="true"><svg class="si-rings" viewBox="0 0 200 200"><circle cx="100" cy="100" r="50"/><circle cx="100" cy="100" r="78"/></svg><div class="si-orbit">${orbit}</div><span class="si-tile">${EM}</span></div>
        <div class="si-copy"><h1 id="si-t">Every launch, in one place</h1><p>Pick a size and a day; the playbook plans every touchpoint. Each team makes its part, and you see what worked.</p></div>
        <div class="si-act">${act}</div>
        <p class="si-hint">Use your @emergent.sh Google account</p>
      </section></div>`;
  };

/* The wall's day cards come from the real calendar and the playbook (10 Dec): a launch's own day says what size it
   is and how many touchpoints its plan has; a day something is due says which touchpoint, for which launch and team.
   Days with nothing real borrow a touchpoint name from the playbook, never a made-up one. */
let REAL = null;
const realDays = () => {
  if (REAL) return REAL; REAL = {};
  try {
    for (const l of LAUNCHES.filter((x) => !x.example && launchDate(x))) {
      const iso = toISO(launchDate(l)), ks = kitFor(l);
      (REAL[iso] ||= { launches: [], tps: [] }).launches.push({ name: l.name, size: l.kind === "festival" ? "Festival" : levelName(levelOf(l) || "feature"), n: ks.length });
      for (const k of ks) if (k.due) (REAL[toISO(k.due)] ||= { launches: [], tps: [] }).tps.push({ name: k.name, launch: l.name, team: V1.teamOf ? V1.teamOf(k) : k.owner });
    }
  } catch (e) { REAL = {}; }
  return REAL;
};
const PB_NAMES = () => (typeof KIT_TEMPLATE !== "undefined" ? KIT_TEMPLATE.map((k) => k.name) : ["Launch email"]);
const PB_LAUNCHES = () => { let n = []; try { n = LAUNCHES.filter((x) => !x.example).map((x) => x.name); } catch (e) {} return n.length ? n : ["A launch"]; };
const wall = (() => {
  /* ── The launch wall, as a calendar (v6) ──
     Months in a loose grid, each a real month of 6 weeks, the neighbouring months' days filling its edges, dimmer;
     one empty column and row between months. Each month has its name on its 1st and a faint shade of its own. It sits dark. Your pointer is
     the spotlight: the days around it come up, with their dates and touchpoints, and pointing at one day opens a card
     with what's on it. With no pointer (or on a phone) a soft light drifts slowly instead. Now and then a route runs
     from the card to a touchpoint. */
  let cv = null, cx = null, tip = null;
  const D = 34, G = 4, STEP = D + G;
  const TD = (() => { const t = new Date(TODAY); t.setHours(0, 0, 0, 0); return t; })(); // the playground's today
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const LAUNCHES = ["Social Media Agent", "Connectors", "Christmas", "Video Agent", "Teams", "Mobile apps", "Pro plan"];
  const KINDS = ["Email", "Push notification", "Home banner", "Social post", "In-app message", "Blog post", "Teaser card"];
  let W = 0, H = 0, cols = 0, rows = 0, cells = [], ink = {}, look = "routes", moving = true, ccx = 0, ccy = 0, box = null, ox = 0, oy = 0, cardRect = null;
  let routes = [], targets = [], nextRoute = 0, ri = 0, lvMap = new Uint8Array(0), hover = -1;
  const mouse = { x: -999, y: -999, at: -1e9 }, light = { x: 0, y: 0 };
  let pulses = [], nextPulse = 0, t0 = performance.now(), last = t0;
  const PERIOD = 3.2, SPEED = 16, ROUTE_EVERY = 0.55;

  function readInk() {
    const probe = document.createElement("i"); document.body.appendChild(probe);
    const mix = (v, p) => { probe.style.color = `color-mix(in srgb, var(${v}) ${p}%, transparent)`; return getComputedStyle(probe).color; };
    const get = (v) => { probe.style.color = `var(${v})`; return getComputedStyle(probe).color; };
    ink = { a: mix("--content-primary", 2.5), b: mix("--content-primary", 4), wk: mix("--content-primary", 1.5),
      r1: mix("--content-primary", 7), r2: mix("--content-primary", 11), r3: mix("--content-primary", 16),
      l2: mix("--content-primary", 20), l3: mix("--content-primary", 60), num: get("--content-primary"),
      accent: get("--accent"), soft: mix("--accent", 40), faint: mix("--accent", 16), card: get("--surface-canvas"), ring: get("--accent") };
    probe.remove();
  }
  const hash = (a, b) => Math.abs(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1;
  function layout() {
    const dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const card = (cardRect = document.querySelector(".si-card").getBoundingClientRect()); ccx = card.left + card.width / 2; ccy = card.top + card.height / 2;
    // Months in a grid: each one 7 days by 6 weeks, with one empty column and one empty row between months. The days
    // of the months either side fill a month's first and last week, dimmer, the way a calendar app shows them.
    const BW = 8 * STEP, BH = 7 * STEP, nbx = Math.ceil(W / BW) + 2, nby = Math.ceil(H / BH) + 2; cols = nbx * 8; rows = nby * 7;
    const cbx = Math.floor(nbx / 2), cby = Math.floor(nby / 2);
    ox = ccx - (cbx * BW + 3.5 * STEP) - D / 2 + G / 2; oy = ccy - (cby * BH + 3 * STEP) - D / 2;
    cells = new Array(cols * rows);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const bx = Math.floor(c / 8), by = Math.floor(r / 7), dc = c % 8, dr = r % 7;
      const cell = { x: ox + c * STEP, y: oy + r * STEP, c, r, day: null, v: 0, rv: 0, kind: 0, hit: -1e9, hitA: 0, d: 0 };
      if (dc < 7 && dr < 6) {
        const m = TD.getMonth() + (by - cby) * nbx + (bx - cbx), yy = TD.getFullYear() + Math.floor(m / 12), mo = ((m % 12) + 12) % 12;
        const first = new Date(yy, mo, 1), date = new Date(yy, mo, 1 - first.getDay() + dr * 7 + dc);
        const y = date.getFullYear(), dmo = date.getMonth(), d = date.getDate(), ghost = dmo !== mo, h = hash(y * 13 + dmo, d), wk = dc === 0 || dc === 6;
        Object.assign(cell, { day: date, wk, ghost, alt: (yy * 12 + mo) % 2, kind: ghost ? 0 : h < 0.02 ? 2 : !wk && h < 0.11 ? 1 : 0, h, today: !ghost && +date === +TD, first: !ghost && d === 1 });
      }
      cell.d = Math.max(Math.abs(cell.x + D / 2 - ccx), Math.abs(cell.y + D / 2 - ccy)) / STEP;
      cells[r * cols + c] = cell;
    }
    if (!light.x) { light.x = W * 0.72; light.y = H * 0.3; }
    box = { c0: Math.floor((card.left - ox) / STEP), c1: Math.ceil((card.right - ox) / STEP) - 1, r0: Math.floor((card.top - oy) / STEP), r1: Math.ceil((card.bottom - oy) / STEP) - 1 };
    targets = cells.map((c, i) => [c, i]).filter(([c]) => c.kind && c.x > 0 && c.y > 0 && c.x < W - D && c.y < H - D && !inBox(c.c, c.r, 1))
      .sort((a, b) => Math.atan2(a[0].y - ccy, a[0].x - ccx) - Math.atan2(b[0].y - ccy, b[0].x - ccx)).map(([, i]) => i);
    lvMap = new Uint8Array(cells.length); routes = [];
  }
  const inBox = (c, r, pad = 0) => c >= box.c0 - pad && c <= box.c1 + pad && r >= box.r0 - pad && r <= box.r1 + pad;
  function route(ti) {
    const tc = ti % cols, tr = (ti / cols) | 0, path = [];
    const dx = tc < box.c0 ? -1 : tc > box.c1 ? 1 : 0, dy = tr < box.r0 ? -1 : tr > box.r1 ? 1 : 0;
    const horiz = dx && (!dy || Math.abs(tc - (dx < 0 ? box.c0 : box.c1)) > Math.abs(tr - (dy < 0 ? box.r0 : box.r1)));
    let c = horiz ? (dx < 0 ? box.c0 - 1 : box.c1 + 1) : Math.max(box.c0, Math.min(box.c1, tc));
    let r = horiz ? Math.max(box.r0, Math.min(box.r1, tr)) : (dy < 0 ? box.r0 - 1 : box.r1 + 1);
    path.push(r * cols + c);
    if (horiz) { while (c !== tc) { c += Math.sign(tc - c); path.push(r * cols + c); } while (r !== tr) { r += Math.sign(tr - r); path.push(r * cols + c); } }
    else { while (r !== tr) { r += Math.sign(tr - r); path.push(r * cols + c); } while (c !== tc) { c += Math.sign(tc - c); path.push(r * cols + c); } }
    return path;
  }
  const band = (x) => (x < 0 ? 0 : x < 1.2 ? 3 : x < 3 ? 2 : x < 5 ? 1 : 0);
  const rr = (x, y, w, h, r) => { cx.beginPath(); cx.roundRect(x, y, w, h, r); };
  const FONT = "'Inter Variable', Inter, system-ui, sans-serif";

  function frame(now, dt) {
    const t = (now - t0) / 1000;
    if (look === "pulse" && moving && t >= nextPulse) { pulses.push({ at: t, sp: SPEED, blue: false }); nextPulse = t + PERIOD; }
    pulses = pulses.filter((p) => (t - p.at) * p.sp < Math.max(cols, rows) + 8);
    const beam = ((t * 6) % (cols + 14)) - 6;
    // The spotlight: your pointer while you move it, else a slow drift.
    const follow = now - mouse.at < 2500, k = dt ? 1 - Math.pow(0.0005, dt * (follow ? 2.2 : 0.35)) : 1;
    light.x += ((follow ? mouse.x : W / 2 + Math.sin(t * 0.11) * W * 0.38) - light.x) * k;
    light.y += ((follow ? mouse.y : H / 2 + Math.sin(t * 0.17 + 1) * H * 0.34) - light.y) * k;
    const LR = follow ? 170 : 220;
    if (look === "routes") {
      if (moving && targets.length) while (t >= nextRoute) { const ti = targets[ri % targets.length]; ri += 11; routes.push({ at: nextRoute, path: route(ti), ti, done: false }); nextRoute += ROUTE_EVERY; }
      lvMap.fill(0);
      routes = routes.filter((p) => (t - p.at) * 22 < p.path.length + 6);
      for (const p of routes) {
        const head = (t - p.at) * 22, n = p.path.length;
        for (let q = Math.max(0, Math.floor(head - 5)); q < Math.min(n, Math.ceil(head) + 1); q++) { const b = band(head - q); if (b > lvMap[p.path[q]]) lvMap[p.path[q]] = b; }
        if (!p.done && head >= n) { p.done = true; cells[p.ti].hit = now; }
      }
    }
    const ease = dt ? 1 - Math.pow(0.00002, dt) : 1, reveal = dt ? 1 - Math.pow(0.002, dt) : 1, hold = 2600;
    cx.clearRect(0, 0, W, H); cx.textBaseline = "top";
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i];
      if (!c.day || c.x > W || c.y > H || c.x < -STEP || c.y < -STEP) continue;
      // How much the spotlight shows this day: three steps of light, eased.
      const ld = Math.hypot(c.x + D / 2 - light.x, c.y + D / 2 - light.y) / LR;
      c.rv += ((ld < 0.45 ? 1 : ld < 0.75 ? 0.6 : ld < 1 ? 0.25 : 0) - c.rv) * reveal;
      let lv = 0, green = 0, blue = false;
      if (look === "pulse") for (const p of pulses) { const b = band((t - p.at) * p.sp - c.d); if (b > lv) lv = b; }
      else if (look === "sweep") lv = band(beam - c.c);
      else { green = lvMap[i]; lv = green; }
      for (const p of pulses) if (p.blue) { const b = band((t - p.at) * p.sp - c.d); if (b >= lv && b) { lv = b; blue = true; } }
      if (lv === 3 && c.kind && !green && now - c.hit > 600) c.hit = now;
      if (lv === 3 && blue) c.hitA = now;
      c.v += (lv - c.v) * ease;
      const v = c.v, rv = c.rv, since = now - c.hit, sinceA = now - c.hitA, on = c.kind && since < hold, hov = i === hover;
      const s = hov ? D + 4 : D, o = (D - s) / 2;
      let fill = c.ghost ? (rv > 0.45 ? ink.r1 : ink.wk) : rv > 0.8 ? ink.r3 : rv > 0.45 ? ink.r2 : rv > 0.15 ? ink.r1 : c.wk ? ink.wk : c.alt ? ink.b : ink.a;
      if (v > 2.5 && !green) fill = ink.l3; else if (v > 1.5 && !green) fill = ink.l2;
      if (green) fill = green === 3 ? ink.soft : ink.faint;
      if (sinceA < 380) fill = sinceA < 190 ? ink.accent : ink.soft;
      if (on) fill = since < hold * 0.35 ? ink.accent : ink.soft;
      if (hov) fill = on ? ink.accent : ink.l2;
      rr(c.x + o, c.y + o, s, s, 8); cx.fillStyle = fill; cx.fill();
      if (c.today) { cx.strokeStyle = ink.ring; cx.lineWidth = 1.5; rr(c.x + o + 0.75, c.y + o + 0.75, s - 1.5, s - 1.5, 7.5); cx.stroke(); }
      // Dates, month names and touchpoints come up with the light (and stay faint in the dark).
      const lit = (on && since < hold * 0.35) || sinceA < 190 || v > 2.5;
      const show = Math.max(rv, hov ? 1 : 0, c.first ? 0.35 : 0.06, on ? 0.9 : 0);
      cx.globalAlpha = Math.min(1, show * (c.ghost ? 0.3 : c.wk ? 0.6 : 0.85));
      cx.fillStyle = lit ? ink.card : ink.num;
      cx.font = c.first ? `600 10px ${FONT}` : `500 10px ${FONT}`;
      cx.fillText(c.first ? MONTHS[c.day.getMonth()].slice(0, 3) : String(c.day.getDate()), c.x + o + 5, c.y + o + 5);
      cx.globalAlpha = Math.min(1, Math.max(rv, on ? 1 : 0.18));
      if (c.kind && !lit) { cx.fillStyle = c.kind === 2 ? ink.accent : ink.soft; rr(c.x + o + 5, c.y + o + s - 8, c.kind === 2 ? s - 10 : (s - 10) * 0.55, 3, 1.5); cx.fill(); }
      cx.globalAlpha = 1;
    }
  }
  function tick(now) { if (!cv || !cv.isConnected) { running = false; return; } const dt = Math.min(0.05, (now - last) / 1000); last = now; frame(now, dt); if (moving) requestAnimationFrame(tick); else running = false; }
  function still() { const now = performance.now(); routes = []; frame(now, 0); }
  /* Pointing at a day: its card, revealed from the day outwards. */
  const fmt = (d) => `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
  function pick(x, y) {
    const cr = cardRect; if (x >= cr.left && x <= cr.right && y >= cr.top && y <= cr.bottom) return -1;
    const c = Math.floor((x - ox + G / 2) / STEP), r = Math.floor((y - oy + G / 2) / STEP);
    if (c < 0 || r < 0 || c >= cols || r >= rows) return -1;
    const i = r * cols + c; return cells[i] && cells[i].day && !cells[i].ghost ? i : -1;
  }
  function showTip(i) {
    hover = i; tip.classList.remove("on"); if (i < 0) return;
    const c = cells[i], d = c.day, k = Math.floor(c.h * 997);
    const real = realDays()[toISO(d)], LS = PB_LAUNCHES(), NS = PB_NAMES();
    const what = real && real.launches.length ? `<span class="si-tl"><i class="big"></i><b>${esc(real.launches[0].name)} launches</b></span><span class="si-ts">${esc(real.launches[0].size)} · ${plural(real.launches[0].n, "touchpoint")} in its plan</span>`
      : real && real.tps.length ? `<span class="si-tl"><i></i><b>${esc(real.tps[0].name)}${real.tps.length > 1 ? ` +${real.tps.length - 1}` : ""}</b></span><span class="si-ts">${esc(real.tps[0].launch)} · ${esc(real.tps[0].team)}</span>`
      : c.kind === 2 ? `<span class="si-tl"><i class="big"></i><b>${LS[0] === "A launch" ? "A launch day" : `${esc(LS[k % LS.length])} launches`}</b></span><span class="si-ts">A launch day</span>`
      : c.kind ? `<span class="si-tl"><i></i><b>${esc(NS[k % NS.length])}</b></span><span class="si-ts">${esc(LS[(k >> 3) % LS.length])} · from the playbook</span>`
      : `<span class="si-ts">${c.wk ? "Weekend · nothing goes out" : "Nothing planned yet"}</span>`;
    tip.innerHTML = `<span class="si-td">${c.today ? "Today · " : ""}${fmt(d)}</span>${what}`;
    const tw = tip.offsetWidth, th = tip.offsetHeight, below = c.y - th - 10 < 8;
    const x = Math.max(8, Math.min(W - tw - 8, c.x + D / 2 - tw / 2)), y = below ? c.y + D + 10 : c.y - th - 10;
    tip.style.transform = `translate(${x}px, ${y}px)`;
    tip.style.setProperty("--ox", `${c.x + D / 2 - x}px`); tip.style.setProperty("--oy", below ? "0px" : `${th}px`);
    void tip.offsetWidth; tip.classList.add("on");
  }
  addEventListener("pointermove", (e) => { if (!cv || !cv.isConnected) return; mouse.x = e.clientX; mouse.y = e.clientY; mouse.at = performance.now(); const i = pick(e.clientX, e.clientY); if (i !== hover) { showTip(i); if (!moving) frame(performance.now(), 0); } }, { passive: true });
  document.addEventListener("mouseleave", () => { showTip(-1); mouse.at = -1e9; });
  addEventListener("resize", () => { if (!cv || !cv.isConnected) return; layout(); showTip(-1); if (!moving) still(); });
  let running = false, attachedTheme = "";
  const themeKey = () => `${document.documentElement.dataset.theme || ""}|${document.documentElement.dataset.brand || ""}`;
  return {
    // Every draw makes a new canvas; the wall moves onto it and carries on where it was.
    attach(el) {
      if (!tip) { tip = document.createElement("div"); tip.className = "si-tip"; tip.setAttribute("aria-hidden", "true"); document.body.appendChild(tip); }
      if (el === cv && attachedTheme === themeKey()) return;
      const keep = cells; cv = el; cx = el.getContext("2d"); readInk(); attachedTheme = themeKey(); layout();
      if (keep.length === cells.length) cells.forEach((c, i) => { c.rv = keep[i].rv; c.v = keep[i].v; c.hit = keep[i].hit; });
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) { moving = false; still(); return; }
      if (!running) { running = true; last = performance.now(); if (!nextRoute) nextRoute = (last - t0) / 1000 + 0.6; requestAnimationFrame(tick); }
    },
    detach() { if (tip) tip.classList.remove("on"); hover = -1; cv = null; },
    retheme() { readInk(); if (!moving) still(); },
    setLook(v) { look = v; pulses = []; routes = []; nextRoute = (performance.now() - t0) / 1000; nextPulse = nextRoute + 0.2; if (!moving) still(); },
    setMoving(on) { if (on === moving) return; moving = on; if (on) { last = performance.now(); requestAnimationFrame(tick); } else still(); },
    burst() { pulses.push({ at: (performance.now() - t0) / 1000, sp: 34, blue: true }); nextPulse = (performance.now() - t0) / 1000 + PERIOD; if (!moving) { moving = true; last = performance.now(); requestAnimationFrame(tick); } },
    hoverAt(x, y) { mouse.x = x; mouse.y = y; mouse.at = performance.now(); showTip(pick(x, y)); },
  };
})();

  V1.signWall = wall;
  /* The sign-in is always dark: while it shows, the page takes the dark mode, and gets its own back after. */
  let ownTheme = null, lit = 0, timer = null;
  const stepOrbit = () => { const chips = document.querySelectorAll(".si-chip"), spokes = document.querySelectorAll(".si-spoke"); if (!chips.length) { clearInterval(timer); timer = null; return; }
    chips.forEach((c, i) => c.classList.toggle("on", i === lit)); spokes.forEach((s, i) => s.classList.toggle("on", i === lit)); lit = (lit + 1) % chips.length; };
  AFTER.push(() => {
    const el = document.querySelector(".si-wall"), root = document.documentElement;
    if (el) {
      if (ownTheme === null) { ownTheme = root.dataset.theme || ""; }
      if (root.dataset.theme !== "dark") root.dataset.theme = "dark";
      wall.attach(el);
      if (!timer && !matchMedia("(prefers-reduced-motion: reduce)").matches) { stepOrbit(); timer = setInterval(stepOrbit, 900); } else if (timer) { const c = document.querySelectorAll(".si-chip"); c.forEach((x, i) => x.classList.toggle("on", i === (lit + c.length - 1) % c.length)); }
    } else {
      shown = null; wall.detach();
      if (ownTheme !== null) { ownTheme = null; if (typeof applyTheme === "function") applyTheme(); }
    }
  });
  /* Continue with Google: the launch pulse, signed in, then the onboarding. */
  const signIn = ACT.v1SignIn;
  ACT.v1SignIn = (el, e) => {
    if (S.signLook !== "new") return signIn(el, e);
    wall.burst(); const r = signIn(el, e);
    // 11 Dec: only someone new gets the onboarding; signing back in goes straight to Spotlight.
    setTimeout(() => { if (S.auth === "in" && V1.onb && !store.get("onboarded")) { V1.onb(0); render(); } }, 950);
    return r;
  };
})();
