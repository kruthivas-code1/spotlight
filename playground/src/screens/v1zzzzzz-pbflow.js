/* The playbook as one timeline (26 Nov; ⌘K › Playbook › Layout). Pick a size at the top; under it, every touchpoint
   that size gets, in the order people meet them, grouped by its day ("14 days before", "Launch day", "3 days
   after"), the same way New launch shows a plan, with set days instead of dates. Each card has its picture, its
   channel and the team that makes it, and opens its drawer as before. Launch day rules and Message limits stay in
   the list on the left. Everything inside is the playbook's own parts, so admins edit the same way. */
(() => {
  if (typeof isV1 !== "function") return;
  // The timeline is the playbook's layout. Its own key, so an older pick of Grid and list doesn't hold it back.
  { const v = store.get("pbLayout"); S.pbLook = ["current", "simple", "flow"].includes(v) ? v : store.get("pbLook") === "simple" ? "simple" : "flow"; }
  const prev = SCREENS.playbook;
  const LV = [["big", "Big launch", "A new product, or new revenue"], ["feature", "Feature", "Something new people can click"], ["improvement", "Improvement", "A fix, or a small upgrade"], ["festival", "Festival", "A season the product dresses up for"]];
  const radio = (on) => `<span class="nl-radio ${on ? "on" : ""}" aria-hidden="true"></span>`;
  // What's inside the playbook page's main column, whichever part it is drawing.
  const inner = (out) => { const a = out.indexOf('<div class="pb5-main">'); return a < 0 ? "" : out.slice(a + 22).replace(/<\/div>\s*<\/div>\s*<\/div>\s*$/, ""); };
  const frag = (html) => { const t = document.createElement("template"); t.innerHTML = html; return t.content; };
  const txt = (el, sel) => { const x = el.querySelector(sel); return x ? x.textContent.replace(/\s+/g, " ").trim() : ""; };
  const html = (el, sel) => { const x = el.querySelector(sel); return x ? x.outerHTML : ""; };

  // Each checkpoint, read from the page's own cards: its name, what it's for, and its touchpoints.
  function sections(body) {
    return [...frag(body).querySelectorAll("section.pbg-sec")].map((s) => ({
      title: txt(s, ".pbg-tl b"), extra: s.classList.contains("pbg-extra"), say: txt(s, ".pbg-stack > .faint"), edit: html(s, ".pbg-edit"), add: html(s, ".pbg-add"),
      cards: [...s.querySelectorAll("a.pbg-card")].map((c) => {
        const m = c.querySelector(".pbg-m"), mt = m ? m.textContent.replace(/\s+/g, " ").trim() : "", [when, team = ""] = mt.split(" · ");
        return { href: c.getAttribute("href"), cls: c.className.replace("pbg-card", "").trim(), name: txt(c, ".pbg-t"), icon: m && m.querySelector("svg") ? m.querySelector("svg").outerHTML : "", when: when.trim(), team: team.trim(), ready: txt(c, ".pbg-r"), pv: c.querySelector(".pbg-pv") ? c.querySelector(".pbg-pv").innerHTML : "" };
      }),
    })).filter((s) => s.title);
  }
  const lead = (r) => { const m = /(\d+)\s+days?\s+before/.exec(r || ""); return m ? +m[1] : 0; };
  // Where a touchpoint shows, in words, from the playbook's catalogue.
  const whereOf = (href) => { try { const id = (href || "").split("/").pop(), w = V1.cat && V1.WHERE ? V1.WHERE[V1.cat({ id }).where] : null; return w ? w.name : ""; } catch (e) { return ""; } };

  // One checkpoint: a quiet title, then its touchpoints day by day on one line down the side.
  function checkpoint(s) {
    const by = []; s.cards.forEach((c) => { let g = by.find((x) => x.when === c.when); if (!g) by.push((g = { when: c.when, cs: [] })); g.cs.push(c); });
    const card = (c) => { const where = whereOf(c.href);
      return `<a class="pbt-c ${esc(c.cls)}" href="${esc(c.href)}"><span class="pbt-th pbg-pv">${c.pv}</span><span class="grow"><b>${esc(c.name)}</b><span class="faint">${c.icon}${esc([where, c.team].filter(Boolean).join(" · "))}</span><span class="faint">${esc(c.ready)}</span></span>${icon("chevR", 16)}</a>`; };
    // A checkpoint whose touchpoints all share its own name as their day ("Launch day") needs no day line.
    const solo = by.length === 1 && by[0].when === s.title;
    return `<section class="pbt-sec ${solo ? "solo" : ""}"><div class="pbt-sh"><span class="grow"><span class="pbt-st"><h2>${esc(s.title)}</h2><span class="tnum faint">${s.cards.length}</span></span>${s.say ? `<span class="faint">${esc(s.say)}</span>` : ""}</span>${s.edit}</div>
      ${s.cards.length ? `<ol class="pbt-tl">${by.map((g) => `<li class="pbt-g">${solo ? "" : `<span class="pbt-gh"><i aria-hidden="true"></i><b>${esc(g.when)}</b><span class="tnum faint">${g.cs.length}</span></span>`}<div class="pbt-cs">${g.cs.map(card).join("")}</div></li>`).join("")}</ol>` : `<p class="pbt-none faint">No touchpoints here yet.</p>`}
      ${s.add ? `<div class="pbt-add">${s.add}</div>` : ""}</section>`;
  }

  function sizes() {
    const lv = S.pbLevel || "big";
    return `<div class="n3z-row pbt-szs" role="radiogroup" aria-label="Launch size">${LV.map(([k, n, line]) => { const on = lv === k, c = V1.pbLevelItems ? V1.pbLevelItems(k).length : 0;
      return `<button class="n3z ${on ? "on" : ""}" role="radio" aria-checked="${on}" data-act="v1Pb5Lv" data-v="${k}"><span class="n3z-t">${radio(on)}<b>${n}</b><span class="tnum faint pbt-szn">${c}</span></span><span class="n3z-l">${line}</span></button>`; }).join("")}</div>`;
  }

  SCREENS.playbook = (r) => {
    if (!isV1() || S.pbLook !== "flow" || r.sub === "rules" || r.sub === "limits") return prev(r);
    // The touchpoints are read from the grid, whichever view someone last picked.
    const view = S.pbView; S.pbView = "grid";
    const touch = prev(r);
    S.pbView = view;
    if (typeof touch !== "string") return touch;
    const body = inner(touch); if (!body) return touch;
    const cut = body.indexOf('<section class="pbg-sec'), dw = (body.match(/<a class="pp-scrim"[\s\S]*$/) || [""])[0];
    const headPart = cut >= 0 ? body.slice(0, cut) : body.replace(dw, "");
    const secs = sections(body.replace(dw, ""));
    // When to pick the size, its priority and Add checkpoint, without the old switch, the view switch or a repeat of its name.
    const about = headPart.replace(/<div class="pb5-sw">[\s\S]*?<\/span><\/div>/, "").replace(/<span class="seg pb-view"[\s\S]*?<\/span><\/span>/, "</span>").replace(/<span class="pb5-t">[\s\S]*?<\/span><\/span>/, "");
    const main = secs.filter((s) => !s.extra), all = main.flatMap((s) => s.cards), teams = new Set(all.map((c) => c.team).filter(Boolean)), first = Math.max(0, ...all.map((c) => lead(c.ready)));
    const sum = `<p class="pbt-sum faint tnum">${plural(all.length, "touchpoint")} · ${plural(teams.size, "team")}${first ? ` · the first is ready ${plural(first, "day")} before launch` : ""}</p>`;
    const out = `${sizes()}<div class="pbt-about">${about}</div>${sum}<div class="pbt">${secs.map(checkpoint).join("")}</div>${dw}`;
    return touch.replace(body, () => out).replace('class="page v1p pb5p"', 'class="page v1p pb5p pbtp"');
  };
})();
