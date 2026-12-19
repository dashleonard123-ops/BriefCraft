import { performsArithmetic } from "../v2/semantics.js";
import { OPENING_FAMILIES, PAYOFF_TYPES, STORY_SHAPES } from "./taxonomy.js";
import { MOTIVATIONS, type MotivationOffer } from "./motivation.js";

/** The four axes a concept declares. All optional on the schema so the default engine is unaffected; required by validation when direction is on. */
export type Direction = { motivation_id?: string; viewer_moment?: string; story_shape?: string; opening_family?: string; payoff_type?: string };
export type DConcept = Direction & { id: string; angle: string; demo: string; technique: string; payoff: string; hook_promise: string; tension: string; basis: string[]; may_not_claim: string[] };

const motivationById = new Map(MOTIVATIONS.map((m) => [m.id, m]));
/** A viewer moment is a question or a hypothesis. It must not state that something has happened to the viewer. */
const ASSERTED_HISTORY = /\b(?:who (?:has|have) (?:been|always|never|struggled)|who always|who never|who struggles|you (?:always|never|struggle|keep)|we all|everyone (?:has|knows|hates))\b/i;

export const arithmeticLed = (c: DConcept) =>
  c.payoff_type === "a_sum" || performsArithmetic(`${c.demo} ${c.technique} ${c.payoff} ${c.hook_promise}`) || c.angle === "claim_check" || c.angle === "cost_breakdown";

/**
 * Structural checks that make three concepts genuinely different, not three wordings of one idea. Returns plain problems, each
 * written so it can be sent back to the model as the retry message.
 */
export function checkDiversity(concepts: readonly DConcept[], menu: readonly MotivationOffer[]): string[] {
  const problems: string[] = [];
  const offered = new Map(menu.map((o) => [o.m.id, o]));
  for (const c of concepts) {
    const where = `Concept ${c.id}`;
    if (!c.motivation_id || !motivationById.has(c.motivation_id)) { problems.push(`${where}: set "motivation_id" to one id from the motivations offered (${[...offered.keys()].join(", ")}).`); continue; }
    if (!offered.has(c.motivation_id)) problems.push(`${where}: motivation "${c.motivation_id}" is not offered for this product. Choose from: ${[...offered.keys()].join(", ")}.`);
    if (!c.story_shape || !(STORY_SHAPES as readonly string[]).includes(c.story_shape)) problems.push(`${where}: "story_shape" must be one of ${STORY_SHAPES.join(", ")}.`);
    if (!c.opening_family || !(OPENING_FAMILIES as readonly string[]).includes(c.opening_family)) problems.push(`${where}: "opening_family" must be one of ${OPENING_FAMILIES.join(", ")}.`);
    if (!c.payoff_type || !(PAYOFF_TYPES as readonly string[]).includes(c.payoff_type)) problems.push(`${where}: "payoff_type" must be one of ${PAYOFF_TYPES.join(", ")}.`);
    if (!c.viewer_moment?.trim()) problems.push(`${where}: add a "viewer_moment", a question or a hypothetical, never a statement about what has happened to the viewer.`);
    else if (ASSERTED_HISTORY.test(c.viewer_moment)) problems.push(`${where}: the viewer_moment states something as true about the viewer ("${c.viewer_moment.match(ASSERTED_HISTORY)![0]}"). Rewrite it as a question or a hypothetical.`);
    const m = offered.get(c.motivation_id)?.m;
    if (m && c.payoff_type === "a_sum" && !["saving_money", "curiosity", "purchase_uncertainty", "simplicity"].includes(m.id)) problems.push(`${where}: a sum is only a payoff for the money, curiosity, simplicity or purchase motivations.`);
  }
  if (concepts.length < 2) return problems;
  const fam = (c: DConcept) => motivationById.get(c.motivation_id ?? "")?.family;
  for (let i = 0; i < concepts.length; i++) for (let j = i + 1; j < concepts.length; j++) {
    const a = concepts[i], b = concepts[j]; const pair = `Concepts ${a.id} and ${b.id}`;
    if (fam(a) && fam(a) === fam(b)) problems.push(`${pair} come from the same motivation family (${fam(a)}). Replace one with a motivation from a different family.`);
    const same = [a.story_shape === b.story_shape && a.story_shape ? "story_shape" : "", a.opening_family === b.opening_family && a.opening_family ? "opening_family" : "", a.payoff_type === b.payoff_type && a.payoff_type ? "payoff_type" : ""].filter(Boolean);
    if (same.length >= 2) problems.push(`${pair} share ${same.join(" and ")}. They must differ on at least two of story_shape, opening_family and payoff_type.`);
  }
  const arith = concepts.filter(arithmeticLed);
  if (arith.length > 1) problems.push(`${arith.map((c) => c.id).join(" and ")} are both built on arithmetic. Only one concept may be; make the other${arith.length > 2 ? "s" : ""} about something the viewer can see or choose.`);
  // Balance: when the product supports a feeling- or knowledge-led idea, at least one concept must be one.
  const nonRational = menu.some((o) => !o.m.rational);
  if (nonRational && concepts.length >= 3 && concepts.every((c) => motivationById.get(c.motivation_id ?? "")?.rational)) problems.push(`Every concept is rational (money, time, ease, organisation). Make at least one about curiosity, confidence, enjoyment, identity or preference: ${menu.filter((o) => !o.m.rational).map((o) => o.m.id).join(", ")}.`);
  return problems;
}

/**
 * A transparent score for choosing among valid concepts. The model's own recommendation counts, and everything else is a
 * visible rule, so the choice can be explained: arithmetic-led concepts are the model's safest pick, so they lose a point,
 * concepts that leave the payoff to the footage or reveal a detail gain one, and a long list of things it may not claim costs a little.
 */
export function conceptScore(c: DConcept, modelRecommended: boolean): { total: number; parts: Record<string, number> } {
  const m = motivationById.get(c.motivation_id ?? "");
  const parts: Record<string, number> = {
    model_recommended: modelRecommended ? 1 : 0,
    not_arithmetic: arithmeticLed(c) ? -1 : 0.5,
    feeling_or_knowledge: m && !m.rational ? 0.75 : 0,
    payoff_with_a_human_moment: c.payoff_type === "left_to_footage" || c.payoff_type === "surprising_detail" || c.payoff_type === "decision_enabled" ? 0.5 : 0,
    basis_depth: Math.min(0.5, c.basis.length * 0.15),
    restrictions: -Math.min(0.5, c.may_not_claim.length * 0.1),
  };
  return { total: Math.round(Object.values(parts).reduce((a, b) => a + b, 0) * 100) / 100, parts };
}
