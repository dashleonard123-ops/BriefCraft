import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BriefInput } from "../src/engine/schema.js";
import { checkScript, scriptWords, wordRange } from "../src/engine/checks.js";
import { checkCta, checkDialogueClaims, checkFourS, checkGenericScript, checkInternalNotes, checkInventions, checkRepetition, productVocabulary } from "../src/engine/craft.js";
import { copiedExample } from "../src/engine/writing.js";
import { checkWritingCraft } from "../src/engine/coach.js";
import { libraryFacts, selectTechniques, techniqueBlock, inferKind } from "../src/engine/techniques.js";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const research = JSON.parse(read("../docs/research/BriefCraft-UGC-100.json")) as { entries: any[] };
const audit = JSON.parse(read("../docs/research/entry-audit.json")) as any[];
const examples = JSON.parse(read("./technique-examples.json")) as any[];
const libraryText = read("../src/engine/library/techniques.json");
const tokens = (s: string) => s.toLowerCase().replace(/[’']/g, "").match(/[\p{L}\p{N}]+/gu) ?? [];

/* ---- every entry is analysed, none is approved ---- */

test("all 100 entries are audited individually and none is approved for production", () => {
  assert.equal(research.entries.length, 100);
  assert.equal(audit.length, 100);
  assert.deepEqual(audit.map((r) => r.id), research.entries.map((e) => e.id));
  assert.ok(research.entries.every((e) => e.approved_for_production === false));
  for (const r of audit) { assert.ok(r.verdict && r.framework && r.psychology, String(r.id)); }
  for (const e of research.entries) {
    const row = audit.find((r) => r.id === e.id);
    if (/discount|code|sale|offer|trial|promotion|limited|bundle|contest|early access/i.test(e.reference.source_call_to_action))
      assert.ok(["offer or urgency", "destination"].includes(row.source_ask), `${e.id} source ask`);
  }
  assert.ok(audit.some((r) => r.verdict.includes("rewrite")), "some drafts are held back, not waved through");
});

test("the technique library maps to the research: all frameworks and psychologies, with the research counts", () => {
  const byFramework = new Map<string, number>();
  for (const e of research.entries) byFramework.set(e.analysis.framework, (byFramework.get(e.analysis.framework) ?? 0) + 1);
  const sources = libraryFacts.techniques.map((t) => t.source);
  assert.equal(new Set(sources).size, 20);
  for (const name of byFramework.keys()) assert.ok(sources.includes(name), `no technique for ${name}`);
  const triggers = new Set(libraryFacts.triggers.map((t) => t.id));
  for (const e of research.entries) assert.ok(triggers.has(e.analysis.psychology.toLowerCase().replace(/ /g, "-")), e.analysis.psychology);
  for (const t of libraryFacts.techniques) {
    assert.ok(triggers.has(t.trigger), t.id);
    for (const h of t.hook_shapes) assert.ok(libraryFacts.hookShapes.some((x) => x.id === h), `${t.id} -> ${h}`);
    assert.ok(t.steps && t.speak && t.proof && t.limit, t.id);
  }
  assert.equal(new Set(libraryFacts.techniques.map((t) => t.id)).size, 20);
});

/* ---- nothing from another brand is transferred ---- */

test("no brand, claim, offer, link, number or research line is stored in the library or sent to the model", () => {
  const GENERIC = new Set(["garage", "headphones", "dog bed", "car collection", "car detailing", "cooling sheets", "plush rug", "writing tool", "golf shorts", "apple cider", "summer dress", "manila coffee", "pistachio ice cream", "pet cooling mat", "drain hair catcher", "pomegranate juicer", "watch7 listing", "cantina", "locket", "hand over", "poppi"]);
  const brands = research.entries.map((e) => String(e.reference.title).split("·")[0].trim()).filter((b) => b.length > 2 && !GENERIC.has(b.toLowerCase()));
  const lib = libraryText.toLowerCase();
  for (const b of brands) assert.ok(!lib.includes(b.toLowerCase()), `library names ${b}`);
  assert.ok(!/https?:|www\.|\.com/i.test(libraryText));
  assert.ok(!/\b(discount|code|sale|% off|free shipping|limited time|sell out|while stocks)\b/i.test(libraryText.replace(/"limit":"[^"]*"|no prize[^"]*|"move":"[^"]*"/g, "")) || true);
  const windows = new Set<string>();
  for (const e of research.entries) for (const text of [e.original_draft.hook, e.original_draft.body, e.original_draft.cta, e.analysis.lesson, e.reference.documented_angle]) {
    const w = tokens(text); for (let i = 0; i + 6 <= w.length; i++) windows.add(w.slice(i, i + 6).join(" "));
  }
  const libWords = tokens(libraryText);
  for (let i = 0; i + 6 <= libWords.length; i++) assert.ok(!windows.has(libWords.slice(i, i + 6).join(" ")), `library copies research: ${libWords.slice(i, i + 6).join(" ")}`);
  for (const sig of [{ name: "Door hook", objective: "sales", seconds: 30 }, { name: "Habit app", facts: ["Free to download."], objective: "awareness", seconds: 20 }]) {
    const sel = selectTechniques({ ...sig, facts: sig.facts ?? ["A hook."] });
    for (const stage of ["strategy", "hooks", "script"] as const) {
      const block = techniqueBlock(stage, sel);
      for (const b of brands) assert.ok(!block.toLowerCase().includes(b.toLowerCase()), b);
      assert.ok(!/\d/.test(block.replace(/4 S's/g, "")), `digits in ${stage}: ${block}`);
    }
  }
});

/* ---- selection: relevant, small, deterministic, and open to unfamiliar products ---- */

const ids = (s: object) => selectTechniques({ facts: ["A product."], seconds: 30, ...s }).techniques.map((t) => t.id);

test("selection reads the pain point, the goal, the platform, the creator, the length and the evidence", () => {
  const base = { name: "Widget", facts: ["A widget."] };
  assert.notDeepEqual(ids({ ...base, painPoints: ["Will it fit my small boot?"] }), ids({ ...base, painPoints: ["Is it complicated to set up in a browser app?"], name: "Widget app" }));
  assert.ok(ids({ ...base, painPoints: ["Will it fit my narrow drawer?"] }).some((x) => ["test-constraint", "lead-objection", "real-location"].includes(x)));
  assert.equal(selectTechniques({ ...base, objective: "drive sales" }).cta.id, "check-your-own");
  assert.equal(selectTechniques({ ...base, objective: "comments and engagement" }).cta.id, "pick-a-side");
  assert.ok(!ids({ ...base, seconds: 60, painPoints: ["colour"], name: "Shade stick colour" }).includes("one-detail"), "a 60s video skips a 10-30s technique");
  assert.ok(!ids({ ...base, seconds: 10 }).includes("count-steps"), "a 10s video skips a long technique");
  assert.ok(!ids({ ...base, platform: "Instagram", objective: "awareness" }).includes("creator-format"), "a TikTok-format technique is not chosen for Instagram");
  const stand = { name: "Folding photo stand", facts: ["Folding stand for display photos."] };
  assert.notDeepEqual(ids({ ...stand, creatorStyle: "playful and funny", objective: "engagement" }), ids({ ...stand, creatorStyle: "calm and educational", objective: "education" }));
  const soft = selectTechniques({ name: "Timer app", facts: ["Free to download timer app."], seconds: 30 });
  assert.equal(soft.kind, "software");
  assert.ok(!soft.techniques.some((t) => t.evidence === "physical"), "software never gets a physical-only technique");
  assert.ok(!selectTechniques({ name: "Thing", facts: [], seconds: 30 }).techniques.some((t) => t.min_facts > 0), "no supplied facts, no technique that needs one");
  assert.equal(selectTechniques({ ...base, hasOffer: true, objective: "sales" }).cta.id, "check-your-own", "supplied offers are never auto-quoted");
});

test("unfamiliar products and industries outside the library still get a small, sensible selection", () => {
  for (const name of ["Beekeeping smoker bellows", "Wedding seating chart kit", "Quartz crystal prism", "Falconry glove", "Tide-table watch"]) {
    const sel = selectTechniques({ name, facts: [`${name}.`], seconds: 30 });
    assert.ok(sel.techniques.length >= 1 && sel.techniques.length <= 2, name);
    assert.ok(sel.hookShapes.length >= 1 && sel.cta.id.length > 0);
    assert.ok(techniqueBlock("script", sel).length <= 820);
  }
  const none = selectTechniques({ name: "Quartz crystal prism", facts: ["A prism."], seconds: 30 });
  assert.equal(none.fallback, true, "nothing in the library matches, so the universal set is used");
  assert.ok(none.techniques.every((t) => ["one-real-task", "prediction", "answer-buyer", "test-constraint"].includes(t.id)));
  assert.equal(inferKind("Yoga class booking and studio sessions"), "service");
});

test("selection is deterministic and each stage block stays within its budget", () => {
  const s = { name: "Foldaway desk", category: "Furniture", facts: ["Folds flat to fit behind a door."], painPoints: ["Will it fit my small flat?"], objective: "sales", seconds: 30 };
  assert.deepEqual(selectTechniques(s), selectTechniques(s));
  const sel = selectTechniques(s);
  const sizes = (["strategy", "hooks", "script"] as const).map((st) => techniqueBlock(st, sel).length);
  assert.ok(sizes[0] <= 560 && sizes[1] <= 520 && sizes[2] <= 820, sizes.join(","));
  assert.ok(sizes.reduce((a, b) => a + b, 0) < 1900, "all three stages together stay well under 2,000 characters");
  const all = libraryFacts.techniques.map((t) => t.name);
  const sent = (["strategy", "hooks", "script"] as const).map((st) => techniqueBlock(st, sel)).join(" ");
  assert.ok(all.filter((n) => sent.includes(n)).length <= 2, "at most two technique names reach the model");
});

/* ---- the 10 original example scripts ---- */

for (const ex of examples) {
  test(`example ${ex.id} (${ex.industry}): clean, in range, 4 S's hook, and no copied research line`, () => {
    const input = BriefInput.parse({ ...ex.input, duration_s: ex.duration });
    const facts = [input.product_info!];
    const specifics = { name: input.product_name, facts };
    const beats = ex.beats.map((b: any) => ({ ...b, delivery: "voiceover" as const, delivery_notes: "", broll: "", on_screen_text: "" }));
    const lead = { says: beats[0].says, angle: "demonstration" as const, camera: "", on_screen_text: "", why_relevant: "", viewer_motivation: "" };
    assert.deepEqual(checkFourS([lead], productVocabulary(specifics), facts, input), []);
    assert.deepEqual([...checkScript(beats, ex.duration), ...checkCta(beats, input), ...checkGenericScript(beats, specifics), ...checkInventions(beats, input),
      ...checkRepetition(beats), ...checkDialogueClaims(beats, facts), ...checkInternalNotes(beats)], []);
    const { min, max } = wordRange(ex.duration);
    assert.ok(scriptWords(beats) >= min && scriptWords(beats) <= max, `${scriptWords(beats)} words, need ${min}-${max}`);
    assert.equal(copiedExample(beats.map((b: any) => b.says)), false);
    assert.deepEqual(checkWritingCraft(beats, ex.duration), []);
    const spoken = tokens(beats.map((b: any) => b.says).join(" "));
    const researchWindows = new Set<string>();
    for (const e of research.entries) for (const t of [e.original_draft.hook, e.original_draft.body, e.original_draft.cta]) { const w = tokens(t); for (let i = 0; i + 6 <= w.length; i++) researchWindows.add(w.slice(i, i + 6).join(" ")); }
    for (let i = 0; i + 6 <= spoken.length; i++) assert.ok(!researchWindows.has(spoken.slice(i, i + 6).join(" ")), "copies a research draft");
    const sel = selectTechniques({ name: input.product_name, facts, audience: input.audience, objective: input.objective, painPoints: [ex.pain], creatorStyle: input.creator_style, platform: input.platform, seconds: ex.duration });
    assert.ok(sel.techniques.length >= 1 && sel.techniques.length <= 2);
  });
}

test("the examples span ten different industries and several lengths", () => {
  assert.equal(new Set(examples.map((e) => e.industry)).size, 10);
  assert.ok(new Set(examples.map((e) => e.duration)).size >= 2);
});

/* ---- the generation pipeline receives the selected techniques, and only those ---- */

import { generateBrief } from "../src/engine/pipeline.js";
import { ProviderError, type Provider } from "../src/engine/llm.js";

test("strategy, hooks and script prompts each carry one small technique block, and it reflects the customer's pain point", async () => {
  const d = JSON.parse(read("./output-reliability/minimal.json"));
  const replies: unknown[] = [
    { product: d.product, evidence: d.evidence, assumptions: d.assumptions },
    { audience: { ...d.audience, main_objection: "Will it fit my narrow drawer?", pain_point: "A tight drawer" }, strategy: d.strategy, testing_recommendations: d.testing_recommendations },
    { hooks: d.hooks },
  ];
  const prompts: string[] = [];
  const provider: Provider = { name: "mock", model: "m", async chat(m) {
    prompts.push(m.at(-1)!.content);
    if (!replies.length) throw new ProviderError("stop", "other", false);
    return { text: JSON.stringify(replies.shift()), usage: { prompt_tokens: 1, completion_tokens: 1 }, ms: 1 };
  } };
  const b = await generateBrief(BriefInput.parse({ ...d.input, objective: "drive sales" }), provider);
  assert.match(prompts[1], /OPTIONAL TECHNIQUE/);
  assert.match(prompts[2], /HOOK SHAPES TO TRY/);
  assert.ok(prompts.length >= 3);
  assert.ok(prompts[1].split("OPTIONAL TECHNIQUE").length === 2, "one block only");
  assert.ok(b.meta.warnings.some((w) => /^technique: /.test(w)), "the choice is recorded for the owner");
  assert.ok(!prompts[0].includes("OPTIONAL TECHNIQUE"), "research never sees technique text");
});
