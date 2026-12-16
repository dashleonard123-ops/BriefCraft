/** Offline preview of what the selector would send. Usage: tsx evals/technique-preview.ts "<product>" "<objective>" "<doubt>" [seconds] [platform] [creator style] */
import { selectTechniques, techniqueBlock } from "../src/engine/techniques.js";
const [name = "", objective = "", doubt = "", seconds = "30", platform = "TikTok", style = ""] = process.argv.slice(2);
const sel = selectTechniques({ name, facts: [name], objective, painPoints: [doubt], seconds: Number(seconds), platform, creatorStyle: style });
console.log(JSON.stringify({ kind: sel.kind, objective: sel.objective, personality: sel.personality, affordances: sel.affordances.slice(0, 5), techniques: sel.techniques.map((t) => t.id), fallback: sel.fallback, cta: sel.cta.id, why: sel.reasons }, null, 1));
for (const s of ["strategy", "hooks", "script"] as const) console.log(`\n[${s}] ${techniqueBlock(s, sel)}`);
