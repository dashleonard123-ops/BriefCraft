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
