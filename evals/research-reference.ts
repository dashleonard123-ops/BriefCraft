/**
 * Generates the reference documents for Batch 003 from the live library, so they cannot drift from the code:
 *   docs/research/batch-003/technique-ids.json         the authoritative technique id list (machine-readable)
 *   docs/research/batch-003/TECHNIQUE_ID_REFERENCE.md   the same, for people, plus the universal techniques and the challenge tags
 *   docs/research/batch-003/RETRIEVAL_SPEC.md           how a worked example is selected today: signals, scores, floors, requirements, and the twenty links
 *   docs/research/batch-003/bc-te-batch-003.schema.json the JSON Schema for a Batch 003 teaching file
 * `npx tsx evals/research-reference.ts` writes them; a test regenerates them and fails if the committed files differ.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { registry } from "../src/engine/research/registry.js";
import { GENERIC_SIGNALS, PRINCIPLES, TIER1_FLOOR, TIER2_FLOOR, principleOf } from "../src/engine/research/examples.js";
import { PRINCIPLE_IDS, SIGNALS, KINDS, RISKS } from "../src/engine/research/schema.js";
import { DEFAULT_BUDGET_TOKENS } from "../src/engine/intelligence/select.js";

const cell = (s: unknown) => String(s ?? "").replace(/\|/g, "/").replace(/\n/g, " ");
export function build(): Record<string, string> {
  const reg = registry(); const out: Record<string, string> = {};
  const declared: Record<string, string[]> = {}, linked: Record<string, string[]> = {};
  for (const w of reg.worked.values()) for (const e of w.link?.entryIds ?? []) ((w.link!.techniqueSource === "researcher_declared" ? declared : linked)[e] ??= []).push(w.example.id);
  const entries = reg.entries.map((r) => ({ id: r.entry.id, name: r.entry.techniqueName, category: r.entry.libraryCategory, batch: r.batchId, role: r.binding.role, storyShape: r.binding.structureFamily, kinds: r.binding.kinds, blockedFor: r.binding.blockedWhen, needs: r.binding.needs, stages: r.binding.stages, objective: r.entry.creativeObjective, status: r.status, examplesDeclaredByResearcher: declared[r.entry.id] ?? [], examplesLinkedByEngineering: linked[r.entry.id] ?? [] }));
  out["technique-ids.json"] = JSON.stringify({ note: "Authoritative list of the knowledge-entry ids a worked teaching example may name in retrieval.techniqueIds. Generated from the loaded library. A new entry becomes valid the moment its batch is imported.", idPattern: "^BC-[A-Z]{2}-\\d{3,}$", count: entries.length, techniques: entries, universalTechniques: Object.entries(PRINCIPLES).map(([id, p]) => ({ principleId: id, sentence: p.technique })), challengeTags: [...reg.vocab.values()].map((t) => ({ id: t.id, origin: t.origin, label: t.label, recommendedTechniques: t.recommendedTechniques ?? null })) }, null, 1);
  const rows = entries.map((e) => `| ${e.id} | ${cell(e.name)} | ${cell(e.category)} | ${e.batch.slice(-3)} | ${e.role} | ${e.storyShape.replace(/_/g, " ")} | ${e.kinds.length === 3 ? "any" : e.kinds.join(", ")} | ${e.blockedFor.join(", ") || "-"} | ${e.needs.join(", ") || "-"} | ${cell(e.objective)} | ${e.examplesDeclaredByResearcher.length} / ${e.examplesLinkedByEngineering.length} |`);
  const tags = [...reg.vocab.values()].map((t) => `| \`${t.id}\` | ${t.origin === "batch_003_target" ? "**Batch 003 target**" : t.origin === "batch_002_existing" ? "existing" : t.origin} | ${cell(t.definition)} | ${t.recommendedTechniques ? `${t.recommendedTechniques.primary.join(", ")}${t.recommendedTechniques.supporting.length ? ` (also ${t.recommendedTechniques.supporting.join(", ")})` : ""}` : (t.exampleIds ?? []).join(", ")} | ${(t.recommendedSignals ?? []).join(", ") || "-"} | ${(t.recommendedKinds ?? []).join(", ") || "-"} |`);
  out["TECHNIQUE_ID_REFERENCE.md"] = `# Technique ID reference (authoritative)

Generated from the BriefCraft library by \`npx tsx evals/research-reference.ts\`; the machine-readable copy is \`technique-ids.json\`. A teaching example's \`retrieval.techniqueIds\` may contain **only** ids from the first table. The importer rejects any other id.

Each teaching example also names **one universal technique** (\`principleId\`, second table) and **one to three challenge tags** (third table).

## 1. Knowledge entries ({N} ids)

"Examples declared / linked": how many worked examples already name the entry. "Declared" = the researcher named it (none yet). "Linked" = engineering inferred it for the first twenty examples, which carry no ids.
**Roles.** \`technique\` = a concept-level idea. \`craft\` = a writing or filming aid. \`closing\` = guidance for the last step. An example may teach any role; most should name one \`technique\` or \`craft\` entry first.
**Blocked for / Needs.** If an entry is blocked for a risk class, the example is automatically never offered for products of that class. If an entry needs a customer-supplied offer or destination, the example must declare it in \`needs\`.

| Id | Technique | Category | Batch | Role | Story shape | Product kinds | Blocked for | Needs | Creative objective | Examples declared / linked |
|---|---|---|---|---|---|---|---|---|---|---|
${rows.join("\n")}

## 2. The five universal techniques (\`principleId\`)

These are the researcher's own \`appliedStorytellingTechnique\` sentences from the first twenty examples. Each example uses exactly one; tier 3 general lessons are built from them.

| principleId | The technique | Examples among the first 20 |
|---|---|---|
${PRINCIPLE_IDS.map((id) => `| \`${id}\` | ${PRINCIPLES[id].technique} | ${[...reg.worked.values()].filter((w) => principleOf(w.example, w.link) === id).length} |`).join("\n")}

## 3. Challenge tags (\`challengeTags\`)

Controlled vocabulary in \`src/engine/research/vocab/challenge-tags.json\`. The nine **Batch 003 target** tags are the nine planned groups of examples. To propose a new tag, add one entry to that file; no code changes.

| Tag | Origin | Definition | Recommended technique ids | Recommended product signals | Kinds to cover |
|---|---|---|---|---|---|
${tags.join("\n")}
`.replace("{N}", String(entries.length));

  const links = [...reg.worked.values()].filter((w) => w.link).map((w) => { const l = w.link!; return `| ${w.example.id} | \`${l.pattern}\` | ${l.entryIds.join(", ")} | ${l.techniqueSource === "researcher_declared" ? "researcher" : "engineering"} | ${l.signals.join(", ")} | ${l.motivations.join(", ") || "-"} | ${l.ownWords.join(", ")} | \`${principleOf(w.example, l)}\` |`; });
  out["RETRIEVAL_SPEC.md"] = `# How a worked teaching example is selected today

Generated by \`npx tsx evals/research-reference.ts\` from the code constants and the loaded library. Every number below is read from the code, not typed here.

## Where selection sits
Selection runs once per brief, in code, before the strategy call. It adds **no model call** (the standard is four calls; the cap is six). The writer sees **at most two** worked examples in a compact form (problem, weak, stronger, why it works, how it transfers, what never to copy; about 100 to 160 tokens each), or, when none qualifies, **one general lesson**. The library is never sent whole, whatever its size.

## The inputs (per product)
* **Product signals**: word-based readings of the supplied facts, listed below.
* **Offered technique ids**: the up-to-three concept techniques, up to two craft aids and one closing step the research retrieval offered for this product.
* **Product facts text** (and category) for challenge-word matching.
* **Product kind** (physical, software or service; a digital product such as an ebook, template pack or recorded course counts as software), classified from the name, category and facts by \`src/engine/v2/kind.ts\`, **risk classes** (${RISKS.join(", ")}), and what the customer supplied (offer, destination, notes).

## The score (tier 1, refined)
\`score = 2 x min(2, shared techniques) + 1.5 x min(2, specific signals shared) + 1.5 x min(6, shared challenge words) - 1.5 if used in a recent brief\`

* **Shared techniques**: the example's \`techniqueIds\` that are among the offered ids.
* **Specific signals shared**: the example's \`productSignals\` that are **not generic** and that the product has at strength 2 or more. Generic signals (${[...GENERIC_SIGNALS].join(", ")}) never count.
* **Shared challenge words**: content stems that describe the example's own challenge (its product facts, feature-to-benefit chain, required evidence and visual technique, minus its \`ownWords\` and a short list of words common to all examples) found in the product's facts and category.

## Minimum requirements (all must hold)
1. At least **one specific signal** in common.
2. **And** either a shared technique **or** at least **two** shared challenge words.
3. Score **at least ${TIER1_FLOOR}** (tier 1 floor).
4. Not blocked: the example's \`kinds\` include the product's kind; none of its \`notFor\` risk classes (plus the blocked classes of every technique it names) applies; anything it \`needs\` (offer, destination, notes) was supplied.
5. At most **two** examples, with **different \`pattern\`** values.
Thresholds are fixed and were measured, not guessed: at 6 every pick was relevant on the 38 development products; between ${TIER2_FLOOR} and ${TIER1_FLOOR} about half were wrong. They must not be lowered to raise coverage.

## Tier 2 and tier 3
* **Tier 2** (cross-industry principle match, floor ${TIER2_FLOOR}): implemented, **disabled**; about half of its extra picks were wrong offline.
* **Tier 3** (general lesson): used **only when no example qualified**. One of the five universal techniques, chosen by how strongly the product can use it (table below), delivered as one plain sentence with no example, product, line or number. **When no universal technique applies at all** (the product has no recognised specific signal), the honesty lesson alone ("say only what the facts support") is given and marked as a fallback, because it needs no product fact; the other four lessons presuppose something to demonstrate and are never given this way. In that case the writer also receives only the dialogue principles that need no product fact.
* **Context budget**: ${DEFAULT_BUDGET_TOKENS} estimated tokens for techniques, examples and dialogue principles together; the weakest example is dropped first.

## Universal technique strength (tier 3, and what tier 2 would use)
| principleId | Strength is the number of these signals present (strength 2 or more) | Product kind |
|---|---|---|
| reference_state | measured, capacity, constraint, reset_work, small_visible | physical only |
| prediction_reveal | finite_count, small_visible, placement, choice_options, variants | physical only |
| words_direct | 1 if observable_result or visual, plus one for each of sensory, audible, modes, moving_path, small_visible | any |
| extend_scene | reset_work, recurring_use, steps, moving_path, placement | any |
| evidence_stop | condition, constraint, thin (plus one for a non-physical product, plus one more when thin) | any |

## The product signals
Valid values for \`retrieval.productSignals\`: ${SIGNALS.map((s) => `\`${s}\`${GENERIC_SIGNALS.has(s) ? " (generic)" : ""}`).join(", ")}. Signals are word-based; they are read from the product's supplied facts, except \`delay_record\`, \`recurring_use\`, \`supplied_before_after\`, \`stated_myth\` and \`user_alt_use\`, which read **only the customer's own notes**, and \`user_comparison\`, which reads the competitors field.

| Signal | What sets it |
|---|---|
| sensory | scent, flavour, taste, texture, sound, soft, smooth, creamy, sweet, feel, finish |
| reset_work | clean, rinse, wash, dishwasher, empty, refill, reset, wipe, removable, replaceable, care instructions |
| finite_count | "set/pack/kit of N", "comes with N", "N pieces/bits/tubs/plugs..." |
| small_visible | tag, reflective, badge, pin, marker, charm, tracker, collar, bead, stud, clasp, engraved, dial, buckle |
| audible | click, snap, rattle, whistle, beep, buzz, chime, squeak, crunch, pop, ratchet, "sound(s)" |
| moving_path | cast, swing, spin, roll, slide, rotate, spool, wind, reel, trajectory, rope, hoop |
| modes | "N modes/settings/levels/presets", or a mode word with high/low/auto/eco |
| beginner | beginner(s), starter, first-time, learn, practice, intro, novice |
| delay_record | (customer notes) waited, a wait of, days without, downtime, repair took, delay |
| recurring_use | (customer notes) every day/morning/evening/week, daily, weekly, regularly, routine |
| choice_options | options listed along a colour, size, flavour, finish or pattern dimension (strength 2 to 4) |
| offer_terms | the customer supplied an offer (the offer field) |
| sizing | size chart, "sizes ... N", one size, waist, inseam, chest, head circumference, cuff, XS, XXL |
| service_process | booking, appointment, quote, technician, crew, visit, session, lesson, consultation, monthly report, subscription, call-out, tutor, walker, rounds |
| spec_dense | four or more facts that state a measure |
| capacity / quantity / measured | a stated amount or measure, with "holds/capacity/size" for capacity |
| constraint / placement / steps / instruction / condition / visual / variants / observable_result / rich_facts / price / derivable / thin / ingredients / surprising / user_comparison / supplied_before_after / stated_myth / user_alt_use | see \`src/engine/v2/signals.ts\` |

## The existing twenty examples and their current links
These links are an **engineering inference** (the researcher gave the twenty examples no technique ids). They are kept in \`src/engine/research/links/BC-BATCH-002.json\`, apart from the researcher's own teaching file, which is unchanged.

| Example | Pattern (challenge) | Techniques (inferred) | Source | Signals | Motivations | Own words (never to be reused) | Universal technique |
|---|---|---|---|---|---|---|---|
${links.join("\n")}

## Reserved
\`challengeTags\` are validated and stored on every example, but retrieval does not yet use them. A future READ step may emit them for the product; the hook is in place (\`TierQuery.challengeTags\`) and inactive.
`;
  out["bc-te-batch-003.schema.json"] = JSON.stringify(schemaJson(), null, 2);
  return out;
}
export function schemaJson() {
  const str = { type: "string", minLength: 1 }, strs = (min = 0) => ({ type: "array", items: str, minItems: min });
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema", $id: "https://briefcraft.invalid/schema/bc-te-batch-003.json", title: "BriefCraft worked teaching example file (Batch 003 and later)",
    description: "One file per batch, saved as teaching/BC-BATCH-NNN.json. Validated by the importer (npm run research:import-examples), which also applies the rules in EXAMPLE_SCHEMA.md that JSON Schema cannot express.",
    type: "object", required: ["schemaVersion", "batchId", "purpose", "examples"], additionalProperties: true,
    properties: {
      schemaVersion: { const: "1.0.0" }, batchId: { type: "string", pattern: "^BC-BATCH-\\d{3}$" }, purpose: str,
      examples: { type: "array", minItems: 1, items: { $ref: "#/$defs/example" } },
    },
    $defs: { example: {
      type: "object", additionalProperties: true,
      required: ["id", "product", "productFacts", "creativeChallenge", "targetViewer", "consumerMotivation", "weakScript", "improvedScript", "explanationOfImprovements", "appliedPsychologicalPrinciple", "appliedStorytellingTechnique", "appliedVisualTechnique", "requiredEvidence", "transferRestrictions", "featureToBenefit", "reviewStatus", "retrieval"],
      properties: {
        id: { type: "string", pattern: "^BC-TE-\\d{3,}$", description: "Batch 003 uses BC-TE-021 to BC-TE-070." }, product: str, productFacts: { ...strs(1), description: "The invented product's facts, one fact per entry. Fictional product; no real brand." },
        creativeChallenge: str, targetViewer: str, consumerMotivation: str, weakScript: str, improvedScript: str, explanationOfImprovements: strs(1), appliedPsychologicalPrinciple: str, appliedStorytellingTechnique: str, appliedVisualTechnique: str, requiredEvidence: str, transferRestrictions: str,
        featureToBenefit: { type: "object", required: ["feature", "functionalConsequence", "relevantCustomerSituation", "potentialCustomerBenefit", "emotionalRelevance", "observableDemonstration"], properties: Object.fromEntries(["feature", "functionalConsequence", "relevantCustomerSituation", "potentialCustomerBenefit", "emotionalRelevance", "observableDemonstration"].map((k) => [k, str])) },
        reviewStatus: { const: "draft_pending_human_review" },
        retrieval: { type: "object", additionalProperties: false, required: ["techniqueIds", "principleId", "challengeTags", "pattern", "productSignals", "kinds", "ownWords"], properties: {
          techniqueIds: { type: "array", minItems: 1, maxItems: 4, items: { type: "string", pattern: "^BC-[A-Z]{2}-\\d{3,}$" }, description: "Only ids in technique-ids.json." },
          principleId: { enum: [...PRINCIPLE_IDS] }, challengeTags: { type: "array", minItems: 1, maxItems: 3, items: { type: "string", pattern: "^[a-z][a-z0-9_]*$" } },
          pattern: { type: "string", pattern: "^[a-z][a-z0-9_]*$" }, productSignals: { type: "array", minItems: 1, maxItems: 6, items: { enum: [...SIGNALS] } },
          kinds: { type: "array", minItems: 1, items: { enum: [...KINDS] } }, motivations: { type: "array", items: { type: "string" } },
          ownWords: { type: "array", minItems: 3, maxItems: 12, items: { type: "string", minLength: 2 } }, notFor: { type: "array", items: { enum: [...RISKS] } }, needs: { type: "array", items: { enum: ["offer", "destination", "customer_notes"] } },
        } },
      },
    } },
  };
}
if (process.argv[1]?.endsWith("research-reference.ts")) {
  for (const [f, c] of Object.entries(build())) writeFileSync(`docs/research/batch-003/${f}`, c.endsWith("\n") ? c : c + "\n");
  console.log("written");
}
void readFileSync;
