import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { extractJson, openAICompatible, ProviderError, type Provider } from "../src/engine/llm.js";
import { checkScript, scriptWords, wordRange } from "../src/engine/checks.js";
import { evaluateFixes, unsupportedClaims, checkDialogueClaims, checkCta } from "../src/engine/craft.js";
import { generateBrief } from "../src/engine/pipeline.js";
import { BriefInput, type Brief } from "../src/engine/schema.js";
import { metrics, scoreBrief } from "./check.js";

const saved = (dir: string, n: string) => JSON.parse(readFileSync(new URL(`./${dir}/${n}.json`, import.meta.url), "utf8")) as Brief;
const beat = (start: number, end: number, says: string) => ({ start, end, says, delivery: "to_camera" as const, camera: "Hold the mug", on_screen_text: "", broll: "", delivery_notes: "" });

/* ---- 1. empty NVIDIA responses: the budget was spent on reasoning ---- */

function fakeFetch(replies: { status?: number; body: unknown }[], seen: any[]) {
  const real = globalThis.fetch;
  globalThis.fetch = (async (_url: any, init: any) => {
    seen.push(JSON.parse(init.body));
    const r = replies.shift()!;
    return { ok: (r.status ?? 200) < 400, status: r.status ?? 200, text: async () => JSON.stringify(r.body) } as Response;
  }) as typeof fetch;
  return () => { globalThis.fetch = real; };
}
const completion = (content: string | null, finish: string, reasoning = 0) => ({
  choices: [{ message: { content, reasoning_content: content ? undefined : "thinking..." }, finish_reason: finish }],
  usage: { prompt_tokens: 10, completion_tokens: 20, completion_tokens_details: { reasoning_tokens: reasoning } },
});
const nvidia = () => openAICompatible({ name: "t", baseUrl: "http://x", apiKey: "k", model: "m", supportsThinkingToggle: true, supportsJsonMode: true });

test("a reply with no text because reasoning used the whole budget is retried with thinking off", async () => {
  const seen: any[] = [];
  const restore = fakeFetch([{ body: completion(null, "length", 8000) }, { body: completion('{"ok":true}', "stop") }], seen);
  try {
    const r = await nvidia().chat([{ role: "user", content: "x" }], { thinking: undefined, json: true });
    assert.equal(r.text, '{"ok":true}');
    assert.equal(seen[0].chat_template_kwargs, undefined, "first call used the model's default thinking");
    assert.equal(seen[1].chat_template_kwargs.enable_thinking, false, "the retry answers directly");
    assert.match(r.recovered ?? "", /thinking off/);
    assert.equal(r.finish, "stop");
  } finally { restore(); }
});

test("a reply cut off at the token limit is never accepted as complete", async () => {
  const seen: any[] = [];
  const restore = fakeFetch([{ body: completion('{"a":', "length") }, { body: completion('{"a":1}', "stop") }], seen);
  try {
    const r = await nvidia().chat([{ role: "user", content: "x" }], { thinking: false, json: true, maxTokens: 1000 });
    assert.equal(r.text, '{"a":1}');
    assert.equal(seen[1].max_tokens, 1500, "the retry gets a larger budget because thinking was already off");
  } finally { restore(); }
});

test("the error explains why a reply was empty", async () => {
  const seen: any[] = [];
  const restore = fakeFetch(Array.from({ length: 3 }, () => ({ body: completion(null, "length", 8000) })), seen);
  try {
    await assert.rejects(nvidia().chat([{ role: "user", content: "x" }], { thinking: false }), (e: any) =>
      e instanceof ProviderError && e.kind === "truncated" && /finish_reason=length/.test(e.message) && /reasoning_tokens=8000/.test(e.message) && /max_tokens=/.test(e.message));
  } finally { restore(); }
});

/* ---- 2. invalid JSON ---- */

test("JSON mode is requested, and an API that rejects it falls back to prompt-only JSON", async () => {
  const seen: any[] = [];
  const restore = fakeFetch([
    { body: completion('{"x":1}', "stop") },
    { status: 400, body: { error: "response_format is not supported" } },
    { body: completion('{"x":2}', "stop") },
  ], seen);
  try {
    const p = nvidia();
    await p.chat([{ role: "user", content: "x" }], { json: true });
    assert.deepEqual(seen[0].response_format, { type: "json_object" });
    const r = await p.chat([{ role: "user", content: "x" }], { json: true });
    assert.equal(r.text, '{"x":2}');
    assert.equal(seen[2].response_format, undefined, "the fallback request omits response_format");
  } finally { restore(); }
});

test("trailing commas are repaired, other malformed JSON still fails and is validated afterwards", () => {
  assert.deepEqual(extractJson('{"a":[1,2,],"b":{"c":3,},}'), { a: [1, 2], b: { c: 3 } });
  assert.deepEqual(extractJson('```json\n{"a":1,}\n```'), { a: 1 });
  assert.throws(() => extractJson("{'a':1}"));
  assert.throws(() => extractJson('{"a":'));
  assert.deepEqual(extractJson('{"text":"keep, } inside"}'), { text: "keep, } inside" }, "valid JSON is never altered");
});

/* ---- 3. script length after every edit ---- */

test("length repair messages give the range, the shortfall and per-beat budgets", () => {
  const beats = [beat(0, 3, "Does this leak?"), beat(3, 10, "I lock the lid."), beat(10, 20, "Then I turn it over.")];
  const issue = checkScript(beats, 20).find((i) => i.code === "too_short")!;
  const { min, max, target } = wordRange(20);
  assert.deepEqual([min, max, target], [38, 50, 44]);
  assert.match(issue.message, /must be 38-50/);
  assert.match(issue.message, /Add at least 26 words/);
  assert.match(issue.message, /beat 1 3\/7, beat 2 4\/15, beat 3 5\/22/);
  assert.match(issue.message, /Do not repeat a line or add filler/);
});

test("a review fix can never push a script out of range, and can't make a bad range worse", () => {
  const facts = ["Leak-proof flip lid with lock"];
  const lines = ["Does it leak upside down?", "I lock the lid and turn the mug over for ten seconds right here on camera.", "Then I flip it open and drink, easy.", "I wipe the lid and check the seal for any drips at all.", "Check the sage one if you commute."];
  const bounds = [0, 3, 8, 13, 19, 24];
  const beats = lines.map((says, i) => beat(bounds[i], bounds[i + 1], says));
  const r = wordRange(24);
  const base = scriptWords(beats);
  assert.ok(base >= r.min && base <= r.max, `fixture should start in range: ${base} vs ${r.min}-${r.max}`);
  const longFix = { beat_index: 3, problem: "tone", replacement_says: "I wipe the lid, check the seal for drips, check it twice more, then dry it with a towel too." };
  const out = evaluateFixes(beats, [longFix], { product_info: facts[0] }, facts, 24);
  assert.equal(out.accepted.length, 0);
  assert.ok(out.rejected[0].issues.some((i) => i.code === "rewrite_length" || i.code === "review_length"));
  assert.equal(out.beats[3].says, lines[3], "the original line is kept");
});

/* ---- 4. compliance rewrites ---- */

test("a fix must remove the unsupported claim without adding another", () => {
  const facts = ["Leak-proof flip lid with lock", "Fits most car cup holders", "16oz capacity"];
  const beats = [beat(0, 3, "Will this mug leak upside down?"), beat(3, 8, "It fits my car cup holder perfectly."), beat(8, 13, "It holds sixteen ounces."), beat(13, 18, "Check the sage one if you commute.")];
  const input = { product_info: facts.join(" ") };
  const go = (replacement: string) => evaluateFixes(beats, [{ beat_index: 1, problem: "overclaim", replacement_says: replacement }], input, facts, 18);
  assert.equal(go("It fit my car cup holder, like most do.").accepted.length, 1);
  assert.equal(go("It fits my car cup holder perfectly well.").rejected[0].issues[0].code, "fix_unresolved");
  assert.ok(go("It fit my cup holder and keeps drinks hot for 12 hours.").rejected[0].issues.some((i) => i.code === "fix_new_claim"));
  const same = go("It fits my car cup holder perfectly.");
  assert.equal(same.accepted.length + same.rejected.length, 0, "an unchanged line is a no-op, not a fix");
  assert.ok(same.issues.some((i) => i.code === "claim_unfixed"), "but the claim is still reported as unresolved");
  assert.ok(go("").rejected.length === 1);
});

test("a claim the review missed is reported back so another fix can be asked for", () => {
  const facts = ["Bamboo board with rubber feet"];
  const beats = [beat(0, 3, "Does your board slide?"), beat(3, 8, "Mine never slides and it dries fast."), beat(8, 12, "Try one on your counter.")];
  const out = evaluateFixes(beats, [], { product_info: facts[0] }, facts, 12);
  assert.ok(out.unresolved.length === 1);
  assert.ok(out.issues.some((i) => i.code === "claim_unfixed"));
});

test("claims: spoken numbers, questions and supported facts are handled", () => {
  const facts = ["Price is $149", "Battery life up to 30 hours with ANC on", "Leak-proof flip lid"];
  assert.deepEqual(unsupportedClaims("They're one hundred forty-nine dollars.", facts), []);
  assert.deepEqual(unsupportedClaims("Thirty hours with ANC on.", facts), []);
  assert.ok(unsupportedClaims("Forty hours of battery.", facts).length > 0);
  assert.deepEqual(unsupportedClaims("Will it stay put on a wet counter?", facts), [], "a question makes no claim");
  assert.ok(unsupportedClaims("It stays put on a wet counter.", facts).length > 0);
  assert.deepEqual(unsupportedClaims("Lock the lid, turn it over, nothing spills.", facts), [], "leak-proof is a supplied fact");
  assert.ok(unsupportedClaims("I never have to chase anyone.", facts).includes("never"));
  assert.ok(checkDialogueClaims([beat(0, 3, "It's the best.")], facts).length === 1);
});

/* ---- 5 and 6. speed, token accounting, reporting ---- */

test("each stage records its time, tokens and any provider recovery", async () => {
  const provider: Provider = { name: "m", model: "m", async chat() { throw new ProviderError("down", "other", false); } };
  const b = await generateBrief(BriefInput.parse({ product_info: "A mug." }), provider);
  assert.equal(b.meta.stages.research.ok, false);
  assert.ok(typeof b.meta.stages.research.ms === "number");
  assert.equal(b.meta.stages.research.prompt_tokens, 0);
});

test("a retryable provider failure gets one more stage-level try, never an endless loop", async () => {
  let calls = 0;
  const provider: Provider = { name: "m", model: "m", async chat() { calls++; throw new ProviderError("Provider returned an empty response.", "empty", true); } };
  const b = await generateBrief(BriefInput.parse({ product_info: "A mug." }), provider);
  assert.equal(calls, 2);
  assert.equal(b.meta.stages.research.ok, false);
  assert.match(b.meta.stages.research.error ?? "", /empty response/);
});

test("incomplete briefs fail every check instead of being skipped", () => {
  const live = saved("output-live", "headphones");
  assert.equal(live.meta.stages.script.ok, false);
  const { checks } = scoreBrief(live);
  const failedNames = checks.filter(([, ok]) => !ok).map(([n]) => n);
  for (const name of ["All stages completed", "Script timing and length", "Opening beat = lead hook", "Continuous shot coverage and matching durations",
    "No repeated or paraphrased dialogue", "Closing CTA is supported and clean", "Every hook can be shown and paid off", "Script is specific to this product",
    "No unsupported product claims in the dialogue", "Claims cite supported evidence with accurate labels"])
    assert.ok(failedNames.includes(name), `${name} must fail for an incomplete brief`);
  assert.ok(checks.find(([n]) => n.startsWith("Script timing"))![2].includes("not generated"));
});

test("completion, word range, failures, time and tokens are reported separately from quality", () => {
  const m = (n: string) => metrics(saved("output-live", n));
  assert.deepEqual([m("headphones").complete, m("serum").complete, m("tote").complete, m("minimal").complete], [false, false, false, true]);
  assert.equal(m("headphones").emptyResponseFailure, true);
  assert.equal(m("tote").unresolvedJsonFailure, true);
  assert.equal(m("minimal").wordsInRange, false, "56 words is below the 57-word minimum for 30s");
  assert.equal(m("saas").seconds, 351);
  assert.equal(m("saas").promptTokens, 35429);
  assert.equal(m("saas").repairCalls, 7);
});

/* ---- the polish step: a short script is repaired without padding, and never replaced by something worse ---- */

// Hooks that pass the 4 S's for the bamboo board, so these tests exercise the script stage and not the hooks stage.
const BOARD_HOOKS = ["", "Will this board slip on wet counters?", "Bamboo board or plastic board?", "Can this board handle one onion?", "How big is this bamboo board?"];

function replay(extra: { polish?: unknown; polishTimes?: number } = {}) {
  const d = saved("output-reliability", "minimal");
  const blank = { wording: "", evidence_ids: [], status: "needs_confirmation", qualification: "Check" };
  const replies: unknown[] = [
    { product: d.product, evidence: d.evidence, assumptions: d.assumptions },
    { audience: d.audience, strategy: d.strategy, testing_recommendations: d.testing_recommendations },
    { hooks: d.hooks!.map((h, i) => i === 0 ? h : { ...h, says: BOARD_HOOKS[i] }) },
    ...Array.from({ length: 3 }, () => ({ beats: d.script!.beats, shots: d.shots, filming_checklist: d.filming_checklist })),
    ...(extra.polish ? Array.from({ length: extra.polishTimes ?? 1 }, () => extra.polish) : []),
    { claims: [blank, blank, blank], creator_guidance: d.creator_guidance, compliance: { disclosure: "Confirm with brand", flags: [] }, script_fixes: [] },
  ];
  const calls: string[] = [];
  const provider: Provider = { name: "mock", model: "m", async chat(m) {
    calls.push(m.at(-1)!.content);
    if (!replies.length) throw new ProviderError("No more replies", "other", false);
    return { text: JSON.stringify(replies.shift()), usage: { prompt_tokens: 3, completion_tokens: 4 }, ms: 5 };
  } };
  return { d, provider, calls };
}

test("a short, repetitive script goes through one targeted polish and lands in range with the hook untouched", async () => {
  const polish = { beats: [
    { beat: 2, says: "I chop carrots and onions on the bamboo board, one slice after another, nice and slow." },
    { beat: 3, says: "Now I slice an onion on the same board while you watch the whole counter.", camera: "Creator slices an onion on the board; the phone stays on the counter edge." },
    { beat: 4, says: "I lift the bamboo board with one hand and set it back down, then I wipe the surface clean with a cloth.", camera: "Creator lifts the board, sets it down and wipes it." },
    { beat: 5, says: "Search bamboo cutting board and compare it with the one you use right now.", camera: "Creator holds the board up to the lens." },
  ] };
  const { d, provider, calls } = replay({ polish });
  const b = await generateBrief(BriefInput.parse({ ...d.input }), provider);
  const words = scriptWords(b.script!.beats);
  const { min, max } = wordRange(30);
  assert.ok(words >= min && words <= max, `${words} words, need ${min}-${max}: ${JSON.stringify(b.meta.warnings)}`);
  assert.equal(b.script!.beats[0].says, d.script!.beats[0].says, "the lead hook is unchanged");
  assert.equal(b.meta.stages.polish.attempts, 1);
  assert.equal(calls.length, 8);
  assert.match(calls[6], /Beat 1 is the chosen hook and must not change/);
  assert.match(calls[6], /Add at least 6 words/);
  assert.match(calls[6], /Beat 4 \(15-24s\) has 13 words\. Write 19-24 words/);
  assert.equal(checkScript(b.script!.beats, 30).filter((i) => i.code === "too_short" || i.code === "too_long").length, 0);
});

test("a polish that is worse than the script it replaces is discarded and says so", async () => {
  const worse = { beats: [{ beat: 5, says: "Tap the link in bio, it never slips and it's the best.", camera: "" }] };
  const { d, provider, calls } = replay({ polish: worse, polishTimes: 5 }); // the polish stage is bounded to five attempts
  const b = await generateBrief(BriefInput.parse({ ...d.input }), provider);
  assert.ok(b.meta.warnings.some((w) => /polish: the rewrite was not better/.test(w)), JSON.stringify(b.meta.warnings));
  assert.equal(b.script!.beats[4].says, d.script!.beats[4].says, "the original closing line is kept");
  assert.ok(!/link in bio|never slips/i.test(b.script!.beats.map((x) => x.says).join(" ")));
  assert.equal(calls.length, 13, "3 script + 5 polish attempts, never more, plus one repair attempt that the mock cannot answer");
  assert.ok(b.meta.warnings.some((w) => /^repair: /.test(w)), "the failed repair is reported, not hidden");
});

test("an invented web address is an unsupported CTA, a supplied one is not", () => {
  const close = (says: string) => [beat(0, 3, "Will it fit?"), beat(3, 8, says)];
  assert.ok(checkCta(close("Sign up for free at tallyo.io"), { product_info: "Invoicing app" }).some((i) => i.code === "unsupported_cta" && /tallyo\.io/.test(i.message)));
  assert.deepEqual(checkCta(close("Sign up for free at tallyo.io"), { product_info: "Invoicing app", url: "https://tallyo.io/" }), []);
  assert.ok(checkCta(close("Search the tote. Grab yours before they sell out online."), { product_info: "Tote" }).some((i) => i.code === "unsupported_cta"), "false urgency");
  assert.ok(checkCta(close("Check out the board in my bio."), { product_info: "Board" }).some((i) => i.code === "unsupported_cta"));
  assert.ok(checkCta(close("Tap to see the headphones."), { product_info: "Headphones" }).some((i) => i.code === "unsupported_cta"));
  assert.deepEqual(checkCta([beat(0, 3, "x"), beat(3, 6, "I tap the button on the ear cup."), beat(6, 9, "Search the product name.")], { product_info: "Headphones" }), []);
  assert.deepEqual(checkCta(close("Try the free plan today."), { product_info: "Invoicing app with a free plan" }), []);
});

test("a second angle written beside the strategy is moved inside it, and a missing one is asked for precisely", async () => {
  const d = saved("output-reliability", "minimal");
  const { test_variation, ...strategy } = d.strategy!;
  const research = { product: d.product, evidence: d.evidence, assumptions: d.assumptions };
  const run = async (plan: unknown[]) => {
    const replies: unknown[] = [research, ...plan];
    const calls: string[] = [];
    const provider: Provider = { name: "m", model: "m", async chat(m) {
      calls.push(m.at(-1)!.content);
      if (!replies.length) throw new ProviderError("stop", "other", false);
      return { text: JSON.stringify(replies.shift()), usage: { prompt_tokens: 1, completion_tokens: 1 }, ms: 1 };
    } };
    const b = await generateBrief(BriefInput.parse({ ...d.input }), provider);
    return { b, calls };
  };
  const misplaced = await run([{ audience: d.audience, strategy, test_variation, testing_recommendations: d.testing_recommendations }]);
  assert.equal(misplaced.b.meta.stages.strategy.attempts, 1);
  assert.equal(misplaced.b.strategy!.test_variation, test_variation);
  const omitted = await run([
    { audience: d.audience, strategy, testing_recommendations: d.testing_recommendations },
    { audience: d.audience, strategy: { ...strategy, test_variation }, testing_recommendations: d.testing_recommendations },
  ]);
  assert.equal(omitted.b.meta.stages.strategy.attempts, 2);
  assert.match(omitted.calls[2], /Add the "test_variation" field inside the "strategy" object/);
});
