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

/**
 * Words per second by what the beat is doing. A demonstration beat has the creator's hands busy, so it carries fewer words;
 * a hook is quick. These are realistic speaking rates, not a target to pad towards: a beat that honestly has less to say
 * should say less, and the video should be shorter (see recommendedDuration).
 */
export const PACE: Record<Purpose, number> = { hook: 2.3, setup: 2.1, proof: 1.9, turn: 1.7, observation: 0, payoff: 2.0, next_step: 2.0 };

/** Words one beat can carry. The ceiling is a natural speaking limit (2.6 words a second); the floor is 80% of the pace. */
export function budgetFor(seconds: number, purpose: Purpose) {
  if (purpose === "observation") return { min: 0, max: 0, target: 0 };
  const target = Math.round(seconds * PACE[purpose]);
  const min = Math.max(1, Math.floor(target * 0.8));
  const max = Math.max(min, Math.ceil(Math.min(target * 1.3, seconds * 2.6)));
  return { min, max, target };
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
    const seconds_ = secs[i]; const b = budgetFor(seconds_, purpose);
    const slot: Slot = { id: `B${i + 1}`, purpose, start: t, end: t + seconds_, seconds: seconds_, ...b };
    t += seconds_;
    return slot;
  });
}

/** Accepted total for a whole video: the sum of its beats' own ranges, so a demonstration-heavy script is judged by its own pacing. */
export function slotsWindow(slots: readonly Slot[]) {
  return { min: slots.reduce((a, s) => a + s.min, 0), max: slots.reduce((a, s) => a + s.max, 0), target: slots.reduce((a, s) => a + s.target, 0) };
}

/**
 * When the words that honest facts support fall short of the requested length, a shorter video is the answer, not filler.
 * Returns the longest standard length (multiples of 5 seconds, at least 10) whose own pacing the script already fits, or null.
 */
export function recommendedDuration(spokenWords: number, requested: number, story: readonly Purpose[] = ["hook", "setup", "proof", "payoff", "next_step"]): number | null {
  for (let d = Math.min(requested - 5, 90); d >= 10; d -= 5) {
    const w = slotsWindow(allocate(d, story));
    if (spokenWords >= w.min && spokenWords <= w.max) return d;
  }
  return null;
}

/** How many seconds of honest dialogue the supported facts can carry. A planning figure, not a limit. */
export function factCapacity(contentFacts: number, derivedFacts: number): number {
  return 8 + 4 * contentFacts + 4 * derivedFacts;
}

export const wordsIn = (s: string) => (s.match(/[A-Za-z0-9'’-]+/g) ?? []).length;
