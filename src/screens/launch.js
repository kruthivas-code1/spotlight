/* A launch's page: its name, level and day, the four steps as tabs, and the step below. */

const STEPS = [
  { key: "plan", n: 1, name: "Plan", line: "What needs doing, and its dates" },
  { key: "assets", n: 2, name: "Assets", line: "Its copy, photos and videos, written once" },
  { key: "kit", n: 3, name: "Kit", line: "Every touchpoint's words and pictures, filled from the assets, approved" },
  { key: "preview", n: 4, name: "Preview", line: "Every touchpoint as a user meets it" },
];
const NEXT_LABEL = { plan: "Next: its shared assets", assets: "Next: kit", kit: "Next: preview" };

SCREENS.launch = (r) => {
  const l = launchById(r.id);
  if (!l) return SCREENS.launches(r);
  const steps = hook("steps") || STEPS;
  const tab = r.tab || steps[0].key;
  const step = steps.find((s) => s.key === tab || (s.also || []).includes(tab)) || steps[0];
  const tabs = steps.map((s) => `<a href="#/l/${l.id}/${s.key}" ${s.key === step.key ? 'aria-current="page"' : ""}>${s.n} · ${s.name}</a>`).join("");
  const next = steps[steps.indexOf(step) + 1];
  const nextBtn = next && step.key !== "plan" ? `<a class="btn primary launch-next" href="#/l/${l.id}/${next.key}">${isV1() ? `Next: ${next.name.toLowerCase()}` : NEXT_LABEL[step.key]}</a>` : "";
  const body = hook("tab", tab, l, { ...r, tab }) ?? (TABS[step.key] || (() => `<div class="card card-body muted">Coming soon.</div>`))(l, r);
  return `<div class="page launch-page">
    <div class="page-head" style="margin-bottom:20px">
      <div>
        <h1><span class="emo">${l.icon}</span>${esc(l.name)} ${levelChip(l)}${l.example ? ' <span class="chip">Example</span>' : ""}</h1>
        <p class="sub">${esc(statusLine(l))}</p>
      </div>
    </div>
    <div class="steps-bar">
      <nav class="seg hscroll" aria-label="Steps">${tabs}</nav>
      <span class="steps-line muted">${esc(step.line)}</span>
      ${nextBtn}
    </div>
    ${body}
  </div>`;
};
