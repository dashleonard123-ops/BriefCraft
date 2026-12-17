import { z } from "zod";
import type { ClaimRecord, FlagAudit } from "./claims.js";

/** Bump when the brief shape changes. Stored on every brief so old drafts can be migrated. */
export const SCHEMA_VERSION = "1.0";

const str = z.string().trim().min(1);

export const EvidenceLabel = z.enum([
  "verified", // stated on the official source the user gave us
  "customer_supplied", // the user told us, not independently checked
  "external_observation", // from web research, with a link
  "creative_hypothesis", // our idea, not a fact
  "needs_confirmation", // plausible but unconfirmed
]);

export const Evidence = z.object({
  id: str, // e1, e2, ...
  fact: str,
  label: EvidenceLabel,
  source: z.string().default(""), // URL or "user input"
  excerpt: z.string().default(""), // short quote from the source
});

// ---- Stage outputs (each stage is one model call, validated on its own) ----

export const ResearchOut = z.object({
  product: z.object({
    name: str,
    brand: z.string().default(""),
    category: str,
    summary: str,
  }),
  evidence: z.array(Evidence).min(1),
  assumptions: z.array(str).default([]),
});

export const StrategyOut = z.object({
  audience: z.object({
    primary_viewer: str,
    situation: str,
    pain_point: str,
    desired_outcome: str,
    main_objection: str,
  }),
  strategy: z.object({
    concept: str,
    supporting_feature: str,
    visual_proof: str,
    emotional_motivation: str,
    angle: str,
    rationale: str,
    cta: str,
    test_variation: str,
  }),
  testing_recommendations: z.array(str).min(1),
});

export const Hook = z.object({
  angle: z.enum(["problem", "demonstration", "comparison", "social_proof_or_question", "curiosity",
    // v2 creative frameworks (the v1 pipeline never produces these)
    "curiosity_reveal", "prediction_demo", "honest_test", "everyday_inconvenience", "cost_breakdown", "claim_check", "objection", "educational_discovery", "visual_transformation", "product_exploration", "unexpected_use", "myth_test", "scenario", "measure"]),
  says: str,
  camera: str,
  on_screen_text: str,
  why_relevant: str,
  viewer_motivation: str,
  /** The model's own 4 S's self-check, one short reason per principle. Optional so older briefs still load. */
  four_s: z.object({ subject: str, stakes: str, simple: str, super_clear: str }).optional(),
});
export const HooksOut = z.object({ hooks: z.array(Hook).length(5) });

export const Beat = z.object({
  start: z.number().min(0),
  end: z.number().positive(),
  delivery: z.enum(["to_camera", "voiceover", "dialogue", "silence", "creator_observation"]),
  /** v2: the beat's job in the story (hook, setup, proof, turn, observation, payoff, next_step). */
  purpose: z.string().optional(),
  says: z.string(), // may be "" only when delivery is silence
  camera: str,
  on_screen_text: z.string().default(""),
  broll: z.string().default(""),
  delivery_notes: z.string().default(""),
});

export const Shot = z.object({
  n: z.number().int().positive(),
  timestamp: str, // "0-3s"
  purpose: str,
  framing: str,
  angle: str,
  action: str,
  product_placement: str,
  lighting: str,
  props: z.array(z.string()).default([]),
  movement: str,
  edit_note: z.string().default(""),
  audio: str,
  duration_s: z.number().positive(),
});

export const ScriptOut = z.object({
  beats: z.array(Beat).min(4).max(9),
  shots: z.array(Shot).min(5).max(8),
  filming_checklist: z.array(str).min(4),
});

export const Claim = z.object({
  wording: z.string(),
  evidence_ids: z.array(z.string()).default([]),
  status: z.enum(["verified", "customer_supplied", "needs_confirmation"]),
  qualification: z.string().default(""),
});

export const ReviewOut = z.object({
  claims: z.array(Claim).length(3),
  script_fixes: z
    .array(z.object({ beat_index: z.number().int().min(0), problem: str, replacement_says: str }))
    .default([]),
  creator_guidance: z.object({
    dos: z.array(str).min(4),
    donts: z.array(str).min(4),
    can_adapt: z.array(str).min(1),
    must_say_exact: z.array(z.string()).default([]),
  }),
  compliance: z.object({
    disclosure: str,
    flags: z.array(z.string()).default([]),
  }),
});

// ---- Input + final brief ----

export const BriefInput = z.object({
  url: z.string().url().optional(),
  product_info: z.string().optional(), // pasted text
  product_name: z.string().optional(),
  brand: z.string().optional(),
  audience: z.string().optional(),
  category: z.string().optional(),
  objective: z.string().optional(),
  platform: z.string().default("TikTok"),
  duration_s: z.number().min(10).max(90).default(40),
  creator_style: z.string().optional(),
  brand_voice: z.string().optional(),
  price: z.string().optional(),
  offer: z.string().optional(),
  competitors: z.string().optional(),
  must_say: z.string().optional(),
  avoid_words: z.string().optional(),
  market: z.string().default("US"),
  notes: z.string().optional(),
});
export type BriefInput = z.infer<typeof BriefInput>;

const NOT_CONFIRMED = "Not confirmed";
export const defaultUsageRights = () => ({
  brand: NOT_CONFIRMED,
  creator: NOT_CONFIRMED,
  campaign: NOT_CONFIRMED,
  delivery_date: NOT_CONFIRMED,
  videos: NOT_CONFIRMED,
  aspect_ratio: "9:16",
  resolution: "1080x1920 minimum",
  raw_footage: NOT_CONFIRMED,
  edited_footage: NOT_CONFIRMED,
  revisions: NOT_CONFIRMED,
  organic_use: NOT_CONFIRMED,
  paid_use: NOT_CONFIRMED,
  licence_length: NOT_CONFIRMED,
  channels: NOT_CONFIRMED,
  territory: NOT_CONFIRMED,
  exclusivity: NOT_CONFIRMED,
  whitelisting: NOT_CONFIRMED,
  spark_ads: NOT_CONFIRMED,
  other_terms: "",
  note: "This records the terms agreed between brand and creator. It is not a signed contract.",
});

export type Brief = {
  schema_version: string;
  meta: {
    provider: string;
    model: string;
    generated_at: string;
    sources_mode: "supplied_only" | "url" | "url_failed_supplied_only";
    source_url?: string;
    elapsed_s: number;
    usage: { prompt_tokens: number; completion_tokens: number };
    stages: Record<string, {
      attempts: number; ok: boolean; error?: string;
      /** Wall time, tokens and provider diagnostics summed over every call in this stage. */
      ms?: number; prompt_tokens?: number; completion_tokens?: number; reasoning_tokens?: number;
      recovered?: string[];
    }>;
    warnings: string[];
    /** False while anything that a creator should not say or film is unresolved. Absent on briefs made before this field. */
    creator_ready?: boolean;
    /** v2: one of generation_failed, incomplete_draft, needs_factual_review, needs_creative_editing, ready_for_creator_review. */
    status?: string;
    status_label?: string;
    status_note?: string;
    blockers?: string[];
    /** Problems the review found that a person must resolve. Kept so any later re-check of readiness uses the same criteria as generation did. */
    review_blockers?: string[];
    /** Set when the script is too short for the requested length and the product information can't honestly fill it. */
    recommended_duration_s?: number;
    script_thinking?: boolean;
    /** The campaign market that was used, and how it was decided. */
    market?: { code: string; name: string; source: "customer" | "link" | "default"; note?: string };
    /** Which library lessons and techniques were chosen, and why. Nothing is forced: a fallback says so. */
    retrieval?: {
      lessons: { id: string; role: "category" | "transfer"; framework: string; score: number; reasons: string[] }[];
      characteristics: Record<string, number>; fallback: boolean; note: string;
      techniques: { id: string; reasons: string }[]; closing: string; techniqueFallback: boolean;
    };
    /** Every change made to the review stage's flags and guidance, with the reason. */
    flag_audit?: FlagAudit;
    ledger_problems?: string[];
    /** Creative engine v2 diagnostics: calls, derived facts, structured flags, critic verdicts. Absent on v1 briefs. */
    v2?: Record<string, unknown>;
  };
  input: BriefInput;
  /** One record per product fact. The single source of truth for claim status, permitted wording and restrictions. */
  ledger?: ClaimRecord[];
  /** v2: the creative concept the script follows, and the two alternates kept as test variations. */
  concept?: Record<string, unknown>;
  alternates?: Record<string, unknown>[];
} & Partial<z.infer<typeof ResearchOut>> &
  Partial<z.infer<typeof StrategyOut>> &
  Partial<z.infer<typeof HooksOut>> & {
    lead_hook_index: number;
    script?: { target_seconds: number; beats: z.infer<typeof Beat>[] };
    shots?: z.infer<typeof Shot>[];
    filming_checklist?: string[];
  } & Partial<Omit<z.infer<typeof ReviewOut>, "script_fixes">> & {
    applied_fixes?: z.infer<typeof ReviewOut>["script_fixes"];
    usage_rights: ReturnType<typeof defaultUsageRights>;
  };
