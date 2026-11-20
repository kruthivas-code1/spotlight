/* How it works: a launch's four steps, the journey in scopes, the levels, the rules and the words it uses. */
(() => {
  const STEP_LINES = {
    plan: "Claude plans it from Linear: its level, its dates, what clashes and what's late.",
    assets: "Its copy, photos and videos, written once. Every kit item fills from them.",
    kit: "Every touchpoint's words and pictures, owned, due, and approved.",
    preview: "Every touchpoint as a user meets it, in the launch's own words and dates.",
  };
  SCREENS.how = () => {
    const steps = STEPS.map((s) => `<a class="hw-step" href="#/l/github/${s.key}"><span class="hw-n tnum">${s.n}</span><b>${s.name}</b><p class="muted">${esc(STEP_LINES[s.key])}</p></a>`).join("");
    const scopes = SCOPES.map((s) => {
      const tps = TOUCHPOINTS.filter((t) => t.scope === s.n);
      return `<div class="hw-scope"><span class="muted hw-sn">Scope ${s.n} · ${esc(s.sub)}</span><b>${esc(s.name)}</b><p class="muted">${esc(s.line)}</p>
        <p class="hw-tps">${tps.map((t) => `<span class="chip">${esc(t.name)}</span>`).join("")}</p></div>`;
    }).join("");
    const levels = Object.values(LEVELS).map((L) => `<div class="hw-lv"><p><b>${L.name}</b> <span class="muted">· ${L.rule} · ${L.touchpoints} touchpoints</span></p><p>${esc(L.boxes.join("; "))}.</p></div>`).join("");
    const rules = RULES.map((r, i) => `<li><span class="muted tnum">${i + 1}</span><div><b>${esc(r.t)}</b><p class="muted">${esc(r.d)}</p></div></li>`).join("");
    const words = GLOSSARY.map((g) => `<div><b>${esc(g.w)}</b><p class="muted">${esc(g.d)}</p></div>`).join("");
    return `<div class="page">
      <div class="page-head"><div><h1>How it works</h1>
        <p class="sub">Spotlight makes every new feature noticed and used. The ToF pod runs it; Claude plans it; every team does its part.</p></div>
        <a class="btn primary lg" href="#/l/github/plan">Walk through the example</a></div>
      <div class="hw">
        <section class="card"><div class="card-head"><div><h2>A launch, in four steps</h2><p>Every launch has a page with these four steps, in this order.</p></div></div>
          <div class="card-body hw-steps">${steps}</div></section>
        <section class="card"><div class="card-head"><div><h2>The journey, in scopes</h2><p>What a person goes through, from hearing about a feature to succeeding with it.</p></div></div>
          <div class="card-body hw-scopes">${scopes}</div></section>
        <div class="hw-two">
          <section class="card"><div class="card-head"><div><h2>Levels</h2><p>A feature gets the highest level whose boxes it ticks.</p></div></div>
            <div class="card-body hw-lvs">${levels}</div></section>
          <section class="card"><div class="card-head"><div><h2>Rules that always hold</h2><p>Every touchpoint keeps these true.</p></div></div>
            <div class="card-body"><ol class="hw-rules">${rules}</ol></div></section>
        </div>
        <section class="card"><div class="card-head"><div><h2>The words it uses</h2><p>What Spotlight means by each, so every team says the same.</p></div></div>
          <div class="card-body hw-words">${words}</div></section>
      </div>
    </div>`;
  };
})();
