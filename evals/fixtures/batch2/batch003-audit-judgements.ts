/**
 * The author's individual review of the fifty Batch 003 examples (Phase 2). These are JUDGEMENTS, written by me, not by the researcher and not independent of me;
 * they recommend a status for a human reviewer and approve nothing. The mechanical measures in the audit (question endings, word counts, repeated phrases, number sources)
 * are computed from the installed file by evals/batch003-audit.ts.
 *
 * Criteria, scored 0 (a real problem), 1 (a concern worth fixing) or 2 (sound), in this order:
 *   N natural conversational delivery · E emotional relevance · O creative originality · D practical demonstration · V evidence accuracy
 *   W weak-versus-improved contrast · R repetition across the set (a template shared with its neighbours) · H hook fulfilment · T transferability · U teaching usefulness
 * Any criterion not listed for an example is 2. R is a SET-LEVEL concern: it lowers the score for a template the batch repeats, not the example's own quality.
 */
export type Status = "suitable" | "minor" | "substantial" | "reject";
export type Judgement = { status: Status; scores?: Partial<Record<"N" | "E" | "O" | "D" | "V" | "W" | "R" | "H" | "T" | "U", 0 | 1 | 2>>; note: string };
const SET_TEMPLATE_SENSORY = { R: 1 as const };
export const JUDGEMENTS: Record<string, Judgement> = {
  "BC-TE-021": { status: "suitable", note: "Honest uncertainty after an obvious match; the question is real only if the novice is." },
  "BC-TE-022": { status: "suitable", note: "A modest target makes a miss interpretable. Needs a real novice and real tackle." },
  "BC-TE-023": { status: "suitable", note: "A small spoken goal and a replay. The learner can stop. No fluency promise." },
  "BC-TE-024": { status: "suitable", note: "One hard corner named aloud; very natural." },
  "BC-TE-025": { status: "suitable", note: "Checks before the screws go in: a real decision point." },
  "BC-TE-026": { status: "suitable", note: "Turns five figures into one direction ('the file going in'); the weak line really is a spec dump." },
  "BC-TE-027": { status: "suitable", note: "Turns two names into a finger movement and a display." },
  "BC-TE-028": { status: "suitable", note: "Connector before capacity is a genuine reorder of priorities." },
  "BC-TE-029": { status: "minor", scores: { N: 1 }, note: "Two metaphors in four sentences ('the cupboard', 'a door') and 'Little catch' are cute rather than clear. Keep the limit, simplify the images." },
  "BC-TE-030": { status: "minor", scores: { N: 1 }, note: "Long for one breath; 'needs your eye' and 'dog height' make the viewfinder point harder to follow than it needs to be." },
  "BC-TE-031": { status: "suitable", scores: SET_TEMPLATE_SENSORY, note: "'Would you have picked it blind?' is a good invitation but belongs to a template shared by all five sensory examples." },
  "BC-TE-032": { status: "suitable", scores: SET_TEMPLATE_SENSORY, note: "Honest 'anything at all?'. Same template as 031." },
  "BC-TE-033": { status: "suitable", scores: SET_TEMPLATE_SENSORY, note: "Keeps touch with the wearer; no moisturising claim." },
  "BC-TE-034": { status: "suitable", scores: SET_TEMPLATE_SENSORY, note: "Moves the question to the dry towel, where the household meets it." },
  "BC-TE-035": { status: "minor", scores: { R: 1, N: 1 }, note: "'You can judge the colour' tells the viewer what to do mid-sentence; the comfort question is fine." },
  "BC-TE-036": { status: "suitable", note: "Names a boundary of the paid job; needs a verified booking page and a destination." },
  "BC-TE-037": { status: "suitable", note: "Redacted booking line directs the camera to one surface rather than a spotless room." },
  "BC-TE-038": { status: "minor", scores: { N: 1, V: 1 }, note: "Two questions in four sentences, and 'The visit ends the wait' assumes the visit resolves the problem. Needs the customer's own dated count." },
  "BC-TE-039": { status: "suitable", note: "Separates an invitation from a playable lesson; needs consent for the recording." },
  "BC-TE-040": { status: "suitable", note: "Pairs a date with a photo and leaves duration and care open. Privacy review needed." },
  "BC-TE-041": { status: "suitable", scores: { R: 1 }, note: "Good stop at the evidence ceiling. Shares the three-beat shape of 042 to 050." },
  "BC-TE-042": { status: "suitable", scores: { R: 1 }, note: "Colour cannot prove a fastening; asking for the back view is the right next step." },
  "BC-TE-043": { status: "suitable", scores: { R: 1 }, note: "Redirects scarce-stock language to a measurable question." },
  "BC-TE-044": { status: "suitable", scores: { R: 1 }, note: "Names the missing hardware dependency. 'Ask support before you install it' needs a real route." },
  "BC-TE-045": { status: "suitable", scores: { R: 1 }, note: "State versus history is a real service question." },
  "BC-TE-046": { status: "suitable", scores: { R: 1 }, note: "An omitted side becomes the question." },
  "BC-TE-047": { status: "suitable", scores: { R: 1 }, note: "A finger span shows which dimension to ask for." },
  "BC-TE-048": { status: "suitable", scores: { R: 1 }, note: "A preparation question replaces an unsupported rule." },
  "BC-TE-049": { status: "suitable", scores: { R: 1 }, note: "One fixed object gives a reason to ask about remote inputs." },
  "BC-TE-050": { status: "suitable", scores: { R: 1 }, note: "Phone compatibility and background behaviour are different facts." },
  "BC-TE-051": { status: "minor", scores: { N: 1, R: 1 }, note: "Six short sentences recite the term; 'That's the payment schedule' is unclear and 'renew' appears three times. Same facts in plainer speech." },
  "BC-TE-052": { status: "minor", scores: { N: 1 }, note: "Price, scope, dates and zone in one breath, with 'first' used twice and two instructions. Split or shorten." },
  "BC-TE-053": { status: "suitable", note: "Hands count the samples; the unit of the price is unmistakable." },
  "BC-TE-054": { status: "suitable", note: "The practical question comes before the amount; the exclusion has a physical meaning." },
  "BC-TE-055": { status: "minor", scores: { N: 1, H: 1 }, note: "'Only free on Saturdays?' is ambiguous (free of charge, or available?). The terms that follow are clear." },
  "BC-TE-056": { status: "suitable", note: "Two contacts, listened to twice, with no loudness ranking." },
  "BC-TE-057": { status: "suitable", note: "A precise entrance for the sound; no question." },
  "BC-TE-058": { status: "suitable", note: "A named moving part makes a faint sound locatable." },
  "BC-TE-059": { status: "suitable", note: "Two similar taps matched to their sources." },
  "BC-TE-060": { status: "suitable", note: "Audible cue and its visible counterpart; the dot preserves a silent path." },
  "BC-TE-061": { status: "suitable", note: "Clearance before appearance; same price stated." },
  "BC-TE-062": { status: "minor", scores: { N: 1 }, note: "Two questions bracket the prices; trim to one." },
  "BC-TE-063": { status: "minor", scores: { N: 1, H: 1 }, note: "'Which would you leave open?' is unclear (which view?); the gap-before-lunch task is good." },
  "BC-TE-064": { status: "suitable", note: "Placement before colour." },
  "BC-TE-065": { status: "minor", scores: { N: 1, V: 1 }, note: "'Oh, brilliant' is a scripted reaction (the dialogue guide forbids a prescribed one) and the joke leans on an excuse. Make the reaction optional or genuinely the creator's. This example is also the one most often retrieved wrongly (see WRONG_SELECTIONS)." },
  "BC-TE-066": { status: "minor", scores: { R: 1, N: 1 }, note: "'How does that feel?' is ambiguous (the viewer's tee, or the creator's?); shares its closing question with 069." },
  "BC-TE-067": { status: "suitable", scores: { R: 1 }, note: "Holds the waist constant and moves the hem; concrete." },
  "BC-TE-068": { status: "minor", scores: { R: 1, N: 1 }, note: "'What does the wearer notice walking?' speaks of an unidentified third person." },
  "BC-TE-069": { status: "minor", scores: { R: 1, N: 1 }, note: "Two stacked questions, the second repeating 066's 'How does that feel?'." },
  "BC-TE-070": { status: "minor", scores: { R: 1, N: 1 }, note: "Three questions at the end; 'Would you keep this size?' invites a decision the evidence cannot make for the viewer." },
};
