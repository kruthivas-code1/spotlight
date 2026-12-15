/* V1 model: who a launch is for, what that asks teams for, how healthy it is, and its priority.
   Health uses only what Spotlight would know: requests and their Linear state against due days, clashes, the level, results and the message budget. */
(() => {
  const ALL_PLANS = ["free", "pro", "teams"];
  V1.PLANS = { free: "Free", pro: "Pro", teams: "Teams" };
  V1.PLATFORMS = { web: "Web", mobile: "Mobile" };
  V1.REGIONS = ["Global", "US", "EU", "UK", "India"];
  V1.ROLLOUTS = ["1/16", "1/4", "1/2"];
  const SEED = {
    ads: { plans: ["pro", "teams"] },
    "black-friday": { plans: ["free"], plat: ["web", "mobile"], regions: ["US", "EU"] },
    christmas: { plat: ["web", "mobile"] },
    connectors: { aud: "rollout", rollout: "1/16", plans: ["pro", "teams"] }, // the same plans the message budget uses
    flash: { aud: "rollout", rollout: "1/4", plans: ["pro", "teams"], plat: ["web", "mobile"] },
  };
  S.target ||= {};
  V1.target = (l) => S.target[l.id] || { aud: "all", rollout: "1/16", plans: ALL_PLANS, plat: ["web"], regions: ["Global"], ...(SEED[l.id] || {}) };
  V1.targetLine = (t) => [
    t.aud === "rollout" ? `Rollout ${t.rollout}` : "All users",
    t.plans.length === 3 ? "Every plan" : t.plans.map((p) => V1.PLANS[p]).join(" and ") + " only",
    t.plat.map((p) => V1.PLATFORMS[p]).join(" and "),
    t.regions.join(", "),
  ].join(" · ");

  /* What targeting adds to the request list, each with the reason it was asked for. */
  const EXTRA = [
    { id: "rollout-note", name: "Rollout note for Support", owner: "Support", group: "support", type: "asset", before: 7, when: (t) => t.aud === "rollout", why: "Staged rollout" },
    { id: "push", name: "Push notification", owner: POD, group: "email", type: "comms", before: 5, when: (t) => t.plat.includes("mobile"), why: "Mobile" },
    { id: "store-shots", name: "App store screenshots", owner: "Design", group: "marketing", type: "asset", before: 10, when: (t) => t.plat.includes("mobile"), why: "Mobile" },
    { id: "upsell", name: "Upsell card", owner: POD, group: "product", type: "comms", before: 5, when: (t) => !t.plans.includes("free"), why: "Paid plans only" },
    { id: "pricing", name: "Pricing page update", owner: "Business and product", group: "content", type: "asset", before: 10, when: (t) => !t.plans.includes("free"), why: "Paid plans only" },
    { id: "translations", name: "Translations", owner: "Marketing", group: "marketing", type: "asset", before: 7, when: (t) => !t.regions.includes("Global"), why: "Regional" },
  ];
  /* Not suggested by default, there to pick. */
  const OPTIONAL = [
    { id: "knows-it", name: "Knows-it check", owner: POD, group: "product", type: "comms", before: 3, optional: true },
    { id: "weekly-mention", name: "Weekly summary mention", owner: POD, group: "email", type: "comms", before: 1, optional: true },
  ];
  /* Every touchpoint a launch could have, before picking. */
  HOOKS.kitExtra = (l, items) => {
    const t = V1.target(l), d = launchDate(l), base = (LINEAR_BASE[l.id] || 600) + 40;
    const X = V1.extraLists ? V1.extraLists(l) : { extra: EXTRA, opt: l.kind === "festival" ? [] : OPTIONAL };
    const all = items.concat(X.extra.filter((e) => e.when(t)).map((e, i) => mkItem(l, e, e.before, d, base + i)))
      .concat(X.opt.map((e, i) => mkItem(l, e, e.before, d, base + 20 + i)));
    if (V1._raw) return all;
    const pick = V1.picks(l, all);
    return all.filter((k) => pick.has(k.id));
  };
  V1.EXTRA = EXTRA; V1.OPTIONAL = OPTIONAL;   // the playbook's rules edit these in place
  V1.allItems = (l) => { V1._raw = true; try { return kitFor(l); } finally { V1._raw = false; } };
  S.pick ||= {};
  /* A launch keeps what it picked; until it picks, it has every suggestion. */
  V1.picks = (l, all) => S.pick[l.id] || new Set((all || V1.allItems(l)).filter((k) => !k.optional).map((k) => k.id));

  /* Assets are what teams make for the launch; comms are the messages users get. */
  const ASSET_IDS = new Set(["early-bird-page", "special-offer", "support-brief", "pr-kit", "help-article", "seo", "festival-theme", "viral-piece", "landing-page", "rollout-note", "store-shots", "pricing", "translations"]);
  const PUBLIC = new Set(["social", "pr-kit", "seo"]);
  V1.isAsset = (k) => (k.type ? k.type === "asset" : ASSET_IDS.has(k.id));
  V1.whyAsked = (l, k) => {
    const t = V1.target(l);
    if (k.why) return k.why === "Regional" ? `For ${t.regions.join(", ")}` : k.why;
    if (PUBLIC.has(k.id) && t.aud === "rollout") return "Held until General Access";
    return l.kind === "festival" ? "Festival kit" : levelName(levelOf(l) || "feature");
  };

  /* Health. */
  const briefDay = (l) => { const k = kitFor(l).find((x) => x.id === "support-brief"); return k && k.due; };
  V1.health = (l) => {
    const d = launchDate(l), kit = kitFor(l), late = kit.filter((k) => k.late);
    const reasons = [];
    if (late.length) reasons.push({ t: `${plural(late.length, "touchpoint")} late`, href: `#/l/${l.id}/plan` });
    const c = conflictFor(l);
    if (c && !c.resolved) reasons.push({ t: `${c.launches.length} launches on ${fmtDay(c.date)}`, href: `#/l/${l.id}/plan` });
    if (l.kind !== "festival" && !levelOf(l)) reasons.push({ t: "Level to decide", href: `#/l/${l.id}/plan` });
    const below = belowTarget().filter((m) => m.launch.id === l.id);
    if (below.length) reasons.push({ t: `${plural(below.length, "result")} below target`, href: `#/l/${l.id}/plan` });
    if (d && V1.overNear) { // the playbook's message limits, counted as the Week counts them
      const over = V1.overNear(l, d);
      if (over) reasons.push({ t: over, href: "#/budget" });
    } else if (d) {
      const { per } = V1.budgetStats("early", S.budget.queued, TODAY, 60);
      const busy = Object.entries(per).find(([iso, us]) => us.length > 1 && us.some((u) => u.l.id === l.id) && Math.abs(daysFrom(d, parseISO(iso))) <= 7);
      if (busy) reasons.push({ t: `Early birds get ${busy[1].length} launch messages on ${fmtDay(parseISO(busy[0]))}`, href: "#/budget" });
    }
    const ready = kit.filter((k) => k.status === "approved").length;
    let status;
    if (l.rollout) status = below.length ? "risk" : "on";
    else if (!d) status = "none";
    else if ((late.length >= 3 && daysFrom(TODAY, d) <= 14) || (late.length && daysFrom(TODAY, d) <= 7)) status = "off";
    else status = reasons.length ? "risk" : "on";
    const label = { on: "On track", risk: "At risk", off: "Off track", none: "Not scheduled" }[status];
    return { status, label, reasons, ready, total: kit.length, late, brief: briefDay(l) };
  };
  V1.badge = (h) => `<span class="hb hb-${h.status}"><i></i>${h.label}</span>`;

  /* Priority: P0 first, then the order the pod set. */
  S.prio ||= { order: ["sma", "connectors", "ads", "video-fest", "black-friday", "christmas", "flash", "va-audio"], p: { sma: "P0", connectors: "P0", ads: "P0", "video-fest": "P1", "black-friday": "P1", christmas: "P1", flash: "P2", "va-audio": "P2" } };
  V1.prioOf = (l) => S.prio.p[l.id] || "P1";
  V1.byPriority = () => {
    const ls = LAUNCHES.filter((l) => !l.example);
    ls.forEach((l) => { if (!S.prio.order.includes(l.id)) S.prio.order.push(l.id); });
    return ls.sort((a, b) => V1.prioOf(a).localeCompare(V1.prioOf(b)) || S.prio.order.indexOf(a.id) - S.prio.order.indexOf(b.id));
  };
  ACT.v1Prio = (el) => {
    const l = launchById(el.dataset.id), from = V1.prioOf(l), to = { P0: "P1", P1: "P2", P2: "P0" }[from];
    S.prio.p[l.id] = to;
    HOOKS.log(l.id, "priority", `Changed priority from ${from} to ${to}`, "");
  };
  ACT.v1Move = (el) => {
    const list = V1.byPriority(), l = launchById(el.dataset.id), i = list.indexOf(l), j = i + Number(el.dataset.by), other = list[j];
    if (!other || V1.prioOf(other) !== V1.prioOf(l)) return false;
    const o = S.prio.order, a = o.indexOf(l.id), b = o.indexOf(other.id);
    [o[a], o[b]] = [o[b], o[a]];
    HOOKS.log(l.id, "priority", `Moved ${Number(el.dataset.by) < 0 ? "above" : "below"} ${other.name} in ${V1.prioOf(l)}`, "");
  };
})();
