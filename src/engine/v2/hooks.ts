/**
 * Hooks. Passing the 4 S's makes a hook ELIGIBLE. It does not make it good. Eligible hooks are then ranked on nine things a
 * person looking for the strongest opening would weigh. The scores are transparent heuristics, not a prediction of performance.
 */
import { contentStems, hasAction } from "../craft.js";
import type { Concept } from "./concept.js";
import { digits } from "./checks.js";

export type HookIn = { says: string; camera: string; on_screen_text: string; angle?: string };
export type HookCtx = { concept: Concept; vocab: Set<string>; brandStems: Set<string>; supportedText: string; others: string[] };

const GENERIC = new Set(["watch", "see", "look", "test", "try", "review", "need", "want", "good", "great", "best", "know", "think", "tell", "wait", "happen", "why", "what", "show", "use", "make", "get", "let", "check", "thing", "way", "fact", "facts"]);
const OPENERS = /^(?:is it worth|what(?:'s| is) (?:this|that|it)|facts? about|\w+ facts?$|seven facts|here(?:'s| is)|check out|introducing)/i;
const PREDICATE = /\b(?:is|are|was|were|does|do|did|can|could|will|would|should|has|have|how|what|why|which|where|when|who|let's|see|check|watch|try|measure|pour|hold|tap|add|read|compare|pick|start|open|turn|put|take|find|choose|lists?|says?|weighs?|costs?|includes?|lets?|makes?|fits?|holds?|adds?|equals?|gives?|means?|comes?)\b|'s\b|\?\s*$/i;
const nums = (s: string) => digits(s).match(/\d+(?:\.\d+)?/g) ?? [];
const jac = (a: Set<string>, b: Set<string>) => { const i = [...a].filter((x) => b.has(x)).length; return i / Math.max(1, new Set([...a, ...b]).size); };
const hit = (a: Set<string>, b: Set<string>) => [...a].filter((x) => b.has(x)).length;

/** A hook has to be something a person says: a question, a test, an attributed fact, an instruction. A title is not. */
export const readsLikeATitle = (says: string) => !PREDICATE.test(says) && !hasAction(says);

/** What a hook for each kind of concept sounds like. A hook that sounds like its concept is easier to pay off. */
const ANGLE_CUES: Record<string, RegExp> = {
  claim_check: /\b(add(?:s)? up|check|maths?|sum|really|true|match|numbers?)\b/i,
  cost_breakdown: /\b(cost|costs|price|per|each|worth|spend|pay)\b/i,
  prediction_demo: /\b(guess|bet|will|can|could|how (?:much|many|far|small|big)|see if)\b/i,
  honest_test: /\b(can|does|do|will|let's|test|really|enough)\b/i,
  curiosity_reveal: /\b(what|why|how|lists?|secret|inside|hidden|second|surpris\w*)\b/i,
  educational_discovery: /\b(what|read|label|inside|includes?|lists?|means?)\b/i,
  scenario: /\b(if you|have|got|owner|safe|for)\b/i,
  objection: /\b(enough|really|too|actually|worth)\b/i,
  everyday_inconvenience: /\b(fit|fits|small|big|heavy|room|space|carry|pack)\b/i,
  product_exploration: /\b(look|looks|see|what|how)\b/i,
};

export function scoreHook(h: HookIn, ctx: HookCtx) {
  const stems = contentStems(digits(h.says));
  const core = new Set([...stems].filter((s) => !GENERIC.has(s)));
  const concept = ctx.concept;
  const viewer = contentStems(`${concept.viewer} ${concept.tension} ${concept.objection}`);
  const feeling = contentStems(`${concept.motivation} ${concept.objection}`);
  const promise = contentStems(digits(`${concept.demo} ${concept.payoff} ${concept.hook_promise} ${concept.tension}`));
  const words = h.says.trim().split(/\s+/).filter(Boolean);
  const question = /\?\s*$/.test(h.says.trim());
  const testy = /\b(let's|see if|check (?:if|whether)|find out)\b/i.test(h.says);
  const specific = nums(h.says).length > 0 || [...core].some((s) => ctx.vocab.has(s) && !ctx.brandStems.has(s));

  const curiosity = OPENERS.test(h.says.trim()) || readsLikeATitle(h.says) ? 0.05 : Math.min(1, (question ? 0.5 : testy ? 0.55 : 0.25) + (specific ? 0.3 : 0) + (question && /\b(or|enough|really|actually|add up|more|less|how (?:many|much|small|big))\b/i.test(h.says) ? 0.15 : 0));
  const interest = Math.min(1, hit(core, viewer) / Math.max(1, Math.min(3, core.size)));
  const emotion = Math.min(1, hit(core, feeling) / Math.max(1, Math.min(2, core.size)) + (/\b(you|your|you're)\b/i.test(h.says) ? 0.3 : 0));
  const spoken = Math.max(0, Math.min(1, 0.5 + (/'/.test(h.says) ? 0.15 : 0) + (words.length >= 4 && words.length <= 7 ? 0.2 : 0) - (nums(h.says).length >= 2 ? 0.25 : 0) - (readsLikeATitle(h.says) ? 0.4 : 0) - (/^(?:see|check|try|read|measure|compare)\b/i.test(h.says.trim()) && !question ? 0.1 : 0)));
  const visual = Math.min(1, (hasAction(h.camera) ? 0.5 : 0) + (contentStems(h.camera).size >= 4 ? 0.2 : 0) + (h.on_screen_text.trim() && jac(contentStems(h.on_screen_text), stems) < 0.6 ? 0.3 : 0));
  const others = ctx.others.map((o) => contentStems(o));
  const originality = Math.max(0, 1 - (others.length ? Math.max(...others.map((o) => jac(stems, o))) : 0) - (OPENERS.test(h.says.trim()) ? 0.4 : 0));
  const product = [...stems].some((s) => ctx.brandStems.has(s)) ? 1 : [...core].some((s) => ctx.vocab.has(s)) ? 0.6 : 0.1;
  const payoff = Math.min(1, hit(new Set([...core].filter((s) => !ctx.brandStems.has(s))), promise) / Math.max(1, Math.min(2, core.size)) + (ANGLE_CUES[concept.angle]?.test(h.says) ? 0.4 : 0));
  const have = ctx.supportedText;
  const n = nums(h.says);
  const evidence = n.length ? (n.every((x) => new RegExp(`(?<![\\d.])${x.replace(".", "\\.")}(?![\\d])`).test(digits(have))) ? 1 : 0) : 0.6;
  const parts = { curiosity, interest, emotion, spoken, visual, originality, product, payoff, evidence };
  const W = { curiosity: 0.15, interest: 0.12, emotion: 0.08, spoken: 0.12, visual: 0.1, originality: 0.08, product: 0.1, payoff: 0.15, evidence: 0.1 };
  const total = (Object.keys(W) as (keyof typeof W)[]).reduce((a, k) => a + W[k] * parts[k], 0);
  return { total: Math.round(total * 1000) / 1000, parts: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, Math.round(v * 100) / 100])) as Record<string, number> };
}

/** Rank eligible hooks, strongest first. Equal scores keep the model's order. */
export function rankEligible<T extends HookIn>(hooks: T[], ctx: Omit<HookCtx, "others">) {
  const scored = hooks.map((h, i) => ({ h, i, s: scoreHook(h, { ...ctx, others: hooks.filter((x) => x !== h).map((x) => x.says) }) }));
  return scored.sort((a, b) => b.s.total - a.s.total || a.i - b.i);
}
