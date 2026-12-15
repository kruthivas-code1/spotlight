/* ── Core: helpers, the derived model, state, router, shell. ──────────────────────────────
   How a screen plugs in (for screen files):
     SCREENS.name = (route) => html          // a top-level page: #/name/sub
     TABS.plan|assets|kit|preview = (launch, route) => html   // a launch page's step: #/l/<id>/<tab>/<sub>
     ACT.name = (el, event) => { ... }        // click on [data-act="name"]; re-renders unless it returns false
     IN.name = (el, event) => { ... }         // input/change on [data-in="name"]; no re-render unless it returns true
     AFTER.push((route) => {})                // runs after every render (focus, measuring, motion)
   Links: data-go="#/l/sma/kit" or a plain href. Keep scroll across re-renders with data-scroll="<unique key>".
   Everything renders from S (state) + data.js; render() redraws the whole app.             */

/* A cache for work that's the same within one redraw (a launch's kit, its health). Cleared on every redraw and action. */
let GEN = 0;
const MEMO = new Map();
let RENDERING = false;   // only a redraw caches: actions that change state and read it back always compute fresh
const memo = (key, fn) => { if (!RENDERING) return fn(); if (MEMO.gen !== GEN) { MEMO.clear(); MEMO.gen = GEN; } if (MEMO.has(key)) return MEMO.get(key); const v = fn(); MEMO.set(key, v); return v; };
const SCREENS = {};
const TABS = {};
const ACT = {};
const IN = {};
const AFTER = [];
/* V1 hooks. Screens call hook("name", …); it answers only in V1, so Original renders exactly as it did. */
const HOOKS = {};
const isV1 = () => S.version === "v1";
const hook = (name, ...args) => (isV1() && HOOKS[name] ? HOOKS[name](...args) : undefined);

/* ── Helpers ── */
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DOW_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MON_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const parseISO = (iso) => { if (!iso) return null; const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d); };
const toISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const sameDay = (a, b) => a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const daysFrom = (a, b) => Math.round((new Date(b.getFullYear(), b.getMonth(), b.getDate()) - new Date(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
const mondayOf = (d) => addDays(d, -((d.getDay() + 6) % 7));
const fmtDay = (d) => (d ? `${DOW[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}` : "");          // Thu 19 Nov
const fmtDM = (d) => `${d.getDate()} ${MON[d.getMonth()]}`;                                          // 19 Nov
const fmtLong = (d) => `${DOW_LONG[d.getDay()]} ${d.getDate()} ${MON_LONG[d.getMonth()]}`;           // Thursday 12 November
const inDays = (d) => { const n = daysFrom(TODAY, d); return n === 0 ? "today" : n === 1 ? "tomorrow" : n > 0 ? `in ${n} days` : n === -1 ? "yesterday" : `${-n} days ago`; };
const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
/* Empty mode keeps its own drafts, so trying it never touches the sample's; the look (theme, version, folds) is shared. */
const STORE_SHARED = new Set(["theme", "version", "sbOpen", "sbMini", "empty", "connLinear", "connMoe", "ctlTab", "role", "brand", "me", "pbRole", "evRole",
  "ovSide", "wkLook", "mbPage", "mbLook", "pbLook", "pbLayout", "pbView", "pbMode", "tlLook", "lpLook", "lpCal", "n3Bar", "n3Fit", "n3Design", "typeSys", "brandUse", "nlFlow", "whatV", "welBg", "auth", "slackOn", "tpLook", "signLook", "sbLaunch", "ovSwitch", "ovReport", "pbProc", "ovView"]);  // ⌘K settings hold across empty and sample
// A control set only while empty, before every control was shared, is kept; where both were set, the sample's wins (1 Dec).
try { for (const k of STORE_SHARED) { const old = localStorage.getItem("spotlight-empty:" + k); if (old == null) continue; if (localStorage.getItem("spotlight:" + k) == null) localStorage.setItem("spotlight:" + k, old); localStorage.removeItem("spotlight-empty:" + k); } } catch {}
const storeKey = (k) => (EMPTY && !STORE_SHARED.has(k) ? "spotlight-empty:" : "spotlight:") + k;
/* Inline images become blob URLs once: a page with many previews then carries short links,
   not the same 250 KB of picture data in every one, and each redraw stays quick. */
try {
  for (const k of Object.keys(IMG)) {
    const v = IMG[k]; if (typeof v !== "string" || !v.startsWith("data:")) continue;
    const [head, b64] = v.split(","), bin = atob(b64), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    IMG[k] = URL.createObjectURL(new Blob([u], { type: head.slice(5).split(";")[0] }));
  }
} catch (e) { /* keep the data URLs */ }

const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(storeKey(k))); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(storeKey(k), JSON.stringify(v)); } catch {} },
};

/* ── Icons: one stroke set, 24 grid ── */
const ICONS = {
  minus: '<path d="M5 12h14"/>',
  eye: '<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.75"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4.5 6h.01M4.5 12h.01M4.5 18h.01" stroke-width="2.6"/>',
  grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
  help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.4a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.7"/><path d="M12 17h.01" stroke-width="2.4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  chevL: '<path d="m14.5 6-6 6 6 6"/>',
  chevR: '<path d="m9.5 6 6 6-6 6"/>',
  chevD: '<path d="m6 9.5 6 6 6-6"/>',
  arrowL: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  arrowR: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  arrowUp: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  arrowDown: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  sortV: '<path d="m8 9.5 4-4 4 4M8 14.5l4 4 4-4"/>',
  home: '<path d="M4 10.2 12 4l8 6.2V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/>',
  inbox: '<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="m4 7.5 8 5.5 8-5.5"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2.2"/><path d="M11 17.5h2"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.3 2.4 3.4 5.2 3.4 8.5s-1.1 6.1-3.4 8.5c-2.3-2.4-3.4-5.2-3.4-8.5S9.7 5.9 12 3.5z"/>',
  bolt: '<path d="M13.2 3 5.5 13.4h5.6L10.4 21l8.1-10.6h-5.7z" fill="currentColor" stroke="none"/>',
  sparkle: '<path d="M12 4v3.5M12 16.5V20M4 12h3.5M16.5 12H20M6.4 6.4l2.5 2.5M15.1 15.1l2.5 2.5M6.4 17.6l2.5-2.5M15.1 8.9l2.5-2.5"/>',
  wand: '<path d="m5 19 9.5-9.5M13 6l1-2.5L15 6l2.5 1L15 8l-1 2.5L13 8l-2.5-1zM18.5 12.5l.6-1.5.6 1.5 1.5.6-1.5.6-.6 1.5-.6-1.5-1.5-.6z"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  upload: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5"/><path d="M5 14v4.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V14"/>',
  x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  flag: '<path d="M6 21V4M6 4.5h10.5l-2 4 2 4H6"/>',
  shuffle: '<path d="M4 7h3c4 0 6 10 10 10h3M4 17h3c1.6 0 2.8-1.6 3.9-3.6M14 9.6C15 8.2 16 7 17 7h3M18 4.5 20.5 7 18 9.5M18 14.5l2.5 2.5-2.5 2.5"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M5.5 18.5l1.4-1.4M17.1 6.9l1.4-1.4"/>',
  moon: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>',
  auto: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17a8.5 8.5 0 0 0 0-17z" fill="currentColor" stroke="none"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  mic: '<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M6 11.5a6 6 0 0 0 12 0M12 17.5V20.5"/>',
  sidebar: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M9.5 4.5v15"/>',
  more: '<path d="M6 12h.01M12 12h.01M18 12h.01" stroke-width="2.8"/>',
  chat: '<path d="M5 18.5V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H8.5z"/>',
  image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="m4.5 18 5-5 4 4 2.5-2.5 4 4"/>',
  video: '<rect x="3.5" y="6" width="12.5" height="12" rx="2.5"/><path d="m16 10.5 4.5-2.5v8L16 13.5"/>',
  github: '<path d="M9 19c-4 1.3-4-2-5.5-2.5M14.5 21v-3.2c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.3 4.3 0 0 0-.1-3.2s-1-.3-3.4 1.3a11.6 11.6 0 0 0-6 0C6.3 3.1 5.3 3.4 5.3 3.4a4.3 4.3 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.8c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/>',
  web: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M3.5 9h17"/>',
  mobile: '<rect x="7" y="3" width="10" height="18" rx="2.2"/>',
  code: '<path d="m8.5 8-4 4 4 4M15.5 8l4 4-4 4"/>',
  folder: '<path d="M3.5 7.5A2 2 0 0 1 5.5 5.5h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
  trophy: '<path d="M8 4.5h8v5a4 4 0 0 1-8 0zM8 6.5H5a3 3 0 0 0 3 3.5M16 6.5h3a3 3 0 0 1-3 3.5M12 13.5V17M8.5 20h7M9.5 17h5"/>',
  bot: '<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 4.5V8M9.5 13h.01M14.5 13h.01" stroke-width="2.2"/>',
  dash: '<path d="M7 12h10"/>',
};
const icon = (name, size = 16, extra = "") =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${ICONS[name] || ""}</svg>`;
const LOGO = (size = 22) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" data-logo><path d="M7.617 20.986C3.932 19.189 1.847 15.426 2.009 11.576l3.634 1.773c.402 1.889 1.638 3.58 3.508 4.492 1.87.912 3.964.845 5.7-.001l3.634 1.772c-2.934 2.498-7.183 3.171-10.868 1.374z"/><path fill-rule="evenodd" d="M3.014 7.617a10 10 0 0 0-.394.92l17.883 8.723c.174-.281.335-.574.483-.877 2.42-4.963.36-10.948-4.603-13.369C11.42.594 5.435 2.655 3.014 7.617zm15.475 4.767c.149-2.54-1.21-5.04-3.64-6.225-2.43-1.185-5.237-.718-7.147.964z"/></svg>`;

/* ── State ── */
const S = {
  theme: store.get("theme") || "auto",
  version: /[?&]original\b/.test(location.search) ? "original" : /[?&]v1\b/.test(location.search) ? "v1" : store.get("version") || "v1",
  navOpen: false,
  modal: null,          // "report" | { kind, ... }
  toast: null,
  dates: {},            // launch id → ISO date, when a plan moves a launch
  levels: {},           // launch id → level key, when a level is set or changed
  resolved: {},         // ISO date → launch id that goes first
  kit: { "github:early-bird-page": { status: "approved" }, "github:teaser-card": { status: "approved" }, "github:teaser-email": { status: "approved" } },
  copy: {},             // launch id → shared copy edits
  life: { "black-friday": { st: "launched", at: sampleDay(-13), by: "Priya Shah", from: sampleDay(-13) } }, // the sample's Out launch
  cal: { week: toISO(mondayOf(TODAY)), view: "week" },
};

/* ── The derived model ── */
const launchById = (id) => LAUNCHES.find((l) => l.id === id);
const launchDate = (l) => parseISO(S.dates[l.id] || l.date);
const levelOf = (l) => (S.levels[l.id] !== undefined ? S.levels[l.id] : l.level);
const levelIdx = (lv) => ({ big: 0, feature: 1, improvement: 2 }[lv] ?? 1);
const levelName = (lv) => (lv === "festival" ? "Festival" : lv ? LEVELS[lv].name : "Level to decide");
const levelChip = (l, cls = "") => {
  const lv = levelOf(l);
  const kind = lv === "big" ? "big" : lv === "feature" ? "feature" : lv ? "" : "outline";
  return `<span class="chip ${kind} ${cls}">${esc(levelName(lv))}</span>`;
};
const isDraftFor = (tp, l) => tp.lv[levelIdx(levelOf(l))] === "d";
const touchpointsFor = (lv) => TOUCHPOINTS.filter((tp) => tp.lv[levelIdx(lv)] !== "-");
const tpDate = (tp, l) => {
  const d = launchDate(l);
  if (!d) return null;
  if (tp.off === "monday") return addDays(d, 7 - ((d.getDay() + 6) % 7));
  return addDays(d, tp.off);
};
/* What the launch says about itself: copy edits over the launch's defaults. */
const copyOf = (l) => {
  const base = l.copy || {
    name: l.name,
    line: `${l.name}: what it does for you, in one line.`,
    desc: `${l.name}, in two or three sentences: what it does and why it matters.`,
    button: "Try it",
    who: typeof V1 !== "undefined" && V1.targetLine && !l.kind?.startsWith("festival") ? V1.targetLine(V1.target(l)) : "Everyone", // who this launch is really for, until someone writes it
  };
  return { ...base, ...(S.copy[l.id] || {}) };
};
const kitFor = (l) => {
  if (l.id.startsWith("__")) return kitForRaw(l);
  return memo(`kit:${l.id}:${typeof V1 !== "undefined" && V1._raw ? 1 : 0}`, () => kitForRaw(l)).slice();
};
/* Which list a plan is made from: the playbook's, or the one it was planned with (v1playbook.js). */
const kitLists = (l) => (typeof V1 !== "undefined" && V1.kitLists ? V1.kitLists(l) : { tpl: KIT_TEMPLATE, fest: FESTIVAL_KIT });
const kitForRaw = (l) => {
  const d = launchDate(l);
  const base = LINEAR_BASE[l.id] || 600;
  if (l.kind === "festival") {
    const items = kitLists(l).fest.map((k, i) => mkItem(l, k, k.before, d, base + i));
    return hook("kitExtra", l, items) || items;
  }
  const idx = levelIdx(levelOf(l));
  const items = kitLists(l).tpl.filter((k) => k.before[idx] != null).map((k, i) => mkItem(l, k, k.before[idx], d, base + i));
  return hook("kitExtra", l, items) || items;
};
function mkItem(l, k, before, d, n) {
  const st = S.kit[`${l.id}:${k.id}`] || {};
  const due = d ? addDays(d, -before) : null;
  const status = st.status || "draft";
  const item = { ...k, launch: l, before, due, status, linear: EMPTY ? "" : `TOF-${n}`, late: !!due && daysFrom(due, TODAY) > 0 && status !== "approved" };
  return hook("item", item) || item;
}
const lateItems = (l) => kitFor(l).filter((k) => k.late).sort((a, b) => a.due - b.due);
const needsYou = () => LAUNCHES.filter((l) => !l.example).flatMap(lateItems);
const datedLaunches = () => LAUNCHES.filter((l) => launchDate(l) && !l.example);
const conflicts = () => {
  // "One launch a day" off in Launch day rules: two launches may share a day, so nothing is a clash.
  if (typeof V1 !== "undefined" && V1.dayRule && !V1.dayRule("oneADay").on) return [];
  const by = {};
  for (const l of LAUNCHES.filter((l) => launchDate(l))) (by[toISO(launchDate(l))] ||= []).push(l);
  // Only launches that reach the same people clash; other plans, platforms, regions or a first rollout can share a day.
  const meets = (ls) => (typeof V1 !== "undefined" && V1.audClash ? ls.filter((a) => ls.some((b) => b !== a && V1.audClash(a, b))) : ls);
  return Object.entries(by).map(([iso, ls]) => [iso, meets(ls)]).filter(([, ls]) => ls.length > 1).map(([iso, ls]) => {
    const first = S.resolved[iso];
    const ordered = first ? [launchById(first), ...ls.filter((l) => l.id !== first)] : ls;
    return { iso, date: parseISO(iso), launches: ordered, resolved: !!first };
  });
};
// A clash on a day that has gone is history, not a decision: only today and later ask anyone to choose.
const conflictFor = (l) => { const d = launchDate(l); return d && daysFrom(d, TODAY) <= 0 ? conflicts().find((c) => c.iso === toISO(d)) : null; };
const festivalsNear = (d, span = 7) => (d ? FESTIVALS.filter((f) => Math.abs(daysFrom(d, parseISO(f.date))) <= span) : []);
const belowTarget = () => Object.entries(RESULTS).flatMap(([id, r]) => r.metrics.filter((m) => m.value != null && m.value < m.target).map((m) => ({ ...m, launch: launchById(id) })));
const outNow = () => LAUNCHES.filter((l) => !l.example && (l.rollout || (launchDate(l) && daysFrom(launchDate(l), TODAY) >= 0)));
const nextReport = () => addDays(TODAY, 7 - ((TODAY.getDay() + 6) % 7)); // the Monday after today
const comingSoon = () => { const end = addDays(nextReport(), 6); return datedLaunches().filter((l) => { const d = launchDate(l); return d > TODAY && d <= end; }).sort((a, b) => launchDate(a) - launchDate(b)); };
const statusLine = (l) => {
  const d = launchDate(l);
  if (l.rollout) return `Rolling out, at ${l.rollout}`;
  if (!d) return "No date yet";
  const n = daysFrom(TODAY, d);
  return n >= 0 ? `Launches ${fmtDay(d)}, ${inDays(d)}` : `Launched ${fmtDay(d)}`;
};

/* ── Router ── */
function parseRoute() {
  const p = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
  if (!p.length) return { name: "launches" };
  if (p[0] === "l") return { name: "launch", id: p[1], tab: p[2] || null, sub: p[3] };
  return { name: p[0], sub: p[1] };
}
const go = (hash) => { if (location.hash === hash) render(); else location.hash = hash; };

/* ── Shell ── */
function sideLink(href, label, cur, lead) {
  return `<a class="item" href="${href}" ${cur ? 'aria-current="page"' : ""}>${lead}<span class="t">${esc(label)}</span></a>`;
}
const verSwitch = () => `<div class="seg ver-switch" role="group" aria-label="Version">
      <button data-act="version" data-v="original" aria-pressed="${!isV1()}">Original</button>
      <button data-act="version" data-v="v1" aria-pressed="${isV1()}">V1</button>
    </div>`;
/* Theme: light or dark. Until someone picks, it follows the system; picking the system's own choice goes back to following it. */
const systemTheme = () => (window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
const themeNow = () => (S.theme === "auto" ? systemTheme() : S.theme);
const themeSwitch = () => `<div class="seg theme-sw" role="group" aria-label="Theme">${[["light", "sun", "Light"], ["dark", "moon", "Dark"]].map(([t, ic, name]) => `<button data-act="setTheme" data-t="${t}" aria-pressed="${themeNow() === t}" aria-label="${name}" title="${name}${S.theme === "auto" && systemTheme() === t ? " · following your system" : ""}">${icon(ic, 15)}</button>`).join("")}</div>`;
function sideFoot() {
  return `<div class="side-foot">
      <b>Run by the ToF pod</b><span>Horizontal Experiences</span>
      <div class="row"><span>Today, ${fmtLong(TODAY)}</span>${themeSwitch()}</div>
    </div>`;
}
function sidebar(r) {
  const v1 = hook("sidebar", r);
  if (v1) return v1;
  const at = (n) => r.name === n;
  const launchLinks = LAUNCHES.filter((l) => !l.example)
    .map((l) => sideLink(`#/l/${l.id}`, l.name, r.name === "launch" && r.id === l.id, `<span class="emo">${l.icon}</span>`)).join("");
  const ex = LAUNCHES.filter((l) => l.example)
    .map((l) => sideLink(`#/l/${l.id}`, l.name, r.name === "launch" && r.id === l.id, `<span class="emo">${l.icon}</span>`)).join("");
  return `<aside class="side" aria-label="Spotlight">
    <div class="brand">${LOGO()}<span>emergent</span></div>
    <div class="side-title"><b>Spotlight</b><span>The feature lifecycle playbook</span></div>
    ${verSwitch()}
    <nav class="side-nav">
      ${sideLink("#/launches", "Launches", at("launches"), icon("list", 18))}
      ${sideLink("#/playbook", "The playbook", at("playbook"), icon("grid", 18))}
      ${sideLink("#/how", "How it works", at("how"), icon("help", 18))}
    </nav>
    <div class="side-group"><h4>Launches</h4><div class="side-nav" style="margin:0">${launchLinks}
      ${sideLink("#/new", "New launch", at("new"), icon("plus", 18))}</div></div>
    ${ex ? `<div class="side-group"><h4>Example</h4><div class="side-nav" style="margin:0">${ex}</div></div>` : ""}
    ${sideFoot()}
  </aside>`;
}
function modalHtml() {
  if (!S.modal) return "";
  const fn = MODALS[S.modal.kind || S.modal];
  return fn ? `<div class="scrim" data-act="closeModal" data-self>${fn(S.modal)}</div>` : "";
}
const MODALS = {};

let lastPageKey = "";
function render() {
  GEN++;
  const r = parseRoute();
  const pageKey = r.name === "launch" ? `launch/${r.id}/${r.tab || ""}` : r.name;
  const root = document.getElementById("root");
  const keep = {};
  const ae = document.activeElement;
  const focusSel = ae && ae.dataset && ae.dataset.in ? `[data-in="${ae.dataset.in}"]${["k", "key", "f", "i"].filter((a) => ae.dataset[a]).map((a) => `[data-${a}="${ae.dataset[a]}"]`).join("")}` : null;
  const caret = focusSel && "selectionStart" in ae ? [ae.selectionStart, ae.selectionEnd] : null;
  root.querySelectorAll("[data-scroll]").forEach((el) => (keep[el.dataset.scroll] = [el.scrollTop, el.scrollLeft]));
  const fn = SCREENS[r.name] || (isV1() && SCREENS.notfound) || SCREENS.launches;
  let body;
  RENDERING = true;
  try { body = fn(r); } catch (e) { console.error(e); body = `<div class="page"><p class="late-ink">Couldn't draw this page: ${esc(e.message)}</p></div>`; }
  const entering = pageKey !== lastPageKey;
  root.innerHTML = `<div class="app ${S.navOpen ? "nav-open" : ""} ${S.sbMini ? "sb-mini" : ""}">
    <header class="topbar"><div class="brand">${LOGO(20)}<span>Spotlight</span></div>
      <button class="btn ghost icon" data-act="nav" aria-label="Menu">${icon("menu", 20)}</button></header>
    ${sidebar(r)}
    ${S.navOpen ? '<div class="nav-scrim" data-act="nav"></div>' : ""}
    <main class="main" data-scroll="main:${pageKey}">${body.replace('class="page', `class="page${entering ? " enter" : ""}`)}</main>
  </div>${modalHtml()}${S.toast ? `<div class="toast" role="status">${esc(S.toast)}${S.toastAct ? ` <button class="toast-act" data-act="${S.toastAct.act}">${esc(S.toastAct.label || "Undo")}</button>` : ""}</div>` : ""}`;
  RENDERING = false;
  root.querySelectorAll("[data-scroll]").forEach((el) => { const k = keep[el.dataset.scroll]; if (k) { el.scrollTop = k[0]; el.scrollLeft = k[1]; } });
  lastPageKey = pageKey;
  if (focusSel) { const el = root.querySelector(focusSel); if (el) { el.focus(); if (caret && el.setSelectionRange) try { el.setSelectionRange(caret[0], caret[1]); } catch {} } }
  AFTER.forEach((f) => { try { f(r); } catch (e) { console.error(e); } });
}

let toastTimer;
function toast(msg, act) { S.toast = msg; S.toastAct = act || null; clearTimeout(toastTimer); toastTimer = setTimeout(() => { S.toast = null; S.toastAct = null; const t = document.querySelector(".toast"); if (t) t.remove(); }, act ? 6000 : 2400); }

function applyTheme() {
  const el = document.documentElement;
  if (S.theme === "auto") delete el.dataset.theme; else el.dataset.theme = S.theme;
}

/* ── Shared actions ── */
ACT.nav = () => { S.navOpen = !S.navOpen; };
ACT.setTheme = (el) => { const t = el.dataset.t; S.theme = t === systemTheme() ? "auto" : t; store.set("theme", S.theme); applyTheme(); };
ACT.theme = () => { S.theme = { auto: "light", light: "dark", dark: "auto" }[S.theme]; store.set("theme", S.theme); applyTheme(); toast(`Theme: ${S.theme === "auto" ? "follows your system" : S.theme}`); };
ACT.version = (el) => {
  S.version = el.dataset.v; store.set("version", S.version);
  document.documentElement.dataset.version = S.version;
  const r = parseRoute();
  if (!isV1() && (r.name === "mine" || r.name === "budget")) { location.hash = "#/launches"; }
  toast(isV1() ? "V1: Linear sync, message budget, My items, decision log" : "Original");
};
ACT.closeModal = (el, e) => { if (el.hasAttribute("data-self") && e.target !== el) return false; S.modal = null; };
ACT.modal = (el) => { S.modal = el.dataset.modal; };
ACT.go = (el) => { go(el.dataset.href); return false; };

/* ── Boot ── */
function boot() {
  if (!["auto", "light", "dark"].includes(S.theme)) S.theme = "auto";
  applyTheme();
  if (window.matchMedia) matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => { if (S.theme === "auto") render(); });
  document.documentElement.dataset.version = S.version;
  document.addEventListener("click", (e) => {
    /* An open menu closes on any click but its own button; the click still does its job. */
    if (S.menu && !e.target.closest('[data-act="v1Menu"]')) {
      S.menu = null;
      if (!e.target.closest("[data-act], [data-go], a[href]")) { render(); return; }
    }
    const goEl = e.target.closest("[data-go]");
    if (goEl && !e.target.closest("[data-act]")) { e.preventDefault(); go(goEl.dataset.go); return; }
    const el = e.target.closest("[data-act]");
    if (!el) return;
    const fn = ACT[el.dataset.act];
    if (!fn) return;
    GEN++;
    if (el.tagName === "A") e.preventDefault();
    if (fn(el, e) !== false) render();
  });
  const onInput = (e) => {
    const el = e.target.closest("[data-in]");
    if (!el) return;
    const fn = IN[el.dataset.in];
    GEN++;
    if (fn && fn(el, e) === true) render();
  };
  document.addEventListener("input", onInput);
  document.addEventListener("change", (e) => { if (e.target.type === "checkbox" || e.target.type === "radio" || e.target.tagName === "SELECT" || e.target.type === "date") onInput(e); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && (S.modal || S.navOpen)) { S.modal = null; S.navOpen = false; render(); }
  });
  addEventListener("hashchange", () => { S.navOpen = false; S.modal = null; S.menu = null; render(); });
  render();
}
