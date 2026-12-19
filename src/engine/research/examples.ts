import { contentStems } from "../craft.js";
import type { Signals } from "../v2/signals.js";
import { registry, type Registry } from "./registry.js";
import type { ExampleLink, WorkedExample } from "./schema.js";

/**
 * Worked teaching examples at run time.
 *
 * A worked example is offered because it teaches the SAME CREATIVE CHALLENGE as the concept in hand (shared technique, shared product
 * signals, shared motivation), never because it comes from the same industry. At most two are offered, usually fewer, and zero is a normal
 * outcome. They are shown in a compact form and always with what must not be copied.
 */
export type ExampleQuery = {
  signals: Signals;
  /** Technique / craft ids already selected for this brief. */
  entryIds: readonly string[];
  motivations?: readonly string[];
  /** Product vocabulary (content stems), used to decide which of an example's own words are ordinary for this product. */
  vocab?: ReadonlySet<string>;
  /** Examples already used in this customer's recent briefs. */
  recent?: readonly string[];
};
export type ExampleOptions = { max?: number; minScore?: number; batches?: string[]; reg?: Registry };
export type ExampleCandidate = { id: string; pattern: string; score: number; reasons: string[]; declined?: string };
export type ExampleSelection = { chosen: { example: WorkedExample; link: ExampleLink; score: number; reasons: string[] }[]; considered: ExampleCandidate[] };

export const EXAMPLE_MIN_SCORE = 4;

/** Signals nearly every product has. Sharing one says nothing about a shared creative challenge, so they never count. */
export const GENERIC_SIGNALS: ReadonlySet<string> = new Set(["visual", "observable_result", "rich_facts", "price", "steps", "instruction", "thin"]);
export function scoreExample(link: ExampleLink, q: ExampleQuery): { score: number; reasons: string[]; specific: number } {
  const reasons: string[] = []; let score = 0;
  const shared = link.entryIds.filter((e) => q.entryIds.includes(e));
  if (shared.length) { score += 2 * shared.length; reasons.push(`shares technique ${shared.join(", ")}`); }
  const sig = link.signals.filter((s) => !GENERIC_SIGNALS.has(s) && (q.signals[s] ?? 0) >= 2);
  if (sig.length) { score += Math.min(3, 1.5 * sig.length); reasons.push(`same product signals: ${sig.join(", ")}`); }
  const mot = link.motivations.filter((m) => (q.motivations ?? []).includes(m));
  if (mot.length) { score += 1; reasons.push(`same motivation: ${mot.join(", ")}`); }
  return { score, reasons, specific: sig.length };
}

export function selectExamples(q: ExampleQuery, opts: ExampleOptions = {}): ExampleSelection {
  const reg = opts.reg ?? registry(); const max = opts.max ?? 2; const floor = opts.minScore ?? EXAMPLE_MIN_SCORE;
  const considered: ExampleCandidate[] = [];
  for (const { example, link, batchId } of reg.worked.values()) {
    if (!link) continue;
    if (opts.batches && !opts.batches.includes(batchId)) continue;
    const s = scoreExample(link, q);
    // an example about a challenge that needs a technique must share one, so a signal match alone cannot carry it
    const sharedTech = link.entryIds.some((e) => q.entryIds.includes(e));
    const recent = (q.recent ?? []).includes(example.id);
    considered.push({ id: example.id, pattern: link.pattern, score: recent ? s.score - 1.5 : s.score, reasons: s.reasons, declined: s.score < floor ? "below the relevance floor" : !sharedTech ? "no shared technique (signals alone are not enough)" : !s.specific ? "no specific product signal in common (generic signals do not count)" : recent ? "used in a recent brief" : undefined });
  }
  considered.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  const chosen: ExampleSelection["chosen"] = []; const patterns = new Set<string>();
  for (const c of considered) {
    if (chosen.length >= max) { c.declined ??= "example limit reached"; continue; }
    if (c.declined) continue;
    if (c.score < floor) { c.declined = "below the relevance floor"; continue; }
    if (patterns.has(c.pattern)) { c.declined = "same pattern as a chosen example"; continue; }
    const w = reg.worked.get(c.id)!; patterns.add(c.pattern);
    chosen.push({ example: w.example, link: w.link!, score: c.score, reasons: c.reasons });
  }
  return { chosen, considered };
}

/** The compact form the writer sees: problem, weak, stronger, why, how it transfers, what must never be copied. */
export function compactExample(w: WorkedExample, link: ExampleLink): string {
  const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s);
  const why = w.explanationOfImprovements.slice(0, 2).map((x) => clip(x, 130)).join(" ");
  const never = [`never reuse its product or setting (${link.ownWords.slice(0, 4).join(", ")}), its wording or any result it implies`, clip(w.transferRestrictions, 110)].join("; ");
  return [
    `WORKED EXAMPLE (${link.pattern.replace(/_/g, " ")})`,
    `  Problem: ${clip(w.creativeChallenge.split(" — ")[0], 110)}`,
    `  Weak: ${clip(w.weakScript, 170)}`,
    `  Stronger: ${clip(w.improvedScript, 230)}`,
    `  Why it works: ${why}`,
    `  Transfers as: ${clip(w.appliedStorytellingTechnique, 120)}`,
    `  Never copy: ${never}.`,
  ].join("\n");
}

export function examplesBlock(sel: ExampleSelection): string {
  if (!sel.chosen.length) return "";
  return ["Study the SHAPE of these, not the words. They show a creative challenge being handled; none of their facts, nouns or lines belong in this brief.", ...sel.chosen.map((c) => compactExample(c.example, c.link))].join("\n");
}

/** Ordinary words that may appear in any script and are never evidence of copying. */
const ORDINARY = new Set(("one two three first next then here now look see show watch check hold open close pick put take let try make this that with from into over just really again still only back before after what when where which while about also keep find ready").split(" "));
const words = (s: string) => s.toLowerCase().replace(/[’']/g, "").split(/[^a-z0-9]+/).filter(Boolean);
const grams = (s: string, n: number) => { const w = words(s); const out: string[] = []; for (let i = 0; i + n <= w.length; i++) out.push(w.slice(i, i + n).join(" ")); return out; };
const ordinaryGram = (g: string) => g.split(" ").filter((w) => !ORDINARY.has(w) && w.length > 2).length < 2;

export type Contamination = { id: string; kind: "phrase" | "own_word"; detail: string };
/**
 * Does a script borrow from a worked example it was shown? A phrase of four or more words shared with the example's lines is
 * borrowing unless it is ordinary language; one of the example's own distinctive words is borrowing unless the product's own
 * facts use that word. Checked against the examples that were shown, and against every example in the library for own words.
 */
export function exampleContamination(script: string, examples: readonly { example: WorkedExample; link: ExampleLink }[], vocab: ReadonlySet<string> = new Set()): Contamination[] {
  const out: Contamination[] = []; const mine = new Set(grams(script, 4));
  const text = script.toLowerCase();
  for (const { example, link } of examples) {
    const theirs = grams(`${example.weakScript} ${example.improvedScript}`, 4);
    const hit = theirs.find((g) => mine.has(g) && !ordinaryGram(g));
    if (hit) out.push({ id: example.id, kind: "phrase", detail: `"${hit}" is a phrase from ${example.id}` });
    for (const w of link.ownWords) {
      const re = new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`);
      const stems = contentStems(w);
      const inVocab = [...stems].some((s) => vocab.has(s)) || vocab.has(w);
      if (re.test(text) && !inVocab) out.push({ id: example.id, kind: "own_word", detail: `"${w}" belongs to ${example.id}'s own product` });
    }
  }
  return out;
}
