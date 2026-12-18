/* New launch, four steps: the first three say where it goes, when it goes and what it says; the fourth only shows it.
   1 What and who (name, size, audience) · 2 Launch day · 3 Plan and words · 4 Preview and create.
   Why: making a launch takes three decisions (a name, a size, a day); the old flow asked people to read about
   1,400 words, 136 numbers and 55 bits of jargon to make them. Here defaults are a line you can change, the
   main decision comes first, warnings wait until they're true, and one summary on the right fills in as you go.
   The previous flow stays one switch away: ⌘K › Spotlight › New launch flow. */
(() => {
  S.nlFlow = store.get("nlFlow") === "previous" ? "previous" : "new";
  S.n3Bar = store.get("n3Bar") === "line" ? "line" : "tabs";
  // Layout (⌘K): "current" stacks each step and scrolls; "fit" gives each step one screen. In fit, step 1 asks
  // only name, size and who; the words move to Review, beside the preview they change; How loses its words fold.
  // "rail" (Steps on the left): the steps and their parts in a column on the left, the inputs in the middle, the
  // checks (day verdict, too late, message budget), the running summary and the preview on the right.
  // Steps on the left is the default (24 Nov); the other two stay one switch away in ⌘K.
  S.n3Design = store.get("n3Design") === "shown" ? "shown" : "hidden"; // 9 Dec: Design is for later; ⌘K brings it back
  // "split" (Two boxes, the default since 18 Dec): the questions on the left; on the right one box, the launch and a
  // section a step, each opening to what was chosen, the open step's open. No step column: the sections are the steps.
  // 18 Dec: Current and One screen each are gone; a saved one of those opens Two boxes.
  // 19 Dec: Sections (stack) is the default: three sections on the left, readiness, the plan and what needs attention on
  // the right (v1zzz…-nlstack.js). Two boxes and Steps on the left stay one switch away in ⌘K.
  S.n3Fit = (() => { const v = store.get("n3Fit2"); return v === "rail" || v === "split" ? v : "stack"; })();
  const FIT = () => S.n3Fit === "fit";
  const SPLIT = () => S.n3Fit === "split";
  const RAIL = () => S.n3Fit === "rail" || SPLIT();
  const prevNew = SCREENS.new;
  const STEPS = [["basics", "What"], ["day", "When"], ["plan", "How"], ["preview", "Review"]]; // short on purpose: one word a step
  const SIZE = {
    big: { name: "Big launch", line: "A new product, or new revenue" },
    feature: { name: "Feature", line: "Something new people can click" },
    improvement: { name: "Improvement", line: "A fix, or a small upgrade" },
    festival: { name: "Festival", line: "A season the product dresses up for" },
  };
  const FIRST = { P0: "Goes first on a shared day", P1: "Goes after big launches on a shared day", P2: "Gives way on a shared day" };
  const kn = (n) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, "")}k` : String(n));
  const help = (text) => `<span class="n3-help" tabindex="0" aria-label="${esc(text)}">?<span class="tip n3-tip" role="tooltip">${esc(text)}</span></span>`;
  const radio = (on) => `<span class="nl-radio ${on ? "on" : ""}" aria-hidden="true"></span>`;

  // In plain words: who it's for, as a person would say it.
  const whoLine = (t) => [
    t.aud === "rollout" ? `${Math.round({ "1/16": 6.25, "1/4": 25, "1/2": 50 }[t.rollout])}% of people first` : "Everyone",
    t.plans.length === 3 ? "Every plan" : t.plans.map((p) => V1.PLANS[p]).join(" and ") + " only",
    t.plat.length > 1 ? "Web and mobile app" : t.plat[0] === "mobile" ? "Mobile app" : "Web",
    t.regions.includes("Global") ? "Everywhere" : t.regions.join(", "),
  ].join(" · ");

  const draft = () => V1.reqParts.draft();
  const picksOf = (r, l) => new Set(r.picks || V1.reqParts.defaultPicks(l));
  const chosenSize = (r) => (r.manual && r.kind !== "festival" ? r.level : r.kind === "festival" ? "festival" : null);

  /* ── The running summary: fills in as you answer; each line can be changed ── */
  function summary(r, l) {
    const sz = chosenSize(r), dayKnown = r.picked && !r.nodate;
    const all = V1.allItems(l), picks = picksOf(r, l), picked = all.filter((k) => picks.has(k.id));
    const teams = new Set(picked.map((k) => k.owner)).size;
    const z = V1.reqSize ? V1.reqSize(r) : { first: 0, n: picked.length };
    const extra = picked.length - z.n; // a paid plan or the mobile app adds a few things on top of the size
    const row = (label, value, step, placeholder) => `<div class="n3-sr"><span class="n3-sk">${label}</span>${value ? `<span class="n3-sv">${value}</span>` : `<span class="n3-sv none">${placeholder}</span>`}${value && step !== r.f ? `<button class="n3-edit" data-act="n3Go" data-s="${step}">Change</button>` : ""}</div>`;
    return `<aside class="n3-sum" aria-label="Your launch">
      <div class="n3-sh">Your launch</div>
      ${row("Name", r.name.trim() ? `${esc(r.icon)} ${esc(r.name)}` : "", 0, "Not named yet")}
      ${row("Words", (() => { const c = S.copy.__req || {}; const n = ["line", "desc", "button"].filter((k) => (c[k] || "").trim()).length + ((S.pics.__req || {}).wide ? 1 : 0); return n ? `${n} of 4 added` : ""; })(), 0, "Optional, not yet")}
      ${row("Size", sz && SIZE[sz] ? SIZE[sz].name : "", 0, "Not chosen yet")}
      ${row("Who", whoDone(r) ? esc(whoLine(r.t)) : "", 0, whoMissing(r).length === 4 ? "Not chosen yet" : `Still to choose: ${whoMissing(r).join(", ")}`)}
      ${sz ? `<div class="n3-adds">
        <div class="n3-sh sm">What it adds up to</div>
        <div class="n3-kv"><span>Things people will see${extra > 0 ? `<i>${z.n} for the size, ${extra} more from who gets it</i>` : ""}</span><b class="tnum">${picked.length}</b></div>
        <div class="n3-kv"><span>Teams with work to do</span><b class="tnum">${teams}</b></div>
        <div class="n3-kv"><span>First work due</span><b class="tnum">${dayKnown ? fmtDay(addDays(parseISO(r.date), -z.first)) : `${z.first} days before launch`}</b></div>
      </div>` : ""}
    </aside>`;
  }

  /* ── 1 · What it says: the words every touchpoint starts from and the main picture, written with the name.
     Optional and folded until opened (or once anything is written), so it never holds up Continue. Words for one
     touchpoint only, and the other picture shapes, stay in step 3, where the plan is known. ── */
  const WORDS = [["line", "One line", "What it does for them, in a sentence", 140], ["desc", "Description", "Two or three sentences: what it does and why it matters", 300], ["button", "Button word", "What pressing it does, e.g. Try it", 20]];
  function words(r) {
    const c = S.copy.__req || {}, pic = (S.pics.__req || {}).wide;
    const filled = WORDS.filter(([k]) => (c[k] || "").trim()).length + (pic ? 1 : 0);
    const open = r.wordsOpen ?? filled > 0;
    const head = `<button class="n3-wh" data-act="n3Words" aria-expanded="${open}"><span class="grow"><span class="n3-wt"><b>What it says</b><span class="n3-opt-l">Optional</span></span><span>${filled ? `${filled} of 4 added. Every touchpoint starts from these.` : "The words and picture every touchpoint starts from. Add them now or later."}</span></span>${icon("chevD", 16)}</button>`;
    if (!open) return `<section class="nl-card n3-words">${head}</section>`;
    return `<section class="nl-card n3-words open">${head}
      <div class="n3-wb">
        <div class="n3-wf">${WORDS.map(([k, label, ph, max]) => `<label class="ev-f"><span class="n3-wl"><span>${label}</span><i class="tnum">${(c[k] || "").length}/${max}</i></span>${k === "desc"
          ? `<span class="nl-namef ev-in ev-ta"><textarea class="nl-namei" rows="3" data-in="v1Copy" data-l="__req" data-k="${k}" maxlength="${max}" placeholder="${esc(ph)}">${esc(c[k] || "")}</textarea></span>`
          : `<span class="nl-namef ev-in"><input class="nl-namei" data-in="v1Copy" data-l="__req" data-k="${k}" maxlength="${max}" value="${esc(c[k] || "")}" placeholder="${esc(ph)}"></span>`}</label>`).join("")}</div>
        <label class="n3-wp ${pic ? "has" : ""}">${pic ? `<img src="${pic}" alt="">` : `${icon("upload", 18)}<b>Main picture</b><span>16:9 · used on the home, in emails and the blog</span>`}<input type="file" accept="image/*,video/*" data-in="v1Pic" data-l="__req" data-k="wide" aria-label="Main picture"></label>
      </div></section>`;
  }
  ACT.n3More = (el, e) => { e?.preventDefault?.(); S.req.moreOpen = !S.req.moreOpen; };
  ACT.n3Words = () => { const r = S.req; const c = S.copy.__req || {}; const filled = WORDS.some(([k]) => (c[k] || "").trim()) || (S.pics.__req || {}).wide; r.wordsOpen = !(r.wordsOpen ?? !!filled); };

  /* ── 1 · Name and size ── */
  function basics(r) {
    const sz = chosenSize(r);
    const opt = (k) => {
      const z = V1.req.sizeOf(k), on = sz === k, p = V1.prioOfLevel ? V1.prioOfLevel(k) : "";
      const when = LEVELS[k].boxes.map((b) => b.replace(/^Or (\w)/, (_, c) => c.toUpperCase()));
      return `<div class="n3-size ${on ? "on" : ""}">
        <button class="n3-opt" role="radio" aria-checked="${on}" data-act="v1ReqLevel" data-lv="${k}">${radio(on)}<span class="grow"><b>${SIZE[k].name}</b><span>${SIZE[k].line}</span></span><span class="n3-meta tnum">${z.n} things people see</span></button>
        ${r.szOpen ? `<div class="n3-inc"><div><span class="n3-il">It gets</span>
            <span class="n3-t">${icon("check", 14)}${z.n} things people see, made by ${z.teams} teams</span>
            <span class="n3-t">${icon("check", 14)}Work starts ${z.first} days before launch</span>
            <span class="n3-t">${icon("check", 14)}${FIRST[p] || ""}</span></div>
          <div><span class="n3-il">Pick it when it's ${k === "big" ? "all of these" : "any of these"}</span>${when.map((w) => `<span class="n3-t q">${icon("check", 14)}${esc(w)}</span>`).join("")}</div></div>` : ""}
      </div>`;
    };
    return `<section class="nl-card nl-name" id="n3a-name">
        <label class="nl-lab n3-lab" for="n3-name">What's it called?</label>
        <div class="n3-namer">
          <div class="nl-namef n3-namef"><input id="n3-name" class="nl-namei" data-in="v1ReqName" maxlength="48" value="${esc(r.name)}" placeholder="e.g. Team workspaces" aria-label="Launch name"></div>
          <div class="rq-emo"><button class="nl-emo n3-emo" data-act="v1EmoOpen" aria-label="Change the icon" aria-expanded="${!!r.emo}">${esc(r.icon)}<span class="n3-emo-b" aria-hidden="true">${icon("chevD", 10)}</span><span class="tip" role="tooltip">Change the icon</span></button>${r.emo ? V1.req.emojiPicker(r) : ""}</div>
        </div>
      </section>
      ${FIT() || RAIL() ? "" : words(r)}
      <section class="nl-card n3-szc" id="n3a-size">
        <div class="n3-qh"><h2>How big is it?</h2>${help("The size decides what people will see and when teams start. It comes from the playbook, so every launch of a size gets the same.")}</div>
        <div class="n3-opts" role="radiogroup" aria-label="Size">${["big", "feature", "improvement"].map(opt).join("")}</div>
        <div class="n3-links"><button class="n3-link" data-act="n3SzOpen">${r.szOpen ? "Hide what's included" : "What's included in each"}</button><span class="n3-dot">·</span><button class="n3-link" data-act="n3QzOpen" aria-expanded="${!!r.qz}">${r.qz ? "Hide the questions" : "Not sure? Answer 3 questions"}</button></div>
        ${r.qz ? quiz(r) : ""}
      </section>`;
  }
  ACT.n3SzOpen = () => { S.req.szOpen = !S.req.szOpen; };

  /* "Not sure?": three yes/no questions, one at a time. The first yes decides the size; three noes mean an
     improvement. The answer picks the size and says why, so the choice is never a mystery. */
  const QZ = [
    ["big", "Is it a new product, or does it bring in money directly?", "a new product or new revenue"],
    ["feature", "Can people click something new: a button, a menu, a setting or a page?", "something new people can click"],
    ["improvement", "Does it fix or improve something that's already there?", "a fix or an improvement"],
  ];
  function quiz(r) {
    const q = r.qz;
    if (q.done) {
      const k = q.done, why = (QZ.find(([x]) => x === k) || [])[2] || "a fix or an improvement";
      return `<div class="n3-quiz done" role="status"><span class="n3-qres">${icon("check", 16)}</span><span class="grow"><b>It's ${k === "improvement" ? "an" : "a"} ${SIZE[k].name}</b><span>Because it's ${esc(why)}. We've picked it above; you can still choose another.</span></span><button class="btn sm ghost" data-act="n3QzAgain">Start again</button></div>`;
    }
    const [, text] = QZ[q.i];
    return `<div class="n3-quiz"><div class="n3-qtop"><span class="n3-qn tnum">Question ${q.i + 1} of 3</span><span class="n3-qbar">${QZ.map((_, n) => `<i class="${n < q.i ? "done" : n === q.i ? "on" : ""}"></i>`).join("")}</span></div>
      <p class="n3-qt">${esc(text)}</p>
      <div class="n3-qa"><button class="btn" data-act="n3QzAns" data-a="yes">Yes</button><button class="btn" data-act="n3QzAns" data-a="no">No</button>${q.i ? `<button class="btn ghost" data-act="n3QzBack">Back</button>` : ""}</div></div>`;
  }
  ACT.n3QzOpen = () => { S.req.qz = S.req.qz ? null : { i: 0 }; };
  ACT.n3QzAgain = () => { S.req.qz = { i: 0 }; };
  ACT.n3QzBack = () => { S.req.qz.i = Math.max(0, S.req.qz.i - 1); };
  ACT.n3QzAns = (el) => {
    const r = S.req, q = r.qz;
    const pick = el.dataset.a === "yes" ? QZ[q.i][0] : q.i === QZ.length - 1 ? "improvement" : null;
    if (!pick) { q.i++; return; }
    r.kind = "feature"; r.level = pick; r.manual = true; r.picks = null; q.done = pick;
  };

  /* ── Who gets it: every choice shown, nothing chosen for you. Each question is answered on purpose:
     one answer is a radio, several are checkboxes. Continue waits until all four are answered. ── */
  const box = (on) => `<span class="nl-box ${on ? "on" : ""}" aria-hidden="true">${on ? icon("check", 12) : ""}</span>`;
  const ROLLS = { "1/16": 6, "1/4": 25, "1/2": 50 };
  const ans = (r) => (r.ans ||= {});
  const whoDone = (r) => ["aud", "plans", "plat", "region"].every((k) => ans(r)[k]);
  const whoMissing = (r) => [["aud", "audience"], ["plans", "plans"], ["plat", "platform"], ["region", "region"]].filter(([k]) => !ans(r)[k]).map(([, n]) => n);
  function who(r) {
    const t = r.t, a = ans(r);
    const adds = (why, ok) => {
      if (!ok) return "";
      const es = V1.EXTRA.filter((e) => e.why === why), on = es.filter((e) => e.when(t));
      return on.length ? `<p class="nl-adds on">${icon("plus", 12)} Adds ${esc(on.map((e) => e.name).join(", "))} for the teams</p>` : "";
    };
    const ok = (k) => (a[k] ? `<span class="n3-okq" aria-label="Answered">${icon("check", 12)}</span>` : "");
    // Audience: the decision that matters most, so it's the biggest: four equal cards with the share as a big number.
    // No head counts: plans, platform and region change them completely, so a number here would mislead.
    const AUDS = [["all", "100%", "Everyone", "gets it at launch"], ...V1.ROLLOUTS.map((x) => [x, `${ROLLS[x]}%`, "A first rollout", "the rest get it later"])];
    const audOn = (v) => a.aud && (v === "all" ? t.aud === "all" : t.aud === "rollout" && t.rollout === v);
    const aud = `<div class="n3-aud" role="radiogroup" aria-label="Audience">${AUDS.map(([v, pc, name, sub]) => { const on = audOn(v); return `<button class="n3-ac ${on ? "on" : ""}" role="radio" aria-checked="${on}" data-act="n3Aud" data-v="${v}">
        <span class="n3-ach">${radio(on)}<span class="n3-acn">${esc(name)}</span></span>
        <b class="n3-acp tnum">${pc}</b>
        <span class="n3-acs">${esc(sub)}</span></button>`; }).join("")}</div>`;
    // The rest narrow it down: the same row for each, the same chips; a round mark means pick one, a square means pick any.
    const chip = (on, kind, act, f, v, label, sub = "") => `<button class="n3-chip ${on ? "on" : ""}" role="${kind === "radio" ? "radio" : "checkbox"}" aria-checked="${on}" data-act="${act}" data-f="${f}" data-v="${v}">${kind === "radio" ? radio(on) : box(on)}<span>${esc(label)}</span>${sub ? `<span class="n3-cs tnum">${esc(sub)}</span>` : ""}</button>`;
    const row = (key, label, rule, chips, foot) => `<div class="n3-row ${a[key] ? "" : "todo"}"><div class="n3-rl"><b>${label}${ok(key)}</b><span>${rule}</span></div><div class="n3-rc"><div class="n3-chips">${chips}</div>${foot}</div></div>`;
    const everywhere = a.region && t.regions.includes("Global");
    // Fit: the audience is one more row of chips, so all four questions read as one short list.
    if (FIT()) return `<section class="nl-card n3-who fit" id="n3a-who">
        <div class="n3-qh"><h2>Who gets it?</h2>${help("Who gets it decides how many people hear about it, how many messages they get that week, and adds a few things for teams: a note for Support for a rollout, a push for the mobile app.")}</div>
        <div class="n3-rows">
          ${row("aud", "Audience", "Everyone, or a first rollout", AUDS.map(([v, pc]) => chip(audOn(v), "radio", "n3Aud", "aud", v, v === "all" ? "Everyone" : pc)).join(""), adds("Staged rollout", a.aud))}
          ${row("plans", "Plans", "Pick any", Object.entries(V1.PLANS).map(([p, n]) => chip(a.plans && t.plans.includes(p), "box", "n3Pick", "plans", p, n)).join(""), adds("Paid plans only", a.plans))}
          ${row("plat", "Platform", "Pick any", chip(a.plat && t.plat.includes("web"), "box", "n3Pick", "plat", "web", "Web") + chip(a.plat && t.plat.includes("mobile"), "box", "n3Pick", "plat", "mobile", "Mobile app"), adds("Mobile", a.plat))}
          ${row("region", "Region", "Pick any", chip(everywhere, "radio", "n3Reg", "region", "all", "Everywhere") + V1.REGIONS.filter((g) => g !== "Global").map((g) => chip(a.region && t.regions.includes(g), "box", "n3Pick", "regions", g, g)).join(""), adds("Regional", a.region))}
        </div>
      </section>`;
    return `<section class="nl-card n3-who" id="n3a-who">
        <div class="n3-qh"><h2>Who gets it?</h2>${help("Who gets it decides how many people hear about it, how many messages they get that week, and adds a few things for teams: a note for Support for a rollout, a push for the mobile app.")}</div>
        <div class="n3-sub"><b>Audience${ok("aud")}</b><span>Pick one</span></div>
        ${aud}${adds("Staged rollout", a.aud)}
        <div class="n3-sub n3-sub2"><b>Narrow it down</b><span>Answer each one</span></div>
        <div class="n3-rows">
          ${row("plans", "Plans", "Pick any", Object.entries(V1.PLANS).map(([p, n]) => chip(a.plans && t.plans.includes(p), "box", "n3Pick", "plans", p, n)).join(""), adds("Paid plans only", a.plans))}
          ${row("plat", "Platform", "Pick any", chip(a.plat && t.plat.includes("web"), "box", "n3Pick", "plat", "web", "Web") + chip(a.plat && t.plat.includes("mobile"), "box", "n3Pick", "plat", "mobile", "Mobile app"), adds("Mobile", a.plat))}
          ${row("region", "Region", "Everywhere, or pick any", chip(everywhere, "radio", "n3Reg", "region", "all", "Everywhere") + V1.REGIONS.filter((g) => g !== "Global").map((g) => chip(a.region && t.regions.includes(g), "box", "n3Pick", "regions", g, g)).join(""), adds("Regional", a.region))}
        </div>
      </section>`;
  }
  ACT.n3Aud = (el) => { const r = S.req, v = el.dataset.v; if (v === "all") r.t.aud = "all"; else { r.t.aud = "rollout"; r.t.rollout = v; } ans(r).aud = true; r.picks = null; };
  // The first tick replaces the hidden default, so what's ticked is exactly what you chose.
  ACT.n3Pick = (el) => {
    const r = S.req, f = el.dataset.f, v = el.dataset.v, key = f === "regions" ? "region" : f, a = ans(r);
    if (!a[key]) { r.t[f] = [v]; a[key] = true; }
    else { const has = r.t[f].includes(v); const next = has ? r.t[f].filter((x) => x !== v) : [...r.t[f].filter((x) => x !== "Global"), v]; if (next.length) r.t[f] = next; else { r.t[f] = f === "regions" ? ["Global"] : r.t[f]; if (f === "regions") { a.region = false; } } }
    r.picks = null;
  };
  ACT.n3Reg = () => { const r = S.req; r.t.regions = ["Global"]; ans(r).region = true; r.picks = null; };

  /* ── 3 · Launch day: the calendar, and one verdict for the picked day ── */
  const day = (r, l) => V1.reqParts.when(r, l);

  /* ── 3 · Plan and words: the plan list beside its by-day timeline, then what it says ── */
  function planPage(r, l) {
    if (!r.picks) r.picks = [...V1.reqParts.defaultPicks(l)];
    const dayKnown = r.picked && !r.nodate;
    const all = V1.allItems(l), picks = picksOf(r, l), picked = all.filter((k) => picks.has(k.id));
    const late = dayKnown ? picked.filter((k) => !V1.feasible(k)).length : 0;
    const b = dayKnown && V1.nlBudget ? V1.nlBudget(r) : null;
    if (RAIL()) return `<div id="n3a-plan">${n3Plan(r, l, all, picks, picked)}</div>`;
    return `${late ? V1.nlBanner({ tone: "bad", ic: "clock", title: `${plural(late, "thing")} can't be ready by ${fmtDay(parseISO(r.date))}`, text: "Teams wouldn't have their usual time. Pick a later day, or switch them off below.", action: `<button class="btn sm" data-act="n3Go" data-s="1">Change the day</button>` }) : ""}
      ${b && b.over ? V1.nlBanner({ tone: "warn", ic: "inbox", title: `${b.total} messages per person that week, over the limit of 3`, text: "The extras will wait for free days or go into the weekly summary. Another day or a smaller audience avoids it." }) : ""}
      ${n3Plan(r, l, all, picks, picked)}
      ${FIT() ? "" : `<details class="nl-later n3-more" ${r.moreOpen ? "open" : ""}><summary data-act="n3More"><span class="nl-later-ic">${icon("image", 16)}</span><span class="grow"><b>Words and pictures, in full</b><span>The words from step 1 with where each is used, the words for single touchpoints, and the other picture shapes. Optional.</span></span>${icon("chevD", 16)}</summary>
        <div class="n3-more-b">${V1.contentEditor(l, { noPreview: true })}</div></details>`}`;
  }

  /* The plan as two cards side by side. Left, the touchpoints to switch on and off, in groups that fold.
     Right, the timeline: one stop for each day something reaches people, in order along a line, each stop
     naming what goes out that day; the gap between stops says how many days. Other launches nearby sit on the
     same line as faded, dashed stops, so a crowded week shows while planning. */
  const WHY3 = { "Staged rollout": "Because it rolls out", Mobile: "Because it's on mobile", "Paid plans only": "Because it's for paid plans", Regional: "Because it's regional" };
  /* The plan as one card: the shared timeline (List, or With other launches), every touchpoint on its day with
     its switch, where, who and why, and a Preview. Nothing from the two cards is lost: Reset, the counts, too
     late, optional and why-asked tags, other launches on the same days. */
  function n3PlanTl(r, l, all, picks, picked) {
    const teams = new Set(picked.map((k) => k.owner)).size, z = V1.reqSize ? V1.reqSize(r) : { first: 0 };
    const dayKnown = r.picked && !r.nodate, d = dayKnown ? parseISO(r.date) : null;
    const tag = (k) => (k.optional ? "Optional" : k.why ? (WHY3[k.why] || V1.whyAsked(l, k)) : "");
    const rows = all.map((k) => {
      const on = picks.has(k.id), c = V1.cat(k), w = V1.WHERE[c.where], t = tag(k);
      return { id: k.id, name: k.name, out: c.out, date: d ? V1.outDate(l, k) : null, rel: V1.outLabel(l, k), on, late: on && !V1.feasible(k),
        meta: `${icon(w.icon, 12)} ${esc(w.name)} · ${esc(k.owner)}${t ? ` · ${esc(t)}` : ""}${on ? "" : " · Off"}`,
        side: `<button class="tv-eye" data-act="v1PkPv" data-i="${k.id}" aria-label="Preview ${esc(k.name)}">${icon("eye", 14)}<span class="tip" role="tooltip">Preview</span></button><label class="sw n3-sw"><input type="checkbox" role="switch" data-in="v1Pick" data-i="${k.id}" ${on ? "checked" : ""} aria-label="Keep ${esc(k.name)}"><i></i></label>` };
    });
    const mode = d ? S.tlMode.n3 || "list" : "list";
    return `<section class="nl-card tv-card n3-plan">
      <div class="tv-ch"><span class="grow"><b>The plan</b><span><b class="tnum">${picked.length}</b> of ${all.length} touchpoints · ${plural(teams, "team")} · first due ${dayKnown ? fmtDay(addDays(d, -z.first)) : `${z.first} days before`}</span></span>
        ${d ? V1.tlSeg("n3") : ""}${all.some((k) => k.optional && picks.has(k.id)) ? `<button class="btn sm ghost" data-act="n3OptOff">Turn off optional</button>` : ""}<button class="btn sm ghost" data-act="v1PickReset">Reset</button></div>
      <div class="tv-cb">${V1.tlView({ key: "n3", l, d, time: dayKnown ? V1.launchTime(r) : "", rows, mode })}</div>
    </section>`;
  }
  function n3Plan(r, l, all, picks, picked) {
    if (V1.tlNew && V1.tlNew()) return n3PlanTl(r, l, all, picks, picked);
    const teams = new Set(picked.map((k) => k.owner)).size, z = V1.reqSize ? V1.reqSize(r) : { first: 0 };
    const dayKnown = r.picked && !r.nodate, d = dayKnown ? parseISO(r.date) : null;
    r.grp ||= {};
    const outD = (k) => V1.outDate(l, k);
    const tag = (k) => (k.optional ? "Optional" : k.why ? (WHY3[k.why] || V1.whyAsked(l, k)) : "");
    // Left: the list.
    const row = (k) => {
      const on = picks.has(k.id), ok = V1.feasible(k), c = V1.cat(k), w = V1.WHERE[c.where], o = outD(k), t = tag(k);
      return `<li class="n3s-r ${on ? "on" : "off"} ${ok ? "" : "late"}">
        <label class="sw n3-sw"><input type="checkbox" role="switch" data-in="v1Pick" data-i="${k.id}" ${on ? "checked" : ""} aria-label="Keep ${esc(k.name)}"><i></i></label>
        <span class="n3s-n"><b>${esc(k.name)}</b><span>${icon(w.icon, 12)} ${esc(w.name)} · ${esc(k.owner)}${t ? ` · ${esc(t)}` : ""}${ok ? "" : ` · <em>Too late</em>`}</span></span>
        <span class="n3s-d tnum">${o ? fmtDM(o) : ""}</span>
        <button class="n3g-eye" data-act="v1PkPv" data-i="${k.id}" aria-label="Preview ${esc(k.name)}">${icon("eye", 14)}<span class="tip" role="tooltip">Preview</span></button></li>`;
    };
    const groups = V1.planGroups(all, l).map(([, name, ks]) => {
      ks = ks.slice().sort((a, b) => V1.cat(a).out - V1.cat(b).out || a.name.localeCompare(b.name));
      const open = r.grp[name] ?? ks.length <= 4, n = ks.filter((k) => picks.has(k.id)).length;
      return `<div class="n3s-g ${open ? "open" : ""}"><button class="n3-pgh" data-act="n3Grp" data-g="${esc(name)}" aria-expanded="${open}">${icon("chevD", 14)}<b>${esc(name)}</b><span class="tnum">${n} of ${ks.length}</span></button>
        ${open ? `<ul class="n3s-l">${ks.map(row).join("")}</ul>` : ""}</div>`;
    }).join("");
    const list = `<section class="nl-card n3s-list"><div class="n3s-h"><span class="grow"><b>Touchpoints</b><span><b class="tnum">${picked.length}</b> of ${all.length} from the playbook</span></span><button class="btn sm ghost" data-act="v1PickReset">Reset</button></div>${groups}</section>`;
    // Right: the timeline.
    const rel = (t) => { const n = daysFrom(d, t); return n === 0 ? `Launch day · ${V1.launchTime(r)}` : `${Math.abs(n)} day${Math.abs(n) > 1 ? "s" : ""} ${n < 0 ? "before" : "after"}`; };
    let tl;
    if (!d) tl = `<p class="n3s-none">${icon("calendar", 16)} Pick a launch day to see the timeline.</p>`;
    else {
      const by = {};
      picked.forEach((k) => { const o = outD(k); if (o) (by[toISO(o)] ||= []).push(k); });
      const ours = Object.keys(by).sort();
      const lo = parseISO(ours[0] || r.date), hi = parseISO(ours[ours.length - 1] || r.date);
      const others = LAUNCHES.filter((g) => !g.example && g.id !== "__req" && launchDate(g) && daysFrom(addDays(lo, -3), launchDate(g)) >= 0 && daysFrom(launchDate(g), addDays(hi, 3)) >= 0);
      const stops = [...ours.map((iso) => ({ iso, t: parseISO(iso), ks: by[iso] })), ...Object.values(others.reduce((m, g) => { const iso = toISO(launchDate(g)); (m[iso] ||= { iso, t: launchDate(g), ghost: [] }).ghost.push(g); return m; }, {}))];
      // A day with both ours and another launch keeps one stop, the other launch named on it.
      const merged = {}; for (const s0 of stops) { const m = (merged[s0.iso] ||= { iso: s0.iso, t: s0.t, ks: [], ghost: [] }); if (s0.ks) m.ks.push(...s0.ks); if (s0.ghost) m.ghost.push(...s0.ghost); }
      const list2 = Object.values(merged).sort((a, b) => a.t - b.t);
      const pill = (k) => { const w = V1.WHERE[V1.cat(k).where], late = !V1.feasible(k); return `<li class="n3t-p ${late ? "late" : ""}" title="${esc(k.name)} · ${esc(w.name)} · ${esc(k.owner)}${late ? " · too late for this day" : ""}"><span class="n3t-pi">${icon(w.icon, 12)}</span><span class="n3t-pn">${esc(k.name)}</span></li>`; };
      tl = `<div class="n3t-sc" data-scroll="n3t"><ol class="n3t">${list2.map((s0, i) => {
        const gap = i ? daysFrom(list2[i - 1].t, s0.t) : 0, launch = sameDay(s0.t, d), ghostOnly = !s0.ks.length;
        return `${i ? `<li class="n3t-gap" aria-hidden="true"><span>${gap} day${gap > 1 ? "s" : ""}</span></li>` : ""}
          <li class="n3t-s ${launch ? "launch" : ""} ${ghostOnly ? "ghost" : ""}">
            <div class="n3t-node"><span class="n3t-dot"></span></div>
            <div class="n3t-when"><b class="tnum">${fmtDay(s0.t)}</b><span>${ghostOnly ? "Another launch" : rel(s0.t)}</span></div>
            ${s0.ks.length ? `<ul class="n3t-ps">${s0.ks.map(pill).join("")}</ul>` : ""}
            ${s0.ghost.length ? `<div class="n3t-gh">${s0.ghost.map((g) => `<span class="n3t-g" title="${esc(g.name)} launches ${fmtDay(launchDate(g))}"><span>${g.icon}</span>${esc(g.name)}</span>`).join("")}${s0.ks.length ? `<span class="n3t-warn">Also launching that day</span>` : ""}</div>` : ""}
          </li>`;
      }).join("")}</ol></div>`;
    }
    const timeline = `<section class="nl-card n3s-tl">
        <div class="n3s-h"><span class="grow"><b>Timeline</b><span>What reaches people on each day</span></span>
          <span class="n3g-stats"><span><i>Touchpoints</i><b class="tnum">${picked.length}</b></span><span><i>Teams</i><b class="tnum">${teams}</b></span><span><i>First due</i><b class="tnum">${dayKnown ? fmtDay(addDays(d, -z.first)) : `${z.first} days before`}</b></span></span></div>
        ${tl}
        ${d ? `<div class="n3g-key"><span><i class="k-out"></i>A day something reaches people</span><span><i class="k-launchdot"></i>Launch day</span><span><i class="k-ghost"></i>Another launch</span><span><i class="k-late"></i>Too late for this day</span></div>` : ""}
      </section>`;
    return `<div class="n3s">${list}${timeline}</div>`;
  }
  // The timeline opens with launch day in view (a third of the way in), once per day picked; after that it
  // stays where you scroll it.
  AFTER.push((route) => {
    const r = S.req; if (route.name !== "new" || !r || r.f !== 2) return;
    const sc = document.querySelector(".n3t-sc"), fl = sc && sc.querySelector(".n3t-s.launch");
    if (!sc || !fl || r.tlAt === r.date) return;
    r.tlAt = r.date; const a = sc.getBoundingClientRect(), b = fl.getBoundingClientRect(); if (b.right > a.right) sc.scrollLeft = Math.max(0, sc.scrollLeft + b.left - a.left - 120); // only when launch day is out of view
  });
  ACT.n3Grp = (el) => { const r = S.req, g = el.dataset.g; r.grp ||= {}; const ks = V1.planGroups(V1.allItems(draft()), draft()).find(([, n]) => n === g); r.grp[g] = !(r.grp[g] ?? (ks ? ks[2].length <= 4 : true)); };

  /* ── 4 · Preview and create: nothing to fill in; every touchpoint as people will see it ── */
  function previewPage(r, l) {
    const dayKnown = r.picked && !r.nodate;
    const comms = kitFor(l).filter((k) => k.id !== "support-brief" && !V1.isInt(k) && !["translations", "rollout-note", "pricing"].includes(k.id));
    const all = kitFor(l);
    const teams = new Set(all.map((k) => k.owner)).size;
    const cur = comms.find((k) => k.id === S.cpv[l.id]) || comms[0];
    const i = cur ? comms.indexOf(cur) : -1;
    // The list and the preview stand at one height, the list scrolling inside its card, grouped by the day each
    // touchpoint reaches people. What Create does is said in the footer, beside the button.
    if (!cur) { const none = `<p class="nl-empty">Nothing to preview: switch some touchpoints on in the plan.</p>`; return RAIL() ? { centre: none, side: "" } : none; }
    const byDay = []; comms.forEach((k, n) => { const dt = V1.outDate(l, k), key = dt ? toISO(dt) : "none"; let g = byDay.find((x) => x.key === key); if (!g) byDay.push((g = { key, dt, ks: [] })); g.ks.push([k, n]); });
    byDay.sort((a, b) => (a.dt && b.dt ? a.dt - b.dt : a.dt ? -1 : 1));
    // Number and step through them in the order they're shown: by day.
    const order = byDay.flatMap((g) => g.ks.map(([k]) => k)); byDay.forEach((g) => g.ks.forEach((x) => { x[1] = order.indexOf(x[0]); }));
    comms.splice(0, comms.length, ...order);
    const at = order.indexOf(cur), prevK = order[at - 1], nextK = order[at + 1];
    const relD = (t) => { if (!t || !dayKnown) return ""; const n = daysFrom(parseISO(r.date), t); return n === 0 ? "Launch day" : `${Math.abs(n)} day${Math.abs(n) > 1 ? "s" : ""} ${n < 0 ? "before" : "after"}`; };
    const w = V1.WHERE[V1.cat(cur).where];
    const wTab = FIT() && r.pvTab === "words";
    const c = S.copy.__req || {}, pic = (S.pics.__req || {}).wide;
    const wN = WORDS.filter(([k]) => (c[k] || "").trim()).length + (pic ? 1 : 0);
    // Fit: the left card switches between the touchpoints and the words, so the words are written beside the preview they change.
    const tabsL = FIT() ? `<div class="seg n3-pvt" role="tablist" aria-label="Left panel"><button role="tab" data-act="n3PvTab" data-v="tp" aria-selected="${!wTab}" aria-pressed="${!wTab}">Touchpoints <span class="tnum">${comms.length}</span></button><button role="tab" data-act="n3PvTab" data-v="words" aria-selected="${wTab}" aria-pressed="${wTab}">Words <span class="tnum">${wN}/4</span></button></div>` : "";
    const wordsL = `<div class="n3-pvw"><p class="n3-pvwn">Optional. Every touchpoint starts from these; the preview updates as you type.</p>
        ${WORDS.map(([k, label, ph, max]) => `<label class="ev-f"><span class="n3-wl"><span>${label}</span><i class="tnum">${(c[k] || "").length}/${max}</i></span>${k === "desc"
          ? `<span class="nl-namef ev-in ev-ta"><textarea class="nl-namei" rows="3" data-in="v1Copy" data-l="__req" data-k="${k}" maxlength="${max}" placeholder="${esc(ph)}">${esc(c[k] || "")}</textarea></span>`
          : `<span class="nl-namef ev-in"><input class="nl-namei" data-in="v1Copy" data-l="__req" data-k="${k}" maxlength="${max}" value="${esc(c[k] || "")}" placeholder="${esc(ph)}"></span>`}</label>`).join("")}
        <label class="n3-wp sm ${pic ? "has" : ""}">${pic ? `<img src="${pic}" alt="">` : `${icon("upload", 16)}<b>Main picture</b><span>16:9 · the home, emails and the blog</span>`}<input type="file" accept="image/*,video/*" data-in="v1Pic" data-l="__req" data-k="wide" aria-label="Main picture"></label></div>`;
    if (RAIL()) {
      return {
        centre: `<section class="nl-card n3r-words" id="n3a-words"><div class="n3-qh"><h2>What it says</h2><span class="n3-opt-l">Optional</span></div>${wordsL}</section>`,
        side: `<div class="n3-pvs n3r-stage" id="n3a-preview">
          <div class="ce-nav"><span class="n3-pvic lg">${icon(w.icon, 16)}</span><span class="grow"><b>${esc(cur.name)}</b><span>${w.name} · ${esc(V1.outLabel(l, cur))} · ${esc(cur.owner)}</span></span>
            <span class="ce-n tnum">${at + 1} of ${order.length}</span>
            <button class="btn sm icon" data-act="v1Cpv" data-l="${l.id}" data-i="${prevK ? prevK.id : ""}" ${prevK ? "" : "disabled"} aria-label="Previous">${icon("chevL", 16)}<span class="tip" role="tooltip">Previous</span></button>
            <button class="btn sm icon" data-act="v1Cpv" data-l="${l.id}" data-i="${nextK ? nextK.id : ""}" ${nextK ? "" : "disabled"} aria-label="Next">${icon("chevR", 16)}<span class="tip" role="tooltip">Next</span></button></div>
          <div class="n3-stage"><div class="ke-frame ce-frame n3-frame">${KIT.preview(l, cur)}</div></div>
        </div>`,
      };
    }
    return `<div class="n3-pv">
        <nav class="nl-card n3-pvl" aria-label="Touchpoints">${FIT() ? tabsL : `<div class="n3-pvlh"><b>Touchpoints</b><span class="tnum">${comms.length}</span></div>`}
          ${wTab ? wordsL : `<div class="n3-pvll">${byDay.map((g) => `<div class="n3-pvg"><span class="n3-pvgh">${g.dt ? `<b>${fmtDay(g.dt)}</b> · ${relD(g.dt)}` : "No date"}</span>
            ${g.ks.map(([k, n]) => `<button class="n3-pvi ${k === cur ? "on" : ""}" data-act="v1Cpv" data-l="${l.id}" data-i="${k.id}" aria-current="${k === cur}"><span class="n3-pvic">${icon(V1.WHERE[V1.cat(k).where].icon, 14)}</span><span class="grow"><b>${esc(k.name)}</b><span>${esc(V1.WHERE[V1.cat(k).where].name)} · ${esc(k.owner)}</span></span><span class="n3-pvn tnum">${n + 1}</span></button>`).join("")}</div>`).join("")}</div>`}</nav>
        <section class="nl-card n3-pvs">
          <div class="ce-nav"><span class="n3-pvic lg">${icon(w.icon, 16)}</span><span class="grow"><b>${esc(cur.name)}</b><span>${w.name} · ${esc(V1.outLabel(l, cur))}${dayKnown && V1.outDate(l, cur) ? ` · ${relD(V1.outDate(l, cur))}` : ""} · ${esc(cur.owner)}</span></span>
            <span class="ce-n tnum">${at + 1} of ${order.length}</span>
            <button class="btn sm icon" data-act="v1Cpv" data-l="${l.id}" data-i="${prevK ? prevK.id : ""}" ${prevK ? "" : "disabled"} aria-label="Previous">${icon("chevL", 16)}<span class="tip" role="tooltip">Previous</span></button>
            <button class="btn sm icon" data-act="v1Cpv" data-l="${l.id}" data-i="${nextK ? nextK.id : ""}" ${nextK ? "" : "disabled"} aria-label="Next">${icon("chevR", 16)}<span class="tip" role="tooltip">Next</span></button></div>
          <div class="n3-stage"><div class="ke-frame ce-frame n3-frame">${KIT.preview(l, cur)}</div></div>
        </section></div>`;
  }

  /* ── (earlier) Review and create: what creating does, team by team; the words are optional now ── */
  function review(r, l) {
    if (!r.picks) r.picks = [...V1.reqParts.defaultPicks(l)];
    const all = V1.allItems(l), picks = picksOf(r, l);
    const picked = all.filter((k) => picks.has(k.id));
    const dayKnown = r.picked && !r.nodate;
    const late = dayKnown ? picked.filter((k) => !V1.feasible(k)).length : 0;
    const b = dayKnown && V1.nlBudget ? V1.nlBudget(r) : null;
    const teams = [...new Set(all.map((k) => k.owner))].map((tm) => {
      const ks = all.filter((k) => k.owner === tm), on = ks.filter((k) => picks.has(k.id));
      const first = on.map((k) => k.due).filter(Boolean).sort((a, b) => a - b)[0];
      return { tm, ks, on, first };
    }).filter((x) => x.ks.length).sort((a, b) => b.on.length - a.on.length);
    S.n3Team ||= {};
    const teamRow = (x) => {
      const open = !!S.n3Team[x.tm];
      return `<div class="n3-team ${open ? "open" : ""}">
        <button class="n3-th" data-act="n3Team" data-t="${esc(x.tm)}" aria-expanded="${open}"><span class="grow"><b>${esc(x.tm)}</b><span>${x.on.length ? `${plural(x.on.length, "request")}${x.first && dayKnown ? ` · first due ${fmtDay(x.first)}` : ""}` : "Nothing to do"}</span></span>${icon("chevD", 16)}</button>
        <div class="nl-a"><div>${x.ks.sort((a, b) => V1.cat(a).out - V1.cat(b).out).map((k) => { const on = picks.has(k.id), dt = V1.outDate(l, k); return `<div class="n3-it ${on ? "" : "off"}">
          <label class="sw" title="${on ? "In the plan" : "Not in the plan"}"><input type="checkbox" role="switch" data-in="v1Pick" data-i="${k.id}" ${on ? "checked" : ""} aria-label="Keep ${esc(k.name)}"><i></i></label>
          <span class="grow"><b>${esc(k.name)}</b><span>${icon(V1.WHERE[V1.cat(k).where].icon, 12)} ${esc(V1.WHERE[V1.cat(k).where].name)}${k.optional ? " · optional" : ""}${dayKnown && !V1.feasible(k) ? ` · <em>too late for this day</em>` : ""}</span></span>
          <span class="n3-itd tnum">${dt ? fmtDay(dt) : esc(V1.outLabel(l, k))}</span></div>`; }).join("")}</div></div>
      </div>`;
    };
    const nTeams = teams.filter((x) => x.on.length).length;
    return `${late ? V1.nlBanner({ tone: "bad", ic: "clock", title: `${plural(late, "thing")} can't be ready by ${fmtDay(parseISO(r.date))}`, text: "Teams wouldn't have their usual time. Pick a later day, or switch them off below.", action: `<button class="btn sm" data-act="n3Go" data-s="2">Change the day</button>` }) : ""}
      ${b && b.over ? V1.nlBanner({ tone: "warn", ic: "inbox", title: `${b.total} messages per person that week, over the limit of 3`, text: "The extras will wait for free days or go into the weekly summary. Another day or a smaller audience avoids it." }) : ""}
      <section class="nl-card n3-what">
        <div class="n3-qh"><h2>What happens when you create it</h2></div>
        <ol class="n3-steps3">
          <li><span class="nl-n">1</span><span>It goes on the calendar${dayKnown ? ` for <b>${fmtLong(parseISO(r.date))}</b>` : " with no date yet"}.</span></li>
          <li><span class="nl-n">2</span><span><b>${plural(nTeams, "team")}</b> get <b>${plural(picked.length, "touchpoint")}</b> in My items, each due when it has to be ready.</span></li>
          <li><span class="nl-n">3</span><span>You can change any of it later, from the launch's page.</span></li>
        </ol>
        <div class="n3-teams">${teams.map(teamRow).join("")}</div>
        <div class="n3-links"><button class="n3-link" data-act="v1PickReset">Use the playbook's plan</button></div>
      </section>
      <details class="nl-later n3-words" ${r.wordsOpen ? "open" : ""}><summary data-act="n3Words"><span class="nl-later-ic">${icon("wand", 16)}</span><span class="grow"><b>Write the words now</b><span>Optional. Every touchpoint starts from them; you can also write them after creating.</span></span><span class="nl-later-t">${r.wordsOpen ? "Hide" : "Open"} ${icon("chevD", 14)}</span></summary>
        ${r.wordsOpen ? `<div class="n3-wordsin">${V1.contentEditor(l, { later: true })}</div>` : ""}</details>`;
  }
  ACT.n3PvTab = (el) => { S.req.pvTab = el.dataset.v; };
  ACT.n3Team = (el) => { S.n3Team[el.dataset.t] = !S.n3Team[el.dataset.t]; };
  ACT.n3Words = (el, e) => { e && e.preventDefault(); S.req.wordsOpen = !S.req.wordsOpen; };

  /* ── Moving between steps: each step's one decision unlocks Continue ── */
  const ready = (r, f) => (f === 0 ? !!r.name.trim() && !!chosenSize(r) && whoDone(r) : f === 1 ? r.nodate || r.picked : true);
  const NEED = { 0: "Name it and choose its size to continue", 1: "Pick a day, or tick No date yet, to continue" };
  ACT.n3Next = () => {
    const r = S.req;
    if (!ready(r, r.f)) { toast(r.f === 0 ? `Still to choose: ${[!r.name.trim() && "a name", !chosenSize(r) && "a size", ...whoMissing(r)].filter(Boolean).join(", ")}` : NEED[r.f]); return; }
    if (r.f === 1 && r.picked && !r.nodate && V1.onDay(parseISO(r.date), "__req").length && !r.sameDay) { toast("Keep the day, or pick one of the free days"); return; }
    r.f = Math.min(3, r.f + 1); r.whoSeen = true;
    document.querySelector(".main")?.scrollTo(0, 0);
  };
  ACT.n3Back = () => { S.req.f = Math.max(0, S.req.f - 1); document.querySelector(".main")?.scrollTo(0, 0); };
  ACT.n3Go = (el) => { const s = Number(el.dataset.s); if (s > Math.max(S.req.f, S.req.f3max || 0) + 0 && !ready(S.req, S.req.f)) { toast(NEED[S.req.f] || ""); return; } S.req.f = s; document.querySelector(".main")?.scrollTo(0, 0); };

  const INTRO = {
    basics: ["What are you launching?", "Its name and what it says, its size and who gets it. The size decides what people will see and when work starts."],
    day: ["When does it launch?", "Pick the day people get it. Everything counts back from here."],
    plan: ["Plan it", "What people will see and when, from the playbook. Switch off what this launch doesn't need."],
    preview: ["Preview and create", "Every touchpoint as people will see it. Nothing to fill in here; go back to change anything."],
  };

  const INTRO_FIT = {
    basics: ["What are you launching?", "Its name, its size and who gets it. The words come at the end, beside the preview."],
    preview: ["Preview and create", "Every touchpoint as people will see it. Add the words in the Words tab, now or later."],
  };

  /* ── Steps on the left (⌘K › New launch › Layout). Each step is one screen: see it, choose, move on.
     Left, the four steps: what's done says what you chose, what's ahead says what it will ask. Middle, three to
     five questions, asked the same way (a question, a hint, the control), sized to fit the window. Right, one
     card: the launch on top, then the preview and the suggestions for the open step, never a long list.
       1 What you're launching  name · one line · size · more words   → when the size fits, and the plan's shape
       2 Who gets it            audience · plans · platforms · regions → how many get it, and what it adds
       3 Launch day             day · time                             → the day check, and the dates by stage
       4 Plan and create        the touchpoints, by stage, as chips    → each touchpoint as people will see it
     The rules (what's ready, what's late, what Create does) are the other layouts'. ── */
  const RAIL_STEPS = [["what", "The launch"], ["who", "Who"], ["day", "When"], ["plan", "Channels"]];
  const RAIL_ASKS = ["Name, size and the goal", "Rollout, plans, platforms, regions", "Internal day, everyone's day, the flag", "Where people hear about it, then create"];
  /* 18 Dec: the decisions every in-app launch made (Video Agent intro, the Connectors slide, the Wingman intro): what
     people should do, who sees it and how far the flag goes, where in the app it shows and how often, and how it's
     measured. Kept on the launch as r.spec. The playground's examples are made up. */
  const GOALS = ["Use it for the first time", "Create one", "Connect an account", "Upgrade or buy"];
  const INT_DAYS = [[0, "Same day"], [3, "3 days before"], [7, "7 days before"], [14, "14 days before"]];
  // The channels, in the order people meet them. Internal is the team's work, wherever it happens.
  const CHANNELS = [["int", "Internal", "users"], ["home", "In the product", "home"], ["inbox", "Email", "inbox"], ["phone", "Push and SMS", "phone"], ["web", "Web page", "web"], ["social", "Social", "globe"]];
  const chOf = (k) => (V1.isInt(k) ? "int" : V1.cat(k).where === "support" ? "int" : V1.cat(k).where);
  const intDay = (r) => (r.picked && !r.nodate ? addDays(parseISO(r.date), -specOf(r).intDays) : null);
  const OFTEN = [["once", "Once"], ["three", "Up to 3 times"], ["act", "Until they act"]];
  const TESTS = [["none", "No test"], ["hold", "Hold back 10%"], ["half", "50/50"]];
  const OUT = [["staff", "Emergent people"], ["users", "People already using it"]];
  const WIN = [["24h", "24 hours"], ["7d", "7 days"], ["30d", "30 days"]];
  const lbl = (list, k) => (list.find((x) => x[0] === k) || [, ""])[1];
  const specOf = (r) => {
    const sp = (r.spec ||= {}), sz = chosenSize(r);
    // The internal day follows the size until someone picks it: a big launch gives the team a week, a feature three days.
    if (sp.intDays == null || sp.intAuto !== false) sp.intDays = sz === "big" ? 7 : sz === "improvement" ? 0 : 3;
    sp.often ||= "once"; sp.test ||= "none"; sp.win ||= "24h"; sp.out ||= ["staff", "users"]; sp.goal ??= ""; sp.flag ??= "";
    return sp;
  };
  const slugOf = (r) => (r.name || "launch").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 32) || "launch";
  const sChip = (on, kind, k, v, label) => `<button class="n3-chip ${on ? "on" : ""}" role="${kind === "radio" ? "radio" : "checkbox"}" aria-checked="${on}" data-act="n3Spec" data-k="${k}" data-v="${esc(v)}" ${kind === "box" ? 'data-multi="1"' : ""}>${kind === "radio" ? radio(on) : box(on)}<span>${esc(label)}</span></button>`;
  ACT.n3Spec = (el) => {
    const sp = specOf(S.req), k = el.dataset.k, v = el.dataset.v;
    if (k === "intDays") { sp.intAuto = false; sp.intDays = Number(v); return; }
    if (el.dataset.multi) { const a = new Set(sp[k] || []); a.has(v) ? a.delete(v) : a.add(v); sp[k] = [...a]; }
    else sp[k] = v;
  };
  IN.n3SpecIn = (el) => { specOf(S.req)[el.dataset.k] = el.value; return true; };
  const RAIL_INTRO = {
    what: ["What are you launching?", ""],
    who: ["Who gets it?", ""],
    day: ["When does it launch?", "The team gets it first, then everyone."],
    plan: ["Where do people hear about it?", "Each channel's touchpoints come from the playbook for this size. Switch off what this launch doesn't need."],
  };
  const lineOf = () => ((S.copy.__req || {}).line || "").trim();
  const wordsN = () => { const c = S.copy.__req || {}; return WORDS.filter(([k]) => (c[k] || "").trim()).length + ((S.pics.__req || {}).wide ? 1 : 0); };
  const railReady = (r, i) => (i === 0 ? !!r.name.trim() && !!chosenSize(r) : i === 1 ? whoDone(r) : i === 2 ? !!(r.nodate || r.picked) : true);
  const railMissing = (r, i) => (i === 0 ? [!r.name.trim() && "a name", !chosenSize(r) && "a size"].filter(Boolean) : i === 1 ? whoMissing(r) : i === 2 && !(r.nodate || r.picked) ? ["a day"] : []);
  const railGo = (s) => { const r = S.req; if (r.sumOpen) delete r.sumOpen[s]; r.rs = s; r.rsMax = Math.max(r.rsMax || 0, s); if (s > 0) r.whoSeen = true; r.f = [0, 0, 1, 3][s]; r.f3max = Math.max(r.f3max || 0, r.f); document.querySelector(".main")?.scrollTo(0, 0); };
  ACT.n3RNext = () => {
    const r = S.req, i = r.rs || 0;
    if (!railReady(r, i)) { toast(`Still to choose: ${railMissing(r, i).join(", ")}`); return; }
    if (i === 2 && r.picked && !r.nodate && V1.onDay(parseISO(r.date), "__req").length && !r.sameDay) { toast("Keep the day, or pick one of the free days"); return; }
    railGo(Math.min(3, i + 1));
  };
  ACT.n3RBack = () => railGo(Math.max(0, (S.req.rs || 0) - 1));
  ACT.n3RGo = (el) => { const r = S.req, s = Number(el.dataset.s), i = r.rs || 0; if (s > (r.rsMax || 0) && !(s === i + 1 && railReady(r, i))) { toast(`Still to choose: ${railMissing(r, i).join(", ")}`); return; } railGo(s); };

  /* The left column: done steps say what you chose; the open one lists its parts; the ones ahead say what they ask. */
  function railParts(r) {
    const a = ans(r);
    return [
      [["n3a-name", "Name", !!r.name.trim()], ["n3a-line", "Description", !!lineOf()], ["n3a-size", "Size", !!chosenSize(r)], ["n3a-goal", "Goal", !!specOf(r).goal.trim()]],
      [["n3a-aud", "Audience", !!a.aud], ["n3a-plans", "Plans", !!a.plans], ["n3a-plat", "Platforms", !!a.plat], ["n3a-region", "Regions", !!a.region]],
      [["n3a-day", "Day", !!(r.nodate || r.picked)], ["n3a-time", "Time", !!(r.picked && !r.nodate)], ["n3a-int", "Internal day", true, true], ["n3a-flag", "Flag", !!specOf(r).flag.trim(), true]],
      [["n3a-plan", "Channels", false]],
    ];
  }
  function railChose(r, i) {
    const sz = chosenSize(r);
    if (i === 0) return [r.name.trim(), sz && SIZE[sz] ? SIZE[sz].name : ""].filter(Boolean).join(" · ");
    if (i === 1) return whoDone(r) ? whoLine(r.t) : "";
    if (i === 2) return r.nodate ? "No date yet" : r.picked ? `Internal ${fmtDM(intDay(r))} · Everyone ${fmtDM(parseISO(r.date))}` : "";
    return "";
  }
  function railNav(r) {
    const parts = railParts(r), at = r.rs || 0, max = r.rsMax || 0;
    const done = (i) => i !== at && (i < at || (i <= max && railReady(r, i)));
    return `<nav class="n3r-rail" aria-label="Steps"><ol>${RAIL_STEPS.map(([, name], i) => {
      const st = i === at ? "on" : done(i) ? "done" : "todo", off = i > max && !(i === at + 1 && railReady(r, at));
      const curN = i === at ? parts[i].findIndex((p) => !p[2] && !p[3]) : -1; // the first required part still open; none once they're answered
      const below = i === at ? `<ol class="n3r-sub">${parts[i].map(([a, label, ok, opt], n) => { const s2 = n === curN ? "on" : ok ? "done" : "todo";
        return `<li class="${s2}"><button data-act="n3Rail" data-s="${i}" data-a="${a}" aria-current="${n === curN ? "true" : "false"}"><span class="n3r-d" aria-hidden="true">${s2 === "done" ? icon("check", 10) : ""}</span><span>${esc(label)}</span>${opt && !ok ? `<i>Optional</i>` : ""}</button></li>`; }).join("")}</ol>`
        : `<span class="n3r-cap">${esc(st === "done" ? railChose(r, i) || RAIL_ASKS[i] : RAIL_ASKS[i])}</span>`;
      return `<li class="n3r-s ${st}"><button data-act="n3RGo" data-s="${i}" ${off ? "disabled" : ""} aria-current="${i === at ? "step" : "false"}" aria-label="${esc(name)}${st === "done" ? ", done" : ""}"><span class="n3r-c" aria-hidden="true">${st === "done" ? icon("check", 12) : ""}</span><span class="n3r-l">${esc(name)}</span></button>${below}</li>`;
    }).join("")}</ol></nav>`;
  }

  /* The middle: one sheet per step, every question asked the same way */
  const q = (id, label, hint, control, { opt = false, count = "", row = false } = {}) => `<div class="n3q ${row ? "row" : ""}" id="${id}"><div class="n3q-l"><span class="n3q-t"><b>${label}</b>${opt ? `<span class="n3-opt-l">Optional</span>` : ""}${count ? `<i class="tnum">${count}</i>` : ""}</span>${hint ? `<span class="n3q-h">${hint}</span>` : ""}</div><div class="n3q-c">${control}</div></div>`;
  const sheet = (qs) => `<section class="nl-card n3q-sheet">${qs}</section>`;
  function railWhat(r) {
    const sz = chosenSize(r), c = S.copy.__req || {}, line = c.line || "", pic = (S.pics.__req || {}).wide;
    const name = `<div class="n3-namer"><div class="nl-namef n3-namef"><input id="n3-name" class="nl-namei" data-in="v1ReqName" maxlength="48" value="${esc(r.name)}" placeholder="e.g. Team workspaces" aria-label="Launch name"></div>
      <div class="rq-emo"><button class="nl-emo n3-emo" data-act="v1EmoOpen" aria-label="Change the icon" aria-expanded="${!!r.emo}">${esc(r.icon)}<span class="n3-emo-b" aria-hidden="true">${icon("chevD", 10)}</span><span class="tip" role="tooltip">Change the icon</span></button>${r.emo ? V1.req.emojiPicker(r) : ""}</div></div>`;
    const lineIn = `<span class="nl-namef ev-in ev-ta"><textarea class="nl-namei" rows="2" data-in="v1Copy" data-l="__req" data-k="line" maxlength="280" placeholder="What it is and who it's for, so every team has the context" aria-label="Description">${esc(line)}</textarea></span>`;
    // Sizes: three side by side, each with what it gets, so they compare at a glance. When one fits is on the right.
    const opt = (k) => { const z = V1.req.sizeOf(k), on = sz === k;
      return `<button class="n3z ${on ? "on" : ""}" role="radio" aria-checked="${on}" data-act="v1ReqLevel" data-lv="${k}"><span class="n3z-t">${radio(on)}<b>${SIZE[k].name}</b></span><span class="n3z-l">${SIZE[k].line}</span></button>`; };
    const size = `<div class="n3z-row" role="radiogroup" aria-label="Size">${["big", "feature", "improvement"].map(opt).join("")}</div>
      <div class="n3-links"><a class="n3-link" href="#/playbook" target="_blank" rel="noopener">What each size gets, in the playbook</a></div>`;
    return sheet(q("n3a-name", "Name", "", name, { row: true })
      + q("n3a-line", "Description", "", lineIn, { count: line.length ? `${line.length}/280` : "", row: true })
      + q("n3a-size", "Size", "", size)
      ) + (S.n3Design === "shown" ? V1.n3Design(c) : ""); // Design waits for later unless ⌘K shows it
  }
  function railGoal(r) {
    const sp = specOf(r);
    const inp = `<span class="nl-namef ev-in"><input class="nl-namei" data-in="n3SpecIn" data-k="goal" maxlength="60" value="${esc(sp.goal)}" placeholder="e.g. Start a video job" aria-label="Goal"></span>`;
    const sug = `<div class="n3-chips n3g-sug">${GOALS.map((g) => `<button class="n3-chip ${sp.goal === g ? "on" : ""}" data-act="n3Spec" data-k="goal" data-v="${esc(g)}"><span>${esc(g)}</span></button>`).join("")}</div>`;
    const win = `<div class="n3g-win"><span class="n3ms-k">Counted within</span><div class="n3-chips" role="group" aria-label="Counted within">${WIN.map(([v, n]) => sChip(sp.win === v, "radio", "win", v, n)).join("")}</div></div>`;
    return q("n3a-goal", "Goal", "The one thing people should do. Results counts it as the launch working.", inp + sug + win + `<p class="n3ms-n">Tracked as <code>${slugOf(r)}_shown</code>, <code>_clicked</code> and <code>_closed</code>.</p>`);
  }
  ICONS.file ||= '<path d="M14 3.5H7.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8z"/><path d="M14 3.5V8h4.5"/>';
  /* Design: the words and pictures every touchpoint starts from. Its own card, apart from the questions, and
     optional: a launch can be created without it and the teams write from the description. */
  V1.n3Design = (c) => {
    const pics = S.pics.__req || {};
    const field = (k, label, ph, max, area) => `<label class="n3d-f"><span class="n3d-fl">${label}${max ? `<i class="tnum">${(c[k] || "").length}/${max}</i>` : ""}</span><span class="nl-namef ev-in ${area ? "ev-ta" : ""}">${area ? `<textarea class="nl-namei" rows="3" data-in="v1Copy" data-l="__req" data-k="${k}" maxlength="${max}" placeholder="${esc(ph)}" aria-label="${esc(label)}">${esc(c[k] || "")}</textarea>` : `<input class="nl-namei" data-in="${k === "head" ? "n3Head" : "v1Copy"}" data-l="__req" data-k="${k}" maxlength="${max}" value="${esc(c[k] || "")}" placeholder="${esc(ph)}" aria-label="${esc(label)}">`}</span></label>`;
    const pic = (k, ratio, say) => `<label class="n3d-pic r${ratio.replace(":", "x")} ${pics[k] ? "has" : ""}">${pics[k] ? `<img src="${pics[k]}" alt="">` : `<span class="n3d-pe">${icon("upload", 16)}<b>${ratio}</b><span>${say}</span></span>`}<input type="file" accept="image/*,video/*" data-in="v1Pic" data-l="__req" data-k="${k}" aria-label="${ratio} image"></label>`;
    return `<section class="nl-card n3d" id="n3a-design"><header class="n3d-h"><span class="grow"><span class="n3d-t"><h2>Design</h2><span class="n3-opt-l">Optional</span></span><span class="faint">The copy and images every touchpoint starts from. Add them now or later.</span></span></header>
      <div class="n3d-b"><div class="n3d-fs">${field("head", "Heading", "e.g. Build apps together", 60)}${field("desc", "Description", "Two or three sentences: what it does and why it matters", 300, true)}${field("button", "CTA copy", "e.g. Try it", 20)}</div>
        <div class="n3d-ps"><span class="n3d-fl">Images</span><div class="n3d-pr">${pic("wide", "16:9", "Cards, emails, banners")}${pic("square", "1:1", "Social posts")}</div></div></div></section>`;
  };
  // The heading is the touchpoints' title; left empty, they use the launch's name.
  IN.n3Head = (el) => { const c = (S.copy.__req ||= {}); c.head = el.value; if (el.value.trim()) c.name = el.value.trim(); else delete c.name; return true; };
  IN.n3Prd = (el) => { const f = el.files && el.files[0]; if (!f) return; (S.copy.__req ||= {}).prd = f.name; toast(`${f.name} added`); return true; };
  ACT.n3PrdOff = () => { delete (S.copy.__req || {}).prd; };
  function railWho(r) {
    const t = r.t, a = ans(r);
    const chip = (on, kind, act, f, v, label) => `<button class="n3-chip ${on ? "on" : ""}" role="${kind === "radio" ? "radio" : "checkbox"}" aria-checked="${on}" data-act="${act}" data-f="${f}" data-v="${v}">${kind === "radio" ? radio(on) : box(on)}<span>${esc(label)}</span></button>`;
    const audOn = (v) => a.aud && (v === "all" ? t.aud === "all" : t.aud === "rollout" && t.rollout === v);
    const everywhere = a.region && t.regions.includes("Global");
    const chips = (label, html) => `<div class="n3-chips" role="group" aria-label="${label}">${html}</div>`;
    const sp = specOf(r);
    const more = q("n3a-out", "Leave out", "", chips("Leave out", OUT.map(([v, n]) => sChip(sp.out.includes(v), "box", "out", v, n)).join("")), { row: true });
    return sheet(q("n3a-aud", "Rollout", "", chips("Audience", [["all", "Everyone"], ...V1.ROLLOUTS.map((x) => [x, `${ROLLS[x]}%`])].map(([v, n]) => chip(audOn(v), "radio", "n3Aud", "aud", v, n)).join("")), { row: true })
      + q("n3a-plans", "Plans", "", chips("Plans", Object.entries(V1.PLANS).map(([p, n]) => chip(a.plans && t.plans.includes(p), "box", "n3Pick", "plans", p, n)).join("")), { row: true })
      + q("n3a-plat", "Platforms", "", chips("Platforms", chip(a.plat && t.plat.includes("web"), "box", "n3Pick", "plat", "web", "Web") + chip(a.plat && t.plat.includes("mobile"), "box", "n3Pick", "plat", "mobile", "Mobile app")), { row: true })
      + q("n3a-region", "Regions", "", chips("Regions", chip(everywhere, "radio", "n3Reg", "region", "all", "Everywhere") + V1.REGIONS.filter((g) => g !== "Global").map((g) => chip(a.region && t.regions.includes(g), "box", "n3Pick", "regions", g, g)).join("")), { row: true }) + more);
  }
  function railDay(r, l) {
    const dayKnown = r.picked && !r.nodate;
    return sheet(q("n3a-day", "Day", "", day(r, l))
      + q("n3a-time", "Time", "", dayKnown ? V1.timeRow(r) : `<p class="n3q-wait">${r.nodate ? "Set with the day, once you pick one." : "Pick a day first."}</p>`, { row: true })
      + railWhen(r));
  }
  function railWhen(r) {
    const sp = specOf(r), chips = (label, html) => `<div class="n3-chips" role="group" aria-label="${label}">${html}</div>`, d = r.picked && !r.nodate ? parseISO(r.date) : null;
    return q("n3a-int", "The team gets it", "Internal touchpoints are due by this day; everything people see counts from launch day.", chips("The team gets it", INT_DAYS.map(([v, n]) => sChip(sp.intDays === v, "radio", "intDays", v, d ? `${n} · ${fmtDM(addDays(d, -v))}` : n)).join("")))
      + q("n3a-flag", "Flag", "Turned on for the team first, then for everyone", `<span class="nl-namef ev-in"><input class="nl-namei n3-mono" data-in="n3SpecIn" data-k="flag" maxlength="48" value="${esc(sp.flag)}" placeholder="e.g. workspaces_launch" aria-label="Flag"></span>`, { opt: true, row: true })
      + q("n3a-test", "Test", "", chips("Test", TESTS.map(([v, n]) => sChip(sp.test === v, "radio", "test", v, n)).join("")), { row: true });
  }
  // Step 4: every touchpoint as a chip, by stage. The box keeps it or leaves it out; the name shows it on the right.
  const PV_SKIP = ["support-brief", "translations", "rollout-note", "pricing"]; const noPv = (k) => PV_SKIP.includes(k.id) || V1.isInt(k);
  function railPick(r, l) {
    if (!r.picks) r.picks = [...V1.reqParts.defaultPicks(l)];
    const all = V1.allItems(l), picks = picksOf(r, l), picked = all.filter((k) => picks.has(k.id));
    const d = r.picked && !r.nodate ? parseISO(r.date) : null, z = V1.reqSize ? V1.reqSize(r) : { first: 0 };
    const comms = kitFor(l).filter((k) => !noPv(k)), sel = (comms.find((k) => k.id === S.cpv[l.id]) || comms[0] || {}).id;
    const teams = new Set(picked.map((k) => k.owner)).size;
    const chip = (k) => { const on = picks.has(k.id), late = on && d && !V1.feasible(k), w = V1.WHERE[V1.cat(k).where], canPv = on && !noPv(k);
      return `<span class="n3k ${on ? "on" : ""} ${late ? "late" : ""} ${canPv && k.id === sel ? "sel" : ""}"><label class="n3k-x"><input type="checkbox" data-in="v1Pick" data-i="${k.id}" ${on ? "checked" : ""} aria-label="Keep ${esc(k.name)}">${box(on)}</label><button class="n3k-n" data-act="v1PkPv" data-i="${k.id}" aria-label="See ${esc(k.name)}">${icon(w.icon, 12)}<span>${esc(k.name)}</span>${late ? `<i>Too late</i>` : k.optional ? `<i>Optional</i>` : ""}</button></span>`; };
    const groups = V1.planGroups(all, l).map(([, name, ks], gi) => {
      const ds = ks.map((k) => V1.outDate(l, k)).filter(Boolean).sort((x, y) => x - y);
      const when = ds.length ? (sameDay(ds[0], ds[ds.length - 1]) ? fmtDay(ds[0]) : `${fmtDay(ds[0])} – ${fmtDay(ds[ds.length - 1])}`) : V1.outLabel(l, ks[0]);
      return q(gi ? `n3a-plan-${gi}` : "n3a-plan", `${esc(name)}<span class="n3q-d">${esc(when)}</span>`, "", `<div class="n3k-cs">${ks.map(chip).join("")}</div>`, { count: `${ks.filter((k) => picks.has(k.id)).length} of ${ks.length}` });
    }).join("");
    // The same timeline of cards as a launch's Plan: each touchpoint on its day, with a switch to keep it and a
    // Preview (a pop-up). Switched off, a card goes dashed; too late for the day, it says so.
    const rows = all.map((k) => { const on = picks.has(k.id), cc = V1.cat(k), w = V1.WHERE[cc.where];
      return { id: k.id, name: k.name, out: cc.out, date: d ? V1.outDate(l, k) : null, rel: V1.outLabel(l, k), on, late: on && d && !V1.feasible(k),
        meta: `<span class="tvm">${V1.trackTag(V1.trackOf(k))}<span>${V1.isInt(k) ? "" : `${esc(w.name)} · `}${esc(k.owner)}${k.optional ? " · Optional" : ""}</span></span>`,
        side: `${noPv(k) ? "" : `<button class="btn sm ghost" data-act="v1PkPv" data-i="${k.id}">Preview</button>`}<label class="sw n3-sw"><input type="checkbox" role="switch" data-in="v1Pick" data-i="${k.id}" ${on ? "checked" : ""} aria-label="Keep ${esc(k.name)}"><i></i></label>` }; });
    return `<section class="nl-card n3q-sheet"><div class="n3k-top"><span class="grow"><b class="tnum">${picked.length}</b> of ${all.length} touchpoints · ${plural(teams, "team")} · first due ${d ? fmtDay(addDays(d, -z.first)) : `${z.first} days before`}</span>${all.some((k) => k.optional && picks.has(k.id)) ? `<button class="btn sm ghost" data-act="n3OptOff">Untick optional</button>` : ""}<button class="btn sm ghost" data-act="v1PickReset">Reset</button></div></section>
      <div class="n3r-tl" id="n3a-plan">${V1.tlView({ key: "n3r", l, d, time: d ? V1.launchTime(r) : "", rows, mode: "list" })}</div>`;
  }

  /* The right column: one card. The launch on top; under it, the preview and suggestions for the open step. */
  const WHY_SHORT = { "Staged rollout": "for the rollout", Mobile: "for mobile", "Paid plans only": "for paid plans", Regional: "for the regions" };
  function railShape(r, l) {
    const all = V1.allItems(l), picks = picksOf(r, l), picked = all.filter((k) => picks.has(k.id));
    const teams = new Set(picked.map((k) => k.owner)).size, z = V1.reqSize ? V1.reqSize(r) : { first: 0 };
    const d = r.picked && !r.nodate ? parseISO(r.date) : null;
    const byPlace = {}; picked.forEach((k) => { const w = V1.WHERE[V1.cat(k).where]; (byPlace[w.name] ||= { n: 0, icon: w.icon }).n++; });
    // Three numbers as tiles: what people will see, how many teams make it, when work starts.
    return { picked, stats: `<div class="n3c-tiles"><span><b class="tnum">${picked.length}</b><i>touchpoints</i></span><span><b class="tnum">${teams}</b><i>teams</i></span><span><b class="tnum">${d ? fmtDM(addDays(d, -z.first)) : `${z.first}d`}</b><i>${d ? "work starts" : "lead time"}</i></span></div>`,
      places: `<div class="n3c-pl">${Object.entries(byPlace).sort((x, y) => y[1].n - x[1].n).map(([n, v]) => `<span class="n3c-pc">${icon(v.icon, 12)}${esc(n)}<b class="tnum">${v.n}</b></span>`).join("")}</div>`,
      stages: (dated) => `<ol class="n3c-ph">${V1.planGroups(picked, l).map(([, name, ks]) => { const ds = ks.map((k) => V1.outDate(l, k)).filter(Boolean).sort((x, y) => x - y), late = d ? ks.filter((k) => !V1.feasible(k)) : [];
        return `<li><span class="n3c-pn"><b>${esc(name)}</b><span class="tnum">${ks.length}</span></span>${dated ? `<span class="n3c-pd tnum">${ds.length ? (sameDay(ds[0], ds[ds.length - 1]) ? fmtDay(ds[0]) : `${fmtDay(ds[0])} – ${fmtDay(ds[ds.length - 1])}`) : ""}</span>` : ""}${late.length ? `<span class="n3c-late">${icon("clock", 12)} ${esc(late.map((k) => k.name).join(", "))}: too late</span>` : ""}</li>`; }).join("")}</ol>` };
  }
  function railCard(key, r, l, pv) {
    const sz = chosenSize(r), dayKnown = r.picked && !r.nodate, a = ans(r), line = lineOf(), at = r.rs || 0;
    /* 27 Nov: the card keeps one shape from the first step to the last, so nothing above what you're answering moves.
       The launch, then the same two facts (one line each, with words for what's still to choose, not a step number),
       then the three counts, and only then what the open step adds, at the foot, where growing never pushes. */
    const fact = (label, value, step, placeholder) => `<div class="n3c-f ${step === at ? "now" : ""}"><span class="n3c-fk">${label}</span>${value ? `<span class="n3c-fv" title="${esc(String(value).replace(/<[^>]+>/g, ""))}">${value}</span>` : `<span class="n3c-fv none">${placeholder}</span>`}${value && step !== at ? `<button class="n3c-ch" data-act="n3RGo" data-s="${step}" aria-label="Change ${label.toLowerCase()}">Change</button>` : `<span class="n3c-ch-sp" aria-hidden="true"></span>`}</div>`;
    const head = `<header class="n3c-h"><span class="n3c-ic">${esc(r.icon)}</span><span class="grow"><span class="n3c-nm"><b class="${r.name.trim() ? "" : "none"}">${r.name.trim() ? esc(r.name) : "Untitled launch"}</b>${sz && SIZE[sz] ? `<span class="n3c-sz">${SIZE[sz].name}</span>` : ""}</span><span class="n3c-line ${line ? "" : "none"}">${line ? esc(line) : "Description"}</span></span></header>`;
    const facts = `<div class="n3c-fs">${fact("Who", whoDone(r) ? esc(whoLine(r.t)) : "", 1, "Not chosen yet")}${fact("Day", dayKnown ? `${fmtDay(parseISO(r.date))}, ${esc(V1.launchTime(r))}` : r.nodate ? "No date yet" : "", 2, "Not picked yet")}</div>`;
    // The counts, in the same place on every step: dashes until there's a size to count from.
    const tiles = sz ? railShape(r, l).stats : `<div class="n3c-tiles n3c-tiles-none">${["touchpoints", "teams", "lead time"].map((x) => `<span><b class="tnum">–</b><i>${x}</i></span>`).join("")}</div>`;
    let title = "", body = "";
    if (key === "what") {
      title = "Where people see it";
      body = sz ? railShape(r, l).places : `<p class="n3c-empty">Pick a size to see what it gets.</p>`;
    }
    if (key === "who") {
      const pc = a.aud ? (r.t.aud === "rollout" ? ROLLS[r.t.rollout] : 100) : null, sh = railShape(r, l), added = sh.picked.filter((k) => k.why);
      title = "Who hears about it";
      body = `<div class="n3c-reach ${pc == null ? "none" : ""}"><span class="n3c-rl"><b class="tnum">${pc == null ? "–" : `${pc}%`}</b><span>${pc == null ? "Pick an audience to see the reach" : pc === 100 ? "of people get it on launch day" : "get it first, the rest later"}</span></span><span class="n3c-bar" aria-hidden="true"><i style="width:${pc || 0}%"></i></span></div>`
        + (added.length ? `<div class="n3c-g n3c-added"><span class="n3c-gh"><b>Added for who gets it</b><span class="tnum">${added.length}</span></span><ul>${added.map((k) => `<li class="new"><span class="n3c-gi">${icon(V1.WHERE[V1.cat(k).where].icon, 12)}</span><span class="grow">${esc(k.name)}</span><i>${esc(WHY_SHORT[k.why] || "added")}</i></li>`).join("")}</ul></div>` : "");
    }
    if (key === "day") {
      /* 27 Nov: the day check says one thing and offers one thing. Its verdict in a line, and only when the day has a
         problem, a better day to try (or, with another launch that day, keep it or move). The full reasons, the other
         good days and the dates each phase reaches people are left out: the plan step shows the dates. */
      title = "The day check";
      if (r.nodate) body = `<p class="n3c-empty">No date yet. The plan gets its dates when you pick one.</p>`;
      else if (!dayKnown) body = `<p class="n3c-empty">Pick a day on the calendar.</p>`;
      else {
        const full = V1.dayVerdict ? V1.dayVerdict(r, l, V1.reqParts.dayArgs(r, l)) : "";
        const tone = (/class="dv-v (ok|warn|bad)"/.exec(full) || [, "ok"])[1];
        const head = ((/<div class="dv-v [^"]*">[\s\S]*?<b>([\s\S]*?)<\/b>/.exec(full) || [, "A good day to launch"])[1]);
        const best = (/data-act="v1PickDay" data-iso="([^"]+)">Use it/.exec(full) || [])[1];
        // With another launch that day: two choices, keep it or move to the best free day, each a few words.
        const optBtns = ((/<div class="dv-opts">[\s\S]*?<\/div>/.exec(full) || [""])[0].match(/<button class="dv-opt[\s\S]*?<\/button>/g) || []).slice(0, 2).map((x) => x.replace(/<span>[^<]*<\/span>(?=<\/span><\/button>)/, ""));
        const opts = optBtns.length ? `<div class="dv-opts n3c-opts">${optBtns.join("")}</div>` : "";
        const h = head.replace(/<[^>]+>/g, "");
        const say = /no launches/i.test(h) ? "Nothing launches on these days." : /launches that day/.test(h) ? "Keep both, or move one to a free day." : /^Too soon/.test(h) ? "Some teams won't be ready in time." : /^Close to/.test(h) ? "A busy week for messages." : /weekend/i.test(h) ? "Fewer people are around." : "No clash, and every team has its time.";
        body = `<div class="n3c-dv ${tone}"><span class="n3c-dvi">${icon(tone === "ok" ? "check" : tone === "bad" ? "x" : "clock", 14)}</span><span class="grow"><b>${head}</b><span>${say}</span></span></div>`
          + (opts || (best && tone !== "ok" ? `<button class="n3c-try" data-act="v1PickDay" data-iso="${best}">Try ${fmtDay(parseISO(best))} instead ${icon("arrowR", 14)}</button>` : ""));
      }
    }
    if (key === "plan") {
      const all = V1.allItems(l), picks = picksOf(r, l), picked = all.filter((k) => picks.has(k.id));
      const late = dayKnown ? picked.filter((k) => !V1.feasible(k)).length : 0, b = dayKnown && V1.nlBudget ? V1.nlBudget(r) : null, wN = wordsN();
      const note = late ? ["bad", "clock", `${plural(late, "thing")} can't be ready by ${fmtDay(parseISO(r.date))}`, `<button class="n3-link" data-act="n3RGo" data-s="2">Change the day</button>`] : b && b.over ? ["warn", "inbox", `${b.total} messages a person that week, over 3`, ""] : ["ok", "check", dayKnown ? "Every touchpoint fits its day" : "No date yet, so nothing is late", ""];
      const sh = railShape(r, l);
      title = "The plan";
      // The same pieces as the day check: one verdict, one action at most, then the dates each phase reaches people.
      const sub = late ? "Move the day, or they're left out." : b && b.over ? "Extras wait, or go into the weekly summary." : dayKnown ? `${plural(picked.length, "touchpoint")} from ${plural(new Set(picked.map((k) => k.owner)).size, "team")}, each ready in time.` : "It gets its dates when you pick a day.";
      const act = late ? `<button class="n3c-try" data-act="n3RGo" data-s="2">Change the day ${icon("arrowR", 14)}</button>` : !wN && S.n3Design === "shown" ? `<button class="n3c-try" data-act="n3Rail" data-s="0" data-a="n3a-design">Add the words and pictures ${icon("arrowR", 14)}</button>` : "";
      body = `<div class="n3c-dv ${note[0]}"><span class="n3c-dvi">${icon(note[0] === "ok" ? "check" : note[0] === "bad" ? "x" : "clock", 14)}</span><span class="grow"><b>${note[2]}</b><span>${sub}</span></span></div>${act}${dayKnown ? sh.stages(true) : ""}`;
    }
    return `<section class="nl-card n3c n3c-at-${key}" aria-label="Your launch">${head}${facts}<div class="n3c-t">${tiles}</div><div class="n3c-b">${title ? `<div class="n3c-bh">${title}</div>` : ""}${body}</div></section>`;
  }
  // On a phone the steps are one row across the top: keep the open step in view in it.
  AFTER.push((route) => { if (!RAIL() || !route || route.name !== "new") return; const rail = document.querySelector(".n3r-rail"), on = rail && rail.querySelector(".n3r-s.on"); if (rail && on && rail.scrollWidth > rail.clientWidth) rail.scrollLeft = Math.max(0, on.offsetLeft - 16); });
  // A part in the left column: open its step if it isn't open, then bring the part into view.
  ACT.n3Rail = (el) => {
    const s = Number(el.dataset.s), a = el.dataset.a;
    if (s !== (S.req.rs || 0)) { ACT.n3RGo(el); if ((S.req.rs || 0) !== s) return; }
    setTimeout(() => { const t = document.getElementById(a); if (!t) return; t.scrollIntoView({ behavior: "smooth", block: "nearest" }); t.querySelector("input, button, textarea")?.focus({ preventScroll: true }); }, 30);
  };
  // In the plan step, a touchpoint's name shows it in the card on the right instead of a pop-up.
  const pkPv = ACT.v1PkPv;
  ACT.v1PkPv = (el, e) => {
    return pkPv && pkPv(el, e); // the right card no longer previews; Preview opens the pop-up
  };

  SCREENS.new = (route) => {
    if (!isV1() || S.nlFlow === "previous") return prevNew(route);
    if (V1.prefill) { Object.assign(S.req, V1.prefill, { picked: !!V1.prefill.date, month: V1.prefill.date ? V1.prefill.date.slice(0, 8) + "01" : S.req.month }); V1.prefill = null; S.req.f = 0; V1.prefillDone = true; }
    const r = S.req, l = draft();
    if (V1.prefillDone) { r.rs = 0; V1.prefillDone = false; }
    r.f = r.f == null ? 0 : r.f;
    if (RAIL()) { if (r.picks) S.pick.__req = new Set(r.picks); else delete S.pick.__req; return SPLIT() ? splitPage(r, l) : railPage(r, l); }
    r.f3max = Math.max(r.f3max || 0, r.f);
    if (r.picks) S.pick.__req = new Set(r.picks); else delete S.pick.__req;
    const key = STEPS[r.f][0];
    const dir = S.n3Last == null || S.n3Last === r.f ? "" : r.f > S.n3Last ? "fwd" : "back";
    S.n3Last = r.f;
    // The steps as a progress line: a green tick for each step that is done, a ring with a dot for where you are,
    // an empty ring for what's ahead. The line into a step turns green once the step before it is done.
    const done = (i) => i !== r.f && (i < r.f || (i < r.f3max && ready(r, i)));
    // Two looks, switched in ⌘K: the tabs (default) and the progress line. Same steps, same rules.
    const tabs = `<nav class="nl-steps n3-nav" aria-label="Steps">${STEPS.map(([k, name], i) => { const st = i === r.f ? "on" : done(i) ? "done" : "", off = i > r.f3max && !(i === r.f + 1 && ready(r, r.f));
      return `<button class="nl-step ${st}" data-act="n3Go" data-s="${i}" ${off ? "disabled" : ""} aria-current="${i === r.f ? "step" : "false"}"><span class="nl-n">${st === "done" ? icon("check", 12) : i + 1}</span><span class="nl-sl"><b>${esc(name)}</b></span></button>`; }).join("")}</nav>`;
    const progLine = `<nav class="n3-prog" aria-label="Steps"><ol>${STEPS.map(([k, name], i) => { const st = i === r.f ? "on" : done(i) ? "done" : "todo", off = i > r.f3max && !(i === r.f + 1 && ready(r, r.f));
      return `<li class="n3-ps ${st} ${i && done(i - 1) ? "lit" : ""}"><button data-act="n3Go" data-s="${i}" ${off ? "disabled" : ""} aria-current="${i === r.f ? "step" : "false"}" aria-label="${esc(name)}${st === "done" ? ", done" : ""}"><span class="n3-pc">${st === "done" ? icon("check", 16) : st === "on" ? `<i></i>` : ""}</span><span class="n3-pl">${esc(name)}</span></button></li>`; }).join("")}</ol></nav>`;
    const nav = S.n3Bar === "line" ? progLine : tabs;
    if (key !== "basics") r.whoSeen = true;
    const body = key === "basics" ? (FIT() ? `<div class="n3-cols"><div class="n3-col">${basics(r)}</div>${who(r)}</div>` : basics(r) + who(r)) : key === "day" ? day(r, l) : key === "plan" ? planPage(r, l) : previewPage(r, l);
    const [ttl, line] = FIT() && INTRO_FIT[key] ? INTRO_FIT[key] : INTRO[key];
    const last = r.f === 3, ok = ready(r, r.f);
    let short = [r.name.trim() ? esc(r.name) : "", chosenSize(r) && SIZE[chosenSize(r)] ? SIZE[chosenSize(r)].name : "", r.picked && !r.nodate ? `${fmtDay(parseISO(r.date))}, ${V1.launchTime(r)}` : ""].filter(Boolean).join(" · ");
    // On the last step the footer says what Create does, right beside the button (it replaced the strip above the preview).
    if (key === "preview") { const ks = kitFor(l), tm = new Set(ks.map((k) => k.owner)).size; short = `Create puts it on the calendar${r.picked && !r.nodate ? ` for <b>${fmtDay(parseISO(r.date))} at ${esc(V1.launchTime(r))}</b>` : ""} and <b>${plural(ks.length, "touchpoint")}</b> in My items for ${plural(tm, "team")}.`; }
    return `<div class="page v1p rqp nlp n3p ${FIT() ? "fit" : ""} n3-at-${key}">
      <div class="nl-top">
        <div class="nl-tt"><span class="nl-ic">${esc(r.icon)}</span><span class="grow"><b class="ellipsis">${esc(r.name || "New launch")}</b><span>New launch</span></span><button class="btn sm ghost" data-act="v1NlCancel">Cancel</button></div>
        ${nav}
      </div>
      <div class="n3-grid ${key === "basics" && !FIT() ? "" : "wide"}">
        <div class="nl-body n3-main ${dir ? `nl-in-${dir}` : ""}">
          <header class="nl-intro"><h1>${esc(ttl)}</h1><p>${esc(line)}</p></header>
          ${body}
        </div>
        ${key === "basics" && !FIT() ? summary(r, l) : ""}
      </div>
      <div class="rq-foot nl-foot"><span class="nl-fs n3-fs">${short || `Step ${r.f + 1} of 4`}</span><span class="grow"></span>
        ${r.f ? `<button class="btn" data-act="n3Back">Back</button>` : ""}
        <button class="btn primary ${ok ? "" : "n3-wait"}" data-act="${last ? "v1ReqCreate" : "n3Next"}" ${ok ? "" : 'aria-disabled="true"'}>${last ? "Create launch" : "Continue"}</button></div>
    </div>`;
  };

  // On a phone the tabs scroll sideways: keep the open one in view.
  AFTER.push((route) => { if (!route || route.name !== "new") return; const n = document.querySelector(".n3t"), on = n && n.querySelector(".n3t-b.on"); if (n && on && n.scrollWidth > n.clientWidth) n.scrollLeft = Math.max(0, on.offsetLeft - n.offsetLeft - 16); });
  /* 18 Dec, Two boxes: the steps are tabs under the title, like a page's tabs. A tick on a step that is done; a step
     not reached yet can't be opened until the one before it is ready. */
  function railTabs(r) {
    const at = r.rs || 0, max = r.rsMax || 0;
    return `<nav class="n3t" aria-label="Steps">${RAIL_STEPS.map(([, name], i) => {
      const done = i !== at && (i < at || (i <= max && railReady(r, i))), off = i > max && !(i === at + 1 && railReady(r, at));
      return `<button class="n3t-b ${i === at ? "on" : done ? "done" : ""}" data-act="n3RGo" data-s="${i}" ${off ? "disabled" : ""} aria-current="${i === at ? "step" : "false"}"><span class="n3t-c" aria-hidden="true">${done ? icon("check", 12) : `<span class="tnum">${i + 1}</span>`}</span>${esc(name)}</button>`;
    }).join("")}</nav>`;
  }
  ACT.n3SumT = (el) => { const r = S.req, i = Number(el.dataset.s), at = r.rs || 0; r.sumOpen ||= {}; const was = i in r.sumOpen ? r.sumOpen[i] : i === at; r.sumOpen[i] = !was; };
  function railPage(r, l) {
    r.rs = r.rs || 0; r.rsMax = Math.max(r.rsMax || 0, r.rs);
    const key = RAIL_STEPS[r.rs][0];
    const dir = S.n3RLast == null || S.n3RLast === r.rs ? "" : r.rs > S.n3RLast ? "fwd" : "back";
    S.n3RLast = r.rs;
    const pv = key === "plan" ? previewPage(r, l) : null;
    const body = key === "what" ? railWhat(r) : key === "who" ? railWho(r) : key === "day" ? railDay(r, l) : SPLIT() ? railChannels(r, l) : railPick(r, l);
    const [ttl, line] = RAIL_INTRO[key];
    const last = r.rs === 3, ok = railReady(r, r.rs);
    // The foot says what's still to choose, or where Continue goes; on the last step, what Create does.
    let short = ok ? `Next: ${RAIL_STEPS[r.rs + 1] ? RAIL_STEPS[r.rs + 1][1] : ""}` : `Still to choose: ${railMissing(r, r.rs).join(", ")}`;
    if (last) { const pk = picksOf(r, l), ks = V1.allItems(l).filter((k) => pk.has(k.id)), tm = new Set(ks.map((k) => k.owner)).size; short = `Create puts it on the calendar${r.picked && !r.nodate ? ` for <b>${fmtDay(parseISO(r.date))}</b>` : ""} and <b>${plural(ks.length, "touchpoint")}</b> in My items for ${plural(tm, "team")}.`; }
    // Two boxes: the same words and buttons sit at the foot of the launch box (the page foot shows only where that box drops under the questions).
    const foot = `<span class="nl-fs n3-fs">${short}</span><span class="n3m-btns">${r.rs ? `<button class="btn" data-act="n3RBack">Back</button>` : ""}<button class="btn primary ${ok ? "" : "n3-wait"}" data-act="${last ? "v1ReqCreate" : "n3RNext"}" ${ok ? "" : 'aria-disabled="true"'}>${last ? "Create launch" : "Continue"}</button></span>`;
    return `<div class="page v1p rqp nlp n3p rail ${SPLIT() ? "split" : ""} n3r-at-${key}">
      ${"" /* The top bar is about making a launch (which step of four); the launch's own name and icon live in the card on the right. */}
      <div class="nl-top n3r-top"><div class="nl-tt"><span class="nl-ic">${icon("plus", 16)}</span><span class="grow"><b class="ellipsis">New launch</b><span>Step ${r.rs + 1} of 4 · ${esc(RAIL_STEPS[r.rs][1])}</span></span><button class="btn sm ghost" data-act="v1NlCancel">Cancel</button></div>${SPLIT() ? railTabs(r) : ""}</div>
      <div class="n3r">
        ${SPLIT() ? "" : railNav(r)}
        <div class="n3r-main">
          <div class="nl-body n3-main ${dir ? `nl-in-${dir}` : ""}">
            ${body.replace('<section class="nl-card n3q-sheet">', `<section class="nl-card n3q-sheet n3s2"><header class="n3s2-h"><h1>${esc(ttl)}</h1>${line ? `<p>${esc(line)}</p>` : ""}</header>`)}
          </div>
        </div>
        <aside class="n3r-side" aria-label="Your launch">${SPLIT() ? railCarry(key, r, l, foot) : railCard(key, r, l, pv)}</aside>
      </div>
      ${"" /* The foot belongs to the page, not the questions' column: it sits at the window's foot on every step and
        width, lined up under the questions, whether the launch card is beside them or below. */}
      <div class="rq-foot nl-foot n3r-foot"><div class="n3r-fin"><span class="nl-fs n3-fs">${short}</span><span class="grow"></span>
        ${r.rs ? `<button class="btn" data-act="n3RBack">Back</button>` : ""}
        <button class="btn primary ${ok ? "" : "n3-wait"}" data-act="${last ? "v1ReqCreate" : "n3RNext"}" ${ok ? "" : 'aria-disabled="true"'}>${last ? "Create launch" : "Continue"}</button></div></div>
    </div>`;
  }
  /* 18 Dec: Channels. One row a channel, in the order people meet them: a switch for the whole channel, how many of
     its touchpoints are on, and when they go out. A row opens to its touchpoints. How often sits with In the product. */
  function railChannels(r, l) {
    if (!r.picks) r.picks = [...V1.reqParts.defaultPicks(l)];
    const all = V1.allItems(l), picks = picksOf(r, l), d = r.picked && !r.nodate ? parseISO(r.date) : null, sp = specOf(r), open = (r.chOpen ||= {});
    const span = (ks) => { const ds = ks.map((k) => V1.outDate(l, k)).filter(Boolean).sort((x, y) => x - y); return !ds.length ? (d ? "" : "Dated when you pick a day") : sameDay(ds[0], ds[ds.length - 1]) ? fmtDay(ds[0]) : `${fmtDay(ds[0])} – ${fmtDay(ds[ds.length - 1])}`; };
    const rows = CHANNELS.map(([c, name, ic]) => {
      const ks = all.filter((k) => chOf(k) === c); if (!ks.length) return "";
      const on = ks.filter((k) => picks.has(k.id)), isOpen = !!open[c], late = d ? on.filter((k) => !V1.feasible(k)).length : 0;
      const list = isOpen ? `<ul class="n3ch-ks">${ks.map((k) => { const kOn = picks.has(k.id), kl = kOn && d && !V1.feasible(k);
        return `<li class="${kOn ? "" : "off"}"><label class="n3ch-k"><input type="checkbox" data-in="v1Pick" data-i="${k.id}" ${kOn ? "checked" : ""}>${box(kOn)}<span class="grow"><b>${esc(k.name)}</b><span>${esc(V1.cat(k).what || "")}</span></span><span class="n3ch-d tnum">${kl ? "Too late" : esc(V1.outLabel(l, k))}</span></label>${noPv(k) ? "" : `<button class="btn sm ghost" data-act="v1PkPv" data-i="${k.id}">Preview</button>`}</li>`; }).join("")}</ul>` : "";
      const often = c === "home" && on.length ? `<div class="n3ch-often"><span class="n3ms-k">How often</span><div class="n3-chips" role="group" aria-label="How often">${OFTEN.map(([v, n]) => sChip(sp.often === v, "radio", "often", v, n)).join("")}</div></div>` : "";
      return `<section class="n3ch ${on.length ? "" : "off"} ${isOpen ? "open" : ""}">
        <div class="n3ch-h"><button class="n3ch-t" data-act="n3ChOpen" data-c="${c}" aria-expanded="${isOpen}"><span class="n3ch-ic">${icon(ic, 16)}</span><span class="grow"><b>${esc(name)}</b><span>${on.length} of ${ks.length} · ${esc(c === "int" && d ? `due by ${fmtDay(intDay(r))}` : span(on.length ? on : ks))}${late ? ` · ${late} too late` : ""}</span></span>${icon("chevD", 16)}</button>
          <label class="sw n3-sw"><input type="checkbox" role="switch" data-in="n3ChAll" data-c="${c}" ${on.length ? "checked" : ""} aria-label="${esc(name)}"><i></i></label></div>
        ${often}${list}</section>`;
    }).join("");
    return `<section class="nl-card n3q-sheet n3chs" id="n3a-plan">${rows}</section>`;
  }
  ACT.n3ChOpen = (el) => { const o = (S.req.chOpen ||= {}); o[el.dataset.c] = !o[el.dataset.c]; };
  IN.n3ChAll = (el) => { const r = S.req, l = draft(), set = picksOf(r, l), c = el.dataset.c;
    V1.allItems(l).filter((k) => chOf(k) === c).forEach((k) => { if (el.checked) { if (!k.optional && (!r.chOff || !r.chOff[k.id])) set.add(k.id); } else set.delete(k.id); });
    if (el.checked && ![...set].some((id) => chOf(V1.allItems(l).find((k) => k.id === id) || {}) === c)) V1.allItems(l).filter((k) => chOf(k) === c && !k.optional).forEach((k) => set.add(k.id));
    r.picks = [...set]; return true; };

  /* 18 Dec: the right box carries forward only what a choice changes for the steps after it, never what was just
     typed. Each line names the step it came from (a click goes back to it); the day check shows only with a problem. */
  function railCarry(key, r, l, foot) {
    const at = r.rs || 0, sz = chosenSize(r), sp = specOf(r), a = ans(r), t = r.t || {}, d = r.picked && !r.nodate ? parseISO(r.date) : null;
    const sh = railShape(r, l), picked = sh.picked, teams = new Set(picked.map((k) => k.owner)).size, z = V1.reqSize ? V1.reqSize(r) : { first: 0 };
    const line = (i, label, value, sub, tone) => `<div class="n3f ${tone || ""}"><div class="n3f-h"><span class="n3f-k">${label}</span><button class="n3f-from" data-act="n3RGo" data-s="${i}">${esc(RAIL_STEPS[i][1])}</button></div><div class="n3f-v">${value}</div>${sub ? `<div class="n3f-s">${sub}</div>` : ""}</div>`;
    const out = [];
    if (sz) out.push(line(0, "The plan", `${plural(picked.length, "touchpoint")} from ${plural(teams, "team")}`, d ? `Work starts ${fmtDay(addDays(d, -z.first))}` : `Work starts ${z.first} days before launch day`));
    if (sp.goal.trim()) out.push(line(0, "Success", `${esc(sp.goal)}, within ${lbl(WIN, sp.win)}`));
    if (a.aud) { const pc = t.aud === "rollout" ? ROLLS[t.rollout] : 100, added = picked.filter((k) => k.why);
      out.push(line(1, "Reach", pc === 100 ? "Everyone on launch day" : `${pc}% first, then everyone`, added.length ? added.map((k) => `${esc(k.name)} ${esc(WHY_SHORT[k.why] || "added")}`).join(" · ") : "")); }
    if (d) out.push(line(2, "Dates", `Team ${fmtDM(intDay(r))} <span class="n3f-ar">→</span> Everyone ${fmtDM(d)}`, `${esc(V1.launchTime(r))}${sp.flag.trim() ? ` · <code>${esc(sp.flag)}</code>` : ""}${sp.test !== "none" ? ` · ${lbl(TESTS, sp.test)}` : ""}`));
    else if (r.nodate) out.push(line(2, "Dates", "No date yet", "The plan gets its dates when you pick one"));
    if (d && at >= 2) { const card = railCard("day", r, l, null), m = /<div class="n3c-dv (warn|bad)">[\s\S]*?<\/span><\/span><\/div>(?:<div class="dv-opts[\s\S]*?<\/div>|<button class="n3c-try"[\s\S]*?<\/button>)?/.exec(card); if (m) out.push(`<div class="n3f-dv">${m[0]}</div>`); }
    if (at >= 3 || r.rsMax >= 3) { const by = CHANNELS.map(([c, name]) => [name, picked.filter((k) => chOf(k) === c).length]).filter(([, n]) => n);
      out.push(line(3, "Channels", `<span class="n3f-chs">${by.map(([n, c]) => `<span>${esc(n)} <b class="tnum">${c}</b></span>`).join("")}</span>`)); }
    const head = `<header class="n3f-top"><span class="n3c-ic">${esc(r.icon)}</span><b class="ellipsis ${r.name.trim() ? "" : "none"}">${r.name.trim() ? esc(r.name) : "New launch"}</b>${sz && SIZE[sz] ? `<span class="n3c-sz">${SIZE[sz].name}</span>` : ""}</header>`;
    return `<section class="nl-card n3m n3fw" aria-label="What carries forward">${head}<div class="n3m-in">${out.length ? out.join("") : `<p class="n3f-empty">What your choices mean for the plan shows here: touchpoints, reach, dates and channels.</p>`}</div>${foot ? `<footer class="n3m-foot">${foot}</footer>` : ""}</section>`;
  }


  /* ── 18 Dec, Two boxes in three steps: What · Who and when · Plan ──
     Creating a launch does one job: turn a few facts into a plan of touchpoints, each with a team and a due day.
     So it asks only what shapes the plan (size, who gets it, the two days) and what says what it is (name, owner,
     description). What a task needs (the goal, the flag, how often a pop-up shows, the copy) is asked by that task.
     Only the name, the size and the owner are needed to create. Anything else can be "Not sure": the plan assumes the
     safe default, and it becomes a decision for the owner, due when the first touchpoint that needs it is due.
     Both boxes are the window's height and nothing in them scrolls. */
  const SPLIT_STEPS = [["what", "What"], ["whowhen", "Who and when"], ["plan", "Plan"]];
  const ssOf = (r) => (r.ss == null ? [0, 1, 1, 2][r.rs || 0] : r.ss);
  const unsureOf = (r) => (r.unsure ||= {});
  const WHO_DEF = { aud: ["everyone", (t) => { t.aud = "all"; }], plans: ["every plan", (t) => { t.plans = Object.keys(V1.PLANS); }], plat: ["web", (t) => { t.plat = ["web"]; }], region: ["everywhere", (t) => { t.regions = ["Global"]; }] };
  const WHO_NAME = { aud: "the rollout", plans: "the plans", plat: "the platforms", region: "the regions" };
  const fillWho = (r) => { const a = ans(r), u = unsureOf(r); Object.entries(WHO_DEF).forEach(([k, [, set]]) => { if (!a[k]) { set(r.t); a[k] = true; u[k] = true; } }); if (!r.picked && !r.nodate) { r.nodate = true; u.day = true; } r.picks = null; };
  const splitGo = (s) => { const r = S.req; r.ss = s; r.ssMax = Math.max(r.ssMax || 0, s); r.rs = [0, 2, 3][s]; r.rsMax = Math.max(r.rsMax || 0, r.rs); r.f = [0, 1, 3][s]; r.f3max = Math.max(r.f3max || 0, r.f); if (s > 0) r.whoSeen = true; if (s === 2) fillWho(r); document.querySelector(".main")?.scrollTo(0, 0); };
  ACT.n5Next = () => { const r = S.req, i = ssOf(r); if (i === 0 && !railReady(r, 0)) { toast(`Still to choose: ${railMissing(r, 0).join(", ")}`); return; } splitGo(Math.min(2, i + 1)); };
  ACT.n5Back = () => splitGo(Math.max(0, ssOf(S.req) - 1));
  ACT.n5Go = (el) => { const r = S.req, s = Number(el.dataset.s); if (s > 0 && !railReady(r, 0)) { toast(`Still to choose: ${railMissing(r, 0).join(", ")}`); return; } splitGo(s); };
  // "Not sure": the safe default, marked so the plan and the decisions know it's assumed.
  ACT.n5Unsure = (el) => { const r = S.req, f = el.dataset.f, u = unsureOf(r);
    if (f === "day") { if (u.day) { delete u.day; r.nodate = false; } else { u.day = true; r.nodate = true; r.picked = false; } r.picks = null; return; }
    if (u[f]) { delete u[f]; ans(r)[f] = false; } else { WHO_DEF[f][1](r.t); ans(r)[f] = true; u[f] = true; } r.picks = null; };
  // A real answer replaces "Not sure", and starts from nothing ticked rather than from the default.
  const aud0 = ACT.n3Aud, pick0 = ACT.n3Pick, reg0 = ACT.n3Reg, day0 = ACT.v1PickDay;
  ACT.n3Aud = (el) => { delete unsureOf(S.req).aud; return aud0(el); };
  ACT.n3Pick = (el) => { const r = S.req, f = el.dataset.f, key = f === "regions" ? "region" : f, u = unsureOf(r); if (u[key]) { delete u[key]; ans(r)[key] = false; } return pick0(el); };
  ACT.n3Reg = (el) => { delete unsureOf(S.req).region; return reg0(el); };
  ACT.v1PickDay = (el) => { const out = day0(el); if (S.req) { delete unsureOf(S.req).day; delete S.req.rough; } return out; };
  ACT.n5Rough = (el) => { const r = S.req; r.rough = r.rough === el.dataset.v ? null : el.dataset.v; };

  // When the plan can be dated: the day, or the first of a rough month (only to say when decisions are due).
  const dayOrRough = (r) => (r.picked && !r.nodate ? parseISO(r.date) : r.rough ? parseISO(r.rough) : null);
  // Each unknown is due when the first touchpoint that needs it is due.
  function decisionsOf(r, l) {
    const u = unsureOf(r), d = dayOrRough(r), picks = picksOf(r, l), picked = V1.allItems(l).filter((k) => picks.has(k.id));
    const z = V1.reqSize ? V1.reqSize(r) : { first: 0 }, start = d ? addDays(d, -z.first) : null;
    const ext = picked.filter((k) => !V1.isInt(k)).map((k) => (d ? addDays(d, V1.cat(k).out) : null)).filter(Boolean).sort((x, y) => x - y)[0] || null;
    const out = [];
    if (!lineOf()) out.push({ what: "Write the description", by: start, why: "Every team's brief starts from it" });
    if (r.nodate || u.day) out.push({ what: "Pick the launch day", by: start, why: r.rough ? "Work is dated from it" : "Nothing can be dated until then" });
    Object.keys(WHO_DEF).forEach((k) => { if (u[k]) out.push({ what: `Confirm ${WHO_NAME[k]}`, by: ext, why: `Planned for ${WHO_DEF[k][0]} for now` }); });
    return out;
  }
  const byText = (x) => (!x ? "Before work is dated" : daysFrom(TODAY, x) <= 0 ? "Due now" : `By ${fmtDay(x)}`);

  function splitTabs(r) {
    const at = ssOf(r), max = r.ssMax || 0;
    return `<nav class="n3t" aria-label="Steps">${SPLIT_STEPS.map(([, name], i) => {
      const done = i !== at && i <= Math.max(max, at) && (i === 0 ? railReady(r, 0) : i < at || i <= max), off = i > 0 && !railReady(r, 0);
      return `<button class="n3t-b ${i === at ? "on" : done ? "done" : ""}" data-act="n5Go" data-s="${i}" ${off ? "disabled" : ""} aria-current="${i === at ? "step" : "false"}"><span class="n3t-c" aria-hidden="true">${done ? icon("check", 12) : `<span class="tnum">${i + 1}</span>`}</span>${esc(name)}</button>`;
    }).join("")}</nav>`;
  }
  const grp = (id, label, html, note) => `<div class="n5q" id="${id}"><div class="n5q-h"><b>${label}</b>${note ? `<span>${note}</span>` : ""}</div><div class="n3-chips">${html}</div></div>`;
  const ch = (on, kind, act, f, v, label) => `<button class="n3-chip ${on ? "on" : ""}" role="${kind === "radio" ? "radio" : "checkbox"}" aria-checked="${on}" data-act="${act}" data-f="${f}" data-v="${v}">${kind === "radio" ? radio(on) : box(on)}<span>${esc(label)}</span></button>`;
  const ns = (r, f) => `<button class="n3-chip n5-ns ${unsureOf(r)[f] ? "on" : ""}" aria-pressed="${!!unsureOf(r)[f]}" data-act="n5Unsure" data-f="${f}">Not sure</button>`;
  function splitWhoWhen(r, l) {
    const t = r.t, a = ans(r), u = unsureOf(r), real = (k) => a[k] && !u[k];
    const audOn = (v) => real("aud") && (v === "all" ? t.aud === "all" : t.aud === "rollout" && t.rollout === v);
    const who = grp("n3a-aud", "Rollout", [["all", "Everyone"], ...V1.ROLLOUTS.map((x) => [x, `${ROLLS[x]}%`])].map(([v, n]) => ch(audOn(v), "radio", "n3Aud", "aud", v, n)).join("") + ns(r, "aud"))
      + grp("n3a-plans", "Plans", Object.entries(V1.PLANS).map(([p, n]) => ch(real("plans") && t.plans.includes(p), "box", "n3Pick", "plans", p, n)).join("") + ns(r, "plans"))
      + grp("n3a-plat", "Platforms", ch(real("plat") && t.plat.includes("web"), "box", "n3Pick", "plat", "web", "Web") + ch(real("plat") && t.plat.includes("mobile"), "box", "n3Pick", "plat", "mobile", "Mobile app") + ns(r, "plat"))
      + grp("n3a-region", "Regions", ch(real("region") && t.regions.includes("Global"), "radio", "n3Reg", "region", "all", "Everywhere") + V1.REGIONS.filter((g) => g !== "Global").map((g) => ch(real("region") && t.regions.includes(g), "box", "n3Pick", "regions", g, g)).join("") + ns(r, "region"));
    const month = parseISO(r.month), { sel } = V1.reqParts.dayArgs(r, l), d = r.picked && !r.nodate ? parseISO(r.date) : null, sp = specOf(r);
    const cal = `<div class="n5-cal" id="n3a-day"><div class="n5-calh"><b>${MON_LONG[month.getMonth()]} ${month.getFullYear()}</b><span class="grow"></span><button class="btn sm ghost icon" data-act="v1ReqMonth" data-by="-1" aria-label="Previous month">${icon("chevL", 16)}</button><button class="btn sm ghost icon" data-act="v1ReqMonth" data-by="1" aria-label="Next month">${icon("chevR", 16)}</button></div>${V1.monthGrid(month, { pick: true, selected: sel, exclude: "__req" })}</div>`;
    const months = [1, 2, 3].map((i) => new Date(TODAY.getFullYear(), TODAY.getMonth() + i, 1));
    const rough = r.nodate ? grp("n3a-rough", "Roughly when", months.map((m) => ch(r.rough === toISO(m), "radio", "n5Rough", "rough", toISO(m), MON_LONG[m.getMonth()])).join(""), "Optional") : "";
    const when = `<div class="n5-dayh"><b>Everyone gets it</b><span>${d ? `${fmtDay(d)}` : r.nodate ? "Not sure yet" : "Pick a day"}</span><span class="grow"></span>${d ? V1.timeRow(r) : ""}${ns(r, "day")}</div>${r.nodate ? rough : cal}
      ${grp("n3a-int", "The team gets it, before", INT_DAYS.map(([v]) => sChip(sp.intDays === v, "radio", "intDays", v, ({ 0: "Same day", 3: "3 days", 7: "1 week", 14: "2 weeks" })[v])).join(""), d ? fmtDay(intDay(r)) : "")}`;
    return `<div class="n5-two"><div class="n5-col">${who}</div><div class="n5-col">${when}</div></div>`;
  }
  // Plan: one row a channel. A switch for the channel, how many are on and when they go out; one row opens at a time,
  // to its touchpoints as chips.
  function splitPlan(r, l) {
    if (!r.picks) r.picks = [...V1.reqParts.defaultPicks(l)];
    const all = V1.allItems(l), picks = picksOf(r, l), d = r.picked && !r.nodate ? parseISO(r.date) : null, openC = r.chOpen1;
    const span = (ks) => { const ds = ks.map((k) => V1.outDate(l, k)).filter(Boolean).sort((x, y) => x - y); return !ds.length ? "" : sameDay(ds[0], ds[ds.length - 1]) ? fmtDay(ds[0]) : `${fmtDay(ds[0])} – ${fmtDay(ds[ds.length - 1])}`; };
    const rows = CHANNELS.map(([c, name, ic]) => {
      const ks = all.filter((k) => chOf(k) === c); if (!ks.length) return "";
      const on = ks.filter((k) => picks.has(k.id)), isOpen = openC === c, when = c === "int" && d ? `due by ${fmtDay(intDay(r))}` : span(on.length ? on : ks);
      const chips = isOpen ? `<div class="n5-ks">${ks.map((k) => { const kOn = picks.has(k.id), late = kOn && d && !V1.feasible(k);
        return `<label class="n5-k ${kOn ? "on" : ""} ${late ? "late" : ""}"><input type="checkbox" data-in="v1Pick" data-i="${k.id}" ${kOn ? "checked" : ""} aria-label="Keep ${esc(k.name)}">${box(kOn)}<span>${esc(k.name)}</span>${d ? `<i class="tnum">${late ? "Too late" : fmtDM(V1.outDate(l, k))}</i>` : ""}</label>`; }).join("")}</div>` : "";
      return `<section class="n3ch ${on.length ? "" : "off"} ${isOpen ? "open" : ""}">
        <div class="n3ch-h"><button class="n3ch-t" data-act="n5ChOpen" data-c="${c}" aria-expanded="${isOpen}"><span class="n3ch-ic">${icon(ic, 16)}</span><span class="grow"><b>${esc(name)}</b><span>${on.length} of ${ks.length}${when ? ` · ${esc(when)}` : ""}</span></span>${icon("chevD", 16)}</button>
          <label class="sw n3-sw"><input type="checkbox" role="switch" data-in="n3ChAll" data-c="${c}" ${on.length ? "checked" : ""} aria-label="${esc(name)}"><i></i></label></div>${chips}</section>`;
    }).join("");
    return `<div class="n3chs n5-chs" id="n3a-plan">${rows}</div>`;
  }
  ACT.n5ChOpen = (el) => { const r = S.req; r.chOpen1 = r.chOpen1 === el.dataset.c ? null : el.dataset.c; };

  // The right box: what carries forward, a line each. No suggestions; one fact if work can't be ready.
  function splitCarry(r, l, foot) {
    const at = ssOf(r), sz = chosenSize(r), a = ans(r), t = r.t || {}, u = unsureOf(r), d = r.picked && !r.nodate ? parseISO(r.date) : null;
    const picks = picksOf(r, l), picked = V1.allItems(l).filter((k) => picks.has(k.id)), teams = new Set(picked.map((k) => k.owner)).size, z = V1.reqSize ? V1.reqSize(r) : { first: 0 };
    const line = (label, value, sub) => `<div class="n3f"><span class="n3f-k">${label}</span><div class="n3f-v">${value}</div>${sub ? `<div class="n3f-s">${sub}</div>` : ""}</div>`;
    const out = [];
    if (sz) out.push(line("The plan", `${plural(picked.length, "touchpoint")} from ${plural(teams, "team")}`, d ? `Work starts ${fmtDay(addDays(d, -z.first))}` : `Needs ${z.first} days before launch day`));
    if (at >= 1) {
      const part = (k, v) => (u[k] ? `<span class="n5-u" title="Not sure yet">${WHO_DEF[k][0].replace(/^./, (c) => c.toUpperCase())}?</span>` : a[k] ? esc(v) : "");
      const w = [part("plans", (t.plans || []).length === Object.keys(V1.PLANS).length ? "Every plan" : (t.plans || []).map((x) => V1.PLANS[x]).join(", ")), part("plat", (t.plat || []).map((x) => (x === "mobile" ? "Mobile" : "Web")).join(" and ")), part("region", (t.regions || []).includes("Global") ? "Everywhere" : (t.regions || []).join(", ")), part("aud", t.aud === "rollout" ? `${ROLLS[t.rollout]}% first` : "Everyone")].filter(Boolean);
      if (w.length) out.push(line("Who", w.join(" · ")));
      const late = d ? picked.filter((k) => !V1.feasible(k)).length : 0;
      out.push(line("Dates", d ? `Team ${fmtDM(intDay(r))} <span class="n3f-ar">→</span> Everyone ${fmtDM(d)}` : r.rough ? `Roughly ${MON_LONG[parseISO(r.rough).getMonth()]}` : u.day || r.nodate ? `<span class="n5-u">Not sure yet</span>` : `<span class="n5-u">Not picked</span>`, late ? `${late} can't be ready by then` : d ? esc(V1.launchTime(r)) : ""));
    }
    if (at >= 2) { const by = CHANNELS.map(([c, name]) => [name, picked.filter((k) => chOf(k) === c).length]).filter(([, n]) => n); out.push(line("Channels", `<span class="n3f-chs">${by.map(([n, c]) => `<span>${esc(n)} <b class="tnum">${c}</b></span>`).join("")}</span>`)); }
    const ds = at >= 1 ? decisionsOf(r, l) : [];
    if (ds.length) out.push(`<div class="n3f n5-dec"><span class="n3f-k">For later · ${ds.length}</span><ul>${ds.slice(0, 4).map((x) => `<li><span class="grow">${esc(x.what)}</span><i class="tnum">${esc(byText(x.by))}</i></li>`).join("")}${ds.length > 4 ? `<li class="more">and ${ds.length - 4} more</li>` : ""}</ul></div>`);
    const head = `<header class="n3f-top"><span class="n3c-ic">${esc(r.icon)}</span><b class="ellipsis ${r.name.trim() ? "" : "none"}">${r.name.trim() ? esc(r.name) : "New launch"}</b>${sz && SIZE[sz] ? `<span class="n3c-sz">${SIZE[sz].name}</span>` : ""}</header>`;
    return `<section class="nl-card n3m n3fw n5-card" aria-label="What carries forward">${head}<div class="n3m-in">${out.length ? out.join("") : `<p class="n3f-empty">What your choices mean for the plan shows here.</p>`}</div><footer class="n3m-foot">${foot}</footer></section>`;
  }

  function splitPage(r, l) {
    const at = ssOf(r); r.ss = at; r.ssMax = Math.max(r.ssMax || 0, at);
    const key = SPLIT_STEPS[at][0], ok = at > 0 || railReady(r, 0), last = at === 2;
    const TITLE = { what: "What are you launching?", whowhen: "Who gets it, and when?", plan: "Where people hear about it" };
    const SUB = { what: "Only the name and size are needed now.", whowhen: "Not sure? Say so: the plan assumes the safe choice, and it's yours to confirm later.", plan: "From the playbook for this size. Switch off what this launch doesn't need." };
    const body = key === "what" ? railWhat(r) : key === "whowhen" ? splitWhoWhen(r, l) : splitPlan(r, l);
    const ds = last ? decisionsOf(r, l) : [];
    let short = !ok ? `Still to choose: ${railMissing(r, 0).join(", ")}` : last ? `Creates ${plural(V1.allItems(l).filter((k) => picksOf(r, l).has(k.id)).length, "touchpoint")}${ds.length ? ` and ${plural(ds.length, "decision")} for later` : ""}.` : `Next: ${SPLIT_STEPS[at + 1][1]}`;
    const foot = `<span class="nl-fs n3-fs">${short}</span><span class="n3m-btns">${at ? `<button class="btn" data-act="n5Back">Back</button>` : ""}<button class="btn primary ${ok ? "" : "n3-wait"}" data-act="${last ? "v1ReqCreate" : "n5Next"}" ${ok ? "" : 'aria-disabled="true"'}>${last ? "Create launch" : "Continue"}</button></span>`;
    const page = `<div class="nl-body n3-main n5-box n5-at-${key}"><header class="n5-h"><h1>${TITLE[key]}</h1><p>${SUB[key]}</p></header><div class="n5-b">${key === "what" ? body.replace('<section class="nl-card n3q-sheet">', '<section class="n3q-sheet n5-what">') : body}</div></div>`;
    return `<div class="page v1p rqp nlp n3p rail split n5 n3r-at-${key === "whowhen" ? "day" : key}">
      <div class="nl-top n3r-top"><div class="nl-tt"><span class="nl-ic">${icon("plus", 16)}</span><span class="grow"><b class="ellipsis">New launch</b><span>Step ${at + 1} of 3 · ${esc(SPLIT_STEPS[at][1])}</span></span><button class="btn sm ghost" data-act="v1NlCancel">Cancel</button></div>${splitTabs(r)}</div>
      <div class="n3r"><div class="n3r-main">${page}</div><aside class="n3r-side" aria-label="What carries forward">${splitCarry(r, l, foot)}</aside></div>
      <div class="rq-foot nl-foot n3r-foot"><div class="n3r-fin">${foot}</div></div>
    </div>`;
  }
  // A created launch keeps its decisions for later, each with when it's due.
  const createD = ACT.v1ReqCreate;
  ACT.v1ReqCreate = (el, e) => { const r = S.req, l0 = draft(), ds = SPLIT() ? decisionsOf(r, l0).map((x) => ({ what: x.what, why: x.why, by: x.by ? toISO(x.by) : null })) : [], rough = r.rough, n = LAUNCHES.length, out = createD(el, e);
    if (LAUNCHES.length > n) { const l = LAUNCHES[LAUNCHES.length - 1]; if (ds.length) { l.decisions = ds; V1.logOf(l).push({ ...V1.actor(), what: `Left for later: ${ds.map((x) => x.what.toLowerCase()).join(", ")}`, why: "New launch" }); } if (rough) l.rough = rough; }
    return out; };
  // A finished launch keeps its decisions, and its internal day.
  const createS = ACT.v1ReqCreate;
  ACT.v1ReqCreate = (el, e) => { const sp = S.req.spec ? JSON.parse(JSON.stringify(S.req.spec)) : null, n = LAUNCHES.length, out = createS(el, e); if (sp && LAUNCHES.length > n) { const l = LAUNCHES[LAUNCHES.length - 1]; l.spec = sp; l.intDays = sp.intDays; } return out; };
  // Internal touchpoints are due by the team's day: one that would land later moves up to it. Launch-day and
  // after-launch work (the launch post, learnings) stays where it is.
  const outD = V1.outDate;
  V1.outDate = (l, k) => { const o = outD(l, k); if (!o || !l || !V1.isInt(k) || o >= launchDate(l)) return o; const n = l.id === "__req" ? (S.req.spec ? S.req.spec.intDays : null) : l.intDays; if (n == null) return o; const cap = addDays(launchDate(l), -n); return o > cap ? cap : o; };
  // A finished launch starts the next one from the top; leaving forgets the slide direction.
  V1.nl3 = { chosenSize, ans, specOf, SIZE, ROLLS, CHANNELS, chOf, lineOf, whoLine, box, radio, draft };
  AFTER.push((route) => { if (route && route.name !== "new") S.n3Last = null; if (S.req && S.req.step === 0 && !S.req.name && S.req.f == null) S.req.f = 0; });
})();
