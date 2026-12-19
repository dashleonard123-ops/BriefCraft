/**
 * The vocabulary of creative direction. Four axes describe what makes two concepts genuinely different; the validator
 * checks them in code. Adding a value is a data change here plus a line in the prompt, and a test.
 */
/** "ease" is convenience and simplicity; "task" is frustration, problem solving and organisation. They were one family, which crowded the menu. */
export const MOTIVATION_FAMILIES = ["money_time", "ease", "task", "knowledge", "confidence", "feeling", "social"] as const;
export type MotivationFamily = (typeof MOTIVATION_FAMILIES)[number];

export const STORY_SHAPES = ["moment_first", "list_read", "checklist", "guess_then_reveal", "first_impression", "objection_then_evidence", "side_by_side", "explain_to_a_friend", "decision_helper", "visual_first", "unexpected_detail", "myth_test"] as const;
export const OPENING_FAMILIES = ["hands_in_action", "label_or_text", "object_on_surface", "screen_or_interface", "face_and_reaction", "place_of_use", "handwritten_prop", "side_by_side_pair"] as const;
export const PAYOFF_TYPES = ["fact_revealed", "left_to_footage", "decision_enabled", "skill_gained", "surprising_detail", "a_sum"] as const;
export type StoryShape = (typeof STORY_SHAPES)[number];
export type OpeningFamily = (typeof OPENING_FAMILIES)[number];
export type PayoffType = (typeof PAYOFF_TYPES)[number];

/** Short descriptions the model reads. Plain words; no product examples, so nothing is copied. */
export const SHAPE_BLURB: Record<StoryShape, string> = {
  moment_first: "start in the middle of an ordinary task and do one small thing in frame",
  list_read: "read a list from the source and stop on the one item worth a second look",
  checklist: "tick a short list of questions against the source, line by line",
  guess_then_reveal: "make a guess on screen first, then check it",
  first_impression: "a first look or first try where the creator's own reaction is the payoff",
  objection_then_evidence: "voice a doubt, then show the stated fact or limit that answers it",
  side_by_side: "two real options under the same conditions, one named difference",
  explain_to_a_friend: "teach one stated fact in plain words, as to a friend",
  decision_helper: "help the viewer choose between real options with one visible question",
  visual_first: "mostly pictures and text overlays; the product's detail carries it",
  unexpected_detail: "reveal one specific detail the viewer would not expect, from the facts",
  myth_test: "test a belief the customer stated, by method, never by a product-result claim",
};
export const OPENING_BLURB: Record<OpeningFamily, string> = {
  hands_in_action: "hands already doing something with the product",
  label_or_text: "a close-up of a label, a list or printed words",
  object_on_surface: "the product staged on a surface, nothing happening yet",
  screen_or_interface: "a screen, app or interface",
  face_and_reaction: "the creator's face and a reaction",
  place_of_use: "the place where it is used, with the task in progress",
  handwritten_prop: "a note, list or sign written for the video",
  side_by_side_pair: "two things next to each other",
};
export const PAYOFF_BLURB: Record<PayoffType, string> = {
  fact_revealed: "a stated fact is shown or read",
  left_to_footage: "the creator says in their own words what they see; nothing is scripted",
  decision_enabled: "the viewer ends able to make a specific choice",
  skill_gained: "the viewer learns one thing they can do",
  surprising_detail: "a specific, unusual detail from the facts",
  a_sum: "a calculation shown on screen, with its qualifications",
};
