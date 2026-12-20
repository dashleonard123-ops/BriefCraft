/**
 * The freeze manifest for the sealed evaluation: a checksum of every file that decides what the retrieval selects, plus the two configurations to be compared.
 * `npx tsx evals/freeze-manifest.ts` writes docs/research/batch-003/FREEZE_MANIFEST.json; a test fails if any listed file differs from it. Changing any of them before the sealed
 * evaluation is run is allowed only by re-freezing on purpose, in the open, and saying why in the commit. The sealed file itself is not read here.
 */
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { TREATMENT } from "../src/engine/intelligence/select.js";
import { TIER1_FLOOR, TIER2_FLOOR } from "../src/engine/research/examples.js";

const sha = (f: string) => createHash("sha256").update(readFileSync(f)).digest("hex");
const R = "src/engine/research/";
export const FROZEN_FILES = [
  ...["examples.ts", "retrieve.ts", "registry.ts", "schema.ts", "import.ts"].map((f) => R + f),
  ...["select.ts", "dialogue.ts", "payoff.ts", "translate.ts"].map((f) => "src/engine/intelligence/" + f),
  ...["kind.ts", "signals.ts", "pipeline.ts", "concept.ts", "prompts.ts", "flags.ts", "creative.ts"].map((f) => "src/engine/v2/" + f),
  "src/engine/library/product-kind-lexicon.json",
  ...["batches", "bindings", "links", "teaching", "vocab", "hookpayoff", "exemplars"].flatMap((d) => readdirSync(R + d).filter((f) => f.endsWith(".json")).map((f) => `${R}${d}/${f}`)),
].sort();
export function manifest() {
  return {
    note: "Frozen before the sealed evaluation. Two arms, identical products, settings, thresholds and classifier; only the worked-example library differs.",
    baseline: { branch: "claude/research-batch-002", commit: "52ba0fa5a13c761a5b4bae9baaa692343f7a1ca8" },
    arms: { A: { label: "original 20 worked examples", research: { experimental: true, batches: ["BC-BATCH-001", "BC-BATCH-002"] }, intelligence: TREATMENT }, B: { label: "expanded 70 worked examples", research: { experimental: true }, intelligence: TREATMENT } },
    thresholds: { tier1Floor: TIER1_FLOOR, tier2Floor: TIER2_FLOOR, tier2Enabled: false, examplesMax: 2, contextBudgetTokens: 1400 },
    sealedSetSha256: readFileSync("evals/fixtures/batch2/SEALED.sha256", "utf8").split(/\s+/)[0], files: Object.fromEntries(FROZEN_FILES.map((f) => [f, sha(f)])),
  };
}
if (process.argv[1]?.endsWith("freeze-manifest.ts")) { writeFileSync("docs/research/batch-003/FREEZE_MANIFEST.json", JSON.stringify(manifest(), null, 1)); console.log("frozen", FROZEN_FILES.length, "files"); }
