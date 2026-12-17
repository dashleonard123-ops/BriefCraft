import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  checkFourS, checkInventedExperience, checkInventedResults, checkInventedTestimonials, checkInventedUrgency, checkInventions,
  fourS, fourSPasses, productVocabulary, rankHooks,
} from "../src/engine/craft.js";
import { recommendDuration, wordRange } from "../src/engine/checks.js";
import { generateBrief } from "../src/engine/pipeline.js";
import { creatorPreview, studioSections, computeReadiness } from "../src/engine/studio.js";
import * as P from "../src/engine/prompts.js";
import { BriefInput, type Brief } from "../src/engine/schema.js";
import { ProviderError, type ChatOptions, type Provider } from "../src/engine/llm.js";
import { scoreBrief } from "./check.js";

const saved = (dir: string, n: string) => JSON.parse(readFileSync(new URL(`./${dir}/${n}.json`, import.meta.url), "utf8")) as Brief;
const line = (says: string) => ({ says });
const plain = { product_info: "Collapsible silicone water bottle. 600ml." };

/* ---- never invent the creator's past, results, testimonials, urgency or scarcity ---- */

test("a made-up personal experience is caught, and one the customer supplied is allowed", () => {
  for (const says of ["My old bag made me dig every morning.", "I used to chase clients for payment.", "I've been using it for a month.", "I chop carrots every night.", "That's my living room most afternoons.", "Ever since I switched, it's easier.", "I love it so much."])
    assert.equal(checkInventedExperience([line(says)], plain).length, 1, says);
  assert.deepEqual(checkInventedExperience([line("Let's see if it fits in my coat pocket.")], plain), []);
  assert.deepEqual(checkInventedExperience([line("I'm filling it at the sink right now.")], plain), []);
  assert.deepEqual(checkInventedExperience([line("I've been using it for a month.")], { ...plain, notes: "Creator has been using it for a month" }).length, 1, "the exact phrase must be supplied, not just the topic");
  assert.deepEqual(checkInventedExperience([line("I've been using it for a month.")], { ...plain, notes: "i've been using it" }), []);
});

test("testimonials, urgency, scarcity and stated results are caught", () => {
  for (const says of ["Customers say it never leaks.", "Everyone loves this one.", "It has five stars.", "My friend swears by it.", "It's a best-selling bottle."])
    assert.equal(checkInventedTestimonials([line(says)], plain).length, 1, says);
  for (const says of ["Grab yours before they sell out.", "Only 5 left in stock.", "Limited edition colours.", "Hurry, today only.", "Don't miss this.", "It's selling fast."])
    assert.equal(checkInventedUrgency([line(says)], plain).length, 1, says);
  for (const says of ["It worked perfectly.", "It held up great.", "It didn't leak at all.", "It's so good.", "No problems at all."])
    assert.equal(checkInventedResults([line(says)], plain).length, 1, says);
  assert.deepEqual(checkInventions([line("Let's see if this folds flat. I'll tell you what I see.")], plain), []);
  assert.deepEqual(checkInventions([line("Will it fit in my coat pocket?")], plain), []);
});

test("the checks read the saved dialogue the same way a person would", () => {
  const minimal = saved("output-reliability-6", "minimal");
  assert.ok(checkInventions(minimal.script!.beats, minimal.input).some((i) => i.code === "invented_experience" && /every night/.test(i.message)));
  const tote = saved("output-reliability-6", "tote");
  assert.ok(checkInventions(tote.script!.beats, tote.input).some((i) => i.code === "invented_urgency"));
});

/* ---- the 4 S's ---- */

const vocab = productVocabulary({ name: "Collapsible water bottle", facts: ["Collapsible silicone water bottle", "600ml"] });

test("a hook that passes all four S's is accepted", () => {
  for (const says of ["Will this bottle fit my pocket?", "Does this water bottle really fold flat?", "Bottle or flask for a hike?"]) {
    const f = fourS(says, vocab);
    assert.ok(fourSPasses(f), `${says}: ${f.reasons.join(" | ")}`);
  }
});

test("each S fails for the right reason", () => {
  const f = (says: string) => fourS(says, vocab);
  assert.equal(f("Can you fit it in there?").subject, false, "SUBJECT: it and there are not subjects");
  assert.equal(f("It folds flat when you push.").subject, false);
  assert.equal(f("This bottle folds flat.").stakes, false, "STAKES: a flat statement gives no reason to keep watching");
  assert.equal(f("Watch this bottle.").stakes, false, "generic curiosity bait has no stakes");
  assert.equal(f("Does this bottle's thermodynamic hydration apparatus function?").simple, false, "SIMPLE: hard words");
  assert.equal(f("Bottle folds. Does it leak? Is it light?").superClear, false, "SUPER CLEAR: three sentences");
  assert.equal(f("Does this bottle fold, and does it also leak, but is it light?").superClear, false, "SUPER CLEAR: more than one idea");
  assert.equal(f("This one tests the new thing.").superClear, false, "starts with a pronoun that needs the picture");
});

test("hooks that invent a claim or an experience fail the 4 S's gate with a reason the model can act on", () => {
  const hooks = [
    { angle: "problem", says: "My old bottle always leaked.", camera: "", on_screen_text: "", why_relevant: "", viewer_motivation: "" },
    { angle: "demonstration", says: "Is this bottle 100% leakproof?", camera: "", on_screen_text: "", why_relevant: "", viewer_motivation: "" },
    { angle: "curiosity", says: "Will this bottle fit my pocket?", camera: "", on_screen_text: "", why_relevant: "", viewer_motivation: "" },
  ] as any;
  const issues = checkFourS(hooks, vocab, ["Collapsible silicone water bottle", "600ml"], plain);
  assert.ok(issues.some((i) => i.code === "hook_invention" && /^Hook 1/.test(i.message)));
  assert.ok(issues.some((i) => i.code === "four_s" && /^Hook 1/.test(i.message) && /STAKES/.test(i.message)));
  assert.ok(!issues.some((i) => /^Hook 3/.test(i.message)), "a good hook raises nothing");
  assert.ok(issues.every((i) => /Rewrite|Ask it as a question|instead/.test(i.message)), "every message says what to do");
});

test("hooks are ranked strongest first by how many S's they pass", () => {
  const hooks = [{ says: "Watch this bottle." }, { says: "Will this bottle fit my pocket?" }, { says: "Bottle folds. It fits. Look." }];
  assert.deepEqual(rankHooks(hooks, vocab).map((h) => h.says), ["Will this bottle fit my pocket?", "Watch this bottle.", "Bottle folds. It fits. Look."]);
  assert.deepEqual(rankHooks([{ says: "A?" }, { says: "B?" }], new Set()).map((h) => h.says), ["A?", "B?"], "ties keep the model's order");
});

test("the 4 S's are part of the generation prompt, the review prompt and the eval, not only the first draft", () => {
  const hooksPrompt = P.hooksPrompt("ctx", {}, {});
  for (const word of ["SUBJECT", "STAKES", "SIMPLE", "SUPER CLEAR", "REWRITE any hook that fails any S", "rank the five from strongest to weakest", "5-7 words", "never more than 8", "four_s"])
    assert.ok(hooksPrompt.includes(word), `hooks prompt should say: ${word}`);
  assert.match(hooksPrompt, /generic curiosity bait/);
  assert.match(P.reviewPrompt("ctx", {}, [], "US", {}), /HOOK REVIEW: score every hook on the 4 S's/);
  const b = saved("output-reliability-6", "saas");
  const names = scoreBrief(b).checks.map(([n]) => n);
  assert.ok(names.includes("Every hook passes the 4 S's (subject, stakes, simple, super clear)"));
  assert.ok(names.includes("No invented experiences, testimonials, urgency or results"));
});

test("the hooks stage rewrites hooks that fail a principle before accepting them", async () => {
  const d = saved("output-reliability-6", "minimal");
  const board = ["Does this board slide while chopping?", "Will this board slip on wet counters?", "Bamboo board or plastic board?", "Can this board handle one onion?", "How big is this bamboo board?"];
  const withSays = (says: string[]) => ({ hooks: d.hooks!.map((h, i) => ({ ...h, says: says[i], four_s: undefined })) });
  const bad = withSays(["Watch this board.", board[1], board[2], "This is a test.", board[4]]);
  const replies: unknown[] = [
    { product: d.product, evidence: d.evidence, assumptions: d.assumptions },
    { audience: d.audience, strategy: d.strategy, testing_recommendations: d.testing_recommendations },
    bad, withSays(board),
  ];
  const calls: string[] = [];
  const provider: Provider = { name: "m", model: "m", async chat(m) {
    calls.push(m.at(-1)!.content);
    if (!replies.length) throw new ProviderError("stop", "other", false);
    return { text: JSON.stringify(replies.shift()), usage: { prompt_tokens: 1, completion_tokens: 1 } };
  } };
  const b = await generateBrief(BriefInput.parse({ ...d.input }), provider);
  assert.equal(b.meta.stages.hooks.attempts, 2);
  assert.match(calls[3], /Hook 1 \("Watch this board\."\) fails the 4 S's\. STAKES/);
  assert.match(calls[3], /Hook 4 \("This is a test\."\) fails the 4 S's/);
  assert.equal(b.hooks![0].says, board[0]);
});

/* ---- creator-ready gate and the duration recommendation ---- */

function readyBrief(): Brief {
  const b = saved("output-reliability-6", "serum");
  return JSON.parse(JSON.stringify(b));
}
const specificsFor = (b: Brief) => ({
  name: b.product?.name, brand: b.product?.brand, category: b.product?.category,
  facts: (b.evidence ?? []).filter((e) => e.label === "verified" || e.label === "customer_supplied").map((e) => e.fact), proof: b.strategy?.visual_proof,
});

test("an unsupported claim that was not safely rewritten blocks creator-ready and the handoff", () => {
  const b = readyBrief();
  b.script!.beats[1].says = "It worked perfectly and customers love it.";
  const verdict = computeReadiness(b, specificsFor(b), ["Beat 2 needs a person: unsupported claim"]);
  assert.equal(verdict.creator_ready, false);
  assert.ok(verdict.blockers.some((x) => /needs a person/.test(x)));
  assert.ok(verdict.blockers.some((x) => /invented|customer never supplied|no supplied fact/i.test(x)));
  b.meta.creator_ready = false;
  b.meta.blockers = verdict.blockers;
  b.meta.stages = Object.fromEntries(["research", "strategy", "hooks", "script", "review"].map((k) => [k, { attempts: 1, ok: true }]));
  assert.equal(studioSections(b).creator_handoff, null, "no handoff while anything is unresolved");
  assert.match(creatorPreview(b), /# Not creator-ready/);
  assert.match(creatorPreview(b), /needs a person/);
  assert.equal(studioSections(b).product_and_research.readiness.creator_ready, false);
});

test("a clean brief is creator-ready and still produces the handoff", () => {
  const b = readyBrief();
  const lead = b.hooks![0];
  b.hooks![0] = { ...lead, says: "Does this serum soak in fast?" };
  b.script!.beats[0].says = b.hooks![0].says;
  const verdict = computeReadiness(b, specificsFor(b), []);
  assert.ok(Array.isArray(verdict.blockers));
  const clean = { ...b, meta: { ...b.meta, creator_ready: true, blockers: [], stages: Object.fromEntries(["research", "strategy", "hooks", "script", "review"].map((k) => [k, { attempts: 1, ok: true }])) } } as Brief;
  assert.ok(studioSections(clean).creator_handoff, "ready briefs keep their handoff");
});

test("a script too short for its length recommends a shorter video and never adds filler", () => {
  assert.equal(recommendDuration(47, 30), 25, "the longest standard length the words honestly fill");
  assert.equal(recommendDuration(33, 30), 15);
  assert.equal(recommendDuration(20, 30), 10);
  assert.equal(recommendDuration(8, 30), null, "nothing honest fits, so no recommendation is invented");
  for (const [words, requested] of [[47, 30], [75, 45], [52, 35]] as const) {
    const d = recommendDuration(words, requested);
    if (d !== null) { const r = wordRange(d); assert.ok(words >= r.min && words <= r.max); assert.ok(d < requested); }
  }
  const b = readyBrief();
  b.script!.beats = b.script!.beats.slice(0, 3).map((x, i, a) => ({ ...x, end: i === a.length - 1 ? 40 : x.end }));
  const verdict = computeReadiness(b, specificsFor(b), []);
  assert.equal(verdict.creator_ready, false);
  assert.ok(verdict.blockers.some((x) => /needs 75-101/.test(x)));
  assert.ok(typeof verdict.recommended_duration_s === "number" && verdict.recommended_duration_s < 40);
  assert.ok(verdict.blockers.some((x) => /recommended instead of adding filler/.test(x)));
});

test("a script longer than the range is blocked and told to trim, with no shorter-video recommendation", () => {
  const b = readyBrief();
  b.script!.beats[1].says = Array.from({ length: 60 }, (_, i) => `word${i}`).join(" ");
  const verdict = computeReadiness(b, specificsFor(b), []);
  assert.ok(verdict.blockers.some((x) => /Trim the script/.test(x)));
  assert.equal(verdict.recommended_duration_s, undefined);
});

/* ---- thinking mode belongs to the script stage only ---- */

test("only the script stage may think, with a larger budget, and every other stage answers directly", async () => {
  const d = saved("output-reliability-6", "minimal");
  const board = ["Does this board slide while chopping?", "Will this board slip on wet counters?", "Bamboo board or plastic board?", "Can this board handle one onion?", "How big is this bamboo board?"];
  const blank = { wording: "", evidence_ids: [], status: "needs_confirmation", qualification: "Check" };
  const run = async (scriptThinking: boolean | undefined) => {
    const replies: unknown[] = [
      { product: d.product, evidence: d.evidence, assumptions: d.assumptions },
      { audience: d.audience, strategy: d.strategy, testing_recommendations: d.testing_recommendations },
      { hooks: d.hooks!.map((h, i) => ({ ...h, says: board[i] })) },
      { beats: d.script!.beats, shots: d.shots, filming_checklist: d.filming_checklist },
      { beats: d.script!.beats, shots: d.shots, filming_checklist: d.filming_checklist },
      { beats: d.script!.beats, shots: d.shots, filming_checklist: d.filming_checklist },
    ];
    const seen: ChatOptions[] = [];
    const provider: Provider = { name: "m", model: "m", async chat(_m, o) {
      seen.push(o ?? {});
      if (!replies.length) throw new ProviderError("stop", "other", false);
      return { text: JSON.stringify(replies.shift()), usage: { prompt_tokens: 1, completion_tokens: 1 } };
    } };
    const b = await generateBrief(BriefInput.parse({ ...d.input }), provider, () => {}, scriptThinking === undefined ? {} : { scriptThinking });
    return { b, seen };
  };
  const on = await run(true);
  assert.deepEqual(on.seen.slice(0, 3).map((o) => o.thinking), [false, false, false], "research, strategy and hooks answer directly");
  assert.equal(on.seen[3].thinking, true, "script thinks");
  assert.equal(on.seen[3].maxTokens, 20000, "with room for the reasoning and the JSON");
  assert.ok((on.seen[3].timeoutMs ?? 0) > 240_000);
  assert.equal(on.b.meta.script_thinking, true);
  const off = await run(false);
  assert.ok(off.seen.every((o) => o.thinking === false));
  assert.equal(off.b.meta.script_thinking, false);
  const dflt = await run(undefined);
  assert.equal(dflt.b.meta.script_thinking, false, "direct answers stay the default");
});
