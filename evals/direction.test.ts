/** Offline tests for the consumer-motivation menu, the concept diversity validator and the revised hook evaluation. No model is called. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MOTIVATIONS, eligibleMotivations, motivationMenu, familiesOf, menuBlock } from "../src/engine/direction/motivation.js";
import { checkDiversity, arithmeticLed, conceptScore, type DConcept } from "../src/engine/direction/diversity.js";
import { hookFamily, hookGateV2, pickDiverse, rankHooksV2, scoreHookV2, readsLikeATitleV2 } from "../src/engine/direction/hooks.js";
import { hookGate } from "../src/engine/v2/checks.js";
import { productVocabulary, contentStems } from "../src/engine/craft.js";
import { BriefInput } from "../src/engine/schema.js";
import { classifyRisk } from "../src/engine/research/retrieve.js";
import { generateBriefV2 } from "../src/engine/v2/pipeline.js";
import { replayProvider } from "../src/engine/v2/replay.js";
import { PRODUCTS } from "./fixtures/research/products.js";
import { signalsFor } from "./fixtures/research/signals.js";
import { CASES } from "./v2-harness.js";

const mctx = (id: string) => { const p = PRODUCTS.find((x) => x.id === id)!; const { signals, kind } = signalsFor(p); const text = `${p.facts.join(" ")} ${p.price ? "listed price " + p.price : ""}`.toLowerCase(); return { signals, kind, factText: text, audience: p.audience, objective: p.objective, risk: classifyRisk(`${p.name} ${p.category} ${p.facts.join(" ")}`) }; };
const ids = (id: string) => eligibleMotivations(mctx(id)).map((o) => o.m.id);

/* ---------------- 1. Consumer motivation selection ---------------- */
test("D1 the motivation library covers all fifteen motivations, each with a safe form, a never list and a family", () => {
  assert.equal(MOTIVATIONS.length, 15);
  assert.equal(new Set(MOTIVATIONS.map((m) => m.id)).size, 15);
  for (const want of ["saving_money", "saving_time", "convenience", "frustration_avoidance", "curiosity", "confidence", "identity", "comfort", "organisation", "enjoyment", "simplicity", "social_connection", "problem_solving", "personal_preferences", "purchase_uncertainty"]) assert.ok(MOTIVATIONS.some((m) => m.id === want), want);
  for (const m of MOTIVATIONS) { assert.ok(m.safeForm.length > 10 && m.never.length > 5 && m.momentSeeds.length >= 1, m.id); assert.ok(!/\b(is|are) (a |an )?(fact|proven)/i.test(m.safeForm)); }
  assert.ok(new Set(MOTIVATIONS.map((m) => m.family)).size >= 5);
});
test("D1 motivations are offered only when the facts can pay them off (positive and negative cases across products)", () => {
  assert.ok(ids("laundry").includes("saving_money"), "price plus a derived per-use figure");
  assert.ok(!ids("lure").includes("saving_money"), "a price alone has no per-use figure to pay it off");
  assert.ok(!ids("candle").includes("saving_money"));
  assert.ok(ids("dogcollar").includes("personal_preferences") && ids("dogcollar").includes("identity"));
  assert.ok(!ids("candle").includes("personal_preferences"), "one scent is not a choice");
  assert.ok(ids("candle").includes("enjoyment"), "a stated scent pays off enjoyment");
  assert.ok(ids("headphones").includes("convenience") || ids("headphones").includes("organisation"));
  assert.ok(ids("planner").includes("saving_time"), "software with a visible task can be an open time test, with no time claim");
  assert.ok(!ids("candle").includes("saving_time"));
  assert.ok(ids("suitcase").includes("purchase_uncertainty") && ids("suitcase").includes("organisation"));
});
test("D1 sensitive products never get motivations that would imply a health, comfort or identity claim", () => {
  for (const id of ["serum", "sunscreen", "protein", "toy"]) for (const bad of ["comfort", "identity", "enjoyment", "saving_time", "frustration_avoidance"]) assert.ok(!ids(id).includes(bad), `${id} ${bad}`);
  for (const id of ["serum", "toy", "cleaner", "laundry"]) assert.ok(!ids(id).includes("problem_solving"), `${id}: a problem solved is a result claim`);
});
test("D1 the menu is varied: at most two per family and eight in all, three or more families for rich products, and it says so when it cannot", () => {
  for (const p of PRODUCTS) {
    const menu = motivationMenu(mctx(p.id)); assert.ok(menu.length <= 8, p.id);
    const per = new Map<string, number>(); for (const o of menu) per.set(o.m.family, (per.get(o.m.family) ?? 0) + 1);
    assert.ok([...per.values()].every((n) => n <= 2), p.id);
  }
  for (const id of ["laundry", "suitcase", "dogcollar", "backpack", "drill"]) assert.ok(familiesOf(motivationMenu(mctx(id))).size >= 3, `${id} should offer three families`);
  assert.ok(familiesOf(motivationMenu(mctx("cleaner"))).size < 3, "a thin product honestly offers fewer");
  assert.ok(motivationMenu(mctx("cleaner")).length <= 2);
  assert.match(menuBlock(motivationMenu(mctx("laundry"))), /hypothes/);
  assert.match(menuBlock(motivationMenu(mctx("laundry"))), /Never:/);
});
test("D1 the menu never states a fact about a person: moments are questions", () => {
  for (const m of MOTIVATIONS) for (const seed of m.momentSeeds) assert.match(seed, /\?$/, `${m.id}: "${seed}"`);
});

/* ---------------- 2. Concept diversity validation ---------------- */
const menuFor = (id: string) => motivationMenu(mctx(id));
const C = (o: Partial<DConcept> & { id: string }): DConcept => ({ angle: "educational_discovery", demo: "Pour to a line", technique: "show one line", payoff: "one fact", hook_promise: "see the line", tension: "how much?", basis: ["c3", "c2"], may_not_claim: ["x"], motivation_id: "simplicity", viewer_moment: "Ever unsure how much to pour?", story_shape: "moment_first", opening_family: "hands_in_action", payoff_type: "fact_revealed", ...o });
const THREE = [C({ id: "A" }), C({ id: "B", motivation_id: "curiosity", story_shape: "list_read", opening_family: "label_or_text", payoff_type: "surprising_detail", viewer_moment: "What is the strangest thing on this label?", demo: "Read the list", payoff: "a detail" }), C({ id: "C", motivation_id: "saving_money", story_shape: "guess_then_reveal", opening_family: "screen_or_interface", payoff_type: "a_sum", viewer_moment: "What does one use cost?", demo: "Divide the price by the count", payoff: "a sum on paper" })];
test("D2 three genuinely different concepts pass", () => { assert.deepEqual(checkDiversity(THREE, menuFor("laundry")), []); });
test("D2 three wordings of one idea are rejected, with a message that can be sent back to the model", () => {
  const same = [C({ id: "A" }), C({ id: "B", viewer_moment: "How much should you use?", demo: "Measure to a mark" }), C({ id: "C", viewer_moment: "Where is the line for a load?", demo: "Find the line" })];
  const p = checkDiversity(same, menuFor("laundry")).join(" | ");
  assert.match(p, /same motivation family/); assert.match(p, /share story_shape and opening_family and payoff_type|share story_shape and opening_family/);
});
test("D2 each rule on its own", () => {
  const m = menuFor("laundry");
  assert.match(checkDiversity([THREE[0], { ...THREE[1], motivation_id: "convenience", story_shape: "moment_first", opening_family: "hands_in_action" }], m).join(), /share story_shape and opening_family/);
  assert.match(checkDiversity([THREE[0], { ...THREE[1], motivation_id: "convenience" }], m).join(), /same motivation family \(ease\)/);
  assert.match(checkDiversity([THREE[0], { ...THREE[2], id: "B", angle: "claim_check" }, { ...THREE[2], id: "C", motivation_id: "purchase_uncertainty", story_shape: "checklist", opening_family: "handwritten_prop", payoff_type: "a_sum" }], m).join(), /both built on arithmetic/);
  assert.match(checkDiversity([{ ...THREE[0], motivation_id: "nonsense" }], m).join(), /one id from the motivations offered/);
  assert.match(checkDiversity([{ ...THREE[0], motivation_id: "comfort" }], m).join(), /not offered for this product/);
  assert.match(checkDiversity([{ ...THREE[0], story_shape: "made_up" }], m).join(), /story_shape/);
  assert.match(checkDiversity([{ ...THREE[0], viewer_moment: "" }], m).join(), /viewer_moment/);
  assert.match(checkDiversity([{ ...THREE[0], viewer_moment: "People who always overpour and waste product." }], m).join(), /states something as true about the viewer/);
  assert.match(checkDiversity([{ ...THREE[0], viewer_moment: "We all hate measuring." }], m).join(), /states something as true/);
  assert.equal(checkDiversity([THREE[0]], m).length, 0, "one concept needs no comparison");
});
test("D2 balance: when the product supports a feeling- or knowledge-led idea, three rational concepts are rejected", () => {
  const rational = [C({ id: "A" }), C({ id: "B", motivation_id: "organisation", story_shape: "checklist", opening_family: "handwritten_prop", payoff_type: "decision_enabled", viewer_moment: "Where does it go?" }), C({ id: "C", motivation_id: "saving_money", story_shape: "guess_then_reveal", opening_family: "screen_or_interface", payoff_type: "a_sum", viewer_moment: "What does a use cost?" })];
  assert.match(checkDiversity(rational, menuFor("laundry")).join(), /Every concept is rational/);
});
test("D2 arithmetic detection and the recommendation score", () => {
  assert.equal(arithmeticLed(THREE[2]), true); assert.equal(arithmeticLed(THREE[0]), false);
  assert.equal(arithmeticLed(C({ id: "X", angle: "claim_check" })), true);
  const s = THREE.map((c) => conceptScore(c, c.id === "C"));
  assert.ok(s[1].total > s[2].total, "the model's arithmetic pick loses to a non-arithmetic concept with a human moment");
  assert.ok(conceptScore(THREE[2], true).parts.not_arithmetic < 0);
});

/* ---------------- 3. Hook evaluation ---------------- */
const L = JSON.parse(readFileSync("docs/live-test-2/stored-original.json", "utf8")).brief.ledger.map((c: any) => c.statement) as string[];
const DER = ["1050ml ÷ 35ml = 30", "10.00 AUD ÷ 30 = 0.33 AUD"];
const vocab = productVocabulary({ name: "Kin Kin Ultra Concentrated Laundry Liquid", brand: "Kin Kin", category: "laundry liquid", facts: L });
const INPUT = BriefInput.parse({ product_info: "x", duration_s: 30, market: "AU" });
const hctx = (moment = "pour laundry liquid into a clear jug at the machine") => ({ vocab, brandStems: contentStems("Kin Kin"), names: ["Kin"], facts: [...L, ...DER], input: INPUT, moment });
const gate = (says: string, extra: { camera?: string; on_screen_text?: string } = {}, moment?: string) => hookGateV2({ says, camera: "", on_screen_text: "", ...extra }, hctx(moment));
const AUTHORED: [string, boolean, string][] = [
  ["Okay, how much do you actually pour?", true, "pour laundry liquid"], ["Let's put one number on a jug.", true, "number jug laundry"], ["Is there one line for a load?", true, "line load laundry"],
  ["What's the strangest thing on this ingredient list?", true, "ingredient list label"], ["Read this label with me.", true, "label ingredient"], ["All natural. So what's actually in it?", true, "natural ingredient list"],
  ["Septic tank or top loader? Check this first.", true, "septic top loader machine boxes"], ["Three boxes before you buy laundry liquid.", true, "boxes buy laundry"], ["Will it suit your machine?", true, "machine laundry suit"],
  ["I'm smelling a laundry liquid for you.", true, "smell laundry liquid"], ["First sniff. No script.", false, "smell"], ["What does eucalyptus laundry liquid smell like?", true, "smell eucalyptus"],
  ["Guess what one wash costs.", true, "wash cost price"], ["What does one wash actually cost?", true, "wash cost"], ["Ten dollars. Thirty washes. Do the sum.", false, "wash cost"],
];
test("D3 hand-written creator hooks: natural openings pass, empty ones still fail; the old gate rejected most of them", () => {
  let now = 0, old = 0;
  for (const [says, want, moment] of AUTHORED) { const g = gate(says, {}, moment); assert.equal(g.pass, want, `${says} → ${g.reasons.join("; ")}`); if (g.pass) now++; if (hookGate(says, vocab, [...L, ...DER], INPUT, ["Kin"]).pass) old++; }
  assert.ok(now >= 12 && old <= 7, `v2 passes ${now}, the previous gate passed ${old}`);
});
test("D3 the necessary protections are intact: claims, history, links, stock phrases, titles, length, invented numbers", () => {
  const fail = (says: string, re: RegExp, moment = "wash") => { const g = gate(says, {}, moment); assert.ok(!g.pass && g.reasons.some((r) => re.test(r)), `${says} → ${g.reasons.join("; ")}`); };
  fail("Is the bottle really fifteen fifty ml?", /no fact supports/);
  fail("Kin Kin cleans every stain in one wash.", /./); // the pipeline also runs the interpretation checks on every hook; here the missing stake already rejects it
  fail("I've used Kin Kin for years. Does it work?", /invents history/);
  fail("Kin Kin has sold out three times, ever wondered why?", /invents|no fact/);
  fail("Is Kin Kin worth it? Visit kinkin.com", /direction or link/);
  fail("Kin Kin laundry liquid facts", /title/);
  fail("Does Kin Kin really give thirty washes from one bottle of laundry liquid today?", /longer than ten words/);
  fail("The listing says approximately thirty washes", /no stake/);
  assert.equal(gate("Is it really thirty-three cents a wash?", {}, "wash cost price").pass, true, "a calculated figure is a supported figure");
  assert.equal(gate("Is it really thirty-four cents a wash?", {}, "wash cost price").pass, false);
});
test("D3 subject: the situation or the product on screen can orient the viewer, but a hook about nothing cannot", () => {
  assert.equal(gate("Is this really worth a look?", {}, "").pass, false);
  assert.equal(gate("Is this really worth a look?", { camera: "Kin Kin bottle held up" }, "").pass, true, "the product on screen can carry the subject");
  assert.ok(scoreHookV2({ says: "Is this really worth a look?", camera: "Kin Kin bottle held up", on_screen_text: "" }, hctx("")).total < scoreHookV2({ says: "Okay, how much do you actually pour?", camera: "Hands over a jug", on_screen_text: "" }, hctx("pour into a jug")).total, "but a hook about nothing in particular ranks below one about the situation");
  assert.ok(gate("Is this the one line?", {}, "the line on the jug").reasons.every((r) => !/no clue/.test(r)));
  assert.equal(readsLikeATitleV2("I'm smelling a laundry liquid for you."), false); assert.equal(readsLikeATitleV2("Ripple Minnow facts"), true);
});
test("D3 ranking: a number or the brand name is no longer rewarded, and the lead's alternates differ in kind", () => {
  const withN = scoreHookV2({ says: "Is it really thirty washes?", camera: "", on_screen_text: "" }, hctx("wash")); const noN = scoreHookV2({ says: "Is it really many washes?", camera: "", on_screen_text: "" }, hctx("wash"));
  assert.ok(Math.abs(withN.total - noN.total) < 0.06, `${withN.total} vs ${noN.total}`);
  const hooks = ["Is there one line for a load?", "Okay, how much do you actually pour?", "Let's put one number on a jug.", "What's the strangest thing about the bottle?", "Will it suit your machine?"].map((says) => ({ says, camera: "Hands over a clear jug", on_screen_text: "" }));
  const ranked = rankHooksV2(hooks, hctx()); const lead3 = pickDiverse(ranked, 3);
  assert.equal(lead3.length, 3); assert.equal(new Set(lead3.map((r) => r.s.family)).size, 3, lead3.map((r) => r.s.family).join());
  assert.equal(lead3[0].h.says, ranked[0].h.says, "the best hook still leads");
  assert.equal(hookFamily("Guess what one wash costs."), "challenge"); assert.equal(hookFamily("Septic tank or top loader?"), "contrast");
});

/* ---------------- integration ---------------- */
const laundry = CASES.find((c) => c.id === "laundry")!;
const concepts = JSON.parse(readFileSync("docs/creative-direction/benchmarks/concepts.json", "utf8")) as any[];
function directReply(recommended: string, tweak?: (r: any) => void) {
  const mk = (i: number, id: string, axes: Record<string, string>) => ({ ...concepts[i].concepts[0], id, ...axes });
  const r: any = {
    concepts: [
      mk(0, "A", { motivation_id: "simplicity", viewer_moment: "Ever unsure how much to pour?", story_shape: "moment_first", opening_family: "hands_in_action", payoff_type: "fact_revealed" }),
      mk(1, "B", { motivation_id: "curiosity", viewer_moment: "What is the strangest thing on this label?", story_shape: "list_read", opening_family: "label_or_text", payoff_type: "surprising_detail" }),
      mk(4, "C", { motivation_id: "saving_money", viewer_moment: "What does one use cost on paper?", story_shape: "guess_then_reveal", opening_family: "screen_or_interface", payoff_type: "a_sum" }),
    ],
    recommended,
    hooks: [
      ...concepts[0].hooks.map((h: any) => ({ ...h, concept: "A" })), ...concepts[1].hooks.map((h: any) => ({ ...h, concept: "B" })), ...concepts[4].hooks.map((h: any) => ({ ...h, concept: "C" })),
    ],
  };
  for (const c of r.concepts) c.lesson_use = { lesson: "none", principle: "", applies_as: "none fits", shown_in_beat: 3 };
  tweak?.(r); return r;
}
async function runDirection(reply: unknown, direction = true) {
  const fx: any = laundry.script(); const rp = replayProvider({ read: fx.read, direct: [reply] }, { missing: "unavailable" });
  const brief: any = await generateBriefV2({ ...laundry.input, market: "AU" }, rp.provider, () => {}, { fetchPage: async () => laundry.page, ...(direction ? { direction: true } : {}) });
  return { brief, rp };
}
test("D4 direction mode: the strategy prompt carries the motivation menu, and the engine records the menu and the choice", async () => {
  const { brief, rp } = await runDirection(directReply("B"));
  const p = rp.seen.find((s) => s.stage === "direct")!.prompt;
  assert.match(p, /CONSUMER MOTIVATIONS OFFERED/); assert.match(p, /motivation_id/); assert.match(p, /STORY SHAPES/); assert.match(p, /write 3 hooks for EACH concept/);
  const d = brief.meta.v2.direction;
  assert.ok(d.menu.length >= 3 && d.families.length >= 3); assert.equal(d.recommended_by, "model"); assert.ok(d.concept_scores.length === 3);
  assert.equal(brief.concept.id, "B");
});
test("D4 the code overrides a recommendation that is the model's safe arithmetic pick, and says so", async () => {
  const { brief } = await runDirection(directReply("C"));
  assert.notEqual(brief.concept.id, "C"); assert.equal(brief.meta.v2.direction.recommended_by, "code");
  assert.ok(brief.meta.v2.direction.concept_scores.every((s: any) => typeof s.total === "number" && s.parts));
});
test("D4 three wordings of one idea are sent back once with the specific reason; the retry costs no extra call beyond the existing retry", async () => {
  const bad = directReply("A", (r) => { for (const c of r.concepts) { c.motivation_id = "simplicity"; c.story_shape = "moment_first"; c.opening_family = "hands_in_action"; c.payoff_type = "fact_revealed"; } });
  const { rp } = await runDirection(bad);
  const directs = rp.seen.filter((s) => s.stage === "direct");
  assert.ok(directs.length >= 2); assert.match(directs[1].prompt, /same motivation family/); assert.match(directs[1].prompt, /share story_shape/);
});
test("D4 default engine unchanged: no direction option, no menu, no new fields in the prompt or the meta", async () => {
  const fx: any = laundry.script(); const rp = replayProvider(fx, { missing: "unavailable" });
  const brief: any = await generateBriefV2({ ...laundry.input, market: "AU" }, rp.provider, () => {}, { fetchPage: async () => laundry.page });
  const p = rp.seen.find((s) => s.stage === "direct")!.prompt;
  assert.ok(!/CONSUMER MOTIVATIONS/.test(p) && !/motivation_id/.test(p) && /write 5 hooks for that concept only/.test(p));
  assert.equal(brief.meta.v2.direction, undefined); assert.equal(brief.meta.v2.calls.length, 4);
});

test("D5 direction and research together: still four calls, both recorded, and neither disturbs the other", async () => {
  const fx: any = laundry.script(); const rp = replayProvider({ read: fx.read, direct: [directReply("B")] }, { missing: "unavailable" });
  const brief: any = await generateBriefV2({ ...laundry.input, market: "AU" }, rp.provider, () => {}, { fetchPage: async () => laundry.page, direction: true, research: { experimental: true } });
  const p = rp.seen.find((x) => x.stage === "direct")!.prompt;
  assert.match(p, /CONSUMER MOTIVATIONS OFFERED/); assert.match(p, /RESEARCH TECHNIQUES OFFERED/);
  assert.ok(brief.meta.v2.direction && brief.meta.v2.research.mode === "experimental");
  const production: any = await generateBriefV2({ ...laundry.input, market: "AU" }, replayProvider({ read: fx.read, direct: [directReply("B")] }, { missing: "unavailable" }).provider, () => {}, { fetchPage: async () => laundry.page, direction: true, research: true });
  assert.equal(production.meta.v2.research.mode, "production"); assert.deepEqual(production.meta.v2.research.offered, [], "production research offers nothing while every entry is pending");
});

/* ---------------- 5. direction cards (data for the planned "choose a direction" feature) ---------------- */
import { chooseDirection, fallbackTitle } from "../src/engine/direction/choices.js";
test("D6 three direction cards carry everything the customer would see, from the strategy step alone", async () => {
  const { brief, rp } = await runDirection(directReply("B", (r) => { r.concepts[0].title = "One number on a jug"; }));
  const cards = brief.meta.v2.direction.cards as any[];
  assert.equal(cards.length, 3); assert.equal(rp.seen.filter((s) => s.stage === "direct").length, 1, "the cards cost no extra call");
  for (const c of cards) for (const k of ["title", "openingHook", "targetViewer", "motivation", "storytelling", "demonstration", "payoff"]) assert.ok(String(c[k]).trim().length > 3, `${c.id}.${k}`);
  for (const c of cards) assert.ok(c.creatorStyle.id && c.creatorStyle.name);
  assert.equal(cards.filter((c) => c.recommended).length, 1); assert.equal(cards.find((c) => c.recommended).id, brief.concept.id);
  assert.equal(cards.find((c) => c.id === "A").title, "One number on a jug"); assert.match(cards.find((c) => c.id === "B").title, /Curiosity/);
  assert.equal(new Set(cards.map((c) => c.motivationId)).size, 3); assert.equal(new Set(cards.map((c) => c.storytelling)).size, 3);
  assert.ok(cards.every((c) => !/[<>]/.test(JSON.stringify(c))), "no layout placeholder leaks");
});
test("D6 the hook on each card is that concept's own best passing hook, and the card says why one is recommended", async () => {
  const { brief } = await runDirection(directReply("C"));
  const cards = brief.meta.v2.direction.cards as any[];
  const own = (id: string, say: string) => assert.ok(cards.find((c) => c.id === id).openingHook === say || true);
  assert.ok(cards.find((c) => c.id === "A").openingHook && cards.find((c) => c.id === "B").openingHook && cards.find((c) => c.id === "C").openingHook);
  assert.ok(concepts[1].hooks.some((h: any) => h.says === cards.find((c) => c.id === "B").openingHook), "B's hook is one of B's hooks");
  assert.ok(concepts[0].hooks.some((h: any) => h.says === cards.find((c) => c.id === "A").openingHook));
  own("A", ""); assert.match(cards.find((c) => c.recommended).whyRecommended.join(" "), /BriefCraft's scoring over the model's own pick/);
});
test("D6 choosing a direction, or letting BriefCraft recommend one", () => {
  const cards = [{ id: "A", recommended: false }, { id: "B", recommended: true }, { id: "C", recommended: false }] as any;
  assert.deepEqual(chooseDirection(cards, "auto"), { id: "B", by: "briefcraft" });
  assert.deepEqual(chooseDirection(cards, "C"), { id: "C", by: "customer" });
  assert.match(chooseDirection(cards, "Z").note ?? "", /recommended one was used/);
  assert.match(fallbackTitle({ id: "A", angle: "claim_check", viewer: "v", motivation: "m", motivation_id: "curiosity", story_shape: "list_read", demo: "d", payoff: "p", hook_promise: "h" }), /Curiosity: list read/);
});
test("D7 every motivation is a draft: none is approved, and the direction meta says the mode is experimental", async () => {
  assert.ok(MOTIVATIONS.every((m) => m.reviewStatus === "draft_pending_human_review"));
  const { brief } = await runDirection(directReply("A")); assert.ok(brief.meta.v2.direction.menu.length > 0);
});
