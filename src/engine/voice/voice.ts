import { z } from "zod";
import data from "./voices.json" with { type: "json" };
import teaching from "./teaching.json" with { type: "json" };

const Fits = z.object({ styles: z.string(), objectives: z.array(z.string()), kinds: z.array(z.enum(["physical", "software", "service"])), shapes: z.array(z.string()), motivations: z.array(z.string()), audience: z.string() });
export const Voice = z.object({
  id: z.string().regex(/^[a-z_]+$/), name: z.string(), reviewStatus: z.enum(["draft_pending_human_review", "approved", "needs_changes", "rejected"]), summary: z.string().min(10),
  does: z.array(z.string()).min(3), avoids: z.array(z.string()).min(2), fits: Fits, blockedWhen: z.array(z.string()),
});
export type Voice = z.infer<typeof Voice>;
export const VOICES: readonly Voice[] = z.object({ schemaVersion: z.string(), voices: z.array(Voice).min(8) }).parse(data).voices;
export const VOICE_IDS = VOICES.map((v) => v.id);
export const voiceById = (id: string) => VOICES.find((v) => v.id === id);

export type VoiceCtx = {
  kind: "physical" | "software" | "service"; audience?: string; objective?: string;
  /** The customer's own "creator style" setting, free text. */
  creatorStyle?: string; storyShape?: string; motivationId?: string; risk?: readonly string[];
};
export type VoicePick = { voice: Voice; score: number; reasons: string[] };

/**
 * Choose the writing approach for this product, audience, objective and the customer's own style wording. The customer's words win:
 * a style that names an approach is worth more than every other signal together. A voice that the product's risk class blocks is never chosen.
 */
export function rankVoices(ctx: VoiceCtx): VoicePick[] {
  const style = (ctx.creatorStyle ?? "").toLowerCase(); const aud = (ctx.audience ?? "").toLowerCase(); const obj = (ctx.objective ?? "").toLowerCase();
  return VOICES.filter((v) => !v.blockedWhen.some((r) => ctx.risk?.includes(r))).map((v) => {
    let score = 0; const reasons: string[] = [];
    if (style && new RegExp(`\\b(?:${v.fits.styles})`, "i").test(style)) { score += 6; reasons.push("the customer's style wording names it"); }
    if (ctx.storyShape && v.fits.shapes.includes(ctx.storyShape)) { score += 2; reasons.push("suits the story shape"); }
    if (ctx.motivationId && v.fits.motivations.includes(ctx.motivationId)) { score += 1.5; reasons.push("suits the motivation"); }
    if (v.fits.kinds.includes(ctx.kind)) { score += 1; reasons.push("suits the product kind"); }
    if (obj && v.fits.objectives.some((o) => obj.includes(o))) { score += 1; reasons.push("suits the objective"); }
    if (v.fits.audience && new RegExp(`\\b(?:${v.fits.audience})`, "i").test(aud)) { score += 1; reasons.push("suits the audience wording"); }
    if (v.id === "casual_conversation") score += 0.25; // the default when nothing else is distinctive
    return { voice: v, score: Math.round(score * 100) / 100, reasons };
  }).sort((a, b) => b.score - a.score || a.voice.id.localeCompare(b.voice.id));
}
/** An explicit choice wins unless the product's risk class blocks it. */
export function selectVoice(ctx: VoiceCtx, explicit?: string): VoicePick & { alternates: string[]; overridden?: string } {
  const ranked = rankVoices(ctx);
  const want = explicit ? ranked.find((r) => r.voice.id === explicit) : undefined;
  const pick = want ?? ranked[0];
  const overridden = explicit && !want ? `"${explicit}" is not available for this product${voiceById(explicit) ? " (its risk class is blocked)" : " (unknown voice)"}` : undefined;
  return { ...pick, reasons: want ? ["chosen by the customer", ...pick.reasons] : pick.reasons, alternates: ranked.filter((r) => r !== pick).slice(0, 2).map((r) => r.voice.id), ...(overridden ? { overridden } : {}) };
}

/** The principles that hold in every voice. Plain statements; no product examples. */
export const CORE_PRINCIPLES = [
  "Use contractions and everyday words. Say numbers the way people do.",
  "Vary the length of your sentences: a short line next to a longer one.",
  "Speak to one person, in a coherent train of thought: each line picks up the one before it (\"so\", \"now\", \"that's why\", an answer to your own question).",
  "Connect each feature to what the creator does or to the situation it matters in, in a few words. A feature on its own is a list.",
  "Say a fact once. If the camera shows it, do not narrate it: say why it matters, or what you are about to do.",
  "Make one promise of curiosity early and settle it before the last beat. Every beat has a job; a beat that repeats the last one is cut.",
  "Attribute a source's figure once, in your own words (\"it says\", \"on the back\", \"on their site\"), never as a repeated \"the listing says\".",
] as const;
export const VOICE_NEVER = "Never invent an experience, a testimonial, a past, a habit, a product result or a feeling the creator has had. The creator may be curious, unsure, doing or noticing now. A viewer's situation is a question or an \"if\", never something that happened to them. No exaggerated enthusiasm, no forced slang, no generic advertising language (\"game-changer\", \"seamless\", \"elevate\", \"unlock\", \"say goodbye to\").";

/** One before-and-after pair for a different kind of product, so the pattern is visible without anything to copy. */
export function teachingPair(voiceId: string, avoidIndustry = ""): { weak: string; improved: string; industry: string } | undefined {
  const t = teaching.examples.find((e) => e.voice === voiceId && e.industry !== avoidIndustry) ?? teaching.examples.find((e) => e.industry !== avoidIndustry);
  return t ? { weak: t.weak, improved: t.improved, industry: t.industry } : undefined;
}

export function voiceBlock(v: Voice, opts: { industry?: string } = {}): string {
  const pair = teachingPair(v.id, opts.industry);
  return `VOICE: ${v.name}. ${v.summary}
- Do: ${v.does.join("; ")}.
- Avoid: ${v.avoids.join("; ")}.
- In every voice: ${CORE_PRINCIPLES.join(" ")}
- ${VOICE_NEVER}${pair ? `\nThe pattern, for an unrelated product (do not borrow its words or objects): flat "${pair.weak}" becomes "${pair.improved}"` : ""}`;
}
