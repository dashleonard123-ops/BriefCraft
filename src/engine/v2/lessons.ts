import principles from "../library/principles.json" with { type: "json" };
import type { Signals } from "./signals.js";

export type Card = (typeof principles.cards)[number];
export const CARDS: readonly Card[] = principles.cards;

export type Pick = { card: Card; score: number; reasons: string[] };

/**
 * Offer at most two principle cards, and only when the product's own signals supply what the card needs.
 * Never by category name. Returning nothing is correct for a product the library has nothing to teach.
 */
export function pickCards(signals: Signals, framework?: string[]): Pick[] {
  if (signals.thin) return [];
  const picks = CARDS.map((card) => {
    const missing = card.needs.filter((n) => !signals[n]);
    // A card needs at least one of its signals; claim-check and label-read need their specific ones.
    const have = card.needs.filter((n) => signals[n]);
    if (card.id === "limit" && !signals.quantity && !signals.capacity) return null; // a limit needs an amount that can be poured or counted
    if (!have.length || (card.id === "claim-check" && !signals.derivable) || (card.id === "label-read" && !signals.condition)) return null;
    const score = have.reduce((a, n) => a + signals[n], 0) + (framework?.includes(card.id) ? 1 : 0) - missing.length * 0.5;
    return { card, score, reasons: have.map((n) => `${n} ${signals[n]}`) };
  }).filter((x): x is Pick => !!x && x.score >= 3);
  return picks.sort((a, b) => b.score - a.score).slice(0, 2);
}

/** A card as the writer sees it: the principle and move first, one annotated pair, and the surface it must not borrow. */
export function cardBlock(p: Pick): string {
  const c = p.card;
  return `${c.id}: ${c.principle} Move: ${c.move}\n  Flat: "${c.flat}" / Spoken: "${c.spoken}" (${c.why}) Do not borrow: ${c.do_not_borrow.join(", ")}.`;
}

import type { ClaimRecord } from "../claims.js";
import type { Derived } from "./derive.js";

/**
 * A concrete starting point for THIS product, built from its own verified facts. A bare principle ("turn an amount into a
 * challenge") asks the model to do the transfer unaided; this does the first step so the lesson is easier to use than to ignore.
 */
export function applicationSketch(card: Card, ledger: readonly ClaimRecord[], derived: readonly Derived[]): string {
  const ok = ledger.filter((c) => c.status === "verified" || c.status === "customer_supplied");
  const find = (re: RegExp) => ok.find((c) => re.test(c.evidence.quote || c.statement));
  const say = (c?: ClaimRecord) => (c ? `"${(c.evidence.quote || c.statement).replace(/\.$/, "")}"` : "");
  switch (card.id) {
    case "limit": { const f = ok.find((c) => c.kinds.includes("dose") || c.kinds.includes("quantity")) ?? find(/\d\s?(ml|l|g|kg)/i); return f ? `use the amount in ${say(f)} as the one quantity, with a visible reference for it` : ""; }
    case "prediction": { const f = find(/\b(pour|fold|fit|hold|cast|sink|import|create|measure|drive|charge|mix|brew|unzip|zip)\w*/i); return f ? `invite a guess about ${say(f)}, run it once on camera, then compare out loud` : "invite a guess about one thing the camera can show, then compare"; }
    case "obstacle": { const f = find(/\b(fit|pocket|size|capacity|small|carry|compact|fold|weight)\w*/i); return f ? `name the constraint in ${say(f)} first, then show the whole attempt` : ""; }
    case "same-detail": { const f = find(/\b(finish|colou?r|texture|label|ridge|shell|light|screen|dropper|pocket)\w*/i); return f ? `hold one visible detail (${say(f)}) in frame and change one thing around it` : ""; }
    case "choice": { const f = find(/\b(sizes?|modes?|speeds?|plans?|tiers?|settings?|models?)\b/i); return f ? `put the two options in ${say(f)} under the same task, and let the viewer choose` : ""; }
    case "space": { const f = find(/\b(mount|stand|shelf|counter|bench|desk)\b/i); return f ? `show where ${say(f)} sits and what space is left` : ""; }
    case "claim-check": return derived.length ? `show the sum ${derived[0].statement} and say what it does and does not prove, then invite the viewer to repeat it` : "";
    case "label-read": { const f = find(/\b(septic|grey water|sensitive|vegan|hypoallergenic|fragrance[- ]free|front and top|suitable for|allerg\w*)\b/i); return f ? `read ${say(f)} for the viewer it matters to, and say what the label does not say` : ""; }
  }
  return "";
}
