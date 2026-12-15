/* 3 · Kit: every item by what's due, filled from the shared assets, editable in place, with its Linear issue and approval. */
(() => {
  S.kitX ||= { fields: {} };

  /* An item's copy fields: each has a shared default built from the launch's assets. */
  function fieldsFor(l, k) {
    const c = sharedCopy(l);
    if (l.kind === "festival") {
      if (k.id === "across-product") return copyFields(l).map((f) => ({ key: f.key, label: f.label, max: f.max, v: c[f.key] }));
      return [
        { key: "title", label: "Title", max: 60, v: `${l.festival} on Emergent` },
        { key: "line", label: "Line", max: 140, v: k.id === "special-offer" && !EMPTY ? `${l.festival}: 30% off Pro for a year, this week only.` : c.manage },
      ];
    }
    switch (k.id) {
      case "social": return [
        { key: "x", label: "X", max: 280, v: `${c.name} is live for everyone on Emergent. ${c.line}` },
        { key: "li", label: "LinkedIn", max: 3000, v: `Today ${c.name} is live for every Emergent user.\n\n${c.desc}`, area: true },
        { key: "ig", label: "Instagram caption", max: 2200, v: `${c.name}, live now. ${c.line} Link in bio.`, area: true },
      ];
      case "teaser": case "teaser-email": case "launch-email": case "reminder": return [
        { key: "subject", label: "Subject", max: 80, v: ["teaser", "teaser-email"].includes(k.id) ? `Coming soon: ${c.name}` : k.id === "reminder" ? `Have you tried ${c.name}?` : `New: ${c.name}` },
        { key: "heading", label: "Heading", max: 60, v: ["teaser", "teaser-email"].includes(k.id) ? `${c.name} is almost here` : `${c.name} is here` },
        { key: "body", label: "Body", max: 400, v: ["teaser", "teaser-email"].includes(k.id) ? c.line : c.desc, area: true },
        { key: "button", label: "Button", max: 20, v: c.button },
      ];
      case "sms": return [{ key: "text", label: "Text", max: 160, v: `${c.name} is live on Emergent. ${c.line}`, area: true }];
      case "support-brief": return [
        { key: "what", label: "What it is", max: 400, v: c.desc, area: true },
        { key: "who", label: "Who has it", max: 120, v: c.who },
      ];
      case "help-article": case "seo": case "pr-kit": case "early-bird-page": return [
        { key: "title", label: "Title", max: 80, v: k.id === "early-bird-page" ? `Be first to try ${c.name}` : k.id === "help-article" ? `Using ${c.name}` : c.name },
        { key: "summary", label: "Summary", max: 300, v: k.id === "early-bird-page" ? c.line : c.desc, area: true },
      ];
      case "special-offer": return [
        { key: "title", label: "Title", max: 60, v: `Try ${c.name} on Pro` },
        { key: "line", label: "Line", max: 140, v: `Upgrade this week and get your first month of Pro at half price.` },
      ];
      default: return [
        { key: "title", label: "Title", max: 60, v: c.name },
        { key: "line", label: "Line", max: 140, v: c.line },
        { key: "button", label: "Button", max: 20, v: c.button },
      ];
    }
  }
  const fkey = (l, k, f) => `${l.id}:${k.id}:${f}`;
  const valOf = (l, k, f) => { const o = S.kitX.fields[fkey(l, k, f.key)]; return o != null ? o : f.v; };
  const vals = (l, k) => Object.fromEntries(fieldsFor(l, k).map((f) => [f.key, valOf(l, k, f)]));

  /* A preview of where people meet it; [data-pv] nodes update as you type. */
  const pv = (key, v) => `<span data-pv="${key}">${esc(v)}</span>`;
  function preview(l, k) {
    const v = vals(l, k);
    if (l.kind === "festival" && k.id === "across-product") {
      return `<div class="kp-list">${copyFields(l).map((f) => `<div><span class="muted">${esc(f.label)}</span><p>${pv(f.key, v[f.key])}</p></div>`).join("")}</div>`;
    }
    if (k.id === "social") {
      return `<div class="kp-social"><div class="kp-ghost"></div>
        <div class="kp-post"><div class="row"><span class="kp-av">${LOGO(12)}</span><div><b>Emergent</b><span class="faint">@emergent · now</span></div></div>
          <p>${pv("x", v.x)}</p><div class="kp-media">${LOGO(16)}${icon("arrowR", 12)}${LOGO(16)}</div>
          <div class="row faint kp-acts"><span>Reply</span><span>Repost</span><span>1.2K likes</span></div></div><div class="kp-ghost"></div></div>`;
    }
    if (v.subject != null) {
      return `<div class="kp-email"><div class="kp-email-top"><b>${pv("subject", v.subject)}</b><span class="faint">Emergent · updates@emergent.sh</span></div>
        <div class="kp-email-card">${LOGO(16)}<div class="kp-media wide"></div><h4>${pv("heading", v.heading)}</h4><p>${pv("body", v.body)}</p><span class="kp-btn">${pv("button", v.button)}</span></div></div>`;
    }
    if (v.text != null) {
      return `<div class="kp-phone"><span class="faint">Emergent · now</span><p class="kp-bubble">${pv("text", v.text)}</p></div>`;
    }
    const keys = Object.keys(v);
    return `<div class="kp-card"><div class="kp-media wide"></div>
      ${keys.map((key, i) => i === 0 ? `<h4>${pv(key, v[key])}</h4>` : key === "button" ? `<span class="kp-btn">${pv(key, v[key])}</span>` : `<p>${pv(key, v[key])}</p>`).join("")}</div>`;
  }

  const STATUS = ["draft", "review", "approved"];
  const STATUS_NAME = { draft: "Draft", review: "In review", approved: "Approved" };

  TABS.kit = (l, r) => {
    const kit = hook("kitList", l, r) || kitFor(l);
    const k = kit.find((x) => x.id === r.sub) || kit.find((x) => x.late) || kit[0];
    const approved = kit.filter((x) => x.status === "approved").length;
    const late = kit.filter((x) => x.late).length;
    const seg = kit.map((x) => `<a href="#/l/${l.id}/kit/${x.id}" class="kb-seg ${x.status} ${x.late ? "late" : ""} ${x.id === k.id ? "cur" : ""}" aria-label="${esc(x.name)}"></a>`).join("");
    const groups = [];
    const push = (name, items) => items.length && groups.push([name, items]);
    if (launchDate(l)) {
      const soon = addDays(TODAY, 7);
      push("Late", kit.filter((x) => x.late));
      push("Due this week", kit.filter((x) => !x.late && x.due <= soon));
      push("Later", kit.filter((x) => !x.late && x.due > soon));
    } else push("By days before launch", kit);
    const list = groups.map(([name, items]) => `<h4 class="kl-group">${name} <span>${items.length}</span></h4>${items.map((x) => `
      <a class="kl-item ${x.id === k.id ? "on" : ""}" href="#/l/${l.id}/kit/${x.id}">
        <span class="kl-ic">${icon(KIT_GROUPS[x.group].icon, 16)}</span>
        <span class="grow"><b>${esc(x.name)}</b><span class="muted">${esc(x.owner)}</span></span>
        <span class="tnum kl-due ${x.late ? "late-ink" : "muted"}">${x.due ? fmtDay(x.due) : `${x.before}d before`}</span>
        ${hook("kitBadge", x) ?? (x.status === "approved" ? `<span class="kl-ok">${icon("check", 14)}</span>` : "")}</a>`).join("")}`).join("");
    const fields = fieldsFor(l, k).map((f) => {
      const changed = S.kitX.fields[fkey(l, k, f.key)] != null;
      const v = valOf(l, k, f);
      const ctl = f.area
        ? `<textarea class="textarea" rows="${f.key === "li" ? 4 : 3}" data-in="kitField" data-l="${l.id}" data-i="${k.id}" data-k="${f.key}" data-max="${f.max}">${esc(v)}</textarea>`
        : `<input class="input" value="${esc(v)}" data-in="kitField" data-l="${l.id}" data-i="${k.id}" data-k="${f.key}" data-max="${f.max}">`;
      return `<div class="field"><div class="field-top"><b>${esc(f.label)}</b><span data-src="${f.key}">${changed ? `Changed here · <button class="kf-reset" data-act="kitReset" data-key="${fkey(l, k, f.key)}">Use shared</button>` : "From shared assets"} <span class="tnum" data-count="${f.key}">${v.length} / ${f.max}</span></span></div>${ctl}</div>`;
    }).join("");
    const si = STATUS.indexOf(k.status);
    const owner = l.kind === "festival" ? POD : POD;
    const footLine = { draft: `When it reads right, send it to ${owner} to approve.`, review: `${owner} is reviewing it. Approve when it's right.`, approved: "Approved. It goes out as written, on its day." }[k.status];
    const footBtn = { draft: `<button class="btn primary" data-act="kitStatus" data-l="${l.id}" data-i="${k.id}" data-to="review">Send for review</button>`, review: `<button class="btn" data-act="kitStatus" data-l="${l.id}" data-i="${k.id}" data-to="draft">Back to draft</button><button class="btn primary" data-act="kitStatus" data-l="${l.id}" data-i="${k.id}" data-to="approved">Approve</button>`, approved: `<button class="btn" data-act="kitStatus" data-l="${l.id}" data-i="${k.id}" data-to="draft">Reopen</button>` }[k.status];
    const slots = l.kind === "festival" ? [] : ["Picture"];
    return `<div class="kb-progress"><div class="kb-bar">${seg}</div><span class="tnum">${approved} of ${kit.length} approved${late ? ` · <span class="late-ink">${late} late</span>` : ""}</span></div>
    <div class="kit-grid">
      <section class="card kit-list" data-scroll="kitlist:${l.id}">${list}</section>
      <section class="card lp-card kit-ed">
        <div class="ke-head">${l.kind === "festival" ? `<span class="muted ke-kind">${esc(k.kind)}</span>` : ""}
          <h2>${esc(k.name)}</h2>
          <p class="row muted ke-meta"><span>${esc(k.owner)}</span><span>·</span><span class="${k.late ? "late-ink" : ""}">Due ${k.due ? fmtDay(k.due) : `${k.before} days before`}</span>${k.real ? `<span>·</span><span class="chip">${icon("link", 12)}&nbsp;Linear ${esc(k.linear)}</span>` : ""}</p></div>
        <div class="lp-body ke-body" data-scroll="kited:${l.id}:${k.id}">
          <div class="ke-cols">
            <div class="ke-copy"><h3>Copy</h3><p class="muted ke-help">Filled from the launch's shared assets. Change a field here and it's this item's own; Use shared puts it back.</p>${fields}</div>
            <div class="ke-prev"><h3>Preview</h3><p class="muted ke-help">Where people see it, as you type.</p><div class="ke-frame">${preview(l, k)}</div></div>
          </div>
          <div class="ke-assets"><h3>Assets</h3>${slots.length ? `<div class="row"><span class="as-thumb t-a" style="width:72px">${icon("image", 16)}</span><span class="muted">Picture · 16:9 · from shared assets, wide.png</span><a class="btn sm" href="#/l/${l.id}/assets">Change in assets</a></div>` : `<p class="muted">No pictures for this item; the festival theme supplies them.</p>`}</div>
        </div>
        ${hook("kitFoot", l, k) ?? `<div class="lp-foot ke-foot">
          <div class="ke-steps">${STATUS.map((s, i) => `<span class="${i <= si ? "on" : ""}">${STATUS_NAME[s]}</span>`).join("<i></i>")}</div>
          <span class="muted grow ke-line">${footLine}</span>${footBtn}</div>`}
      </section>
    </div>`;
  };

  IN.kitField = (el) => {
    const key = `${el.dataset.l}:${el.dataset.i}:${el.dataset.k}`;
    const fresh = S.kitX.fields[key] == null;
    S.kitX.fields[key] = el.value;
    const cnt = document.querySelector(`[data-count="${el.dataset.k}"]`);
    if (cnt) cnt.textContent = `${el.value.length} / ${el.dataset.max}`;
    document.querySelectorAll(`[data-pv="${el.dataset.k}"]`).forEach((n) => (n.textContent = el.value));
    if (fresh) {
      const src = document.querySelector(`[data-src="${el.dataset.k}"]`);
      if (src) src.innerHTML = `Changed here · <button class="kf-reset" data-act="kitReset" data-key="${key}">Use shared</button> <span class="tnum" data-count="${el.dataset.k}">${el.value.length} / ${el.dataset.max}</span>`;
    }
  };
  ACT.kitReset = (el) => { delete S.kitX.fields[el.dataset.key]; };
  ACT.kitStatus = (el) => {
    const id = `${el.dataset.l}:${el.dataset.i}`;
    S.kit[id] = { ...(S.kit[id] || {}), status: el.dataset.to };
    toast({ review: "Sent to ToF pod for review", approved: "Approved", draft: "Back to draft" }[el.dataset.to]);
  };
  /* V1's touchpoint panel edits the same words with the same preview. */
  globalThis.KIT = { fieldsFor, valOf, preview };
})();
