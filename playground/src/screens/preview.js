/* 4 · Preview: every touchpoint as a user meets it, in the launch's own words and dates. */
(() => {
  const LV_KEYS = ["big", "feature", "improvement"];
  const LV_SHORT = ["Big", "Feature", "Improvement"];
  let fteTimes = 0; // First-time experience: which showing

  /* A festival launch shows the touchpoints a Big launch gets; an undecided level previews as a Feature. */
  const effLevel = (l) => { const lv = levelOf(l); return lv === "festival" ? "big" : lv || "feature"; };
  const defaultTp = (l) => (l.kind === "festival" ? "festival-templates" : touchpointsFor(effLevel(l))[0].id);

  const mark = (v, ring) => ring
    ? `<span class="pv-ring"><i></i></span>`
    : v === "y" ? `<span class="pv-dot"></span>` : v === "d" ? `<span class="pv-hollow"></span>` : `<span class="pv-dash">–</span>`;

  function list(l, cur) {
    const lv = effLevel(l), idx = levelIdx(lv);
    let html = "", lastScope = 0, lastStage = "";
    for (const tp of TOUCHPOINTS) {
      if (tp.scope !== lastScope) {
        const sc = SCOPES[tp.scope - 1];
        html += `<div class="pv-scope"><b>Scope ${sc.n} · ${esc(sc.name)}</b><span>${esc(sc.sub)}</span></div>`;
        lastScope = tp.scope; lastStage = "";
      }
      if (tp.stage !== lastStage && tp.stage !== tp.name) html += `<div class="pv-stage-h">${esc(tp.stage)}</div>`;
      lastStage = tp.stage;
      const on = tp.id === cur.id;
      const gets = tp.lv[idx] !== "-";
      const draft = tp.lv[idx] === "d";
      const cells = [0, 1, 2].map((i) => `<span class="pv-c">${mark(tp.lv[i], on && i === idx)}</span>`).join("");
      const inner = `<span class="pv-ic">${icon(WHERE[tp.where].icon, 15)}</span><span class="pv-name">${esc(tp.name)}${draft ? ' <span class="faint">· Draft</span>' : ""}</span>${cells}`;
      html += gets
        ? `<a class="pv-row ${on ? "on" : ""}" href="#/l/${l.id}/preview/${tp.id}" data-tp="${tp.id}">${inner}</a>`
        : `<div class="pv-row off">${inner}</div>`;
    }
    const steps = touchpointsFor(lv);
    const i = steps.findIndex((t) => t.id === cur.id);
    const prev = steps[i - 1], next = steps[i + 1];
    return `<section class="card pv-list">
      <div class="pv-lh"><span class="pv-name">Touchpoint</span>${LV_SHORT.map((s, j) => `<span class="pv-c ${j === idx ? "cur" : ""}">${s}</span>`).join("")}</div>
      <div class="pv-scroll" data-scroll="pvlist:${l.id}">${html}</div>
      <div class="pv-foot">
        ${prev ? `<a class="btn lg" href="#/l/${l.id}/preview/${prev.id}">Previous</a>` : `<button class="btn lg" disabled>Previous</button>`}
        <span class="muted tnum">${i + 1} of ${steps.length}, ${esc(LEVELS[lv].name)}</span>
        ${next ? `<a class="btn primary lg" href="#/l/${l.id}/preview/${next.id}">Next</a>` : `<button class="btn primary lg" disabled>Next</button>`}
      </div>
    </section>`;
  }

  /* ── Mock pieces (the product's own light screens) ── */
  const illo = (l) => `<div class="m-illo"><div class="m-illo-c">${l.id === "github" ? icon("github", 12) : LOGO(12)}<span>my-app</span><i></i><i class="s"></i></div>
    <span class="m-illo-a">${icon("arrowR", 16)}</span><div class="m-illo-c">${LOGO(12)}<span>my-app</span><i class="b"></i><i class="s"></i></div></div>`;

  function plusMenu(l, step) {
    const isGh = l.id === "github";
    const name = isGh ? "Import from Github" : copyOf(l).name;
    const rows = [
      ["upload", "Upload files or photos", "⌘U"],
      ...(isGh ? [] : [["github", "Import from Github", "›"]]),
      ["sparkle", name, "›", true],
      ["bot", "Default Model", "›"],
      ["bot", "Agent", "E1 ›"],
      ["sparkle", "Advanced controls", "›"],
      ["help", "Maxx Mode", ""],
    ];
    if (isGh) rows.splice(1, 1), rows.splice(1, 0, ["github", name, "›", true]);
    return `<div class="m-menu">${rows.map(([ic, t, k, hl]) => `<div class="m-mi ${hl ? "hl" : ""}">${icon(ic, 13)}<span>${esc(t)}</span>${hl && step === "new" ? '<b class="m-new">New</b>' : ""}<em>${k}</em></div>`).join("")}</div>`;
  }

  function homeMock(l, tp, overlay, opts = {}) {
    const c = copyOf(l);
    return `<div class="m-home">
      <aside class="m-side">
        <div class="m-row sp">${LOGO(16)}${icon("sidebar", 14)}</div>
        <div class="m-toggle"><span class="on">${icon("sparkle", 11)} Build</span><span>${icon("bot", 11)} Agents</span></div>
        <div class="m-ws"><i>M</i>My Workspace ${icon("chevD", 12)}</div>
        <div class="m-nav on">${icon("home", 13)}Home</div>
        <div class="m-nav">${icon("search", 13)}Search<em>⌘ K</em></div>
        <div class="m-nav">${icon("trophy", 13)}Builders Contest</div>
        <p class="m-h">Projects</p>
        <div class="m-nav">${icon("grid", 13)}All projects</div>
        <div class="m-nav">${icon("globe", 13)}Published projects</div>
        <div class="m-nav">${icon("video", 13)}Videos</div>
        <p class="m-h">Recents</p>
        <div class="m-nav"><b class="m-b"></b>LetterBoxd</div>
        <div class="m-nav">${icon("web", 13)}Ridgeview Auto Repair</div>
        <div class="m-nav">${icon("web", 13)}Recipe Finder</div>
        <div class="m-nav"><b class="m-b o"></b>Invoice Dashboard</div>
        ${opts.signpost ? `<div class="m-sign"><b>${esc(c.name)} moved</b><span>It's under + in the prompt box now.</span><u>Show me</u></div>` : ""}
        <div class="m-up"><img src="${IMG.nudgePro}" alt=""><b>Upgrade to Pro ›</b><span>Save up to 55%</span></div>
        <div class="m-row sp m-me"><img src="${IMG.avatar}" alt=""><span class="m-cr">◷ 150</span></div>
      </aside>
      <div class="m-main" style="background-image:url(${IMG.clouds})">
        <span class="m-corner">${icon("inbox", 14)}</span>
        <h3>Hi Sarvesh, what do you want to build?</h3>
        <div class="m-prompt">
          <p>Eg. Build a CRM tool for my business...</p>
          <div class="m-row sp"><span class="m-plus">${opts.menu ? icon("x", 12) : icon("plus", 13)}</span>
            <span class="m-row" style="gap:12px"><span class="m-build">${icon("code", 12)} Build ${icon("chevD", 10)}</span>${icon("mic", 13)}<span class="m-send">${icon("arrowUp", 12)}</span></span></div>
          ${opts.menu || ""}
        </div>
        <div class="m-chips"><span>${icon("globe", 11)} Website</span><span>${icon("web", 11)} Web app</span><span>${icon("mobile", 11)} Mobile app</span><span>${icon("video", 11)} Video</span></div>
        <div class="m-cont">
          <div class="m-row sp"><span>Continue working</span><span>View all →</span></div>
          <div class="m-card"><img src="${IMG.recentPreview}" alt=""><div><b>LetterBoxd</b><span>Agent is working</span><em>Published</em></div><i>···</i></div>
          <div class="m-card cut"><div class="m-ph"></div><div><b>Ridgeview Auto Repair</b></div><i>···</i></div>
        </div>
        ${overlay || ""}
      </div>
    </div>`;
  }

  const step = (n, title, body, btn, extra = "") => `<div class="m-step" ${extra}><span class="m-faint">${n}</span><b>${esc(title)}</b><p>${esc(body)}</p>
    <div class="m-row sp"><span>Skip</span><span class="m-btn">${btn}</span></div></div>`;
  const cursor = `<svg class="m-cursor" width="26" height="26" viewBox="0 0 24 24"><path d="M5 3l14 8-6.5 1.5L9.5 19z" fill="#111" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>`;

  function whatsNew(l, first) {
    return `<div class="m-wn"><div class="m-row sp"><b>What's new?</b>${icon("x", 12)}</div>
      <p class="m-unread">${icon("inbox", 11)} 3 unread</p>
      <div class="m-wn-hero">${illo(l)}</div>
      <b class="m-t">${esc(first.t)} <i class="m-red"></i></b><p class="m-s">${esc(first.s)}</p><p class="m-faint">Just now</p>
      <div class="m-wn-row"><div><b class="m-t">Jev, now live on Emergent <i class="m-red"></i></b><p class="m-s">Take your app in front of the world, fix your SEO, build authority</p><p class="m-faint">5 days ago</p></div><img src="${IMG.jev}" alt=""></div>
      <div class="m-wn-row"><div><b class="m-t">Introducing: GPT 5.6 <i class="m-red"></i></b><p class="m-s">Take your app in front of the world, fix your SEO, build authority</p><p class="m-faint">5 days ago</p></div><img src="${IMG.gpt56}" alt=""></div>
      <p class="m-faint" style="margin-top:10px">Older updates</p></div>`;
  }

  function homeFor(l, tp) {
    const c = copyOf(l);
    switch (tp.id) {
      case "teaser-card": return homeMock(l, tp, whatsNew(l, { t: c.line, s: `${c.desc}` }));
      case "what-moved": return homeMock(l, tp, whatsNew(l, { t: `What moved: ${c.name}`, s: "It's under + in the prompt box now. Everything works as it did." }));
      case "announcement": return homeMock(l, tp, `<div class="m-scrim"><div class="m-ann"><div class="m-ann-art">${illo(l)}</div><div class="m-ann-b"><b>${esc(c.name)} is here</b><p>${esc(c.desc)}</p><span class="m-btn lg">${esc(c.button)} →</span></div><span class="m-x">${icon("x", 12)}</span></div></div>`);
      case "fte": {
        if (fteTimes === 0) return homeMock(l, tp, `<div class="m-at" style="left:560px;top:268px">${step("2 of 3", c.name, l.id === "github" ? "Here, under +. Bring a repository you already have." : `Here, under +. ${c.line}`, "Next")}${cursor}</div>`, { menu: plusMenu(l) });
        if (fteTimes === 3) return homeMock(l, tp, `<div class="m-toastq">Nothing shows now: it's done its job.</div>`);
        return homeMock(l, tp, `<div class="m-tip" style="left:248px;top:262px"><span class="m-faint">${fteTimes === 1 ? "Reminder" : "Last reminder"}</span><b>${esc(c.name)} is under +</b><p>${esc(c.line)}</p><div class="m-row sp"><span>Not now</span><span class="m-btn">Show me</span></div></div>`);
      }
      case "in-moment": return homeMock(l, tp, `<div class="m-tip" style="left:248px;top:262px"><span class="m-faint">Tip</span><b>${esc(c.name)}</b><p>${esc(c.line)}</p><div class="m-row sp"><span>Dismiss</span><span class="m-btn">Got it</span></div></div>`);
      case "reminder-card": return homeMock(l, tp, `<div class="m-corner-card"><div class="m-row sp"><span class="m-faint">Still curious?</span>${icon("x", 11)}</div><b>${esc(c.name)}</b><p>${esc(c.line)}</p><div class="m-row sp"><span>Not now</span><span class="m-btn">${esc(c.button)}</span></div></div>`);
      case "next-step": return homeMock(l, tp, `<div class="m-tip" style="left:520px;top:470px"><span class="m-faint">Next step</span><b>Make it yours</b><p>You've used ${esc(c.name)} once. Next: publish what you made.</p><div class="m-row sp"><span>Later</span><span class="m-btn">Show me</span></div></div>`);
      case "knows-it": return homeMock(l, tp, `<div class="m-corner-card"><div class="m-row sp"><span class="m-faint">Quick question</span>${icon("x", 11)}</div><b>Do you know what ${esc(c.name)} does?</b><div class="m-ans"><span>Yes, I've used it</span><span>I've heard of it</span><span>Not yet</span></div></div>`);
      case "cross-sell": return homeMock(l, tp, `<div class="m-corner-card"><div class="m-row sp"><b class="m-row" style="gap:6px"><i class="m-ok">${icon("check", 9)}</i>my-app is live</b>${icon("x", 11)}</div><p>Your ${l.id === "github" ? "imported app" : "app"} is published at my-app.emergent.host.</p><div class="m-next"><span class="m-faint">Next</span><b>Give it your own domain</b><p>Connect a domain you already own, in two steps.</p><span class="m-btn">Add a domain</span></div></div>`);
      case "new-places": return homeMock(l, tp, "", { menu: plusMenu(l, "new") });
      case "festival-templates": return homeMock(l, tp, `<div class="m-corner-card"><div class="m-row sp"><span class="m-green">For the season</span>${icon("x", 11)}</div><b>Make something for Christmas</b>
        ${["Create a Christmas theme for my app: warm colours, a snowfall header, my layout kept.", "Create a 20-second video for my app this Christmas, for my users.", "Create a video to promote my app's Black Friday sale."].map((t) => `<div class="m-use">${icon("wand", 11)}<span>${t}</span><em>Use</em></div>`).join("")}</div>`);
      case "guided-tour": return homeMock(l, tp, `<div class="m-at" style="left:560px;top:268px">${step("2 of 2", c.name, `Here, under +. It works as it did${l.id === "github" ? ", from the same repositories" : ""}.`, "Got it")}${cursor}</div>`, { menu: plusMenu(l) });
      case "signpost": return homeMock(l, tp, "", { signpost: true });
      default: return homeMock(l, tp, "");
    }
  }

  function inboxFor(l, tp) {
    const c = copyOf(l);
    const d = launchDate(l);
    const E = {
      "teaser-email": { subj: `Coming soon: ${c.name}`, title: `${c.name} is coming`, body: [c.line, "You're among the first to get it. Sign up and you'll get it first."], btn: "Get early access" },
      "launch-email": { subj: `New: ${c.name}`, title: `${c.name} is here`, body: [`${c.name} is here.`, c.desc], btn: c.button },
      "weekly-summary": { subj: "Your week on Emergent", title: "What's new this week", body: [`${c.name}: ${c.line}`, "Jev, now live on Emergent: take your app in front of the world.", "GPT 5.6 is in the model picker."], btn: "See what's new", list: true },
      "reminder-email": { subj: `Have you tried ${c.name}?`, title: `${c.name}, in a minute`, body: [c.line, "It's already in your account, under + in the prompt box."], btn: c.button },
      "heads-up": { subj: `${c.name} is moving next week`, title: `${c.name} gets a new place`, body: [`From ${d ? fmtDay(d) : "launch day"}, you'll find it under + in the prompt box.`, "Everything works as it did. We'll show you the way the first time."], btn: "Show me where" },
    }[tp.id] || tp.E;
    const preview = E.body[0];
    const others = [["Priya", "9:12", "Design review moved to Thursday"], ["Calendar", "8:30", "Weekly sync, today at 11:00"], ["Receipts", "Yesterday", "Your receipt for November"], ["Arjun", "Yesterday", "Notes from the roadmap call"]];
    return `<div class="m-inbox">
      <div class="m-ilist"><div class="m-row sp m-ihead"><span><b>Inbox</b> <span class="m-faint">1 unread</span></span>${icon("search", 13)}</div>
        <div class="m-mail on"><div class="m-row sp"><b><i class="m-gdot"></i>Emergent</b><span>9:41</span></div><b>${esc(E.subj)}</b><p>${esc(preview)}</p></div>
        ${others.map(([f, t, s]) => `<div class="m-mail"><div class="m-row sp"><span>${f}</span><span>${t}</span></div><p>${s}</p></div>`).join("")}
      </div>
      <div class="m-read">
        <div class="m-rhead"><b>${esc(E.subj)}</b><div class="m-row" style="gap:6px"><span class="m-av">${LOGO(11)}</span><b class="sm">Emergent</b><span class="m-faint">updates@emergent.sh · 9:41</span></div></div>
        <div class="m-rbody"><div class="m-letter">${LOGO(18)}<div class="m-lart">${illo(l)}</div>
          <h4>${esc(E.title)}</h4>${E.list ? `<ul>${E.body.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>` : E.body.map((b) => `<p>${esc(b)}</p>`).join("")}
          <span class="m-btn lg">${esc(E.btn)}</span>
          <p class="m-foot">You're getting this because product updates are on for your account. Unsubscribe or choose what you get.</p></div></div>
      </div>
    </div>`;
  }

  function phoneFor(l, tp) {
    const c = copyOf(l);
    const msg = {
      "early-bird-sms": `Emergent: ${c.name} arrives in 3 days, and you're on the early list. We'll text you the moment it's yours. Reply STOP to opt out.`,
      "ready-sms": `Emergent: it's ready. ${c.name} is live for you, before everyone else. Open it: emergent.sh/new`,
      "launch-sms": `Emergent: ${c.name} is here. ${c.line} emergent.sh/new · Reply STOP to opt out.`,
    }[tp.id] || tp.msg;
    return `<div class="m-phone"><div class="m-notch"></div><div class="m-ph-head"><span class="m-av lg">${LOGO(16)}</span><b>Emergent</b><span class="m-faint">Text message</span></div>
      <div class="m-thread"><p class="m-faint" style="text-align:center">Today 9:41</p><div class="m-bub">${esc(msg)}</div></div>
      <div class="m-ph-in"><span>Text message</span>${icon("arrowUp", 12)}</div></div>`;
  }

  function socialFor(l) {
    const c = copyOf(l);
    return `<div class="m-post"><div class="m-row" style="gap:10px"><span class="m-av lg">${LOGO(16)}</span><div><b>Emergent</b><p class="m-faint">@emergent · now</p></div></div>
      <p class="m-ptext">${esc(c.name)} is live for everyone on Emergent. ${esc(c.line)}</p>
      <div class="m-part">${illo(l)}</div>
      <div class="m-row m-faint" style="gap:28px"><span>Reply</span><span>Repost</span><span>1.2K likes</span></div></div>`;
  }

  function webFor(l, tp) {
    const c = copyOf(l);
    const d = launchDate(l);
    const pr = tp.id === "pr";
    return `<div class="m-web"><div class="m-bar"><i></i><i></i><i></i><span>${tp.path || (pr ? "emergent.sh/press" : "emergent.sh/blog")}</span></div>
      <div class="m-art"><p class="m-faint">${tp.kicker ? esc(tp.kicker) : pr ? `Press release · ${d ? fmtDay(d) : "At General Access"}` : "Blog · 5 min read"}</p>
        <h2>${tp.title ? esc(tp.title) : pr ? `Emergent launches ${esc(c.name)}` : `${esc(c.name)}: what it is and how to use it`}</h2>
        <p class="m-lede">${esc(c.desc)}</p>
        <div class="m-cover">${illo(l)}</div>
        <p>${esc(c.line)} ${pr ? "It is available today to every Emergent user." : `Here's how to start, in three steps.`}</p>
        <div class="m-lines"><i></i><i></i><i style="width:70%"></i></div></div></div>`;
  }

  const SIZES = { home: [1180, 700], inbox: [1000, 600], phone: [340, 600], social: [560, 520], web: [1000, 640] };

  TABS.preview = (l, r) => {
    // With nothing picked, start on the plan's first touchpoint, which may be one drawn from its name.
    if (isV1() && V1.pvMoments && !r.sub) { const f = V1.pvMoments(l)[0]; if (f && f.tp.generic) r = { ...r, sub: f.tp.id }; }
    const genK = isV1() && V1.pvList && r.sub && r.sub.startsWith("k-") && kitFor(l).find((k) => `k-${k.id}` === r.sub);
    if (genK) {
      const c = V1.cat(genK), tp = { id: r.sub, name: genK.name, where: c.where === "support" || c.where === "team" ? "web" : c.where };
      return `<div class="pv">${V1.pvList(l, tp)}<section class="pv-main">${V1.pvHead(l, tp, V1.outLabel(l, genK), false)}${window.pvGeneric(l, c.where, { title: genK.name, body: c.what })}</section></div>`;
    }
    const v1 = isV1() && V1.pvList;
    const first = v1 ? V1.pvMoments(l)[0] : null;
    const tp = TOUCHPOINTS.find((t) => t.id === r.sub) || (first && first.tp) || TOUCHPOINTS.find((t) => t.id === defaultTp(l));
    const lv = effLevel(l);
    const draft = tp.lv[levelIdx(lv)] === "d";
    const d = tpDate(tp, l);
    const when = tp.momentWhen || (d ? fmtDay(d) : tp.when);
    const mock = { home: homeFor, inbox: inboxFor, phone: phoneFor, social: socialFor, web: webFor }[tp.where](l, tp);
    const [w, h] = SIZES[tp.where];
    const times = tp.id === "fte" ? `<div class="pv-times"><span class="muted">Times shown</span><div class="seg">${["1st: the guided intro", "2nd: a reminder tip", "3rd: a reminder tip", "After: stopped"].map((t, i) => `<button data-act="pvTimes" data-i="${i}" aria-pressed="${i === fteTimes}">${t}</button>`).join("")}</div></div>` : "";
    return `<div class="pv">
      ${v1 ? V1.pvList(l, tp) : list(l, tp)}
      <section class="pv-main">
        ${v1 ? V1.pvHead(l, tp, when, draft) : `<div class="pv-head"><h2>${esc(tp.name)}</h2><span class="chip">${esc(LEVELS[lv].name)}</span>${draft ? '<span class="chip draft">Draft</span>' : ""}
          <span class="pv-where muted">${icon(WHERE[tp.where].icon, 16)}${esc(tp.moment)} · ${esc(when)}</span></div>`}
        ${times}
        <div class="pv-fit ${tp.where}" data-w="${w}" data-h="${h}"><div class="pv-frame" style="width:${w}px;height:${h}px">${mock}</div></div>
      </section>
    </div>`;
  };

  ACT.pvTimes = (el) => { fteTimes = Number(el.dataset.i); };

  /* Any touchpoint as the product would show it, from its name and one line: for touchpoints with no scripted
     mock (the team's own, a special offer, a support brief). */
  window.pvGeneric = (l, where, t) => {
    const c = copyOf(l), team = where === "support" || where === "team", w = team ? "web" : where;
    const tp = { id: "generic", where: w,
      E: { subj: `${t.title}: ${c.name}`, title: t.title, body: [t.body || c.line, c.desc], btn: c.button },
      msg: `Emergent: ${t.title}. ${t.body || c.line} emergent.sh/new`,
      title: team ? `${t.title}: ${c.name}` : t.title, kicker: team ? "For the team · internal" : "emergent.sh",
      path: team ? "notion.so/emergent/briefs" : "emergent.sh/" + c.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") };
    const mock = w === "home" ? homeMock(l, tp, whatsNew(l, { t: t.title, s: t.body || c.line })) : { inbox: inboxFor, phone: phoneFor, social: socialFor, web: webFor }[w](l, tp);
    const [W, H] = SIZES[w];
    return `<div class="pv-fit ${w}" data-w="${W}" data-h="${H}"><div class="pv-frame" style="width:${W}px;height:${H}px">${mock}</div></div>`;
  };

  /* The home itself, with nothing on it, for a real component to be placed on (the playbook's popup). */
  window.pvHome = (l) => homeMock(l, { id: "home", where: "home" }, "");
  /* One user moment as the product shows it, scaled to fit its box: the playbook's drawer uses it too. */
  window.pvFrame = (l, tp) => {
    const mock = { home: homeFor, inbox: inboxFor, phone: phoneFor, social: socialFor, web: webFor }[tp.where](l, tp);
    const [w, h] = SIZES[tp.where];
    return `<div class="pv-fit ${tp.where}" data-w="${w}" data-h="${h}"><div class="pv-frame" style="width:${w}px;height:${h}px">${mock}</div></div>`;
  };

  /* Scale each mock to its column; never larger than its design size. */
  function fit() {
    document.querySelectorAll(".pv-fit").forEach((box) => {
      const w = +box.dataset.w, h = +box.dataset.h;
      const s = Math.min(1, box.clientWidth / w);
      const f = box.firstElementChild;
      f.style.transform = `scale(${s})`;
      box.style.height = `${Math.ceil(h * s)}px`;
      f.style.marginLeft = s < 1 ? "0" : `${(box.clientWidth - w) / 2}px`;
    });
  }
  addEventListener("resize", fit);
  AFTER.push((r) => {
    fit();
    if (r.name !== "launch" || r.tab !== "preview") return;
    const sc = document.querySelector(".pv-scroll");
    const on = sc && sc.querySelector(".pv-row.on, .vpv-row.on");
    if (on) {
      const top = on.offsetTop - sc.offsetTop, bot = top + on.offsetHeight;
      if (top < sc.scrollTop || bot > sc.scrollTop + sc.clientHeight) sc.scrollTop = top - sc.clientHeight / 2 + on.offsetHeight / 2;
    }
  });
})();
