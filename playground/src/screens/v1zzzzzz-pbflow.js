/* The playbook as one timeline (26 Nov; ⌘K › Playbook › Layout). Pick a size at the top; under it, every touchpoint
   that size gets, in the order people meet them, grouped by its day ("14 days before", "Launch day", "3 days
   after"), the same way New launch shows a plan, with set days instead of dates. Each card has its picture, its
   channel and the team that makes it, and opens its drawer as before. Everything inside is the playbook's own parts,
   so admins edit the same way.
   (26 Nov, later: less to read. No list on the left: Launch day rules and Message limits are two buttons in the
   sizes' line that open as pop-ups. Under the sizes, one line: the priority and the counts. Checkpoints show only their
   name; "Pick it when" lives on the size cards and in New launch.) */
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
      return `<a class="pbt-c ${esc(c.cls)}" href="${esc(c.href)}"><span class="pbt-th pbg-pv">${c.pv}</span><span class="grow"><b>${esc(c.name)}</b><span class="faint">${c.icon}${esc([where, c.team].filter(Boolean).join(" · "))}</span><span class="faint pbt-rd2 tnum">${esc(c.ready)}</span></span><span class="pbt-rd faint tnum">${esc(c.ready)}</span>${icon("chevR", 16)}</a>`; };
    // A checkpoint whose touchpoints all share its own name as their day ("Launch day") needs no day line.
    const solo = by.length === 1 && by[0].when === s.title;
    return `<section class="pbt-sec ${solo ? "solo" : ""}"><div class="pbt-sh"><span class="grow"><span class="pbt-st"><h2>${esc(s.title)}</h2><span class="tnum faint">${s.cards.length}</span></span></span>${s.edit}</div>
      ${s.cards.length ? `<ol class="pbt-tl">${by.map((g) => `<li class="pbt-g">${solo ? "" : `<span class="pbt-gh"><i aria-hidden="true"></i><b>${esc(g.when)}</b><span class="tnum faint">${g.cs.length}</span></span>`}<div class="pbt-cs">${g.cs.map(card).join("")}</div></li>`).join("")}</ol>` : `<p class="pbt-none faint">No touchpoints here yet.</p>`}
      ${s.add ? `<div class="pbt-add">${s.add}</div>` : ""}</section>`;
  }

  function sizes() {
    const lv = S.pbLevel || "big";
    return `<div class="n3z-row pbt-szs" role="radiogroup" aria-label="Launch size">${LV.map(([k, n, line]) => { const on = lv === k, c = V1.pbLevelItems ? V1.pbLevelItems(k).length : 0;
      return `<button class="n3z ${on ? "on" : ""}" role="radio" aria-checked="${on}" data-act="v1Pb5Lv" data-v="${k}"><span class="n3z-t">${radio(on)}<b>${n}</b><span class="tnum faint pbt-szn">${c}</span></span><span class="n3z-l">${line}</span></button>`; }).join("")}</div>`;
  }

  const PRIO_SAY = { P0: "Goes first when launches share a day", P1: "Goes after any P0 on a shared day", P2: "Gives way to P0 and P1 launches" };
  // The two rule sets open over the page, so the playbook itself is only the sizes and their timeline.
  const pops = () => `<span class="pbt-pops"><button class="btn sm ghost" data-act="v1PbPop" data-k="rules">${icon("calendar", 14)} Launch day rules</button><button class="btn sm ghost" data-act="v1PbPop" data-k="limits">${icon("inbox", 14)} Message limits</button></span>`;
  ACT.v1PbPop = (el) => { S.modal = { kind: "v1PbPop", k: el.dataset.k }; };
  const defTime = () => `<section class="card pb5-dt"><span class="grow"><b>Default launch time</b><span class="faint">${esc(V1.clock ? V1.clock("10:00") : "10 am")} ${esc((S.set && S.set.tz) || "IST")}. New launches start here; each launch can change it.</span></span></section>`;
  MODALS.v1PbPop = (m) => { const rules = m.k === "rules";
    return `<div class="modal pbpop" role="dialog" aria-modal="true" aria-label="${rules ? "Launch day rules" : "Message limits"}" style="width:min(720px,100%)">
      <div class="modal-body">${rules ? V1.dayRulesPage() + defTime() : V1.limitsPage()}</div>
      <div class="cm-foot"><span class="grow"></span><button class="btn" data-act="closeModal">Done</button></div></div>`; };

  // One line under the sizes: its priority (admins change it here) and what it adds up to.
  function meta(all, teams, first) {
    const lv = S.pbLevel || "big", can = V1.canEditRules(), p = V1.prioOfLevel ? V1.prioOfLevel(lv) : "P1";
    const prio = can ? `<span class="pbt-pr"><span class="faint">Priority</span><span class="seg" role="group" aria-label="Priority">${["P0", "P1", "P2"].map((x) => `<button data-act="v1PbPrio" data-p="${x}" aria-pressed="${p === x}">${x}<span class="tip" role="tooltip">${PRIO_SAY[x]}</span></button>`).join("")}</span></span>`
      : `<span class="chip pbt-pc" tabindex="0">Priority ${p}<span class="tip" role="tooltip">${PRIO_SAY[p] || ""}</span></span>`;
    const sum = `${plural(all, "touchpoint")} · ${plural(teams, "team")}${first ? ` · starts ${plural(first, "day")} before launch` : ""}`;
    return `<div class="pbt-meta">${prio}<span class="pbt-sum faint tnum">${sum}</span><span class="grow"></span>${pops()}</div>`;
  }

  SCREENS.playbook = (r) => {
    if (!isV1() || S.pbLook !== "flow") return prev(r);
    // An old link to the rules or the limits opens the timeline with that pop-up on it.
    if (r.sub === "rules" || r.sub === "limits") { const k = r.sub; setTimeout(() => { history.replaceState(null, "", "#/playbook"); S.modal = { kind: "v1PbPop", k }; render(); }, 0); r = { ...r, sub: undefined }; }
    // The touchpoints are read from the grid, whichever view someone last picked.
    const view = S.pbView; S.pbView = "grid";
    let touch; try { touch = prev(r); } finally { S.pbView = view; }
    if (typeof touch !== "string") return touch;
    const body = inner(touch); if (!body) return touch;
    const dw = (body.match(/<a class="pp-scrim"[\s\S]*$/) || [""])[0];
    const secs = sections(body.replace(dw, ""));
    const main = secs.filter((s) => !s.extra), all = main.flatMap((s) => s.cards), teams = new Set(all.map((c) => c.team).filter(Boolean)), first = Math.max(0, ...all.map((c) => lead(c.ready)));
    // Admins add a checkpoint where the checkpoints end.
    const addCp = V1.canEditRules() ? `<button class="pbt-addcp" data-act="v1CpNew">${icon("plus", 14)} Add checkpoint</button>` : "";
    const out = `${sizes()}${meta(all.length, teams.size, first)}<div class="pbt">${secs.map(checkpoint).join("")}${addCp}</div>${dw}`;
    return touch.replace(body, () => out).replace(/<nav class="pb5-nav"[\s\S]*?<\/nav>/, "")
      .replace("Every launch's plan starts here: its size picks the touchpoints, and each one becomes a request for its team.", "What each launch size gets, and when.")
      .replace('class="page v1p pb5p"', 'class="page v1p pb5p pbtp"');
  };
})();
