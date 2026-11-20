/* ── Member view: only what a member decides ── (named to load last, after every screen it wraps)
   A member's decisions are their own touchpoints (what's due, what's late, how it looks), the launch days they
   work towards, and suggesting an event. The launch owner's and admins' decisions (a launch's day, level and plan,
   nudging teams, the brief, the message budget, sharing updates, editing facts) are not shown. "What you mostly do"
   from the onboarding adds back what that job needs: Plan launches keeps New launch and the budget; Review and
   approve keeps the budget. Admin view is unchanged. */
(() => {
  V1.isMember = () => S.pbRole === "member";
  const does = () => (S.me && S.me.does) || "";
  V1.canPlan = () => !V1.isMember() || does() === "plan";
  V1.seesBudget = () => !V1.isMember() || ["plan", "review"].includes(does());
  // The page is drawn from strings; the classes on .app let one stylesheet hide the owner's controls everywhere.
  AFTER.push(() => {
    const app = document.querySelector(".app"); if (!app) return;
    app.classList.toggle("is-member", isV1() && V1.isMember());
    app.classList.toggle("no-plan", isV1() && !V1.canPlan());
    app.classList.toggle("no-budget", isV1() && !V1.seesBudget());
  });
  // A member's My items is their own team's: no picking another team there.
  const prevMine = SCREENS.mine;
  SCREENS.mine = (route) => {
    if (isV1() && V1.isMember() && (!S.role || S.role === "All teams") && store.get("role")) S.role = store.get("role");
    return prevMine(route);
  };
  // Someone who can't plan or see the budget, sent there by a link, lands on the Overview.
  const prevBudget = SCREENS.budget;
  SCREENS.budget = (route) => (isV1() && !V1.seesBudget() ? (setTimeout(() => go("#/launches"), 0), "") : prevBudget(route));
  const prevNew = SCREENS.new;
  SCREENS.new = (route) => (isV1() && !V1.canPlan() ? (setTimeout(() => go("#/launches"), 0), "") : prevNew(route));
})();
