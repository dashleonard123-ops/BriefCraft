/** Offline tests for the experimental writing voice, the creative editor and the creative-direction cards. No model is called. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { VOICES, VOICE_IDS, CORE_PRINCIPLES, rankVoices, selectVoice, teachingPair, voiceBlock } from "../src/engine/voice/voice.js";
import { AI_AD_LANGUAGE, voiceFlags, voiceMetrics } from "../src/engine/voice/checks.js";
import teaching from "../src/engine/voice/teaching.json" with { type: "json" };
import benchmarks from "../src/engine/voice/benchmarks.json" with { type: "json" };
import { digits, knownNumbers } from "../src/engine/v2/numbers.js";
import { inventedExperience } from "../src/engine/v2/speech.js";
import { criticPrompt, CRITERIA, EDITOR_CRITERIA } from "../src/engine/v2/prompts.js";
import { verifyVerdicts, verdictType, CriticOut } from "../src/engine/v2/critic.js";
import { generateBriefV2 } from "../src/engine/v2/pipeline.js";
import { replayProvider } from "../src/engine/v2/replay.js";
import type { BeatRow } from "../src/engine/v2/checks.js";
import { CASES, KIN, setLine } from "./v2-harness.js";

const laundry = CASES.find((c) => c.id === "laundry")!;
const ctx = (o: object = {}) => ({ kind: "physical" as const, audience: "Anyone", objective: "Consideration", risk: [] as string[], ...o });
const beat = (id: string, says: string, purpose = "proof"): BeatRow => ({ id, start: 0, end: 5, delivery: "to_camera", purpose, says, camera: "", on_screen_text: "", delivery_notes: "" } as BeatRow);

/* ---------------- the voices ---------------- */
test("W1 eight selectable writing approaches, each with moves, things to avoid, and a draft status", () => {
  assert.deepEqual([...VOICE_IDS].sort(), ["calm_recommendation", "casual_conversation", "curious_exploration", "educational_explanation", "energetic_demonstration", "honest_testing", "humorous_observation", "relatable_storytelling"]);
  for (const v of VOICES) { assert.equal(v.reviewStatus, "draft_pending_human_review", v.id); assert.ok(v.does.length >= 3 && v.avoids.length >= 2, v.id); }
});
test("W1 the voice follows the customer's own style wording first, then story shape, motivation, objective, kind and audience", () => {
  const pick = (c: object, id?: string) => selectVoice(ctx(c), id);
  assert.equal(pick({ creatorStyle: "Natural and conversational" }).voice.id, "casual_conversation");
  assert.equal(pick({ creatorStyle: "Energetic and upbeat" }).voice.id, "energetic_demonstration");
  assert.equal(pick({ creatorStyle: "Calm, understated" }).voice.id, "calm_recommendation");
  assert.equal(pick({ creatorStyle: "A bit funny, dry" }).voice.id, "humorous_observation");
  assert.equal(pick({ creatorStyle: "Educational, explain it simply" }).voice.id, "educational_explanation");
  assert.equal(pick({ creatorStyle: "Honest review" }).voice.id, "honest_testing");
  assert.equal(pick({ creatorStyle: "Curious, exploring" }).voice.id, "curious_exploration");
  assert.equal(pick({ creatorStyle: "Relatable everyday story" }).voice.id, "relatable_storytelling");
  assert.equal(pick({ storyShape: "guess_then_reveal", motivationId: "purchase_uncertainty", objective: "Sales" }).voice.id, "honest_testing");
  assert.equal(pick({ storyShape: "first_impression", motivationId: "enjoyment", objective: "Engagement" }).voice.id, "curious_exploration" );
  assert.equal(pick({ kind: "software", objective: "Trials", storyShape: "visual_first" }).voice.id, "energetic_demonstration");
  assert.equal(pick({ audience: "Complete beginners new to this, first time buyers", objective: "Trials", kind: "software" }).voice.id, "educational_explanation");
  assert.equal(pick({}).voice.id, "casual_conversation", "the default when nothing is distinctive");
  assert.ok(pick({ creatorStyle: "calm" }).alternates.length === 2);
  assert.ok(pick({ creatorStyle: "funny" }, "calm_recommendation").voice.id === "calm_recommendation" && pick({}, "calm_recommendation").reasons[0] === "chosen by the customer");
});
test("W1 the product's risk class blocks voices that would imply a result, a joke about health, or hype", () => {
  for (const id of ["humorous_observation", "energetic_demonstration", "relatable_storytelling", "honest_testing"]) assert.ok(!rankVoices(ctx({ risk: ["health"] })).some((r) => r.voice.id === id), id);
  const blocked = selectVoice(ctx({ risk: ["health"], creatorStyle: "funny" }), "humorous_observation");
  assert.notEqual(blocked.voice.id, "humorous_observation"); assert.match(blocked.overridden ?? "", /risk class is blocked/);
  assert.match(selectVoice(ctx(), "not_a_voice").overridden ?? "", /unknown voice/);
  assert.ok(!rankVoices(ctx({ risk: ["children"] })).some((r) => r.voice.id === "humorous_observation"));
  assert.ok(rankVoices(ctx({ risk: ["cleaning"] })).some((r) => r.voice.id === "casual_conversation"));
});
test("W2 the voice block teaches the writing principles and forbids invention, in every voice", () => {
  for (const v of VOICES) {
    const b = voiceBlock(v);
    for (const must of [/contractions/i, /length of your sentences/i, /train of thought/i, /feature .* what the creator does|situation/i, /camera shows it/i, /curiosity/i, /Every beat has a job/i, /Never invent an experience/i, /game-changer/]) assert.match(b, must, `${v.id}: ${must}`);
    assert.ok(b.length / 3.9 < 650, `${v.id}: about ${Math.round(b.length / 3.9)} tokens`);
    assert.ok(!/the listing says/i.test(b.replace(/never as a repeated "the listing says"/i, "")), "no quoted attribution phrase to copy");
  }
  assert.equal(CORE_PRINCIPLES.length, 7);
});

/* ---------------- teaching examples and benchmarks ---------------- */
const unitless = (t: string) => digits(t, knownNumbers("")).match(/\d+(?:\.\d+)?/g) ?? [];
test("W3 twelve unrelated industries of manually written weak-versus-improved dialogue; every improved line uses only its own facts", () => {
  assert.ok(new Set(teaching.examples.map((e) => e.industry)).size >= 12);
  assert.ok(teaching.examples.every((e) => e.origin === "manual" && e.product === "fictional"));
  for (const v of VOICE_IDS) assert.ok(teaching.examples.some((e) => e.voice === v), `${v} has an example`);
  for (const e of teaching.examples) {
    const known = knownNumbers(digits(e.facts.join(" "))); const said = unitless(e.improved);
    for (const n of said) assert.ok(known.has(n) || known.has(String(Number(n))), `${e.id}: improved line says ${n}, which is not in its facts (${e.facts.join("; ")})`);
    assert.deepEqual(inventedExperience(e.improved), [], e.id);
  }
});
test("W3 the voice metrics tell weak from improved: stock language and hype go, rhythm and contractions improve", () => {
  let better = 0;
  for (const e of teaching.examples) {
    const w = voiceMetrics(e.weak), i = voiceMetrics(e.improved);
    assert.ok(w.aiLanguage + w.hype >= 1, `${e.id}: the weak line should show stock language`);
    assert.equal(i.aiLanguage + i.hype + i.slang, 0, `${e.id}: improved line must be clean`);
    if (i.contractionRate >= w.contractionRate && i.sentences >= w.sentences) better++;
  }
  assert.ok(better >= 10, `${better} of ${teaching.examples.length} improve on contractions and rhythm`);
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  assert.ok(mean(teaching.examples.map((e) => voiceMetrics(e.improved).contractionRate)) > mean(teaching.examples.map((e) => voiceMetrics(e.weak).contractionRate)));
});
test("W3 real model-generated excerpts are verbatim from the preserved pilot files and are labelled as such; the rewrites are manual", () => {
  assert.ok(teaching.modelGenerated.length >= 5);
  for (const r of teaching.modelGenerated) {
    const o = JSON.parse(JSON.parse(readFileSync(r.source, "utf8")).text) as { beats: { id: string; says: string }[] };
    assert.equal(o.beats.find((b) => b.id === r.beat)!.says, r.text, `${r.id} is not verbatim from ${r.source}`);
    if ("manual_rewrite" in r) { const known = knownNumbers(digits((r.facts as string[]).join(" "))); for (const n of unitless(r.manual_rewrite as string)) assert.ok(known.has(n) || known.has(String(Number(n))), `${r.id}: ${n}`); assert.deepEqual(inventedExperience(r.manual_rewrite as string), []); }
  }
  const bad = teaching.modelGenerated.filter((r) => !("positive" in r));
  const metrics = bad.map((r) => voiceMetrics(r.text));
  assert.ok(metrics.filter((m) => m.listingIndex >= 1).length >= bad.length - 1, "most weak real lines read like the listing");
  const good = teaching.modelGenerated.find((r) => "positive" in r)!; assert.equal(voiceMetrics(good.text).listingIndex <= 2, true);
});
test("W3 benchmarks stay separate from teaching: no benchmark line is in the teaching file, and no prompt ever carries one", async () => {
  const lines: string[] = [];
  for (const b of benchmarks.benchmarks) {
    if (b.file.endsWith("BC-BATCH-001.json")) for (const e of JSON.parse(readFileSync(b.file, "utf8")).exemplars) lines.push(...e.script.split(/(?<=[.?!])\s+/));
    else lines.push(...(JSON.parse(readFileSync(b.file, "utf8")).beats as { says: string }[]).map((x) => x.says).filter(Boolean));
  }
  assert.ok(lines.length > 40);
  const teachingText = JSON.stringify(teaching).toLowerCase();
  for (const l of lines.filter((x) => x.split(/\s+/).length >= 5)) assert.ok(!teachingText.includes(l.toLowerCase().replace(/[“”]/g, '"')), `a benchmark line is in the teaching file: ${l}`);
  const fx: any = laundry.script(); const rp = replayProvider(fx, { missing: "unavailable" });
  await generateBriefV2({ ...laundry.input, market: "AU" }, rp.provider, () => {}, { fetchPage: async () => laundry.page, voice: true, editor: true, direction: true, research: { experimental: true } });
  const all = rp.seen.map((s) => s.prompt).join("\n").toLowerCase();
  for (const l of lines.filter((x) => x.split(/\s+/).length >= 5)) assert.ok(!all.includes(l.toLowerCase()), `a benchmark line reached a prompt: ${l}`);
  assert.equal((benchmarks as { neverShownToModels: boolean }).neverShownToModels, true);
});

/* ---------------- voice checks ---------------- */
test("W4 voice flags: stock language, hype, forced slang, flat rhythm, listing heavy and bare figures are named with the words quoted", () => {
  const code = (rows: BeatRow[], o = {}) => voiceFlags(rows, o).map((f) => f.code);
  assert.ok(code([beat("B2", "This seamless formula is a game-changer.")]).includes("ai_ad_language"));
  assert.ok(code([beat("B2", "I am obsessed, it's amazing!")]).includes("forced_enthusiasm"));
  assert.ok(code([beat("B2", "Okay no cap, this is bussin.")]).includes("forced_slang"));
  assert.ok(!code([beat("B2", "Okay no cap, this is bussin.")], { allowSlang: true }).includes("forced_slang"), "the customer asked for slang");
  assert.ok(code([beat("B2", "It is 35 millilitres. It is a big bottle. It is for one load. It is plant based. It is quite nice.")]).includes("flat_rhythm"));
  assert.ok(code([beat("B2", "It holds 1050 millilitres. It uses 35 millilitres. It says 30 washes."), beat("B3", "1050 divided by 35 equals 30. The listing says approximately 30 washes. The label says 35 millilitres.")]).includes("listing_heavy"));
  const bare = voiceFlags([beat("B3", "It holds 1050 millilitres.")]);
  assert.equal(bare.find((f) => f.code === "feature_without_situation")?.quote, "It holds 1050 millilitres.");
  assert.ok(!code([beat("B3", "It holds 1050 millilitres, so I'm putting 35 on a jug first.")]).includes("feature_without_situation"));
  assert.ok(AI_AD_LANGUAGE.test("whether you're a student"));
});
test("W4 energetic voice allows a single exclamation but not stacked ones; other voices allow none", () => {
  assert.ok(!voiceFlags([beat("B2", "Drag it in!")], { voiceId: "energetic_demonstration" }).some((f) => f.code === "forced_enthusiasm"));
  assert.ok(voiceFlags([beat("B2", "Drag it in!!")], { voiceId: "energetic_demonstration" }).some((f) => f.code === "forced_enthusiasm"));
  assert.ok(voiceFlags([beat("B2", "Drag it in!")], { voiceId: "casual_conversation" }).some((f) => f.code === "forced_enthusiasm"));
});

/* ---------------- the pipeline ---------------- */
async function run(opts: object, mutate?: (fx: any) => void) {
  const fx: any = laundry.script(); mutate?.(fx);
  const rp = replayProvider({ rewrite: (_n: number, p: string) => ({ beats: [] }), ...fx }, { missing: "unavailable" });
  const brief: any = await generateBriefV2({ ...laundry.input, market: "AU" }, rp.provider, () => {}, { fetchPage: async () => laundry.page, ...opts });
  return { brief, rp };
}
test("W5 default engine unchanged: with every experimental option off the prompts and the result are identical", async () => {
  const a = await run({}); const b = await run({ voice: false, editor: false, direction: false, research: false });
  assert.deepEqual(a.rp.seen.map((s) => s.prompt), b.rp.seen.map((s) => s.prompt));
  assert.equal(JSON.stringify(a.brief.script.beats.map((x: any) => x.says)), JSON.stringify(b.brief.script.beats.map((x: any) => x.says)));
  for (const k of ["voice", "editor", "direction", "research"]) assert.equal(a.brief.meta.v2[k], undefined, k);
  const w = a.rp.seen.find((s) => s.stage === "write")!.prompt;
  assert.ok(!/VOICE:/.test(w) && /lightly attributed/.test(w) && !/SHOTS \(filming instructions/.test(a.rp.seen.find((s) => s.stage === "edit")!.prompt));
  assert.equal(a.brief.meta.v2.calls.length, 4);
});
test("W5 voice mode: the writer prompt carries the voice and drops the quoted attribution template; four calls; recorded as experimental", async () => {
  const { brief, rp } = await run({ voice: true });
  const w = rp.seen.find((s) => s.stage === "write")!.prompt;
  assert.match(w, /VOICE: /); assert.match(w, /Never invent an experience/); assert.ok(!/lightly attributed \("the listing says/.test(w));
  assert.equal(brief.meta.v2.voice.status, "experimental"); assert.ok(brief.meta.v2.voice.id && brief.meta.v2.voice.reasons.length);
  assert.ok(brief.meta.warnings.some((x: string) => /Experimental writing voice/.test(x)));
  assert.equal(brief.meta.v2.calls.length, 4);
  const forced = await run({ voice: { id: "calm_recommendation" } }); assert.equal(forced.brief.meta.v2.voice.id, "calm_recommendation");
  const styled = await run({ voice: true }, undefined); assert.ok(VOICE_IDS.includes(styled.brief.meta.v2.voice.id));
});
test("W5 voice mode flags weak writing in the real pipeline, with the words quoted, and never touches the factual checks", async () => {
  const plain = await run({ voice: true });
  const weak = await run({ voice: true }, (fx) => { fx.write.beats.find((b: any) => b.id === "B2" || /setup/.test(b.purpose ?? "")).says = "This seamless, game-changing formula unlocks effortless laundry."; });
  const codes = (b: any) => b.meta.v2.flags.map((f: any) => f.code);
  assert.ok(codes(weak.brief).includes("ai_ad_language")); assert.ok(!codes(plain.brief).includes("ai_ad_language"));
  const quoted = weak.brief.meta.v2.flags.find((f: any) => f.code === "ai_ad_language"); assert.ok(quoted.quote && quoted.text.includes(quoted.quote));
  const voiceCodes = ["ai_ad_language", "forced_enthusiasm", "forced_slang", "flat_rhythm", "listing_heavy", "feature_without_situation"];
  assert.ok(weak.brief.meta.v2.flags.filter((f: any) => voiceCodes.includes(f.code)).every((f: any) => f.kind === "creative" && f.severity === "review"), "voice findings are creative suggestions, never blockers");
  assert.deepEqual(codes(plain.brief).filter((c: string) => ["ai_ad_language", "forced_enthusiasm", "forced_slang"].includes(c)), [], "a script with no stock language, hype or slang gets none of those findings");
});

/* ---------------- the creative editor ---------------- */
test("E1 the editor asks twelve creative questions and one factual one, in the same single call, and shows the filming instructions", () => {
  assert.equal(EDITOR_CRITERIA.length, 13); assert.equal(CRITERIA.length, 10);
  for (const want of ["natural_delivery", "emotional_relevance", "viewer_motivation", "story_progression", "hook_payoff", "authenticity", "product_integration", "demonstration_quality", "feature_list", "originality", "cta_relevance", "commercial_usefulness", "benefits_supported"]) assert.ok(EDITOR_CRITERIA.some(([id]) => id === want), want);
  const base = { concept: KIN.direct.concepts[0] as any, hooks: ["h"], beats: [], metrics: {}, findings: [], card: "c", objective: "o", destination: "d" };
  const off = criticPrompt(base); const on = criticPrompt({ ...base, editor: { shots: [{ id: "S1", text: "Pour into a jug" }], motivation: "simplicity", viewerMoment: "Ever unsure?", shape: "moment_first", voice: "Casual conversation" } });
  assert.ok(!/natural_delivery/.test(off) && /hook_curiosity/.test(off) && /For each question give "pass", "weak" or "fail"\. "quote" is words copied/.test(off), "the default prompt is untouched");
  assert.match(on, /natural_delivery/); assert.match(on, /SHOTS \(filming instructions/); assert.match(on, /at least two consecutive words/); assert.match(on, /subjective suggestions/); assert.match(on, /CREATIVE INTENT/);
});
test("E2 criticisms must quote specific dialogue or a filming instruction; vague, one-word and invented quotes are discarded; factual and creative are separated by code", () => {
  const texts = [{ target: "B2", text: "The listing says it never needs more than 35 millilitres." }, { target: "S1", text: "Wide shot of the bench, bottle in the middle" }];
  const v = (criterion: string, quote: string, extra = {}) => ({ criterion, verdict: "weak" as const, quote, reason: "r", fix_hint: "f", evidence: [], missing: "", ...extra });
  const r = verifyVerdicts([v("natural_delivery", "never needs more than"), v("demonstration_quality", "Wide shot of the bench"), v("originality", "bench"), v("authenticity", ""), v("feature_list", "a sentence that is nowhere in the script")], texts, { minQuoteWords: 2 });
  assert.deepEqual(r.kept.map((x) => x.criterion), ["natural_delivery", "demonstration_quality"]);
  assert.equal((r.kept[1] as any).target, "S1", "a filming instruction can be quoted");
  assert.ok(r.why.some((w) => /does not quote specific dialogue or a filming instruction/.test(w)) && r.why.some((w) => /quote is not in the script/.test(w)));
  assert.equal(verdictType("benefits_supported"), "factual"); for (const [id] of EDITOR_CRITERIA.filter(([i]) => i !== "benefits_supported")) assert.equal(verdictType(id), "creative", id);
  assert.ok(CriticOut.safeParse({ verdicts: [{ criterion: "natural_delivery", verdict: "weak" }] }).success && CriticOut.safeParse({ verdicts: [{ criterion: "hook_curiosity", verdict: "pass" }] }).success);
});
test("E3 in the pipeline: still one review call; factual and creative findings are kept apart; the editor's wording never reaches the customer", async () => {
  const edit = (fx: any) => {
    const b2 = fx.write.beats.find((b: any) => b.says && b.purpose !== "hook" && b.id !== "B1") ?? fx.write.beats[1];
    fx.edit = { verdicts: [
      { criterion: "natural_delivery", verdict: "weak", quote: b2.says.split(" ").slice(0, 3).join(" "), reason: "stiff", fix_hint: "SECRET-EDITOR-WORDING try a contraction" },
      { criterion: "demonstration_quality", verdict: "weak", quote: "NOT IN ANY SHOT AT ALL", reason: "vague", fix_hint: "x" },
      { criterion: "originality", verdict: "weak", quote: "", reason: "generic", fix_hint: "y" },
      { criterion: "benefits_supported", verdict: "weak", quote: b2.says.split(" ").slice(0, 3).join(" "), reason: "maybe", fix_hint: "z", evidence: ["c3"], missing: "" },
      { criterion: "hook_payoff", verdict: "pass", quote: "", reason: "", fix_hint: "" },
    ] };
  };
  const { brief, rp } = await run({ editor: true }, edit);
  assert.equal(rp.seen.filter((s) => s.stage === "edit").length, 1);
  assert.equal(brief.meta.v2.calls.length, 4);
  const ed = brief.meta.v2.editor;
  assert.equal(ed.status, "experimental"); assert.equal(ed.asked, 13);
  assert.deepEqual(ed.suggestions.map((x: any) => x.criterion), ["natural_delivery"]); assert.deepEqual(ed.factual.map((x: any) => x.criterion), ["benefits_supported"]);
  assert.equal(brief.meta.v2.critic.discarded >= 2, true);
  const fl = brief.meta.v2.flags;
  assert.ok(fl.some((f: any) => f.code === "editor_factual" && f.kind === "factual")); assert.ok(fl.some((f: any) => f.code === "critic_weak" && f.kind === "creative"));
  assert.ok(!JSON.stringify(brief.meta.visible_flags ?? brief.meta.blockers ?? []).includes("SECRET-EDITOR-WORDING") && !fl.some((f: any) => f.text.includes("SECRET-EDITOR-WORDING")));
  assert.ok(ed.suggestions[0].fix_hint.includes("SECRET"), "kept internally for the person reviewing");
});
test("E4 all experimental modes together stay inside the call budget: four calls clean, never more than six", async () => {
  const { brief } = await run({ voice: true, editor: true, direction: true, research: { experimental: true } });
  assert.ok(brief.meta.v2.calls.length >= 4 && brief.meta.v2.calls.length <= 6, String(brief.meta.v2.calls.length));
  assert.ok(brief.meta.v2.voice && brief.meta.v2.research.mode === "experimental");
});
