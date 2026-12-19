import { z } from "zod";
import { CRITERIA, EDITOR_CRITERIA, EDITOR_FACTUAL } from "./prompts.js";

const ids = [...new Set([...CRITERIA.map(([id]) => id), ...EDITOR_CRITERIA.map(([id]) => id)])] as [string, ...string[]];
export const CriticOut = z.object({
  verdicts: z.array(z.object({ criterion: z.enum(ids), verdict: z.enum(["pass", "weak", "fail"]), quote: z.string().default(""), reason: z.string().default(""), fix_hint: z.string().default(""), evidence: z.array(z.string()).default([]), missing: z.string().default("") })).min(1),
});
export type Verdict = z.infer<typeof CriticOut>["verdicts"][number];

const norm = (s: string) => s.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();

const ABSENCE = /\b(?:not|isn't|aren't|no)\b[^.]{0,30}\b(?:supported|verified|mentioned|stated|in the (?:provided )?facts|a (?:verified )?(?:product )?fact|given)\b|\bunsupported\b/i;
const FACTUAL = new Set(["benefits_supported"]);
const stemSet = (s: string) => new Set((s.toLowerCase().match(/[a-z0-9]{3,}/g) ?? []).map((w) => w.replace(/(ing|ed|es|s)$/, "")));

export type FactRef = { id: string; text: string };
export type VerifyOpts = { facts?: FactRef[]; lessonNone?: boolean; /** Creative-editor mode: a criticism must quote at least this many words. */ minQuoteWords?: number };
/** Factual objections are objective and checked against the facts; everything else is a creative suggestion. */
export const verdictType = (criterion: string): "factual" | "creative" => (EDITOR_FACTUAL.has(criterion) || criterion === "benefits_supported" ? "factual" : "creative");

/**
 * A verdict that is not a pass must quote words that really appear in the script or hooks. A factual objection must also
 * point at evidence or name the missing fact, and may not say something is unsupported when the facts say it.
 * Anything else is discarded, with the reason kept for the record.
 */
export function verifyVerdicts(verdicts: Verdict[], texts: { target: string; text: string }[], opts: VerifyOpts = {}) {
  const hay = texts.map((t) => ({ target: t.target, text: ` ${norm(t.text)} ` }));
  const kept: (Verdict & { target?: string })[] = []; const discarded: Verdict[] = []; const why: string[] = [];
  const drop = (v: Verdict, r: string) => { discarded.push(v); why.push(`${v.criterion}: ${r}`); };
  for (const v of verdicts) {
    if (v.verdict === "pass") { kept.push(v); continue; }
    if (v.criterion === "lesson_applied" && opts.lessonNone) { drop(v, "no lesson in use"); continue; }
    const q = norm(v.quote);
    const hit = q.length >= 4 ? hay.find((h) => h.text.includes(` ${q} `) || h.text.includes(q)) : undefined;
    if (opts.minQuoteWords && q.split(" ").filter(Boolean).length < opts.minQuoteWords) { drop(v, "criticism does not quote specific dialogue or a filming instruction"); continue; }
    if (!hit) { drop(v, "quote is not in the script"); continue; }
    if (opts.facts && (FACTUAL.has(v.criterion) || ABSENCE.test(`${v.reason} ${v.fix_hint}`))) {
      const ids = new Set(opts.facts.map((f) => f.id));
      const cited = v.evidence.filter((e) => ids.has(e));
      if (!cited.length && !v.missing.trim()) { drop(v, "factual objection with no evidence cited and no missing fact named"); continue; }
      const qs = stemSet(v.quote);
      const covered = qs.size >= 3 && opts.facts.some((f) => { const fs = stemSet(f.text); return [...qs].filter((x) => fs.has(x)).length / qs.size >= 0.75; });
      if (covered && ABSENCE.test(`${v.reason} ${v.fix_hint}`)) { drop(v, "contradicted by the facts"); continue; }
    }
    kept.push({ ...v, target: hit.target });
  }
  return { kept, discarded, why };
}

export const band = (kept: Verdict[]) => {
  const fail = kept.filter((v) => v.verdict === "fail").length, weak = kept.filter((v) => v.verdict === "weak").length;
  return { fail, weak, pass: kept.filter((v) => v.verdict === "pass").length, band: fail >= 3 ? "needs_work" : fail || weak ? "usable_with_edits" : "strong" };
};

/** Plain-language labels for editor findings. The editor's own wording never reaches a customer; this does. */
export const PLAIN: Record<string, string> = {
  natural_delivery: "the delivery may not sound like a person talking",
  emotional_relevance: "there may be no human reason for the viewer to care",
  viewer_motivation: "the script may not speak to the viewer motivation the concept names",
  story_progression: "a beat may not add anything new or lead to the next",
  hook_payoff: "what the hook promises may not be shown before the end",
  authenticity: "this may sound more like an advertisement than a creator finding something out",
  product_integration: "the product may arrive as an announcement rather than as part of the action",
  demonstration_quality: "the filming instructions may not show the demonstration step by step",
  feature_list: "a beat may be a run of specifications with no reason attached",
  originality: "the idea or its execution may be the first thing anyone would write",
  cta_relevance: "the closing step may not follow from what was shown",
  commercial_usefulness: "a brand may not be able to use this as it stands",
  hook_curiosity: "the hook may not create real curiosity",
  promise_delivered: "the hook's promise may not be answered in the spoken words",
  beat_logic: "a beat may not follow from the one before",
  sounds_spoken: "a line may not sound like something a person would say",
  product_natural: "the product may not appear naturally",
  filmable: "the demonstration may be hard to film as written",
  earns_place: "a sentence may not earn its place",
  benefits_supported: "a benefit may not be covered by the product information",
  cta_reason: "the closing line may not follow from what was shown",
  lesson_applied: "the lesson the concept names may not show in the script",
};
