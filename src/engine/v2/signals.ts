import type { ClaimRecord } from "../claims.js";
import type { BriefInput } from "../schema.js";
import type { Derived } from "./derive.js";

export type Signals = Record<string, number>;

const supported = (c: ClaimRecord) => c.status === "verified" || c.status === "customer_supplied";
const has = (re: RegExp, t: string) => (t.match(new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g")) ?? []).length;

/** What the product's own verified facts make possible. Deterministic. Strength 0-4. */
export function extractSignals(ledger: readonly ClaimRecord[], derived: readonly Derived[], input: Pick<BriefInput, "competitors" | "notes" | "url" | "price">, interesting: readonly string[] = []): Signals {
  const ok = ledger.filter(supported);
  const text = ok.map((c) => `${c.statement} ${c.evidence.quote}`).join(" ");
  const s: Signals = {};
  const put = (k: string, n: number) => { if (n > 0) s[k] = Math.min(4, n); };
  put("quantity", ok.filter((c) => c.kinds.includes("dose") || c.kinds.includes("quantity")).length * 2);
  put("derivable", derived.length ? 4 : 0);
  put("price", ok.some((c) => c.kinds.includes("price")) || input.price ? 3 : 0);
  put("condition", has(/\b(septic|grey water|gray water|vegan|halal|kosher|gluten|allerg|sensitive|front and top|top loader|front loader|compatible|suitable for|pet|child|rural|tank)\b/i, text));
  put("visual", has(/\b(texture|colou?r|shade|finish|pattern|fabric|label|gloss|matte|shine|scent|foam|transparent|clear)\b/i, text));
  put("constraint", has(/\b(fit|fits|pocket|bag|drawer|small|pack|carry|travel|compact|fold|storage|capacity|size|weight|dimension)\b/i, text));
  put("steps", has(/\b(step|assemble|attach|mount|install|pour|apply|press|plug|insert|fold|measure|dose)\b/i, text));
  put("variants", has(/\b(sizes?|colou?rs?|variants?|models?|options?|modes?|plans?|flavou?rs?|scents?)\b/i, text));
  put("placement", has(/\b(mount|clamp|desk|shelf|counter|wall|stand|bench|kitchen|bathroom|laundry|sink|drawer|machine)\b/i, text));
  put("observable_result", ok.some((c) => c.kinds.includes("dose") || c.kinds.includes("quantity") || c.kinds.includes("compatibility")) || has(/\b(pour|fold|fit|hold|stick|attach|measure)\b/i, text) ? 3 : 0);
  put("ingredients", ok.filter((c) => c.kinds.includes("ingredient")).length * 2);
  put("surprising", interesting.length * 2);
  put("user_comparison", input.competitors?.trim() ? 4 : 0);
  put("supplied_before_after", /before and after|before\/after|transformation|results? photos?/i.test(input.notes ?? "") ? 4 : 0);
  put("stated_myth", /\bmyths?\b|common belief|people (?:think|say|believe)/i.test(input.notes ?? "") ? 3 : 0);
  put("user_alt_use", /\balso (?:use|used) for|other uses?|alternative use/i.test(input.notes ?? "") ? 3 : 0);
  return s;
}
