# kit: the Emergent home's touchpoints, from its own code

Spotlight previews a launch on the home with the home's real components (What's new panel, Upfront card,
Feature modal, Sidebar promo), not drawn mock-ups. `entry.tsx` imports them from `~/Emergent-Dc/src/home` and
gives them a launch's heading, description, CTA copy and its 16:9 and 1:1 pictures.

- `node kit/pull.mjs` (from `~/Spotlight`) rebuilds `playground/vendor/emergent-kit.js` from the home's current code,
  with Emergent-Dc's own packages, Tailwind and tokens. `EMERGENT_DC=/path` points at another checkout.
- Each preview renders in a shadow root with the home's stylesheet inside, so the two apps' styles never meet.
- The home's own update art, backdrop and fonts are left out (a preview shows the launch's pictures); only three
  mini cards stay, for the older updates under the launch in the What's new panel.
- A new surface: add it to `SURFACES` and `view()` in `entry.tsx`, pull, and it shows in New launch's Design preview
  and in every home touchpoint's "Shows as" in the playbook.
- Email and SMS come next, from the base templates design sends.
