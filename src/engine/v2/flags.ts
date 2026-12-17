/**
 * Findings are data, not prose. Each has a stable target ("B2" = beat 2, "H3" = hook 3, "S1" = shot 1, "brief"),
 * a code, and the exact words it is about. The text a person reads is rendered here from the code, so a model's free
 * text can never put a wrong beat number, a prompt phrase or an internal id in front of a creator.
 */
export type Severity = "block" | "review" | "note";
export type Flag = {
  code: string; severity: Severity; target: string; quote?: string; source: "code" | "critic";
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
  timing_short: (q) => `The script is too short for this length (${q}).`,
  thin_information: (q) => `The product information is thin: ${q}`,
  timing_total: (q) => `The script has ${q} spoken words, outside the range for this length.`,
  beat_over_budget: (q) => `has ${q}, more than its time comfortably allows.`,
  beat_rushed: (q) => `has ${q}, too fast to say naturally.`,
  ledger_problem: (q) => `Product facts need attention: ${q}`,
  stage_missing: (q) => `The ${q} step did not finish.`,
  critic_weak: (q) => `Creative review: ${q}`,
  critic_fail: (q) => `Creative review: ${q}`,
  derived_unqualified: (q) => `The script states a calculated figure ("${q}") without the condition it depends on.`,
  not_filmable: (q) => `The planned action may not be filmable as written: ${q}`,
  speech_note: (q) => q,
  hook_no_payoff: (q) => `The hook ("${q}") is not answered before the final line.`,
};

const label = (target: string) => (/^B\d+$/.test(target) ? `Beat ${target.slice(1)}` : /^H\d+$/.test(target) ? `Hook ${target.slice(1)}` : /^S\d+$/.test(target) ? `Shot ${target.slice(1)}` : "");

export function flag(code: string, severity: Severity, target: string, quote = "", source: Flag["source"] = "code"): Flag {
  const body = (T[code] ?? ((q: string) => q))(quote);
  const who = label(target);
  const text = who && !/^The /.test(body) && !/^Creative review|^Product facts/.test(body) ? `${who} ${body}` : body;
  return { code, severity, target, ...(quote ? { quote } : {}), source, text };
}

/** Ready only when no code-derived blocker is open. Review and note findings never change it. */
export function readiness(flags: readonly Flag[]) {
  const blockers = flags.filter((f) => f.severity === "block").map((f) => f.text);
  return { creator_ready: blockers.length === 0, blockers };
}

/** Strings shown in the app's existing "flags" list. Blockers and review items, never notes, and no duplicates. */
export const visibleFlags = (flags: readonly Flag[]) => [...new Set(flags.filter((f) => f.severity !== "note").map((f) => f.text))];
