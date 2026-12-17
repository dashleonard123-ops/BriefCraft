import { wordsIn } from "./timing.js";

/** Invented personal history, by tense and person rather than a word list. Present-tense narration and intent are allowed. */
const PAST_EXPERIENCE: RegExp[] = [
  /\bI(?:'ve| have) (?:been|always|never|used|had|tried|owned|worn|carried|loved|switched|bought|tested|washed)\b/i,
  /\bI used to\b/i,
  /\bevery (?:single )?(?:night|morning|evening|weekend|day|week)\b/i,
  /\b(?:I|he|she|they|we) (?:usually|normally|typically|often|always|constantly|tends? to|keeps?)\b|\b(?:it|my \w+) (?:usually|normally|typically|often)\b/i,
  /\bI (?:always|never|usually|normally|often|constantly|keep|kept)\b/i,
  /\b(?:ever )?since I (?:started|got|switched|bought|tried|began)\b/i,
  /\bmy (?:old|last|previous|usual|regular) \w+/i,
  /\b(?:last|every single|every other) (?:week|month|year|night|morning|summer|winter|weekend|day)\b/i,
  /\b(?:a|one|two|three|\d+) (?:days?|weeks?|months?|years?) (?:ago|later|in)\b/i,
  /\bafter (?:a|\d+|two|three|four|five|six|ten) (?:days?|weeks?|months?|years?)\b/i,
  /\b(?:changed|saved|ruined|fixed) my (?:life|routine|mornings?|laundry|week|skin|hair)\b/i,
  /\bI (?:love|loved|swear by|can'?t live without|adore)\b/i,
  /\bI (?:was|were|had|got|went|bought|ordered|switched|struggled|wasted|forgot|lost|missed|noticed|found|realised|realized|opened|stared|scrolled|spent|poured|loaded|dropped|packed|used|started|kept|needed)\b(?! to (?:see|check|find out|test|try|know|show|measure|compare|work out|figure out))(?!n't)/i,
];
/** Intent and hypothesis are not history, whatever the verb: "I wanted to see", "if I had", "I'm going to". */
const SAFE_CONTEXT = /\b(?:if|when|once|before|after) I (?:was|were|had|got|went|used|poured|loaded)\b|\bI (?:wanted|needed|had) to (?:see|check|find out|test|try|know|show|measure|compare)\b/i;

export function inventedExperience(line: string): string[] {
  const out: string[] = [];
  for (const sentence of splitSentences(line)) {
    if (SAFE_CONTEXT.test(sentence)) continue;
    for (const re of PAST_EXPERIENCE) { const m = sentence.match(re); if (m) { out.push(m[0]); break; } }
  }
  return out;
}

const CONTRACTION = /\b\w+(?:n't|'s|'re|'ll|'ve|'d|'m)\b/gi;
const DOC_PHRASE = /\b(?:the listing says|according to|as stated|the product page says|the label says)\b/gi;
const SPEC = /\b\d+(?:\.\d+)?\s?(?:ml|l|g|kg|mg|oz|cm|mm|washes|loads|%|hours?|days?)\b|\b(?:vegan|organic|all natural|ultra concentrated|phosphorus|essential oils?)\b/gi;
/** Split into sentences without breaking decimals ("1.4 kilograms") or "e.g." style full stops inside numbers. */
export const splitSentences = (s: string) => (s.replace(/(\d)\.(\d)/g, "$1\u0001$2").match(/[^.!?]+[.!?]?/g) ?? []).map((x) => x.replace(/\u0001/g, ".").trim()).filter(Boolean);
const sentences = splitSentences;

export type SpeechMetrics = {
  perBeat: { id: string; words: number; seconds: number; wps: number }[];
  longestSentence: number; sentenceSpread: number; contractionRate: number;
  specMentions: number; documentPhrases: number; questions: number;
};

/** Measurements for a person or the critic to read. They never block a brief on their own. */
export function speechMetrics(beats: { id: string; says: string; start: number; end: number }[]): SpeechMetrics {
  const spoken = beats.filter((b) => b.says.trim());
  const all = spoken.flatMap((b) => sentences(b.says));
  const lens = all.map(wordsIn);
  const text = spoken.map((b) => b.says).join(" ");
  return {
    perBeat: beats.map((b) => { const w = wordsIn(b.says); const s = b.end - b.start; return { id: b.id, words: w, seconds: s, wps: Math.round((w / Math.max(s, 0.1)) * 100) / 100 }; }),
    longestSentence: lens.length ? Math.max(...lens) : 0,
    sentenceSpread: lens.length ? Math.max(...lens) - Math.min(...lens) : 0,
    contractionRate: lens.length ? Math.round(((text.match(CONTRACTION) ?? []).length / Math.max(1, wordsIn(text))) * 1000) / 1000 : 0,
    specMentions: (text.match(SPEC) ?? []).length,
    documentPhrases: (text.match(DOC_PHRASE) ?? []).length,
    questions: (text.match(/\?/g) ?? []).length,
  };
}
