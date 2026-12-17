/**
 * Re-run the v2 hard checks on a stored v2 brief, for example after a customer edits a line.
 * Uses the same functions and the same ledger and derived facts as generation, so an edit can never be judged more
 * leniently or more harshly than the original was.
 */
import type { Brief } from "../schema.js";
import { productVocabulary } from "../craft.js";
import { hardFlags, hookGate, type BeatRow } from "./checks.js";
import { flag, readiness, visibleFlags, type Flag } from "./flags.js";
import { budget, recommendedDuration, wordsIn, type Purpose, type Slot } from "./timing.js";
import type { Derived } from "./derive.js";

export function recheckV2(b: Brief) {
  const v = (b.meta.v2 ?? {}) as { derived?: Derived[]; flags?: Flag[] };
  const beats = b.script!.beats;
  const rows: BeatRow[] = beats.map((x, i) => ({ id: `B${i + 1}`, start: x.start, end: x.end, delivery: x.delivery, says: x.says, camera: x.camera, on_screen_text: x.on_screen_text, purpose: x.purpose ?? (i === 0 ? "hook" : i === beats.length - 1 ? "next_step" : "proof"), delivery_notes: x.delivery_notes }));
  const slots: Slot[] = rows.map((r) => ({ id: r.id, purpose: r.purpose as Purpose, start: r.start, end: r.end, seconds: r.end - r.start, ...budget(r.end - r.start, r.purpose === "observation") }));
  const supported = (b.ledger ?? []).filter((c) => c.status === "verified" || c.status === "customer_supplied").map((c) => c.statement);
  const vocab = productVocabulary({ name: b.product?.name, brand: b.product?.brand, category: b.product?.category, facts: supported });
  const lead = b.hooks![b.lead_hook_index];
  const leadOk = !!lead && hookGate(lead.says, vocab, supported, b.input, [...new Set(`${b.product?.brand ?? ""} ${b.product?.name ?? ""}`.match(/[A-Z][A-Za-z-]{3,}/g) ?? [])].filter((w) => !(b.product?.category ?? "").toLowerCase().includes(w.toLowerCase()))).pass;
  const flags = hardFlags({
    beats: rows, hooks: b.hooks!.map((h) => ({ says: h.says, camera: h.camera, on_screen_text: h.on_screen_text })), shots: b.shots!.map((s) => ({ n: s.n, action: s.action, edit_note: s.edit_note, start: Number(s.timestamp.split("-")[0]) })),
    ledger: b.ledger ?? [], derived: v.derived ?? [], input: b.input, seconds: b.script!.target_seconds, slots, leadOk, ledgerProblems: b.meta.ledger_problems, proof: (b.concept as { demo?: string } | undefined)?.demo,
  });
  // Editor notes stay only while the words they quoted are still in the script.
  const text = rows.map((r) => `${r.says} ${r.on_screen_text}`).join(" ").toLowerCase();
  const kept = (v.flags ?? []).filter((f) => f.source === "critic" && (f.quote ? text.includes(((f.quote.match(/“([^”]+)”/) ?? [])[1] ?? "").toLowerCase()) : true));
  const all = [...flags, ...kept];
  const short = all.some((f) => f.code === "timing_short");
  const rec = short ? recommendedDuration(rows.reduce((a, r2) => a + wordsIn(r2.says), 0), b.script!.target_seconds, slots.filter((s) => s.purpose === "observation").reduce((a, s) => a + s.seconds, 0)) : null;
  return { ...readiness(all), flags: all, visible: visibleFlags(all), recommended_duration_s: rec ?? undefined };
}

export const isV2 = (b: Brief) => !!b.meta.v2;
export { flag };
