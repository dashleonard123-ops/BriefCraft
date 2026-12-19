import { contentStems } from "../craft.js";
import { flag, type Flag } from "../v2/flags.js";
import type { Signals } from "../v2/signals.js";
import { registry, type Registry, type Resolved } from "./registry.js";
import type { ReviewStatus } from "./schema.js";

export type ResearchOptions = {
  /**
   * Production (default) offers APPROVED entries only. Entries still awaiting human review are offered only when
   * experimental is set explicitly, and the brief is then marked as experimental.
   */
  experimental?: boolean;
  /** Override the allowed statuses (tests, tooling). Rejected and needs_changes are never allowed unless named here. */
  statuses?: ReviewStatus[];
  /** How many craft aids (writing, filming, closing craft) the writer is offered. */
  maxCraft?: number;
  /** How many techniques to offer (the closing technique does not count). */
  max?: number;
  /** Techniques below this score are not offered, so a thin match leaves a slot empty rather than filling it. */
  minScore?: number;
  /** Technique ids used in this customer's recent briefs; offered less often. */
  recent?: string[];
  /** Offer only entries bound to this stage (the strategy step, the writer or the editor). Absent: every stage. */
  stage?: "direct" | "write" | "edit";
  /** Offer only entries from these batches (for comparing libraries). Absent: every loaded batch. */
  batches?: string[];
};
export type Ctx = {
  signals: Signals; kind: "physical" | "software" | "service"; objective?: string; audience?: string;
  hasDestination: boolean; vocab?: ReadonlySet<string>;
  /** Product risk classes (see classifyRisk). Entries whose own "inappropriate situations" cover a class are not offered. */
  risk?: readonly string[];
  /** Strategy frameworks already on offer for this product. A technique that overlaps one adds less, so it ranks lower. */
  frameworks?: readonly string[];
  /** The customer supplied an offer (with terms). */
  hasOffer?: boolean;
};
export type Offer = { r: Resolved; score: number; reasons: string[] };

export const PRODUCTION_STATUSES: ReviewStatus[] = ["approved"];
export const EXPERIMENTAL_STATUSES: ReviewStatus[] = ["approved", "draft_pending_human_review"];
export const modeOf = (o: ResearchOptions): "production" | "experimental" => (o.statuses ? (o.statuses.some((x) => x !== "approved") ? "experimental" : "production") : o.experimental ? "experimental" : "production");
export const allowedStatuses = (o: ResearchOptions): ReviewStatus[] => o.statuses ?? (o.experimental ? EXPERIMENTAL_STATUSES : PRODUCTION_STATUSES);
export const DEFAULT_MIN_SCORE = 2.5;

/** Product risk classes from the product's own words. They come from the research entries' "inappropriate situations": tests, stunts or comparisons that would imply a result on health, cleaning, beauty, children or food. */
export function classifyRisk(text: string): string[] {
  // Care wording on an ordinary product ("dishwasher safe", "machine washable") does not make the product a cleaning product.
  const t = text.toLowerCase().replace(/dishwasher[- ]safe|machine[- ]washable|washable|wash(?:ed)? (?:at|in) \d+|hand wash/g, " ").replace(/\b(?:dishwasher|microwave|freezer)[- ]safe\b/g, " "); const out: string[] = [];
  if (/\b(supplement|vitamin|protein|probiotic|medicine|medical|therap\w*|clinical|dermatolog\w*|skin ?care|serum|moisturi[sz]er|sunscreen|spf|acne|eczema|sensitive skin|allerg\w*|weight loss|health\w*|nutrition)\b/.test(t)) out.push("health");
  if (/\b(cleaner|cleaning|laundry|detergent|wash(?:es|ing)?|stain|disinfect\w*|sanitis\w*|sanitiz\w*|dish ?wash\w*|bleach|scrub\w*)\b/.test(t)) out.push("cleaning");
  if (/\b(skin ?care|serum|cosmetic|makeup|eyeliner|lipstick|foundation|shampoo|conditioner|moisturi[sz]er|sunscreen|beauty)\b/.test(t)) out.push("beauty");
  if (/\b(toy|toys|kids?|children|child|baby|babies|infant|toddler|ages? \d+)\b/.test(t)) out.push("children");
  if (/\b(lock|padlock|alarm|security|secure|safes?)\b/.test(t) && !/\bsafe (?:for|to|with|in)\b/.test(t) || /\b(?:home|fire|wall|floor) safes?\b/.test(t)) out.push("security");
  if (/\b(helmet|harness|safety|protective|ppe|hi-?vis|child seat|life ?jacket|reflective|bike lights?|power tool|cordless (?:drill|saw|screwdriver)|screwdriver|drill|chainsaw|blade|knife|ladder|heater|kettle|boiling|mains)\b/.test(t)) out.push("safety");
  if (/\b(food|snack|meal|recipe|sauce|passata|spice|pasta|cereal|bread|juice|beverage|drink|tea|coffee|supplement|protein)\b/.test(t) || /\b(allerg\w*|contains (?:milk|nuts?|gluten|soy|egg)|gluten|vegan|halal|kosher)\b/.test(t)) out.push("food");
  return out;
}

const OBJECTIVE_ALIASES: Record<string, string[]> = {
  awareness: ["awareness", "reach", "brand"], education: ["education", "educate", "tutorial", "how-to"], discovery: ["discovery", "discover", "browse", "product discovery", "website visit", "traffic"],
  consideration: ["consideration", "consider", "evaluation"], sales: ["sales", "sale", "conversion", "conversions", "purchase", "direct sales"],
  installs: ["installs", "install", "app download"], trials: ["trials", "trial", "sample"], engagement: ["engagement", "engage", "comments"],
  activation: ["activation"], "lead-generation": ["lead", "lead generation", "leads"],
};
/** Objectives that sit next to another: a trial or install campaign is a conversion step after consideration. */
const ADJACENT: Record<string, string[]> = { education: ["consideration", "trials"], trials: ["consideration", "sales"], installs: ["consideration", "sales"], "lead-generation": ["consideration"], activation: ["consideration", "trials"], discovery: ["awareness", "consideration"], engagement: ["awareness", "discovery"], sales: ["consideration"], awareness: ["discovery"] };
export function objectiveKeys(objective?: string): string[] {
  const o = (objective ?? "").toLowerCase();
  return Object.entries(OBJECTIVE_ALIASES).filter(([, words]) => words.some((w) => o.includes(w))).map(([k]) => k);
}
const strength = (s: Signals, k: string, min = 2) => ((s[k] ?? 0) >= min ? s[k] : 0);
/** What each product signal means in the research's own retrieval tags. A tag match is a small, explicit boost, never a gate. */
const SIGNAL_TAGS: Record<string, string[]> = {
  variants: ["choice", "variants", "comparison", "personalisation"], choice_options: ["choice", "personalisation", "self-expression", "variants"], user_comparison: ["comparison", "axis"],
  observable_result: ["test", "prediction", "demonstration", "opening"], steps: ["workflow", "instruction", "task", "utility"], instruction: ["instruction", "timing", "utility"],
  placement: ["routine", "task", "relevance"], derivable: ["baseline", "mechanism", "result-first"], condition: ["qualifier", "fit", "trade-off"],
  constraint: ["trade-off", "fit", "objection"], quantity: ["objection", "trade-off"], measured: ["legibility", "proof", "framing"], visual: ["legibility", "framing", "matched-shot"],
  supplied_before_after: ["baseline", "result-first"], user_alt_use: ["occasions", "recognition"], surprising: ["curiosity"],
};

/** Does the product's own information satisfy at least one of the binding's rules? Returns the strongest matched signals, or null. */
function qualifies(b: Resolved["binding"], ctx: Ctx): { matched: [string, number][] } | null {
  const rules = b.rules.length ? b.rules : [{ kinds: undefined, anyOf: b.anyOf, allOf: b.allOf, minStrength: 2 }];
  let best: [string, number][] | null = null;
  for (const r of rules) {
    if (r.kinds && !r.kinds.includes(ctx.kind)) continue;
    if (r.allOf.some((k) => !strength(ctx.signals, k, r.minStrength))) continue;
    if (r.anyOf.length && !r.anyOf.some((k) => strength(ctx.signals, k, r.minStrength))) continue;
    const matched = [...r.allOf, ...r.anyOf].map((k) => [k, strength(ctx.signals, k, r.minStrength)] as [string, number]).filter(([, n]) => n);
    if (!best || matched.length > best.length) best = matched;
  }
  return best ? { matched: best } : null;
}

/** Rank every eligible technique for this product, best first. Eligibility is strict; ranking is a transparent sum. */
export function rankTechniques(ctx: Ctx, opts: ResearchOptions = {}, reg: Registry = registry()): Offer[] {
  const allowed = new Set(allowedStatuses(opts));
  const objs = objectiveKeys(ctx.objective);
  const out: Offer[] = [];
  for (const r of reg.entries) {
    if (!allowed.has(r.status)) continue;
    if (opts.batches && !opts.batches.includes(r.batchId)) continue;
    const b = r.binding; const reasons: string[] = [];
    if (!b.kinds.includes(ctx.kind)) continue;
    if (opts.stage && !b.stages.includes(opts.stage)) continue;
    if (b.needsAudienceText && (ctx.audience ?? "").trim().split(/\s+/).filter(Boolean).length < 3) continue;
    if (b.blockedBy.some((k) => strength(ctx.signals, k))) continue;
    if (b.blockedWhen.some((x) => ctx.risk?.includes(x))) continue;
    if (b.needs.includes("offer") && !ctx.hasOffer) continue;
    if (b.needs.includes("destination") && !ctx.hasDestination) continue;
    const q = qualifies(b, ctx);
    if (!q && (b.rules.length || b.anyOf.length || b.allOf.length)) continue;
    let score = 0;
    for (const [k, n] of q?.matched ?? []) { score += n * 0.5; reasons.push(`${k} ${n}`); }
    // A record the customer wrote themselves is the strongest evidence a history technique can have; the page can never supply one.
    if ((q?.matched ?? []).some(([k]) => k === "delay_record" || k === "recurring_use")) { score += 1.5; reasons.push("customer-supplied record"); }
    const tagHits = new Set(Object.keys(ctx.signals).filter((k) => strength(ctx.signals, k)).flatMap((k) => SIGNAL_TAGS[k] ?? []).filter((t) => r.entry.retrievalTags.includes(t)));
    if (tagHits.size) { score += Math.min(2, tagHits.size * 0.4); reasons.push(`tags ${[...tagHits].slice(0, 3).join("/")}`); }
    const suit = r.entry.suitableCampaignObjectives.map((x) => x.toLowerCase());
    if (objs.length) {
      if (objs.some((o) => suit.includes(o))) { score += 2; reasons.push("objective fits"); }
      else if (objs.some((o) => (ADJACENT[o] ?? []).some((a) => suit.includes(a)))) { score += 0.75; reasons.push("objective is adjacent"); }
      else { score -= 1; reasons.push("objective not listed"); }
    }
    if (r.entry.confidenceLevel === "moderate") { score += 0.5; reasons.push("recurring behaviour"); }
    if (r.evidence.unresolved) { score -= 0.25; reasons.push("a cited file match is unresolved"); }
    if (opts.recent?.includes(r.entry.id)) { score -= 1.5; reasons.push("used recently"); }
    if (b.overlapsFramework && ctx.frameworks?.includes(b.overlapsFramework)) { score -= 1; reasons.push(`overlaps the ${b.overlapsFramework} angle already offered`); }
    else if (!b.overlapsFramework) { score += 0.5; reasons.push("adds a shape no angle covers"); }
    if (b.ctaPolicy === "continue_demo" && !ctx.hasDestination) reasons.push("no destination supplied");
    if (!(q?.matched.length)) score -= 0.5; // a card that needs no signal is a fallback and must not outrank one the facts opened
    out.push({ r, score, reasons });
  }
  return out.sort((a, c) => c.score - a.score || a.r.entry.id.localeCompare(c.r.entry.id));
}

/**
 * Offer up to `max` techniques from different story shapes and different categories, so the offer itself is diverse, plus at most
 * one closing technique that takes no slot. Below the minimum score a slot stays empty: a weak match is not offered to fill the list.
 */
export function selectTechniques(ctx: Ctx, opts: ResearchOptions = {}, reg: Registry = registry()): Offer[] {
  const max = opts.max ?? 3; const floor = opts.minScore ?? DEFAULT_MIN_SCORE;
  const ranked = rankTechniques(ctx, opts, reg);
  // The closing technique is guidance for the final step, not a concept, so it is not held to the technique score floor.
  const all = ranked.filter((o) => o.r.binding.role === "closing" || o.score >= floor);
  const techniques = all.filter((o) => o.r.binding.role === "technique");
  const picked: Offer[] = [];
  for (const o of techniques) {
    if (picked.length >= max) break;
    if (picked.some((p) => p.r.binding.structureFamily === o.r.binding.structureFamily || p.r.entry.libraryCategory === o.r.entry.libraryCategory)) continue;
    picked.push(o);
  }
  if (picked.length < max) for (const o of techniques) { if (picked.length >= max) break; if (!picked.includes(o) && !picked.some((p) => p.r.binding.structureFamily === o.r.binding.structureFamily)) picked.push(o); }
  const closing = all.find((o) => o.r.binding.role === "closing");
  // Craft aids (writing, filming and closing craft) take no concept slot; the writer sees up to two, from different shapes.
  const craft: Offer[] = [];
  for (const o of all.filter((x) => x.r.binding.role === "craft")) { if (craft.length >= (opts.maxCraft ?? 2)) break; if (!craft.some((c) => c.r.binding.structureFamily === o.r.binding.structureFamily)) craft.push(o); }
  return [...picked, ...(closing ? [closing] : []), ...craft];
}
export const isClosing = (o: Offer) => o.r.binding.role === "closing";
export const isCraft = (o: Offer) => o.r.binding.role === "craft";
export const isConceptTechnique = (o: Offer) => o.r.binding.role === "technique";

const STOP_SURFACE = new Set(["with", "that", "this", "your", "from", "have", "what", "which", "about", "there", "before", "after", "first", "again", "every", "other", "their", "these", "those", "could", "would", "should", "while", "where", "when", "then", "than", "into", "over", "same", "back", "here", "just", "like", "make", "keep", "show", "look", "take", "pick", "open", "check", "step"]);
/** The words and objects of a card's own examples. A script for another product must not reuse them. */
export function surfaceWords(r: Resolved, vocab: ReadonlySet<string> = new Set()): string[] {
  const e = r.entry;
  const text = [e.originalExample, e.badExample, e.improvedExample, ...e.crossIndustryExamples.map((x) => x.example)].join(" ");
  return [...contentStems(text)].filter((w) => w.length >= 4 && !STOP_SURFACE.has(w) && !vocab.has(w)).sort();
}

const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
/** The block the strategy step reads. Compact: about 110 tokens a technique. */
export function techniqueBlock(offers: readonly Offer[], vocab: ReadonlySet<string> = new Set()): string {
  if (!offers.length) return "";
  return offers.map(({ r }) => {
    const e = r.entry;
    const avoid = pickAvoid(r, vocab);
    const g = r.binding.guardrails.length ? `\n  BriefCraft rules: ${r.binding.guardrails.join(" ")}` : "";
    return `${e.id} ${e.techniqueName} (${e.libraryCategory}; ${e.confidenceLevel} confidence; ${r.status === "approved" ? "approved" : "awaiting human review"}${r.binding.role === "closing" ? "; guidance for the final step, not a concept" : ""}): ${e.shortDescription}\n  Steps: ${e.stepByStepApplication.join(" → ")}.\n  Example shape only: "${e.improvedExample}" Do not borrow: ${avoid.join(", ")}.\n  Never: ${cut(e.ethicalRestrictions, 140)} Avoid: ${cut(e.commonMistakes, 100)}${g}`;
  }).join("\n");
}
const pickAvoid = (r: Resolved, vocab: ReadonlySet<string>) => {
  const imp = contentStems(r.entry.improvedExample + " " + r.entry.originalExample);
  return surfaceWords(r, vocab).filter((w) => imp.has(w)).slice(0, 8);
};

/** The reminder the writer sees for the chosen technique. */
export function writerCard(r: Resolved, applies: string): string {
  const e = r.entry;
  const g = r.binding.guardrails.length ? `\n  BriefCraft rules: ${r.binding.guardrails.join(" ")}` : "";
  return `${e.techniqueName}: ${applies}\n  Steps: ${e.stepByStepApplication.join(" → ")}.\n  Never: ${e.ethicalRestrictions}\n  Common mistakes: ${e.commonMistakes}\n  Filming: ${cut(e.filmingRecommendations, 160)}${g}`;
}

/** How the closing step should work for a technique whose binding says the action should continue the demonstration. */
export function ctaGuidance(r: Resolved, destination: string): string {
  if (r.binding.ctaPolicy !== "continue_demo") return "";
  return `The last beat should let the viewer repeat or continue what the video showed. ${/^none supplied/.test(destination) ? "No destination was supplied, so the action must be one the viewer can do without a link: do the same thing with their own object or screen." : `Only this destination may be named: ${destination}.`}`;
}

/**
 * A script for one product must not carry the cards' own example objects. Flags a script that reuses three or more
 * distinctive words from an offered card's examples that the product's own facts do not contain.
 */
export function borrowedFlags(rows: readonly { id: string; says: string; on_screen_text?: string }[], offeredIds: readonly string[], vocab: ReadonlySet<string>, reg: Registry = registry()): Flag[] {
  const out: Flag[] = [];
  for (const id of offeredIds) {
    const r = reg.byId.get(id); if (!r) continue;
    const surface = new Set(surfaceWords(r, vocab));
    for (const row of rows) {
      const hit = [...contentStems(`${row.says} ${row.on_screen_text ?? ""}`)].filter((w) => surface.has(w));
      if (hit.length >= 3) out.push(flag("borrowed_example", "review", row.id, hit.slice(0, 4).join(", ")));
    }
  }
  return out;
}

export const RESEARCH_ENV = "BRIEFCRAFT_RESEARCH";
/**
 * Research is opt-in. BRIEFCRAFT_RESEARCH=on offers APPROVED entries only (production). BRIEFCRAFT_RESEARCH=experimental
 * also offers entries still awaiting human review, and the brief is marked experimental. Anything else: off.
 */
export function researchFromEnv(): ResearchOptions | undefined {
  const v = (process.env[RESEARCH_ENV] ?? "").toLowerCase();
  return v === "experimental" ? { experimental: true } : v === "on" || v === "approved" || v === "production" ? {} : undefined;
}

/** Why an entry was NOT offered for this product, in the order the gates run. Used to record declined entries; mirrors rankTechniques. */
export function declineReason(r: Resolved, ctx: Ctx, opts: ResearchOptions = {}): string | undefined {
  const allowed = new Set(allowedStatuses(opts)); const b = r.binding;
  if (!allowed.has(r.status)) return `review status ${r.status} is not allowed in ${modeOf(opts)} mode`;
  if (opts.batches && !opts.batches.includes(r.batchId)) return "outside the batches selected";
  if (!b.kinds.includes(ctx.kind)) return `not for ${ctx.kind} products`;
  if (opts.stage && !b.stages.includes(opts.stage)) return `not bound to the ${opts.stage} stage`;
  if (b.needsAudienceText && (ctx.audience ?? "").trim().split(/\s+/).filter(Boolean).length < 3) return "needs an audience statement";
  if (b.blockedBy.some((k) => strength(ctx.signals, k))) return "blocked by a product signal";
  const risk = b.blockedWhen.find((x) => ctx.risk?.includes(x)); if (risk) return `blocked for ${risk} products`;
  if (b.needs.includes("offer") && !ctx.hasOffer) return "needs a customer-supplied offer";
  if (b.needs.includes("destination") && !ctx.hasDestination) return "needs a customer-supplied destination";
  if (!qualifies(b, ctx) && (b.rules.length || b.anyOf.length || b.allOf.length)) return "the product facts do not open its required signals";
  return undefined;
}
