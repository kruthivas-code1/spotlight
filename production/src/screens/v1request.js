/* V1 New launch: What · When · Plan · Content. Back and Next sit at the end of each step; the last step creates the launch.
   When shows the calendar, so a busy day is seen and decided. Plan suggests every touchpoint that fits, with dates; you keep what you need. */
(() => {
  const STEPS = [["what", "What"], ["when", "When"], ["plan", "Plan"], ["content", "Content"]];
  const fresh = () => ({ step: 0, name: "", kind: "feature", icon: "📣", date: toISO(addDays(TODAY, 21)), nodate: false, level: "feature", prio: "P1", month: toISO(new Date(addDays(TODAY, 21).getFullYear(), addDays(TODAY, 21).getMonth(), 1)), sameDay: false, picked: false,
    t: { aud: "all", rollout: "1/16", plans: ["free", "pro", "teams"], plat: ["web"], regions: ["Global"] }, picks: null });
  S.req = fresh();
  V1.reqFresh = fresh; // a discarded draft starts over from here

  const draft = () => {
    const r = S.req;
    S.target.__req = r.t;
    S.copy.__req ||= {};
    return { id: "__req", name: r.name || "New launch", icon: r.icon, kind: r.kind, level: r.kind === "festival" ? "festival" : r.level, date: r.nodate ? null : r.date, festival: r.name.replace(/ on Emergent$/, "") || "Festival", planned: { sprint: 27, on: fmtDM(TODAY) } };
  };
  V1.reqDraft = draft;
  /* Suggested and still possible: picked by default. */
  const defaultPicks = (l) => V1.allItems(l).filter((k) => !k.optional && V1.feasible(k)).map((k) => k.id);

  const origNew = SCREENS.new;
  SCREENS.new = (route) => {
    if (!isV1()) return origNew(route);
    if (V1.prefill) { Object.assign(S.req, V1.prefill, { picked: !!V1.prefill.date, month: V1.prefill.date ? V1.prefill.date.slice(0, 8) + "01" : S.req.month }); V1.prefill = null; }
    const r = S.req, l = draft();
    if (r.picks) S.pick.__req = new Set(r.picks); else delete S.pick.__req;
    const step = STEPS[r.step][0];
    const last = r.step === STEPS.length - 1;
    // The frame every step shares: a sticky top with the launch and the four steps (each shows what you chose),
    // the step's own title and one line on what it decides, the step, and a sticky foot with Back and Next.
    r.reached = Math.max(r.reached || 0, r.step);   // a step you've been to stays a click away, e.g. after Edit on the finish card
    const lvName = (LV_ALL.find(([k]) => k === lvKeyOf(r)) || [, ""])[1];
    const reach = V1.reachOf ? V1.reachOf(r.t) : 0;
    const kn = (n) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, "")}k` : String(n));
    const nPlan = r.picks ? r.picks.length : defaultPicks(l).length;
    const VAL = {
      what: r.name.trim() ? `${lvName} · ~${kn(reach)} users` : "Name, audience, size",
      when: r.nodate ? "No date yet" : r.picked ? fmtDay(parseISO(r.date)) : "Pick a day",
      plan: r.step >= 2 || r.picks ? plural(nPlan, "touchpoint") : "From the playbook",
      content: "Words and pictures",
    };
    const INTRO = {
      what: ["What are you launching?", "Name it, choose who gets it and how big it is. Together they set the plan."],
      when: ["When does it launch?", "Pick the day users get it. Every touchpoint's date counts back from here."],
      plan: ["What will users see?", `The playbook's touchpoints for a ${r.kind === "festival" ? "festival" : lvName.toLowerCase()}, on the day each reaches users. Keep what you need; each becomes a request for its team in Linear.`],
      content: ["What will it say?", "Write it once and every touchpoint starts from it. You can finish this after creating the launch."],
    };
    const nav = `<nav class="nl-steps" aria-label="Steps">${STEPS.map(([k, name], i) => `<button class="nl-step ${i === r.step ? "on" : ""} ${i < r.step ? "done" : ""}" data-act="v1Step" data-s="${i}" ${i > Math.max(r.step + 1, r.reached || 0) ? "disabled" : ""} aria-current="${i === r.step ? "step" : "false"}">
        <span class="nl-n">${i < r.step ? icon("check", 12) : i + 1}</span><span class="nl-sl"><b>${name}</b><span>${esc(VAL[k])}</span></span></button>`).join("")}</nav>`;
    const v2 = step === "what" && V1.whatV2 && S.whatV !== "current";
    const body = step === "what" ? (v2 ? V1.whatV2(r) : what(r)) : step === "when" ? when(r, l) : step === "plan" ? planStep(r, l) : V1.contentEditor(l, { later: true }) + (V1.finishCard ? V1.finishCard(r, l) : "");
    const [ttl, line] = INTRO[step];
    // Moving between steps follows Emergent's spatial rule: onward comes in from the right, back from the left.
    // Only on the draw where the step changed, so typing in a step never replays it.
    const dir = S.nlLast == null || S.nlLast === r.step ? "" : r.step > S.nlLast ? "fwd" : "back";
    S.nlLast = r.step;
    return `<div class="page v1p rqp nlp">
      <div class="nl-top">
        <div class="nl-tt"><span class="nl-ic">${esc(r.icon)}</span><span class="grow"><b class="ellipsis">${esc(r.name || "New launch")}</b><span>New launch · ${STEPS.length} steps</span></span><a class="btn sm ghost" href="#/launches">Cancel</a></div>
        ${nav}
      </div>
      <div class="nl-body ${dir ? `nl-in-${dir}` : ""}" data-step="${r.step}">
        <header class="nl-intro"><h1>${esc(ttl)}</h1><p>${esc(line)}</p></header>
        ${V1.nlTop ? V1.nlTop(step, r, l) : ""}
        ${body}
        ${V1.nlFaq ? V1.nlFaq(step) : ""}
      </div>
      <div class="rq-foot nl-foot"><span class="nl-fs">Step ${r.step + 1} of ${STEPS.length} · ${esc(STEPS[r.step][1])}</span><span class="grow"></span>${r.step ? `<button class="btn" data-act="v1Step" data-s="${r.step - 1}">Back</button>` : ""}<button class="btn primary" data-act="${last ? "v1ReqCreate" : "v1Next"}">${last ? "Create launch" : `Continue to ${STEPS[r.step + 1][1]}`}</button></div>
    </div>`;
  };

  /* Step 1, kept light: a name with its emoji (priority comes from the level, set in the playbook), the size in one row of short choices with one line on
     what it sets up (the detail lives in the playbook), and who it's for. */
  const LV_ALL = [["big", "Big launch", "A new product, or new revenue"], ["feature", "Feature", "A big upgrade, or something new to click"], ["improvement", "Improvement", "A small improvement or a fix"], ["festival", "Festival", "A season the product dresses up for"]];
  const lvKeyOf = (r) => (r.kind === "festival" ? "festival" : r.level || "feature");
  function sizeOf(lv) {
    const items = V1.pbLevelItems ? V1.pbLevelItems(lv) : [];
    const ix = { big: 0, feature: 1, improvement: 2 }[lv];
    const firsts = items.map((k) => { const t = KIT_TEMPLATE.find((x) => x.id === k.id); return lv === "festival" ? (FESTIVAL_KIT.find((f) => f.id === k.id) || k).before : t ? t.before[ix] : 0; }).filter((x) => x != null);
    return { n: items.length, teams: new Set(items.map((k) => k.owner)).size, first: Math.max(0, ...firsts), cps: V1.phases(lv).length };
  }
  V1.reqSize = (r) => sizeOf(lvKeyOf(r));
  V1.req = { LV_ALL, lvKeyOf, sizeOf, emojiPicker: (r) => emojiPicker(r) };
  function what(r) {
    const lv = lvKeyOf(r), sz = sizeOf(lv), [, lvName] = LV_ALL.find(([k]) => k === lv);
    const pickWhen = lv === "festival" ? "a season or event the product dresses up for" : LEVELS[lv].boxes.map((b) => b.replace(/^Or /, "").toLowerCase()).join(lv === "big" ? ", and " : ", or ");
    const lvBtn = ([k, name, line]) => { const z = sizeOf(k); return `<button class="lv3" data-act="v1ReqLevel" data-lv="${k}" aria-pressed="${lv === k}"><span class="lv3-h"><b>${name}</b><span class="lv3-n tnum">${z.n}</span></span><span class="lv3-l">${line}</span></button>`; };
    return `<section class="rq3 rq-cards">
      <div class="rq3-step"><div class="grow"><h2>What is it?</h2>
        <div class="rq-what">
          <div class="rq-emo"><button class="rq-icon" data-act="v1EmoOpen" aria-label="Change emoji" aria-expanded="${!!r.emo}">${esc(r.icon)}<span class="tip" role="tooltip">Change emoji</span></button>${r.emo ? emojiPicker(r) : ""}</div>
          <label class="field rq-name"><span class="fl">Name</span><input class="input" data-in="v1ReqName" maxlength="48" value="${esc(r.name)}" placeholder="Team workspaces"></label>
        </div></div></div>
      <div class="rq3-step"><div class="grow"><h2>How big is it?</h2>
        <div class="lv3s">${LV_ALL.map(lvBtn).join("")}</div>
        <p class="lv3-say">${lvName === "Improvement" ? "An" : "A"} ${esc(lvName)} is <b>${V1.prioOfLevel(lv)}</b> and gets <b>${sz.n} touchpoints</b> from ${sz.teams} teams, the first due ${sz.first} days before launch. Pick it when it's ${esc(pickWhen)}. <a href="#/playbook" data-act="v1ReqPb" data-lv="${lv}">See them in the playbook</a></p></div></div>
      <div class="rq3-step"><div class="grow"><h2>Who is it for?</h2><p class="muted rq-sub">Some choices add touchpoints; each says what it adds.</p>${V1.targetCards(r.t, "req")}</div></div>
    </section>`;
  }

  /* Changing a launch's size later is the same choice as in New launch: three short cards and one line. */
  const prevPlanEdit = MODALS.planEdit;
  MODALS.planEdit = (m) => {
    if (!isV1()) return prevPlanEdit(m);
    const e = S.planX.edit, l = launchById(e.id);
    if (l.kind === "festival") return prevPlanEdit(m);
    const lv = e.level || "feature", sz = sizeOf(lv), [, lvName] = LV_ALL.find(([k]) => k === lv);
    const card = ([k, name, line]) => { const z = sizeOf(k); return `<button class="lv3" data-act="planLevel" data-lv="${k}" aria-pressed="${lv === k}"><span class="lv3-h"><b>${name}</b><span class="lv3-n tnum">${z.n}</span></span><span class="lv3-l">${line}</span></button>`; };
    return `<div class="modal" role="dialog" aria-modal="true" aria-label="How big is it" style="width:min(720px,100%)">
      <div class="modal-head"><div><b>Day and size</b><span>${esc(l.name)} · the level decides which touchpoints it gets</span></div><button class="btn sm" data-act="closeModal">Close</button></div>
      <div class="modal-body"><label class="field" style="max-width:280px;margin-bottom:16px"><span class="fl">Launch day</span><input class="input" type="date" value="${e.date || ""}" data-in="planDate"></label>
        <div class="pe-best">${V1.bestBlock ? V1.bestBlock(l, e.date, "v1PeDay") : ""}</div>
        <div class="lv3s lv3s-3">${LV_ALL.filter(([k]) => k !== "festival").map(card).join("")}</div>
        <p class="lv3-say">${lvName === "Improvement" ? "An" : "A"} ${esc(lvName)} is <b>${V1.prioOfLevel(lv)}</b> and gets <b>${sz.n} touchpoints</b> from ${sz.teams} teams, the first due ${sz.first} days before launch.</p>
        <div class="row" style="justify-content:flex-end;gap:8px;margin-top:14px"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="planSave">Save</button></div></div></div>`;
  };

  ACT.v1PeDay = (el) => { S.planX.edit.date = el.dataset.iso; };
  // Typing a day redraws the dialog so the best-day card follows it.
  const prevPlanDate = IN.planDate;
  IN.planDate = (el) => { prevPlanDate(el); return isV1() && /^\d{4}-\d\d-\d\d$/.test(el.value); };

  /* The emoji picker: search, shuffle, groups with a strip to jump between them, and anything you type or paste. */
  const recent = () => (store.get("recentIcons") || []).filter((x) => typeof x === "string").slice(0, 12);
  function emojiPicker(r) {
    const q = (r.emoQ || "").trim().toLowerCase();
    const typed = q && !/[a-z0-9]/i.test(q) ? [...r.emoQ.trim()].slice(0, 2).join("") : "";
    const btn = (e) => `<button class="emp-e" data-act="v1EmoPick" data-i="${esc(e)}" aria-pressed="${r.icon === e}" aria-label="${esc(e)}">${e}</button>`;
    const groups = q && !typed ? [{ id: "found", name: "Results", list: V1.EMOJI.flatMap((c) => c.list.filter(([, w]) => w.includes(q) || c.name.toLowerCase().includes(q))) }]
      : [...(recent().length ? [{ id: "recent", name: "Recent", list: recent().map((e) => [e, ""]) }] : []), ...V1.EMOJI];
    return `<div class="emp" role="dialog" aria-label="Pick an emoji">
      <div class="emp-top"><label class="emp-q">${icon("search", 14)}<input data-in="v1EmoQ" value="${esc(r.emoQ || "")}" placeholder="Filter, or paste any emoji" aria-label="Filter emoji" autofocus></label>
        <button class="emp-ib" data-act="v1EmoShuffle" aria-label="Shuffle">${icon("shuffle", 16)}<span class="tip" role="tooltip">Shuffle</span></button></div>
      <div class="emp-list" data-scroll="emp">
        ${typed ? `<div class="emp-sec"><p class="emp-h">Use your own</p><div class="emp-grid">${btn(typed)}</div></div>` : ""}
        ${groups.map((c) => `<div class="emp-sec" id="emp-${c.id}"><p class="emp-h">${esc(c.name)}</p><div class="emp-grid">${c.list.map(([e]) => btn(e)).join("") || `<span class="faint">Nothing matches</span>`}</div></div>`).join("")}
      </div>
      ${q ? "" : `<div class="emp-nav">${recent().length ? `<button class="emp-ib" data-act="v1EmoJump" data-c="recent" aria-label="Recent">${icon("clock", 15)}<span class="tip" role="tooltip">Recent</span></button>` : ""}${V1.EMOJI.map((c) => `<button class="emp-ib" data-act="v1EmoJump" data-c="${c.id}" aria-label="${esc(c.name)}">${icon(c.ic, 15)}<span class="tip" role="tooltip">${esc(c.name)}</span></button>`).join("")}</div>`}
    </div>`;
  }
  ACT.v1EmoOpen = () => { S.req.emo = !S.req.emo; S.req.emoQ = ""; };
  IN.v1EmoQ = (el) => { S.req.emoQ = el.value; return true; };
  const pickEmoji = (e) => { S.req.icon = e; S.req.emo = false; store.set("recentIcons", [e, ...recent().filter((x) => x !== e)].slice(0, 12)); };
  ACT.v1EmoPick = (el) => pickEmoji(el.dataset.i);
  ACT.v1EmoShuffle = () => { const pool = V1.EMOJI_ALL.filter((x) => x !== S.req.icon); pickEmoji(pool[Math.floor(Math.random() * pool.length)]); };
  ACT.v1EmoJump = (el) => { const sec = document.getElementById(`emp-${el.dataset.c}`), list = document.querySelector(".emp-list"); if (sec && list) list.scrollTop = sec.offsetTop - list.offsetTop; return false; };
  // Click outside or press Escape: the picker closes.
  // Closed in place, without a redraw, so the click that closed it still lands where it was aimed.
  document.addEventListener("pointerdown", (e) => { if (S.req && S.req.emo && !e.target.closest(".rq-emo")) { S.req.emo = false; document.querySelector(".emp")?.remove(); } });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && S.req && S.req.emo) { S.req.emo = false; render(); } });

  // What the day check needs about the picked day: who else is on it, festivals near it, two free days if it's
  // taken, and how many things couldn't be ready. Shared with the steps-on-the-left layout, which shows the
  // verdict beside the calendar instead of under it.
  function dayArgs(r, l) {
    const sel = r.nodate || !r.picked ? null : r.date, d = sel ? parseISO(sel) : null;
    const others = d ? V1.onDay(d, "__req") : [];
    const near = d ? V1.datedNear(d, 7).filter((f) => r.t.regions.includes("Global") || f.where === "Everywhere" || r.t.regions.some((g) => f.where.includes(g))) : [];
    const free = [];
    if (others.length) for (let i = 1; free.length < 2 && i < 10; i++) for (const s of [i, -i]) { const x = addDays(d, s); if (daysFrom(TODAY, x) > 0 && !V1.onDay(x, "__req").length && !V1.festOn(x).length && x.getDay() % 6 && free.length < 2) free.push(x); }
    const late = d ? V1.allItems(l).filter((k) => !k.optional && !V1.feasible(k)).length : 0;
    return { sel, d, others, near, late, free };
  }
  function when(r, l) {
    const month = parseISO(r.month), { sel, d, others, near, late, free } = dayArgs(r, l);
    return `<div class="wh">
      <section class="card wh-cal" id="n3a-day">
        <div class="ch"><h2 class="vc-title sm"><b>${MON_LONG[month.getMonth()]}</b> ${month.getFullYear()}</h2><div class="row" style="gap:6px"><label class="check"><input type="checkbox" data-in="v1ReqNoDate" ${r.nodate ? "checked" : ""}><span>No date yet</span></label>
          <button class="btn sm icon" style="width:30px" data-act="v1ReqMonth" data-by="-1" aria-label="Previous month">${icon("chevL", 16)}</button><button class="btn sm icon" style="width:30px" data-act="v1ReqMonth" data-by="1" aria-label="Next month">${icon("chevR", 16)}</button></div></div>
        <div class="vc-body">${V1.monthGrid(month, { pick: true, selected: sel, exclude: "__req" })}</div>
        <div class="vc-key"><span><span class="tile sm">📣</span>A launch that day</span><span><i class="kf"></i>Festival</span><span><i class="ke"></i>Our event</span><span><i class="kq"></i>Quiet day</span><span><i class="kc"></i>Two launches</span></div>
      </section>
      <section class="card wh-day">
        ${V1.dayVerdict ? V1.dayVerdict(r, l, { d, others, near, late, free }) : ""}
      </section>
    </div>`;
  }

  // The plan, shown the way Manage shows its Usage table: one card, a header with the count and the view, then
  // the touchpoints as rows grouped by stage (a switch, the name and what it is, where it shows, the day on the
  // right). The timeline is the same plan seen by day, one click away instead of always taking the room.
  function planStep(r, l) {
    const all = V1.allItems(l), picks = new Set(r.picks || defaultPicks(l));
    const picked = all.filter((k) => picks.has(k.id));
    const teams = new Set(picked.map((k) => k.owner)).size;
    const view = r.planView === "timeline" ? "timeline" : "list";
    const WHY = { "Staged rollout": "Because it rolls out", Mobile: "Because it's on mobile", "Paid plans only": "Because it's for paid plans", Regional: "Because it's regional" };
    const row = (k) => {
      const on = picks.has(k.id), ok = V1.feasible(k), c = V1.cat(k), w = V1.WHERE[c.where];
      const dt = V1.outDate(l, k);
      const tag = k.optional ? "Optional" : k.why ? (WHY[k.why] || V1.whyAsked(l, k)) : "";
      return `<div class="nl-row ${on ? "on" : ""} ${ok ? "" : "late"}">
        <label class="sw" title="${on ? "In the plan" : "Not in the plan"}"><input type="checkbox" role="switch" data-in="v1Pick" data-i="${k.id}" ${on ? "checked" : ""} aria-label="Keep ${esc(k.name)}"><i></i></label>
        <div class="nl-rm"><b>${esc(k.name)}${tag ? `<span class="nl-tag">${esc(tag)}</span>` : ""}</b>
          <span>${icon(w.icon, 13)} ${esc(w.name)} · ${esc(k.owner)}${ok ? "" : ` · <em>Too late: needed ${fmtDay(k.due)}</em>`}</span></div>
        <div class="nl-rd tnum"><b>${dt ? fmtDay(dt) : esc(V1.outLabel(l, k))}</b><span>${c.out === 0 ? "Launch day" : `${Math.abs(c.out)} day${Math.abs(c.out) > 1 ? "s" : ""} ${c.out < 0 ? "before" : "after"}`}</span></div>
        <button class="btn sm ghost icon" data-act="v1PkPv" data-i="${k.id}" aria-label="Preview ${esc(k.name)}">${icon("eye", 15)}<span class="tip" role="tooltip">Preview</span></button>
      </div>`;
    };
    const groups = V1.planGroups(all, l).map(([, name, ks]) => `<div class="nl-gh"><span>${esc(name)}</span><span class="tnum">${ks.filter((k) => picks.has(k.id)).length} of ${ks.length}</span></div>${ks.slice().sort((a, b) => V1.cat(a).out - V1.cat(b).out).map(row).join("")}`).join("");
    return `<div class="nl-split"><section class="nl-card nl-plan">
      <div class="nl-cardh">
        <div><b class="nl-big tnum">${picked.length}</b><span class="nl-sub">touchpoints for ${plural(teams, "team")}, of ${all.length} in the playbook</span></div>
        <span class="grow"></span>
        <button class="btn sm ghost" data-act="v1PickReset">Playbook's plan</button>
      </div>
      <div class="nl-table">${groups}</div>
    </section>${V1.nlPlanSide ? V1.nlPlanSide(r, l, picked) : ""}</div>`;
  }
  ACT.v1PlanView = (el) => { S.req.planView = el.dataset.v; };

  /* Steps */
  const check = () => { if (!S.req.name.trim()) { toast("Give it a name first"); setTimeout(() => document.querySelector('[data-in="v1ReqName"]')?.focus()); return false; } return true; };
  ACT.v1Next = () => {
    const r = S.req;
    if (r.step === 0 && !check()) return;
    if (r.step === 1 && !r.nodate && !r.picked) { toast("Pick a day on the calendar, or tick No date yet"); return; }
    if (r.step === 1 && !r.nodate && V1.onDay(parseISO(r.date), "__req").length && !r.sameDay) { toast("Keep the day or pick another one"); return; }
    if (r.step === 1 && !r.picks) r.picks = defaultPicks(draft());
    r.step = Math.min(STEPS.length - 1, r.step + 1);
    document.querySelector(".main")?.scrollTo(0, 0);
  };
  ACT.v1Step = (el) => { const s = Number(el.dataset.s); if (s > 0 && !check()) return; if (s >= 2 && !S.req.nodate && !S.req.picked) { toast("Pick a day on the calendar, or tick No date yet"); return; } if (s >= 2 && !S.req.picks) S.req.picks = defaultPicks(draft()); S.req.step = s; };
  IN.v1ReqName = (el) => { S.req.name = el.value; return true; };
  IN.v1ReqNoDate = (el) => { S.req.nodate = el.checked; S.req.picks = null; return true; };
  ACT.v1ReqLevel = (el) => { const v = el.dataset.lv; if (v === "festival") S.req.kind = "festival"; else { S.req.kind = "feature"; S.req.level = v; } S.req.manual = true; S.req.picks = null; };
  ACT.v1ReqKind = (el) => { S.req.kind = el.dataset.k; S.req.picks = null; };
  ACT.v1ReqIcon = (el) => { S.req.icon = el.dataset.i; };
  ACT.v1ReqPb = (el) => { S.pbLevel = el.dataset.lv; location.hash = "#/playbook"; };
  ACT.v1ReqMonth = (el) => { const m = parseISO(S.req.month); S.req.month = toISO(new Date(m.getFullYear(), m.getMonth() + Number(el.dataset.by), 1)); };
  ACT.v1PickDay = (el) => {
    const r = S.req, iso = el.dataset.iso;
    if (!r || parseRoute().name !== "new") return false;
    r.date = iso; r.nodate = false; r.picked = true; r.sameDay = false; r.picks = null;
    const d = parseISO(iso); r.month = toISO(new Date(d.getFullYear(), d.getMonth(), 1));
  };
  ACT.v1Same = () => { S.req.sameDay = !S.req.sameDay; };
  // The pieces the four-step flow (v1zz-nl3.js) reuses as they are: the calendar step, the playbook's picks, the draft.
  V1.reqParts = { plan: (r, l) => planStep(r, l), when: (r, l) => when(r, l), dayArgs: (r, l) => dayArgs(r, l), defaultPicks: (l) => defaultPicks(l), draft: () => draft(), check: () => check() };
  IN.v1Pick = (el) => { const r = S.req, set = new Set(r.picks || defaultPicks(draft())); if (el.checked) set.add(el.dataset.i); else set.delete(el.dataset.i); r.picks = [...set]; return true; };
  /* The large preview of one touchpoint, with the same facts and a keep or drop button. */
  ACT.v1PkPv = (el) => { S.pkPv = el.dataset.i; S.modal = { kind: "v1PkPv" }; };
  MODALS.v1PkPv = () => {
    const l = draft(), k = V1.allItems(l).find((x) => x.id === S.pkPv); if (!k) return "";
    const c = V1.cat(k), ms = V1.momentsOf ? V1.momentsOf(k) : [], m = ms.find((x) => x.id === S.pkPvM) || ms[0];
    const on = new Set(S.req.picks || defaultPicks(l)).has(k.id);
    const frame = m && window.pvFrame ? window.pvFrame(l, m) : window.pvGeneric ? window.pvGeneric(l, c.where, { title: k.name, body: c.what }) : "";
    return `<div class="modal pkm" role="dialog" aria-modal="true" aria-label="${esc(k.name)}" style="width:min(980px,100%)">
      <div class="modal-head"><div><b>${esc(k.name)}</b><span>${esc(c.what || "")}</span></div><button class="btn sm" data-act="closeModal">Close</button></div>
      <div class="modal-body pkm-body">
        ${ms.length > 1 ? `<div class="pbv-tabs hscroll">${ms.map((x) => `<button class="chip-btn" data-act="v1PkPvM" data-m="${x.id}" aria-pressed="${x.id === m.id}">${icon(WHERE[x.where].icon, 12)} ${esc(x.name)}</button>`).join("")}</div>` : ""}
        <div class="pbv-frame">${frame}</div>
        <p class="faint pkm-cap">${esc(V1.WHERE[c.where].name)}${m ? ` · ${esc(m.when)} · ${esc(m.who)}` : ""} · reaches users ${esc(V1.outLabel(l, k))} · ${esc(k.owner)}</p>
        <div class="row pkm-acts"><span class="grow"></span><button class="btn ${on ? "" : "primary"}" data-act="v1PkToggle" data-i="${k.id}">${on ? "Drop from plan" : "Keep in plan"}</button></div>
      </div></div>`;
  };
  ACT.v1PkPvM = (el) => { S.pkPvM = el.dataset.m; };
  ACT.v1PkToggle = (el) => { const r = S.req, set = new Set(r.picks || defaultPicks(draft())); set.has(el.dataset.i) ? set.delete(el.dataset.i) : set.add(el.dataset.i); r.picks = [...set]; S.modal = null; };
  ACT.v1PickReset = () => { S.req.picks = defaultPicks(draft()); };
  ACT.v1PickNone = () => { S.req.picks = []; };

  ACT.v1ReqCreate = () => {
    const r = S.req;
    if (!check()) return;
    const id = r.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" + (LAUNCHES.length + 1);
    const l = { id, name: r.name.trim(), icon: r.icon, kind: r.kind, level: r.kind === "festival" ? "festival" : r.level, date: r.nodate ? null : r.date, time: r.nodate ? null : r.time || "10:00", tz: r.nodate ? null : r.tz || "IST",
      festival: r.name.trim().replace(/ on Emergent$/, ""), planned: { sprint: 27, on: fmtDM(TODAY) } };
    LAUNCHES.push(l);
    S.target[id] = JSON.parse(JSON.stringify(r.t));
    S.pick[id] = new Set(r.picks || defaultPicks(draft()));
    S.copy[id] = { ...(S.copy.__req || {}) };
    for (const [k, v] of Object.entries(S.kitX.fields)) if (k.startsWith("__req:")) { S.kitX.fields[id + k.slice(5)] = v; delete S.kitX.fields[k]; }
    l.custom = true;
    if (S.pics.__req) S.pics[id] = S.pics.__req;
    S.prio.p[id] = V1.prioOfLevel(lvKeyOf(r)); S.prio.order.push(id);
    const n = kitFor(l).length;
    V1.logOf(l).push({ ...V1.actor(), what: `Created the launch with ${plural(n, "touchpoint")}: ${V1.targetLine(r.t)}`, why: "New launch" });
    if (V1.levelLog) V1.levelLog(r, l);
    if (r.sameDay) V1.logOf(l).push({ ...V1.actor(), what: `Kept ${fmtDay(parseISO(r.date))}, the same day as another launch`, why: "" });
    S.req = fresh(); delete S.copy.__req; delete S.pics.__req; delete S.pick.__req;
    toast(`${l.name} created · ${n} touchpoints sent to their teams in Linear`);
    go(`#/l/${id}/plan`);
    return false;
  };
})();
