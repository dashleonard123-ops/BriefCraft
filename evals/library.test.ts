import { test } from "node:test";
import assert from "node:assert/strict";
import { wordCount, wordRange } from "../src/engine/checks.js";
import { fourS, productVocabulary } from "../src/engine/craft.js";
import { copiedExample, copiedOpening, library, lessons, selectCta, selectLesson,
  strategyGuidance, voiceExample } from "../src/engine/writing.js";

test("library entries have unique IDs, complete fields and matching hook pairs", () => {
  for (const table of Object.values(library)) {
    const ids = table.map(row => row.id);
    assert.equal(new Set(ids).size, ids.length, "Duplicate library ID");
    for (const id of ids) assert.match(id, /^[a-z][a-z0-9-]*$/);
  }
  assert.deepEqual(library.scripts.map(s => s.id).sort(), library.hooks.map(h => h.id).sort());
  const text = (s: string) => assert.ok(s.trim().length);
  for (const { id, name, steps } of library.frameworks) [id, name, steps].forEach(text);
  for (const { id, guide, terms, example } of library.ctas) {
    [guide, example, ...terms].forEach(text);
    assert.equal(terms.length === 0, id === "general");
  }
  for (const l of lessons) {
    assert.notEqual(l.id, "general");
    assert.ok(l.tags.length);
    [l.product, l.flat, l.body, l.picture, l.hook.why, ...l.tags].forEach(text);
    assert.equal(selectLesson(l.product, "", [], l.seconds).id, l.id, "Unreachable example " + l.id);
  }
});

test("each original take fits its target and both hooks pass the existing 4 S's checks", () => {
  const seen = new Set<string>();
  for (const l of lessons) {
    assert.ok(Number.isInteger(l.seconds) && l.seconds >= 10 && l.seconds <= 90);
    const { min, max } = wordRange(l.seconds);
    for (const line of [l.hook.lead, l.hook.alternate]) {
      assert.ok(!seen.has(line.toLowerCase()), "Repeated hook " + line);
      seen.add(line.toLowerCase());
      assert.ok(wordCount(line) >= 5 && wordCount(line) <= 8, line);
      assert.deepEqual(fourS(line, productVocabulary({ name: l.product })).reasons, [], line);
      const count = wordCount(line + " " + l.body);
      assert.ok(count >= min && count <= max, l.id + " has " + count + " words");
    }
  }
});

test("category selection uses whole terms and more specific phrases before individual words", () => {
  assert.equal(selectLesson("Coffee mug", "Food", []).id, "drinkware");
  assert.equal(selectLesson("Dog food", "Food", []).id, "pets");
  assert.equal(selectLesson("Fishing tackle tray", "Home", []).id, "hobby");
  assert.equal(selectLesson("Atlas", "Photo session", ["A bag"]).id, "service");
  assert.equal(selectLesson("Atlas", "Other", ["Calendar app"]).id, "software");
  assert.equal(selectLesson("Education catalogue", "Other", []).id, "general");
});

test("a new invention gets general advice and no unrelated dialogue", () => {
  const fallback = selectLesson("Quartz prism", "Optics", ["PRIVATE_FACT"]);
  assert.equal(fallback.id, "general");
  assert.equal(fallback.spoken, "");
  const guidance = strategyGuidance(fallback) + voiceExample(fallback);
  assert.ok(!guidance.includes("PRIVATE_FACT"));
  assert.ok(!guidance.includes("WRITING EXAMPLE ONLY"));
  assert.ok(lessons.every(l => !guidance.includes(l.spoken)));
});

test("objective changes the closing advice without inserting a fictional CTA or customer text", () => {
  const lesson = selectLesson("Travel bag", "", []);
  for (const [goal, id] of [["Drive sales", "sales"], ["Lead generation", "enquiry"],
    ["Get comments", "engagement"], ["How-to", "education"], ["Brand awareness", "awareness"], ["", "general"]]) {
    const cta = selectCta(goal);
    assert.equal(cta.id, id);
    const advice = strategyGuidance(lesson, goal + " PRIVATE_GOAL");
    assert.ok(advice.includes(cta.guide) && advice.includes(lesson.structure.steps));
    for (const text of [cta.example, lesson.spoken, "PRIVATE_GOAL"]) assert.ok(!advice.includes(text));
  }
});

test("verbatim samples and copied hooks are flagged, with an exception for required wording", () => {
  for (const l of lessons) {
    assert.equal(copiedExample([l.body]), true);
    for (const line of [l.hook.lead, l.hook.alternate]) {
      assert.equal(copiedOpening(line.toUpperCase().replace("?", "")), true);
      assert.equal(copiedOpening(line, line), false);
    }
  }
});
