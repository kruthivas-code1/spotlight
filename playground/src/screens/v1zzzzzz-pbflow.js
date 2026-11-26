/* The playbook as steps (26 Nov; ⌘K › Playbook › Layout › Steps). The same flow as New launch: the steps on the
   left (the size, each of its checkpoints in the order people meet them, then the launch day rules and the
   message limits), one step in the middle with Back and Next under it, and a card on the right that sums up the
   size. A checkpoint's touchpoints read as a timeline, day by day, like a launch's plan; each opens its drawer,
   as before. Everything inside a step is the playbook's own parts, so editing works the same way for admins. */
(() => {
  if (typeof isV1 !== "function") return;
  // Steps is the playbook's layout (26 Nov). Its own key, so an older pick of Grid and list doesn't hold it back.
  { const v = store.get("pbLayout"); S.pbLook = ["current", "simple", "flow"].includes(v) ? v : "flow"; }
  S.pbStep ||= "size";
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

  function stepsOf(secs) {
    const lv = S.pbLevel || "big", name = (LV.find(([k]) => k === lv) || LV[0])[1], p = V1.prioOfLevel ? V1.prioOfLevel(lv) : "";
    return [
      { k: "size", t: "Size", cap: `${name}${p ? ` · ${p}` : ""}` },
      ...secs.map((s) => ({ k: `cp:${s.title}`, t: s.title, cap: plural(s.cards.length, "touchpoint"), sec: s })),
      { k: "rules", t: "Launch day rules", cap: "How a day is checked" },
      { k: "limits", t: "Message limits", cap: "How much one person hears" },
    ];
  }

  function rail(steps, at) {
    return `<nav class="n3r-rail pbf-rail" aria-label="Steps"><ol>${steps.map((s, i) => {
      const st = i === at ? "on" : i < at ? "done" : "todo";
      const below = i === at && s.sec && s.sec.cards.length ? `<ol class="n3r-sub">${s.sec.cards.map((c) => `<li class="todo"><button data-act="pbfOpen" data-h="${esc(c.href)}"><span class="n3r-d" aria-hidden="true"></span><span>${esc(c.name)}</span></button></li>`).join("")}</ol>` : `<span class="n3r-cap">${esc(s.cap)}</span>`;
      return `<li class="n3r-s ${st}"><button data-act="pbfGo" data-k="${esc(s.k)}" aria-current="${i === at ? "step" : "false"}"><span class="n3r-c" aria-hidden="true">${st === "done" ? icon("check", 12) : ""}</span><span class="n3r-l">${esc(s.t)}</span></button>${below}</li>`;
    }).join("")}</ol></nav>`;
  }

  // One checkpoint: its touchpoints day by day, the earliest first, on one line down the side.
  function timeline(s) {
    if (!s.cards.length) return `<p class="pbf-none faint">No touchpoints in this checkpoint yet.</p>${s.add}`;
    const by = []; s.cards.forEach((c) => { let g = by.find((x) => x.when === c.when); if (!g) by.push((g = { when: c.when, cs: [] })); g.cs.push(c); });
    return `<ol class="pbf-tl">${by.map((g) => `<li class="pbf-g"><span class="pbf-gh"><i aria-hidden="true"></i>${esc(g.when)}</span>
      ${g.cs.map((c) => `<a class="pbf-r ${esc(c.cls)}" href="${esc(c.href)}"><span class="pbf-th pbg-pv">${c.pv}</span><span class="grow"><b>${esc(c.name)}</b><span class="faint">${c.icon}${esc(c.team)}</span><span class="faint">${esc(c.ready)}</span></span>${icon("chevR", 16)}</a>`).join("")}</li>`).join("")}</ol>${s.add ? `<div class="pbf-add">${s.add}</div>` : ""}`;
  }

  function sizeStep(headPart) {
    const lv = S.pbLevel || "big";
    const cards = `<div class="n3z-row pbf-szs" role="radiogroup" aria-label="Launch size">${LV.map(([k, n, line]) => { const on = lv === k, c = V1.pbLevelItems ? V1.pbLevelItems(k).length : 0;
      return `<button class="n3z ${on ? "on" : ""}" role="radio" aria-checked="${on}" data-act="v1Pb5Lv" data-v="${k}"><span class="n3z-t">${radio(on)}<b>${n}</b><span class="tnum faint pbf-szn">${plural(c, "touchpoint")}</span></span><span class="n3z-l">${line}</span></button>`; }).join("")}</div>`;
    // The size's own header (when to pick it, Add checkpoint, the view switch) and its priority, without the old switch.
    const rest = headPart.replace(/<div class="pb5-sw">[\s\S]*?<\/span><\/div>/, "").replace(/<span class="seg pb-view"[\s\S]*?<\/span><\/span>/, "</span>").replace(/<span class="pb5-t">[\s\S]*?<\/span><\/span>/, "");
    return `<section class="nl-card pbf-sheet"><div class="pbf-sh"><h2>Which size?</h2><span class="faint">Pick one to see its plan.</span></div>
      <div class="pbf-sb">${cards}<div class="pbf-sd">${rest}</div></div></section>`;
  }

  function summary(steps, secs) {
    const lv = S.pbLevel || "big", name = (LV.find(([k]) => k === lv) || LV[0])[1], p = V1.prioOfLevel ? V1.prioOfLevel(lv) : "";
    // The optional ones ("Added when it fits") aren't part of the size's count, as on the size's own header.
    const all = secs.filter((s) => !s.extra).flatMap((s) => s.cards), opt = secs.filter((s) => s.extra).reduce((n, s) => n + s.cards.length, 0), teams = [...new Set(all.map((c) => c.team).filter(Boolean))], first = Math.max(0, ...all.map((c) => lead(c.ready)));
    return `<section class="nl-card pbf-sum"><header class="pbf-sumh"><span class="grow"><b>${esc(name)}</b><span class="faint">${plural(all.length, "touchpoint")}${opt ? ` · ${opt} optional` : ""}${p ? ` · ${p}` : ""}</span></span></header>
      <ul class="pbf-sl">${secs.map((s) => `<li><button data-act="pbfGo" data-k="${esc(`cp:${s.title}`)}"><span class="grow">${esc(s.title)}</span><span class="tnum faint">${s.cards.length}</span></button></li>`).join("")}</ul>
      <div class="pbf-sf"><span><b>Teams</b><span class="faint">${teams.length ? esc(teams.join(", ")) : "None yet"}</span></span>${first ? `<span><b>Starts</b><span class="faint">${plural(first, "day")} before launch</span></span>` : ""}</div></section>`;
  }

  function go(k) {
    S.pbStep = k;
    const h = k === "rules" ? "#/playbook/rules" : k === "limits" ? "#/playbook/limits" : "#/playbook";
    if (location.hash !== h) location.hash = h;
    document.querySelector(".main")?.scrollTo(0, 0);
  }
  ACT.pbfGo = (el) => go(el.dataset.k);
  ACT.pbfOpen = (el) => { location.hash = el.dataset.h; };

  SCREENS.playbook = (r) => {
    if (!isV1() || S.pbLook !== "flow") return prev(r);
    const ruleSub = r.sub === "rules" || r.sub === "limits";
    // The touchpoints are read from the grid, whichever view someone last picked.
    const view = S.pbView; S.pbView = "grid";
    const touch = prev({ ...r, sub: ruleSub ? undefined : r.sub });
    S.pbView = view;
    if (typeof touch !== "string") return touch;
    const body = inner(touch), cut = body.indexOf('<section class="pbg-sec'), dw = (body.match(/<a class="pp-scrim"[\s\S]*$/) || [""])[0];
    const headPart = cut >= 0 ? body.slice(0, cut) : body.replace(dw, "");
    const secs = sections(body.replace(dw, "")), steps = stepsOf(secs);
    if (r.sub === "rules") S.pbStep = "rules"; else if (r.sub === "limits") S.pbStep = "limits";
    else if (S.pbStep === "rules" || S.pbStep === "limits") S.pbStep = "size";
    let at = steps.findIndex((s) => s.k === S.pbStep); if (at < 0) { at = 0; S.pbStep = "size"; }
    const s = steps[at];
    let centre;
    if (s.k === "size") centre = sizeStep(headPart);
    else if (s.sec) centre = `<section class="nl-card pbf-sheet"><div class="pbf-sh"><span class="grow"><span class="pbf-st"><h2>${esc(s.sec.title)}</h2><span class="tnum faint">${s.sec.cards.length}</span></span><span class="faint">${esc(s.sec.say)}</span></span>${s.sec.edit}</div>${timeline(s.sec)}</section>`;
    else centre = `<div class="pbf-own">${inner(prev(r))}</div>`;
    const back = steps[at - 1], next = steps[at + 1];
    const foot = `<div class="pbf-foot">${back ? `<button class="btn" data-act="pbfGo" data-k="${esc(back.k)}">${icon("arrowL", 14)} Back</button>` : "<span></span>"}<span class="grow faint tnum">Step ${at + 1} of ${steps.length}</span>${next ? `<button class="btn primary" data-act="pbfGo" data-k="${esc(next.k)}">Next: ${esc(next.t)} ${icon("arrowR", 14)}</button>` : `<button class="btn" data-act="pbfGo" data-k="size">Back to the start</button>`}</div>`;
    const head = touch.slice(0, touch.indexOf('<div class="pb5">'));
    return `${head.replace('class="page v1p pb5p"', 'class="page v1p pb5p pbfp"')}<div class="pbf">${rail(steps, at)}<div class="pbf-main">${centre}${foot}</div><aside class="pbf-side">${summary(steps, secs)}</aside></div>${dw}</div>`;
  };
})();
// The open step's chip stays in view when the steps are one row.
AFTER.push(() => { const on = document.querySelector(".pbf-rail .n3r-s.on"), rail = on && on.closest(".pbf-rail"); if (rail && rail.scrollWidth > rail.clientWidth) { const prevS = on.previousElementSibling; rail.scrollLeft += (prevS || on).getBoundingClientRect().left - rail.getBoundingClientRect().left; } });
