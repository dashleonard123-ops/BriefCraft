import { z } from "zod";
import { CRITERIA } from "./prompts.js";

const ids = CRITERIA.map(([id]) => id) as [string, ...string[]];
export const CriticOut = z.object({
  verdicts: z.array(z.object({ criterion: z.enum(ids), verdict: z.enum(["pass", "weak", "fail"]), quote: z.string().default(""), reason: z.string().default(""), fix_hint: z.string().default("") })).min(1),
});
export type Verdict = z.infer<typeof CriticOut>["verdicts"][number];

const norm = (s: string) => s.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();

/** A verdict that is not a pass must quote words that really appear in the script or hooks. Anything else is discarded and counted. */
export function verifyVerdicts(verdicts: Verdict[], texts: { target: string; text: string }[]) {
  const hay = texts.map((t) => ({ target: t.target, text: ` ${norm(t.text)} ` }));
  const kept: (Verdict & { target?: string })[] = []; const discarded: Verdict[] = [];
  for (const v of verdicts) {
    if (v.verdict === "pass") { kept.push(v); continue; }
    const q = norm(v.quote);
    const hit = q.length >= 4 ? hay.find((h) => h.text.includes(` ${q} `) || h.text.includes(q)) : undefined;
    if (hit) kept.push({ ...v, target: hit.target }); else discarded.push(v);
  }
  return { kept, discarded };
}

export const band = (kept: Verdict[]) => {
  const fail = kept.filter((v) => v.verdict === "fail").length, weak = kept.filter((v) => v.verdict === "weak").length;
  return { fail, weak, pass: kept.filter((v) => v.verdict === "pass").length, band: fail >= 3 ? "needs_work" : fail || weak ? "usable_with_edits" : "strong" };
};
