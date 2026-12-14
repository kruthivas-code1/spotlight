/* New launch: three things about it, and the playbook plans the rest. */
(() => {
  const ICON_CHOICES = ["📣", "🎬", "🎯", "🔌", "⚡", "🐙", "🎚️", "🎄", "🏷️"];
  const fresh = () => ({ name: "", kind: "feature", icon: "📣", date: toISO(addDays(TODAY, 28)), noDate: false, ga: true, ticks: { "feature:0": true }, override: null, disagree: false });
  let F = fresh();

  const computed = () => {
    const t = (lv, n) => [...Array(n)].map((_, i) => !!F.ticks[`${lv}:${i}`]);
    if (t("big", 3).every(Boolean)) return "big";
    if (t("feature", 2).some(Boolean)) return "feature";
    if (t("improvement", 2).some(Boolean)) return "improvement";
    return null;
  };
  const level = () => (F.kind === "festival" ? "festival" : F.override || computed());
  const date = () => (F.noDate || !F.date ? null : parseISO(F.date));

  function kit() {
    const lv = level();
    if (lv === "festival") return FESTIVAL_KIT.map((k) => ({ ...k, before: k.before }));
    if (!lv) return [];
    const i = levelIdx(lv);
    return KIT_TEMPLATE.filter((k) => k.before[i] != null).map((k) => ({ ...k, before: k.before[i] }));
  }

  function gets() {
    const lv = level();
    const d = date();
    const items = kit();
    const tps = lv === "festival" ? FESTIVAL_KIT.map((k) => k.name) : lv ? touchpointsFor(lv).map((t) => t.name) : [];
    const groups = Object.entries(KIT_GROUPS).map(([k, g]) => ({ g, n: items.filter((i) => i.group === k).length })).filter((x) => x.n);
    const first = items.slice().sort((a, b) => b.before - a.before)[0];
    const near = festivalsNear(d);
    const rel = (f) => { const n = daysFrom(parseISO(f.date), d); return n > 0 ? `${plural(n, "day")} before` : n < 0 ? `${plural(-n, "day")} after` : "the same day"; };
    return `<aside class="card nl-gets">
      <div class="card-body">
        <h3 class="nl-h3">What it gets</h3>
        <div class="nl-who"><span class="tile">${F.icon}</span><div><b>${esc(F.name || "Your launch")}</b><span class="muted">${esc(levelName(lv))}</span></div></div>
        ${lv ? `
        <h4 class="nl-h4">${plural(tps.length, lv === "festival" ? "festival piece" : "touchpoint")}</h4>
        <div class="nl-chips">${tps.map((t) => `<span class="chip">${esc(t)}</span>`).join("")}</div>
        <h4 class="nl-h4">A campaign kit of ${items.length}</h4>
        <div class="nl-groups">${groups.map(({ g, n }) => `<div class="nl-g">${icon(g.icon, 15)}<span class="grow">${esc(g.name)}</span><span class="muted tnum">${n}</span></div>`).join("")}</div>
        ${first ? `<p class="muted nl-first">First due: ${esc(first.name)}, ${d ? fmtDay(addDays(d, -first.before)) : `${first.before} days before`}</p>` : ""}
        ` : `<p class="muted nl-first">Tick what's true about it, and its touchpoints and kit show here.</p>`}
        ${near.length ? `<div class="box warn nl-watch"><h4>Watch out</h4><ul>${near.map((f) => `<li>${esc(f.name)} (${esc(f.where)}) ${rel(f)}: worth knowing.</li>`).join("")}</ul></div>` : ""}
      </div>
    </aside>`;
  }

  const levelCol = (key) => {
    const L = LEVELS[key];
    const on = level() === key;
    return `<div class="nl-lv ${on ? "on" : ""}"><b>${L.name}</b><span class="muted">${L.rule === "ticks all" ? "Ticks all of these" : "Ticks any of these"}</span>
      ${L.boxes.map((b, i) => `<label class="check"><input type="checkbox" data-in="nlTick" data-k="${key}:${i}" ${F.ticks[`${key}:${i}`] ? "checked" : ""}><span>${esc(b)}</span></label>`).join("")}</div>`;
  };

  SCREENS.new = () => {
    const lv = level();
    const fest = F.kind === "festival";
    return `<div class="page nl">
      <div class="page-head"><div><h1>New launch</h1><p class="sub">Three things about it, and the playbook plans the rest: its touchpoints, its campaign kit and their dates.</p></div>
        <a class="btn lg" href="#/launches">Cancel</a></div>
      <div class="nl-grid">
        <section class="card nl-form">
          <div class="nl-sec"><span class="nl-n">1</span><div class="grow"><h2>What is it?</h2>
            <div class="field" style="margin-top:14px"><div class="field-top"><b>Name</b><span class="tnum" data-nl-count>${F.name.length} / 48</span></div>
              <p class="help">As people will see it.</p>
              <input class="input nl-name" maxlength="48" placeholder="Team workspaces" value="${esc(F.name)}" data-in="nlName"></div>
            <div class="nl-inline">
              <div class="field"><div class="field-top"><b>Kind</b></div><div class="seg"><button data-act="nlKind" data-k="feature" aria-pressed="${!fest}">Feature</button><button data-act="nlKind" data-k="festival" aria-pressed="${fest}">Festival</button></div></div>
              <div class="field"><div class="field-top"><b>Icon</b></div><div class="nl-icons">${ICON_CHOICES.map((e) => `<button class="${e === F.icon ? "on" : ""}" data-act="nlIcon" data-e="${e}" aria-label="Icon ${e}">${e}</button>`).join("")}</div></div>
            </div></div></div>
          <div class="nl-sec"><span class="nl-n">2</span><div class="grow"><h2>When does it go out?</h2>
            <div class="field" style="margin-top:14px"><div class="field-top"><b>Launch day</b></div><p class="help">The first users get it.</p>
              <input type="date" class="input nl-date" value="${F.date}" ${F.noDate ? "disabled" : ""} data-in="nlDate"></div>
            <label class="check" style="margin-top:10px"><input type="checkbox" data-in="nlNoDate" ${F.noDate ? "checked" : ""}><span>No date yet</span></label>
            ${fest ? "" : `<div class="field" style="margin-top:18px"><div class="field-top"><b>General Access</b></div><p class="help">Everyone has it: social, PR and the blog go out then.</p>
              <label class="check" style="margin-top:4px"><input type="checkbox" data-in="nlGa" ${F.ga ? "checked" : ""}><span>Everyone gets it on launch day</span></label></div>`}
          </div></div>
          <div class="nl-sec"><span class="nl-n">3</span><div class="grow"><h2>What level is it?</h2>
            ${fest ? `<p class="muted" style="margin-top:6px">A festival gets the festival kit: theme, offer, landing page, the product dressed up, the agent's voice, tooltips, templates and a viral piece.</p>` : `
            <p class="muted" style="margin-top:2px">Tick what's true. It gets the highest level whose boxes it ticks.</p>
            <div class="nl-levels">${levelCol("big")}${levelCol("feature")}${levelCol("improvement")}</div>
            <div class="nl-result"><b>${lv ? `It's ${lv === "improvement" ? "an" : "a"} ${LEVELS[lv].name}` : "Tick what's true"}${F.override ? ' <span class="muted" style="font-weight:400">· the team chose it</span>' : ""}</b>
              ${F.disagree ? `<div class="seg">${["big", "feature", "improvement"].map((k) => `<button data-act="nlPick" data-k="${k}" aria-pressed="${lv === k}">${LEVELS[k].name}</button>`).join("")}</div>` : `<button class="btn sm" data-act="nlDisagree">The team disagrees</button>`}</div>`}
          </div></div>
          <div class="nl-foot"><p class="muted">Next, its shared assets: the copy, photos and videos every kit item fills from.</p>
            <button class="btn primary lg" data-act="nlCreate">Create launch, then its assets</button></div>
        </section>
        ${gets()}
      </div>
    </div>`;
  };

  const patch = () => { const el = document.querySelector(".nl-gets"); if (el) el.outerHTML = gets(); };
  IN.nlName = (el) => { F.name = el.value; const c = document.querySelector("[data-nl-count]"); if (c) c.textContent = `${F.name.length} / 48`; patch(); };
  IN.nlDate = (el) => { F.date = el.value; patch(); };
  IN.nlNoDate = (el) => { F.noDate = el.checked; return true; };
  IN.nlGa = (el) => { F.ga = el.checked; };
  IN.nlTick = (el) => { F.ticks[el.dataset.k] = el.checked; F.override = null; return true; };
  ACT.nlKind = (el) => { F.kind = el.dataset.k; };
  ACT.nlIcon = (el) => { F.icon = el.dataset.e; };
  ACT.nlDisagree = () => { F.disagree = true; };
  ACT.nlPick = (el) => { F.override = el.dataset.k; };
  ACT.nlCreate = () => {
    const name = F.name.trim();
    if (!name) { toast("Give it a name first"); render(); document.querySelector(".nl-name")?.focus(); return false; }
    const lv = level();
    if (!lv) { toast("Tick what's true, so it gets a level"); return; }
    const id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24) + "-" + (Date.now() % 1000);
    const l = { id, pb: 2, name, icon: F.icon, kind: F.kind, level: lv, date: F.noDate ? null : F.date || null, planned: { sprint: 27, on: "12 Nov" }, gaOnLaunch: F.ga };
    if (F.kind === "festival") l.festival = name;
    const at = LAUNCHES.findIndex((x) => x.example);
    LAUNCHES.splice(at < 0 ? LAUNCHES.length : at, 0, l);
    F = fresh();
    toast(`${name} is planned`);
    go(`#/l/${id}/assets`);
    return false;
  };
})();
