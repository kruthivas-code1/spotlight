/* Who a launch reaches, and whether two launches reach the same people (27 Nov).
   "One launch a day" is about one person hearing two launches on one day. Two launches on a day that go to
   different people (other plans, another platform, other regions) never meet, so they don't clash. A first
   rollout reaches a share of people, so two launches where either is a rollout can share a day: at most that
   share hears both. Only a full overlap (everyone in one also gets the other) is still a clash.
   Shares are what New launch asks (Everyone, or 1/16, 1/4, 1/2 first); there are no made-up population numbers,
   so a share is an upper bound, said as "at most". */
(() => {
  if (typeof V1 === "undefined") return;
  const FR = { "1/16": 1 / 16, "1/4": 1 / 4, "1/2": 1 / 2 };
  const ALL = { aud: "all", rollout: "1/16", plans: ["free", "pro", "teams"], plat: ["web"], regions: ["Global"] };
  V1.audOf = (l) => {
    if (!l) return ALL;
    const t = l.id === "__req" && S.req && S.req.t ? S.req.t : l.t && l.t.plans ? l.t : V1.target ? V1.target(l) : ALL;
    return { ...ALL, ...t };
  };
  V1.audShare = (t) => (t.aud === "rollout" ? FR[t.rollout] || 1 : 1);
  const pc = (x) => `${Math.max(1, Math.round(x * 100))}%`;
  V1.audPc = pc;
  V1.audPct = (t) => pc(V1.audShare(t));
  // What two launches have in common, and in words.
  V1.audOverlap = (a, b) => {
    const ta = V1.audOf(a), tb = V1.audOf(b);
    const plans = ta.plans.filter((x) => tb.plans.includes(x)), plat = ta.plat.filter((x) => tb.plat.includes(x));
    const ga = ta.regions.includes("Global"), gb = tb.regions.includes("Global");
    const regions = ga ? tb.regions : gb ? ta.regions : ta.regions.filter((x) => tb.regions.includes(x));
    if (!plans.length) return { kind: "none", share: 0, why: `Different plans: ${b.name} is for ${tb.plans.map((p) => V1.PLANS[p]).join(" and ")}` };
    if (!plat.length) return { kind: "none", share: 0, why: `Different platforms: ${b.name} is on ${tb.plat.map((p) => V1.PLATFORMS[p]).join(" and ")}` };
    if (!regions.length) return { kind: "none", share: 0, why: `Different regions: ${b.name} is for ${tb.regions.join(", ")}` };
    const fa = V1.audShare(ta), fb = V1.audShare(tb);
    if (fa < 1 || fb < 1) { const r = fb <= fa ? [b, tb] : [a, ta];
      return { kind: "part", share: Math.min(fa, fb), why: `${r[0].name} goes to ${r[1].rollout} first, so at most ${pc(Math.min(fa, fb))} get both` }; }
    // Everyone both reach: the same people; when one is narrower (Pro and Teams only, US only), say who.
    const narrow = [plans.length < 3 ? plans.map((p) => V1.PLANS[p]).join(" and ") : "", plat.length < 2 && (ta.plat.length > 1 || tb.plat.length > 1) ? V1.PLATFORMS[plat[0]] : "", regions.includes("Global") ? "" : regions.join(", ")].filter(Boolean).join(" · ");
    return { kind: "full", share: 1, who: narrow, why: narrow ? `${narrow} users get both` : "The same people get both" };
  };
  V1.audClash = (a, b) => V1.audOverlap(a, b).kind === "full";
  // A launch's audience in a few words, for chips and hover cards.
  V1.audWords = (l) => {
    const t = V1.audOf(l);
    return [t.aud === "rollout" ? `${t.rollout} first` : "Everyone", t.plans.length === 3 ? "" : t.plans.map((p) => V1.PLANS[p]).join(" and "), t.plat.length === 2 ? "" : t.plat.map((p) => V1.PLATFORMS[p]).join(""), t.regions.includes("Global") ? "" : t.regions.join(", ")].filter(Boolean).join(" · ");
  };

  /* New launch › Launch day: only a full overlap is a clash; the rest is said, kindly. */
  if (V1.reqParts && V1.reqParts.dayArgs) {
    const da = V1.reqParts.dayArgs;
    V1.reqParts.dayArgs = (r, l) => {
      const a = da(r, l), me = l && l.id ? l : { id: "__req", name: (r && r.name) || "This launch" };
      const meet = (a.others || []).map((g) => ({ g, o: V1.audOverlap(me, g) }));
      return { ...a, others: meet.filter((x) => x.o.kind === "full").map((x) => x.g), apart: meet.filter((x) => x.o.kind !== "full") };
    };
  }
  if (V1.dayVerdict) {
    const dv = V1.dayVerdict;
    V1.dayVerdict = (r, l, args) => {
      const out = dv(r, l, args), ap = (args && args.apart) || [];
      if (!ap.length) return out;
      const li = ap.map(({ g, o }) => `<li class="dv-c ${o.kind === "part" ? "warn" : "ok"}"><span class="dv-ci">${icon(o.kind === "part" ? "clock" : "check", 13)}</span><span class="grow"><b>${esc(g.name)} launches that day too</b><span>${esc(o.why)}</span></span></li>`).join("");
      return out.replace("Nothing else launches that day", "No one gets two launches that day").replace('<ul class="dv-cs">', `<ul class="dv-cs">${li}`);
    };
  }

  /* The message budget: a person is a plan, a platform, a region, and whether they're in first rollouts. Every
     message says who it reaches, so a crowded day can be read for who actually gets it. */
  S.mb2 ||= {};
  S.mb2.plat ||= "web"; S.mb2.region ||= "US"; if (S.mb2.roll == null) S.mb2.roll = true;
  if (V1.msgsFor) {
    const mf = V1.msgsFor;
    V1.msgsFor = (plan, early) => mf(plan, early).filter((m) => {
      const t = V1.audOf(m.l);
      if (!t.plat.includes(S.mb2.plat)) return false;
      if (!t.regions.includes("Global") && !t.regions.includes(S.mb2.region)) return false;
      if (t.aud === "rollout" && !S.mb2.roll) return false;
      return true;
    });
  }
  ACT.v1Mb2Plat = (el) => { S.mb2.plat = el.dataset.v; S.mb2.w = null; };
  IN.v1Mb2Region = (el) => { S.mb2.region = el.value; S.mb2.w = null; return true; };
  IN.v1Mb2Roll = (el) => { S.mb2.roll = el.checked; S.mb2.w = null; return true; };
  const prevB = SCREENS.budget;
  SCREENS.budget = (r) => {
    const out = prevB(r);
    if (typeof out !== "string" || !out.includes("mb2-bar")) return out;
    const st = S.mb2, regs = V1.REGIONS.filter((g) => g !== "Global");
    const who = `<span class="seg" role="group" aria-label="Platform">${Object.entries(V1.PLATFORMS).map(([p, n]) => `<button data-act="v1Mb2Plat" data-v="${p}" aria-pressed="${st.plat === p}">${n}</button>`).join("")}</span>
      <label class="v1-role mb2-reg"><select data-in="v1Mb2Region" aria-label="Region">${regs.map((g) => `<option ${g === st.region ? "selected" : ""}>${g}</option>`).join("")}</select>${icon("chevD", 14)}</label>
      <label class="check mb2-early"><input type="checkbox" data-in="v1Mb2Roll" ${st.roll ? "checked" : ""}><span>In first rollouts</span></label>`;
    // Each message carries who it reaches: a share for a first rollout, a region when it's regional.
    const tagged = out.replace(/<a class="mb2-c([^"]*)" href="#\/l\/([^/"]+)\/plan" title="([^"]*)">([\s\S]*?)<\/a>/g, (all, cls, id, title, inner) => {
      const l = launchById(id); if (!l) return all;
      const t = V1.audOf(l), share = t.aud === "rollout" ? `<em class="mb2-aud">${esc(t.rollout)}</em>` : "", reg = t.regions.includes("Global") ? "" : `<em class="mb2-aud">${esc(t.regions.join(", "))}</em>`;
      return `<a class="mb2-c${cls}" href="#/l/${id}/plan" title="${title} · reaches ${esc(V1.audWords(l))}">${inner}${share}${reg}</a>`;
    });
    return tagged
      .replace(/(<label class="check mb2-early">[\s\S]*?<\/label>)<\/span>/, (m, early) => `${early}${who}</span>`)
      .replace(/<h2>What a ([^<]+) user gets<\/h2>/, (m, plan) => `<h2>What a ${plan} user on ${esc(V1.PLATFORMS[st.plat])} in ${esc(st.region)} gets</h2>`)
      .replace('<span><i class="k-early"></i>Early birds only</span>', `<span><i class="k-early"></i>Early birds only</span><span><em class="mb2-aud">1/16</em>Only a first rollout gets it</span>`)
      .replace("Who a sample launch is for is an example.", EMPTY ? "Who a launch reaches comes from New launch › Who gets it." : "Who a launch reaches comes from New launch › Who gets it; for the sample launches it's an example.");
  };
})();
