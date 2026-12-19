/**
 * Creative direction cards: the plain-language view of each concept that a customer would choose between, built with no model call
 * from what the strategy step already returned. This is the data for the planned "choose a direction" feature; nothing here changes
 * the website. See docs/creative-direction/DIRECTION_SELECTION_PLAN.md.
 */
import { MOTIVATIONS } from "./motivation.js";
import { SHAPE_BLURB, type StoryShape } from "./taxonomy.js";
import { selectVoice, type VoiceCtx } from "../voice/voice.js";

export type CardConcept = {
  id: string; title?: string; angle: string; viewer: string; viewer_moment?: string; motivation: string; motivation_id?: string; story_shape?: string; demo: string; payoff: string; hook_promise: string;
};
export type DirectionCard = {
  id: string; title: string; openingHook: string; targetViewer: string; motivation: string; motivationId?: string; storytelling: string; demonstration: string; payoff: string;
  creatorStyle: { id: string; name: string }; recommended: boolean; whyRecommended?: string[];
};
const sentence = (s: string) => { const t = s.trim().replace(/\s+/g, " "); return t ? t[0].toUpperCase() + t.slice(1).replace(/([^.!?])$/, "$1.") : t; };
const motivationName = (c: CardConcept) => MOTIVATIONS.find((m) => m.id === c.motivation_id)?.name ?? c.motivation;

/** A short title when the model gave none: the motivation and the shape, in words. */
export function fallbackTitle(c: CardConcept): string {
  const shape = c.story_shape && c.story_shape in SHAPE_BLURB ? c.story_shape.replace(/_/g, " ") : c.angle.replace(/_/g, " ");
  return `${motivationName(c)}: ${shape}`;
}

export function directionCards(concepts: readonly CardConcept[], opts: { hooks: Record<string, string>; recommendedId: string; recommendedBy?: "model" | "code"; reasons?: string[]; voiceCtx: Omit<VoiceCtx, "storyShape" | "motivationId"> }): DirectionCard[] {
  return concepts.map((c) => {
    const voice = selectVoice({ ...opts.voiceCtx, storyShape: c.story_shape, motivationId: c.motivation_id });
    const rec = c.id === opts.recommendedId;
    return {
      id: c.id, title: c.title?.trim() || fallbackTitle(c), openingHook: opts.hooks[c.id] ?? "", targetViewer: sentence(c.viewer_moment ? `${c.viewer} (${c.viewer_moment.replace(/\?$/, "")}?)`.replace(/\?\)\.?$/, "?)") : c.viewer),
      motivation: motivationName(c), motivationId: c.motivation_id,
      storytelling: c.story_shape && c.story_shape in SHAPE_BLURB ? sentence(SHAPE_BLURB[c.story_shape as StoryShape]) : sentence(c.angle.replace(/_/g, " ")),
      demonstration: sentence(c.demo), payoff: sentence(c.payoff), creatorStyle: { id: voice.voice.id, name: voice.voice.name },
      recommended: rec, ...(rec ? { whyRecommended: [opts.recommendedBy === "code" ? "chosen by BriefCraft's scoring over the model's own pick" : "the model's pick, kept by BriefCraft's scoring", ...(opts.reasons ?? [])] } : {}),
    };
  });
}

/** The customer's choice, or "auto" for BriefCraft's recommendation. An unknown id falls back to the recommendation, and says so. */
export function chooseDirection(cards: readonly DirectionCard[], choice: string | "auto"): { id: string; by: "customer" | "briefcraft"; note?: string } {
  const rec = cards.find((c) => c.recommended)?.id ?? cards[0]?.id;
  if (choice === "auto") return { id: rec, by: "briefcraft" };
  if (cards.some((c) => c.id === choice)) return { id: choice, by: "customer" };
  return { id: rec, by: "briefcraft", note: `"${choice}" is not one of the directions, so the recommended one was used` };
}
