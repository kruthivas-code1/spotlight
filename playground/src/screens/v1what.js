/* New launch › What, redesigned: three questions in order of weight.
   The name is a small title row; who it's for is the biggest block, because it sets reach, the message budget and
   which touchpoints get added; how big it is says what each level gets and how it differs. A summary on the right
   keeps the consequences in view while you choose. Reach is an estimate (sample numbers until segment counts are wired).
   The previous layout is kept in v1request.js (what()). */
(() => {
  // The switch on the page is gone (asked for); the old layout stays in code, reachable by setting S.whatV = "current".
  S.whatV = store.get("whatV") === "current" ? "current" : "new";
  ACT.v1WhatV = (el) => { S.whatV = el.dataset.v; store.set("whatV", S.whatV); };

  /* Sample reach: users per plan, platform and region shares, rollout fractions. Labelled "estimate" wherever shown. */
  const USERS = { free: 184000, pro: 36500, teams: 6200 };
  const PLAT = { web: 0.82, mobile: 0.41 };
  const REG = { Global: 1, US: 0.38, EU: 0.24, UK: 0.07, India: 0.18 };
  const ROLL = { "1/16": 1 / 16, "1/4": 1 / 4, "1/2": 1 / 2 };
  const reachOf = (t) => {
    const plans = t.plans.reduce((n, p) => n + USERS[p], 0);
    const plat = t.plat.length > 1 ? 1 : PLAT[t.plat[0]];
    const reg = t.regions.includes("Global") ? 1 : Math.min(1, t.regions.reduce((n, g) => n + REG[g], 0));
    return Math.round(plans * plat * reg * (t.aud === "rollout" ? ROLL[t.rollout] : 1));
  };
  const k = (n) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, "")}k` : String(n));
  V1.reachOf = reachOf;

  /* Messages: touchpoints that reach a user's inbox or phone. Launch week = Mon–Sun around the day. */
  const MSG = new Set(["inbox", "phone"]);
  const budgetOf = (r) => {
    const l = V1.reqDraft(), d = r.nodate || !r.picked ? null : parseISO(r.date);
    const kit = V1.allItems(l).filter((x) => !x.optional);
    const mine = d ? kit.filter((x) => MSG.has(V1.cat(x).where) && Math.abs(V1.cat(x).out) <= 3).length : kit.filter((x) => MSG.has(V1.cat(x).where)).length;
    let others = 0;
    if (d) {
      const mon = mondayOf(d), { per } = V1.budgetStats("everyone", false);
      for (let i = 0; i < 7; i++) others += (per[toISO(addDays(mon, i))] || []).length;
    }
    return { mine, others, total: mine + others, d, over: mine + others > 3 };
  };

  const Q = { big: "New product, or new revenue?", feature: "Something new users can click?", improvement: "A fix, or a small upgrade?" };
  const START = (z) => (z.first ? `${z.first} days before` : "on the day");

  // The name, as a Manage card: a label, one 44 field with the emoji inside it, and one line on where the name goes.
  function nameRow(r) {
    return `<section class="nl-card nl-name">
      <label class="nl-lab" for="nl-name">Name</label>
      <div class="nl-namef">
        <div class="rq-emo"><button class="nl-emo" data-act="v1EmoOpen" aria-label="Change emoji" aria-expanded="${!!r.emo}">${esc(r.icon)}<span class="tip" role="tooltip">Change emoji</span></button>${r.emo ? V1.req.emojiPicker(r) : ""}</div>
        <input id="nl-name" class="nl-namei" data-in="v1ReqName" maxlength="48" value="${esc(r.name)}" placeholder="Team workspaces" aria-label="Launch name">
        <span class="nl-count tnum">${r.name.length}/48</span>
      </div>
      <p class="nl-help">What users will call it. It fills every touchpoint, and you can change it later.</p>
    </section>`;
  }

  /* Who it's for, each question drawn as what it is: one answer is a radio, several are checkboxes ("Pick all
     that apply"), and "everywhere or some places" is a radio that opens checkboxes. Each says what it adds. */
  const radio = (on) => `<span class="nl-radio ${on ? "on" : ""}" aria-hidden="true"></span>`;
  const box = (on) => `<span class="nl-box ${on ? "on" : ""}" aria-hidden="true">${on ? icon("check", 12) : ""}</span>`;
  function who(r) {
    const t = r.t, now = reachOf(t);
    const adds = (why, would) => {
      const es = V1.EXTRA.filter((e) => e.why === why), on = es.filter((e) => e.when(t));
      return on.length ? `<p class="nl-adds on">${icon("plus", 12)} Adds ${esc(on.map((e) => e.name).join(", "))}</p>` : `<p class="nl-adds">${esc(would)} would add ${esc(es.map((e) => e.name).join(", "))}</p>`;
    };
    const curRoll = t.aud === "rollout" ? t.rollout : "all";
    const AUD = [["all", "Everyone", "Everyone gets it at launch"], ...V1.ROLLOUTS.map((x) => [x, `${Math.round(ROLL[x] * 100)}% of people first`, "The rest get it later"])];
    const regionMode = t.regions.includes("Global") ? "all" : "some";
    const q = (title, hint, body, foot = "") => `<fieldset class="nl-q2"><legend><b>${title}</b><span>${hint}</span></legend>${body}${foot}</fieldset>`;
    return `<section class="nl-card wv-who">
      <div class="nl-ch"><h2>Who is it for?</h2><p>It sets how many people get it, how many messages they get, and which touchpoints teams make.</p></div>
      ${q("Audience", "Pick one", `<div class="nl-opts nl-opts-4" role="radiogroup" aria-label="Audience">${AUD.map(([v, name, sub]) => `<button class="nl-opt ${curRoll === v ? "on" : ""}" role="radio" aria-checked="${curRoll === v}" data-act="v1WvRoll" data-v="${v}">${radio(curRoll === v)}<span class="grow"><b>${esc(name)}</b><span>${esc(sub)}</span></span></button>`).join("")}</div>`, adds("Staged rollout", "A rollout"))}
      ${q("Plans", "Pick all that apply", `<div class="nl-opts nl-opts-3">${Object.entries(V1.PLANS).map(([p, name]) => { const on = t.plans.includes(p); return `<button class="nl-opt ${on ? "on" : ""}" role="checkbox" aria-checked="${on}" data-act="v1T" data-o="req" data-f="plans" data-v="${p}" data-type="toggle">${box(on)}<span class="grow"><b>${esc(name)}</b><span class="tnum">${k(USERS[p])} people</span></span></button>`; }).join("")}</div>`, adds("Paid plans only", "Paid plans only"))}
      ${q("Platform", "Pick all that apply", `<div class="nl-opts nl-opts-2">${Object.entries(V1.PLATFORMS).map(([p, name]) => { const on = t.plat.includes(p); return `<button class="nl-opt ${on ? "on" : ""}" role="checkbox" aria-checked="${on}" data-act="v1T" data-o="req" data-f="plat" data-v="${p}" data-type="toggle">${box(on)}<span class="grow"><b>${p === "mobile" ? "Mobile app" : esc(name)}</b><span>${p === "mobile" ? "iOS and Android" : "The website and web app"}</span></span></button>`; }).join("")}</div>`, adds("Mobile", "The mobile app"))}
      ${q("Region", "Pick one", `<div class="nl-opts nl-opts-2" role="radiogroup" aria-label="Region">
          <button class="nl-opt ${regionMode === "all" ? "on" : ""}" role="radio" aria-checked="${regionMode === "all"}" data-act="v1WvRegion" data-v="all">${radio(regionMode === "all")}<span class="grow"><b>Everywhere</b><span>Every region at once</span></span></button>
          <button class="nl-opt ${regionMode === "some" ? "on" : ""}" role="radio" aria-checked="${regionMode === "some"}" data-act="v1WvRegion" data-v="some">${radio(regionMode === "some")}<span class="grow"><b>Only some regions</b><span>Choose which below</span></span></button></div>
        ${regionMode === "some" ? `<div class="nl-subopts">${V1.REGIONS.filter((g) => g !== "Global").map((g) => { const on = t.regions.includes(g); return `<button class="nl-chk ${on ? "on" : ""}" role="checkbox" aria-checked="${on}" data-act="v1T" data-o="req" data-f="regions" data-v="${g}" data-type="toggle">${box(on)}${esc(g)}</button>`; }).join("")}</div>` : ""}`, adds("Regional", "Some regions"))}
    </section>`;
  }
  V1.nlWho = (r) => who(r);
  ACT.v1WvRoll = (el) => { const t = S.req.t, v = el.dataset.v; if (v === "all") t.aud = "all"; else { t.aud = "rollout"; t.rollout = v; } S.req.picks = null; };
  ACT.v1WvRegion = (el) => { const t = S.req.t; t.regions = el.dataset.v === "all" ? ["Global"] : (t.regions.includes("Global") ? ["US"] : t.regions); S.req.picks = null; };

  /* How big: three radio cards. Each says what it includes and when to pick it, with ticks, the way Manage lists
     what you get. Nothing changes underneath on hover; the choice is the card. Festivals aren't a size, so they
     come from the calendar's "Plan it", not from here. */
  function size(r) {
    const { lvKeyOf, sizeOf } = V1.req;
    const lv = lvKeyOf(r) === "festival" ? "feature" : lvKeyOf(r);
    const NAMES = { big: "Big launch", feature: "Feature", improvement: "Improvement" };
    const card = (key) => {
      const z = sizeOf(key), on = lv === key, L = LEVELS[key];
      const when = L.boxes.map((b) => b.replace(/^Or (\w)/, (_, c) => c.toUpperCase()));
      return `<button class="nl-size ${on ? "on" : ""}" role="radio" aria-checked="${on}" data-act="v1ReqLevel" data-lv="${key}">
        <span class="nl-sz-h">${radio(on)}<b>${NAMES[key]}</b><span class="nl-p">${V1.prioOfLevel ? V1.prioOfLevel(key) : ""}</span></span>
        <span class="nl-sz-q">${esc(Q[key])}</span>
        <span class="nl-sz-lab">It gets</span>
        <span class="nl-ticks"><span>${icon("check", 14)}${z.n} touchpoints from ${z.teams} teams</span><span>${icon("check", 14)}Work starts ${START(z)} launch</span><span>${icon("check", 14)}Priority ${V1.prioOfLevel ? V1.prioOfLevel(key) : ""} on a shared day</span></span>
        <span class="nl-sz-lab">Pick it when it's ${key === "big" ? "all of these" : "any of these"}</span>
        <span class="nl-ticks q">${when.map((w) => `<span>${icon("check", 14)}${esc(w)}</span>`).join("")}</span>
      </button>`;
    };
    return `<section class="nl-card">
      <div class="nl-ch"><h2>How big is it?</h2><p>The size sets its priority and what it gets from the playbook.</p></div>
      <div class="nl-sizes" role="radiogroup" aria-label="Size">${["big", "feature", "improvement"].map(card).join("")}</div>
      <p class="nl-help nl-sz-foot">The playbook says exactly what each size gets. <a href="#/playbook" data-act="v1ReqPb" data-lv="${lv}">See it in the playbook</a></p>
    </section>`;
  }

  function summary(r) {
    const { LV_ALL, lvKeyOf, sizeOf } = V1.req;
    const lv = lvKeyOf(r), z = sizeOf(lv), name = (LV_ALL.find(([kk]) => kk === lv) || [, ""])[1];
    const reach = reachOf(r.t), b = budgetOf(r);
    const kit = V1.allItems(V1.reqDraft()).filter((x) => !x.optional);
    const byTeam = kit.reduce((m, x) => ((m[x.owner] = (m[x.owner] || 0) + 1), m), {});
    return `<aside class="wv-sum" aria-label="What this sets up">
      <div class="wv-sumh"><span class="rq-icon sm">${esc(r.icon)}</span><span class="grow"><b class="ellipsis">${esc(r.name || "New launch")}</b><span class="faint">${esc(name)} · ${V1.prioOfLevel ? V1.prioOfLevel(lv) : ""}</span></span></div>
      <div class="wv-stat"><span class="faint">Reaches</span><b class="tnum">~${k(reach)} users</b><span class="faint">${esc(V1.targetLine(r.t))} · estimate</span></div>
      <div class="wv-stat ${b.over ? "bad" : ""}"><span class="faint">Messages in launch week</span><b class="tnum">${b.d ? `${b.total} of 3` : `${b.mine} from this launch`}</b>
        <span class="faint">${b.d ? `${b.mine} from this launch${b.others ? ` + ${b.others} already planned that week` : ""}${b.over ? ". Over the rule: the queue moves the rest" : ""}` : "Pick a day to see the week"}</span></div>
      <div class="wv-stat"><span class="faint">Touchpoints</span><b class="tnum">${kit.length}</b>
        <span class="wv-teams">${Object.entries(byTeam).map(([tm, n]) => `<span><span class="grow ellipsis">${esc(tm)}</span><span class="tnum faint">${n}</span></span>`).join("")}</span></div>
      <div class="wv-stat"><span class="faint">First work due</span><b>${r.nodate || !r.picked ? `${START(z)} launch` : fmtDay(addDays(parseISO(r.date), -z.first))}</b></div>
    </aside>`;
  }

  V1.whatV2 = (r) => `<div class="wv">
      <div class="wv-main">
        ${nameRow(r)}
        ${who(r)}
        ${size(r)}
      </div>
      ${summary(r)}
    </div>`;
  V1.nlBudget = budgetOf;
})();
