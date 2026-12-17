/**
 * Creative engine v2: offline tests. No network, no model, no credits. The model is replaced by recorded or hand-written replies.
 * Stage 1 measurement and regression guards, stage 2 deterministic layer, stage 3 concept layer, stage 4 write and edit.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { generateBriefV2 } from "../src/engine/v2/pipeline.js";
import { replayProvider, stageOfV2 } from "../src/engine/v2/replay.js";
import { allocate, budget, totalWindow, wordsIn, type Purpose } from "../src/engine/v2/timing.js";
import { deriveFacts, milli } from "../src/engine/v2/derive.js";
import { cleanEvidence, factCard } from "../src/engine/v2/facts.js";
import { windowProductText } from "../src/engine/v2/window.js";
import { inventedExperience, speechMetrics } from "../src/engine/v2/speech.js";
import { flag, readiness, visibleFlags } from "../src/engine/v2/flags.js";
import { hardFlags, hookGate, interpretationFlags, allStrings, digits, type BeatRow } from "../src/engine/v2/checks.js";
import { extractSignals } from "../src/engine/v2/signals.js";
import { eligibleFrameworks, FRAMEWORKS, shortlist, validateConcepts, DirectOut } from "../src/engine/v2/concept.js";
import { pickCards, CARDS } from "../src/engine/v2/lessons.js";
import { verifyVerdicts, band } from "../src/engine/v2/critic.js";
import { SYSTEM, SPEECH_KIT, readPrompt, directPrompt, criticPrompt, writePrompt, rewritePrompt, hookFixPrompt } from "../src/engine/v2/prompts.js";
import { buildLedger } from "../src/engine/claims.js";
import { productVocabulary, checkCta } from "../src/engine/craft.js";
import { checkScript, checkShots, checkHooks } from "../src/engine/checks.js";
import { reviewIssues, studioSections } from "../src/engine/studio.js";
import { isComplete } from "../src/engine/pipeline.js";
import { BriefInput } from "../src/engine/schema.js";
import { createApp } from "../src/server/index.js";

const R = JSON.parse(readFileSync("evals/fixtures/v2/kinkin-replies.json", "utf8"));
const PAGE = JSON.parse(readFileSync("evals/fixtures/v2/kinkin-page.json", "utf8"));
const STORED = JSON.parse(readFileSync("docs/live-test-2/stored-original.json", "utf8")).brief;
const INPUT = { url: PAGE.url, product_info: "A plant-based, ultra concentrated laundry liquid with a eucalyptus scent, for households wanting a more natural wash without using lots of product. 1050ml bottle.", audience: "Australian households doing regular laundry who want a plant-based option", platform: "TikTok", duration_s: 30, objective: "Consideration", creator_style: "Natural and conversational", market: "AU" };
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
async function run(script = R, input: unknown = INPUT) {
  const rp = replayProvider(script);
  const brief = await generateBriefV2(input, rp.provider, () => {}, { fetchPage: async () => PAGE });
  return { brief, ...rp };
}
const BLANK = { ...R.direct.concepts[0], viewer: "x", tension: "x", hook_promise: "x", demo: "x", payoff: "x", opening_visual: "x", lesson_use: { lesson: "none", principle: "", applies_as: "" }, may_not_claim: [] };
const tok = (s: string) => Math.round(s.length / 3.9);
const v2 = (b: { meta: { v2?: Record<string, unknown> } }) => b.meta.v2 as any;

/* ================= Stage 1: measurement and guards ================= */

test("S1 the preserved baselines and the existing engine are untouched", () => {
  for (const dir of ["docs/live-test", "docs/live-test-2"]) {
    const [hash, file] = readFileSync(`${dir}/BASELINE.sha256`, "utf8").trim().split(/\s+/);
    assert.equal(createHash("sha256").update(readFileSync(`${dir}/${file.replace(/^.*\//, "")}`)).digest("hex"), hash, dir);
  }
});

test("S1 prompt budgets: each stage stays small (estimated tokens at 3.9 characters each)", async () => {
  const { seen } = await run();
  const by = Object.fromEntries(seen.map((s) => [s.stage, tok(s.prompt + s.system)]));
  assert.ok(by.read < 2600, `read ${by.read}`);
  assert.ok(by.direct < 2600, `direct ${by.direct}`);
  assert.ok(by.write < 2200, `write ${by.write}`);
  assert.ok(by.edit < 1800, `edit ${by.edit}`);
  assert.ok(Object.values(by).reduce((a, b) => a + b, 0) < 8000, "total input for a clean run");
});

test("S1 the fact card is sent once per creative call and the research JSON is never re-sent", async () => {
  const { seen } = await run();
  const dup = (p: string) => (p.match(/FACTS \(V = /g) ?? []).length;
  for (const s of seen) { assert.ok(dup(s.prompt) <= 1, s.stage); assert.ok(!/"evidence":\[/.test(s.prompt) || s.stage === "read", s.stage); }
  const edit = seen.find((s) => s.stage === "edit")!;
  assert.equal((edit.prompt.match(/FACTS \(V = /g) ?? []).length, 1, "the editor now sees one compact fact card, so it cannot object to facts it was never shown");
  assert.ok(!/"evidence":\[/.test(edit.prompt), "but never the research JSON");
});

test("S1 no instruction text reaches anything a person reads", async () => {
  const { brief } = await run();
  const instructions = [SYSTEM, SPEECH_KIT, readPrompt("", ""), directPrompt({ settings: "", market: "", card: "", frameworks: FRAMEWORKS.slice(0, 2), lessons: "", seconds: 30, spelling: "x" }), criticPrompt({ concept: BLANK, hooks: [], beats: [], metrics: {}, findings: [], card: "", objective: "", destination: "" }), rewritePrompt({ tasks: [], around: [], concept: BLANK, card: "" }), hookFixPrompt({ concept: BLANK, failed: [], keep: [], need: 1, card: "" })].join(" ");
  const grams = (s: string, n = 6) => { const w = s.toLowerCase().match(/[a-z0-9']+/g) ?? []; return new Set(w.slice(n - 1).map((_, i) => w.slice(i, i + n).join(" "))); };
  const bad = grams(instructions);
  const visible = [...(brief.compliance?.flags ?? []), ...(brief.creator_guidance?.dos ?? []), ...(brief.creator_guidance?.donts ?? []), ...(brief.creator_guidance?.can_adapt ?? []), ...(brief.meta.blockers ?? [])];
  for (const line of visible) for (const g of grams(line)) assert.ok(!bad.has(g), `"${g}" in "${line}" is prompt text`);
  assert.ok(!visible.some((l) => /per instructions|human review per/i.test(l)));
});

test("S1 the old engine still passes its own regression: the new brief is accepted by the existing checks and views", async () => {
  const { brief } = await run();
  assert.equal(isComplete(brief), true);
  assert.deepEqual(checkScript(brief.script!.beats, 30).map((i) => i.code), [], "timing and continuity");
  assert.deepEqual(checkShots(brief.shots!, brief.script!.beats), []);
  assert.deepEqual(checkHooks(brief.hooks!.slice(0, 5)).filter((i) => i.code !== "hook_count" && i.code !== "hook_angles"), []);
  const sections = studioSections(brief);
  assert.ok(sections.creator_handoff, "creator handoff available");
  assert.equal(sections.creator_handoff!.read_aloud.split("\n").length, 5, "the observation slot is not read aloud");
  assert.doesNotThrow(() => reviewIssues(brief));
});

/* ================= Stage 2: deterministic layer ================= */

test("S2 timing: allocation always tiles the clock, for every length and story", () => {
  const stories: Purpose[][] = [["hook", "setup", "proof", "payoff", "next_step"], ["hook", "setup", "proof", "turn", "observation", "next_step"], ["hook", "setup", "proof", "turn", "observation", "payoff", "next_step"], ["hook", "proof", "next_step"]];
  for (let d = 10; d <= 90; d += 5) for (const st of stories) {
    const s = allocate(d, st);
    assert.equal(s[0].start, 0); assert.equal(s.at(-1)!.end, d);
    s.forEach((x, i) => { assert.ok(x.seconds >= 2, `${d} ${x.purpose}`); if (i) assert.equal(x.start, s[i - 1].end); });
    assert.equal(s[0].end, 3);
  }
  const s30 = allocate(30, stories[1]);
  assert.deepEqual(s30.map((x) => [x.id, x.start, x.end]), [["B1", 0, 3], ["B2", 3, 9], ["B3", 9, 17], ["B4", 17, 22], ["B5", 22, 25], ["B6", 25, 30]]);
  assert.deepEqual(budget(6), { min: 11, max: 15, target: 13 });
  assert.equal(budget(3, true).max, 0);
  assert.deepEqual(totalWindow(30), { min: 57, max: 75, target: 66 });
  assert.ok(totalWindow(30, 3).target < 66, "an observation moment shortens the spoken target");
});

test("S2 derived arithmetic: exact, qualified, and refused when the inputs don't fit", () => {
  const d = deriveFacts(STORED.ledger);
  assert.equal(d[0].statement, "1050ml ÷ 35ml = 30");
  assert.equal(d[0].value, "30");
  assert.equal(d[0].agrees_with, "c4");
  assert.match(d[0].qualifications.join(" "), /most the listing says a load needs/);
  assert.deepEqual(d[0].inputs, ["c2", "c3", "c4"]);
  assert.equal(d[1].value, "0.33 AUD");
  assert.match(d[1].qualifications.join(" "), /price can change/);
  assert.match(d[1].qualifications.join(" "), /not a comparison/);
  assert.equal(d[1].spoken, "about 33 cents a wash at the listed price");
  // The same maths from scratch: litres convert, remainders round down and say so, half cents round up.
  const mk = (statements: string[]) => buildLedger(statements.map((fact, i) => ({ id: `e${i + 1}`, fact, label: "verified" as const, source: "https://x.test/", excerpt: fact })), {});
  const l = deriveFacts(mk(["Pack size is 1.5l", "Never more than 40ml per wash", "Listed price: 10.00 AUD"]));
  assert.equal(l[0].statement, "1.5l ÷ 40ml = 37 (rounded down)");
  assert.match(l[0].qualifications.join(" "), /rounded down/);
  assert.equal(l[0].agrees_with, undefined);
  const half = deriveFacts(mk(["Pack size is 1000ml", "Per wash 50ml", "Gives approximately 16 washes", "Listed price: 10.00 AUD"]));
  assert.equal(half.find((x) => x.kind === "cost_per_use")!.value, "0.63 AUD", "10.00 / 16 = 0.625 rounds half up");
  assert.match(half.find((x) => x.kind === "uses_from_size_and_dose")!.qualifications.join(" "), /differs from the listing's own figure of 16/);
  const gbp = deriveFacts(mk(["Pack size is 1000ml", "Never more than 50ml per wash", "Gives approximately 20 washes", "Listed price: 10.00 GBP"]));
  assert.equal(gbp.find((x) => x.kind === "cost_per_use")!.spoken, "about 50 pence a wash at the listed price");
  const nocur = deriveFacts(mk(["Pack size is 1000ml", "Never more than 50ml per wash", "Gives approximately 20 washes", "Listed price: 10.00"]));
  assert.equal(nocur.find((x) => x.kind === "cost_per_use")!.spoken, "about 0.50 a wash at the listed price", "no currency, no guessing a minor unit");
  assert.deepEqual(deriveFacts(mk(["Pack size is 500g", "Per use 35ml"])), [], "grams and millilitres are never mixed");
  assert.deepEqual(deriveFacts(mk(["Light, small and red"])), []);
  assert.equal(milli("35"), 35000); assert.equal(milli("0.35"), 350); assert.equal(milli("0.3504"), null);
  const unsupported = clone(STORED.ledger).map((c: any) => (c.id === "c3" ? { ...c, status: "needs_confirmation" } : c));
  assert.ok(!deriveFacts(unsupported).some((x) => x.kind === "uses_from_size_and_dose"), "an unverified input derives nothing");
});

test("S2 derived figures must travel with their qualification", () => {
  const d = deriveFacts(STORED.ledger);
  const beat = (id: string, says: string): BeatRow => ({ id, start: 0, end: 5, delivery: "to_camera", says, camera: "", on_screen_text: "", purpose: "proof" });
  const ok = [beat("B2", "The listing says never more than 35 millilitres a load."), beat("B3", "The bottle's 1050 millilitres. Divide by 35 and you get thirty.")];
  assert.equal(interpretationFlags(allStrings(ok, [], []), ok, STORED.ledger, d).length, 0);
  const bare = [beat("B3", "The bottle's 1050 millilitres. Divide by 35 and you get thirty.")];
  assert.ok(interpretationFlags(allStrings(bare, [], []), bare, STORED.ledger, d).some((f) => f.code === "derived_unqualified"));
  const promise = [beat("B2", "You'll get thirty washes."), beat("B3", "Never more than 35 millilitres a load.")];
  assert.ok(interpretationFlags(allStrings(promise, [], []), promise, STORED.ledger, d).some((f) => f.code === "unattributed_quantity"), "promising the figure still blocks");
  const words = [beat("B2", "This gives thirty washes.")];
  assert.ok(interpretationFlags(allStrings(words, [], []), words, STORED.ledger, d).some((f) => f.code === "unattributed_quantity"), "number words are not a loophole");
  const asked = [beat("B1", "Do the thirty washes add up?")];
  assert.equal(interpretationFlags(allStrings(asked, [], []), asked, STORED.ledger, d).length, 0, "a question states nothing");
});

test("S2 household-unit doses are caught in hooks, on-screen text and shots, and a measuring cup is not", () => {
  const f = (says: string, on = "", cam = "") => interpretationFlags(allStrings([], [{ says, camera: cam, on_screen_text: on }], []), [], STORED.ledger, []);
  assert.ok(f("Is one small cup enough?").some((x) => x.code === "unsupported_dosage"), "the hook that slipped through before");
  assert.ok(f("Can a scoop do a load?").length);
  assert.ok(f("Ready?", "One cap per load").length, "on-screen text");
  assert.ok(f("Ready?", "", "Pours a scoop into the drawer").length, "camera notes");
  assert.equal(f("Can 35ml of Kin Kin do a load?").length, 0);
  assert.equal(f("Ready?", "", "Pours into a clear measuring cup to the 35ml line").length, 0);
  assert.equal(f("Ready?", "", "Fills a marked jug").length, 0);
});

test("S2 invented history is judged by tense and person, so natural narration passes", () => {
  for (const bad of ["I used to wash everything on hot.", "I've been using this for months.", "I always measure it.", "I switched last week.", "Ever since I started, laundry is easier.", "My old detergent never worked.", "I love this stuff.", "I poured it yesterday and it worked.", "After two weeks my towels were softer.", "I chop carrots on the board every night.", "It usually goes cold before I get to the office."])
    assert.ok(inventedExperience(bad).length, bad);
  for (const ok of ["I'm pouring the dose into the drawer.", "I wanted to see how far one measure goes.", "Let's see what comes out.", "If I had to guess, I'd say it's a lot.", "I'm going to check the label.", "Do that sum on your own bottle.", "I needed to check the line first.", "When I pour it, watch the line.", "Watch what happens to the line every time I pour.", "It always depends on the load, so check yours."])
    assert.deepEqual(inventedExperience(ok), [], ok);
});

test("S2 structured findings render from codes, and a model's words never become a blocker", () => {
  const f = flag("unsupported_dosage", "block", "B3", "one small cup");
  assert.match(f.text, /^Beat 3 says "one small cup"/);
  assert.equal(flag("lead_hook_failed", "block", "H1", "x").text.startsWith("The lead hook"), true);
  assert.deepEqual(readiness([flag("critic_fail", "review", "B2", "stiff"), flag("critic_weak", "note", "B2", "flat")]), { creator_ready: true, blockers: [] });
  assert.equal(readiness([f]).creator_ready, false);
  assert.deepEqual(visibleFlags([flag("critic_weak", "note", "B2", "flat"), f, f]).length, 1, "notes hidden, duplicates merged");
  for (const t of ["says", "mentions"]) assert.ok(!/\bc\d+\b|\be\d+\b/.test(f.text), t);
});

test("S2 evidence cleaning: campaign settings are not facts, ids stay contiguous", () => {
  const ev = STORED.evidence;
  const out = cleanEvidence(ev);
  assert.equal(out.dropped.length, 2);
  assert.ok(out.dropped.every((d: string) => /audience|objective/i.test(d)));
  assert.deepEqual(out.evidence.map((e: any) => e.id), out.evidence.map((_: any, i: number) => `e${i + 1}`));
  assert.equal(out.map.get("e13"), "e10");
});

test("S2 page windowing keeps every product fact and drops the navigation, or returns the whole page", () => {
  const w = windowProductText(PAGE.text, PAGE.title);
  assert.ok(w.windowed && w.text.length < PAGE.text.length * 0.45, `${w.text.length} of ${PAGE.text.length}`);
  for (const must of ["vegan friendly", "35ml per load", "approximately 30 washes", "front and top", "grey water", "phosphorus", "rain water", "InStock", '"price"', "1050ml"]) assert.ok(w.text.includes(must), must);
  assert.ok(!/Apple Cider Vinegar|Magnesium Spray/.test(w.text), "menu text is gone");
  const thin = windowProductText("Only a little text here.", "Thing");
  assert.equal(thin.windowed, false);
  assert.equal(thin.text, "Only a little text here.");
});

test("S2 the fact card is compact, carries rules once, and hides unconfirmed items", () => {
  const card = factCard(STORED.ledger, deriveFacts(STORED.ledger));
  assert.ok(card.length < 2600, String(card.length));
  assert.ok(!/needs_confirmation|Target audience|Campaign objective/i.test(card));
  assert.equal((card.match(/R4 label/g) ?? []).length, 1, "each rule is written once");
  assert.match(card, /CALCULATED BY CODE/);
  assert.ok(card.length < JSON.stringify(STORED.ledger.map((c: any) => ({ id: c.id, statement: c.statement, quote: c.evidence.quote, may_say: c.permitted, must_not: c.restrictions }))).length * 0.45);
});

test("S2 hard checks: seeded defects block, a clean script does not, and numbering comes from ids", () => {
  const ledger = STORED.ledger, d = deriveFacts(ledger), input = BriefInput.parse(INPUT);
  const slots = allocate(30, ["hook", "setup", "proof", "turn", "observation", "next_step"]);
  const base = (says: string[]): BeatRow[] => slots.map((s, i) => ({ id: s.id, start: s.start, end: s.end, delivery: s.purpose === "observation" ? "creator_observation" : "to_camera", says: s.purpose === "observation" ? "" : says[i] ?? "", camera: "x", on_screen_text: "", purpose: s.purpose }));
  const clean = base(["Do Kin Kin's thirty washes add up?", "The listing says never more than 35 millilitres a load. That's this line here.", "The bottle's 1050 millilitres. Divide by 35 and you get thirty. So on paper, it does.", "But sums don't wash clothes. So: one load, one measure. Let's see.", "", "Do that sum on your own bottle, then check Kin Kin's listing."]);
  const ctx = (beats: BeatRow[]) => ({ beats, hooks: [{ says: beats[0].says, camera: "", on_screen_text: "" }], shots: [], ledger, derived: d, input, seconds: 30, slots, leadOk: true });
  assert.deepEqual(hardFlags(ctx(clean)).filter((f) => f.severity !== "note").map((f) => f.code), [], "my hand-written target script is accepted");
  const seeded = (i: number, says: string) => { const b = clone(clean); b[i].says = says; return hardFlags(ctx(b)); };
  assert.ok(seeded(1, "I'm pouring just one cap into the machine for the whole wash.").some((f) => f.code === "unsupported_dosage" && f.target === "B2"));
  assert.ok(seeded(3, "I used to dread laundry day, but this changed everything.").some((f) => f.code === "invented_experience"));
  assert.ok(seeded(5, "Get it at www.kinkin.com today only.").some((f) => f.code === "unsupported_cta" && f.target === "B6"));
  assert.ok(seeded(2, "It removes every stain, guaranteed.").some((f) => f.severity === "block"));
  assert.ok(seeded(1, "Words ".repeat(40)).some((f) => f.code === "beat_over_budget" || f.code === "timing_total"));
  assert.ok(seeded(3, "Hold on [pause]. Cut to the machine.").some((f) => f.code === "direction_in_dialogue"));
  // The false flag from the last live run: "the listing" is not a destination.
  assert.equal(checkCta(clean.map((b) => ({ ...b, delivery: "to_camera" as const, broll: "", delivery_notes: "" })), input).length, 0);
  assert.ok(!hardFlags(ctx(clean)).some((f) => /destination/.test(f.text)));
  for (const f of seeded(1, "One cap please.")) assert.ok(/^(Beat \d|Hook \d|Shot \d|The |Product)/.test(f.text), f.text);
});

test("S2 hook gate: subject, plain words (units exempt) and one idea decide; stakes is left to the editor", () => {
  const facts = STORED.evidence.filter((e: any) => e.label === "verified").map((e: any) => e.fact);
  const vocab = productVocabulary({ name: "Kin Kin Eucalyptus Ultra Concentrated Laundry Liquid", brand: "Kin Kin", category: "Laundry liquid", facts });
  const input = BriefInput.parse(INPUT);
  const g = (s: string) => hookGate(s, vocab, facts, input);
  for (const pass of ["Can 35ml of Kin Kin do a load?", "Do Kin Kin's thirty washes add up?", "How much is 35ml of Kin Kin?", "This laundry liquid lists rain water."]) assert.equal(g(pass).pass, true, pass);
  assert.equal(g("This laundry liquid lists rain water.").stakes, false, "weak stakes is advisory, not a gate");
  assert.equal(g("Is this laundry liquid septic-tank safe?").pass, false);
  assert.equal(g("Is it enough?").pass, false, "never names the product");
  assert.equal(g("Can 35ml of Kin Kin do a load, and is it really worth it for the price and the scent?").pass, false);
  assert.equal(g("Game changer laundry liquid").pass, false);
  assert.equal(g("I used to hate laundry liquid").pass, false);
});

test("S2 speech metrics are measurements, not gates", () => {
  const m = speechMetrics([{ id: "B1", says: "Do Kin Kin's thirty washes add up?", start: 0, end: 3 }, { id: "B2", says: "The listing says never more than 35 millilitres a load. That's this line here.", start: 3, end: 9 }]);
  assert.equal(m.perBeat[0].words, 7); assert.equal(m.questions, 1); assert.ok(m.contractionRate > 0); assert.equal(m.documentPhrases, 1);
});

/* ================= Stage 3: concept layer ================= */

test("S3 signals and frameworks come from the verified facts alone", () => {
  const d = deriveFacts(STORED.ledger);
  const s = extractSignals(STORED.ledger, d, STORED.input, ["c9"]);
  assert.ok(s.derivable >= 2 && s.quantity >= 2 && s.price >= 2 && s.condition >= 2);
  const ids = eligibleFrameworks(s).map((e) => e.framework.id);
  for (const want of ["claim_check", "cost_breakdown", "curiosity_reveal", "educational_discovery", "objection", "honest_test"]) assert.ok(ids.includes(want), want);
  for (const never of ["comparison", "visual_transformation", "unexpected_use", "myth_test", "everyday_inconvenience"]) assert.ok(!ids.includes(never), `${never} needs evidence this product lacks`);
  assert.equal(shortlist(eligibleFrameworks(s)).length, 5);
  assert.equal(FRAMEWORKS.length, 14, "the thirteen requested frameworks plus claim check");
});

test("S3 frameworks open only when the customer supplies what they need", () => {
  const led = buildLedger([{ id: "e1", fact: "Folds flat to 12cm", label: "verified" as const, source: "https://x.test/", excerpt: "Folds flat to 12cm" }], {});
  const base = extractSignals(led, [], { url: "https://x.test/" });
  assert.ok(!eligibleFrameworks(base).some((e) => e.framework.id === "comparison"));
  const withCompetitor = extractSignals(led, [], { competitors: "Brand Z bottle", url: "https://x.test/" });
  assert.ok(eligibleFrameworks(withCompetitor).some((e) => e.framework.id === "comparison"));
  const withBA = extractSignals(led, [], { notes: "We have before and after photos", url: "https://x.test/" });
  assert.ok(eligibleFrameworks(withBA).some((e) => e.framework.id === "visual_transformation"));
  const thin = extractSignals(buildLedger([{ id: "e1", fact: "A mug", label: "verified" as const, source: "https://x.test/", excerpt: "A mug" }], {}), [], {});
  assert.equal(shortlist(eligibleFrameworks(thin))[0].id, "product_exploration", "a thin product still gets one honest direction");
});

test("S3 lesson cards are offered by signal, never by category, and 'none' is allowed", () => {
  const s = extractSignals(STORED.ledger, deriveFacts(STORED.ledger), STORED.input, ["c9"]);
  const picks = pickCards(s);
  assert.ok(picks.length <= 2);
  assert.ok(picks.some((p) => p.card.id === "claim-check") && picks.some((p) => p.card.id === "limit"));
  assert.ok(!picks.some((p) => p.card.id === "prediction"), "the pets lesson is not forced on a laundry product");
  assert.deepEqual(pickCards({}), []);
  for (const c of CARDS) { assert.ok(c.do_not_borrow.length >= 3); assert.ok(c.spoken && c.flat && c.why); }
});

test("S3 the concept layer rejects invented evidence, repeated angles and missing demos", () => {
  const ok = DirectOut.parse(R.direct);
  const valid = new Set(["c1", "c2", "c3", "c4", "c7", "c8", "c9", "d1"]);
  const offered = new Set(["claim_check", "educational_discovery", "curiosity_reveal"]);
  assert.deepEqual(validateConcepts(ok, valid, offered, new Set(["limit", "claim-check"])), []);
  const bad = clone(ok);
  bad.concepts[0].basis = ["c99"]; bad.concepts[1].angle = "claim_check"; bad.concepts[2].demo = "A calm feeling"; bad.concepts[2].lesson_use.lesson = "pets"; bad.recommended = "Z";
  const problems = validateConcepts(DirectOut.parse(bad), valid, offered, new Set(["limit"])).join(" | ");
  for (const re of [/c99/, /repeats the angle/, /no action/, /"pets" was not offered/, /recommended/]) assert.match(problems, re);
});

test("S3 the editor must quote the script, and quotes that aren't there are discarded", () => {
  const out = verifyVerdicts(R.edit.verdicts, [{ target: "B2", text: "The listing says never more than 35 millilitres a load. That's this line here." }, { target: "B3", text: "So on paper, it does." }]);
  assert.equal(out.discarded.length, 1);
  assert.equal(out.discarded[0].criterion, "cta_reason");
  assert.equal(out.kept.filter((v) => v.verdict !== "pass").map((v) => (v as any).target).join(), "B2,B3");
  assert.equal(band(out.kept).band, "usable_with_edits");
});

/* ================= Stage 4: write, edit and the whole run ================= */

test("S4 a clean run takes four calls, finishes, and is creator-ready", async () => {
  const { brief, counts, seen } = await run();
  assert.equal(v2(brief).calls_used, 4);
  assert.deepEqual(counts, { read: 1, direct: 1, write: 1, edit: 1 });
  assert.equal(isComplete(brief), true);
  assert.equal(brief.meta.creator_ready, true);
  assert.deepEqual(brief.meta.blockers, []);
  assert.equal(seen[0].system, SYSTEM);
  assert.equal(brief.meta.usage.prompt_tokens > 0, true);
});

test("S4 the brief follows one concept from first beat to last", async () => {
  const { brief } = await run();
  assert.equal((brief.concept as any).angle, "claim_check");
  assert.equal(brief.alternates!.length, 2);
  assert.equal(brief.script!.beats[0].says, brief.hooks![0].says);
  assert.equal(brief.hooks![0].says, "Do Kin Kin's thirty washes add up?");
  assert.deepEqual(brief.script!.beats.map((b) => b.purpose), ["hook", "setup", "proof", "turn", "observation", "next_step"]);
  assert.equal(brief.script!.beats[4].delivery, "creator_observation");
  assert.equal(brief.script!.beats[4].says, "");
  assert.match(brief.script!.beats[4].delivery_notes, /true sentence/);
  assert.equal(brief.script!.beats.at(-1)!.end, 30);
  assert.equal(brief.shots![0].action, brief.hooks![0].camera, "shot 1 matches the lead hook");
  assert.deepEqual(brief.shots!.map((s) => s.timestamp), ["0-3s", "3-9s", "9-17s", "17-22s", "22-25s", "25-30s"], "shot times come from the beats");
  assert.ok(brief.shots!.every((s) => s.duration_s > 0));
  assert.match(brief.strategy!.test_variation, /educational_discovery|curiosity_reveal/);
  assert.ok(brief.testing_recommendations!.length >= 2);
});

test("S4 hooks that fail the gate are not used, and a micro-call is made only when fewer than three pass", async () => {
  const { brief } = await run();
  assert.equal(brief.hooks!.length, 4);
  assert.ok(!brief.hooks!.some((h) => /septic/.test(h.says)));
  assert.equal(v2(brief).rejected_hooks[0].reasons[0], "words are not plain enough");
  const poor = clone(R); poor.direct.hooks = [{ angle: "x", says: "Is it enough?", camera: "x", on_screen_text: "" }, { angle: "x", says: "Is one small cup enough?", camera: "x", on_screen_text: "" }, { angle: "x", says: "Can 35ml of Kin Kin do a load?", camera: "x", on_screen_text: "" }];
  poor.hookfix = { hooks: [{ angle: "claim_check", says: "Do Kin Kin's thirty washes add up?", camera: "Pours to the line", on_screen_text: "1050ml ÷ 35ml = ?" }, { angle: "measure", says: "How much is 35ml of Kin Kin?", camera: "x", on_screen_text: "" }] };
  const r = await run(poor);
  assert.equal(r.counts.hookfix, 1);
  assert.equal(r.brief.hooks!.length, 3);
  assert.ok(!r.brief.hooks!.some((h) => /small cup/.test(h.says)), "a household-unit hook never gets through");
});

test("S4 when no hook is valid, no invalid hook ships and no script is written", async () => {
  const none = clone(R); none.direct.hooks = [{ angle: "x", says: "Is it enough?", camera: "x", on_screen_text: "" }, { angle: "x", says: "Why?", camera: "x", on_screen_text: "" }, { angle: "x", says: "Really?", camera: "x", on_screen_text: "" }];
  none.hookfix = { hooks: [{ angle: "x", says: "Is that it?", camera: "x", on_screen_text: "" }] };
  const { brief, counts } = await run(none);
  // Changed from the first version of this test, which expected an invalid lead hook to ship with a blocker. Shipping it at all was the defect.
  assert.equal(brief.meta.status, "incomplete_draft");
  assert.equal(brief.meta.creator_ready, false);
  assert.match(brief.meta.blockers!.join(" "), /none of the proposed hooks passed/);
  assert.equal(brief.script, undefined, "no script is written around an invalid hook");
  assert.equal(counts.write, undefined, "and no write call is spent on one");
  assert.ok(brief.evidence!.length > 0 && brief.concept, "the research and the concept are kept");
});

test("S4 one targeted rewrite fixes a flagged line, is adopted only if it helps, and is capped at one", async () => {
  const bad = clone(R); bad.write.beats[1].says = "I'm pouring just one cap into the machine for the whole wash.";
  bad.rewrite = { beats: [{ id: "B2", says: "The listing says never more than 35 millilitres a load. That's this line here." }] };
  const good = await run(bad);
  assert.equal(good.counts.rewrite, 1);
  assert.equal(v2(good.brief).rewrite.adopted, true);
  assert.equal(good.brief.meta.creator_ready, true);
  assert.equal(good.brief.script!.beats[1].says.includes("cap"), false);
  assert.equal(v2(good.brief).calls_used, 5);
  // A rewrite that doesn't fix it is not adopted, and the blocker stays honest.
  const worse = clone(bad); worse.rewrite = { beats: [{ id: "B2", says: "Just one cap does it, every time." }] };
  const r = await run(worse);
  assert.equal(v2(r.brief).rewrite.adopted, false);
  assert.equal(r.brief.script!.beats[1].says.includes("one cap into"), true, "original lines kept");
  assert.equal(r.brief.meta.creator_ready, false);
  assert.ok(r.brief.meta.warnings.some((w) => /refused/.test(w)));
  assert.ok(r.counts.rewrite === 1, "never a second rewrite");
});

test("S4 the editor's findings are advisory: a wrong or false critique cannot block or invent a destination flag", async () => {
  const noisy = clone(R);
  noisy.edit.verdicts.push({ criterion: "cta_reason", verdict: "fail", quote: "check Kin Kin's listing", reason: "Names a destination the customer did not supply.", fix_hint: "Plain next step" });
  const { brief, counts } = await run(noisy);
  assert.equal(brief.meta.creator_ready, true);
  assert.deepEqual(brief.meta.blockers, []);
  assert.ok(!(brief.meta.blockers ?? []).some((b) => /destination/i.test(b)));
  assert.equal(counts.rewrite, undefined, "an out-of-scope critique costs no extra call");
  assert.ok(v2(brief).critic.discarded >= 2, "the destination critique and the unquotable one are both discarded");
  // An in-scope failure becomes a review item, never a blocker.
  const real = clone(R); real.edit.verdicts.push({ criterion: "sounds_spoken", verdict: "fail", quote: "That's this line here.", reason: "Reads like pointing at a diagram", fix_hint: "Say why the line matters" });
  real.rewrite = { beats: [{ id: "B2", says: "The listing says never more than 35 millilitres a load, and that line on the jug is how much." }] };
  const r2 = await run(real);
  // Changed from "ready": a verified editor concern now means a person should edit, which is a different status from a factual blocker.
  assert.equal(r2.brief.meta.status, "needs_creative_editing");
  assert.ok(!r2.brief.meta.blockers!.some((b) => /destination|does not support/.test(b)), "never a factual blocker");
  assert.ok(v2(r2.brief).flags.some((f: any) => f.code === "critic_fail" && f.severity === "review") || r2.counts.rewrite === 1);
});

test("S4 the call budget is a hard cap, and failures leave a partial draft instead of a crash", async () => {
  const broken = clone(R); broken.direct = ["not json", "still not json", "nope"];
  const r = await run(broken);
  assert.ok(v2(r.brief).calls_used <= 6);
  assert.equal(r.brief.meta.stages.strategy.ok, false);
  assert.ok(r.brief.meta.warnings.some((w) => /Generation stopped early/.test(w)));
  assert.ok(r.brief.evidence!.length > 0, "the research that finished is kept");
  assert.equal(isComplete(r.brief), false);
  const slow = replayProvider({ ...R, write: ["bad", "bad", "bad", "bad"], hookfix: R.direct });
  const b = await generateBriefV2(INPUT, slow.provider, () => {}, { fetchPage: async () => PAGE, maxCalls: 4 });
  assert.ok(v2(b).calls_used <= 4);
});

test("S4 the read step reads less, drops campaign settings, and adds price and availability from the page's own data", async () => {
  const { brief, seen } = await run();
  assert.ok(v2(brief).window.after < v2(brief).window.before * 0.45);
  assert.ok(brief.evidence!.some((e) => /Listed price: 10.00 AUD/.test(e.fact) && e.label === "verified"));
  assert.ok(brief.evidence!.some((e) => /in stock/.test(e.fact)));
  assert.ok(!brief.evidence!.some((e) => /Target audience|Campaign objective/.test(e.fact)));
  assert.deepEqual(brief.evidence!.map((e) => e.id), brief.evidence!.map((_, i) => `e${i + 1}`));
  assert.ok(brief.meta.market!.code === "AU");
  assert.match(brief.compliance!.disclosure, /ACCC/);
  assert.ok(!/FTC/.test(brief.compliance!.disclosure));
  assert.ok(seen[0].prompt.length < 9000);
});

test("S4 creator-facing text carries no internal ids, no 'Beat N' written by a model, and no stale numbering", async () => {
  const { brief } = await run();
  const text = [...brief.creator_guidance!.dos, ...brief.creator_guidance!.donts, ...brief.creator_guidance!.can_adapt, ...brief.filming_checklist!, ...brief.compliance!.flags, ...brief.shots!.flatMap((s) => [s.action, s.purpose, s.edit_note])].join("\n");
  assert.ok(!/\b[ced]\d+\b/.test(text), "no c3 / e4 / d1 ids");
  assert.ok(!/ledger|listing says:|\bR\d\b/i.test(text));
  const noisy = clone(R); noisy.edit.verdicts.push({ criterion: "beat_logic", verdict: "weak", quote: "Let's see.", reason: "Beat 1 is vague", fix_hint: "" });
  const n = await run(noisy);
  assert.ok(!n.brief.compliance!.flags.some((f) => /Beat 1 is vague/.test(f)), "a weak verdict is a note, not shown as a flag");
  // Changed: the editor's own commentary no longer appears anywhere. A finding is rendered by code from the criterion and the quoted words.
  const visible = JSON.stringify([n.brief.compliance, n.brief.creator_guidance, n.brief.filming_checklist, n.brief.script, n.brief.shots, n.brief.meta.blockers, n.brief.meta.warnings]);
  assert.ok(!/Beat 1 is vague/.test(visible), "the editor's reason does not reach anything a customer reads (it is kept only in the diagnostics)");
  const note = v2(n.brief).flags.find((f: any) => f.code === "critic_weak" && f.target === "B4");
  assert.ok(note && note.severity === "note");
  assert.match(note.text, /^Creative review: a beat may not follow from the one before \(“Let's see\.”\)$/, "rendered from the criterion, with only the quoted script words");
});

test("S4 derived arithmetic appears in the brief with its qualifications and is checked by code", async () => {
  const { brief } = await run();
  const d = v2(brief).derived;
  assert.equal(d[0].statement, "1050ml ÷ 35ml = 30");
  assert.ok(d[0].qualifications.length >= 1);
  assert.ok(brief.script!.beats.some((b) => /divide by 35/i.test(b.says)));
  assert.ok(!v2(brief).flags.some((f: any) => f.severity === "block"));
});

test("S4 the existing engine and its tests are unaffected: v1 stays the default engine", async () => {
  const app = createApp({ provider: "mock", dataDir: mkdtempSync(join(tmpdir(), "bc-v1-")), mockDelayMs: 1 });
  assert.ok(app);
  assert.ok(existsSync("src/engine/pipeline.ts"));
  assert.equal(stageOfV2([{ role: "user", content: "Product facts already extracted" }]), "other", "v1 prompts are not mistaken for v2 ones");
});

test("S4 the app runs the v2 engine offline with the mock provider when asked", async () => {
  const dir = mkdtempSync(join(tmpdir(), "bc-v2-"));
  const app = createApp({ provider: "mock", engine: "v2", dataDir: dir, mockDelayMs: 1 });
  const port = await app.listen(0);
  const base = `http://localhost:${port}`;
  const call = (path: string, init: RequestInit & { cookie?: string } = {}) => fetch(base + path, { ...init, headers: { "Content-Type": "application/json", Origin: base, ...(init.cookie ? { cookie: init.cookie } : {}) } });
  try {
    const start = await call("/api/briefs", { method: "POST", body: JSON.stringify({ description: "Yellow canvas tote. Open top. Two straps. Holds a sketchbook.", duration_s: 30, market: "AU" }) });
    assert.equal(start.status, 202);
    const cookie = start.headers.get("set-cookie")!.split(";")[0];
    const { id } = await start.json();
    let d: any;
    for (let i = 0; i < 200; i++) { d = await (await call(`/api/briefs/${id}`, { cookie })).json(); if (d.job.status !== "running") break; await new Promise((r) => setTimeout(r, 20)); }
    assert.equal(d.job.status, "complete", JSON.stringify(d.job.error ?? d.brief?.meta?.warnings));
    assert.equal(d.mock, true);
    assert.ok(d.brief.concept, "the v2 brief carries its concept");
    assert.ok(Array.isArray(d.handoff.read_aloud) && d.handoff.read_aloud.length >= 4);
  } finally { await app.close(); }
});

test("S4 v2 briefs are reviewed and re-checked by the v2 rules, including after a customer edit", async () => {
  const { brief } = await run();
  const issues = reviewIssues(brief);
  assert.ok(!issues.some((i) => /Expected exactly 5 hooks|first frame shows no action/.test(i)), "the v1 heuristics don't second-guess a v2 brief");
  const { applyPatch } = await import("../src/server/edit.js");
  const bad = applyPatch(brief, { beats: [{ index: 1, says: "I'm pouring just one cap into the machine for the whole wash." }] });
  assert.ok(bad.ok);
  if (bad.ok) { assert.equal(bad.brief.meta.creator_ready, false); assert.match(bad.brief.meta.blockers!.join(" "), /^Beat 2 says "one cap"/); assert.ok(bad.brief.compliance!.flags.length >= 1); }
  const fixed = applyPatch(brief, { beats: [{ index: 1, says: "The listing says never more than 35 millilitres a load. That's this line here." }] });
  assert.ok(fixed.ok && fixed.brief.meta.creator_ready === true);
  const weakStakes = applyPatch(brief, { lead_hook_index: 3 });
  assert.ok(weakStakes.ok);
  if (weakStakes.ok) { assert.equal(weakStakes.brief.script!.beats[0].says, brief.hooks![3].says); assert.equal(weakStakes.brief.meta.creator_ready, true, "stakes is the editor's call, not a blocker"); }
  const slot = applyPatch(brief, { beats: [{ index: 4, says: "A made up line" }] });
  assert.ok(slot.ok);
  if (slot.ok) assert.equal(slot.brief.script!.beats[4].says, "", "the observation moment stays the creator's own");
});
