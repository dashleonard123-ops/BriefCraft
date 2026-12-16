import { contentStems } from "./craft.js";
import type { Issue } from "./checks.js";

type Line = { says: string };

const IMPERATIVE = /^(clip|turn|hold|open|plug|press|put|take|pick|place|tap|check|fold|pour|slide|attach|insert|select|click|set|lift|push|pull|wipe|fill)\b/i;
const STOCK_END = /search [^.]*(and )?(have a look|take a look|check it out)|check it out\.?$/i;
const sentences = (t: string) => (t.match(/[^.!?]+[.!?]?/g) ?? []).map((x) => x.trim()).filter(Boolean);
const len = (s: string) => s.split(/\s+/).filter(Boolean).length;

/**
 * Advisory craft signals for the writer and the owner. These are lexical heuristics, so they never block a
 * brief and never change creator-ready; they appear as warnings so a person can judge them.
 * They look for the things that lose a viewer: a hook that is never answered, beats that add nothing new,
 * a middle that reads like a manual, one flat rhythm, and a stock ending.
 */
export function checkWritingCraft(beats: Line[], seconds: number): Issue[] {
  const out: Issue[] = [];
  if (beats.length < 3) return out;
  const hook = contentStems(beats[0].says);
  const tail = new Set([...contentStems(beats.at(-1)!.says), ...contentStems(beats.at(-2)!.says), ...contentStems(beats.at(-3)?.says ?? "")]);
  if (hook.size && ![...hook].some((s) => tail.has(s)))
    out.push({ code: "writing_open_loop", message: `The opening ("${beats[0].says}") is never revisited near the end. Return to its first detail in the last beats so the question is answered, not dropped.` });
  const seen = new Set(hook);
  beats.slice(1).forEach((b, i) => {
    const now = contentStems(b.says);
    if (now.size && ![...now].some((s) => !seen.has(s)))
      out.push({ code: "writing_retention", message: `Beat ${i + 2} adds nothing new to look at or wonder about, so a viewer has a reason to leave here.` });
    now.forEach((s) => seen.add(s));
  });
  let run = 0;
  for (const [i, b] of beats.slice(1, -1).entries()) {
    run = IMPERATIVE.test(b.says.trim()) ? run + 1 : 0;
    if (run === 3) { out.push({ code: "writing_manual", message: `Beats ${i} to ${i + 2} read as instructions. Move the commands into the camera note and let the speaker give the reason or the doubt.` }); break; }
  }
  const all = beats.flatMap((b) => sentences(b.says)).map(len);
  if (all.length >= 5 && Math.max(...all) - Math.min(...all) <= 2)
    out.push({ code: "writing_rhythm", message: "Every sentence is about the same length. Mix a short line with a longer thought so it sounds spoken." });
  if (!beats.slice(1).some((b) => /\?/.test(b.says)))
    out.push({ code: "writing_no_question", message: "No question after the hook, so nothing keeps the viewer guessing through the middle." });
  if (STOCK_END.test(beats.at(-1)!.says))
    out.push({ code: "writing_stock_cta", message: "The ending is the stock 'search and have a look'. Give one concrete comparison, test or question tied to the film." });
  void seconds;
  return out;
}
