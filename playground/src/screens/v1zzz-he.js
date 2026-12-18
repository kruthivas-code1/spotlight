/* ── Fixes from the heuristic review (Nielsen's 10, Editor and Viewer; the review artifact lists them) ──
   Each block names the finding it closes. Loaded after the screens it touches. */
(() => {
  /* 2 · New launch keeps a draft as you go; Cancel asks; Create clears it. Only plain fields are kept. */
  const KEEP = ["name", "icon", "kind", "level", "manual", "prio", "t", "ans", "date", "month", "picked", "nodate", "time", "tz", "picks", "f", "f3max", "sameDay", "wordsOpen", "owner", "n6when", "rough", "spec", "int6", "int6Set", "time6", "tz6", "n6at", "lateOff", "unsure", "ss"];
  const saved = store.get("nlDraft"); if (saved && saved.pb !== 2) delete saved.picks; // picked from the list before 14 Dec
  if (saved && saved.name) { const { copy, ...rest } = saved; Object.assign(S.req, rest); if (copy) S.copy.__req = copy; } // the description comes back too
  V1.draft = () => { const d = store.get("nlDraft"); return d && d.name ? d : null; };
  AFTER.push((route) => {
    if (!route || route.name !== "new" || !isV1()) return;
    const r = S.req; if (!r.name || !r.name.trim()) return;
    const d = {}; KEEP.forEach((k) => { if (r[k] !== undefined) d[k] = r[k]; }); d.pb = 2; if (S.copy.__req) d.copy = S.copy.__req; store.set("nlDraft", d);
  });
  const clearDraft = () => store.set("nlDraft", null);
  ACT.v1NlCancel = () => { if (!S.req.name || !S.req.name.trim()) { go("#/launches"); return false; } S.modal = { kind: "v1NlCancel" }; };
  ACT.v1NlKeep = () => { S.modal = null; toast(`${S.req.name.trim()} is kept as a draft`); go("#/launches"); return false; };
  ACT.v1NlDiscard = () => { const n = S.req.name.trim(); clearDraft(); S.req = V1.reqFresh(); delete S.pick.__req; S.modal = null; toast(`${n} discarded`); go("#/launches"); return false; };
  MODALS.v1NlCancel = () => `<div class="modal he-m" role="dialog" aria-modal="true" aria-label="Leave New launch">
      <div class="modal-head"><div><b>Leave ${esc(S.req.name.trim())}?</b><span>Keep it as a draft to finish later, or discard it.</span></div><button class="btn sm" data-act="closeModal">Stay</button></div>
      <div class="he-acts"><button class="btn ghost" data-act="v1NlDiscard">Discard</button><span class="grow"></span><button class="btn primary" data-act="v1NlKeep">Keep as draft</button></div></div>`;
  const create = ACT.v1ReqCreate;
  ACT.v1ReqCreate = (el, e) => { const out = create(el, e); if (!S.req.name) clearDraft(); return out; };

  /* 3 · Removing a touchpoint can be undone. */
  const unpick = ACT.v1Unpick;
  ACT.v1Unpick = (el, e) => {
    const l = launchById(el.dataset.l), id = el.dataset.i, k = l && V1.allItems(l).find((x) => x.id === id);
    const out = unpick(el, e);
    S.undoPick = { l: el.dataset.l, i: id, name: k ? k.name : "It" };
    toast(`${k ? k.name : "It"} removed from the plan`, { act: "v1UndoPick", label: "Undo" });
    return out;
  };
  ACT.v1UndoPick = () => { const u = S.undoPick; if (!u) return; const l = launchById(u.l), set = new Set(V1.picks(l)); set.add(u.i); S.pick[l.id] = set; HOOKS.log(l.id, "plan", `Put ${u.name} back in the plan`, ""); S.undoPick = null; toast(`${u.name} is back in the plan`); };

  /* 11 · Edits say they were kept: a quiet "Saved" once typing stops. */
  let savedT;
  const savedSoon = (msg = "Saved") => { clearTimeout(savedT); savedT = setTimeout(() => { toast(msg); render(); }, 900); };
  for (const k of ["v1Copy", "kitField"]) { const f = IN[k]; if (f) IN[k] = (el, e) => { if (V1.isMember && V1.isMember()) return false; const out = f(el, e); savedSoon(); return out; }; }
  for (const k of ["v1DrOn"]) { const f = IN[k]; if (f) IN[k] = (el, e) => { const out = f(el, e); savedSoon("Launch day rules saved"); return out; }; }
  for (const k of ["v1DrNum", "v1DrSet", "v1DrDow"]) { const f = ACT[k]; if (f) ACT[k] = (el, e) => { const out = f(el, e); savedSoon("Launch day rules saved"); return out; }; }

  /* 10, 12, 14 · small actions */
  ACT.v1AllTeams = () => { S.allTeams = !S.allTeams; };
  ACT.v1LinHide = () => { store.set("linHide", true); };
  ACT.n3OptOff = () => { const r = S.req, l = V1.reqDraft(), opt = new Set(V1.allItems(l).filter((k) => k.optional).map((k) => k.id)); r.picks = (r.picks || [...V1.picks(l)]).filter((id) => !opt.has(id)); toast("Optional touchpoints are off"); };

  /* 14 · Enter continues through New launch (not in a long text, a button or a menu). */
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.shiftKey || e.metaKey || e.ctrlKey || S.modal || S.ctl || !isV1() || !/^#\/new/.test(location.hash)) return;
    const t = e.target; if (t && (t.tagName === "TEXTAREA" || t.closest("button, a, select, [data-act]"))) return;
    if (S.nlFlow === "previous" || !ACT.n3Next || S.n3Fit === "stack" || S.n3Fit === "split") return; // the sections have no "next"; Enter only submits a field
    e.preventDefault(); (S.req.f === 3 ? ACT.v1ReqCreate : ACT.n3Next)(); render();
  });

  /* 17 · One "How this works" link in each page header, for viewers only (27 Nov): editors and admins plan launches
     and already know how it works; How it works stays in the sidebar for them. */
  const head = V1.head;
  V1.head = (o = {}) => head(o.title && isV1() && !(V1.canPlan && V1.canPlan()) && /^#\/(launches|mine|budget|playbook)(\/rules)?$/.test(location.hash || "#/launches") ? { ...o, meta: `${o.meta || ""}${o.meta ? " · " : ""}<a class="hd-help" href="#/how">How this works</a>` } : o);

  /* 7, 8 · Say what codes and counts mean, where they're shown. */
  const PRIO = { P0: "P0: goes first when launches share a day", P1: "P1: goes after any P0 on a shared day", P2: "P2: gives way to P0 and P1" };
  AFTER.push(() => {
    if (!isV1()) return;
    document.querySelectorAll(".main .nl-p, .main .chip, .main .pb-p, .main .pchip, .main .spb-size span").forEach((el) => { const t = el.textContent.trim(); if (PRIO[t] && !el.title) el.title = PRIO[t]; });
    const lab = { "#/launches": (n) => `${n} launch${n === "1" ? "" : "es"} need attention`, "#/mine": (n) => `${n} of your team's items late` };
    document.querySelectorAll(".sb-item, .sb-mi").forEach((a) => { const h = a.getAttribute("href"), c = a.querySelector(".sb-n"); if (c && lab[h]) { c.title = lab[h](c.textContent.trim()); c.setAttribute("aria-label", c.title); } });
  });
})();
