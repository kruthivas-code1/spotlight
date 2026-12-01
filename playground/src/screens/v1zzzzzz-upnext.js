/* ── The Overview's side card, as what's coming up (1 Dec) ──
   ⌘K › Overview › Overview's side card: Coming up, right of the calendar, is the default: every launch and every event of
   ours still ahead, nothing that's out. It can sit left, or Launch performance can come back (S.ovSide). */
(() => {
  if (typeof isV1 !== "function") return;
  S.ovSide ||= ["current", "left"].includes(store.get("ovSide")) ? store.get("ovSide") : "right";
  const perf0 = V1.perfCard;
  const monday = (d) => addDays(d, -((d.getDay() + 6) % 7));
  const when = (d) => { const n = daysFrom(TODAY, d); return n === 0 ? "Today" : n === 1 ? "Tomorrow" : `In ${n} days`; };
  const groupOf = (d) => { const w = Math.round(daysFrom(monday(TODAY), monday(d)) / 7); return w === 0 ? "This week" : w === 1 ? "Next week" : d.toLocaleDateString("en-GB", { month: "long", ...(d.getFullYear() === TODAY.getFullYear() ? {} : { year: "numeric" }) }); };
  V1.perfCard = (list) => {
    if (S.ovSide === "current") return perf0(list);
    const out = (l) => l.rollout || (V1.lifeLaunched && V1.lifeLaunched(l)) || RESULTS[l.id];
    const ahead = list.filter((l) => !out(l) && launchDate(l) && daysFrom(TODAY, launchDate(l)) >= 0).map((l) => ({ d: launchDate(l), l }));
    const end = (e) => parseISO(e.to && e.to >= e.from ? e.to : e.from);
    const evs = (S.events || []).filter((e) => e.status === "approved" && daysFrom(TODAY, end(e)) >= 0).map((e) => { const a = parseISO(e.from); return { d: daysFrom(TODAY, a) < 0 ? TODAY : a, e }; });
    const items = [...ahead, ...evs].sort((a, b) => a.d - b.d), undated = list.filter((l) => !out(l) && !launchDate(l));
    const date = (d) => `<span class="hp-date"><b class="tnum">${d.getDate()}</b><i>${MON[d.getMonth()]}</i></span>`;
    const row = ({ d, l, e }) => l
      ? (() => { const h = V1.health(l); return `<a class="hp-r" href="#/l/${l.id}">${date(d)}<span class="grow"><b>${esc(l.name)}</b><span class="faint tnum">${when(d)} · ${h.ready} of ${h.total} ready</span></span>${V1.healthSt(h)}</a>`; })()
      : `<button class="hp-r up-ev" data-act="v1EvOpen" data-id="${esc(e.id)}">${date(d)}<span class="grow"><b>${esc(e.name)}</b><span class="faint tnum">${when(d)} · ${esc(V1.EV_TYPES[e.type][0])}</span></span></button>`;
    const groups = []; for (const x of items) { const g = groupOf(x.d); if (!groups.length || groups[groups.length - 1][0] !== g) groups.push([g, []]); groups[groups.length - 1][1].push(x); }
    const no = undated.length ? `<div class="hp-g"><span class="hp-gh">No date yet</span>${undated.map((l) => { const h = V1.health(l); return `<a class="hp-r" href="#/l/${l.id}"><span class="tile sm up-tile">${l.icon}</span><span class="grow"><b>${esc(l.name)}</b><span class="faint tnum">${h.ready} of ${h.total} ready</span></span></a>`; }).join("")}</div>` : "";
    const body = groups.map(([g, xs]) => `<div class="hp-g"><span class="hp-gh">${g}</span>${xs.map(row).join("")}</div>`).join("") + no || `<p class="hp-none faint">Nothing planned yet. New launches and events show here, soonest first.</p>`;
    return `<section class="card hm-perf hm-up"><div class="ch"><h2>Coming up</h2></div><div class="hp-body" data-scroll="hp">${body}</div></section>`;
  };
})();
