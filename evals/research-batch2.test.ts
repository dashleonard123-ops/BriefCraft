/** The architecture that research batch 002 will use. These tests use synthetic files in a temporary folder; no batch-002 research exists or is invented. */
import test from "node:test";
import assert from "node:assert/strict";
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadRegistry, registry, RESEARCH_DIR } from "../src/engine/research/registry.js";
import { rankTechniques } from "../src/engine/research/retrieve.js";

const clone = () => { const d = mkdtempSync(join(tmpdir(), "research-b2-")); cpSync(RESEARCH_DIR, d, { recursive: true, filter: (s) => !/\.ts$/.test(s) && !/BC-BATCH-00[23]\.json$/.test(s) }); return d; };
const b1 = JSON.parse(readFileSync(join(RESEARCH_DIR, "batches", "BC-BATCH-001.json"), "utf8"));
const batch = (over: Record<string, unknown> = {}, entry: Record<string, unknown> = {}, source: Record<string, unknown> = {}) => ({
  schemaVersion: "1.1.0", batchId: "BC-BATCH-002", accessedOn: "2026-12-30",
  sources: [{ id: "T01", title: "synthetic test source", url: "https://www.tiktok.com/business/test-source", assetGrade: "C", servedEditMatchUnresolved: false, ...source }],
  entries: [{ ...b1.entries[0], id: "BC-ND-001", libraryCategory: "Natural dialogue", techniqueName: "Synthetic dialogue principle", sourceReferences: [{ sourceId: "T01" }], ...entry }], ...over,
});
const put = (d: string, sub: string, name: string, body: unknown) => writeFileSync(join(d, sub, name), JSON.stringify(body));

test("B1 the real library holds exactly the two delivered batches, stored byte-for-byte, with no errors or warnings", () => {
  assert.deepEqual(readdirSync(join(RESEARCH_DIR, "batches")).sort(), ["BC-BATCH-001.json", "BC-BATCH-002.json"]);
  assert.deepEqual(readdirSync(join(RESEARCH_DIR, "benchmarks")).filter((f) => f !== ".gitkeep"), [], "no benchmark file holds any batch 002 text");
  assert.deepEqual(registry().errors, []); assert.deepEqual(registry().warnings, []);
});
test("B2 the new categories are known and mapped to stages, so batch 002 entries are not rejected as unknown", () => {
  const cats = JSON.parse(readFileSync(join(RESEARCH_DIR, "categories.json"), "utf8")).categories as { name: string; stages: string[] }[];
  for (const want of ["Natural dialogue", "Emotional storytelling", "Feature-to-benefit translation", "Hook-to-payoff", "Creator performance"]) assert.ok(cats.some((c) => c.name === want), want);
  const d = clone(); put(d, "batches", "BC-BATCH-002.json", batch());
  const r = loadRegistry(d); assert.deepEqual(r.errors, []); assert.ok(!r.warnings.some((w) => /categories.json/.test(w)));
  put(d, "batches", "BC-BATCH-002.json", batch({}, { libraryCategory: "Some brand new category" }));
  assert.ok(loadRegistry(d).warnings.some((w) => /not in categories.json/.test(w)), "an unknown category warns and still loads");
  rmSync(d, { recursive: true });
});
test("B3 entries are offered only at the stages they are bound to", () => {
  const d = clone(); put(d, "batches", "BC-BATCH-002.json", batch());
  const bf = join(d, "bindings", "BC-BATCH-002.json");
  put(d, "bindings", "BC-BATCH-002.json", { schemaVersion: "1.0.0", batchId: "BC-BATCH-002", bindings: [{ id: "BC-ND-001", structureFamily: "explain", stages: ["write", "edit"], anyOf: ["steps"], guardrails: ["g"], rationale: "synthetic binding for a test of stage routing" }] });
  const r = loadRegistry(d); assert.deepEqual(r.errors, []);
  const ctx = { signals: { steps: 3 } as never, kind: "physical" as const, audience: "x y z", objective: "Consideration", hasDestination: false };
  const at = (stage?: "direct" | "write" | "edit") => rankTechniques(ctx, { experimental: true, stage }, r).map((o) => o.r.entry.id);
  assert.ok(at("write").includes("BC-ND-001") && at("edit").includes("BC-ND-001") && at().includes("BC-ND-001"));
  assert.ok(!at("direct").includes("BC-ND-001"), "a writer-stage principle is not offered to the strategy step");
  assert.ok(existsSync(bf)); rmSync(d, { recursive: true });
});
test("B4 a source must be a real, dated locator: placeholder hosts and missing dates are refused", () => {
  for (const [name, src, re] of [["example host", { url: "https://example.com/paper" }, /no real locator/], ["test host", { url: "https://research.test/x" }, /no real locator/], ["not a url", { url: "see attached" }, /no real locator/], ["placeholder title", { title: "TODO source" }, /no real locator/]] as const) {
    const d = clone(); put(d, "batches", "BC-BATCH-002.json", batch({}, {}, src)); const r = loadRegistry(d);
    assert.ok(r.errors.some((e) => re.test(e)), `${name}: ${r.errors.join("|")}`); assert.equal(r.entries.length, 12, `${name}: nothing from the bad batch loads`); rmSync(d, { recursive: true });
  }
  const d = clone(); put(d, "batches", "BC-BATCH-002.json", batch({ accessedOn: undefined })); assert.ok(loadRegistry(d).errors.some((e) => /no accessedOn date/.test(e))); rmSync(d, { recursive: true });
});
test("B5 teaching examples must reference real entries, say where they came from, and stay separate from benchmarks", () => {
  const d = clone(); put(d, "batches", "BC-BATCH-002.json", batch());
  const ex = (o: object = {}) => ({ id: "TE-1", entryIds: ["BC-ND-001"], industry: "synthetic", weak: "Weak line one two three four.", improved: "A different improved line that a person could say.", why: "w", origin: "manual", ...o });
  put(d, "teaching", "BC-BATCH-002.json", { schemaVersion: "1.0.0", batchId: "BC-BATCH-002", examples: [ex()] });
  assert.deepEqual(loadRegistry(d).errors, []); assert.equal(loadRegistry(d).teaching.size, 1);
  put(d, "teaching", "BC-BATCH-002.json", { schemaVersion: "1.0.0", batchId: "BC-BATCH-002", examples: [ex({ entryIds: ["BC-XX-404"] })] });
  assert.ok(loadRegistry(d).errors.some((e) => /BC-XX-404, which is not a loaded entry/.test(e)));
  put(d, "teaching", "BC-BATCH-002.json", { schemaVersion: "1.0.0", batchId: "BC-BATCH-002", examples: [ex({ origin: "model_generated_excerpt" })] });
  assert.ok(loadRegistry(d).errors.some((e) => /must name its preserved source file/.test(e)));
  put(d, "teaching", "BC-BATCH-002.json", { schemaVersion: "1.0.0", batchId: "BC-BATCH-002", examples: [ex({ origin: "scraped" })] });
  assert.ok(loadRegistry(d).errors.some((e) => /origin/.test(e)), "only manual or a named preserved excerpt");
  rmSync(d, { recursive: true });
});
test("B6 a benchmark that is flagged shown-to-models, or shares a line with a teaching example, is an error", () => {
  const d = clone(); put(d, "batches", "BC-BATCH-002.json", batch());
  put(d, "teaching", "BC-BATCH-002.json", { schemaVersion: "1.0.0", batchId: "BC-BATCH-002", examples: [{ id: "TE-1", entryIds: ["BC-ND-001"], industry: "synthetic", weak: "Weak line.", improved: "Okay, so I'm pouring it into the jug now.", why: "w", origin: "manual" }] });
  const bm = (o: object) => ({ schemaVersion: "1.0.0", batchId: "BC-BATCH-002", neverShownToModels: true, benchmarks: [{ id: "BM-1", origin: "manual", lines: ["A completely separate line for evaluation only."], ...o }] });
  put(d, "benchmarks", "BC-BATCH-002.json", bm({})); assert.deepEqual(loadRegistry(d).errors, []);
  put(d, "benchmarks", "BC-BATCH-002.json", { ...bm({}), neverShownToModels: false }); assert.ok(loadRegistry(d).errors.some((e) => /neverShownToModels/.test(e)));
  put(d, "benchmarks", "BC-BATCH-002.json", bm({ lines: ["Okay, so I'm pouring it into the jug now."] })); assert.ok(loadRegistry(d).errors.some((e) => /teaching and benchmarks must not share text/.test(e)));
  rmSync(d, { recursive: true });
});
test("B7 batch 001 still loads exactly as before: 12 entries, no errors, no warnings", () => {
  const r = loadRegistry(); const one = r.entries.filter((e) => e.batchId === "BC-BATCH-001"); assert.equal(one.length, 12); assert.equal(r.entries.length, 37); assert.deepEqual(r.errors, []); assert.deepEqual(r.warnings, []);
  assert.ok(one.every((e) => e.binding.stages.includes("direct")));
});
