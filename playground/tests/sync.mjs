// Two tabs on one shared store. Tab B goes stale (hears nothing), then its person clicks something. Before the fix
// B wrote its whole old board back, bringing back a removed launch. Now it must keep the removal and add its own edit.
import { createRequire } from "node:module";
const require = createRequire("/Users/kruthivas/Emergent-Dc/package.json");
const { chromium } = require("playwright");
const f = "file:///Users/kruthivas/Spotlight/playground/dist/test.html?sample&today=2026-11-12#/launches";
const store = new Map(), pages = [], asleep = new Set();
const T = { id: "testing-10", name: "testing-10", icon: "🧪", kind: "launch", level: "feature", date: "2026-12-02", custom: true };
const K = { id: "keep-me-11", name: "Keep me", icon: "📦", kind: "launch", level: "feature", date: "2026-12-03", custom: true };
store.set("spotlight/board", { launches: [T, K], prio: { order: ["keep-me-11", "testing-10"], p: { "keep-me-11": "P1", "testing-10": "P2" } } });
store.set("launches/keep-me-11", { date: "2026-12-03" });
const push = async (path) => { for (const p of pages) if (!asleep.has(p)) await p.evaluate(([path, v]) => window.__push(path, v), [path, store.get(path) ?? null]).catch(() => {}); };
const init = () => {
  const subs = {}, col = [];
  const snap = (v) => ({ exists: v !== null, data: () => JSON.parse(JSON.stringify(v)), metadata: { fromCache: false } });
  window.__push = (path, v) => { (subs[path] || []).forEach((cb) => cb(snap(v))); if (path.startsWith("launches/")) col.forEach((cb) => window.__dbAll().then((all) => cb({ docs: all.map(([k, d]) => ({ id: k.slice(9), data: () => d })), metadata: { fromCache: false } }))); };
  const db = {
    doc: (path) => ({ get: async () => snap(await window.__dbGet(path)), set: async (v) => window.__dbSet(path, v),
      onSnapshot: (cb) => { (subs[path] ||= []).push(cb); window.__dbGet(path).then((v) => cb(snap(v))); return () => {}; } }),
    collection: () => ({ onSnapshot: (cb) => { col.push(cb); window.__dbAll().then((all) => cb({ docs: all.map(([k, d]) => ({ id: k.slice(9), data: () => d })), metadata: { fromCache: false } })); return () => {}; } }),
  };
  window.claude = { use: async (n) => (n === "db" ? db : null) };
};
const b = await chromium.launch({ channel: "chrome" }); let errs = 0;
const open = async () => {
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); const p = await ctx.newPage(); p.on("pageerror", (e) => { errs++; console.log("ERR", e.message); });
  await p.exposeFunction("__dbGet", (path) => store.get(path) ?? null);
  await p.exposeFunction("__dbAll", () => [...store.entries()].filter(([k]) => k.startsWith("launches/")));
  await p.exposeFunction("__dbSet", async (path, v) => { store.set(path, v); await push(path); });
  await p.addInitScript(init);
  await p.goto(f); await p.evaluate(() => store.set("onboarded", true)); await p.reload(); await p.waitForTimeout(800);
  pages.push(p); return p;
};
const ids = (p) => p.evaluate(() => LAUNCHES.filter((l) => l.custom).map((l) => l.id).join(","));
const act = (p, fn, arg) => p.evaluate(([fn, arg]) => { document.querySelector("[data-act]").dispatchEvent(new MouseEvent("click", { bubbles: true })); new Function("arg", fn)(arg); render(); }, [fn, arg]);
const A = await open(), B = await open();
console.log("both see:", await ids(A), "|", await ids(B));
// B goes stale. Someone removes testing-10 from the store (as the shared-store cleanup did), and A hears it.
asleep.add(B);
const bd = store.get("spotlight/board"); store.set("spotlight/board", { ...bd, launches: bd.launches.filter((l) => l.id !== "testing-10") }); await push("spotlight/board");
await A.waitForTimeout(300); console.log("A after removal:", await ids(A), "| B (stale):", await ids(B));
// A moves Keep me's day; B, still stale, changes Keep me's priority. Both should survive, and testing-10 stays gone.
await act(A, 'S.dates["keep-me-11"] = "2026-12-09";'); await A.waitForTimeout(1200);
await act(B, 'ACT.v1SetPrio({ dataset: { id: "keep-me-11", p: "P0" } });'); await B.waitForTimeout(1500);
const board = store.get("spotlight/board"), doc = store.get("launches/keep-me-11");
console.log("store launches:", board.launches.map((l) => l.id).join(","), "| keep-me prio:", board.prio.p["keep-me-11"], "| keep-me day:", doc && doc.date);
console.log("B now:", await ids(B), "| B's day for keep-me:", await B.evaluate(() => S.dates["keep-me-11"]));
asleep.delete(B);
// Both edit the same launch's different fields at once (B wakes): a date from A, a level from B.
await act(A, 'S.dates["keep-me-11"] = "2026-12-10";'); await act(B, 'S.levels["keep-me-11"] = "big";'); await A.waitForTimeout(2000);
console.log("both kept:", JSON.stringify(store.get("launches/keep-me-11")));
console.log("A sees:", await A.evaluate(() => [S.dates["keep-me-11"], S.levels["keep-me-11"]].join(" ")), "| B sees:", await B.evaluate(() => [S.dates["keep-me-11"], S.levels["keep-me-11"]].join(" ")));
// Merge unit checks
console.log("merge3:", await A.evaluate(() => JSON.stringify([
  V1.merge3({ a: 1, b: 1 }, { a: 2, b: 1 }, { a: 1, b: 3 }),
  V1.merge3([{ id: "x" }, { id: "y" }], [{ id: "x" }, { id: "y" }, { id: "z" }], [{ id: "x" }]),
  V1.merge3(["e1"], ["e1", "e2"], ["e1", "e3"]),
])));
console.log(errs ? `${errs} errors` : "no errors"); await b.close();
