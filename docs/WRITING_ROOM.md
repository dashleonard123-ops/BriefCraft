# The BriefCraft writing room

Use this guide to edit a take before handing it to a creator. The strongest edit is often giving the viewer something specific to decide. **Take the camera directions out of the script and read what remains. Would a person still have a reason to say each line?**

## How a writer builds the take

1. **Start with a choice.** Write the question someone might ask a friend in a shop. “Will the light reach the last line on the other page?” gives both a buying concern and a shot.
2. **Give the viewer a clue.** Point out the bit that could change the answer. A detail like a zip, a page corner or a sauce drop is enough.
3. **Split the work.** The picture shows the hands. The speaker explains why this particular detail matters. “Tilt the bottle” goes in the shot list. “This chip’s going first” belongs in the take.
4. **Make a fair reveal.** A question sets up a test. Leave the outcome open until the creator films it. Do not let the caption invent the answer.
5. **Return to the first detail.** End on a choice, comparison or action the viewer can actually take. If the brand has supplied an offer, keep its limits with it.
6. **Read aloud once.** Mark the first place a creator would stumble or feel obliged to lie. Replace that thought and re-read the neighbouring lines. Keep the good bits intact.

## Three edits from the previous run

These are original, hand-written reference takes for the three 30-second examples. The times are estimated editing cues. Each assumes an engagement or demonstration goal. The production generator uses separate fictional lessons, so these scripts can stay outside its prompts.

### ClipLight Book Light

**Make the frustration visible**

The previous draft said “Can I read without waking him up?”

That question needs someone asleep and a way to judge whether they woke up. The available props are a light and a book. Use the two bottom corners as a test a viewer can judge in one frame.

**Supplied facts**  
Clip-on LED reading light, rechargeable by USB.

**Read aloud**

```text
Can this book light reach both corners?
The bit I care about is right down here, where the last line ends.
I’m clipping the ClipLight to the back cover of this paperback.
With the room light off, here’s the last word on the left page.
Now look all the way across at the same spot on the right.
Can you read both without moving the light?
```

**Shoot**

Set the paperback open and keep the camera still. Point to the same line on each page. Lock exposure and keep the light in place. Show both corners together for the last question. If the text is too small on a phone, move closer or use a larger printed page.

It’s fine to leave USB charging out of this take. Opening a port does nothing to answer the question about coverage.

**Timing**  
0–3s / 3–9s / 9–14s / 14–20s / 20–26s / 26–30s in spoken line order.

### PawPal Slow Feeder Bowl

**Give the audience a part to play**

The previous draft said “He usually gulps his kibble in seconds flat.”

The old line invents a history. Turn two visible pieces into a prediction the audience can make before the dog gets there. The speaker can be wrong and the story still works.

**Supplied facts**  
Slow feeder dog bowl with a raised maze, dishwasher safe.

**Read aloud**

```text
Where would you start with this bowl?
There’s a piece of kibble right on the edge. There’s another tucked in the middle.
See how the raised ridges on this PawPal bowl make a little maze?
I’m calling it now. I reckon the piece on the edge is going first.
Let’s give the dog some space.
Which one did you pick?
```

**Shoot**

Pick two clearly visible pieces in a normal serving, one at the edge and one in the middle. Film from above, without guiding the dog. Leave a pause after the prediction. Keep the real outcome, including no preference. If the dog ignores the bowl, say so or change the concept.

Use the creator’s own guess and phrasing. The clip can show how a dog approaches the maze. It cannot establish a general claim about eating speed.

**Timing**  
0–3s / 3–10s / 10–16s / 16–22s / 22–25s / 25–30s in spoken line order.

### Spiceberry Hot Sauce

**Make the stakes small and specific**

The previous draft said “It comes out in a steady line without splashing on the plate.”

That line decides the result before the bottle is even open. Start with the risk of putting too much sauce on lunch. A tortilla chip gives the viewer a reference for the amount and keeps the taco in the story.

**Supplied facts**  
Small-batch habanero hot sauce in a 150 ml bottle.

**Read aloud**

```text
Can I get one drop of Spiceberry?
I’m not ready to commit my whole taco to habanero. This chip’s going first.
See that tiny corner right there? That’s where I want the hot sauce.
I’ll tip the bottle once and bring it straight back up.
Here’s what that looks like up close.
Would you put that much on your taco?
```

**Shoot**

Frame the taco alongside the chip. Record one continuous pour. Show the bottle tip and the actual amount on the chip at the same time. If more than a drop comes out, keep that result. Leave space before the last line.

The CTA brings back the taco. For a conversion campaign, use one approved purchase step instead of the engagement question.

**Timing**  
0–3s / 3–9s / 9–15s / 15–20s / 20–25s / 25–30s in spoken line order.

## How to improve the next batch

Start with the [four writing libraries](../src/engine/library/README.md) to preview or add an example. The selector in `src/engine/writing.ts` sends at most one matched script to the script call. Each example pairs a flat line with a spoken version, a separate picture and the reason for the edit. The prompt instructs the model to use the technique with the current product's facts. Research gets no examples. The check for copied language detects overlapping strings only. It cannot catch every borrowed idea or unsupported detail.

Use `/briefcraft coach` in Claude Code with a draft and, when available, the creator's preferred rewrite. This is a manual editorial exercise. It does not call the generation provider or update instructions on its own.

When a creator improves a line, keep the original sentence, what they said instead, and why they changed it. Ask whether it was hard to say, sounded like an ad, required a claim they could not make or gave them no reason to film the next shot. Keep that feedback private to the workspace. If you have permission to reuse the lesson, write a new fictional example about an unrelated product and add it to the lesson bank. Leave client names, identifying details and actual customer copy out.

| Check | Question before accepting the edit |
| --- | --- |
| Subject | Can you name what is being demonstrated without seeing a caption? |
| Stakes | What would the answer change for the viewer? |
| Simple | What would you say in one breath to a friend? |
| Super clear | Do you know what to look for in the reveal? |
| Truth | What is the source for each claim? Can this creator truthfully say it? |
| Delivery | Did the creator finish on time without rushing, with room for the reveal? |

### How to tell whether the changes helped

Run `npm run test:brief` for offline regressions. The reference tests cover the spoken copy and the opening hook. Passing these checks does not approve the entire production brief.

For a later authorised live comparison, use three previously unseen products and hold input, model and settings constant. Generate one take per version, hide version labels and ask a creator which one they would film. Record the number of lines they changed, the time to read it and any impossible shot or unsupported claim. Keep those three products out of the examples. A small set gives useful feedback, not a general success rate.
