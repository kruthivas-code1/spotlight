/* ── Every launch on the new playbook (17 Dec) ──
   Launches planned before 14 Dec kept the old list. On 17 Dec every one of them moved onto the new playbook, so the
   old list is retired and there's nothing left to choose. A touchpoint in both lists keeps its work, status and
   Linear issue (they're kept by its id); an optional one the launch had picked stays picked; the new list's own are
   added; one the new list doesn't have leaves the plan, and Linear isn't changed.
   The move is worked out the same way on every device, so it's the same wherever it runs, and it's saved with the
   launch the next time someone changes it. S.pbMoved: launch id → { at, by, pick: the picks before, or null }. */
(() => {
  if (typeof isV1 !== "function") return;
  S.pbMoved = store.get("pbMoved") || {};
  const keep = () => store.set("pbMoved", S.pbMoved);
  const pb0 = V1.pbNew;
  V1.pbNew = (l) => pb0(l) || !!(l && l.id && S.pbMoved[l.id]);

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

  /* Move every launch that hasn't moved, before each drawing, so a launch that comes in from the shared store moves
     too. Cancelled and removed ones move when they're restored. */
  function moveAll() {
    let n = 0;
    for (const l of LAUNCHES) {
      if (!l || !l.id || String(l.id).startsWith("__") || V1.pbNew(l)) continue;
      const p = plan(l);
      S.pbMoved[l.id] = { at: "2026-12-17", by: "Spotlight", pick: p.prev ? [...p.prev] : null };
      S.pick[l.id] = p.picks; n++;
    }
    if (n) keep();
  }
  const render0 = render;
  render = (...a) => { try { moveAll(); } catch (e) { console.error(e); } return render0(...a); };
})();
