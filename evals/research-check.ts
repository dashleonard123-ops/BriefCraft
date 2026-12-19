/** Validate the research library: `npm run research:check`. Lists every problem at once. Exit 1 on any error. Offline. */
import { loadRegistry } from "../src/engine/research/registry.js";
const r = loadRegistry();
console.log(`Batches: ${r.batches.map((b) => `${b.batchId} (${b.entries} entries, ${b.sources} sources, sha256 ${b.sha256.slice(0, 12)})`).join("; ") || "none"}`);
console.log(`Entries: ${r.entries.length} · bound: ${r.entries.filter((e) => e.bound).length} · exemplars: ${r.exemplars.size} · teaching examples: ${r.teaching.size} · worked: ${r.worked.size} · benchmarks: ${r.benchmarks.size}`);
const by: Record<string, number> = {}; for (const e of r.entries) by[e.status] = (by[e.status] ?? 0) + 1;
console.log(`Review status: ${Object.entries(by).map(([k, v]) => `${k} ${v}`).join(", ")}`);
for (const w of r.warnings) console.log(`warning: ${w}`);
for (const e of r.errors) console.log(`ERROR: ${e}`);
process.exit(r.errors.length ? 1 : 0);
