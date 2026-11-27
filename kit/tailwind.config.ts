// The home's own Tailwind setup, scanning only what the kit draws, so its stylesheet carries those classes alone.
import path from "node:path";
const HOME = process.env.EMERGENT_DC || path.join(process.env.HOME || "", "Emergent-Dc");
// eslint-disable-next-line @typescript-eslint/no-var-requires
const base = require(path.join(HOME, "tailwind.config.ts")).default;
export default { ...base, content: [path.join(HOME, "src/home/**/*.{ts,tsx}"), path.join(HOME, "src/shared/**/*.{ts,tsx}"), path.join(__dirname, "entry.tsx")] };
