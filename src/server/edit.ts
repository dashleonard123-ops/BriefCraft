import { recheckV2 } from "../engine/v2/recheck.js";
import type { Brief } from "../engine/schema.js";
import { computeReadiness } from "../engine/studio.js";
import type { Specifics } from "../engine/craft.js";

export type Patch = {
  lead_hook_index?: number;
  beats?: { index: number; says?: string; on_screen_text?: string }[];
  checklist?: string[];
};

const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").slice(0, max) : undefined);

export function specificsOf(b: Brief): Specifics {
  return {
    name: b.product?.name, brand: b.product?.brand ?? b.input.brand, category: b.product?.category,
    facts: (b.evidence ?? []).filter((e) => e.label === "verified" || e.label === "customer_supplied").map((e) => e.fact),
    proof: b.strategy?.visual_proof, ledger: b.ledger,
  };
}

/** Apply a customer's edits to a brief. The same readiness rules that ran at generation run again afterwards. */
export function applyPatch(brief: Brief, patch: unknown): { ok: true; brief: Brief } | { ok: false; error: string } {
  if (!patch || typeof patch !== "object") return { ok: false, error: "Send the edits as a JSON object." };
  if (!brief.script || !brief.hooks || !brief.shots) return { ok: false, error: "This brief is incomplete, so it can't be edited yet." };
  const p = patch as Patch;
  const next: Brief = structuredClone(brief);
  const script = next.script!, hooks = next.hooks!, shots = next.shots!;

  if (p.lead_hook_index !== undefined) {
    const i = p.lead_hook_index;
    if (!Number.isInteger(i) || i < 0 || i >= hooks.length) return { ok: false, error: "That hook doesn't exist." };
    next.lead_hook_index = i;
    // The opening beat and opening shot always carry the lead hook. The body is untouched, so the customer is told to re-read it.
    script.beats[0] = { ...script.beats[0], says: hooks[i].says, camera: hooks[i].camera, on_screen_text: hooks[i].on_screen_text };
    shots[0] = { ...shots[0], action: hooks[i].camera };
  }
  for (const e of p.beats ?? []) {
    if (!e || !Number.isInteger(e.index) || e.index < 0 || e.index >= script.beats.length) return { ok: false, error: "That script line doesn't exist." };
    const beat = script.beats[e.index];
    const says = text(e.says, 700), ost = text(e.on_screen_text, 200);
    if (says !== undefined) {
      if (beat.delivery !== "silence" && beat.delivery !== "creator_observation" && !says.trim()) return { ok: false, error: `Line ${e.index + 1} can't be empty.` };
      if (beat.delivery !== "silence" && beat.delivery !== "creator_observation") beat.says = says.trim();
    }
    if (ost !== undefined) beat.on_screen_text = ost.trim();
    if (e.index === 0) {
      // Editing the opening line edits the lead hook too, so the two never disagree.
      hooks[next.lead_hook_index] = { ...hooks[next.lead_hook_index], says: beat.says, on_screen_text: beat.on_screen_text };
    }
  }
  if (p.checklist !== undefined) {
    if (!Array.isArray(p.checklist) || p.checklist.length > 20) return { ok: false, error: "The checklist can have up to 20 items." };
    const list = p.checklist.map((x) => text(x, 200)?.trim() ?? "").filter(Boolean);
    if (list.length < 1) return { ok: false, error: "Keep at least one checklist item." };
    next.filming_checklist = list;
  }
  if (next.meta.v2) {
    // A v2 brief is re-checked with the v2 rules it was generated under.
    const r = recheckV2(next);
    next.meta.creator_ready = r.creator_ready; next.meta.blockers = r.blockers; next.meta.recommended_duration_s = r.recommended_duration_s;
    next.meta.status = r.status; next.meta.status_label = r.label; next.meta.status_note = r.note;
    next.compliance = { disclosure: next.compliance?.disclosure ?? "", flags: r.visible };
    next.meta.v2 = { ...next.meta.v2, flags: r.flags };
    return { ok: true, brief: next };
  }
  const verdict = computeReadiness(next, specificsOf(next));
  next.meta.creator_ready = verdict.creator_ready;
  next.meta.blockers = verdict.blockers;
  next.meta.recommended_duration_s = verdict.recommended_duration_s;
  return { ok: true, brief: next };
}
