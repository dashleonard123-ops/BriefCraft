import type { z } from "zod";
import type { Beat, Hook, Shot } from "./schema.js";

/** Deterministic quality checks. Used by the pipeline to decide what to repair, and by the evals. */

export const WORDS_PER_SECOND = 2.2;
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
    if (i > 0 && Math.abs(b.start - beats[i - 1].end) > 0.5)
      issues.push({ code: "timing", message: `Beat ${i + 1} starts at ${b.start}s but beat ${i} ends at ${beats[i - 1].end}s; beats must be continuous.` });
    if (b.delivery !== "silence" && !b.says.trim()) issues.push({ code: "empty_line", message: `Beat ${i + 1} has no dialogue but isn't marked as silence.` });
    if (STAGE_DIRECTION.test(b.says)) issues.push({ code: "dialogue_direction", message: `Beat ${i + 1} dialogue contains a stage direction, citation or link: "${b.says}". Dialogue must be spoken words only.` });
    const banned = bannedIn(b.says);
    if (banned.length) issues.push({ code: "banned", message: `Beat ${i + 1} uses banned phrase(s): ${banned.join(", ")}.` });
    const secs = b.end - b.start;
    const wps = wordCount(b.says) / Math.max(secs, 0.1);
    if (wps > 3.4) issues.push({ code: "beat_rushed", message: `Beat ${i + 1} has ${wordCount(b.says)} words in ${secs}s, which is too fast to say naturally.` });
  });
  const total = beats[beats.length - 1].end;
  if (Math.abs(total - targetSeconds) > Math.max(5, targetSeconds * 0.15))
    issues.push({ code: "duration", message: `Script runs ${total}s; target is ${targetSeconds}s.` });
  const words = scriptWords(beats);
  const target = Math.round(targetSeconds * WORDS_PER_SECOND);
  if (words > target * 1.15) issues.push({ code: "too_long", message: `Script has ${words} spoken words; for ${targetSeconds}s aim for about ${target} (max ${Math.round(target * 1.15)}).` });
  if (words < target * 0.7) issues.push({ code: "too_short", message: `Script has only ${words} spoken words; for ${targetSeconds}s aim for about ${target}.` });
  return issues;
}

function parseRange(ts: string): [number, number] | null {
  const m = ts.match(/(\d+(?:\.\d+)?)\s*[-–to]+\s*(\d+(?:\.\d+)?)/);
  return m ? [Number(m[1]), Number(m[2])] : null;
}

export function checkShots(shots: z.infer<typeof Shot>[], beats: z.infer<typeof Beat>[]): Issue[] {
  const issues: Issue[] = [];
  const ranges = shots.map((s) => parseRange(s.timestamp));
  ranges.forEach((r, i) => { if (!r) issues.push({ code: "shot_timestamp", message: `Shot ${i + 1} timestamp "${shots[i].timestamp}" isn't a start-end range like "3-8s".` }); });
  beats.forEach((b, i) => {
    const covered = ranges.some((r) => r && r[0] < b.end && r[1] > b.start);
    if (!covered) issues.push({ code: "beat_uncovered", message: `No shot covers beat ${i + 1} (${b.start}-${b.end}s).` });
  });
  return issues;
}

/** Rough similarity between two briefs' hooks, for the "are these all the same?" eval. */
export function jaccard(a: string, b: string): number {
  const A = new Set(lc(a).match(/[a-z']+/g) ?? []);
  const B = new Set(lc(b).match(/[a-z']+/g) ?? []);
  const inter = [...A].filter((x) => B.has(x)).length;
  return inter / Math.max(1, A.size + B.size - inter);
}
