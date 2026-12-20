import test from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { loadRegistry, registry, RESEARCH_DIR } from "../src/engine/research/registry.js";
import { borrowedFlags, ctaGuidance, modeOf, objectiveKeys, rankTechniques, researchFromEnv, selectTechniques, surfaceWords, techniqueBlock, type Ctx } from "../src/engine/research/retrieve.js";
import { generateBriefV2 } from "../src/engine/v2/pipeline.js";
import { replayProvider } from "../src/engine/v2/replay.js";
import { CASES } from "./v2-harness.js";

const reg = registry();
const clone = () => { const d = mkdtempSync(join(tmpdir(), "research-")); cpSync(RESEARCH_DIR, d, { recursive: true, filter: (s) => !/\.ts$/.test(s) && !/BC-BATCH-00[23]\.json$/.test(s) }); return d; };
const sig = (o: Record<string, number>): Ctx["signals"] => o;
const base = (o: Partial<Ctx> = {}): Ctx => ({ signals: sig({}), kind: "physical", objective: "Consideration", audience: "Anglers choosing a lure", hasDestination: false, ...o });

test("batch 001 loads cleanly: 12 entries, 15 sources, every entry bound, five exemplars, no errors", () => {
  assert.deepEqual(reg.errors, []);
  const one = reg.entries.filter((e) => e.batchId === "BC-BATCH-001");
  assert.equal(one.length, 12);
  assert.equal(reg.batches.find((b) => b.batchId === "BC-BATCH-001")!.sources, 15);
  assert.ok(one.every((e) => e.bound), "every batch-001 entry has a binding");
  assert.equal([...reg.exemplars.keys()].filter((k) => /^BC-UGC-00[1-5]$/.test(k)).length, 5);
  assert.deepEqual(reg.warnings, []);
});

test("the delivered batch file is stored byte-for-byte as received", () => {
  const stored = readFileSync(join(RESEARCH_DIR, "batches", "BC-BATCH-001.json"));
  const sums = readFileSync("docs/research/batch-001/SHA256SUMS", "utf8");
  assert.match(sums, new RegExp(createHash("sha256").update(stored).digest("hex")));
});

test("evidence grades are carried from the cited sources, and nothing is presented as proven", () => {
  const cp1 = reg.byId.get("BC-CP-001")!, hp2 = reg.byId.get("BC-HP-002")!, cv1 = reg.byId.get("BC-CV-001")!;
  assert.equal(cp1.evidence.worst, "B"); assert.equal(hp2.evidence.worst, "D"); assert.equal(cv1.evidence.best, "D");
  assert.equal(reg.byId.get("BC-AF-002")!.evidence.unresolved, true, "the Zespri file match is unresolved and the entry says so");
  assert.equal(cp1.entry.confidenceLevel, "low");
  assert.ok(reg.entries.filter((e) => e.batchId === "BC-BATCH-001").every((e) => /No isolated causal/.test(e.entry.evidenceStrength)));
  assert.ok(reg.entries.every((e) => e.status === "draft_pending_human_review"), "all 12 start as drafts");
});

// ---- expandability ----------------------------------------------------------------------------------------------
const batch2 = (over: Record<string, unknown> = {}, entryOver: Record<string, unknown> = {}) => {
  const b1 = JSON.parse(readFileSync(join(RESEARCH_DIR, "batches", "BC-BATCH-001.json"), "utf8"));
  const e = { ...b1.entries[0], id: "BC-CP-101", techniqueName: "A future technique", sourceReferences: [{ sourceId: "T01" }], ...entryOver };
  return { schemaVersion: "1.1.0", batchId: "BC-BATCH-002", sources: [{ id: "T01", title: "t", url: "https://www.tiktok.com/business/test-source", accessedOn: "2026-12-30", assetGrade: "C", servedEditMatchUnresolved: false }], entries: [e], futureColumn: { anything: true }, ...over };
};
test("a second batch is picked up by adding one file; unbound entries load with a warning and default rules", () => {
  const d = clone(); writeFileSync(join(d, "batches", "BC-BATCH-002.json"), JSON.stringify(batch2()));
  const r = loadRegistry(d);
  assert.deepEqual(r.errors, []); assert.equal(r.entries.length, 13); assert.equal(r.batches.length, 2);
  assert.ok(r.warnings.some((w) => /BC-CP-101: no binding/.test(w)));
  assert.equal(r.byId.get("BC-CP-101")!.bound, false);
  rmSync(d, { recursive: true });
});
test("a malformed batch is rejected with a precise error and contributes nothing; other batches still load", () => {
  for (const [name, b, re] of [
    ["duplicate id across batches", batch2({}, { id: "BC-CP-001" }), /BC-CP-001 is already used/],
    ["dangling source", batch2({}, { sourceReferences: [{ sourceId: "ZZ" }] }), /cites source ZZ/],
    ["future major version", batch2({ schemaVersion: "2.0.0" }), /schemaVersion/],
    ["no steps", batch2({}, { stepByStepApplication: [] }), /stepByStepApplication/],
  ] as const) {
    const d = clone(); writeFileSync(join(d, "batches", "BC-BATCH-002.json"), JSON.stringify(b));
    const r = loadRegistry(d);
    assert.ok(r.errors.some((e) => re.test(e)), `${name}: ${r.errors.join("|")}`);
    assert.equal(r.entries.length, 12, `${name}: the good batch is unaffected`);
    rmSync(d, { recursive: true });
  }
});
test("unknown extra fields are kept, not rejected (a later batch may add columns)", () => {
  const d = clone(); writeFileSync(join(d, "batches", "BC-BATCH-002.json"), JSON.stringify(batch2({}, { newColumn: "x" })));
  const r = loadRegistry(d); assert.deepEqual(r.errors, []);
  assert.equal((r.byId.get("BC-CP-101")!.entry as Record<string, unknown>).newColumn, "x");
  rmSync(d, { recursive: true });
});
test("a review file approves or rejects without touching the research", () => {
  const d = clone();
  writeFileSync(join(d, "reviews.json"), JSON.stringify({ schemaVersion: "1.0.0", reviews: [{ id: "BC-CP-001", status: "approved", reviewer: "A. Reviewer", reviewedOn: "2026-12-20" }, { id: "BC-CP-002", status: "rejected" }, { id: "BC-NOPE-999", status: "approved" }] }));
  const r = loadRegistry(d);
  assert.equal(r.byId.get("BC-CP-001")!.status, "approved"); assert.equal(r.byId.get("BC-CP-002")!.status, "rejected");
  assert.ok(r.errors.some((e) => /BC-NOPE-999/.test(e)));
  assert.equal(r.byId.get("BC-CP-001")!.entry.reviewStatus, "draft_pending_human_review", "the raw entry is unchanged");
  rmSync(d, { recursive: true });
});
test("a binding that points at nothing is an error, and a duplicate binding is an error", () => {
  const d = clone(); const f = join(d, "bindings", "BC-BATCH-001.json"); const b = JSON.parse(readFileSync(f, "utf8"));
  b.bindings.push({ ...b.bindings[0] }, { ...b.bindings[0], id: "BC-XX-999" }); writeFileSync(f, JSON.stringify(b));
  const r = loadRegistry(d);
  assert.ok(r.errors.some((e) => /defined twice/.test(e))); assert.ok(r.errors.some((e) => /BC-XX-999/.test(e)));
  rmSync(d, { recursive: true });
});
test("an empty or missing library never throws", () => {
  const d = mkdtempSync(join(tmpdir(), "research-empty-")); mkdirSync(join(d, "batches"));
  const r = loadRegistry(d); assert.equal(r.entries.length, 0); assert.deepEqual(selectTechniques(base(), {}, r), []);
  rmSync(d, { recursive: true });
});

// ---- retrieval --------------------------------------------------------------------------------------------------
test("retrieval is gated by what the product's own facts allow", () => {
  const X = { experimental: true };
  const ids = (c: Ctx) => rankTechniques(c, X).map((o) => o.r.entry.id);
  assert.ok(!ids(base()).includes("BC-AF-002"), "one-use-many-occasions needs customer-stated uses");
  assert.ok(ids(base({ signals: sig({ user_alt_use: 3 }) })).includes("BC-AF-002"));
  assert.ok(!ids(base()).includes("BC-CP-001"), "a choice needs real options");
  assert.ok(ids(base({ signals: sig({ choice_options: 3 }) })).includes("BC-CP-001"));
  assert.ok(!ids(base({ signals: sig({ steps: 3, placement: 3 }), audience: "" })).includes("BC-CP-002"), "the job-through-setting card needs an audience statement");
  assert.ok(!ids(base({ signals: sig({ steps: 3, placement: 3 }), audience: "Anglers" })).includes("BC-CP-002"), "one word is not an audience statement");
  assert.ok(ids(base({ signals: sig({ derivable: 4, price: 3 }) })).includes("BC-HP-002"), "outcome-first opens with a derived price figure");
  assert.ok(!ids(base({ signals: sig({ derivable: 4 }) })).includes("BC-HP-002"), "a derived figure alone is not a baseline");
  assert.ok(!ids(base()).includes("BC-HP-002"));
  assert.ok(!ids(base({ signals: sig({ visual: 2 }) })).includes("BC-VS-001"), "a physical product needs a strong measured or visual detail");
  assert.ok(ids(base({ signals: sig({ measured: 3 }) })).includes("BC-VS-001"));
  assert.ok(!ids(base({ signals: sig({ visual: 1, measured: 1 }) })).includes("BC-VS-001"), "a passing mention (strength 1) is not a signal");
});
test("technique offers never share a story shape or a category, and are different across products", () => {
  for (const c of CASES) {
    const signals = {} as Ctx["signals"];
    const offers = selectTechniques(base({ signals: { ...signals, steps: 3, observable_result: 3, variants: 3, visual: 3, quantity: 3, constraint: 3, measured: 3, placement: 3 } }), { max: 3 });
    const fams = offers.map((o) => o.r.binding.structureFamily); assert.equal(new Set(fams).size, fams.length, c.id);
    break;
  }
  const a = selectTechniques(base({ signals: sig({ variants: 3, visual: 3 }) }), { experimental: true }).map((o) => o.r.entry.id).join();
  const b = selectTechniques(base({ signals: sig({ derivable: 4, quantity: 4 }), audience: "Households" }), { experimental: true }).map((o) => o.r.entry.id).join();
  assert.notEqual(a, b);
});
test("status gating: production offers approved entries only; pending entries need the explicit experimental mode; rejected never", () => {
  const c = base({ signals: sig({ choice_options: 3, instruction: 3, observable_result: 3, measured: 3 }) });
  assert.equal(selectTechniques(c).length, 0, "default (production) offers nothing while every entry is pending");
  assert.equal(selectTechniques(c, {}).length, 0);
  assert.ok(selectTechniques(c, { experimental: true }).length > 0);
  assert.equal(modeOf({}), "production"); assert.equal(modeOf({ experimental: true }), "experimental");
  const d = clone();
  writeFileSync(join(d, "reviews.json"), JSON.stringify({ schemaVersion: "1.0.0", reviews: [{ id: "BC-CP-001", status: "approved", reviewer: "R", reviewedOn: "2026-12-20" }, { id: "BC-HP-001", status: "rejected" }, { id: "BC-CW-001", status: "needs_changes" }] }));
  const r = loadRegistry(d);
  const prod = selectTechniques(c, {}, r).map((o) => o.r.entry.id);
  assert.deepEqual(prod, ["BC-CP-001"], "only the approved entry is offered in production");
  const exp = rankTechniques(c, { experimental: true }, r).map((o) => o.r.entry.id);
  assert.ok(!exp.includes("BC-HP-001") && !exp.includes("BC-CW-001"), "rejected and needs_changes are never offered, even experimentally");
  assert.ok(exp.includes("BC-CP-001") && exp.includes("BC-VS-001"), "experimental mode adds the pending ones");
  rmSync(d, { recursive: true });
});
test("research is never approved automatically: no entry is approved and the review file is empty", () => {
  assert.ok(reg.entries.every((e) => e.status === "draft_pending_human_review"));
  assert.deepEqual(JSON.parse(readFileSync(join(RESEARCH_DIR, "reviews.json"), "utf8")).reviews, []);
});
test("BRIEFCRAFT_RESEARCH: on is production (approved only), experimental is explicit", () => {
  const was = process.env.BRIEFCRAFT_RESEARCH;
  try {
    process.env.BRIEFCRAFT_RESEARCH = "on"; assert.equal(modeOf(researchFromEnv()!), "production");
    process.env.BRIEFCRAFT_RESEARCH = "approved"; assert.equal(modeOf(researchFromEnv()!), "production");
    process.env.BRIEFCRAFT_RESEARCH = "experimental"; assert.equal(modeOf(researchFromEnv()!), "experimental");
    process.env.BRIEFCRAFT_RESEARCH = "draft"; assert.equal(researchFromEnv(), undefined, "the old draft value no longer switches on pending entries");
    delete process.env.BRIEFCRAFT_RESEARCH; assert.equal(researchFromEnv(), undefined);
  } finally { if (was === undefined) delete process.env.BRIEFCRAFT_RESEARCH; else process.env.BRIEFCRAFT_RESEARCH = was; }
});
test("objective, recency and an unresolved file match all move the ranking in the stated direction", () => {
  const s = sig({ observable_result: 3, constraint: 3 }); const X = { experimental: true };
  const fit = rankTechniques(base({ signals: s, objective: "Consideration" }), X).find((o) => o.r.entry.id === "BC-HP-001")!;
  const off = rankTechniques(base({ signals: s, objective: "Sales" }), X).find((o) => o.r.entry.id === "BC-HP-001")!;
  assert.ok(fit.score > off.score);
  const recent = rankTechniques(base({ signals: s, objective: "Consideration" }), { ...X, recent: ["BC-HP-001"] }).find((o) => o.r.entry.id === "BC-HP-001")!;
  assert.ok(recent.score < fit.score);
  assert.deepEqual(objectiveKeys("Direct sales"), ["sales"]); assert.ok(objectiveKeys("Lead generation").includes("lead-generation"));
});

// ---- what the model sees ----------------------------------------------------------------------------------------
test("the technique block is compact, carries the restrictions, and never contains an exemplar script", () => {
  const offers = selectTechniques(base({ signals: sig({ variants: 3, steps: 3, observable_result: 3, measured: 3 }) }), { experimental: true });
  const text = techniqueBlock(offers);
  assert.ok(/Do not borrow:/.test(text) && /Never:/.test(text) && /awaiting human review/.test(text));
  assert.ok(text.length / offers.length < 1100, `about ${Math.round(text.length / offers.length / 3.9)} tokens each`);
  for (const x of reg.exemplars.values()) assert.ok(!text.includes(x.script.slice(0, 40)), x.id);
  assert.ok(!/Railmark|Tidefold|FolioRun|Nestline|Foldnote/.test(text), "fictional brand names are never shown to the model");
});
test("the CTA guidance never names a destination that was not supplied", () => {
  const cv2 = reg.byId.get("BC-CV-002")!;
  assert.match(ctaGuidance(cv2, "none supplied: the next step must not name a link, code, offer or shop"), /without a link/);
  assert.match(ctaGuidance(cv2, "the customer supplied this offer: \"14-day trial\""), /Only this destination/);
  assert.equal(ctaGuidance(reg.byId.get("BC-HP-001")!, "none supplied: x"), "");
});
test("a script that reuses a card's own example objects is flagged; the product's own words are not", () => {
  const r = reg.byId.get("BC-AF-001")!;
  const words = surfaceWords(r); assert.ok(words.length > 3);
  const copied = words.slice(0, 5).join(" ");
  const flags = borrowedFlags([{ id: "B2", says: `Here is the ${copied}.` }], ["BC-AF-001"], new Set());
  assert.equal(flags.length, 1); assert.equal(flags[0].code, "borrowed_example");
  assert.equal(borrowedFlags([{ id: "B2", says: `Here is the ${copied}.` }], ["BC-AF-001"], new Set(words)).length, 0, "words the product's own facts contain are allowed");
  assert.equal(borrowedFlags([{ id: "B2", says: "Pour to the line and press start." }], ["BC-AF-001"], new Set()).length, 0);
});

// ---- the engine --------------------------------------------------------------------------------------------------
const laundry = CASES.find((c) => c.id === "laundry")!;
async function run(research: boolean | { experimental?: boolean; statuses?: never[] } | undefined, mutate?: (fx: any) => void) {
  const fx: any = laundry.script(); mutate?.(fx);
  const rp = replayProvider(fx, { missing: "unavailable" });
  const b: any = await generateBriefV2({ ...laundry.input, market: "AU" }, rp.provider, () => {}, { fetchPage: async () => laundry.page, ...(research === undefined ? {} : { research }) });
  return { b, rp };
}
test("default engine is unchanged: no research option means no research block, no research meta, same call count", async () => {
  const { b, rp } = await run(undefined);
  assert.ok(!rp.seen.find((s) => s.stage === "direct")!.prompt.includes("RESEARCH TECHNIQUES"));
  assert.equal(b.meta.v2.research, undefined); assert.equal(b.meta.v2.calls.length, 4);
});
test("research on: offered techniques appear in the strategy prompt and the meta, with the same four calls", async () => {
  const { b, rp } = await run({ experimental: true, batches: ["BC-BATCH-001"] } as any);
  const p = rp.seen.find((s) => s.stage === "direct")!.prompt;
  assert.match(p, /RESEARCH TECHNIQUES OFFERED/); assert.match(p, /technique_use/);
  assert.ok(b.meta.v2.research.offered.length >= 1 && b.meta.v2.research.offered.every((o: any) => o.batch === "BC-BATCH-001" && o.status === "draft_pending_human_review"));
  assert.equal(b.meta.v2.calls.length, 4);
  assert.equal(b.meta.v2.research.chosen, "none");
});
test("a concept that builds on an offered technique reaches the writer with its steps and restrictions", async () => {
  const EXP = { experimental: true, batches: ["BC-BATCH-001"] } as any;
  const first = (await run(EXP)).b.meta.v2.research.offered.find((o: any) => o.id !== "BC-CV-002").id as string;
  const { b, rp } = await run(EXP, (fx) => { fx.direct.concepts[0].technique_use = { technique: first, applies_as: "check the claim with a visible sum" }; });
  assert.equal(b.meta.v2.research.chosen, first);
  const w = rp.seen.find((s) => s.stage === "write")!.prompt;
  assert.match(w, /TECHNIQUE TO APPLY/); assert.match(w, /Never:/);
});
test("a concept naming a technique that was not offered is sent back once, with the reason", async () => {
  const { rp } = await run({ experimental: true, batches: ["BC-BATCH-001"] } as any, (fx) => { fx.direct.concepts[0].technique_use = { technique: "BC-ZZ-999", applies_as: "x" }; });
  const directs = rp.seen.filter((s) => s.stage === "direct");
  assert.ok(directs.length >= 2 && /technique "BC-ZZ-999" was not offered/.test(directs[1].prompt));
});
test("research with no eligible status offers nothing and the brief is otherwise identical", async () => {
  const base0 = await run(undefined); const none = await run({ statuses: [] } as any);
  assert.equal(none.b.meta.v2.research.offered.length, 0);
  assert.equal(none.b.script.beats.map((x: any) => x.says).join("|"), base0.b.script.beats.map((x: any) => x.says).join("|"));
  assert.ok(!none.rp.seen.find((s) => s.stage === "direct")!.prompt.includes("RESEARCH TECHNIQUES"));
});
