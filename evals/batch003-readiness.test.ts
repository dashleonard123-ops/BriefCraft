/**
 * Batch 003 readiness, offline. Nothing here is research: the examples used are synthetic fixtures created inside a throwaway copy of the library,
 * to prove the schema, the validation rules, the import process and the scale. No model call, no network. The fifty Batch 003 examples do not exist yet.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { loadRegistry, registry, RESEARCH_DIR } from "../src/engine/research/registry.js";
import { RetrievalBlock, PRINCIPLE_IDS, SIGNALS } from "../src/engine/research/schema.js";
import { checkExampleFile, install, ENTRIES_NEEDING_EXAMPLES, BATCH_003_PLAN } from "../src/engine/research/import.js";
import { exampleIndex, selectExamples, selectTiered, tieredBlock } from "../src/engine/research/examples.js";
import { TREATMENT, ALL_ON, intelligenceFromEnv, estimateTokens } from "../src/engine/intelligence/select.js";
import { build, schemaJson } from "./research-reference.js";
import { BPRODUCTS, HELD_OUT } from "./fixtures/batch2/products.js";
import { CONFIGS, runOne } from "./fixtures/batch2/compare.js";
import { LABELS } from "./fixtures/batch2/example-labels.js";

const reg = registry();
// A copy of the library WITHOUT the real Batch 003, because these tests install synthetic files under that name.
const clone = () => { const d = mkdtempSync(join(tmpdir(), "b3-")); cpSync(RESEARCH_DIR, d, { recursive: true, filter: (s) => !/\.ts$/.test(s) && !/teaching[\\/]BC-BATCH-003\.json$/.test(s) }); return d; };
const tmpFile = (name: string, body: unknown) => { const d = mkdtempSync(join(tmpdir(), "b3f-")); const f = join(d, name); writeFileSync(f, JSON.stringify(body)); return f; };
/** A synthetic, valid example. Its words are invented so nothing in it overlaps any real text. */
const sample = (n: number, over: Record<string, unknown> = {}, retrieval: Record<string, unknown> = {}) => ({
  id: `BC-TE-${String(n).padStart(3, "0")}`, product: `Zorvex${n} gadget`, productFacts: [`The zorvex${n} gadget clicks twice when shut`, `Weighs ${n}0 grams`],
  creativeChallenge: "Show the click without relying on this unsupported shortcut: It is built to last.", targetViewer: "A synthetic viewer", consumerMotivation: "Wants to know it is shut. Possible emotional reward: calm.",
  weakScript: `blorf${n} grazzle${n} wumble${n} snarp${n}.`, improvedScript: `${"listen to the gadget close then count the two quiet clicks together".split(" ").map((w) => `${w}${n}`).join(" ")} zorvex${n}.`,
  explanationOfImprovements: ["The sound answers the question the claim cannot."], appliedPsychologicalPrinciple: "Synthetic.", appliedStorytellingTechnique: "Let the words direct attention to the next inspection.", appliedVisualTechnique: "Record the real sound.",
  requiredEvidence: "A real recording", transferRestrictions: "No durability claim",
  featureToBenefit: { feature: "Two clicks", functionalConsequence: "The latch states are audible", relevantCustomerSituation: "Checking it is shut", potentialCustomerBenefit: "May feel sure", emotionalRelevance: "Possible calm", observableDemonstration: "Record the clicks" },
  reviewStatus: "draft_pending_human_review",
  retrieval: { techniqueIds: ["BC-CW-007"], principleId: "words_direct", challengeTags: ["sound_demonstration"], pattern: `synthetic_click_${n}`, productSignals: ["audible"], kinds: ["physical"], motivations: [], ownWords: [`zorvex${n}`, "gadget", "latch"], notFor: [], needs: [], ...retrieval },
  ...over,
});
const file3 = (examples: unknown[], batchId = "BC-BATCH-003") => ({ schemaVersion: "1.0.0", batchId, purpose: "synthetic readiness fixture", examples });
const check = (examples: unknown[], o: { batchId?: string; expect?: boolean } = {}) => checkExampleFile(tmpFile("b.json", file3(examples, o.batchId)), { expectBatch003: o.expect });

// ---- schema and reference documents -------------------------------------------------------------------------------
test("B3-1 the JSON Schema and the validator agree on every field, enum and bound", () => {
  const s: any = schemaJson(); const r = s.$defs.example.properties.retrieval;
  assert.deepEqual(r.required.sort(), ["challengeTags", "kinds", "ownWords", "pattern", "principleId", "productSignals", "techniqueIds"]);
  assert.deepEqual(Object.keys(r.properties).sort(), Object.keys(RetrievalBlock.shape).sort());
  assert.deepEqual(r.properties.principleId.enum, [...PRINCIPLE_IDS]); assert.deepEqual(r.properties.productSignals.items.enum, [...SIGNALS]);
  assert.equal(r.additionalProperties, false);
  assert.ok(s.$defs.example.required.includes("retrieval") && s.$defs.example.properties.reviewStatus.const === "draft_pending_human_review");
});
test("B3-2 the published reference files are exactly what the library generates (no drift)", () => {
  for (const [f, c] of Object.entries(build())) assert.equal(readFileSync(`docs/research/batch-003/${f}`, "utf8").trimEnd(), c.trimEnd(), `${f} is out of date: run npx tsx evals/research-reference.ts`);
});
test("B3-3 the authoritative technique list is the whole library: 37 ids, every one a real entry, every Batch 003 recommendation resolves", () => {
  const ids = JSON.parse(readFileSync("docs/research/batch-003/technique-ids.json", "utf8")); assert.equal(ids.count, 37); assert.deepEqual(ids.techniques.map((t: any) => t.id).sort(), reg.entries.map((e) => e.entry.id).sort());
  const targets = [...reg.vocab.values()].filter((t) => t.origin === "batch_003_target"); assert.equal(targets.length, 9);
  assert.equal(targets.reduce((a, t) => a + (t.plannedExamples ?? 0), 0), 50); assert.deepEqual(Object.fromEntries(targets.map((t) => [t.id, t.plannedExamples])), BATCH_003_PLAN);
  for (const t of targets) {
    const rec = [...t.recommendedTechniques!.primary, ...t.recommendedTechniques!.supporting]; assert.ok(t.recommendedTechniques!.primary.length >= 1, t.id);
    for (const id of rec) assert.ok(reg.byId.has(id), `${t.id} recommends ${id}`);
    for (const k of t.recommendedKinds!) assert.ok(rec.some((id) => reg.byId.get(id)!.binding.kinds.includes(k as never)), `${t.id}: no recommended technique is bound for ${k} products`);
    for (const s of t.recommendedSignals!) assert.ok((SIGNALS as readonly string[]).includes(s), `${t.id} ${s}`);
  }
});
test("B3-4 the six entries without an example are exactly the ones the plan names, and each has a group that can teach it", () => {
  // Before Batch 003 exactly these six had no example; with Batch 003 installed every one has at least one (Batch 003 names BC-AF-004 once, in example 065).
  const linkedBefore = new Set([...reg.worked.values()].filter((w) => w.batchId === "BC-BATCH-002").flatMap((w) => w.link!.entryIds));
  assert.deepEqual(reg.entries.filter((e) => e.batchId === "BC-BATCH-002" && !linkedBefore.has(e.entry.id)).map((e) => e.entry.id).sort(), [...ENTRIES_NEEDING_EXAMPLES].sort());
  const linkedNow = new Set([...reg.worked.values()].flatMap((w) => w.link!.entryIds));
  assert.deepEqual(ENTRIES_NEEDING_EXAMPLES.filter((e) => !linkedNow.has(e)), [], "Batch 003 closes the gap");
  const rec = new Map<string, string[]>(); for (const t of reg.vocab.values()) for (const id of [...(t.recommendedTechniques?.primary ?? []), ...(t.recommendedTechniques?.supporting ?? [])]) rec.set(id, [...(rec.get(id) ?? []), t.id]);
  for (const id of ENTRIES_NEEDING_EXAMPLES.filter((x) => x !== "BC-AF-004")) assert.ok(rec.get(id)?.length, `${id} is recommended for some group`);
  assert.ok(!rec.get("BC-AF-004"), "AF-004 is deliberately outside the nine groups");
});
test("B3-5 every new signal Batch 003 relies on exists and is specific (not generic)", () => {
  for (const s of ["offer_terms", "sizing", "service_process", "spec_dense", "thin", "audible", "sensory", "beginner"]) assert.ok((SIGNALS as readonly string[]).includes(s), s);
  const spec = readFileSync("docs/research/batch-003/RETRIEVAL_SPEC.md", "utf8"); for (const s of ["offer_terms", "sizing", "service_process", "spec_dense"]) assert.ok(spec.includes(`| ${s} |`), s);
});

// ---- the import process ---------------------------------------------------------------------------------------------
test("B3-6 a valid file imports without changing any retrieval code, and its declaration becomes the link", () => {
  const rep = check([sample(21), sample(22, {}, { principleId: "extend_scene" })]); assert.deepEqual(rep.errors, []); assert.ok(rep.ok, JSON.stringify(rep.planProblems));
  assert.equal(rep.byTag.sound_demonstration, 2); assert.equal(rep.byTechnique["BC-CW-007"], 2); assert.equal(rep.byPrinciple.extend_scene, 1);
  const d = clone(); writeFileSync(join(d, "teaching", "BC-BATCH-003.json"), JSON.stringify(file3([sample(21)]))); const r = loadRegistry(d);
  assert.deepEqual(r.errors, []); const w = r.worked.get("BC-TE-021")!; assert.equal(w.link!.techniqueSource, "researcher_declared"); assert.deepEqual(w.link!.entryIds, ["BC-CW-007"]); assert.equal(r.worked.size, 21); rmSync(d, { recursive: true });
});
test("B3-7 every rule rejects what it should, with the example id and the reason, and installs nothing", () => {
  const bad = (name: string, ex: unknown, re: RegExp) => { const rep = check([ex]); assert.ok(!rep.ok && [...rep.errors, ...rep.planProblems].some((e) => re.test(e)), `${name}: ${rep.errors.join(" | ")}`); };
  const noRetrieval: any = sample(21); delete noRetrieval.retrieval; bad("missing retrieval block", noRetrieval, /no "retrieval" block/);
  bad("unknown technique", sample(21, {}, { techniqueIds: ["BC-ZZ-999"] }), /BC-ZZ-999/); bad("bad technique id shape", sample(21, {}, { techniqueIds: ["cw7"] }), /techniqueIds/);
  bad("unknown tag", sample(21, {}, { challengeTags: ["made_up_tag"] }), /made_up_tag/); bad("unknown principle", sample(21, {}, { principleId: "vibes" }), /principleId/);
  bad("only generic signals", sample(21, {}, { productSignals: ["visual", "steps"] }), /only generic product signals/);
  bad("unknown signal", sample(21, {}, { productSignals: ["glittery"] }), /productSignals/);
  bad("self-approval", sample(21, { reviewStatus: "approved" }), /reviewStatus/); bad("wrong id range", sample(99), /BC-TE-021 to BC-TE-070/);
  bad("kind no technique serves", sample(21, {}, { techniqueIds: ["BC-CP-001"], kinds: ["service"] }), /none of its techniques is bound/);
  bad("needs not declared", sample(21, {}, { techniqueIds: ["BC-CV-004"], kinds: ["physical"], principleId: "evidence_stop" }), /must declare needs: \["offer"\]/);
  bad("brand name", sample(21, { improvedScript: "Listen to the Nike zorvex21 gadget close, then count the two clicks together." }), /names "Nike"/);
  bad("ownWords absent from text", sample(21, {}, { ownWords: ["quokka", "wombat", "numbat"] }), /none of them appears/);
  bad("identical scripts", sample(21, { improvedScript: "blorf21 grazzle21 wumble21 snarp21." }), /different improved script/);
  bad("too few ownWords", sample(21, {}, { ownWords: ["zorvex21"] }), /ownWords/); bad("extra key in retrieval", sample(21, {}, { vibe: "x" }), /vibe|Unrecognized/);
  const copy = reg.worked.get("BC-TE-001")!.example.improvedScript; bad("copied from an existing example", sample(21, { improvedScript: `${copy} then zorvex21 gadget` }), /six-word run/);
  const own = reg.byId.get("BC-CW-007")!.entry.improvedExample; bad("copied from a knowledge entry", sample(21, { improvedScript: `${own} zorvex21 gadget` }), /six-word run/);
  const dup = check([sample(21), sample(21)]); assert.ok(dup.errors.some((e) => /defined twice/.test(e)));
});
test("B3-8 a file cannot declare its own approval, double-declare a link, or overwrite an installed batch", () => {
  const d = clone(); try {
    writeFileSync(join(d, "teaching", "BC-BATCH-003.json"), JSON.stringify(file3([sample(21)])));
    writeFileSync(join(d, "links", "BC-BATCH-003.json"), JSON.stringify({ schemaVersion: "1.0.0", batchId: "BC-BATCH-003", links: [{ id: "BC-TE-021", pattern: "x", entryIds: ["BC-CW-007"], signals: ["audible"], ownWords: ["a"] }] }));
    assert.ok(loadRegistry(d).errors.some((e) => /declares its own retrieval block and must not also be linked/.test(e)));
  } finally { rmSync(d, { recursive: true }); }
  const d2 = clone(); try { const f = tmpFile("b.json", file3([sample(21)])); install(f, d2); assert.throws(() => install(f, d2), /never overwritten/); assert.deepEqual(loadRegistry(d2).errors, []); } finally { rmSync(d2, { recursive: true }); }
});
test("B3-9 --expect-batch-003 holds the file to the plan: fifty ids, the group counts, and the five required entries", () => {
  const rep = check([sample(21)], { expect: true }); assert.ok(!rep.ok); const p = rep.planProblems.join(" | ");
  assert.match(p, /BC-TE-022 is missing/); assert.match(p, /beginner_first_attempt: 0/); assert.match(p, /BC-CW-006 still has no worked example/); assert.ok(!/BC-CW-007 still/.test(p), "an example that names it counts");
  assert.ok(!/BC-AF-004/.test(p), "AF-004 is optional");
});
test("B3-10 a researcher-declared binding can replace an engineering-inferred one for an existing example, and nothing else can be linked twice", () => {
  const d = clone(); try {
    const f = join(d, "links", "BC-BATCH-002-declared.json");
    writeFileSync(f, JSON.stringify({ schemaVersion: "1.0.0", batchId: "BC-BATCH-002", links: [{ id: "BC-TE-001", pattern: "reference_state_change", entryIds: ["BC-CW-008", "BC-VS-003", "BC-CP-004"], signals: ["measured", "capacity"], ownWords: ["drill"], techniqueSource: "researcher_declared", challengeTags: ["reference_state_change"] }] }));
    const r = loadRegistry(d); assert.deepEqual(r.errors, []); assert.deepEqual(r.worked.get("BC-TE-001")!.link!.entryIds, ["BC-CW-008", "BC-VS-003", "BC-CP-004"]);
    writeFileSync(f, JSON.stringify({ schemaVersion: "1.0.0", batchId: "BC-BATCH-002", links: [{ id: "BC-TE-001", pattern: "x", entryIds: ["BC-CW-008"], signals: ["measured"], ownWords: ["drill"] }] }));
    assert.ok(loadRegistry(d).errors.some((e) => /linked twice/.test(e)), "an inferred link cannot replace another");
  } finally { rmSync(d, { recursive: true }); }
});
test("B3-11 the first twenty are untouched: the teaching file is byte-identical to what was delivered, and the original retrieval gives what it gave before", () => {
  assert.ok(readFileSync("docs/research/batch-002/SHA256SUMS", "utf8").includes(createHash("sha256").update(readFileSync(join(RESEARCH_DIR, "teaching", "BC-BATCH-002.json"))).digest("hex")));
  const links = JSON.parse(readFileSync(join(RESEARCH_DIR, "links", "BC-BATCH-002.json"), "utf8")).links; assert.ok(links.every((l: any) => l.techniqueSource === "engineering_inferred" && l.challengeTags.length === 1 && l.principleId));
});

// ---- the original retrieval is preserved ------------------------------------------------------------------------------
test("B3-12 the original retrieval (config D) still chooses exactly what it chose for all 38 development products", async () => {
  const snap = JSON.parse(readFileSync("evals/fixtures/batch2/legacy-selection.snapshot.json", "utf8")).selections;
  for (const p of [...BPRODUCTS, ...HELD_OUT]) { const r = await runOne(p, "D"); const s = selectExamples({ signals: r.signals ?? {}, entryIds: r.offered }, { batches: ["BC-BATCH-002"] }); assert.deepEqual(s.chosen.map((c) => c.example.id), snap[p.id].examples, p.id); assert.deepEqual(s.chosen.map((c) => c.score), snap[p.id].scores, p.id); }
});
test("B3-13 the legacy option is pinned to the original twenty even after a larger library is installed", async () => {
  const d = clone(); writeFileSync(join(d, "teaching", "BC-BATCH-003.json"), JSON.stringify(file3([sample(21)]))); const r = loadRegistry(d);
  const q = { signals: { audible: 3, measured: 2 } as Record<string, number>, entryIds: ["BC-CW-007", "BC-CW-008"] };
  assert.ok(!selectExamples(q, { reg: r, batches: ["BC-BATCH-002"] }).considered.some((c) => c.id === "BC-TE-021")); assert.ok(selectExamples(q, { reg: r }).considered.some((c) => c.id === "BC-TE-021"));
  rmSync(d, { recursive: true });
});

// ---- configuration: control versus treatment ---------------------------------------------------------------------------
test("B3-14 the live comparison is exactly two arms: control A, and treatment = refined tier 1 + tier 3 with tier 2 off; D is kept for comparison only", () => {
  assert.deepEqual(TREATMENT, { exampleTiers: { tier3: true }, payoff: true, translation: true, dialogue: true });
  assert.equal((TREATMENT.exampleTiers as { tier2?: boolean }).tier2, undefined, "tier 2 stays disabled"); assert.equal((TREATMENT as { examples?: boolean }).examples, undefined);
  assert.deepEqual(CONFIGS.E.intelligence, TREATMENT); assert.deepEqual(CONFIGS.E.research, { experimental: true }); assert.equal(CONFIGS.A.research, undefined); assert.equal(CONFIGS.A.intelligence, undefined);
  assert.deepEqual(ALL_ON, { examples: true, payoff: true, translation: true, dialogue: true }, "configuration D is unchanged");
  const was = process.env.BRIEFCRAFT_INTELLIGENCE;
  try { process.env.BRIEFCRAFT_INTELLIGENCE = "experimental-tiered"; assert.deepEqual(intelligenceFromEnv(), TREATMENT); process.env.BRIEFCRAFT_INTELLIGENCE = "experimental"; assert.deepEqual(intelligenceFromEnv(), ALL_ON); delete process.env.BRIEFCRAFT_INTELLIGENCE; assert.equal(intelligenceFromEnv(), undefined); }
  finally { if (was === undefined) delete process.env.BRIEFCRAFT_INTELLIGENCE; else process.env.BRIEFCRAFT_INTELLIGENCE = was; }
  const plan = readFileSync("docs/research/batch-002/LIVE_EXPERIMENT_PLAN.md", "utf8");
  assert.match(plan, /\*\*Arms\.\*\* Two/); assert.match(plan, /40 requests/); assert.match(plan, /hard stop at 48/); assert.ok(!/72/.test(plan), "no third arm and no raised budget");
});
test("B3-15 the treatment keeps the four-call architecture on every product", async () => {
  for (const p of [...BPRODUCTS.slice(0, 6), ...HELD_OUT.slice(0, 3)]) { const r = await runOne(p, "E"); assert.equal(r.error, undefined); assert.ok(r.calls <= 6 && r.calls >= 4, `${p.id}: ${r.calls}`); }
});

// ---- scale ----------------------------------------------------------------------------------------------------------------
test("B3-16 a library of 620 worked examples loads, selection stays fast, and the prompt does not grow", async () => {
  const d = clone(); const many = Array.from({ length: 600 }, (_, i) => sample(71 + i, {}, { pattern: `synthetic_${i}`, productSignals: [["audible", "sensory", "beginner", "sizing", "modes", "moving_path", "finite_count", "small_visible"][i % 8]] }));
  writeFileSync(join(d, "teaching", "BC-BATCH-004.json"), JSON.stringify(file3(many, "BC-BATCH-004")));
  try {
    const t0 = Date.now(); const big = loadRegistry(d); const loadMs = Date.now() - t0; assert.deepEqual(big.errors, []); assert.equal(big.worked.size, 620); assert.ok(loadMs < 15000, `load ${loadMs}ms`);
    const ix = exampleIndex(big); assert.ok([...ix.bySignal.values()].every((a) => a.length <= 600));
    const q = { signals: { audible: 3, sensory: 3, modes: 3, measured: 2, capacity: 2 } as Record<string, number>, entryIds: ["BC-CW-007", "BC-CW-008", "BC-AF-005", "BC-CW-006"], kind: "physical" as const, factText: "clicks twice when shut latch gadget" };
    const t1 = Date.now(); let last; for (let i = 0; i < 50; i++) last = selectTiered(q, { reg: big, tier3: true }); const per = (Date.now() - t1) / 50; assert.ok(per < 200, `${per}ms per selection`);
    assert.equal(last!.examples.length, 2, "many equally good examples still give exactly two, from different patterns"); assert.equal(new Set(last!.examples.map((e) => e.link.pattern)).size, 2); assert.ok(last!.considered.length <= 200 + 600, "the explanation list is bounded");
    const small = selectTiered(q, { tier3: true }); const sizeSmall = estimateTokens(tieredBlock(small)), sizeBig = estimateTokens(tieredBlock(last!));
    assert.ok(sizeBig <= 340 && sizeSmall <= 340, `${sizeSmall} vs ${sizeBig} tokens`);
    assert.ok(!big.worked.get("BC-TE-001")!.link!.notFor.length, "the first twenty are unaffected by the larger library");
    assert.deepEqual(selectExamples({ signals: { measured: 3, capacity: 3 }, entryIds: ["BC-CW-008"] }, { reg: big, batches: ["BC-BATCH-002"] }).chosen.map((c) => c.example.id), selectExamples({ signals: { measured: 3, capacity: 3 }, entryIds: ["BC-CW-008"] }, { batches: ["BC-BATCH-002"] }).chosen.map((c) => c.example.id));
  } finally { rmSync(d, { recursive: true }); }
});
test("B3-17 gates only remove: kinds, notFor and needs keep a declared example out, and a gate cannot make one qualify", () => {
  const d = clone(); writeFileSync(join(d, "teaching", "BC-BATCH-003.json"), JSON.stringify(file3([sample(21, {}, { notFor: ["health"] }), sample(22, {}, { kinds: ["software"], techniqueIds: ["BC-CW-008"] })]))); const r = loadRegistry(d);
  const base = { signals: { audible: 3 } as Record<string, number>, entryIds: ["BC-CW-007", "BC-CW-008"], factText: "gadget zorvex21 zorvex22 latch clicks shut" };
  const ids = (q: object) => selectTiered({ ...base, ...q } as never, { reg: r, batches: ["BC-BATCH-003"] }).examples.map((e) => e.example.id);
  assert.ok(ids({ kind: "physical", risk: [] }).includes("BC-TE-021")); assert.ok(!ids({ kind: "physical", risk: ["health"] }).includes("BC-TE-021"), "notFor");
  assert.ok(!ids({ kind: "physical", risk: [] }).includes("BC-TE-022"), "a software-only example is not offered for a physical product");
  rmSync(d, { recursive: true });
});

// ---- the sealed evaluation set --------------------------------------------------------------------------------------------
test("B3-18 the sealed set is intact, unused, independent of every earlier fixture, and nothing in the repository tunes against it", () => {
  const raw = readFileSync("evals/fixtures/batch2/sealed-products.json"); assert.ok(readFileSync("evals/fixtures/batch2/SEALED.sha256", "utf8").startsWith(createHash("sha256").update(raw).digest("hex")), "the sealed set was edited");
  assert.deepEqual(JSON.parse(readFileSync("evals/fixtures/batch2/sealed-runs.json", "utf8")), [], "the sealed set has not been run");
  const s = JSON.parse(raw.toString()); assert.equal(s.products.length, 24);
  const earlier = [...BPRODUCTS, ...HELD_OUT].map((p) => p.name.toLowerCase()); const older = readFileSync("evals/fixtures/research/products.ts", "utf8").toLowerCase() + readFileSync("evals/fixtures/v2/products.ts", "utf8").toLowerCase();
  for (const p of s.products) { assert.ok(!earlier.includes(p.name.toLowerCase()) && !older.includes(p.name.toLowerCase()), p.name); assert.ok(p.labels.challenges.length >= 1); for (const id of [...p.labels.fits20, ...p.labels.weak20]) assert.ok(reg.worked.has(id), id); for (const c of p.labels.challenges) assert.ok(reg.vocab.has(c), `${p.id} ${c}`); }
  const tags = new Set(s.products.flatMap((p: any) => p.labels.challenges)); for (const t of reg.vocab.values()) if (t.origin === "batch_003_target") assert.ok(tags.has(t.id), `no sealed product for ${t.id}`);
  const users = readdirSync("evals").filter((f) => /\.(ts|mts)$/.test(f) && readFileSync(`evals/${f}`, "utf8").includes("sealed-products")); assert.deepEqual(users, ["sealed-eval.ts"].concat(users.includes("batch003-readiness.test.ts") ? ["batch003-readiness.test.ts"] : []).sort().filter((u) => users.includes(u)).sort(), `only the guarded script and this test read the sealed file; found ${users.join(", ")}`);
  assert.ok(s.products.some((p: any) => !p.labels.fits20.length && !p.labels.weak20.length), "the set includes products the twenty cannot teach");
  void LABELS;
});
test("B3-19 the sealed script refuses to run without a stated reason", async () => {
  const { spawnSync } = await import("node:child_process"); const r = spawnSync("npx", ["tsx", "evals/sealed-eval.ts"], { encoding: "utf8" });
  assert.equal(r.status, 2); assert.match(r.stderr, /not run by accident/); assert.deepEqual(JSON.parse(readFileSync("evals/fixtures/batch2/sealed-runs.json", "utf8")), []);
});
test("B3-20 the coverage figures in the documents are the figures the code produces (after the classification and no-signal fixes)", () => {
  const c = JSON.parse(readFileSync("docs/research/batch-003/COVERAGE_VERIFICATION.json", "utf8")).coverage;
  assert.deepEqual([c.standalone.examples, c.standalone.lessons, c.standalone.nothing], [5, 33, []]); assert.deepEqual([c.pipeline.examples, c.pipeline.lessons, c.pipeline.nothing], [5, 33, []]);
  const doc = readFileSync("docs/research/batch-003/COVERAGE_VERIFICATION.md", "utf8"); assert.match(doc, /36 of 38/, "the earlier figure is kept as history"); assert.match(doc, /38 of 38/); assert.match(doc, /p20/); assert.match(doc, /h08/);
  assert.ok(!/two thin products receive nothing/i.test(readFileSync("docs/research/batch-002/EXAMPLE_COVERAGE_INVESTIGATION.md", "utf8")));
});
void existsSync;
