/**
 * Batch 002 intelligence: worked examples, natural dialogue, hook-to-payoff, feature-to-benefit, knowledge selection, and the pipeline.
 * Offline. Mocked replies only. These tests show the CODE does what it says. They cannot show that a model writes better with it.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registry } from "../src/engine/research/registry.js";
import { compactExample, exampleContamination, examplesBlock, selectExamples, EXAMPLE_MIN_SCORE } from "../src/engine/research/examples.js";
import { dialogueBlock, dialogueFindings, DIALOGUE_PRINCIPLES, ENTRANCES } from "../src/engine/intelligence/dialogue.js";
import { classifyHookPayoff, promiseFindings, PromiseRecord } from "../src/engine/intelligence/payoff.js";
import { Chain, chainFindings, spokenHypothesisFindings } from "../src/engine/intelligence/translate.js";
import { ALL_ON, estimateTokens, intelligenceFromEnv, selectKnowledge } from "../src/engine/intelligence/select.js";
import { generateBriefV2 } from "../src/engine/v2/pipeline.js";
import { replayProvider } from "../src/engine/v2/replay.js";
import { CASES } from "./v2-harness.js";
import { BPRODUCTS } from "./fixtures/batch2/products.js";
import { ctxForB } from "./fixtures/batch2/signals.js";
import { CONFIGS, forbiddenText, runOne } from "./fixtures/batch2/compare.js";

const reg = registry();
const W = (id: string) => reg.worked.get(id)!;

// ---- worked teaching examples -------------------------------------------------------------------------------------
test("E1 every worked example has a link naming the challenge it teaches, real entries, and its own words", () => {
  for (const { example, link } of reg.worked.values()) {
    assert.ok(link, example.id); assert.match(link!.pattern, /^[a-z_]+$/); assert.ok(link!.ownWords.length >= 1, example.id);
    assert.ok(link!.entryIds.every((e) => reg.byId.has(e)), example.id); assert.ok(link!.signals.length >= 1, example.id);
  }
  assert.equal(new Set([...reg.worked.values()].filter((w) => w.batchId === "BC-BATCH-002").map((w) => w.link!.pattern)).size, 20, "twenty distinct challenge patterns in Batch 002");
  assert.equal(new Set([...reg.worked.values()].map((w) => w.link!.pattern)).size, 70, "seventy distinct patterns across both batches");
});
test("E2 selection is by shared technique and specific signals, never by industry: the same product text in another industry picks the same example", () => {
  const q = { signals: { measured: 2, capacity: 2 }, entryIds: ["BC-CW-008"] };
  const a = selectExamples(q, { batches: ["BC-BATCH-002"] }); assert.ok(a.chosen.some((c) => c.example.id === "BC-TE-001" || c.example.id === "BC-TE-002"));
  const industries = [...reg.worked.values()].map((w) => w.example.product.toLowerCase());
  // an industry word in the query changes nothing, because industry is not an input
  assert.deepEqual(selectExamples({ ...q, vocab: new Set(["drill", "fishing", "laundry"]) }, { batches: ["BC-BATCH-002"] }).chosen.map((c) => c.example.id), a.chosen.map((c) => c.example.id));
  assert.ok(industries.length === 70);
});
test("E3 zero is a normal outcome: no shared technique means no example, and signals alone are not enough", () => {
  assert.deepEqual(selectExamples({ signals: { measured: 3, capacity: 3, reset_work: 3 }, entryIds: [] }).chosen, []);
  assert.deepEqual(selectExamples({ signals: {}, entryIds: ["BC-CW-008"] }).chosen, []);
  const g = selectExamples({ signals: { visual: 4, observable_result: 4, steps: 4, rich_facts: 4, price: 4 }, entryIds: ["BC-CW-008", "BC-VS-003", "BC-AF-003"] });
  assert.deepEqual(g.chosen, [], "generic signals do not count");
});
test("E4 at most two are chosen, from different patterns, and below the floor nothing is", () => {
  const sel = selectExamples({ signals: { measured: 3, capacity: 3, reset_work: 3, finite_count: 3, small_visible: 3, delay_record: 3 }, entryIds: ["BC-CW-008", "BC-VS-003", "BC-AF-003", "BC-HP-003", "BC-HP-005", "BC-CP-003"] });
  assert.ok(sel.chosen.length >= 1 && sel.chosen.length <= 2); assert.equal(new Set(sel.chosen.map((c) => c.link.pattern)).size, sel.chosen.length);
  assert.ok(sel.chosen.every((c) => c.score >= EXAMPLE_MIN_SCORE));
  assert.equal(selectExamples({ signals: { measured: 3 }, entryIds: ["BC-CW-008"] }, { max: 1 }).chosen.length <= 1, true);
  assert.ok(sel.considered.every((c) => c.declined || sel.chosen.some((x) => x.example.id === c.id)), "every candidate is chosen or has a stated reason");
});
test("E5 the compact form carries problem, weak, stronger, why, transfer and never-copy, and stays small", () => {
  for (const { example, link } of reg.worked.values()) {
    const t = compactExample(example, link!);
    for (const part of ["Problem:", "Weak:", "Stronger:", "Why it works:", "Transfers as:", "Never copy:"]) assert.ok(t.includes(part), `${example.id} ${part}`);
    assert.ok(estimateTokens(t) < 330, `${example.id} is ${estimateTokens(t)} tokens`);
    assert.ok(!/BC-TE|requiredEvidence|featureToBenefit/.test(t));
  }
});
test("E6 contamination: a copied phrase or the example's own product words are flagged; ordinary language and the product's own words are not", () => {
  const { example, link } = W("BC-TE-005") as any; const shown = [{ example, link }];
  const phrase = example.improvedScript.split(/\s+/).slice(2, 8).join(" ");
  assert.ok(exampleContamination(`Right. ${phrase} and done.`, shown).some((c) => c.kind === "phrase"), "a six-word run from the example");
  assert.ok(exampleContamination("It holds a lure and a tray.", shown).some((c) => c.kind === "own_word"));
  assert.equal(exampleContamination("It holds a lure and a tray.", shown, new Set(["lure", "tray"])).length, 0, "words the product's own facts contain are fine");
  assert.deepEqual(exampleContamination("Let's have a look here and then check this one first.", shown), [], "ordinary language is not borrowing");
  assert.deepEqual(exampleContamination("The strap clips on at the front and the clasp is stiff.", shown), []);
});
test("E7 no worked example text, link word or research source brand reaches any prompt unless that example was selected", async () => {
  const p = BPRODUCTS.find((x) => x.id === "p22")!; const r = await runOne(p, "D");
  const all = Object.values(r.prompts).join("\n");
  for (const [id, w] of reg.worked) if (!r.examples.includes(id)) assert.ok(!all.includes(w.example.improvedScript.slice(0, 50)), `${id} was not selected but its text is in a prompt`);
  assert.deepEqual(r.leaks, []);
});

// ---- natural dialogue ---------------------------------------------------------------------------------------------
const guide = readFileSync("docs/research/batch-002/46078ad8-BriefCraft-002-Dialogue-Guide.md", "utf8");
const lines = (kind: string) => [...guide.matchAll(new RegExp(`^\\| ${kind} \\| (.+) \\|$`, "gm"))].map((m) => m[1]);
test("D1 the guide's ten robotic lines are flagged, its ten situated lines are not (regression fixtures, not an accuracy estimate)", () => {
  assert.equal(lines("Robotic").length, 10); assert.equal(lines("Situated").length, 10);
  for (const l of lines("Robotic")) assert.ok(dialogueFindings([{ id: "B1", says: l }]).some((f) => f.code === "robotic_explanation"), l);
  for (const l of lines("Situated")) assert.deepEqual(dialogueFindings([{ id: "B1", says: l }]), [], l);
});
test("D2 the guide's generic lines are NOT caught by code; that limit is recorded, not hidden", () => {
  for (const l of lines("Generic")) assert.deepEqual(dialogueFindings([{ id: "B1", says: l }]), [], l);
});
test("D3 each undesirable pattern is found, and its context exception holds", () => {
  const f = (says: string, ctx = {}, purpose?: string) => dialogueFindings([{ id: "B2", says, purpose }], ctx).map((x) => x.code);
  assert.ok(f("It's 70mm long. It weighs 7g. It holds 3 litres. It's rated to 220 degrees.").includes("consecutive_specs"));
  assert.deepEqual(f("It's 70mm long. It weighs 7g. It holds 3 litres.", {}, "measure"), [], "a measuring beat is allowed a run of figures");
  assert.ok(f("The listing says 3 litres, and the listing says it folds flat.").includes("repeated_listing_reference"), "two references, even in one beat");
  assert.ok(!f("The listing says 3 litres.").includes("repeated_listing_reference"), "one attributed reference is honest, not repeated");
  assert.ok(dialogueFindings([{ id: "B1", says: "The listing says it folds." }, { id: "B2", says: "According to the listing it holds 3 litres." }]).some((x) => x.code === "repeated_listing_reference"));
  assert.ok(f("That's 4 x 6 so it holds 24.").includes("unnecessary_calculation"));
  assert.deepEqual(f("That's 4 x 6 so it holds 24.", { factText: "4 x 6" }), [], "a sum the supplied facts already state");
  assert.ok(f("Perfect for busy professionals everywhere.").includes("generic_audience"));
  assert.ok(f("Cut to a close-up of the hinge.").includes("filming_instruction_in_dialogue"));
  assert.ok(f("This is absolutely amazing, I'm obsessed.").includes("artificial_enthusiasm"));
  assert.ok(f("I've been using this for months and my kids love it.").includes("unsupported_personal_testimony"));
  assert.deepEqual(f("I've been using this for months.", { testimonySupplied: true }), [], "the customer supplied first-person notes");
  assert.deepEqual(f("Honestly, I'm not sure the lid is tight yet. Let's check."), [], "genuine uncertainty is never flagged");
  assert.deepEqual(f("Have a look at the middle."), [], "naming what to watch instead of a spec is never flagged");
});
test("D4 the writer's dialogue block is compact, has no illustrative CTA lines, and no hard word ban", () => {
  const t = dialogueBlock({ entrance: "demonstration_first" });
  assert.ok(estimateTokens(t) < 330, `${estimateTokens(t)} tokens`); assert.ok(/demonstration-first/.test(t));
  assert.ok(!/Open a sample draft|Check the size on the old frame|Turn the loaf over/.test(t));
  assert.ok(!/never use the word|banned|forbidden/i.test(t)); assert.equal(ENTRANCES.length, 9); assert.ok(DIALOGUE_PRINCIPLES.length >= 8);
  for (const l of [...lines("Robotic"), ...lines("Generic"), ...lines("Situated")]) assert.ok(!t.includes(l), "the guide's example lines are test fixtures, not prompt text");
});

// ---- hook to payoff -----------------------------------------------------------------------------------------------
test("H1 the five researcher scenarios classify as the researcher classified them (regression fixtures; the heuristic was written to separate these)", () => {
  for (const s of reg.hookPayoff.scenarios.values()) assert.equal(classifyHookPayoff(s.hook, s.proposedPayoff), s.classification, s.id);
  assert.equal(reg.hookPayoff.rules.size, 8);
});
test("H2 classification generalises to cases the researcher did not write (mine, labelled as mine)", () => {
  assert.equal(classifyHookPayoff("Will this lid seal on the jar?", "It's made for people who love jars."), "weak");
  assert.equal(classifyHookPayoff("Does the export keep the comments?", "The deadline is Thursday."), "unrelated");
  assert.equal(classifyHookPayoff("Does the case fit the charger?", "Here, the charger sits in the case and the lid closes."), "satisfying");
  assert.equal(classifyHookPayoff("Will the bag hold five bottles?", "Let's load them one at a time and see."), "unknown");
});
const rows = (o: Record<string, string>) => Object.entries(o).map(([id, says]) => ({ id, says }));
const P = (o: object = {}): PromiseRecord => PromiseRecord.parse({ opening_promise: "Can the tray hold all twelve", viewer_question: "Will twelve dividers fit", why_continue: "the count is visible", answer_evidence: "the tray with twelve in it", intended_payoff: "the tray closes with twelve", payoff_beat: "B3", if_it_fails: "say which one did not fit", ...o });
test("H3 deterministic payoff checks: a complete, placed, filmed payoff passes", () => {
  const out = promiseFindings(P(), { hook: "Can this tray hold all twelve dividers?", rows: rows({ B1: "Can this tray hold all twelve dividers?", B2: "I'll load them one at a time.", B3: "Twelve in, and the lid closes flat.", B4: "Check your own tray's depth first." }), shots: [{ covers: ["B3"], action: "Close the lid over the twelve dividers" }], ctaId: "B4" });
  assert.deepEqual(out.filter((f) => f.certainty === "deterministic"), []);
});
test("H4 each failure is found by the rule that names it", () => {
  const base = { hook: "Can this tray hold all twelve dividers?", rows: rows({ B1: "Can this tray hold all twelve dividers?", B2: "Here is the tray.", B3: "Twelve in, and the lid closes flat.", B4: "Check the depth first." }), shots: [{ covers: ["B3"], action: "Close the lid over twelve dividers" }], ctaId: "B4" };
  const codes = (p: PromiseRecord | undefined, over: object = {}) => promiseFindings(p, { ...base, ...over }).map((f) => f.code);
  assert.ok(codes(undefined).includes("payoff_promise_missing"));
  assert.ok(codes(P({ why_continue: "" })).includes("payoff_promise_incomplete"));
  assert.ok(codes(P({ payoff_beat: "B9" })).includes("payoff_beat_missing"));
  assert.ok(codes(P(), { shots: [] }).includes("payoff_without_shot"));
  assert.ok(codes(P(), { rows: rows({ B1: "Can this tray hold all twelve dividers?", B2: "Here is the tray.", B3: "It closes flat.", B4: "Check the depth first." }), shots: [{ covers: ["B3"], action: "Close the lid over the dividers" }] }).includes("payoff_scope_mismatch"), "the hook said twelve and the payoff never does");
  assert.ok(codes(P({ payoff_beat: "B4" })).includes("payoff_is_the_cta"));
  assert.ok(codes(P({ result_unknown: true, if_it_fails: "" })).includes("unknown_result_no_branch"));
  assert.ok(codes(P({ result_unknown: true }), { rows: rows({ B1: "Can this tray hold all twelve dividers?", B2: "It fits perfectly, they all stay put.", B3: "Twelve in, and the lid closes flat.", B4: "Check the depth first." }) }).includes("positive_verdict_before_observation"));
  assert.ok(codes(P(), { rows: rows({ B1: "Can this tray hold all twelve dividers?", B2: "Here is the tray.", B3: "Can this tray hold all twelve dividers?", B4: "Check the depth first." }) }).includes("payoff_repeats_hook"), "repeating the hook's words is not an answer");
});
test("H5 separation: the heuristic checks are labelled heuristic and the structural ones deterministic", () => {
  const out = promiseFindings(P({ payoff_beat: "B2" }), { hook: "Will it still be cold after six hours?", rows: rows({ B1: "Will it still be cold after six hours?", B2: "Still cold, look.", B3: "Check the lid seal." }), shots: [], ctaId: "B3" });
  const by = Object.fromEntries(out.map((f) => [f.code, f.certainty]));
  assert.equal(by.payoff_without_shot, "deterministic"); assert.equal(by.payoff_continuity_unlabelled === undefined || by.payoff_continuity_unlabelled === "heuristic", true);
});

// ---- feature to benefit -------------------------------------------------------------------------------------------
const chain = (o: object = {}) => Chain.parse({ feature: "Weighs 1.2kg", fact_ids: ["c1"], functional_consequence: "The drill weighs 1.2kg", customer_situation: "Holding it overhead to drive a screw", potential_benefit: "It may feel lighter to hold", emotional_relevance: "Might reduce dread of a long job", demonstration: "Hold it overhead beside a 2kg reference weight and read the scale", status: "verified", ...o });
const ctx = { factIds: new Set(["c1", "c2"]), factText: "weighs 1.2kg. 18v battery. includes 24 bits" };
test("F1 a supported feature, a hedged benefit and a demonstration plan pass", () => { assert.deepEqual(chainFindings(chain(), ctx), []); });
test("F2 the researcher's own traps are caught: lightweight is not 'prevents fatigue', concentrated is not 'cleans better', a feature is not 'saves time'", () => {
  assert.ok(chainFindings(chain({ functional_consequence: "It is lightweight so it prevents fatigue" }), ctx).some((f) => f.code === "chain_consequence_unsupported"));
  assert.ok(chainFindings(chain({ feature: "Concentrated formula", functional_consequence: "Concentrated means it cleans better" }), ctx).some((f) => f.code === "chain_consequence_unsupported"));
  assert.ok(chainFindings(chain({ feature: "Bulk export", functional_consequence: "The export saves time" }), ctx).some((f) => f.code === "chain_consequence_unsupported"));
});
test("F3 a hypothesis is allowed when the film will test it, and rejected when it will not", () => {
  const h = { status: "hypothesis", functional_consequence: "It may reduce fatigue" };
  assert.ok(chainFindings(chain({ ...h, test_plan: "" }), ctx).some((f) => f.code === "chain_hypothesis_untested"));
  assert.deepEqual(chainFindings(chain({ ...h, test_plan: "Creator drives ten screws overhead and reports how the arm feels" }), ctx), []);
});
test("F4 an unsupported feature, an asserted benefit, a missing or result-stating demonstration are each found", () => {
  const c = (o: object) => chainFindings(chain(o), ctx).map((f) => f.code);
  assert.ok(c({ fact_ids: ["c99"] }).includes("chain_feature_unverified")); assert.ok(c({ fact_ids: [] }).includes("chain_feature_unverified"));
  assert.ok(c({ potential_benefit: "You will feel less tired and finish faster" }).includes("chain_benefit_asserted"));
  assert.ok(c({ demonstration: "Feel the difference" }).includes("chain_no_demonstration"));
  assert.ok(c({ demonstration: "Show that it works better and saves time" }).includes("chain_demonstration_asserts_result"));
});
test("F5 a hypothesis must not be spoken as fact, but may be asked as a question", () => {
  const h = chain({ status: "hypothesis", functional_consequence: "It may reduce fatigue", test_plan: "Drive ten screws overhead and report" });
  assert.equal(spokenHypothesisFindings(h, [{ id: "B2", says: "It reduces fatigue." }], ctx.factText).length, 1);
  assert.deepEqual(spokenHypothesisFindings(h, [{ id: "B2", says: "Does it reduce fatigue? Let's find out." }], ctx.factText), []);
  assert.deepEqual(spokenHypothesisFindings(chain(), [{ id: "B2", says: "It weighs 1.2kg." }], ctx.factText), []);
});

// ---- knowledge selection ------------------------------------------------------------------------------------------
test("K1 selection records what was considered, selected and declined, with reasons, examples, principles and evidence", () => {
  const p = BPRODUCTS.find((x) => x.id === "p22")!; const k = selectKnowledge(ctxForB(p), { experimental: true }, ALL_ON);
  assert.ok(k.meta.considered === reg.entries.length + reg.worked.size);
  assert.ok(k.meta.selected.length >= 1 && k.meta.declined.length >= 20 && k.meta.declined.every((d) => d.reason.length > 5));
  assert.equal(new Set([...k.meta.selected, ...k.meta.declined].map((r) => r.id + r.kind)).size, k.meta.selected.length + k.meta.declined.length, "no entry recorded twice");
  assert.ok(k.meta.principles_applied.length >= 1 && k.meta.observable_evidence.length >= 1);
  assert.equal(k.meta.tokens.total, k.meta.tokens.techniques + k.meta.tokens.examples + k.meta.tokens.dialogue);
});
test("K2 the context budget is honoured: examples go first, then dialogue principles, never a technique", () => {
  const p = BPRODUCTS.find((x) => x.id === "p22")!; const full = selectKnowledge(ctxForB(p), { experimental: true }, ALL_ON);
  const tight = selectKnowledge(ctxForB(p), { experimental: true }, { ...ALL_ON, contextBudgetTokens: full.meta.tokens.techniques + 90 });
  assert.ok(tight.meta.tokens.total <= full.meta.tokens.total); assert.equal(tight.examples.chosen.length, 0, "examples are dropped first");
  assert.ok(tight.offers.length === full.offers.length, "techniques are never dropped for budget"); assert.ok(tight.meta.tokens.trimmed.length >= 1);
  const e = selectKnowledge(ctxForB(p), { experimental: true }, { examples: false, dialogue: false }); assert.equal(e.blocks.examples, ""); assert.equal(e.blocks.dialogue, "");
});
test("K3 a selected technique stands in for the lesson card that carries the same idea", () => {
  const p = BPRODUCTS.find((x) => x.id === "p29")!;
  const k = selectKnowledge(ctxForB(p), { experimental: true }, ALL_ON, { lessonIds: ["same-detail", "prediction", "limit"] });
  for (const id of k.dropLessons) assert.ok(["choice", "prediction", "same-detail", "label-read"].includes(id));
  assert.ok(!k.dropLessons.includes("limit"), "a lesson no technique overlaps is kept");
});
test("K4 the environment switch is explicit and experimental only", () => {
  const was = process.env.BRIEFCRAFT_INTELLIGENCE;
  try { delete process.env.BRIEFCRAFT_INTELLIGENCE; assert.equal(intelligenceFromEnv(), undefined); process.env.BRIEFCRAFT_INTELLIGENCE = "on"; assert.equal(intelligenceFromEnv(), undefined); process.env.BRIEFCRAFT_INTELLIGENCE = "experimental"; assert.deepEqual(intelligenceFromEnv(), ALL_ON); }
  finally { if (was === undefined) delete process.env.BRIEFCRAFT_INTELLIGENCE; else process.env.BRIEFCRAFT_INTELLIGENCE = was; }
});

// ---- the pipeline -------------------------------------------------------------------------------------------------
const laundry = CASES.find((c) => c.id === "laundry")!;
async function run(opts: object, mutate?: (fx: any) => void) {
  const fx: any = laundry.script(); mutate?.(fx);
  const rp = replayProvider(fx, { missing: "unavailable" });
  const b: any = await generateBriefV2({ ...laundry.input, market: "AU" } as never, rp.provider, () => {}, { fetchPage: async () => laundry.page, ...opts } as never);
  return { b, rp };
}
test("X1 default engine unchanged: with every option off the prompts and the meta are byte-identical to before", async () => {
  const a = await run({}); const b = await run({ intelligence: false });
  assert.deepEqual(a.rp.seen.map((s) => s.prompt), b.rp.seen.map((s) => s.prompt));
  assert.equal(a.b.meta.v2.research, undefined); assert.equal(a.b.meta.v2.calls.length, 4);
});
test("X2 intelligence without research does nothing: it rides on the experimental research option", async () => {
  const a = await run({}); const b = await run({ intelligence: true });
  assert.deepEqual(a.rp.seen.map((s) => s.prompt), b.rp.seen.map((s) => s.prompt));
});
test("X3 on: four calls, selection meta recorded, the strategy prompt asks for a promise and a chain, the writer sees dialogue principles", async () => {
  const { b, rp } = await run({ research: { experimental: true }, intelligence: true });
  assert.equal(b.meta.v2.calls.length, 4);
  const m = b.meta.v2.research.intelligence; assert.equal(m.mode, "experimental"); assert.ok(m.selected.length >= 0 && Array.isArray(m.declined));
  const d = rp.seen.find((s) => s.stage === "direct")!.prompt, w = rp.seen.find((s) => s.stage === "write")!.prompt;
  assert.match(d, /"promise"/); assert.match(d, /"f2b"/); assert.match(w, /SPOKEN-LINE PRINCIPLES/);
  assert.ok(m.tokens.total <= m.tokens.budget + 400);
});
test("X4 sub-options are independent", async () => {
  const { rp } = await run({ research: { experimental: true }, intelligence: { payoff: true } });
  const d = rp.seen.find((s) => s.stage === "direct")!.prompt, w = rp.seen.find((s) => s.stage === "write")!.prompt;
  assert.match(d, /"promise"/); assert.doesNotMatch(d, /"f2b"/); assert.doesNotMatch(w, /SPOKEN-LINE PRINCIPLES/);
});
test("X5 the experimental checks add review findings only: blockers and call count match the same run without them", async () => {
  const off = await run({ research: { experimental: true } }); const on = await run({ research: { experimental: true }, intelligence: true });
  assert.equal(on.b.meta.v2.calls.length, off.b.meta.v2.calls.length);
  assert.equal(on.b.meta.creator_ready, off.b.meta.creator_ready, "a missing promise record is a note about the reply, so readiness is unchanged");
  assert.ok((on.b.meta.v2.flags as any[]).some((f) => f.code === "payoff_promise_missing" && f.severity === "note"), "the omission is still recorded");
  assert.deepEqual(on.b.meta.blockers, off.b.meta.blockers);
  assert.equal(on.b.meta.status, off.b.meta.status);
  const codes = (b: any) => (b.meta.v2.flags ?? []).filter((f: any) => f.severity === "block").map((f: any) => f.code).sort();
  const added = codes(on.b).filter((c: string) => !codes(off.b).includes(c));
  assert.ok(added.every((c: string) => c === "unsupported_personal_testimony"), `only a supplied-nowhere personal testimony may block; added: ${added.join(",")}`);
});
test("X6 the six-call cap and the four-call standard hold across all four configurations on all products", async () => {
  for (const id of ["p02", "p10", "p21", "p29"]) for (const c of Object.keys(CONFIGS) as (keyof typeof CONFIGS)[]) {
    const r = await runOne(BPRODUCTS.find((p) => p.id === id)!, c); assert.ok(r.calls >= 4 && r.calls <= 6, `${id}/${c}: ${r.calls}`); assert.equal(r.error, undefined);
  }
});
test("X7 leakage: no source brand, exemplar line or benchmark line reaches any prompt in any configuration", async () => {
  const bad = forbiddenText(); assert.ok(bad.brands.length >= 10 && bad.lines.length >= 20);
  for (const id of ["p03", "p11", "p22", "p26"]) for (const c of ["B", "C", "D"] as const) assert.deepEqual((await runOne(BPRODUCTS.find((p) => p.id === id)!, c)).leaks, [], `${id}/${c}`);
});
test("X8 a concept that records a promise is checked: a payoff placed in a beat that does not exist is a review finding in the brief", async () => {
  const { b } = await run({ research: { experimental: true }, intelligence: { payoff: true } }, (fx) => { fx.direct.concepts[0].promise = { opening_promise: "Can one cap size the dose", viewer_question: "How much is enough", why_continue: "the line is visible", answer_evidence: "the cap filled to the line", intended_payoff: "the cap line is shown", payoff_beat: "B9", if_it_fails: "say the line was unclear", result_unknown: false }; });
  const f = (b.meta.v2.flags as any[]).find((x) => x.code === "payoff_beat_missing");
  assert.ok(f && f.severity === "review" && f.kind === "creative");
  assert.ok(!(b.meta.v2.flags as any[]).some((x) => x.code === "payoff_promise_missing"));
});

// ---- three-tier example retrieval (experimental; see docs/research/batch-002/EXAMPLE_COVERAGE_INVESTIGATION.md) ----------
import { PRINCIPLES, generalLessons, principleOf, selectTiered, tieredBlock, TIER1_FLOOR, TIER2_FLOOR } from "../src/engine/research/examples.js";
import { BPRODUCTS as BP2, HELD_OUT as HO2 } from "./fixtures/batch2/products.js";
import { LABELS } from "./fixtures/batch2/example-labels.js";
const ALLP = [...BP2, ...HO2];
const qFor = async (p: (typeof ALLP)[number]) => { const r = await runOne(p, "D"); return { signals: r.signals ?? {}, entryIds: r.offered, kind: p.kind, factText: `${p.facts.join(" ")} ${p.category}` }; };

test("TR1 every worked example teaches one of five universal techniques, and each lesson is the researcher's own sentence", () => {
  const counts: Record<string, number> = {};
  for (const w of reg.worked.values()) { const id = principleOf(w.example, w.link); assert.ok(id, w.example.id); if (w.batchId === "BC-BATCH-002") counts[id!] = (counts[id!] ?? 0) + 1; }
  assert.equal(Object.values(counts).reduce((a, b) => a + b, 0), 20); assert.equal(Object.keys(counts).length, 5);
  for (const [id, p] of Object.entries(PRINCIPLES)) assert.ok([...reg.worked.values()].some((w) => w.batchId === "BC-BATCH-002" && w.example.appliedStorytellingTechnique === p.technique), id);
  for (const w of reg.worked.values()) if (w.batchId === "BC-BATCH-003") assert.equal(w.link!.techniqueSource, "researcher_declared", w.example.id);
});
test("TR2 a general lesson carries no product, example text, example word, number or id", () => {
  const own = [...reg.worked.values()].flatMap((w) => w.link!.ownWords);
  for (const [id, p] of Object.entries(PRINCIPLES)) {
    for (const w of own) assert.ok(!new RegExp(`\\b${w}\\b`, "i").test(p.lesson), `${id} contains ${w}`);
    assert.ok(!/\d|BC-/.test(p.lesson), id);
    for (const x of reg.worked.values()) assert.ok(!p.lesson.includes(x.example.improvedScript.slice(0, 30)) && !p.lesson.includes(x.example.weakScript.slice(0, 30)), id);
  }
  const block = tieredBlock({ examples: [], lessons: generalLessons({ signals: { observable_result: 3, visual: 3 }, entryIds: [] }), considered: [] });
  assert.match(block, /GENERAL LESSON/); assert.ok(!/Weak:|Stronger:|Problem:/.test(block));
});
test("TR3 tier 3 applies only when no example was chosen, gives at most one lesson, and, with no signal at all, gives only the honesty lesson", () => {
  const none = generalLessons({ signals: {}, entryIds: [] }); assert.equal(none.length, 1, "with no recognised signal the honesty lesson, and only that one, is given"); assert.equal(none[0].principle, "evidence_stop"); assert.equal(none[0].fallback, true);
  const t = selectTiered({ signals: { observable_result: 3, visual: 3, thin: 0 }, entryIds: [], kind: "physical" }, { tier3: true }); assert.ok(t.lessons.length <= 1 && t.examples.length === 0);
  assert.deepEqual(selectTiered({ signals: { observable_result: 3, visual: 3 }, entryIds: [], kind: "physical" }, { tier3: false }).lessons, [], "off by default");
});
test("TR4 tier 1 (refined) never forces an example on a product the library has nothing to teach, and picked no example labelled wrong", async () => {
  const nothing = ALLP.filter((p) => !LABELS[p.id].fits.length && !LABELS[p.id].weak.length);
  assert.ok(nothing.length >= 8);
  let picks = 0;
  for (const p of ALLP) {
    const sel = selectTiered(await qFor(p), { batches: ["BC-BATCH-002"] }); const L = LABELS[p.id]; // the baseline library: the original twenty
    if (nothing.includes(p)) assert.deepEqual(sel.examples, [], `${p.id} has nothing to be taught`);
    for (const e of sel.examples) { picks++; assert.ok(L.fits.includes(e.example.id) || L.weak.includes(e.example.id), `${p.id} was given ${e.example.id}, which is not labelled a fit`); assert.ok(e.score >= TIER1_FLOOR && e.tier === 1); }
    assert.ok(sel.examples.length <= 2); assert.equal(new Set(sel.examples.map((e) => e.link.pattern)).size, sel.examples.length);
  }
  assert.ok(picks >= 4, "the refined selector still covers the products it was able to cover before");
});
test("TR5 tier 2 is off unless asked for, is labelled tier 2, and sits between its floor and the tier 1 floor", async () => {
  let tier2 = 0;
  for (const p of ALLP) {
    const q = await qFor(p); assert.ok(selectTiered(q).examples.every((e) => e.tier === 1));
    for (const e of selectTiered(q, { tier2: true }).examples) if (e.tier === 2) { tier2++; assert.ok(e.score >= TIER2_FLOOR && e.score < TIER1_FLOOR); }
  }
  assert.ok(tier2 >= 1, "the band exists, so the report can say how often it is wrong");
});
test("TR6 pipeline: tiered retrieval keeps four calls, at most two examples and one lesson, and leaks nothing", async () => {
  let lessons = 0, examples = 0, lessonsShown = 0;
  for (const id of ["p03", "p06", "p18", "p25", "p27", "h08"]) {
    const r = await runOne(BP2.concat(HO2).find((p) => p.id === id)!, "E");
    assert.equal(r.error, undefined); assert.ok(r.calls <= 6, `${id}: ${r.calls} calls`); assert.ok(r.examples.length <= 2 && r.lessons.length <= 1, id); assert.deepEqual(r.leaks, [], id);
    if (r.examples.length) assert.ok(!r.lessons.length, "a lesson only when no example was chosen");
    lessons += r.lessons.length; examples += r.examples.length;
    if (r.lessons.length && r.prompts.write) { assert.match(r.prompts.write, /GENERAL LESSON/); lessonsShown++; }
  }
  assert.ok(lessons >= 1 && examples >= 1 && lessonsShown >= 1, "a lesson reaches the writer when the writer runs");
});
test("TR7 the legacy example option is untouched by the tier code", async () => {
  const p = BP2.find((x) => x.id === "p22")!; const d = await runOne(p, "D"); const e = await runOne(p, "E");
  assert.deepEqual(d.examples, ["BC-TE-001", "BC-TE-002"], "configuration D still behaves as it did when it was measured");
  assert.ok(e.examples.length === 0);
});
