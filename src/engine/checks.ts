import type { z } from "zod";
import type { Beat, Hook, Shot } from "./schema.js";

/** Deterministic quality checks. Used by the pipeline to decide what to repair, and by the evals. */

export const WORDS_PER_SECOND = 2.2;

/** The accepted spoken-word range for a target length: 85% to 115% of 2.2 words per second. */
export function wordRange(seconds: number) {
  const target = Math.round(seconds * WORDS_PER_SECOND);
  return { target, min: Math.ceil(target * 0.85), max: Math.floor(target * 1.15) };
}
export const BANNED_PHRASES = [
  "game changer", "game-changer", "you need this in your life", "this changed everything", "changed my life",
  "say goodbye to", "the ultimate", "you won't believe", "revolutionary", "must-have", "holy grail", "obsessed",
];

export type Issue = { code: string; message: string };

export const wordCount = (s: string) => (s.match(/[A-Za-z0-9'’-]+/g) ?? []).length;
const lc = (s: string) => s.toLowerCase();

export function bannedIn(text: string): string[] {
  return BANNED_PHRASES.filter((p) => lc(text).includes(p));
}

/** Things that must never appear inside spoken dialogue. */
const STAGE_DIRECTION = /\[|\]|\(|\)|https?:\/\/|www\.|\bcut to\b|\bb-roll\b|\bon-screen\b|\bclose-up\b|\bpans?\b|\bzoom\b|\bsource:|\be\d+\b/i;

export function checkHooks(hooks: z.infer<typeof Hook>[]): Issue[] {
  const issues: Issue[] = [];
  if (hooks.length !== 5) issues.push({ code: "hook_count", message: `Expected exactly 5 hooks, got ${hooks.length}.` });
  const angles = new Set(hooks.map((h) => h.angle));
  if (angles.size !== hooks.length) issues.push({ code: "hook_angles", message: "Each hook must use a different angle." });
  const seen = new Set<string>();
  hooks.forEach((h, i) => {
    const n = wordCount(h.says);
    if (n > 8) issues.push({ code: "hook_long", message: `Hook ${i + 1} has ${n} words ("${h.says}"). Keep it to 8 or fewer so it's sayable in 3 seconds.` });
    if (n < 3) issues.push({ code: "hook_short", message: `Hook ${i + 1} is too short to establish a subject ("${h.says}").` });
    if (STAGE_DIRECTION.test(h.says)) issues.push({ code: "hook_direction", message: `Hook ${i + 1} dialogue contains a stage direction or link.` });
    const b = bannedIn(h.says);
    if (b.length) issues.push({ code: "banned", message: `Hook ${i + 1} uses banned phrase(s): ${b.join(", ")}.` });
    const key = lc(h.says).replace(/[^a-z ]/g, "");
    if (seen.has(key)) issues.push({ code: "hook_dupe", message: `Hook ${i + 1} duplicates another hook.` });
    seen.add(key);
  });
  return issues;
}

export function scriptWords(beats: z.infer<typeof Beat>[]) {
  return beats.reduce((n, b) => n + wordCount(b.says), 0);
}

export function checkScript(beats: z.infer<typeof Beat>[], targetSeconds: number): Issue[] {
  const issues: Issue[] = [];
  if (!beats.length) return [{ code: "no_beats", message: "Script has no beats." }];
  if (beats[0].start !== 0) issues.push({ code: "timing", message: "The first beat must start at 0 seconds." });
  beats.forEach((b, i) => {
    if (b.end <= b.start) issues.push({ code: "timing", message: `Beat ${i + 1} ends before it starts.` });
    if (i > 0 && Math.abs(b.start - beats[i - 1].end) > 0.01)
      issues.push({ code: "timing", message: `Beat ${i + 1} starts at ${b.start}s but beat ${i} ends at ${beats[i - 1].end}s; beats must be continuous.` });
    if (b.delivery === "silence" && b.says.trim()) issues.push({ code: "silent_line", message: `Clear the dialogue for silent beat ${i + 1}.` });
    const plain = (line: string) => lc(line).replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    if (i > 0 && plain(b.says) && plain(b.says) === plain(beats[i - 1].says))
      issues.push({ code: "repeated_line", message: `Beat ${i + 1} repeats the previous line. Restore the intended payoff or next action.` });
    if (b.delivery !== "silence" && b.delivery !== "creator_observation" && !b.says.trim()) issues.push({ code: "empty_line", message: `Beat ${i + 1} has no dialogue but isn't marked as silence.` });
    if (STAGE_DIRECTION.test(b.says)) issues.push({ code: "dialogue_direction", message: `Beat ${i + 1} dialogue contains a stage direction, citation or link: "${b.says}". Dialogue must be spoken words only.` });
    const banned = bannedIn(b.says);
    if (banned.length) issues.push({ code: "banned", message: `Beat ${i + 1} uses banned phrase(s): ${banned.join(", ")}.` });
    const secs = b.end - b.start;
    const wps = wordCount(b.says) / Math.max(secs, 0.1);
    if (wps > 3.4) issues.push({ code: "beat_rushed", message: `Beat ${i + 1} has ${wordCount(b.says)} words in ${secs}s, which is too fast to say naturally.` });
  });
  const total = beats[beats.length - 1].end;
  if (Math.abs(total - targetSeconds) > 0.01)
    issues.push({ code: "duration", message: `Script runs ${total}s; target is ${targetSeconds}s.` });
  const words = scriptWords(beats);
  const { target, min, max } = wordRange(targetSeconds);
  // Give per-beat budgets so a repair can fix the length without padding: grow the beats that are thinnest.
  const budget = beats.map((b) => Math.max(1, Math.round((b.end - b.start) * WORDS_PER_SECOND)));
  const perBeat = `Words per beat now vs about: ${beats.map((b, i) => `beat ${i + 1} ${wordCount(b.says)}/${budget[i]}`).join(", ")}.`;
  if (words > max) issues.push({ code: "too_long", message: `Script has ${words} spoken words; for ${targetSeconds}s it must be ${min}-${max} (aim for ${target}). Cut at least ${words - max} words by trimming spec lists and restatements. ${perBeat}` });
  if (words < min) issues.push({ code: "too_short", message: `Script has only ${words} spoken words; for ${targetSeconds}s it must be ${min}-${max} (aim for ${target}). Add at least ${min - words} words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. ${perBeat}` });
  return issues;
}

function parseRange(ts: string): [number, number] | null {
  const m = ts.trim().match(/^(\d+(?:\.\d+)?)\s*s?\s*(?:[-–—]|to)\s*(\d+(?:\.\d+)?)\s*s?$/i);
  return m ? [Number(m[1]), Number(m[2])] : null;
}

export function checkShots(shots: z.infer<typeof Shot>[], beats: z.infer<typeof Beat>[]): Issue[] {
  const issues: Issue[] = [];
  let cursor = 0;
  shots.forEach((s, i) => {
    const r = parseRange(s.timestamp);
    if (!r || r[1] <= r[0]) {
      issues.push({ code: "shot_timestamp", message: `Give shot ${i + 1} an increasing time range like "3-8s".` });
      return;
    }
    if (s.n !== i + 1) issues.push({ code: "shot_number", message: `Number shot ${i + 1} in sequence.` });
    if (Math.abs(r[0] - cursor) > 0.01)
      issues.push({ code: "shot_coverage", message: `Shot ${i + 1} must start at ${cursor}s. No gaps or overlaps.` });
    if (Math.abs(r[1] - r[0] - s.duration_s) > 0.01)
      issues.push({ code: "shot_duration", message: `Shot ${i + 1} duration_s must equal its range length.` });
    cursor = r[1];
  });
  const end = beats.at(-1)?.end ?? 0;
  if (Math.abs(cursor - end) > 0.01)
    issues.push({ code: "shot_end", message: `Finish the shot list at the script's end, ${end}s.` });
  return issues;
}

/** Rough similarity between two briefs' hooks, for the "are these all the same?" eval. */
export function jaccard(a: string, b: string): number {
  const A = new Set(lc(a).match(/[a-z']+/g) ?? []);
  const B = new Set(lc(b).match(/[a-z']+/g) ?? []);
  const inter = [...A].filter((x) => B.has(x)).length;
  return inter / Math.max(1, A.size + B.size - inter);
}

/**
 * When a script is too short for the requested length and the product information can't honestly fill it,
 * the answer is a shorter video, not filler. Returns the longest standard length (multiples of 5 seconds,
 * at least 10) whose word range this script already fits, or null if none does.
 */
export function recommendDuration(words: number, requested: number): number | null {
  for (let d = Math.min(requested - 5, 90); d >= 10; d -= 5) {
    const r = wordRange(d);
    if (words >= r.min && words <= r.max) return d;
  }
  return null;
}
