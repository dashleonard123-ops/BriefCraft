/**
 * The fact ledger: one record per product fact, built deterministically from the grounded evidence, never by a model.
 * Every later stage (strategy, hooks, script, review, readiness, the app) reads the same records, so a fact cannot be
 * "verified" in one place and "needs confirmation" in another without a documented reason.
 *
 * A ledger record separates two things that are easy to blur:
 *   - the SOURCE WORDING: what the page or the customer actually said (verifiable);
 *   - INTERPRETATIONS of that wording: what a script might wrongly imply (never verified by the quote).
 * "approximately 30 washes" proves the listing says so. It does not prove any customer will get 30 washes.
 */
import type { Brief, BriefInput } from "./schema.js";

export type ClaimStatus = "verified" | "customer_supplied" | "needs_confirmation" | "hypothesis";
export type ClaimKind = "identity" | "attribute" | "ingredient" | "compatibility" | "quantity" | "dose" | "price" | "safety" | "performance" | "availability";

export type ClaimRecord = {
  id: string;                 // c1, c2, ... in evidence order
  fact_id: string;            // the evidence id this record was built from
  kind: ClaimKind;           // the main kind of wording
  kinds: ClaimKind[];        // every kind that applies. One sentence can be a dose and a count and a safety claim.
  statement: string;          // the fact as extracted
  evidence: { quote: string; source: string };   // exact words and where they came from (URL or "user input")
  status: ClaimStatus;
  qualifications: string[];   // qualifiers the source used and a script must keep
  permitted: string[];        // wordings a script may use
  restrictions: string[];     // interpretations a script must not make
  /** Present only when the status differs from the evidence label, with the reason. */
  note?: string;
};

type Evidence = NonNullable<Brief["evidence"]>[number];

const QUAL = /\b(approximately|approx\.?|about|around|roughly|up to|at least|at most|no more than|never (?:requiring |more than )?(?:more than )?|not more than|maximum|max\.?|only|most|some|typically|usually)\b/gi;
const MEASURE = /\b\d+(?:\.\d+)?\s?(?:ml|l|litres?|liters?|g|kg|mg|oz|cm|mm|m|inch(?:es)?|hours?|hrs?|days?|minutes?|mins?|%)\b/i;
const USES = /\b\d+(?:\.\d+)?\s?(?:washes|loads|uses|servings|portions|sheets|pieces|applications|days|weeks|months|hours)\b/i;
const DOSE = /\b(per (?:load|wash|use|serve|serving|day|dose|application)|dose|dosage|never (?:requiring )?more than|no more than|maximum|recommended amount)\b/i;
const SAFETY = /\b(non[- ]?toxic|safe (?:for|to)|hypoallergenic|gentle|natural|organic|chemical[- ]free|clinically|dermatologist|baby[- ]safe|child[- ]safe|food[- ]grade|bpa[- ]?free|eco[- ]?friendly|biodegradable|septic safe|grey water safe|gray water safe)\b/i;
const PERFORMANCE = /\b(clean(?:s|ed|ing)?|removes?|lifts?|whiten|bright|fresh|lasts?|long[- ]lasting|absorbs?|waterproof|leak[- ]?proof|keeps? (?:hot|cold)|fast|quick|strong|powerful|effective|works?)\b/i;
const PRICE = /\b(price|costs?|\$\s?\d|aud|usd|nzd|gbp|cad|rrp)\b/i;
const AVAILABILITY = /\b(in stock|out of stock|available|ships?|shipping|delivery|stockists?|sold (?:at|in|by)|free postage)\b/i;
const INGREDIENT = /\b(ingredients?|contains?|made (?:with|from)|free (?:from|of)|no (?:phosph|alcohol|sls|paraben|fragrance|sulphate|sulfate))\b/i;
const COMPAT = /\b(suitable for|compatible|fits?|front and top|works with|for use (?:in|with))\b/i;

function kindsOf(text: string): ClaimKind[] {
  const k: ClaimKind[] = [];
  if (PRICE.test(text)) k.push("price");
  if (DOSE.test(text) && MEASURE.test(text)) k.push("dose");
  if (USES.test(text)) k.push("quantity");
  if (AVAILABILITY.test(text)) k.push("availability");
  if (INGREDIENT.test(text)) k.push("ingredient");
  if (SAFETY.test(text)) k.push("safety");
  if (COMPAT.test(text)) k.push("compatibility");
  if (PERFORMANCE.test(text)) k.push("performance");
  return k.length ? k : ["attribute"];
}

const source = (e: Evidence) => (e.source && e.source !== "user input" ? "listing" : e.label === "customer_supplied" ? "brand" : "listing");

/** Build the ledger. Status comes only from the evidence label. Restrictions come only from the kind of wording. */
export function buildLedger(evidence: readonly Evidence[], input: Pick<BriefInput, "url">): ClaimRecord[] {
  return evidence.map((e, i): ClaimRecord => {
    const text = `${e.fact} ${e.excerpt ?? ""}`;
    const kinds = e.id === "e1" && /name|size/i.test(e.fact) ? (["identity"] as ClaimKind[]) : kindsOf(text);
    const kind = kinds[0];
    const has = (k: ClaimKind) => kinds.includes(k);
    const status: ClaimStatus = e.label === "verified" ? "verified" : e.label === "customer_supplied" ? "customer_supplied" : e.label === "creative_hypothesis" ? "hypothesis" : e.label === "external_observation" ? "verified" : "needs_confirmation";
    const quote = (e.excerpt ?? "").trim();
    const supported = status === "verified" || status === "customer_supplied";
    const qualifications = [...new Set((text.match(QUAL) ?? []).map((q) => q.trim().toLowerCase()))];
    const who = source(e);
    const permitted: string[] = [];
    const restrictions: string[] = [];
    if (supported && quote) {
      permitted.push(`The ${who} says: "${quote}"`);
      if (has("identity") || has("attribute") || has("ingredient") || has("compatibility")) permitted.push(e.fact.replace(/[.!?]+$/, ""));
    }
    if (supported) {
      if (has("quantity")) {
        restrictions.push(`Say it as the ${who}'s own figure ("the ${who} says ${qualifications.includes("approximately") ? "approximately " : ""}${(text.match(USES) ?? [""])[0]}"). It is not a promise that any customer will get that number, so never say "you'll get" it.`);
        permitted.push(`The ${who} says ${qualifications[0] ?? "about"} ${(text.match(USES) ?? [""])[0]}`.trim());
      }
      if (has("dose")) {
        restrictions.push(`The measured amount is ${(text.match(MEASURE) ?? [""])[0]}${/never|no more than|maximum|not more than/i.test(text) ? " at most" : ""}. Do not convert it into a household unit (a cap, scoop, spoon, pump or cup) unless a fact gives that container's size, and do not say it cleans or works for every load.`);
        permitted.push(`Measure out ${(text.match(MEASURE) ?? [""])[0]} on camera and say the amount the ${who} gives.`);
      }
      if (has("safety")) restrictions.push(`Wording from the ${who}, not an independent safety finding. Do not extend it to children, pets, allergies, skin or medical claims.`);
      if (has("performance")) restrictions.push("Describe what the creator does and let the footage show the result. Do not state it as a result.");
      if (has("price")) restrictions.push("Quote the listed price and currency only. It can change. Do not call it cheap, a deal or limited, and do not compare it.");
      if (has("ingredient")) restrictions.push("State ingredients exactly as listed. Do not add benefits to an ingredient.");
      if (has("availability")) restrictions.push("Applies only to the shop and market it was listed in. Do not say it can be bought elsewhere.");
      if (/\b(everyone|every|all)\b/i.test(quote)) restrictions.push("An absolute in the source is the source's wording. Attribute it; do not repeat it as a fact.");
      if (!restrictions.length) restrictions.push("Use the source's wording. Do not generalise beyond it.");
    } else {
      restrictions.push(status === "hypothesis" ? "A creative idea, not a fact. Never state it." : "Not established by any source. Keep it out of the script until the brand confirms it.");
    }
    const note = e.label === "external_observation" ? "Web-research observation treated as verified because it carries a link." : undefined;
    return { id: `c${i + 1}`, fact_id: e.id, kind, kinds, statement: e.fact, evidence: { quote, source: e.source || (supported ? "user input" : "") }, status, qualifications, permitted, restrictions, ...(note ? { note } : {}) };
  });
}

/** The ledger as data for a prompt. The same ids and statuses the review and the app show. */
export function ledgerBlock(ledger: readonly ClaimRecord[]): string {
  const rows = ledger.map((c) => ({ id: c.id, status: c.status, kind: c.kind, statement: c.statement, quote: c.evidence.quote, may_say: c.permitted.slice(0, 2), must_not: c.restrictions.slice(0, 2) }));
  return `FACT LEDGER (the only source of product facts. A claim's status is fixed. "may_say" is permitted wording. "must_not" is an interpretation the quote does not support):\n${JSON.stringify(rows)}`;
}

/** Invariants a ledger must keep. Returns the broken ones. A broken invariant blocks creator-readiness. */
export function ledgerProblems(ledger: readonly ClaimRecord[]): string[] {
  const out: string[] = [];
  const ids = new Set<string>();
  for (const c of ledger) {
    if (ids.has(c.id)) out.push(`Duplicate ledger id ${c.id}.`);
    ids.add(c.id);
    const supported = c.status === "verified" || c.status === "customer_supplied";
    if (supported && !c.evidence.quote.trim()) out.push(`${c.id} is ${c.status} but has no supporting quote.`);
    if (c.status === "verified" && (!c.evidence.source || c.evidence.source === "user input")) out.push(`${c.id} is verified but has no source page.`);
    if (supported && c.restrictions.some((r) => /needs confirmation|unverified|not verified|do not state it unless/i.test(r))) out.push(`${c.id} is ${c.status} but a restriction says it needs confirmation.`);
  }
  return out;
}

/* ---------- interpretation checks on the spoken script ---------- */

type Beat = { says: string };
export type Finding = { code: string; message: string };

const CONTAINER = /\b(?:one|a|an|1|half a|two|2|a couple of)\s+(cap(?:ful)?s?|scoops?(?:ful)?|squirts?|pumps?|spoonfuls?|teaspoons?|tablespoons?|cups?|lids?|dollops?|glugs?|splash(?:es)?|capsfull)\b/i;
const ATTRIBUTION = /\b(listing|label|page|site|website|brand|maker|packaging|pack|bottle|box)\b[^.!?]{0,40}\b(says?|states?|lists?|claims?|reads?)\b|\baccording to\b|\b(approximately|about|around|roughly|up to)\b/i;
const DIRT = "(?:stains?|dirt|odou?rs?|grease|bacteria|germs|marks|spots|wrinkles|blemishes|limescale|mou?ld|residue|scum|dust|hair|smells?)";
const PERFORMANCE_SAY = new RegExp(`\\b(?:(?:removes?|eliminates?|lifts?|kills?|gets? rid of|clears?)\\s+(?:\\w+\\s+){0,2}${DIRT}|whitens?|brightens?|deep[- ]cleans?|spotless|streak[- ]free|tough stains?|all (?:stains|dirt|odours|odors)|every (?:stain|load|wash|time|day|surface|skin|fabric)|works? on (?:every|all|any)|lasts? (?:all day|for hours|forever)|number one|#1|most effective|strongest|in (?:australia|new zealand|the world|its class|the uk|the us))\\b`, "i");
const AVAIL_SAY = /\b(?:available|in stock|stocked|sold|ships?|shipping|delivered|delivery)\b[^.!?]{0,20}\b(?:in|at|to|from|across|nationwide|australia[- ]wide|worldwide|online)\b|\bat (?:woolworths|coles|bunnings|kmart|target|amazon|walmart|boots|tesco|chemist warehouse)\b|\bfree (?:shipping|delivery|postage)\b|\bin (?:all )?stores\b|\bbuy (?:it )?(?:at|from|on|online)\b/i;

const sentences = (s: string) => (s.match(/[^.!?]+[.!?]?/g) ?? []).map((x) => x.trim()).filter(Boolean);
const statementsOf = (s: string) => sentences(s).filter((x) => !x.endsWith("?"));
const words = (s: string) => new Set((s.toLowerCase().match(/[a-z]{4,}/g) ?? []).map((w) => w.replace(/(ing|ed|es|s)$/, "")));

/**
 * Things a script says that the ledger's source wording does not support: converting a dose into a household unit,
 * stating a source figure as a guarantee, outcomes and superlatives, and availability. The checks are lexical and
 * conservative. They flag for a person; they do not approve.
 */
export function interpretationIssues(beats: readonly Beat[], ledger: readonly ClaimRecord[] | undefined): Finding[] {
  if (!ledger) return [];
  const supported = ledger.filter((c) => c.status === "verified" || c.status === "customer_supplied");
  const factText = supported.map((c) => `${c.statement} ${c.evidence.quote}`).join(" ").toLowerCase();
  const out: Finding[] = [];
  const hasDose = supported.some((c) => c.kinds.includes("dose"));
  beats.forEach((b, i) => {
    const n = i + 1;
    const line = b.says ?? "";
    const container = line.match(CONTAINER);
    if (container && (hasDose || supported.some((c) => MEASURE.test(c.statement))) && !new RegExp(`\\b${container[1].replace(/s$/, "")}`, "i").test(factText))
      out.push({ code: "unsupported_dosage", message: `Beat ${n} says "${container[0]}", but no supplied fact says how much that is. Use the measured amount from the listing, or show the measuring cup, instead of a household unit.` });
    for (const c of supported.filter((x) => x.kinds.includes("quantity"))) {
      const num = ((`${c.statement} ${c.evidence.quote}`).match(USES) ?? [""])[0].match(/\d+(?:\.\d+)?/)?.[0];
      if (!num) continue;
      for (const s of statementsOf(line)) {
        if (!new RegExp(`(?<![\\d.])${num}(?![\\d])`).test(s)) continue;
        if (!ATTRIBUTION.test(s) || /\byou(?:'ll| will)? (?:get|see|have)\b/i.test(s))
          out.push({ code: "unattributed_quantity", message: `Beat ${n} states "${s}" as a fact. ${c.id} is the listing's own figure ("${c.evidence.quote}"), so attribute it ("the listing says about ${num}") and don't promise it to the viewer.` });
      }
    }
    for (const s of statementsOf(line)) {
      const m = s.match(PERFORMANCE_SAY);
      if (m) {
        // A verb or superlative is allowed only if a supported fact uses the same word.
        const stem = m[0].toLowerCase().replace(/(es|s|ed|ing)$/, "");
        if (!factText.includes(stem)) out.push({ code: "unsupported_performance", message: `Beat ${n} says "${m[0]}", which no supplied fact states. Describe what the creator does and leave the result to the footage.` });
      }
      if (AVAIL_SAY.test(s) && !supported.some((c) => c.kinds.includes("availability")))
        out.push({ code: "unsupported_availability", message: `Beat ${n} says where or how the product can be bought ("${(s.match(AVAIL_SAY) ?? [""])[0]}"), but no supplied fact says so.` });
    }
  });
  return out;
}

/* ---------- reconciling the review stage with the ledger ---------- */

type Review = { creator_guidance: { dos: string[]; donts: string[]; can_adapt: string[]; must_say_exact: string[] }; compliance: { disclosure: string; flags: string[] } };
export type FlagAudit = {
  kept: string[];
  corrected: { from: string; to: string; reason: string }[];
  dropped: { flag: string; reason: string }[];
  /** Kept flags that point at the copy the creator will actually use. They block creator-readiness. */
  blocking: string[];
  guidance: { removed: { text: string; reason: string }[]; added: string[]; renumbered: { from: string; to: string }[] };
};

const quoted = (t: string) => [...t.matchAll(/["“']([^"”']{8,}?)["”']/g)].map((m) => m[1].trim());
const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9% ]+/g, " ").replace(/\s+/g, " ").trim();
const STATUS_DOUBT = /needs[_ ]confirmation|unverified|not verified|unless (?:it is |they are )?(?:confirmed|verified)|cannot be verified|must be verified|marked needs/i;

type Place = { kind: "hook" | "shot" | "beat"; n: number; text: string };

/** Everything a flag could be talking about, numbered the way the brief and the app number it (from 1). */
function places(b: Pick<Brief, "hooks" | "shots" | "script">): Place[] {
  return [
    ...(b.hooks ?? []).map((h, i) => ({ kind: "hook" as const, n: i + 1, text: `${h.says} ${h.camera} ${h.on_screen_text}` })),
    ...(b.shots ?? []).map((s) => ({ kind: "shot" as const, n: s.n, text: `${s.action} ${s.purpose}` })),
    ...(b.script?.beats ?? []).map((x, i) => ({ kind: "beat" as const, n: i + 1, text: `${x.says} ${x.camera} ${x.on_screen_text}` })),
  ];
}
const labelOf = (p: Place, b: Pick<Brief, "lead_hook_index">) => p.kind === "hook" ? `Hook ${p.n}${p.n - 1 === b.lead_hook_index ? " (lead)" : ""}` : p.kind === "shot" ? `Shot ${p.n}` : `Beat ${p.n}`;

function matchesClaim(text: string, c: ClaimRecord): boolean {
  const nums = (c.statement + " " + c.evidence.quote).match(/\d+(?:\.\d+)?/g) ?? [];
  const t = text.toLowerCase();
  if (nums.some((n) => new RegExp(`(?<![\\d.])${n}(?![\\d])`).test(t))) return true;
  const own = norm(c.evidence.quote), whole = norm(text);
  if (own.length >= 6 && whole.includes(own)) return true;
  const a = words(c.statement + " " + c.evidence.quote), b = words(text);
  const overlap = [...b].filter((w) => a.has(w)).length;
  // A short, specific unit ("washes", "ml") plus one more shared word is enough to be talking about the same figure.
  const unit = ((c.statement + " " + c.evidence.quote).match(USES) ?? [""])[0].match(/[a-z]+$/i)?.[0]?.toLowerCase().replace(/(es|s)$/, "");
  return overlap >= 3 || (!!unit && overlap >= 2 && words(text).has(unit));
}

/**
 * Audit what the review stage wrote against the ledger and the actual copy. A model can mislabel which hook or shot it
 * means, contradict a verified fact, or flag a destination the customer did supply. This makes the corrections
 * deterministically and records every one, so nothing disappears without a reason.
 */
export function reconcileReview(review: Review, brief: Pick<Brief, "hooks" | "shots" | "script" | "lead_hook_index" | "input" | "ledger">): { review: Review; audit: FlagAudit } {
  const ledger = brief.ledger ?? [];
  const all = places(brief);
  const audit: FlagAudit = { kept: [], corrected: [], dropped: [], blocking: [], guidance: { removed: [], added: [], renumbered: [] } };
  const finalPlaces = all.filter((p) => p.kind === "beat" || p.kind === "shot" || (p.kind === "hook" && p.n - 1 === brief.lead_hook_index));
  const verified = ledger.filter((c) => c.status === "verified" || c.status === "customer_supplied");
  const ctaText = (brief.script?.beats.at(-1)?.says ?? "").toLowerCase();

  for (const flag of review.compliance.flags) {
    // 1. A flag that doubts a fact the ledger holds as supported contradicts it.
    const doubted = STATUS_DOUBT.test(flag) ? verified.find((c) => matchesClaim(flag, c)) : undefined;
    if (doubted) { audit.dropped.push({ flag, reason: `Contradicts ledger ${doubted.id} (${doubted.status}: "${doubted.evidence.quote.slice(0, 80)}"). The wording is supported. Attribution rules are in the ledger instead.` }); continue; }
    // 2. A destination flag about a CTA that only points at the page the customer supplied.
    if (/\b(link|shop|destination|web address|url)\b/i.test(flag) && brief.input.url && /\b(product page|the page|the link|listing|label|bottle)\b/.test(ctaText) && !/https?:|\.com|\.au\b|\.co\b/.test(ctaText) && quoted(flag).some((q) => ctaText.includes(norm(q)) || norm(ctaText).includes(norm(q)))) {
      audit.dropped.push({ flag, reason: "The customer supplied the product link, and the closing line only points at that page." }); continue;
    }
    // 3. Check which hook, shot or beat it names against what it quotes.
    const refs = [...flag.matchAll(/\b(hook|shot|beat)\s*#?(\d+)\b/gi)].map((m) => ({ kind: m[1].toLowerCase() as Place["kind"], n: Number(m[2]) }));
    const quotes = quoted(flag).map(norm).filter((q) => q.length >= 8);
    if (quotes.length) {
      const hits = all.filter((p) => quotes.some((q) => norm(p.text).includes(q)));
      if (!hits.length) { audit.dropped.push({ flag, reason: `The quoted wording doesn't appear in any hook, shot or line of this brief.` }); continue; }
      const named = refs.length ? hits.find((h) => refs.some((r) => r.kind === h.kind && r.n === h.n)) : undefined;
      let text = flag;
      if (refs.length && !named) {
        const target = hits[0];
        text = flag.replace(/\b(hook|shot|beat)\s*#?\d+\b/i, (m) => `${labelOf(target, brief)}${target.kind === "hook" && /shot/i.test(m) ? " opening shot" : ""}`);
        audit.corrected.push({ from: flag, to: text, reason: `It names ${refs.map((r) => `${r.kind} ${r.n}`).join(", ")}, but the quoted wording is in ${labelOf(target, brief)}.` });
      } else audit.kept.push(flag);
      const where = named ?? hits[0];
      if (finalPlaces.some((p) => p.kind === where.kind && p.n === where.n)) audit.blocking.push(text);
      continue;
    }
    if (refs.some((r) => (r.kind === "hook" && (r.n < 1 || r.n > (brief.hooks?.length ?? 0))) || (r.kind === "shot" && !(brief.shots ?? []).some((s) => s.n === r.n)) || (r.kind === "beat" && (r.n < 1 || r.n > (brief.script?.beats.length ?? 0))))) {
      audit.dropped.push({ flag, reason: "It names a hook, shot or line that doesn't exist in this brief." }); continue;
    }
    audit.kept.push(flag);
  }

  // Creator guidance: no instruction may forbid a supported fact, and numbered references must point at the right line.
  const beats = brief.script?.beats ?? [];
  const donts: string[] = [];
  for (const d of review.creator_guidance.donts) {
    const c = STATUS_DOUBT.test(d) || /unless (?:it is )?(?:confirmed|verified)/i.test(d) ? verified.find((x) => matchesClaim(d, x)) : undefined;
    if (c) audit.guidance.removed.push({ text: d, reason: `Contradicts ledger ${c.id} (${c.status}). Replaced with its attribution rule.` }); else donts.push(d);
  }
  // Figures and doses always get their attribution rule: that is where an interpretation does the most damage.
  const numeric = verified.filter((c) => c.kinds.some((k) => k === "quantity" || k === "dose" || k === "price"));
  const copy = [...beats.map((x) => x.says), ...(brief.hooks ?? []).map((h) => h.says)];
  // Safety wording gets one consolidated rule, and only if the copy actually touches it.
  const safety = verified.filter((c) => c.kinds.includes("safety") && copy.some((t) => matchesClaim(t, c)));
  const addedDonts = [
    ...numeric.flatMap((c) => c.restrictions.filter((r) => !/^Use the source's wording/.test(r)).map((r) => `${c.id}: ${r}`)),
    ...(safety.length ? [`${safety.map((c) => c.id).join(", ")}: Safety and "natural" wording is the listing's own, not an independent safety finding. Do not extend it to children, pets, allergies, skin or medical claims.`] : []),
  ];
  const addedDos = numeric.filter((c) => c.kinds.some((k) => k === "quantity" || k === "dose")).map((c) => `${c.id}: ${c.permitted.find((p) => /^The (listing|brand) says/.test(p)) ?? c.permitted[0]}`);
  audit.guidance.added.push(...addedDonts, ...addedDos);
  const adapt = review.creator_guidance.can_adapt.map((a) => {
    const m = a.match(/^beat\s*(\d+)\s*:\s*(.*)$/i);
    if (!m) return a;
    const q = norm(m[2].replace(/^["'“]|["'”]$/g, ""));
    const at = beats.findIndex((x) => q.length >= 8 && norm(x.says).includes(q));
    if (at < 0) return a;
    const right = `Beat ${at + 1}: ${m[2]}`;
    if (at + 1 !== Number(m[1])) audit.guidance.renumbered.push({ from: a, to: right });
    return right;
  });
  return {
    review: {
      creator_guidance: { ...review.creator_guidance, dos: [...review.creator_guidance.dos, ...addedDos], donts: [...donts, ...addedDonts], can_adapt: adapt },
      compliance: { disclosure: review.compliance.disclosure, flags: [...audit.kept, ...audit.corrected.map((c) => c.to)] },
    },
    audit,
  };
}
