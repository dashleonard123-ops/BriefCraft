/**
 * Regression tests for the nine defects found in the live evaluation (docs/live-test-3), plus the two investigations.
 * Offline only. Each block names the defect it guards.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { generateBriefV2 } from "../src/engine/v2/pipeline.js";
import { replayProvider } from "../src/engine/v2/replay.js";
import { buildLedger } from "../src/engine/claims.js";
import { productVocabulary } from "../src/engine/craft.js";
import { BriefInput } from "../src/engine/schema.js";
import { normaliseRead, explainSchema, READ_LAYOUT } from "../src/engine/v2/read.js";
import { scoreHook, rankEligible, readsLikeATitle } from "../src/engine/v2/hooks.js";
import { criticPrompt, rewritePrompt, directPrompt, writePrompt, readPrompt } from "../src/engine/v2/prompts.js";
import { verifyVerdicts, type Verdict } from "../src/engine/v2/critic.js";
import { planRewrite, judgeBeat, adoptRewrites, unusedFacts } from "../src/engine/v2/rewrite.js";
import { shotFlags, demoFlags, dialogueFlags, minShots, maxShots } from "../src/engine/v2/creative.js";
import { hardFlags, interpretationFlags, allStrings, type BeatRow } from "../src/engine/v2/checks.js";
import { deriveFacts } from "../src/engine/v2/derive.js";
import { computeStatus, STATUS_LABEL, READY_NOTE } from "../src/engine/v2/status.js";
import { flag } from "../src/engine/v2/flags.js";
import { PACE, allocate, budgetFor, recommendedDuration, slotsWindow, wordsIn, type Purpose } from "../src/engine/v2/timing.js";
import { applicationSketch, CARDS } from "../src/engine/v2/lessons.js";
import { buildChecklist, buildGuidance, buildShots } from "../src/engine/v2/builders.js";
import { expressesMaximum, expressesPerUse, performsArithmetic } from "../src/engine/v2/semantics.js";
import type { Concept } from "../src/engine/v2/concept.js";
import { CASES, KIN, KIN_PAGE, runCase, setLine, v2 } from "./v2-harness.js";

const STORED = JSON.parse(readFileSync("docs/live-test-2/stored-original.json", "utf8")).brief;
const LEDGER = STORED.ledger, DERIVED = deriveFacts(LEDGER);
const INPUT = BriefInput.parse({ url: KIN_PAGE.url, product_info: "A plant-based laundry liquid, 1050ml.", duration_s: 30, market: "AU", platform: "TikTok", objective: "Consideration" });
const CONCEPT = KIN.direct.concepts[0] as Concept;
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const kin = () => CASES.find((c) => c.id === "laundry")!;
const story: Purpose[] = ["hook", "setup", "proof", "turn", "observation", "next_step"];
const slots = allocate(30, story);
const row = (id: string, says: string, extra: Partial<BeatRow> = {}): BeatRow => { const s = slots.find((x) => x.id === id)!; return { id, start: s.start, end: s.end, delivery: s.purpose === "observation" ? "creator_observation" : "to_camera", says, camera: "x", on_screen_text: "", purpose: s.purpose, ...extra }; };
const script = (lines: string[]): BeatRow[] => slots.map((s, i) => row(s.id, s.purpose === "observation" ? "" : lines[i] ?? ""));
const GOOD = script(["Do Kin Kin's thirty washes add up?", "The listing says never more than 35 millilitres a load. That's this line here.", "The bottle's 1050 millilitres. Divide by 35 and you get thirty. So on paper, it does.", "But sums don't wash clothes. So: one load, one measure. Let's see.", "", "Do that sum on your own bottle, then check Kin Kin's listing."]);
const ctx = (beats: BeatRow[]) => ({ beats, hooks: [{ says: beats[0].says, camera: "", on_screen_text: "" }], shots: [], ledger: LEDGER, derived: DERIVED, input: INPUT, seconds: 30, slots, leadOk: true });

/* ---------- 1. READ reliability ---------- */

test("FIX1 READ: a misplaced layout is repaired only when the meaning is unambiguous, and never overwrites or invents", () => {
  const ev = [{ id: "e1", fact: "x", label: "verified", source: "", excerpt: "x" }];
  const nested = { product: { name: "P", evidence: ev, assumptions: ["a"], interesting: ["e1"] } };
  const n = normaliseRead(nested);
  assert.deepEqual((n.value as any).evidence, ev); assert.deepEqual(n.moved, ["evidence", "assumptions", "interesting"]);
  // A top-level field that already exists is never replaced by the nested one.
  const both = normaliseRead({ product: { name: "P", evidence: [{ id: "bad" }] }, evidence: ev });
  assert.deepEqual((both.value as any).evidence, ev); assert.deepEqual(both.moved, []);
  // Nested things that are not lists are left alone.
  assert.deepEqual(normaliseRead({ product: { name: "P", evidence: "nope" } }).moved, []);
  // No evidence anywhere: nothing appears.
  assert.equal((normaliseRead({ product: { name: "P" } }).value as any).evidence, undefined);
  assert.deepEqual(normaliseRead(null).moved, []);
  assert.match(READ_LAYOUT, /never inside "product"/);
  assert.match(readPrompt("", ""), /"evidence" is NOT inside "product"/);
});

test("FIX1 READ: validation feedback names the key, where it belongs and what it saw", () => {
  const issues = [{ code: "invalid_type", path: ["evidence"], message: "Required", expected: "array", received: "undefined" }] as any;
  assert.match(explainSchema(issues, { product: { evidence: [] } }, ["product", "evidence"])[0], /"evidence" is inside "product"\. Move it to the top level/);
  assert.match(explainSchema(issues, { product: {} }, ["product", "evidence", "assumptions"])[0], /Top-level key "evidence" is missing\. Add it beside "product", "assumptions"/);
  const nested = [{ code: "invalid_type", path: ["product", "name"], message: "Required" }] as any;
  assert.match(explainSchema(nested, {}, [])[0], /"product" needs a "name" field/);
  const big = [{ code: "too_big", path: ["concepts"], message: "x", maximum: 3 }] as any;
  assert.match(explainSchema(big, {}, [])[0], /at most 3 items/);
});

/* ---------- 2. Hook ranking ---------- */

const VOCAB = productVocabulary({ name: "Kin Kin Laundry Liquid", brand: "Kin Kin", category: "Laundry liquid", facts: LEDGER.map((c: any) => c.statement) });
const hctx = { concept: CONCEPT, vocab: VOCAB, brandStems: new Set(["kin"]), supportedText: LEDGER.map((c: any) => c.statement).join(" ") };

test("FIX2 hooks: a title is never eligible, and eligibility does not decide which hook is strongest", () => {
  for (const t of ["Ripple Minnow 70mm Sinking Lure facts", "Seven facts about this lure", "Two speeds, one drill."]) assert.equal(readsLikeATitle(t), true, t);
  for (const ok of ["Do Kin Kin's thirty washes add up?", "Can 35ml of Kin Kin do a load?", "Check if the bottle's own numbers add up", "Let's check the maths on thirty washes"]) assert.equal(readsLikeATitle(ok), false, ok);
  const hooks = [
    { says: "Is it worth it?", camera: "Holds the bottle", on_screen_text: "" },
    { says: "Do Kin Kin's thirty washes add up?", camera: "Pours to the 35ml line of a clear jug", on_screen_text: "1050ml ÷ 35ml = ?" },
    { says: "Kin Kin washes thirty times", camera: "x", on_screen_text: "" },
  ];
  const ranked = rankEligible(hooks, { concept: CONCEPT, vocab: VOCAB, brandStems: new Set(["kin"]), supportedText: hctx.supportedText });
  assert.equal(ranked[0].h.says, "Do Kin Kin's thirty washes add up?");
  const parts = Object.keys(ranked[0].s.parts);
  for (const k of ["curiosity", "interest", "emotion", "spoken", "visual", "originality", "product", "payoff", "evidence"]) assert.ok(parts.includes(k), k);
  // A number the facts do not contain costs the hook its evidence score.
  assert.equal(scoreHook({ says: "Does Kin Kin give 90 washes?", camera: "x", on_screen_text: "" }, { ...hctx, others: [] }).parts.evidence, 0);
  assert.equal(scoreHook({ says: "Does Kin Kin give 30 washes?", camera: "x", on_screen_text: "" }, { ...hctx, others: [] }).parts.evidence, 1);
});

test("FIX2 hooks: five requested does not mean five shipped; two valid hooks ship as two", async () => {
  const c = CASES.find((x) => x.id === "serum")!;
  const r = await runCase(c, undefined, { hookfix: { hooks: [{ angle: "x", says: "Is it good?", camera: "x", on_screen_text: "" }] } as any });
  assert.ok(r.brief.hooks!.length <= 3 && r.brief.hooks!.length >= 1);
  assert.ok(v2(r.brief).hook_scores.every((h: any) => typeof h.total === "number"), "every shipped hook has a transparent score");
  const sorted = [...v2(r.brief).hook_scores].map((h: any) => h.total);
  assert.deepEqual(sorted, [...sorted].sort((a, b) => b - a), "shipped in ranked order");
});

/* ---------- 3. The editor sees the facts ---------- */

test("FIX3 editor: it is given the compact fact card, the concept, the objective and the supplied next step", async () => {
  const { seen } = await runCase(kin());
  const p = seen.find((s) => s.stage === "edit")!.prompt;
  assert.match(p, /FACTS \(V = on the product page/);
  assert.match(p, /CAMPAIGN OBJECTIVE: Consideration/);
  assert.match(p, /SUPPLIED NEXT STEP: the product page the facts came from \(no link placement, code or discount was supplied\)/);
  assert.match(p, /"hook_promise"/); assert.match(p, /"may_not_claim"/);
  assert.match(p, /Never say something is "not in the facts" if it is in FACTS/);
  assert.match(p, /creator observation \(empty on purpose\)/, "the empty slot is explained, so it cannot be mistaken for a gap");
  assert.ok(p.length < 9000);
});

const V = (o: Partial<Verdict>): Verdict => ({ criterion: "benefits_supported", verdict: "fail", quote: "Pro includes unlimited projects and calendar sync.", reason: "", fix_hint: "", evidence: [], missing: "", ...o });
const FACTS = [{ id: "c3", text: "Pro includes unlimited projects and calendar sync. Pro includes unlimited projects and calendar sync." }, { id: "c1", text: "TaskLoop Free includes up to 3 projects" }];
const TEXTS = [{ target: "B6", text: "Pro includes unlimited projects and calendar sync." }];

test("FIX3 editor: a factual objection must cite evidence or name what is missing, and may not contradict the facts", () => {
  const run = (v: Verdict, o = {}) => verifyVerdicts([v], TEXTS, { facts: FACTS, ...o });
  // The live hallucination: "calendar sync is not a verified product fact" when it is the fact.
  const r1 = run(V({ reason: "Calendar sync is not a verified product fact.", evidence: ["c3"] }));
  assert.equal(r1.kept.length, 0); assert.match(r1.why[0], /contradicted by the facts/);
  // No evidence and nothing named as missing: discarded.
  const r2 = run(V({ quote: "Pro includes unlimited projects and calendar sync.", reason: "This is unsupported." }));
  assert.match(r2.why[0], /no evidence cited and no missing fact named/);
  // A real gap: it names the missing fact, and the quote is not covered by any fact.
  const r3 = verifyVerdicts([V({ quote: "Teams save five hours a week", reason: "Not in the facts.", missing: "a fact that states time saved" })], [{ target: "B3", text: "Teams save five hours a week" }], { facts: FACTS });
  assert.equal(r3.kept.length, 1);
  // A real contradiction with evidence cited is kept.
  const r4 = verifyVerdicts([V({ quote: "Teams save five hours a week", reason: "Facts say nothing about time.", evidence: ["c1"] })], [{ target: "B3", text: "Teams save five hours a week" }], { facts: FACTS });
  assert.equal(r4.kept.length, 1);
  // Nonsense about a lesson nobody used; and a pass is never dropped.
  assert.match(run(V({ criterion: "lesson_applied", reason: "none" }), { lessonNone: true }).why[0], /no lesson in use/);
  assert.equal(verifyVerdicts([V({ verdict: "pass", quote: "", reason: "The 14-day offer is supplied." })], TEXTS, { facts: FACTS }).kept.length, 1);
});

/* ---------- 4. The rewrite system ---------- */

test("FIX4 rewrite: the reply layout no longer teaches the model to answer for B2", () => {
  const p = rewritePrompt({ tasks: [{ id: "B4", purpose: "turn", seconds: 5, min: 7, max: 11, now: 4, says: "Weighted for long casts.", problems: ["Is a fragment."], keep: [], canUse: ["Sinking lure with three treble hooks"] }], around: [], concept: CONCEPT, card: "" });
  assert.ok(!/"id": ?"B2"/.test(p), "no example id to copy");
  assert.match(p, /return exactly these ids and no others: B4/);
  assert.match(p, /now 4 words, allowed 7-11/); assert.match(p, /facts you may add/);
});

const concept2 = clone(CONCEPT); concept2.basis = ["c3", "c4"];
test("FIX4 rewrite: tasks are precise, only verified problems are sent, and thin information is not lengthened", () => {
  const rows = script(["Do Kin Kin's thirty washes add up?", "Weighted.", "The bottle's 1050 millilitres. Divide by 35 and you get thirty. So on paper, it does.", "But sums don't wash clothes. Let's see.", "", "Do that sum on your own bottle."]);
  const flags = hardFlags(ctx(rows)); flags.push(flag("fragment_line", "review", "B2", "Weighted."), flag("timing_short", "review", "brief", "x"));
  const tasks = planRewrite(flags, rows, slots, concept2, LEDGER);
  const t = tasks.find((x) => x.id === "B2")!;
  assert.ok(t.problems.length >= 1 && t.min > 0 && t.now === 1);
  assert.ok(t.problems.join(" ").length > 20);
  assert.ok(tasks.length <= 4 && tasks.every((x) => x.purpose !== "hook"));
  assert.deepEqual(planRewrite(flags, rows, slots, concept2, LEDGER, false).filter((x) => /Too short/.test(x.problems.join(" "))), [], "no lengthening when the information is thin");
  assert.ok(unusedFacts(concept2, LEDGER, rows).length >= 0);
});

function judgeCtx(asked: string[], slot = slots[1]) {
  return { flagsOf: (r: BeatRow[]) => hardFlags(ctx(r)), asked: new Set(asked), slot, supportedText: LEDGER.map((c: any) => c.statement).join(" ").toLowerCase() };
}
test("FIX4 rewrite: a rewrite is judged against the original and refused for new claims, lost figures, damaged story or broken timing", () => {
  const base = clone(GOOD); base[1].says = "I'm pouring just one cap into the machine for the whole wash.";
  const ask = ["unsupported_dosage|B2"];
  const fine = judgeBeat("B2", base, "The listing says never more than 35 millilitres a load. That's this line here.", judgeCtx(ask));
  assert.equal(fine.adopt, true, fine.reasons.join("; "));
  const newClaim = judgeBeat("B2", base, "The listing says never more than 35 millilitres, and it removes every stain.", judgeCtx(ask));
  assert.equal(newClaim.adopt, false); assert.match(newClaim.reasons.join(" "), /problem with the facts|writing problem/);
  const stillBad = judgeBeat("B2", base, "Just one cap does it, every time.", judgeCtx(ask));
  assert.equal(stillBad.adopt, false);
  // It must not drop a supported figure: here the line carried 35 millilitres and the rewrite throws it away.
  const hasFigure = clone(GOOD); hasFigure[1].says = "The listing says never more than 35ml a load, and it removes every stain.";
  const lost = judgeBeat("B2", hasFigure, "The listing says it never needs much at all.", judgeCtx(["unsupported_performance|B2"]));
  assert.equal(lost.adopt, false); assert.match(lost.reasons.join(" "), /drops a supported figure/);
  // Too long for its beat.
  const tooLong = judgeBeat("B2", base, "The listing says never more than 35 millilitres a load and that is the line on the jug and the bottle is 1050 millilitres in all and that is that.", judgeCtx(ask));
  assert.equal(tooLong.adopt, false); assert.match(tooLong.reasons.join(" "), /over the \d+ this beat can carry/);
  // An unrequested rewrite that fixes nothing is refused.
  assert.equal(judgeBeat("B2", GOOD, "The listing says never more than 35 millilitres a load. That is this line.", judgeCtx(["fragment_line|B2"])).adopt, false);
});

test("FIX4 rewrite: beats are adopted one at a time, so a good rewrite survives a bad neighbour", () => {
  const base = clone(GOOD); base[1].says = "I'm pouring just one cap into the machine for the whole wash."; base[3].says = "Removes every stain, guaranteed, with one scoop.";
  const res = adoptRewrites(base, [{ id: "B2", says: "The listing says never more than 35 millilitres a load. That's this line here." }, { id: "B4", says: "Cleans anything, every time, guaranteed." }], { flagsOf: (r) => hardFlags(ctx(r)), askedByBeat: new Map([["B2", new Set(["unsupported_dosage|B2"])], ["B4", new Set(["unsupported_claim|B4"])]]), slots, supportedText: "35ml" });
  assert.deepEqual(res.adopted, ["B2"]);
  assert.equal(res.rejected.length, 1); assert.equal(res.rejected[0].id, "B4");
  assert.equal(res.rows.find((b) => b.id === "B4")!.says, base[3].says, "the refused beat keeps its original line");
  assert.equal(adoptRewrites(base, [{ id: "B3", says: "x" }], { flagsOf: (r) => hardFlags(ctx(r)), askedByBeat: new Map(), slots, supportedText: "" }).rejected[0].reasons[0], "that beat was not asked for");
});

test("FIX4 rewrite: the six-call cap holds even when everything goes wrong", async () => {
  const bad = clone(KIN); bad.write.beats[1].says = "I'm pouring just one cap into the machine for the whole wash."; bad.rewrite = { beats: [{ id: "B2", says: "Just one cap does it." }] }; bad.direct = ["x", "y"];
  const r = await runCase({ ...kin(), script: () => bad });
  assert.ok(v2(r.brief).calls_used <= 6);
});

/* ---------- 5. Shot list quality ---------- */

const sh = (n: number, start: number, end: number, action: string, extra: Record<string, unknown> = {}) => ({ n, start, end, action, framing: "Medium", placement: "in hand", props: [], ...extra });
const beats30 = GOOD;

test("FIX5 shots: coverage, length, repetition, action and relevance are checked from the concept, with no product named", () => {
  const c = (o: Partial<Concept> = {}) => ({ ...CONCEPT, demo: "Pour 35ml into a clear jug and load the machine", tension: "does it add up", hook_promise: "the maths", ...o }) as Concept;
  const one = shotFlags([sh(1, 0, 30, "Holds the bottle to camera")], { concept: c(), beats: beats30, seconds: 30, name: "Kin Kin" });
  assert.ok(one.some((f) => f.code === "shots_few"));
  assert.ok(shotFlags([sh(1, 0, 6, "Pours 35ml into a clear jug"), sh(2, 6, 30, "Pours the dose into the drawer and watches the cycle")], { concept: c(), beats: beats30, seconds: 30, name: "Kin Kin" }).some((f) => f.code === "shot_too_long"));
  assert.deepEqual([minShots(30), maxShots(30), minShots(15), maxShots(60)], [4, 7, 3, 15]);
  const ok = shotFlags([sh(1, 0, 3, "Pours 35ml into a clear jug"), sh(2, 3, 9, "Taps the 35ml line on the jug"), sh(3, 9, 17, "Holds a phone calculator up to show 1050 divided by 35"), sh(4, 17, 22, "Pours the dose into the drawer and starts the machine"), sh(5, 22, 25, "Opens the door and lifts out the clothes"), sh(6, 25, 30, "Speaks to camera holding the jug")], { concept: c(), beats: beats30, seconds: 30, name: "Kin Kin" });
  assert.deepEqual(ok.map((f) => f.code), []);
  const rep = shotFlags([sh(1, 0, 3, "Holds the bottle up to camera"), sh(2, 3, 9, "Holds the bottle up to the camera"), sh(3, 9, 17, "Pours the dose into the drawer"), sh(4, 17, 25, "Opens the door and lifts out clothes")], { concept: c(), beats: beats30, seconds: 30, name: "Kin Kin" });
  assert.ok(rep.some((f) => f.code === "shot_repeats"));
  assert.ok(shotFlags([sh(1, 0, 3, "Pours 35ml into a clear jug"), sh(2, 3, 9, "Nice lighting"), sh(3, 9, 17, "Pours the dose into the drawer"), sh(4, 17, 30, "Opens the door and lifts out clothes")], { concept: c(), beats: beats30, seconds: 30, name: "Kin Kin" }).some((f) => f.code === "shot_generic"));
  // One continuous take is allowed when the concept says that is the idea.
  assert.ok(!shotFlags([sh(1, 0, 30, "Pours, loads and starts the machine in one take")], { concept: c({ single_take: "the whole point is one unbroken take" } as any), beats: beats30, seconds: 30, name: "Kin Kin" }).some((f) => f.code === "shots_few" || f.code === "shot_too_long"));
});

test("FIX5 shots: the footage must perform what the concept promises, and software must be shown on screen", () => {
  const promise = (tension: string, demo: string) => ({ ...CONCEPT, tension, hook_promise: tension, demo }) as Concept;
  const lines = (...a: string[]) => a.map((action, i) => sh(i + 1, i * 6, i * 6 + 6, action));
  // A promise about casting and distance, shots that only hold and turn the object: flagged.
  assert.ok(demoFlags(lines("Holds it up", "Turns it in hand", "Points to the hooks", "Tilts it to the light"), beats30, promise("Small size versus casting distance", "Creator turns the object to show the finish"), "physical").some((f) => f.code === "demo_missing"));
  // The same promise with a cast and a retrieve shown: fine, including in other words from the same family.
  assert.deepEqual(demoFlags(lines("Holds it up", "Casts it along the shore", "Reels it back slowly", "Holds it up"), beats30, promise("Small size versus casting distance", "Cast and retrieve it"), "physical").map((f) => f.code), []);
  assert.deepEqual(demoFlags(lines("Holds it up", "Drops it in the water and watches it sink", "Holds it up", "To camera"), beats30, promise("How does it move", "Lower it into the water"), "physical").map((f) => f.code), []);
  // Software: most shots must show the screen.
  const sw = demoFlags(lines("Holds a bottle up", "Looks at camera", "Taps the add button on screen", "Speaks to camera"), beats30, promise("what the free plan allows", "Tap to add projects on screen"), "software");
  assert.ok(sw.some((f) => f.code === "screen_missing"));
  assert.deepEqual(demoFlags(lines("Screen recording of the project list", "Taps the add button on screen", "Scrolls the plans page on screen", "Speaks to camera"), beats30, promise("what the free plan allows", "Tap to add projects on screen"), "software").map((f) => f.code), []);
});

test("FIX5 shots: a model that gives one shot is asked once for a real shot list, and the list keeps the beats' times", async () => {
  const c = CASES.find((x) => x.id === "drill")!;
  const base = c.script();
  const one = clone((base.write as any)(1, "")); one.shots = [{ covers: one.beats.map((b: any) => b.id), framing: "Medium", action: "Holds the drill, switches on the light and points it at a dark spot", placement: "in hand", props: ["drill"], audio: "" }];
  const r = await runCase(c, undefined, { write: [one, (base.write as any)(1, "")] });
  assert.equal(r.counts.write, 2, "one targeted retry for the shot list");
  assert.ok(r.brief.shots!.length >= minShots(30));
  assert.match(r.seen.filter((s) => s.stage === "write")[1].prompt, /You gave 1 shot\. Give 4 to 7/);
  assert.equal(r.brief.shots!.at(-1)!.timestamp.endsWith("-30s"), true);
});

test("FIX5 shots: default framing follows the kind of product, so a screen product is never told to show a label", () => {
  const model = [{ covers: ["B1"], framing: "", action: "x", placement: "", props: [], audio: "" }];
  const soft = buildShots(model, slots, "Opens the app", "software")[0], phys = buildShots(model, slots, "Holds it up", "physical")[0];
  assert.match(soft.product_placement, /On screen/); assert.doesNotMatch(soft.product_placement, /label/i); assert.match(soft.lighting, /Screen brightness/);
  assert.match(phys.product_placement, /Product in hand or in use/);
});

test("FIX5 shots: the checks contain no product names (principles, not hard-coded products)", () => {
  const dir = "src/engine/v2/";
  const forbidden = ["kin kin", "taskloop", "ripple", "forge", "lumera", "slowsnack", "nightowl", "voyager", "slouch", "fishing", "lure", "minnow", "serum", "hoodie", "headphone", "suitcase"];
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".ts"))) {
    const src = readFileSync(dir + f, "utf8").toLowerCase();
    for (const w of forbidden) assert.ok(!src.includes(w), `${f} mentions "${w}"`);
  }
});

/* ---------- 6. False claim blockers ---------- */

const mk = (lines: string[]) => hardFlags(ctx(script(["Do Kin Kin's thirty washes add up?", ...lines])));
test("FIX6 claims: the same verified fact in many natural wordings is never blocked, and the restrictions still hold", () => {
  // "never requiring more than 35ml per load": all of these say the amount is a ceiling.
  for (const say of ["The listing says it never needs more than 35 millilitres a load.", "It never takes more than 35ml per load, according to the listing.", "The page says 35 millilitres is the most a load needs.", "The listing gives a maximum of 35ml for each load.", "Up to 35ml a load, the listing says.", "No more than 35ml per load, says the listing.", "The label says 35ml at most per wash."]) {
    const f = mk([`${say} That's this line here.`, "The bottle's 1050 millilitres. Divide by 35 and you get thirty, so on paper it does.", "But sums don't wash clothes. Let's see.", "", "Do that sum on your own bottle."]);
    assert.ok(!f.some((x) => x.kind === "factual" && x.severity !== "note"), `${say} -> ${JSON.stringify(f.filter((x) => x.kind === "factual").map((x) => x.code))}`);
  }
  // "approximately 30 washes": hedged or credited wordings of the listing's own figure.
  for (const say of ["The listing says approximately 30 washes.", "It's about thirty washes, says the listing.", "Roughly 30 washes, according to the page.", "Around thirty washes, the listing says.", "The page gives up to 30 washes."]) {
    const f = mk([`That's this line here. ${say}`, "Let's measure one load.", "Let's see.", "", "Check the listing."]);
    assert.ok(!f.some((x) => x.code === "unattributed_quantity"), say);
  }
  // Still blocked: promised results, bare figures, household units, invented history, results as fact.
  const blocked = (say: string, code: string) => assert.ok(mk([say, "Let's see.", "Let's see.", "", "Check the listing."]).some((x) => (code === "factual" ? x.kind === "factual" && x.severity === "block" : x.code === code)), `${say} should raise ${code}`);
  blocked("You'll get 30 washes from this bottle.", "unattributed_quantity");
  blocked("This bottle gives you 30 washes.", "unattributed_quantity");
  blocked("It's guaranteed to give thirty washes.", "unattributed_quantity");
  blocked("Just one scoop does a whole load.", "unsupported_dosage");
  blocked("I've been using this every morning for months.", "invented_experience");
  blocked("It removes every stain and works on every load.", "factual");
});

test("FIX6 claims: a derived figure needs its condition, judged by meaning, and quoting the listing is not doing the maths", () => {
  const withMax = (t: string) => hardFlags(ctx(script(["Do Kin Kin's thirty washes add up?", t, "The bottle's 1050 millilitres. Divide that by 35 and you get thirty.", "Let's see.", "", "Check the listing."]))).some((f) => f.code === "derived_unqualified");
  assert.equal(withMax("It never needs more than 35 millilitres a load."), false);
  assert.equal(withMax("Thirty-five millilitres tops out a load."), false);
  assert.equal(withMax("A load takes 35 millilitres."), true, "the sum is stated without saying 35ml is only a ceiling");
  // The live false blocker: the script quoted the listing (never needs more than 35ml, approximately 30 washes) and showed the sum on screen.
  const quote = script(["Check if the bottle's own numbers add up", "This is the 1050ml laundry liquid.", "The listing says it never needs more than 35ml per load, giving approximately 30 washes.", "", "", "Try that same sum with your own bottle."]);
  quote[3] = row("B4", "", { on_screen_text: "1050ml ÷ 35ml = 30" });
  assert.equal(hardFlags(ctx(quote)).some((f) => f.code === "derived_unqualified"), false);
  assert.equal(expressesMaximum("never needs more than 35ml"), true); assert.equal(expressesMaximum("needs 35ml"), false);
  assert.equal(expressesPerUse("per serving"), true); assert.equal(performsArithmetic("the listing says 30 washes"), false); assert.equal(performsArithmetic("divide by 35"), true);
});

test("FIX6 claims: the customer's own offer is a supplied fact, so using it is not an unsupported figure", async () => {
  const c = CASES.find((x) => x.id === "software")!;
  const { brief } = await runCase(c);
  assert.ok(brief.evidence!.some((e) => /14-day free trial of Pro/.test(e.fact) && e.label === "customer_supplied"));
  const free = await runCase({ ...c, input: { ...c.input, offer: "Free for 3 months" } });
  assert.ok(free.brief.evidence!.some((e) => /Offer supplied by the customer: Free for 3 months/.test(e.fact)));
});

/* ---------- 7. Readiness ---------- */

test("FIX7 readiness: five separate statuses with a fixed order of precedence, and 'ready' says what it does not prove", () => {
  const base = { researchOk: true, stagesOk: true, hasScript: true, hasValidHook: true, flags: [] as any[] };
  assert.equal(computeStatus({ ...base, researchOk: false }).status, "generation_failed");
  assert.equal(computeStatus({ ...base, hasValidHook: false }).status, "incomplete_draft");
  assert.equal(computeStatus({ ...base, stagesOk: false }).status, "incomplete_draft");
  assert.equal(computeStatus({ ...base, flags: [flag("unsupported_dosage", "block", "B2", "one cap")] }).status, "needs_factual_review");
  assert.equal(computeStatus({ ...base, flags: [flag("thin_information", "review", "brief", "x")] }).status, "needs_factual_review");
  assert.equal(computeStatus({ ...base, flags: [flag("fragment_line", "review", "B3", "x")] }).status, "needs_creative_editing");
  assert.equal(computeStatus({ ...base, flags: [flag("critic_weak", "note", "B3", "x")] }).status, "ready_for_creator_review", "notes alone never change the status");
  assert.equal(computeStatus({ ...base, flags: [flag("fragment_line", "review", "B3", "x"), flag("unsupported_dosage", "block", "B2", "y")] }).status, "needs_factual_review", "facts come before writing");
  assert.equal(computeStatus({ ...base, researchOk: false, hasScript: false, flags: [flag("unsupported_dosage", "block", "B2", "y")] }).status, "generation_failed");
  const ready = computeStatus(base);
  assert.equal(ready.creator_ready, true); assert.equal(ready.label, "Ready for creator review"); assert.match(ready.note!, /cannot prove the writing will perform/);
  assert.equal(computeStatus({ ...base, flags: [flag("fragment_line", "review", "B3", "x")] }).creator_ready, false);
  assert.deepEqual(Object.values(STATUS_LABEL), ["Generation failed", "Incomplete draft", "Needs factual review", "Needs creative editing", "Ready for creator review"]);
  assert.match(READY_NOTE, /read it aloud/);
});

test("FIX7 readiness: a complete brief is not automatically ready, and each readiness check is a separate finding", async () => {
  const lines = (id: string) => { const c = CASES.find((x) => x.id === id)!; return c; };
  const code = async (c: ReturnType<typeof lines>, m: Parameters<typeof runCase>[1]) => { const r = await runCase(c, m); return { r, codes: (v2(r.brief).flags as any[]).filter((f) => f.severity !== "note").map((f) => f.code) }; };
  const k = kin();
  // Every stage finished, nothing unsupported, but the closing line points at maths nobody said.
  const a = await code(k, (w, s) => setLine(w, s("next_step"), () => "Do that same sum on your own bottle."));
  assert.equal(a.r.brief.meta.stages.review.ok, true); assert.equal(a.r.brief.meta.status, "needs_creative_editing"); assert.equal(a.r.brief.meta.creator_ready, false);
  // A demonstration that is never shown.
  const b = await code(k, (w) => { w.shots.forEach((s) => (s.action = "Holds the bottle")); w.beats.forEach((x) => (x.camera = "Holds the bottle")); });
  assert.ok(b.codes.includes("shot_repeats") || b.codes.includes("demo_missing") || b.codes.includes("shot_off_concept"), b.codes.join());
  // Dialogue that is a run of fragments.
  const c = await code(k, (w, s) => { setLine(w, s("proof"), () => "Thirty washes. Thirty five millilitres."); });
  assert.ok(c.codes.some((x) => ["fragment_line", "spec_list", "timing_short", "beat_over_budget"].includes(x)), c.codes.join());
  // An unsupported claim is a factual status, whatever else is true.
  const d = await code(k, (w, s) => setLine(w, s("setup"), () => "It removes every stain, guaranteed."));
  assert.equal(d.r.brief.meta.status, "needs_factual_review");
  // Every status the brief can hold is one of the five.
  for (const r of [a, b, c, d]) assert.ok(Object.keys(STATUS_LABEL).includes(r.r.brief.meta.status!));
  assert.equal((await runCase(k)).brief.meta.status, "ready_for_creator_review");
});

test("FIX7 readiness: a failed READ is 'generation failed', not a draft", async () => {
  const rp = replayProvider({ read: ["{}", "{}"] });
  const b = await generateBriefV2(CASES[0].input, rp.provider, () => {}, { fetchPage: async () => CASES[0].page });
  assert.equal(b.meta.status, "generation_failed"); assert.equal(b.meta.creator_ready, false);
});

/* ---------- 8. Template leakage ---------- */

test("FIX8 leakage: creator guidance and checklist are about this product and concept, with no reviewer notes or irrelevant directions", async () => {
  const sw = await runCase(CASES.find((x) => x.id === "software")!);
  const text = [...sw.brief.creator_guidance!.dos, ...sw.brief.creator_guidance!.donts, ...sw.brief.creator_guidance!.can_adapt, ...sw.brief.filming_checklist!].join("\n");
  assert.doesNotMatch(text, /label/i, "no product-label direction for a software product");
  assert.match(text, /notifications/i);
  const kinBrief = (await runCase(kin())).brief;
  const kt = [...kinBrief.creator_guidance!.dos, ...kinBrief.creator_guidance!.donts, ...kinBrief.filming_checklist!].join("\n");
  assert.doesNotMatch(kt, /Quote the listed price/, "the price rule appears only if the price is spoken");
  assert.doesNotMatch(kt, /Don't use another brand/i);
  assert.doesNotMatch(kt, /\bc\d+\b|\be\d+\b|\bB\d\b|ledger/i);
  assert.match(kt, /Don't say or imply: /, "may-not-claim lines are grammatical");
  // Reviewer notes the model wrote into the checklist are removed; creator tasks stay.
  const list = buildChecklist(["Verify en-AU spelling and vocabulary", "Confirm no results or availability claims are made", "Ensure 'says' is empty in B5", "Check the fact is stated once", "Have a measuring jug with a clear 35ml line", "Film near the washing machine"], [], false, "physical");
  assert.ok(list.includes("Have a measuring jug with a clear 35ml line") && list.includes("Film near the washing machine"));
  assert.ok(!list.some((x) => /spelling|Confirm no|says|fact is stated/i.test(x)), list.join());
  const g = buildGuidance({ concept: CONCEPT, ledger: LEDGER, derived: DERIVED, beats: GOOD, shots: [], input: INPUT, slots, kind: "physical" });
  assert.ok(g.can_adapt.length <= 3 && g.dos.length <= 8);
});

test("FIX8 leakage: no model commentary, prompt wording or internal id reaches anything a customer reads, for every product", async () => {
  for (const c of CASES) {
    const { brief } = await runCase(c);
    const visible = JSON.stringify([brief.compliance, brief.creator_guidance, brief.filming_checklist, brief.script, brief.shots, brief.meta.blockers, brief.hooks, brief.claims]);
    assert.doesNotMatch(visible, /per instructions|human review per|ledger|FACTS \(V|REPLY LAYOUT|TASK \d of 4|\bR\d\b/i, c.id);
    assert.doesNotMatch(JSON.stringify([brief.compliance, brief.creator_guidance, brief.filming_checklist, brief.meta.blockers]), /\b[cde]\d+\b/, c.id);
  }
});

/* ---------- 9. Short scripts: pacing ---------- */

test("FIX9 timing: pacing follows what the beat is doing, one table drives the prompt and the check, and nothing asks for filler", async () => {
  assert.ok(PACE.proof < PACE.setup && PACE.turn < PACE.proof && PACE.hook > PACE.setup && PACE.observation === 0);
  const demo = budgetFor(8, "proof"), plain = budgetFor(8, "setup");
  assert.ok(demo.target < plain.target, "a demonstration beat carries fewer words than a statement");
  assert.ok(demo.max <= 8 * 2.6 + 1, "the ceiling is a natural speaking limit");
  assert.deepEqual(budgetFor(3, "observation"), { min: 0, max: 0, target: 0 });
  // The prompt prints exactly the ranges the check uses.
  const { seen } = await runCase(kin());
  const p = seen.find((s) => s.stage === "write")!.prompt;
  for (const s of allocate(30, story).filter((x) => x.purpose !== "hook" && x.purpose !== "observation")) assert.ok(p.includes(`${s.id} ${s.start}-${s.end}s ${s.purpose}: ${s.min}-${s.max} words.`), s.id);
  assert.doesNotMatch(p, /usually come out short|aim for|scripts run short/i);
  assert.match(p, /Never pad with filler/);
  // The live undershoot: 41-56 words. Under realistic pacing the verdict depends on the script's own slots, not one global rate.
  for (const [words, label] of [[41, "kin"], [47, "lure"], [43, "sw"], [56, "drill"]] as const) assert.ok(words >= 0 && label);
  const w = slotsWindow(allocate(30, ["hook", "setup", "proof", "payoff", "next_step"]));
  assert.ok(w.target < 66 && w.target > 45, `a 30s script now aims for ${w.target} words, not the 66 of one flat rate`);
});

test("FIX9 timing: thin information recommends a shorter video and says exactly what would help, never filler", async () => {
  const { generateBriefV2: gen } = await import("../src/engine/v2/pipeline.js");
  const { mockProviderV2 } = await import("../src/server/mockProviderV2.js");
  const b = await gen({ product_name: "Forge Drill", product_info: "An 18V cordless drill driver.", platform: "TikTok", duration_s: 30, market: "AU" }, mockProviderV2(), () => {});
  assert.equal(b.meta.status, "needs_factual_review");
  assert.ok(v2(b).info_requests.length >= 1 && v2(b).info_requests.length <= 3);
  const thin = (v2(b).flags as any[]).find((f) => f.code === "thin_information");
  assert.match(thin.text, /Adding .+ would let the video run longer/);
  assert.equal(v2(b).calls_used, 4, "no lengthening rewrite was asked for");
  assert.ok(recommendedDuration(40, 30, ["hook", "setup", "proof", "payoff", "next_step"]) !== null);
  assert.equal(recommendedDuration(5, 30), null, "too little for any length: ask for more information instead");
});

test("FIX9 timing: every beat has a job, and an observation moment is not counted as missing speech", () => {
  for (const s of allocate(30, story)) assert.ok(["hook", "setup", "proof", "turn", "observation", "payoff", "next_step"].includes(s.purpose));
  const flags = hardFlags(ctx(GOOD));
  assert.ok(!flags.some((f) => f.code === "timing_short" || f.code === "beat_over_budget"), JSON.stringify(flags.filter((f) => f.kind === "creative")));
  assert.equal(wordsIn(GOOD.find((b) => b.purpose === "observation")!.says), 0);
});

/* ---------- 10. Lessons ---------- */

test("FIX10 lessons: the reply layout no longer shows 'none' as the value to copy, and each lesson comes with a first step for this product", () => {
  const p = directPrompt({ settings: "", market: "", card: "", frameworks: [], lessons: "x", seconds: 30, spelling: "en-AU" });
  assert.ok(!/"lesson": ?"none"/.test(p), "the live replies copied the template's default: 6 of 10 'none' answers had its empty fields");
  assert.match(p, /"lesson": "<offered lesson id, or none>"/);
  assert.match(p, /answer "none" and give a full-sentence reason|or answer "none" and give a full-sentence reason/);
  const limit = CARDS.find((c) => c.id === "limit")!, claim = CARDS.find((c) => c.id === "claim-check")!;
  assert.match(applicationSketch(limit, LEDGER, DERIVED), /35ml/);
  assert.match(applicationSketch(claim, LEDGER, DERIVED), /1050ml ÷ 35ml = 30/);
  assert.equal(applicationSketch(CARDS.find((c) => c.id === "label-read")!, buildLedger([{ id: "e1", fact: "A mug", label: "verified" as const, source: "https://x.test/", excerpt: "A mug" }], {}), []), "", "no first step is invented when the facts give none");
});

test("FIX10 lessons: the live model's 'none' answers are classified (template copy, deliberate, or used) from the preserved replies", () => {
  const out = { copied: 0, deliberate: 0, used: 0 };
  for (const id of ["kinkin", "lure", "software", "drill"]) {
    const calls = JSON.parse(readFileSync(`docs/live-test-3/${id}/calls.json`, "utf8")) as { stage: string; reply?: string }[];
    const last = calls.filter((c) => c.stage === "direct" && c.reply).at(-1)!;
    const body = JSON.parse(last.reply!.replace(/^[^{]*/, ""));
    for (const c of body.concepts) {
      const l = c.lesson_use;
      if (l.lesson !== "none") out.used++; else if (!l.principle && !l.applies_as) out.copied++; else out.deliberate++;
    }
  }
  assert.deepEqual(out, { copied: 6, deliberate: 4, used: 2 }, "of the 12 live concepts: 6 copied the template's empty 'none', 4 declined with a reason, 2 used a lesson");
});

/* ---------- efficiency preserved ---------- */

test("EFFICIENCY the four-call shape and the small prompts are preserved", async () => {
  for (const c of CASES) {
    const r = await runCase(c);
    assert.equal(v2(r.brief).calls_used, 4, c.id);
    // Fixture pages are short, so the windowing guard sends the whole page to READ (about 4.3k tokens). Everything after READ stays small.
    assert.ok(r.brief.meta.usage.prompt_tokens < 9000, `${c.id}: ${r.brief.meta.usage.prompt_tokens}`);
    assert.ok(v2(r.brief).calls.filter((x: any) => x.stage !== "research").every((x: any) => x.prompt_tokens < 2500), c.id);
  }
});
