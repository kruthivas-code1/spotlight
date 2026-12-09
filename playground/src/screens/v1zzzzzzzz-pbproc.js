/* ── The playbook, while it is reworked (9 Dec) ──
   The built playbook needs a lot of change, so for now the page only says how a launch runs, as a picture: from its
   size to its results. It carries a Work in progress tag, and so does its sidebar item. ⌘K › The playbook › Page
   brings back the built playbook (with whichever Layout is picked there). */
(() => {
  if (typeof isV1 !== "function") return;
  S.pbProc = store.get("pbProc") === "built" ? "built" : "process";
  const proc = () => S.pbProc !== "built";

  const STEPS = [
    ["flag", "Pick the size", "Big launch, Feature, Improvement or Festival. The size decides how much a launch gets."],
    ["calendar", "Set the day", "Launch day and its time. Everything in the plan counts back from it."],
    ["grid", "The plan is made", "Every touchpoint the size gets, each with its team and a ready-by date."],
    ["check", "Teams make their parts", "Each touchpoint is a request in Linear and a row in My items."],
    ["bolt", "Launch day", "Touchpoints go out at their times, within each channel's message limit."],
    ["chart", "Results", "How each touchpoint did against its target, from MoEngage."],
  ];
  const page = () => `<div class="page v1p pp-page">
      ${V1.head({ title: "The playbook", status: V1.st ? V1.st("Work in progress", "warn") : "", meta: "How a launch runs, from its size to its results" })}
      <section class="card pp-card">
        <ol class="pp-flow">${STEPS.map(([ic, t, d]) => `<li class="pp-step"><span class="pp-ic">${icon(ic, 16)}</span><b>${t}</b><span>${d}</span></li>`).join("")}</ol>
        <p class="pp-note">${icon("clock", 14)}<span>The full playbook, with every touchpoint and rule, is being reworked. Until then this is how it works.</span></p>
      </section>
    </div>`;
  const prev = SCREENS.playbook;
  SCREENS.playbook = (r) => (isV1() && proc() && !r.sub ? page() : prev(r));

  const side = HOOKS.sidebar;
  HOOKS.sidebar = (r) => {
    const out = side(r);
    if (!isV1() || typeof out !== "string" || !proc()) return out;
    return out.replace('<span class="sb-t">The playbook</span>', '<span class="sb-t">The playbook</span><span class="sb-wip" aria-label="Work in progress">WIP<span class="sb-tip" role="tooltip">Work in progress</span></span>');
  };
})();
