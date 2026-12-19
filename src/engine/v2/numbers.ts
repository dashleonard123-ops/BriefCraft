/**
 * Spoken numbers, read the way people say them. Checks compare what a script says with what the product information states,
 * so a mis-read number is either a false alarm or a missed error. Three cases the earlier reader got wrong:
 *  - "ten fifty" is 1050 (two groups said one after the other), not 10 and 50;
 *  - "one thousand fifty" is 1050;
 *  - "thirty-three cents" is 0.33 dollars, so it matches a price calculated as 0.33 AUD.
 * A pair reading is never trusted blindly: it is used when the facts contain that number, or when the facts contain neither part
 * on its own; "fifteen fifty" is therefore read as 1550 and flagged against a 1050ml bottle, as a person listening would object.
 */
const U = "zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen";
const T = "twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety";
const UNITS_W: Record<string, number> = Object.fromEntries(U.split("|").map((w, i) => [w, i]));
const TENS_W: Record<string, number> = Object.fromEntries(T.split("|").map((w, i) => [w, (i + 2) * 10]));
const UNIT1_9 = "one|two|three|four|five|six|seven|eight|nine";
const GROUP = `(?:(?:${U}|${T})(?:[- ](?:${UNIT1_9}))?(?: hundred(?:(?: and)? (?:${U}|${T})(?:[- ](?:${UNIT1_9}))?)?)?|hundred)`;
const NUM_WORD = new RegExp(`\\b${GROUP}\\b`, "gi");
const small = (w: string): number => { const [a, b] = w.split(/[- ]/); return (TENS_W[a] ?? UNITS_W[a] ?? 0) + (b ? UNITS_W[b] ?? 0 : 0); };
const group = (m: string): number => {
  const lower = m.toLowerCase();
  const h = lower.match(/^(.+?) hundred(?: (?:and )?(.+))?$/);
  if (h) return small(h[1]) * 100 + (h[2] ? small(h[2]) : 0);
  if (lower === "hundred") return 100;
  return small(lower);
};

/** Numbers that appear in a block of supported text, as strings ("10.00" is also "10"). */
export function knownNumbers(text: string): Set<string> {
  const out = new Set<string>();
  for (const m of text.replace(/(\d),(\d{3})\b/g, "$1$2").matchAll(/\d+(?:\.\d+)?/g)) { out.add(m[0]); if (m[0].includes(".")) out.add(String(Number(m[0]))); }
  return out;
}

const TEEN_TEN = "ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen";
const PAIR = new RegExp(`\\b((?:${TEEN_TEN})|(?:${T})(?:[- ](?:${UNIT1_9}))?)[ -]((?:${T})(?:[- ](?:${UNIT1_9}))?|(?:${TEEN_TEN}))\\b`, "gi");

export function digits(s: string, known?: ReadonlySet<string>): string {
  let t = s;
  // 1. "one thousand fifty", "two thousand and five hundred"
  t = t.replace(new RegExp(`\\b(a|${U})\\s+thousand\\b(?:(?:\\s+and)?\\s+(${GROUP}))?`, "gi"), (_m, k: string, rest?: string) => String((k.toLowerCase() === "a" ? 1 : UNITS_W[k.toLowerCase()]) * 1000 + (rest ? group(rest) : 0)));
  // 2. "ten fifty" as 1050 when the facts back it (or back neither part alone); only when the caller supplies the known numbers
  if (known) t = t.replace(PAIR, (m, a: string, b: string) => {
    const x = group(a), y = group(b), pair = x * 100 + y;
    return known.has(String(pair)) ? String(pair) : known.has(String(x)) && known.has(String(y)) ? m : String(pair);
  });
  // 3. cents are hundredths of a dollar
  t = t.replace(new RegExp(`\\b(${GROUP}|\\d+)\\s+cents?\\b`, "gi"), (m, n: string) => { const v = /^\d+$/.test(n) ? Number(n) : group(n); return v < 100 ? `0.${String(v).padStart(2, "0")} dollars` : m; });
  return t.replace(NUM_WORD, (m) => String(group(m))).replace(/(\d+) point (\d)\b/gi, "$1.$2");
}
