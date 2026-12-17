/**
 * Arithmetic from verified facts, done in code and never by the model.
 * Every derived fact names its inputs, keeps their qualifications and says whether it agrees with the source's own figure.
 * Money is held as integer minor units and rounded half up; quantities are scaled integers. No floating-point arithmetic decides a number.
 */
import type { ClaimRecord } from "../claims.js";

export type Derived = {
  id: string;               // d1, d2
  kind: "uses_from_size_and_dose" | "cost_per_use";
  statement: string;        // "1050ml ÷ 35ml = 30"
  spoken: string;           // wording a creator may say
  value: string;
  inputs: string[];         // ledger ids
  qualifications: string[]; // must travel with the number
  /** Words that must appear in the script for this number to be said honestly (a regex source). */
  qualifier_pattern: string;
  /** Which meaning the script must keep: the amount is a ceiling, a per-use amount, or today's listed price. */
  qualifier: "maximum" | "per_use" | "price";
  agrees_with?: string;     // ledger id of the source's own figure, when they match
  note?: string;
};

const MAX_WORDS = /\b(never|no more than|at most|maximum|not more than|up to)\b/i;
const UNIT: Record<string, { base: string; factor: number }> = { ml: { base: "ml", factor: 1 }, l: { base: "ml", factor: 1000 }, litre: { base: "ml", factor: 1000 }, litres: { base: "ml", factor: 1000 }, liter: { base: "ml", factor: 1000 }, liters: { base: "ml", factor: 1000 }, g: { base: "g", factor: 1 }, kg: { base: "g", factor: 1000 } };

/** "35", "1050", "0.35" to thousandths as an integer; null when more precise than that. */
export function milli(text: string): number | null {
  const m = text.trim().match(/^(\d+)(?:\.(\d{1,3}))?$/);
  if (!m) return null;
  return Number(m[1]) * 1000 + Number((m[2] ?? "").padEnd(3, "0"));
}

function measure(text: string): { n: number; base: string; shown: string } | null {
  const m = text.match(/(\d+(?:\.\d+)?)\s?(ml|litres?|liters?|kg|g|l)\b/i);
  if (!m) return null;
  const u = UNIT[m[2].toLowerCase()]; const n = milli(m[1]);
  if (!u || n === null) return null;
  return { n: n * u.factor, base: u.base, shown: `${m[1]}${m[2].toLowerCase()}` };
}

/** Round half up for a / b where both are integers. */
const divRound = (a: number, b: number) => Math.floor((2 * a + b) / (2 * b));

const text = (c: ClaimRecord) => `${c.statement} ${c.evidence.quote}`;
const supported = (c: ClaimRecord) => c.status === "verified" || c.status === "customer_supplied";

export function deriveFacts(ledger: readonly ClaimRecord[]): Derived[] {
  const out: Derived[] = [];
  const ok = ledger.filter(supported);
  // The pack size: a measure with a size word, or a measure that sits next to a container noun ("500ml bottle", "a 1kg tub").
  const size = ok.find((c) => (/\b(?:bottle|pack|tub|jar|container|can|tube|box|bag|pouch|sachet|carton)?\s*size\b|\bnet (?:volume|weight)\b|\bcontents?\b|\bvolume\b|\(\s*\d+(?:\.\d+)?\s?(?:ml|l|g|kg)\s*\)|\b\d+(?:\.\d+)?\s?(?:ml|l|litres?|liters?|g|kg)\s+(?:bottle|pack|tub|jar|container|can|tube|box|bag|pouch|sachet|carton)\b/i.test(text(c))) && !c.kinds.includes("dose") && !c.kinds.includes("quantity") && measure(c.statement + " " + c.evidence.quote));
  const dose = ok.find((c) => c.kinds.includes("dose") && measure(text(c)));
  const uses = ok.find((c) => c.kinds.includes("quantity") && /(\d+(?:\.\d+)?)\s?(washes|loads|uses|servings|portions)/i.test(text(c)));
  const price = ok.find((c) => c.kinds.includes("price") && /(\d+(?:\.\d{1,2})?)\s*([A-Z]{3})?/.test(c.statement));

  let countFromSource: number | undefined;
  if (uses) countFromSource = Number((text(uses).match(/(\d+)\s?(?:washes|loads|uses|servings|portions)/i) ?? [])[1]) || undefined;

  if (size && dose) {
    const s = measure(size.statement + " " + size.evidence.quote)!; const d = measure(text(dose))!;
    if (s.base === d.base && d.n > 0) {
      const exact = s.n % d.n === 0;
      const n = Math.floor(s.n / d.n);
      const isMax = MAX_WORDS.test(text(dose));
      const quals = [
        isMax ? `${d.shown} is the most the listing says a load needs, so this is the number of loads if every load uses that maximum` : `This assumes every use takes ${d.shown}`,
        ...(exact ? [] : ["The division is not exact, so the number is rounded down"]),
      ];
      const agrees = countFromSource !== undefined && uses && Math.abs(countFromSource - n) * 20 <= countFromSource;
      if (countFromSource !== undefined && !agrees) quals.push(`It differs from the listing's own figure of ${countFromSource}, so do not present it as confirming that figure`);
      out.push({
        id: "d1", kind: "uses_from_size_and_dose", value: String(n),
        qualifier: isMax ? "maximum" : "per_use",
        qualifier_pattern: isMax ? "\\b(never more than|no more than|at most|up to|maximum|the most|if every)\\b" : "\\b(per (?:serving|use|wash|load|dose|serve|day)|each|every|a serving|recommended|if every)\\b",
        statement: `${s.shown} ÷ ${d.shown} = ${n}${exact ? "" : " (rounded down)"}`,
        spoken: `${s.shown.replace(/ml$/, "")} divided by ${d.shown.replace(/ml$/, "")} is ${n}`,
        inputs: [size.id, dose.id, ...(agrees && uses ? [uses.id] : [])], qualifications: quals,
        ...(agrees && uses ? { agrees_with: uses.id } : {}),
      });
    }
  }
  const per = out.find((d) => d.id === "d1");
  const usesN = countFromSource ?? (per ? Number(per.value) : undefined);
  if (price && usesN && usesN > 0) {
    const pm = price.statement.match(/(\d+)(?:\.(\d{1,2}))?\s*([A-Z]{3})?/);
    if (pm) {
      const cents = Number(pm[1]) * 100 + Number((pm[2] ?? "").padEnd(2, "0"));
      const each = divRound(cents, usesN);
      const cur = pm[3] ?? "";
      const money = (c: number) => `${Math.floor(c / 100)}.${String(c % 100).padStart(2, "0")}${cur ? " " + cur : ""}`;
      out.push({
        id: `d${out.length + 1}`, kind: "cost_per_use", value: money(each),
        qualifier: "price",
        qualifier_pattern: "\\b(listed|listing|price today|at the price|if all|if you)\\b",
        statement: `${money(cents)} ÷ ${usesN} = ${money(each)} (rounded to the nearest cent)`,
        spoken: `about ${each < 100 && /^(AUD|USD|NZD|CAD|EUR)$/.test(cur) ? `${each} cents` : each < 100 && cur === "GBP" ? `${each} pence` : money(each)} a wash at the listed price`,
        inputs: [price.id, ...(uses ? [uses.id] : per ? per.inputs : [])],
        qualifications: ["The listed price can change", `It assumes all ${usesN} uses are achieved, which the listing gives only as approximate`, "It is not a comparison and does not make the product cheap, a deal or better value"],
      });
    }
  }
  return out;
}
