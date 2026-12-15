/* 2 · Assets: the launch's copy, photos and videos, written once. Each says where it fills across the kit. */
(() => {
  S.assetsX ||= {};

  const FEATURE_FIELDS = [
    { key: "name", label: "Feature name", help: "As people will see it.", max: 48, fills: "*" },
    { key: "line", label: "One line", help: "What it does for them, in a sentence.", max: 140, fills: ["early-bird-page", "announcement", "teaser", "teaser-email", "launch-email", "reminder", "new-label", "new-places", "social", "pr-kit", "seo"] },
    { key: "desc", label: "Description", help: "Two or three sentences: what it does and why it matters.", max: 300, area: true, fills: ["launch-email", "reminder", "social", "pr-kit", "seo", "help-article", "support-brief"] },
    { key: "button", label: "Button word", help: "What pressing it does.", max: 20, fills: ["announcement", "launch-email", "reminder"] },
    { key: "who", label: "Who has it", help: "Who gets it, and when everyone does.", max: 120, fills: ["support-brief", "support-kickoff", "support-note"] },
  ];
  const FESTIVAL_FIELDS = [
    { key: "home", label: "Home greeting", help: "Above the prompt box, for the season.", max: 60, fills: ["across-product", "festival-theme"] },
    { key: "chat", label: "Chat, empty state", help: "What a new chat suggests.", max: 90, fills: ["across-product", "templates"] },
    { key: "manage", label: "Manage, banner", help: "The banner over a project's Manage page.", max: 90, fills: ["across-product", "landing-page"] },
    { key: "loading", label: "Loading line", help: "While an app builds.", max: 60, fills: ["across-product", "placeholders"] },
    { key: "support", label: "Support greeting", help: "The first line Support sends.", max: 90, fills: ["across-product", "agent-voice"] },
  ];
  const festDefaults = (l) => ({
    home: `Hi Sarvesh, what will you build this season?`,
    chat: l.festival === "Black Friday" ? "Ask for a sale page, a deals banner or a promo video." : "Ask for a festive theme, a sale page or a holiday video.",
    manage: l.festival === "Black Friday" ? "Get your app ready for Black Friday: one prompt adds a sale." : "Dress your app for the season: one prompt restyles it.",
    loading: l.festival === "Black Friday" ? "Counting down the deals..." : "Wrapping your app with care...",
    support: l.festival === "Black Friday" ? "Happy Black Friday! How can we help with your app?" : "Happy holidays! How can we help with your app?",
  });
  /* Shared with the kit: what a launch's shared copy says, festival or feature. */
  globalThis.sharedCopy = (l) => (l.kind === "festival" ? { ...festDefaults(l), ...(S.copy[l.id] || {}) } : copyOf(l));
  globalThis.copyFields = (l) => (l.kind === "festival" ? FESTIVAL_FIELDS : FEATURE_FIELDS);

  const fillsOf = (l, f) => {
    const kit = kitFor(l);
    return f.fills === "*" ? kit : kit.filter((k) => f.fills.includes(k.id));
  };

  /* Words we use: every field checked against the product's words. */
  const findWords = (l) => {
    const c = sharedCopy(l);
    const out = [];
    for (const f of copyFields(l)) {
      const v = String(c[f.key] || "").toLowerCase();
      for (const w of WORDS) for (const n of w.not) if (new RegExp(`\\b${n.replace(/ /g, "\\s+")}\\b`).test(v)) out.push({ field: f.label, not: n, say: w.say });
    }
    return out;
  };
  const wordsCheck = (l) => {
    const hits = findWords(l);
    return hits.length
      ? `<div class="box late"><h4>${plural(hits.length, "word")} the product doesn't use</h4><ul>${hits.map((h) => `<li>${esc(h.field)}: say "${esc(h.say)}", not "${esc(h.not)}".</li>`).join("")}</ul></div>`
      : `<div class="box quiet"><h4>The copy uses the product's words</h4><ul><li>Every field checked against the list below.</li></ul></div>`;
  };

  const SLOTS = {
    "16:9": [["Picture", "Early bird page", "Marketing"], ["Card picture", "Teaser card", "In the product"], ["Picture", "Announcement Modal", "In the product"], ["Header picture", "Teaser email", "Email and SMS"], ["Header picture", "Launch email", "Email and SMS"], ["Wide picture", "Social media posts", "Marketing"], ["Product screenshots", "PR kit", "Marketing"], ["Cover picture", "SEO blog post", "Product content"], ["Screenshots", "Help article", "For the Support team"]],
    "1:1": [["Square picture", "Social media posts", "Marketing"]],
    "9:16": [["Reel or short", "Social media posts", "Marketing"]],
  };
  const TOTAL = Object.values(SLOTS).flat().length;
  const filesOf = (l) => (S.assetsX[l.id] ||= l.kind === "festival" ? [] : [
    { name: "wide.png", kind: "Photo", shape: "16:9", tint: "a" },
    { name: "square.png", kind: "Photo", shape: "1:1", tint: "b" },
  ]);
  const filled = (l) => [...new Set(filesOf(l).map((f) => f.shape))].reduce((n, s) => n + (SLOTS[s] || []).length, 0);

  const field = (l, f, c) => {
    const v = c[f.key] || "";
    const fills = fillsOf(l, f);
    const ctl = f.area
      ? `<textarea class="textarea" rows="3" maxlength="${f.max}" data-in="assetsField" data-l="${l.id}" data-k="${f.key}">${esc(v)}</textarea>`
      : `<input class="input" maxlength="${f.max}" value="${esc(v)}" data-in="assetsField" data-l="${l.id}" data-k="${f.key}">`;
    return `<div class="field">
      <div class="field-top"><b>${esc(f.label)}</b><span class="tnum" data-count="${f.key}">${v.length} / ${f.max}</span></div>
      <p class="help">${esc(f.help)}</p>${ctl}
      <p class="fills">${fills.length ? `Fills ${plural(fills.length, "place")}: ${esc(fills.map((k) => k.name).join(", "))}` : "Fills nothing at this level"}</p></div>`;
  };

  TABS.assets = (l) => {
    const c = sharedCopy(l);
    const files = filesOf(l);
    const shapes = Object.entries(SLOTS).map(([s, list]) => {
      const on = files.some((f) => f.shape === s);
      return `<li class="${on ? "on" : ""}"><b>${s}</b> · ${esc(list.map(([n, , g]) => `${n} (${g})`).join(", "))}</li>`;
    }).join("");
    return `<div class="lp-grid as-grid">
      <section class="card lp-card">
        <div class="lp-body as-body" data-scroll="assets:${l.id}">
          <div class="as-head"><h2>Copy</h2><p class="muted">Write it once. Every item's first draft is made from it, and changes fill across, except where a field was changed in place.</p></div>
          <div class="as-fields">${copyFields(l).map((f) => field(l, f, c)).join("")}</div>
          <div class="as-words">
            <h2>Words we use</h2><p class="muted">Marketing says what the product says. Examples, to agree with Product and Marketing.</p>
            <div id="as-check">${wordsCheck(l)}</div>
            <div class="as-wordlist">${WORDS.map((w) => `<div><p><b>Say "${esc(w.say)}"</b> <span class="muted">· not ${w.not.map((n) => `"${esc(n)}"`).join(", ")}</span></p><p class="muted">${esc(w.why)}</p></div>`).join("")}</div>
          </div>
        </div>
      </section>
      <section class="card lp-card">
        <div class="card-head"><div><h2>Photos and videos</h2><p>Each fills the slots of its shape across the kit. <span data-filled>${filled(l)} of ${TOTAL}</span> slots filled.</p></div></div>
        <div class="lp-body as-media" data-scroll="media:${l.id}">
          <label class="as-drop" data-drop="${l.id}">
            <input type="file" accept="image/*,video/*" multiple hidden data-in="assetsFiles" data-l="${l.id}">
            ${icon("upload", 20)}<b>Drop photos and videos here</b>
            <span class="muted">or press to choose. Wide, square, portrait and tall shapes each fill their own slots.</span>
          </label>
          ${files.map((f, i) => `<div class="as-file">
            <div class="as-thumb t-${f.tint || "a"} s-${f.shape.replace(":", "-")}">${f.url ? (f.kind === "Video" ? `<video src="${f.url}" muted></video>` : `<img src="${f.url}" alt="">`) : icon(f.kind === "Video" ? "video" : "image", 20)}</div>
            <div class="grow"><b>${esc(f.name)}</b><p class="muted">${f.kind} · ${f.shape}</p>
              <p class="as-fills">Fills ${esc((SLOTS[f.shape] || []).map(([n, item]) => `${n} in ${item}`).join(", "))}</p></div>
            <button class="btn ghost sm icon" style="width:30px" data-act="assetsRemove" data-l="${l.id}" data-i="${i}" aria-label="Remove ${esc(f.name)}">${icon("x", 16)}</button></div>`).join("")}
          <div class="as-shapes"><h4>Shapes this kit needs</h4><ul>${shapes}</ul></div>
        </div>
      </section>
    </div>`;
  };

  IN.assetsField = (el) => {
    const l = launchById(el.dataset.l);
    (S.copy[l.id] ||= {})[el.dataset.k] = el.value;
    const f = copyFields(l).find((x) => x.key === el.dataset.k);
    const cnt = document.querySelector(`[data-count="${el.dataset.k}"]`);
    if (cnt) cnt.textContent = `${el.value.length} / ${f.max}`;
    const chk = document.getElementById("as-check");
    if (chk) chk.innerHTML = wordsCheck(l);
  };

  const shapeOf = (w, h) => {
    const r = w / h;
    return r > 1.3 ? "16:9" : r < 0.75 ? "9:16" : "1:1";
  };
  function addFiles(l, list) {
    for (const file of list) {
      const url = URL.createObjectURL(file);
      const isVideo = file.type.startsWith("video");
      const entry = { name: file.name, kind: isVideo ? "Video" : "Photo", shape: "16:9", url };
      filesOf(l).push(entry);
      const done = (w, h) => { entry.shape = shapeOf(w, h); render(); };
      if (isVideo) { const v = document.createElement("video"); v.onloadedmetadata = () => done(v.videoWidth, v.videoHeight); v.src = url; }
      else { const im = new Image(); im.onload = () => done(im.naturalWidth, im.naturalHeight); im.src = url; }
    }
    toast(`${plural(list.length, "file")} added`);
    render();
  }
  IN.assetsFiles = (el) => { addFiles(launchById(el.dataset.l), [...el.files]); };
  ACT.assetsRemove = (el) => { filesOf(launchById(el.dataset.l)).splice(Number(el.dataset.i), 1); };

  AFTER.push((r) => {
    const d = document.querySelector("[data-drop]");
    if (!d) return;
    d.addEventListener("dragover", (e) => { e.preventDefault(); d.classList.add("over"); });
    d.addEventListener("dragleave", () => d.classList.remove("over"));
    d.addEventListener("drop", (e) => { e.preventDefault(); d.classList.remove("over"); addFiles(launchById(d.dataset.drop), [...e.dataTransfer.files]); });
  });
})();
