/* ── The playbook, cleaned up (14 Dec) ──
   One page: pick a size, then read its launch from the first kickoff to what we learned. Everything is on one of two
   tracks. External is what users see; internal is what the teams do to get there. They sit side by side on the same
   stages, each with its own colour, icon and column, and the switch at the top shows one or both.
   What changed from the old list: pieces that told the same story are one (teaser card and email; the New label and its
   tip; next step and cross-sell; a festival's three kinds of wording), what only some launches need is listed apart,
   and the team's work (kickoffs, UAT, beta, sign-offs) is in the playbook for the first time, from the team's
   "Stages of launch" sheet. The days on the internal track are suggestions until the team sets them.
   Connected the same day: every launch made from now on gets this list, and "Set the rules" changes it here too.
   Later that day the doc came back as the page, and this look moved to Set the rules (pbset).
   ⌘K › The playbook › Explainer › Two tracks shows this one. Playground only. */
(() => {
  if (typeof isV1 !== "function") return;
  const was = store.get("pbGuide");
  S.pbGuide = ["tracks", "guide", "steps"].includes(was) ? was : "article"; // the doc is the page again (14 Dec, later)
  S.pcSize = ["big", "feature", "improvement", "festival"].includes(store.get("pcSize")) ? store.get("pcSize") : "big";
  S.pcTrack = ["ext", "int"].includes(store.get("pcTrack")) ? store.get("pcTrack") : "both";
  S.pcOpen = "";
  const setting = () => S.pbSet && (V1.role ? V1.role() === "admin" : true);
  const on = (r) => isV1() && S.pbProc !== "built" && S.pbGuide === "tracks" && !(r && r.sub) && !setting();

  /* What to pick a size for. The lists, their days and their teams come from v1playbook.js, with the team's own rules on
     top, so this page, New launch and every new plan always say the same thing. */
  const WHEN = {
    big: ["All of these", ["A new product, or adds revenue directly", "A fixed launch date, reaching everyone within two weeks", "The team is aligned"]],
    feature: ["Any of these", ["A major improvement or revamp", "Something new people can click: a button, menu, setting or page"]],
    improvement: ["Any of these", ["A small improvement", "A bug fix"]],
    festival: ["", ["A big day people already celebrate, like Christmas or Black Friday"]],
  };
  const NEED = { Mobile: "It's on mobile", "Paid plans only": "Only paid plans get it", Regional: "It goes out in chosen regions" };
  const ALWAYS = [
    ["int", "Post progress in the launch channel", "Each stage reached, each task done, and a gentle nudge when someone is blocked."],
    ["int", "Every meeting leaves notes", "Set the context first, record it, then post the notes and who does what in Slack. Keep the mood high, true and actionable."],
    ["ext", "Nobody hears about what they can't use", "Until everyone has it, only the people who do hear about it. Public posts wait for General Access."],
    ["ext", "One launch message a day, three a week", "The rest wait in a queue, and the weekly summary catches what's left."],
    ["ext", "It stops once it's done its job", "Used it, reached its success, or dismissed it: nothing about it shows again."],
  ];
  const MEASURE = [["Knows what it does", "7 days"], ["Tried it", "24 hours and 7 days"], ["Reached its success", "14 days"], ["Came back", "14 days"]];

  const NAMES = { big: "Big launch", feature: "Feature", improvement: "Improvement", festival: "Festival" };
  const TR = V1.TRACK, tag = V1.trackTag, bare = (t) => String(t || "").replace(/\.$/, "");
  const main = (size) => V1.pbLevelItems(size).filter((k) => !k.optional);
  V1.pcCounts = (size) => { const ks = main(size), n = ks.filter(V1.isInt).length; return { ext: ks.length - n, int: n }; };

  const row = (k) => {
    const t = V1.trackOf(k), c = V1.cat(k), it = V1.pbItem(k.id) || k, key = `${t}-${k.id}`, open = S.pcOpen === key, fest = S.pcSize === "festival";
    const day = c.out === 0 && fest ? "On the day" : V1.outWords(k, c.out);
    const who = t === "int" ? it.people || k.owner : k.owner;
    const facts = t === "ext" ? [["Where", (V1.WHERE[c.where] || {}).name], ["Made by", k.owner], ["Ready by", V1.dueWords(k)]] : [["Led by", k.owner], ["Who's in it", it.people], ["Done when", it.done], ["In Slack", it.slack]];
    return `<div class="pc-i ${t}${open ? " open" : ""}"><button class="pc-b" data-act="pcOpen" data-k="${key}" aria-expanded="${open}" aria-label="${esc(`${TR[t][0]}: ${k.name}, ${day}`)}">
      <span class="pc-ic">${icon(it.ic || (V1.WHERE[c.where] || V1.WHERE.home).icon, 16)}</span>
      <span class="pc-tx"><b>${esc(k.name)}</b><span>${esc(bare(c.what))}</span><span class="pc-mt">${esc(day)} · ${esc(who)}</span></span>
      <span class="pc-ch">${icon("chevD", 14)}</span></button>
      ${open ? `<dl class="pc-dl">${facts.filter(([, b]) => b).map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join("")}</dl>` : ""}</div>`;
  };
  const page = () => {
    const size = S.pcSize, W = WHEN[size], tr = S.pcTrack, n = V1.pcCounts(size), lanes = tr === "both" ? ["ext", "int"] : [tr];
    const ks = main(size), of = (id, t) => ks.filter((k) => V1.cat(k).phase === id && V1.trackOf(k) === t).sort((a, b) => V1.cat(a).out - V1.cat(b).out);
    const stages = V1.phases(size).map(([id, name, c]) => ({ name, note: c.note, early: c.day == null || c.day < 0, ext: of(id, "ext"), int: of(id, "int") })).filter((s) => lanes.some((t) => s[t].length));
    const seg = (act, cur, opts, label) => `<div class="seg" role="group" aria-label="${label}">${opts.map(([v, w]) => `<button data-act="${act}" data-v="${v}" aria-pressed="${cur === v}">${w}</button>`).join("")}</div>`;
    const need = (k) => { const it = V1.pbItem(k.id) || k; return it.need || NEED[k.why] || "Added by hand"; };
    const extra = size === "festival" ? [] : V1.pbLevelAll(size).filter((k) => !ks.some((x) => x.id === k.id));
    const some = extra.filter((k) => lanes.includes(V1.trackOf(k))), rules = ALWAYS.filter((s) => lanes.includes(s[0]));
    const num = (t) => `<span class="pc-n tnum">${n[t]}</span>`;
    const none = (s, t) => `<p>${t === "int" ? "No team step" : s.early ? "Users see nothing yet" : "Nothing new for users"}</p>`;
    return `<div class="page v1p pc-page">
      <div class="lx-top pc-top">${V1.head({ title: "The playbook", status: V1.st ? V1.st("Work in progress", "warn") : "", meta: "Every new launch gets this plan, on two tracks: what users see, and what the teams do to get there" })}
        <div class="pc-bar">${seg("pcSize", size, Object.entries(NAMES), "Launch size")}${seg("pcTrack", tr, [["both", "Both"], ["ext", `<i class="pc-dot ext"></i>External${num("ext")}`], ["int", `<i class="pc-dot int"></i>Internal${num("int")}`]], "Track")}</div></div>
      <section class="pc-when"><b>Pick ${NAMES[size]} for</b><span>${W[0] ? `${W[0]}: ` : ""}${W[1].map(esc).join(" · ")}</span></section>
      <section class="card pc-card ${tr === "both" ? "two" : "one"}" aria-label="${NAMES[size]}, stage by stage">
        <div class="pc-r pc-h"><span></span>${lanes.map((t) => `<div class="pc-lh ${t}"><span class="pc-ic">${icon(TR[t][2], 16)}</span><span class="pc-tx"><b>${TR[t][0]}</b><span>${TR[t][1]}</span></span></div>`).join("")}</div>
        ${stages.map((s) => `<div class="pc-r"><div class="pc-s"><h2>${esc(s.name)}</h2><span>${esc(bare(s.note))}</span></div>
          ${lanes.map((t) => `<div class="pc-l ${t}${s[t].length ? "" : " none"}">${s[t].length ? `${tr === "both" ? `<div class="pc-mtag">${tag(t)}</div>` : ""}${s[t].map(row).join("")}` : none(s, t)}</div>`).join("")}</div>`).join("")}
      </section>
      ${lanes.includes("int") ? `<p class="pc-note">The days on the internal track are suggestions, until the team sets them.</p>` : ""}
      ${some.length ? `<section class="pc-sec"><h2>Only when it's needed</h2><p>Not in every plan. These join when the launch calls for them.</p><div class="card pc-list">${some.map((k) => `<div class="pc-li"><span class="pc-tx"><b>${esc(k.name)}</b><span>${esc(need(k))}</span></span><span class="pc-who">${esc(k.owner)}</span>${tag(V1.trackOf(k))}</div>`).join("")}</div></section>` : ""}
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
