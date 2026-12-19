/**
 * npx tsx evals/research-import-examples.ts <file.json> [--expect-batch-003] [--install]
 * Validates a teaching-example file against the live library in a throwaway copy, prints what it would change, and installs it only with --install
 * and only if there are no errors. Nothing about retrieval needs editing: the file's own retrieval blocks drive selection.
 */
import { createHash } from "node:crypto";
import { appendFileSync, readFileSync } from "node:fs";
import { checkExampleFile, install } from "../src/engine/research/import.js";

const args = process.argv.slice(2); const file = args.find((a) => !a.startsWith("--"));
if (!file) { console.error("usage: tsx evals/research-import-examples.ts <file.json> [--expect-batch-003] [--install]"); process.exit(2); }
const rep = checkExampleFile(file, { expectBatch003: args.includes("--expect-batch-003") });
console.log(JSON.stringify({ ok: rep.ok, batchId: rep.batchId, examples: rep.examples, byTag: rep.byTag, byPrinciple: rep.byPrinciple, byKind: rep.byKind, byTechnique: rep.byTechnique, entriesStillWithoutExample: rep.entriesStillWithoutExample }, null, 1));
for (const w of rep.warnings) console.log("warning:", w);
for (const e of [...rep.errors, ...rep.planProblems]) console.error("ERROR:", e);
if (!rep.ok) { console.error(`\nNOT imported: ${rep.errors.length + rep.planProblems.length} problem(s). Fix the file and run the check again.`); process.exit(1); }
if (args.includes("--install")) {
  const dest = install(file); const sum = createHash("sha256").update(readFileSync(file)).digest("hex");
  appendFileSync("docs/research/batch-003/SHA256SUMS-imported", `${sum}  ${dest}\n`);
  console.log(`installed ${dest}\nnext: npm run research:check && npm run test:all`);
} else console.log("\nValid. Nothing was installed (add --install to install).");
