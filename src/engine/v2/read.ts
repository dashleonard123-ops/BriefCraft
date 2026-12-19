/**
 * READ-step reliability. The live model twice put "evidence" inside "product" (and repeated it on a retry). That slip has
 * exactly one meaning, so it is repaired, and the repair is reported. Nothing is ever invented: a reply with no evidence
 * anywhere is still an error, and the retry says precisely what is missing.
 */
import type { ZodIssue } from "zod";

export const READ_LAYOUT = `Top-level keys: "product", "evidence", "assumptions", "interesting". They sit side by side. "evidence" is a list at the TOP LEVEL, never inside "product".`;

const MOVABLE = ["evidence", "assumptions", "interesting"] as const;

/** Move a misplaced top-level field out of "product" when the top level lacks it. Returns the repaired object and what moved. */
export function normaliseRead(raw: unknown): { value: unknown; moved: string[] } {
  if (!raw || typeof raw !== "object") return { value: raw, moved: [] };
  const r = raw as Record<string, any>;
  const p = r.product;
  if (!p || typeof p !== "object" || Array.isArray(p)) return { value: raw, moved: [] };
  const moved: string[] = [];
  const next: Record<string, any> = { ...r, product: { ...p } };
  for (const k of MOVABLE) {
    if (next[k] === undefined && Array.isArray(p[k])) { next[k] = p[k]; delete next.product[k]; moved.push(k); }
  }
  return { value: next, moved };
}

/** Say what is wrong in terms a model can act on: which key, where it belongs, and what it saw instead. */
export function explainSchema(issues: ZodIssue[], raw: unknown, topKeys: readonly string[]): string[] {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, any>;
  const out: string[] = [];
  for (const i of issues.slice(0, 8)) {
    const path = i.path.join(".");
    const missing = i.message === "Required" || /undefined/.test(i.message);
    if (missing && i.path.length === 1) {
      const key = String(i.path[0]);
      const inside = Object.entries(r).find(([, v]) => v && typeof v === "object" && !Array.isArray(v) && (v as any)[key] !== undefined);
      out.push(inside
        ? `"${key}" is inside "${inside[0]}". Move it to the top level, beside "${inside[0]}".`
        : `Top-level key "${key}" is missing. Add it beside ${topKeys.filter((k) => k !== key).map((k) => `"${k}"`).join(", ")}.`);
    } else if (missing) {
      out.push(`"${path.split(".").slice(0, -1).join(".") || "(root)"}" needs a "${i.path.at(-1)}" field with a real, non-empty value.`);
    } else if (i.code === "too_big" && i.path.length === 1) {
      out.push(`"${path}" must have at most ${(i as any).maximum} items; you gave more. Keep the best ${(i as any).maximum}.`);
    } else if (i.code === "too_small" && i.path.length === 1) {
      out.push(`"${path}" must have at least ${(i as any).minimum} items.`);
    } else out.push(`${path || "(root)"}: ${i.message}`);
  }
  return out;
}

/** The model sometimes writes four concepts when three are the most the layout allows. Keep the recommended one and the first others. */
export function normaliseDirect(raw: unknown): { value: unknown; note?: string } {
  if (!raw || typeof raw !== "object") return { value: raw };
  const r = raw as Record<string, any>;
  // A story list written as "hook: Creator leans in" is the beat name plus a description; keep the name, record that it was normalised.
  const BEATS = ["hook", "setup", "proof", "turn", "observation", "payoff", "next_step"];
  let storyNote: string | undefined;
  if (Array.isArray(r.concepts)) for (const c of r.concepts) if (c && Array.isArray(c.story)) c.story = c.story.map((x: unknown) => { const m = typeof x === "string" ? x.match(/^\s*([a-z_]+)\s*:/i) : null; if (m && BEATS.includes(m[1].toLowerCase()) && !BEATS.includes(String(x))) { storyNote = "story steps were written as descriptions; the beat names were kept"; return m[1].toLowerCase(); } return x; });
  if (!Array.isArray(r.concepts) || r.concepts.length <= 3) return { value: raw, ...(storyNote ? { note: storyNote } : {}) };
  const rec = r.concepts.find((c: any) => c?.id === r.recommended) ?? r.concepts[0];
  const rest = r.concepts.filter((c: any) => c !== rec).slice(0, 2);
  return { value: { ...r, concepts: [rec, ...rest] }, note: `${r.concepts.length} concepts were given; the recommended one and the first ${rest.length} others were kept` };
}
