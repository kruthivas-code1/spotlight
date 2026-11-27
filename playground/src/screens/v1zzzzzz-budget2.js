/* The message budget on the launch timeline's layout (27 Nov). The same chart a launch's Plan › With other launches
   draws (weeks left to right, Today as a line, a dot a day with its number), with one lane per channel instead of one
   per launch, and the last row what one person gets that day across every channel. A day over a channel's limit is
   red; a day over the all-channel limit is tinted. With no launches it's the same chart, empty, saying so. The
   person (plan, platform, region, rollouts, early birds) is chosen above it. What to change and By plan are gone:
   a red day opens the launches that send that day. */
(() => {
  if (typeof isV1 !== "function") return;
  const CH = [["home", "In the product", "home"], ["inbox", "Email", "inbox"], ["phone", "Push and SMS", "phone"]];
  S.mb3 ||= { from: 0 };
  ACT.v1Mb3Wk = (el) => { S.mb3.from = Math.max(-4, Math.min(8, (S.mb3.from || 0) + Number(el.dataset.by))); };
  const tip = (title, sub, lines) => `data-tlo="1" data-th="${esc(title)}" data-ts="${esc(sub)}" data-tl="${esc(lines.join("\n"))}"`;
  const prev = SCREENS.budget;
  SCREENS.budget = (r) => {
    if (!isV1() || S.mbLook === "weeks") return prev(r);
    const st = S.mb2 || (S.mb2 = { plan: "pro", early: false }), cap = V1.caps(), WEEKS = 5;
    const from = addDays(mondayOf(TODAY), (S.mb3.from || 0) * 7), days = WEEKS * 7, cols = [...Array(days)].map((_, i) => addDays(from, i));
    const pos = (c) => `${(((daysFrom(from, c) + 0.5) / days) * 100).toFixed(3)}%`;
    const at = (c) => `calc(var(--lab) + (100% - var(--lab)) * ${(((daysFrom(from, c) + 0.5) / days)).toFixed(4)})`;
    // One unit per email or push; in the product, one per launch a day however many cards and tips.
    const ms = V1.msgsFor ? V1.msgsFor(st.plan, st.early).filter((m) => daysFrom(from, m.d) >= 0 && daysFrom(m.d, addDays(from, days - 1)) >= 0) : [];
    const units = []; const seen = new Map();
    for (const m of ms) { const key = m.ch === "home" ? `${m.l.id}|${toISO(m.d)}` : `${m.l.id}|${m.k.id}|${toISO(m.d)}`; if (!seen.has(key)) { const u = { ...m, items: [] }; seen.set(key, u); units.push(u); } seen.get(key).items.push(m.k.name); }
    const on = (c, ch) => units.filter((u) => sameDay(u.d, c) && (!ch || u.ch === ch));
    const label = (u) => `${u.l.name}: ${u.ch === "home" ? `in the product (${u.items.join(", ")})` : u.items.join(", ")}${u.early ? " · early birds" : ""}`;
    const lane = ([ch, name, ic]) => {
      const marks = cols.map((c) => { const xs = on(c, ch); if (!xs.length) return "";
        const over = xs.length > cap[ch].day;
        return `<a class="tlx-dot ${xs.length >= 2 ? "n" : ""} ${over ? "late" : ""}" href="#/l/${esc(xs[0].l.id)}/plan" style="left:${pos(c)}" ${tip(fmtDay(c), `${name} · ${plural(xs.length, "message")}${over ? `, over the limit of ${cap[ch].day}` : ""}`, xs.map(label))}>${xs.length >= 2 ? `<b class="tnum">${xs.length}</b>` : ""}</a>`; }).join("");
      return `<div class="tlx-lane other mb3-lane"><span class="tlx-lab"><b>${icon(ic, 14)} ${esc(name)}</b><span>${cap[ch].day} a day · ${cap[ch].week} a week</span></span><div class="tlx-track"><i class="tlx-line"></i>${marks}</div></div>`;
    };
    const tot = cols.map((c) => ({ c, xs: on(c) }));
    const total = `<div class="tlx-lane load"><span class="tlx-lab"><b>One person gets</b><span>Every channel · ${cap.all.day} a day</span></span><div class="tlx-track">${tot.filter((x) => x.xs.length).map(({ c, xs }) => `<span class="tlx-n tnum ${xs.length > cap.all.day ? "over" : xs.length === cap.all.day ? "full" : ""}" style="left:${pos(c)}" ${tip(fmtDay(c), `${plural(xs.length, "message")} for one person${xs.length > cap.all.day ? `, over the limit of ${cap.all.day}` : ""}`, xs.map(label))}>${xs.length}</span>`).join("")}</div></div>`;
    const overDays = tot.filter(({ c, xs }) => xs.length > cap.all.day || CH.some(([ch]) => on(c, ch).length > cap[ch].day));
    const wk = [...Array(WEEKS)].map((_, w) => addDays(from, w * 7));
    const wkN = (m) => units.filter((u) => daysFrom(m, u.d) >= 0 && daysFrom(m, u.d) < 7).length;
    const head = `<div class="tlx-lane head"><span class="tlx-lab"></span><div class="tlx-track">
        ${wk.map((m, w) => { const n = wkN(m); return `<span class="tlx-wk ${w % 2 ? "alt" : ""}" style="left:${((w * 7) / days * 100).toFixed(3)}%;width:${(7 / days * 100).toFixed(3)}%"><b>${w === 0 || m.getDate() <= 7 ? `${MON[m.getMonth()]} ` : ""}${m.getDate()}</b><span class="mb3-wn tnum ${n > cap.all.week ? "over" : ""}">${n} of ${cap.all.week}</span></span>`; }).join("")}
        ${cols.map((c) => `<span class="tlx-d tnum ${sameDay(c, TODAY) ? "today" : ""} ${c.getDay() % 6 === 0 ? "we" : ""}" style="left:${pos(c)}">${c.getDate()}</span>`).join("")}</div></div>`;
    const inRange = daysFrom(from, TODAY) >= 0 && daysFrom(TODAY, addDays(from, days - 1)) >= 0;
    const lines = `${overDays.map(({ c }) => `<i class="tlx-same" style="left:${at(c)}" aria-hidden="true"></i>`).join("")}${inRange ? `<i class="tlx-v today" style="left:${at(TODAY)}"></i>` : ""}`;
    const none = !units.length;
    const busiest = tot.reduce((a, x) => (x.xs.length > a.xs.length ? x : a), { xs: [] });
    const facts = `<div class="tlx-facts">
      <span><b class="tnum">${plural(units.length, "message")}</b><span>For this person, ${fmtDM(from)} – ${fmtDM(addDays(from, days - 1))}</span></span>
      <span class="${overDays.length ? "bad" : ""}"><b class="tnum">${overDays.length ? `${plural(overDays.length, "day")} over the limit` : "Every day within its limits"}</b><span>${overDays.length ? `First on ${fmtDay(overDays[0].c)}; point at it for what goes out` : "Limits come from the playbook"}</span></span>
      <span class="${busiest.xs.length > cap.all.day ? "bad" : ""}"><b class="tnum">${busiest.xs.length ? `${busiest.xs.length} on ${fmtDay(busiest.c)}` : "Nothing yet"}</b><span>The most one person gets in a day; the limit is ${cap.all.day}</span></span></div>`;
    const who = `<div class="mb2-bar mb3-bar"><span class="mb2-who"><span class="faint">A person on</span><span class="seg" role="group" aria-label="Plan">${Object.entries(V1.PLANS).map(([p, n]) => `<button data-act="v1Mb2Plan" data-v="${p}" aria-pressed="${st.plan === p}">${n}</button>`).join("")}</span>
        <span class="seg" role="group" aria-label="Platform">${Object.entries(V1.PLATFORMS).map(([p, n]) => `<button data-act="v1Mb2Plat" data-v="${p}" aria-pressed="${(st.plat || "web") === p}">${n}</button>`).join("")}</span>
        <label class="v1-role mb2-reg"><select data-in="v1Mb2Region" aria-label="Region">${V1.REGIONS.filter((g) => g !== "Global").map((g) => `<option ${g === (st.region || "US") ? "selected" : ""}>${g}</option>`).join("")}</select>${icon("chevD", 14)}</label>
        <label class="check mb2-early"><input type="checkbox" data-in="v1Mb2Roll" ${st.roll !== false ? "checked" : ""}><span>In first rollouts</span></label>
        <label class="check mb2-early"><input type="checkbox" data-in="v1Mb2Early" ${st.early ? "checked" : ""}><span>Signed up early</span></label></span>
      <span class="mb2-wk"><button class="btn sm icon" data-act="v1Mb3Wk" data-by="-1" aria-label="Earlier weeks">${icon("chevL", 16)}<span class="tip" role="tooltip">Earlier</span></button><b>${(S.mb3.from || 0) === 0 ? "From this week" : fmtDM(from)}</b><button class="btn sm icon" data-act="v1Mb3Wk" data-by="1" aria-label="Later weeks">${icon("chevR", 16)}<span class="tip" role="tooltip">Later</span></button></span></div>`;
    const chart = `<div class="tlx mb3"><div class="tlx-sc"><div class="tlx-in" style="--days:${days}">${head}${lines}${CH.map(lane).join("")}${total}
        ${none ? `<div class="mb3-none"><b>No messages for this person in these weeks</b><span>${V1.none && V1.none() ? "Launches add theirs here as they're planned." : "Try another plan, platform or region, or later weeks."}</span></div>` : ""}</div></div>
      <div class="tlx-key"><span><i class="tlx-dot k"></i>A message</span><span><i class="tlx-dot k n"><b>2</b></i>Two that day</span><span><i class="tlx-dot k late"></i>Over the channel's limit</span><span><i class="tlx-same k"></i>Over the day's limit</span><span class="tlo-hint">Point at a day for what goes out; click to open the launch</span></div></div>`;
    return `<div class="page v1p mb2p mb3p">${V1.head({ title: "Message budget", meta: "What one person gets from us, day by day, against the playbook's limits." })}${who}${facts}${chart}</div>`; // on the page, as a launch's With other launches is, not in a card
  };
})();
// On a narrow screen the chart scrolls sideways: it opens at today, not at the first week.
AFTER.push((r) => { if (!r || r.name !== "budget") return; const sc = document.querySelector(".mb3 .tlx-sc"), t = sc && sc.querySelector(".tlx-v.today"); if (sc && t && sc.scrollWidth > sc.clientWidth && !sc.dataset.at) { sc.dataset.at = "1"; sc.scrollLeft = Math.max(0, t.offsetLeft - sc.clientWidth / 2); } });
