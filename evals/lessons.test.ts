import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BriefInput } from "../src/engine/schema.js";
import { checkScript, scriptWords, wordRange } from "../src/engine/checks.js";
import { checkCta, checkDialogueClaims, checkFourS, checkGenericScript, checkInternalNotes, checkInventions, checkRepetition, classifyLine, fourSPasses, fourS, productVocabulary } from "../src/engine/craft.js";
import { copiedExample, lessons } from "../src/engine/writing.js";
import { craftBlock, craftLessons, craftPhrases, selectCraft } from "../src/engine/lessons.js";
import { checkWritingCraft } from "../src/engine/coach.js";
import { hooksPrompt, scriptPrompt } from "../src/engine/prompts.js";

const showcase = JSON.parse(readFileSync(new URL("./showcase.json", import.meta.url), "utf8")) as { id: string; input: unknown; beats: { start: number; end: number; says: string; camera: string; device: string }[] }[];
const EVAL_PRODUCTS = /clip.?light|pawpal|spiceberry|flatsip|pocketplan|nightowl|tote|travel mug|serum|headphones|cutting board|bamboo|invoic/i;

/* ---- the lesson bank itself ---- */

test("every excellent example is clean under BriefCraft's own checks, so no lesson teaches an invention", () => {
  for (const l of craftLessons) {
    const input = { product_info: l.facts.join(" ") };
    const lines = l.excellent.split(/\s{2,}|\n/).map((x) => x.replace(/^(Calm brand|Playful brand):\s*/, "")).filter(Boolean);
    assert.deepEqual(checkInventions(lines.map((says) => ({ says })), input), [], `${l.id}: ${l.excellent}`);
    for (const line of lines)
      for (const c of classifyLine(line, [...l.facts], input))
        assert.ok(!["unsupported_result", "invented_experience"].includes(c.kind), `${l.id}: "${c.sentence}" is ${c.kind}`);
  }
});

test("every hook lesson's excellent line passes the 4 S's for its own product", () => {
  for (const l of craftLessons.filter((x) => x.skill === "hook")) {
    const vocab = productVocabulary({ name: l.product, facts: [...l.facts] });
    const f = fourS(l.excellent, vocab);
    assert.ok(fourSPasses(f), `${l.id}: ${l.excellent} -> ${f.reasons.join("; ")}`);
    assert.ok(l.excellent.split(/\s+/).length <= 8, l.id);
  }
});

test("each lesson shows poor, average and excellent versions, explains why, and is about an unrelated product", () => {
  assert.ok(craftLessons.length >= 15);
  assert.equal(new Set(craftLessons.map((l) => l.id)).size, craftLessons.length);
  for (const l of craftLessons) {
    assert.ok(l.poor && l.average && l.excellent && l.why.length > 40 && l.rule.length > 20, l.id);
    assert.notEqual(l.poor, l.excellent);
    assert.ok(!EVAL_PRODUCTS.test(`${l.product} ${l.excellent} ${l.poor} ${l.average}`), `${l.id} borrows an evaluation product`);
  }
  const skills = new Set(craftLessons.map((l) => l.skill));
  for (const s of ["hook", "psychology", "dialogue", "open_loop", "emotion", "selling_angle", "objection", "demonstration", "cta", "voice", "retention"])
    assert.ok(skills.has(s as never), `missing skill ${s}`);
});

/* ---- selection: only the relevant few, never everything ---- */

test("hooks get at most two lessons and the script at most three, never the whole bank", () => {
  const ctx = { name: "Foldaway Desk", category: "Furniture", facts: ["Folds flat to fit behind a door."], angle: "demonstration", concept: "fit test", objection: "Will it fit my small flat?", objective: "purchase" };
  const h = selectCraft("hooks", ctx), s = selectCraft("script", ctx);
  assert.ok(h.length >= 1 && h.length <= 2);
  assert.ok(s.length >= 2 && s.length <= 3);
  assert.equal(new Set([...h, ...s].map((l) => l.id)).size, h.length + s.length - h.filter((x) => s.includes(x)).length);
  assert.ok(craftBlock(s).length < 1800, `script coaching is ${craftBlock(s).length} characters`);
  assert.ok(craftBlock(h).length < 1100);
});

test("different products and goals select different lessons", () => {
  const ids = (ctx: object) => selectCraft("script", ctx).map((l) => l.id).join(",");
  const a = ids({ name: "Door hook", objection: "Will it fit my door frame?", objective: "purchase" });
  const b = ids({ name: "Budget app", facts: ["Free to download."], objection: "Is setup complicated?", objective: "awareness" });
  const c = ids({ name: "Bedside lamp", angle: "story: a quiet night routine", objective: "awareness" });
  assert.equal(new Set([a, b, c]).size, 3, `${a} | ${b} | ${c}`);
  assert.match(a, /objection-fit/);
  assert.match(b, /objection-effort/);
  assert.match(c, /emotion-staged-moment/);
  assert.match(selectCraft("script", { name: "Pen", brandVoice: "playful and dry" }).map((l) => l.id).join(","), /voice-match/);
  assert.match(selectCraft("script", { name: "Soap", offer: "free sample", objective: "purchase" }).map((l) => l.id).join(","), /cta-supplied/);
});

test("selection is deterministic and a missing context still returns something small", () => {
  assert.deepEqual(selectCraft("script", {}).map((l) => l.id), selectCraft("script", {}).map((l) => l.id));
  assert.ok(selectCraft("script", {}).length <= 3 && selectCraft("hooks", {}).length >= 1);
});

test("the prompt carries only the selected rule, one weak line and one strong line, never the explanation", () => {
  const picked = selectCraft("script", { name: "Door hook", objection: "fit" });
  const block = craftBlock(picked);
  for (const l of picked) { assert.ok(block.includes(l.rule)); assert.ok(!block.includes(l.why)); assert.ok(!block.includes(l.average)); }
  const prompt = scriptPrompt("ctx", {}, {}, {}, 30, [], "", block);
  assert.ok(prompt.includes("CRAFT COACHING"));
  assert.ok(craftLessons.filter((l) => !picked.includes(l)).every((l) => !prompt.includes(l.excellent)), "no unselected lesson leaks in");
  assert.ok(hooksPrompt("ctx", {}, {}, craftBlock(selectCraft("hooks", { name: "Mat" }))).includes("CRAFT COACHING"));
  assert.ok(!hooksPrompt("ctx", {}, {}, "").includes("CRAFT COACHING"));
});

test("copying a craft lesson is caught as copied writing and the safeguards still apply", () => {
  const l = craftLessons.find((x) => x.id === "loop-watch-this-spot")!;
  assert.ok(craftPhrases.size > 20);
  assert.equal(copiedExample(l.excellent.split(/\.\s*/)), true);
  assert.equal(copiedExample(["Keep your eye on the left strap, then watch the buckle."]), false);
  assert.equal(copiedExample([l.excellent], l.excellent), false, "wording the brand expressly requires is allowed");
  assert.ok(lessons.length >= 9, "the earlier product lessons are untouched");
});

/* ---- the five showcase scripts: the writing we want, held to the same checks as generated copy ---- */

for (const row of showcase) {
  test(`showcase ${row.id}: in range, clean, 4 S's hook, honest ending, and no copied lesson`, () => {
    const input = BriefInput.parse(row.input);
    const facts = [input.product_info!];
    const specifics = { name: input.product_name, facts };
    const beats = row.beats.map((b) => ({ ...b, delivery: "voiceover" as const, delivery_notes: "", broll: "", on_screen_text: "" }));
    const lead = { says: beats[0].says, angle: "demonstration" as const, camera: "", on_screen_text: "", why_relevant: "", viewer_motivation: "" };
    assert.deepEqual(checkFourS([lead], productVocabulary(specifics), facts, input), []);
    assert.deepEqual([...checkScript(beats, 30), ...checkCta(beats, input), ...checkGenericScript(beats, specifics), ...checkInventions(beats, input),
      ...checkRepetition(beats), ...checkDialogueClaims(beats, facts), ...checkInternalNotes(beats)], []);
    const { min, max } = wordRange(30);
    assert.ok(scriptWords(beats) >= min && scriptWords(beats) <= max, `${scriptWords(beats)} words`);
    assert.equal(copiedExample(beats.map((b) => b.says)), false);
    assert.equal(beats[0].says.split(/\s+/).length <= 8, true);
    assert.deepEqual(checkWritingCraft(beats, 30), [], "no advisory writing signal either");
    assert.ok(beats.every((b) => b.device.length > 20 && b.camera.length > 10));
  });
}

test("the advisory writing signals fire on flat writing and stay quiet on good writing", () => {
  const flat = ["Is this a good lock?", "Clip the cable. Turn the dial. Press the button.", "Hold the bar. Open the lid. Pull the strap.", "Put it down. Pick it up. Place it back.", "Search the lock and have a look."].map((says) => ({ says }));
  const codes = checkWritingCraft(flat, 30).map((i) => i.code);
  for (const c of ["writing_manual", "writing_no_question", "writing_stock_cta"]) assert.ok(codes.includes(c), `${c} in ${codes}`);
  assert.deepEqual(checkWritingCraft(showcase[0].beats, 30), []);
});
