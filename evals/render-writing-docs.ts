/** Renders docs/WRITING_LESSONS.md and docs/WRITING_SHOWCASE.md from the lesson bank and evals/showcase.json, so the docs never drift from what the generator uses. */
import { readFileSync, writeFileSync } from "node:fs";
import { craftLessons } from "../src/engine/lessons.js";

const titles: Record<string, string> = { hook: "Scroll-stopping hooks (the 4 S's)", psychology: "Consumer psychology", dialogue: "Natural conversational dialogue", open_loop: "Curiosity and open loops", retention: "Retention through the whole video", emotion: "Emotional storytelling", selling_angle: "Product-specific selling angle", objection: "Authentic objection handling", demonstration: "Demonstration-based selling", cta: "Natural calls to action", voice: "Audience awareness and brand voice" };
const L = ["# BriefCraft craft lessons", "", "Generated from `src/engine/lessons.ts`. Every example is original and about an invented product that is not an evaluation product. Every excellent line passes BriefCraft's own checks (`evals/lessons.test.ts`).", "", "The generator never sees this whole page. For each brief it receives two lessons for the hooks stage and up to three for the script stage, picked by product, strategy angle, objection and campaign goal, and from each only the rule, one weak line and one strong line.", ""];
const order = Object.keys(titles);
for (const skill of order) {
  for (const l of craftLessons.filter((x) => x.skill === skill)) {
    L.push(`## ${titles[skill]} (\`${l.id}\`)`, "", `Stage: ${l.stages.join(" and ")}. Example product: ${l.product}. Supplied facts: ${l.facts.join(" ")}`, "",
      `- **Poor:** ${l.poor}`, `- **Average:** ${l.average}`, `- **Excellent:** ${l.excellent}`, "", `**Why the excellent one works.** ${l.why}`, "", `**Rule sent to the model.** ${l.rule}`, "");
  }
}
writeFileSync("docs/WRITING_LESSONS.md", L.join("\n"));

type Beat = { start: number; end: number; says: string; camera: string; device: string };
const rows = JSON.parse(readFileSync("evals/showcase.json", "utf8")) as { id: string; input: { product_name: string; product_info: string; objective: string }; angle: string; beats: Beat[] }[];
const S = ["# Five examples of the improved writing", "", "Hand-written targets, not model output. Each is held to the same checks as generated copy: 57-75 words for 30s, a hook that passes the 4 S's, no invented experience, result, testimonial or urgency, no unsupplied destination, and no advisory writing signal. Nothing here has been generated live.", ""];
for (const r of rows) {
  S.push(`## ${r.input.product_name}`, "", `Supplied: ${r.input.product_info} Goal: ${r.input.objective}. Angle: ${r.angle}.`, "", "| Time | Says | Camera | What it does for the viewer |", "|---|---|---|---|");
  for (const b of r.beats) S.push(`| ${b.start}-${b.end}s | ${b.says} | ${b.camera} | ${b.device} |`);
  S.push("");
}
writeFileSync("docs/WRITING_SHOWCASE.md", S.join("\n"));
console.log("rendered");
