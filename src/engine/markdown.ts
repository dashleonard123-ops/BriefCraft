import type { Brief } from "./schema.js";
import { scriptWords, WORDS_PER_SECOND } from "./checks.js";

const LABEL: Record<string, string> = {
  verified: "Verified", customer_supplied: "Customer-supplied", external_observation: "External observation",
  creative_hypothesis: "Creative hypothesis", needs_confirmation: "Needs confirmation",
};
const cell = (s: unknown) => String(s ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");

/** Internal strategy view of a brief as Markdown (used for evals and review). */
export function briefToMarkdown(b: Brief): string {
  const out: string[] = [];
  const name = b.product?.name ?? b.input.product_name ?? "Untitled product";
  out.push(`# ${name}: creator brief`, "");
  out.push(`${b.input.platform} · ${b.input.duration_s}s · 9:16 · model ${b.meta.model} · ${b.meta.elapsed_s}s · sources: ${b.meta.sources_mode}`, "");
  if (b.meta.warnings.length) out.push("> **Warnings**", ...b.meta.warnings.map((w) => `> - ${w}`), "");

  if (b.product) {
    out.push("## 01 Product and research", "", b.product.summary, "", "| Id | Fact | Status | Source |", "|---|---|---|---|");
    for (const e of b.evidence ?? []) out.push(`| ${e.id} | ${cell(e.fact)} | ${LABEL[e.label]} | ${cell(e.source)}${e.excerpt ? ` "${cell(e.excerpt)}"` : ""} |`);
    if (b.assumptions?.length) out.push("", "**Assumptions:**", ...b.assumptions.map((a) => `- ${a}`));
    out.push("");
  }
  if (b.strategy && b.audience) {
    const a = b.audience, s = b.strategy;
    out.push("## 02 Creative strategy", "",
      `**Viewer:** ${a.primary_viewer}  `, `**Moment:** ${a.situation}  `, `**Pain:** ${a.pain_point}  `,
      `**Wants:** ${a.desired_outcome}  `, `**Objection:** ${a.main_objection}`, "",
      `**Concept:** ${s.concept}  `, `**Angle:** ${s.angle}  `, `**Feature:** ${s.supporting_feature}  `,
      `**Visual proof:** ${s.visual_proof}  `, `**Motivation:** ${s.emotional_motivation}  `, `**CTA:** ${s.cta}`, "",
      `**Why this angle:** ${s.rationale}`, "", `**Test next:** ${s.test_variation}`, "");
  }
  if (b.hooks) {
    out.push("## 03 Hooks", "");
    b.hooks.forEach((h, i) => out.push(`${i + 1}. **"${h.says}"** (${h.angle}${i === b.lead_hook_index ? ", lead" : ""})  `, `   Camera: ${h.camera}  `, `   Text: ${h.on_screen_text} · ${h.why_relevant} · Motivation: ${h.viewer_motivation}`));
    out.push("");
  }
  if (b.script) {
    const words = scriptWords(b.script.beats);
    out.push("## 04 Timed script", "", `${words} spoken words · about ${Math.round(words / WORDS_PER_SECOND)}s at a natural pace`, "");
    for (const x of b.script.beats) {
      out.push(`**${x.start}-${x.end}s** · ${x.delivery.replace("_", " ")}`, "", x.says ? `> "${x.says}"` : "> (silence)", "",
        `- Camera: ${x.camera}`, ...(x.on_screen_text ? [`- On-screen: ${x.on_screen_text}`] : []),
        ...(x.broll ? [`- B-roll: ${x.broll}`] : []), ...(x.delivery_notes ? [`- Delivery: ${x.delivery_notes}`] : []), "");
    }
    if (b.applied_fixes?.length) out.push("*Compliance edits applied:* " + b.applied_fixes.map((f) => `beat ${f.beat_index + 1} (${f.problem})`).join("; "), "");
  }
  if (b.shots) {
    out.push("## 05 Shot list", "", "| # | Time | Purpose | Framing / angle | Action | Light | Props | Audio |", "|---|---|---|---|---|---|---|---|");
    for (const s of b.shots) out.push(`| ${s.n} | ${s.timestamp} | ${cell(s.purpose)} | ${cell(s.framing)}, ${cell(s.angle)} | ${cell(s.action)} | ${cell(s.lighting)} | ${cell(s.props.join(", "))} | ${cell(s.audio)} |`);
    out.push("", "**Filming checklist**", ...(b.filming_checklist ?? []).map((c) => `- [ ] ${c}`), "");
  }
  if (b.creator_guidance) {
    const g = b.creator_guidance;
    out.push("## 06 Creator guidance", "", "**Do**", ...g.dos.map((d) => `- ${d}`), "", "**Don't**", ...g.donts.map((d) => `- ${d}`), "",
      "**Say it your way:** " + g.can_adapt.join("; "), "", "**Say exactly:** " + (g.must_say_exact.join("; ") || "nothing required"), "");
  }
  if (b.claims) {
    out.push("## Claims for approval", "", "| Claim | Evidence | Status | Qualification |", "|---|---|---|---|");
    for (const c of b.claims) out.push(`| ${cell(c.wording || "(empty slot)")} | ${c.evidence_ids.join(", ")} | ${LABEL[c.status]} | ${cell(c.qualification)} |`);
    out.push("");
  }
  if (b.compliance) out.push("**Disclosure:** " + b.compliance.disclosure, "", ...(b.compliance.flags.length ? ["**Flags:**", ...b.compliance.flags.map((f) => `- ${f}`), ""] : []));
  if (b.testing_recommendations) out.push("## Testing", ...b.testing_recommendations.map((t) => `- ${t}`), "");
  out.push("## 07 Usage rights", "", ...Object.entries(b.usage_rights).map(([k, v]) => `- ${k.replace(/_/g, " ")}: ${v || "-"}`), "");
  return out.join("\n");
}
