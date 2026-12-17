/**
 * Generate one brief from the command line.
 *   npm run generate -- --url https://example.com/product
 *   npm run generate -- --info "Yellow canvas tote, open top, two straps" --name "Canvas tote" --seconds 40
 *   npm run generate -- --json input.json
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { generateBrief, isComplete } from "./engine/pipeline.js";
import { providerFromEnv } from "./engine/llm.js";
import { creatorPreview, reviewIssues } from "./engine/studio.js";
import { briefToMarkdown } from "./engine/markdown.js";

const args = process.argv.slice(2);
const get = (flag: string) => { const i = args.indexOf(flag); return i >= 0 ? args[i + 1] : undefined; };

const input: Record<string, unknown> = get("--json") ? JSON.parse(readFileSync(get("--json")!, "utf8")) : {};
if (get("--url")) input.url = get("--url");
if (get("--info")) input.product_info = get("--info");
if (get("--name")) input.product_name = get("--name");
if (get("--platform")) input.platform = get("--platform");
if (get("--seconds")) input.duration_s = Number(get("--seconds"));
const outDir = get("--out") ?? "out";

const brief = await generateBrief(input, providerFromEnv(), (s) => console.error(`… ${s}`));
mkdirSync(outDir, { recursive: true });
const slug = (brief.product?.name ?? "brief").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40);
writeFileSync(`${outDir}/${slug}.json`, JSON.stringify(brief, null, 2));
writeFileSync(`${outDir}/${slug}.md`, briefToMarkdown(brief));
if (get("--preview") === "yes") {
  const preview = `${outDir}/${slug}.preview.md`;
  writeFileSync(preview, creatorPreview(brief));
  console.error(`Brand review draft: ${preview} (${reviewIssues(brief).length} review notes)`);
}
console.error(`${isComplete(brief) ? "Done" : "Partial draft"}: ${outDir}/${slug}.md (${brief.meta.elapsed_s}s)`);
