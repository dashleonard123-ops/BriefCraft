import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkCta, checkGenericScript, checkHookPayoffs, checkInternalNotes, checkRepetition, checkRewrite, contentStems } from "../src/engine/craft.js";
import { checkScript, scriptWords } from "../src/engine/checks.js";
import { generateBrief, isComplete } from "../src/engine/pipeline.js";
import { reviewIssues } from "../src/engine/studio.js";
import { BriefInput, ScriptOut, type Brief } from "../src/engine/schema.js";
import { ProviderError, type Provider } from "../src/engine/llm.js";
import { scoreBrief } from "./check.js";

const saved = (n: string) => JSON.parse(readFileSync(new URL(`./output/${n}.json`, import.meta.url), "utf8")) as Brief;
const beat = (start: number, end: number, says: string) => ({ start, end, says, delivery: "to_camera" as const, camera: "Hold the board", on_screen_text: "", broll: "", delivery_notes: "" });
const plainInput = { product_info: "Bamboo cutting board. Juice groove. Rubber feet." };
const hook = (says: string, camera: string) => ({ angle: "problem" as "problem" | "comparison" | "curiosity" | "demonstration" | "social_proof_or_question", says, camera, on_screen_text: "Test", why_relevant: "x", viewer_motivation: "y" });
const shot = (n: number, t: string, action: string) => ({ n, timestamp: t, duration_s: 3, purpose: action, framing: "", angle: "", action, product_placement: "", lighting: "", props: [], movement: "", edit_note: "", audio: "" });

test("minimal.json passes the length floor but fails repetition, as it should", () => {
  const b = saved("minimal");
  assert.equal(scriptWords(b.script!.beats), 58);
  assert.equal(Math.ceil(30 * 2.2 * 0.85), 57);
  const codes = checkScript(b.script!.beats, 30).map(i => i.code);
  assert.ok(!codes.includes("too_short"), "58 words clears the 57-word minimum");
  const rep = checkRepetition(b.script!.beats);
  assert.ok(rep.some(i => i.code === "paraphrase_repeat" && /Beat 4 restates beat 3/.test(i.message)));
  assert.ok(scoreBrief(b).checks.some(([name, ok]) => name.includes("repeated") && !ok));
});

test("paraphrased and folded-in repetition is caught, genuine progression is not", () => {
  assert.ok(checkRepetition([beat(0, 3, "I couldn't focus at all."), beat(3, 6, "I couldn't concentrate at all.")]).length > 0);
  assert.ok(checkRepetition([beat(0, 3, "Ten minutes of charging gives about four hours."), beat(3, 6, "Four hours from ten minutes of charging.")]).length > 0);
  assert.equal(checkRepetition([beat(0, 3, "My old plate slides when I chop carrots."), beat(3, 7, "So I switched to this bamboo board."), beat(7, 12, "Watch the rubber feet grip the counter.")]).length, 0);
  assert.deepEqual([...contentStems("The mugs were leaking")].sort(), ["leak", "mug"]);
});

test("an unsupported CTA is flagged, a supplied destination is allowed, and notes never sit in dialogue", () => {
  const close = (says: string) => [beat(0, 3, "Does it really stay put?"), beat(3, 6, says)];
  assert.ok(checkCta(close("Tap the link in bio."), plainInput).some(i => i.code === "unsupported_cta"));
  assert.ok(checkCta(close("Tap to shop it now."), plainInput).some(i => i.code === "unsupported_cta"));
  assert.ok(checkCta(close("Use code BOARD10."), plainInput).some(i => i.code === "unsupported_cta"));
  assert.deepEqual(checkCta(close("Tap the link in bio."), { ...plainInput, notes: "CTA: link in bio" }), []);
  assert.deepEqual(checkCta(close("Search the board's name and compare."), plainInput), []);
  assert.ok(checkCta(close("It dries fast."), plainInput).some(i => i.code === "missing_cta"));
  const noted = close("Check it out, link in bio, creator to confirm.");
  assert.ok(checkInternalNotes(noted).some(i => i.code === "internal_note_in_dialogue"));
  assert.ok(checkInternalNotes(close("Try it [link TBC].")).length > 0);
  assert.deepEqual(checkInternalNotes(close("Try it on your own counter.")), []);
});

test("compliance rewrites keep timing, the closing CTA and the story", () => {
  const before = [beat(0, 3, "Will this mug leak upside down?"), beat(3, 8, "Lock the lid and turn it over."), beat(8, 12, "Check the sage one if you commute.")];
  const withFix = (i: number, says: string) => before.map((b, k) => k === i ? { ...b, says } : b);
  assert.deepEqual(checkRewrite(before, withFix(1, "Lock the lid and tip it over."), plainInput), []);
  assert.ok(checkRewrite(before, withFix(2, "Available in sage, black and sand."), plainInput).some(i => i.code === "rewrite_cta_lost"));
  assert.ok(checkRewrite(before, withFix(1, "Lock the lid and turn it over. Lock the lid and turn it over now."), plainInput).some(i => i.code === "rewrite_length"));
  assert.ok(checkRewrite(before, withFix(2, "Check the sage one, creator to confirm."), plainInput).some(i => i.code === "internal_note_in_dialogue"));
  assert.ok(checkRewrite(before, withFix(1, "Will this mug leak upside down today?"), plainInput).some(i => i.code === "paraphrase_repeat"));
  assert.ok(checkRewrite(before, before.map(b => ({ ...b, end: b.end + 1 })), plainInput).some(i => i.code === "rewrite_timing"));
  assert.ok(checkRewrite(before, before.slice(0, 2), plainInput).some(i => i.code === "rewrite_structure"));
});

test("every hook needs an on-camera action, provable proof and a payoff in the body", () => {
  const body = [beat(0, 3, "Will it slide?"), beat(3, 8, "Watch me chop carrots on the bamboo board.")];
  const shots = [shot(1, "0-3s", "Hold the board over the counter"), shot(2, "3-8s", "Chop carrots on the bamboo board")];
  const good = [hook("Will this board slide?", "Creator sets the board on a wet counter and pushes it")];
  assert.deepEqual(checkHookPayoffs(good, body, shots, "Chop carrots on the board"), []);
  assert.ok(checkHookPayoffs([hook("Will this board slide?", "A plain white wall")], body, shots).some(i => i.code === "hook_no_demo"));
  assert.ok(checkHookPayoffs([hook("Imagine the perfect kitchen", "Imagine a calm kitchen")], body, shots).some(i => i.code === "hook_unfilmable"));
  assert.ok(checkHookPayoffs([hook("Is this worth thirty dollars?", "Creator holds a receipt")], body, shots).some(i => i.code === "hook_no_payoff"));
  const mic = [hook("I turned noise cancelling on", "Creator holds the phone so the mic records the train, then switches noise cancelling on")];
  const anc = checkHookPayoffs(mic, [beat(0, 3, "x"), beat(3, 8, "Noise cancelling on the train")], [shot(1, "0-3s", "Press the noise cancelling button")], "Phone mic records the noise drop");
  assert.ok(anc.some(i => i.code === "hook_unprovable"));
  assert.ok(anc.some(i => i.code === "proof_unprovable"));
  const saveBrief = saved("headphones");
  assert.ok(checkHookPayoffs(saveBrief.hooks!, saveBrief.script!.beats, saveBrief.shots!, saveBrief.strategy!.visual_proof).some(i => i.code === "proof_unprovable"));
});

test("a script another product could reuse is flagged, a specific one is not", () => {
  const spec = { name: "Bamboo cutting board", facts: ["Juice groove around the edge", "Rubber feet", "Bamboo, 14 inches"], proof: "Chop carrots with the rubber feet on a wet counter" };
  const generic = [beat(0, 3, "Does this really work?"), beat(3, 8, "I've been using it every day and it's so good."), beat(8, 12, "It's exactly what I needed."), beat(12, 15, "You have to try it.")];
  assert.ok(checkGenericScript(generic, spec).some(i => i.code === "generic_script"));
  const specific = [beat(0, 3, "Will this board slide?"), beat(3, 8, "I chop carrots on the wet counter and the rubber feet grip."), beat(8, 12, "The juice groove catches the carrot water."), beat(12, 15, "Search the bamboo board and compare.")];
  assert.deepEqual(checkGenericScript(specific, spec), []);
  assert.ok(checkGenericScript([beat(0, 3, "Does it slide?"), beat(3, 8, "I couldn't focus at all."), beat(8, 12, "Use the rubber feet.")], spec).length > 0);
});

test("the saved briefs are scored on the new checks", () => {
  const names = ["No repeated or paraphrased dialogue", "Closing CTA is supported and clean", "Every hook can be shown and paid off", "Script is specific to this product"];
  for (const n of ["headphones", "minimal", "saas", "serum", "tote", "travel-mug"])
    for (const name of names) assert.ok(scoreBrief(saved(n)).checks.some(([c]) => c === name), `${n}: ${name}`);
  const failing = (n: string, name: string) => scoreBrief(saved(n)).checks.find(([c]) => c === name)![1] === false;
  assert.ok(failing("tote", "Closing CTA is supported and clean"));
  assert.ok(failing("saas", "Closing CTA is supported and clean"));
  assert.ok(failing("travel-mug", "Closing CTA is supported and clean"));
  assert.ok(failing("headphones", "Every hook can be shown and paid off"));
  assert.ok(reviewIssues(saved("tote")).some(m => /Tap to shop/.test(m)));
});

/* ---- the pipeline repairs the script stage and keeps the customer input simple ---- */

const input = BriefInput.parse({ product_info: "Yellow canvas tote. Open top.", duration_s: 20 });
test("a URL and a short description are the only inputs needed", () => {
  const parsed = BriefInput.parse({ url: "https://example.com/tote", product_info: "Yellow canvas tote." });
  assert.equal(parsed.platform, "TikTok");
  assert.equal(parsed.duration_s, 40);
  assert.equal(parsed.market, "US");
});

test("a closing CTA the customer never supplied is repaired in the script stage and never left in the dialogue", async () => {
  const mk = (closing: string) => {
    const hooks = [["demonstration", "Will this tote fit my sketchbook?"], ["problem", "Sketchbook sticking out of my bag?"], ["comparison", "Tall sketchbook or wide tote?"], ["curiosity", "Where do the corners land in the tote?"], ["social_proof_or_question", "Does an open top help?"]]
      .map(([angle, says]) => hook(says, "Hold the sketchbook above the tote and lower it in")).map((h, i) => ({ ...h, angle: ["demonstration", "problem", "comparison", "curiosity", "social_proof_or_question"][i] }));
    const lines = [hooks[0].says, "This is the sketchbook I carry to class.", "I'll lower it straight through the open top of the tote.", "Here's where the corners sit against the canvas edge.", closing];
    const ends = [3, 7, 11, 16, 20];
    const beats = lines.map((says, i) => ({ start: ends[i - 1] ?? 0, end: ends[i], says, delivery: "voiceover", camera: i === 0 ? hooks[0].camera : "Lower the sketchbook into the tote", on_screen_text: i === 0 ? "Test" : "Fit test" }));
    const shots = beats.map((x, i) => ({ n: i + 1, timestamp: `${x.start}-${x.end}s`, duration_s: x.end - x.start, purpose: "Lower the sketchbook into the tote", framing: "Close", angle: "Overhead", action: "Lower the sketchbook into the tote", product_placement: "Centre", lighting: "Window", movement: "Still", audio: "Voiceover" }));
    return { hooks, script: ScriptOut.parse({ beats, shots, filming_checklist: ["Lens wiped", "Lock focus", "Frame test", "Record voiceover"] }) };
  };
  const bad = mk("Tap to shop the tote, link in bio, creator to confirm.");
  const good = mk("Try your own sketchbook and compare the fit.");
  const fact = { id: "e1", fact: "Open top", excerpt: "Open top", source: "user input", label: "customer_supplied" as const };
  const claim = { wording: "Open top", evidence_ids: ["e1"], status: "customer_supplied" as const, qualification: "" };
  const blank = { wording: "", evidence_ids: [], status: "needs_confirmation", qualification: "Check" };
  const list = ["Check lighting", "Lock focus", "Frame test", "Record voiceover"];
  const replies = [
    { product: { name: "Yellow canvas tote", category: "Bag", summary: "Open tote" }, evidence: [fact], assumptions: [] },
    { audience: { primary_viewer: "Student", situation: "Art class", pain_point: "Fit", desired_outcome: "Carry book", main_objection: "Size" },
      strategy: { concept: "Sketchbook fit test", supporting_feature: "Open top", visual_proof: "Lower the sketchbook into the tote", emotional_motivation: "Confidence", angle: "Demo", rationale: "Hypothesis", cta: "Try your own book", test_variation: "Straps" }, testing_recommendations: ["Two openings"] },
    { hooks: good.hooks },
    { beats: bad.script.beats, shots: bad.script.shots, filming_checklist: bad.script.filming_checklist },
    { beats: good.script.beats, shots: good.script.shots, filming_checklist: good.script.filming_checklist },
    { claims: [claim, blank, blank], creator_guidance: { dos: list, donts: list, can_adapt: ["Setup"] }, compliance: { disclosure: "Confirm with brand", flags: [] }, script_fixes: [] },
  ];
  const calls: string[] = [];
  const provider: Provider = { name: "mock", model: "offline", async chat(m) {
    calls.push(m.at(-1)!.content);
    if (!replies.length) throw new ProviderError("No more replies", "other", false);
    return { text: JSON.stringify(replies.shift()), usage: { prompt_tokens: 1, completion_tokens: 1 } };
  } };
  const brief = await generateBrief(input, provider);
  assert.equal(isComplete(brief), true, JSON.stringify(brief.meta.warnings));
  assert.equal(calls.length, 6, "one script repair, nothing else");
  assert.match(calls[4], /link in bio|creator to confirm|unsupported|supplied/i);
  const spoken = brief.script!.beats.map(b => b.says).join(" ");
  assert.doesNotMatch(spoken, /link in bio|tap to shop|creator to confirm/i);
  assert.equal(brief.script!.beats.at(-1)!.says, "Try your own sketchbook and compare the fit.");
});
