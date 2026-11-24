/* ── Modals open and close the way Emergent's do ──
   In: the dim fades up (200ms) and the card rises a touch into place on the spring (420ms), as Emergent's
   ConfirmDialog does (src/shared/ui/motion.css: dialog-scrim-in, dialog-in). Out: the page is drawn from
   strings, so a closed modal is simply gone from the next render. Here the one that just left is put back for
   220ms, fading out and settling down, then removed; it takes no clicks while it goes. V1 only. */
(() => {
  const LEAVE = 220;
  const live = () => [...document.querySelectorAll(".scrim")].some((x) => !x.classList.contains("sc-leave"));
  // A modal that is already open is drawn again on every keystroke or click inside it; only its first
  // showing gets the entrance, and the onboarding's body fades only when its step changes.
  let had = false, step = null;
  const settle = () => {
    const sc = [...document.querySelectorAll(".scrim")].find((x) => !x.classList.contains("sc-leave"));
    if (sc && had) sc.classList.add("sc-stay");
    const ob = sc && sc.querySelector(".onb-body");
    if (ob) { if (ob.dataset.step === step) ob.classList.add("no-anim"); step = ob.dataset.step; } else step = null;
    had = !!sc;
  };
  const obs = new MutationObserver((muts) => {
    if (!isV1()) return;
    const was = had; settle();
    if (live() || !was) return;
    for (const m of muts) for (const n of m.removedNodes) {
      if (!(n instanceof Element)) continue;
      const sc = n.classList.contains("scrim") ? n : n.querySelector && n.querySelector(":scope .scrim");
      if (!sc || sc.classList.contains("sc-leave")) continue;
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      sc.classList.add("sc-leave"); sc.setAttribute("aria-hidden", "true"); sc.inert = true;
      (document.querySelector(".app") || document.body).appendChild(sc);
      setTimeout(() => sc.remove(), LEAVE + 40);
      return;
    }
  });
  obs.observe(document.body, { childList: true, subtree: true });
})();
