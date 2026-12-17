import { contentStems } from "../craft.js";
import { flag, type Flag } from "../v2/flags.js";
import type { Signals } from "../v2/signals.js";
import { registry, type Registry, type Resolved } from "./registry.js";
import type { ReviewStatus } from "./schema.js";

export type ResearchOptions = {
  /** Review statuses that may be offered. Default: approved and drafts awaiting review (the library is new). Pass ["approved"] for strict use. */
  statuses?: ReviewStatus[];
  /** How many techniques to offer. */
  max?: number;
  /** Technique ids used in this customer's recent briefs; offered less often. */
  recent?: string[];
};
export type Ctx = {
  signals: Signals; kind: "physical" | "software" | "service"; objective?: string; audience?: string;
  hasDestination: boolean; vocab?: ReadonlySet<string>;
};
export type Offer = { r: Resolved; score: number; reasons: string[] };

const DEFAULT_STATUSES: ReviewStatus[] = ["approved", "draft_pending_human_review"];
const OBJECTIVE_ALIASES: Record<string, string[]> = {
  awareness: ["awareness", "reach", "brand"], discovery: ["discovery", "discover", "browse", "product discovery", "website visit", "traffic"],
  consideration: ["consideration", "consider", "evaluation"], sales: ["sales", "sale", "conversion", "conversions", "purchase", "direct sales"],
  installs: ["installs", "install", "app download"], trials: ["trials", "trial", "sample"], engagement: ["engagement", "engage", "comments"],
  activation: ["activation"], "lead-generation": ["lead", "lead generation", "leads"],
};
export function objectiveKeys(objective?: string): string[] {
  const o = (objective ?? "").toLowerCase();
  return Object.entries(OBJECTIVE_ALIASES).filter(([, words]) => words.some((w) => o.includes(w))).map(([k]) => k);
}
const strength = (s: Signals, k: string) => (s[k] ?? 0) >= 2 ? s[k] : 0;
/** What each product signal means in the research's own retrieval tags. A tag match is a small, explicit boost, never a gate. */
const SIGNAL_TAGS: Record<string, string[]> = {
  variants: ["choice", "variants", "comparison", "personalisation"], user_comparison: ["comparison", "axis"], observable_result: ["test", "prediction", "demonstration", "opening"],
  steps: ["workflow", "instruction", "task", "utility"], placement: ["routine", "task", "relevance"], derivable: ["baseline", "mechanism", "result-first"],
  condition: ["qualifier", "fit", "trade-off"], constraint: ["trade-off", "fit", "objection"], quantity: ["objection", "trade-off"], measured: ["legibility", "proof", "framing"],
  visual: ["legibility", "framing", "matched-shot"], supplied_before_after: ["baseline", "result-first"], user_alt_use: ["occasions", "recognition"], surprising: ["curiosity"],
};

/** Rank every eligible technique for this product, best first. Eligibility is strict; ranking is a transparent sum. */
export function rankTechniques(ctx: Ctx, opts: ResearchOptions = {}, reg: Registry = registry()): Offer[] {
  const allowed = new Set(opts.statuses ?? DEFAULT_STATUSES);
  const objs = objectiveKeys(ctx.objective);
  const out: Offer[] = [];
  for (const r of reg.entries) {
    if (!allowed.has(r.status)) continue;
    const b = r.binding; const reasons: string[] = [];
    if (!b.kinds.includes(ctx.kind)) continue;
    if (b.needsAudienceText && !(ctx.audience ?? "").trim()) continue;
    if (b.allOf.some((k) => !strength(ctx.signals, k))) continue;
    if (b.anyOf.length && !b.anyOf.some((k) => strength(ctx.signals, k))) continue;
    if (b.blockedBy.some((k) => strength(ctx.signals, k))) continue;
    let score = 0;
    for (const k of [...b.allOf, ...b.anyOf]) { const s = strength(ctx.signals, k); if (s) { score += s * 0.5; reasons.push(`${k} ${s}`); } }
    const tagHits = new Set(Object.keys(ctx.signals).filter((k) => strength(ctx.signals, k)).flatMap((k) => SIGNAL_TAGS[k] ?? []).filter((t) => r.entry.retrievalTags.includes(t)));
    if (tagHits.size) { score += Math.min(2, tagHits.size * 0.4); reasons.push(`tags ${[...tagHits].slice(0, 3).join("/")}`); }
    const suit = r.entry.suitableCampaignObjectives.map((x) => x.toLowerCase());
    if (objs.length) { if (objs.some((o) => suit.includes(o))) { score += 2; reasons.push("objective fits"); } else { score -= 1.5; reasons.push("objective not listed"); } }
    if (r.entry.confidenceLevel === "moderate") { score += 0.5; reasons.push("recurring behaviour"); }
    if (r.evidence.unresolved) { score -= 0.25; reasons.push("a cited file match is unresolved"); }
    if (opts.recent?.includes(r.entry.id)) { score -= 1.5; reasons.push("used recently"); }
    if (b.ctaPolicy === "continue_demo" && !ctx.hasDestination) reasons.push("no destination supplied");
    // A card that needs no signal is a fallback: it should not outrank one the product's own facts opened.
    if (!b.anyOf.length && !b.allOf.length) score -= 0.5;
    out.push({ r, score, reasons });
  }
  return out.sort((a, c) => c.score - a.score || a.r.entry.id.localeCompare(c.r.entry.id));
}

/** Offer up to `max` techniques from different story shapes and different categories, so the offer itself is diverse. */
export function selectTechniques(ctx: Ctx, opts: ResearchOptions = {}, reg: Registry = registry()): Offer[] {
  const max = opts.max ?? 3; const picked: Offer[] = [];
  for (const o of rankTechniques(ctx, opts, reg)) {
    if (picked.length >= max) break;
    if (picked.some((p) => p.r.binding.structureFamily === o.r.binding.structureFamily || p.r.entry.libraryCategory === o.r.entry.libraryCategory)) continue;
    picked.push(o);
  }
  // If the shape and category rules left slots empty, fill them with the best remaining, still never repeating a shape.
  if (picked.length < max) for (const o of rankTechniques(ctx, opts, reg)) { if (picked.length >= max) break; if (!picked.includes(o) && !picked.some((p) => p.r.binding.structureFamily === o.r.binding.structureFamily)) picked.push(o); }
  return picked;
}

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
    return `${e.id} ${e.techniqueName} (${e.libraryCategory}; ${e.confidenceLevel} confidence; ${r.status === "approved" ? "approved" : "awaiting human review"}): ${e.shortDescription}\n  Steps: ${e.stepByStepApplication.join(" → ")}.\n  Example shape only: "${e.improvedExample}" Do not borrow: ${avoid.join(", ")}.\n  Never: ${cut(e.ethicalRestrictions, 140)} Avoid: ${cut(e.commonMistakes, 100)}`;
  }).join("\n");
}
const pickAvoid = (r: Resolved, vocab: ReadonlySet<string>) => {
  const imp = contentStems(r.entry.improvedExample + " " + r.entry.originalExample);
  return surfaceWords(r, vocab).filter((w) => imp.has(w)).slice(0, 8);
};

/** The reminder the writer sees for the chosen technique. */
export function writerCard(r: Resolved, applies: string): string {
  const e = r.entry;
  return `${e.techniqueName}: ${applies}\n  Steps: ${e.stepByStepApplication.join(" → ")}.\n  Never: ${e.ethicalRestrictions}\n  Common mistakes: ${e.commonMistakes}\n  Filming: ${cut(e.filmingRecommendations, 160)}`;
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
/** Research is opt-in. Environment: BRIEFCRAFT_RESEARCH=on (drafts allowed) or approved (strict). */
export function researchFromEnv(): ResearchOptions | undefined {
  const v = (process.env[RESEARCH_ENV] ?? "").toLowerCase();
  return v === "on" || v === "draft" ? {} : v === "approved" ? { statuses: ["approved"] } : undefined;
}
