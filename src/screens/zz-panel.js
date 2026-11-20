/*!
 * Control Panel Kit — a floating, always-dark presenter panel for any page.
 * No dependencies. Styles live in a shadow root, so the host page can't restyle it
 * and it can't leak into the host page.
 *
 *   const panel = ControlPanel.create({ title: "Prototype" });
 *   panel.segmented({ id: "theme", label: "Theme", hint: "d",
 *     options: [["light", "Light"], ["dark", "Dark"]],
 *     onChange: (v) => document.documentElement.dataset.theme = v });
 */
(function (global) {
  "use strict";

  var CSS = [
    ":host { all: initial; }",
    ".dock { position: fixed; z-index: 2147483000; display: flex; flex-direction: column; user-select: none; -webkit-user-select: none;",
    "  font-family: 'Inter Variable', Inter, system-ui, -apple-system, 'Segoe UI', sans-serif; -webkit-font-smoothing: antialiased; line-height: 1.3; }",
    ".dock[data-pos='bottom-right'] { right: 16px; bottom: 16px; align-items: flex-end; }",
    ".dock[data-pos='bottom-left'] { left: 16px; bottom: 16px; align-items: flex-start; }",
    ".dock[data-pos='top-right'] { right: 16px; top: 16px; align-items: flex-end; }",
    ".dock[data-pos='top-left'] { left: 16px; top: 16px; align-items: flex-start; }",
    ".panel { box-sizing: border-box; width: var(--cp-width, 248px); max-width: calc(100vw - 32px); max-height: calc(100vh - 32px); overflow-y: auto; scrollbar-width: none;",
    "  padding: 10px; border-radius: 14px; background: rgba(28,28,26,.95); color: #fff; box-shadow: 0 18px 40px -16px rgba(0,0,0,.6);",
    "  backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); }",
    ".panel::-webkit-scrollbar { display: none; }",
    ".dock[data-open='false'] .panel, .dock[data-open='true'] .pill { display: none; }",
    ":where(button) { font: inherit; border: 0; margin: 0; cursor: pointer; }",
    ".header { display: flex; align-items: center; justify-content: space-between; padding: 0 2px; }",
    ".title { font-size: 11px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: rgba(255,255,255,.45); }",
    ".hide { padding: 2px 6px; border-radius: 6px; font-size: 11px; color: rgba(255,255,255,.45); background: transparent; }",
    ".hide:hover { background: rgba(255,255,255,.1); color: rgba(255,255,255,.8); }",
    ".pill { padding: 7px 12px; border-radius: 10px; font-size: 12px; font-weight: 500; color: rgba(255,255,255,.8); background: rgba(28,28,26,.9);",
    "  box-shadow: 0 12px 28px -14px rgba(0,0,0,.6); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); }",
    ".pill:hover { color: #fff; }",
    /* Spotlight: the pill stays out of the way of the page's corner until pointed at. */
    ".pill { opacity: .45; transition: opacity .15s; } .pill:hover, .pill:focus-visible { opacity: 1; }",
    ".row { display: flex; gap: 8px; padding-top: 9px; }",
    ".row.inline { align-items: center; }",
    ".row.inline.grid { align-items: flex-start; }",
    ".row.stacked { flex-direction: column; gap: 5px; }",
    ".row.action { align-items: center; justify-content: space-between; }",
    ".label { display: flex; align-items: baseline; gap: 4px; padding-left: 3px; font-size: 11px; color: rgba(255,255,255,.4); }",
    ".row.inline .label { width: 46px; flex-shrink: 0; }",
    ".row.inline.grid .label { padding-top: 4px; }",
    ".hint { color: rgba(255,255,255,.25); }",
    ".options { display: flex; flex: 1; gap: 4px; min-width: 0; }",
    ".options.grid { display: grid; }",
    ".option { flex: 1; min-width: 0; padding: 4px 6px; border-radius: 7px; font-size: 11px; font-weight: 500; white-space: nowrap; overflow: hidden;",
    "  text-overflow: ellipsis; color: rgba(255,255,255,.5); background: rgba(255,255,255,.06); transition: color .15s, background-color .15s; }",
    ".option:hover { color: rgba(255,255,255,.8); }",
    ".option[aria-pressed='true'] { color: #fff; background: rgba(255,255,255,.18); }",
    ".slider { flex: 1; min-width: 0; height: 3px; margin: 0; border-radius: 999px; background: rgba(255,255,255,.2); -webkit-appearance: none; appearance: none; cursor: pointer; }",
    ".slider::-webkit-slider-thumb { -webkit-appearance: none; width: 11px; height: 11px; border-radius: 50%; background: #fff; }",
    ".slider::-moz-range-thumb { width: 11px; height: 11px; border: 0; border-radius: 50%; background: #fff; }",
    ".value { width: 34px; flex-shrink: 0; padding: 3px 0; border-radius: 6px; font-size: 11px; font-variant-numeric: tabular-nums; text-align: center;",
    "  color: rgba(255,255,255,.7); background: rgba(255,255,255,.09); }",
    ".act { display: flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 7px; font-size: 12px; color: rgba(255,255,255,.8);",
    "  background: rgba(255,255,255,.09); transition: background-color .15s; }",
    ".act:hover { background: rgba(255,255,255,.16); }",
    ".act .hint { color: rgba(255,255,255,.4); }",
    ".divider { height: 1px; margin-top: 10px; background: rgba(255,255,255,.08); }",
    ".section { padding: 12px 3px 0; font-size: 10px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: rgba(255,255,255,.3); }",
    ".disabled { opacity: .4; pointer-events: none; }",
    "button:focus-visible, .slider:focus-visible { outline: 2px solid rgba(255,255,255,.5); outline-offset: 1px; }"
  ].join("\n");

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
  function typing(e) {
    var t = e.composedPath ? e.composedPath()[0] : e.target;
    return t instanceof HTMLElement && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
  }
  function labelEl(text, hint) {
    var l = el("span", "label", text);
    if (hint) l.appendChild(el("span", "hint", hint.toUpperCase()));
    return l;
  }

  function create(opts) {
    var o = Object.assign({ title: "Controls", key: "c", open: true, position: "bottom-right", width: 248, persist: null }, opts || {});
    var storeKey = o.persist ? "control-panel:" + o.persist : null;
    var stored = {};
    if (storeKey) { try { stored = JSON.parse(localStorage.getItem(storeKey) || "{}") || {}; } catch (e) { stored = {}; } }

    var values = {}, controls = {}, shortcuts = {};

    var host = el("div");
    host.setAttribute("data-control-panel", "");
    var root = host.attachShadow({ mode: "open" });
    var style = el("style"); style.textContent = CSS; root.appendChild(style);

    var dock = el("div", "dock");
    dock.dataset.pos = o.position;
    dock.dataset.open = String(!!o.open);
    dock.style.setProperty("--cp-width", o.width + "px");
    var panel = el("div", "panel");
    var header = el("div", "header");
    header.appendChild(el("span", "title", o.title));
    var hideBtn = el("button", "hide", "hide" + (o.key ? " · " + o.key.toUpperCase() : ""));
    hideBtn.type = "button";
    header.appendChild(hideBtn);
    var body = el("div", "body");
    panel.appendChild(header); panel.appendChild(body);
    var pill = el("button", "pill", o.title + (o.key ? " · " + o.key.toUpperCase() : ""));
    pill.type = "button";
    dock.appendChild(panel); dock.appendChild(pill);
    root.appendChild(dock);

    function mount() { document.body.appendChild(host); }
    if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);

    function save() {
      if (!storeKey) return;
      try { localStorage.setItem(storeKey, JSON.stringify(values)); } catch (e) { /* storage blocked: fine */ }
    }

    function onKey(e) {
      if (e.metaKey || e.ctrlKey || e.altKey || typing(e)) return;
      var fn = shortcuts[e.key.toLowerCase()];
      if (fn) { e.preventDefault(); fn(); }
    }
    document.addEventListener("keydown", onKey);

    var api = {
      /** The live values, keyed by id. */
      values: values,
      get: function (id) { return values[id]; },
      set: function (id, v) {
        var c = controls[id];
        if (!c) return api;
        values[id] = v;
        c.render();
        save();
        if (c.onChange) c.onChange(v, api);
        return api;
      },
      setDisabled: function (id, off) {
        var c = controls[id];
        if (c) c.row.classList.toggle("disabled", !!off);
        return api;
      },
      show: function () { dock.dataset.open = "true"; return api; },
      hide: function () { dock.dataset.open = "false"; return api; },
      toggle: function () { dock.dataset.open = dock.dataset.open === "true" ? "false" : "true"; return api; },
      destroy: function () { document.removeEventListener("keydown", onKey); host.remove(); },

      /**
       * A row of option buttons.
       * { id, label, options: [[value, "Text"], ...], value, onChange,
       *   layout: "inline" | "stacked", columns: 3, hint: "d", disabled }
       */
      segmented: function (d) {
        var id = d.id || slug(d.label);
        var options = d.options.map(function (x) { return Array.isArray(x) ? x : [x, String(x)]; });
        var known = function (v) { return options.some(function (x) { return x[0] === v; }); };
        var columns = d.columns || 3;
        var layout = d.layout || "inline";
        var grid = options.length > columns;
        var row = el("div", "row " + layout + (grid ? " grid" : "") + (d.disabled ? " disabled" : ""));
        row.appendChild(labelEl(d.label, d.hint));
        var wrap = el("div", "options" + (grid ? " grid" : ""));
        if (grid) wrap.style.gridTemplateColumns = "repeat(" + columns + ", minmax(0, 1fr))";
        var buttons = options.map(function (x) {
          var b = el("button", "option", x[1]);
          b.type = "button";
          b.title = x[1];
          b.addEventListener("click", function () { api.set(id, x[0]); });
          wrap.appendChild(b);
          return b;
        });
        row.appendChild(wrap);
        body.appendChild(row);
        controls[id] = {
          row: row,
          onChange: d.onChange,
          render: function () {
            buttons.forEach(function (b, i) { b.setAttribute("aria-pressed", String(options[i][0] === values[id])); });
          }
        };
        if (d.hint) {
          shortcuts[d.hint.toLowerCase()] = function () {
            if (row.classList.contains("disabled")) return;
            var i = options.findIndex(function (x) { return x[0] === values[id]; });
            api.set(id, options[(i + 1) % options.length][0]);
          };
        }
        var start = known(stored[id]) ? stored[id] : known(d.value) ? d.value : options[0][0];
        api.set(id, start);
        return api;
      },

      /** A number slider. { id, label, min: 0, max: 100, step: 1, value, onChange } */
      slider: function (d) {
        var id = d.id || slug(d.label);
        var min = d.min != null ? d.min : 0, max = d.max != null ? d.max : 100, step = d.step || 1;
        var row = el("div", "row inline" + (d.disabled ? " disabled" : ""));
        row.appendChild(labelEl(d.label));
        var input = el("input", "slider");
        input.type = "range"; input.min = min; input.max = max; input.step = step;
        input.setAttribute("aria-label", d.label);
        var out = el("span", "value");
        input.addEventListener("input", function () { api.set(id, Number(input.value)); });
        row.appendChild(input); row.appendChild(out);
        body.appendChild(row);
        controls[id] = {
          row: row,
          onChange: d.onChange,
          render: function () { input.value = values[id]; out.textContent = values[id]; }
        };
        var s = Number(stored[id]);
        var start = typeof stored[id] === "number" && s >= min && s <= max ? s : d.value != null ? d.value : min;
        api.set(id, start);
        return api;
      },

      /** A label with a button. { label, button: "Play", hint: "r", onClick } */
      action: function (d) {
        var id = d.id || slug(d.label);
        var row = el("div", "row action" + (d.disabled ? " disabled" : ""));
        row.appendChild(labelEl(d.label));
        var b = el("button", "act", d.button || "Run");
        b.type = "button";
        if (d.hint) b.appendChild(el("span", "hint", d.hint.toUpperCase()));
        var run = function () { if (!row.classList.contains("disabled") && d.onClick) d.onClick(api); };
        b.addEventListener("click", run);
        row.appendChild(b);
        body.appendChild(row);
        controls[id] = { row: row, render: function () {} };
        if (d.hint) shortcuts[d.hint.toLowerCase()] = run;
        return api;
      },

      /** A thin line; with a label, a small section heading instead. */
      divider: function (label) {
        body.appendChild(el("div", "divider"));
        if (label) body.appendChild(el("div", "section", label));
        return api;
      }
    };

    /*
      An Off / On pair that hands back true / false. Named `switch` because `toggle`
      already shows and hides the panel.
      { id, label, value: false, onChange, hint, layout, off: "Off", on: "On" }
    */
    api.switch = function (d) {
      return api.segmented(Object.assign({}, d, {
        options: [[false, d.off || "Off"], [true, d.on || "On"]],
        value: !!d.value
      }));
    };

    if (o.key) shortcuts[o.key.toLowerCase()] = api.toggle;
    hideBtn.addEventListener("click", api.hide);
    pill.addEventListener("click", api.show);
    return api;
  }

  global.ControlPanel = { create: create, version: "1.0.0" };
})(typeof window !== "undefined" ? window : this);

/* The Prototype panel: presenter furniture, not part of Spotlight. Switches between the sample
   launches and an empty tool, so the first-time and nothing-yet states can be checked. */
(() => {
  const panel = ControlPanel.create({ title: "Prototype", open: false, position: "bottom-right", width: 248 });
  panel.segmented({
    id: "data", label: "Data", hint: "e",
    options: [["sample", "Sample"], ["empty", "Empty"]],
    value: EMPTY ? "empty" : "sample",
    onChange: (v) => {
      if ((v === "empty") === EMPTY) return; // the first call, at start, matches what's loaded
      try { localStorage.setItem("spotlight:empty", String(v === "empty")); } catch {}
      // The link's ?empty / ?sample would override the choice, so drop it before reloading.
      const q = location.search.replace(/([?&])(empty|sample)\b(=[^&]*)?&?/g, "$1").replace(/[?&]$/, "");
      history.replaceState(null, "", location.pathname + q + "#/launches");
      location.reload();
    },
  });
  panel.action({ id: "reset", label: "Empty view's drafts", button: "Clear", onClick: () => {
    try { Object.keys(localStorage).filter((k) => k.startsWith("spotlight-empty:")).forEach((k) => localStorage.removeItem(k)); } catch {}
    if (EMPTY) location.reload(); else toast("Empty view's drafts cleared");
  } });
})();

/* The panel sits bottom-right, where a drawer's or a dialog's main button is; it steps aside while one is open. */
AFTER.push(() => {
  const host = document.querySelector("[data-control-panel]");
  if (host) host.style.display = document.querySelector(".pp, .modal, .scrim, .rq-foot") ? "none" : "";
});
