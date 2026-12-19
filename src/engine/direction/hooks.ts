/**
 * Hook evaluation, second version. The 4 S's (Subject, Stakes, Simple, Super clear) decide ELIGIBILITY; they do not rank.
 *
 * What is necessary and kept hard: short enough for three seconds, spoken (not a title), no stage direction or link, no stock
 * phrase, no invented claim, history, proof, urgency or result, and every number it uses must be one the facts support.
 *
 * What was relaxed because it rejected natural creator openings (measured on 15 hand-written hooks, see docs): the hook no longer
 * has to NAME the product (the situation, the thing being checked, or the product on screen all orient the viewer), one or two very
 * short sentences are allowed, "I'm doing X" is speech and not a title, and Stakes accepts any question, challenge, contrast or
 * unexpected-detail pattern rather than a word list of problems.
 */
import { bannedIn } from "../checks.js";
import { checkInventedResults, checkInventedTestimonials, checkInventedUrgency, contentStems, hasAction, unsupportedClaims } from "../craft.js";
import type { BriefInput } from "../schema.js";
import { digits, knownNumbers } from "../v2/numbers.js";
import { inventedExperience } from "../v2/speech.js";

export type HookIn = { says: string; camera: string; on_screen_text: string; angle?: string; concept?: string };
export type HookV2Ctx = {
  vocab: ReadonlySet<string>; brandStems: ReadonlySet<string>; names: string[]; facts: string[]; input: BriefInput;
  /** Words describing the situation the concept is about: viewer_moment, tension, demo, hook_promise. */
  moment: string; motivation?: string; promise?: string; others?: string[];
};
export type HookFamily = "question" | "challenge" | "contrast" | "direct_address" | "unexpected_detail" | "creator_uncertain" | "statement";

const STAGE = /\[|\]|\(|\)|https?:\/\/|www\.|\b[a-z0-9-]+\.(?:com|net|org|co|io|au|app|shop|store)\b|\b(?:link in (?:my )?bio|use code|promo code|shop now|swipe up|click|visit)\b|\bcut to\b|\bb-roll\b|\bon-screen\b|\bclose-up\b|\bzoom\b|\bsource:|\be\d+\b|\bc\d+\b/i;
const SPOKEN_START = /^(?:i|i'm|i am|i'll|we|we're|you|you're|you've|let's|let me|here's|this is|okay|ok|so|now|first|guess|read|check|try|tell|pick|watch|find|spot|what|why|how|which|where|when|who|is|are|do|does|did|can|could|will|would|should)\b/i;
const OPENERS = /^(?:facts? about|\w+ facts?$|seven facts|check out|introducing|is it worth)/i;
const PREDICATE = /\b(?:is|are|was|were|does|do|did|can|could|will|would|should|has|have|how|what|why|which|where|when|who|let's|see|check|watch|try|measure|pour|hold|tap|add|read|compare|pick|start|open|turn|put|take|find|choose|lists?|says?|weighs?|costs?|includes?|lets?|makes?|fits?|holds?|adds?|equals?|gives?|means?|comes?|guess|tick|spot|pour|smell\w*|sniff\w*|taste\w*|buy|need|want)\b|'s\b|'m\b|'re\b|\?\s*$/i;
const CONTRAST = /\b(?:or|vs|versus|instead|without|before|still|but|worth|enough|too|really|actually|only)\b/i;
const CHALLENGE = /(?:^|[.?!]\s*)(?:guess|let's|let me|try|read|check|tick|pick|watch|find|spot|count|compare|tell me)\b|\bwith me\b|\bsee if\b|\bfind out\b/i;
const UNEXPECTED = /\b(?:strangest|weirdest|oddest|odd|surprising|unexpected|one (?:thing|detail|line)|hidden|secret|nobody|skip)\b/i;
const UNCERTAIN = /^(?:i'm|i am|i wonder|let me|let's see|not sure|i don't know)\b|\bwonder\b/i;
const GENERIC = new Set(["watch", "see", "look", "test", "try", "review", "need", "want", "good", "great", "best", "know", "think", "tell", "wait", "happen", "why", "what", "show", "use", "make", "get", "let", "check", "thing", "way", "fact", "facts", "first", "one", "two", "three", "pick", "read", "guess"]);
const wordsOf = (s: string) => s.trim().split(/\s+/).filter(Boolean);
const sentencesOf = (s: string) => s.split(/(?<=[.!?])\s+/).map((x) => x.trim()).filter(Boolean);
const nums = (s: string) => digits(s).match(/\d+(?:\.\d+)?/g) ?? [];
const jac = (a: Set<string>, b: Set<string>) => { const i = [...a].filter((x) => b.has(x)).length; return i / Math.max(1, new Set([...a, ...b]).size); };
const syllables = (w: string) => { const t = w.toLowerCase().replace(/[^a-z]/g, ""); if (!t) return 0; if (t.length <= 3) return 1; const g = t.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "").match(/[aeiouy]{1,2}/g); return Math.max(1, g?.length ?? 1); };

export function hookFamily(says: string): HookFamily {
  const t = says.trim();
  if (UNCERTAIN.test(t)) return "creator_uncertain";
  if (UNEXPECTED.test(t)) return "unexpected_detail";
  if (CHALLENGE.test(t)) return "challenge";
  if (/\?\s*$/.test(t) && CONTRAST.test(t)) return "contrast";
  if (/\?\s*$/.test(t)) return "question";
  if (CONTRAST.test(t)) return "contrast";
  if (/\byou(?:r|'re|'ve)?\b/i.test(t)) return "direct_address";
  return "statement";
}
/** A title is a noun phrase with no speaker. "I'm smelling a laundry liquid for you." is speech. */
export const readsLikeATitleV2 = (says: string) => OPENERS.test(says.trim()) || (!SPOKEN_START.test(says.trim()) && !PREDICATE.test(says) && !hasAction(says));

export type S4 = { subject: boolean; stakes: boolean; simple: boolean; superClear: boolean };
export function hookGateV2(h: HookIn, c: HookV2Ctx): { pass: boolean; reasons: string[]; s: S4; family: HookFamily } {
  const says = h.says.trim(); const reasons: string[] = [];
  const words = wordsOf(says); const stems = contentStems(digits(says)); const moment = contentStems(c.moment);
  // ---- necessary, hard ----
  if (words.length > 10) reasons.push("longer than ten words");
  if (words.length < 3) reasons.push("too short to say anything");
  if (STAGE.test(says)) reasons.push("direction or link in the words");
  if (bannedIn(says).length) reasons.push("stock phrase");
  if (readsLikeATitleV2(says)) reasons.push("reads like a title, not something a person says");
  if (unsupportedClaims(digits(says, knownNumbers(c.facts.join(" "))), c.facts).length) reasons.push("claims something no fact supports");
  if (inventedExperience(says).length || checkInventedTestimonials([{ says }], c.input).length || checkInventedUrgency([{ says }], c.input).length || checkInventedResults([{ says }], c.input).length) reasons.push("invents history, proof, urgency or a result");
  // ---- the 4 S's ----
  const onScreen = contentStems(`${h.camera} ${h.on_screen_text}`);
  const core = [...stems].filter((x) => !GENERIC.has(x));
  const product = (set: ReadonlySet<string>) => core.some((x) => set.has(x));
  const subject = product(c.vocab) || product(c.brandStems) || [...stems].some((x) => moment.has(x) && !GENERIC.has(x)) || [...onScreen].some((x) => c.brandStems.has(x));
  if (!subject) reasons.push("gives no clue what the video is about: name the product, the situation or the thing being checked");
  const family = hookFamily(says);
  const stakes = /\?\s*$/.test(says) || CHALLENGE.test(says) || CONTRAST.test(says) || UNEXPECTED.test(says) || UNCERTAIN.test(says) || /\byou(?:r|'re)?\b/i.test(says);
  if (!stakes) reasons.push("no stake: nothing is being asked, tested, compared or revealed");
  const plain = c.names.reduce((t, n) => t.replace(new RegExp(`\\b${n.replace(/[^\w]/g, "")}\\b`, "gi"), "pen"), digits(says)).replace(/\b\d+(?:\.\d+)?\s?(?:ml|millilit(?:re|er)s?|l|lit(?:re|er)s?|g|grams?|kg|kilogram\w*|mm|millimet(?:re|er)s?|cm|centimet(?:re|er)s?|m)\b/gi, " ");
  const pw = wordsOf(plain); const syl = pw.reduce((n, w) => n + syllables(w), 0);
  const grade = pw.length ? 0.39 * pw.length + 11.8 * (syl / pw.length) - 15.59 : 0;
  const hard = pw.filter((w) => w.replace(/[^a-z]/gi, "").length >= 11 && ![...contentStems(w)].some((x) => c.vocab.has(x)));
  const simple = grade <= 8 && hard.length === 0;
  if (!simple) reasons.push(`words are not plain enough${hard.length ? ` ("${hard[0]}")` : ""}`);
  const sents = sentencesOf(says);
  const dangling = /^(?:this|it|these|those|that|they|here)\b/i.test(says) && !product(c.vocab) && ![...onScreen].some((x) => c.vocab.has(x));
  const superClear = sents.length <= 2 && sents.every((s) => wordsOf(s).length <= (sents.length === 1 ? 10 : 7)) && (says.match(/[,;:—–]/g) ?? []).length <= 1 && !dangling;
  if (!superClear) reasons.push(dangling ? "starts with a pronoun that needs the picture to make sense" : "carries more than one idea");
  return { pass: reasons.length === 0, reasons, s: { subject, stakes, simple, superClear }, family };
}

/** Ranking among eligible hooks. Numerals and the brand name are no longer rewarded for being there; motivation and the situation are. */
export function scoreHookV2(h: HookIn, c: HookV2Ctx) {
  const stems = contentStems(digits(h.says)); const core = new Set([...stems].filter((x) => !GENERIC.has(x)));
  const moment = contentStems(c.moment); const motive = contentStems(c.motivation ?? ""); const promise = contentStems(digits(`${c.promise ?? ""} ${c.moment}`));
  const words = wordsOf(h.says); const family = hookFamily(h.says);
  const concrete = [...core].some((x) => c.vocab.has(x) || moment.has(x));
  const curiosity = Math.min(1, ({ question: 0.5, challenge: 0.55, unexpected_detail: 0.65, contrast: 0.55, creator_uncertain: 0.5, direct_address: 0.35, statement: 0.25 } as Record<HookFamily, number>)[family] + (concrete ? 0.3 : 0));
  const interest = Math.min(1, [...core].filter((x) => moment.has(x)).length / Math.max(1, Math.min(3, core.size)));
  const emotion = Math.min(1, [...core].filter((x) => motive.has(x)).length / Math.max(1, Math.min(2, core.size)) + (/\byou(?:r|'re)?\b/i.test(h.says) ? 0.3 : 0) + (family === "creator_uncertain" || family === "unexpected_detail" ? 0.2 : 0));
  const spoken = Math.max(0, Math.min(1, 0.5 + (/'/.test(h.says) ? 0.15 : 0) + (words.length >= 4 && words.length <= 8 ? 0.2 : 0) - (nums(h.says).length >= 2 ? 0.25 : 0) - (readsLikeATitleV2(h.says) ? 0.4 : 0)));
  const visual = Math.min(1, (hasAction(h.camera) ? 0.5 : 0) + (contentStems(h.camera).size >= 4 ? 0.2 : 0) + (h.on_screen_text.trim() && jac(contentStems(h.on_screen_text), stems) < 0.6 ? 0.3 : 0));
  const others = (c.others ?? []).map((o) => contentStems(o));
  const originality = Math.max(0, 1 - (others.length ? Math.max(...others.map((o) => jac(stems, o))) : 0) - (OPENERS.test(h.says.trim()) ? 0.4 : 0));
  const product = [...stems].some((x) => c.brandStems.has(x)) ? 0.8 : [...core].some((x) => c.vocab.has(x)) ? 0.6 : [...core].some((x) => moment.has(x)) ? 0.7 : 0.1;
  const payoff = Math.min(1, [...core].filter((x) => promise.has(x)).length / Math.max(1, Math.min(2, core.size)));
  const n = nums(h.says); const have = digits(c.facts.join(" "));
  const evidence = n.length ? (n.every((x) => new RegExp(`(?<![\\d.])${x.replace(".", "\\.")}(?![\\d])`).test(have)) ? 0.8 : 0) : 0.8;
  const parts = { curiosity, interest, emotion, spoken, visual, originality, product, payoff, evidence };
  const W = { curiosity: 0.16, interest: 0.12, emotion: 0.12, spoken: 0.12, visual: 0.1, originality: 0.1, product: 0.06, payoff: 0.14, evidence: 0.08 };
  const total = (Object.keys(W) as (keyof typeof W)[]).reduce((a, k) => a + W[k] * parts[k], 0);
  return { total: Math.round(total * 1000) / 1000, family, parts: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, Math.round(v * 100) / 100])) as Record<string, number> };
}

export function rankHooksV2<T extends HookIn>(hooks: T[], c: Omit<HookV2Ctx, "others">) {
  const scored = hooks.map((h, i) => ({ h, i, s: scoreHookV2(h, { ...c, others: hooks.filter((x) => x !== h).map((x) => x.says) }) }));
  return scored.sort((a, b) => b.s.total - a.s.total || a.i - b.i);
}
/** The lead is the best hook; the alternates come from different families where the pool allows, so the choices are really choices. */
export function pickDiverse<T extends { s: { total: number; family: HookFamily } }>(ranked: T[], n: number): T[] {
  const out: T[] = []; const used = new Set<HookFamily>();
  for (const r of ranked) { if (out.length >= n) break; if (!used.has(r.s.family)) { out.push(r); used.add(r.s.family); } }
  for (const r of ranked) { if (out.length >= n) break; if (!out.includes(r)) out.push(r); }
  return out;
}
