/* Launch day rules: what the launch-day card checks and how the day we suggest is picked. They live in the
   playbook, next to the touchpoints, and editors change them there (Edit view): switch a rule off, change its
   window, pick the good weekdays, say how far ahead to look. Everyone else reads them. One set for every launch. */
(() => {
  const DEF = {
    oneADay: { on: true },
    festival: { on: true, days: 3 },
    events: { on: true, days: 3 },
    quiet: { on: true },
    leadTime: { on: true },
    weekend: { on: true },
    weekdays: { on: true, days: [2, 3, 4] },
    suggest: { on: true, ahead: 60, alts: 2 },
  };
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const load = () => { const s = store.get("dayRules") || {}; const out = clone(DEF); for (const k of Object.keys(DEF)) if (s[k]) Object.assign(out[k], s[k]); return out; };
  S.dayRules = load();
  V1.dayRulesDef = () => clone(DEF);
  const save = () => store.set("dayRules", S.dayRules);
  V1.dayRule = (k) => S.dayRules[k] || DEF[k];
  const edited = (k) => JSON.stringify(S.dayRules[k]) !== JSON.stringify(DEF[k]);
  const DOW_S = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const days = (n) => `${n} day${n === 1 ? "" : "s"}`;

  /* Each rule: its name, what it does in plain words (with its values), and its controls when editing. */
  const RULES = [
    { k: "oneADay", name: "One launch a day", say: () => "Two launches on one day are flagged red, with the choice to keep both or move to a free day." },
    { k: "quiet", name: "Quiet days", say: () => "No launch on a day set as a quiet day on the calendar. Those days are flagged red and never suggested." },
    { k: "leadTime", name: "Time to get ready", say: () => "Every team gets its usual time. A day too soon for some touchpoints is flagged red." },
    { k: "festival", name: "Festivals nearby", say: (r) => `A festival within ${days(r.days)} of the day is a caution: festival weeks are busy for messages.`, ctl: "days" },
    { k: "events", name: "Our events nearby", say: (r) => `One of our events or PR moments within ${days(r.days)} is a caution, so launches don't compete with it.`, ctl: "days" },
    { k: "weekend", name: "Avoid weekends", say: () => "A Saturday or Sunday is a caution: fewer people are around to notice." },
    { k: "weekdays", name: "Best days of the week", say: (r) => `Suggestions prefer ${r.days.length ? r.days.map((d) => DOW_S[d]).join(", ") : "any day"}.`, ctl: "dow" },
    { k: "suggest", name: "Suggest a better day", say: (r) => `When there's a better day, it's suggested with ${r.alts === 1 ? "one more option" : `${r.alts} more options`}, looking up to ${r.ahead} days ahead.`, ctl: "suggest" },
  ];

  const stepper = (k, f, v, min, max) => `<span class="dr-step" role="group" aria-label="Days"><button data-act="v1DrNum" data-k="${k}" data-f="${f}" data-by="-1" ${v <= min ? "disabled" : ""} aria-label="Fewer">${icon("minus", 14)}</button><b class="tnum">${days(v)}</b><button data-act="v1DrNum" data-k="${k}" data-f="${f}" data-by="1" ${v >= max ? "disabled" : ""} aria-label="More">${icon("plus", 14)}</button></span>`;
  const seg = (k, f, v, opts, label) => `<span class="seg" role="group" aria-label="${label}">${opts.map(([x, t]) => `<button data-act="v1DrSet" data-k="${k}" data-f="${f}" data-v="${x}" aria-pressed="${v === x}">${t}</button>`).join("")}</span>`;
  const controls = (rule, r) => {
    if (rule.ctl === "days") return `<div class="dr-ctl"><span class="dr-cl">Within</span>${stepper(rule.k, "days", r.days, 1, 14)}</div>`;
    if (rule.ctl === "dow") return `<div class="dr-ctl dr-dow">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<button class="n3-chip ${r.days.includes(d) ? "on" : ""}" role="checkbox" aria-checked="${r.days.includes(d)}" data-act="v1DrDow" data-d="${d}"><span class="nl-box ${r.days.includes(d) ? "on" : ""}" aria-hidden="true">${r.days.includes(d) ? icon("check", 12) : ""}</span><span>${DOW_S[d]}</span></button>`).join("")}</div>`;
    if (rule.ctl === "suggest") return `<div class="dr-ctl"><span class="dr-cl">Look ahead</span>${seg("suggest", "ahead", r.ahead, [[30, "30 days"], [60, "60 days"], [90, "90 days"]], "Look ahead")}<span class="dr-cl">Other options</span>${seg("suggest", "alts", r.alts, [[1, "1"], [2, "2"], [3, "3"]], "Other options")}</div>`;
    return "";
  };

  V1.dayRulesPage = () => {
    const can = V1.canEditRules();
    const any = RULES.some((x) => edited(x.k));
    return `<section class="card dr">
      <div class="dr-h"><span class="grow"><b>Launch day rules</b><span>What the launch-day card checks, and how the day we suggest is picked. One set for every launch.</span></span>
        ${can && any ? `<button class="btn sm" data-act="v1DrReset">Reset to defaults</button>` : ""}</div>
      <ul class="dr-list">${RULES.map((rule) => { const r = S.dayRules[rule.k];
        return `<li class="dr-r ${r.on ? "" : "off"}">
          <span class="grow"><span class="dr-t"><b>${rule.name}</b>${edited(rule.k) ? `<span class="chip pb2-ed">Edited</span>` : ""}${r.on ? "" : `<span class="dr-offl">Off</span>`}</span><span class="dr-s">${rule.say(r)}</span>
            ${can && r.on && rule.ctl ? controls(rule, r) : ""}</span>
          ${can ? `<label class="sw"><input type="checkbox" role="switch" data-in="v1DrOn" data-k="${rule.k}" ${r.on ? "checked" : ""} aria-label="${rule.name}"><i></i></label>` : ""}
        </li>`; }).join("")}</ul>
      ${can ? "" : `<p class="dr-note">${V1.canAdminPb && V1.canAdminPb() ? "Switch to Edit to change these." : "Only playbook admins can change these."}</p>`}
    </section>`;
  };
  IN.v1DrOn = (el) => { S.dayRules[el.dataset.k].on = el.checked; save(); return true; };
  ACT.v1DrNum = (el) => { const r = S.dayRules[el.dataset.k], f = el.dataset.f; r[f] = Math.max(1, Math.min(14, r[f] + Number(el.dataset.by))); save(); };
  ACT.v1DrSet = (el) => { S.dayRules[el.dataset.k][el.dataset.f] = Number(el.dataset.v); save(); };
  ACT.v1DrDow = (el) => { const r = S.dayRules.weekdays, d = Number(el.dataset.d); r.days = r.days.includes(d) ? r.days.filter((x) => x !== d) : [...r.days, d].sort(); save(); };
  ACT.v1DrReset = () => { S.dayRules = clone(DEF); save(); toast("Launch day rules are back to the defaults"); };

  /* The playbook gets two tabs: its touchpoints, as before, and these rules. #/playbook/rules opens the rules. */
  const base = SCREENS.playbook;
  SCREENS.playbook = (r) => {
    if (!isV1()) return base(r);
    const onRules = r.sub === "rules";
    const tabs = `<nav class="vt pb-tabs" aria-label="Playbook">${[["#/playbook", "Touchpoints", !onRules], ["#/playbook/rules", "Launch day rules", onRules]].map(([h, t, on]) => `<a href="${h}" ${on ? 'aria-current="page"' : ""}>${t}</a>`).join("")}</nav>`;
    if (!onRules) return base(r).replace('<div class="pb2-bar">', `${tabs}<div class="pb2-bar">`);
    return `<div class="page v1p">
      ${V1.head({ title: "The playbook", meta: "The rules every launch's plan is made from.", action: V1.pbModeBar ? V1.pbModeBar() : "" })}
      ${tabs}${V1.dayRulesPage()}</div>`;
  };
})();
