import { z } from "zod";
import { contentStems } from "../craft.js";
import { flag, registerCreativeFlags, type Flag } from "../v2/flags.js";
import { registry } from "../research/registry.js";

/**
 * Hook-to-payoff intelligence (Research Batch 002 hook-payoff principles BC-HR-001..008, scenarios BC-HX-001..005).
 *
 * Deterministic checks say whether a payoff EXISTS and is placed, supported by a shot, and worded to match the promise. They cannot
 * say whether it is satisfying: that is a judgement, reported separately as `heuristic`. A hook is never evidence of its own fulfilment,
 * and repeated keywords alone are not proof.
 */
const s = z.string().default("");
export const PromiseRecord = z.object({
  opening_promise: s, viewer_question: s, why_continue: s, answer_evidence: s, intended_payoff: s,
  /** The beat id where the payoff is delivered. */
  payoff_beat: s,
  /** What the film does if the demonstration fails or is inconclusive. */
  if_it_fails: s,
  /** The concept cannot know the result before filming. */
  result_unknown: z.boolean().default(false),
});
export type PromiseRecord = z.infer<typeof PromiseRecord>;

export type PayoffFinding = { code: string; rule: string; certainty: "deterministic" | "heuristic"; target: string; quote: string };
export type PayoffRow = { id: string; says: string; purpose?: string; on_screen_text?: string };
export type PayoffShot = { covers: string[]; action: string };
const words = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;
const stems = (t: string) => contentStems(t);
const NUMBER = /\b(?:\d+(?:\.\d+)?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|both|all|every)\b/gi;
const POSITIVE = /\b(works|worked|fits|fit|stays|stayed|survives|survived|holds|held|keeps|kept|clears|cleared|passes|passed|lasts|lasted)\b/i;
const TIME = /\b(overnight|hours?|days?|minutes?|weeks?|later|after|still|by morning|elapsed|timer)\b/i;

export function promiseFindings(p: PromiseRecord | undefined, ctx: { hook: string; rows: readonly PayoffRow[]; shots: readonly PayoffShot[]; ctaId?: string }): PayoffFinding[] {
  const out: PayoffFinding[] = [];
  const push = (code: string, rule: string, certainty: PayoffFinding["certainty"], target: string, quote: string) => out.push({ code, rule, certainty, target, quote });
  if (!p) { push("payoff_promise_missing", "BC-HR-001", "deterministic", "brief", "no promise record"); return out; }
  const need: [keyof PromiseRecord, number][] = [["opening_promise", 3], ["viewer_question", 3], ["why_continue", 3], ["answer_evidence", 3], ["intended_payoff", 3], ["payoff_beat", 1]];
  const lacking = need.filter(([k, n]) => words(String(p[k] ?? "")) < n).map(([k]) => k);
  if (lacking.length) push("payoff_promise_incomplete", "BC-HR-001", "deterministic", "brief", lacking.join(", "));
  const idx = (id: string) => ctx.rows.findIndex((r) => r.id === id);
  const pi = idx(p.payoff_beat); const ci = ctx.ctaId ? idx(ctx.ctaId) : ctx.rows.length - 1;
  const payoff = pi >= 0 ? ctx.rows[pi] : undefined;
  if (!payoff) { if (p.payoff_beat) push("payoff_beat_missing", "BC-HR-003", "deterministic", "brief", p.payoff_beat); return out; }
  if (pi >= ci && ci >= 0 && ctx.rows[ci]?.id !== payoff.id) push("payoff_after_cta", "BC-HR-003", "deterministic", payoff.id, payoff.says);
  if (pi === ci && ctx.rows.length > 1) push("payoff_is_the_cta", "BC-HR-003", "deterministic", payoff.id, payoff.says);
  const covered = ctx.shots.some((sh) => sh.covers.includes(payoff.id) && words(sh.action) >= 3);
  if (!covered) push("payoff_without_shot", "BC-HR-003", "deterministic", payoff.id, "no shot with an action covers the payoff beat");
  // scope: the numbers or quantities the hook set up must appear in the payoff; the payoff must also add something the hook did not
  const hookNums = (ctx.hook.match(NUMBER) ?? []).map((x) => x.toLowerCase());
  const payText = `${payoff.says} ${payoff.on_screen_text ?? ""} ${ctx.shots.filter((x) => x.covers.includes(payoff.id)).map((x) => x.action).join(" ")}`;
  const missing = hookNums.filter((n) => !new RegExp(`\\b${n}\\b`, "i").test(payText));
  if (hookNums.length && missing.length === hookNums.length) push("payoff_scope_mismatch", "BC-HR-002", "deterministic", payoff.id, `the hook says ${[...new Set(hookNums)].join(", ")}; the payoff does not`);
  const hs = stems(ctx.hook); const ps = stems(payoff.says);
  const fresh = [...ps].filter((w) => !hs.has(w));
  if (fresh.length < 2) push("payoff_repeats_hook", "BC-HR-002", "heuristic", payoff.id, "the payoff adds no new content beyond the hook's own words");
  if (TIME.test(`${p.opening_promise} ${p.viewer_question} ${ctx.hook}`) && !TIME.test(payText)) push("payoff_continuity_unlabelled", "BC-HR-004", "heuristic", payoff.id, "the promise involves time but the payoff shows no elapsed time");
  if (p.result_unknown) {
    if (words(p.if_it_fails) < 3) push("unknown_result_no_branch", "BC-HR-005", "deterministic", "brief", "no pass, fail or inconclusive branch recorded");
    const early = ctx.rows.slice(0, Math.max(pi, 0)).find((r) => POSITIVE.test(r.says) && !/\?/.test(r.says));
    if (early) push("positive_verdict_before_observation", "BC-HR-005", "deterministic", early.id, early.says);
    if (POSITIVE.test(payoff.says) && !/\b(let[’']?s|see if|check|find out|if it|whether)\b/i.test(payoff.says) && !/\b(here|this|now|you can see)\b/i.test(payoff.says)) push("unknown_result_voiced_as_known", "BC-HR-005", "heuristic", payoff.id, payoff.says);
  }
  // every question must be answered later by a statement that shares its content
  ctx.rows.forEach((r, i) => {
    if (i >= (ci >= 0 ? ci : ctx.rows.length)) return;
    for (const q of r.says.split(/(?<=[.!?])\s+/).filter((x) => x.endsWith("?"))) {
      const qs = stems(q);
      const answered = ctx.rows.slice(i).some((later, j) => later.says.split(/(?<=[.!?])\s+/).some((t, k) => !t.endsWith("?") && !(j === 0 && t === q) && [...stems(t)].some((w) => qs.has(w))) );
      if (!answered && qs.size) push("question_never_answered", "BC-HR-007", "heuristic", r.id, q);
    }
  });
  if (ci >= 0 && ctx.rows[ci] && pi >= 0 && pi < ci) {
    const c = stems(ctx.rows[ci].says); const story = new Set(ctx.rows.slice(0, ci).flatMap((r) => [...stems(r.says)]));
    if (c.size && ![...c].some((w) => story.has(w))) push("cta_disconnected_from_story", "BC-HR-008", "heuristic", ctx.rows[ci].id, ctx.rows[ci].says);
  }
  return out;
}

export const PAYOFF_FLAG_TEXT: Record<string, (q: string) => string> = {
  payoff_promise_missing: () => `The concept records no promise (what the opening asks, why to keep watching, where it is answered).`,
  payoff_promise_incomplete: (q) => `The concept's promise record is incomplete (${q}).`,
  payoff_beat_missing: (q) => `The payoff is placed in a beat that does not exist (${q}).`,
  payoff_after_cta: (q) => `puts the payoff ("${q}") after the call to action.`,
  payoff_is_the_cta: (q) => `is both the payoff and the call to action ("${q}"). Answer the opening before asking for anything.`,
  payoff_without_shot: () => `The payoff beat is not covered by any shot with an action, so the answer would only be said, not shown.`,
  payoff_scope_mismatch: (q) => `answers a different scope from the hook (${q}).`,
  payoff_repeats_hook: () => `repeats the hook's own words rather than answering it.`,
  payoff_continuity_unlabelled: () => `The promise involves time, but nothing in the payoff shows how much time passed.`,
  unknown_result_no_branch: () => `The result is not known before filming, and no pass, fail or inconclusive line is recorded.`,
  positive_verdict_before_observation: (q) => `gives a positive verdict ("${q}") before the observation it depends on.`,
  unknown_result_voiced_as_known: (q) => `states an unobserved result as settled ("${q}").`,
  question_never_answered: (q) => `asks "${q}" and nothing later answers it.`,
  cta_disconnected_from_story: (q) => `asks for a next step ("${q}") that shares nothing with what the film showed.`,
};
/** A missing or incomplete record is a note about the model's reply, not a problem a creator can fix, so it never changes the brief's status. */
const RECORD_ONLY = new Set(["payoff_promise_missing", "payoff_promise_incomplete"]);
export const payoffFlags = (fs: readonly PayoffFinding[]): Flag[] => fs.map((f) => flag(f.code, RECORD_ONLY.has(f.code) ? "note" : "review", f.target, f.quote));

export type PayoffClass = "weak" | "unrelated" | "satisfying" | "unknown" | "failed";
/**
 * A first-pass classification of a hook and its proposed payoff, used to test the five researcher scenarios. This is HEURISTIC:
 * it separates the mechanical cases, and the subjective question (is this payoff satisfying to a viewer?) stays a human judgement.
 */
export function classifyHookPayoff(hook: string, payoff: string): PayoffClass {
  const hs = stems(hook); const ps = stems(payoff);
  const shared = [...ps].filter((w) => hs.has(w));
  if (/^\s*(let[’']?s|we[’']?ll|i[’']?ll|time to)\b[^.]*\b(check|see|find out|try|test|put|measure)\b/i.test(payoff) && !/\b(is|are|was|were|here|there)\b/i.test(payoff.replace(/^\s*let[’']?s[^.]*\./i, ""))) return "unknown";
  if (shared.length && /\b(doesn[’']?t|don[’']?t|won[’']?t|can[’']?t|catches|snags|not|never|stuck|fails?|too (?:big|long|wide|tall))\b/i.test(payoff) && /\b(but|doesn[’']?t|catches|snags|stuck|fails?)\b/i.test(payoff)) return "failed";
  if (/\b(made for|designed for|perfect for|great for|ideal for)\b/i.test(payoff) || (!shared.length && !/\d/.test(payoff) && payoff.split(/\s+/).length < 8 && /\b(people|everyone|anyone|lovers?)\b/i.test(payoff))) return "weak";
  if (!shared.length) return "unrelated";
  return /\b(here|this|these|those|page|sample|now|in the|on the|is|are)\b/i.test(payoff) ? "satisfying" : "weak";
}
export const hookPayoffRules = () => registry().hookPayoff.rules;

registerCreativeFlags(PAYOFF_FLAG_TEXT);
