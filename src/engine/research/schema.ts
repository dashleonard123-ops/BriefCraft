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
export const SIGNALS = ["sensory", "reset_work", "finite_count", "small_visible", "audible", "moving_path", "modes", "beginner", "delay_record", "recurring_use", "choice_options", "instruction", "quantity", "capacity", "measured", "derivable", "price", "condition", "visual", "constraint", "steps", "variants", "placement", "observable_result", "ingredients", "surprising", "user_comparison", "supplied_before_after", "stated_myth", "user_alt_use", "rich_facts", "thin", "offer_terms", "sizing", "service_process", "spec_dense"] as const;
export const KINDS = ["physical", "software", "service"] as const;
export const RISKS = ["health", "cleaning", "beauty", "children", "food", "security", "safety"] as const;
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
  structureFamily: z.enum(["moment_first", "checklist", "guess_then_reveal", "first_impression", "objection_then_evidence", "side_by_side", "explain", "decision_helper", "visual_first", "outcome_first", "object_trace", "occasions", "next_action", "delay_story", "beginner_attempt", "repetition_clue", "taste_after_utility", "aftermath", "comic_reversal", "label_then_feel", "list_scale", "count_reveal", "search_scene", "second_question", "pivot", "rhythm_shift", "response_slot", "aside", "prop_handoff", "voice_picture", "working_distance", "body_cut", "trace_inspection", "clear_motion", "cta_evidence", "offer_terms", "evidence_ceiling"]),
  /** "technique" competes for one of the offered slots. "closing" is offered alongside, in addition to the techniques, and never takes a slot. */
  role: z.enum(["technique", "closing", "craft"]).default("technique"),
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
  /** Product facts that must exist beyond signals: a customer-supplied offer, or a destination. */
  needs: z.array(z.enum(["offer", "destination"])).default([]),
  /** The V2 lesson card this overlaps. When both are offered, the technique stands and the card is dropped from the offer. */
  lessonOverlap: z.array(z.string()).default([]),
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

/**
 * Batch 002 worked teaching examples, in the shape delivered by the researcher. They are stored unchanged under teaching/ and read
 * through this schema. They carry no technique ids, so engineering adds links (links/) saying which creative challenge each one teaches.
 */
/**
 * The explicit retrieval declaration every Batch 003 (and later) worked example carries. Nothing here is inferred: the researcher states which
 * knowledge entries the example teaches, which of the five universal techniques it uses, which creative challenge it handles, and which product
 * facts make it relevant. Retrieval reads these fields and never guesses.
 */
export const PRINCIPLE_IDS = ["reference_state", "prediction_reveal", "words_direct", "extend_scene", "evidence_stop"] as const;
export const RetrievalBlock = z.object({
  /** Knowledge-entry ids (any batch) this example teaches the application of. At least one. Every id must exist in the library. */
  techniqueIds: z.array(z.string().regex(/^BC-[A-Z]{2}-\d{3,}$/)).min(1).max(4),
  /** Which of the five universal storytelling techniques the example uses. */
  principleId: z.enum(PRINCIPLE_IDS),
  /** Creative-challenge tags from the controlled vocabulary (vocab/challenge-tags.json). At least one. */
  challengeTags: z.array(z.string().regex(/^[a-z][a-z0-9_]*$/)).min(1).max(3),
  /** A snake_case id for this example's specific challenge. Two examples with the same pattern are never offered together. */
  pattern: z.string().regex(/^[a-z][a-z0-9_]*$/),
  /** The product facts that make the example relevant, as retrieval signals. At least one must be a specific (non-generic) signal. */
  productSignals: z.array(z.enum(SIGNALS)).min(1).max(6),
  /** The kinds of product the lesson transfers to. */
  kinds: z.array(z.enum(KINDS)).min(1),
  /** Consumer-motivation ids the lesson serves. May be empty. */
  motivations: z.array(z.string()).default([]),
  /** Words naming this example's own product and setting. A script for another product must not use them. At least three. */
  ownWords: z.array(z.string().min(2)).min(3).max(12),
  /** Product risk classes for which the example must never be offered. */
  notFor: z.array(z.enum(RISKS)).default([]),
  /** Material only the customer can supply that the example assumes (an offer, a destination, a record). */
  needs: z.array(z.enum(["offer", "destination", "customer_notes"])).default([]),
}).strict();
export type RetrievalBlock = z.infer<typeof RetrievalBlock>;
export const WorkedExample = z.object({
  id: z.string().regex(/^BC-TE-\d{3,}$/), product: str, productFacts: strs.min(1), creativeChallenge: str, targetViewer: str, consumerMotivation: str,
  weakScript: str, improvedScript: str, explanationOfImprovements: strs.min(1), appliedPsychologicalPrinciple: str, appliedStorytellingTechnique: str, appliedVisualTechnique: str,
  requiredEvidence: str, transferRestrictions: str,
  featureToBenefit: z.object({ feature: str, functionalConsequence: str, relevantCustomerSituation: str, potentialCustomerBenefit: str, emotionalRelevance: str, observableDemonstration: str }).passthrough(),
  reviewStatus: ReviewStatus,
  /** Present on Batch 003 and later examples. Absent on the first twenty, whose links live in links/. */
  retrieval: RetrievalBlock.optional(),
}).passthrough();
export type WorkedExample = z.infer<typeof WorkedExample>;
export const WorkedExampleFile = z.object({ schemaVersion: str, batchId: str, purpose: str, evidenceByStep: z.record(z.string(), z.string()).optional(), examples: z.array(WorkedExample).min(1) }).passthrough();

/** Engineering links for a worked example: which shared creative challenge it teaches, so selection is by challenge and not by industry. */
export const ExampleLink = z.object({
  id: z.string(), pattern: z.string().regex(/^[a-z_]+$/), entryIds: strs.default([]),
  /** Story shapes and motivations the lesson transfers to. Empty means any. */
  shapes: strs.default([]), motivations: strs.default([]),
  /** Product signals this challenge shows up with (any of). Used with the shared technique ids; never the industry. */
  signals: z.array(z.enum(SIGNALS)).default([]),
  /** Where the technique ids came from: the researcher (explicit, in the example) or engineering (inferred, for the first twenty, which carry none). */
  techniqueSource: z.enum(["researcher_declared", "engineering_inferred"]).default("engineering_inferred"),
  challengeTags: strs.default([]), principleId: z.enum(PRINCIPLE_IDS).optional(),
  kinds: z.array(z.enum(KINDS)).default([]), notFor: z.array(z.enum(RISKS)).default([]), needs: z.array(z.enum(["offer", "destination", "customer_notes"])).default([]),
  /** Words that name this example's own product and setting. They are never to appear in a script for another product. */
  ownWords: strs.default([]),
  rationale: str.default(""),
}).passthrough();
export const ExampleLinkFile = z.object({ schemaVersion: str, batchId: str, links: z.array(ExampleLink).min(1) }).passthrough();

export const ChallengeTag = z.object({ id: z.string().regex(/^[a-z][a-z0-9_]*$/), label: str, origin: z.enum(["batch_003_target", "batch_002_existing", "later"]), definition: str, plannedExamples: z.number().int().optional(), exampleIds: strs.optional(),
  recommendedTechniques: z.object({ primary: strs, supporting: strs }).optional(), recommendedSignals: strs.optional(), recommendedKinds: strs.optional(), knowledgeGap: str.optional(), notFor: z.array(z.enum(RISKS)).optional(), closesEntryGap: strs.optional() }).passthrough();
export const ChallengeTagFile = z.object({ schemaVersion: str, note: str, tags: z.array(ChallengeTag).min(1), forbiddenNames: strs.default([]), forbiddenNamesNote: str.optional() }).passthrough();
export type ChallengeTag = z.infer<typeof ChallengeTag>;
export const HookPayoffRule = z.object({ id: z.string().regex(/^BC-HR-\d{3}$/), name: str, check: str, failWhen: str, action: str }).passthrough();
export const HookPayoffScenario = z.object({ id: z.string().regex(/^BC-HX-\d{3}$/), classification: z.enum(["weak", "unrelated", "satisfying", "unknown", "failed"]), hook: str, proposedPayoff: str, assessment: str, direction: str }).passthrough();
export const HookPayoffFile = z.object({
  schemaVersion: str, batchId: str, reviewStatus: ReviewStatus, policy: str, rules: z.array(HookPayoffRule).min(1), originalScenarios: z.array(HookPayoffScenario).min(1), sourceAssessments: z.array(z.object({ adId: str, sourceId: str }).passthrough()).default([]),
}).passthrough();
export type ExampleLink = z.infer<typeof ExampleLink>;
export type HookPayoffRule = z.infer<typeof HookPayoffRule>;
export type HookPayoffScenario = z.infer<typeof HookPayoffScenario>;
