/**
 * PROTOTYPE ONLY. Not imported by the engine and not production code. Shows how five checker defects could be corrected offline,
 * and compares each with what the current engine does on the same text. Run: npx tsx docs/creative-direction/prototypes/checker-fixes.mts
 */
import { unsupportedClaims } from "../../../src/engine/craft.js";
import { interpretationIssues } from "../../../src/engine/claims.js";

// ---------- 1. Spoken-number reader: pairs ("ten fifty"), thousands ("one thousand fifty"), cents ----------
const U: Record<string, number> = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
const T: Record<string, number> = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const WORD = new RegExp(`\\b(?:${[...Object.keys(U), ...Object.keys(T), "hundred", "thousand", "and", "a"].join("|")})\\b`, "gi");

export type Reading = { raw: string; readings: number[][]; cents?: boolean };
/** Every spoken-number run, each with ALL its plausible readings (a reading is the list of numbers it would mean). */
export function readNumbers(text: string): Reading[] {
  const out: Reading[] = [];
  const toks = [...text.toLowerCase().matchAll(/[a-z]+|\d+(?:\.\d+)?/g)].map((m) => ({ w: m[0], i: m.index! }));
  let i = 0;
  while (i < toks.length) {
    const isNum = (w: string) => /^\d/.test(w) || w in U || w in T || w === "hundred" || w === "thousand";
    if (!isNum(toks[i].w)) { i++; continue; }
    let j = i; while (j + 1 < toks.length && (isNum(toks[j + 1].w) || (toks[j + 1].w === "and" && j + 2 < toks.length && isNum(toks[j + 2].w)))) j++;
    const run = toks.slice(i, j + 1).map((t) => t.w).filter((w) => w !== "and");
    // atoms: tens+unit merge ("thirty five" = 35); "n hundred", "n thousand" scale the previous atom
    const atoms: number[] = [];
    for (const w of run) {
      const last = atoms.length - 1;
      if (/^\d/.test(w)) atoms.push(Number(w));
      else if (w === "hundred") atoms[last] = (atoms[last] ?? 1) * 100;
      else if (w === "thousand") atoms[last] = (atoms[last] ?? 1) * 1000;
      else if (w in U && last >= 0 && atoms[last] in Object.fromEntries(Object.values(T).map((v) => [v, 1])) && U[w] < 10 && U[w] > 0) atoms[last] += U[w];
      else atoms.push(w in U ? U[w] : T[w]);
    }
    // fold "1000 50" and "100 50" into one number (thousand/hundred followed by a smaller group)
    const folded: number[] = [];
    for (const a of atoms) { const p = folded.length - 1; if (p >= 0 && ((folded[p] % 1000 === 0 && folded[p] >= 1000 && a < 1000 && a > 0) || (folded[p] % 100 === 0 && folded[p] >= 100 && folded[p] < 1000 && a < 100 && a > 0))) folded[p] += a; else folded.push(a); }
    const readings: number[][] = [folded];
    // "ten fifty" = 1050: two adjacent two-digit groups, the first 10-99, the second a tens word 20-90 or a teen
    if (folded.length === 2 && folded[0] >= 10 && folded[0] <= 99 && folded[1] >= 10 && folded[1] <= 99) readings.unshift([folded[0] * 100 + folded[1]]);
    const after = toks[j + 1]?.w;
    out.push({ raw: run.join(" "), readings, cents: after === "cents" || after === "cent" });
    i = j + 1;
  }
  return out;
}

/** A number is supported when ANY reading of its run is fully supported. Cents are compared as dollars. A figure no reading supports is reported with all readings. */
export function unsupportedSpokenNumbers(text: string, facts: Set<string>): string[] {
  const bad: string[] = [];
  for (const r of readNumbers(text)) {
    const ok = (n: number) => facts.has(String(r.cents ? Math.round(n) / 100 : n)) || (!r.cents && n < 13 && !text.includes("%"));
    if (r.readings.some((rd) => rd.every(ok))) continue;
    bad.push(`"${r.raw}" reads as ${r.readings.map((rd) => rd.join(" and ")).join(" or ")}${r.cents ? " cents" : ""}`);
  }
  return bad;
}

// ---------- 2. A qualification that restates the listing's maximum is not a claim ----------
const BLOCKED_ABSOLUTE = /\b(?:works?|good|fine|enough|right|suits?)\s+(?:for|on|in)\s+every\s+(?:load|wash|use)\b|\bevery\s+(?:load|wash)\s+(?:comes?|is|gets|will|does)\b|\bcleans?\s+every\b/i;
const QUALIFIED = /\b(?:if|when|assuming|provided|unless|only if|as long as)\b[^.?!]{0,40}\bevery\s+(?:load|wash|use)\b[^.?!]{0,40}\b(?:uses?|takes?|needs?|is)\b[^.?!]{0,30}\b(?:the\s+)?(?:full\s+|whole\s+)?(?:max(?:imum)?|most|upper limit|\d+\s?ml|[a-z-]+\s?(?:ml|millilit\w+))\b/i;
export const isQualifiedMaximum = (sentence: string) => QUALIFIED.test(sentence) && !BLOCKED_ABSOLUTE.test(sentence);

// ---------- 3. Derived figures count as used only when their own operands or result are in the statement ----------
export function usesDerived(d: { operands: number[]; result: number }, statement: string, onScreen = ""): boolean {
  const nums = new Set([...statement.matchAll(/\d+(?:\.\d+)?/g), ...onScreen.matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0])));
  return d.operands.every((o) => nums.has(o)) || (nums.has(d.result) && d.operands.some((o) => nums.has(o)));
}

// ---------- 4. Observation slots: keep them empty, but record what the model wrote instead of dropping it silently ----------
export function reviewObservationSlot(slot: { id: string; purpose: string }, written: string): { says: string; flag?: { id: string; severity: "info"; text: string } } {
  if (slot.purpose !== "observation") return { says: written };
  return written.trim() ? { says: "", flag: { id: "observation_slot_written", severity: "info", text: `${slot.id} is reserved for the creator's own words; the model's ${written.trim().split(/\s+/).length} words were set aside, not shown as dialogue.` } } : { says: "" };
}

// ---------- 5. Fragment test: imperatives, "equals", and short attributed lists are sentences ----------
const IMPERATIVE = /^(?:go|type|pour|tip|write|read|check|mark|keep|flip|tell|grab|open|hold|try|run|measure|add|put|start|press|look|pick|find|choose|compare|do)\b/i;
const HAS_VERB = /\b(?:is|are|was|were|has|have|had|does|do|equals?|makes?|gives?|says?|lists?|reads?|means?|works?|comes?|sits?|fits?|holds?|costs?|needs?|takes?|uses?|divided by|times|plus|minus)\b|'s\b|'re\b/i;
const STOP = new Set(["the", "a", "an", "and", "or", "of", "for", "to", "in", "on", "is", "it", "its"]);
/** A short noun phrase that reproduces the supplied facts' own words is a quoted label line, not a broken sentence. */
export const quotesTheFacts = (s: string, factText: string) => { const w = s.toLowerCase().match(/[a-z]+/g)?.filter((x) => !STOP.has(x)) ?? []; return w.length > 0 && w.length <= 6 && w.every((x) => factText.toLowerCase().includes(x.replace(/s$/, ""))); };
export const isFragment = (s: string, factText = "") => { const t = s.trim(); return !(IMPERATIVE.test(t) || HAS_VERB.test(t) || /^(?:yes|no|okay|ok|so|now|then)\b/i.test(t) || quotesTheFacts(t, factText)); };

// ================= demonstration =================
const facts = new Set(["1050", "35", "30", "10", "0.33", "1.0"]);
const rows: [string, string, string][] = [];
const row = (label: string, current: string, proposed: string) => rows.push([label, current, proposed]);
const cur = (line: string) => { const r = unsupportedClaims(line, ["Bottle size is 1050ml.", "Never requires more than 35ml per load.", "Gives approximately 30 washes.", "Listed price: 10.00 AUD.", "10.00 AUD ÷ 30 = 0.33 AUD"]); return r.length ? `FLAGGED ${r.join(", ")}` : "accepted"; };
const prop = (line: string) => { const r = unsupportedSpokenNumbers(line, facts); return r.length ? `FLAGGED ${r.join("; ")}` : "accepted"; };
for (const line of ["Ten fifty divided by thirty-five is thirty.", "One thousand fifty divided by 35 is 30.", "One thousand fifty millilitres divided by thirty-five millilitres equals thirty.", "The bottle's fifteen fifty, and never more than thirty-five mils.", "Ten dollars divided by thirty is about thirty-three cents.", "That is about thirty-four cents a wash.", "It's a one thousand fifty ml bottle.", "Thirty five millilitres a load.", "It holds one thousand and fifty millilitres."])
  row(line, cur(line), prop(line));

const qa = (s: string) => `${isQualifiedMaximum(s) ? "allowed (qualification)" : /every (?:load|wash)/i.test(s) ? "BLOCKED" : "n/a"}`;
const cur2 = (s: string) => interpretationIssues([{ says: s } as any], [{ id: "c3", status: "verified", kinds: ["dose"], statement: "Never requires more than 35ml per load.", evidence: { quote: "never requiring more than 35ml per load" } } as any]).map((i) => i.code).join(",") || "accepted";
for (const s of ["That's the number of loads if every load uses the maximum.", "Thirty washes, if every load takes the full thirty-five ml.", "It works for every load.", "Every load comes out clean.", "It's fine for every wash."]) row(s, cur2(s), qa(s));

console.log("| Text | Current engine | Prototype |\n|---|---|---|");
for (const [a, b, c] of rows) console.log(`| ${a} | ${b} | ${c} |`);
console.log("\nDerived attribution (price sum must not count as using the size-and-dose sum):");
console.log("  d1 {1050,35 -> 30} vs '$10 ÷ 30 ≈ 33c':", usesDerived({ operands: [1050, 35], result: 30 }, "Ten divided by thirty", "$10 ÷ 30 ≈ 33c"));
console.log("  d1 vs '1050 ÷ 35 = 30':", usesDerived({ operands: [1050, 35], result: 30 }, "", "1050 ÷ 35 = 30"));
console.log("\nObservation slot:", JSON.stringify(reviewObservationSlot({ id: "B4", purpose: "observation" }, "This is approximate, not a promise for every load.")), JSON.stringify(reviewObservationSlot({ id: "B4", purpose: "observation" }, "")));
console.log("\nFragment test:");
for (const s of ["Rain water.", "Type your own guess.", "1050 divided by 35 equals 30.", "Grey water safe, septic safe.", "Front and top loaders.", "Per the listing, thirty washes", "Bottle. Jug. Done.", "Very nice indeed"]) console.log("  ", JSON.stringify(s), "→", isFragment(s, "Suitable for both front and top loaders. Grey water safe and septic safe. Ingredients include coconut-derived surfactants, rain water, potassium coconut soap") ? "fragment" : "sentence");
