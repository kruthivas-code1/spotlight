/* ── Facts. Everything on screen is derived from these; dates are computed from TODAY. ── */

/* Today is the real date. A link can pin one for demos and tests: ?today=2026-11-12 */
const TODAY = (() => {
  const m = /[?&]today=(\d{4})-(\d{2})-(\d{2})/.exec(location.search);
  const d = m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
})();
/* Empty mode: the tool as a new team sees it, with no launches and no results.
   ?empty or ?sample in the link wins; otherwise the Prototype panel's choice. The playbook and the
   festival calendar stay, since a new team starts with those too. */
const EMPTY = (() => {
  const q = location.search;
  if (/[?&]empty\b/.test(q)) return true;
  if (/[?&]sample\b/.test(q)) return false;
  try { const v = localStorage.getItem("spotlight:empty"); return v == null ? DEFAULT_EMPTY : v === "true"; } catch { return DEFAULT_EMPTY; }
})();
const SANDBOX = EMPTY; // the playground's empty view is a sandbox: it never reads or writes the shared launches
const POD = "ToF pod";
const REPORT_TO = ["Leadership", "Product managers", "Support", "Marketing", "The ToF pod"];

const LEVELS = {
  big: {
    key: "big", name: "Big launch", rule: "ticks all", touchpoints: 24, kitSize: 19,
    boxes: ["A new product, or adds revenue directly", "A fixed launch date, and it can reach 100% within 2 weeks", "The team is aligned"],
  },
  feature: {
    key: "feature", name: "Feature", rule: "ticks any", touchpoints: 18, kitSize: 13,
    boxes: ["A major improvement or revamp of an existing feature", "Or something new users can click (button, menu, setting, page)"],
  },
  improvement: {
    key: "improvement", name: "Improvement", rule: "ticks any", touchpoints: 8, kitSize: 6,
    boxes: ["A small improvement to an existing feature", "A bug fix"],
  },
};

/* kind: "feature" launches use the playbook's touchpoints; "festival" launches use the festival kit. */
/* Sample days count from today, so every state stays on show whatever the date: one launch per state.
   On track · At risk · Off track · Launch day today · Out · Day passed, not confirmed · Rolling out · Not scheduled. */
const sampleDay = (n) => { const d = new Date(TODAY); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
// Every touchpoint ready: launch day today, the one that is out, and the one waiting to be confirmed out.
const SAMPLE_DONE = new Set(["christmas", "black-friday", "flash"]);
const LAUNCHES = [
  { id: "sma", name: "Social Media Agent", icon: "📣", kind: "feature", level: "big", date: sampleDay(45), /* On track */
    planned: { sprint: 26, on: "28 Oct" }, gaOnLaunch: true },
  { id: "video-fest", name: "Video Fest", icon: "🎬", kind: "feature", level: null, date: sampleDay(30), /* At risk: level to decide */
    planned: { sprint: 26, on: "30 Oct" }, gaOnLaunch: true },
  { id: "ads", name: "Ads Agent", icon: "🎯", kind: "feature", level: "big", date: sampleDay(5), /* Off track: late work, days to go */
    planned: { sprint: 25, on: "22 Oct" }, gaOnLaunch: true },
  { id: "black-friday", name: "Black Friday deals on Emergent", icon: "🏷️", kind: "festival", level: "festival", date: sampleDay(-13), /* Out: confirmed it went out */
    festival: "Black Friday", planned: { sprint: 25, on: "20 Oct" } },
  { id: "christmas", name: "Christmas on Emergent", icon: "🎄", kind: "festival", level: "festival", date: sampleDay(0), /* Launch day today, all ready */
    festival: "Christmas", planned: { sprint: 27, on: "11 Nov" } },
  { id: "connectors", name: "Connectors", icon: "🔌", kind: "feature", level: "feature", date: null,
    rollout: "1/16", day: 9, planned: { sprint: 25, on: "21 Oct" } },
  { id: "va-audio", name: "Video Agent: Audio change, Upscale", icon: "🎚️", kind: "feature", level: "feature", date: null,
    planned: { sprint: 27, on: "10 Nov" } },
  { id: "flash", name: "Flash Video Agent: DM in Instagram", icon: "⚡", kind: "feature", level: "big", date: sampleDay(-6), /* Day passed, not confirmed */
    planned: { sprint: 27, on: "10 Nov" } },
  { id: "github", name: "Import from GitHub", icon: "🐙", kind: "feature", level: "big", date: "2026-12-02", example: true,
    planned: { sprint: 26, on: "2 Nov" }, gaOnLaunch: true, copy: {
      name: "Import from GitHub",
      line: "Your code, straight into Emergent.",
      desc: "Bring a repository you already have and keep building. Sign up and you'll get it first.",
      button: "Import a repo",
      who: "Users in the rollout; everyone at General Access.",
    } },
];

/* Days on the calendar that are not ours: a chance for a festive launch, or days to keep clear. */
const FESTIVALS = [
  { date: "2026-11-26", name: "Thanksgiving (US)", where: "US" },
  { date: "2026-11-30", name: "Cyber Monday", where: "US · EU" },
  { date: "2026-12-04", name: "Hanukkah begins", where: "US · EU" },
  { date: "2026-12-24", name: "Christmas Eve", where: "Everywhere" },
  { date: "2026-12-25", name: "Christmas", where: "Everywhere" },
  { date: "2026-12-26", name: "Boxing Day", where: "UK · EU" },
  { date: "2026-12-31", name: "New Year's Eve", where: "Everywhere" },
  { date: "2027-01-01", name: "New Year's Day", where: "Everywhere" },
  { date: "2027-01-14", name: "Makar Sankranti", where: "India" },
  { date: "2027-01-18", name: "Martin Luther King Jr. Day", where: "US" },
  { date: "2027-01-26", name: "Republic Day", where: "India" },
];

const SCOPES = [
  { n: 1, name: "Build awareness", sub: "Launch", line: "They hear about it: before it's out, on the day, and when everyone has it." },
  { n: 2, name: "Adoption and activation", sub: "First use, retargeting and reinforcement", line: "They try it, come back to it, and reach what it's for." },
  { n: 3, name: "The next feature, where it helps", sub: "Cross-sell and contextual spaces", line: "Once it works for them, the feature that builds on it, never over it." },
  { n: 4, name: "Find what moved", sub: "Migration", line: "When something moves, they find its new place without hunting." },
];

/* The 24 touchpoints. lv = [big, feature, improvement]: "y" gets it, "d" gets it as a draft, "-" doesn't. */
const TOUCHPOINTS = [
  { id: "teaser-card", name: "Teaser card", scope: 1, stage: "Tease", where: "home", lv: "y--", off: -14, when: "14 days before", who: "Users who'll get it first", stops: "Launch day, or they close it", by: "ToF pod · Teaser card", prd: "5.1", moment: "On the home" },
  { id: "teaser-email", name: "Teaser email", scope: 1, stage: "Tease", where: "inbox", lv: "y--", off: -14, when: "14 days before", who: "Users who'll get it first", stops: "Sent once", by: "ToF pod · Teaser email", prd: "5.1", moment: "In their inbox" },
  { id: "early-bird-sms", name: "Early bird reminder, SMS", scope: 1, stage: "Build up", where: "phone", lv: "d--", off: -3, when: "3 days before", who: "Early birds who opted in to texts", stops: "Sent once", by: "Template", prd: "5.3", moment: "On their phone" },
  { id: "ready-sms", name: "It's ready, SMS to early birds", scope: 1, stage: "Launch", where: "phone", lv: "y--", off: 0, when: "Launch day", who: "Early birds who opted in to texts", stops: "Sent once", by: "ToF pod · SMS", prd: "5.3", moment: "On their phone" },
  { id: "announcement", name: "Announcement Modal", scope: 1, stage: "Launch", where: "home", lv: "yyy", off: 0, when: "Launch day", who: "Everyone who has it", stops: "Seen once, then in What's new", by: "ToF pod · Announcement", prd: "6.1", moment: "On the home" },
  { id: "launch-email", name: "Launch email", scope: 1, stage: "Launch", where: "inbox", lv: "yy-", off: 0, when: "Launch day", who: "Everyone who has it, with emails on", stops: "Sent once", by: "ToF pod · Launch email", prd: "6.1", moment: "In their inbox" },
  { id: "launch-sms", name: "Launch SMS", scope: 1, stage: "Launch", where: "phone", lv: "d--", off: 0, when: "Launch day", who: "Everyone who has it, with texts on", stops: "Sent once", by: "Template", prd: "6.1", moment: "On their phone" },
  { id: "weekly-summary", name: "Weekly summary email", scope: 1, stage: "Launch", where: "inbox", lv: "yyy", off: "monday", when: "The Monday after", who: "Everyone, with emails on", stops: "Weekly", by: "Template", prd: "6.3", moment: "In their inbox" },
  { id: "social", name: "Social media posts", scope: 1, stage: "General Access", where: "social", lv: "yy-", off: 0, when: "At General Access", who: "The public", stops: "At General Access", by: "Marketing · Social media posts", prd: "6.2", moment: "On social" },
  { id: "pr", name: "Press article (PR)", scope: 1, stage: "General Access", where: "web", lv: "y--", off: 0, when: "At General Access", who: "Press, then the public", stops: "Once it's published", by: "Marketing · PR kit", prd: "6.2", moment: "On the web" },
  { id: "seo", name: "SEO blog post", scope: 1, stage: "General Access", where: "web", lv: "yy-", off: 0, when: "At General Access", who: "Anyone searching for it", stops: "Stays up", by: "Marketing · SEO blog post", prd: "6.4", moment: "On the web" },
  { id: "fte", name: "First-time experience", scope: 2, stage: "First time", where: "home", lv: "yyy", off: 0, when: "The first time they open it", who: "Everyone who has it and hasn't used it", stops: "Used it, or shown 3 times", by: "Feature's pod · First-time experience", prd: "7.1", moment: "On the home", momentWhen: "The first time they open it" },
  { id: "in-moment", name: "In the moment", scope: 2, stage: "In the moment", where: "home", lv: "yyy", off: 0, when: "On the page it helps", who: "Everyone who has it", stops: "Used it, or dismissed it", by: "Feature's pod · In-the-moment tip", prd: "7.2", moment: "On the home", momentWhen: "On the page it helps" },
  { id: "reminder-card", name: "Reminder card", scope: 2, stage: "Retargeting", where: "home", lv: "dd-", off: 3, when: "3 days after, if not tried", who: "People who saw it and didn't try it", stops: "Tried it, or shown twice", by: "ToF pod · Reminder card", prd: "7.3", moment: "On the home" },
  { id: "reminder-email", name: "Reminder email", scope: 2, stage: "Retargeting", where: "inbox", lv: "dd-", off: 5, when: "5 days after, if not tried", who: "People who saw it and didn't try it", stops: "Sent once", by: "ToF pod · Reminder email", prd: "7.3", moment: "In their inbox" },
  { id: "next-step", name: "Next-step tip", scope: 2, stage: "Reinforcement", where: "home", lv: "dd-", off: 1, when: "After their first use", who: "People who used it once", stops: "Reached its success", by: "Feature's pod · Next-step tip", prd: "7.4", moment: "On the home", momentWhen: "After their first use" },
  { id: "knows-it", name: "Knows-it check", scope: 2, stage: "Knows it", where: "home", lv: "yyy", off: 14, when: "14 days after", who: "Everyone who has it", stops: "Answered once", by: "ToF pod · Knows-it check", prd: "7.5", moment: "On the home" },
  { id: "cross-sell", name: "Cross-sell on success", scope: 3, stage: "Cross-sell on success", where: "home", lv: "dd-", off: 0, when: "The moment they succeed", who: "People who reached its success", stops: "Tried it, or dismissed it", by: "ToF pod · Cross-sell", prd: "8.1", moment: "On the home", momentWhen: "The moment they succeed" },
  { id: "new-places", name: "New in its places", scope: 3, stage: "Contextual spaces", where: "home", lv: "ddd", off: 0, when: "In its places, from launch", who: "Everyone who has it", stops: "Used it", by: "Feature's pod · New in its places", prd: "8.2", moment: "On the home", momentWhen: "Where it lives, from launch" },
  { id: "festival-templates", name: "Festival templates", scope: 3, stage: "Festivals and events", where: "home", lv: "dd-", off: 0, when: "Around the festival nearest the launch", who: "Everyone", stops: "The festival ends", by: "ToF pod · Templates", prd: "8.3", moment: "On the home", momentWhen: "Around the festival nearest the launch" },
  { id: "heads-up", name: "Heads-up email", scope: 4, stage: "Heads-up", where: "inbox", lv: "dd-", off: -7, when: "7 days before it moves", who: "People who use the old place", stops: "Sent once", by: "ToF pod · Heads-up email", prd: "9.1", moment: "In their inbox" },
  { id: "guided-tour", name: "Guided tour of what moved", scope: 4, stage: "Guided tour", where: "home", lv: "dd-", off: 0, when: "Their first visit after it moves", who: "People who used the old place", stops: "Finished, or skipped", by: "Feature's pod · Tour", prd: "9.2", moment: "On the home", momentWhen: "Their first visit after it moves" },
  { id: "signpost", name: "Signpost at the old place", scope: 4, stage: "Signpost", where: "home", lv: "ddd", off: 0, when: "From the move, for 30 days", who: "People who go to the old place", stops: "30 days after", by: "Feature's pod · Signpost", prd: "9.3", moment: "On the home", momentWhen: "At the old place" },
  { id: "what-moved", name: "What moved, in What's new", scope: 4, stage: "What's new", where: "home", lv: "yyy", off: 0, when: "From the move", who: "Everyone", stops: "Seen once", by: "ToF pod · What's new", prd: "9.4", moment: "On the home" },
];

const WHERE = {
  home: { name: "Home", icon: "home" },
  inbox: { name: "Inbox", icon: "inbox" },
  phone: { name: "Phone", icon: "phone" },
  social: { name: "Social feed", icon: "globe" },
  web: { name: "Web", icon: "globe" },
};

/* Kit categories, as New launch counts them. */
const KIT_GROUPS = {
  product: { name: "In the product", icon: "home" },
  email: { name: "Email and SMS", icon: "inbox" },
  retarget: { name: "Retargeting and reinforcement", icon: "bolt" },
  cross: { name: "Cross-sell and contextual spaces", icon: "sparkle" },
  migration: { name: "Migration", icon: "arrow" },
  marketing: { name: "Marketing", icon: "globe" },
  content: { name: "Product content", icon: "globe" },
  support: { name: "For the Support team", icon: "help" },
};

/* The campaign kit for a feature launch. before = days before launch it's due, per level [big, feature, improvement]; null = not in that level. */
const KIT_TEMPLATE = [
  { id: "early-bird-page", name: "Early bird page", owner: "Marketing", group: "marketing", before: [21, null, null], team: "Marketing" },
  { id: "teaser-card", name: "Teaser card", owner: POD, group: "product", before: [16, null, null] },
  { id: "teaser-email", name: "Teaser email", owner: POD, group: "email", before: [16, null, null] },
  { id: "special-offer", name: "Special offer", owner: "Business and product", group: "retarget", before: [14, null, null], team: "Marketing" },
  { id: "support-brief", name: "Support brief", owner: "Feature's pod", group: "support", before: [14, 7, 3], team: "Support" },
  { id: "announcement", name: "Announcement Modal", owner: POD, group: "product", before: [7, 5, 3] },
  { id: "fte", name: "First-time experience", owner: "Feature's pod", group: "product", before: [7, 5, 3] },
  { id: "in-moment", name: "In-the-moment tip", owner: "Feature's pod", group: "product", before: [7, 5, 3] },
  { id: "launch-email", name: "Launch email", owner: POD, group: "email", before: [7, 5, null] },
  { id: "sms", name: "SMS", owner: POD, group: "email", before: [7, null, null] },
  { id: "tour", name: "Tour of what moved", owner: "Feature's pod", group: "migration", before: [7, 5, null] },
  { id: "pr-kit", name: "PR kit", owner: "Marketing", group: "marketing", before: [7, null, null], team: "Marketing" },
  { id: "help-article", name: "Help article", owner: "Support", group: "support", before: [7, 5, 3], team: "Support" },
  { id: "reminder", name: "Reminder card and email", owner: POD, group: "retarget", before: [3, 3, null] },
  { id: "next-step", name: "Next-step tip", owner: "Feature's pod", group: "retarget", before: [3, 3, null] },
  { id: "cross-sell", name: "Cross-sell on success", owner: POD, group: "cross", before: [3, 3, null] },
  { id: "new-places", name: "New in its places", owner: "Feature's pod", group: "cross", before: [3, 3, 3] },
  { id: "social", name: "Social media posts", owner: "Marketing", group: "marketing", before: [3, 3, null], team: "Marketing" },
  { id: "seo", name: "SEO blog post", owner: "Marketing", group: "content", before: [3, 3, null], team: "Marketing" },
];

/* The festival kit: the product dressed up for a season. */
const FESTIVAL_KIT = [
  { id: "festival-theme", name: "Festival theme", owner: "Design", group: "product", before: 21, kind: "Festival experience" },
  { id: "special-offer", name: "Special offer", owner: "Business and product", group: "retarget", before: 14, kind: "Offer" },
  { id: "viral-piece", name: "Viral piece for reach", owner: "Marketing", group: "marketing", before: 14, kind: "Marketing" },
  { id: "landing-page", name: "Landing page", owner: "Marketing", group: "marketing", before: 10, kind: "Marketing" },
  { id: "across-product", name: "Across the product", owner: "Design", group: "product", before: 10, kind: "Festival experience" },
  { id: "agent-voice", name: "Agent name and voice", owner: POD, group: "product", before: 7, kind: "Festival experience" },
  { id: "placeholders", name: "Placeholders and tooltips", owner: POD, group: "product", before: 7, kind: "Festival experience" },
  { id: "templates", name: "Templates and ideas", owner: POD, group: "cross", before: 7, kind: "Festival experience" },
];

/* Linear issues for kit items, so each has a real-looking reference. */
const LINEAR_BASE = { sma: 620, "video-fest": 640, ads: 660, "black-friday": 520, christmas: 530, connectors: 580, "va-audio": 700, flash: 720, github: 600 };

/* Results once a launch is out. Example numbers until analytics is connected. */
const RESULTS = {
  connectors: {
    day: 9,
    flaggedOn: "8 Nov",
    metrics: [
      { name: "Know what it does", scope: 1, value: 52, target: 60, at: "7 days" },
      { name: "Tried it in 24 hours", scope: 2, value: 18, target: 15, at: "24 hours" },
      { name: "Tried it in 7 days", scope: 2, value: 31, target: 40, at: "7 days" },
      { name: "Reached its success in 14 days", scope: 2, value: null, target: 25, at: "14 days" },
      { name: "Came back in 14 days", scope: 2, value: null, target: 50, at: "14 days" },
      { name: "Tried a cross-sold feature", scope: 3, value: null, target: 10, at: "7 days" },
    ],
  },
};

const WORDS = [
  { say: "app", not: ["website builder", "site builder"], why: "People build apps, of every kind; the home's chips name them." },
  { say: "agent", not: ["bot", "chatbot", "AI assistant"], why: "The product calls Neo and the others agents." },
  { say: "publish", not: ["deploy", "go live"], why: "The button says Publish." },
  { say: "credits", not: ["tokens", "points"], why: "Plans and the sidebar count credits." },
  { say: "workspace", not: ["team space", "organisation"], why: "The sidebar's switch says workspace." },
  { say: "prompt box", not: ["chat box", "input field"], why: "What the home and help articles call it." },
];

const RULES = [
  { t: "Every launch has a first-time experience", d: "A guided intro, or a single tip for an Improvement." },
  { t: "Nobody hears about what they can't use", d: "Until everyone has it, only the people who do hear about it. Public posts wait for General Access." },
  { t: "One launch message a day, three a week", d: "Across every scope. The rest wait in a queue; the weekly summary catches what's left." },
  { t: "Support and Marketing hear first", d: "A briefing before launch, or the weekly summary for Improvements." },
  { t: "It stops once it's done its job", d: "Used it, reached its success, or dismissed it: nothing about it shows again." },
];

const GLOSSARY = [
  { w: "Launch", d: "A feature or a festival going out to users, with a day, a level and a page." },
  { w: "Level", d: "Big launch, Feature or Improvement. It decides which touchpoints a launch gets." },
  { w: "Scope", d: "A stretch of the journey: awareness, adoption, the next feature, migration." },
  { w: "Touchpoint", d: "One place a user meets the launch: a card, an email, a tip, a post." },
  { w: "Shared assets", d: "The launch's copy, photos and videos, written once. Every kit item fills from them." },
  { w: "Kit", d: "Every touchpoint's words and pictures for this launch, each with its owner, due day and approval." },
  { w: "General Access", d: "The day everyone has it. Public posts, PR and the blog wait for it." },
  { w: "Briefing", d: "Support and Marketing hear what's coming before users do." },
  { w: "Festival", d: "A season or event the product dresses up for, with its own kit." },
  { w: "Draft", d: "A touchpoint still waiting for the PRD walkthrough. Shown, but marked." },
];

if (EMPTY) { LAUNCHES.length = 0; Object.keys(RESULTS).forEach((k) => delete RESULTS[k]); }
