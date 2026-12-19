/**
 * Human judgements about the 20 worked examples and the 38 products, written BEFORE the tiered retrieval was built or run.
 *   fits    - an example that teaches a creative challenge the product really has (strong)
 *   weak    - an example that teaches part of a challenge the product has, or a nearby one (acceptable, not ideal)
 *   lessons - the universal lessons (the five storytelling techniques the 20 examples share) that a person would say could apply
 * Anything not listed is "does not fit". p01..p30 and h01..h08 follow the product fixture. Judgements are mine, from the examples' own challenge text.
 */
export type PrincipleId = "reference_state" | "prediction_reveal" | "words_direct" | "extend_scene" | "evidence_stop";
export type Label = { fits: string[]; weak: string[]; lessons: PrincipleId[] };
const T = (...n: string[]) => n.map((x) => `BC-TE-${x}`);
const R = "reference_state", P = "prediction_reveal", W = "words_direct", E = "extend_scene", S = "evidence_stop";
export const LABELS: Record<string, Label> = {
  p01: { fits: T("003"), weak: T("008"), lessons: [R, W] }, p02: { fits: T("003", "009", "005"), weak: T("004", "007"), lessons: [P, R] },
  p03: { fits: T("010"), weak: T("007"), lessons: [E, W] }, p04: { fits: T("009"), weak: T("004"), lessons: [P, W] },
  p05: { fits: [], weak: T("014"), lessons: [S, W] }, p06: { fits: T("015"), weak: [], lessons: [R, E] },
  p07: { fits: T("001", "005"), weak: T("003"), lessons: [R, P] }, p08: { fits: T("010"), weak: T("002", "017"), lessons: [E, R] },
  p09: { fits: [], weak: T("009", "004"), lessons: [P] }, p10: { fits: T("019"), weak: T("001"), lessons: [W, E] },
  p11: { fits: T("006"), weak: T("020"), lessons: [W, S] }, p12: { fits: T("018"), weak: T("020"), lessons: [W, S] },
  p13: { fits: T("012"), weak: T("020", "006"), lessons: [E, W] }, p14: { fits: T("020"), weak: T("006", "018"), lessons: [W, S] },
  p15: { fits: [], weak: T("006"), lessons: [W, E] }, p16: { fits: T("018"), weak: T("014"), lessons: [S, W] },
  p17: { fits: T("014"), weak: [], lessons: [P, S] }, p18: { fits: [], weak: [], lessons: [S, E] },
  p19: { fits: [], weak: [], lessons: [S, W] }, p20: { fits: [], weak: [], lessons: [S, E] },
  p21: { fits: T("001"), weak: T("005"), lessons: [R, P] }, p22: { fits: T("002"), weak: T("017"), lessons: [W, R] },
  p23: { fits: T("016"), weak: T("004"), lessons: [S, P] }, p24: { fits: T("005"), weak: T("013", "016"), lessons: [S, R] },
  p25: { fits: [], weak: [], lessons: [W, S] }, p26: { fits: [], weak: T("014", "018"), lessons: [R, P] },
  p27: { fits: [], weak: [], lessons: [S] }, p28: { fits: [], weak: [], lessons: [S] },
  p29: { fits: T("005", "003"), weak: [], lessons: [R, E] }, p30: { fits: T("019"), weak: T("013"), lessons: [E, W] },
  h01: { fits: T("003", "010"), weak: T("007"), lessons: [R, E] }, h02: { fits: T("012"), weak: T("006"), lessons: [E, W] },
  h03: { fits: [], weak: [], lessons: [S, E] }, h04: { fits: [], weak: T("009"), lessons: [P] },
  h05: { fits: T("016"), weak: T("013", "005"), lessons: [S, R] }, h06: { fits: [], weak: [], lessons: [S, W] },
  h07: { fits: T("005"), weak: T("007"), lessons: [R, E] }, h08: { fits: [], weak: [], lessons: [S] },
};
