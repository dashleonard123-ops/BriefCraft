/**
 * Technical completion is not creative readiness. A brief gets exactly one of five statuses, decided from structured findings:
 *   generation_failed       nothing usable was produced
 *   incomplete_draft        a required step did not finish, or no valid hook exists
 *   needs_factual_review    something is not supported by the product information (or the information is too thin)
 *   needs_creative_editing  the writing or filming plan has problems a person should fix
 *   ready_for_creator_review every automated check passed
 * "Ready" means only that. The checks are partly lexical and cannot judge whether a script will sell.
 */
import type { Flag } from "./flags.js";

export type Status = "generation_failed" | "incomplete_draft" | "needs_factual_review" | "needs_creative_editing" | "ready_for_creator_review";

export const STATUS_LABEL: Record<Status, string> = {
  generation_failed: "Generation failed",
  incomplete_draft: "Incomplete draft",
  needs_factual_review: "Needs factual review",
  needs_creative_editing: "Needs creative editing",
  ready_for_creator_review: "Ready for creator review",
};

export const READY_NOTE = "Automated checks passed. They look for unsupported claims, timing, filming and structure problems; they cannot prove the writing will perform, so a person should still read it aloud before it goes to a creator.";

export function computeStatus(c: { researchOk: boolean; stagesOk: boolean; hasScript: boolean; hasValidHook: boolean; flags: readonly Flag[]; incompleteReasons?: string[] }) {
  const open = c.flags.filter((f) => f.severity !== "note");
  const factual = open.filter((f) => f.kind === "factual" || f.kind === "info");
  const creative = open.filter((f) => f.kind === "creative");
  const texts = (fs: readonly Flag[]) => [...new Set(fs.map((f) => f.text))];
  let status: Status;
  let reasons: string[];
  if (!c.researchOk) { status = "generation_failed"; reasons = c.incompleteReasons?.length ? c.incompleteReasons : ["The product information could not be read into usable facts."]; }
  else if (!c.stagesOk || !c.hasScript || !c.hasValidHook) { status = "incomplete_draft"; reasons = c.incompleteReasons?.length ? c.incompleteReasons : [!c.hasValidHook ? "No hook passed the hook checks, so no script was written." : "A step did not finish, so the draft is incomplete."]; }
  else if (factual.length) { status = "needs_factual_review"; reasons = texts(factual); }
  else if (creative.length) { status = "needs_creative_editing"; reasons = texts(creative); }
  else { status = "ready_for_creator_review"; reasons = []; }
  return { status, label: STATUS_LABEL[status], reasons, creator_ready: status === "ready_for_creator_review", note: status === "ready_for_creator_review" ? READY_NOTE : undefined,
    factual: texts(factual), creative: texts(creative) };
}
