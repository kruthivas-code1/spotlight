/* ── The playbook, cleaned up (14 Dec) ──
   One page: pick a size, then read its launch from the first kickoff to what we learned. Everything is on one of two
   tracks. External is what users see; internal is what the teams do to get there. They sit side by side on the same
   stages, each with its own colour, icon and column, and the switch at the top shows one or both.
   What changed from the old list: pieces that told the same story are one (teaser card and email; the New label and its
   tip; next step and cross-sell; a festival's three kinds of wording), what only some launches need is listed apart,
   and the team's work (kickoffs, UAT, beta, sign-offs) is in the playbook for the first time, from the team's
   "Stages of launch" sheet. The days on the internal track are suggestions until the team sets them.
   This is the page only: plans still come from the rules under "Set the rules" until the team signs this off.
   ⌘K › The playbook › Explainer › Article brings back the page before it. Playground only. */
(() => {
  if (typeof isV1 !== "function") return;
  const was = store.get("pbGuide");
  S.pbGuide = ["article", "guide", "steps"].includes(was) ? was : "clean";
  S.pcSize = ["big", "feature", "improvement", "festival"].includes(store.get("pcSize")) ? store.get("pcSize") : "big";
  S.pcTrack = ["ext", "int"].includes(store.get("pcTrack")) ? store.get("pcTrack") : "both";
  S.pcOpen = "";
  const setting = () => S.pbSet && (V1.role ? V1.role() === "admin" : true);
  const on = (r) => isV1() && S.pbProc !== "built" && S.pbGuide === "clean" && !(r && r.sub) && !setting();

  const ToF = "ToF pod", FP = "Feature's pod", MK = "Marketing", BP = "Business and product", DS = "Design", SP = "Support";
  /* External: id: [name, what people see, where, team, icon] */
  const EXT = {
    early: ["Early bird page", "A page where people sign up to get it first", "Web page", MK, "web"],
    teaser: ["Teaser", "Something new is coming: a card on the home and an email, one story", "Home and email", ToF, "sparkle"],
    talk: ["Early users and influencers", "People who have it early talk about it in public", "Social", MK, "chat"],
    ann: ["Announcement", "The big card on the home", "Home", ToF, "home"],
    email: ["Launch email", "What it does and why to try it, to everyone who has it", "Email", ToF, "inbox"],
    sms: ["SMS", "A text to early birds: it's ready", "Phone", ToF, "phone"],
    fte: ["First-time experience", "A guided intro the first time they open it", "Home", FP, "flag"],
    label: ["New label and tip", "A New mark where it lives, with a tip when it helps", "In the product", FP, "bolt"],
    press: ["Press article", "The story, screenshots and a quote for the press", "Web", MK, "file"],
    social: ["Social media posts", "Posts on X, LinkedIn and Instagram", "Social", MK, "globe"],
    blog: ["SEO blog post", "The post people find through search", "Web", MK, "search"],
    help: ["Help article", "The help page people find from the product and search", "Help center", SP, "help"],
    week: ["Weekly summary", "A line in Monday's email", "Email", ToF, "inbox"],
    remind: ["Reminder", "One card and one email, only if they haven't tried it", "Home and email", ToF, "clock"],
    ret: ["Retention nudge", "After their first use, the next step. Once they succeed, the feature that builds on it", "In the product", ToF, "arrowR"],
    knows: ["Knows-it check", "One question: do they know what it does?", "Home", ToF, "check"],
    news: ["What's new line", "One line in What's new, no big card", "Home", ToF, "list"],
    tip: ["One tip on first use", "A single tip the first time they meet the change", "In the product", FP, "bolt"],
    offer: ["Special offer", "The season's offer", "Home", BP, "sparkle"],
    viral: ["Viral piece", "One piece made to be shared", "Social", MK, "globe"],
    land: ["Landing page", "The season's page: offer, ideas and sign-up", "Web page", MK, "web"],
    theme: ["Festival theme", "The product dressed for the season", "Home", DS, "wand"],
    across: ["Across the product", "Greetings, placeholders and the agent's voice, in the season's words", "Home and chat", ToF, "chat"],
    templ: ["Templates and ideas", "Things people can make in one prompt", "Home", ToF, "grid"],
    femail: ["Festival email", "The season and its offer, in one email", "Email", ToF, "inbox"],
  };
  /* Internal: id: [name, what happens, done when, who's in it, in Slack, icon] */
  const INT = {
    kick: ["Product kickoff", "The PM shares what's launching, for whom and why", "The PRD is shared and the launch channel is open", "Product, Design, Engineering", "Open the channel, welcome everyone, share the links, the timeline and the next steps", "flag"],
    hand: ["Design handover", "Design walks everyone through the experience", "The experience document and prototype are shared", "Product, Design, Engineering", "Invite the team and call out anything blocking", "image"],
    mkick: ["Marketing kickoff", "What Marketing will make, and when", "Notes and action items are posted", "Product, Design, Marketing", "Invite the team, then post the notes and who does what", "globe"],
    skick: ["Support kickoff", "What it does, who has it and what people may ask", "Support has the support brief", "Product, Design, Support", "Invite the team, then post the brief and the notes", "help"],
    tsign: ["Teaser sign-off", "The teaser goes out long before launch, so it's approved on its own", "Marketing has approved the teaser", "Marketing, ToF pod", "Post the final teaser and who approved it", "check"],
    puat: ["Product UAT", "Product tries everything as a user would", "Product has signed off", "Product, Engineering", "Post what's left to fix, then the sign-off", "check"],
    duat: ["Design UAT", "Design checks it against the prototype", "Design has signed off", "Design, Engineering", "Post what's left to fix, then the sign-off", "eye"],
    beta: ["Internal beta", "Everyone at Emergent tries it first", "The feedback channel is open and big issues are fixed", "Everyone", "Announce it in general and open the feedback channel", "users"],
    msign: ["Marketing sign-off", "Every message and page, checked one last time", "Marketing has approved what goes out", "Marketing", "Post what goes out and when", "check"],
    post: ["Launch day post", "Tell the whole company it's live", "It's posted in general", "Everyone", "Share the launch, the links and who made it", "bolt"],
    learn: ["Learnings", "What worked and what didn't, against the goal", "The learnings are written up and shared", "Every team on the launch", "Share the results and what to do next time", "chart"],
  };
  /* Each size: its stages, then [id, day, ready-by days before launch] (external) and [id, day] (internal). */
  const ST = { ready: "Get ready", pre: "Pre-hype", hype: "Hype", launch: "Launch", follow: "Follow up", keep: "Retention" };
  const SAY = { ready: "Plan it and hand it over", pre: "Say something is coming", hype: "Test it, and let early users talk", launch: "Tell everyone who has it", follow: "Reach people who missed it", keep: "Help them come back" };
  const PLAN = {
    big: { when: ["All of these", ["A new product, or adds revenue directly", "A fixed launch date, reaching everyone within two weeks", "The team is aligned"]], st: [
      ["ready", [], [["kick", -35], ["hand", -28], ["mkick", -28], ["skick", -21], ["tsign", -16]]],
      ["pre", [["early", -14, 21], ["teaser", -14, 16]], []],
      ["hype", [["talk", -7, 10]], [["puat", -12], ["duat", -10], ["beta", -7], ["msign", -3]]],
      ["launch", [["ann", 0, 7], ["email", 0, 7], ["sms", 0, 7], ["fte", 0, 7], ["label", 0, 7], ["press", 0, 7], ["social", 0, 3], ["blog", 0, 3], ["help", 0, 7]], [["post", 0]]],
      ["follow", [["remind", 3, 3], ["week", "The Monday after", 1]], []],
      ["keep", [["ret", "After first use", 3], ["knows", 14, 3]], [["learn", 14]]]] },
    feature: { when: ["Any of these", ["A major improvement or revamp", "Something new people can click: a button, menu, setting or page"]], st: [
      ["ready", [], [["kick", -21], ["hand", -16], ["mkick", -14], ["skick", -12]]],
      ["hype", [], [["puat", -8], ["duat", -7], ["beta", -5], ["msign", -3]], "Final checks", "Test it and sign it off"],
      ["launch", [["ann", 0, 5], ["email", 0, 5], ["fte", 0, 5], ["label", 0, 5], ["social", 0, 3], ["blog", 0, 3], ["help", 0, 5]], [["post", 0]]],
      ["follow", [["remind", 3, 3], ["week", "The Monday after", 1]], []],
      ["keep", [["ret", "After first use", 3], ["knows", 14, 3]], [["learn", 14]]]] },
    improvement: { when: ["Any of these", ["A small improvement", "A bug fix"]], st: [
      ["hype", [], [["puat", -3], ["duat", -2]], "Final checks", "Test it and sign it off"],
      ["launch", [["news", 0, 3], ["tip", 0, 3]], [["post", 0]]],
      ["follow", [["week", "The Monday after", 1]], []]] },
    festival: { when: ["When", ["A big day people already celebrate, like Christmas or Black Friday"]], st: [
      ["ready", [], [["mkick", -28], ["msign", -8]]],
      ["pre", [["offer", -7, 14], ["viral", -7, 14], ["land", -7, 10]], [["duat", -3]], "Before the festival", "Line up the offer and the pieces to share"],
      ["launch", [["theme", 0, 21], ["across", 0, 10], ["templ", 0, 7], ["femail", 0, 7]], [], "Festival days", "The season, across the product"],
      ["follow", [], [["learn", 7]], "After", "See what worked"]] },
  };
  /* Only some launches need these. [track, name, when, team, sizes] */
  const ALL3 = ["big", "feature", "improvement"], TWO = ["big", "feature"];
  const SOME = [
    ["ext", "Special offer", "There's an offer to make", BP, ["big"]],
    ["ext", "Tour of what moved", "Something people use has moved", FP, TWO],
    ["ext", "Paid social", "There's a budget for it", MK, ["big"]],
    ["ext", "Push notification", "It's on mobile", ToF, ALL3],
    ["ext", "App store screenshots", "It's on mobile", DS, ALL3],
    ["ext", "Pricing page", "Only paid plans get it", BP, ALL3],
    ["ext", "Upsell card", "Only paid plans get it", ToF, ALL3],
    ["ext", "Help article", "How it works has changed", SP, ["improvement"]],
    ["int", "Support brief", "People may ask Support about it", FP, ["improvement"]],
    ["int", "Translations", "It goes out in chosen regions", MK, ALL3],
  ];
  const ALWAYS = [
    ["int", "Post progress in the launch channel", "Each stage reached, each task done, and a gentle nudge when someone is blocked."],
    ["int", "Every meeting leaves notes", "Set the context first, record it, then post the notes and who does what in Slack. Keep the mood high, true and actionable."],
    ["ext", "Nobody hears about what they can't use", "Until everyone has it, only the people who do hear about it. Public posts wait for General Access."],
    ["ext", "One launch message a day, three a week", "The rest wait in a queue, and the weekly summary catches what's left."],
    ["ext", "It stops once it's done its job", "Used it, reached its success, or dismissed it: nothing about it shows again."],
  ];
  const MEASURE = [["Knows what it does", "7 days"], ["Tried it", "24 hours and 7 days"], ["Reached its success", "14 days"], ["Came back", "14 days"]];

  const NAMES = { big: "Big launch", feature: "Feature", improvement: "Improvement", festival: "Festival" };
  const TR = { ext: ["External", "What users see", "globe"], int: ["Internal", "What the teams do", "users"] };
  const day = (d, f) => typeof d === "string" ? d : d === 0 ? (f ? "On the day" : "Launch day") : d < 0 ? `${plural(-d, "day")} before` : `${plural(d, "day")} after`;
  const count = (size, i) => PLAN[size].st.reduce((n, s) => n + s[i].length, 0);
  V1.pcCounts = (size) => ({ ext: count(size, 1), int: count(size, 2) });
  const tag = (t) => `<span class="pc-tag ${t}">${icon(TR[t][2], 12)}${TR[t][0]}</span>`;

  const row = (t, [id, d, ready], stage) => {
    const x = t === "ext" ? EXT[id] : INT[id], key = `${t}-${id}`, open = S.pcOpen === key, fest = S.pcSize === "festival";
    const facts = t === "ext" ? [["Where", x[2]], ["Made by", x[3]], ["Ready by", `${plural(ready, "day")} before`]] : [["Who's in it", x[3]], ["Done when", x[2]], ["In Slack", x[4]]];
    return `<div class="pc-i ${t}${open ? " open" : ""}"><button class="pc-b" data-act="pcOpen" data-k="${key}" aria-expanded="${open}" aria-label="${esc(`${TR[t][0]}: ${x[0]}, ${day(d, fest)}`)}">
      <span class="pc-ic">${icon(t === "ext" ? x[4] : x[5], 16)}</span>
      <span class="pc-tx"><b>${esc(x[0])}</b><span>${esc(x[1])}</span><span class="pc-mt">${esc(day(d, fest))} · ${esc(x[3])}</span></span>
      <span class="pc-ch">${icon("chevD", 14)}</span></button>
      ${open ? `<dl class="pc-dl">${facts.map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join("")}</dl>` : ""}</div>`;
  };
  const page = () => {
    const size = S.pcSize, P = PLAN[size], tr = S.pcTrack, n = V1.pcCounts(size), lanes = tr === "both" ? ["ext", "int"] : [tr];
    const at = { ext: 1, int: 2 };
    const stages = P.st.filter((s) => lanes.some((t) => s[at[t]].length));
    const seg = (act, cur, opts, label) => `<div class="seg" role="group" aria-label="${label}">${opts.map(([v, w]) => `<button data-act="${act}" data-v="${v}" aria-pressed="${cur === v}">${w}</button>`).join("")}</div>`;
    const some = SOME.filter((s) => s[4].includes(size) && lanes.includes(s[0])), rules = ALWAYS.filter((s) => lanes.includes(s[0]));
    const num = (t) => `<span class="pc-n tnum">${n[t]}</span>`;
    return `<div class="page v1p pc-page">
      <div class="lx-top pc-top">${V1.head({ title: "The playbook", status: V1.st ? V1.st("Work in progress", "warn") : "", meta: "Every launch on two tracks: what users see, and what the teams do to get there" })}
        <div class="pc-bar">${seg("pcSize", size, Object.entries(NAMES), "Launch size")}${seg("pcTrack", tr, [["both", "Both"], ["ext", `<i class="pc-dot ext"></i>External${num("ext")}`], ["int", `<i class="pc-dot int"></i>Internal${num("int")}`]], "Track")}</div></div>
      <section class="pc-when"><b>Pick ${NAMES[size]} for</b><span>${P.when[0] === "When" ? "" : `${P.when[0]}: `}${P.when[1].map(esc).join(" · ")}</span></section>
      <section class="card pc-card ${tr === "both" ? "two" : "one"}" aria-label="${NAMES[size]}, stage by stage">
        <div class="pc-r pc-h"><span></span>${lanes.map((t) => `<div class="pc-lh ${t}"><span class="pc-ic">${icon(TR[t][2], 16)}</span><span class="pc-tx"><b>${TR[t][0]}</b><span>${TR[t][1]}</span></span></div>`).join("")}</div>
        ${stages.map((s) => `<div class="pc-r"><div class="pc-s"><h2>${esc(s[3] || ST[s[0]])}</h2><span>${esc(s[4] || SAY[s[0]])}</span></div>
          ${lanes.map((t) => `<div class="pc-l ${t}${s[at[t]].length ? "" : " none"}">${s[at[t]].length ? `${tr === "both" ? `<div class="pc-mtag">${tag(t)}</div>` : ""}${s[at[t]].map((x) => row(t, x)).join("")}` : `<p>${t === "ext" ? (s[0] === "ready" || s[0] === "hype" ? "Users see nothing yet" : "Nothing new for users") : "No team step"}</p>`}</div>`).join("")}</div>`).join("")}
      </section>
      ${lanes.includes("int") ? `<p class="pc-note">The days on the internal track are suggestions, until the team sets them.</p>` : ""}
      ${some.length ? `<section class="pc-sec"><h2>Only when it's needed</h2><p>These join the plan when the launch calls for them.</p><div class="card pc-list">${some.map(([t, name, when, who]) => `<div class="pc-li"><span class="pc-tx"><b>${esc(name)}</b><span>${esc(when)}</span></span><span class="pc-who">${esc(who)}</span>${tag(t)}</div>`).join("")}</div></section>` : ""}
      <section class="pc-sec"><h2>Always true</h2><p>Rules every launch keeps, whatever its size.</p><div class="card pc-list">${rules.map(([t, a, b]) => `<div class="pc-li"><span class="pc-tx"><b>${esc(a)}</b><span>${esc(b)}</span></span>${tag(t)}</div>`).join("")}</div></section>
      <section class="pc-sec"><h2>How we know it worked</h2><p>Every launch is measured the same way, so launches can be compared.</p><div class="card pc-ms">${MEASURE.map(([a, b]) => `<div><b>${a}</b><span>Within ${b}</span></div>`).join("")}</div></section>
    </div>`;
  };
  const prev = SCREENS.playbook;
  SCREENS.playbook = (r) => (on(r) ? page() : prev(r));
  ACT.pcSize = (el) => { S.pcSize = el.dataset.v; S.pcOpen = ""; store.set("pcSize", S.pcSize); };
  ACT.pcTrack = (el) => { S.pcTrack = el.dataset.v; S.pcOpen = ""; store.set("pcTrack", S.pcTrack); };
  ACT.pcOpen = (el) => { S.pcOpen = S.pcOpen === el.dataset.k ? "" : el.dataset.k; };
})();
