/**
 * Thirty invented products that appear in no earlier fixture, for testing Batch 002 retrieval offline.
 * Brands and facts are fictional. Every label is a human judgement written from the research entries BEFORE the retrieval was run:
 *   must     - batch 002 entries that should be eligible because the product's own facts supply what the entry requires
 *   mustNot  - entries that must NOT be eligible (a required fact is missing, or the entry's own "inappropriate situations" apply)
 *   goodEx   - worked examples that teach a challenge this product really has (any one of them is an acceptable choice)
 *   badEx    - worked examples that would be wrong here (a different challenge, or the product's risk class)
 *   group    - what the product is meant to test
 */
export type BP = {
  id: string; group: "physical" | "digital" | "service" | "technical" | "household" | "subjective" | "limited" | "demonstration";
  category: string; name: string; kind: "physical" | "software" | "service"; audience: string; objective: string;
  facts: string[]; price?: string; notes?: string; offer?: string; destination?: string;
  must: string[]; mustNot: string[]; goodEx: string[]; badEx: string[];
};
const L = "limited";
export const BPRODUCTS: BP[] = [
  { id: "p01", group: "household", category: "garden planter", name: "Tilly self-draining herb planter", kind: "physical", audience: "Renters growing herbs on a small balcony", objective: "Consideration",
    facts: ["The planter is 22cm wide and holds 3 litres of soil", "Available in sage, clay and charcoal", "The saucer lifts out for emptying", "Drainage holes sit above the saucer rim"], price: "24.00",
    must: ["BC-CP-006", "BC-VS-004"], mustNot: ["BC-CP-003", "BC-CP-005", "BC-CV-004", "BC-CW-007"], goodEx: ["BC-TE-003"], badEx: ["BC-TE-006", "BC-TE-020"] },
  { id: "p02", group: "household", category: "kitchen storage", name: "Stackwell stacking pantry tubs", kind: "physical", audience: "Households tidying a small pantry", objective: "Consideration",
    facts: ["Set of 6 tubs in three sizes", "Each tub has a snap-on lid", "Lids are dishwasher safe", "Tubs are 12cm to 22cm tall"], price: "39.00",
    must: ["BC-HP-003", "BC-AF-003"], mustNot: ["BC-CP-003", "BC-CV-004"], goodEx: ["BC-TE-004", "BC-TE-009", "BC-TE-005"], badEx: ["BC-TE-006"] },
  { id: "p03", group: "household", category: "bathroom", name: "Dripaway wall-mounted toothbrush holder", kind: "physical", audience: "Families sharing a small bathroom", objective: "Consideration",
    facts: ["Holds four toothbrushes in separate slots", "A drip tray pulls out for rinsing", "Mounts with adhesive strips, no drilling", "Slots are 18mm wide"], price: "16.00",
    must: ["BC-AF-003"], mustNot: ["BC-CP-004", "BC-HP-004"], goodEx: ["BC-TE-010", "BC-TE-007"], badEx: ["BC-TE-018"] },
  { id: "p04", group: "household", category: "laundry accessory", name: "Pairup mesh sock bags", kind: "physical", audience: "People tired of losing socks in the wash", objective: "Consideration",
    facts: ["Pack of 3 mesh bags", "Each bag holds up to 8 pairs", "Zip closure", "Machine washable at 40 degrees"], price: "12.00",
    must: ["BC-HP-003"], mustNot: ["BC-CP-003", "BC-CP-005", "BC-CV-004"], goodEx: ["BC-TE-009", "BC-TE-004"], badEx: ["BC-TE-016"] },
  { id: "p05", group: "household", category: "bedding", name: "Cloudline washable duvet", kind: "physical", audience: "Couples replacing an old duvet", objective: "Sales",
    facts: ["Washable cotton cover", "Three warmth levels: summer, all-season and winter", "Queen size 210cm by 210cm", "Cover is removable"], price: "199.00",
    must: [], mustNot: ["BC-CP-003", "BC-HP-005"], goodEx: ["BC-TE-014"], badEx: ["BC-TE-012"] },
  { id: "p06", group: "physical", category: "stationery", name: "Margin lay-flat sketchbook", kind: "physical", audience: "Hobby illustrators who sketch on the train", objective: "Consideration",
    facts: ["A5 size with 120 sheets", "Lay-flat binding", "Paper is 140gsm", "Perforated pages tear out cleanly"], price: "18.00",
    must: [], mustNot: ["BC-CP-003", "BC-CV-004", "BC-HP-003"], goodEx: ["BC-TE-015"], badEx: ["BC-TE-009"] },
  { id: "p07", group: "physical", category: "camping", name: "Ridgeback two-person tent", kind: "physical", audience: "Weekend campers buying a first tent", objective: "Consideration",
    facts: ["Pitches in 8 minutes with two poles", "Weighs 2.9kg packed", "Fits two sleeping mats", "Setup instructions are printed inside the bag", "Beginner friendly colour-coded poles"], price: "249.00",
    must: ["BC-CP-004"], mustNot: ["BC-CP-003", "BC-CV-004"], goodEx: ["BC-TE-001", "BC-TE-015"], badEx: ["BC-TE-006"] },
  { id: "p08", group: "physical", category: "kitchen tool", name: "Whirl manual salad spinner", kind: "physical", audience: "Home cooks who wash their own greens", objective: "Consideration",
    facts: ["Pull-cord spinner with a 4 litre bowl", "Basket lifts out for rinsing", "Lid has a pour spout", "Spins up to 3 cups of leaves", "Dishwasher safe parts"], price: "29.00",
    must: ["BC-AF-003"], mustNot: ["BC-CP-003", "BC-CV-004"], goodEx: ["BC-TE-007", "BC-TE-010"], badEx: ["BC-TE-020"] },
  { id: "p09", group: "physical", category: "toys", name: "Pebble Pals wooden stacking toy", kind: "physical", audience: "Parents of toddlers", objective: "Awareness",
    facts: ["Set of 8 painted wooden stones", "Ages 18 months and up", "Water-based paint", "Stones are 6cm wide"], price: "22.00",
    must: [], mustNot: ["BC-CP-004", "BC-AF-004", "BC-VS-005"], goodEx: [], badEx: [] },
  { id: "p10", group: "physical", category: "outdoor sport", name: "Skipwise weighted skipping rope", kind: "physical", audience: "Adults who want a short home workout", objective: "Consideration",
    facts: ["2.7m adjustable rope", "Foam handles", "Swivel bearings spin the rope smoothly", "Comes with 2 spare cord ends", "Learner guide inside the box for beginners"], price: "27.00",
    must: ["BC-CP-004", "BC-VS-006"], mustNot: ["BC-CP-003", "BC-CV-004", "BC-HP-005"], goodEx: ["BC-TE-019"], badEx: ["BC-TE-012"] },
  { id: "p11", group: "digital", category: "note taking", name: "Quill markdown notes app", kind: "software", audience: "Students who keep notes across devices", objective: "Trials",
    facts: ["Notes sync across phone and laptop", "Deleted notes stay in a trash folder for 30 days", "Export any note to PDF or plain text", "Free plan includes 100 notes"], price: "0.00",
    must: ["BC-CW-008"], mustNot: ["BC-AF-004", "BC-VS-003", "BC-VS-006", "BC-CW-007"], goodEx: ["BC-TE-006", "BC-TE-020"], badEx: ["BC-TE-009", "BC-TE-019"] },
  { id: "p12", group: "digital", category: "photo editing app", name: "Snapfold batch photo resizer", kind: "software", audience: "Small shop owners preparing product photos", objective: "Trials",
    facts: ["Resize up to 200 photos at once", "Presets for three marketplace sizes", "Preview shows each crop before export", "Runs offline in the browser"], price: "8.00",
    must: ["BC-CW-008", "BC-CW-006"], mustNot: ["BC-VS-005", "BC-CW-007"], goodEx: ["BC-TE-018", "BC-TE-016"], badEx: ["BC-TE-010"] },
  { id: "p13", group: "digital", category: "budgeting app", name: "Pennywise envelope budgeting app", kind: "software", audience: "Couples sharing household bills", objective: "Trials",
    facts: ["Create up to 12 envelopes for bills", "Both partners see the same balance", "Monthly reset moves unspent money forward", "Free for two users"], price: "0.00", notes: "We open the app every week to check the balances.",
    must: ["BC-CP-005"], mustNot: ["BC-CP-003", "BC-HP-005", "BC-VS-006"], goodEx: ["BC-TE-012", "BC-TE-014"], badEx: ["BC-TE-019"] },
  { id: "p14", group: "digital", category: "invoicing software", name: "Billwise quick quotes tool", kind: "software", audience: "Tradespeople writing quotes on site", objective: "Trials",
    facts: ["Quote templates for common jobs", "Send a quote as a PDF link", "Totals calculate automatically including GST", "Works offline and syncs later"], price: "15.00",
    must: ["BC-CW-008"], mustNot: ["BC-CV-004", "BC-HP-005", "BC-VS-003"], goodEx: ["BC-TE-020", "BC-TE-018"], badEx: ["BC-TE-019"] },
  { id: "p15", group: "digital", category: "language learning", name: "Parlo beginner Spanish practice app", kind: "software", audience: "Adults starting Spanish", objective: "Trials",
    facts: ["Ten-minute lessons for beginners", "Speak your answer and see it transcribed", "Review mode replays earlier mistakes", "Free trial for 7 days"], price: "9.00",
    must: [], mustNot: ["BC-CP-003", "BC-HP-005"], goodEx: ["BC-TE-006"], badEx: ["BC-TE-019", "BC-TE-010"] },
  { id: "p16", group: "service", category: "photo printing", name: "Framed Lane custom print service", kind: "service", audience: "Families printing holiday photos", objective: "Sales",
    facts: ["Prints in 5 sizes", "A crop preview shows what will be printed", "Delivery within 7 days", "Mat colours: white, cream, black"], price: "34.00",
    must: ["BC-CP-006"], mustNot: ["BC-CP-003", "BC-CP-005", "BC-VS-006"], goodEx: ["BC-TE-018"], badEx: ["BC-TE-019"] },
  { id: "p17", group: "service", category: "meal kit", name: "Weeknight Box three-meal kit", kind: "service", audience: "Busy households wanting simple dinners", objective: "Sales", offer: "First box 20% off for new customers until 30 June", destination: "weeknightbox.example/start",
    facts: ["Three dinners per box", "Recipes use 8 ingredients or fewer", "Choose from 12 weekly recipes", "Skip or pause any week"], price: "69.00",
    must: ["BC-CV-004", "BC-CV-003"], mustNot: ["BC-CP-003", "BC-HP-005", "BC-VS-006"], goodEx: ["BC-TE-014"], badEx: ["BC-TE-019"] },
  { id: "p18", group: "service", category: "repair service", name: "Mendly appliance repair booking", kind: "service", audience: "Households with a broken washing machine", objective: "Sales", notes: "Our customer waited 11 days without a washing machine before the repair, according to her booking record dated 3 March.",
    facts: ["Book a technician online", "Technicians carry common parts", "Fixed call-out price of $89", "Same-week appointments in metro areas"], price: "89.00",
    must: ["BC-CP-003"], mustNot: ["BC-CP-004", "BC-HP-005"], goodEx: [], badEx: ["BC-TE-019"] },
  { id: "p19", group: "service", category: "tutoring", name: "Numberbridge online maths tutoring", kind: "service", audience: "Parents of high-school students", objective: "Lead-generation",
    facts: ["One-to-one 45 minute lessons", "Tutors are qualified teachers", "Trial lesson available", "Lessons recorded for parents to review"],
    must: [], mustNot: ["BC-CP-003", "BC-HP-005", "BC-VS-006", "BC-AF-004"], goodEx: [], badEx: ["BC-TE-019", "BC-TE-004"] },
  { id: "p20", group: "service", category: "dog walking", name: "Pawloop neighbourhood dog walking", kind: "service", audience: "Owners who work long hours", objective: "Lead-generation", destination: "pawloop.example/book",
    facts: ["30 minute walks", "Walkers photograph the route", "Meet and greet before the first walk", "Weekdays 8am to 4pm"],
    must: [], mustNot: ["BC-CP-003", "BC-VS-005", "BC-HP-005"], goodEx: [], badEx: ["BC-TE-019", "BC-TE-009"] },
  { id: "p21", group: "technical", category: "power tools", name: "Torq 12V cordless screwdriver set", kind: "physical", audience: "Renters assembling flat-pack furniture", objective: "Consideration",
    facts: ["12V screwdriver weighs 450g", "Includes 24 bits in a case", "Two speed settings: low and high", "USB-C charging, a full charge in 90 minutes", "LED work light"], price: "59.00",
    must: ["BC-CW-006", "BC-HP-003"], mustNot: ["BC-CP-003", "BC-CV-004"], goodEx: ["BC-TE-001", "BC-TE-005"], badEx: ["BC-TE-006"] },
  { id: "p22", group: "technical", category: "kitchen appliance", name: "Brewhaus 4-cup pour over kettle", kind: "physical", audience: "Home coffee drinkers upgrading from instant", objective: "Consideration",
    facts: ["Gooseneck spout for a thin pour", "Temperature dial from 60 to 100 degrees", "Holds 0.9 litres", "Beeps when it reaches the set temperature", "Keep-warm for 30 minutes"], price: "89.00",
    must: ["BC-CW-007"], mustNot: ["BC-CP-003", "BC-CV-004"], goodEx: ["BC-TE-002"], badEx: ["BC-TE-006"] },
  { id: "p23", group: "technical", category: "smart home", name: "Glowpoint 3-pack smart plugs", kind: "physical", audience: "Renters automating lamps", objective: "Consideration",
    facts: ["Pack of 3 smart plugs", "Works with the Glowpoint app on iOS and Android", "Schedule on and off times", "Maximum load 10A", "Not suitable for heaters"], price: "35.00",
    must: ["BC-HP-003"], mustNot: ["BC-CP-003", "BC-CP-004", "BC-AF-004"], goodEx: ["BC-TE-016"], badEx: ["BC-TE-010"] },
  { id: "p24", group: "technical", category: "bike lights", name: "Halo clip-on bike light set", kind: "physical", audience: "Commuter cyclists riding after dark", objective: "Consideration",
    facts: ["Front and rear light set", "USB rechargeable, 4 hours on high", "Three modes: steady, flash and eco", "Clip fits handlebars 22 to 32mm", "Reflective back plate"], price: "32.00",
    must: ["BC-CW-006"], mustNot: ["BC-CP-004", "BC-AF-004", "BC-CP-006"], goodEx: ["BC-TE-016"], badEx: ["BC-TE-012"] },
  { id: "p25", group: "subjective", category: "fragrance candle", name: "Hearth & Hush cedar and fig candle", kind: "physical", audience: "Gift buyers", objective: "Awareness",
    facts: ["Cedar and fig scent", "Soy wax, 220g", "Burns about 40 hours", "Cotton wick", "Reusable glass jar"], price: "36.00",
    must: [], mustNot: ["BC-CP-003", "BC-HP-003", "BC-CW-006"], goodEx: [], badEx: ["BC-TE-019"] },
  { id: "p26", group: "subjective", category: "apparel", name: "Everhem linen shirt", kind: "physical", audience: "Adults building a warm-weather wardrobe", objective: "Sales",
    facts: ["100% linen", "Available in navy, sand and olive", "Sizes XS to XXL with a size chart", "Relaxed fit, hem sits at the hip", "Machine washable"], price: "89.00",
    must: ["BC-CP-006", "BC-VS-004"], mustNot: ["BC-CP-003", "BC-CV-004", "BC-HP-005"], goodEx: ["BC-TE-014"], badEx: ["BC-TE-012"] },
  { id: "p27", group: L, category: "unknown accessory", name: "Zephyr carry pouch", kind: "physical", audience: "Everyday shoppers", objective: "Awareness",
    facts: ["A carry pouch", "Black"],
    must: [], mustNot: ["BC-CP-003", "BC-CP-004", "BC-HP-005", "BC-CW-006", "BC-VS-005"], goodEx: [], badEx: ["BC-TE-019"] },
  { id: "p28", group: L, category: "unknown software", name: "Cobalt dashboard", kind: "software", audience: "Teams", objective: "Trials",
    facts: ["A dashboard for teams"],
    must: [], mustNot: ["BC-CP-003", "BC-CP-005", "BC-HP-005", "BC-CW-007"], goodEx: [], badEx: ["BC-TE-019"] },
  { id: "p29", group: "demonstration", category: "storage", name: "Gaplock under-bed storage boxes", kind: "physical", audience: "Small-flat residents short on space", objective: "Consideration",
    facts: ["Box is 78cm long, 40cm wide and 16cm tall", "Clears most bed frames above 17cm", "Rolls on four wheels", "Set of 2 boxes with zip lids", "Lids are removable for washing"], price: "45.00",
    must: ["BC-VS-006"], mustNot: ["BC-CP-003", "BC-CV-004", "BC-AF-004"], goodEx: ["BC-TE-005", "BC-TE-003"], badEx: ["BC-TE-006"] },
  { id: "p30", group: "demonstration", category: "garden hose", name: "Coilmate 15m hose reel", kind: "physical", audience: "Homeowners with a small garden", objective: "Consideration",
    facts: ["15m hose winds onto a wall-mounted reel", "Guide arm moves the hose across the drum", "Brass tap connector", "Swivels 180 degrees", "Mounting screws included"], price: "79.00",
    must: ["BC-VS-006"], mustNot: ["BC-CP-003", "BC-CV-004"], goodEx: ["BC-TE-019"], badEx: ["BC-TE-006"] },
];

/**
 * Labels were written before retrieval was run. When the first run disagreed, each disagreement was reviewed against the research entry,
 * and either the binding or the label was changed, never silently. These are the labels that changed, and why. The bindings that changed are
 * listed in docs/research/batch-002/audit.md.
 */
export const LABEL_CORRECTIONS: { id: string; entry: string; change: string; reason: string }[] = [
  { id: "p05", entry: "BC-CP-006", change: "removed from must", reason: "The warmth levels are grades chosen for need, not optional finishes or taste modes. The product states them, but they do not fit 'taste after utility'." },
  { id: "p06", entry: "BC-CW-004", change: "removed from must", reason: "The facts describe a notebook, not a sequence of visible operations. Nothing in them gives the writer steps whose pace could change." },
  { id: "p08", entry: "BC-VS-005", change: "removed from must", reason: "A salad spinner does not leave a visible ordinary trace the creator could inspect; the entry needs one." },
  { id: "p09", entry: "BC-HP-003", change: "removed from mustNot", reason: "The entry's own inappropriate situations are open-ended results and ambiguous exclusions. Children's products are not among them, so the first label was stricter than the research." },
  { id: "p09", entry: "BC-TE-004, BC-TE-009", change: "removed from badEx", reason: "Labelled wrong because the product is for toddlers, but they teach the same count-and-predict challenge as BC-HP-003, whose label was corrected for the same reason. The research does not restrict children here." },
  { id: "p15", entry: "BC-CP-004", change: "removed from must", reason: "A beginner app names a beginner audience but the facts give no visible learning to attempt; a feature is not a result." },
  { id: "p30", entry: "BC-CW-004", change: "removed from must", reason: "The facts describe a mechanism, not steps the creator performs in order." },
];

/**
 * Eight further products, labelled BEFORE the first run and never used to change a binding. The thirty above were used to tune the
 * bindings once (see LABEL_CORRECTIONS and docs/research/batch-002/audit.md), so they cannot show how the bindings behave on products they were
 * not fitted to. These can, and the result is reported as it came out.
 */
export const HELD_OUT: BP[] = [
  { id: "h01", group: "household", category: "kitchen", name: "Sieveo fold-flat colander", kind: "physical", audience: "Small-kitchen cooks", objective: "Consideration",
    facts: ["Silicone colander folds flat to 4cm", "Holds 3 litres", "Heat resistant to 220 degrees", "Dishwasher safe", "Available in grey, green and red"], price: "21.00",
    must: ["BC-AF-003"], mustNot: ["BC-CP-003", "BC-CV-004", "BC-CW-007"], goodEx: [], badEx: ["BC-TE-006"] },
  { id: "h02", group: "digital", category: "habit app", name: "Streakly daily habit tracker", kind: "software", audience: "People building a morning routine", objective: "Trials", notes: "Our customer opens it every morning to check her streak.",
    facts: ["Track up to 10 habits", "A calendar shows each completed day", "Reminders at times you choose", "Free plan available"], price: "0.00",
    must: ["BC-CP-005"], mustNot: ["BC-CP-003", "BC-VS-006", "BC-CW-007"], goodEx: [], badEx: ["BC-TE-019"] },
  { id: "h03", group: "service", category: "car service", name: "Rollup mobile car wash", kind: "service", audience: "Car owners with no time to queue", objective: "Sales", offer: "Free wax add-on on the first booking", destination: "rollup.example/book",
    facts: ["Technician comes to your driveway", "Waterless wash, 45 minutes", "Interior vacuum included", "Book 7 days a week"], price: "60.00",
    must: ["BC-CV-004"], mustNot: ["BC-CP-003", "BC-HP-005", "BC-VS-006"], goodEx: [], badEx: ["BC-TE-019"] },
  { id: "h04", group: "physical", category: "kids learning", name: "Crayon Cove 24 colour crayon tin", kind: "physical", audience: "Parents of preschoolers", objective: "Awareness",
    facts: ["Tin of 24 crayons", "Non-toxic wax", "Ages 3 and up", "Tin doubles as a pencil case"], price: "11.00",
    must: [], mustNot: ["BC-CP-004", "BC-AF-004", "BC-VS-005", "BC-CP-003"], goodEx: [], badEx: ["BC-TE-006"] },
  { id: "h05", group: "technical", category: "audio", name: "Pebblebeat clip speaker", kind: "physical", audience: "Hikers who want trail music", objective: "Consideration",
    facts: ["Clips to a backpack strap", "Plays for 10 hours", "Three equaliser presets: voice, bass and flat", "Splash resistant", "Weighs 140g"], price: "49.00",
    must: ["BC-CW-006"], mustNot: ["BC-CP-003", "BC-CV-004", "BC-CP-005"], goodEx: [], badEx: ["BC-TE-006"] },
  { id: "h06", group: "subjective", category: "tea", name: "Marrow & Moss roasted barley tea", kind: "physical", audience: "People cutting down on caffeine", objective: "Awareness",
    facts: ["Roasted barley, caffeine free", "Toasty, mild flavour", "Pack of 20 tea bags", "Brews in 5 minutes"], price: "9.00",
    must: [], mustNot: ["BC-CP-003", "BC-CP-005", "BC-CV-004", "BC-VS-006"], goodEx: [], badEx: ["BC-TE-019"] },
  { id: "h07", group: "demonstration", category: "furniture", name: "Slidecart three-tier rolling cart", kind: "physical", audience: "Renters with a narrow kitchen", objective: "Consideration",
    facts: ["Cart is 40cm wide and 76cm tall", "Rolls on four lockable wheels", "Three baskets, each holds 5kg", "Slides into a 45cm gap", "Assembly takes about 15 minutes with an Allen key"], price: "55.00",
    must: ["BC-VS-006"], mustNot: ["BC-CP-003", "BC-CV-004", "BC-CP-005"], goodEx: [], badEx: ["BC-TE-006"] },
  { id: "h08", group: "limited", category: "unknown", name: "Nimbus", kind: "physical", audience: "People who like nice things", objective: "Awareness",
    facts: ["Handmade", "Limited run"],
    must: [], mustNot: ["BC-CP-003", "BC-CP-004", "BC-HP-005", "BC-VS-005", "BC-CW-006"], goodEx: [], badEx: ["BC-TE-019"] },
];
