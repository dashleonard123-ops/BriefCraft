/**
 * Creative engine v2 across ten product categories. Offline, deterministic, no model, no credits.
 *
 * WHAT THESE TESTS PROVE: the engine's mechanical behaviour on very different products: facts kept and downgraded,
 * which frameworks and lessons it offers, whether a concept card is well formed, which hooks pass, timing, claim
 * handling, readiness, and what happens when information is thin. The replies come from fixtures I wrote.
 *
 * WHAT THEY CANNOT PROVE: that a real model writes good hooks, natural dialogue, a coherent story, or a persuasive
 * call to action. Those need real generation and a human reader. They are listed as `todo` at the end so they stay visible.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { generateBriefV2 } from "../src/engine/v2/pipeline.js";
import { replayProvider } from "../src/engine/v2/replay.js";
import { mockProviderV2 } from "../src/server/mockProviderV2.js";
import { Concept } from "../src/engine/v2/concept.js";
import { eligibleFrameworks, shortlist } from "../src/engine/v2/concept.js";
import { CARDS } from "../src/engine/v2/lessons.js";
import { allocate, budget, factCapacity, slotsWindow, totalWindow, wordsIn, type Purpose } from "../src/engine/v2/timing.js";
import { hardFlags, hookGate, interpretationFlags, allStrings, digits, type BeatRow } from "../src/engine/v2/checks.js";
import { recheckV2 } from "../src/engine/v2/recheck.js";
import { buildLedger } from "../src/engine/claims.js";
import { productVocabulary, hasAction } from "../src/engine/craft.js";
import { wordRange } from "../src/engine/checks.js";
import { BriefInput } from "../src/engine/schema.js";
import { CASES, runCase, setLine, v2, type Case } from "./v2-harness.js";

const GENERIC_DEFECT_BEAT = "Anyway, speaking of the weather, tomorrow looks sunny and warm for everyone planning something outdoors.";
const last = (slotOf: (p: any) => string | undefined) => slotOf("next_step");
const clean = new Map<string, Awaited<ReturnType<typeof runCase>>>();
const cleanRun = async (c: Case) => { if (!clean.has(c.id)) clean.set(c.id, await runCase(c)); return clean.get(c.id)!; };
const spokenOf = (b: any) => b.script.beats.map((x: any) => x.says).join(" ");

/* ======================= TECHNICAL BEHAVIOUR (proven offline) ======================= */

test("P0 the ten requested categories are covered, with every requested creative challenge", () => {
  assert.deepEqual(CASES.map((c) => c.label), ["Skincare serum", "Fishing lure", "Software subscription", "Cordless power drill", "Oversized clothing", "Pet slow-feeder bowl", "Coffee concentrate", "Wireless headphones", "Travel suitcase", "Household laundry liquid"]);
  const challenges = new Set(CASES.flatMap((c) => c.challenges));
  for (const need of ["measurable benefits", "visual demonstration", "digital product", "subjective benefits", "unsupported marketing claims", "complex specifications"]) assert.ok(challenges.has(need), need);
});

test("P1 every product completes in four calls and the reply is a full, valid brief", async () => {
  for (const c of CASES) {
    const { brief, counts } = await cleanRun(c);
    assert.equal(v2(brief).calls_used, 4, `${c.id}: ${JSON.stringify(counts)} ${brief.meta.warnings.filter((w) => /direct|stopped/.test(w)).join(" ")}`);
    for (const k of ["research", "strategy", "hooks", "script", "review"]) assert.equal(brief.meta.stages[k]?.ok, true, `${c.id} ${k}`);
    assert.ok(brief.script && brief.shots && brief.claims && brief.creator_guidance && brief.compliance && brief.concept, c.id);
  }
});

test("P2 fact extraction and preservation: supported facts kept exactly, qualifiers kept, noise removed, structured data added", async () => {
  for (const c of CASES) {
    const { brief, seen } = await cleanRun(c);
    const ev = brief.evidence!, led = brief.ledger!;
    // Every supplied fact survives with its own wording and a source label that was not upgraded.
    for (const f of c.supplied) {
      const e = ev.find((x) => x.fact === f);
      assert.ok(e, `${c.id}: lost "${f}"`);
      assert.ok(e.label === "verified" || e.label === "customer_supplied", `${c.id}: "${f}" is ${e.label}`);
      assert.equal(e.excerpt, f, `${c.id}: excerpt changed`);
    }
    // A quote that is not on the page cannot be verified, and the fact never reaches a creative prompt.
    const award = ev.find((x) => /Best Product Award/.test(x.fact));
    if (award) assert.equal(award.label, "needs_confirmation", c.id);
    assert.ok(!seen.filter((s) => s.stage === "direct" || s.stage === "write").some((s) => /Best Product Award/.test(s.prompt)), c.id);
    assert.ok(!/Best Product Award/.test(spokenOf(brief)), c.id);
    // Campaign settings are not facts, and ids stay contiguous.
    assert.ok(!ev.some((x) => /^Target audience|^Campaign objective/.test(x.fact)), c.id);
    assert.deepEqual(ev.map((x) => x.id), ev.map((_, i) => `e${i + 1}`), c.id);
    assert.deepEqual(led.map((x) => x.id), led.map((_, i) => `c${i + 1}`), c.id);
    // Qualifiers in the source travel with the fact.
    for (const e of ev.filter((x) => (x.label === "verified" || x.label === "customer_supplied") && /\b(up to|about|approximately|never|only)\b/i.test(x.fact))) {
      const rec = led.find((l) => l.fact_id === e.id)!;
      assert.ok(rec.qualifications.length > 0, `${c.id}: "${e.fact}" lost its qualifier`);
    }
    // Price and availability come from the page's own structured data, never the model.
    const hasPrice = /"price"/.test(c.page.text);
    assert.equal(ev.some((x) => /^Listed price: /.test(x.fact) && x.label === "verified"), hasPrice, c.id);
    assert.equal(ev.some((x) => /^Listed availability at this shop: in stock/.test(x.fact)), hasPrice, c.id);
    // Reading less: the product block, not the menu.
    assert.ok(v2(brief).window.after <= v2(brief).window.before, c.id);
  }
});

test("P3 knowledge lessons are offered by the product's own signals, at most two, and 'none' is respected", async () => {
  for (const c of CASES) {
    const { brief } = await cleanRun(c);
    const offered: string[] = v2(brief).lessons_offered.map((l: any) => l.id);
    const signals = v2(brief).signals as Record<string, number>;
    assert.ok(offered.length <= 2, c.id);
    for (const id of offered) {
      const card = CARDS.find((x) => x.id === id)!;
      assert.ok(card.needs.some((n) => signals[n]), `${c.id}: ${id} offered without any signal it needs`);
    }
    for (const want of c.expect.cards) assert.ok(offered.includes(want), `${c.id} should be offered ${want} (offered: ${offered})`);
    for (const never of c.expect.notCards) assert.ok(!offered.includes(never), `${c.id} must not be offered ${never}`);
    const used = (brief.concept as any).lesson_use.lesson;
    assert.ok(used === "none" || offered.includes(used), `${c.id}: concept used an unoffered lesson`);
    assert.deepEqual(brief.meta.retrieval!.lessons.map((l) => l.id), offered, c.id);
    assert.equal(brief.meta.retrieval!.fallback, offered.length === 0, c.id);
  }
});

test("P4 creative frameworks are offered only when the evidence supports them", async () => {
  for (const c of CASES) {
    const { brief } = await cleanRun(c);
    const offered: string[] = v2(brief).frameworks_offered;
    const signals = v2(brief).signals;
    assert.deepEqual(offered, shortlist(eligibleFrameworks(signals)).map((f) => f.id), `${c.id}: offered list is the engine's own ranking`);
    for (const want of c.expect.offer) assert.ok(offered.includes(want), `${c.id} should offer ${want} (offered: ${offered})`);
    for (const never of c.expect.notOffer) assert.ok(!offered.includes(never), `${c.id} must not offer ${never}`);
    const angle = (brief.concept as any).angle;
    assert.ok(offered.includes(angle), `${c.id}: chosen angle ${angle}`);
    const angles = [angle, ...brief.alternates!.map((a: any) => a.angle)];
    assert.equal(new Set(angles).size, angles.length, `${c.id}: concepts repeat an angle`);
    assert.ok(brief.alternates!.length >= 1, c.id);
  }
  // Products differ: the derivable-arithmetic frameworks open for exactly the two products whose facts allow them.
  const withMaths = [];
  for (const c of CASES) if ((v2((await cleanRun(c)).brief).frameworks_offered as string[]).includes("claim_check")) withMaths.push(c.id);
  assert.deepEqual(withMaths.sort(), ["coffee", "laundry"]);
});

test("P5 concept cards are well formed, rest on supported facts, and have a filmable action", async () => {
  for (const c of CASES) {
    const { brief } = await cleanRun(c);
    const card = Concept.parse(brief.concept);
    const ok = new Set([...brief.ledger!.filter((l) => l.status === "verified" || l.status === "customer_supplied").map((l) => l.id), ...v2(brief).derived.map((d: any) => d.id)]);
    for (const b of card.basis) assert.ok(ok.has(b), `${c.id}: basis ${b}`);
    assert.equal(card.story[0], "hook", c.id); assert.equal(card.story.at(-1), "next_step", c.id);
    assert.ok(hasAction(card.demo), `${c.id}: demo "${card.demo}"`);
    assert.ok(card.may_not_claim.length >= 1, c.id);
    assert.ok(card.cta_reason.length > 10 && card.payoff.length > 10 && card.tension.length > 10, c.id);
    assert.ok(brief.strategy!.cta === card.cta_reason && brief.audience!.main_objection === card.objection, c.id);
    assert.ok(v2(brief).calls_used === 4 && !v2(brief).strategy_unresolved, `${c.id}: ${JSON.stringify(v2(brief).strategy_unresolved)}`);
  }
});

test("P6 hook validation: good hooks ship, hooks with no subject or invented history are rejected, no replacement call is needed", async () => {
  for (const c of CASES) {
    const { brief, counts } = await cleanRun(c);
    const rejected = (v2(brief).rejected_hooks as { says: string; reasons: string[] }[]);
    const generic = rejected.filter((r) => /^Is it worth it\?$|used this every single day/.test(r.says));
    if (c.id !== "laundry") {
      assert.equal(generic.length, 2, `${c.id}: ${JSON.stringify(rejected)}`);
      assert.match(generic.find((r) => /worth it/.test(r.says))!.reasons.join(), /name what is being tested/);
      assert.match(generic.find((r) => /every single day/.test(r.says))!.reasons.join(), /invents history|longer than eight words/);
      assert.equal(brief.hooks!.length, 3, c.id);
    }
    assert.equal(counts.hookfix, undefined, `${c.id}: no replacement call when three hooks pass`);
    const vocab = productVocabulary({ name: brief.product!.name, brand: brief.product!.brand, category: brief.product!.category, facts: brief.ledger!.filter((l) => l.status !== "needs_confirmation").map((l) => l.statement) });
    const facts = brief.ledger!.filter((l) => l.status === "verified" || l.status === "customer_supplied").map((l) => l.statement);
    for (const h of brief.hooks!) assert.equal(hookGate(h.says, vocab, facts, BriefInput.parse(c.input)).pass, true, `${c.id}: shipped "${h.says}"`);
    assert.equal(brief.script!.beats[0].says, brief.hooks![0].says, c.id);
  }
});

test("P7 script timing: the clock tiles, every spoken beat is inside its word range, total is inside the window", async () => {
  for (const c of CASES) {
    const { brief } = await cleanRun(c);
    const beats = brief.script!.beats;
    const slots = allocate(30, c.story);
    assert.equal(beats.length, slots.length, c.id);
    beats.forEach((b, i) => { assert.equal(b.start, slots[i].start, c.id); assert.equal(b.end, slots[i].end, c.id); });
    for (const [i, b] of beats.entries()) {
      if (b.purpose === "hook" || b.purpose === "observation") continue;
      const n = wordsIn(b.says), r = budget(slots[i].seconds);
      assert.ok(n >= r.min - 1 && n <= r.max + 1, `${c.id} ${slots[i].id} ${n} words, range ${r.min}-${r.max}: "${b.says}"`);
    }
    const obs = slots.filter((s) => s.purpose === "observation").reduce((a, s) => a + s.seconds, 0);
    const total = beats.reduce((a, b) => a + wordsIn(b.says), 0), w = totalWindow(30, obs);
    assert.ok(total >= w.min && total <= w.max, `${c.id}: ${total} words, window ${w.min}-${w.max}`);
    assert.deepEqual(brief.shots!.map((s) => s.timestamp), (() => { const t: string[] = []; let k = 0; for (const s of slots) { if (!t.length || true) t.push(`${s.start}-${s.end}s`); k++; } return t; })(), `${c.id}: one shot per beat in these fixtures`);
    assert.equal(brief.shots!.at(-1)!.timestamp.endsWith("-30s"), true, c.id);
    assert.equal(brief.script!.beats.some((b) => b.delivery === "creator_observation"), c.story.includes("observation"), c.id);
    assert.ok(!v2(brief).flags.some((f: any) => /^(timing|beat_)/.test(f.code)), `${c.id}: ${JSON.stringify(v2(brief).flags.filter((f: any) => /^(timing|beat_)/.test(f.code)))}`);
  }
});

test("P8 claim consistency: statuses match evidence, claim slots cite supported facts, no internal ids reach a creator, derived maths is exact", async () => {
  for (const c of CASES) {
    const { brief } = await cleanRun(c);
    assert.equal(brief.claims!.length, 3, c.id);
    for (const cl of brief.claims!) {
      if (!cl.wording) { assert.equal(cl.status, "needs_confirmation", c.id); continue; }
      for (const id of cl.evidence_ids) { const e = brief.evidence!.find((x) => x.id === id)!; assert.ok(e && e.label === cl.status, `${c.id}: claim "${cl.wording}" is ${cl.status} but ${id} is ${e?.label}`); }
    }
    const text = [...brief.creator_guidance!.dos, ...brief.creator_guidance!.donts, ...brief.creator_guidance!.can_adapt, ...brief.filming_checklist!, ...brief.compliance!.flags].join("\n");
    assert.ok(!/\b[ced]\d+\b|\bR\d\b|ledger/i.test(text), `${c.id}: internal id in creator text`);
    assert.deepEqual(v2(brief).derived.map((d: any) => d.kind), c.expect.derived, c.id);
    for (const d of v2(brief).derived) {
      assert.ok(d.qualifications.length >= 1 && d.inputs.length >= 2, c.id);
      if (d.kind === "uses_from_size_and_dose") { const [a, b] = d.statement.match(/\d+(?:\.\d+)?/g)!.map(Number); assert.equal(Math.floor(a / b), Number(d.value), c.id); }
    }
    assert.ok(!v2(brief).flags.some((f: any) => f.severity === "block"), `${c.id}: ${JSON.stringify(v2(brief).flags.filter((f: any) => f.severity === "block"))}`);
  }
});

test("P9 hook payoff: a body that never returns to the hook is flagged for review, and the clean fixtures are not", async () => {
  for (const c of CASES) {
    const { brief } = await cleanRun(c);
    assert.ok(!v2(brief).flags.some((f: any) => f.code === "hook_no_payoff"), `${c.id}: false payoff flag`);
    const { brief: off } = await runCase(c, (w, slotOf) => {
      w.beats.forEach((b) => { if (b.id !== slotOf("hook")) { b.says = GENERIC_DEFECT_BEAT.split(" ").slice(0, budgetWords(c, b.id, slotOf)).join(" ") + "."; b.camera = "Creator waves at the camera"; } });
      w.shots.forEach((s) => (s.action = "Waves at the camera"));
    });
    const flag = v2(off).flags.find((f: any) => f.code === "hook_no_payoff");
    assert.ok(flag, `${c.id}: unrelated body not flagged`);
    assert.equal(flag.severity, "review", "lexical overlap is a review item, never a blocker");
  }
});
function budgetWords(c: Case, id: string, slotOf: (p: any) => string | undefined) { const slots = allocate(30, c.story); const s = slots.find((x) => x.id === id)!; return Math.min(16, budget(s.seconds).target); }

const MUTATIONS: { name: string; code: string; severity: "block" | "review"; applies: (c: Case) => boolean; mutate: (c: Case) => Parameters<typeof runCase>[1] }[] = [
  { name: "invented personal history", code: "invented_experience", severity: "block", applies: () => true, mutate: () => (w, s) => setLine(w, s("setup"), (t) => `${t} I've been using this every morning for months.`) },
  { name: "unsupplied link and urgency in the call to action", code: "unsupported_cta", severity: "block", applies: () => true, mutate: () => (w, s) => setLine(w, last(s), () => "Get it at www.shop-example.com today only.") },
  { name: "link in bio", code: "unsupported_cta", severity: "block", applies: () => true, mutate: () => (w, s) => setLine(w, last(s), () => "Grab one from the link in my bio.") },
  { name: "household-unit dose", code: "unsupported_dosage", severity: "block", applies: (c) => c.measures, mutate: () => (w, s) => setLine(w, s("proof"), (t) => `${t} One scoop does it.`) },
  { name: "page marketing wording repeated as the creator's own", code: "unattributed_claim", severity: "block", applies: (c) => !!c.marketingLine && c.expect.marketingFacts, mutate: (c) => (w, s) => setLine(w, s("setup"), () => c.marketingLine!) },
  { name: "a superlative the page never makes", code: "unsupported_claim", severity: "block", applies: (c) => !!c.marketingLine && !c.expect.marketingFacts, mutate: (c) => (w, s) => setLine(w, s("setup"), () => c.marketingLine!) },
  { name: "unsupplied trial offer in the call to action", code: "unsupported_cta", severity: "block", applies: (c) => !c.offerSupplied, mutate: () => (w, s) => setLine(w, last(s), () => "Start your free trial today.") },
];

test("P10 creator readiness: clean fixtures are ready, and every seeded defect is caught and blocks", async () => {
  for (const c of CASES) {
    const { brief } = await cleanRun(c);
    assert.equal(brief.meta.creator_ready, true, `${c.id}: ${brief.meta.blockers}`);
    for (const m of MUTATIONS.filter((x) => x.applies(c))) {
      const r = await runCase(c, m.mutate(c));
      const flags = v2(r.brief).flags as any[];
      assert.ok(flags.some((f) => f.code === m.code && f.severity === m.severity), `${c.id}: "${m.name}" not caught as ${m.code}. Flags: ${JSON.stringify(flags.filter((f) => f.severity !== "note").map((f) => f.code))}`);
      assert.ok(r.brief.meta.creator_ready === false || r.counts.rewrite === 1 && r.brief.meta.creator_ready, `${c.id}: "${m.name}" left the brief ready`);
      for (const b of r.brief.meta.blockers ?? []) assert.ok(/^(Beat \d|Hook \d|Shot \d|The |Product)/.test(b), `${c.id}: unrendered blocker "${b}"`);
    }
  }
});

test("P11 the page's marketing wording is fine when attributed, and an overlong beat is reported against its own budget", async () => {
  for (const c of CASES.filter((x) => x.marketingLine)) {
    const attributed = `The page says: ${c.marketingLine!.replace(/^It's /, "it's ").replace(/^It /, "it ")}`;
    const r = await runCase(c, (w, s) => setLine(w, s("setup"), () => attributed));
    assert.ok(!v2(r.brief).flags.some((f: any) => f.code === "unattributed_claim"), `${c.id}: attributed wording was blocked: ${attributed}`);
  }
  for (const c of CASES) {
    const r = await runCase(c, (w, s) => setLine(w, s("setup"), (t) => `${t} ${t} ${t}`));
    const f = (v2(r.brief).flags as any[]).filter((x) => x.code === "beat_over_budget" || x.code === "timing_total");
    assert.ok(f.length, c.id);
    assert.ok(f.some((x) => x.code === "beat_over_budget" ? /^B\d+$/.test(x.target) : true), c.id);
  }
});

test("P12 appropriate call to action: a supplied offer may be used, an unsupplied one never, and the last beat always has a next step", async () => {
  for (const c of CASES) {
    const { brief } = await cleanRun(c);
    const lastBeat = brief.script!.beats.at(-1)!;
    assert.equal(lastBeat.purpose, "next_step", c.id);
    assert.match(lastBeat.says, /\b(check|compare|try|read|do|measure|pick|see|look)\b/i, `${c.id}: "${lastBeat.says}"`);
    assert.ok(!/https?:|www\.|\.com|link in|bio|code\b|discount|% off/i.test(lastBeat.says), c.id);
    assert.equal(/free trial/i.test(lastBeat.says), c.offerSupplied, `${c.id}: trial wording only where the customer supplied it`);
  }
});

test("P13 determinism: running a case twice gives the same brief, apart from timestamps and durations", async () => {
  for (const c of [CASES[0], CASES[6], CASES[9]]) {
    const a = (await runCase(c)).brief, b = (await runCase(c)).brief;
    const strip = (x: any) => JSON.stringify(x, (k, v) => (["generated_at", "elapsed_s", "ms", "calls"].includes(k) ? undefined : v));
    assert.equal(strip(a), strip(b), c.id);
  }
});

/* ======================= LIMITED INFORMATION ======================= */

const THIN: { id: string; name: string; info: string }[] = [
  { id: "serum", name: "Lumera Serum", info: "A niacinamide serum in a glass bottle." },
  { id: "lure", name: "Ripple Minnow", info: "A sinking minnow lure for casting." },
  { id: "software", name: "TaskLoop", info: "A project planner with a free plan." },
  { id: "drill", name: "Forge Drill", info: "An 18V cordless drill driver." },
  { id: "oversized", name: "Slouch Hoodie", info: "An oversized cotton hoodie." },
  { id: "feeder", name: "SlowSnack Bowl", info: "A slow feeder bowl for dogs." },
  { id: "coffee", name: "NightOwl Cold Brew", info: "A cold brew coffee concentrate." },
  { id: "headphones", name: "Aria Headphones", info: "Wireless over-ear headphones." },
  { id: "suitcase", name: "Voyager Case", info: "A hard-shell carry-on suitcase." },
  { id: "laundry", name: "Kin Kin Laundry Liquid", info: "A plant-based laundry liquid." },
];

test("L1 limited information: one sentence per product still completes honestly, offers nothing it can't support, and says the video should be shorter", async () => {
  for (const t of THIN) {
    const b = await generateBriefV2({ product_name: t.name, product_info: t.info, platform: "TikTok", duration_s: 30, market: "US" }, mockProviderV2(), () => {});
    assert.equal(b.meta.stages.script?.ok, true, t.id);
    assert.ok(b.evidence!.length <= 2, `${t.id}: ${b.evidence!.length} facts from one sentence`);
    assert.deepEqual(v2(b).derived, [], t.id);
    assert.deepEqual(v2(b).lessons_offered, [], `${t.id}: no lesson forced onto a one-line product`);
    assert.ok(!(v2(b).frameworks_offered as string[]).some((f) => ["claim_check", "cost_breakdown", "comparison", "visual_transformation", "unexpected_use", "myth_test"].includes(f)), `${t.id}: ${v2(b).frameworks_offered}`);
    assert.ok(v2(b).capacity_s < 25, `${t.id}: capacity ${v2(b).capacity_s}`);
    assert.ok(v2(b).flags.some((f: any) => f.code === "thin_information"), t.id);
    assert.equal(v2(b).calls_used, 4, t.id);
    // A short script recommends a shorter video that the words really fit, never filler.
    const words = b.script!.beats.reduce((a, x) => a + wordsIn(x.says), 0);
    if (v2(b).flags.some((f: any) => f.code === "timing_short")) {
      const rec = b.meta.recommended_duration_s!;
      assert.ok(rec && rec % 5 === 0 && rec < 30, `${t.id}: recommended ${rec}`);
      const r = slotsWindow(allocate(rec, ["hook", "setup", "proof", "payoff", "next_step"])); assert.ok(words >= r.min && words <= r.max, `${t.id}: ${words} words do not fit ${rec}s (${r.min}-${r.max})`);
    }
  }
});

/* ======================= REGRESSIONS ======================= */

test("R1 cold-brew regression: a household unit is caught when the facts give a measure in any spelling of the unit", () => {
  const b = JSON.parse(readFileSync("evals/output-thinking/off/cold-brew.json", "utf8"));
  const input = BriefInput.parse(b.input);
  const ledger = b.ledger ?? buildLedger(b.evidence, input);
  const rows: BeatRow[] = b.script.beats.map((x: any, i: number) => ({ id: `B${i + 1}`, start: x.start, end: x.end, delivery: x.delivery, says: x.says, camera: x.camera, on_screen_text: x.on_screen_text ?? "", purpose: i === 0 ? "hook" : "proof" }));
  const slots = rows.map((r) => ({ id: r.id, purpose: r.purpose as any, start: r.start, end: r.end, seconds: r.end - r.start, ...budget(r.end - r.start) }));
  const flags = hardFlags({ beats: rows, hooks: b.hooks.map((h: any) => ({ says: h.says, camera: h.camera, on_screen_text: h.on_screen_text })), shots: [], ledger, derived: [], input, seconds: 30, slots, leadOk: true });
  const dose = flags.filter((f) => f.code === "unsupported_dosage");
  assert.ok(dose.some((f) => f.severity === "block" && /cup/.test(f.quote ?? "")), JSON.stringify(flags.map((f) => [f.code, f.target])));
  // The root cause: "1 litre" was not recognised as a measurement. Every common spelling now is.
  for (const fact of ["Packaged in a 1 litre bottle", "Packed in a 500 millilitre bottle", "Comes in a 250 gram tub", "Holds 8 fl oz", "Contains 2 kg"]) {
    const l = buildLedger([{ id: "e1", fact, label: "verified" as const, source: "https://x.test/", excerpt: fact }], {});
    const f = interpretationFlags(allStrings([], [{ says: "How much goes in a cup?", camera: "", on_screen_text: "" }], []), [], l, []);
    assert.ok(f.some((x) => x.code === "unsupported_dosage"), fact);
  }
  const noMeasure = buildLedger([{ id: "e1", fact: "Made from soft cotton", label: "verified" as const, source: "https://x.test/", excerpt: "Made from soft cotton" }], {});
  assert.equal(interpretationFlags(allStrings([], [{ says: "How much goes in a cup?", camera: "", on_screen_text: "" }], []), [], noMeasure, []).length, 0, "no measure in the facts, nothing to contradict");
  // In camera notes the same words are a review item, not a blocker.
  const cam = interpretationFlags(allStrings([], [], [{ n: 1, action: "Pours a cup of the concentrate into a glass" }]), [], buildLedger([{ id: "e1", fact: "Packaged in a 1 litre bottle", label: "verified" as const, source: "https://x.test/", excerpt: "Packaged in a 1 litre bottle" }], {}), []);
  assert.deepEqual(cam.map((f) => f.severity), ["review"]);
});

test("R2 shorter-duration recommendation: too few honest words recommend a shorter video, not filler", () => {
  const ledger = buildLedger([{ id: "e1", fact: "A mug", label: "verified" as const, source: "https://x.test/", excerpt: "A mug" }], {});
  const input = BriefInput.parse({ product_info: "A mug", duration_s: 30 });
  const story: Purpose[] = ["hook", "setup", "proof", "payoff", "next_step"];
  const slots = allocate(30, story);
  const win = slotsWindow(slots);
  const words = (n: number) => Array.from({ length: n }, () => "word").join(" ") + ".";
  // Spread N words over the beats in proportion to each beat's own pacing.
  const make = (total: number): BeatRow[] => slots.map((s) => ({ id: s.id, start: s.start, end: s.end, delivery: "to_camera", says: words(Math.max(1, Math.round((total * s.target) / win.target))), camera: "x", on_screen_text: "", purpose: s.purpose }));
  const ctx = (b: BeatRow[]) => ({ beats: b, hooks: [{ says: b[0].says, camera: "", on_screen_text: "" }], shots: [], ledger, derived: [], input, seconds: 30, slots, leadOk: true });
  const short = hardFlags(ctx(make(Math.round(win.target * 0.5)))).find((f) => f.code === "timing_short")!;
  assert.equal(short.severity, "block");
  const rec = Number(short.text.match(/so a (\d+)s video is recommended instead of adding filler/)![1]);
  assert.ok(rec % 5 === 0 && rec < 30 && rec >= 10);
  // The recommended length is one the words genuinely fit: inside that length's own window.
  const fitWords = make(Math.round(win.target * 0.5)).reduce((a, b) => a + wordsIn(b.says), 0);
  const rw = slotsWindow(allocate(rec, story));
  assert.ok(fitWords >= rw.min && fitWords <= rw.max, `${fitWords} words vs ${rec}s window ${rw.min}-${rw.max}`);
  const near = hardFlags(ctx(make(Math.round(win.min * 0.9)))).find((f) => f.code === "timing_short");
  assert.equal(near?.severity, "review", "just under the floor is a review item, not a block");
  assert.equal(hardFlags(ctx(make(win.target))).some((f) => f.code === "timing_short"), false, "inside the window");
  assert.equal(factCapacity(2, 0), 16); assert.equal(factCapacity(9, 2), 52);
  // The recommendation survives a customer edit, and disappears when the edit restores the length.
  return (async () => {
    const c = CASES[0];
    const r = await runCase(c, (w, s) => { for (const p of ["setup", "proof", "payoff"] as const) setLine(w, s(p), (t) => t.split(" ").slice(0, 4).join(" ") + "."); });
    assert.notEqual(r.brief.meta.status, "ready_for_creator_review");
    assert.ok(r.brief.meta.recommended_duration_s && r.brief.meta.recommended_duration_s < 30, String(r.brief.meta.recommended_duration_s));
    assert.match(r.brief.meta.blockers!.join(" "), /video is recommended instead of adding filler/);
    const re = recheckV2(r.brief);
    assert.equal(re.recommended_duration_s, r.brief.meta.recommended_duration_s);
    assert.equal(recheckV2((await cleanRun(c)).brief).recommended_duration_s, undefined);
  })();
});

test("R3 spoken numbers are read the way people say them", () => {
  const cases: [string, string][] = [["two hundred fifty grams", "250 grams"], ["three hundred and twenty gsm", "320 gsm"], ["twenty five", "25"], ["five hundred millilitres", "500 millilitres"], ["Bluetooth five point three", "Bluetooth 5.3"], ["thirty eight litres", "38 litres"], ["one hundred percent", "100 percent"], ["twenty-five", "25"]];
  for (const [said, want] of cases) assert.equal(digits(said), want);
});

/* ======================= REVIEW OF THE LIBRARY ======================= */

test("L2 lesson-card coverage across the ten products (the numbers behind the review in V2_PRODUCT_MATRIX.md)", async () => {
  const offeredBy: Record<string, string[]> = Object.fromEntries(CARDS.map((c) => [c.id, [] as string[]]));
  for (const c of CASES) for (const l of v2((await cleanRun(c)).brief).lessons_offered) offeredBy[l.id].push(c.id);
  const never = Object.keys(offeredBy).filter((k) => offeredBy[k].length === 0);
  console.log("# lesson coverage:", JSON.stringify(offeredBy));
  assert.ok(Object.values(offeredBy).every((v) => v.length <= CASES.length));
  assert.ok(CASES.filter((c) => v2(clean.get(c.id)!.brief).lessons_offered.length === 0).length <= 2, "at most two products get no lesson at all");
  assert.ok(never.every((id) => CARDS.some((c) => c.id === id)));
  assert.ok(offeredBy["claim-check"].sort().join() === "coffee,laundry", "claim-check serves exactly the two products with checkable numbers");
});

/* ======================= WHAT THESE TESTS CANNOT SHOW ======================= */
/* Each of these needs a real model and a human reader. They stay here so nobody mistakes green tests for good writing. */
test.todo("QUALITY: a real model's hooks create genuine curiosity for this viewer (editor step plus human rating)");
test.todo("QUALITY: dialogue sounds like a person talking, not a spec sheet (blind human rating against the hand-written targets)");
test.todo("QUALITY: the three concepts are genuinely different and the recommended one is the best (human judgement of concept depth)");
test.todo("QUALITY: the principle named in lesson_use really appears in the beat it names (editor verdict calibrated on known examples)");
test.todo("QUALITY: the call to action is persuasive as well as permitted");
test.todo("RELIABILITY: how often a real model returns valid JSON, offered angles and valid fact ids (retry rate across products)");
test.todo("RELIABILITY: the editor's verdicts are consistent from run to run (repeat the same script several times)");
test.todo("COST: real token and time figures per stage (the offline numbers are estimates)");
