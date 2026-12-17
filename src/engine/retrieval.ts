/**
 * Writing-lesson retrieval. The library holds a few editorial lessons, each teaching one transferable creative
 * principle (a limit, a prediction, a same-detail comparison, an obstacle, a choice, a space) through one category.
 * Matching on category words alone fails for any product outside those few categories and leaves the script stage
 * with no spoken example at all. This keeps the category match, and adds a second route: infer which creative
 * principle the product's own facts, pain points, objections and evidence support, and borrow a lesson that teaches it
 * even when the category differs. Nothing is forced: below a threshold the general fallback is used, and said so.
 */
import { lessons, selectLesson, type Lesson } from "./writing.js";
import traits from "./library/lesson-traits.json" with { type: "json" };

export type Characteristics = Record<string, number>;
export type Picked = { id: string; role: "category" | "transfer"; framework: string; score: number; reasons: string[] };
export type Retrieval = {
  lessons: Lesson[];
  picked: Picked[];
  characteristics: Characteristics;
  fallback: boolean;
  note: string;
};

export type Profile = {
  name?: string; category?: string; facts?: readonly string[]; audience?: string; objective?: string;
  painPoints?: readonly (string | undefined)[]; visualProof?: string; seconds?: number; hasPrice?: boolean;
};

// What each framework needs from the product. A framework is only borrowed when the product supplies the need.
const NEEDS: Record<string, { key: string; label: string }> = {
  limit: { key: "measurable", label: "a measurable amount or limit to show" },
  prediction: { key: "uncertain", label: "an open question about whether it works that footage can answer" },
  obstacle: { key: "obstacle", label: "a small everyday obstacle or fit problem" },
  "same-detail": { key: "visual", label: "one visual or sensory detail to hold in frame" },
  choice: { key: "decision", label: "a real choice or price decision" },
  space: { key: "placement", label: "a place or setup it is used in" },
};

const SIGNS: Record<string, RegExp> = {
  measurable: /\b\d+(?:\.\d+)?\s?(?:ml|l|litres?|liters?|g|kg|mg|oz|cm|mm|hours?|washes|loads|uses|servings|sheets|%)\b|\b(?:per (?:load|wash|use|serving|day)|dose|dosage|capacity|holds?|lasts?|up to|maximum|never more than|concentrat\w+|refill)\b/gi,
  uncertain: /\b(?:will (?:it|this)|does (?:it|this)|actually|really|enough|work|works|survive|last|hold|fit|clean|clear|remove|effective|worth it|good enough)\b/gi,
  obstacle: /\b(?:fit|fits|pocket|bag|drawer|small|pack|carry|travel|spill|leak|tangle|stuck|awkward|clutter|mess|heavy|bulky|storage)\b/gi,
  visual: /\b(?:texture|colou?r|shade|finish|pattern|fabric|label|swatch|gloss|matte|shine|scent|smell|fragrance|foam|lather)\b/gi,
  decision: /\b(?:price|cost|worth|cheaper|expensive|plan|vs|versus|compare|comparison|option|choose|subscription|trial|refill|value)\b/gi,
  placement: /\b(?:mount|clamp|desk|shelf|counter|wall|stand|attach|install|bench|kitchen|bathroom|laundry|sink)\b/gi,
};
const TRAITS: Record<string, RegExp> = {
  liquid: /\b(?:liquid|ml|litre|liter|bottle|pour|drink|gel|oil|serum|sauce)\b/i,
  consumable: /\b(?:per (?:load|wash|use|serving)|dose|washes|servings|refill|uses|loads|consum\w+)\b/i,
  dose: /\b(?:dose|dosage|per (?:load|wash|use)|never more than|measure)\b/i,
  measure: /\b\d+\s?(?:ml|l|g|kg|oz)\b|measur/i,
  quantity: /\b\d+\s?(?:ml|l|g|kg|oz|washes|loads|uses|servings)\b/i,
  everyday: /\b(?:household|home|everyday|daily|kitchen|laundry|bathroom)\b/i,
  kitchen: /\b(?:kitchen|cook|food|dish|pantry)\b/i,
  home: /\b(?:household|home|laundry|clean|bathroom|kitchen)\b/i,
  container: /\b(?:bottle|jar|tub|tin|pack|box)\b/i,
  pour: /\b(?:pour|dispens|cap|measuring)\b/i,
  skin: /\b(?:skin|face|serum|moisturis|cleanser)\b/i,
  texture: /\b(?:texture|gel|cream|lather|foam)\b/i,
};

function characteristics(text: string): Characteristics {
  const out: Characteristics = {};
  for (const [k, re] of Object.entries(SIGNS)) { const n = (text.match(re) ?? []).length; if (n) out[k] = Math.min(n, 4); }
  return out;
}
const productTraits = (text: string) => Object.entries(TRAITS).filter(([, re]) => re.test(text)).map(([k]) => k);

/** Choose up to two lessons: the category's own, and the best transferable one. Explains every pick. */
export function selectLessons(p: Profile): Retrieval {
  const seconds = p.seconds ?? 30;
  const facts = (p.facts ?? []).join(" ");
  const pains = (p.painPoints ?? []).filter(Boolean).join(" ");
  // Pain points and the stated objection count double: a stated worry says more than a feature list.
  const bundle = [p.name, p.category, facts, pains, pains, p.audience, p.visualProof].filter(Boolean).join(" ");
  const chars = characteristics(bundle);
  const ptraits = productTraits(bundle);
  const picked: Picked[] = [];
  const out: Lesson[] = [];

  // 1. The category lesson, if the product's own name or category matches a lesson's tags.
  const general = selectLesson("", "", [], seconds); // the fallback entry
  const byCategory = selectLesson(p.name ?? "", p.category ?? "", [], seconds);
  const category = byCategory.id !== general.id ? byCategory : undefined;
  if (category) { picked.push({ id: category.id, role: "category", framework: category.framework, score: 3, reasons: [`name or category matches the "${category.id}" lesson`] }); out.push(category); }

  // 2. A transferable lesson: the framework whose need the product's evidence supports most.
  const ranked = Object.entries(NEEDS).map(([framework, need]) => ({ framework, need, score: chars[need.key] ?? 0 })).filter((x) => x.score >= 2)
    .sort((a, b) => b.score - a.score);
  for (const r of ranked) {
    if (out.length >= 2) break;
    if (category && category.framework === r.framework) continue; // already teaching this principle
    const pool = lessons.filter((l) => l.framework === r.framework && !out.some((o) => o.id === l.id));
    if (!pool.length) continue;
    const lt = (l: Lesson) => ((traits as unknown as Record<string, string[]>)[l.id] ?? []).filter((t) => ptraits.includes(t));
    const best = [...pool].sort((a, b) => lt(b).length - lt(a).length || Math.abs(a.seconds - seconds) - Math.abs(b.seconds - seconds))[0];
    const shared = lt(best);
    picked.push({ id: best.id, role: "transfer", framework: best.framework, score: r.score + shared.length, reasons: [
      `the product's facts and worries show ${r.need.label} (strength ${r.score})`,
      `the "${best.id}" lesson teaches that principle (${best.framework})`,
      ...(shared.length ? [`shared traits: ${shared.join(", ")}`] : ["no shared product traits, so chosen on principle alone"]),
    ] });
    out.push(best);
  }
  if (!out.length) return { lessons: [general], picked: [{ id: general.id, role: "category", framework: general.framework, score: 0, reasons: ["no category match and no creative characteristic reached the threshold, so no library lesson was forced"] }], characteristics: chars, fallback: true, note: "General fallback. No lesson fit well enough to use." };
  return { lessons: out, picked, characteristics: chars, fallback: false, note: category ? "Category lesson" + (out.length > 1 ? " plus a transferable lesson." : ".") : "No category match. Transferable lesson chosen from the product's own characteristics." };
}
