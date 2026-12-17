import type { ClaimRecord } from "../claims.js";
import type { Derived } from "./derive.js";

/** Evidence that is really a campaign setting. It never describes the product, so it is dropped before the ledger. */
const CAMPAIGN = /^(?:target audience|campaign objective|campaign|video (?:length|duration)|platform|creator style|brand voice|tone|market)\b|\b(?:on tiktok|on instagram|on youtube|\d+ seconds)\b.*\b(?:objective|style|creator)\b/i;

/** Marketing wording on a page: proof words, percentages, superlatives, endorsements. Wording to attribute, never a finding to repeat. */
export const MARKETING = /\b(clinically|proven|dermatolog\w*|guarantee\w*|#1|number one|best|award[- ]winning|\d+(?:\.\d+)?\s?%|instantly|visibly|transform\w*|reduces?|eliminates?|cures?|heals?|recommended by|(?:vets?|doctors?|experts?|dentists?|dermatologists?) (?:recommend|approved|love|trust)|can'?t resist|irresistible|in (?:its|their) class|unbeatable|powerful enough|any job|fits most|up to \d+ times|times (?:faster|longer|more)|sav(?:e|es|ed|ing) \d|prevents?|boosts?|improves?|increases?|speeds? up|relieves?|soothes?)\b/i;

type Ev = { id: string; fact: string; label: string; source: string; excerpt: string };

/** Drop campaign settings posing as facts, renumber contiguously, and return the id map so references can follow. */
export function cleanEvidence<T extends Ev>(evidence: readonly T[]): { evidence: T[]; map: Map<string, string>; dropped: string[] } {
  const kept: T[] = []; const dropped: string[] = []; const map = new Map<string, string>();
  for (const e of evidence) {
    if ((e.label === "needs_confirmation" || e.label === "creative_hypothesis") && CAMPAIGN.test(e.fact)) { dropped.push(e.fact); continue; }
    if (CAMPAIGN.test(e.fact) && !e.excerpt) { dropped.push(e.fact); continue; }
    kept.push(e);
  }
  const out = kept.map((e, i) => { const id = `e${i + 1}`; map.set(e.id, id); return { ...e, id }; });
  return { evidence: out, map, dropped };
}

const RULE: Record<string, string> = {
  dose: "R1 amount: say the measured amount as written; never a cap, scoop, spoon or cup unless a fact sizes it; never say it works for every load",
  quantity: "R2 figure: it is the listing's own number; attribute it once, never promise it to the viewer",
  price: "R3 price: quote price and currency only; it can change; never cheap, deal or compare",
  safety: "R4 label: wording from the listing, not a safety finding; no children, pets, skin or medical extension",
  ingredient: "R5 list: state ingredients as listed; add no benefits",
  availability: "R6 shop: applies to this shop only",
  performance: "R7 result: describe the action, leave the result to the footage",
  marketing: "R8 claim: the page's marketing wording, not a finding; if used at all, attribute it (\"the page says\") and never as your own result",
};

/** The only product facts a creative prompt sees: supported facts, one line each, rules written once. */
export function factCard(ledger: readonly ClaimRecord[], derived: readonly Derived[]): string {
  const ok = ledger.filter((c) => c.status === "verified" || c.status === "customer_supplied");
  const used = new Set<string>();
  const rows = ok.map((c) => {
    const kinds: string[] = [...c.kinds.filter((k) => RULE[k]), ...(MARKETING.test(`${c.statement} ${c.evidence.quote}`) ? ["marketing"] : [])];
    const tags = [...new Set(kinds)].map((k) => { used.add(k); return RULE[k].split(" ")[0]; });
    const q = c.evidence.quote && c.evidence.quote.length <= 140 ? ` "${c.evidence.quote}"` : "";
    return `${c.id} ${c.status === "verified" ? "V" : "C"} ${c.statement}.${q}${tags.length ? ` [${tags.join(",")}]` : ""}`;
  });
  const dl = derived.map((d) => `${d.id} D ${d.statement} (from ${d.inputs.join(", ")}). Keep: ${d.qualifications.join("; ")}.`);
  const legend = [...used].map((k) => RULE[k]);
  return ["FACTS (V = on the product page, C = supplied by the customer; state nothing else as fact)", ...rows,
    ...(dl.length ? ["CALCULATED BY CODE (a creator may say these with their qualifications)", ...dl] : []),
    ...(legend.length ? ["RULES BY TAG", ...legend] : [])].join("\n");
}
