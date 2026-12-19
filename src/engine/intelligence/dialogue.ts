import { flag, registerCreativeFlags, type Flag } from "../v2/flags.js";

/**
 * Natural dialogue intelligence (from Research Batch 002's writing guide).
 *
 * The guide is not placed in a prompt. Its working principles are kept here as short data (about 150 words reach the writer), and its
 * undesirable patterns are checked by code with context exceptions, never by a ban list of words.
 */
export const DIALOGUE_PRINCIPLES: readonly string[] = [
  "Start from what the viewer is trying to decide, point at one physical detail that settles part of it, then write the next line a person would ask.",
  "A line may name what to watch instead of describing a specification: \"Have a look at the middle\" can do more than a figure.",
  "Say a technical term only when it helps a choice, and define it with one visible consequence while pointing at it.",
  "Let the action carry the answer: when the hands are doing the thing, the line can be short, and it never describes a different benefit from the one on screen.",
  "Use ordinary contractions and an occasional restart that clarifies; never false hesitation, a fake memory or a prescribed gasp.",
  "Leave a quiet beat after the event for the creator to report a miss, an ordinary result or uncertainty, or to describe what the camera shows.",
  "Give a brand one job: name it when the viewer must identify the object doing the work.",
  "Turn a feature into a situation before a figure: what is the creator doing, and what question does this detail answer?",
  "Honest uncertainty is a good line: say what is still unknown and how the film will check it.",
  "End on something useful the viewer can do or check, not on a slogan.",
];
export const ENTRANCES: readonly { id: string; useWhen: string; failure: string }[] = [
  { id: "product_first", useWhen: "a distinctive object or a clear mechanism", failure: "the pack shot with no context" },
  { id: "problem_first", useWhen: "a recognisable recurring irritation", failure: "escalating a nuisance into danger" },
  { id: "reaction_first", useWhen: "a real surprising result is already captured", failure: "a scripted gasp" },
  { id: "demonstration_first", useWhen: "the action reads at phone size", failure: "hands covering the event" },
  { id: "question_first", useWhen: "an answer can be captured in the clip", failure: "an unrelated second promise" },
  { id: "story_first", useWhen: "the context carries the stakes", failure: "borrowed personal history" },
  { id: "outcome_first", useWhen: "an outcome already exists and can be reproduced", failure: "a selective result" },
  { id: "comparison_first", useWhen: "two options can be compared on the same basis", failure: "unqualified superiority" },
  { id: "educational_first", useWhen: "one visible check has value alone", failure: "advice that outruns the evidence" },
];
/**
 * Principles that need no product fact: they hold when nothing is known about the product beyond a name and a line or two. The others presuppose a
 * physical detail to point at, a feature to turn into a situation, or a technical term, and could push a writer to invent one. Indices into DIALOGUE_PRINCIPLES.
 */
export const SIGNAL_FREE_PRINCIPLES: readonly number[] = [4, 5, 6, 8, 9];
/** The compact block the writer reads. With `lowEvidence`, only the principles that need no product fact. */
export function dialogueBlock(opts: { entrance?: string; max?: number; lowEvidence?: boolean } = {}): string {
  const picked = opts.lowEvidence ? SIGNAL_FREE_PRINCIPLES.map((i) => DIALOGUE_PRINCIPLES[i]) : DIALOGUE_PRINCIPLES.slice(0, opts.max ?? 7);
  const lines = picked.map((p) => `- ${p}`);
  const ent = opts.lowEvidence ? undefined : ENTRANCES.find((e) => e.id === opts.entrance);
  return ["SPOKEN-LINE PRINCIPLES (judgement, not rules):", ...lines, ...(ent ? [`- This opening is ${ent.id.replace(/_/g, "-")}: it works when ${ent.useWhen}; its usual failure is ${ent.failure}.`] : [])].join("\n");
}

export type DialogueRow = { id: string; says: string; purpose?: string };
export type DialogueCtx = {
  /** Lower-cased product facts plus derived statements; an arithmetic result already in the facts is not "unnecessary". */
  factText?: string;
  /** The customer supplied first-person experience notes, so a personal line is not invented. */
  testimonySupplied?: boolean;
  /** Beat ids whose purpose is to read or measure, where a run of figures is the action. */
  readingBeats?: ReadonlySet<string>;
};
export type DialogueFinding = { code: string; target: string; quote: string; certainty: "deterministic" | "heuristic" };

const SPEC_TOKEN = /\b\d+(?:\.\d+)?\s?(?:mm|cm|m|kg|g|ml|l|litres?|liters?|oz|lb|in|inch(?:es)?|mah|w|v|gb|mb|hz|degrees?|hours?|hrs?|minutes?|mins?|%|x)\b/gi;
const sentences = (s: string) => s.split(/(?<=[.!?])\s+/).map((x) => x.trim()).filter(Boolean);

/**
 * Patterns the guide calls undesirable. Each carries a context exception, because the same words can be right in another place:
 * a run of figures while the creator reads a label, a sum the facts already state, a first-person line the customer supplied.
 */
export function dialogueFindings(rows: readonly DialogueRow[], ctx: DialogueCtx = {}): DialogueFinding[] {
  const out: DialogueFinding[] = []; const facts = ctx.factText ?? "";
  let listing = 0; let listingAt = "";
  for (const r of rows) {
    const ss = sentences(r.says);
    // robotic explanation: the product as grammatical subject doing a brochure verb
    for (const s of ss) {
      if (/^(?:this|the|our)\s+(?:[a-z-]+\s+){0,3}?(?:[a-z-]+)\s+(?:features|facilitates|enhances|utili[sz]es|provides|offers|enables|is designed to|is recommended|is available|is engineered|is versatile)\b/i.test(s) || /^(?:this|the|our)\s+(?:[a-z-]+\s+){0,2}(?:product|unit|solution|application|garment|format|device|system|item)\s+(?:has|is|features)\b/i.test(s) || /^(?:a range of|automated|selectable|periodic)\b[^.]*\b(?:is|are)\s+(?:available|recommended)\b/i.test(s) || /\b(?:periodic replacement|selectable colou?rs?|versatile in application|automated \w+ (?:production|classification))\b/i.test(s)) out.push({ code: "robotic_explanation", target: r.id, quote: s, certainty: "heuristic" });
    }
    // consecutive specifications, unless the beat is a reading beat
    if (!ctx.readingBeats?.has(r.id) && r.purpose !== "measure" && r.purpose !== "read") {
      let run = 0;
      for (const s of ss) { run = (s.match(SPEC_TOKEN)?.length ?? 0) >= 1 ? run + 1 : 0; if (run >= 3) { out.push({ code: "consecutive_specs", target: r.id, quote: s, certainty: "deterministic" }); break; } }
      if ((r.says.match(SPEC_TOKEN)?.length ?? 0) >= 4 && !out.some((f) => f.code === "consecutive_specs" && f.target === r.id)) out.push({ code: "consecutive_specs", target: r.id, quote: ss[0] ?? r.says, certainty: "deterministic" });
    }
    const listingRefs = r.says.match(/\b(the listing (?:says|states|mentions)|according to the (?:listing|page|description)|the (?:page|description) (?:says|states))\b/gi);
    if (listingRefs) { listing += listingRefs.length; listingAt ||= r.id; }
    for (const s of ss) {
      const sum = s.match(/\b(\d+(?:\.\d+)?)\s?(?:x|×|times|plus|minus|divided by|\+)\s?(\d+(?:\.\d+)?)\b/i);
      if (sum && !facts.includes(sum[0].toLowerCase())) out.push({ code: "unnecessary_calculation", target: r.id, quote: s, certainty: "deterministic" });
      if (/\b(perfect for (?:everyone|anyone)|for (?:busy|modern|active) (?:people|professionals|families|moms|women|men)|anyone who (?:loves|wants|needs)|everyone who)\b/i.test(s)) out.push({ code: "generic_audience", target: r.id, quote: s, certainty: "heuristic" });
      if (/^\s*(cut to|close[- ]?up|pan (?:to|across)|zoom (?:in|on)|show the camera|hold (?:it )?up to (?:the )?camera|point the camera|on screen)\b/i.test(s)) out.push({ code: "filming_instruction_in_dialogue", target: r.id, quote: s, certainty: "deterministic" });
      if (/\b(amazing|incredible|game[- ]?chang\w*|obsessed|life[- ]?chang\w*|you won'?t believe|insane|mind[- ]?blowing|unbelievable)\b/i.test(s)) out.push({ code: "artificial_enthusiasm", target: r.id, quote: s, certainty: "heuristic" });
      if (!ctx.testimonySupplied && /\b(i(?:'ve| have) been (?:using|wearing|carrying) (?:this|it) for|i used to (?:struggle|hate|dread)|my (?:husband|wife|kids?|mum|mom|dad|partner) (?:loves?|uses?|swears?)|changed my (?:life|routine|mornings))\b/i.test(s)) out.push({ code: "unsupported_personal_testimony", target: r.id, quote: s, certainty: "deterministic" });
    }
  }
  if (listing >= 2) out.push({ code: "repeated_listing_reference", target: listingAt || "brief", quote: `${listing} references to the listing`, certainty: "deterministic" });
  return out;
}

export const DIALOGUE_FLAG_TEXT: Record<string, (q: string) => string> = {
  robotic_explanation: (q) => `explains the product like a brochure ("${q}"). Say what the creator is doing or looking at.`,
  consecutive_specs: (q) => `strings figures together ("${q}") with no situation. Keep the one that answers the viewer's question.`,
  repeated_listing_reference: (q) => `keeps pointing back at the listing (${q}). Attribute once, then talk about what is on screen.`,
  unnecessary_calculation: (q) => `does arithmetic aloud ("${q}") that no supplied fact states. Show it or leave it out.`,
  generic_audience: (q) => `describes the audience in general terms ("${q}"). Start from a situation instead.`,
  filming_instruction_in_dialogue: (q) => `reads like a filming instruction ("${q}"). Move it to the shot list.`,
  artificial_enthusiasm: (q) => `uses enthusiasm that reads as put on ("${q}").`,
  example_contamination: (q) => `borrows from a worked example it was shown (${q}).`,
  unsupported_personal_testimony: (q) => `claims a personal experience ("${q}") nobody supplied.`,
};
export const dialogueFlags = (rows: readonly DialogueRow[], ctx: DialogueCtx = {}): Flag[] =>
  dialogueFindings(rows, ctx).map((f) => flag(f.code, f.code === "unsupported_personal_testimony" ? "block" : "review", f.target, f.quote));

registerCreativeFlags(DIALOGUE_FLAG_TEXT);
