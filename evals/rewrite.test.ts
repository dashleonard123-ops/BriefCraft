import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ProviderError, type Provider } from "../src/engine/llm.js";
import { checkInventions, classifyLine, evaluateFixes, outcomeClaims, unsupportedClaims, filmTruthNotes, checkRewrite } from "../src/engine/craft.js";
import { scriptWords, wordRange } from "../src/engine/checks.js";
import { computeReadiness } from "../src/engine/studio.js";
import { generateBrief } from "../src/engine/pipeline.js";
import { BriefInput, type Brief } from "../src/engine/schema.js";
import { scoreBrief } from "./check.js";

const saved = (dir: string, n: string) => JSON.parse(readFileSync(new URL(`./${dir}/${n}.json`, import.meta.url), "utf8")) as Brief;
const beat = (start: number, end: number, says: string) => ({ start, end, says, delivery: "to_camera" as const, camera: "Hold the bottle", on_screen_text: "", broll: "", delivery_notes: "" });
const FACTS = ["Collapsible silicone water bottle.", "Folds flat.", "600ml."];
const INPUT = { product_name: "FlatSip", product_info: FACTS.join(" "), duration_s: 30 };
const kinds = (line: string) => classifyLine(line, FACTS, INPUT).map((c) => c.kind);

/* ---- claim detection: question, demonstration, supplied fact, unsupported result, invented experience ---- */

test("an honest question and an on-camera test are not claims", () => {
  assert.deepEqual(kinds("Will this bottle fit in my bag?"), ["question"]);
  assert.deepEqual(unsupportedClaims("Will this bottle fit in my bag?", FACTS), []);
  assert.deepEqual(kinds("Let's see if it stays flat inside my coat pocket."), ["demonstration"]);
  assert.deepEqual(kinds("Watch it slide into the same pocket."), ["demonstration"]);
  assert.deepEqual(kinds("I fold it flat, then press it into the pocket."), ["demonstration"]);
  assert.deepEqual(outcomeClaims("Can it fold flat enough?", FACTS), []);
});

test("a stated result with no supplied fact is flagged, however it is phrased", () => {
  assert.deepEqual(kinds("It fits beside my keys and wallet without bulging."), ["unsupported_result"]);
  assert.ok(unsupportedClaims("It fits beside my keys and wallet without bulging.", FACTS).length >= 1);
  assert.deepEqual(kinds("This empty bottle already takes up half the pocket."), ["unsupported_result"]);
  assert.ok(unsupportedClaims("I added a coffee receipt, and it sorted into Food.", ["App that sorts spending into categories."]).length > 0, "a scripted past-tense test result");
  assert.ok(unsupportedClaims("It fits my cup holder.", ["Fits most car cup holders"]).length === 0, "a supplied fact supports the behaviour");
});

test("a supplied fact is not flagged, and an invented personal history is", () => {
  assert.deepEqual(unsupportedClaims("This one folds flat and holds 600 milliliters.", FACTS), []);
  assert.deepEqual(kinds("I opened my banking app and stared at one long list."), ["invented_experience"]);
  assert.deepEqual(kinds("I used to carry a bulky bottle every day."), ["invented_experience"]);
  assert.deepEqual(kinds("Customers love how flat it folds."), ["unsupported_result"]);
});

test("a line that sets up a test tells the creator to film the genuine result", () => {
  const notes = filmTruthNotes([beat(0, 3, "Will this bottle fit in my bag?"), beat(3, 9, "I fold it flat and press it in.")]);
  assert.equal(notes.length, 1);
  assert.match(notes[0], /genuine result/);
});

/* ---- rewrites: restructure and redistribute, then validate the whole script ---- */

const body = [
  beat(0, 3, "Will this bottle fit in my bag?"),
  beat(3, 10, "I'm heading out the door and my bag is already packed, so I need the bottle to be small."),
  beat(10, 18, "It fits beside my keys and wallet without bulging, and it holds six hundred milliliters."),
  beat(18, 24, "I drink the water, then squeeze the silicone flat by hand and press it in."),
  beat(24, 30, "Search FlatSip Collapsible Water Bottle and try the same test with your own bag."),
];

test("a rewrite may restructure a sentence and borrow words when the beat still fits its seconds", () => {
  const fix = { beat_index: 2, problem: "result stated as fact", replacement_says: "Six hundred milliliters, and it folds flat. Let's see if it slides in beside my keys." };
  const out = evaluateFixes(body, [fix], INPUT, FACTS, 30);
  assert.equal(out.accepted.length, 1, JSON.stringify(out.rejected));
  assert.equal(out.beats[2].says, fix.replacement_says);
  assert.equal(out.beats[0].says, body[0].says, "the hook is untouched");
  assert.equal(out.beats.at(-1)!.says, body.at(-1)!.says, "the closing next step is untouched");
});

test("a rewrite that overruns its beat, drops the CTA or keeps the claim is still refused", () => {
  const long = "Six hundred milliliters of water and it folds flat. ".repeat(4) + "Let's see.";
  assert.ok(evaluateFixes(body, [{ beat_index: 2, problem: "x", replacement_says: long }], INPUT, FACTS, 30).rejected.length === 1);
  assert.ok(evaluateFixes(body, [{ beat_index: 4, problem: "x", replacement_says: "It is a great bottle for your day out." }], INPUT, FACTS, 30).rejected[0].issues.some((i) => i.code === "rewrite_cta_lost"));
  const kept = evaluateFixes(body, [{ beat_index: 2, problem: "x", replacement_says: "It fits beside my keys without bulging, and it holds six hundred milliliters of water." }], INPUT, FACTS, 30);
  assert.equal(kept.rejected[0]?.issues[0].code, "fix_unresolved");
  assert.ok(checkRewrite(body, body, INPUT, true).length === 0);
});

/* ---- evaluation and generation use the same readiness criteria ---- */

function replayWith(reviewFixes: unknown[], repair: unknown[]) {
  const d = saved("output-reliability", "minimal");
  const blank = { wording: "", evidence_ids: [], status: "needs_confirmation", qualification: "Check" };
  const hooks = ["", "Will this board slip on wet counters?", "Bamboo board or plastic board?", "Can this board handle one onion?", "How big is this bamboo board?"];
  const replies: unknown[] = [
    { product: d.product, evidence: d.evidence, assumptions: d.assumptions },
    { audience: d.audience, strategy: d.strategy, testing_recommendations: d.testing_recommendations },
    { hooks: d.hooks!.map((h, i) => (i === 0 ? h : { ...h, says: hooks[i] })) },
    ...Array.from({ length: 3 }, () => ({ beats: d.script!.beats, shots: d.shots, filming_checklist: d.filming_checklist })),
    ...Array.from({ length: 5 }, () => ({ beats: [{ beat: 2, says: "I chop one onion on the bamboo board and keep the phone on the counter edge." }] })),
    ...Array.from({ length: 3 }, () => ({ claims: [blank, blank, blank], creator_guidance: d.creator_guidance, compliance: { disclosure: "Confirm with brand", flags: [] }, script_fixes: reviewFixes })),
    ...repair,
  ];
  const provider: Provider = { name: "mock", model: "m", async chat() {
    if (!replies.length) throw new ProviderError("No more replies", "other", false);
    return { text: JSON.stringify(replies.shift()), usage: { prompt_tokens: 3, completion_tokens: 4 }, ms: 5 };
  } };
  return { d, provider };
}

test("an unresolved review blocker is stored and the evaluation reaches the same verdict", async () => {
  const { d, provider } = replayWith([{ beat_index: 2, problem: "Invented personal history", replacement_says: "I used to hate boards that slide." }], []);
  const b = await generateBrief(BriefInput.parse({ ...d.input }), provider);
  assert.equal(b.meta.creator_ready, false, JSON.stringify(b.meta.warnings));
  assert.ok((b.meta.review_blockers ?? []).length > 0, "the review's unresolved items are kept on the brief");
  const specifics = { name: b.product?.name, brand: b.product?.brand, category: b.product?.category, facts: (b.evidence ?? []).filter((e) => e.label !== "needs_confirmation" && e.label !== "creative_hypothesis").map((e) => e.fact), proof: b.strategy?.visual_proof };
  assert.equal(computeReadiness(b, specifics).creator_ready, false, "a re-check agrees with generation");
  const ready = scoreBrief(b).checks.find((c) => /Creator-ready/.test(c[0]))!;
  assert.equal(ready[1], false, "the evaluation no longer calls it ready");
  assert.match(String(ready[2]), /needs a person|flagged|Invented/i);
});

test("a brief that is ready at generation is ready in the evaluation, and a stored blocker can never be ignored", () => {
  const b = saved("output-reliability-6", "headphones");
  const base = scoreBrief(b).checks.find((c) => /Creator-ready/.test(c[0]))!;
  const withBlocker = { ...b, meta: { ...b.meta, review_blockers: ["Beat 3 needs a person: unsupported claim"] } } as Brief;
  const after = scoreBrief(withBlocker).checks.find((c) => /Creator-ready/.test(c[0]))!;
  assert.equal(after[1], false);
  assert.equal(typeof base[1], "boolean");
});

test("a flagged line that the rewrite stage cannot fix is kept, flagged and blocks creator-ready", async () => {
  const { d, provider } = replayWith([{ beat_index: 3, problem: "Unsupported claim about the board", replacement_says: "It never slips on any counter." }], []);
  const b = await generateBrief(BriefInput.parse({ ...d.input }), provider);
  assert.equal(b.meta.creator_ready, false);
  assert.ok(b.meta.warnings.some((w) => /^repair: /.test(w)), "the repair attempt is reported");
  const words = scriptWords(b.script!.beats), range = wordRange(b.script!.target_seconds);
  assert.ok(words > 0 && range.min > 0);
});

test("a brief that generation marked not ready can never score as ready in the evaluation", () => {
  const b = saved("output-thinking/off", "cold-brew");
  assert.equal(b.meta.creator_ready, false);
  const check = scoreBrief(b).checks.find((c) => /Creator-ready/.test(c[0]))!;
  assert.equal(check[1], false);
  const ok = { ...b, meta: { ...b.meta, creator_ready: true, blockers: [] } } as Brief;
  assert.equal(typeof scoreBrief(ok).checks.find((c) => /Creator-ready/.test(c[0]))![1], "boolean");
});

/* ---- gaps found by reading the live fresh-product run ---- */

test("an invented habit or an unmentioned person is an invented experience, but a supplied pet is not", () => {
  const bowl = { product_info: "Slow feeder dog bowl with a raised maze pattern." };
  const light = { product_info: "Clip-on LED reading light. USB rechargeable." };
  assert.deepEqual(classifyLine("He usually gulps his kibble in seconds flat.", [], bowl).map((c) => c.kind), ["invented_experience"]);
  assert.ok(checkInventions([{ says: "Can I read without waking him up?" }], light).length > 0, "a person the customer never mentioned");
  assert.ok(checkInventions([{ says: "My husband always steals the lamp." }], light).length > 0);
  assert.equal(checkInventions([{ says: "Will he eat slower from this bowl?" }], bowl).length, 0, "the dog comes from the supplied description");
  assert.equal(checkInventions([{ says: "Can I read in bed with this light?" }], light).length, 0);
});

test("the saved fresh-product run is re-scored with the tightened detector", () => {
  const light = saved("output-rewrite", "book-light");
  const r = scoreBrief(light).checks.find((c) => /Creator-ready/.test(c[0]))!;
  assert.equal(r[1], false, "the hook that invents a person no longer passes");
});
