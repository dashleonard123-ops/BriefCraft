import { z } from "zod";
import { flag, registerCreativeFlags, type Flag } from "../v2/flags.js";

/**
 * Feature-to-benefit translation.
 *   verified feature -> functional consequence -> customer situation -> potential benefit -> emotional relevance -> observable demonstration
 * A factual consequence needs evidence. A benefit is a hypothesis until the film shows it, and says so. The demonstration is a plan for what
 * the camera will show, never an invented result.
 */
const s = z.string().default("");
export const Chain = z.object({
  feature: s, fact_ids: z.array(z.string()).default([]),
  functional_consequence: s, customer_situation: s, potential_benefit: s, emotional_relevance: s, demonstration: s,
  /** "verified": the consequence is stated by a supplied fact. "hypothesis": it is a guess the film will test. */
  status: z.enum(["verified", "hypothesis"]).default("hypothesis"),
  test_plan: s,
});
export type Chain = z.infer<typeof Chain>;

/** Words that assert a benefit or result. Allowed in a consequence only when the supplied facts use the same word, or the chain is a tested hypothesis. */
export const BENEFIT_CLAIMS = /\b(prevent\w*|reduc\w*|eliminat\w*|stops?|cleans? better|clean\w* more|saves?|faster|quicker|fresher|freshness|secure\w*|safer|safe|protects?|lasts? longer|last for|guarantee\w*|never|always|effortless\w*|fatigue|healthier|sturdier|stronger|leak-?proof|waterproof|airtight|germ\w*|hygien\w*)\b/gi;
const HEDGE = /\b(may|might|could|can|if|whether|possibly|possible|likely|would|ask|question|check|find out|see if)\b/i;
const OBSERVE = /\b(show|see|watch|compare|place|hold|measure|read|count|weigh|open|close|pour|fit|put|inspect|check|lay|scroll|click|type|export|find|point)\w*/i;
const RESULT_WORD = /\b(works|worked|proves?|result|better|saves|prevented|stopped|solved)\b/i;

export type ChainFinding = { code: string; quote: string };
export function chainFindings(c: Chain | undefined, ctx: { factIds: ReadonlySet<string>; factText: string }): ChainFinding[] {
  const out: ChainFinding[] = [];
  if (!c) return out;
  const facts = ctx.factText.toLowerCase();
  if (!c.feature.trim() || !c.functional_consequence.trim()) out.push({ code: "chain_incomplete", quote: "feature and consequence are both required" });
  if (!c.fact_ids.length || c.fact_ids.some((id) => !ctx.factIds.has(id))) out.push({ code: "chain_feature_unverified", quote: c.fact_ids.join(", ") || "no fact id" });
  const claims = [...c.functional_consequence.matchAll(BENEFIT_CLAIMS)].map((m) => m[0].toLowerCase()).filter((w) => !facts.includes(w));
  if (claims.length && c.status === "verified") out.push({ code: "chain_consequence_unsupported", quote: claims.join(", ") });
  if (claims.length && c.status === "hypothesis" && c.test_plan.trim().split(/\s+/).length < 4) out.push({ code: "chain_hypothesis_untested", quote: claims.join(", ") });
  for (const [k, v] of [["potential_benefit", c.potential_benefit], ["emotional_relevance", c.emotional_relevance]] as const) {
    if (v.trim() && !HEDGE.test(v) && !facts.includes(v.toLowerCase().slice(0, 40))) out.push({ code: "chain_benefit_asserted", quote: `${k}: ${v}` });
  }
  if (!OBSERVE.test(c.demonstration)) out.push({ code: "chain_no_demonstration", quote: c.demonstration || "none" });
  else if (RESULT_WORD.test(c.demonstration) && !HEDGE.test(c.demonstration)) out.push({ code: "chain_demonstration_asserts_result", quote: c.demonstration });
  return out;
}
/** The script itself must not say a hypothesis as if it were fact. */
export function spokenHypothesisFindings(c: Chain | undefined, rows: readonly { id: string; says: string }[], factText: string): { id: string; quote: string }[] {
  if (!c || c.status !== "hypothesis") return [];
  const claimed = new Set([...c.functional_consequence.matchAll(BENEFIT_CLAIMS)].map((m) => m[0].toLowerCase()).filter((w) => !factText.toLowerCase().includes(w)));
  if (!claimed.size) return [];
  const out: { id: string; quote: string }[] = [];
  for (const r of rows) for (const sentence of r.says.split(/(?<=[.!?])\s+/)) { const hit = [...sentence.matchAll(BENEFIT_CLAIMS)].map((m) => m[0].toLowerCase()).find((w) => claimed.has(w)); if (hit && !sentence.endsWith("?") && !HEDGE.test(sentence)) out.push({ id: r.id, quote: sentence }); }
  return out;
}
export const CHAIN_FLAG_TEXT: Record<string, (q: string) => string> = {
  chain_incomplete: (q) => `The feature-to-benefit chain is incomplete (${q}).`,
  chain_feature_unverified: (q) => `The chain's feature is not tied to a supplied fact (${q}).`,
  chain_consequence_unsupported: (q) => `The chain states a consequence no supplied fact states (${q}). Mark it as a hypothesis or remove it.`,
  chain_hypothesis_untested: (q) => `The chain guesses a benefit (${q}) with no plan for the film to test it.`,
  chain_benefit_asserted: (q) => `The chain asserts a benefit as fact instead of a possibility (${q}).`,
  chain_no_demonstration: (q) => `The chain has no demonstration the camera can show (${q}).`,
  chain_demonstration_asserts_result: (q) => `The chain's demonstration states its result in advance (${q}).`,
  hypothesis_spoken_as_fact: (q) => `says a benefit that is only a hypothesis as if it were fact ("${q}").`,
};
export const chainFlags = (fs: readonly ChainFinding[]): Flag[] => fs.map((f) => flag(f.code, f.code === "chain_incomplete" ? "note" : "review", "brief", f.quote));

registerCreativeFlags(CHAIN_FLAG_TEXT);
