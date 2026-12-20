import type { Signals } from "../v2/signals.js";
import { DEFAULT_MIN_SCORE, declineReason, isClosing, isConceptTechnique, isCraft, rankTechniques, selectTechniques, techniqueBlock, type Ctx, type Offer, type ResearchOptions } from "../research/retrieve.js";
import { examplesBlock, lowEvidence as isLowEvidence, selectExamples, selectTiered, tieredBlock, type ExampleSelection, type GeneralLesson } from "../research/examples.js";
import { registry } from "../research/registry.js";
import { dialogueBlock } from "./dialogue.js";

/**
 * Intelligent knowledge selection across Batch 001, Batch 002 and the V2 lesson cards.
 *
 * Everything is selected by code from the product's own facts, recorded with the reason, and held to a context budget.
 * Nothing here calls a model. Off by default: `intelligence` is an experimental option and the default engine is untouched.
 */
export type IntelligenceOptions = {
  /** Offer worked teaching examples (at most two, zero is allowed). */
  examples?: boolean;
  /** Experimental three-tier retrieval (replaces the single-tier example choice): tier 1 a challenge-confirmed example, tier 2 a lower-confidence cross-industry example (off by default: about half of those were wrong offline), tier 3 a general lesson with no example. */
  exampleTiers?: { tier2?: boolean; tier3?: boolean };
  /** Ask each concept for a promise record and check hook-to-payoff in code. */
  payoff?: boolean;
  /** Ask each concept for a feature-to-benefit chain and check it in code. */
  translation?: boolean;
  /** Give the writer compact spoken-line principles and check the dialogue patterns in code. */
  dialogue?: boolean;
  /** Estimated tokens the added knowledge may use in the strategy and writing prompts together. Default 1400. */
  contextBudgetTokens?: number;
  maxExamples?: number;
};
export const INTELLIGENCE_ENV = "BRIEFCRAFT_INTELLIGENCE";
export const ALL_ON: IntelligenceOptions = { examples: true, payoff: true, translation: true, dialogue: true };
/**
 * The treatment for the live comparison: refined tier 1 (challenge-confirmed worked example, floor 6) plus the tier 3 general lesson when no example
 * qualifies, with dialogue, payoff and translation as before. Tier 2 is off. ALL_ON is kept unchanged as configuration D, the original retrieval, for comparison.
 */
export const TREATMENT: IntelligenceOptions = { exampleTiers: { tier3: true }, payoff: true, translation: true, dialogue: true };
/** BRIEFCRAFT_INTELLIGENCE=experimental turns every part on with the original example retrieval (configuration D). =experimental-tiered is the treatment (refined tier 1 + tier 3). Anything else: off. */
export function intelligenceFromEnv(): IntelligenceOptions | undefined { const v = (process.env[INTELLIGENCE_ENV] ?? "").toLowerCase(); return v === "experimental" ? { ...ALL_ON } : v === "experimental-tiered" ? { ...TREATMENT, exampleTiers: { tier3: true } } : undefined; }

export const DEFAULT_BUDGET_TOKENS = 1400;
/** The same rough estimate the rest of the repository uses: about 3.9 characters a token for English prompt text. */
export const estimateTokens = (s: string) => Math.ceil(s.length / 3.9);

export type SelectionRecord = { id: string; kind: "technique" | "craft" | "closing" | "example" | "lesson"; batch?: string; decision: "selected" | "declined"; reason: string; score?: number };
export type KnowledgeSelection = {
  offers: Offer[];
  examples: ExampleSelection;
  /** Tier 3 general lessons: a universal technique with no example, product or number attached. */
  lessons: GeneralLesson[];
  blocks: { techniques: string; examples: string; dialogue: string };
  /** Lesson cards the technique stands in for, so the same idea is not offered twice. */
  dropLessons: string[];
  meta: {
    considered: number; selected: SelectionRecord[]; declined: SelectionRecord[];
    examples_supplied: string[]; lessons_supplied: string[]; low_evidence: boolean; lesson_fallback: boolean; principles_applied: string[]; observable_evidence: string[];
    tokens: { techniques: number; examples: number; dialogue: number; total: number; budget: number; trimmed: string[] };
  };
};

export function selectKnowledge(ctx: Ctx, research: ResearchOptions, io: IntelligenceOptions, extra: { factText?: string; entrance?: string; motivations?: readonly string[]; recentExamples?: readonly string[]; lessonIds?: readonly string[] } = {}): KnowledgeSelection {
  const reg = registry(); const budget = io.contextBudgetTokens ?? DEFAULT_BUDGET_TOKENS;
  const offers = selectTechniques(ctx, research, reg);
  const entryIds = offers.map((o) => o.r.entry.id);
  let lessons: GeneralLesson[] = [];
  let examples: ExampleSelection = io.exampleTiers ? (() => {
    const t = selectTiered({ signals: ctx.signals, entryIds, motivations: extra.motivations, vocab: ctx.vocab, recent: extra.recentExamples, kind: ctx.kind, factText: extra.factText, risk: ctx.risk, has: { offer: !!ctx.hasOffer, destination: ctx.hasDestination, customer_notes: (ctx.signals.delay_record ?? 0) >= 2 || (ctx.signals.recurring_use ?? 0) >= 2 } }, { max: io.maxExamples ?? 2, batches: research.batches, tier2: io.exampleTiers!.tier2, tier3: io.exampleTiers!.tier3 });
    lessons = t.lessons; return { chosen: t.examples, considered: t.considered };
  })() : io.examples ? selectExamples({ signals: ctx.signals, entryIds, motivations: extra.motivations, vocab: ctx.vocab, recent: extra.recentExamples }, { max: io.maxExamples ?? 2, batches: ["BC-BATCH-002"] }) : { chosen: [], considered: [] };
  const lowEv = isLowEvidence(ctx.signals);
  let principles = io.dialogue ? 7 : 0;
  const trimmed: string[] = [];
  const tiered = () => (io.exampleTiers ? tieredBlock({ examples: examples.chosen as never, lessons, considered: [] }, ctx.vocab) : examplesBlock(examples, ctx.vocab));
  const techniques = () => (offers.some(isConceptTechnique) ? techniqueBlock(offers.filter(isConceptTechnique), ctx.vocab) : "");
  const total = () => estimateTokens(techniques()) + estimateTokens(tiered()) + (principles ? estimateTokens(dialogueBlock({ entrance: extra.entrance, max: principles, lowEvidence: lowEv })) : 0);
  // Trim in the order of least value to the run: the weaker example, then the other example, then dialogue principles down to four.
  while (total() > budget && examples.chosen.length) { const dropped = examples.chosen.pop()!; trimmed.push(`example ${dropped.example.id} (over budget)`); const c = examples.considered.find((x) => x.id === dropped.example.id); if (c) c.declined = "dropped to stay within the context budget"; }
  while (total() > budget && principles > 4) { principles -= 1; trimmed.push("a dialogue principle (over budget)"); }
  const blocks = { techniques: techniques(), examples: tiered(), dialogue: principles ? dialogueBlock({ entrance: extra.entrance, max: principles, lowEvidence: lowEv }) : "" };

  const selected: SelectionRecord[] = []; const declined: SelectionRecord[] = [];
  const kindOf = (o: Offer): SelectionRecord["kind"] => (isClosing(o) ? "closing" : isCraft(o) ? "craft" : "technique");
  for (const o of offers) selected.push({ id: o.r.entry.id, kind: kindOf(o), batch: o.r.batchId, decision: "selected", reason: o.reasons.join("; "), score: Math.round(o.score * 100) / 100 });
  const floor = research.minScore ?? DEFAULT_MIN_SCORE; const chosen = new Set(entryIds);
  const ranked = new Map(rankTechniques(ctx, research, reg).map((o) => [o.r.entry.id, o]));
  for (const r of reg.entries) {
    if (chosen.has(r.entry.id) || (research.batches && !research.batches.includes(r.batchId))) continue;
    const base = declineReason(r, ctx, research); const o = ranked.get(r.entry.id);
    const reason = base ?? (o && o.r.binding.role !== "closing" && o.score < floor ? `eligible but below the score floor (${o.score.toFixed(2)} < ${floor})` : "eligible, but a technique with the same story shape or category ranked higher, or the offer limit was reached");
    declined.push({ id: r.entry.id, kind: r.binding.role === "closing" ? "closing" : r.binding.role === "craft" ? "craft" : "technique", batch: r.batchId, decision: "declined", reason, ...(o ? { score: Math.round(o.score * 100) / 100 } : {}) });
  }
  for (const c of examples.considered) { const rec: SelectionRecord = { id: c.id, kind: "example", batch: reg.worked.get(c.id)?.batchId, decision: c.declined ? "declined" : "selected", reason: c.declined ?? c.reasons.join("; "), score: Math.round(c.score * 100) / 100 }; (c.declined ? declined : selected).push(rec); }
  const dropLessons = [...new Set(offers.filter(isConceptTechnique).flatMap((o) => o.r.binding.lessonOverlap))].filter((id) => !extra.lessonIds || extra.lessonIds.includes(id));
  for (const id of dropLessons) declined.push({ id, kind: "lesson", decision: "declined", reason: "a selected research technique already carries this idea" });
  const principlesApplied = offers.filter((o) => !isClosing(o)).map((o) => `${o.r.entry.id}: ${o.r.entry.stepByStepApplication[0] ?? o.r.entry.techniqueName}`);
  const evidence = offers.map((o) => `${o.r.entry.id}: ${String(o.r.entry.requiredProductEvidence).slice(0, 110)}`);
  const t = { techniques: estimateTokens(blocks.techniques), examples: estimateTokens(blocks.examples), dialogue: estimateTokens(blocks.dialogue) };
  return { offers, examples, lessons, blocks, dropLessons, meta: { considered: reg.entries.length + reg.worked.size, selected, declined, examples_supplied: examples.chosen.map((c) => c.example.id), lessons_supplied: lessons.map((l) => l.principle), low_evidence: lowEv, lesson_fallback: lessons.some((l) => l.fallback), principles_applied: principlesApplied, observable_evidence: evidence, tokens: { ...t, total: t.techniques + t.examples + t.dialogue, budget, trimmed } } };
}
export type { Signals };
