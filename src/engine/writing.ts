import scripts from "./library/scripts.json" with { type: "json" };
import hooks from "./library/hooks.json" with { type: "json" };
import frameworks from "./library/frameworks.json" with { type: "json" };
import ctas from "./library/ctas.json" with { type: "json" };

// All four tables contain original editorial examples, never product evidence.
export const library = { scripts, hooks, frameworks, ctas };
const normal = (s: string) => " " + (s.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).join(" ") + " ";
function specificity(text: string, terms: string[]) {
  const value = normal(text);
  return terms.reduce((best, term) => {
    const t = normal(term).trim();
    return t && value.includes(" " + t + " ") ? Math.max(best, t.split(" ").length) : best;
  }, 0);
}

function findEntry<T extends { id: string }>(entries: T[], id: string): T {
  const entry = entries.find(item => item.id === id);
  if (!entry) throw new Error("Missing BriefCraft library reference " + id);
  return entry;
}

export const lessons = scripts.map(script => {
  const hook = findEntry(hooks, script.id);
  const structure = findEntry(frameworks, script.framework);
  return {
    ...script,
    hook,
    structure,
    principle: hook.why,
    spoken: hook.lead + " " + script.body,
  };
});

const fallback = {
  id: "general", product: "", tags: [] as string[], framework: "general", seconds: 0,
  structure: findEntry(frameworks, "general"),
  hook: { id: "general", lead: "", alternate: "", why: "Name the product and a decision that the available evidence can actually help with." },
  principle: "Choose a real buying question. Give the hands the action and the voice the reason.",
  spoken: "", body: "", flat: "", picture: "",
};
export type Lesson = typeof lessons[number];

export function selectLesson(name: string, category: string, facts: readonly string[], seconds = 20): Lesson {
  // Prefer a specific name over a category, then use grounded facts as a last resort.
  // Ties favour the closest duration and finally the earlier entry in scripts.json.
  for (const field of [name, category, facts.join(" ")]) {
    let best: Lesson | undefined;
    let score = 0;
    for (const item of lessons) {
      const n = specificity(field, item.tags);
      if (n > score || (n === score && best && Math.abs(item.seconds - seconds) < Math.abs(best.seconds - seconds))) {
        best = item;
        score = n;
      }
    }
    if (best) return best;
  }
  return fallback;
}

export function selectCta(objective = "") {
  let best = findEntry(ctas, "general");
  let score = 0;
  for (const cta of ctas) {
    const n = specificity(objective, cta.terms);
    if (n > score) { best = cta; score = n; }
  }
  return best;
}

// Pass technique only to strategy and hooks. Spoken examples appear in the script call alone.
export function strategyGuidance(lesson: Lesson, objective?: string) {
  return [
    "Optional structure if the facts and campaign support it. " + lesson.structure.steps,
    "Closing technique. " + selectCta(objective).guide,
  ].join("\n");
}

export function voiceExample(lesson: Lesson): string {
  if (!lesson.spoken) return lesson.principle;
  return [
    "WRITING EXAMPLE ONLY. A different, fictional shoot. Borrow the technique. Do not reuse the lines, props, facts, outcomes or implied features.",
    "Technique: " + lesson.principle,
    "Flat: " + lesson.flat,
    "Spoken: " + lesson.spoken,
    "Picture only: " + lesson.picture,
    "End example. Use the requested length, selected hook and campaign CTA, even when this sample differs. Write fresh words using this brief's evidence and the requested voice.",
  ].join("\n");
}

export const writingPass = [
  "Write the spoken take first. Imagine a voice note to one person. Then divide it into beats and put the physical directions in camera. Return the requested JSON only.",
  "The picture shows what happens. Give the voice something else to do: explain why this detail matters, name a constraint, invite a prediction or offer a useful choice.",
  "Let the speaker sound like themselves. Follow supplied creator wording and market. Vary short lines with longer thoughts. No invented biography, stock reactions, accent or forced slang.",
  "Read only the says fields in order. If the middle sounds like commands from a manual, move those commands into camera and let the creator explain the decision. Keep genuine tutorials practical.",
  "A hook makes a promise. Answer it on screen even if a demo fails. Preserve uncertainty until filming. Never script a verdict for an untested result.",
].join("\n");

const tokens = (value: string) => value.toLowerCase().replace(/[’']/g, "").match(/[\p{L}\p{N}]+/gu) ?? [];
const windows = (words: string[], n: number) =>
  words.slice(n - 1).map((_, i) => words.slice(i, i + n).join(" "));

// Only catch strong literal matches. Short, natural phrases may occur independently.
// Scan across beat boundaries because the model divides a continuous take into beats.
const exampleHooks = new Set(lessons.flatMap(l => [l.hook.lead, l.hook.alternate].map(line => tokens(line).join(" "))));
export function copiedOpening(says: string, required = ""): boolean {
  const key = tokens(says).join(" ");
  return exampleHooks.has(key) && !(" " + tokens(required).join(" ") + " ").includes(" " + key + " ");
}

const examplePhrases = new Set(lessons.flatMap(l =>
  [l.flat, l.spoken, l.picture].flatMap(text => {
    const parts = tokens(text);
    return parts.length >= 6 ? windows(parts, Math.min(8, parts.length)) : [];
  })));

export function copiedExample(lines: readonly string[], required = ""): boolean {
  if (lines.some(line => copiedOpening(line, required))) return true;
  const words = tokens(lines.join(" "));
  const explicit = " " + tokens(required).join(" ") + " ";
  return [6, 7, 8].some(size => windows(words, size)
    .some(key => examplePhrases.has(key) && !explicit.includes(" " + key + " ")));
}
