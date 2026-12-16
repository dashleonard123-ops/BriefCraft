/**
 * The craft lesson bank. Original teaching examples about invented, unrelated products: none comes from a customer,
 * a saved brief or an evaluation product. Each lesson shows a poor, an average and an excellent version and says why
 * the excellent one works. The generator never sees the whole bank: `selectCraft` sends the two or three lessons that
 * fit the product, the strategy and the campaign goal, and only the rule, a weak line and a strong line from each.
 * Every excellent line must pass BriefCraft's own checks (see evals/lessons.test.ts), so a lesson never teaches a
 * claim, an invented experience, urgency or an unsupplied destination.
 */
export type Skill =
  | "hook" | "psychology" | "dialogue" | "open_loop" | "emotion" | "selling_angle"
  | "objection" | "demonstration" | "cta" | "voice" | "retention";

export type CraftLesson = {
  id: string;
  skill: Skill;
  stages: readonly ("hooks" | "script")[];
  /** Words in the product, strategy or campaign that make this lesson relevant. */
  match: RegExp;
  /** The fictional product the example is about. */
  product: string;
  /** Facts the customer supplied in the example. The excellent lines may rely on nothing else. */
  facts: readonly string[];
  poor: string;
  average: string;
  excellent: string;
  why: string;
  /** One sentence that goes to the model. */
  rule: string;
};

export const craftLessons: readonly CraftLesson[] = [
  // ---- hooks (4 S's): subject, stakes, simple, super clear ----
  {
    id: "hook-constraint", skill: "hook", stages: ["hooks"], match: /fit|size|space|small(?!-batch)|compact|carry|pack|store|fold|bag|drawer|tight/i,
    product: "folding step stool", facts: ["Folding step stool.", "Folds flat."],
    poor: "The step stool every home needs!",
    average: "Is this a good step stool?",
    excellent: "Will this step stool fit under my sink?",
    why: "It names the subject, puts a real space decision in the viewer's head, uses nine plain words, and the shot writes itself: slide it under the sink and show what happens.",
    rule: "Hook on one physical constraint the viewer already has, so the question is the decision and the shot is the answer.",
  },
  {
    id: "hook-contrast", skill: "hook", stages: ["hooks"], match: /compare|versus|vs|instead|alternative|switch|old|usual|method|tool|kit|better/i,
    product: "garden trowel", facts: ["Hand trowel with a stainless steel blade."],
    poor: "Throw away your old tools!",
    average: "Is this trowel better?",
    excellent: "Garden trowel or kitchen spoon?",
    why: "Two real methods, one task, no winner promised. The viewer picks a side before the proof, and either result is a fair video.",
    rule: "Set two real ways of doing the same job against each other without announcing which wins.",
  },
  {
    id: "hook-prediction", skill: "hook", stages: ["hooks"], match: /hold|grip|magnet|stick|stay|strong|lift|heavy|weight|clip|mount|attach/i,
    product: "magnetic knife strip", facts: ["Wall-mounted magnetic knife strip."],
    poor: "You won't believe how strong this is!",
    average: "How strong is this strip?",
    excellent: "Will this knife strip hold a cleaver?",
    why: "A specific prop turns 'how strong' into a bet the viewer can make in one second. The strip is named, the stakes are clear, and the footage can show the real outcome either way.",
    rule: "Replace 'how good is it' with one named object the viewer can bet on.",
  },
  // ---- consumer psychology ----
  {
    id: "psych-risk-first", skill: "psychology", stages: ["hooks", "script"], match: /./,
    product: "silicone dish mat", facts: ["Silicone dish drying mat."],
    poor: "Best drying mat ever. You'll love it.",
    average: "This mat is really good for drying dishes.",
    excellent: "Here's the part I'd worry about: a wet pan straight on it. Let's put one down and look at the counter.",
    why: "Buyers fear the one thing that could go wrong more than they want a list of benefits. Naming the worst case first shows honesty, builds trust, and gives the camera a clear moment to prove.",
    rule: "Show the buyer's biggest worry first and test it on camera, instead of listing benefits.",
  },
  {
    id: "psych-small-decision", skill: "psychology", stages: ["hooks", "script"], match: /app|software|plan|price|subscription|free|cost|budget|value|worth/i,
    product: "habit tracker app", facts: ["Habit tracker app.", "Free to download."],
    poor: "Transform your life with this app!",
    average: "This app helps you track habits.",
    excellent: "It's free to download. Let's add one habit and see how long that takes.",
    why: "It makes the decision small and specific, using only the supplied free download. A tiny first step feels safer than a transformation promise, and the creator can time it for real.",
    rule: "Shrink the decision to the first small step the supplied facts allow.",
  },
  // ---- natural dialogue ----
  {
    id: "dialogue-think-aloud", skill: "dialogue", stages: ["script"], match: /./,
    product: "padlock", facts: ["Combination padlock, four digits."],
    poor: "Rotate the dials to the correct digits and pull the shackle.",
    average: "I enter the code and the lock opens easily.",
    excellent: "Four dials. Okay, set the numbers. Now the real question: does it pop open first try?",
    why: "It sounds like someone thinking aloud: short pieces, a small pause, a real question. The action sits in the picture and the voice supplies the doubt, so it can be said in one breath.",
    rule: "Write think-aloud speech: short clauses, a real question, no instructions the picture already shows.",
  },
  // ---- curiosity and open loops ----
  {
    id: "loop-watch-this-spot", skill: "open_loop", stages: ["script"], match: /reveal|surprise|curious|mystery|discover|unbox|inside|hidden|detail|look|see/i,
    product: "pocket notebook", facts: ["Pocket notebook with an elastic band."],
    poor: "Wait until you see what happens at the end!",
    average: "This notebook has a feature I'll show you later.",
    excellent: "There's one corner I'm watching the whole time. Keep your eye on the bottom left. Okay, bottom left. Here it is.",
    why: "The loop points at something concrete the viewer can find themselves, and it closes on camera with the same words. Vague 'wait for it' bait gets scrolled past; a named spot keeps eyes on the frame.",
    rule: "Open one loop on a named, visible detail in the second beat and close it with the same words before the last line.",
  },
  // ---- retention through the video ----
  {
    id: "retention-new-every-beat", skill: "retention", stages: ["script"], match: /./,
    product: "ceramic plant pot", facts: ["Ceramic plant pot with a drainage tray."],
    poor: "This pot looks nice. It has a tray. The tray catches water. It is a nice pot.",
    average: "Here's the pot. Here's the tray. Here's how it works.",
    excellent: "Pot on the shelf. Now the tray. Where will the water actually go? Tip the jug. Let's look underneath.",
    why: "Every beat introduces something new to look at or wonder about: the object, then a part, then a question, then a test, then the check. Nothing restates the line before it, so there is no moment to leave.",
    rule: "Give every beat a new thing to look at or wonder about; never restate the beat before it.",
  },
  // ---- emotional storytelling ----
  {
    id: "emotion-staged-moment", skill: "emotion", stages: ["script"], match: /story|routine|everyday|morning|night|home|family|gift|discover|feel|relax|calm|dark|quiet/i,
    product: "plug-in night light", facts: ["Plug-in LED night light.", "Light sensor."],
    poor: "I used to hate the dark hallway until I found this light.",
    average: "This light is great for hallways at night.",
    excellent: "It's late and the hallway's dark. I'm going to walk it with just this little light. Watch how far I can see.",
    why: "The feeling comes from a moment staged now, not from a made-up past. 'Used to hate' is an invented history; a dark hallway the creator is standing in is true and filmable, and the viewer feels the stakes.",
    rule: "Get feeling from a moment staged now. Never from a made-up past.",
  },
  // ---- product-specific selling angle ----
  {
    id: "angle-defining-feature", skill: "selling_angle", stages: ["hooks", "script"], match: /nest|stack|fold|modular|set|kit|pack|collaps|adjust|swap|refill|reusab/i,
    product: "nesting measuring cups", facts: ["Nesting measuring cups.", "Four sizes."],
    poor: "Great kitchen product with lots of benefits.",
    average: "These cups save space.",
    excellent: "Four cups, one stack. Let's see how much drawer that really takes.",
    why: "It builds the whole angle on the one thing only this product does, nesting, and turns 'saves space' into a measurement the viewer sees.",
    rule: "Build the angle on the single feature only this product has, then make it visible.",
  },
  // ---- authentic objection handling ----
  {
    id: "objection-fit", skill: "objection", stages: ["script"], match: /fit|size|small(?!-batch)|big|space|measure|wide|narrow|door|frame|bag|drawer|cup holder|compatible/i,
    product: "over-door hook", facts: ["Over-door hook."],
    poor: "Fits every door perfectly!",
    average: "It should fit most doors.",
    excellent: "The thing I'd check before buying is the gap at the top of the door. Here's the hook, here's my door. Let's see.",
    why: "It names the buyer's real doubt in their own terms and tests it on the creator's actual door. It never promises it fits everyone, so it stays honest if it does not.",
    rule: "Name the exact doubt a buyer has, then test it on the creator's own item without promising it works for everyone.",
  },
  {
    id: "objection-effort", skill: "objection", stages: ["script"], match: /app|software|setup|set up|install|learn|complicated|easy|simple|quick|minutes|plan/i,
    product: "label printer app", facts: ["App that prints labels.", "Free to download."],
    poor: "So easy a child could use it!",
    average: "Setup is quick and simple.",
    excellent: "The worry with any new app is the setup. So I'm timing it. Download, open, first label. Let's see where the clock stops.",
    why: "A fear about effort becomes a stopwatch the viewer can see. It claims no ease it cannot show, and any honest time is a useful result.",
    rule: "Turn a worry about effort into something the viewer can time or count.",
  },
  {
    id: "objection-value", skill: "objection", stages: ["script"], match: /price|cost|worth|value|expensive|cheap|afford|pack of|bundle|offer/i,
    product: "reusable sandwich bags", facts: ["Reusable sandwich bags.", "Pack of three.", "Price 12 dollars."],
    poor: "Cheap for what you get!",
    average: "It's good value for money.",
    excellent: "The question is whether twelve dollars is worth it. Here's what's in the pack: three bags. Count with me, then you decide.",
    why: "It uses only the supplied price and count, shows what the money buys, and hands the decision to the viewer instead of claiming a bargain.",
    rule: "Lay out what the supplied price buys, then let the viewer decide. Never say it's a bargain or a saving.",
  },
  // ---- demonstration-based selling ----
  {
    id: "demo-same-task-twice", skill: "demonstration", stages: ["script"], match: /use|try|test|task|work|clean|open|carry|pour|cut|wipe|tool|grip|handle/i,
    product: "retractable lanyard", facts: ["Retractable lanyard with a clip."],
    poor: "This changes how you carry your badge.",
    average: "The lanyard retracts so your badge is easy to reach.",
    excellent: "Same badge, same hand, twice. First on my pocket, then on the lanyard. Reach for it each time and watch my elbow.",
    why: "One task done two ways with one prop held constant. The viewer compares what they see, so the proof is the sales point and nothing is claimed that the footage does not show.",
    rule: "Do the same task two ways with one thing held constant, and say only what the camera will show.",
  },
  // ---- natural calls to action ----
  {
    id: "cta-engagement", skill: "cta", stages: ["script"], match: /engage|awareness|comment|community|discover|reach|educat|consider/i,
    product: "bike lock", facts: ["Cable bike lock."],
    poor: "Buy now before it's gone!",
    average: "Check it out.",
    excellent: "Tell me which lock you'd test next, and I'll film that one.",
    why: "It matches an engagement goal, asks for something small the viewer can do right now, and invents no link, offer or deadline.",
    rule: "For an awareness goal, ask for one small thing the viewer can do right now: a pick, a guess, a comparison.",
  },
  {
    id: "cta-compare", skill: "cta", stages: ["script"], match: /consider|compar|decid|purchase|conversion|sales|buy|shop|traffic/i,
    product: "lunch box", facts: ["Lunch box with two compartments."],
    poor: "Don't miss out!",
    average: "Go and look at the lunch box.",
    excellent: "Put your lunch next to this box and compare the space. Then decide if two compartments is enough.",
    why: "It sends the buyer to a concrete comparison with something they own, which is the last step before a purchase, and it asks nothing the brand did not provide.",
    rule: "For a buying goal, send the viewer to one concrete comparison with something they already own.",
  },
  {
    id: "cta-supplied", skill: "cta", stages: ["script"], match: /offer|code|discount|free trial|free plan|free to download|link|promo|supplied/i,
    product: "focus timer app", facts: ["Focus timer app.", "Free to download.", "25 minute sessions."],
    poor: "Use my code now, limited time only!",
    average: "Download the app today.",
    excellent: "It's free to download. Start one 25 minute session and see if it suits how you work.",
    why: "Every word of the ending comes from supplied facts: free download, 25 minutes. It gives one action and no pressure.",
    rule: "Use a supplied offer or destination exactly as given, keep its limits, and add no urgency.",
  },
  // ---- audience awareness and brand voice ----
  {
    id: "voice-match", skill: "voice", stages: ["script"], match: /brand voice|voice|tone|playful|calm|premium|minimal|funny|dry|warm|audience|gen z|parents|students|commuter/i,
    product: "phone tripod", facts: ["Pocket phone tripod."],
    poor: "Hey guys, this is literally the best tripod ever!",
    average: "This tripod is good for filming.",
    excellent: "Calm brand: One small tripod. Let's see if it keeps my phone level on this shelf.  Playful brand: Tiny tripod, big job. Wobbly shelf, show me what you've got.",
    why: "The same honest test, spoken in two voices. The voice changes the words and rhythm, never the facts, and neither version claims a result.",
    rule: "Match the brand's voice and the audience's words, but change only the wording, never the facts or the test.",
  },
];

/** Context used to pick lessons. All fields are optional; a missing field simply matches nothing. */
export type CraftContext = {
  name?: string; category?: string; facts?: readonly string[];
  angle?: string; concept?: string; objection?: string; audience?: string;
  objective?: string; brandVoice?: string; creatorStyle?: string; price?: string; offer?: string;
};

const haystack = (c: CraftContext) =>
  [c.name, c.category, ...(c.facts ?? []), c.angle, c.concept, c.objection, c.audience, c.objective, c.brandVoice, c.creatorStyle, c.price, c.offer].filter(Boolean).join(" ");

const score = (l: CraftLesson, text: string) => (l.match.source === "." ? 0.1 : (text.match(new RegExp(l.match.source, "gi")) ?? []).length);

function best(skill: Skill, stage: "hooks" | "script", text: string, exclude: Set<string>): CraftLesson | undefined {
  return craftLessons
    .filter((l) => l.skill === skill && l.stages.includes(stage) && !exclude.has(l.id))
    .map((l, i) => ({ l, s: score(l, text), i }))
    .sort((a, b) => b.s - a.s || a.i - b.i)[0]?.l;
}

/**
 * Pick the few lessons that fit. Hooks get at most two, the script at most three, and nothing is sent twice.
 * Hooks: the best-matching hook lesson plus one psychology lesson.
 * Script: one flow lesson (open loop when the angle is curiosity or reveal, otherwise retention), then one of
 * objection / emotion / voice by what the strategy and the customer supplied, then one CTA matched to the goal.
 */
export function selectCraft(stage: "hooks" | "script", ctx: CraftContext): CraftLesson[] {
  const text = haystack(ctx);
  const used = new Set<string>();
  const take = (l?: CraftLesson) => { if (l && !used.has(l.id)) { used.add(l.id); out.push(l); } };
  const out: CraftLesson[] = [];
  if (stage === "hooks") {
    take(best("hook", "hooks", text, used));
    take(best("psychology", "hooks", text, used) ?? best("selling_angle", "hooks", text, used));
    return out;
  }
  const curious = /curios|reveal|mystery|surprise|discover|unbox|hidden|story/i.test(`${ctx.angle ?? ""} ${ctx.concept ?? ""}`);
  take(best(curious ? "open_loop" : "retention", "script", text, used));
  const story = /story|routine|everyday|morning|night|discover|unbox|gift/i.test(`${ctx.angle ?? ""} ${ctx.concept ?? ""}`);
  const voiced = !!(ctx.brandVoice || ctx.creatorStyle || ctx.audience);
  const objection = best("objection", "script", `${ctx.objection ?? ""} ${text}`, used);
  const objectionScore = objection ? score(objection, `${ctx.objection ?? ""} ${ctx.objection ?? ""} ${text}`) : 0;
  if (objectionScore >= 1) take(objection);
  else if (story) take(best("emotion", "script", text, used));
  else if (voiced) take(best("voice", "script", text, used));
  else take(best("demonstration", "script", text, used));
  const offered = !!(ctx.offer || /free (to download|plan|trial)|code|discount/i.test(text));
  const buying = /purchase|conversion|sales|buy|shop|traffic|consider/i.test(ctx.objective ?? "");
  take(best("cta", "script", offered ? `${text} offer code free link` : buying ? `${text} purchase consider compar` : `${text} engage awareness`, used));
  return out;
}

/** A compact block for the prompt: the rule, one weak line and one strong line per lesson. Never the explanation or the other versions. */
export function craftBlock(lessons: readonly CraftLesson[]): string {
  if (!lessons.length) return "";
  return [
    "CRAFT COACHING. Different, fictional products. Borrow the technique, never the lines, props, facts or outcomes.",
    ...lessons.map((l) => `- ${l.rule}\n  Weak: "${l.poor}"\n  Strong: "${l.excellent.replace(/\s{2,}/g, " ")}"`),
    "Write fresh words from this brief's own evidence. The facts and every safeguard above still apply.",
  ].join("\n");
}

const tokens = (value: string) => value.toLowerCase().replace(/[’']/g, "").match(/[\p{L}\p{N}]+/gu) ?? [];
const windows = (words: string[], n: number) => words.slice(n - 1).map((_, i) => words.slice(i, i + n).join(" "));

/** Eight-word runs from every excellent and average example, used to catch a model that copies a lesson. */
export const craftPhrases = new Set(craftLessons.flatMap((l) => [l.excellent, l.average, l.poor].flatMap((text) => {
  const parts = tokens(text);
  return parts.length >= 6 ? windows(parts, Math.min(8, parts.length)) : [];
})));
