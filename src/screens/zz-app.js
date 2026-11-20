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

  /* The onboarding: four short steps. What it is · your team · how it works · start. */
  const STEPS = ["Welcome", "About you", "How it works", "Start"];
  const finish = () => { store.set("onboarded", true); S.modal = null; };
  /* About you: what Spotlight needs to know before it can put your work first. Name, team and what you do here are
     required; access is not asked, it is given by the playbook admins, so it is only shown. */
  const DOES = [["plan", "Plan launches", "Start launches and pick their day"], ["make", "Make touchpoints", "Write, design or build what people see"], ["review", "Review and approve", "Sign off plans, words and events"], ["follow", "Keep an eye", "Follow what's coming and when"]];
  V1.DOES = DOES;
  S.me = store.get("me") && typeof store.get("me") === "object" ? store.get("me") : { name: "", does: "" };
  const saveMe = () => store.set("me", S.me);
  const aboutMissing = () => [!S.me.name.trim() && "your name", (!store.get("role") || S.role === "All teams") && "your team", !S.me.does && "what you do"].filter(Boolean);
  ACT.v1OnbNext = () => {
    if (S.onb.step === 1) { const miss = aboutMissing(); if (miss.length) { S.onb.tried = true; return; } }
    if (S.onb.step >= STEPS.length - 1) return finish(); S.onb.step++;
  };
  IN.v1OnbName = (el) => { S.me.name = el.value.slice(0, 40); saveMe(); return true; };
  ACT.v1OnbDoes = (el) => { S.me.does = el.dataset.v; saveMe(); };
  ACT.v1OnbBack = () => { S.onb.step = Math.max(0, S.onb.step - 1); };
  ACT.v1OnbSkip = () => finish();
  ACT.v1OnbMine = () => { finish(); location.hash = "#/mine"; };
  ACT.v1OnbTeam = (el) => { S.role = el.dataset.t; store.set("role", S.role); };
  ACT.v1OnbNew = () => { finish(); location.hash = "#/new"; };
  ACT.v1OnbLook = () => { finish(); location.hash = "#/launches"; };

  const ROLES = ["ToF pod", "Feature's pod", "Marketing", "Support", "Design", "Business and product"];
  const ROLE_SAY = { "ToF pod": "Home cards, emails, SMS", "Feature's pod": "In-product tips and tours", Marketing: "Pages, posts, PR", Support: "Help articles and briefs", Design: "Art and screenshots", "Business and product": "Offers and pricing" };
  const step = (s) => {
    if (s === 0) return `<div class="onb-hero"><span class="onb-mark">${icon("bolt", 20)}</span>
        <h2>Plan every launch in one place</h2>
        <p class="muted">Spotlight turns a launch into a plan: what users see, on which day, made by which team. So people hear about it once, at the right time.</p></div>
      <div class="onb-three">
        ${[["calendar", "One calendar", "Every launch and festival, so two never land on the same day"], ["list", "A plan from the playbook", "Each launch gets the touchpoints its size calls for"], ["check", "Teams get their part", "Each touchpoint is a Linear issue with its due date"]].map(([ic, t, d]) => `<div><span class="tile sm">${icon(ic, 14)}</span><b>${t}</b><span class="faint">${d}</span></div>`).join("")}
      </div>`;
    if (s === 1) {
      if (!S.me.name && V1.sync && V1.sync.me && V1.sync.me.name) S.me.name = V1.sync.me.name; // the signed-in name, when there is one, as a start
      const miss = S.onb.tried ? aboutMissing() : [];
      const bad = (k) => (miss.includes(k) ? "bad" : "");
      const role = S.pbRole === "member" ? "viewer" : S.pbRole === "editor" ? "editor" : "admin";
      const ACC = { admin: ["Admin", "wand", "You run the whole tool: the playbook and its rules, reviewing events, and every launch."], editor: ["Editor", "plus", "You add and run launches and add events to the calendar. The playbook is kept by the admins."], viewer: ["Viewer", "check", "You can see launches, the calendar and your team's items. Admins give more access."] };
      return `<div class="onb-hero"><h2>About you</h2><p class="muted">So your work comes first and people know who added what. You can change it later at the bottom of the sidebar.</p></div>
      <div class="onb-form">
        <label class="onb-f ${bad("your name")}"><span class="onb-l">Your name</span>
          <span class="nl-namef ev-in"><input class="nl-namei" data-in="v1OnbName" maxlength="40" value="${esc(S.me.name)}" placeholder="e.g. Priya Shah" autocomplete="name" aria-label="Your name"></span></label>
        <div class="onb-f ${bad("your team")}"><span class="onb-l">Your team</span>
          <div class="onb-teams">${ROLES.map((r) => `<button class="onb-team" data-act="v1OnbTeam" data-t="${esc(r)}" aria-pressed="${!!store.get("role") && S.role === r}"><b>${esc(r)}</b><span class="faint">${ROLE_SAY[r]}</span></button>`).join("")}</div></div>
        <div class="onb-f ${bad("what you do")}"><span class="onb-l">What you mostly do here</span>
          <div class="onb-does" role="radiogroup" aria-label="What you mostly do here">${DOES.map(([v, name, sub]) => { const off = v === "plan" && S.pbRole === "member"; return `<button class="onb-team ${off ? "onb-off" : ""}" role="radio" aria-checked="${S.me.does === v}" aria-pressed="${S.me.does === v}" ${off ? "disabled" : `data-act="v1OnbDoes" data-v="${v}"`}><b>${name}</b><span class="faint">${off ? "Editors and admins start launches" : sub}</span></button>`; }).join("")}</div></div>
        <div class="onb-acc"><span class="tile sm">${icon(ACC[role][1], 14)}</span><span class="grow"><b>Your access: ${ACC[role][0]}</b><span class="faint">${ACC[role][2]}</span></span></div>
      </div>`;
    }
    if (s === 2) {
      const lv = (k, name) => `<div class="onb-lv"><span class="row" style="gap:6px"><b>${name}</b><span class="chip tnum">${V1.prioOfLevel ? V1.prioOfLevel(k) : ""}</span></span><span class="faint tnum">${V1.req ? V1.req.sizeOf(k).n : ""} touchpoints</span></div>`;
      return `<div class="onb-hero"><h2>How a launch works</h2><p class="muted">Three ideas, in order.</p></div>
        <ol class="onb-how">
          <li><span class="onb-n">1</span><div><b>The level sets the plan</b><span class="faint">Big launch, Feature or Improvement. Each has a priority and a set of touchpoints, written in the playbook.</span><div class="onb-lvs">${lv("big", "Big launch")}${lv("feature", "Feature")}${lv("improvement", "Improvement")}</div></div></li>
          <li><span class="onb-n">2</span><div><b>Touchpoints reach users on their day</b><span class="faint">A teaser card, a launch email, a tip in the product. Each has the day it reaches users and the team that makes it.</span><div class="onb-pills"><span>Teaser card</span><span>Teaser email</span><span class="on">Announcement</span><span>Launch email</span><span>Tip</span></div></div></li>
          <li><span class="onb-n">3</span><div><b>One message a day, three a week</b><span class="faint">The message budget keeps any one user from hearing too much; the calendar shows when two launches collide.</span></div></li>
        </ol>`;
    }
    return `<div class="onb-hero"><h2>${S.me.name.trim() ? `${esc(S.me.name.trim().split(" ")[0])}, ${EMPTY ? "where do you want to start?" : "you're set"}` : EMPTY ? "Where do you want to start?" : "You're set"}</h2><p class="muted">${EMPTY ? "Plan your first launch, or look around with sample launches first." : "Everything is on the Overview. Press / to find any launch, touchpoint or page."}</p></div>
      <div class="onb-start">
        ${S.me.does === "make" || S.me.does === "review" ? `<button class="onb-opt" data-act="v1OnbMine"><span class="tile sm">${icon("check", 14)}</span><b>${S.me.does === "review" ? "See what needs your sign-off" : "See your team's items"}</b><span class="faint">${esc(S.role)}'s requests across launches, by due date.</span></button>` : ""}
        <button class="onb-opt" data-act="v1OnbNew"><span class="tile sm">${icon("plus", 14)}</span><b>Plan your first launch</b><span class="faint">A name, who it's for and a day. About two minutes.</span></button>
        <button class="onb-opt" data-act="v1OnbLook"><span class="tile sm">${icon("list", 14)}</span><b>Go to the Overview</b><span class="faint">The calendar and every launch.</span></button>
      </div>`;
  };
  MODALS.v1Onb = () => {
    const s = S.onb.step, last = s === STEPS.length - 1;
    return `<div class="modal onb" role="dialog" aria-modal="true" aria-label="Welcome to Spotlight">
      <div class="onb-top"><span class="onb-dots" aria-label="Step ${s + 1} of ${STEPS.length}">${STEPS.map((_, i) => `<i class="${i === s ? "on" : i < s ? "done" : ""}"></i>`).join("")}</span>${s >= 2 ? `<button class="btn sm ghost" data-act="v1OnbSkip">Skip</button>` : ""}</div>
      <div class="onb-body" data-step="${s}">${step(s)}</div>
      <div class="onb-foot">${s ? `<button class="btn" data-act="v1OnbBack">Back</button>` : `<span></span>`}${s === 1 && S.onb.tried && aboutMissing().length ? `<span class="onb-miss" role="alert">Still to fill: ${aboutMissing().join(", ")}</span>` : `<span class="grow"></span>`}${last ? "" : `<button class="btn primary" data-act="v1OnbNext">Next</button>`}</div>
    </div>`;
  };
})();
