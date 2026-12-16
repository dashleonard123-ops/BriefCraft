/**
 * Original teaching examples. Match an example to the product, send only the
 * relevant technique, and keep example text out of research and claim review.
 * No examples come from customers or from the evaluation products.
 */
import { craftPhrases } from "./lessons.js";

type Lesson = {
  id: string;
  match: RegExp;
  principle: string;
  flat: string;
  spoken: string;
  picture: string;
};

export const lessons: readonly Lesson[] = [
  {
    id: "software",
    match: /\b(apps?|software|saas|dashboard|invoic\w*|budgeting|browser extension|subscription platform|web tool)\b/i,
    principle: "Start at the decision the user needs to make. Let a real demo screen answer it. Use dummy data and avoid guessed controls.",
    flat: "Open the calendar and select a time.",
    spoken: "I've got a train at six. Which of these appointments could I actually make? Here's the calendar with the travel time marked in.",
    picture: "Show sample appointment times beside a real calendar entry. Pause before the choice.",
  },
  {
    id: "pets",
    match: /\b(pet|pets|dogs?|cats?|puppy|kitten|kibble|feeder|canine|feline)\b/i,
    principle: "Make the observation the story. Set up a genuine choice, leave space for the animal and let an unexpected response stand.",
    flat: "My cat loves this tunnel.",
    spoken: "I've put the tunnel right next to the box it came in. If you had to bet, which one's getting the first sniff?",
    picture: "Hold a wide shot of both options. Keep the take even if the cat walks away.",
  },
  {
    id: "food",
    match: /\b(sauces?|condiment|chilli|chili|coffee|tea|syrup|juice|snacks?|beverage|flavou?r|seasoning|honey|spice|spread|cold brew|dressing|food)\b/i,
    principle: "Give the viewer a tiny, visible decision at the table. Let them judge the texture or amount. Never script a taste reaction or a guaranteed pour.",
    flat: "Apply the spread evenly to toast.",
    spoken: "See that corner with no jam? That's where I'm starting. I want to see how far one spoonful goes before I go back for more.",
    picture: "Frame the entire slice and spoon together, then show the result without cutting.",
  },
  {
    id: "beauty",
    match: /\b(skincare|skin care|moisturi[sz]er|serum|lipstick|makeup|cosmetics?|balm|foundation|haircare|cleanser|beauty)\b/i,
    principle: "Build around a visible detail in a normal routine. Keep the light and angle constant. Do not promise a feeling, a treatment result or a time to effect.",
    flat: "This shade looks perfect on everyone.",
    spoken: "The bit I want to see is the colour by the window. Same swatch, same hand. Here's the side facing the light.",
    picture: "Show the real swatch in daylight, with no beauty filter or exposure trick.",
  },
  {
    id: "bags",
    match: /\b(totes?|backpacks?|handbags?|bags?|duffels?|wallets?|pouches?|luggage|suitcases?)\b/i,
    principle: "Choose the awkward object, the last thing to go in or the first thing someone needs back. Keep the constraint visible until the reveal.",
    flat: "There's plenty of room in here.",
    spoken: "The passport's in first. Bit of a problem if I have to unpack all this at the gate. Let's see what actually needs to come out.",
    picture: "Pack in one take, then show the full retrieval attempt.",
  },
  {
    id: "clothing",
    match: /\b(shirts?|trousers|jeans|shorts|leggings|shoes?|jackets?|socks|hoodies?|clothing|apparel|footwear|skirts?|dress)\b/i,
    principle: "Pick an everyday movement that matters more than a posed shot. Compare the same detail in both positions. Limit any fit judgement to what is actually filmed.",
    flat: "This jacket gives you freedom of movement.",
    spoken: "Standing still is the easy bit. I want to know where the sleeves end up when I reach for that top shelf.",
    picture: "Keep the cuff and wrist in frame during the reach.",
  },
  {
    id: "audio",
    match: /\b(headphones?|headsets?|earbuds?|speaker|earphones?|audio|microphone|soundbar)\b/i,
    principle: "Show a real control, setup or physical detail. Separate what viewers can verify from what only the wearer can hear.",
    flat: "You can hear how quiet everything gets.",
    spoken: "The question for me is whether I can reach the volume dial with one hand on the keyboard. Here's where my thumb lands.",
    picture: "Show the hand and real control. Keep the room audio honest.",
  },
  {
    id: "attachment",
    match: /\b(clip|clamp|mount|holder|stand|bracket|tripod|magnetic|attach\w*|reading light)\b/i,
    principle: "Ask whether the accessory gets in the way of the main task. Demonstrate that task while the accessory is attached.",
    flat: "Attach the stand and open the drawer.",
    spoken: "This is the only spot I can spare for a stand. There's a catch, though. My desk drawer opens right underneath it.",
    picture: "Show the real clearance as the drawer opens. Hold the end position.",
  },
  {
    id: "drinkware",
    match: /\b(mugs?|tumblers?|drinkware|water bottles?|flasks?|drink bottles?|cups?|thermos)\b/i,
    principle: "Set up one ordinary constraint with a specific prop. Keep any result local to the example on screen. Do not infer insulation or leak resistance.",
    flat: "The handle is easy to grip.",
    spoken: "I've got a glove on because that's when the handle size matters. How many fingers can I get through here?",
    picture: "Keep the glove and handle visible. Use an empty vessel for the handling test.",
  },
  {
    id: "household",
    match: /\b(storage|kitchen|desk|board|pan|utensil|organiser|organizer|tray|shelf|furniture|furnishings|frying|homeware|drawer|tools?)\b/i,
    principle: "Put the item beside a familiar object and name the trade-off. A visible limit is often more useful than a feature list.",
    flat: "Put the rack on the bench.",
    spoken: "This strip beside the sink is where the plates go. The question is how much space that leaves for the chopping board.",
    picture: "Show the rack in context and the space left beside it.",
  },
];

const fallback: Omit<Lesson, "match"> = {
  id: "general",
  principle: "Find one decision the buyer can make after seeing the product in use. Give the hands the action and the voice the reason.",
  flat: "Here are the details of the design.",
  spoken: "From the front, I'd be guessing. It's this bit round the back that tells me where I could put it.",
  picture: "Show the detail that actually affects the decision.",
};

export function selectLesson(name: string, category: string, facts: readonly string[]): Omit<Lesson, "match"> {
  // Prioritise the named product over secondary props or ingredients in a description.
  for (const field of [name, category, facts.join(" ")]) {
    const lesson = lessons.find(l => l.match.test(field));
    if (lesson) return lesson;
  }
  return fallback;
}

export function voiceExample(lesson: Omit<Lesson, "match">): string {
  return [
    "WRITING EXAMPLE ONLY. A different, fictional shoot. Borrow the technique. Do not reuse the lines, props, facts, outcomes or implied features.",
    "Technique: " + lesson.principle,
    "Flat: " + lesson.flat,
    "Spoken: " + lesson.spoken,
    "Picture only: " + lesson.picture,
    "End example. Write fresh words using this brief's evidence and the requested voice.",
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
const examplePhrases = new Set([...lessons, fallback].flatMap(l =>
  [l.flat, l.spoken, l.picture].flatMap(text => {
    const parts = tokens(text);
    return parts.length >= 6 ? windows(parts, Math.min(8, parts.length)) : [];
  })));

export function copiedExample(lines: readonly string[], required = ""): boolean {
  const words = tokens(lines.join(" "));
  const explicit = " " + tokens(required).join(" ") + " ";
  return [6, 7, 8].some(size => windows(words, size)
    .some(key => (examplePhrases.has(key) || craftPhrases.has(key)) && !explicit.includes(" " + key + " ")));
}
