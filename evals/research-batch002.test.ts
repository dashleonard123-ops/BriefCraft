/**
 * Research Batch 002: import, validation, bindings and retrieval, offline. No model, no network.
 * Labels for the 30 + 8 products were written by a person from the research entries, and the first 30 were used once to tune the bindings
 * (LABEL_CORRECTIONS records every label that changed). The last eight were labelled before the first run and were not used to tune anything.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { registry, RESEARCH_DIR } from "../src/engine/research/registry.js";
import { rankTechniques, selectTechniques } from "../src/engine/research/retrieve.js";
import { BPRODUCTS, HELD_OUT, LABEL_CORRECTIONS } from "./fixtures/batch2/products.js";
import { ctxForB } from "./fixtures/batch2/signals.js";

const reg = registry();
const b2 = reg.entries.filter((e) => e.batchId === "BC-BATCH-002");
const B2 = { experimental: true, batches: ["BC-BATCH-002"] };
const sha = (p: string) => createHash("sha256").update(readFileSync(p)).digest("hex");
const raw = JSON.parse(readFileSync(join(RESEARCH_DIR, "batches", "BC-BATCH-002.json"), "utf8"));

test("I1 batch 002 imports with the delivered counts and no errors or warnings", () => {
  assert.deepEqual(reg.errors, []); assert.deepEqual(reg.warnings, []);
  assert.equal(b2.length, 25); assert.equal([...reg.worked.values()].filter((w) => w.batchId === "BC-BATCH-002").length, 20, "Batch 002's twenty worked examples"); assert.equal(reg.worked.size, 70, "plus Batch 003's fifty"); assert.equal(reg.hookPayoff.rules.size, 8); assert.equal(reg.hookPayoff.scenarios.size, 5);
  assert.equal(b2.reduce((a, e) => a + e.entry.crossIndustryExamples.length, 0), 75, "75 cross-industry applications");
  assert.equal([...reg.exemplars.keys()].filter((k) => /^BC-UGC-0(0[6-9]|1[0-5])$/.test(k)).length, 10, "ten creator handoffs");
  assert.equal(reg.batches.find((b) => b.batchId === "BC-BATCH-002")!.sources, raw.sources.length);
});
test("I2 ids are unique, required fields are present, sources and evidence classes resolve", () => {
  const ids = reg.entries.map((e) => e.entry.id); assert.equal(new Set(ids).size, ids.length);
  const srcIds = new Set(raw.sources.map((s: any) => s.id));
  for (const { entry, evidence } of b2) {
    for (const k of ["techniqueName", "libraryCategory", "requiredProductEvidence", "inappropriateSituations", "ethicalRestrictions", "stepByStepApplication", "improvedExample", "badExample", "evidenceStrength"]) assert.ok((entry as any)[k] && String((entry as any)[k]).length, `${entry.id}.${k}`);
    assert.ok(entry.sourceReferences.length >= 1);
    for (const s of entry.sourceReferences) assert.ok(srcIds.has((s as any).sourceId), `${entry.id} -> ${(s as any).sourceId}`);
    assert.ok(["A", "B", "C", "D"].includes(evidence.best) && ["A", "B", "C", "D"].includes(evidence.worst), entry.id);
    assert.ok(entry.crossIndustryExamples.length === 3, `${entry.id} has three cross-industry applications`);
  }
});
test("I3 every new entry stays pending human review; nothing is approved, and no review file approves anything", () => {
  assert.ok(b2.every((e) => e.status === "draft_pending_human_review" && e.entry.reviewStatus === "draft_pending_human_review"));
  assert.ok([...reg.worked.values()].every((w) => w.example.reviewStatus === "draft_pending_human_review"));
  assert.deepEqual(JSON.parse(readFileSync(join(RESEARCH_DIR, "reviews.json"), "utf8")).reviews, []);
});
test("I4 the delivered files are stored byte-for-byte, and batch 001 is untouched", () => {
  const sums = readFileSync("docs/research/batch-002/SHA256SUMS", "utf8");
  assert.ok(sums.includes(sha(join(RESEARCH_DIR, "batches", "BC-BATCH-002.json"))), "knowledge");
  assert.ok(sums.includes(sha(join(RESEARCH_DIR, "teaching", "BC-BATCH-002.json"))), "teaching examples");
  assert.ok(sums.includes(sha(join(RESEARCH_DIR, "hookpayoff", "BC-BATCH-002.json"))), "hook-payoff");
  assert.ok(readFileSync("docs/research/batch-001/SHA256SUMS", "utf8").includes(sha(join(RESEARCH_DIR, "batches", "BC-BATCH-001.json"))), "batch 001");
});
test("I5 every new entry has a binding with a rationale and guardrails; roles are as designed", () => {
  const roles: Record<string, string[]> = { technique: [], craft: [], closing: [] };
  for (const e of b2) { assert.ok(e.bound, e.entry.id); assert.ok(e.binding.rationale.length > 40, e.entry.id); roles[e.binding.role].push(e.entry.id); assert.ok(e.binding.guardrails.length >= 1, e.entry.id); }
  assert.equal(roles.technique.length, 12); assert.equal(roles.craft.length, 10); assert.deepEqual(roles.closing.sort(), ["BC-CV-003", "BC-CV-004", "BC-CV-005"]);
  assert.deepEqual(b2.filter((e) => e.binding.needs.includes("offer")).map((e) => e.entry.id), ["BC-CV-004"]);
  assert.deepEqual(b2.filter((e) => e.binding.needs.includes("destination")).map((e) => e.entry.id).sort(), ["BC-CV-003", "BC-CV-005"]);
});
test("I6 production retrieval offers nothing from batch 002, for every product", () => {
  for (const p of [...BPRODUCTS, ...HELD_OUT]) {
    assert.deepEqual(selectTechniques(ctxForB(p)), [], p.id);
    assert.deepEqual(selectTechniques(ctxForB(p), { statuses: ["approved"] }), [], p.id);
  }
});
test("I7 a batch filter keeps the two libraries apart", () => {
  for (const p of BPRODUCTS) {
    assert.ok(selectTechniques(ctxForB(p), { experimental: true, batches: ["BC-BATCH-001"] }).every((o) => o.r.batchId === "BC-BATCH-001"), p.id);
    assert.ok(selectTechniques(ctxForB(p), B2).every((o) => o.r.batchId === "BC-BATCH-002"), p.id);
  }
});
test("I8 at least thirty new products across eight groups, none reused from an earlier fixture", () => {
  assert.ok(BPRODUCTS.length >= 30); assert.equal(new Set(BPRODUCTS.map((p) => p.group)).size, 8);
  const earlier = readFileSync("evals/fixtures/research/products.ts", "utf8") + readFileSync("evals/fixtures/v2/products.ts", "utf8");
  for (const p of [...BPRODUCTS, ...HELD_OUT]) assert.ok(!earlier.includes(p.name), p.name);
  assert.ok(LABEL_CORRECTIONS.length >= 1 && LABEL_CORRECTIONS.every((c) => c.reason.length > 40));
});
const eligible = (p: (typeof BPRODUCTS)[number]) => rankTechniques(ctxForB(p), B2).map((o) => o.r.entry.id);
const KNOWN_MISS = new Set(["p14:BC-CW-008"]);
for (const p of [...BPRODUCTS, ...HELD_OUT]) {
  test(`R ${p.id} (${p.group}, ${p.category}): required entries are eligible, unsupported ones are not`, () => {
    const el = eligible(p);
    for (const m of p.must) if (!KNOWN_MISS.has(`${p.id}:${m}`)) assert.ok(el.includes(m), `${p.id} should be eligible for ${m}; eligible: ${el.join(",")}`);
    for (const m of p.mustNot) assert.ok(!el.includes(m), `${p.id} must NOT be eligible for ${m}`);
  });
}
test("R the one recorded recall miss is still a miss, so the report stays true", () => {
  const p = BPRODUCTS.find((x) => x.id === "p14")!; assert.ok(!eligible(p).includes("BC-CW-008"), "if this now passes, remove it from KNOWN_MISS and the report");
});
test("S selection limits: three concept techniques, two craft aids, one closing, no repeated shape, from different shapes", () => {
  for (const p of [...BPRODUCTS, ...HELD_OUT]) {
    const sel = selectTechniques(ctxForB(p), { experimental: true });
    const t = sel.filter((o) => o.r.binding.role === "technique"), c = sel.filter((o) => o.r.binding.role === "craft"), cl = sel.filter((o) => o.r.binding.role === "closing");
    assert.ok(t.length <= 3 && c.length <= 2 && cl.length <= 1, p.id);
    const fam = t.map((o) => o.r.binding.structureFamily); assert.equal(new Set(fam).size, fam.length, p.id);
  }
});
test("S no new entry is offered to more than 40% of the products, and thin products are left without one", () => {
  const all = [...BPRODUCTS, ...HELD_OUT]; const n: Record<string, number> = {};
  for (const p of all) for (const o of selectTechniques(ctxForB(p), B2)) n[o.r.entry.id] = (n[o.r.entry.id] ?? 0) + 1;
  for (const [id, k] of Object.entries(n)) assert.ok(k / all.length <= 0.4, `${id} offered to ${k} of ${all.length}`);
  for (const id of ["p27", "p28", "h08"]) assert.deepEqual(selectTechniques(ctxForB(all.find((p) => p.id === id)!), B2), [], id);
});
test("S a keyword alone does not open an entry", () => {
  const thin = BPRODUCTS.find((p) => p.id === "p27")!;
  for (const words of [["A soft pouch"], ["A pouch for beginners"], ["Soundproof lining"], ["Comes in modes"], ["Set of 6"]]) {
    const el = eligible({ ...thin, facts: words });
    for (const id of ["BC-AF-005", "BC-CP-004", "BC-CW-007", "BC-CW-006"]) assert.ok(!el.includes(id), `${words[0]} opened ${id}`);
  }
});
test("S history entries need the customer's own record, never the product page", () => {
  const p = BPRODUCTS.find((x) => x.id === "p18")!; assert.ok(eligible(p).includes("BC-CP-003"));
  assert.ok(!eligible({ ...p, notes: undefined, facts: [...p.facts, "Customers waited 11 days without a washing machine", "Used every day"] }).includes("BC-CP-003"), "a page claim of a wait is not a record");
  const q = BPRODUCTS.find((x) => x.id === "p13")!; assert.ok(eligible(q).includes("BC-CP-005")); assert.ok(!eligible({ ...q, notes: undefined, facts: [...q.facts, "Use it every day"] }).includes("BC-CP-005"));
});
test("S an offer or destination is required where the entry says so", () => {
  const p = BPRODUCTS.find((x) => x.id === "p17")!; const el = (x: object) => rankTechniques(ctxForB({ ...p, ...x } as never), B2).map((o) => o.r.entry.id);
  assert.ok(el({}).includes("BC-CV-004") && el({}).includes("BC-CV-003"));
  assert.ok(!el({ offer: undefined }).includes("BC-CV-004")); assert.ok(!el({ destination: undefined }).includes("BC-CV-003"));
});
test("S risk classes block the entries whose own inappropriate situations say so", () => {
  const sens = { ...BPRODUCTS.find((p) => p.id === "p07")!, name: "Calm Co sensitive skin serum", category: "skincare", facts: ["Fragrance-free serum for sensitive skin", "Beginner friendly routine", "30ml pump bottle", "Visible results on the label's own test"] };
  const el = eligible(sens); for (const id of ["BC-CP-004", "BC-AF-004", "BC-AF-003", "BC-AF-005"]) assert.ok(!el.includes(id), id);
  const tool = eligible(BPRODUCTS.find((p) => p.id === "p21")!); assert.ok(!tool.includes("BC-AF-004"), "no comic reversal on a power tool");
});
test("T every entry is reachable: a context built from each binding's own rule makes it eligible, and removing a required signal does not", () => {
  for (const e of b2) {
    const rule = e.binding.rules[0]; assert.ok(rule, e.entry.id);
    const sig = (r: typeof rule) => Object.fromEntries([...r.allOf, ...(r.anyOf.length ? [r.anyOf[0]] : [])].map((k) => [k, Math.max(r.minStrength, 2)]));
    const kind = (rule.kinds?.[0] ?? e.binding.kinds[0]) as "physical" | "software" | "service";
    const ctx = { signals: sig(rule) as never, kind, objective: e.entry.suitableCampaignObjectives[0], audience: "adults choosing between two options", hasDestination: e.binding.needs.includes("destination"), hasOffer: e.binding.needs.includes("offer"), risk: [] };
    assert.ok(rankTechniques(ctx, B2).some((o) => o.r.entry.id === e.entry.id), `${e.entry.id} is not reachable from its own rule`);
    const first = rule.allOf[0] ?? rule.anyOf[0]; const weaker = { ...ctx, signals: { ...(ctx.signals as Record<string, number>), [first]: 0 } as never };
    assert.ok(!rankTechniques(weaker, B2).some((o) => o.r.entry.id === e.entry.id && e.binding.rules.length === 1), `${e.entry.id} is eligible without ${first}`);
  }
});
test("T the 38 products reach most of the library, and the unreached entries are named so the gap is visible", () => {
  const reached = new Set<string>();
  for (const p of [...BPRODUCTS, ...HELD_OUT]) for (const o of rankTechniques(ctxForB(p), B2)) reached.add(o.r.entry.id);
  const missing = b2.map((e) => e.entry.id).filter((id) => !reached.has(id)).sort();
  assert.deepEqual(missing, ["BC-CW-004", "BC-HP-004", "BC-HP-005"], "if this changes, update the report's coverage statement");
});
