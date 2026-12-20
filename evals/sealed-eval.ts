/**
 * The sealed worked-example evaluation set (evals/fixtures/batch2/sealed-products.json).
 *
 * It has never been run and nothing has been tuned against it. Running it uses it up for tuning purposes, so every run is recorded in
 * sealed-runs.json with a reason, the commit-time library size and the thresholds in force, and the set may only be run with --run "<reason>".
 * Intended use: once, on the library as it stands when Batch 003 is installed (and once before, for the baseline, if wanted). Never to choose a threshold.
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { registry } from "../src/engine/research/registry.js";
import { selectTiered, selectExamples, TIER1_FLOOR, TIER2_FLOOR } from "../src/engine/research/examples.js";
import { runOne } from "./fixtures/batch2/compare.js";
import { ARM_A, ARM_B } from "./batch003-compare.js";

const DIR = "evals/fixtures/batch2/";
const i = process.argv.indexOf("--run");
if (i < 0 || !process.argv[i + 1] || process.argv[i + 1].startsWith("--")) { console.error('The sealed set is not run by accident. Use: tsx evals/sealed-eval.ts --run "<why this run is being made>"'); process.exit(2); }
const reason = process.argv[i + 1];
const raw = readFileSync(DIR + "sealed-products.json"); const sum = createHash("sha256").update(raw).digest("hex");
if (!readFileSync(DIR + "SEALED.sha256", "utf8").startsWith(sum)) { console.error("The sealed set has been edited since it was sealed. Restore it."); process.exit(3); }
const reg = registry(); const set = JSON.parse(raw.toString()).products as any[];
// Two frozen arms on the SAME products and settings: A = the original twenty worked examples, B = all seventy. Thresholds, tier 2 (off) and the classifier are as frozen in FREEZE_MANIFEST.json.
// Optional overlay labels for the Batch 003 examples (written blind to retrieval, in a SEPARATE file; the sealed file itself is never edited):  --labels-b3 path.json  ->  { "s01": { "fits": [...], "weak": [...] }, ... }
const li = process.argv.indexOf("--labels-b3"); const overlay: Record<string, { fits: string[]; weak: string[] }> = li > 0 ? JSON.parse(readFileSync(process.argv[li + 1], "utf8")) : {};
const rows: any[] = [];
for (const p of set) {
  const prod = { ...p, must: [], mustNot: [], goodEx: [], badEx: [] }; const L = p.labels; const O = overlay[p.id] ?? { fits: [], weak: [] };
  const label = (id: string) => (L.fits20.includes(id) || O.fits.includes(id) ? "fit" : L.weak20.includes(id) || O.weak.includes(id) ? "weak" : "not labelled relevant");
  const arm = async (cfg: { label?: string; research?: object; intelligence?: object }) => { const r = await runOne(prod, cfg); return { examples: r.examples.map((id) => ({ id, label: label(id), group: reg.worked.get(id)?.link?.challengeTags[0] })), lessons: r.lessons, lessonLabelled: r.lessons.map((l) => L.universalLessons.includes(l)), kind: r.productKind?.kind, groupMatches: r.examples.map((id) => L.challenges.includes(reg.worked.get(id)?.link?.challengeTags[0] ?? "")) }; };
  rows.push({ id: p.id, name: p.name, challenges: L.challenges, A: await arm(ARM_A), B: await arm(ARM_B), labelledFits20: L.fits20, overlayLabelled: !!overlay[p.id] });
}
const log = JSON.parse(readFileSync(DIR + "sealed-runs.json", "utf8")); log.push({ at: new Date().toISOString(), reason, sealedSha256: sum, workedExamplesInLibrary: reg.worked.size, tier1Floor: TIER1_FLOOR, tier2Floor: TIER2_FLOOR });
writeFileSync(DIR + "sealed-runs.json", JSON.stringify(log, null, 1));
const tally = (k: "A" | "B") => { const ex = rows.flatMap((r) => r[k].examples); return { productsWithAnExample: rows.filter((r) => r[k].examples.length).length, examples: ex.length, fit: ex.filter((e: any) => e.label === "fit").length, weak: ex.filter((e: any) => e.label === "weak").length, notLabelledRelevant: ex.filter((e: any) => e.label === "not labelled relevant").length, sameGroupAsAChallengeLabel: rows.flatMap((r) => r[k].groupMatches).filter(Boolean).length, lessonOnly: rows.filter((r) => !r[k].examples.length && r[k].lessons.length).length, nothing: rows.filter((r) => !r[k].examples.length && !r[k].lessons.length).length }; };
console.log(JSON.stringify({ products: rows.length, overlayLabelsUsed: Object.keys(overlay).length, A: tally("A"), B: tally("B"), rows }, null, 1));
