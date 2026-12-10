/* The app's own pieces that used to live beside the playground's ⌘K: the onboarding (a new person's first visit),
   the connectors (the claude.ai Linear and MoEngage connectors, as they are), and the brand. */
(() => {
  const onb = (step) => { S.onb = { step }; S.modal = { kind: "v1Onb" }; };
  S.conn = { linear: "real", moe: "real" };
  document.documentElement.dataset.brand = "blue";
  // A person's first visit opens the onboarding, once.
  let done = false;
  // The test build opens it only when a test asks (?onboarding), so screen checks aren't covered by it.
  AFTER.push(() => { if (done) return; done = true; if (!store.get("onboarded") && (!TEST_BUILD || /[?&]onboarding\b/.test(location.search))) setTimeout(() => { onb(0); render(); }, 0); });
  if (TEST_BUILD) V1.testOnb = onb;

  /* The onboarding: a welcome, then three short steps: what it is · how Spotlight works · your name and team (27 Nov:
     About you comes last; no Skip; the welcome has no progress, its button in the middle).
     (26 Nov: a welcome comes first; What you mostly do, Your access and You're set were removed; everyone joins
     as an Editor for now, so access isn't shown; a team can be one that isn't listed.) */
  const STEPS = ["Welcome", "What it is", "How it works", "About you"];
  const finish = () => { store.set("onboarded", true); S.modal = null; };
  /* About you: what Spotlight needs to know before it can put your work first. Name, team and what you do here are
     required; access is not asked, it is given by the playbook admins, so it is only shown. */
  const DOES = [["plan", "Plan launches", "Start launches and pick their day"], ["make", "Make touchpoints", "Write, design or build what people see"], ["review", "Review and approve", "Sign off plans, words and events"], ["follow", "Keep an eye", "Follow what's coming and when"]];
  V1.DOES = DOES;
  S.me = store.get("me") && typeof store.get("me") === "object" ? store.get("me") : { name: "", does: "" };
  const saveMe = () => store.set("me", S.me);
  const aboutMissing = () => [!S.me.name.trim() && "your name", (!store.get("role") || !String(S.role || "").trim() || S.role === "All teams") && "your team"].filter(Boolean);
  /* How Spotlight works (step 2) is parked (10 Dec): Next and Back skip it and the dots leave it out. */
  const howOff = () => true;
  const shownSteps = () => [1, 2, 3].filter((n) => n !== 2 || !howOff());
  S.onbTeamLook = "dropdown"; // 10 Dec: the team is a picker
  ACT.v1OnbMenu = () => { S.onbMenu = !S.onbMenu; };
  ACT.v1OnbPick = (el) => { S.onbMenu = false; if (el.dataset.v === "__other") ACT.v1OnbOther(); else ACT.v1OnbTeam({ dataset: { t: el.dataset.v } }); };
  addEventListener("pointerdown", (e) => { if (S.onbMenu && !e.target.closest(".onb-pick")) { S.onbMenu = false; render(); } });
  addEventListener("keydown", (e) => { if (S.onbMenu && e.key === "Escape") { S.onbMenu = false; render(); } });
  ACT.v1OnbNext = () => {
    if (S.onb.step === 3) { const miss = aboutMissing(); if (miss.length) { S.onb.tried = true; return; } }
    if (S.onb.step >= STEPS.length - 1) return finish(); S.onb.step++;
    if (S.onb.step === 2 && howOff()) S.onb.step = 3;
  };
  IN.v1OnbName = (el) => { S.me.name = el.value.slice(0, 40); saveMe(); return true; };
  ACT.v1OnbDoes = (el) => { S.me.does = el.dataset.v; saveMe(); };
  ACT.v1OnbBack = () => { S.onb.step = Math.max(0, S.onb.step - 1); if (S.onb.step === 2 && howOff()) S.onb.step = 1; };
  ACT.v1OnbSkip = () => finish();
  ACT.v1OnbMine = () => { finish(); location.hash = "#/mine"; };
  ACT.v1OnbTeam = (el) => { S.onbOther = false; S.role = el.dataset.t; store.set("role", S.role); };
  // A team that isn't listed: pick Other, then type its name.
  ACT.v1OnbOther = () => { S.onbOther = true; if (ROLES.includes(S.role)) { S.role = ""; store.set("role", ""); } setTimeout(() => document.querySelector(".onb-otheri")?.focus(), 0); };
  IN.v1OnbOther = (el) => { S.role = el.value.slice(0, 40); store.set("role", S.role.trim()); return true; };
  ACT.v1OnbNew = () => { finish(); location.hash = "#/new"; };
  ACT.v1OnbLook = () => { finish(); location.hash = "#/launches"; };

  const ROLES = ["ToF pod", "Feature's pod", "Marketing", "Support", "Design", "Business and product"];
  // About you leaves out the two pods (27 Nov); they're still teams elsewhere, and Other covers anyone not listed.
  const ONB_HIDE = ["ToF pod", "Feature's pod"];
  const ROLE_SAY = { "ToF pod": "Home cards, emails, SMS", "Feature's pod": "In-product tips and tours", Marketing: "Pages, posts, PR", Support: "Help articles and briefs", Design: "Art and screenshots", "Business and product": "Offers and pricing" };
  const step = (s) => {
    // A welcome to the tool first (no name yet): one launch, and the touchpoints it hands to each team.
    if (s === 0) {
      const chip = (cls, ic, t, team) => `<span class="onb-vc ${cls}"><span class="onb-vi">${icon(ic, 12)}</span><span><b>${t}</b><i>${team}</i></span></span>`;
      // The modal's base layout (Figma 🚀 Modals 2716:41020): a 16:9 picture area across the top with the visual in
      // its middle, then a sheet with the title, a two-line line and one button, all centred. No close button.
      // Behind the visual, a quiet moving background: a month whose launch days light up in turn.
      const bgHtml = `<span class="onb-bg cal" aria-hidden="true">${[...Array(42)].map((_, i) => `<i class="${[9, 17, 24, 31].includes(i) ? "on" : ""}" style="--d:${[9, 17, 24, 31].indexOf(i)}"></i>`).join("")}</span>`;
      return `<div class="onb-wel"><div class="onb-art">${bgHtml}<div class="onb-vis" aria-hidden="true">
          <svg class="onb-vl" viewBox="0 0 560 208" fill="none"><path d="M280 104 C210 104 200 40 144 40"/><path d="M280 104 C350 104 360 40 416 40"/><path d="M280 104 C210 104 200 168 144 168"/><path d="M280 104 C350 104 360 168 416 168"/></svg>
          ${chip("tl", "inbox", "Teaser email", "ToF pod")}${chip("tr", "home", "Announcement", "Feature's pod")}${chip("bl", "help", "Help article", "Support")}${chip("br", "globe", "Social post", "Marketing")}
          <span class="onb-vk"><span class="onb-vkh"><span class="onb-vki">${icon("bolt", 14)}</span><span><b>Team workspaces</b><i>Big launch · Thu 19 Nov</i></span></span><span class="onb-vkb"><i style="width:64%"></i></span><span class="onb-vkf"><i>12 of 19 ready</i><i>On track</i></span></span>
        </div></div>
        <div class="onb-sheet"><h2>Welcome to Spotlight</h2>
        <p class="muted">Where Emergent plans every launch together,<br class="onb-br"> so each team knows its part.</p></div></div>`;
    }
    if (s === 1) return `<div class="onb-hero"><span class="onb-mark">${icon("bolt", 20)}</span>
        <h2>Every launch, planned in one place</h2>
        <p class="muted">What goes out, on which day, and which team makes it.</p></div>
      <div class="onb-ks">${kcard(skCal(), "One calendar", "Every launch on its day")}${kcard(skList(), "A plan from the playbook", "Its size picks the touchpoints")}${kcard(skTeams(), "Teams get their part", "Each part is a Linear task")}</div>`;
    if (s === 3) {
      if (!S.me.name && V1.sync && V1.sync.me && V1.sync.me.name) S.me.name = V1.sync.me.name; // the signed-in name, when there is one, as a start
      const miss = S.onb.tried ? aboutMissing() : [];
      const bad = (k) => (miss.includes(k) ? "bad" : "");
      const other = !!S.onbOther || (!!store.get("role") && !!S.role && S.role !== "All teams" && !ROLES.includes(S.role));
      return `<div class="onb-hero"><h2>About you</h2><p class="muted">So your team's work comes first. You can change it later.</p></div>
      <div class="onb-form">
        <label class="onb-f ${bad("your name")}"><span class="onb-l">Your name</span>
          <span class="nl-namef ev-in"><input class="nl-namei" data-in="v1OnbName" maxlength="40" value="${esc(S.me.name)}" placeholder="e.g. Priya Shah" autocomplete="name" aria-label="Your name"></span></label>
        <div class="onb-f ${bad("your team")}"><span class="onb-l">Your team</span>
          ${S.onbTeamLook === "cards" ? `<div class="onb-teams">${ROLES.filter((r) => !ONB_HIDE.includes(r)).map((r) => `<button class="onb-team" data-act="v1OnbTeam" data-t="${esc(r)}" aria-pressed="${!other && !!store.get("role") && S.role === r}"><b>${esc(r)}</b><span class="faint">${ROLE_SAY[r]}</span></button>`).join("")}<button class="onb-team" data-act="v1OnbOther" aria-pressed="${other}"><b>Other</b><span class="faint">A team that isn't listed</span></button></div>`
          // A dropdown (10 Dec): the same teams and Other, in one field. ⌘K › Look › Onboarding: Your team brings back the cards.
          : (() => {
            // 10 Dec: a picker, not a plain select: each team with its icon and what it makes; the menu opens under the field.
            const TIC = { Marketing: "globe", Support: "help", Design: "image", "Business and product": "chart", __other: "plus" };
            const list = [...ROLES.filter((r) => !ONB_HIDE.includes(r)).map((r) => [r, r, ROLE_SAY[r]]), ["__other", "Other", "A team that isn't listed"]];
            const cur = other ? "__other" : (store.get("role") && ROLES.includes(S.role) ? S.role : "");
            const sel = list.find(([v]) => v === cur);
            const face = (v, t, d) => `<span class="onb-pi">${icon(TIC[v] || "user", 16)}</span><span class="onb-pt"><b>${esc(t)}</b><i>${esc(d)}</i></span>`;
            return `<div class="onb-pick ${S.onbMenu ? "open" : ""}"><button class="onb-pb ${sel ? "" : "empty"}" data-act="v1OnbMenu" aria-haspopup="listbox" aria-expanded="${!!S.onbMenu}">${sel ? face(...sel) : `<span class="onb-pt"><b>Pick your team</b><i>So your team's work comes first</i></span>`}<span class="onb-pc">${icon("chevD", 14)}</span></button>
              ${S.onbMenu ? `<div class="onb-pm" role="listbox" aria-label="Your team">${list.map(([v, t, d]) => `<button class="onb-po" role="option" aria-selected="${v === cur}" data-act="v1OnbPick" data-v="${esc(v)}">${face(v, t, d)}${v === cur ? `<span class="onb-pk">${icon("check", 14)}</span>` : ""}</button>`).join("")}</div>` : ""}</div>`;
          })()}
          ${other ? `<span class="nl-namef ev-in onb-other"><input class="nl-namei onb-otheri" data-in="v1OnbOther" maxlength="40" value="${esc(ROLES.includes(S.role) ? "" : S.role || "")}" placeholder="Your team's name, e.g. Growth" aria-label="Your team's name"></span>` : ""}</div>
      </div>`;
    }
    // How a launch works: three skeleton drawings, the words under them.
    const caps = V1.caps ? V1.caps() : null, perDay = caps && caps.home ? caps.home.day : 1, perWeek = caps && caps.home ? caps.home.week : 4;
    return `<div class="onb-hero"><span class="onb-mark">${icon("sparkle", 20)}</span><h2>How Spotlight works</h2><p class="muted">From a launch's size to its plan, without anyone hearing too much.</p></div>
      <div class="onb-ks">${kcard(skSizes(), "Pick a size", "Big, Feature or Improvement")}${kcard(skLine(), "Touchpoints get days", "Counted back from launch")}${kcard(skWeek(perWeek), "No one hears too much", `${perDay} a day, ${perWeek} a week`)}</div>`;
  };
  /* The cards both screens share: one size, a skeleton drawing inside, the words outside. Drawn in grey bars, so
     they read as pictures of the idea, not as content to read. */
  const kcard = (vis, t, d) => `<div class="onb-k"><div class="onb-kv" aria-hidden="true">${vis}</div><b>${t}</b><span class="faint">${d}</span></div>`;
  const bar = (w, cls = "") => `<i class="sk-b ${cls}" style="width:${w}%"></i>`;
  // A month, so it reads as a calendar and not a keyboard: the month and weekdays on top, five weeks starting mid-week,
  // launch day lit, and the plan's touchpoints in the days before it.
  const skCal = () => `<div class="sk-mo"><span class="sk-mh"><i></i><i></i></span><span class="sk-wd">${"<i></i>".repeat(7)}</span><div class="sk-cal">${[...Array(35)].map((_, i) => `<span class="${i < 2 || i > 31 ? "off" : i === 19 ? "on" : [9, 12, 15, 17, 22].includes(i) ? "on2" : ""}"></span>`).join("")}</div></div>`;
  const skList = () => `<div class="sk-rows">${[80, 64, 72].map((w, i) => `<span class="sk-r"><i class="sk-sq ${i < 2 ? "on" : ""}"></i>${bar(w)}</span>`).join("")}</div>`;
  const skTeams = () => `<div class="sk-rows">${[[70, 32], [56, 40], [64, 28]].map(([w, t]) => `<span class="sk-r"><i class="sk-av"></i>${bar(w)}<i class="sk-tag" style="width:${t}px"></i></span>`).join("")}</div>`;
  const skSizes = () => `<div class="sk-rows">${[76, 60, 68].map((w, i) => `<span class="sk-r sk-pill ${i === 0 ? "on" : ""}">${bar(w, i === 0 ? "inv" : "")}<i class="sk-n ${i === 0 ? "inv" : ""}"></i></span>`).join("")}</div>`;
  const skLine = () => `<div class="sk-tl">${[66, 52, 74].map((w, i) => `<span class="sk-r"><i class="sk-dot ${i === 2 ? "on" : ""}"></i>${bar(w)}</span>`).join("")}</div>`;
  const skWeek = (n) => { const on = [0, 2, 4, 6, 1, 3, 5].slice(0, Math.min(7, n)); return `<div class="sk-wk">${[...Array(7)].map((_, i) => `<i class="${on.includes(i) ? "on" : ""}"></i>`).join("")}</div>`; };
  MODALS.v1Onb = () => {
    const s = S.onb.step, last = s === STEPS.length - 1;
    // The welcome takes focus on itself, not its button, so Get started shows no focus ring until someone tabs to it (11 Dec).
    return `<div class="modal onb ${s === 0 ? "w0" : ""}" ${s === 0 ? 'data-focus="self"' : ""} role="dialog" aria-modal="true" aria-label="Welcome to Spotlight">
      <div class="onb-body" data-step="${s}">${step(s)}</div>
      ${s === 0
        // The welcome: its one button, in the middle; no progress yet.
        ? `<div class="onb-foot onb-foot0"><button class="btn primary" data-act="v1OnbNext">Get started</button></div>`
        // The three steps after it: where you are, bottom left; Back and Next together on the right.
        : `<div class="onb-foot"><span class="onb-dots" aria-label="Step ${Math.max(1, shownSteps().indexOf(s) + 1)} of ${shownSteps().length}">${shownSteps().map((n) => `<i class="${n === s ? "on" : n < s ? "done" : ""}"></i>`).join("")}</span>${s === 3 && S.onb.tried && aboutMissing().length ? `<span class="onb-miss" role="alert">Still to fill: ${aboutMissing().join(", ")}</span>` : `<span class="grow"></span>`}<span class="onb-nav"><button class="btn" data-act="v1OnbBack">Back</button><button class="btn primary" data-act="v1OnbNext" autofocus>${last ? "Start planning" : "Next"}</button></span></div>`}
    </div>`;
  };
})();
