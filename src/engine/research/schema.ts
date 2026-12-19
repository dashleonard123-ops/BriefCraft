import { z } from "zod";

/**
 * Research library schema. A "batch" is a file of reviewed-ad research exactly as delivered, and is never edited.
 * Everything BriefCraft adds on top lives in separate files: bindings (when a technique applies), reviews (who approved it)
 * and exemplars (fictional production examples). Unknown fields are kept, so a later batch may add columns without breaking this reader.
 */
export const SCHEMA_MAJOR = "1";
const str = z.string();
const strs = z.array(z.string());

export const SourceRef = z.object({ sourceId: str, adId: str.optional(), timeWindowSeconds: str.optional(), observed: str.optional() }).passthrough();
export const Source = z.object({
  id: str, adId: str.optional(), title: str, url: str, accessedOn: str.optional(), publishedOn: z.string().nullable().optional(), notes: str.default(""),
  assetGrade: z.enum(["A", "B", "C", "D"]), servedEditMatchUnresolved: z.boolean().default(false), contextGrade: z.enum(["A", "B", "C", "D"]).optional(), mediaSha256: z.string().nullable().optional(),
}).passthrough();

export const ReviewStatus = z.enum(["draft_pending_human_review", "approved", "needs_changes", "rejected"]);
export type ReviewStatus = z.infer<typeof ReviewStatus>;

export const Entry = z.object({
  id: z.string().regex(/^BC-[A-Z]{2,3}-\d{3,}$/, "entry ids look like BC-CP-001"),
  libraryCategory: str, techniqueName: str, shortDescription: str, detailedExplanation: str, psychologicalRationale: str, creativeObjective: str,
  appropriateSituations: str, inappropriateSituations: str, suitableProductCharacteristics: str, requiredProductEvidence: str,
  suitableCampaignObjectives: strs, relevantCustomerAwarenessLevels: strs, stepByStepApplication: strs.min(1),
  originalExample: str, badExample: str, improvedExample: str, explanationOfImprovement: str,
  filmingRecommendations: str, editingRecommendations: str, ethicalRestrictions: str, commonMistakes: str,
  sourceReferences: z.array(SourceRef).min(1), evidenceStrength: str, confidenceLevel: z.enum(["low", "moderate", "high"]), retrievalTags: strs,
  reviewStatus: ReviewStatus, crossIndustryExamples: z.array(z.object({ industry: str, example: str })).default([]),
  validationTestIds: strs.default([]), exampleConceptIds: strs.default([]),
}).passthrough();
export type Entry = z.infer<typeof Entry>;

export const Batch = z.object({
  schemaVersion: z.string().refine((v) => v.split(".")[0] === SCHEMA_MAJOR, `schemaVersion must start with ${SCHEMA_MAJOR}.`),
  batchId: z.string().regex(/^BC-BATCH-\d{3,}$/),
  accessedOn: str.optional(), definitions: z.record(z.string(), z.unknown()).optional(),
  sources: z.array(Source).min(1), entries: z.array(Entry).min(1),
}).passthrough();
export type Batch = z.infer<typeof Batch>;

/** When a technique is worth offering. Written by engineering, one per entry, kept apart from the research. */
export const SIGNALS = ["choice_options", "instruction", "quantity", "capacity", "measured", "derivable", "price", "condition", "visual", "constraint", "steps", "variants", "placement", "observable_result", "ingredients", "surprising", "user_comparison", "supplied_before_after", "stated_myth", "user_alt_use", "rich_facts"] as const;
export const KINDS = ["physical", "software", "service"] as const;
export const RISKS = ["health", "cleaning", "beauty", "children", "food"] as const;
export const FRAMEWORK_IDS = ["curiosity_reveal", "prediction_demo", "honest_test", "everyday_inconvenience", "cost_breakdown", "comparison", "objection", "educational_discovery", "visual_transformation", "product_exploration", "unexpected_use", "myth_test", "scenario", "claim_check"] as const;
/** One way a technique can qualify. A binding qualifies when ANY rule is satisfied. */
export const Rule = z.object({
  kinds: z.array(z.enum(KINDS)).optional(),
  anyOf: z.array(z.enum(SIGNALS)).default([]),
  allOf: z.array(z.enum(SIGNALS)).default([]),
  /** Minimum signal strength (2 to 4). Signals are 2 for a passing but real mention, 3 for two mentions, 4 for three or more. */
  minStrength: z.number().int().min(2).max(4).default(2),
});
export const Binding = z.object({
  id: str,
  /** The story shape this technique produces; used for diversity (no two offered techniques share a shape). */
  structureFamily: z.enum(["moment_first", "checklist", "guess_then_reveal", "first_impression", "objection_then_evidence", "side_by_side", "explain", "decision_helper", "visual_first", "outcome_first", "object_trace", "occasions", "next_action"]),
  /** "technique" competes for one of the offered slots. "closing" is offered alongside, in addition to the techniques, and never takes a slot. */
  role: z.enum(["technique", "closing"]).default("technique"),
  motivations: strs.default([]),
  kinds: z.array(z.enum(KINDS)).default(["physical", "software", "service"]),
  /** Legacy single rule: at least one of anyOf, all of allOf. Used when `rules` is empty. */
  anyOf: z.array(z.enum(SIGNALS)).default([]),
  allOf: z.array(z.enum(SIGNALS)).default([]),
  rules: z.array(Rule).default([]),
  blockedBy: z.array(z.enum(SIGNALS)).default([]),
  /** The research entry's own "inappropriate situations", as product risk classes the retrieval detects from the product text. */
  blockedWhen: z.array(z.enum(RISKS)).default([]),
  needsAudienceText: z.boolean().default(false),
  /** The nearest existing strategy framework. If that framework is already on offer, this technique adds less, so it ranks lower. Absent means it adds a shape no framework covers. */
  overlapsFramework: z.enum(FRAMEWORK_IDS).optional(),
  /** "continue_demo": the closing action should carry the demonstration to a destination. Only a customer-supplied destination may be named. */
  ctaPolicy: z.enum(["none", "continue_demo"]).default("none"),
  /** BriefCraft-specific rules added to the card's own restrictions, because the research's cross-industry examples can imply something BriefCraft must not write. */
  guardrails: strs.default([]),
  /** Which generation stages may be offered this entry. The strategy step reads direct, the writer reads write, the editor reads edit. */
  stages: z.array(z.enum(["direct", "write", "edit"])).default(["direct", "write"]),
  /** Why this binding was chosen. Plain words, for the person reviewing the library. */
  rationale: str.default(""),
}).passthrough();
export type Binding = z.infer<typeof Binding>;
export const BindingFile = z.object({ schemaVersion: str, batchId: str, bindings: z.array(Binding) }).passthrough();

export const Review = z.object({ id: str, status: ReviewStatus, reviewer: str.optional(), reviewedOn: str.optional(), notes: str.optional() });
export const ReviewFile = z.object({ schemaVersion: str, reviews: z.array(Review) });

export const Exemplar = z.object({
  id: z.string(), product: str, description: str, audience: str, psychology: str, hooks: strs, recommendedHook: z.number().int(), plannedSeconds: z.number(),
  script: str, lineage: strs, sourceAd: str.optional(),
  filming: z.array(z.object({ seconds: str, spoken: str, picture: str, onScreen: str })), camera: str, edit: str, verification: str, closing: str,
}).passthrough();
export const ExemplarFile = z.object({ schemaVersion: str, batchId: str, kind: z.literal("exemplars"), note: str, exemplars: z.array(Exemplar) }).passthrough();

/**
 * Worked TEACHING examples: original writing that shows a technique being applied, shown to the writer at most one pair at a time.
 * Kept apart from BENCHMARKS, the independent examples used only to evaluate. A teaching example is never a benchmark and a benchmark
 * is never shown to a model; the registry checks that no line is in both.
 */
export const TeachingExample = z.object({
  id: z.string(), entryIds: z.array(z.string()).min(1), industry: str, voice: str.optional(), weak: str, improved: str, why: str,
  /** "manual": written by hand for BriefCraft. "model_generated_excerpt": a real, unedited excerpt from a preserved file (named in `source`). Nothing else is accepted. */
  origin: z.enum(["manual", "model_generated_excerpt"]), source: str.optional(), facts: strs.default([]),
}).passthrough();
export const TeachingFile = z.object({ schemaVersion: str, batchId: str, examples: z.array(TeachingExample).min(1) }).passthrough();
export const Benchmark = z.object({ id: z.string(), entryIds: strs.default([]), origin: z.enum(["manual", "research_exemplar"]), lines: z.array(z.string()).min(1), product: str.optional() }).passthrough();
export const BenchmarkFile = z.object({ schemaVersion: str, batchId: str, neverShownToModels: z.literal(true), benchmarks: z.array(Benchmark).min(1) }).passthrough();
