/**
 * Re-run the v2 checks on a stored v2 brief, for example after a customer edits a line.
 * Uses the same functions, ledger and derived facts as generation, so an edit is never judged more leniently or more harshly
 * than the original was.
 */
import type { Brief } from "../schema.js";
import { productVocabulary } from "../craft.js";
import { hardFlags, hookGate, type BeatRow } from "./checks.js";
import { Concept } from "./concept.js";
import { voiceFlags } from "../voice/checks.js";
import { borrowedFlags } from "../research/retrieve.js";
import { dialogueFlags, demoFlags, productKind, shotFlags, type ShotLine } from "./creative.js";
import { flag, visibleFlags, type Flag } from "./flags.js";
import { computeStatus } from "./status.js";
import { budgetFor, recommendedDuration, wordsIn, type Purpose, type Slot } from "./timing.js";
import type { Derived } from "./derive.js";

export function recheckV2(b: Brief) {
  const v = (b.meta.v2 ?? {}) as { derived?: Derived[]; flags?: Flag[]; research?: { offered?: { id: string }[] }; voice?: { id?: string } };
  const beats = b.script!.beats;
  const rows: BeatRow[] = beats.map((x, i) => ({ id: `B${i + 1}`, start: x.start, end: x.end, delivery: x.delivery, says: x.says, camera: x.camera, on_screen_text: x.on_screen_text, purpose: x.purpose ?? (i === 0 ? "hook" : i === beats.length - 1 ? "next_step" : "proof"), delivery_notes: x.delivery_notes }));
  const slots: Slot[] = rows.map((r) => ({ id: r.id, purpose: r.purpose as Purpose, start: r.start, end: r.end, seconds: r.end - r.start, ...budgetFor(r.end - r.start, r.purpose as Purpose) }));
  const supported = (b.ledger ?? []).filter((c) => c.status === "verified" || c.status === "customer_supplied").map((c) => c.statement);
  const vocab = productVocabulary({ name: b.product?.name, brand: b.product?.brand, category: b.product?.category, facts: supported });
  const lead = b.hooks![b.lead_hook_index];
  const leadOk = !!lead && hookGate(lead.says, vocab, [...supported, ...(v.derived ?? []).map((d) => d.statement)], b.input, [...new Set(`${b.product?.brand ?? ""} ${b.product?.name ?? ""}`.match(/[A-Z][A-Za-z-]{3,}/g) ?? [])].filter((w) => !(b.product?.category ?? "").toLowerCase().includes(w.toLowerCase()))).pass;
  const concept = b.concept ? Concept.safeParse(b.concept) : undefined;
  const shotRows = b.shots!.map((s) => ({ n: s.n, action: s.action, edit_note: s.edit_note, start: Number(s.timestamp.split("-")[0]) }));
  let flags: Flag[] = hardFlags({
    beats: rows, hooks: b.hooks!.map((h) => ({ says: h.says, camera: h.camera, on_screen_text: h.on_screen_text })), shots: shotRows,
    ledger: b.ledger ?? [], derived: v.derived ?? [], input: b.input, seconds: b.script!.target_seconds, slots, leadOk, ledgerProblems: b.meta.ledger_problems, proof: (b.concept as { demo?: string } | undefined)?.demo,
  });
  if (concept?.success) {
    const kind = productKind(b.product?.name ?? "", supported.join(" "), b.product?.category ?? "");
    const lines: ShotLine[] = b.shots!.map((s) => { const [x, y] = s.timestamp.replace("s", "").split("-").map(Number); return { n: s.n, start: x, end: y, action: s.action, framing: s.framing, placement: s.product_placement, props: s.props }; });
    flags = [...flags, ...dialogueFlags(rows, concept.data, supported.join(" ").toLowerCase()), ...shotFlags(lines, { concept: concept.data, beats: rows, seconds: b.script!.target_seconds, name: b.product?.name ?? "" }), ...demoFlags(lines, rows, concept.data, kind), ...(v.voice?.id ? voiceFlags(rows, { allowSlang: /slang|gen ?z/i.test(b.input?.creator_style ?? ""), voiceId: v.voice.id }) : []), ...borrowedFlags(rows, (v.research?.offered ?? []).map((o) => o.id), vocab)];
  }
  // Editor notes stay only while the words they quoted are still in the script.
  const text = rows.map((r) => `${r.says} ${r.on_screen_text}`).join(" ").toLowerCase();
  const kept = (v.flags ?? []).filter((f) => f.source === "critic" && (f.quote ? text.includes(((f.quote.match(/“([^”]+)”/) ?? [])[1] ?? "").toLowerCase()) : true));
  // Thin-information notes belong to the generation, not the wording, so they carry over.
  const carried = (v.flags ?? []).filter((f) => f.code === "thin_information");
  const all = [...flags, ...kept, ...carried];
  const short = all.some((f) => f.code === "timing_short");
  const rec = short ? recommendedDuration(rows.reduce((a, r2) => a + wordsIn(r2.says), 0), b.script!.target_seconds, slots.map((s) => s.purpose)) : null;
  const st = computeStatus({ researchOk: true, stagesOk: true, hasScript: true, hasValidHook: !!lead && leadOk, flags: all });
  return { creator_ready: st.creator_ready, blockers: st.reasons, status: st.status, label: st.label, note: st.note, flags: all, visible: visibleFlags(all), recommended_duration_s: rec ?? undefined };
}

export const isV2 = (b: Brief) => !!b.meta.v2;
export { flag };
