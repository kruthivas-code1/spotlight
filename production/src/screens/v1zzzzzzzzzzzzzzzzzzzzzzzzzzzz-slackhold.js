/* ── Slack messages are held until an admin turns sending on (15 Dec) ──
   Connecting Slack must not start posting at once: the team wants to set things up first. So every message
   Spotlight would send (asks to review, approvals, changes asked, a skipped touchpoint's reason, notes, nudges,
   new owners) goes into one list, Messages for Slack, on Settings › Connections › Slack. Nothing leaves it until
   Slack is connected and an admin turns on "Send as they happen"; at that moment they choose whether what's
   waiting goes out or is dropped. Until then each message can be dropped on its own.
   The list is shared with the team (spotlight/team), so it's the same for every admin. */
(() => {
  if (typeof V1 === "undefined") return;
  S.slackOut ||= store.get("slackOut") || [];
  S.slackSend = S.slackSend || store.get("slackSend") === true;
  const keep = () => { store.set("slackOut", S.slackOut); store.set("slackSend", S.slackSend); };
  const connected = () => !!(S.cx && S.cx.slack && S.cx.slack.st === "on");
  const live = () => connected() && S.slackSend;
  const admin = () => (V1.role ? V1.role() === "admin" : V1.canAdminPb && V1.canAdminPb());
  V1.slackLive = live;

  /* What a log entry tells whom. Work you do on your own task (start, links) tells nobody. */
  const parts = (key) => { const [lid, kid] = String(key).split(":"), l = launchById(lid); return { l, k: l ? kitFor(l).find((x) => x.id === kid) : null }; };
  const whoOn = (l, k) => { try { return V1.tpLinear(l, k).who || ""; } catch (e) { return ""; } };
  const chan = (l) => "#" + String(l.name || l.id).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const TELL = {
    sent: (l, k, e) => [V1.leadOf ? V1.leadOf(l) : "", `${e.by || "Someone"} sent ${k.name} for review`],
    approved: (l, k) => [whoOn(l, k), `${k.name} is approved`],
    changes: (l, k, e) => [whoOn(l, k), `Changes asked on ${k.name}${e.why ? `: “${e.why}”` : ""}`],
    reopen: (l, k, e) => [whoOn(l, k), `${k.name} was reopened${e.why ? `: “${e.why}”` : ""}`],
    removed: (l, k, e) => [chan(l), `${k.name} is skipped${e.why ? `: “${e.why}”` : ""}`],
    restored: (l, k) => [chan(l), `${k.name} is back on the plan`],
    time: (l, k) => [V1.leadOf ? V1.leadOf(l) : "", `More time asked on ${k.name}`],
    nudge: (l, k) => [whoOn(l, k), `A nudge about ${k.name}, which is late`],
    note: (l, k, e) => [whoOn(l, k), `${k.name}: ${e.t}`],
  };
  const push = (l, k, to, text) => {
    if (!to || live()) return; // once sending is on it goes straight out, so nothing waits
    S.slackOut.push({ id: `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, at: Date.now(), lid: l.id, lname: l.name, to, text });
    keep();
  };
  const watch = (name, keyOf) => {
    const f = ACT[name]; if (!f) return;
    ACT[name] = (el) => {
      const key = keyOf(el); const n0 = key ? (S.tpLog[key] || []).length : 0, c0 = key ? ((S.tpNotes || {})[key] || []).length : 0;
      const r = f(el);
      if (key) {
        const { l, k } = parts(key);
        if (l && k) {
          for (const e of (S.tpLog[key] || []).slice(n0)) { const t = TELL[e.kind]; if (t) { const [to, text] = t(l, k, e); push(l, k, to, text); } }
          for (const nt of ((S.tpNotes || {})[key] || []).slice(c0)) push(l, k, whoOn(l, k), `${k.name}: “${nt.t}”`);
        }
      }
      return r;
    };
  };
  const byKey = (el) => el && el.dataset && el.dataset.key;
  ["v1SendReview", "lh4Approve", "lh4Restore", "lh4Comment", "tfAskTime", "tpNudge", "tpReYes"].forEach((n) => watch(n, byKey));
  watch("lh4Do", () => S.tpAsk && S.tpAsk.key);
  // Undo takes the message back too, if it hasn't gone.
  const undo0 = ACT.tfUndo;
  if (undo0) ACT.tfUndo = (el) => { const u = S.tfUndo, r = undo0(el); if (u && !live()) { const t = u.t || 0; S.slackOut = S.slackOut.filter((m) => m.at < t - 50); keep(); } return r; };

  /* Toasts that promise Slack say the message is held while it is. */
  const toast0 = toast;
  toast = (m, a) => {
    if (typeof m === "string" && /Slack/.test(m) && !/Paste it in Slack/.test(m) && !live()) {
      m = m.replace(/(hears?) in Slack/g, "$1 once Slack sends").replace(/went to the launch's Slack channel/, "waits for the launch's Slack channel");
      if (/,? in Slack/.test(m)) m = m.replace(/,? in Slack/g, "") + " · held for Slack";
    }
    return toast0(m, a);
  };

  /* Settings › Connections › Slack: the held messages under the connection. */
  const when = (t) => { const d = new Date(t); return d.toDateString() === new Date().toDateString() ? "Today" : fmtDay(d); };
  const section = () => {
    const list = S.slackOut, n = list.length, on = connected(), A = admin();
    const status = !on ? "Slack isn't connected. Spotlight keeps every message here, and nothing is sent until Slack is connected and sending is turned on."
      : S.slackSend ? "Sending as they happen. Nothing is waiting." : "Connected, sending is held. Messages wait here until you send them or turn sending on.";
    const sw = `<label class="sw"><input type="checkbox" role="switch" data-in="shSend" ${S.slackSend && on ? "checked" : ""} ${on && A ? "" : "disabled"} aria-label="Send as they happen"><i></i></label>`;
    const rows = list.slice().reverse().map((m) => `<li class="sh-r"><span class="sh-ic">${icon("chat", 16)}</span><span class="grow sh-tx"><b>${esc(m.to)}</b><span>${esc(m.text)}</span></span><span class="sh-m">${esc(m.lname || "")} · ${when(m.at)}</span>${A ? `<button class="btn sm ghost" data-act="shDrop" data-id="${m.id}">Drop</button>` : ""}</li>`).join("");
    return `<section class="nl-card ap-card2 sh">
      <div class="sh-h"><span class="grow"><b>Messages for Slack</b><span>${status}</span></span><span class="sh-sw"><span>Send as they happen</span>${sw}</span></div>
      ${n ? `<ul class="sh-l">${rows}</ul>` : `<p class="sh-none">Nothing waiting.</p>`}
      ${n && A ? `<div class="cx-acts"><button class="btn" data-act="shDropAll">Drop all</button><span class="grow"></span>${on ? `<button class="btn primary" data-act="shSendAll">Send ${plural(n, "message")} now</button>` : ""}</div>` : ""}
    </section>`;
  };
  const P = V1.setPages || (typeof PAGES !== "undefined" ? PAGES : null);
  if (P && P.slack) { const page0 = P.slack; P.slack = () => page0() + section(); }

  ACT.shDrop = (el) => { S.slackOut = S.slackOut.filter((m) => m.id !== el.dataset.id); keep(); toast("Dropped. It won't be sent"); };
  ACT.shDropAll = () => { S.modal = { kind: "shAsk", what: "drop" }; };
  ACT.shSendAll = () => { if (!connected()) return false; const n = S.slackOut.length; S.slackOut = []; keep(); toast(`${plural(n, "message")} sent to Slack`); };
  IN.shSend = (el) => {
    if (!connected() || !admin()) return true;
    if (!el.checked) { S.slackSend = false; keep(); toast("Sending held. New messages wait here"); return true; }
    if (S.slackOut.length) { el.checked = false; S.modal = { kind: "shAsk", what: "on" }; return true; }
    S.slackSend = true; keep(); toast("Slack messages now go out as they happen"); return true;
  };
  MODALS.shAsk = (m) => {
    const n = S.slackOut.length, drop = m.what === "drop";
    const head = drop ? [`Drop ${plural(n, "message")}?`, "None of them will be sent. Everything still shows in Spotlight."]
      : ["Turn on sending?", `${plural(n, "message")} ${n === 1 ? "is" : "are"} waiting from before. Send ${n === 1 ? "it" : "them"} now, or drop ${n === 1 ? "it" : "them"} and start fresh. New messages go out as they happen either way.`];
    const foot = drop ? `<button class="btn" data-act="closeModal">Cancel</button><button class="btn danger" data-act="shGo" data-v="drop">Drop all</button>`
      : `<button class="btn" data-act="closeModal">Cancel</button><button class="btn" data-act="shGo" data-v="fresh">Drop them</button><button class="btn primary" data-act="shGo" data-v="send">Send ${n === 1 ? "it" : "them"}</button>`;
    return `<div class="modal he-m" role="dialog" aria-modal="true" aria-label="${esc(head[0])}" style="width:min(440px,100%)">
      <div class="modal-head"><div><b>${esc(head[0])}</b><span>${esc(head[1])}</span></div></div>
      <div class="cm-foot"><span class="grow"></span>${foot}</div></div>`;
  };
  ACT.shGo = (el) => {
    const v = el.dataset.v, n = S.slackOut.length; S.modal = null; S.slackOut = [];
    if (v === "drop") { keep(); toast(`Dropped ${plural(n, "message")}`); return; }
    S.slackSend = true; keep(); toast(v === "send" ? `${plural(n, "message")} sent. New ones go out as they happen` : "Started fresh. New messages go out as they happen");
  };
})();
