/**
 * Findings are data, not prose. Each has a stable target ("B2" = beat 2, "H3" = hook 3, "S1" = shot 1, "brief"),
 * a code, and the exact words it is about. The text a person reads is rendered here from the code, so a model's free
 * text can never put a wrong beat number, a prompt phrase or an internal id in front of a creator.
 */
export type Severity = "block" | "review" | "note";
/** What sort of problem it is. Factual: a claim the product information does not support. Creative: a writing or filming problem a person should fix. Info: the information supplied is too thin. */
export type Kind = "factual" | "creative" | "info" | "technical";
export type Flag = {
  code: string; severity: Severity; kind: Kind; target: string; quote?: string; source: "code" | "critic";
  /** Rendered, human-readable. Built from the code and the quote only. */
  text: string;
};

const T: Record<string, (q: string) => string> = {
  unsupported_dosage: (q) => `says "${q}", a household unit the product information doesn't size. Use the measured amount or show the measuring cup.`,
  unattributed_quantity: (q) => `states "${q}" as a fact. It is the listing's own figure, so attribute it and don't promise it to the viewer.`,
  unsupported_performance: (q) => `says "${q}", a result no supplied fact states. Describe what the creator does and leave the result to the footage.`,
  unsupported_availability: (q) => `says where the product can be bought ("${q}"), which no supplied fact states.`,
  unsupported_claim: (q) => `says ${q}, which no supplied fact supports.`,
  invented_experience: (q) => `claims a personal history ("${q}") the creator doesn't have.`,
  invented_testimonial: (q) => `uses social proof ("${q}") nobody supplied.`,
  invented_urgency: (q) => `uses urgency or scarcity ("${q}") nobody supplied.`,
  invented_result: (q) => `states a result as fact ("${q}"). Leave it to the footage.`,
  invented_person: (q) => `brings in a person ("${q}") the customer never mentioned.`,
  unsupported_cta: (q) => `names a destination, code or offer ("${q}") the customer did not supply.`,
  missing_cta: () => `gives the viewer no next step.`,
  internal_note: (q) => `contains a note meant for the brand ("${q}") inside spoken words.`,
  direction_in_dialogue: (q) => `has a filming direction or link inside spoken words ("${q}").`,
  banned_phrase: (q) => `uses a stock phrase ("${q}").`,
  hook_failed_gate: (q) => `("${q}") does not pass the hook checks: it must name what is being tested, use plain words and carry one idea.`,
  lead_hook_failed: (q) => `The lead hook ("${q}") does not pass the hook checks, and no other hook does either. Rewrite the hook before filming.`,
  unattributed_claim: (q) => `repeats the page's marketing wording as its own words ("${q}"). Attribute it to the page or leave it out.`,
  hook_unresolved: (q) => `The hook ("${q}") promises something the script never answers.`,
  demo_missing: (q) => `The concept promises "${q}" but no shot shows it being done.`,
  shots_few: (q) => `The shot list has ${q}, too little visual coverage for this length.`,
  shots_many: (q) => `The shot list has ${q}, more than a creator can film cleanly in this length.`,
  shot_too_long: (q) => `holds one framing for ${q}, too long without a change.`,
  shot_repeats: (q) => `repeats ${q}.`,
  shot_generic: (q) => `describes no action the creator performs ("${q}").`,
  shot_off_concept: (q) => `does not show anything from the chosen concept ("${q}").`,
  shot_bottom_fifth: (q) => `places the product in the bottom fifth ("${q}"), where platform buttons cover it.`,
  screen_missing: (q) => `The concept is about software but ${q}.`,
  fragment_line: (q) => `is a fragment, not a sentence a person would say ("${q}").`,
  doc_voice: (q) => `reads like the product page rather than a person talking (${q}).`,
  spec_list: (q) => `is a run of specifications with no reason given ("${q}").`,
  beat_adds_nothing: (q) => `adds nothing new to look at or wonder about ("${q}").`,
  cta_dangling: (q) => `closes on something the script never said ("${q}").`,
  cta_generic: (q) => `ends on a generic next step ("${q}") that does not follow from what was shown.`,
  lesson_not_visible: (q) => `the lesson the concept names is not visible in the beat it points to (${q}).`,
  timing_short: (q) => `The script is too short for this length (${q}).`,
  thin_information: (q) => `The product information is thin: ${q}`,
  timing_total: (q) => `The script has ${q} spoken words, outside the range for this length.`,
  beat_over_budget: (q) => `has ${q}, more than its time comfortably allows.`,
  beat_rushed: (q) => `has ${q}, too fast to say naturally.`,
  ledger_problem: (q) => `Product facts need attention: ${q}`,
  stage_missing: (q) => `The ${q} step did not finish.`,
  critic_weak: (q) => `Creative review: ${q}`,
  critic_fail: (q) => `Creative review: ${q}`,
  editor_factual: (q) => `Factual check: ${q}`,
  derived_unqualified: (q) => `The script states a calculated figure ("${q}") without the condition it depends on.`,
  not_filmable: (q) => `The planned action may not be filmable as written: ${q}`,
  speech_note: (q) => q,
  ai_ad_language: (q) => `uses stock advertising language ("${q}") that a person talking to a friend would not say.`,
  forced_enthusiasm: (q) => `leans on hype ("${q}"). Let the footage carry the enthusiasm.`,
  forced_slang: (q) => `uses slang ("${q}") that reads as put on.`,
  flat_rhythm: (q) => `has no change of pace: ${q}. Put a short line beside a longer one.`,
  listing_heavy: (q) => `reads like a research summary (${q}). Say fewer figures and tie each to something the creator does.`,
  feature_without_situation: (q) => `states a figure with no situation or action around it ("${q}"). Say why it matters or what the creator is doing.`,
  observation_slot_written: (q) => `The writer put words (${q}) in a slot reserved for the creator's own observation. They were set aside, not shown as dialogue.`,
  borrowed_example: (q) => `reuses objects from a library example instead of this product's own facts (${q}).`,
  hook_no_payoff: (q) => `The hook ("${q}") is not answered before the final line.`,
};

const CREATIVE = new Set(["ai_ad_language", "forced_enthusiasm", "forced_slang", "flat_rhythm", "listing_heavy", "feature_without_situation", "observation_slot_written", "borrowed_example", "timing_short", "timing_total", "beat_over_budget", "beat_rushed", "hook_no_payoff", "hook_unresolved", "not_filmable", "demo_missing", "shots_few", "shots_many", "shot_too_long", "shot_repeats", "shot_generic", "shot_off_concept", "shot_bottom_fifth", "screen_missing", "fragment_line", "doc_voice", "spec_list", "beat_adds_nothing", "cta_dangling", "cta_generic", "missing_cta", "banned_phrase", "critic_fail", "critic_weak", "speech_note", "lead_hook_failed", "hook_failed_gate", "lesson_not_visible"]);
/** Experimental modules register the wording of their own findings here, so the ledger stays the one place a creator-facing sentence is built. */
export function registerCreativeFlags(text: Record<string, (q: string) => string>) { Object.assign(T, text); for (const k of Object.keys(text)) CREATIVE.add(k); }
const INFO = new Set(["thin_information"]);
const TECHNICAL = new Set(["stage_missing"]);
export const kindOf = (code: string): Kind => (CREATIVE.has(code) ? "creative" : INFO.has(code) ? "info" : TECHNICAL.has(code) ? "technical" : "factual");

const label = (target: string) => (/^B\d+$/.test(target) ? `Beat ${target.slice(1)}` : /^H\d+$/.test(target) ? `Hook ${target.slice(1)}` : /^S\d+$/.test(target) ? `Shot ${target.slice(1)}` : "");

export function flag(code: string, severity: Severity, target: string, quote = "", source: Flag["source"] = "code"): Flag {
  const body = (T[code] ?? ((q: string) => q))(quote);
  const who = label(target);
  const text = who && !/^The /.test(body) && !/^Creative review|^Product facts/.test(body) ? `${who} ${body}` : body;
  return { code, severity, kind: kindOf(code), target, ...(quote ? { quote } : {}), source, text };
}

/** Ready only when no code-derived blocker is open. Review and note findings never change it. */
export function readiness(flags: readonly Flag[]) {
  const blockers = flags.filter((f) => f.severity === "block").map((f) => f.text);
  return { creator_ready: blockers.length === 0, blockers };
}

/** Strings shown in the app's existing "flags" list. Blockers and review items, never notes, and no duplicates. */
export const visibleFlags = (flags: readonly Flag[]) => [...new Set(flags.filter((f) => f.severity !== "note").map((f) => f.text))];
