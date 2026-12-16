# Build your first BriefCraft writing library

A campaign manager still enters a product URL and a short description. The examples here give the writer a technique it can try with the supplied facts. They never populate a customer's product research.

## See one example

Imagine a manager wants a short video about a fishing tackle tray. A good starting point is a question the viewer can answer just by watching.

> Will both lures fit this tray? One's long and skinny. The other one's short with a big lip on the front. I'm more worried about that lip. Here's the tray from the side as the lid comes down. Did you call that right?

The shot shows the actual clearance. If the lid won't close, the take still works. The writer has learned a useful trick. **Give the viewer a prediction to make before showing the result.**

A creator filming a headphone case could use the same technique with a very different line. “Will the case shut with these tips?” The manager would need to supply a case and compatible ear tips. The creator films the outcome.

## Where the ideas live

| File | What to add | How BriefCraft uses it |
| --- | --- | --- |
| [scripts.json](scripts.json) | One fictional product, matching phrases, a weak line, a spoken body, the shot and the time | The script writer sees at most one complete example, assembled from a lead hook and body. |
| [hooks.json](hooks.json) | Two openings for that same body and a sentence explaining the technique | The hook writer gets the technique and creates five fresh openings. The alternate is for human review. |
| [frameworks.json](frameworks.json) | A reusable way to tell a story | Strategy gets the steps for the selected example, subject to real evidence. |
| [ctas.json](ctas.json) | A campaign goal, related words, closing advice and a sample | Strategy gets the advice only. A sample can never authorise a link, price or offer. |

## Try it without spending credits

On this branch, with the project dependencies installed, ask Claude Code to run these commands from the project root. The preview reads the four files offline. It cannot access a URL or generate a customer brief.

```sh
npm run library:preview -- "Fishing tackle tray" "Engagement"
npm run library:preview -- "Fishing tackle tray" "Sales"
npm run library:preview -- "Quartz prism" "Education"
```

The first two should have the same story example and different closing advice. The last should show “No matching script”. This keeps unfamiliar products usable. You can optionally add category and known facts as the third and fourth arguments.

Selection checks the product name, then category, then verified and customer-supplied facts. The longest matching whole phrase wins in the first field with a match. Duration breaks ties, then file order. Add a distinctive phrase like “coffee mug” instead of relying on “coffee”. Keep tags specific. English keywords can miss an unfamiliar name or select an irrelevant accessory. Preview neighbouring products after every change.

## Make your first addition with Claude Code

Start with a product where the current preview misses the idea. Try a **clip-on tape measure** for a tradie wearing gloves. Use a fictional example, set the audience and aim, and decide what the camera could actually show. Read the spoken words out loud before saving.

Paste this into Claude Code on the starter branch to practise.

```text
Read src/engine/library/README.md. Work on a new branch from this one.
Preview "Clip-on tape measure" for the objective "Education".
Draft one original 20-second example about reaching the belt clip
with a work glove on. The product has a belt clip. No further
features, results or personal experiences are supplied.

Give me two interchangeable 5–8 word hooks, one spoken body that
works after either, a separate shot and the reason to keep watching.
Use the obstacle framework. Give me the take first and let me read
it aloud before adding it. Show me any lines that assume facts.

After I approve the wording, add matching entries with the ID
tape-measure to scripts.json and hooks.json. Keep the framework
and CTA files unchanged unless a genuine gap emerges. Preview it
again. Run npm run library:check, npm run test:brief and npm run
typecheck. Show me the result. No live generation, merge or deploy.
```

## Editing by hand

1. Copy a single object inside each of [scripts.json](scripts.json) and [hooks.json](hooks.json). Keep the outer square brackets and separate objects with a comma.
2. Give the pair the same new lowercase `id`. For example, `tape-measure`. Give the script a distinctive `product` and `tags` such as `["tape measure", "belt clip tape"]`. The same words should select it in the preview.
3. Reuse a framework ID where possible. Replace `flat` with a weak example, `body` with just the dialogue after the opening, and `picture` with the shot instructions. The time in `seconds` includes **one** opening. At 20 seconds, the total target is 38–50 spoken words.
4. Write `lead` and `alternate` for the same footage. Explain the reason to stay in `why` without naming a prop the next product may lack. Each hook should pass the four S's. Make the subject clear, give it stakes, keep it simple and make the idea super clear.
5. Run `npm run library:check`, then preview the product. The checks cover matching, required fields, timing, the existing hook scorer and literal copying. A person still has to judge whether the lines feel natural and truthful.

To add a new story structure, give it a unique ID, name and reusable steps in the framework file. Reference its ID from a script. To add a campaign goal, add an ID, distinct matching terms, closing guidance and a fictional example to the CTA file. Keep the general fallback. Test a goal with those terms as well as one with no goal.

## Grow it from real feedback

Ask a creator, “Which line would you change before filming?” Keep a private note with their original line, preferred wording and reason. If you have permission to reuse the lesson, write a fresh example for a fictional product. Keep customer details, confidential footage and other people's advertising copy out of this repository.

Prioritise one useful improvement at a time. Try the same product with different goals, then an unfamiliar product. For a later live comparison, keep a few products outside these files and compare how many lines a creator would need to edit for each version. Offline checks cannot measure how persuasive a script is.

For longer examples, see the [three annotated 30-second takes](../../../docs/WRITING_ROOM.md).
