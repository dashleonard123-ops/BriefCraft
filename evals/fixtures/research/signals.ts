import { buildLedger } from "../../../src/engine/claims.js";
import { deriveFacts } from "../../../src/engine/v2/derive.js";
import { extractSignals, type Signals } from "../../../src/engine/v2/signals.js";
import { productKind } from "../../../src/engine/v2/creative.js";
import type { RP } from "./products.js";

/** Real signals for a research fixture: the facts go through the same ledger, derivation and signal extraction as a real brief. */
export function signalsFor(p: RP): { signals: Signals; kind: "physical" | "software" | "service"; derived: number } {
  const ev = [...p.facts.map((f, i) => ({ id: `e${i + 1}`, fact: f, label: "verified" as const, source: "page", excerpt: f })), ...(p.price ? [{ id: "e90", fact: `Listed price: ${p.price} AUD`, label: "verified" as const, source: "page", excerpt: `"price": "${p.price}"` }] : [])];
  const ledger = buildLedger(ev as any, { url: "https://example.test/p" } as any);
  const derived = deriveFacts(ledger);
  const signals = extractSignals(ledger, derived, { competitors: p.competitors, notes: p.notes, url: "https://example.test/p", price: p.price, product_name: p.name } as any, []);
  return { signals, kind: productKind(p.name, p.facts.join(" "), p.category) as any, derived: derived.length };
}

import { eligibleFrameworks, shortlist } from "../../../src/engine/v2/concept.js";
import { classifyRisk, type Ctx } from "../../../src/engine/research/retrieve.js";
/** The retrieval context for a fixture, built the way the pipeline builds it (signals, product kind, risk classes, the angles already on offer). */
export function ctxFor(p: RP): Ctx {
  const { signals, kind } = signalsFor(p);
  return { signals, kind, objective: p.objective, audience: p.audience, hasDestination: false, risk: classifyRisk(`${p.name} ${p.category} ${p.facts.join(" ")}`), frameworks: shortlist(eligibleFrameworks(signals)).map((f) => f.id) };
}
