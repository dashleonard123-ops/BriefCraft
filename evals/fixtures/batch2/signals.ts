import { buildLedger } from "../../../src/engine/claims.js";
import { deriveFacts } from "../../../src/engine/v2/derive.js";
import { extractSignals } from "../../../src/engine/v2/signals.js";
import { productKind } from "../../../src/engine/v2/creative.js";
import { eligibleFrameworks, shortlist } from "../../../src/engine/v2/concept.js";
import { classifyRisk, type Ctx } from "../../../src/engine/research/retrieve.js";
import { productVocabulary } from "../../../src/engine/craft.js";
import type { BP } from "./products.js";

/** Signals and retrieval context for a batch-002 fixture, built the way the pipeline builds them. */
export function ctxForB(p: BP): Ctx {
  const ev = [...p.facts.map((f, i) => ({ id: `e${i + 1}`, fact: f, label: "verified" as const, source: "page", excerpt: f })), ...(p.price ? [{ id: "e90", fact: `Listed price: ${p.price} AUD`, label: "verified" as const, source: "page", excerpt: `"price": "${p.price}"` }] : [])];
  const ledger = buildLedger(ev as never, { url: "https://example.test/p" } as never);
  const derived = deriveFacts(ledger);
  const signals = extractSignals(ledger, derived, { competitors: undefined, notes: p.notes, offer: p.offer, url: "https://example.test/p", price: p.price, product_name: p.name } as never, []);
  const kind = productKind(p.name, p.facts.join(" "), p.category) as "physical" | "software" | "service";
  const text = `${p.name} ${p.category} ${p.facts.join(" ")}`;
  return { signals, kind: p.kind ?? kind, objective: p.objective, audience: p.audience, hasDestination: !!p.destination, hasOffer: !!p.offer, risk: classifyRisk(text), frameworks: shortlist(eligibleFrameworks(signals)).map((f) => f.id), vocab: productVocabulary({ name: p.name, facts: p.facts } as never) };
}
