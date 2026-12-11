/* ── #/system: Spotlight's design system (11 Dec) ──
   The rules every screen takes from, shown with the real tokens so it never goes stale. Hidden: no link in the
   sidebar, only the URL. The brand switch here is real: Green swaps --accent everywhere (Emergent's own tokens),
   for whoever flips it, on this device. Styles in v1zzzzzzzzzzzzzzzz-ds.css. */
(() => {
  if (typeof isV1 !== "function") return;
  // 12 Dec: one brand for the whole app, kept as "brand": this page, the playground's control panel and a link's
  // ?brand=green all read and write the same one. (It used to be "dsBrand" here; that choice carries over once.)
  const BR = ["blue", "green"];
  if (!store.get("brand") && BR.includes(store.get("dsBrand"))) store.set("brand", store.get("dsBrand"));
  try { const q = new URLSearchParams(location.search).get("brand"); if (BR.includes(q)) store.set("brand", q); } catch (e) {}
  const brand = () => (BR.includes(store.get("brand")) ? store.get("brand") : "blue");
  V1.brand = brand;
  const paint = () => { if (document.documentElement.dataset.brand !== brand()) document.documentElement.dataset.brand = brand(); };
  paint(); AFTER.push(paint);
  ACT.dsBrand = (el) => { store.set("brand", el.dataset.v); paint(); render(); };

  const TYPE = [
    ["Page", "t-page", "24 / 32 · 600", "The page's title: Overview, Launches, Ads Agent", "Every launch"],
    ["Section", "t-section", "18 / 28 · 600", "A card's or a section's title: December 2026, Decisions", "Which touchpoint worked"],
    ["Stat", "t-stat", "24 / 32 · 600", "A number that is the point of its cell", "0 of 21"],
    ["Title", "t-title", "14 / 16 · 600", "The name that leads a row, a card or a tile", "Early bird page"],
    ["Body", "t-body", "14 / 24 · 450", "A sentence you read; it wraps", "Each touchpoint gets ranked by who clicked, then tried it."],
    ["Body small", "t-body-sm", "13 / 18 · 450", "Reading text in a dense panel or a side panel", "A limited offer that nudges an upgrade around launch."],
    ["Label", "t-label", "14 / 16 · 500", "Buttons, tabs, menu rows, a field's name", "Add touchpoint"],
    ["Meta", "t-meta", "12 / 16 · 450, muted", "The quiet line under a name: a date, a type, a count", "Wed 16 Dec · in 5 days"],
    ["Caption", "t-caption", "12 / 16 · 500, muted", "Column headers and group heads", "Launch day"],
  ];
  const INK = [
    ["Ink", "--content-primary", "Names, values, anything you read first"],
    ["Muted", "--content-tertiary", "Dates, types, help: true but secondary"],
    ["Line", "--border-subtle", "Hairlines between rows and around cards"],
    ["Accent", "--accent", "The one main action, today, the selected thing. Blue or Green"],
    ["Late", "--negative", "Off track, late, below target. Only when it is"],
    ["Caution", "--caution", "At risk, festivals, waiting"],
    ["Good", "--positive", "On track, on target, done"],
  ];

  // Each part has its own spec: a base style is a starting point, not a rule for every surface (11 Dec).
  const PARTS = [
    ["Card", "--z-card, hairline", "24 corners · 24 in", "Section title; body", "Holds a section of a page"],
    ["Item", "--z-item; hover one step", "12 corners · 12 in", "Title + meta", "A card's rows and tiles: launch cards, connectors"],
    ["Table row", "none; hover tint", "square · 12 × 16", "Title + meta; caption headers", "Lists to scan: launches, tasks, people"],
    ["Tag", "tint of its meaning", "8 corners · 24 tall", "Caption", "A status beside a name. Never a button"],
    ["Button", "--z-on, or primary", "10 corners · 36 tall", "Label", "One per row; one primary per page"],
    ["Hover card", "--z-float, hairline, elevation 3", "12 corners · 12 × 16", "Title + meta", "What a mark means, on pointing"],
    ["Coach mark", "--z-float, hairline, elevation 3", "16 corners · 16 in", "Title + body small; one button", "A first-time hint, pointing at one thing"],
    ["Menu", "--z-float, hairline, elevation 3", "12 corners · 4 in; rows 32", "Label", "Choices from a button"],
    ["Side panel", "--z-float, edge hairline", "square · 24 in; footer 72", "Section title; body small; one action", "One task or one item, opened from a row"],
  ];

  SCREENS.system = () => {
    const swatch = ([n, v, use]) => `<div><i style="background:var(${v})"></i><span class="t-title">${n}</span><span class="ds-code">${v}</span><span class="t-meta">${use}</span></div>`;
    return `<div class="page v1p">${V1.head({ title: "Design system", meta: "The rules every screen takes from. Hidden: only this link opens it." })}
    <div class="ds">
      <section class="card ds-sec">
        <header><h2 class="t-section">Try it</h2><p>The theme and the brand change the whole app, not just this page.</p></header>
        <div class="ds-bar">
          <span>Theme ${themeSwitch()}</span>
          <span>Brand <span class="seg" role="group" aria-label="Brand">${[["blue", "Blue"], ["green", "Green"]].map(([k, v]) => `<button data-act="dsBrand" data-v="${k}" aria-pressed="${brand() === k}">${v}</button>`).join("")}</span></span>
          <a class="btn primary" href="#/launches">Primary action</a>
        </div>
      </section>

      <section class="card ds-sec">
        <header><h2 class="t-section">Type</h2><p>Nine roles. Pick by what the text does, not how big it should look. Nothing else is set by hand.</p></header>
        <div class="ds-tbl"><div class="ds-th">Role</div><div class="ds-th">Looks like</div><div class="ds-th">Size · weight</div><div class="ds-th">Use it for</div>
          ${TYPE.map(([n, c, spec, use, ex]) => `<div><span class="t-title">${n}</span>&nbsp;<code>.${c}</code></div><div><span class="${c}">${ex}</span></div><div><span class="t-meta">${spec}</span></div><div><span class="t-body-sm">${use}</span></div>`).join("")}
        </div>
      </section>

      <section class="card ds-sec">
        <header><h2 class="t-section">Surfaces</h2><p>One ladder, the same in light and dark. Everything sits one step above what holds it. Point at the row: hover is a flat tint, one step; nothing lifts or gains a border.</p></header>
        <div class="ds-ladder">
          <div class="ds-l1">
            <div class="ds-step"><span class="t-caption">Card · --z-card</span><span class="t-meta">Holds a section. 24 corners, a hairline.</span></div>
            <div class="ds-l2"><span class="tile sm">📣</span><span class="ds-step"><span class="t-title">Item · --z-item</span><span class="t-meta">A card's rows, tiles and tracks</span></span><span class="ds-l3">On · --z-on</span></div>
            <div class="ds-l4"><span class="t-title">Float · --z-float</span><span class="t-meta">Hover cards, menus, the side panel. A hairline and the elevation token.</span></div>
          </div>
          <span class="t-meta" style="display:block;margin-top:12px">Page · --z-page</span>
        </div>
      </section>

      <section class="card ds-sec">
        <header><h2 class="t-section">Parts</h2><p>Each part has its own spec. A base style is where a part starts, not a rule that fits every surface.</p></header>
        <div class="ds-tbl ds-parts"><div class="ds-th">Part</div><div class="ds-th">Surface</div><div class="ds-th">Shape</div><div class="ds-th">Type · use</div>
          ${PARTS.map(([n, sf, sh, ty, use]) => `<div><span class="t-title">${n}</span></div><div><span class="t-meta">${sf}</span></div><div><span class="t-meta">${sh}</span></div><div class="ds-step"><span class="t-body-sm">${ty}</span><span class="t-meta">${use}</span></div>`).join("")}
        </div>
      </section>

      <section class="card ds-sec">
        <header><h2 class="t-section">Colour</h2><p>Grey does the work. Colour only when it means something, and always the same thing.</p></header>
        <div class="ds-sw">${INK.map(swatch).join("")}</div>
      </section>

      <section class="card ds-sec">
        <header><h2 class="t-section">Status and actions</h2><p>A status is a small tinted tag beside the name. A row has at most one button; the page has one primary.</p></header>
        <div class="ds-row"><span class="ds-tag off">Off track</span><span class="ds-tag risk">At risk</span><span class="ds-tag on">On track</span><span class="ds-tag plain">Not scheduled</span></div>
        <div class="ds-row"><a class="btn primary" href="#/system">Primary</a><a class="btn" href="#/system">Secondary</a><span class="seg" role="group"><button aria-pressed="true">Week</button><button aria-pressed="false">Month</button></span></div>
      </section>
    </div></div>`;
  };
})();
