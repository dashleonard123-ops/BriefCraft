import { selectLesson, selectCta } from "../src/engine/writing.js";

const [product = "Fishing tackle tray", objective = "engagement", category = "", facts = ""] = process.argv.slice(2);
const lesson = selectLesson(product, category, [facts]);
const cta = selectCta(objective);

console.log([
  "BRIEFCRAFT  /  OFFLINE LIBRARY PREVIEW",
  "Product  •  " + product,
  "Goal     •  " + objective,
  "",
  "1  STORY STRUCTURE  /  " + lesson.structure.name,
  lesson.structure.steps,
  "",
  "2  HOOK TECHNIQUE",
  lesson.hook.why,
  ...(lesson.spoken ? [
    "Reference A  •  " + lesson.hook.lead,
    "Reference B  •  " + lesson.hook.alternate,
    "",
    "3  EXAMPLE SCRIPT  /  " + lesson.product + "  /  " + lesson.seconds + "s",
    lesson.spoken,
    "",
    "In the shot list  •  " + lesson.picture,
  ] : ["", "3  NO MATCHING SCRIPT", "Use the supplied facts and the general structure. No example dialogue will be sent."]),
  "",
  "4  CLOSING TECHNIQUE  /  " + cta.id,
  cta.guide,
  "",
  "These are fictional references. No customer script has been generated.",
].join("\n"));
