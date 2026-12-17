import type { ClaimRecord } from "../claims.js";
import { interpretationIssues } from "../claims.js";
import { checkCta, checkInternalNotes, checkDialogueClaims, checkInventedTestimonials, checkInventedUrgency, checkInventedResults, checkInventedPeople, fourS, unsupportedClaims } from "../craft.js";
import { bannedIn, wordCount } from "../checks.js";
import type { BriefInput } from "../schema.js";
import type { Derived } from "./derive.js";
import { flag, type Flag } from "./flags.js";
import { inventedExperience } from "./speech.js";
import { budget, totalWindow, wordsIn, type Slot } from "./timing.js";

export type BeatRow = { id: string; start: number; end: number; delivery: string; says: string; camera: string; on_screen_text: string; purpose?: string; delivery_notes?: string; broll?: string };
export type HookRow = { says: string; camera: string; on_screen_text: string };
export type ShotRow = { n: number; action: string; edit_note?: string };

const NUMWORDS: Record<string, string> = { one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9", ten: "10", eleven: "11", twelve: "12", fifteen: "15", twenty: "20", thirty: "30", forty: "40", fifty: "50", sixty: "60", hundred: "100" };
export const digits = (s: string) => s.replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|hundred)\b/gi, (w) => NUMWORDS[w.toLowerCase()]);

const CONTAINER = /\b(?:one|a|an|1|half a|two|2|a couple of)\s+((?:\w+\s+){0,2})(cap(?:ful)?s?|scoops?(?:ful)?|squirts?|pumps?|spoonfuls?|teaspoons?|tablespoons?|cups?|lids?|dollops?|glugs?|splash(?:es)?)\b/i;
const MEASURING = /\b(measuring|marked|graduated|clear|35|jug|dosing)\b/i;
const ATTRIBUTION = /\b(listing|label|page|site|website|brand|maker|packaging|bottle says|box says)\b[^.!?]{0,40}\b(says?|states?|lists?|claims?|reads?)\b|\baccording to\b|\bper the\b|\b(approximately|about|around|roughly|up to)\b|\bon paper\b/i;
const STAGE_DIRECTION = /\[|\]|\(|\)|https?:\/\/|www\.|\bcut to\b|\bb-roll\b|\bon-screen\b|\bclose-up\b|\bzoom\b|\bsource:|\be\d+\b|\bc\d+\b/i;
const UNITS = /\b\d+(?:\.\d+)?\s?(?:ml|millilit(?:re|er)s?|l|litres?|liters?|g|grams?|kg)\b/gi;
const sentences = (s: string) => (s.match(/[^.!?]+[.!?]?/g) ?? []).map((x) => x.trim()).filter(Boolean);
const statements = (s: string) => sentences(s).filter((x) => !x.endsWith("?"));

type Strings = { target: string; text: string }[];

/** Every visible or spoken string: beats, on-screen text, hooks, shot actions. The dose check used to see beats only. */
export function allStrings(beats: BeatRow[], hooks: HookRow[], shots: ShotRow[]): Strings {
  return [
    ...hooks.flatMap((h, i) => [{ target: `H${i + 1}`, text: h.says }, { target: `H${i + 1}`, text: h.on_screen_text }, { target: `H${i + 1}`, text: h.camera }]),
    ...beats.flatMap((b) => [{ target: b.id, text: b.says }, { target: b.id, text: b.on_screen_text }, { target: b.id, text: b.camera }]),
    ...shots.map((s) => ({ target: `S${s.n}`, text: `${s.action} ${s.edit_note ?? ""}` })),
  ].filter((x) => x.text?.trim());
}

const supportedText = (ledger: readonly ClaimRecord[]) => ledger.filter((c) => c.status === "verified" || c.status === "customer_supplied").map((c) => `${c.statement} ${c.evidence.quote}`).join(" ").toLowerCase();

const NEEDS_QUALIFIER: Record<Derived["kind"], RegExp> = {
  uses_from_size_and_dose: /\b(never more than|no more than|at most|up to|maximum|the most|if every)\b/i,
  cost_per_use: /\b(listed|listing|price today|at the price|if all|if you)\b/i,
};

/** Interpretation checks over every string: household-unit doses, unattributed figures, results, availability, derived numbers. */
export function interpretationFlags(strings: Strings, beats: BeatRow[], ledger: readonly ClaimRecord[], derived: readonly Derived[]): Flag[] {
  const out: Flag[] = [];
  const facts = supportedText(ledger);
  const hasMeasure = ledger.some((c) => c.kinds.includes("dose") || /\d\s?(ml|l|g|kg)\b/i.test(c.statement));
  const quantity = ledger.filter((c) => (c.status === "verified" || c.status === "customer_supplied") && c.kinds.includes("quantity"));
  const beatText = new Map(beats.map((b) => [b.id, `${b.says} ${b.on_screen_text}`]));
  const spokenAll = beats.map((b) => b.says).join(" ");
  for (const { target, text } of strings) {
    const m = text.match(CONTAINER);
    if (m && hasMeasure && !MEASURING.test(m[1]) && !new RegExp(`\\b${m[2].replace(/s$/, "")}`, "i").test(facts)) out.push(flag("unsupported_dosage", "block", target, m[0]));
    for (const i of interpretationIssues([{ says: text }], ledger))
      if (i.code === "unsupported_performance" || i.code === "unsupported_availability") out.push(flag(i.code, "block", target, (i.message.match(/"([^"]+)"/) ?? [])[1] ?? text));
    for (const s of statements(digits(text))) {
      for (const c of quantity) {
        const n = ((`${c.statement} ${c.evidence.quote}`).match(/(\d+(?:\.\d+)?)\s?(?:washes|loads|uses|servings|portions)/i) ?? [])[1];
        if (!n || !new RegExp(`(?<![\\d.])${n}(?![\\d])`).test(s)) continue;
        const own = beatText.get(target) ?? text;
        const derivedHere = derived.some((d) => {
          const others = (d.statement.match(/\d+(?:\.\d+)?/g) ?? []).filter((x) => x !== n);
          return others.some((o) => digits(own).includes(o)) || /\b(divid|÷|maths?|sum\b|works? out|adds? up|multipl)/i.test(own);
        });
        if ((!ATTRIBUTION.test(s) && !derivedHere) || /\byou(?:'ll| will) (?:get|see|have)\b/i.test(s) || (!derivedHere && /\byou (?:get|see|have)\b/i.test(s))) out.push(flag("unattributed_quantity", "block", target, s));
      }
    }
  }
  for (const d of derived) {
    const others = (d.statement.match(/\d+(?:\.\d+)?/g) ?? []).filter((x) => x !== d.value);
    const stated = statements(digits(spokenAll)).filter((s) => new RegExp(`(?<![\\d.])${d.value}(?![\\d])`).test(s));
    const used = d.kind === "uses_from_size_and_dose" ? stated.some((s) => others.some((o) => s.includes(o)) || /\b(divid|÷)/i.test(s)) : false;
    if (used && !NEEDS_QUALIFIER[d.kind].test(spokenAll)) out.push(flag("derived_unqualified", "block", "brief", d.statement));
    if (d.kind === "cost_per_use" && /\b(33|0\.33)\b|\bcents?\b/i.test(digits(spokenAll)) && !NEEDS_QUALIFIER[d.kind].test(spokenAll)) out.push(flag("derived_unqualified", "block", "brief", d.statement));
  }
  return out;
}

/** Hook gate. Subject, simple (units exempt) and one idea are hard. Stakes is a judgement and is left to the critic. */
export function hookGate(says: string, vocab: Set<string>, facts: string[], input: BriefInput): { pass: boolean; reasons: string[]; stakes: boolean } {
  const reasons: string[] = [];
  const n = wordCount(says);
  if (n > 8) reasons.push("longer than eight words");
  if (n < 3) reasons.push("too short to name a subject");
  if (bannedIn(says).length) reasons.push("stock phrase");
  if (STAGE_DIRECTION.test(says)) reasons.push("direction or link in the words");
  const f = fourS(says, vocab);
  if (!f.subject) reasons.push("does not name what is being tested");
  const simple = fourS(says.replace(UNITS, " ").replace(/\s+/g, " ").trim(), vocab).simple;
  if (!simple) reasons.push("words are not plain enough");
  if (!f.superClear) reasons.push("carries more than one idea");
  if (unsupportedClaims(says, facts).length) reasons.push("claims something no fact supports");
  if (inventedExperience(says).length || checkInventedTestimonials([{ says }], input).length || checkInventedUrgency([{ says }], input).length || checkInventedResults([{ says }], input).length) reasons.push("invents history, proof, urgency or a result");
  return { pass: reasons.length === 0, reasons, stakes: f.stakes };
}

/** Hard and review findings that code can decide. Ids are stable (B1.., H1.., S1..). */
export function hardFlags(c: { beats: BeatRow[]; hooks: HookRow[]; shots: ShotRow[]; ledger: readonly ClaimRecord[]; derived: readonly Derived[]; input: BriefInput; seconds: number; slots: Slot[]; leadOk: boolean; ledgerProblems?: string[] }): Flag[] {
  const out: Flag[] = [];
  const idOf = (n: number) => c.beats[n - 1]?.id ?? "brief";
  const asLine = (b: BeatRow) => ({ says: b.says, start: b.start, end: b.end, delivery: b.delivery as "to_camera", camera: b.camera, on_screen_text: b.on_screen_text, broll: "", delivery_notes: "" });
  const lines = c.beats.map(asLine);
  const spoken = c.beats.filter((b) => b.says.trim());
  const facts = c.ledger.filter((x) => x.status === "verified" || x.status === "customer_supplied").map((x) => x.statement);

  out.push(...interpretationFlags(allStrings(c.beats, c.hooks, c.shots), c.beats, c.ledger, c.derived));
  // The legacy precision guards, kept: unsupported product claims in dialogue.
  for (const i of checkDialogueClaims(lines, facts)) out.push(flag("unsupported_claim", "block", idOf(Number(i.message.match(/^Beat (\d+)/)?.[1])), i.message.match(/says (.+?), which/)?.[1] ?? ""));
  for (const b of spoken) {
    for (const m of inventedExperience(b.says)) out.push(flag("invented_experience", "block", b.id, m));
    const one = [{ says: b.says }];
    for (const [fn, code] of [[checkInventedTestimonials, "invented_testimonial"], [checkInventedUrgency, "invented_urgency"], [checkInventedResults, "invented_result"]] as const)
      for (const i of fn(one, c.input)) out.push(flag(code, "block", b.id, (i.message.match(/\("([^"]+)"\)/g) ?? []).at(-1)?.replace(/[()"]/g, "") ?? b.says));
    for (const i of checkInventedPeople(one, c.input)) out.push(flag("invented_person", "block", b.id, (i.message.match(/\("([^"]+)"\)/g) ?? []).at(-1)?.replace(/[()"]/g, "") ?? b.says));
    const banned = bannedIn(b.says); if (banned.length) out.push(flag("banned_phrase", "review", b.id, banned[0]));
    if (STAGE_DIRECTION.test(b.says)) out.push(flag("direction_in_dialogue", "block", b.id, b.says));
  }
  for (const i of checkInternalNotes(lines)) out.push(flag("internal_note", "block", idOf(Number(i.message.match(/^Beat (\d+)/)?.[1])), (i.message.match(/\("([^"]+)"\)/) ?? [])[1] ?? ""));
  // The only source of call-to-action findings.
  for (const i of checkCta(lines, c.input)) {
    const n = Number(i.message.match(/Beat (\d+)/)?.[1] ?? c.beats.length);
    out.push(i.code === "missing_cta" ? flag("missing_cta", "block", idOf(n)) : flag("unsupported_cta", "block", idOf(n), (i.message.match(/says (?:the web address )?"([^"]+)"|mentions "([^"]+)"/) ?? []).slice(1).find(Boolean) ?? ""));
  }
  // Timing: one table. Over the total window by more than 10% of target blocks; smaller misses are for review.
  const obs = c.slots.filter((s) => s.purpose === "observation").reduce((a, s) => a + s.seconds, 0);
  const w = totalWindow(c.seconds, obs);
  const total = c.beats.reduce((a, b) => a + wordsIn(b.says), 0);
  if (total < w.min || total > w.max) out.push(flag("timing_total", Math.abs(total - w.target) > w.target * 0.25 ? "block" : "review", "brief", `${total} (aim for ${w.target}, ${w.min}-${w.max} is fine)`));
  for (const b of c.beats) {
    const slot = c.slots.find((s) => s.id === b.id); if (!slot || b.purpose === "observation") continue;
    const n = wordsIn(b.says), lim = budget(slot.seconds);
    if (n > lim.max + 2 && b.purpose !== "hook") out.push(flag("beat_over_budget", "review", b.id, `${n} words in ${slot.seconds}s (about ${lim.target})`));
    if (n / Math.max(slot.seconds, 0.1) > 3.4) out.push(flag("beat_rushed", "review", b.id, `${n} words in ${slot.seconds}s`));
  }
  if (!c.leadOk) out.push(flag("lead_hook_failed", "block", "H1", c.hooks[0]?.says ?? ""));
  for (const p of c.ledgerProblems ?? []) out.push(flag("ledger_problem", "block", "brief", p));
  // De-duplicate identical findings.
  const seen = new Set<string>();
  return out.filter((f) => { const k = `${f.code}|${f.target}|${f.quote}`; if (seen.has(k)) return false; seen.add(k); return true; });
}
