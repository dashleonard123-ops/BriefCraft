import type { ClaimRecord } from "../claims.js";
import type { BriefInput } from "../schema.js";

/** What the customer gave us as a next step, in words the editor can check a closing line against. */
export function destinationFor(input: Pick<BriefInput, "offer" | "url" | "must_say" | "notes">): string {
  const parts: string[] = [];
  if (input.offer?.trim()) parts.push(`the customer supplied this offer: "${input.offer.trim()}"`);
  if (input.must_say?.trim()) parts.push(`required wording: "${input.must_say.trim()}"`);
  if (input.url) parts.push("the product page the facts came from (no link placement, code or discount was supplied)");
  return parts.length ? parts.join("; ") : "none supplied: the next step must not name a link, code, offer or shop";
}

/** Specific things the customer could add that would let a thin brief run longer, chosen from what is missing. */
export function infoRequests(ledger: readonly ClaimRecord[], kind: string): string[] {
  const ok = ledger.filter((c) => c.status === "verified" || c.status === "customer_supplied");
  const text = ok.map((c) => `${c.statement} ${c.evidence.quote}`).join(" ");
  const out: string[] = [];
  if (!/\d+(?:\.\d+)?\s?(?:ml|l|g|kg|mm|cm|nm|v|ah|rpm|washes|loads|servings|gb|hours?)\b/i.test(text)) out.push("a measurable detail (a size, amount, capacity or count)");
  if (!ok.some((c) => c.kinds.includes("dose") || c.kinds.includes("quantity")) && kind === "physical") out.push("how it is used, step by step");
  if (!ok.some((c) => c.kinds.includes("price"))) out.push("the price");
  if (!/\b(for|suits?|suitable|designed|made for|ideal)\b/i.test(text)) out.push("who it is for and any stated limits");
  if (ok.length < 4) out.push("two or three more stated features from the product page");
  return out.slice(0, 3);
}
