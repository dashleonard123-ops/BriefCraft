/**
 * Writing-voice checks (experimental). Lexical heuristics about HOW a script sounds. They find things a person should look at;
 * they never claim a script is good, and they never touch the factual checks. Active only when voice mode is on.
 */
import { flag, type Flag } from "../v2/flags.js";
import { performsArithmetic } from "../v2/semantics.js";
import { speechMetrics, splitSentences } from "../v2/speech.js";
import type { BeatRow } from "../v2/checks.js";
import { wordsIn } from "../v2/timing.js";

/** Stock advertising language a model reaches for. Not exhaustive; each is a phrase a person talking to a friend would not use. */
export const AI_AD_LANGUAGE = /\b(?:game[- ]?chang\w*|seamless(?:ly)?|elevate\w*|unlock\w*|revolution\w*|cutting[- ]edge|state[- ]of[- ]the[- ]art|next level|take (?:\w+ )?to the next level|say goodbye to|in today'?s (?:fast[- ]paced )?world|whether you'?re|designed to|crafted|premium quality|superior|perfect for|unmatched|unbeatable|must[- ]have|stream ?line\w*|versatile|effortless(?:ly)?|hassle[- ]free|peace of mind|boasts|features a)\b/i;
export const HYPE = /\b(?:amazing|incredible|unbelievable|mind[- ]?blowing|life[- ]?changing|obsessed|insane|can'?t live without|you (?:need|have to|must) (?:this|try)|you won'?t believe|love love|best ever|so good)\b/i;
export const FORCED_SLANG = /\b(?:no cap|slay\w*|bestie|fam|bussin|rizz|ngl|fr fr|lowkey|highkey|iykyk|living rent free|main character|it'?s giving|vibes?)\b/i;
const SPEC_UNITS = "ml|millilit\\w+|l|litres?|liters?|g|grams?|kg|kilo\\w*|mm|cm|metres?|m|inch(?:es)?|gsm|hours?|minutes?|days?|%|degrees|v|volts?|lumens?|watts?|washes|loads|servings";
const SPEC_FIGURE = new RegExp(`\\b\\d+(?:\\.\\d+)?\\s?(?:${SPEC_UNITS})\\b`, "i");
const SITUATED = /\b(?:i|i'm|i'll|i've|you|you'll|you're|your|we|let's|here's|so|now|then|because|which means|before you|if you)\b/i;
const NUMBER_WORDS = /\b(?:one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|thirty|forty|fifty|hundred|thousand)\b/i;

export function voiceMetrics(text: string) {
  const s = speechMetrics([{ id: "x", says: text, start: 0, end: Math.max(3, wordsIn(text) / 2.2) }]);
  const arithmetic = splitSentences(text).filter(performsArithmetic).length;
  const sentences = splitSentences(text);
  return {
    contractionRate: s.contractionRate, sentenceSpread: s.sentenceSpread, longestSentence: s.longestSentence, sentences: sentences.length,
    aiLanguage: (text.match(new RegExp(AI_AD_LANGUAGE.source, "gi")) ?? []).length, hype: (text.match(new RegExp(HYPE.source, "gi")) ?? []).length + (text.match(/!/g) ?? []).length,
    slang: (text.match(new RegExp(FORCED_SLANG.source, "gi")) ?? []).length, specMentions: (text.match(new RegExp(SPEC_FIGURE.source, "gi")) ?? []).length, documentPhrases: s.documentPhrases, arithmeticSentences: arithmetic,
    /** Listing-voice index: how much the script reads like a research summary. */
    listingIndex: s.documentPhrases + (text.match(new RegExp(SPEC_FIGURE.source, "gi")) ?? []).length + arithmetic,
  };
}

export function voiceFlags(beats: BeatRow[], opts: { allowSlang?: boolean; voiceId?: string } = {}): Flag[] {
  const out: Flag[] = [];
  const spoken = beats.filter((b) => b.says.trim());
  for (const b of spoken) {
    const ai = b.says.match(AI_AD_LANGUAGE); if (ai) out.push(flag("ai_ad_language", "review", b.id, ai[0]));
    const hype = b.says.match(HYPE) ?? (opts.voiceId === "energetic_demonstration" ? (b.says.match(/!{2,}/) ? ["!!"] : null) : b.says.includes("!") ? ["!"] : null);
    if (hype) out.push(flag("forced_enthusiasm", "review", b.id, String(hype[0])));
    if (!opts.allowSlang) { const sl = b.says.match(FORCED_SLANG); if (sl) out.push(flag("forced_slang", "review", b.id, sl[0])); }
  }
  const sentences = spoken.flatMap((b) => splitSentences(b.says));
  if (sentences.length >= 4) { const lens = sentences.map(wordsIn); if (Math.max(...lens) - Math.min(...lens) <= 2) out.push(flag("flat_rhythm", "review", "brief", `every sentence is ${Math.min(...lens)} to ${Math.max(...lens)} words`)); }
  const m = voiceMetrics(spoken.map((b) => b.says).join(" "));
  if (m.listingIndex >= 6) out.push(flag("listing_heavy", "review", "brief", `${m.documentPhrases} listing references, ${m.specMentions} specifications and ${m.arithmeticSentences} sums`));
  let n = 0;
  for (const b of spoken) {
    if (b.purpose === "hook" || n >= 2) continue;
    if ((SPEC_FIGURE.test(b.says) || (NUMBER_WORDS.test(b.says) && /\b(?:millilit|litre|gram|metre|centimet|hours|inch)/i.test(b.says))) && !SITUATED.test(b.says)) { out.push(flag("feature_without_situation", "review", b.id, b.says.slice(0, 70))); n++; }
  }
  return out;
}
