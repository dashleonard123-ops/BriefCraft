import { z } from "zod";
import data from "./motivations.json" with { type: "json" };
import { MOTIVATION_FAMILIES, type MotivationFamily } from "./taxonomy.js";
import type { Signals } from "../v2/signals.js";

const Payoff = z.object({
  allOf: z.array(z.string()).default([]), anyOf: z.array(z.string()).default([]), lexicon: z.string().optional(), minStrength: z.number().int().min(2).max(4).default(2),
  kinds: z.array(z.enum(["physical", "software", "service"])).optional(), needsAudienceText: z.boolean().default(false),
});
export const Motivation = z.object({
  id: z.string().regex(/^[a-z_]+$/), name: z.string(), family: z.enum(MOTIVATION_FAMILIES), rational: z.boolean(), momentSeeds: z.array(z.string()).min(1),
  /** One way to pay the motivation off, or several alternatives (any one is enough). */
  payoff: z.union([Payoff, z.array(Payoff).min(1)]).transform((p) => (Array.isArray(p) ? p : [p])), open: z.boolean(), blockedWhen: z.array(z.string()).default([]), needsObjective: z.array(z.string()).optional(),
  /** Every motivation starts as a draft; a person reviews it. Direction mode is experimental for that reason. */
  reviewStatus: z.enum(["draft_pending_human_review", "approved", "needs_changes", "rejected"]).default("draft_pending_human_review"),
  safeForm: z.string().min(10), never: z.string().min(5), shapes: z.array(z.string()).min(1),
});
export type Motivation = z.infer<typeof Motivation>;
export const MOTIVATIONS: readonly Motivation[] = z.object({ schemaVersion: z.string(), motivations: z.array(Motivation).min(10) }).parse(data).motivations;

export type MotivationCtx = {
  signals: Signals; kind: "physical" | "software" | "service"; /** Supported fact wording, lower case. */ factText: string;
  audience?: string; objective?: string; risk?: readonly string[];
};
export type MotivationOffer = { m: Motivation; matched: string[]; open: boolean; weight: number };

const strong = (s: Signals, k: string, min = 2) => ((s[k] ?? 0) >= min ? s[k] : 0);

/**
 * Which consumer motivations the product's own facts can honestly pay off. A motivation is about the viewer, so it is never read
 * from a fact; what the facts supply is the PAYOFF. Without a payoff source a motivation is offered only if it can be an open
 * experiment (the footage decides) and the product kind and risk class allow it.
 */
export function eligibleMotivations(ctx: MotivationCtx): MotivationOffer[] {
  const out: MotivationOffer[] = [];
  const objective = (ctx.objective ?? "").toLowerCase();
  for (const m of MOTIVATIONS) {
    if (m.blockedWhen.some((r) => ctx.risk?.includes(r))) continue;
    if (m.needsObjective && !m.needsObjective.some((o) => objective.includes(o))) continue;
    let best: { matched: string[]; weight: number; open: boolean } | undefined;
    for (const p of m.payoff) {
      if (p.kinds && !p.kinds.includes(ctx.kind)) continue;
      if (p.needsAudienceText && (ctx.audience ?? "").trim().split(/\s+/).filter(Boolean).length < 3) continue;
      if (p.allOf.some((k) => !strong(ctx.signals, k, p.minStrength))) continue;
      const any = p.anyOf.filter((k) => strong(ctx.signals, k, p.minStrength));
      const lex = p.lexicon && new RegExp(`\\b(?:${p.lexicon})`, "i").test(ctx.factText) ? [`words: ${(ctx.factText.match(new RegExp(`\\b(?:${p.lexicon})\\w*`, "i")) ?? [""])[0]}`] : [];
      const hasEvidenceRule = p.anyOf.length > 0 || !!p.lexicon;
      if (hasEvidenceRule && !any.length && !lex.length) continue;
      if (!hasEvidenceRule && !p.allOf.length && !m.open) continue;
      const matched = [...p.allOf, ...any, ...lex];
      // weight: how strongly the facts back it. Signal strengths add (a dose or a price is 4, a passing mention 2); a stated word counts 3.
      const weight = [...p.allOf, ...any].reduce((a, k) => a + (ctx.signals[k] ?? 0), 0) + lex.length * 3;
      if (!best || weight > best.weight) best = { matched, weight, open: m.open && !matched.length };
    }
    if (best) out.push({ m, matched: best.matched, open: best.open, weight: best.weight });
  }
  return out;
}

/**
 * The menu the strategy step sees: up to two motivations per family, strongest evidence first, at least three families when the
 * product has them. Fewer than three means the product's facts support fewer genuinely different ideas, and the prompt says so.
 */
export function motivationMenu(ctx: MotivationCtx, max = 8): MotivationOffer[] {
  const all = eligibleMotivations(ctx).sort((a, b) => b.weight - a.weight || a.m.id.localeCompare(b.m.id));
  const perFamily = new Map<MotivationFamily, number>(); const menu: MotivationOffer[] = [];
  for (const o of all) { const n = perFamily.get(o.m.family) ?? 0; if (n >= 2 || menu.length >= max) continue; perFamily.set(o.m.family, n + 1); menu.push(o); }
  return menu;
}
export const familiesOf = (menu: readonly MotivationOffer[]) => new Set(menu.map((o) => o.m.family));

export function menuBlock(menu: readonly MotivationOffer[]): string {
  if (!menu.length) return "";
  return menu.map(({ m, matched, open }) => `- ${m.id} (${m.family}${m.rational ? "" : ", feeling or knowledge"}): ${m.name}. The viewer might ask: "${m.momentSeeds[0]}" (a hypothesis, never a claim about the viewer).\n  Paid off by: ${open ? "an open experiment, where the footage decides" : matched.join(", ")}. May say: ${m.safeForm}. Never: ${m.never}.`).join("\n");
}
