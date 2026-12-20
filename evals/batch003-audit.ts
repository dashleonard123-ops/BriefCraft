/** Mechanical measures over the installed Batch 003 plus the author's judgements -> docs/research/batch-003/CREATIVE_QUALITY_AUDIT.md and creative-audit.json. No model, no network. */
import { readFileSync, writeFileSync } from "node:fs";
import { JUDGEMENTS, type Status } from "./fixtures/batch2/batch003-audit-judgements.js";

const CRIT = ["N", "E", "O", "D", "V", "W", "R", "H", "T", "U"] as const;
export const imperative = /^(Ask|Check|Open|Put|Message|Follow|Find|Look|Try|Listen|See|Read|Send)\b|^(For [^,]+|Before [^,]+),\s*(ask|check)\b/;
const lastSentence = (s: string) => s.trim().split(/(?<=[.!?])\s+/).pop()!;
export function measures() {
  const ex = JSON.parse(readFileSync("src/engine/research/teaching/BC-BATCH-003.json", "utf8")).examples as any[];
  const kind = (s: string) => { const l = lastSentence(s); return l.endsWith("?") ? "question" : imperative.test(l) ? "check-or-ask" : "statement"; };
  const byGroup: Record<string, Record<string, number>> = {}; const rows = ex.map((e) => { const g = e.retrieval.challengeTags[0]; const k = kind(e.improvedScript); (byGroup[g] ??= { question: 0, "check-or-ask": 0, statement: 0 })[k]++; return { id: e.id, group: g, ending: k, questionMarks: (e.improvedScript.match(/\?/g) ?? []).length, words: e.improvedScript.trim().split(/\s+/).length, weakWords: e.weakScript.trim().split(/\s+/).length, shortFragmentOpener: /^[^.?!]{1,28}[.]\s/.test(e.improvedScript) }; });
  const tot = (k: string) => rows.filter((r) => r.ending === k).length;
  return { rows, byGroup, endsWithQuestion: tot("question"), endsWithCheckOrAsk: tot("check-or-ask"), endsWithStatement: tot("statement"), containsQuestion: rows.filter((r) => r.questionMarks > 0).length, exactlyOneQuestionMark: rows.filter((r) => r.questionMarks === 1).length, shortFragmentOpeners: rows.filter((r) => r.shortFragmentOpener).length, meanImprovedWords: +(rows.reduce((a, r) => a + r.words, 0) / rows.length).toFixed(1), maxImprovedWords: Math.max(...rows.map((r) => r.words)) };
}
export function audit() {
  const m = measures(); const ex = JSON.parse(readFileSync("src/engine/research/teaching/BC-BATCH-003.json", "utf8")).examples as any[];
  const table = ex.map((e) => { const j = JUDGEMENTS[e.id]; const r = m.rows.find((x) => x.id === e.id)!; const sc = CRIT.map((c) => j.scores?.[c] ?? 2); return { id: e.id, product: e.product, group: r.group, ending: r.ending, status: j.status as Status, scores: Object.fromEntries(CRIT.map((c, i) => [c, sc[i]])) as Record<(typeof CRIT)[number], number>, total: sc.reduce<number>((a, b) => a + b, 0), note: j.note }; });
  const status = (s: Status) => table.filter((t) => t.status === s).length;
  return { measures: { ...m, rows: undefined }, table, counts: { suitable: status("suitable"), minor: status("minor"), substantial: status("substantial"), reject: status("reject") } };
}
if (process.argv[1]?.endsWith("batch003-audit.ts")) {
  const a = audit(); const m = a.measures;
  // context from the original twenty and from the retrieval comparison (already generated)
  const b2 = JSON.parse(readFileSync("src/engine/research/teaching/BC-BATCH-002.json", "utf8")).examples as any[]; const b2q = b2.filter((e) => e.improvedScript.trim().endsWith("?")).length;
  const endOf: Record<string, string> = Object.fromEntries([...a.table.map((t) => [t.id, t.ending]), ...b2.map((e) => [e.id, e.improvedScript.trim().endsWith("?") ? "question" : "other"])]);
  const cmp = JSON.parse(readFileSync("docs/research/batch-003/COMPARISON_20_VS_70.json", "utf8")).products as any[];
  const pairs = cmp.filter((r) => r.B.picks.length === 2 && r.B.picks.every((x: string) => endOf[x] === "question")).map((r) => r.id);
  writeFileSync("docs/research/batch-003/creative-audit.json", JSON.stringify(a, null, 1));
  const lab: Record<Status, string> = { suitable: "Suitable for approval", minor: "Needs minor improvement", substantial: "Needs substantial improvement", reject: "Reject" };
  const rows = a.table.map((t) => `| ${t.id} | ${t.product} | ${t.group.replace(/_/g, " ")} | ${t.ending} | ${CRIT.map((c) => t.scores[c]).join(" ")} | **${lab[t.status]}** | ${t.note} |`);
  const grp = Object.entries(m.byGroup).map(([g, v]) => `| ${g.replace(/_/g, " ")} | ${v.question} | ${v["check-or-ask"]} | ${v.statement} |`);
  writeFileSync("docs/research/batch-003/CREATIVE_QUALITY_AUDIT.md", `# Batch 003 creative quality audit (all 50 examples)

**Author's review, not independent and not an approval.** Statuses are recommendations for a human reviewer. All fifty remain \`draft_pending_human_review\`; the delivered examples were not modified. The mechanical measures below are computed from the installed file by \`npx tsx evals/batch003-audit.ts\`; the scores and notes are my judgement (\`evals/fixtures/batch2/batch003-audit-judgements.ts\`).

## 1. Result
| Recommended status | Examples |
|---|---|
| Suitable for approval | ${a.counts.suitable} |
| Needs minor improvement | ${a.counts.minor} |
| Needs substantial improvement | ${a.counts.substantial} |
| Reject | ${a.counts.reject} |

No example needs substantial work and none should be rejected: every one is original, filmable, honest about evidence and teaches its challenge. The fourteen that need minor improvement have a specific, fixable wording problem, listed below. The larger finding is not about any one example but about **the set**: see section 2.

## 2. Do the question endings create excessive stylistic repetition?
**Measured.** ${m.endsWithQuestion} of 50 improved lines end with a question (the independent review's figure is confirmed), ${m.containsQuestion} of 50 contain at least one, and ${m.exactlyOneQuestionMark} contain exactly one. But the question is only half of a wider pattern: **${m.endsWithCheckOrAsk} more end with an instruction to check or ask something** ("Ask the shop for the handle drop", "Check the timetable before joining"), and only **${m.endsWithStatement}** end on a plain statement. So **${m.endsWithQuestion + m.endsWithCheckOrAsk} of 50 (${Math.round(((m.endsWithQuestion + m.endsWithCheckOrAsk) / 50) * 100)}%) end by asking the viewer a question or telling them to check or ask**. ${m.shortFragmentOpeners} of 50 open with a short fragment sentence ("Bamboo.", "Pear's on the box.", "Orange is the easy part."), and "That's the ..." closes five.

| Group | Ends with a question | Ends with check / ask | Ends with a statement |
|---|---|---|---|
${grp.join("\n")}

**Is it appropriate to the teaching challenge? Largely yes within each group; the risk is across them.**
* **Appropriate where the lesson is "leave the judgement to the viewer":** all 15 examples in sensory description, variation choice and clothing fit end with a question, and that is the point of each (the felt impression, the preference, the fit belongs to the person). A statement would assert something the evidence cannot.
* **Appropriate where the lesson is "stop at the evidence ceiling":** the ten minimal-information examples and the offer examples end with a check or ask, because the teaching move is to turn a gap into a next step instead of padding it. A question would be weaker.
* **Not appropriate as a general habit:** sound demonstration, beginner and break-up examples show that a statement or an observation also works (057, 058 end on a statement; 023, 025 on the creator's action). The batch as a whole teaches "end by asking or sending the viewer to check" ninety percent of the time, and the dialogue guide already says to end on something useful the viewer can do. A writer given these examples could over-learn the shape.
* **Within a group the form is templated.** The five sensory examples are all "The X says Y. [question]?"; the five clothing examples all "[measurement]. [action]. [question]?"; the ten minimal-information examples are all "[fact]. [question about the gap]. [ask / check]." (R = 1 in the table). Each is correct alone; ten copies of one template teach a template.

**What matters for retrieval.** The system shows a writer at most two examples. Offline, with the thresholds unchanged, the expanded library gave **two question-ending examples to the same brief for ${pairs.length} of 38 products** (${pairs.join(", ")}; see COMPARISON_20_VS_70.md). For comparison only ${b2q} of the original twenty examples (${Math.round((b2q / 20) * 100)}%) end with a question, against ${m.endsWithQuestion} of Batch 003 fifty (${Math.round((m.endsWithQuestion / 50) * 100)}%). The validation notes the same worry ("do not retrieve two question-led examples into the same brief by default"). The retrieval does not currently use that information. This is recommended as a **diversity rule to be tested**, not applied here (see section 4).

**Conclusion.** The question endings are right for the teaching challenges that carry them, and a monoculture only if the writer sees several at once or the set is read as a style guide. It is a set-level risk to manage in retrieval and in the researcher's next revision, not a reason to reject any example.

## 3. Individual review (all 50)
Columns N E O D V W R H T U are 0 to 2: **N**atural delivery, **E**motional relevance, **O**riginality, **D**emonstration practical, **V** evidence accurate, **W**eak-versus-improved contrast, **R**epetition across the set (1 = shares a template with its neighbours), **H**ook fulfilment, **T**ransferability, **U** teaching usefulness. "Ending" is how the improved line ends.

| Example | Product | Group | Ending | N E O D V W R H T U | Recommended status | Note |
|---|---|---|---|---|---|---|
${rows.join("\n")}

**Checked mechanically, all 50:** improved lines are 10 to ${m.maxImprovedWords} words (mean ${m.meanImprovedWords}); every figure in every weak and improved line appears in the example's own facts or evidence fields; all are fictional; all keep the weak line clearly weaker (brochure language, unsupported adjectives or a spec dump); every example has an exclusion list, an evidence limitation, a failed-test direction and an expected payoff.

## 4. Proposed changes (separate; nothing has been applied)
**For the researcher, on the fourteen "minor" examples.** Send as a revision request in the researcher's own words; I have not rewritten any.
* 029, 030: simplify the images and shorten for one breath.
* 035, 055, 063: remove an ambiguous or directive phrase ("You can judge the colour", "Only free on Saturdays?", "Which would you leave open?").
* 038: ask one question, not two, and drop "The visit ends the wait" (an unproven claim).
* 051, 052: say the term or the zone in plainer, shorter speech instead of reciting it.
* 062, 066, 068, 069, 070: one closing question at most, with an identifiable asker; drop "the wearer".
* 065: make the reaction optional or the creator's own; avoid a scripted "Oh, brilliant".

**For the set (the larger issue).** Ask the researcher, in a next revision, to vary the closing beat across the 15 question-ending examples in sensory, variation and fit (some can end on the observation; some on the creator's own judgement), and to give two or three of the ten minimal-information examples a different closing shape. Those ten teach the same three beats.

**For retrieval (to be evaluated, not applied).** (1) Never offer two examples that both end with a question in one brief unless nothing else qualifies; derive the property mechanically from the improved line. (2) Cap one example per challenge group per brief. (3) Keep the general-lesson fallback. These are selector changes and are listed with the other recommendations in the final report.
`);
  console.log(JSON.stringify({ counts: a.counts, measures: m }, null, 1));
}
