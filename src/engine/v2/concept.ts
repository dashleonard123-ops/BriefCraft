import { z } from "zod";
import type { Signals } from "./signals.js";
import { PURPOSES } from "./timing.js";

const str = z.string().trim().min(1);

export type Framework = { id: string; name: string; needs: string[]; anyOf?: string[]; blockedBy?: string[]; boosts: string[]; blurb: string };

/** The thirteen frameworks. A framework is offered only when the verified facts and settings supply what it needs. */
export const FRAMEWORKS: Framework[] = [
  { id: "curiosity_reveal", name: "Curiosity and reveal", needs: [], anyOf: ["surprising", "derivable", "ingredients"], boosts: ["surprising", "derivable"], blurb: "one specific, surprising detail from the facts, withheld then shown" },
  { id: "prediction_demo", name: "Prediction and demonstration", needs: ["observable_result"], boosts: ["quantity", "visual"], blurb: "invite a guess, run a fair attempt, compare out loud" },
  { id: "honest_test", name: "Honest product testing", needs: ["observable_result"], boosts: ["quantity", "steps"], blurb: "run the real use end to end and leave the outcome to the footage" },
  { id: "everyday_inconvenience", name: "Everyday inconvenience", needs: ["constraint"], boosts: ["constraint", "placement"], blurb: "a constraint the facts actually state (size, capacity, steps)" },
  { id: "cost_breakdown", name: "Cost breakdown", needs: ["price", "derivable"], boosts: ["derivable"], blurb: "a price and a quantity combined by code, with every qualification" },
  { id: "comparison", name: "Comparison and contrast", needs: [], anyOf: ["user_comparison", "variants"], boosts: ["variants", "user_comparison"], blurb: "two options the customer supplied, under the same constraint" },
  { id: "objection", name: "Objection handling", needs: ["quantity"], boosts: ["quantity", "condition"], blurb: "a likely doubt that a verified fact answers, without a performance claim" },
  { id: "educational_discovery", name: "Educational discovery", needs: [], anyOf: ["ingredients", "condition", "surprising", "rich_facts"], boosts: ["ingredients", "condition", "rich_facts"], blurb: "several useful facts a viewer may not know, read at the source" },
  { id: "visual_transformation", name: "Visual transformation", needs: ["supplied_before_after"], boosts: [], blurb: "a before and after the customer supplied, never invented" },
  { id: "product_exploration", name: "Product exploration", needs: ["visual"], boosts: ["visual", "variants"], blurb: "a look at two or more visible features" },
  { id: "unexpected_use", name: "Unexpected use cases", needs: ["user_alt_use"], boosts: [], blurb: "a use the customer stated" },
  { id: "myth_test", name: "Myth testing", needs: ["stated_myth", "observable_result"], boosts: ["quantity"], blurb: "a common belief tested by method, never by a product-result claim" },
  { id: "scenario", name: "Scenario-based storytelling", needs: ["condition"], boosts: ["condition", "placement"], blurb: "one situation the facts speak to, read exactly" },
  { id: "claim_check", name: "Claim check", needs: ["derivable"], boosts: ["derivable", "quantity", "price"], blurb: "check the listing's own numbers against each other and invite the viewer to repeat it" },
];

export type Eligible = { framework: Framework; score: number; reasons: string[] };

/** Hard eligibility first, then affinity. Returns every eligible framework, best first. */
export function eligibleFrameworks(all: Signals, recent: readonly string[] = []): Eligible[] {
  // With one supported fact only what the customer themselves supplied can open a framework (a comparison, a before and after).
  const signals: Signals = all.thin ? Object.fromEntries(Object.entries(all).filter(([k]) => ["user_comparison", "supplied_before_after", "user_alt_use", "stated_myth"].includes(k))) : all;
  const out: Eligible[] = [];
  for (const f of FRAMEWORKS) {
    const on = (n: string) => (signals[n] ?? 0) >= 2; // a passing mention is not a signal
    if (!f.needs.every(on)) continue;
    if (f.anyOf && !f.anyOf.some(on)) continue;
    if (f.blockedBy?.some((b) => signals[b])) continue;
    const have = [...f.needs, ...(f.anyOf ?? []).filter(on)];
    const score = have.reduce((a, k) => a + (signals[k] ?? 0), 0) + f.boosts.reduce((a, k) => a + (signals[k] ?? 0) * 0.5, 0) - (recent.includes(f.id) ? 1.5 : 0);
    out.push({ framework: f, score, reasons: have.map((k) => `${k} ${signals[k]}`) });
  }
  return out.sort((a, b) => b.score - a.score);
}

/** A thin product still gets one honest direction: a walk-through built on one open question. */
export const FALLBACK_FRAMEWORK: Framework = { id: "product_exploration", name: "Product exploration", needs: [], boosts: [], blurb: "one documented detail, shown, with an honest open question" };

export const shortlist = (el: Eligible[], n = 5): Framework[] => (el.length ? el.slice(0, n).map((e) => e.framework) : [FALLBACK_FRAMEWORK]);

const Purpose = z.enum(PURPOSES as unknown as [string, ...string[]]);

export const Concept = z.object({
  id: str,
  angle: str,
  viewer: str,
  motivation: str,
  objection: str,
  basis: z.array(z.string()).min(1),
  interesting_because: str,
  tension: str,
  technique: str,
  opening_visual: str,
  hook_promise: str,
  story: z.array(Purpose).min(4).max(7),
  product_entry: str,
  demo: str,
  left_open: z.string().default(""),
  payoff: str,
  cta_reason: str,
  may_not_claim: z.array(z.string()).default([]),
  lesson_use: z.object({ lesson: z.string(), principle: z.string().default(""), applies_as: z.string().default(""), shown_in_beat: z.number().int().optional() }),
  /** Optional: a research-library technique the concept builds on. Present only when the research option is on. */
  /** Direction mode only: the four axes that make concepts genuinely different, and a viewer moment phrased as a question or hypothesis. */
  title: z.string().optional(), motivation_id: z.string().optional(), viewer_moment: z.string().optional(), story_shape: z.string().optional(), opening_family: z.string().optional(), payoff_type: z.string().optional(),
  technique_use: z.object({ technique: z.string(), applies_as: z.string().default("") }).optional(),
  /** Experimental intelligence only: the hook-to-payoff promise record and the feature-to-benefit chain. Absent in the default engine. */
  promise: PromiseRecord.optional(), f2b: Chain.optional(),
});
export type Concept = z.infer<typeof Concept>;

export const DirectOut = z.object({
  concepts: z.array(Concept).min(1).max(3),
  recommended: str,
  hooks: z.array(z.object({ says: str, camera: str, on_screen_text: z.string().default(""), angle: z.string().default(""), concept: z.string().optional() })).min(3).max(9),
});
export type DirectOut = z.infer<typeof DirectOut>;

import { hasAction } from "../craft.js";
import { PromiseRecord } from "../intelligence/payoff.js";
import { Chain } from "../intelligence/translate.js";
import { checkDiversity, type DConcept } from "../direction/diversity.js";
import type { MotivationOffer } from "../direction/motivation.js";

/** Structural validation of the model's concepts against the evidence. Returns problems, never prose that reaches a creator. */
export function validateConcepts(out: DirectOut, validIds: ReadonlySet<string>, offered: ReadonlySet<string>, lessonIds: ReadonlySet<string>, techniqueIds: ReadonlySet<string> = new Set(), menu?: readonly MotivationOffer[]): string[] {
  const problems: string[] = [];
  const angles = new Set<string>();
  for (const c of out.concepts) {
    if (!offered.has(c.angle)) problems.push(`Concept ${c.id} uses the angle "${c.angle}", which was not offered for this product. Choose from: ${[...offered].join(", ")}.`);
    // In direction mode, difference is judged on motivation, shape, opening and payoff (below), not on the angle label alone.
    if (angles.has(c.angle) && !menu) problems.push(`Concept ${c.id} repeats the angle "${c.angle}". The three concepts must use different angles.`);
    angles.add(c.angle);
    const bad = c.basis.filter((b) => !validIds.has(b));
    if (bad.length) problems.push(`Concept ${c.id} cites ${bad.join(", ")}, which are not supported facts. Cite only the fact ids you were given.`);
    if (!hasAction(c.demo)) problems.push(`Concept ${c.id}: the demo contains no action the creator can perform.`);
    if (c.lesson_use.lesson !== "none" && !lessonIds.has(c.lesson_use.lesson)) problems.push(`Concept ${c.id}: lesson "${c.lesson_use.lesson}" was not offered. Use an offered lesson or "none".`);
    if (c.technique_use && c.technique_use.technique !== "none" && !techniqueIds.has(c.technique_use.technique)) problems.push(`Concept ${c.id}: technique "${c.technique_use.technique}" was not offered. Use an offered technique id or "none".`);
    if (c.story[0] !== "hook" || c.story.at(-1) !== "next_step") problems.push(`Concept ${c.id}: the story must begin with "hook" and end with "next_step".`);
  }
  if (menu) problems.push(...checkDiversity(out.concepts as unknown as DConcept[], menu));
  if (!out.concepts.some((c) => c.id === out.recommended)) problems.push(`"recommended" must be one of the concept ids.`);
  return problems;
}
