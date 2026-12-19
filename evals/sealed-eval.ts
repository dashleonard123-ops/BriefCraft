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

const DIR = "evals/fixtures/batch2/";
const i = process.argv.indexOf("--run");
if (i < 0 || !process.argv[i + 1] || process.argv[i + 1].startsWith("--")) { console.error('The sealed set is not run by accident. Use: tsx evals/sealed-eval.ts --run "<why this run is being made>"'); process.exit(2); }
const reason = process.argv[i + 1];
const raw = readFileSync(DIR + "sealed-products.json"); const sum = createHash("sha256").update(raw).digest("hex");
if (!readFileSync(DIR + "SEALED.sha256", "utf8").startsWith(sum)) { console.error("The sealed set has been edited since it was sealed. Restore it."); process.exit(3); }
const reg = registry(); const set = JSON.parse(raw.toString()).products as any[];
const rows = [];
for (const p of set) {
  const r = await runOne({ ...p, must: [], mustNot: [], goodEx: [], badEx: [] }, "E"); const q = { signals: r.signals ?? {}, entryIds: r.offered, kind: p.kind, factText: `${p.facts.join(" ")} ${p.category}` };
  const t = selectTiered(q, { tier3: true }); const legacy = selectExamples({ signals: q.signals, entryIds: q.entryIds }, { batches: ["BC-BATCH-002"] });
  const L = p.labels, fit = (id: string) => (L.fits20.includes(id) ? "fit" : L.weak20.includes(id) ? "weak" : "not labelled relevant");
  rows.push({ id: p.id, name: p.name, challenges: L.challenges, treatment: { examples: t.examples.map((e) => ({ id: e.example.id, tier: e.tier, label: fit(e.example.id) })), lessons: t.lessons.map((l) => l.principle), lessonLabelled: t.lessons.map((l) => L.universalLessons.includes(l.principle)) }, legacy: legacy.chosen.map((e) => ({ id: e.example.id, label: fit(e.example.id) })), labelledFits20: L.fits20 });
}
const log = JSON.parse(readFileSync(DIR + "sealed-runs.json", "utf8")); log.push({ at: new Date().toISOString(), reason, sealedSha256: sum, workedExamplesInLibrary: reg.worked.size, tier1Floor: TIER1_FLOOR, tier2Floor: TIER2_FLOOR });
writeFileSync(DIR + "sealed-runs.json", JSON.stringify(log, null, 1));
const wrong = rows.flatMap((r) => r.treatment.examples).filter((e) => e.label === "not labelled relevant").length;
console.log(JSON.stringify({ products: rows.length, treatmentExamples: rows.flatMap((r) => r.treatment.examples).length, treatmentNotLabelledRelevant: wrong, treatmentLessons: rows.filter((r) => r.treatment.lessons.length).length, rows }, null, 1));
