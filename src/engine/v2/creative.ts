/**
 * Creative-readiness checks. These are lexical heuristics about writing and filming, so they never claim to prove that a
 * script is good. They find things a person would want to look at, and they decide the "needs creative editing" status.
 */
import { contentStems, hasAction } from "../craft.js";
import { inferKind } from "../techniques.js";
import { classifyKind } from "./kind.js";
import type { Concept } from "./concept.js";
import { flag, type Flag } from "./flags.js";
import { speechMetrics, splitSentences } from "./speech.js";
import { digits, type BeatRow, type ShotRow } from "./checks.js";
import { wordsIn } from "./timing.js";

const GENERIC_STEMS = new Set(["watch", "see", "look", "test", "try", "review", "need", "want", "good", "great", "best", "know", "think", "tell", "wait", "happen", "why", "what", "show", "use", "make", "get", "let", "check", "thing", "way", "one", "two"]);
const stemsOf = (s: string) => contentStems(s);
const overlap = (a: Set<string>, b: Set<string>) => [...a].filter((x) => b.has(x));

/** Things a promise can be about: using or behaving. If the concept promises one, a shot must show it. */
const GROUPS: string[][] = [["cast", "retrieve", "swim", "sink", "float", "glide", "spin", "rotate", "wobble", "bounce", "flow", "fall", "move", "movement", "action"], ["pour", "measure", "mix", "brew", "fill"], ["drive", "drill", "cut", "stick", "grip", "hold", "attach", "clip"], ["fold", "unfold", "pack", "zip", "stretch", "wear"], ["tap", "click", "scroll", "import", "sync"], ["charge", "plug", "wash"]];
const _OLD = ["cast", "retrieve", "swim", "sink", "float", "glide", "spin", "rotate", "wobble", "bounce", "flow", "fall", "move", "pour", "measure", "drive", "drill", "cut", "stick", "grip", "fold", "unfold", "pack", "zip", "charge", "brew", "mix", "wash", "wear", "stretch", "tap", "click", "scroll", "import", "create", "add", "sync"];
const SCREEN = /\b(screen|app|dashboard|laptop|phone|browser|tap|click|scroll|recording|cursor|window|tab|menu|button|page|interface|screen-?record\w*)\b/i;
const VERB = /\w+n't\b|\b(is|are|was|were|has|have|had|'s|'re|weighs|costs|includes|lets|makes|comes|works|runs|gives|says|lists|fits|holds|sinks|swims|means|needs|takes|uses|offers|adds|keeps|stays|feels|looks|sounds|shows|does|do|did|can|could|will|would|should|get|got|go|goes|see|check|try|read|compare|pick|watch|measure|pour|hold|tap|add|let's|let|start|open|turn|put|take|find|choose|use|do)\b/i;
const PRONOUN = /\b(i|i'm|i'll|it|it's|this|that|you|you're|we|we're|they|there|here|let's)\b/i;
// Spoken English often drops the verb after a connective ("Same screw, different setting."). That is speech, not a spec fragment.
const CONNECTIVE = /^(?:same|then|now|so|but|and|or|next|also|plus|still|here|there|first|finally|okay|ok)\b/i;
const COLLECTIVE = /^(?:numbers?|sizes?|figures?|specs?|details?|limits?|measurements?|dimensions?|options?|settings?|results?)$/i;
const GENERIC_CTA = /\bcheck (?:if|whether)\b[^.!?]{0,40}\b(?:fits?|suits?|works?)\b|\bproduct page\b|\bsee if it(?:'s| is)? right for\b|\bsee if (?:it|this \w+) (?:fits|suits|works)\b/i;

const isAction = (t: string) => hasAction(t) || /\b(?:creator|hands?|she|he|they|i)\s+(?!is\b|are\b|was\b)[a-z]{3,}/i.test(t) || /\b(holds?|held|runs?|finger|fingers|hand|hands|thumb|close on|to camera|speaks?|says?|talks?|looks?|shows?|points?|opens?|pours?|lays?|frames?|film(?:s|ing)?|records?|walks?|sits?|stands?)\b/i.test(t);

export const minShots = (seconds: number) => Math.max(3, Math.round(seconds / 7));
export const maxShots = (seconds: number) => Math.max(4, Math.floor(seconds / 4));

export type ShotLine = { n: number; start: number; end: number; action: string; framing?: string; placement?: string; props?: string[] };

export function shotFlags(shots: ShotLine[], c: { concept: Concept; beats: BeatRow[]; seconds: number; name: string }): Flag[] {
  const out: Flag[] = [];
  const single = !!(c.concept as { single_take?: string }).single_take;
  const min = single ? 1 : minShots(c.seconds), max = maxShots(c.seconds);
  if (shots.length < min) out.push(flag("shots_few", "review", "brief", `${shots.length} shot${shots.length === 1 ? "" : "s"} (about ${min} to ${max} are expected)`));
  if (shots.length > max) out.push(flag("shots_many", "review", "brief", `${shots.length} shots`));
  // A shot is on-concept if it shares anything with the concept or with the script the viewer hears and reads.
  const conceptStems = stemsOf(`${c.concept.demo} ${c.concept.opening_visual} ${c.concept.tension} ${c.concept.payoff} ${c.concept.hook_promise} ${c.concept.product_entry} ${c.concept.interesting_because} ${c.concept.technique} ${c.beats.map((b) => `${b.says} ${b.on_screen_text}`).join(" ")}`);
  const nameStems = stemsOf(c.name);
  shots.forEach((s, i) => {
    const t = `S${s.n}`, len = s.end - s.start;
    if (!single && len > 12 && shots.length > 1) out.push(flag("shot_too_long", "review", t, `${len} seconds`));
    if (!isAction(s.action)) out.push(flag("shot_generic", "review", t, s.action.slice(0, 70)));
    const prev = shots[i - 1];
    if (prev) {
      const a = stemsOf(s.action), b = stemsOf(prev.action);
      const j = overlap(a, b).length / Math.max(1, new Set([...a, ...b]).size);
      if (a.size && j >= 0.7) out.push(flag("shot_repeats", "review", t, `shot ${prev.n}`));
    }
    const here = stemsOf(`${s.action} ${s.framing ?? ""}`);
    const beatStems = stemsOf(c.beats.filter((b) => b.start < s.end && b.end > s.start).map((b) => `${b.says} ${b.camera}`).join(" "));
    const advances = overlap(here, conceptStems).filter((x) => !nameStems.has(x)).length || overlap(here, beatStems).filter((x) => !nameStems.has(x)).length;
    if (i > 0 && i < shots.length - 1 && !advances) out.push(flag("shot_off_concept", "review", t, s.action.slice(0, 70)));
    if (/\bbottom\b/i.test(s.placement ?? "") && !/\b(out of|clear of|away from|avoid)\b/i.test(s.placement ?? "")) out.push(flag("shot_bottom_fifth", "review", t, s.placement!.slice(0, 60)));
  });
  return out;
}

/**
 * Does the footage actually do what the concept promised, in the place it has to happen? If the promise or tension is about
 * doing or behaving (casting, pouring, driving, tapping), the demo or a shot must contain that kind of action. Words in the same
 * family count ("retrieve" shows "move"), so honest wording is not penalised.
 */
export function demoFlags(shots: ShotLine[], beats: BeatRow[], concept: Concept, kind: string): Flag[] {
  const out: Flag[] = [];
  const shownText = [concept.demo, ...shots.map((s) => `${s.action} ${s.framing ?? ""}`), ...beats.map((b) => b.camera)].join(" ").toLowerCase();
  const promise = `${concept.tension} ${concept.hook_promise}`.toLowerCase();
  const missing: string[] = [];
  for (const g of GROUPS) {
    const asked = g.find((w) => new RegExp(`\\b${w}(?:s|ed|ing|ting|ning)?\\b`).test(promise));
    if (asked && !g.some((w) => new RegExp(`\\b${w}(?:s|ed|ing|ting|ning)?\\b`).test(shownText))) missing.push(asked);
  }
  if (missing.length) out.push(flag("demo_missing", "review", "brief", missing.slice(0, 2).join(" and ")));
  if (kind === "software") {
    const onScreen = shots.filter((s) => SCREEN.test(`${s.action} ${s.framing ?? ""}`)).length;
    if (shots.length && onScreen < Math.ceil(shots.length / 2)) out.push(flag("screen_missing", "review", "brief", `only ${onScreen} of ${shots.length} shots show the screen`));
  }
  return out;
}

/** A command is a sentence: "Type your own guess." */
const IMPERATIVE = /^(?:go|type|pour|tip|write|read|check|mark|keep|flip|tell|grab|open|hold|try|run|measure|add|put|start|press|look|pick|find|choose|compare|do|take|use|fold|clip|tap|scan|set|turn|watch|stop|leave|click|share|save|send|plug|fill|wipe)\b/i;
/** "1050 divided by 35 equals 30" has its verb in the operator. */
const COPULA_MATH = /\b(?:equals?|divided by|multiplied by|times|plus|minus|adds? up to|comes? to|works? out)\b/i;
/** A short label line is a read list item only when the sentence before it opens a reading ("here's the list", "it says:"). */
const READ_LEAD = /\b(?:list|label|ingredients?|reads?|says?|includes?|contains?)\b|:\s*$/i;
const FACT_STOP = new Set(["the", "a", "an", "and", "or", "of", "for", "to", "in", "on", "is", "it", "its"]);
/** A short noun phrase that reproduces the supplied facts' own words is a read label line ("Rain water."), not a broken sentence. */
const quotesFacts = (s: string, factText: string) => { if (!factText) return false; const w = s.toLowerCase().match(/[a-z]+/g)?.filter((x) => !FACT_STOP.has(x)) ?? []; return w.length > 0 && w.length <= 6 && w.every((x) => factText.includes(x.replace(/s$/, ""))); };

export function dialogueFlags(beats: BeatRow[], concept: Concept, factText = ""): Flag[] {
  const out: Flag[] = [];
  const spoken = beats.filter((b) => b.says.trim() && b.purpose !== "hook");
  for (const b of spoken) {
    const sentences = splitSentences(b.says);
    for (const [si, s] of sentences.entries()) {
      const w = wordsIn(s);
      if (w > 0 && w <= 7 && !/\?\s*$/.test(s.trim()) && !PRONOUN.test(s) && !VERB.test(s) && !CONNECTIVE.test(s.trim()) && !IMPERATIVE.test(s.trim()) && !COPULA_MATH.test(s) && !(si > 0 && READ_LEAD.test(sentences[si - 1]) && quotesFacts(s, factText))) out.push(flag("fragment_line", "review", b.id, s.trim()));
    }
  }
  const m = speechMetrics(beats.map((b) => ({ id: b.id, says: b.says, start: b.start, end: b.end })));
  if (m.documentPhrases >= 2) out.push(flag("doc_voice", "review", "brief", `"the listing says" or similar ${m.documentPhrases} times; say it once and put the source on screen`));
  const specLine = (s: string) => /\d/.test(s) && !/\b(i|i'm|you|let's|we)\b/i.test(s) && !/\?\s*$/.test(s.trim());
  for (const b of spoken) {
    const ss = splitSentences(b.says);
    if (ss.length >= 2 && ss.every(specLine)) out.push(flag("spec_list", "review", b.id, b.says.slice(0, 70)));
  }
  // Each beat after the hook should add something the viewer has not already heard.
  const seen = stemsOf(beats[0]?.says ?? "");
  for (const b of beats.slice(1)) {
    if (!b.says.trim()) continue;
    const now = stemsOf(b.says);
    if (now.size && ![...now].some((x) => !seen.has(x))) out.push(flag("beat_adds_nothing", "review", b.id, b.says.slice(0, 60)));
    now.forEach((x) => seen.add(x));
  }
  // The call to action: it must not point at something never said, and must not be a stock "check if it fits you".
  const last = [...beats].reverse().find((b) => b.says.trim());
  if (last && last.purpose === "next_step") {
    const before = stemsOf(beats.filter((b) => b !== last).map((b) => `${b.says} ${b.on_screen_text} ${b.camera}`).join(" "));
    const ref = last.says.match(/\b(?:that|the same|those|these|this same)\s+(?:same\s+)?([a-z]{4,})\b/i);
    const earlierSpoken = digits(beats.filter((b) => b !== last).map((b) => b.says).join(" "));
    const collectiveOk = ref && COLLECTIVE.test(ref[1]) && /\d/.test(earlierSpoken);
    if (ref && !collectiveOk && !before.has([...stemsOf(ref[1])][0] ?? "")) out.push(flag("cta_dangling", "review", last.id, ref[0]));
    if (GENERIC_CTA.test(last.says) && overlap(stemsOf(last.says), stemsOf(`${concept.demo} ${concept.payoff} ${concept.tension}`)).filter((x) => !GENERIC_STEMS.has(x)).length < 2) out.push(flag("cta_generic", "review", last.id, last.says));
  }
  return out;
}

export const productKind = (name: string, facts: string, category = ""): ReturnType<typeof inferKind> => classifyKind(name, facts, category).kind;
