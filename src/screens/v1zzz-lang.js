/* ── Emergent's visual language, applied across Spotlight ──
   Taken from Emergent's Manage (Overview, Analytics, Monitoring, Usage, Domain, Connectors, Users and Auth,
   Database, Resources, Social media, SEO) and Settings, with their data:
   - a page is a title, one line under it, and at most one action on the right;
   - a status leads the page as a bordered banner: a dot and a sentence, a strip of bars for time, the one action;
   - each section is a card: white, a hairline border, 16 corners, no shadow; rows split by hairlines, an icon
     tile, a name with its state as a dot and a word, one quiet line, the action on the right;
   - numbers sit in one strip of cells (label above value), not in loose tiles;
   - pages end with "Most common questions";
   - settings are a left list of groups beside one column of label-left, control-right rows.
   This file adds the banner, the questions and the settings list; v1zzz-lang.css makes every card, header, row
   and number strip follow the same rules. */
(() => {
  /* Most common questions: the same folded list at the foot of a page. */
  V1.faq = (items) => `<section class="lg-sec lg-faqs"><h2 class="lg-h">Most common questions</h2><div class="lg-faq">${items.map(([q, a]) => `<details><summary>${esc(q)}${icon("chevD", 16)}</summary><p>${a}</p></details>`).join("")}</div></section>`;
  const FAQ = {
    budget: [["Why only one launch message a day?", "People who hear from us every day stop reading. One a day, three a week, across every launch, keeps each message noticed."], ["What happens to the extras?", "With Hold extra messages on, they wait for the next free day. Anything still waiting at the end of the week goes into the weekly summary."], ["Who counts as an early bird?", "People who signed up early for a launch. They hear about it before everyone else, so their week fills up first."], ["Can an admin change the limits?", "Yes, in Settings › General. The launch day check and this page use the new limits straight away."]],
    playbook: [["What decides a launch's size?", "What it is and who it's for: a Big launch is a new product or new revenue, a Feature is something people can click, an Improvement is a fix or a small upgrade."], ["What happens when the playbook changes?", "New plans use the new touchpoints and days. Launches already planned keep theirs, but due dates and owners update on the touchpoints they already have."], ["Can a launch skip a touchpoint?", "Yes. In New launch › How, switch it off. The playbook only suggests."], ["Who can edit the playbook?", "Admins, after switching to Edit at the top of the page. Everyone else sees it read-only."]],
    results: [["Where do these numbers come from?", "Who heard about a launch comes from MoEngage campaigns tagged with the launch. Who tried it and came back comes from PostHog, from the feature's own event."], ["When do results start?", "On launch day. Came back in 14 days fills in on day 14."], ["Who sets the targets?", "They start from the playbook's defaults for the launch's size. Editors and admins can change them on the launch's Results tab."], ["Why does a launch say Collecting?", "It's launched, but none of its measures has reached the day it's read on yet."]],
    mine: [["Why do I see these items?", "They're touchpoints your team makes, across every launch, ordered by what's late and what's due first."], ["How do I change my team?", "In Settings › Profile, or from the account menu at the bottom of the sidebar."], ["Where do I do the work?", "Each item is an issue in Linear. Its status here follows Linear within seconds."]],
    settings: [["Who can change roles and connections?", "Admins. Editors and Viewers see their own profile and notifications."], ["What does disconnecting a tool do?", "Spotlight stops reading from and writing to it for everyone. What's already in that tool stays there."], ["Is my data kept if Spotlight changes?", "Yes. Every launch and its history is kept, and removed launches can be restored for 30 days."]],
  };
  const withFaq = (key, html) => (V1.faq && FAQ[key] ? html.replace(/<\/div>\s*$/, `${V1.faq(FAQ[key])}</div>`) : html);
  for (const [k, scr] of [["budget", "budget"], ["results", "results"], ["mine", "mine"]]) {
    const prev = SCREENS[scr];
    if (prev) SCREENS[scr] = (r) => { const out = prev(r); return isV1() && typeof out === "string" && out ? withFaq(k, out) : out; };
  }
  const prevPb = SCREENS.playbook;
  SCREENS.playbook = (r) => { const out = prevPb(r); return isV1() && r.sub !== "rules" ? withFaq("playbook", out) : out; };

  /* The Overview leads with its status, the way Monitoring does: one sentence, the next two weeks as bars
     (how much reaches people each day, against the daily limit), and the one thing to do. */
  V1.statusBanner = () => {
    const ls = V1.byPriority ? V1.byPriority() : [];
    if (!ls.length) return "";
    const hs = ls.map((l) => ({ l, h: V1.health(l) }));
    const off = hs.filter((x) => x.h.status === "off"), risk = hs.filter((x) => x.h.status === "risk");
    const tone = off.length ? "bad" : risk.length ? "warn" : "good";
    const title = off.length ? `${plural(off.length, "launch", "launches")} off track` : risk.length ? `${plural(risk.length, "launch", "launches")} need attention` : "Every launch is on track";
    const lead = (off[0] || risk[0]);
    const why = lead ? `${lead.l.name}: ${(lead.h.reasons[0] || {}).t || lead.h.label}.` : "Nothing is late and no day is over the message limit.";
    const days = [...Array(14)].map((_, i) => addDays(TODAY, i));
    const load = days.map((d) => ls.reduce((n, l) => n + kitFor(l).filter((k) => { const t = V1.outDate(l, k); return t && sameDay(t, d) && !V1.cat(k).team; }).length, 0));
    const launchOn = (d) => ls.filter((l) => launchDate(l) && sameDay(launchDate(l), d)).map((l) => l.name);
    const act = off.length || risk.length ? `<a class="btn primary" href="#/l/${lead.l.id}">Open ${esc(lead.l.name)}</a>` : `<a class="btn" href="#/mine">My items</a>`;
    return `<section class="lg-status ${tone}">
      <div class="lg-st-h"><span class="lg-dot"></span><b>${esc(title)}</b><span class="lg-st-n">Each bar is a day · how much reaches people</span></div>
      <div class="lg-bars">${days.map((d, i) => { const n = load[i], lc = launchOn(d); const cls = n === 0 ? "none" : n > 3 ? "over" : n > 1 ? "busy" : "ok"; return `<span class="lg-bar ${cls} ${lc.length ? "launch" : ""}" title="${esc(fmtDay(d))}: ${plural(n, "thing")} going out${lc.length ? ` · ${esc(lc.join(", "))} launch${lc.length > 1 ? "" : "es"}` : ""}"></span>`; }).join("")}</div>
      <div class="lg-st-ax"><span>Today</span><span>${fmtDay(addDays(TODAY, 7))}</span><span>${fmtDay(addDays(TODAY, 13))}</span></div>
      <div class="lg-st-f"><p>${esc(why)}</p>${act}</div>
    </section>`;
  };
  const prevHome = SCREENS.launches;
  SCREENS.launches = (r) => { const out = prevHome(r); return isV1() && typeof out === "string" ? out.replace("</header>", `</header>${V1.statusBanner()}`) : out; };

  /* Settings: Emergent's left list of groups beside one column. */
  const prevSet = SCREENS.settings;
  if (prevSet) SCREENS.settings = (r) => {
    const out = prevSet(r); if (!isV1() || typeof out !== "string") return out;
    const sub = r.sub || "profile", admin = S.pbRole !== "member" && S.pbRole !== "editor";
    const G = [["You", [["profile", "Profile", "user"], ["notifications", "Notifications", "bell"]]], ...(admin ? [["Team", [["people", "People and roles", "users"], ["general", "General", "gear"]]], ["Connections", [["connections", "All connections", "plug"], ["linear", "Linear", "link"], ["slack", "Slack", "chat"], ["posthog", "PostHog", "chart"], ["moengage", "MoEngage", "inbox"], ["claude", "Claude", "sparkle"]]]] : [])];
    const nav = `<nav class="lg-snav" aria-label="Settings">${G.map(([g, xs]) => `<div class="lg-sg">${g}</div>${xs.map(([k, n, ic]) => `<a class="lg-si ${sub === k ? "on" : ""}" href="#/settings/${k}" ${sub === k ? 'aria-current="page"' : ""}>${icon(ic, 16)}<span>${n}</span></a>`).join("")}`).join("")}</nav>`;
    const body = out.replace(/<nav class="vt" aria-label="Settings">[\s\S]*?<\/nav>/, "").replace('<a class="ap-back" href="#/settings/connections">', '<a class="ap-back lg-hide" href="#/settings/connections">');
    const i = body.indexOf("</header>") + 9;
    return `${body.slice(0, i)}<div class="lg-set">${nav}<div class="lg-setc">${body.slice(i).replace(/<\/div>\s*$/, "")}${V1.faq(FAQ.settings)}</div></div></div>`;
  };
})();
