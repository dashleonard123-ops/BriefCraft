import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BriefInput, type Brief } from "../src/engine/schema.js";
import { checkScript, scriptWords, wordRange } from "../src/engine/checks.js";
import { computeReadiness } from "../src/engine/studio.js";
import { checkCta, checkDialogueClaims, checkFourS, checkGenericScript, checkInternalNotes, checkInventions,
  checkRepetition, fourS, fourSPasses, productVocabulary } from "../src/engine/craft.js";
import { copiedExample, lessons, selectLesson, voiceExample } from "../src/engine/writing.js";
import { polishPrompt, scriptPrompt } from "../src/engine/prompts.js";

const read = (file: string) => readFileSync(new URL(file, import.meta.url), "utf8");
const products = JSON.parse(read("./fresh-products-2.json")) as { id: string; input: BriefInput }[];

test("the scorer distinguishes naming an object from a genuine buying question", () => {
  const vocab = productVocabulary({ name: "Water bottle" });
  for (const line of ["Is this a water bottle?", "Do you like this bottle?", "A new bottle?"])
    assert.equal(fourS(line, vocab).stakes, false, line);
  for (const line of ["Will this bottle fit my bag?", "Bottle or flask for the trip?", "Does the bottle fold flat?"])
    assert.equal(fourSPasses(fourS(line, vocab)), true, line);
});

test("selection uses the product before secondary details and returns only static writing guidance", () => {
  const cases = [
    ["Meal planner app", "Food", "recipes", "software"],
    ["Clip-on reading light", "Accessories", "USB", "attachment"],
    ["Running shorts", "Sports", "Pocket for a phone", "clothing"],
    ["Bag", "Travel", "Space for a mug", "bags"],
    ["Weekend set", "Other", "Pet toy", "pets"],
    ["New item", "Other", "", "general"],
  ];
  for (const [name, category, fact, id] of cases) {
    const selected = selectLesson(name, category, [fact, "PRIVATE_EXCERPT"]);
    assert.equal(selected.id, id);
    assert.ok(!voiceExample(selected).includes("PRIVATE_EXCERPT"));
  }
  assert.equal(new Set(lessons.map(l => l.id)).size, lessons.length);
  for (const l of lessons) {
    const prompt = scriptPrompt("context", {}, {}, {}, 30, [], voiceExample(l));
    assert.ok(prompt.includes(l.spoken));
    assert.equal(lessons.filter(other => prompt.includes(other.spoken)).length, 1);
    assert.match(prompt, /Write the spoken take first/);
    assert.ok(!products.some(p => prompt.includes(p.input.product_name!)));
  }
});

test("rewrites retain the original voice instead of requiring a running commentary", () => {
  for (const flexible of [false, true]) {
    const prompt = polishPrompt("context", [], [], [], wordRange(30), flexible);
    assert.ok(!prompt.includes("Narrate what the creator is doing"));
    assert.match(prompt, /preserve the exact wording of good lines/);
    assert.ok(!lessons.some(l => prompt.includes(l.spoken)));
  }
});

test("copying a reference across beat boundaries is caught unless the brand expressly requires it", () => {
  const lines = ["The passport's in first.", "Bit of a problem if I have to unpack all this at the gate."];
  assert.equal(copiedExample(lines), true);
  assert.equal(copiedExample(lines, lines.join(" ")), false);
  assert.equal(copiedExample(["The passport's in first."]), false);
  const b: Brief = JSON.parse(read("./output-rewrite/book-light.json"));
  b.script!.beats[1].says = lines.join(" ");
  const result = computeReadiness(b, { name: b.input.product_name });
  assert.equal(result.creator_ready, false);
  assert.ok(result.blockers.some(x => x.includes("repeats a writing example")));
});

const guide = read("../docs/WRITING_ROOM.md");
const takes = [...guide.matchAll(/```text\r?\n([\s\S]*?)\r?\n```/g)];
const schedules = [...guide.matchAll(/\*\*Timing\*\*\s*([^\r\n]+)/g)];
const routes = ["attachment", "pets", "food"];
for (const [index, row] of products.entries()) {
  test(`the handwritten ${row.id} take fits the timing and passes the dialogue checks`, () => {
    assert.equal(takes.length, products.length);
    const input = BriefInput.parse(row.input);
    const facts = [input.product_info!];
    const specifics = { name: input.product_name, facts };
    const lesson = selectLesson(input.product_name!, "", facts);
    assert.equal(lesson.id, routes[index]);
    const lines = takes[index][1].split(/\r?\n/);
    assert.equal(copiedExample(lines), false);
    const ranges = [...schedules[index][1].matchAll(/(\d+)–(\d+)s/g)];
    assert.equal(lines.length, ranges.length);
    const beats = lines.map((says, i) => ({
      start: Number(ranges[i][1]), end: Number(ranges[i][2]), says, delivery: "voiceover" as const,
      camera: "", delivery_notes: "", broll: "", on_screen_text: "",
    }));
    const lead = { says: lines[0], angle: "demonstration" as const, camera: "", on_screen_text: "",
      why_relevant: "", viewer_motivation: "" };
    assert.deepEqual(checkFourS([lead], productVocabulary(specifics), facts, input), []);
    assert.deepEqual([...checkScript(beats, input.duration_s), ...checkCta(beats, input),
      ...checkGenericScript(beats, specifics), ...checkInventions(beats, input), ...checkRepetition(beats),
      ...checkDialogueClaims(beats, facts), ...checkInternalNotes(beats)], []);
    assert.ok(scriptWords(beats) >= wordRange(input.duration_s).min);
  });
}
