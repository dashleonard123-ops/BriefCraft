import test from "node:test";
import assert from "node:assert/strict";
import { ALL_TECHNIQUES, PRODUCTS } from "./fixtures/research/products.js";
import { ctxFor } from "./fixtures/research/signals.js";
import { registry } from "../src/engine/research/registry.js";
import { classifyRisk, rankTechniques, selectTechniques, techniqueBlock } from "../src/engine/research/retrieve.js";

const reg = registry();
const EXP = { experimental: true };
const eligible = (id: string) => rankTechniques(ctxFor(PRODUCTS.find((p) => p.id === id)!), EXP).map((o) => o.r.entry.id);

test("the fixture set covers at least 20 product categories and both kinds of case", () => {
  assert.ok(new Set(PRODUCTS.map((p) => p.category)).size >= 20, `${new Set(PRODUCTS.map((p) => p.category)).size} categories`);
  assert.ok(PRODUCTS.some((p) => p.kind === "software") && PRODUCTS.some((p) => p.kind === "service") && PRODUCTS.some((p) => p.kind === "physical"));
  assert.ok(PRODUCTS.reduce((a, p) => a + p.must.length, 0) >= 15, "positive cases");
  assert.ok(PRODUCTS.reduce((a, p) => a + p.mustNot.length, 0) >= 40, "negative cases");
});

for (const p of PRODUCTS) {
  test(`retrieval for ${p.id} (${p.category}): required techniques are eligible and unsupported ones are not`, () => {
    const el = eligible(p.id);
    for (const m of p.must) assert.ok(el.includes(m), `${p.id} should be eligible for ${m}; eligible: ${el.join(",")}`);
    for (const m of p.mustNot) assert.ok(!el.includes(m), `${p.id} must NOT be eligible for ${m}`);
  });
}

test("production mode offers nothing while every entry is pending, for every product", () => {
  for (const p of PRODUCTS) assert.deepEqual(selectTechniques(ctxFor(p)), [], p.id);
  for (const p of PRODUCTS) assert.deepEqual(selectTechniques(ctxFor(p), { statuses: ["approved"] }), [], p.id);
});

test("products flagged sensitive are classified, and never get a test, a stunt or a before-and-after technique", () => {
  for (const p of PRODUCTS.filter((x) => x.sensitive)) {
    const risk = classifyRisk(`${p.name} ${p.category} ${p.facts.join(" ")}`);
    assert.ok(risk.includes("health") || risk.includes("children") || risk.includes("beauty"), `${p.id} risk ${risk.join(",")}`);
    const el = eligible(p.id);
    for (const banned of ["BC-HP-001", "BC-HP-002"]) assert.ok(!el.includes(banned), `${p.id} ${banned}`);
  }
  for (const p of PRODUCTS.filter((x) => /cleaning/.test(x.category) && x.kind === "physical")) assert.ok(!eligible(p.id).includes("BC-HP-001"), "a performance test on a cleaning product implies a result");
});

test("no technique is offered too often, and thin or risky products are left without one rather than given a weak match", () => {
  const offered: Record<string, number> = {};
  const none: string[] = [];
  for (const p of PRODUCTS) {
    const sel = selectTechniques(ctxFor(p), EXP); const tech = sel.filter((o) => o.r.binding.role === "technique");
    if (!tech.length) none.push(p.id);
    for (const o of tech) offered[o.r.entry.id] = (offered[o.r.entry.id] ?? 0) + 1;
    assert.ok(tech.length <= 3 && sel.filter((o) => o.r.binding.role === "closing").length <= 1, p.id);
    const fams = tech.map((o) => o.r.binding.structureFamily); assert.equal(new Set(fams).size, fams.length, `${p.id} repeats a story shape`);
  }
  const worst = Math.max(...Object.values(offered));
  assert.ok(worst / PRODUCTS.length <= 0.4, `one technique is offered for ${Math.round((worst / PRODUCTS.length) * 100)}% of products`);
  assert.ok(none.length >= 3 && none.length / PRODUCTS.length <= 0.3, `${none.length} products had no technique: ${none.join(",")}`);
  for (const thin of ["candle", "cleaner", "sunscreen", "mealkit"]) assert.ok(none.includes(thin), `${thin} is thin or risky and should get no technique`);
});

test("every technique is reachable, rare ones are rare by design, and the selection varies across products", () => {
  for (const t of ALL_TECHNIQUES) assert.ok(PRODUCTS.some((p) => eligible(p.id).includes(t)), `${t} is eligible for no fixture product`);
  const rare = ALL_TECHNIQUES.filter((t) => PRODUCTS.filter((p) => eligible(p.id).includes(t)).length <= 2);
  assert.deepEqual(rare.sort(), ["BC-AF-002", "BC-HP-002"], "only the two evidence-heavy techniques are rare");
  const sets = new Set(PRODUCTS.map((p) => selectTechniques(ctxFor(p), EXP).map((o) => o.r.entry.id).join("+")));
  assert.ok(sets.size >= 15, `${sets.size} distinct offers across ${PRODUCTS.length} products`);
});

test("diversity: the offer adds shapes no existing angle covers, and an overlapping technique ranks lower when its angle is already offered", () => {
  const all = PRODUCTS.flatMap((p) => selectTechniques(ctxFor(p), EXP).filter((o) => o.r.binding.role === "technique"));
  const novel = all.filter((o) => !o.r.binding.overlapsFramework).length / all.length;
  assert.ok(novel >= 0.25, `${Math.round(novel * 100)}% of offered techniques add a new shape`);
  const p = PRODUCTS.find((x) => x.id === "lure")!; const c = ctxFor(p);
  const withAngle = rankTechniques({ ...c, frameworks: ["prediction_demo"] }, EXP).find((o) => o.r.entry.id === "BC-HP-001")!;
  const without = rankTechniques({ ...c, frameworks: [] }, EXP).find((o) => o.r.entry.id === "BC-HP-001")!;
  assert.ok(withAngle.score < without.score);
});

test("every binding is justified, gated and guarded; no technique is offered on an empty rule", () => {
  for (const r of reg.entries) {
    const b = r.binding;
    assert.ok(b.rationale.length > 40, `${r.entry.id} has no rationale`);
    assert.ok(b.guardrails.length >= 1, `${r.entry.id} has no BriefCraft guardrail`);
    const gated = b.role === "closing" || b.rules.length > 0 || b.anyOf.length > 0 || b.allOf.length > 0;
    assert.ok(gated, `${r.entry.id} can be offered for any product`);
    for (const rule of b.rules) for (const k of rule.kinds ?? []) assert.ok(b.kinds.includes(k), `${r.entry.id} rule kind ${k} is not in the binding's kinds`);
  }
  assert.equal(reg.byId.get("BC-CV-002")!.binding.role, "closing");
});

test("cross-industry guardrails reach the model: cleaning and beauty examples cannot turn into a result claim", () => {
  const vs1 = reg.byId.get("BC-VS-001")!;
  assert.ok(vs1.entry.crossIndustryExamples.some((x) => /clean/i.test(x.industry)), "the research's own example is about cleaning");
  const text = techniqueBlock([{ r: vs1, score: 5, reasons: [] }]);
  assert.match(text, /BriefCraft rules:.*never a cleaned or changed surface as proof/);
  assert.match(techniqueBlock([{ r: reg.byId.get("BC-HP-002")!, score: 5, reasons: [] }]), /never claim a time saved/i);
  assert.match(techniqueBlock([{ r: reg.byId.get("BC-CP-001")!, score: 5, reasons: [] }]), /never claim a fit/i);
});

test("the closing technique rides alongside the techniques and never takes a slot", () => {
  const p = PRODUCTS.find((x) => x.id === "dogcollar")!;
  const sel = selectTechniques(ctxFor(p), { experimental: true, max: 2 });
  assert.equal(sel.filter((o) => o.r.binding.role === "technique").length <= 2, true);
  assert.equal(sel.filter((o) => o.r.entry.id === "BC-CV-002").length, 1);
});
