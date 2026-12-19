import type { ClaimRecord } from "../claims.js";
import type { BriefInput } from "../schema.js";
import type { Derived } from "./derive.js";
import { inferKind } from "../techniques.js";

export type Signals = Record<string, number>;

const supported = (c: ClaimRecord) => c.status === "verified" || c.status === "customer_supplied";
/** Units that measure a physical amount. Hours and days are durations: they can be read out but not poured, measured or filmed in a short take. */
const PHYSICAL_UNIT = /\b\d+(?:\.\d+)?\s?(?:ml|millilit(?:re|er)s?|l|lit(?:re|er)s?|g|grams?|kg|oz|ounces?|washes|loads|uses|servings|portions|sheets|pieces|applications)\b/i;
const ANY_MEASURE = /\b\d+(?:\.\d+)?\s?(?:v|volts?|ah|mah|nm|rpm|w|watts?|mm|cm|m|inch(?:es)?|ml|l|litres?|liters?|g|kg|mg|oz|gsm|%|hz|db|hours?|hrs?|minutes?|mins?|days?|weeks?|months?|gb|mb|fps|mp|x)\b|\b\d+\s?x\s?\d+/i;
const ACTION_WORD = /\b(pour|fold|fit|hold|holds|stick|attach|measure|drive|drill|cut|cast|casts|sink|sinks|float|swim|spin|roll|lock|clip|mount|install|charge|plug|brew|mix|zip|expand|expands|stretch|wear|slide|turn|open|close|press|lift|carry(?!-on)|pack|import|export|sync|create|edit|share)\b/i;
/** How strongly a word list shows up: one mention is a weak but real signal (2), two a decent one (3), three or more a strong one (4). */
const has = (re: RegExp, t: string) => { const n = (t.match(new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g")) ?? []).length; return n ? n + 1 : 0; };

/** What the product's own verified facts make possible. Deterministic. Strength 0-4. */
export function extractSignals(ledger: readonly ClaimRecord[], derived: readonly Derived[], input: Pick<BriefInput, "competitors" | "notes" | "url" | "price"> & { product_name?: string; offer?: string }, interesting: readonly string[] = []): Signals {
  const ok = ledger.filter(supported);
  // One wording per fact: the quote when there is one. The statement and its quote say the same thing and must not count twice.
  const text = ok.map((c) => c.evidence.quote || c.statement).join(" ");
  const s: Signals = {};
  const put = (k: string, n: number) => { if (n > 0) s[k] = Math.min(4, n); };
  const factTexts = ok.map((c) => c.evidence.quote || c.statement);
  // A consumable amount (a dose, a count of washes or servings). Durations such as "in 4 weeks" are not an amount you can show.
  put("quantity", ok.filter((c) => (c.kinds.includes("dose") || c.kinds.includes("quantity")) && PHYSICAL_UNIT.test(`${c.statement} ${c.evidence.quote}`)).length * 2);
  put("capacity", factTexts.filter((t) => PHYSICAL_UNIT.test(t) && /\b(holds?|capacity|bottle|pack|tub|jar|container|size|up to)\b/i.test(t)).length * 2);
  put("measured", factTexts.filter((t) => ANY_MEASURE.test(t)).length);
  const content = ok.filter((c) => !c.kinds.some((k) => k === "price" || k === "availability")).length;
  // One supported fact is an identity line, not a basis for a framework. Everything stays closed except the honest fallback.
  put("thin", content < 2 ? 4 : 0);
  put("rich_facts", content >= 8 ? 4 : content >= 6 ? 3 : content >= 4 ? 2 : 0);
  put("derivable", derived.length ? 4 : 0);
  put("price", ok.some((c) => c.kinds.includes("price")) || input.price ? 3 : 0);
  put("condition", has(/\b(septic|grey water|gray water|vegan|halal|kosher|gluten|allerg\w*|sensitive|hypoallergenic|fragrance[- ]free|non-?toxic|front and top|top loader|front loader|compatible|suitable for|child|kids?|baby|rural|tank|dairy[- ]free|nut[- ]free|cruelty[- ]free)\b/i, text));
  put("visual", has(/\b(texture|colou?rs?|shade|finish|pattern|fabric|label|gloss|matte|shine|foam|transparent|clear|pocket|shoulders?|sleeves?|hood|collar|zip|strap|wheels?|handle|lid|dial|screen|button|clasp|hinge|chuck|ring|switch|light|dropper|pump|nozzle|spout|base|shell|case|ridges?|maze|fit|shape|cut)\b/i, text));
  put("constraint", has(/\b(fit|fits|pocket|bag|drawer|small|pack|carry|travel|compact|fold|storage|capacity|size|weight|dimension)\b/i, text));
  put("steps", has(/\b(step|assemble|attach|mount|install|pour|apply|press|plug|insert|fold|measure|dose)\b/i, text));
  // Functional options a viewer could choose between. Colour, scent and flavour are taste, not a comparison.
  // Options need at least two different kinds ("sizes" and "speeds"); one word repeated is one option, not a choice.
  const kinds = new Set((text.toLowerCase().match(/\b(sizes?|variants?|models?|options?|modes?|plans?|tiers?|speeds?|settings?)\b/g) ?? []).map((w) => w.replace(/s$/, "")));
  put("variants", kinds.size >= 2 ? 3 : 0);
  put("placement", has(/\b(mount|clamp|desk|shelf|counter|wall|stand|bench|kitchen|bathroom|laundry|sink|drawer|machine)\b/i, text));
  // Something the camera could run end to end: an action in the facts, a consumable amount, or a physical or on-screen product with enough facts to use.
  const kind = inferKind(`${input.product_name ?? ""} ${text}`);
  // Words that are part of the product's own name ("drill", "case") describe what it is, not something to film.
  const nameTokens = (input.product_name ?? "").toLowerCase().match(/[a-z]{3,}/g) ?? [];
  const actionText = nameTokens.reduce((t, w) => t.replace(new RegExp(`\\b${w}s?\\b`, "gi"), " "), text);
  const actions = new Set((actionText.toLowerCase().match(new RegExp(ACTION_WORD.source, "gi")) ?? []));
  put("observable_result", actions.size >= 2 || (actions.size >= 1 && content >= 3) || s.quantity ? 3 : kind !== "service" && ((s.visual ?? 0) >= 2 || s.capacity) ? 2 : 0);
  put("ingredients", ok.filter((c) => c.kinds.includes("ingredient")).length * 2);
  // Signals used by research batch 002. Each is a plain lexical reading of the SUPPORTED facts or the customer's own notes; none is a claim.
  put("sensory", has(/\b(scent|fragrance|aroma|flavou?r|taste|texture|sound|quiet|soft|smooth|crunch\w*|creamy|sweet|salty|finish|feel)\b/i, text));
  put("reset_work", has(/\b(clean(?:ing)?|rins\w*|wash(?:able)?|dishwasher|empty|refill|reset|residue|wipe|dispos\w+|unload|descale|care instructions?|detach(?:able)?|removable|replaceable)\b/i, text));
  const COUNT_WORD = "\\d+|two|three|four|five|six|seven|eight|nine|ten|twelve";
  put("finite_count", new RegExp(`\\b(?:set|pack|kit|box|bundle|pair|bag)s? of (?:${COUNT_WORD})\\b|\\b(?:comes with|includes) (?:${COUNT_WORD})\\b|\\b(?:${COUNT_WORD}) (?:pieces|parts|items|tools|bits|dividers|ingredients|modes|tabs|cards|slots|compartments|hooks|clips|bags|toothbrushes|stones|boxes|tubs|plugs)\\b`, "i").test(text) ? 3 : 0);
  put("small_visible", has(/\b(tag|reflective|badge|pin|marker|charm|tracker|collar|bead|stud|clasp|engraved|etched|notch|dial|buckle)\b/i, text));
  put("audible", has(/\b(?:click(?:s|ed|ing|y)?|snap(?:s|ped|ping)?(?!-on)|rattl(?:e|es|ing)|whistl(?:e|es|ing)|beep(?:s|ed|ing)?|buzz(?:es|ed|ing)?|chime(?:s|d)?|squeak(?:s|y|ing)?|crunch(?:y|es|ing)?|pop(?:s|ped|ping)|ratchet(?:s|ing)?)\b|\bsounds?\b/i, text));
  put("moving_path", has(/\b(cast|swing|spin|roll|bounce|throw|fly|glide|swim|rope|hoop|arc|pendulum|slide|rotate|spool|wind|reel|trajectory|orbit)\w*\b/i, text));
  put("modes", (() => { const kinds2 = new Set((text.toLowerCase().match(/\b(modes?|settings?|levels?|speeds?|presets?|profiles?|programmes?|programs?)\b/g) ?? []).map((w) => w.replace(/s$/, ""))); const counted = /\b(?:two|three|four|five|six|seven|eight|\d+)\s+(?:\w+\s+)?(?:modes?|settings?|levels?|speeds?|presets?|programmes?|programs?)\b|\b(?:presets?|modes?|settings?) (?:for|of) (?:two|three|four|five|six|seven|eight|\d+)\b/i.test(text); return counted ? 3 : kinds2.size >= 1 && /\b(?:high|low|medium|eco|auto|pulse|mode)\b/i.test(text) ? 2 : 0; })());
  put("beginner", has(/\b(beginners?|starter|first[- ]time|learn\w*|practice|trainer|intro\w*|novices?)\b/i, text));
  // Customer-supplied history: only what the customer wrote in the notes counts. A product page cannot supply a delay or a routine.
  // Signals read for Batch 003. Each is a plain lexical reading of the supplied facts or the customer's own offer; none is a claim, and none is used by any
  // binding or by the first twenty worked examples, so they change nothing that was selected before.
  put("offer_terms", input.offer?.trim() ? 3 : 0);
  put("sizing", has(/\b(size chart|sizes?\b[^.]{0,30}\d|one size|waist|inseam|chest|head circumference|cuff|xs|xxl|petite|oversized)\b/i, text));
  put("service_process", has(/\b(book(?:ing|ed)?|appointments?|quotes?|technicians?|crew|visits?|sessions?|lessons?|consultations?|monthly report|subscription|call-out|bookkeeper|tutors?|walkers?|rounds)\b/i, text));
  put("spec_dense", factTexts.filter((t) => ANY_MEASURE.test(t)).length >= 4 ? 3 : 0);
  put("delay_record", /\b(waited|a wait of|days? without|out of action|downtime|repair took|delay)\b/i.test(input.notes ?? "") ? 3 : 0);
  put("recurring_use", /\b(every (?:day|morning|evening|night|weekend|week)|daily|each (?:morning|evening|night)|weekly|regularly|routine|every time)\b/i.test(input.notes ?? "") ? 3 : 0);
  // Taste or fit options a viewer could choose between (colours, fonts, widths, flavours, sizes). Unlike "variants", these are
  // preference choices: the research's choice technique is about exactly this. Needs a count or a choose/available cue.
  const dims = new Set((text.toLowerCase().match(/\b(colou?rs?|colou?rways?|finish(?:es)?|fonts?|widths?|lengths?|sizes?|flavou?rs?|scents?|patterns?|styles?|shades?|models?|editions?|materials?)\b/g) ?? []).map((w) => w.replace(/(?:es|s)$/, "").replace(/colou?r.*/, "color").replace(/flavou?r/, "flavor")));
  const cue = /\b(?:choose|choice|pick|available in|comes? in|options?|select|from (?:one of )?(?:two|three|four|five|six|seven|eight|nine|ten|twelve|\d+))\b|\b(?:two|three|four|five|six|seven|eight|nine|ten|twelve|\d+)\s+(?:colou?rs?|colou?rways?|fonts?|widths?|sizes?|flavou?rs?|scents?|models?|styles?|shades?|finish(?:es)?|lengths?)\b/i.test(text);
  const listed = /\b(?:available|comes?|choose from|choose)\s+in\s+[^.]*?(?:,|\band\b|\bor\b)/i.test(text);
  if (listed) dims.add("option");
  put("choice_options", (cue || listed) && dims.size >= 1 ? Math.min(4, 1 + dims.size) : 0);
  // Directions with a quantity or time in them ("use 2 to 3 drops", "steep 12 to 18 hours"): an instruction with a dependency a viewer could follow.
  put("instruction", has(/\b(?:use|apply|steep|brew|fill|add|mix|shake|press|hold|insert|attach|clip|fold|twist|rinse|charge|plug|pour|spray|stir|wipe|scan|expand)\b[^.]{0,40}\b(?:\d+|one|two|three|four|five|minutes?|hours?|seconds?|drops?|times|daily|morning|night|first|then|before|after|top|bottom)\b/i, text));
  put("surprising", interesting.length * 2);
  put("user_comparison", input.competitors?.trim() ? 4 : 0);
  put("supplied_before_after", /before and after|before\/after|transformation|results? photos?/i.test(input.notes ?? "") ? 4 : 0);
  put("stated_myth", /\bmyths?\b|common belief|people (?:think|say|believe)/i.test(input.notes ?? "") ? 3 : 0);
  put("user_alt_use", /\balso (?:use|used?) (?:it |them |this )?(?:for|to|as|on)\b|other uses?|alternative use/i.test(input.notes ?? "") ? 3 : 0);
  return s;
}
