/** Offline. Shuffles and anonymises the generated scripts and critic outputs. The key is written to a separate file and is not printed. */
import fs from "node:fs";
import crypto from "node:crypto";
import { extractJson } from "../src/engine/llm.ts";
const RAW = "docs/model-pilot/raw";
const jobs = ["control-write1", "control-write2", "control-writeown", "kimi-write1", "qwen-write1", "qwen-write2", "qwen-writeown"].filter((j) => fs.existsSync(`${RAW}/${j}.json`) && JSON.parse(fs.readFileSync(`${RAW}/${j}.json`, "utf8")).text);
const critics = ["control-critic", "qwen-critic"];
const shuffle = <T,>(a: T[]) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [x[i], x[j]] = [x[j], x[i]]; } return x; };
const order = shuffle(jobs), corder = shuffle(critics);
const key: Record<string, string> = {};
let md = "# Anonymised scripts (blind evaluation copy)\n\nContents are the models' replies, unedited. Only the layout is rendered as text; no wording was changed.\n\n";
order.forEach((j, i) => {
  const id = `Script ${String.fromCharCode(65 + i)}`; key[id] = j;
  const o: any = extractJson(JSON.parse(fs.readFileSync(`${RAW}/${j}.json`, "utf8")).text);
  md += `## ${id}\n\n**Beats**\n\n`;
  for (const b of o.beats ?? []) md += `- **${b.id}** says: ${JSON.stringify(b.says ?? "")}\n  - camera: ${b.camera ?? ""}\n  - on-screen text: ${JSON.stringify(b.on_screen_text ?? "")}\n  - delivery: ${b.delivery_notes ?? ""}\n`;
  md += `\n**Shots**\n\n`;
  (o.shots ?? []).forEach((s: any, n: number) => { md += `${n + 1}. covers ${JSON.stringify(s.covers)} · framing: ${s.framing} · action: ${s.action} · placement: ${s.placement} · props: ${JSON.stringify(s.props)} · audio: ${s.audio}\n`; });
  md += `\n**Checklist**\n\n${(o.checklist ?? []).map((c: string) => `- ${c}`).join("\n")}\n\n`;
});
fs.writeFileSync("docs/model-pilot/blind/scripts.md", md);
let cm = "# Anonymised editor reviews (blind evaluation copy)\n\n";
corder.forEach((j, i) => { const id = `Review ${i + 1}`; key[id] = j; cm += `## ${id}\n\n\`\`\`json\n${JSON.stringify(extractJson(JSON.parse(fs.readFileSync(`${RAW}/${j}.json`, "utf8")).text), null, 1)}\n\`\`\`\n\n`; });
fs.writeFileSync("docs/model-pilot/blind/reviews.md", cm);
fs.writeFileSync("docs/model-pilot/KEY.json", JSON.stringify({ note: "Do not open until scoring is committed to SCORES.md", key }, null, 1));
console.log(order.length, "scripts and", corder.length, "reviews anonymised");
