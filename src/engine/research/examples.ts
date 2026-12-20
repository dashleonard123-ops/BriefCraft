import { contentStems } from "../craft.js";
import type { Signals } from "../v2/signals.js";
import { registry, type Registry } from "./registry.js";
import type { ExampleLink, WorkedExample } from "./schema.js";

/**
 * Worked teaching examples at run time.
 *
 * A worked example is offered because it teaches the SAME CREATIVE CHALLENGE as the concept in hand (shared technique, shared product
 * signals, shared motivation), never because it comes from the same industry. At most two are offered, usually fewer, and zero is a normal
 * outcome. They are shown in a compact form and always with what must not be copied.
 */
export type ExampleQuery = {
  signals: Signals;
  /** Technique / craft ids already selected for this brief. */
  entryIds: readonly string[];
  motivations?: readonly string[];
  /** Product vocabulary (content stems), used to decide which of an example's own words are ordinary for this product. */
  vocab?: ReadonlySet<string>;
  /** Examples already used in this customer's recent briefs. */
  recent?: readonly string[];
};
export type ExampleOptions = { max?: number; minScore?: number; batches?: string[]; reg?: Registry };
export type ExampleCandidate = { id: string; pattern: string; score: number; reasons: string[]; declined?: string };
export type ExampleSelection = { chosen: { example: WorkedExample; link: ExampleLink; score: number; reasons: string[] }[]; considered: ExampleCandidate[] };

export const EXAMPLE_MIN_SCORE = 4;

/** Signals nearly every product has. Sharing one says nothing about a shared creative challenge, so they never count. */
export const GENERIC_SIGNALS: ReadonlySet<string> = new Set(["visual", "observable_result", "rich_facts", "price", "steps", "instruction"]);
export function scoreExample(link: ExampleLink, q: ExampleQuery): { score: number; reasons: string[]; specific: number } {
  const reasons: string[] = []; let score = 0;
  const shared = link.entryIds.filter((e) => q.entryIds.includes(e));
  if (shared.length) { score += 2 * shared.length; reasons.push(`shares technique ${shared.join(", ")}`); }
  const sig = link.signals.filter((s) => !GENERIC_SIGNALS.has(s) && (q.signals[s] ?? 0) >= 2);
  if (sig.length) { score += Math.min(3, 1.5 * sig.length); reasons.push(`same product signals: ${sig.join(", ")}`); }
  const mot = link.motivations.filter((m) => (q.motivations ?? []).includes(m));
  if (mot.length) { score += 1; reasons.push(`same motivation: ${mot.join(", ")}`); }
  return { score, reasons, specific: sig.length };
}

export function selectExamples(q: ExampleQuery, opts: ExampleOptions = {}): ExampleSelection {
  const reg = opts.reg ?? registry(); const max = opts.max ?? 2; const floor = opts.minScore ?? EXAMPLE_MIN_SCORE;
  const considered: ExampleCandidate[] = [];
  for (const { example, link, batchId } of reg.worked.values()) {
    if (!link) continue;
    if (opts.batches && !opts.batches.includes(batchId)) continue;
    const s = scoreExample(link, q);
    // an example about a challenge that needs a technique must share one, so a signal match alone cannot carry it
    const sharedTech = link.entryIds.some((e) => q.entryIds.includes(e));
    const recent = (q.recent ?? []).includes(example.id);
    considered.push({ id: example.id, pattern: link.pattern, score: recent ? s.score - 1.5 : s.score, reasons: s.reasons, declined: s.score < floor ? "below the relevance floor" : !sharedTech ? "no shared technique (signals alone are not enough)" : !s.specific ? "no specific product signal in common (generic signals do not count)" : recent ? "used in a recent brief" : undefined });
  }
  considered.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  const chosen: ExampleSelection["chosen"] = []; const patterns = new Set<string>();
  for (const c of considered) {
    if (chosen.length >= max) { c.declined ??= "example limit reached"; continue; }
    if (c.declined) continue;
    if (c.score < floor) { c.declined = "below the relevance floor"; continue; }
    if (patterns.has(c.pattern)) { c.declined = "same pattern as a chosen example"; continue; }
    const w = reg.worked.get(c.id)!; patterns.add(c.pattern);
    chosen.push({ example: w.example, link: w.link!, score: c.score, reasons: c.reasons });
  }
  return { chosen, considered };
}

/** The compact form the writer sees: problem, weak, stronger, why, how it transfers, what must never be copied. */
export function compactExample(w: WorkedExample, link: ExampleLink, vocab: ReadonlySet<string> = new Set()): string {
  // A word that names the example's own product is a trap only for another product; if the product in hand really is a tent, "never reuse tent" would contradict its own facts.
  const own = link.ownWords.filter((o) => ![...contentStems(o)].some((s) => vocab.has(s))).slice(0, 4);
  const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s);
  const why = w.explanationOfImprovements.slice(0, 2).map((x) => clip(x, 130)).join(" ");
  const never = [`never reuse its product or setting${own.length ? ` (${own.join(", ")})` : ""}, its wording or any result it implies`, clip(w.transferRestrictions, 110)].join("; ");
  return [
    `WORKED EXAMPLE (${link.pattern.replace(/_/g, " ")})`,
    `  Problem: ${clip(w.creativeChallenge.split(" — ")[0], 110)}`,
    `  Weak: ${clip(w.weakScript, 170)}`,
    `  Stronger: ${clip(w.improvedScript, 230)}`,
    `  Why it works: ${why}`,
    `  Transfers as: ${clip(w.appliedStorytellingTechnique, 120)}`,
    `  Never copy: ${never}.`,
  ].join("\n");
}

export function examplesBlock(sel: ExampleSelection, vocab: ReadonlySet<string> = new Set()): string {
  if (!sel.chosen.length) return "";
  return ["Study the SHAPE of these, not the words. They show a creative challenge being handled; none of their facts, nouns or lines belong in this brief.", ...sel.chosen.map((c) => compactExample(c.example, c.link, vocab))].join("\n");
}

/** Ordinary words that may appear in any script and are never evidence of copying. */
const ORDINARY = new Set(("one two three first next then here now look see show watch check hold open close pick put take let try make this that with from into over just really again still only back before after what when where which while about also keep find ready").split(" "));
const words = (s: string) => s.toLowerCase().replace(/[’']/g, "").split(/[^a-z0-9]+/).filter(Boolean);
const grams = (s: string, n: number) => { const w = words(s); const out: string[] = []; for (let i = 0; i + n <= w.length; i++) out.push(w.slice(i, i + n).join(" ")); return out; };
const ordinaryGram = (g: string) => g.split(" ").filter((w) => !ORDINARY.has(w) && w.length > 2).length < 2;

export type Contamination = { id: string; kind: "phrase" | "own_word"; detail: string };
/**
 * Does a script borrow from a worked example it was shown? A phrase of four or more words shared with the example's lines is
 * borrowing unless it is ordinary language; one of the example's own distinctive words is borrowing unless the product's own
 * facts use that word. Checked against the examples that were shown, and against every example in the library for own words.
 */
export function exampleContamination(script: string, examples: readonly { example: WorkedExample; link: ExampleLink }[], vocab: ReadonlySet<string> = new Set()): Contamination[] {
  const out: Contamination[] = []; const mine = new Set(grams(script, 4));
  const text = script.toLowerCase();
  for (const { example, link } of examples) {
    const theirs = grams(`${example.weakScript} ${example.improvedScript}`, 4);
    const hit = theirs.find((g) => mine.has(g) && !ordinaryGram(g));
    if (hit) out.push({ id: example.id, kind: "phrase", detail: `"${hit}" is a phrase from ${example.id}` });
    for (const w of link.ownWords) {
      const re = new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`);
      const stems = contentStems(w);
      const inVocab = [...stems].some((s) => vocab.has(s)) || vocab.has(w);
      if (re.test(text) && !inVocab) out.push({ id: example.id, kind: "own_word", detail: `"${w}" belongs to ${example.id}'s own product` });
    }
  }
  return out;
}

// ---- three-tier retrieval (experimental) ------------------------------------------------------------------------
/**
 * The 20 worked examples teach five universal storytelling techniques, stated in the researcher's own words in each example's
 * `appliedStorytellingTechnique`. They are the bridge between a specific example and a general lesson.
 *   tier 1  direct match: the example shares a selected technique AND a specific product signal (selectExamples, unchanged)
 *   tier 2  cross-industry principle match: the product can use the example's universal technique AND shares a specific signal with
 *           the example's challenge, with no shared technique required (at most one, and only to fill a free place)
 *   tier 3  general lesson: when no example is relevant, the universal technique alone, with NO example text, product, or number
 * Nothing is forced: each tier has its own floor, and an empty result is a normal outcome.
 */
export const estimateTokensOf = (s: string) => Math.ceil(s.length / 3.9);
export type PrincipleId = "reference_state" | "prediction_reveal" | "words_direct" | "extend_scene" | "evidence_stop";
export const PRINCIPLES: Record<PrincipleId, { technique: string; lesson: string }> = {
  reference_state: { technique: "Place a visible reference, change one state and inspect what moved.", lesson: "Put something familiar in view as a reference, change one thing, and let the viewer see what moved." },
  prediction_reveal: { technique: "Ask for a prediction and reveal the detail needed to judge it.", lesson: "Ask what the viewer expects, then show only the detail they need to check their guess." },
  words_direct: { technique: "Let the words direct attention to the next inspection.", lesson: "Write each line so it points at the next thing to look at; the words and the picture stay on one question." },
  extend_scene: { technique: "Extend the scene until the next practical question has an answer.", lesson: "Do not cut at the first answer; stay in the scene until the question a viewer would ask next is answered." },
  evidence_stop: { technique: "Stop at the last decision the evidence supports.", lesson: "Go as far as the facts and the footage allow and stop there; say what is still unknown." },
};
const PRINCIPLE_OF = new Map(Object.entries(PRINCIPLES).map(([id, p]) => [p.technique, id as PrincipleId]));
/** The universal technique an example uses: the researcher's explicit declaration when there is one, otherwise the sentence the original twenty carry. */
export const principleOf = (w: WorkedExample, link?: ExampleLink): PrincipleId | undefined => link?.principleId ?? w.retrieval?.principleId ?? PRINCIPLE_OF.get(w.appliedStorytellingTechnique);

export type TierQuery = ExampleQuery & { kind?: "physical" | "software" | "service"; /** Product risk classes (see classifyRisk). An example whose notFor names one is never offered. */ risk?: readonly string[]; /** What the customer supplied. An example that assumes an offer, destination or notes needs them. */ has?: { offer?: boolean; destination?: boolean; customer_notes?: boolean }; /** Reserved: challenge tags a future READ step may emit. Inactive while absent. */ challengeTags?: readonly string[]; /** The product's own facts and category, as text. Used to confirm that a challenge is really shared. */ factText?: string };
const has = (q: ExampleQuery, ...k: string[]) => k.filter((x) => (q.signals[x] ?? 0) >= 2).length;
/**
 * How strongly a product can use each universal technique, from its own signals (0 = cannot). Generic signals alone never open one
 * except where the technique is genuinely universal (words_direct needs a demonstrable thing; evidence_stop needs a limit, a
 * non-physical product, or too little information to say more).
 */
export function principleStrength(id: PrincipleId, q: TierQuery): number {
  const physical = q.kind !== "software" && q.kind !== "service";
  switch (id) {
    case "reference_state": return physical ? has(q, "measured", "capacity", "constraint", "reset_work", "small_visible") : 0;
    case "prediction_reveal": return physical ? has(q, "finite_count", "small_visible", "placement", "choice_options", "variants") : 0;
    case "words_direct": return has(q, "observable_result", "visual") >= 1 ? 1 + has(q, "sensory", "audible", "modes", "moving_path", "small_visible") : 0;
    case "extend_scene": return has(q, "reset_work", "recurring_use", "steps", "moving_path", "placement");
    case "evidence_stop": return has(q, "condition", "constraint", "thin") + (q.kind && q.kind !== "physical" ? 1 : 0) + ((q.signals.thin ?? 0) ? 1 : 0);
  }
}

/** Words that appear in most worked examples and say nothing about which challenge one teaches. */
const CHALLENGE_STOP = new Set(["show", "check", "one", "use", "see", "product", "result", "detail", "make", "visible", "full", "place", "hold", "inspect", "read", "compar", "exact", "variant", "claim", "guarante", "promis", "fit"]);
const stemCache = new WeakMap<WorkedExample, Set<string>>();
/** The words that describe an example's own challenge: its facts, feature chain and evidence, minus its own product words. Taken from the researcher's text, not written by hand. */
export function challengeStems(w: WorkedExample, link: ExampleLink): Set<string> {
  const hit = stemCache.get(w); if (hit) return hit;
  const own = new Set(link.ownWords.flatMap((x) => [...contentStems(x)]));
  const f = w.featureToBenefit;
  const text = [w.productFacts.join(" "), f.feature, f.functionalConsequence, f.relevantCustomerSituation, f.observableDemonstration, w.requiredEvidence, w.appliedVisualTechnique].join(" ");
  const out = new Set([...contentStems(text)].filter((x) => !own.has(x) && !CHALLENGE_STOP.has(x) && x.length > 3));
  stemCache.set(w, out); return out;
}
/** Direct challenge match. Three kinds of agreement, each measured: a shared technique, a specific product signal, and shared challenge words in the facts. */
export function scoreChallenge(w: WorkedExample, link: ExampleLink, q: TierQuery): { score: number; tech: number; spec: number; lex: number; reasons: string[] } {
  const tech = link.entryIds.filter((e) => q.entryIds.includes(e)).length;
  const spec = link.signals.filter((s) => !GENERIC_SIGNALS.has(s) && (q.signals[s] ?? 0) >= 2).length;
  const mine = q.factText ? contentStems(q.factText) : new Set<string>();
  const shared = [...challengeStems(w, link)].filter((x) => mine.has(x));
  const lex = shared.length;
  const reasons = [...(tech ? [`shares technique ${link.entryIds.filter((e) => q.entryIds.includes(e)).join(", ")}`] : []), ...(spec ? [`same product signals: ${link.signals.filter((s) => !GENERIC_SIGNALS.has(s) && (q.signals[s] ?? 0) >= 2).join(", ")}`] : []), ...(lex ? [`same challenge words: ${shared.slice(0, 4).join(", ")}`] : [])];
  return { score: 2 * Math.min(2, tech) + 1.5 * Math.min(2, spec) + 1.5 * Math.min(6, lex) + ((q.recent ?? []).includes(w.id) ? -1.5 : 0), tech, spec, lex, reasons };
}
/** Tier 3: the single universal technique this product can best use, as a lesson with no example attached. Empty when none applies. */
export function generalLessons(q: TierQuery, max = 1): GeneralLesson[] {
  const ranked = (Object.keys(PRINCIPLES) as PrincipleId[]).map((id) => ({ id, s: principleStrength(id, q) })).filter((x) => x.s >= 1).sort((a, b) => b.s - a.s || a.id.localeCompare(b.id)).slice(0, max).map((x) => ({ tier: 3 as const, principle: x.id, text: PRINCIPLES[x.id].lesson, strength: x.s }));
  // When no signal opens any technique, the one universal lesson that needs no product fact is still true and safe: say only what the facts support.
  // It says nothing about the product, shows no example, and is given only when there is nothing else. The other four lessons presuppose something to demonstrate, so they are never given this way.
  if (!ranked.length) return [{ tier: 3, principle: "evidence_stop", text: PRINCIPLES.evidence_stop.lesson, strength: 0, fallback: true }];
  return ranked;
}
/** True when nothing the engine recognised about the product is specific enough to choose an example or a technique. */
export const lowEvidence = (signals: Record<string, number>): boolean => !Object.entries(signals).some(([k, v]) => v >= 2 && !GENERIC_SIGNALS.has(k));
export type TieredPick = { tier: 1 | 2; example: WorkedExample; link: ExampleLink; score: number; reasons: string[] };
export type GeneralLesson = { tier: 3; principle: PrincipleId; text: string; strength: number; /** Given because nothing about the product opened any universal technique; only the honesty lesson, which needs no product fact, is ever given this way. */ fallback?: boolean };
export type TieredSelection = { examples: TieredPick[]; lessons: GeneralLesson[]; considered: (ExampleCandidate & { tier?: 1 | 2 })[] };
/** Measured offline on 38 products: at 6 the picks were all relevant; between 5 and 6 about half were not (see docs/research/batch-002/example-coverage.md). */
export const TIER1_FLOOR = 6, TIER2_FLOOR = 5;

/**
 * An index over the worked-example library so selection touches only the examples that could qualify, however many there are.
 * An example can qualify only through a specific (non-generic) product signal it declares, so the candidates are exactly the examples
 * indexed under a specific signal the product has. Built once per registry.
 */
export type ExampleIndex = { bySignal: Map<string, string[]>; size: number };
const indexes = new WeakMap<Registry, ExampleIndex>();
export function exampleIndex(reg: Registry): ExampleIndex {
  let ix = indexes.get(reg); if (ix && ix.size === reg.worked.size) return ix;
  ix = { bySignal: new Map(), size: reg.worked.size };
  for (const w of reg.worked.values()) for (const s of w.link?.signals ?? []) if (!GENERIC_SIGNALS.has(s)) { const a = ix.bySignal.get(s) ?? []; a.push(w.example.id); ix.bySignal.set(s, a); }
  indexes.set(reg, ix); return ix;
}
/** Hard gates an explicit declaration can carry. They only ever remove an example; none of them can add one. The first twenty declare none. */
function gate(link: ExampleLink, q: TierQuery): string | undefined {
  if (link.kinds.length && q.kind && !link.kinds.includes(q.kind)) return `not for ${q.kind} products`;
  const risk = link.notFor.find((r) => q.risk?.includes(r)); if (risk) return `never offered for ${risk} products`;
  const need = link.needs.find((n) => q.has && !q.has[n]); if (need) return `assumes a customer-supplied ${need.replace("_", " ")} that was not supplied`;
  return undefined;
}
export function selectTiered(q: TierQuery, opts: ExampleOptions & { tier2?: boolean; tier3?: boolean; tier1Floor?: number; tier2Floor?: number; explainAll?: boolean } = {}): TieredSelection {
  const reg = opts.reg ?? registry(); const max = opts.max ?? 2; const f1 = opts.tier1Floor ?? TIER1_FLOOR, f2 = opts.tier2Floor ?? TIER2_FLOOR;
  const considered: TieredSelection["considered"] = []; const picks: TieredPick[] = []; const patterns = new Set<string>();
  const ix = exampleIndex(reg); const explainAll = opts.explainAll ?? reg.worked.size <= 200;
  const cand = new Set<string>(); for (const [s, ids] of ix.bySignal) if ((q.signals[s] ?? 0) >= 2) for (const id of ids) cand.add(id);
  const pool = [...reg.worked.values()].filter((w) => w.link && (!opts.batches || opts.batches.includes(w.batchId)) && (explainAll || cand.has(w.example.id)));
  const ranked = pool.map((w) => ({ w, s: scoreChallenge(w.example, w.link!, q), g: gate(w.link!, q) })).sort((a, b) => b.s.score - a.s.score || a.w.example.id.localeCompare(b.w.example.id));
  for (const { w, s, g } of ranked) {
    const base: ExampleCandidate & { tier?: 1 | 2 } = { id: w.example.id, pattern: w.link!.pattern, score: s.score, reasons: s.reasons };
    const confirmed = s.spec >= 1 && (s.tech > 0 || s.lex >= 2);
    let why: string | undefined = g;
    if (!why) { if (s.spec < 1) why = "no specific product signal in common (generic signals do not count)"; else if (!(s.tech > 0 || s.lex >= 2)) why = "neither a shared technique nor two shared challenge words in the product's facts"; else if (s.score < (opts.tier2 ? f2 : f1)) why = `below the relevance floor (${s.score.toFixed(1)} < ${opts.tier2 ? f2 : f1})`; else if (patterns.has(w.link!.pattern)) why = "same pattern as a chosen example"; else if (picks.length >= max) why = "example limit reached"; }
    if (!why && confirmed) { const tier: 1 | 2 = s.score >= f1 ? 1 : 2; picks.push({ tier, example: w.example, link: w.link!, score: s.score, reasons: s.reasons }); patterns.add(w.link!.pattern); base.tier = tier; } else base.declined = why;
    considered.push(base);
  }
  const lessons: GeneralLesson[] = opts.tier3 === true && !picks.length ? generalLessons(q) : [];
  return { examples: picks, lessons, considered };
}

/** The writer's block for a tiered selection. Tier 3 carries the lesson only: no product, no example line, no number. */
export function tieredBlock(sel: TieredSelection, vocab: ReadonlySet<string> = new Set()): string {
  const parts: string[] = [];
  if (sel.examples.length) parts.push("Study the SHAPE of these, not the words. They show a creative challenge being handled; none of their facts, nouns or lines belong in this brief.", ...sel.examples.map((c) => compactExample(c.example, c.link, vocab)));
  if (sel.lessons.length) parts.push("GENERAL LESSON (no example, nothing here belongs to any product): " + sel.lessons.map((l) => l.text).join(" "));
  return parts.join("\n");
}
