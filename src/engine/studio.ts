import type { Brief } from "./schema.js";
import { checkHooks, checkScript, checkShots, recommendDuration, scriptWords, wordRange } from "./checks.js";
import { groundClaims } from "./evidence.js";
import { checkFourS, craftIssues, fourS, fourSPasses, productVocabulary, unsupportedClaims, type Specifics } from "./craft.js";

/** Keep the draft visible to its owner. This never grants approval to share it. */
export function reviewIssues(b: Brief): string[] {
  const issues: string[] = [];
  for (const stage of ["research", "strategy", "hooks", "script", "review"]) {
    if (!b.meta.stages[stage]?.ok) issues.push(`Finish the ${stage} stage.`);
  }
  if (!b.hooks || !b.script || !b.shots || !b.creator_guidance || !b.claims || !b.compliance)
    return [...issues, "Complete the missing brief sections before handoff."];
  const beats = b.script.beats;
  const lead = b.hooks[b.lead_hook_index];
  if (!lead || !beats[0] || lead.says !== beats[0].says ||
      lead.camera !== beats[0].camera || lead.on_screen_text !== beats[0].on_screen_text ||
      b.shots[0]?.action !== lead.camera) issues.push("Align the lead hook, first beat and opening shot.");
  if (b.meta.v2) {
    // v2 briefs carry their own structured findings; the v1 heuristics below were written for the v1 shape.
    return [...new Set([...issues, ...b.compliance.flags, ...b.meta.warnings])];
  }
  const checks = [...checkHooks(b.hooks), ...checkScript(beats, b.script.target_seconds), ...checkShots(b.shots, beats)];
  issues.push(...checks.map(i => i.message));
  issues.push(...craftIssues({
    beats, hooks: b.hooks, shots: b.shots, input: b.input,
    specifics: {
      name: b.product?.name, brand: b.product?.brand, category: b.product?.category,
      facts: (b.evidence ?? []).filter(e => e.label === "verified" || e.label === "customer_supplied").map(e => e.fact),
      proof: b.strategy?.visual_proof, ledger: b.ledger,
    },
  }).map(i => i.message));
  const audited = groundClaims(b.claims, b.evidence ?? []);
  for (const [i, c] of audited.claims.entries()) {
    if (b.claims[i].status !== c.status || (c.status === "verified" && b.meta.sources_mode !== "url"))
      issues.push(`Check the source label for claim ${i + 1}.`);
  }
  const spoken = beats.map(x => x.says).join(" ").toLowerCase();
  for (const line of b.creator_guidance.must_say_exact)
    if (line.trim() && !spoken.includes(line.trim().toLowerCase())) issues.push(`Required wording missing from script: ${line}`);
  return [...new Set([...issues, ...b.meta.warnings, ...b.compliance.flags])];
}

/**
 * One projection over the latest reviewed beats. Never persist a second script.
 * The creator object is an allow-list, not a copy of the full internal brief.
 */
export function studioSections(b: Brief) {
  const issues = reviewIssues(b);
  const creator_handoff = b.script && b.shots && b.creator_guidance && b.compliance &&
    ["research", "strategy", "hooks", "script", "review"].every(k => b.meta.stages[k]?.ok) && b.meta.creator_ready !== false
    ? {
        status: "Draft for brand review",
        product: b.product?.name ?? b.input.product_name ?? "Untitled product",
        brand: b.product?.brand || b.input.brand || b.usage_rights.brand,
        platform: b.input.platform,
        seconds: b.script.target_seconds,
        objective: b.input.objective || b.strategy?.cta || "",
        // This is the only text to put on a teleprompter.
        read_aloud: b.script.beats.filter(x => x.delivery !== "silence").map(x => x.says.trim()).filter(Boolean).join("\n"),
        cues: b.script.beats.map(({ start, end, delivery, camera, on_screen_text, broll, delivery_notes }) =>
          ({ start, end, delivery, camera, on_screen_text, broll, delivery_notes })),
        shots: b.shots,
        checklist: b.filming_checklist ?? [],
        guidance: b.creator_guidance,
        disclosure: b.compliance.disclosure,
        terms: b.usage_rights,
      }
    : null;
  return {
    product_and_research: {
      product: b.product, evidence: b.evidence ?? [], assumptions: b.assumptions ?? [],
      source_mode: b.meta.sources_mode, source_url: b.meta.source_url, audience: b.audience,
      strategy: b.strategy, tests: b.testing_recommendations ?? [], claims: b.claims ?? [], review: issues,
      readiness: { creator_ready: b.meta.creator_ready ?? null, blockers: b.meta.blockers ?? [], recommended_duration_s: b.meta.recommended_duration_s ?? null },
    },
    hooks: { options: b.hooks ?? [], selected: b.lead_hook_index },
    script: b.script ?? null,
    shot_list: { shots: b.shots ?? [], checklist: b.filming_checklist ?? [] },
    creator_handoff,
  };
}

// Local internal preview only. Never insert generated Markdown as trusted HTML.
const clean = (text: string) => text.replace(/[\r\n]+/g, " ").replace(/[&]/g, "&amp;")
  .replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/([\\`*_[\]~|])/g, "\\$1");

export function creatorPreview(b: Brief): string {
  const h = studioSections(b).creator_handoff;
  if (!h) {
    const blockers = b.meta.blockers ?? [];
    if (!blockers.length) return "# Incomplete draft\n\nFinish generation and review before preparing a creator handoff.\n";
    return `# Not creator-ready\n\nResolve these before sharing with a creator:\n\n${blockers.map(x => "- " + clean(x)).join("\n")}\n`;
  }
  const lines = [
    `# ${clean(h.product)}`, "", `**${h.status} · Check the internal brief before sharing.**`, "",
    `${clean(h.brand)} · ${clean(h.platform)} · ${h.seconds}s · ${clean(h.terms.aspect_ratio)}`,
    "", `Creator — ${clean(h.terms.creator)}  `, `Due — ${clean(h.terms.delivery_date)}`,
    ...(h.objective ? ["", clean(h.objective)] : []),
    "", "## Read aloud", "", ...h.read_aloud.split("\n").flatMap(line => [clean(line), ""]),
    "## Film this", "",
  ];
  for (const c of h.cues) {
    lines.push(`**${c.start}–${c.end}s · ${clean(c.delivery.replace("_", " "))}**`, "", clean(c.camera));
    if (c.on_screen_text) lines.push("", `On screen — ${clean(c.on_screen_text)}`);
    if (c.broll) lines.push("", `B-roll — ${clean(c.broll)}`);
    if (c.delivery_notes) lines.push("", clean(c.delivery_notes));
    lines.push("");
  }
  lines.push("## Shot checklist", "");
  for (const s of h.shots) {
    lines.push(`- [ ] ${clean(s.timestamp)} · ${clean(s.framing)} · ${clean(s.action)}`);
  }
  lines.push("", ...h.checklist.map(x => `- [ ] ${clean(x)}`));
  for (const [heading, entries] of [
    ["Keep exact", h.guidance.must_say_exact], ["Make it yours", h.guidance.can_adapt],
    ["Do", h.guidance.dos], ["Avoid", h.guidance.donts],
  ] as const) {
    if (entries.length) lines.push("", `## ${heading}`, "", ...entries.map(x => "- " + clean(x)));
  }
  lines.push("", "## Disclosure", "", clean(h.disclosure), "", "## Delivery and usage", "");
  const pending: string[] = [];
  for (const [key, value] of Object.entries(h.terms)) {
    if (["note", "brand", "creator", "delivery_date", "aspect_ratio"].includes(key) || !value) continue;
    const label = key.replace(/_/g, " ");
    if (value === "Not confirmed") pending.push(label);
    else lines.push(`- ${label} — ${clean(value)}`);
  }
  if (pending.length) lines.push("", "Not confirmed — " + pending.join(", ") + ".");
  lines.push("", clean(h.terms.note), "");
  return lines.join("\n");
}

/** Codes that stop a brief being creator-ready: a creator would have to say or film something unsupported, invented or unfilmable. */
const BLOCKING = new Set([
  "example_copy",
  "unsupported_claim", "unsupported_cta", "missing_cta", "internal_note_in_dialogue", "paraphrase_repeat", "repeated_line",
  "invented_experience", "invented_testimonial", "invented_urgency", "invented_result",
  "proof_unprovable", "dialogue_direction", "banned",
  "unsupported_dosage", "unattributed_quantity", "unsupported_performance", "unsupported_availability",
]);

/**
 * Decide whether a finished brief can be handed to a creator. Anything unresolved blocks it, with the reason.
 * The unresolved list comes from the review stage: fixes that could not be applied safely and claims no fix covered.
 */
export function computeReadiness(b: Brief, specifics: Specifics, unresolved: string[] = []) {
  // Unresolved review items recorded at generation time always count, so a re-check can never be more lenient than generation was.
  const blockers: string[] = [...unresolved, ...(b.meta.review_blockers ?? [])];
  if (!b.script || !b.hooks || !b.shots) return { creator_ready: false, blockers: ["The brief is incomplete."], recommended_duration_s: undefined };
  const words = scriptWords(b.script.beats);
  const requested = b.script.target_seconds;
  const range = wordRange(requested);
  let recommended: number | undefined;
  if (words < range.min || words > range.max) {
    const shorter = words < range.min ? recommendDuration(words, requested) : null;
    if (shorter) recommended = shorter;
    blockers.push(`The script has ${words} words; ${requested}s needs ${range.min}-${range.max}. ${words < range.min
      ? (shorter ? `The product information supports about ${shorter}s of honest dialogue, so a ${shorter}s video is recommended instead of adding filler.` : "There isn't enough supported material for this length, so choose a shorter video or add product detail.")
      : "Trim the script."}`);
  }
  for (const i of craftIssues({ beats: b.script.beats, hooks: b.hooks, shots: b.shots, input: b.input, specifics }))
    if (BLOCKING.has(i.code)) blockers.push(i.message);
  const lead = b.hooks[b.lead_hook_index];
  if (lead) {
    const vocab = productVocabulary(specifics);
    const facts = specifics.facts ?? [];
    for (const m of checkFourS([lead], vocab, facts, b.input)) blockers.push(m.message.replace(/^Hook 1/, "The lead hook"));
    if (!fourSPasses(fourS(lead.says, vocab))) blockers.push("The lead hook does not pass all four of the 4 S's.");
    if (unsupportedClaims(lead.says, facts).length) blockers.push("The lead hook makes a claim no supplied fact supports.");
  }
  const unique = [...new Set(blockers)];
  return { creator_ready: unique.length === 0, blockers: unique, recommended_duration_s: recommended };
}
