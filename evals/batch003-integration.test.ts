/**
 * Batch 003 integration, offline. The delivered examples are installed unchanged and every one is still a draft. Nothing here measures how a model writes.
 * The sealed evaluation set is not read or run. No NVIDIA call, no Firecrawl credit.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { registry } from "../src/engine/research/registry.js";
import { checkExampleFile } from "../src/engine/research/import.js";
import { TIER1_FLOOR, TIER2_FLOOR, selectTiered } from "../src/engine/research/examples.js";
import { TREATMENT } from "../src/engine/intelligence/select.js";
import { classifyKind } from "../src/engine/v2/kind.js";
import { importReport } from "./batch003-import-report.js";
import { ARM_A, ARM_B, compare, summarise } from "./batch003-compare.js";
import { audit } from "./batch003-audit.js";
import { FROZEN_FILES, manifest } from "./freeze-manifest.js";
import { BPRODUCTS, HELD_OUT } from "./fixtures/batch2/products.js";
import { runOne } from "./fixtures/batch2/compare.js";
import { JUDGEMENTS } from "./fixtures/batch2/batch003-audit-judgements.js";

const reg = registry(); const D = "docs/research/batch-003/delivered/";
const sha = (f: string) => createHash("sha256").update(readFileSync(f)).digest("hex");

test("P1 the official importer passes the delivered file with --expect-batch-003, and every engineering requirement holds", () => {
  const c = importReport();
  assert.equal(c.importerOk, true); assert.deepEqual(c.importerErrors, []); assert.deepEqual(c.importerPlanProblems, []);
  assert.equal(c.examples, 50); assert.equal(c.idsContiguous, true); assert.equal(c.ids, "BC-TE-021..BC-TE-070");
  assert.deepEqual(c.groupCounts, { beginner_first_attempt: 5, break_up_specifications: 5, sensory_description: 5, service_demonstration: 5, minimal_information: 10, offer_and_pricing: 5, sound_demonstration: 5, variation_choice: 5, clothing_fit_sizing: 5 });
  assert.deepEqual(c.kinds, { physical: 30, software: 9, service: 11 }); assert.deepEqual(c.reviewStatuses, ["draft_pending_human_review"]); assert.equal(c.approvedBySomeoneElse, 0);
  assert.ok(Object.values(c.everyExampleHas).every(Boolean), JSON.stringify(c.everyExampleHas));
  assert.deepEqual(c.formerlyUnlinkedTechniques, { "BC-CW-006": 5, "BC-CV-003": 7, "BC-CV-004": 5, "BC-AF-004": 1, "BC-AF-005": 10, "BC-CW-007": 5 }, "the six entries that had no example now have one or more");
});
test("P2 the supplied example-links projection matches the embedded metadata exactly, was not installed, and the embedded block is what the registry uses", () => {
  const c = importReport(); assert.deepEqual(c.linksVsEmbeddedDifferences, []); assert.deepEqual(c.topLevelVsRetrievalInconsistencies, []); assert.equal(c.linksProjectionInstalledInLibrary, false);
  for (const w of reg.worked.values()) if (w.batchId === "BC-BATCH-003") { assert.equal(w.link!.techniqueSource, "researcher_declared"); assert.deepEqual(w.link!.entryIds, w.example.retrieval!.techniqueIds); assert.deepEqual(w.link!.signals, w.example.retrieval!.productSignals); }
});
test("P3 the delivered files are preserved byte-for-byte and the installed file is identical to the delivered one", () => {
  for (const line of readFileSync(D + "SHA256SUMS", "utf8").trim().split("\n")) { const [h, f] = line.split(/\s+/); assert.equal(sha(D + f), h, f); }
  assert.equal(sha("src/engine/research/teaching/BC-BATCH-003.json"), sha(D + "4e6430cd-BC-BATCH-003.json"));
  assert.equal(sha(D + "4e6430cd-BC-BATCH-003.json"), "92da5d249b4de3af5717743743269a0908f80723681397eb883905e41e118711", "the hash the researcher's own validation note quotes");
});
test("P4 gates: customer-supplied inputs are required exactly where the guide says, and technique restrictions are folded in", () => {
  const c = importReport();
  assert.deepEqual(c.gates.needsOffer, ["051", "052", "053", "054", "055"]); assert.deepEqual(c.gates.needsCustomerNotes, ["038", "040"]);
  assert.deepEqual(c.gates.needsDestination, ["036", "037", "039", "040", "041", "042", "043", "044", "045", "046", "047", "048", "049", "050", "051", "052", "055"]);
  assert.equal(c.gates.effectiveNotForIncludesTechniqueRestrictions, true);
});
test("P5 the combined library: 37 techniques, 70 worked examples, 8 hook-payoff principles and 6 research categories, all draft, errors and warnings none", () => {
  const l = importReport().library;
  assert.deepEqual([l.knowledgeEntries, l.workedExamples, l.hookPayoffRules, l.categories, l.registryErrors, l.registryWarnings, l.allDraft], [37, 70, 8, 6, 0, 0, true]);
  assert.deepEqual(JSON.parse(readFileSync("src/engine/research/reviews.json", "utf8")).reviews, [], "nothing approved");
});
test("P6 Tier 2 is disabled, the floors are unchanged, and the treatment is the one that was approved for the live design", () => {
  assert.equal(TIER1_FLOOR, 6); assert.equal(TIER2_FLOOR, 5); assert.deepEqual(TREATMENT, { exampleTiers: { tier3: true }, payoff: true, translation: true, dialogue: true });
  assert.ok(selectTiered({ signals: { audible: 3, sizing: 3, beginner: 3, sensory: 3 }, entryIds: ["BC-CW-007", "BC-AF-005", "BC-CP-004"], kind: "physical", factText: "x" }, { tier3: true }).examples.every((e) => e.tier === 1));
});
test("P7 the guide's upstream check: a recurring-visit service whose description lists pet accessories is classified a service, so a kind gate cannot hide the right example", () => {
  for (const [n, f] of [["Neighbourhood pet visits", "Our walker visits your cat twice a day. Photo update after each visit. Pet accessories supplied: lead, harness, treat pouch and poop bags. Book a meet and greet."], ["Pawloop dog walking", "30 minute walks with a lead and harness provided. The walker photographs the route. Recurring weekday visits."]]) assert.equal(classifyKind(n, f, "pet services").kind, "service", n);
  assert.equal(classifyKind("Walker's pet accessory kit", "Lead, harness, bowl, mat, towel, bag dispenser. Ships in a canvas bag.", "pet supplies").kind, "physical");
});

// ---- before and after --------------------------------------------------------------------------------------------------------------
test("C1 the before-and-after comparison reproduces from code: same 38 products, same settings, only the library differs", async () => {
  const { rows, speed } = await compare(); const s = summarise(rows, speed); const saved = JSON.parse(readFileSync("docs/research/batch-003/COMPARISON_20_VS_70.json", "utf8")).summary;
  for (const k of ["A", "B"] as const) for (const f of ["productsWithAnExample", "productsWithARelevantExample", "productsWithGeneralGuidanceOnly", "productsWithNoGuidance", "examplesSelected", "relevantExamples", "wrongExamples", "wrongList", "missedFits", "missedLegitimatelyGated", "missedByRetrieval", "distinctExamplesUsed", "meanPromptTokens", "maxPromptTokens", "leaks", "byChallenge"]) assert.deepEqual((s as any)[k][f], saved[k][f], `${k}.${f}`);
  assert.equal(s.A.techniquesIdenticalAcrossArms, true, "the research techniques selected are identical in both arms");
  assert.equal(s.thresholds.tier2Enabled, false); assert.ok(s.B.maxCalls <= 6 && s.A.maxCalls <= 6);
});
test("C2 the baseline arm reproduces the pre-Batch-003 result exactly (five examples, thirty-three lessons, nothing forced, nothing missing guidance)", () => {
  const s = JSON.parse(readFileSync("docs/research/batch-003/COMPARISON_20_VS_70.json", "utf8")).summary.A;
  assert.deepEqual([s.productsWithAnExample, s.examplesSelected, s.relevantExamples, s.wrongExamples, s.productsWithGeneralGuidanceOnly, s.productsWithNoGuidance], [5, 5, 5, 0, 33, 0]);
  const before = JSON.parse(readFileSync("docs/research/batch-003/COVERAGE_VERIFICATION.json", "utf8")).coverage; assert.deepEqual([before.pipeline.examples, before.pipeline.lessons], [5, 33]);
});
test("C3 relevant coverage is not the same as more examples: the expanded library selects more, and the extra is mostly not labelled relevant", () => {
  const d = JSON.parse(readFileSync("docs/research/batch-003/COMPARISON_20_VS_70.json", "utf8")).summary;
  assert.ok(d.B.examplesSelected > d.A.examplesSelected && d.B.wrongExamples > d.A.wrongExamples);
  assert.equal(d.B.productsWithNoGuidance, 0); assert.ok(d.B.productsWithARelevantExample > d.A.productsWithARelevantExample);
  assert.equal(d.B.relevantExamples + d.B.wrongExamples, d.B.examplesSelected);
});
test("C4 a Batch 003 example is recorded under its own batch, and a customer's offer wording cannot create challenge words", async () => {
  const p = BPRODUCTS.find((x) => x.id === "p17")!; const r = await runOne(p, ARM_B);
  assert.deepEqual(r.examples.filter((id) => id === "BC-TE-053" || id === "BC-TE-054"), [], "p17 does not borrow 'offer' and 'customer' from the ledger's provenance wording");
  const t = await runOne(BPRODUCTS.find((x) => x.id === "p18")!, ARM_B); assert.deepEqual(t.examples, ["BC-TE-038"]);
  const rec = (t.intelligence.selected as any[]).find((x) => x.id === "BC-TE-038"); assert.equal(rec.batch, "BC-BATCH-003");
});
test("C5 every selection is explained, and no unselected example's text reaches any prompt", async () => {
  for (const p of [...BPRODUCTS.slice(0, 12), ...HELD_OUT.slice(0, 3)]) {
    const r = await runOne(p, ARM_B); const all = Object.values(r.prompts).join("\n"); assert.deepEqual(r.leaks, [], p.id);
    for (const [id, w] of reg.worked) if (!r.examples.includes(id)) assert.ok(!all.includes(w.example.improvedScript.slice(0, 40)), `${p.id}: ${id} leaked`);
    for (const id of r.examples) assert.ok((r.intelligence.selected as any[]).some((x) => x.id === id && x.reason.length > 10), `${p.id} ${id} has a reason`);
  }
});

test("C6 the never-copy list never forbids a word the product itself uses (a tent example shown for a tent)", async () => {
  const r = await runOne(BPRODUCTS.find((x) => x.id === "p07")!, ARM_B); assert.ok(r.examples.includes("BC-TE-021"));
  const w = r.prompts.write; const block = w.slice(w.indexOf("WORKED EXAMPLE"), w.indexOf("WORKED EXAMPLE") + 900);
  assert.match(block, /Never copy: never reuse its product or setting/); assert.ok(!/setting \([^)]*\btent\b/.test(block), "the product's own word 'tent' is not on the forbidden list");
});

// ---- the creative audit ------------------------------------------------------------------------------------------------------------------
test("Q1 all fifty examples have an individual recommendation; none is approved or modified; the question-ending finding is confirmed", () => {
  const a = audit(); assert.equal(a.table.length, 50); assert.deepEqual(a.counts, { suitable: 36, minor: 14, substantial: 0, reject: 0 });
  assert.equal(Object.keys(JUDGEMENTS).length, 50); for (const t of a.table) assert.ok(t.note.length > 20, t.id);
  const m = a.measures; assert.deepEqual([m.endsWithQuestion, m.endsWithCheckOrAsk, m.endsWithStatement, m.containsQuestion], [26, 19, 5, 47]);
  assert.ok(reg.worked.get("BC-TE-021")!.example.reviewStatus === "draft_pending_human_review");
});

// ---- the freeze and the sealed set -----------------------------------------------------------------------------------------------------------
test("F1 the freeze manifest matches the files that decide retrieval; change one on purpose and re-freeze in the open", () => {
  const saved = JSON.parse(readFileSync("docs/research/batch-003/FREEZE_MANIFEST.json", "utf8")); const now = manifest();
  assert.deepEqual(now.files, saved.files, "a frozen file changed: run npx tsx evals/freeze-manifest.ts only if the change is deliberate and explained");
  assert.deepEqual(now.arms, saved.arms); assert.deepEqual(now.thresholds, saved.thresholds); assert.equal(saved.sealedSetSha256, now.sealedSetSha256); assert.ok(FROZEN_FILES.length >= 25);
});
test("F2 the sealed 24-product set is untouched and unrun; no new code or test reads it; the label overlay for the new examples does not exist yet", () => {
  assert.deepEqual(JSON.parse(readFileSync("evals/fixtures/batch2/sealed-runs.json", "utf8")), []);
  const name = "sealed" + "-products"; const readers = readdirSync("evals").filter((f) => /\.(ts|mts)$/.test(f) && readFileSync(`evals/${f}`, "utf8").includes(name)).sort();
  assert.ok(readers.every((f) => ["sealed-eval.ts", "batch003-readiness.test.ts", "classification.test.ts"].includes(f)), readers.join(","));
  assert.ok(!existsSync("evals/fixtures/batch2/sealed-labels-b3.json"), "overlay labels are written blind, later, in a separate file");
});
