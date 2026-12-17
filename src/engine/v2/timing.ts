import { recommendDuration } from "../checks.js";
/**
 * One source of truth for spoken length. The prompt prints these numbers and the checks use the same function,
 * so the writer is never told one window and graded against another.
 */
export const WPS = 2.2;

export type Purpose = "hook" | "setup" | "proof" | "turn" | "observation" | "payoff" | "next_step";
export const PURPOSES: readonly Purpose[] = ["hook", "setup", "proof", "turn", "observation", "payoff", "next_step"];

export type Slot = { id: string; purpose: Purpose; start: number; end: number; seconds: number; min: number; max: number; target: number };

/** Words a stretch of speech carries: 85% to 110% of 2.2 words a second. A beat that must stay silent carries none. */
export function budget(seconds: number, silent = false) {
  if (silent) return { min: 0, max: 0, target: 0 };
  const target = Math.round(seconds * WPS);
  return { min: Math.max(1, Math.round(seconds * WPS * 0.85)), max: Math.max(1, Math.round(seconds * WPS * 1.1)), target };
}

/** Accepted total for a whole video (85% to 115% of target), as in v1, so existing expectations stay true. */
export function totalWindow(seconds: number, observationSeconds = 0) {
  const spoken = Math.max(1, seconds - observationSeconds);
  const target = Math.round(spoken * WPS);
  return { min: Math.ceil(target * 0.85), max: Math.floor(target * 1.15), target };
}

const WEIGHT: Record<Purpose, number> = { hook: 0, setup: 1, proof: 1.25, turn: 0.9, observation: 0, payoff: 1.1, next_step: 0 };

/**
 * Lay the story's purposes on the clock. The hook always takes 0-3s, the next step takes about a sixth of the video
 * (never under 5s for a 30s video), an observation takes 3s, and the rest share what is left by weight. Whole seconds only,
 * so the shot list and the beats can never disagree.
 */
export function allocate(seconds: number, purposes: readonly Purpose[]): Slot[] {
  const list = purposes.length >= 3 ? [...purposes] : (["hook", "setup", "proof", "payoff", "next_step"] as Purpose[]);
  if (list[0] !== "hook") list.unshift("hook");
  if (list.at(-1) !== "next_step") list.push("next_step");
  // A very short video can't hold every step. Drop the least essential until each step has at least two seconds.
  const need = () => list.reduce((a, p) => a + (p === "hook" ? 3 : p === "next_step" ? Math.max(5, Math.round(seconds * 0.17)) : p === "observation" ? 3 : 2), 0);
  for (const drop of ["turn", "payoff", "observation", "setup"] as Purpose[]) { if (need() <= seconds) break; const i = list.indexOf(drop); if (i > 0 && list.length > 3) list.splice(i, 1); }
  const fixed = new Map<number, number>();
  list.forEach((p, i) => {
    if (p === "hook") fixed.set(i, 3);
    else if (p === "next_step") fixed.set(i, Math.max(5, Math.round(seconds * 0.17)));
    else if (p === "observation") fixed.set(i, 3);
  });
  const free = list.map((_, i) => i).filter((i) => !fixed.has(i));
  let left = seconds - [...fixed.values()].reduce((a, b) => a + b, 0);
  const secs = new Array<number>(list.length).fill(0);
  fixed.forEach((v, i) => (secs[i] = v));
  if (free.length) {
    const total = free.reduce((a, i) => a + WEIGHT[list[i]], 0) || free.length;
    let used = 0;
    free.forEach((i, k) => {
      const raw = (left * (WEIGHT[list[i]] || 1)) / total;
      const s = k === free.length - 1 ? left - used : Math.max(2, Math.round(raw));
      secs[i] = s; used += s;
    });
    left = 0;
  } else secs[secs.length - 1] += left;
  let t = 0;
  return list.map((purpose, i) => {
    const seconds_ = secs[i]; const b = budget(seconds_, purpose === "observation");
    const slot: Slot = { id: `B${i + 1}`, purpose, start: t, end: t + seconds_, seconds: seconds_, ...b };
    t += seconds_;
    return slot;
  });
}

/**
 * When the words that honest facts support fall short of the requested length, a shorter video is the answer, not filler.
 * Returns the longest standard length (multiples of 5 seconds, at least 10) the script already fits, or null if none does.
 * A creator-observation moment counts as spoken time, so the words are topped up by what it would carry.
 */
export function recommendedDuration(spokenWords: number, requested: number, observationSeconds = 0): number | null {
  return recommendDuration(spokenWords + Math.round(observationSeconds * WPS), requested);
}

/** How many seconds of honest dialogue the supported facts can carry. A planning figure, not a limit. */
export function factCapacity(contentFacts: number, derivedFacts: number): number {
  return 8 + 4 * contentFacts + 4 * derivedFacts;
}

export const wordsIn = (s: string) => (s.match(/[A-Za-z0-9'’-]+/g) ?? []).length;
