/* ── The playbook's list, on two tracks (14 Dec) ──
   External is what users see; internal is what the teams do to get there. This is the list every new launch's plan is
   made from, and the one the playbook page, New launch, Tasks and "Set the rules" read.
   It replaces the list in data.js and v1model.js, which stays as the old one: a launch planned before today has no
   `pb` on it, and keeps the plan it was made with, so nobody's work moves. A launch made from today has pb: 2.
   Loads after the plan model and before the rules, so the rules editor takes this list as its defaults. */
(() => {
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const OLD = { tpl: clone(KIT_TEMPLATE), fest: clone(FESTIVAL_KIT), extra: V1.EXTRA.slice(), opt: clone(V1.OPTIONAL) };
  V1.pbNew = (l) => !l || l.pb === 2 || !l.id || String(l.id).startsWith("__");

  const ToF = POD, FP = "Feature's pod", MK = "Marketing", SP = "Support", DS = "Design", BP = "Business and product";
  const ext = (id, name, owner, before, o = {}) => ({ id, name, owner, before, track: "ext", group: "product", type: "comms", ...o });
  const asset = { type: "asset" };
  /* people = who's in it; done = how you know it's finished; slack = what gets posted. `before` is the day it happens:
     days before launch, so a step after launch is a minus. The days are suggestions until the team sets them. */
  const int = (id, name, owner, before, people, done, slack, o = {}) => ({ id, name, owner, before, track: "int", group: "support", type: "asset", people, done, slack, ...o });

  const TPL = [
    int("kickoff", "Product kickoff", FP, [35, 21, null], "Product, Design, Engineering", "The PRD is shared and the launch channel is open", "Open the channel, welcome everyone, share the links, the timeline and the next steps", { ic: "flag" }),
    int("design-handover", "Design handover", DS, [28, 16, null], "Product, Design, Engineering", "The experience document and prototype are shared", "Invite the team and call out anything blocking", { ic: "image" }),
    int("marketing-kickoff", "Marketing kickoff", MK, [28, 14, null], "Product, Design, Marketing", "Notes and action items are posted", "Invite the team, then post the notes and who does what", { ic: "globe" }),
    int("support-kickoff", "Support kickoff", SP, [21, 12, null], "Product, Design, Support", "Support has the support brief", "Invite the team, then post the brief and the notes", { ic: "help" }),
    int("teaser-signoff", "Teaser sign-off", MK, [16, null, null], "Marketing, ToF pod", "Marketing has approved the teaser", "Post the final teaser and who approved it", { ic: "check" }),
    ext("early-bird-page", "Early bird page", MK, [21, null, null], { group: "marketing", ...asset, ic: "web" }),
    /* Split again on 15 Dec: the card and the email are made, approved and sent on their own, and often by different
       hands, so each is its own row with its own Where. */
    ext("teaser-card", "Teaser card", ToF, [16, null, null], { ic: "home" }),
    ext("teaser-email", "Teaser email", ToF, [16, null, null], { group: "email", ic: "inbox" }),
    int("product-uat", "Product UAT", FP, [12, 8, 3], "Product, Engineering", "Product has signed off", "Post what's left to fix, then the sign-off", { ic: "check" }),
    int("design-uat", "Design UAT", DS, [10, 7, 2], "Design, Engineering", "Design has signed off", "Post what's left to fix, then the sign-off", { ic: "eye" }),
    ext("early-talk", "Early users and influencers", MK, [10, null, null], { group: "marketing", ic: "chat" }),
    int("internal-beta", "Internal beta", FP, [7, 5, null], "Everyone", "The feedback channel is open and big issues are fixed", "Announce it in general and open the feedback channel", { ic: "users" }),
    int("marketing-signoff", "Marketing sign-off", MK, [3, 3, null], "Marketing", "Marketing has approved what goes out", "Post what goes out and when", { ic: "check" }),
    ext("announcement", "Announcement Modal", ToF, [7, 5, null], { ic: "home" }),
    ext("launch-email", "Launch email", ToF, [7, 5, null], { group: "email", ic: "inbox" }),
    ext("sms", "SMS", ToF, [7, null, null], { group: "email", ic: "phone" }),
    ext("fte", "First-time experience", FP, [7, 5, null], { ic: "flag" }),
    ext("new-label", "New label and tip", FP, [7, 5, null], { ic: "bolt" }),
    ext("whats-new", "What's new line", ToF, [null, null, 3], { ic: "list" }),
    ext("one-tip", "One tip on first use", FP, [null, null, 3], { ic: "bolt" }),
    ext("pr-kit", "Press article", MK, [7, null, null], { group: "marketing", ...asset, ic: "file" }),
    ext("social", "Social media posts", MK, [3, 3, null], { group: "marketing", ic: "globe" }),
    ext("seo", "SEO blog post", MK, [3, 3, null], { group: "content", ...asset, ic: "search" }),
    ext("help-article", "Help article", SP, [7, 5, null], { group: "support", ...asset, ic: "help" }),
    int("launch-post", "Launch day post", FP, [0, 0, 0], "Everyone", "It's posted in general", "Share the launch, the links and who made it", { ic: "bolt" }),
    ext("reminder", "Reminder", ToF, [3, 3, null], { group: "retarget", ic: "clock" }),
    ext("weekly-mention", "Weekly summary", ToF, [1, 1, 1], { group: "email", ic: "inbox" }),
    ext("retention", "Retention nudge", ToF, [3, 3, null], { group: "retarget", ic: "arrowR" }),
    ext("knows-it", "Knows-it check", ToF, [3, 3, null], { ic: "check" }),
    int("learnings", "Learnings", FP, [-14, -14, null], "Every team on the launch", "The learnings are written up and shared", "Share the results and what to do next time", { ic: "chart", after: true }),
  ];
  // A festival's steps have their own ids, so a rule on one never moves a feature launch's.
  const FEST = [
    int("fest-kickoff", "Marketing kickoff", MK, 28, "Product, Design, Marketing", "Notes and action items are posted", "Invite the team, then post the notes and who does what", { ic: "globe" }),
    int("fest-signoff", "Marketing sign-off", MK, 8, "Marketing", "Marketing has approved what goes out", "Post what goes out and when", { ic: "check" }),
    ext("special-offer", "Special offer", BP, 14, { group: "retarget", ...asset, ic: "sparkle" }),
    ext("viral-piece", "Viral piece", MK, 14, { group: "marketing", ...asset, ic: "globe" }),
    ext("landing-page", "Landing page", MK, 10, { group: "marketing", ...asset, ic: "web" }),
    int("fest-uat", "Design UAT", DS, 3, "Design, Engineering", "Design has signed off", "Post what's left to fix, then the sign-off", { ic: "eye" }),
    ext("festival-theme", "Festival theme", DS, 21, { ...asset, ic: "wand" }),
    ext("across-product", "Across the product", DS, 10, { ic: "chat", say: "Greetings, placeholders and the agent's voice, in the season's words." }),
    ext("templates", "Templates and ideas", ToF, 7, { group: "cross", ic: "grid" }),
    ext("festival-email", "Festival email", ToF, 7, { group: "email", ic: "inbox" }),
    int("fest-learnings", "Learnings", FP, -7, "Every team on the launch", "The learnings are written up and shared", "Share the results and what to do next time", { ic: "chart", after: true }),
  ];
  /* Suggested when who it's for calls for it. */
  const EXTRA = [
    ext("push", "Push notification", ToF, 5, { group: "email", when: (t) => t.plat.includes("mobile"), why: "Mobile" }),
    ext("store-shots", "App store screenshots", DS, 10, { group: "marketing", ...asset, when: (t) => t.plat.includes("mobile"), why: "Mobile" }),
    ext("pricing", "Pricing page", BP, 10, { group: "content", ...asset, when: (t) => !t.plans.includes("free"), why: "Paid plans only" }),
    ext("upsell", "Upsell card", ToF, 5, { when: (t) => !t.plans.includes("free"), why: "Paid plans only" }),
    int("translate", "Translations", MK, 7, "Marketing", "The copy is ready in each region's language", "Post the translated copy for each region", { when: (t) => !t.regions.includes("Global"), why: "Regional" }),
  ];
  /* There to add by hand, with when to. */
  const OPT = [
    ext("launch-offer", "Special offer", BP, 14, { group: "retarget", ...asset, optional: true, sizes: ["big"], need: "There's an offer to make" }),
    ext("tour", "Tour of what moved", FP, 7, { group: "migration", optional: true, sizes: ["big", "feature"], need: "Something people use has moved" }),
    ext("paid-social", "Paid social", MK, 7, { group: "marketing", optional: true, sizes: ["big"], need: "There's a budget for it" }),
    ext("help-update", "Help article update", SP, 3, { group: "support", ...asset, optional: true, sizes: ["improvement"], need: "How it works has changed" }),
    int("support-note", "Support brief", FP, 3, "Product, Support", "Support has the brief", "Post the brief for Support", { optional: true, sizes: ["improvement"], need: "People may ask Support about it" }),
  ];
  const fill = (arr, next) => arr.splice(0, arr.length, ...next);
  fill(KIT_TEMPLATE, TPL); fill(FESTIVAL_KIT, FEST); fill(V1.EXTRA, EXTRA); fill(V1.OPTIONAL, OPT);

  V1.WHERE.team = { name: "Internal", icon: "users" };
  /* [days from launch it reaches people, where, what]. An internal step's day is its `before`, per size. */
  const C = V1.CAT, e = (out, where, what) => ({ phase: out < 0 ? "before" : out === 0 ? "launch" : "after", out, where, what });
  Object.assign(C, {
    "teaser-card": e(-14, "home", "A card on the home: something new is coming."),
    "teaser-email": e(-14, "inbox", "An email to the people who'll get it first, telling the same story as the card."),
    "early-talk": e(-7, "social", "People who have it early talk about it in public."),
    "new-label": e(0, "home", "A New mark where it lives, with a tip when it helps."),
    "whats-new": e(0, "home", "One line in What's new, no big card."),
    "one-tip": e(0, "home", "A single tip the first time they meet the change."),
    retention: e(7, "home", "After their first use, the next step. Once they succeed, the feature that builds on it."),
    "launch-offer": e(-7, "home", "A limited offer that nudges an upgrade around launch."),
    "paid-social": e(0, "social", "Paid posts for people who don't follow us yet."),
    "help-update": e(0, "web", "The help page, changed to match."),
    "festival-email": e(0, "inbox", "The season and its offer, in one email."),
  });
  const SAY = {
    kickoff: "The PM shares what's launching, for whom and why.", "design-handover": "Design walks everyone through the experience.", "marketing-kickoff": "What Marketing will make, and when.",
    "support-kickoff": "What it does, who has it and what people may ask.", "teaser-signoff": "The teaser goes out long before launch, so it's approved on its own.", "product-uat": "Product tries everything as a user would.",
    "design-uat": "Design checks it against the prototype.", "internal-beta": "Everyone at Emergent tries it first.", "marketing-signoff": "Every message and page, checked one last time.", "launch-post": "Tell the whole company it's live.",
    learnings: "What worked and what didn't, against the goal.", "fest-kickoff": "The season, the offer, and who makes what.", "fest-signoff": "Every message and page, checked one last time.", "fest-uat": "Design checks the theme across the product.",
    "fest-learnings": "What worked and what didn't, for next season.", "support-note": "What changed and what people may ask.", translate: "The copy, translated for each region.",
  };
  for (const [id, what] of Object.entries(SAY)) C[id] = { phase: "team", out: 0, where: "team", what };

  /* ── Which list a launch's plan is made from ── */
  const lvOf = (l) => (l.kind === "festival" ? "festival" : levelOf(l) || "feature");
  const ruled = (arr) => arr.map((x) => { // the old list, with the team's own rules still on top
    const r = typeof isV1 === "function" && isV1() && S.rules && S.rules[x.id]; if (!r) return x;
    const same = r.before != null && Array.isArray(r.before) === Array.isArray(x.before);
    return { ...x, ...(r.owner ? { owner: r.owner } : {}), ...(r.name ? { name: r.name } : {}), ...(same ? { before: r.before } : {}), ...(r.optional != null ? { optional: r.optional } : {}) };
  });
  V1.kitLists = (l) => {
    const two = isV1() && V1.pbNew(l);
    if (two) return { tpl: KIT_TEMPLATE, fest: FESTIVAL_KIT };
    const mine = (arr) => arr.filter((x) => x.custom);
    return { tpl: [...ruled(OLD.tpl), ...mine(KIT_TEMPLATE)], fest: [...ruled(OLD.fest), ...mine(FESTIVAL_KIT)] };
  };
  V1.extraLists = (l) => {
    if (!V1.pbNew(l)) return { extra: ruled(OLD.extra), opt: l.kind === "festival" ? [] : ruled(OLD.opt) };
    const lv = lvOf(l), fits = (x) => !x.sizes || x.sizes.includes(lv);
    return { extra: l.kind === "festival" ? [] : V1.EXTRA, opt: V1.OPTIONAL.filter(fits) };
  };

  /* ── Tracks ── */
  const ALL = () => [...KIT_TEMPLATE, ...FESTIVAL_KIT, ...V1.EXTRA, ...V1.OPTIONAL];
  V1.pbItem = (id) => ALL().find((x) => x.id === id) || null;
  const old = (k) => k && k.launch && !V1.pbNew(k.launch);
  V1.trackOf = (k) => { const t = k.track || (!old(k) && (V1.pbItem(k.id) || {}).track); if (t) return t; const c = C[k.id] || {}; return c.where === "support" || c.where === "team" ? "int" : "ext"; };
  V1.isInt = (k) => V1.trackOf(k) === "int";
  V1.TRACK = { ext: ["External", "What users see", "globe"], int: ["Internal", "What the teams do", "users"] };
  V1.trackTag = (t) => `<span class="pc-tag ${t}">${icon(V1.TRACK[t][2], 12)}${V1.TRACK[t][0]}</span>`;

  const cat = V1.cat;
  const num = (b) => (Array.isArray(b) ? b.find((x) => x != null) : b) ?? 0;
  V1.cat = (k) => {
    const c = cat(k);
    if (!isV1() || old(k) || C[k.id]?.custom) return c;
    const it = k.track ? k : V1.pbItem(k.id); if (!it || !it.track) return c;
    const lv = V1.lvKey(k.launch), team = it.track === "int", out = team ? -num(k.before ?? it.before) || 0 : c.out;
    return { ...c, ...(it.say && !(S.rules && S.rules[k.id] && S.rules[k.id].what) ? { what: it.say } : {}), out, team, phase: V1.cpOf(out, lv, team) };
  };
  // Two reach people on a day of their own, not a set number of days after.
  const ON = { "weekly-mention": "The Monday after", retention: "After first use" };
  V1.outWords = (k, out = V1.cat(k).out) => (!old(k) && ON[k.id]) || (out === 0 ? "Launch day" : `${plural(Math.abs(out), "day")} ${out < 0 ? "before" : "after"}`);
  const outDate = V1.outDate, outLabel = V1.outLabel;
  V1.outDate = (l, k) => {
    const d = launchDate(l);
    if (d && k.id === "weekly-mention" && V1.pbNew(l)) return addDays(d, 7 - ((d.getDay() + 6) % 7));
    return outDate(l, k);
  };
  V1.outLabel = (l, k) => (launchDate(l) || !V1.pbNew(l) ? outLabel(l, k) : V1.outWords({ ...k, launch: l }));
  /* What a launch's plan puts in front of people: a new launch counts only what's in its own plan. */
  V1.momentsFor = (l) => (V1.pbNew(l) && V1.momentsOf ? [...new Map(kitFor(l).flatMap((k) => V1.momentsOf(k)).map((m) => [m.id, m])).values()] : touchpointsFor(levelOf(l) || "feature"));
  /* "Ready by" with no launch day yet, in words. */
  V1.dueWords = (k) => (k.before < 0 ? `${plural(-k.before, "day")} after` : k.before === 0 ? "Launch day" : `${plural(k.before || 0, "day")} before`);

  /* ── The stages a plan is grouped by ── */
  const cp = (id, name, day, note) => ({ id, name, day, note });
  const STAGES = {
    big: [cp("ready", "Get ready", null, "Plan it and hand it over"), cp("pre", "Pre-hype", -14, "Say something is coming"), cp("hype", "Hype", -12, "Test it, and let early users talk"), cp("launch", "Launch", 0, "Tell everyone who has it"), cp("after", "Follow up", 1, "Reach people who missed it"), cp("keep", "Retention", 7, "Help them come back")],
    feature: [cp("ready", "Get ready", null, "Plan it and hand it over"), cp("hype", "Final checks", -8, "Test it and sign it off"), cp("launch", "Launch", 0, "Tell everyone who has it"), cp("after", "Follow up", 1, "Reach people who missed it"), cp("keep", "Retention", 7, "Help them come back")],
    improvement: [cp("hype", "Final checks", null, "Test it and sign it off"), cp("launch", "Launch", 0, "Tell everyone who has it"), cp("after", "Follow up", 1, "Reach people who missed it")],
    festival: [cp("ready", "Get ready", null, "Plan it and hand it over"), cp("pre", "Before the festival", -7, "Line up the offer and the pieces to share"), cp("launch", "Festival days", 0, "The season, across the product"), cp("after", "After", 1, "See what worked")],
  };
  const cpList = V1.cpList, lvKey = V1.lvKey;
  V1.lvKey = (l) => (l && !V1.pbNew(l) ? `old:${lvKey(l)}` : lvKey(l));
  V1.cpList = (lv = "big") => (String(lv).startsWith("old:") ? cpList(lv.slice(4)) : S.cpByLevel[lv] || STAGES[lv] || STAGES.feature);
})();
