/** Regression tests for the claim-checker defects found in the model pilot. Offline. Factual protection must not weaken: each fix has a case that still blocks. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BriefInput } from "../src/engine/schema.js";
import type { Flag } from "../src/engine/v2/flags.js";
import { digits, knownNumbers } from "../src/engine/v2/numbers.js";
import { hardFlags, hookGate, type BeatRow } from "../src/engine/v2/checks.js";
import { deriveFacts } from "../src/engine/v2/derive.js";
import { allocate, type Purpose } from "../src/engine/v2/timing.js";
import { dialogueFlags } from "../src/engine/v2/creative.js";
import { isQualifiedMaximum, stripQualifiedMaximum, usesDerived } from "../src/engine/v2/semantics.js";
import { normaliseDirect } from "../src/engine/v2/read.js";
import type { Concept } from "../src/engine/v2/concept.js";
import { productVocabulary } from "../src/engine/craft.js";
import { CASES, KIN, KIN_PAGE, runCase, setLine, v2 } from "./v2-harness.js";

const STORED = JSON.parse(readFileSync("docs/live-test-2/stored-original.json", "utf8")).brief;
const LEDGER = STORED.ledger, DERIVED = deriveFacts(LEDGER);
const INPUT = BriefInput.parse({ url: KIN_PAGE.url, product_info: "A plant-based laundry liquid, 1050ml.", duration_s: 30, market: "AU", platform: "TikTok", objective: "Consideration" });
const story: Purpose[] = ["hook", "setup", "proof", "turn", "observation", "next_step"];
const slots = allocate(30, story);
const row = (id: string, says: string, extra: Partial<BeatRow> = {}): BeatRow => { const s = slots.find((x) => x.id === id)!; return { id, start: s.start, end: s.end, delivery: s.purpose === "observation" ? "creator_observation" : "to_camera", purpose: s.purpose, says, camera: "", on_screen_text: "", delivery_notes: "", ...extra } as BeatRow; };
const script = (lines: string[], on: Record<string, string> = {}) => slots.map((s, i) => row(s.id, s.purpose === "observation" ? "" : lines[i] ?? "", { on_screen_text: on[s.id] ?? "" }));
const ctx = (beats: BeatRow[]) => ({ beats, hooks: [{ says: beats[0].says, camera: "", on_screen_text: "" }], shots: [], ledger: LEDGER, derived: DERIVED, input: INPUT, seconds: 30, slots, leadOk: true });
const flags = (lines: string[], on: Record<string, string> = {}) => hardFlags(ctx(script(lines, on)));
const FILL = ["Do Kin Kin's thirty washes add up?", "The listing says it never needs more than 35 millilitres a load.", "", "Let's see.", "", "Check the listing."];
const withProof = (t: string, on: Record<string, string> = {}) => flags([FILL[0], FILL[1], t, FILL[3], "", FILL[5]], on);
const unsupported = (f: Flag[]) => f.filter((x) => x.code === "unsupported_claim");

test("C1 'ten fifty' and 'one thousand fifty' are 1050 and are not flagged; 'fifteen fifty' is 1550 and is", () => {
  assert.equal(unsupported(withProof("Ten fifty divided by thirty-five is thirty.")).length, 0);
  assert.equal(unsupported(withProof("One thousand fifty millilitres divided by thirty-five millilitres equals thirty.")).length, 0);
  assert.equal(unsupported(withProof("It holds one thousand and fifty millilitres, and I divide that by thirty-five.")).length, 0);
  const bad = unsupported(withProof("The bottle's fifteen fifty, so I divide that by thirty-five."));
  assert.equal(bad.length, 1, "a wrongly spoken number is still caught");
  assert.match(bad[0].text, /1550/);
});
test("C1 the reader: pairs, thousands, cents and the old cases", () => {
  const known = knownNumbers("Bottle size is 1050ml. Never more than 35ml per load. Gives approximately 30 washes. 10.00 AUD ÷ 30 = 0.33 AUD");
  assert.equal(digits("ten fifty", known), "1050"); assert.equal(digits("fifteen fifty", known), "1550");
  assert.equal(digits("ten thirty-five millilitres", known), "10 35 millilitres", "when both parts are facts on their own, they stay separate");
  assert.equal(digits("one thousand fifty"), "1050"); assert.equal(digits("a thousand"), "1000"); assert.equal(digits("two thousand and five hundred"), "2500");
  assert.equal(digits("thirty-three cents"), "0.33 dollars"); assert.equal(digits("fifty cents"), "0.50 dollars");
  assert.equal(digits("thirty five"), "35"); assert.equal(digits("two hundred fifty grams"), "250 grams"); assert.equal(digits("Bluetooth five point three"), "Bluetooth 5.3");
  assert.equal(digits("ten fifty"), "10 50", "without known numbers the old separate reading is kept");
});
test("C2 'thirty-three cents' matches the calculated 0.33 AUD; thirty-four does not", () => {
  const said = (t: string) => unsupported(withProof(t));
  assert.equal(said("Ten dollars divided by thirty is about thirty-three cents a wash.").length, 0, JSON.stringify(said("Ten dollars divided by thirty is about thirty-three cents a wash.").map((f) => f.text)));
  assert.equal(said("That is about thirty-four cents a wash.").length, 1);
});
test("C3 a stated maximum used as a condition is not a result claim; the absolutes are still blocked", () => {
  const perf = (t: string, on: Record<string, string> = {}) => withProof("Divide 1050 by 35 and you get thirty.", on).filter((f) => f.code === "unsupported_performance" || f.code === "unsupported_claim");
  assert.equal(perf("", { B3: "if every load uses the maximum" }).length, 0);
  assert.equal(flags([FILL[0], FILL[1], "That's thirty washes if every load uses the maximum.", FILL[3], "", FILL[5]]).filter((f) => f.code === "unsupported_performance").length, 0);
  for (const bad of ["It works for every load.", "Every load comes out clean.", "It's fine for every wash."]) assert.ok(flags([FILL[0], FILL[1], bad, FILL[3], "", FILL[5]]).some((f) => f.code === "unsupported_performance"), bad);
  assert.equal(isQualifiedMaximum("Thirty washes, if every load takes the full thirty-five ml."), true);
  assert.equal(isQualifiedMaximum("It works for every load, if every load uses the maximum."), false, "an absolute inside a qualification is still an absolute");
  const stripped = stripQualifiedMaximum("Thirty. That's thirty if every load uses the maximum. It cleans every load.");
  assert.ok(!/maximum/.test(stripped) && /cleans every load/.test(stripped), stripped);
});
test("C4 a price sum is not credited as the size-and-dose sum, and the real one still is", () => {
  const d1 = DERIVED.find((d) => d.kind === "uses_from_size_and_dose")!;
  assert.equal(usesDerived(d1, "$10 ÷ 30 ≈ 33c"), false);
  assert.equal(usesDerived(d1, "1050 ÷ 35 = 30"), true);
  assert.equal(usesDerived(d1, "35ml and 30 washes"), true, "the result beside an operand counts as using the figure");
  const price = flags([FILL[0], FILL[1], "Ten dollars divided by thirty is about thirty-three cents.", FILL[3], "", FILL[5]], { B3: "$10 ÷ 30 ≈ 33c" });
  assert.ok(!price.some((f) => f.code === "derived_unqualified"), "the price sum must not trigger the size-and-dose condition");
  const real = flags([FILL[0], FILL[1], "Divide 1050 by 35 and you get thirty.", FILL[3], "", FILL[5]], { B3: "1050 ÷ 35 = 30" }).filter((f) => f.code === "derived_unqualified");
  assert.ok(real.length <= 1);
});
test("C5 observation slots: text written there is set aside, recorded and flagged, never shown, and the writer is asked once to leave it empty", async () => {
  const c = CASES.find((x) => x.id === "laundry")!;
  let calls = 0;
  const { brief, seen } = await runCase(c, (w, s) => { const id = s("observation"); const b = w.beats.find((x) => x.id === id)!; b.says = "This is approximate, not a promise for every load."; calls++; });
  const written = seen.filter((x) => x.stage === "write");
  assert.ok(written.length >= 2 && /creator's own words, said after the demonstration/.test(written[1].prompt), "the retry names the slot");
  const obs = brief.script!.beats.filter((b) => b.delivery === "creator_observation");
  assert.ok(obs.length && obs.every((b) => b.says === ""), "the creator slot is still empty in the brief");
  assert.ok(v2(brief).observation_discarded && Object.keys(v2(brief).observation_discarded).length >= 1);
  assert.ok(v2(brief).flags.some((f: any) => f.code === "observation_slot_written" && f.severity === "note"));
  assert.ok(!brief.script!.beats.some((b) => /not a promise for every load/.test(b.says)));
  // a clean script records nothing
  const clean = await runCase(c);
  assert.equal(v2(clean.brief).observation_discarded, undefined);
  assert.ok(!v2(clean.brief).flags.some((f: any) => f.code === "observation_slot_written"));
});
test("C6 natural short lines are not fragments: imperatives, sums with a verb, and label lines read from a list", () => {
  const concept = KIN.direct.concepts[0] as Concept;
  const lines = (t: string) => dialogueFlags([row("B3", t, { purpose: "proof" } as any)], concept, "suitable for both front and top loaders. ingredients include coconut-derived surfactants, rain water, potassium coconut soap").filter((f) => f.code === "fragment_line").map((f) => f.quote);
  assert.deepEqual(lines("Type your own guess."), []);
  assert.deepEqual(lines("1050 divided by 35 equals 30."), []);
  assert.deepEqual(lines("Here's the list. Rain water."), [], "a label line after a reading lead-in");
  assert.deepEqual(lines("It says front and top loaders. Rain water."), [], "after 'says'");
  assert.ok(lines("Bottle. Jug. Done.").length >= 1, "real fragments are still found");
  assert.ok(lines("Weighted for long casts.").length === 1, "a bare spec line with no reading lead-in is still a fragment");
});
test("C7 a story written as 'hook: description' is normalised to the beat names and the change is recorded", () => {
  const r = normaliseDirect({ concepts: [{ id: "A", story: ["hook: Coconut what?", "setup: holds the bottle", "proof: reads the list", "payoff: ...", "next_step: ..."] }], recommended: "A" });
  assert.deepEqual((r.value as any).concepts[0].story, ["hook", "setup", "proof", "payoff", "next_step"]);
  assert.match(r.note ?? "", /beat names were kept/);
  const plain = normaliseDirect({ concepts: [{ id: "A", story: ["hook", "setup"] }], recommended: "A" });
  assert.deepEqual((plain.value as any).concepts[0].story, ["hook", "setup"]); assert.equal(plain.note, undefined);
});
test("C8 the hook gate reads a spoken price the same way", () => {
  const vocab = productVocabulary({ name: "Kin Kin Laundry Liquid", brand: "Kin Kin", category: "laundry liquid", facts: ["Listed price: 10.00 AUD", "10.00 AUD ÷ 30 = 0.33 AUD"] });
  const g = (s: string) => hookGate(s, vocab, ["Listed price: 10.00 AUD", "10.00 AUD ÷ 30 = 0.33 AUD", "Bottle size is 1050ml"], INPUT, ["Kin"]);
  assert.ok(!g("Is Kin Kin really thirty-three cents a wash?").reasons.includes("claims something no fact supports"));
  assert.ok(g("Is Kin Kin really thirty-four cents a wash?").reasons.includes("claims something no fact supports"));
});
