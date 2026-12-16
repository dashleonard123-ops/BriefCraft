import data from "./library/techniques.json" with { type: "json" };

/**
 * Technique selection. The library holds reusable STRUCTURES distilled from reviewed research, never scripts, brands,
 * claims, offers, testimonials or personal experiences. For each generation `selectTechniques` reads what is known
 * about the product, the audience, the goal, the creator, the platform, the length and the evidence, and returns only
 * the few techniques that fit. Products outside the library are handled by inferring what the camera can do with
 * them (affordances) instead of looking up an industry, with a small universal set as the fallback.
 */
export type Technique = (typeof data.techniques)[number];
type Stage = "strategy" | "hooks" | "script";

export type Signals = {
  name?: string; category?: string; facts?: readonly string[];
  audience?: string; objective?: string; painPoints?: readonly (string | undefined)[];
  creatorStyle?: string; brandVoice?: string; platform?: string; seconds?: number;
  hasPrice?: boolean; hasOffer?: boolean; hasUrl?: boolean;
};

export type Kind = "physical" | "software" | "service";
export type Selection = {
  kind: Kind; objective: string; personality: string[]; affordances: string[];
  techniques: Technique[]; trigger: (typeof data.triggers)[number]; hookShapes: (typeof data.hook_shapes)[number][];
  cta: (typeof data.cta_moves)[number]; fallback: boolean; reasons: string[];
};

const AFF = Object.fromEntries(Object.entries(data.affordances).map(([k, v]) => [k, new RegExp(`\\b(?:${v})`, "gi")])) as Record<string, RegExp>;
const count = (text: string, re: RegExp) => (text.match(re) ?? []).length;

export function inferAffordances(text: string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [k, re] of Object.entries(AFF)) { const n = count(text, re); if (n) out[k] = n; }
  return out;
}

export function inferKind(text: string): Kind {
  if (/\b(session|studio|class(es)?|consultation|booking|clinic|salon|appointment|lessons?|coaching|service|trial membership|gym|daycare|repair)\b/i.test(text) && !/\bapp\b/i.test(text)) return "service";
  const sw = count(text, AFF.software);
  return sw >= 2 || /\b(app|software|saas|platform|extension|plugin)\b/i.test(text) ? "software" : "physical";
}

export function normaliseObjective(text = ""): string {
  const t = text.toLowerCase();
  if (/lead|enquir|inquir|book|sign.?up|demo|appointment/.test(t)) return "lead";
  if (/sale|convert|purchase|buy|order|revenue|shop|traffic/.test(t)) return "conversion";
  if (/educat|teach|learn|tutorial|explain/.test(t)) return "education";
  if (/engage|comment|share|community|follow|viral/.test(t)) return "engagement";
  if (/consider|compar|decid|intent/.test(t)) return "consideration";
  return t.trim() ? "awareness" : "awareness";
}

const PERSONALITY: [string, RegExp][] = [
  ["playful", /\b(playful|funny|fun|comedic|humou?r|witty|goofy|cheeky|silly)\b/i],
  ["calm", /\b(calm|quiet|minimal|gentle|soothing|understated|low.?key|zen)\b/i],
  ["educational", /\b(educat|expert|teacher|explain|informative|authority|professional|knowledgeable)\b/i],
  ["warm", /\b(warm|friendly|welcoming|kind|cosy|cozy|mum|parent|family)\b/i],
  ["dry", /\b(dry|deadpan|sarcastic|ironic|understated humou?r)\b/i],
  ["visual", /\b(visual|cinematic|aesthetic|polished|artistic|slow)\b/i],
  ["practical", /\b(practical|no.?nonsense|straight|matter.of.fact|tradie|diy)\b/i],
  ["honest", /\b(honest|authentic|real|unfiltered|raw|genuine|transparent)\b/i],
  ["relatable", /\b(relatable|everyday|normal|ordinary|next.door)\b/i],
  ["dramatic", /\b(dramatic|theatrical|storytell|cinematic story)\b/i],
  ["curious", /\b(curious|inquisitive|explor|investigat)\b/i],
];
export const personalityOf = (text = "") => PERSONALITY.filter(([, re]) => re.test(text)).map(([k]) => k);

const UNIVERSAL = ["one-real-task", "prediction", "answer-buyer", "test-constraint"];

export function selectTechniques(s: Signals): Selection {
  const facts = (s.facts ?? []).join(" ");
  const text = [s.name, s.category, facts].filter(Boolean).join(" ");
  const kind = inferKind(text);
  const own = inferAffordances(text);
  const pain = inferAffordances((s.painPoints ?? []).filter(Boolean).join(" "));
  const aud = inferAffordances(s.audience ?? "");
  const objective = normaliseObjective(s.objective);
  const personality = personalityOf(`${s.creatorStyle ?? ""} ${s.brandVoice ?? ""}`);
  const platform = (s.platform ?? "").toLowerCase();
  const seconds = s.seconds ?? 30;
  const supported = (s.facts ?? []).filter(Boolean).length;
  const all: Record<string, number> = {};
  for (const [k, n] of Object.entries(own)) all[k] = (all[k] ?? 0) + Math.min(n, 2) * 2;
  for (const [k, n] of Object.entries(pain)) all[k] = (all[k] ?? 0) + Math.min(n, 2) * 3; // a stated worry outweighs a category guess
  for (const [k, n] of Object.entries(aud)) all[k] = (all[k] ?? 0) + Math.min(n, 2);

  const scored = data.techniques.map((t, i) => {
    const reasons: string[] = [];
    if (t.evidence === "physical" && kind !== "physical") return { t, i, score: -99, reasons, affinity: 0 };
    if (t.min_facts > supported) return { t, i, score: -99, reasons, affinity: 0 };
    // Sensory techniques need a sensory property to show; never forced onto a product that has none.
    if ((t.id === "sensory-closeup" || t.id === "result-first") && !(all.sensory || all.display)) return { t, i, score: -99, reasons, affinity: 0 };
    let score = t.affords.length ? 0 : 0.5;
    let affinity = 0;
    for (const a of t.affords) if (all[a]) { score += all[a]; affinity += all[a]; reasons.push(a); }
    if (t.objectives.length ? t.objectives.includes(objective) : false) { score += 2; reasons.push(`goal ${objective}`); } else if (!t.objectives.length) score += 0.5;
    if (t.platforms.length) score += t.platforms.some((p) => platform.includes(p.toLowerCase())) ? 1 : platform ? -2 : 0;
    if (seconds >= t.seconds[0] && seconds <= t.seconds[1]) score += 1; else { score -= 4; reasons.push(`length ${seconds}s outside ${t.seconds[0]}-${t.seconds[1]}s`); }
    if (t.creators.length && t.creators.some((c) => personality.includes(c))) { score += 1.5; reasons.push("creator style"); }
    return { t, i, score, reasons, affinity };
  }).filter((x) => x.score > -50).sort((a, b) => b.score - a.score || a.i - b.i);

  let fallback = false;
  let chosen: typeof scored = [];
  // Without a real match between what the product affords and what a technique needs, only the universal set applies.
  if (!scored.length || scored[0].score < 3 || Math.max(...scored.map((x) => x.affinity)) < 2) {
    fallback = true;
    chosen = UNIVERSAL.map((id) => scored.find((x) => x.t.id === id)).filter(Boolean).slice(0, 2) as typeof scored;
    if (!chosen.length) chosen = scored.slice(0, 2);
  } else {
    // A supporting technique must bring a different emotional driver.
    const first = scored.find((x) => x.affinity >= 2) ?? scored[0];
    const second = scored.filter((x) => x !== first).find((x) => x.t.trigger !== first.t.trigger && x.score >= 2) ?? scored.filter((x) => x !== first).find((x) => x.score >= 2);
    chosen = second ? [first, second] : [first];
  }
  const techniques = chosen.map((x) => x.t);
  const trigger = data.triggers.find((t) => t.id === techniques[0].trigger) ?? data.triggers[0];
  const shapeIds = [...new Set(techniques.flatMap((t) => t.hook_shapes))].slice(0, 3);
  const hookShapes = shapeIds.map((id) => data.hook_shapes.find((h) => h.id === id)!).filter(Boolean);
  const cta = pickCta(objective, kind, !!(s.hasOffer || s.hasUrl));
  return { kind, objective, personality, affordances: Object.keys(all).sort((a, b) => all[b] - all[a]), techniques, trigger, hookShapes, cta, fallback,
    reasons: chosen.flatMap((x) => [`${x.t.id}: ${x.reasons.join(", ") || "universal fallback"}`]) };
}

function pickCta(objective: string, kind: Kind, supplied: boolean) {
  const ok = data.cta_moves.filter((c) => c.objectives.includes(objective) && (c.needs === "any" || c.needs === kind || (c.needs === "supplied" && supplied)));
  return ok[0] ?? data.cta_moves.find((c) => c.id === "pick-a-side")!;
}

const BUDGET: Record<Stage, number> = { strategy: 560, hooks: 520, script: 820 };

/**
 * The compact text for one stage. Each stage gets only what it needs, capped so it never swamps the facts.
 * Nothing here comes from another brand: structures and rules only.
 */
export function techniqueBlock(stage: Stage, sel: Selection): string {
  const [a, b] = sel.techniques;
  let text: string;
  if (stage === "strategy") {
    text = `OPTIONAL TECHNIQUE (use only if the facts and the camera support it): ${a.name}. ${a.steps} Why it holds attention: ${sel.trigger.emotion.toLowerCase()}. Limit: ${a.limit}`;
  } else if (stage === "hooks") {
    text = `HOOK SHAPES TO TRY (write fresh lines for this product, never copy): ${sel.hookShapes.map((h) => h.pattern).join(" | ")}. Reason to stay: ${sel.trigger.move} Every hook still has to pass the 4 S's.`;
  } else {
    text = `TECHNIQUE: ${a.name}. ${a.speak}${b ? ` Support: ${b.speak}` : ""} The camera shows: ${a.proof} Limit: ${a.limit} Closing move (use a supplied destination or offer only if the customer provided it): ${sel.cta.pattern}`;
  }
  return text.length > BUDGET[stage] ? text.slice(0, BUDGET[stage] - 1).replace(/\s+\S*$/, "") + "." : text;
}

export const libraryFacts = { techniques: data.techniques, triggers: data.triggers, hookShapes: data.hook_shapes, ctaMoves: data.cta_moves };
