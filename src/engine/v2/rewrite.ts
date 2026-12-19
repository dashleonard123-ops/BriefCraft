/**
 * The targeted rewrite, rebuilt after the live run. In that run one of three rewrites was adopted, and the analysis found why:
 *  - The reply layout showed {"id": "B2"} as its example, and the model answered for B2 instead of the beat it was asked about (3 of 3).
 *  - Two of the three problems came from the editor and were false ("calendar sync is not a fact" when it was). Fixing a
 *    false problem removed a supported fact, and the old rule adopted that because it counted fewer findings.
 *  - The instructions said what was wrong but not how much to write, what to keep, or which facts it could use.
 * Now each task is precise, only verified problems are sent, each beat is judged alone against the original, and a rewrite
 * that adds a claim, drops a supported figure, damages the story or breaks the timing is refused.
 */
import { contentStems } from "../craft.js";
import type { ClaimRecord } from "../claims.js";
import type { BeatRow } from "./checks.js";
import { digits } from "./checks.js";
import type { Concept } from "./concept.js";
import type { Flag } from "./flags.js";
import type { RewriteTask } from "./prompts.js";
import type { Slot } from "./timing.js";
import { wordsIn } from "./timing.js";

const FIXABLE = new Set(["unattributed_quantity", "unsupported_claim", "unsupported_performance", "unsupported_dosage", "invented_experience", "invented_testimonial", "invented_urgency", "invented_result", "unattributed_claim", "beat_over_budget", "beat_rushed", "fragment_line", "spec_list", "beat_adds_nothing", "cta_dangling", "cta_generic", "missing_cta", "critic_fail", "editor_factual"]);
// A figure is a number with a unit, or a number of two digits or more. "one" in "one cap" is a word, not a figure.
const FIGURE = /\d+(?:\.\d+)?\s?(?:ml|l|g|kg|mg|mm|cm|nm|v|ah|rpm|%|washes|loads|hours?|days?|gsm)\b|\b\d{2,}(?:\.\d+)?\b/gi;

const figures = (s: string) => new Set((digits(s).match(FIGURE) ?? []).map((x) => x.replace(/\s+/g, "").toLowerCase()));
const keepPhrases = (s: string) => [...(digits(s).match(/\b\d+(?:\.\d+)?\s?(?:ml|l|g|kg|mm|cm|nm|v|ah|rpm|%|washes|loads|gsm)\b/gi) ?? [])].slice(0, 3);

/** Which supported facts the concept rests on that the script has not said yet. These are the honest way to add words. */
export function unusedFacts(concept: Concept, ledger: readonly ClaimRecord[], rows: BeatRow[]): string[] {
  const said = contentStems(rows.map((b) => `${b.says} ${b.on_screen_text}`).join(" "));
  return concept.basis.map((id) => ledger.find((c) => c.id === id)).filter((c): c is ClaimRecord => !!c && (c.status === "verified" || c.status === "customer_supplied"))
    .filter((c) => { const s = contentStems(c.statement); const hit = [...s].filter((x) => said.has(x)).length; return hit / Math.max(1, s.size) < 0.5; })
    .map((c) => c.statement.replace(/\.$/, ""));
}

/** One task per beat that has a verified, fixable problem. At most four. Problems are written by code from the finding. */
export function planRewrite(flags: Flag[], rows: BeatRow[], slots: Slot[], concept: Concept, ledger: readonly ClaimRecord[], allowLengthen = true): RewriteTask[] {
  const by = new Map<string, string[]>();
  const add = (id: string, text: string) => by.set(id, [...(by.get(id) ?? []), text]);
  for (const f of flags) {
    if (!FIXABLE.has(f.code) || !/^B\d+$/.test(f.target) || f.severity === "note") continue;
    add(f.target, f.text.replace(/^Beat \d+ /, "").replace(/^Creative review: /, "").replace(/^./, (c) => c.toUpperCase()));
  }
  const unused = unusedFacts(concept, ledger, rows);
  // A script that is short for its pacing gets a precise word target, but only where a supported fact is still unused.
  // With nothing left to say, more words would be filler, and the answer is a shorter video (see recommendedDuration).
  if (allowLengthen && flags.some((f) => f.code === "timing_short") && unused.length) {
    for (const s of slots) {
      const b = rows.find((r) => r.id === s.id); if (!b || s.purpose === "hook" || s.purpose === "observation" || s.purpose === "next_step") continue;
      const n = wordsIn(b.says);
      if (n < s.min) add(s.id, `Too short for its ${s.seconds} seconds: it has ${n} words and this pacing carries ${s.min} to ${s.max}. Say more of what matters (a fact it has not used, or why this detail matters). Do not pad.`);
    }
  }
  const tasks: RewriteTask[] = [];
  for (const [id, problems] of by) {
    const s = slots.find((x) => x.id === id), b = rows.find((x) => x.id === id);
    if (!s || !b || s.purpose === "hook" || s.purpose === "observation") continue;
    tasks.push({ id, purpose: s.purpose.replace("_", " "), seconds: s.seconds, min: s.min, max: s.max, now: wordsIn(b.says), says: b.says, problems: [...new Set(problems)], keep: keepPhrases(b.says), canUse: s.purpose === "next_step" ? [] : unused.slice(0, 2) });
  }
  return tasks.slice(0, 4);
}

export type Verdict = { adopt: boolean; reasons: string[] };

const keyOf = (f: Flag) => `${f.code}|${f.target}`;

/**
 * Judge one rewrite of one beat against the original script. `flagsOf` runs the same checks the script was first judged by.
 * The beat is adopted only if it fixes something it was asked to fix and makes nothing worse.
 */
export function judgeBeat(id: string, original: BeatRow[], candidate: string, c: { flagsOf: (rows: BeatRow[]) => Flag[]; asked: Set<string>; slot: Slot; supportedText: string }): Verdict {
  const reasons: string[] = [];
  const before = original.find((b) => b.id === id)!;
  const next = original.map((b) => (b.id === id ? { ...b, says: candidate.trim() } : b));
  if (!candidate.trim()) return { adopt: false, reasons: ["the rewrite is empty"] };
  const fb = c.flagsOf(original), fa = c.flagsOf(next);
  const kb = new Set(fb.map(keyOf)), ka = new Set(fa.map(keyOf));
  // Nothing new that matters: no factual flag at all, and no creative flag that was not there before.
  const introduced = fa.filter((f) => !kb.has(keyOf(f)) && f.severity !== "note");
  const newFactual = introduced.filter((f) => f.kind === "factual" || f.kind === "info");
  if (newFactual.length) reasons.push(`it adds a problem with the facts (${newFactual[0].code})`);
  const newCreative = introduced.filter((f) => f.kind === "creative" && f.target !== "brief");
  if (newCreative.length) reasons.push(`it creates a new writing problem (${newCreative[0].code})`);
  // It has to fix something it was asked to fix (a timing finding counts when the beat moves toward its own range).
  const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  const fixed = [...c.asked].filter((k) => (k.startsWith("critic|") ? !squash(candidate).includes(squash(k.split("|").slice(2).join("|"))) : kb.has(k) && !ka.has(k)));
  const was = wordsIn(before.says), now = wordsIn(candidate);
  const towardRange = (was < c.slot.min && now > was && now <= c.slot.max + 1) || (was > c.slot.max && now < was && now >= c.slot.min);
  if (!fixed.length && !towardRange) reasons.push("it does not fix what it was asked to fix");
  // No supported figure may disappear, and no new figure may appear unless the facts have it.
  const lost = [...figures(before.says)].filter((x) => !figures(candidate).has(x) && c.supportedText.includes(x.replace(/[a-z%]+$/, "")));
  const askedAboutFigure = fb.some((f) => c.asked.has(keyOf(f)) && f.target === id && /\d/.test(f.quote ?? "") && lost.some((x) => (f.quote ?? "").includes(x.replace(/[a-z%]+$/, ""))));
  if (lost.length && !askedAboutFigure) reasons.push(`it drops a supported figure (${lost[0]})`);
  // Keep what worked: most of the original idea stays unless the problem was the wording itself.
  const o = contentStems(before.says), n = contentStems(candidate);
  const kept = [...o].filter((x) => n.has(x)).length / Math.max(1, o.size);
  const factualFix = [...c.asked].some((k) => /unsupported_|invented_|unattributed_|critic\|/.test(k));
  const rewording = [...c.asked].some((k) => /fragment_line|spec_list|beat_adds_nothing|cta_generic|cta_dangling|missing_cta/.test(k));
  // A line with an unsupported claim may have to go entirely. A line that only needs better wording must keep its idea.
  if (!factualFix && kept < (rewording ? 0.2 : 0.5)) reasons.push("it replaces most of the original idea");
  // Timing: never longer than the beat can carry, never shorter than a beat that was already inside its range.
  if (now > c.slot.max + 1) reasons.push(`it is ${now} words, over the ${c.slot.max} this beat can carry`);
  if (was >= c.slot.min && now < c.slot.min) reasons.push(`it drops below the ${c.slot.min} words this beat needs`);
  return { adopt: reasons.length === 0, reasons };
}

/** Apply the rewrites one beat at a time, keep the ones that pass, then check the combined script once more. */
export function adoptRewrites(original: BeatRow[], lines: { id: string; says: string }[], c: { flagsOf: (rows: BeatRow[]) => Flag[]; askedByBeat: Map<string, Set<string>>; slots: Slot[]; supportedText: string }) {
  let rows = original;
  const adopted: string[] = []; const rejected: { id: string; reasons: string[] }[] = [];
  for (const l of lines) {
    const slot = c.slots.find((s) => s.id === l.id);
    if (!slot || !c.askedByBeat.has(l.id)) { rejected.push({ id: l.id, reasons: ["that beat was not asked for"] }); continue; }
    const v = judgeBeat(l.id, rows, l.says, { flagsOf: c.flagsOf, asked: c.askedByBeat.get(l.id)!, slot, supportedText: c.supportedText });
    if (v.adopt) { rows = rows.map((b) => (b.id === l.id ? { ...b, says: l.says.trim() } : b)); adopted.push(l.id); } else rejected.push({ id: l.id, reasons: v.reasons });
  }
  // The combined script must not be worse than the original on anything that matters.
  if (adopted.length) {
    const fb = c.flagsOf(original), fa = c.flagsOf(rows);
    const rank = (fs: Flag[]) => fs.filter((f) => f.severity !== "note").length;
    if (fa.some((f) => (f.kind === "factual" || f.kind === "info") && !fb.some((g) => keyOf(g) === keyOf(f))) || rank(fa) > rank(fb)) return { rows: original, adopted: [] as string[], rejected: [...rejected, ...adopted.map((id) => ({ id, reasons: ["the combined script was worse than the original"] }))] };
  }
  return { rows, adopted, rejected };
}
