import { copiedExample, copiedOpening } from "./writing.js";
import { interpretationIssues, type ClaimRecord } from "./claims.js";
import type { Beat, BriefInput, Hook, Shot } from "./schema.js";
import type { z } from "zod";
import { scriptWords, wordCount, wordRange, type Issue } from "./checks.js";

type BeatT = z.infer<typeof Beat>;
type HookT = z.infer<typeof Hook>;
type ShotT = z.infer<typeof Shot>;
type Input = Pick<BriefInput, "url" | "product_info" | "offer" | "notes" | "must_say" | "price" | "product_name" | "brand" | "category">;

/**
 * Craft checks that go beyond length and timing: paraphrased repetition, CTAs
 * with no supported destination, internal notes leaking into dialogue, hooks
 * with no filmable payoff, and scripts any other product could reuse.
 *
 * Everything here is deterministic and offline. "Semantic" means lexical
 * semantics (stemming plus a small synonym table), not embeddings, so no paid
 * service is involved. It catches paraphrase of the same words; it cannot
 * judge tone, which still needs a human reading the script aloud.
 */

const STOP = new Set(("a an the and or but so if then than that this these those it its it's i i'm i've i'll i'd me my mine we our you your " +
  "to of in on at by for with from up out off over into as is are was were be been am do does did have has had can could will would " +
  "just really very now not no yes too also all any some more most one two get got going goes go here there what when where which who how " +
  "about again still even ever like okay ok").split(/\s+/));

const SYNONYMS: Record<string, string> = {
  concentrate: "focus", concentration: "focus", attention: "focus",
  purchase: "buy", order: "buy", shop: "buy",
  quiet: "silent", silence: "silent", hush: "silent",
  cheap: "afford", affordable: "afford", price: "cost", pricey: "cost",
  begin: "start", commence: "start", launch: "start",
  tote: "bag", purse: "bag", sack: "bag",
  stick: "stay", hold: "stay", remain: "stay", stays: "stay",
  swap: "switch", change: "switch", replace: "switch", swapped: "switch",
  tiny: "small", little: "small", compact: "small",
  speedy: "fast", quick: "fast", quickly: "fast", rapid: "fast",
  spill: "leak", drip: "leak", seep: "leak",
  clean: "wash", rinse: "wash",
  last: "durable", lasts: "durable", durability: "durable",
};

export function stem(word: string): string {
  let w = word.toLowerCase().replace(/[’']/g, "");
  if (SYNONYMS[w]) return SYNONYMS[w];
  if (w.length > 5 && w.endsWith("ing")) w = w.slice(0, -3);
  else if (w.length > 4 && w.endsWith("ed")) w = w.slice(0, -2);
  else if (w.length > 4 && w.endsWith("ies")) w = w.slice(0, -3) + "y";
  else if (w.length > 3 && w.endsWith("es") && /(ch|sh|ss|x|z)es$/.test(w)) w = w.slice(0, -2);
  else if (w.length > 3 && w.endsWith("s") && !/(ss|us|is)$/.test(w)) w = w.slice(0, -1);
  if (w.length > 4 && w.endsWith("e")) w = w.slice(0, -1);
  return SYNONYMS[w] ?? w;
}

export function contentStems(text: string): Set<string> {
  const out = new Set<string>();
  for (const raw of text.toLowerCase().match(/[a-z0-9][a-z0-9'’-]*/g) ?? []) {
    if (STOP.has(raw) || STOP.has(raw.replace(/[’']/g, ""))) continue;
    out.add(stem(raw));
  }
  return out;
}

const overlap = (a: Set<string>, b: Set<string>) => {
  const inter = [...a].filter(x => b.has(x)).length;
  return { jaccard: inter / Math.max(1, a.size + b.size - inter), containment: inter / Math.max(1, Math.min(a.size, b.size)), shared: inter };
};

/* ---------- 1. repetition, including paraphrase ---------- */

export function checkRepetition(beats: BeatT[]): Issue[] {
  const issues: Issue[] = [];
  const sets = beats.map(b => contentStems(b.says));
  for (let j = 1; j < beats.length; j++)
    for (let i = 0; i < j; i++) {
      if (sets[i].size < 2 || sets[j].size < 2) continue;
      const o = overlap(sets[i], sets[j]);
      // Jaccard catches near-identical wording; containment catches a line folded into a longer one.
      const adjacent = j - i === 1;
      if ((o.jaccard >= 0.6 && o.shared >= 2) || (o.containment >= 0.75 && o.shared >= 2 && (adjacent || o.containment >= 0.9)))
        issues.push({ code: "paraphrase_repeat", message: `Beat ${j + 1} restates beat ${i + 1} in other words ("${beats[j].says}"). Give it a new job: the next action, the payoff or the CTA.` });
    }
  return issues;
}

/* ---------- 2. CTA support and internal notes ---------- */

const INTERNAL_NOTE = /creator to confirm|to be confirmed|\btbc\b|\btbd\b|confirm (with|this|the)|needs? (brand )?confirmation|brand to (confirm|approve)|placeholder|\binsert\b|\bnote:|\[[^\]]*\]|\bcheck with\b/i;
const LINK_CTA = /link in (my |the )?bio|(in|on|from) (my|the|our) bio|bio link|tap (to|the link to) (see|learn|shop|buy|get|find|check|read|view|visit|order)|tap (to )?(shop|buy)|shop now|buy now|swipe up|link below|link in (the )?(comments|description)|use (the )?code|\bcode\s+[A-Z0-9]{3,}\b|\bdiscount\b|% off|limited time|while (stocks?|supplies) last|today only|sale ends|last chance|sell(s|ing)? out|selling (out|fast)|running out|almost gone|going fast|don'?t miss|hurry|act now|grab (yours|one|it) (before|now|today)/i;
const CTA_VERB = /\b(measure|mark|bring|weigh|count|match|tap|shop|buy|order|use|click|go|book|try|start|check|look|search|see|compare|find|visit|get|pick|grab|send|test|tell|comment|save|watch|join|sign|download|read|ask|choose|open|follow)\b/i;

export function checkInternalNotes(beats: BeatT[]): Issue[] {
  return beats.flatMap((b, i) => INTERNAL_NOTE.test(b.says)
    ? [{ code: "internal_note_in_dialogue", message: `Beat ${i + 1} contains an internal note in spoken dialogue ("${b.says}"). Dialogue is spoken words only; put confirmation notes in compliance flags or creator guidance.` }] : []);
}

/** Destination phrases the customer actually supplied. A page URL alone does not place a link in bio. */
function suppliedDestination(input: Input): string {
  return [input.product_info, input.offer, input.notes, input.must_say].filter(Boolean).join(" ").toLowerCase();
}

export function checkCta(beats: BeatT[], input: Input): Issue[] {
  const issues: Issue[] = [];
  if (!beats.length) return issues;
  const supplied = suppliedDestination(input);
  const last = beats.at(-1)!;
  if (!last.says.trim() && last.delivery !== "silence") return issues; // empty_line already covers this
  if (!CTA_VERB.test(last.says) && !/\?\s*$/.test(last.says))
    issues.push({ code: "missing_cta", message: `The closing beat ("${last.says}") gives the viewer no next step. End on one plain action the viewer can take.` });
  beats.forEach((b, i) => {
    const m = b.says.match(LINK_CTA);
    if (!m) return;
    const phrase = m[0].toLowerCase();
    const known = supplied.includes(phrase) || (phrase.includes("bio") && supplied.includes("bio")) ||
      (/shop|buy/.test(phrase) && /\b(shop|store)\b/.test(supplied));
    if (!known)
      issues.push({ code: "unsupported_cta", message: `Beat ${i + 1} says "${m[0]}", but no such destination, code or offer was supplied. Use a plain next step (for example "Search the product name") and flag the destination for the brand.` });
  });
  // A web address the customer never supplied is invented, however plausible it looks.
  const domainRe = /\b[a-z0-9][a-z0-9-]*\.(com|io|co|app|net|org|shop|store|ai|dev)\b/gi;
  const knownText = `${suppliedDestination(input)} ${input.url ?? ""}`.toLowerCase();
  beats.forEach((b, i) => {
    for (const d of b.says.match(domainRe) ?? [])
      if (!knownText.includes(d.toLowerCase())) issues.push({ code: "unsupported_cta", message: `Beat ${i + 1} says the web address "${d}", which the customer did not supply. Use a plain next step instead.` });
  });
  const offerWords = /(\d+\s*%|free (trial|shipping|plan)|discount|offer|coupon)/i;
  beats.forEach((b, i) => {
    const m = b.says.match(offerWords);
    if (m && !suppliedDestination(input).includes(m[0].toLowerCase()) && !(input.product_info ?? "").toLowerCase().includes(m[0].toLowerCase()))
      issues.push({ code: "unsupported_cta", message: `Beat ${i + 1} mentions "${m[0]}", which the customer did not supply.` });
  });
  return issues;
}

/* ---------- 3. compliance rewrites must keep the read natural ---------- */

/** The words a beat can honestly carry: its seconds at 2.2 words per second, with room either side. */
export const beatWordWindow = (b: { start: number; end: number }) => { const goal = (b.end - b.start) * 2.2; return { min: Math.round(goal * 0.8), max: Math.round(goal * 1.35) }; };

/**
 * `flexible` lets a fix restructure its sentence and borrow or give words, as long as the beat still fits its
 * seconds. The caller still checks the whole script's length afterwards.
 */
export function checkRewrite(before: BeatT[], after: BeatT[], input: Input, flexible = false): Issue[] {
  const issues: Issue[] = [];
  if (before.length !== after.length) return [{ code: "rewrite_structure", message: "A review fix must not add or remove beats." }];
  after.forEach((b, i) => {
    const o = before[i];
    if (o.start !== b.start || o.end !== b.end) issues.push({ code: "rewrite_timing", message: `Beat ${i + 1} timing changed during review.` });
    if (o.says === b.says) return;
    if (flexible) {
      const w = beatWordWindow(b), n = wordCount(b.says);
      if (Math.abs(wordCount(o.says) - n) > 3 && (n < w.min || n > w.max))
        issues.push({ code: "rewrite_length", message: `Beat ${i + 1} fix has ${n} words; a ${b.end - b.start}s beat carries ${w.min}-${w.max}.` });
    } else if (Math.abs(wordCount(o.says) - wordCount(b.says)) > 3)
      issues.push({ code: "rewrite_length", message: `Beat ${i + 1} fix changes length by more than 3 words, which breaks the timing.` });
    if (i > 0 && i < after.length - 1 && contentStems(b.says).size > 0) {
      // A fix may swap a claim, but must keep the line's subject so the story still reads.
      const keeps = overlap(contentStems(b.says), contentStems(o.says)).shared + overlap(contentStems(b.says), contentStems(after[i - 1].says)).shared;
      if (!keeps) issues.push({ code: "rewrite_story", message: `Beat ${i + 1} fix shares no subject with the original or the line before it. Keep the same job in the story.` });
    }
  });
  const hadCta = CTA_VERB.test(before.at(-1)?.says ?? "");
  const lastAfter = after.at(-1)?.says ?? "";
  if (hadCta && !CTA_VERB.test(lastAfter))
    issues.push({ code: "rewrite_cta_lost", message: `Review replaced the closing call to action with "${lastAfter}". Keep one clear next step in the last beat.` });
  const beforeCodes = new Set([...checkRepetition(before), ...checkInternalNotes(before), ...checkCta(before, input)].map(x => `${x.code}:${x.message}`));
  for (const x of [...checkRepetition(after), ...checkInternalNotes(after), ...checkCta(after, input)])
    if (!beforeCodes.has(`${x.code}:${x.message}`)) issues.push(x);
  return issues;
}

/* ---------- 4. hooks need a payoff the creator can show ---------- */

const ACTION_VERBS = new Set(("hold show press pour open fold pack place put tap type scroll apply pat chop turn flip drop plug walk wear compare measure pick lift pull " +
  "unzip zip slide fill sit toggle switch click send rinse spray point stack drag swipe add film record cover wince react brush rub squeeze stir wipe tilt shake lock " +
  "unlock load unload stuff tuck carry grab reach look glance gesture nod smile say speak read write draw sketch cut slice cook pour mix tear peel stretch bend " +
  "lower raise slip insert roll unroll wrap snap fit dip soak swirl sip serve plate heat boil bake wash dry sort tidy organise organize log sign tick check count top "+
  "step enter pass scan paste copy select choose set start enter name invite create fumble struggle try test line stand lean lay hang clip strap sling throw toss").split(" "));

/** Plain stemming for verbs: no synonym table, so "holding" stays a verb. */
function verbStem(w: string): string {
  w = w.toLowerCase();
  if (w.endsWith("ing") && w.length > 5) { w = w.slice(0, -3); if (/(.)\1$/.test(w)) w = w.slice(0, -1); }
  else if (w.endsWith("ied")) w = w.slice(0, -3) + "y";
  else if (w.endsWith("ed") && w.length > 4) { w = w.slice(0, -2); if (/(.)\1$/.test(w)) w = w.slice(0, -1); }
  else if (w.endsWith("es") && w.length > 4 && /(ch|sh|ss|x|z|o)es$/.test(w)) w = w.slice(0, -2);
  else if (w.endsWith("s") && !w.endsWith("ss") && w.length > 3) w = w.slice(0, -1);
  return w;
}
export const hasAction = (text: string) => (text.toLowerCase().match(/[a-z]+/g) ?? []).some(w => ACTION_VERBS.has(w) || ACTION_VERBS.has(verbStem(w)) || ACTION_VERBS.has(verbStem(w) + "e"));
const UNFILMABLE = /\b(imagine|feel(s|ing)? (the|your)|in (my|your|their) (head|mind)|inner|deep down)\b/i;
const UNPROVABLE: [RegExp, string][] = [
  [/(?=[\s\S]*\b(noise|anc|cancel\w*|ear cups?|ear ?buds?|headphones?)\b)[\s\S]*(\bmic\b|microphone|phone (records|picks up)|recorded? (on|by) (my|the) phone)[\s\S]*/i, "a phone microphone outside the ear cups cannot capture what the wearer hears"],
  [/(long[- ]term|over (weeks|months)|after \d+ (days|weeks|months)|overnight results?)/i, "a single take cannot prove a result over time"],
];
const GENERIC_HOOK_TERMS = new Set(["watch", "see", "look", "test", "try", "review", "need", "want", "good", "great", "best", "know", "think", "tell", "wait", "happen", "why", "what"]);

export function checkHookPayoffs(hooks: HookT[], beats: BeatT[], shots: ShotT[], visualProof = ""): Issue[] {
  const issues: Issue[] = [];
  const body = contentStems([...beats.slice(1).map(b => `${b.says} ${b.camera} ${b.broll}`), ...shots.map(s => `${s.purpose} ${s.action}`), visualProof].join(" "));
  const bodyActions = [...beats.slice(1).map(b => b.camera), ...shots.map(s => s.action)].some(hasAction);
  hooks.forEach((h, i) => {
    if (!hasAction(h.camera)) issues.push({ code: "hook_no_demo", message: `Hook ${i + 1}'s first frame shows no action the creator can perform ("${h.camera}"). Describe what the hands or body do.` });
    if (UNFILMABLE.test(h.camera) || UNFILMABLE.test(h.says)) issues.push({ code: "hook_unfilmable", message: `Hook ${i + 1} depends on something the camera cannot capture.` });
    const bad = UNPROVABLE.find(([re]) => re.test(h.camera) || re.test(h.says));
    if (bad) issues.push({ code: "hook_unprovable", message: `Hook ${i + 1}: ${bad[1]}. Narrow the promise to what the camera can show.` });
    const key = [...contentStems(`${h.says} ${h.camera}`)].filter(t => !GENERIC_HOOK_TERMS.has(t));
    const hit = key.filter(t => body.has(t));
    if (key.length && hit.length < 2 && !(hit.length === 1 && key.length <= 3))
      issues.push({ code: "hook_no_payoff", message: `Hook ${i + 1} ("${h.says}") has no matching payoff in the body. Shots or beats must show what the hook promises.` });
  });
  if (!bodyActions) issues.push({ code: "hook_no_demo", message: "The body shows no action the creator performs, so no hook can pay off." });
  for (const [re, why] of UNPROVABLE) {
    const text = [visualProof, ...shots.map(s => `${s.purpose} ${s.action}`), ...beats.map(b => b.camera)].join(" ");
    if (re.test(text) && re === UNPROVABLE[0][0])
      issues.push({ code: "proof_unprovable", message: `Visual proof: ${why}. Show the creator's reaction and the control being used, and state what the footage cannot prove.` });
  }
  return issues;
}

/* ---------- 5. generic scripts ---------- */

const TEMPLATE_PHRASES = [
  /couldn'?t (focus|think) at all/i, /works? (like|so) (magic|well)/i, /so (good|easy)/i, /perfect for (everyday|any)/i,
  /i('ve| have) been (using|loving)/i, /you (need|have) to try/i, /life[- ]?changing/i, /everything you need/i, /\bquality you can feel\b/i,
  /does what it says/i, /exactly what i needed/i, /fits (right )?into my (life|routine)/i, /for (busy|everyday) (people|professionals|life)/i,
];

export type Specifics = { name?: string; brand?: string; category?: string; facts?: string[]; proof?: string; ledger?: ClaimRecord[] };

/** Words that belong to this product: its name, brand and supported facts. Category words alone don't count. */
export function productVocabulary(s: Specifics): Set<string> {
  const v = new Set<string>();
  for (const t of [s.name, s.brand, ...(s.facts ?? []), s.proof])
    for (const w of contentStems(t ?? "")) v.add(w);
  return v;
}

export function checkGenericScript(beats: BeatT[], s: Specifics): Issue[] {
  const issues: Issue[] = [];
  const dialogue = beats.map(b => b.says).join(" ");
  const vocab = productVocabulary(s);
  const named = new Set([...contentStems(`${s.name ?? ""} ${s.brand ?? ""}`)]);
  const used = [...contentStems(dialogue)].filter(w => vocab.has(w));
  const middle = beats.slice(1, -1);
  const specificMiddle = middle.filter(b => [...contentStems(b.says)].some(w => vocab.has(w))).length;
  const template = TEMPLATE_PHRASES.filter(re => re.test(dialogue));
  if (used.length < 3)
    issues.push({ code: "generic_script", message: `Only ${used.length} product-specific word(s) in the dialogue. A script another product could reuse unchanged needs this product's own actions, parts and facts.` });
  if (middle.length >= 2 && specificMiddle / middle.length < 0.5)
    issues.push({ code: "generic_script", message: `Fewer than half of the middle beats mention anything specific to this product. Name the part, setting or action the camera shows.` });
  if (named.size && !beats.some(b => [...contentStems(b.says)].some(w => named.has(w))))
    issues.push({ code: "generic_script", message: `The product is never named in the dialogue.` });
  if (template.length >= 1)
    issues.push({ code: "generic_script", message: `Stock phrase in the dialogue ("${dialogue.match(template[0])![0]}"). Replace it with a detail only this creator and product would have.` });
  return issues;
}

/** Everything the script stage must satisfy, in one place so the pipeline, the studio review and the evals agree. */
export function craftIssues(args: {
  beats: BeatT[]; hooks: HookT[]; shots: ShotT[]; input: Input; specifics: Specifics;
}): Issue[] {
  return [
    ...(copiedExample(args.beats.map(b => b.says), args.input.must_say) || args.hooks.some(h => copiedOpening(h.says, args.input.must_say))
      ? [{ code: "example_copy", message: "The take repeats a writing example. Use fresh wording and only this product's evidence." }]
      : []),
    ...checkRepetition(args.beats),
    ...checkInternalNotes(args.beats),
    ...checkCta(args.beats, args.input),
    ...checkHookPayoffs(args.hooks, args.beats, args.shots, args.specifics.proof ?? ""),
    ...checkGenericScript(args.beats, args.specifics),
    ...checkDialogueClaims(args.beats, args.specifics.facts ?? []),
    ...checkInventions(args.beats, args.input),
    ...interpretationIssues(args.beats, args.specifics.ledger),
  ];
}

/* ---------- unsupported product claims and review-fix resolution ---------- */

const NUM_WORDS: Record<string, string> = { one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9", ten: "10", eleven: "11", twelve: "12", fifteen: "15", twenty: "20", thirty: "30", forty: "40", fifty: "50", sixty: "60", hundred: "100" };
const ABSOLUTE = /\b(always|never|everyone|everything|guarantee[sd]?|perfect(ly)?|flawless(ly)?|100%|zero|instantly|all[- ]day|best|clinically|proven|cures?|heals?|dermatologist|better than|no (mess|spill|leaks?|stains?|residue|sticky \w+|sliding|cleanup))\b/gi;
/** Result claims. Each is supported only if the facts mention one of the "needs" stems. */
const RESULT_CLAIMS: [RegExp, string[]][] = [
  [/stays? put|won'?t slide|doesn'?t slide|no sliding|stays? in place/i, ["slip", "grip", "rubber", "anti", "nonslip", "stay"]],
  [/nothing spills?|doesn'?t leak|won'?t leak|no leaks?|never leaks?|leak[- ]?proof/i, ["leak", "spill"]],
  [/dries fast|dry fast|stays? dry|quick[- ]dry/i, ["dry", "quick"]],
  [/soaks? in (fast|quickly)|absorbs? (fast|quickly)|gone in seconds|sinks? in fast/i, ["absorb", "fast"]],
  [/blocks? (out )?(all |the )?noise|cancels? (the )?noise|silences?/i, ["cancel", "anc", "noise"]],
  [/keeps? (drinks? |it )?(hot|cold)/i, ["hot", "cold", "insulat", "vacuum"]],
];
const ONES: Record<string, number> = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
const TENS: Record<string, number> = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
/** "one hundred forty-nine" becomes "149". Plain digits pass through. */
const normNums = (t: string) => {
  const words = t.toLowerCase().split(/(\s+|-)/);
  const out: string[] = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (!(w in ONES) && !(w in TENS) && w !== "hundred") { out.push(w); continue; }
    let total = 0, current = 0, j = i;
    for (; j < words.length; j++) {
      const x = words[j];
      if (/^(\s+|-)$/.test(x)) { if (j + 1 < words.length && (words[j + 1] in ONES || words[j + 1] in TENS || words[j + 1] === "hundred")) continue; break; }
      if (x in ONES) current += ONES[x];
      else if (x in TENS) current += TENS[x];
      else if (x === "hundred") current = Math.max(current, 1) * 100;
      else break;
    }
    total += current;
    out.push(String(total));
    i = j - 1;
  }
  return out.join("");
};

/** Claims in a spoken line that no supplied fact supports. Deliberately conservative and lexical, so it flags for review rather than approving. */
export function unsupportedClaims(line: string, facts: string[]): string[] {
  return [...new Set([...unsupportedClaimsBase(line, facts), ...outcomeClaims(line, facts)])];
}

function unsupportedClaimsBase(line: string, facts: string[]): string[] {
  const factText = normNums(facts.join(" "));
  const factStems = contentStems(facts.join(" "));
  const out = new Set<string>();
  // A question makes no claim. Only statements are checked for absolutes and results.
  const statements = (line.match(/[^.!?]+[.!?]?/g) ?? []).filter((x) => x.trim() && !x.trim().endsWith("?")).join(" ");
  for (const a of statements.match(ABSOLUTE) ?? []) if (!factText.includes(a.toLowerCase())) out.add(a.toLowerCase());
  for (const [re, needs] of RESULT_CLAIMS) {
    const m = statements.match(re);
    if (m && !needs.some((n) => [...factStems].some((f) => f.startsWith(n)))) out.add(m[0].toLowerCase());
  }
  const spoken = normNums(line);
  for (const m of spoken.matchAll(/\b(\d+(?:\.\d+)?)\s?(%|hours?|hrs?|days?|minutes?|mins?|seconds?|oz|ml|inch(?:es)?|lbs?|kg|g|dollars?)?\b/g)) {
    const [whole, n, unit] = m;
    if (!unit && Number(n) < 13) continue; // "one hand", "three steps" are not product numbers
    if (!new RegExp(`(?<![\\d.])${n}(\\.0+)?(?![\\d])`).test(factText)) out.add(whole.trim());
  }
  const dollars = spoken.match(/\$\s?(\d+(?:\.\d+)?)/);
  if (dollars && !factText.includes(dollars[1])) out.add(`$${dollars[1]}`);
  return [...out];
}

export function checkDialogueClaims(beats: BeatT[], facts: string[]): Issue[] {
  return beats.flatMap((b, i) => {
    const bad = unsupportedClaims(b.says, facts);
    return bad.length ? [{ code: "unsupported_claim", message: `Beat ${i + 1} says ${bad.map((x) => `"${x}"`).join(", ")}, which no supplied fact supports. Say what the creator does or sees instead, or ask a question.` }] : [];
  });
}

/**
 * A review fix has to solve the problem it was raised for. It fails if the flagged claim is still there,
 * if it adds a new unsupported claim, or if it only changes punctuation.
 */
export function checkFixResolves(original: string, replacement: string, facts: string[], beatNo: number): Issue[] {
  const issues: Issue[] = [];
  const before = unsupportedClaims(original, facts);
  const after = unsupportedClaims(replacement, facts);
  const kept = after.filter((x) => before.includes(x));
  if (kept.length) issues.push({ code: "fix_unresolved", message: `Beat ${beatNo} fix still says ${kept.map((x) => `"${x}"`).join(", ")}. Remove it or turn it into an on-camera test.` });
  const added = after.filter((x) => !before.includes(x));
  if (added.length) issues.push({ code: "fix_new_claim", message: `Beat ${beatNo} fix adds ${added.map((x) => `"${x}"`).join(", ")}, which no supplied fact supports.` });
  const o = contentStems(original), r = contentStems(replacement);
  if (o.size && r.size && overlap(o, r).jaccard > 0.95) issues.push({ code: "fix_unchanged", message: `Beat ${beatNo} fix doesn't change the wording that was flagged.` });
  if (!replacement.trim()) issues.push({ code: "fix_empty", message: `Beat ${beatNo} fix is empty. Replace the line with real dialogue.` });
  return issues;
}

/* ---------- applying review fixes safely ---------- */

export type Fix = { beat_index: number; problem: string; replacement_says: string };

/**
 * Apply review fixes one at a time. A fix is accepted only if it resolves its problem, keeps the beat's timing
 * and job, keeps the closing CTA, adds no unsupported claim or internal note, and leaves the script inside the
 * accepted word range (or no further from it than before). Rejected fixes are returned with the reasons, so the
 * model can be asked again and, if it never gets there, the original line is kept and flagged for a person.
 */
export function evaluateFixes(beats: BeatT[], fixes: Fix[], input: Input, facts: string[], seconds: number) {
  const { min, max } = wordRange(seconds);
  const accepted: Fix[] = [];
  const rejected: { fix: Fix; issues: Issue[] }[] = [];
  let working = beats.map((b) => ({ ...b }));
  const seen = new Set<number>();
  const distance = (w: number) => (w < min ? min - w : w > max ? w - max : 0);
  for (const fix of fixes) {
    const n = fix.beat_index + 1;
    if (!working[fix.beat_index] || seen.has(fix.beat_index)) {
      rejected.push({ fix, issues: [{ code: "fix_index", message: "Use a real zero-based beat index and at most one fix per beat." }] });
      continue;
    }
    seen.add(fix.beat_index);
    if (fix.beat_index === 0) continue; // the lead hook is never rewritten silently; the pipeline reports it
    if (fix.replacement_says.trim() === working[fix.beat_index].says.trim()) continue; // a no-op fix changes nothing and needs no verdict
    const candidate = working.map((b, i) => (i === fix.beat_index ? { ...b, says: fix.replacement_says.trim() } : b));
    const issues = [
      ...checkFixResolves(working[fix.beat_index].says, candidate[fix.beat_index].says, facts, n),
      ...checkRewrite(working, candidate, input, true),
    ];
    const before = scriptWords(working), after = scriptWords(candidate);
    if (distance(after) > 0 && distance(after) >= distance(before) && after !== before)
      issues.push({ code: "review_length", message: `Beat ${n} fix leaves the script at ${after} spoken words; it must stay within ${min}-${max}. Keep the replacement close to the original length.` });
    if (issues.length) rejected.push({ fix, issues });
    else { accepted.push(fix); working = candidate; }
  }
  const unresolved = checkDialogueClaims(working, facts).filter((i) => !/^Beat 1 /.test(i.message));
  return {
    accepted, rejected, unresolved, beats: working,
    issues: [...rejected.flatMap((r) => r.issues), ...unresolved.map((u) => ({ ...u, code: "claim_unfixed", message: `${u.message} Add a fix for it.` }))],
  };
}


/* ---------- outcomes: a question or a test is honest; a stated result needs evidence ---------- */

const SPLIT_SENTENCES = (t: string) => (t.match(/[^.!?]+[.!?]?/g) ?? []).map((x) => x.trim()).filter(Boolean);
/** Framing that promises a test and leaves the result to the footage. */
const HONEST_TEST = /^(watch|let'?s (see|find out|check|test|try)|let me (see|check|show|try)|see (if|whether|how)|check (if|whether)|find out|i'?ll (see|check|find out|test|try|show|pull|press|put|slide)|we'?ll see|here'?s (the|my) test)\b|\b(if|whether|i wonder|let'?s see)\b/i;
const PRESENT_OUTCOME = "fits|slides|stays|sorts|lasts|survives|folds up";
const PAST_OUTCOME = "fit|slid|stayed|sorted|went|landed|lasted|survived|poured|packed|carried";
const OUTCOME_SUBJECT = "(?:it|this|that|they|these|those|the [a-z]+)(?: (?:still|also|just|easily|already|perfectly|really|actually|even))?";
const OUTCOME_PRESENT = new RegExp(`\\b(?:${OUTCOME_SUBJECT}) (?:${PRESENT_OUTCOME})\\b`, "i");
const OUTCOME_PAST_SUBJECT = "(?:it|this|that|they|these|those)(?: (?:still|also|just|easily|already|perfectly|really|actually|even))?";
const OUTCOME_PAST = new RegExp(`\\b(?:${OUTCOME_PAST_SUBJECT}) (?:${PAST_OUTCOME})\\b`, "i");
const OUTCOME_WITHOUT = /\bwithout (bulging|leaking|slipping|sliding|spilling|tangling|bunching|wrinkling|creasing|sticking|lagging|slowing|breaking|cracking|squashing)\b/i;
const OUTCOME_SIZE = /\btakes? up (half|most|a lot|less|more|barely|hardly)\b|\b(barely|hardly) (takes?|fits?|weighs?|notice)/i;

/**
 * Sentences that state what the product DID or DOES on camera as a fact the footage hasn't earned yet.
 * Questions, "let's see if..." and "watch it..." framing are honest tests and are never flagged.
 * A present-tense outcome is accepted only when a supplied fact mentions that behaviour; a past-tense
 * result ("it sorted into Food") is a scripted test result and is always flagged.
 */
export function outcomeClaims(line: string, facts: string[]): string[] {
  const factStems = contentStems(facts.join(" "));
  const supported = (verb: string) => [...factStems].some((f) => f === stem(verb) || f.startsWith(stem(verb).slice(0, 4)));
  const out: string[] = [];
  for (const sentence of SPLIT_SENTENCES(line)) {
    if (sentence.endsWith("?") || HONEST_TEST.test(sentence)) continue;
    const past = sentence.match(OUTCOME_PAST);
    // A past-tense result is a scripted test result. It passes only when a fact backs that behaviour and it names no specific outcome.
    if (past && (!supported(past[0].split(" ").at(-1)!) || /\b[a-z]+ [^.]*\b[A-Z][a-z]+/.test(sentence.slice(sentence.toLowerCase().indexOf(past[0].toLowerCase()) + past[0].length)))) { out.push(past[0].toLowerCase()); continue; }
    const present = sentence.match(OUTCOME_PRESENT);
    if (present && !supported(present[0].split(" ").at(-1)!)) { out.push(present[0].toLowerCase()); continue; }
    const wo = sentence.match(OUTCOME_WITHOUT);
    if (wo && !supported(wo[1].replace(/ing$/, ""))) { out.push(wo[0].toLowerCase()); continue; }
    const size = sentence.match(OUTCOME_SIZE);
    if (size) out.push(size[0].toLowerCase());
  }
  return [...new Set(out)];
}

export type LineKind = "question" | "demonstration" | "verified_fact" | "unsupported_result" | "invented_experience" | "neutral";

/** What kind of statement each sentence of a spoken line is. Only the last two kinds below "neutral" must never reach a creator. */
export function classifyLine(line: string, facts: string[], input: Input): { sentence: string; kind: LineKind; detail?: string }[] {
  const known = supplied(input);
  const factStems = contentStems(facts.join(" "));
  return SPLIT_SENTENCES(line).map((sentence) => {
    const exp = sentence.match(EXPERIENCE);
    if (exp && !known.includes(exp[0].toLowerCase())) return { sentence, kind: "invented_experience" as const, detail: exp[0] };
    if (sentence.endsWith("?")) return { sentence, kind: "question" as const };
    for (const re of [TESTIMONIAL, URGENCY, RESULT]) {
      const m = sentence.match(re);
      if (m && !known.includes(m[0].toLowerCase())) return { sentence, kind: "unsupported_result" as const, detail: m[0] };
    }
    const bad = unsupportedClaims(sentence, facts);
    if (bad.length) return { sentence, kind: "unsupported_result" as const, detail: bad.join(", ") };
    if (HONEST_TEST.test(sentence) || (hasAction(sentence) && /^(i|we|watch|now|then|first|next|let)\b/i.test(sentence))) return { sentence, kind: "demonstration" as const };
    const stems = [...contentStems(sentence)];
    if (stems.length >= 2 && stems.filter((x) => factStems.has(x)).length / stems.length >= 0.5) return { sentence, kind: "verified_fact" as const };
    return { sentence, kind: "neutral" as const };
  });
}

/** Notes for the creator: wherever the script asks or sets up a test, the footage must show the real result. */
export function filmTruthNotes(beats: BeatT[]): string[] {
  const notes: string[] = [];
  beats.forEach((b, i) => {
    for (const s of SPLIT_SENTENCES(b.says)) {
      if (s.endsWith("?") || /\b(see if|whether|let'?s see|watch (it|how|if))\b/i.test(s))
        notes.push(`Beat ${i + 1} ("${s}") sets up a test. Film the genuine result in one take, and if it doesn't work out, say so honestly instead of reshooting until it does.`);
    }
  });
  return notes.slice(0, 3);
}

/* ---------- invented experiences, testimonials, urgency and results ---------- */

/** The creator's own past. A brief may only use history the customer supplied; it never invents it. */
const EXPERIENCE = /\b((?:he|she|they|we|i|it|my \w+|the \w+) (?:usually|normally|typically|often|always|constantly|tends? to|keeps?) \w+|i (opened|stared|scrolled|spent|bought|ordered|struggled|wasted|forgot|lost|missed|tried|started|switched|found|noticed|realised|realized|added|dropped|packed|poured|loaded|tested|used|was|were|had|got|went|needed|wanted|kept)\b|my (old|last|previous|usual|favou?rite|current) (\w+)|i used to\b|i('ve| have) (been|always|used|had|tried|owned|worn|carried)\b|i('ve| have) never\b|i always\b|i never\b|every (single )?(day|night|morning|evening|weekend|time|week)\b|most (days|mornings|afternoons|nights|evenings)\b|last (week|month|year|night|summer|winter)\b|for (years|months|weeks)\b|i (love|loved|swear by|can'?t live without)\b|changed my (life|routine|mornings?|mind)|since i (started|got|switched|bought)\b|ever since\b|after (a|\d+|two|three|four|five|six|ten) (days?|weeks?|months?|years?)\b|(a|one) (month|week|year) (ago|later|in)\b|when i (first|bought|got)\b)/i;
const TESTIMONIAL = /\b((customers?|people|everyone|users?|reviewers?|buyers?|shoppers?|fans) (say|says|love|loves|swear|swears|rave|raves|report|reports|tell|trust)|(5|five)[- ]stars?|rated \d|reviews? (say|show|are)|my (friends?|mum|mom|dad|sister|brother|partner|roommate|boss|wife|husband|coworkers?|colleagues?|followers?) (loves?|swears?|says?|told|recommended|asked|noticed|has|have|use|uses)|best[- ]?sell(ing|er)|award[- ]winning|recommended by|trusted by|thousands of|millions of|#1\b|number one\b|viral|tiktok made me)\b/i;
const URGENCY = /\b(only \d+ (left|remaining)|\d+ left\b|back in stock|restock(ed)?|sold out|limited (edition|stock|run|supply|time|offer)|while (it|they|stocks?|supplies) lasts?|ends? (soon|tonight|today|tomorrow|sunday)|this week only|today only|last chance|sell(s|ing)? out|selling (out|fast)|running out|almost gone|going fast|don'?t miss|hurry|act now|before (they|it)('s| is| are)? (gone|sold)|grab (yours|one|it) (before|now|today)|dropping (soon|today))\b/i;
const RESULT = /\b(worked|works) (great|perfectly|beautifully|like a charm|amazingly)|held up (well|great|perfectly)?|lasted (all|through|for)|kept (it|my \w+|the \w+) (hot|cold|dry|safe|clean|fresh)|exactly what i needed|did the job|(never|didn'?t|doesn'?t) (leak(ed)?|slip(ped)?|fail(ed)?|broke|spill(ed)?|stain(ed)?|crack(ed)?)|no (problems|issues|complaints)|(so|really|super|incredibly) (good|easy|comfy|comfortable|soft|light|fast)|blew me away|better than (i|any|my)\b|(huge|big) (difference|upgrade)|game[- ]?chang/i;

/** A person the customer never mentioned ("waking him up", "my husband") is an invented part of the creator's life. */
const PERSON_ALWAYS = /\bmy (husband|wife|partner|boyfriend|girlfriend|fianc[ée]e?|kids?|son|daughter|mum|mom|dad|roommate|flatmate|baby|toddler|boss|friend|neighbou?r)\b/i;
const PRONOUN_PERSON = /\b(him|her|he|she)\b/i;
const MENTIONS_BEING = /\b(dog|dogs|puppy|cat|cats|kitten|pet|pets|kid|kids|child|children|baby|toddler|man|men|woman|women|partner|friend|people|person)\b/i;
export function checkInventedPeople(beats: { says: string }[], input: Input): Issue[] {
  const known = supplied(input);
  const beingSupplied = MENTIONS_BEING.test(known);
  return beats.flatMap((b, i) => {
    const m = b.says.match(PERSON_ALWAYS) ?? (beingSupplied ? null : b.says.match(PRONOUN_PERSON));
    if (!m || known.includes(m[0].toLowerCase())) return [];
    return [{ code: "invented_experience", message: `Line ${i + 1} ("${b.says}") brings in a person ("${m[0]}") the customer never mentioned. Keep the scene to the creator and the product, or ask the question about the viewer.` }];
  });
}

const supplied = (input: Input) => [input.product_info, input.offer, input.notes, input.must_say].filter(Boolean).join(" ").toLowerCase();

function scan(beats: { says: string }[], re: RegExp, code: string, what: string, input: Input): Issue[] {
  const known = supplied(input);
  return beats.flatMap((b, i) => {
    const m = b.says.match(re);
    if (!m || known.includes(m[0].toLowerCase())) return [];
    return [{ code, message: `Line ${i + 1} ("${b.says}") has ${what} ("${m[0]}") that the customer never supplied. Say what the creator does on camera instead, or ask a question.` }];
  });
}

export const checkInventedExperience = (beats: { says: string }[], input: Input) => scan(beats, EXPERIENCE, "invented_experience", "a made-up personal experience", input);
export const checkInventedTestimonials = (beats: { says: string }[], input: Input) => scan(beats, TESTIMONIAL, "invented_testimonial", "a testimonial or social proof", input);
export const checkInventedUrgency = (beats: { says: string }[], input: Input) => scan(beats, URGENCY, "invented_urgency", "urgency or scarcity", input);
export const checkInventedResults = (beats: { says: string }[], input: Input) => scan(beats, RESULT, "invented_result", "a result stated as fact", input);

export function checkInventions(beats: { says: string }[], input: Input): Issue[] {
  return [
    ...checkInventedExperience(beats, input), ...checkInventedTestimonials(beats, input),
    ...checkInventedUrgency(beats, input), ...checkInventedResults(beats, input), ...checkInventedPeople(beats, input),
  ];
}

/* ---------- the 4 S's: subject, stakes, simple, super clear ---------- */

export type FourS = { subject: boolean; stakes: boolean; simple: boolean; superClear: boolean; reasons: string[] };

const syllables = (w: string) => {
  const t = w.toLowerCase().replace(/[^a-z]/g, "");
  if (!t) return 0;
  const groups = t.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "").match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups?.length ?? 1);
};
const PRONOUN_SUBJECT = /^(this|it|these|those|that|they|here)\b/i;
const CONTRAST = /\b(or|vs|versus|instead|without|before|still|but|worth|enough|too)\b/i;
// These cues are a first pass. The reviewer still has to find an actual payoff in the footage.
const QUESTION_TASK = /\b(can|could|will|would|does|do|did|should|why|how|which|where|when|whose|what (?:happens|fits|changes|makes|gets|goes)|stick(?:ing)? out|on the go|in the way|too (?:long|wide|small))\b/i;
const EMPTY_QUESTION = /^(?:what(?:'s| is) (?:this|that|the|a|an)|(?:is|was) (?:this|that|it) (?:a|an|the)|do you (?:see|know|like|want|have) (?:this|that|a|an)|have you seen (?:this|a|the))\b/i;
const FOUR_S_PROBLEM = /\b(slide|slip|leak|spill|stick|sticky|drip|break|fall|lose|lost|miss|late|wait|stuck|messy|heavy|bulky|fit|fits|survive|last|hold|stay|cost|worth|price|loud|noise|tangle|forget)\b/i;

/**
 * Score one hook against the 4 S's with plain, inspectable rules. This is a floor, not a judge of taste:
 * a hook can pass and still be dull, but a hook that fails one is rewritten.
 * @param vocab stems of the product's name, category and supported facts
 */
export function fourS(says: string, vocab: Set<string>): FourS {
  const reasons: string[] = [];
  const words = says.trim().split(/\s+/).filter(Boolean);
  const stems = contentStems(says);
  const named = [...stems].some((t) => vocab.has(t));
  const subject = named || (vocab.size === 0 && !PRONOUN_SUBJECT.test(says.trim()));
  if (!subject) reasons.push("SUBJECT: never names the product or what is being tested, so the viewer can't tell what the video is about");
  const question = /\?\s*$/.test(says.trim());
  const decision = CONTRAST.test(says) || FOUR_S_PROBLEM.test(says);
  const test = question && QUESTION_TASK.test(says) && !EMPTY_QUESTION.test(says.trim());
  const stakes = decision || test;
  if (!stakes) reasons.push("STAKES: show a choice, constraint or test the footage can resolve. Naming an object with a question mark is not enough");
  const syl = words.reduce((n, w) => n + syllables(w), 0);
  const grade = words.length ? 0.39 * words.length + 11.8 * (syl / words.length) - 15.59 : 0;
  const longWords = words.filter((w) => w.replace(/[^a-z]/gi, "").length >= 11 && ![...contentStems(w)].some((t) => vocab.has(t)));
  const simple = grade <= 6 && longWords.length === 0;
  if (!simple) reasons.push(`SIMPLE: reads above a 10-year-old's level (grade ${grade.toFixed(1)}${longWords.length ? `, hard word "${longWords[0]}"` : ""})`);
  const sentences = says.split(/[.!?]+/).map((x) => x.trim()).filter(Boolean).length;
  const dangling = PRONOUN_SUBJECT.test(says.trim()) && !named;
  const oneIdea = sentences <= 1 && (says.match(/[,;:]/g) ?? []).length <= 1 && !/\b(and|but|plus)\b.*\b(and|but|plus)\b/i.test(says) && words.length <= 8;
  const superClear = oneIdea && !dangling;
  if (!superClear) reasons.push(dangling ? "SUPER CLEAR: starts with a pronoun that needs the picture to make sense" : "SUPER CLEAR: carries more than one idea or sentence");
  return { subject, stakes, simple, superClear, reasons };
}

export const fourSPasses = (f: FourS) => f.subject && f.stakes && f.simple && f.superClear;
export const fourSCount = (f: FourS) => [f.subject, f.stakes, f.simple, f.superClear].filter(Boolean).length;

/** Every hook must pass all four S's, name a product word, stay short enough for three seconds, and make no invented claim. */
export function checkFourS(hooks: HookT[], vocab: Set<string>, facts: string[], input: Input): Issue[] {
  const issues: Issue[] = [];
  hooks.forEach((h, i) => {
    if (copiedOpening(h.says, input.must_say)) issues.push({ code: "example_copy", message: `Hook ${i + 1} repeats a writing example. Rewrite it in fresh words.` });
    const f = fourS(h.says, vocab);
    for (const r of f.reasons) issues.push({ code: "four_s", message: `Hook ${i + 1} ("${h.says}") fails the 4 S's. ${r}. Rewrite it, keeping it to 5-7 words (never more than 8).` });
    const bad = unsupportedClaims(h.says, facts);
    if (bad.length) issues.push({ code: "hook_claim", message: `Hook ${i + 1} ("${h.says}") says ${bad.map((x) => `"${x}"`).join(", ")}, which no supplied fact supports. Ask it as a question or describe the test instead.` });
    for (const x of checkInventions([{ says: h.says }], input)) issues.push({ code: "hook_invention", message: `Hook ${i + 1}: ${x.message}` });
  });
  return issues;
}

/** Strongest first by the 4 S's, keeping the model's order among equals. The lead hook is always the best-scoring one. */
export function rankHooks<T extends { says: string }>(hooks: T[], vocab: Set<string>): T[] {
  return hooks.map((h, i) => ({ h, i, s: fourSCount(fourS(h.says, vocab)) }))
    .sort((a, b) => b.s - a.s || a.i - b.i).map((x) => x.h);
}
