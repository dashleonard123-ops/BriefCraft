/**
 * Product-kind classification and the no-signal fallback. Offline; no model, no network. The sealed evaluation set is neither read nor run here.
 *
 * HONESTY NOTE. DEV, HELD_OUT, FRESH, FRESH2 and FRESH3 were all used, in turn, to improve the classifier, so their scores below are regression
 * guards and not estimates. The estimates are the FIRST-RUN scores recorded in the docs (HELD_OUT 37/37 before any revision; FRESH 33/43; FRESH2 32/36;
 * FRESH3 28/29; FRESH4 26/30 on a classifier frozen before it was scored). FRESH4 is the only set that was never used to change anything, and its four
 * misses are pinned below so they stay visible.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DEV, HELD_OUT, FRESH, FRESH2, FRESH3, FRESH4 } from "./fixtures/classification/products.js";
import { score } from "./classification-eval.js";
import { classifyKind } from "../src/engine/v2/kind.js";
import { inferKind } from "../src/engine/techniques.js";
import { generalLessons, lowEvidence, selectTiered } from "../src/engine/research/examples.js";
import { dialogueBlock, DIALOGUE_PRINCIPLES, SIGNAL_FREE_PRINCIPLES } from "../src/engine/intelligence/dialogue.js";
import { TREATMENT } from "../src/engine/intelligence/select.js";
import { BPRODUCTS, HELD_OUT as B2_HELD } from "./fixtures/batch2/products.js";
import { runOne } from "./fixtures/batch2/compare.js";

const oldKind = (p: { name: string; category: string; facts: string[] }) => inferKind(`${p.name} ${p.category} ${p.facts.join(" ")}`);

test("K1 the classifier gets every clear product in the five sets used to build it (a regression guard, not an estimate)", () => {
  for (const [n, s] of Object.entries({ DEV, HELD_OUT, FRESH, FRESH2, FRESH3 })) { const r = score(s); assert.deepEqual(r.wrong, [], `${n}: ${r.wrong.join("; ")}`); }
});
test("K2 on the one set that changed nothing (FRESH4) it is right on 26 of 30, the four misses are pinned, and it beats the old rule by a wide margin", () => {
  const r = score(FRESH4); assert.equal(r.clear, "26/30"); assert.deepEqual(r.wrong.map((w) => w.split(" ")[0]).sort(), ["m08", "m09", "m17", "m30"]);
  const o = score(FRESH4, (p) => oldKind(p)); assert.equal(o.clear, "15/30");
});
test("K3 the old single-word rule was wrong in the ways the issue describes, and the new classifier is not", () => {
  const dog = DEV.find((p) => p.id === "d31")!; assert.equal(oldKind(dog), "physical", "the old rule called a dog-walking service a physical product"); assert.equal(classifyKind(dog.name, dog.facts.join(" "), dog.category).kind, "service");
  for (const id of ["d06", "d07", "d09", "d10", "d11", "d12", "d13", "d15", "d16", "d17"]) { const p = DEV.find((x) => x.id === id)!; assert.notEqual(oldKind(p), "physical", `${p.name}: the old rule was already right`); assert.equal(classifyKind(p.name, p.facts.join(" "), p.category).kind, "physical", p.name); }
});
test("K4 a digital product is classed as software, a service delivered live is a service, a recorded course is software", () => {
  const k = (p: { name: string; category: string; facts: string[] }) => classifyKind(p.name, p.facts.join(" "), p.category).kind;
  for (const p of [...DEV, ...HELD_OUT, ...FRESH].filter((x) => x.digital && !x.ambiguous)) assert.equal(k(p), "software", p.name);
  assert.equal(k(DEV.find((p) => p.id === "d36")!), "service"); assert.equal(k(DEV.find((p) => p.id === "d30")!), "software");
});
test("K5 one ambiguous word cannot decide: hardware with an app stays hardware, software with a trade word stays software", () => {
  const k = (name: string, facts: string[], category = "") => classifyKind(name, facts.join(" "), category);
  assert.equal(k("Glow smart bulb", ["Controlled by the Glow app", "E27 base"]).kind, "physical"); assert.equal(k("Ledger app for bookkeepers", ["Syncs with your bank", "Free plan"]).kind, "software");
  assert.equal(k("Studio lamp", ["Dimmable LED"]).kind, "physical"); assert.equal(k("Dog walking", ["30 minute walks", "Book online"]).kind, "service");
});
test("K6 thin evidence keeps the previous default (physical) and says the confidence is low; strong evidence is high or medium", () => {
  const t = classifyKind("Zorp", "", ""); assert.equal(t.kind, "physical"); assert.equal(t.confidence, "low"); assert.ok(t.reasons.length >= 1);
  assert.notEqual(classifyKind("Hartley hair salon", "Cut and colour appointments. Book online or by phone", "beauty services").confidence, "low");
});
test("K7 the v1 engine and its single-word rule are untouched; only the v2 engine uses the new classifier", () => {
  const v1 = readFileSync("src/engine/pipeline.ts", "utf8") + readFileSync("src/engine/techniques.ts", "utf8"); assert.ok(!v1.includes("v2/kind"));
  assert.equal(inferKind("Softbox studio lamp dimmable"), "service", "the legacy rule is preserved exactly, including its known flaw");
  assert.match(readFileSync("src/engine/v2/creative.ts", "utf8"), /classifyKind/); assert.match(readFileSync("src/engine/v2/signals.ts", "utf8"), /kindOf/);
});
test("K8 the lexicon is data, and the pipeline records the kind, the confidence and why", async () => {
  const lex = JSON.parse(readFileSync("src/engine/library/product-kind-lexicon.json", "utf8")); assert.ok(lex.strongNouns.length > 500 && lex.falseFriends.length > 200);
  const p = BPRODUCTS.find((x) => x.id === "p20")!; const r = await runOne(p, "E"); assert.equal(r.error, undefined);
  assert.equal(r.productKind?.kind, "service"); assert.ok(r.productKind!.reasons.length >= 1); assert.notEqual(r.productKind?.confidence, undefined);
});
test("K9 the kinds the fixtures declare agree with the classifier, except the two meal-kit subscriptions that are ambiguous", () => {
  const dis: string[] = [];
  for (const p of [...BPRODUCTS, ...B2_HELD]) if (classifyKind(p.name, p.facts.join(" "), p.category).kind !== p.kind) dis.push(p.id);
  assert.deepEqual(dis, ["p17"]);
});

// ---- no recognised signal -------------------------------------------------------------------------------------------
test("N1 with no recognised signal the honesty lesson alone is given, marked as a fallback, with no example and no product information", () => {
  assert.ok(lowEvidence({})); assert.ok(lowEvidence({ rich_facts: 3, price: 3, visual: 2 }), "only generic signals is still low evidence"); assert.ok(!lowEvidence({ sensory: 2 })); assert.ok(!lowEvidence({ thin: 4 }));
  const l = generalLessons({ signals: {}, entryIds: [] }); assert.equal(l.length, 1); assert.equal(l[0].principle, "evidence_stop"); assert.equal(l[0].fallback, true); assert.ok(!/\d/.test(l[0].text));
  const t = selectTiered({ signals: {}, entryIds: [], kind: "physical", factText: "Handmade Limited run" }, { tier3: true }); assert.deepEqual(t.examples, []); assert.equal(t.lessons.length, 1);
});
test("N2 the other four lessons are never given as a fallback, because they presuppose something to demonstrate", () => {
  for (const kind of ["physical", "software", "service"] as const) { const l = generalLessons({ signals: {}, entryIds: [], kind }); assert.equal(l[0].principle, "evidence_stop", kind); }
  assert.notEqual(generalLessons({ signals: { measured: 2, capacity: 2 }, entryIds: [], kind: "physical" })[0].fallback, true, "a real signal gives a real lesson, not the fallback");
});
test("N3 for a low-evidence product the writer sees only dialogue principles that need no product fact", () => {
  const safe = dialogueBlock({ lowEvidence: true }); const normal = dialogueBlock({});
  for (const i of SIGNAL_FREE_PRINCIPLES) assert.ok(safe.includes(DIALOGUE_PRINCIPLES[i]), String(i));
  assert.ok(!/physical detail|technical term|feature into a situation/.test(safe), "no principle that could push the writer to invent a detail"); assert.ok(/physical detail/.test(normal));
  assert.ok(safe.length < normal.length); assert.ok(!/opening is/.test(safe), "no entrance advice for a product we know nothing about");
});
test("N4 every one of the 38 development products receives guidance through the pipeline; examples are never forced on the ones with no evidence", async () => {
  let ex = 0, les = 0; const none: string[] = [];
  for (const p of [...BPRODUCTS, ...B2_HELD]) { const r = await runOne(p, { research: { experimental: true, batches: ["BC-BATCH-001", "BC-BATCH-002"] }, intelligence: TREATMENT }); // the baseline library (original twenty examples)
     assert.equal(r.error, undefined); if (r.examples.length) ex++; else if (r.lessons.length) les++; else none.push(p.id); if (p.id === "h08") { assert.deepEqual(r.examples, []); assert.deepEqual(r.lessons, ["evidence_stop"]); assert.equal(r.intelligence.low_evidence, true); assert.equal(r.intelligence.lesson_fallback, true); } assert.ok(r.calls <= 6); }
  assert.deepEqual(none, []); assert.equal(ex, 5); assert.equal(les, 33);
});
test("N5 tier 2 stays disabled and the treatment is unchanged", () => {
  assert.deepEqual(TREATMENT, { exampleTiers: { tier3: true }, payoff: true, translation: true, dialogue: true });
});
test("N6 the sealed evaluation set was neither read nor run by this work", () => {
  assert.ok(readFileSync("evals/fixtures/batch2/SEALED.sha256", "utf8").startsWith("ed85fd07c4b993ea175955b282cf21b716809471292d7d5422e4fbd9125cd830"), "the recorded seal is the one made when the set was written");
  assert.deepEqual(JSON.parse(readFileSync("evals/fixtures/batch2/sealed-runs.json", "utf8")), []);
  const name = "sealed" + "-products"; for (const f of ["evals/classification-eval.ts", "evals/fixtures/classification/products.ts", "src/engine/v2/kind.ts", "src/engine/library/product-kind-lexicon.json"]) assert.ok(!readFileSync(f, "utf8").includes(name), f);
});
