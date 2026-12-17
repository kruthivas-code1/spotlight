/* ── Moving a launch onto the new playbook (17 Dec) ──
   A launch planned before 14 Dec keeps the old list, so nobody's work moves without asking. This lets someone who
   runs the launch move it, one launch at a time, after seeing what it does: what stays (with its work, status and
   Linear issue, since those are kept by the touchpoint's id), what's added, and what leaves the plan, with the ones
   already started called out. Linear isn't changed. It goes in the launch's history and can be undone.
   S.pbMoved: launch id → { at, by, pick: the picks before, or null }. Saved on this device and with the launch. */
(() => {
  if (typeof isV1 !== "function") return;
  S.pbMoved = store.get("pbMoved") || {};
  const keep = () => store.set("pbMoved", S.pbMoved);
  const pb0 = V1.pbNew;
  V1.pbNew = (l) => pb0(l) || !!(l && l.id && S.pbMoved[l.id]);
  const can = () => !(V1.isMember && V1.isMember());
  const who = () => (V1.me ? V1.me().name : "You");
  const old = (l) => l && !l.example && !V1.pbNew(l);
  const started = (l, k) => (k.lstate && !["Todo", "Backlog"].includes(k.lstate)) || !!(S.work && S.work[`${l.id}:${k.id}`]);

  /* What the move does, worked out on the side and put back as it was. */
  function plan(l) {
    const before = kitFor(l), prev = S.pick[l.id];
    S.pbMoved[l.id] = { probe: true };
    delete S.pick[l.id];
    let after;
    try {
      const all = V1.allItems(l), ids = new Set(all.map((k) => k.id));
      const picks = new Set(all.filter((k) => !k.optional).map((k) => k.id));
      if (prev) prev.forEach((id) => ids.has(id) && picks.add(id)); // an optional one it had picked, the new list has too
      after = all.filter((k) => picks.has(k.id));
      return { before, after, picks, prev,
        kept: after.filter((k) => before.some((b) => b.id === k.id)),
        added: after.filter((k) => !before.some((b) => b.id === k.id)),
        gone: before.filter((b) => !after.some((k) => k.id === b.id)) };
    } finally {
      delete S.pbMoved[l.id];
      if (prev) S.pick[l.id] = prev; else delete S.pick[l.id];
    }
  }

  /* ── Where it's offered: the launch's ⋯ menu, and one line above its plan ── */
  const menu0 = V1.menu;
  V1.menu = (id, items, label) => {
    if (id !== "launch" || !can()) return menu0(id, items, label);
    const l = launchById(parseRoute().id);
    return menu0(id, old(l) ? [...items, { label: "Move to the new playbook", act: "pbMoveAsk", data: { id: l.id } }] : items, label);
  };
  V1.pbMoveNote = (l) => {
    if (!old(l)) return "";
    return `<p class="pm-note"><span>Planned with the playbook from before 14 Dec</span>${can() ? `<button class="linkish" data-act="pbMoveAsk" data-id="${l.id}">See what the new one changes</button>` : ""}</p>`;
  };

  /* ── The preview ── */
  ACT.pbMoveAsk = (el) => { S.menu = null; S.modal = { kind: "pbMove", id: el.dataset.id }; };
  const row = (l, k, tag) => `<li><span class="tile sm">${icon((V1.WHERE[V1.cat(k).where] || {}).icon || "home", 14)}</span><span class="grow"><b>${esc(k.name)}</b><span class="faint">${V1.trackTag ? V1.trackTag(V1.trackOf(k)) : ""}${esc(k.owner || "")}</span></span>${tag || ""}</li>`;
  const group = (title, sub, list, l, tag) => (list.length ? `<section class="pm-g"><div class="pm-gh"><b>${title}</b><span class="vt-n tnum">${list.length}</span><span class="faint">${sub}</span></div><ul class="pm-l">${list.map((k) => row(l, k, tag && tag(k))).join("")}</ul></section>` : "");
  MODALS.pbMove = (m) => {
    const l = launchById(m.id); if (!l || !old(l)) return "";
    const p = plan(l), hot = p.gone.filter((k) => started(l, k));
    const was = (k) => p.before.find((b) => b.id === k.id) || k;
    return `<div class="modal he-m lf-m pm-m" role="dialog" aria-modal="true" aria-label="Move ${esc(l.name)} to the new playbook">
      <div class="modal-head"><div><b>Move ${esc(l.name)} to the new playbook?</b><span>${p.before.length} touchpoints now, ${p.after.length} after · nothing changes until you move it</span></div><button class="btn sm" data-act="closeModal">Keep the old plan</button></div>
      <div class="pm-b">
        ${hot.length ? `<div class="tp-al bad"><span class="tp-ali">${icon("alert", 16)}</span><span class="grow"><b>${plural(hot.length, "touchpoint")} already started ${hot.length === 1 ? "leaves" : "leave"} the plan</b><span>${hot.map((k) => esc(k.name)).join(", ")}. ${hot.length === 1 ? "Its" : "Their"} Linear issue${hot.length === 1 ? " stays" : "s stay"} as ${hot.length === 1 ? "it is" : "they are"}; tell the team.</span></span></div>` : ""}
        ${group("Leaves the plan", "Not in the new playbook", p.gone, l, (k) => (started(l, k) ? V1.st(k.lstate && !["Todo", "Backlog"].includes(k.lstate) ? k.lstate : "Started", "warn") : ""))}
        ${group("Added", "New in the playbook", p.added, l)}
        ${p.kept.length ? `<details class="pm-g pm-k"><summary class="pm-gh"><b>Stays</b><span class="vt-n tnum">${p.kept.length}</span><span class="faint">With its work, status and Linear issue</span>${icon("chevD", 14)}</summary><ul class="pm-l">${p.kept.map((k) => { const w = was(k); return row(l, k, w.lstate && !["Todo", "Backlog"].includes(w.lstate) ? V1.st(w.lstate) : ""); }).join("")}</ul></details>` : ""}
      </div>
      <div class="he-acts"><span class="faint pm-f">Linear isn't changed. You can undo it.</span><span class="grow"></span><button class="btn primary" data-act="pbMoveDo" data-id="${l.id}">Move to the new playbook</button></div></div>`;
  };

  ACT.pbMoveDo = (el) => {
    const l = launchById(el.dataset.id); if (!l || !old(l)) return;
    const p = plan(l);
    S.pbUndo = { id: l.id, pick: p.prev ? [...p.prev] : null };
    S.pbMoved[l.id] = { at: toISO(TODAY), by: who(), pick: p.prev ? [...p.prev] : null };
    S.pick[l.id] = p.picks; keep(); S.modal = null;
    HOOKS.log(l.id, "plan", `Moved to the new playbook: ${p.added.length} added, ${p.gone.length} left the plan, ${p.kept.length} stayed`, "");
    toast(`${l.name} is on the new playbook`, { act: "pbMoveUndo", label: "Undo" });
  };
  ACT.pbMoveUndo = () => {
    const u = S.pbUndo; if (!u) return;
    const l = launchById(u.id);
    delete S.pbMoved[u.id];
    if (u.pick) S.pick[u.id] = new Set(u.pick); else delete S.pick[u.id];
    keep(); S.pbUndo = null;
    if (l) { HOOKS.log(l.id, "plan", "Undid the move to the new playbook", ""); toast(`${l.name} is back on its old plan`); }
  };
})();
