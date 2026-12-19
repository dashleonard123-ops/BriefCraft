/**
 * What a sentence MEANS, not which exact words it uses. A creator may say "never more than 35ml", "never needs more than 35ml",
 * "35ml tops it out", "at most 35ml" or "up to 35ml": all say the amount is a ceiling. These recognisers replace exact-phrase
 * tests, so equivalent honest wording is not blocked, while the restrictions (no household units, no promised results,
 * no invented history) are untouched.
 */
const NUM = String.raw`(?:\d+(?:\.\d+)?|\w+)`;

/** The amount is a ceiling. */
const MAXIMUM: RegExp[] = [
  /\b(?:never|no|not)\b(?:\s+\w+){0,3}?\s+(?:more|greater|over|above|higher)\s+than\b/i,
  /\b(?:never|doesn'?t|does not|won'?t|will not|don'?t|do not)\s+(?:\w+\s+){0,2}?(?:exceed|go (?:over|above|past))\b/i,
  /\bat most\b/i, /\bup to\b/i, /\bmax(?:imum)?\b/i, /\bthe most\b/i, /\btops? out\b/i, /\bcapped at\b/i, /\blimit(?:ed)? (?:of|to)\b/i,
  /\bnot (?:more|over)\b/i, /\bno more\b/i, /\bat the (?:very )?most\b/i, /\bonly (?:needs?|takes?|requires?|uses?)\b/i,
  new RegExp(String.raw`\bless than or equal to\b|\b≤\b`, "i"),
];
export const expressesMaximum = (t: string) => MAXIMUM.some((re) => re.test(t));

/** The amount is "per use": a recommended amount for each use. */
const PER_USE: RegExp[] = [/\bper\s+(?:serv\w+|use|wash|load|dose|day|cup|portion|application)\b/i, /\b(?:each|every|one|a|1)\s+(?:serv\w+|use|wash|load|dose|cup|portion)\b/i, /\bfor (?:each|every|one|a) (?:serv\w+|use|wash|load|dose|cup)\b/i, /\brecommended\b/i, /\bif every\b/i, /\ba (?:serv\w+|wash|load)\b/i];
export const expressesPerUse = (t: string) => PER_USE.some((re) => re.test(t));

/** The price is today's listed price. */
const LISTED_PRICE: RegExp[] = [/\blist(?:ed|ing)\b/i, /\bprice\b/i, /\bright now\b|\btoday\b|\bat the moment\b|\bcurrently\b/i, /\bif (?:all|every|you)\b/i, /\bat (?:that|the) price\b/i, /\bon the (?:page|site|listing)\b/i];
export const expressesListedPrice = (t: string) => LISTED_PRICE.some((re) => re.test(t));

/** The sentence credits a source ("the listing says", "according to the page", "per the product page", "the label states"). */
export const credits = (s: string) => /\b(?:listing|label|page|site|website|brand|maker|packaging|box|bottle|description|product page)\b[^.!?]{0,50}\b(?:says?|states?|lists?|claims?|reads?|mentions?)\b|\b(?:the|this) (?:listing|page|site|label)\s+(?:gives|shows)\b|\b(?:says?|states?|lists?|claims?|reads?)\s+(?:on|in|at)\s+the\s+(?:listing|label|page|site|box|bottle)\b|\baccording to\b|\bper the\b|\bit says\b|\bthey say\b/i.test(s);

/** The figure is hedged in the source's own way (approximately, about, around, roughly, up to, nearly). */
export const hedged = (s: string) => /\b(?:approximately|approx\.?|about|around|roughly|nearly|almost|close to|up to|something like|~)\b|~\s?\d/i.test(s);

/** The sentence performs arithmetic: it divides, multiplies or sums figures rather than quoting one. */
export const performsArithmetic = (s: string) => /\b(?:divid\w*|multipl\w*|times|equals?|adds? up|add up|works? out|worked out|the sum|maths?|math|calculat\w*|÷|=)\b|[÷=×]/i.test(s);

/** A promise to the viewer that they will get a figure. Always blocked. */
export const promisesToViewer = (s: string) => /\byou(?:'ll| will| are going to| can expect to)\s+(?:get|see|have|save|use)\b|\bguarantee[sd]?\b|\bwill (?:give|last|clean|wash|work)\b/i.test(s);

/** Words an honest creator uses to treat something as a test rather than a result. */
export const honestTest = (s: string) => /\b(?:let'?s see|let me see|see if|see whether|find out|check (?:if|whether)|i wonder|we'?ll see|test(?:ing)?|try(?:ing)?)\b/i.test(s);

// ---- a stated maximum is not a claim ------------------------------------------------------------------------------------
/** Absolute claims that stay blocked: "works for every load", "every load comes out clean". */
const BLOCKED_ABSOLUTE = /\b(?:works?|good|fine|enough|right|suits?)\s+(?:for|on|in)\s+every\s+(?:load|wash|use)\b|\bevery\s+(?:load|wash)\s+(?:comes?|is|gets|will|does)\b|\bcleans?\s+every\b/i;
/** "...if every load uses the maximum": the listing's own maximum, restated as the condition of a calculation. */
const QUALIFIED_MAX = /\b(?:if|when|assuming|provided|unless|only if|as long as)\b[^.?!]{0,40}\bevery\s+(?:load|wash|use)\b[^.?!]{0,40}\b(?:uses?|takes?|needs?|is)\b[^.?!]{0,30}\b(?:the\s+)?(?:full\s+|whole\s+)?(?:max(?:imum)?|most|upper limit|\d+\s?ml|[a-z-]+\s?(?:ml|millilit\w+))\b/i;
export const isQualifiedMaximum = (sentence: string) => QUALIFIED_MAX.test(sentence) && !BLOCKED_ABSOLUTE.test(sentence);
/** Remove the sentences that only restate the maximum as a condition, before the result-claim check reads the text. */
export function stripQualifiedMaximum(text: string): string {
  return (text.match(/[^.!?]+[.!?]*/g) ?? [text]).filter((s) => !isQualifiedMaximum(s)).join("").trim();
}

/**
 * A calculated figure is "used" only by its own arithmetic: all its operands, or its result beside at least one operand.
 * A different sum with a division sign (a price over a count) is not the size-and-dose calculation.
 */
export function usesDerived(d: { statement: string }, text: string): boolean {
  const nums = (d.statement.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
  if (nums.length < 2) return true;
  const result = nums[nums.length - 1], operands = nums.slice(0, -1);
  const have = new Set((text.match(/\d+(?:\.\d+)?/g) ?? []).map(Number));
  return operands.every((o) => have.has(o)) || (have.has(result) && operands.some((o) => have.has(o)));
}
