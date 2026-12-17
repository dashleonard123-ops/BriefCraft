import type { ClaimRecord } from "../claims.js";
import { interpretationIssues } from "../claims.js";
import { checkCta, checkHookPayoffs, checkInternalNotes, checkDialogueClaims, checkInventedTestimonials, checkInventedUrgency, checkInventedResults, checkInventedPeople, contentStems, fourS, unsupportedClaims } from "../craft.js";
import { bannedIn, wordCount } from "../checks.js";
import type { BriefInput } from "../schema.js";
import type { Derived } from "./derive.js";
import { flag, type Flag } from "./flags.js";
import { inventedExperience } from "./speech.js";
import { credits, expressesListedPrice, expressesMaximum, expressesPerUse, hedged, performsArithmetic, promisesToViewer } from "./semantics.js";
import { MARKETING } from "./facts.js";
import { recommendedDuration, slotsWindow, wordsIn, type Slot } from "./timing.js";

export type BeatRow = { id: string; start: number; end: number; delivery: string; says: string; camera: string; on_screen_text: string; purpose?: string; delivery_notes?: string; broll?: string };
export type HookRow = { says: string; camera: string; on_screen_text: string };
export type ShotRow = { n: number; action: string; edit_note?: string; start?: number };

const UNITS_W: Record<string, number> = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
const TENS_W: Record<string, number> = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const NUM_WORD = new RegExp(`\\b(?:(?:${Object.keys(UNITS_W).join("|")}|${Object.keys(TENS_W).join("|")})(?:[- ](?:${Object.keys(UNITS_W).slice(1, 10).join("|")}))?(?: hundred(?:(?: and)? (?:${Object.keys(UNITS_W).join("|")}|${Object.keys(TENS_W).join("|")})(?:[- ](?:${Object.keys(UNITS_W).slice(1, 10).join("|")}))?)?)?|hundred)\\b`, "gi");
const small = (w: string): number => { const [a, b] = w.split(/[- ]/); return (TENS_W[a] ?? UNITS_W[a] ?? 0) + (b ? UNITS_W[b] ?? 0 : 0); };
/** Spoken numbers to digits: "thirty" 30, "twenty five" 25, "five hundred" 500, "a hundred and twenty" is left alone. */
export const digits = (s: string) => s.replace(NUM_WORD, (m) => {
  const lower = m.toLowerCase();
  const h = lower.match(/^(.+?) hundred(?: (?:and )?(.+))?$/);
  if (h) return String(small(h[1]) * 100 + (h[2] ? small(h[2]) : 0));
  if (lower === "hundred") return "100";
  return String(small(lower));
}).replace(/(\d+) point (\d)\b/gi, "$1.$2");

const CONTAINER = /\b(?:one|a|an|1|half a|two|2|a couple of)\s+((?:\w+\s+){0,2})(cap(?:ful)?s?|scoops?(?:ful)?|squirts?|pumps?|spoonfuls?|teaspoons?|tablespoons?|cups?|lids?|dollops?|glugs?|splash(?:es)?)\b/i;
/** A measured amount in any common spelling of the unit ("35ml", "1 litre", "250 grams", "8 fl oz"). */
const MEASURE_TEXT = /\b\d+(?:\.\d+)?\s?(?:ml|millilit(?:re|er)s?|l|lit(?:re|er)s?|g|grams?|kg|kilogram\w*|oz|ounces?|fl\.? ?oz|pints?)\b/i;
const MEASURING = /\b(measuring|marked|graduated|clear|35|jug|dosing)\b/i;
const ATTRIBUTION = /\b(listing|label|page|site|website|brand|maker|packaging|bottle says|box says)\b[^.!?]{0,40}\b(says?|states?|lists?|claims?|reads?)\b|\baccording to\b|\bper the\b|\b(approximately|about|around|roughly|up to)\b|\bon paper\b/i;
const STAGE_DIRECTION = /\[|\]|\(|\)|https?:\/\/|www\.|\bcut to\b|\bb-roll\b|\bon-screen\b|\bclose-up\b|\bzoom\b|\bsource:|\be\d+\b|\bc\d+\b/i;
const UNITS = /\b\d+(?:\.\d+)?\s?(?:ml|millilit(?:re|er)s?|l|litres?|liters?|g|grams?|kg)\b/gi;
const sentences = (s: string) => (s.match(/[^.!?]+[.!?]?/g) ?? []).map((x) => x.trim()).filter(Boolean);
const statements = (s: string) => sentences(s).filter((x) => !x.endsWith("?"));

type Kind = "spoken" | "visible" | "direction";
type Strings = { target: string; text: string; kind: Kind }[];

/** Every visible or spoken string: beats, on-screen text, hooks, shot actions. The dose check used to see beats only. */
export function allStrings(beats: BeatRow[], hooks: HookRow[], shots: ShotRow[]): Strings {
  return [
    ...hooks.flatMap((h, i) => [{ target: `H${i + 1}`, text: h.says, kind: "spoken" as Kind }, { target: `H${i + 1}`, text: h.on_screen_text, kind: "visible" as Kind }, { target: `H${i + 1}`, text: h.camera, kind: "direction" as Kind }]),
    ...beats.flatMap((b) => [{ target: b.id, text: b.says, kind: "spoken" as Kind }, { target: b.id, text: b.on_screen_text, kind: "visible" as Kind }, { target: b.id, text: b.camera, kind: "direction" as Kind }]),
    ...shots.map((s) => ({ target: `S${s.n}`, text: `${s.action} ${s.edit_note ?? ""}`, kind: "direction" as Kind })),
  ].filter((x) => x.text?.trim());
}

const supportedText = (ledger: readonly ClaimRecord[]) => ledger.filter((c) => c.status === "verified" || c.status === "customer_supplied").map((c) => `${c.statement} ${c.evidence.quote}`).join(" ").toLowerCase();


/** Interpretation checks over every string: household-unit doses, unattributed figures, results, availability, derived numbers. */
export function interpretationFlags(strings: Strings, beats: BeatRow[], ledger: readonly ClaimRecord[], derived: readonly Derived[]): Flag[] {
  const out: Flag[] = [];
  const facts = supportedText(ledger);
  const hasMeasure = ledger.some((c) => (c.status === "verified" || c.status === "customer_supplied") && (c.kinds.includes("dose") || MEASURE_TEXT.test(`${c.statement} ${c.evidence.quote}`)));
  const quantity = ledger.filter((c) => (c.status === "verified" || c.status === "customer_supplied") && c.kinds.includes("quantity"));
  const beatText = new Map(beats.map((b) => [b.id, `${b.says} ${b.on_screen_text}`]));
  const spokenAll = beats.map((b) => b.says).join(" ");
  for (const { target, text, kind } of strings) {
    const m = text.match(CONTAINER);
    if (m && hasMeasure && !MEASURING.test(m[1]) && !new RegExp(`\\b${m[2].replace(/s$/, "")}`, "i").test(facts)) out.push(flag("unsupported_dosage", kind === "direction" ? "review" : "block", target, m[0]));
    for (const i of interpretationIssues([{ says: text }], ledger))
      if (i.code === "unsupported_performance" || i.code === "unsupported_availability") out.push(flag(i.code, kind === "direction" ? "review" : "block", target, (i.message.match(/"([^"]+)"/) ?? [])[1] ?? text));
    for (const s of statements(digits(text))) {
      for (const c of quantity) {
        const n = ((`${c.statement} ${c.evidence.quote}`).match(/(\d+(?:\.\d+)?)\s?(?:washes|loads|uses|servings|portions)/i) ?? [])[1];
        if (!n || !new RegExp(`(?<![\\d.])${n}(?![\\d])`).test(s)) continue;
        const own = beatText.get(target) ?? text;
        // Quoting the source's own figure, hedged or credited the way the source did, is fine. So is arithmetic on it.
        const derivedHere = derived.some((d) => {
          const others = (d.statement.match(/\d+(?:\.\d+)?/g) ?? []).filter((x) => x !== n);
          return others.some((o) => digits(own).includes(o)) || performsArithmetic(own);
        });
        const quoted = credits(s) || hedged(s);
        if ((!quoted && !derivedHere) || promisesToViewer(s) || (!derivedHere && /\byou (?:get|see|have)\b/i.test(s))) out.push(flag("unattributed_quantity", "block", target, s));
      }
    }
  }
  // Marketing wording on the page is the page's wording. Repeating it as the creator's own words needs attribution.
  const SOURCE_ATTR = /\b(?:listing|label|page|site|website|brand|maker|packaging)\b[^.!?]{0,40}\b(?:says?|states?|lists?|claims?|reads?)\b|\baccording to\b|\bper the\b/i;
  const words = (s: string) => new Set((s.toLowerCase().match(/[a-z]{4,}/g) ?? []).map((w) => w.replace(/(ing|ed|es|s)$/, "")));
  const marketing = ledger.filter((c) => (c.status === "verified" || c.status === "customer_supplied") && MARKETING.test(`${c.statement} ${c.evidence.quote}`)).map((c) => words(`${c.statement} ${c.evidence.quote}`));
  if (marketing.length) for (const { target, text, kind } of strings) {
    if (kind === "direction") continue;
    for (const s of statements(digits(text))) {
      const w = words(s);
      if (marketing.some((m) => [...w].filter((x) => m.has(x)).length >= 2) && !SOURCE_ATTR.test(s) && MARKETING.test(s)) out.push(flag("unattributed_claim", "block", target, s));
    }
  }
  // A calculated figure must carry its condition. It counts as "used" only when the script does the arithmetic (spoken, or
  // shown on screen as a sum), not when it merely quotes the listing's own figures. The condition is judged by meaning.
  const everything = beats.map((b) => `${b.says} ${b.on_screen_text}`).join(" ");
  for (const d of derived) {
    const others = (d.statement.match(/\d+(?:\.\d+)?/g) ?? []).filter((x) => x !== d.value);
    const hasValue = (s: string) => new RegExp(`(?<![\\d.])${d.value.replace(".", "\\.")}(?![\\d])`).test(s);
    const spokenCalc = statements(digits(spokenAll)).some((s) => hasValue(s) && performsArithmetic(s));
    const shownCalc = beats.some((b) => /[÷×=]|\bdivid/i.test(b.on_screen_text) && hasValue(digits(b.on_screen_text)));
    const used = d.kind === "uses_from_size_and_dose" ? spokenCalc || shownCalc : /\b(cents?|pence)\b|\b0\.\d{2}\b/i.test(digits(spokenAll)) && d.kind === "cost_per_use";
    const met = d.qualifier === "maximum" ? expressesMaximum(everything) : d.qualifier === "per_use" ? expressesPerUse(everything) : expressesListedPrice(everything);
    if (used && !met && !new RegExp(d.qualifier_pattern, "i").test(everything)) out.push(flag("derived_unqualified", "block", "brief", d.statement));
  }
  return out;
}

/** Hook gate. Subject, simple (units exempt) and one idea are hard. Stakes is a judgement and is left to the critic. */
export function hookGate(says: string, vocab: Set<string>, facts: string[], input: BriefInput, names: string[] = []): { pass: boolean; reasons: string[]; stakes: boolean } {
  const reasons: string[] = [];
  const n = wordCount(says);
  if (n > 8) reasons.push("longer than eight words");
  if (n < 3) reasons.push("too short to name a subject");
  if (bannedIn(says).length) reasons.push("stock phrase");
  if (STAGE_DIRECTION.test(says)) reasons.push("direction or link in the words");
  const f = fourS(says, vocab);
  if (!f.subject) reasons.push("does not name what is being tested");
  // Plain words, judged on everything except measurements and the product's own name: a brand is not a hard word.
  const plain = names.reduce((t, n) => t.replace(new RegExp(`\\b${n.replace(/[^\w]/g, "")}\\b`, "gi"), "pen"), says.replace(UNITS, " ")).replace(/\s+/g, " ").trim();
  const simple = fourS(plain, vocab).simple;
  if (!simple) reasons.push("words are not plain enough");
  if (!f.superClear) reasons.push("carries more than one idea");
  if (unsupportedClaims(digits(says), facts).length) reasons.push("claims something no fact supports");
  if (inventedExperience(says).length || checkInventedTestimonials([{ says }], input).length || checkInventedUrgency([{ says }], input).length || checkInventedResults([{ says }], input).length) reasons.push("invents history, proof, urgency or a result");
  return { pass: reasons.length === 0, reasons, stakes: f.stakes };
}

/** Hard and review findings that code can decide. Ids are stable (B1.., H1.., S1..). */
export function hardFlags(c: { beats: BeatRow[]; hooks: HookRow[]; shots: ShotRow[]; ledger: readonly ClaimRecord[]; derived: readonly Derived[]; input: BriefInput; seconds: number; slots: Slot[]; leadOk: boolean; ledgerProblems?: string[]; proof?: string }): Flag[] {
  const out: Flag[] = [];
  const idOf = (n: number) => c.beats[n - 1]?.id ?? "brief";
  const asLine = (b: BeatRow) => ({ says: digits(b.says), start: b.start, end: b.end, delivery: b.delivery as "to_camera", camera: b.camera, on_screen_text: b.on_screen_text, broll: "", delivery_notes: "" });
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
  // Timing: each beat is judged by its own pace (a demonstration beat carries fewer words than a plain statement).
  // Far too short is "timing_short" with a recommended length; the rest is for review.
  const w = slotsWindow(c.slots);
  const total = c.beats.reduce((a, b) => a + wordsIn(b.says), 0);
  if (total < w.min) {
    const rec = recommendedDuration(total, c.seconds, c.slots.map((s) => s.purpose));
    const far = total < w.target * 0.7;
    out.push(flag("timing_short", far ? "block" : "review", "brief", `${total} words, about ${w.target} fit this pacing; ${rec ? `the product information supports about ${rec}s of honest dialogue, so a ${rec}s video is recommended instead of adding filler` : "choose a shorter video or add specific product detail"}`));
  } else if (total > w.max) out.push(flag("timing_total", total > w.target * 1.25 ? "block" : "review", "brief", `${total} (about ${w.target}, ${w.min}-${w.max} is fine)`));
  for (const b of c.beats) {
    const slot = c.slots.find((s) => s.id === b.id); if (!slot || b.purpose === "observation") continue;
    const n = wordsIn(b.says);
    if (n > slot.max + 1 && b.purpose !== "hook") out.push(flag("beat_over_budget", "review", b.id, `${n} words in ${slot.seconds}s (about ${slot.target})`));
    if (n / Math.max(slot.seconds, 0.1) > 3.4) out.push(flag("beat_rushed", "review", b.id, `${n} words in ${slot.seconds}s`));
  }
  // Does the body answer the lead hook, and can the proof be filmed? Lexical, so for review, never a blocker.
  const lead = c.hooks[0];
  if (lead && c.beats.length > 2) {
    const lines = c.beats.map((b) => ({ start: b.start, end: b.end, delivery: "to_camera" as const, says: b.says, camera: `${b.camera} ${b.on_screen_text}`, on_screen_text: b.on_screen_text, broll: "", delivery_notes: "" }));
    const shotRows = c.shots.filter((s) => s.start === undefined || s.start >= (c.beats[0]?.end ?? 0)).map((s) => ({ n: s.n, timestamp: "0-1s", purpose: "", framing: "", angle: "", action: s.action, product_placement: "", lighting: "", props: [], movement: "", edit_note: s.edit_note ?? "", audio: "", duration_s: 1 }));
    const leadRow = { angle: "problem" as const, says: lead.says, camera: lead.camera || "creator shows the product", on_screen_text: lead.on_screen_text, why_relevant: "", viewer_motivation: "" };
    // The payoff must be in the script and shots themselves, not in the plan; the plan is only used to judge whether it can be filmed.
    const payoff = checkHookPayoffs([leadRow], lines, shotRows, "").filter((i) => i.code === "hook_no_payoff");
    const proof = checkHookPayoffs([leadRow], lines, shotRows, c.proof ?? "").filter((i) => i.code === "proof_unprovable" || i.code === "hook_unprovable");
    for (const i of [...payoff, ...proof]) {
      if (i.code === "hook_no_payoff") out.push(flag("hook_no_payoff", "review", "H1", lead.says));
      else if (i.code === "proof_unprovable" || i.code === "hook_unprovable") out.push(flag("not_filmable", "review", "brief", i.message.replace(/^(Visual proof|Hook \d+): /, "").replace(/\. (Show|Narrow).*$/, "")));
    }
  }
  if (!c.leadOk) out.push(flag("lead_hook_failed", "block", "H1", c.hooks[0]?.says ?? ""));
  for (const p of c.ledgerProblems ?? []) out.push(flag("ledger_problem", "block", "brief", p));
  // De-duplicate identical findings.
  const seen = new Set<string>();
  return out.filter((f) => { const k = `${f.code}|${f.target}|${f.quote}`; if (seen.has(k)) return false; seen.add(k); return true; });
}
