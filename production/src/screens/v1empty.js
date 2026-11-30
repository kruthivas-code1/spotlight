/* Empty states: what a team with no launches yet sees. One shape everywhere (a quiet icon, a title,
   one sentence on what will land here and from where, at most one action), so a new user learns
   the tool from the empty screens instead of a row of zeros. The sample view never reaches these. */
(() => {
  V1.none = () => !LAUNCHES.length;
  V1.blank = ({ ic = "inbox", title, text, action = "" }) => `<div class="blank">
    <span class="blank-ic">${icon(ic, 18)}</span>
    <h3>${esc(title)}</h3>
    <p>${esc(text)}</p>${action ? `<div class="blank-cta">${action}</div>` : ""}
  </div>`;
  V1.newBtn = (label = "New launch") => `<a class="btn primary" href="#/new">${icon("plus", 16)}<span class="lbl">${esc(label)}</span></a>`;

  /* The home's first run: in the slot beside the calendar, where Needs attention will be once there's work. */
  V1.firstRun = () => {
    // The same four steps, with the same names, as New launch's step bar, so the card previews the flow it opens.
    const steps = [
      ["What", "Name it, say what it is, and pick its size and who gets it"],
      ["When", "Pick a day. Other launches, festivals and quiet days are flagged"],
      ["How", "See the plan on a timeline and switch off what you don't need"],
      ["Review", "Preview it all, then create. Each team finds its part in My items"],
    ];
    // A member who doesn't plan launches has nothing to start here; say where their part will show instead.
    if (V1.canPlan && !V1.canPlan()) return `<section class="card fr fr-mem"><div class="fr-body"><h2>No launches yet</h2><p class="muted">When one is planned, your team's part shows in My items, each with its due date.</p><a class="btn" href="#/mine">My items</a></div></section>`;
    return `<section class="card fr">
      <div class="fr-body">
        <h2>Plan your first launch</h2>
        <p class="muted">A launch’s plan, words and teams, in one place. Four short steps:</p>
        ${V1.newBtn()}
      </div>
      <ol class="fr-steps fr-4">${steps.map(([t, d], i) => `<li class="fr-step"><span class="fr-n tnum">${i + 1}</span><span class="grow"><b>${t}</b><span class="faint">${d}</span></span></li>`).join("")}</ol>
      <div class="fr-foot"><a href="#/playbook">The playbook</a><a href="#/how">How it works</a></div>
    </section>`;
  };
})();
