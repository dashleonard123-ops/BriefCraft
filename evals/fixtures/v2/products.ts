/**
 * Ten fictional products for the v2 cross-category tests. Brands and pages are invented for testing.
 * Everything here is DATA: page facts, the replies a model might give, and my judgement of what the engine should offer.
 * The engine contains no product-specific logic; these fixtures exercise it from outside.
 *
 * What these fixtures can and cannot show:
 *  - They prove the engine's mechanical behaviour (facts kept, rules applied, timing, flags, readiness).
 *  - They CANNOT show whether a real model would write good scripts. The scripts below were written by me.
 */
export type Purpose = "hook" | "setup" | "proof" | "turn" | "observation" | "payoff" | "next_step";

export type Card = { tension: string; demo: string; opening: string; promise: string; payoff: string; cta: string; interesting: string; basis: string[]; left_open?: string; lesson?: string; not?: string[] };

export type Product = {
  id: string; name: string; brand: string; category: string; market: "US" | "AU" | "UK";
  challenges: string[];
  input: { product_name: string; product_info: string; offer?: string; competitors?: string; audience: string; objective: string };
  price?: { amount: string; currency: string };
  facts: string[];                       // each is both the fact and its verbatim excerpt on the page
  customerFacts?: string[];              // facts only the customer supplied (they appear in product_info/offer)
  viewer: string; motivation: string; objection: string;
  story: Purpose[];
  cards: Record<string, Card>;           // authored per angle; the harness uses the ones the engine offers
  hooks: { says: string; camera: string; on: string }[];   // three good hooks
  lines: Partial<Record<Purpose, string>>;                  // spoken lines by purpose (hook comes from the lead hook)
  cameras: Partial<Record<Purpose, string>>;
  marketingLine?: string;               // restates a marketing fact as the creator's own words (for the negative control)
  measures: boolean;                    // does the product information give a measured amount
  expect: { offer: string[]; notOffer: string[]; cards: string[]; notCards: string[]; derived: string[]; marketingFacts: boolean };
};

export const FILLER = "Home Shop All New Arrivals Best Sellers Gift Cards Sale Brands About Us Our Story Contact Blog Shipping Returns FAQ Rewards Stockists Wholesale Careers Privacy Terms Cookie Settings Newsletter Sign Up Follow Us Facebook Instagram TikTok YouTube Pinterest Account Login Cart Wishlist Compare Recently Viewed Customer Service Track Order Size Guide Store Locator Sustainability Press Affiliates Reviews Collections Seasonal Specials Bundles Accessories Gifts Under 50 Gifts Under 100 Clearance Last Chance Free Shipping Over 75 Join The Club Payment Options Secure Checkout Currency Language Region ";

export const pageFor = (p: Product) => {
  const all = [...p.facts, ...(p.customerFacts ?? [])];
  const ld = JSON.stringify({ "@context": "https://schema.org", "@type": "Product", name: p.name, brand: p.brand, description: p.facts[0],
    ...(p.price ? { offers: { "@type": "Offer", price: p.price.amount, priceCurrency: p.price.currency, availability: "https://schema.org/InStock" } } : {}) });
  const nav = Array.from({ length: 28 }, () => FILLER).join("\n");
  return { url: `https://shop.example.test/products/${p.id}`, title: p.name, text: `Meta description: ${p.facts[0]}.\n\nStructured data: ${ld}\n\n${p.name}\n${p.facts.map((f) => f + ".").join("\n")}\n\n${nav}`.slice(0, 15000) };
};

export const PRODUCTS: Product[] = [
  {
    id: "serum", name: "Lumera Niacinamide Serum 30ml", brand: "Lumera", category: "Skincare serum", market: "US",
    challenges: ["subjective benefits", "unsupported marketing claims", "visual demonstration"],
    input: { product_name: "Lumera Niacinamide Serum", product_info: "A fragrance free niacinamide serum in a 30ml glass bottle with a dropper.", audience: "Adults with sensitive skin building a simple routine", objective: "Consideration" },
    price: { amount: "38.00", currency: "USD" },
    facts: ["Contains 5% niacinamide and 1% zinc", "30ml glass bottle with a dropper", "Use 2 to 3 drops morning and night", "Fragrance free", "Suitable for sensitive skin", "Clinically proven to reduce wrinkles by 90% in 4 weeks", "Dermatologist recommended"],
    viewer: "Someone with sensitive skin who reads labels before buying", motivation: "Wants a short routine without irritants", objection: "Serum claims are hard to trust",
    story: ["hook", "setup", "proof", "payoff", "next_step"],
    cards: {
      scenario: { tension: "What does the label say for sensitive skin?", demo: "Hold the bottle label to the camera and point to each line as it is read", opening: "A finger under the sensitive skin line on the label", promise: "A label read for sensitive skin", payoff: "What the label says, and what it does not say", cta: "Compare the label with the serum already on the shelf", interesting: "The label lists the percentages of two actives and states fragrance free", basis: ["c1", "c4", "c5"], not: ["that it works on every skin", "wrinkle results"] },
      educational_discovery: { tension: "What is actually in this serum?", demo: "Read the ingredient line aloud and show the dropper", opening: "The dropper held beside the label", promise: "A plain read of the label", payoff: "The two actives and the directions, as listed", cta: "Read your own bottle's list next to this one", interesting: "Percentages are printed on the label", basis: ["c1", "c3"], not: ["skin results"] },
      curiosity_reveal: { tension: "How much is a drop?", demo: "Count two drops into the palm and show them", opening: "The dropper over an open palm", promise: "What the directions look like", payoff: "The amount the label gives", cta: "Check the directions on your own bottle", interesting: "The directions are in drops, not millilitres", basis: ["c3", "c2"], not: ["results"] },
    },
    hooks: [{ says: "What's actually in this serum?", camera: "Holds the bottle label to the camera", on: "Read the label" }, { says: "Does this serum suit sensitive skin?", camera: "Points to the sensitive skin line on the label", on: "Label check" }, { says: "How many drops does Lumera ask for?", camera: "Holds the dropper over an open palm", on: "Directions" }],
    lines: { setup: "The label lists five percent niacinamide and one percent zinc, so let's read it properly together.", proof: "Next to the dropper it says two to three drops, morning and night, so that's what I'll count out.", payoff: "It also says fragrance free and suitable for sensitive skin. That's the label talking, not me.", next_step: "Read your own bottle's list next to this one and compare." },
    cameras: { setup: "Holds the label to the camera and points to the percentages", proof: "Counts two drops into an open palm", payoff: "Points to the fragrance free line", next_step: "To camera with the bottle" },
    marketingLine: "It's clinically proven to reduce wrinkles by 90 percent.", measures: true,
    expect: { offer: ["educational_discovery"], notOffer: ["cost_breakdown", "claim_check", "comparison", "visual_transformation", "unexpected_use"], cards: [], notCards: ["claim-check", "prediction"], derived: [], marketingFacts: true },
  },
  {
    id: "lure", name: "Ripple Minnow 70mm Sinking Lure", brand: "Ripple", category: "Fishing lure", market: "AU",
    challenges: ["visual demonstration", "subjective benefits", "unsupported marketing claims"],
    input: { product_name: "Ripple Minnow Lure", product_info: "A 70mm sinking minnow lure for casting from shore or boat.", audience: "Anglers choosing a lure for local waters", objective: "Consideration" },
    price: { amount: "12.50", currency: "AUD" },
    facts: ["70mm long and 7g", "Sinking lure with three treble hooks", "Available in six colours", "Holographic scale finish", "Weighted for long casts", "Swimming action fish can't resist"],
    viewer: "An angler picking a lure for the next trip", motivation: "Wants to see how it moves before buying", objection: "A lure only counts if it swims properly",
    story: ["hook", "setup", "proof", "turn", "observation", "next_step"],
    cards: {
      prediction_demo: { tension: "How does a 7g sinking minnow move through the water?", demo: "Cast the lure, let it sink, then retrieve it slowly with the camera on the line", opening: "The lure held beside the rod tip", promise: "A slow retrieve on camera", payoff: "How the lure sinks and swims, shown unedited", cta: "Try a slow retrieve with your own lure", interesting: "The weight is printed on the listing, so the sink rate can be compared", basis: ["c1", "c5"], left_open: "How it swims", lesson: "prediction", not: ["that it catches fish"] },
      product_exploration: { tension: "What do the six colours look like in the hand?", demo: "Hold two colours up to the light and turn them", opening: "Two lures turned in the light", promise: "A look at the finish", payoff: "The finish as it appears in daylight", cta: "Check the colour list on the page", interesting: "The finish is holographic scale", basis: ["c3", "c4"], not: ["catch results"] },
      curiosity_reveal: { tension: "How far will 7g cast?", demo: "Cast along a marked line on the shore and pace it out", opening: "The rod loaded for a cast", promise: "A measured cast", payoff: "The distance, as measured", cta: "Measure your own cast", interesting: "Seven grams and a weighted body", basis: ["c1", "c5"], left_open: "The distance", not: ["that it casts further than others"] },
    },
    hooks: [{ says: "How does this minnow lure move?", camera: "Holds the lure beside the rod tip", on: "Watch the retrieve" }, { says: "What does a 7g sinking lure do?", camera: "Drops the lure into clear water", on: "7g sinking" }, { says: "Which Ripple colour would you pick?", camera: "Holds two colours up to the light", on: "Six colours" }],
    lines: { setup: "It's a seventy millimetre sinking minnow, and it weighs seven grams.", proof: "The page says weighted for long casts, so first I'll cast it and watch how it sinks and swims.", turn: "I'm reeling it in slowly and keeping the camera on the lure.", next_step: "Check the six colours on the page, then try a slow retrieve." },
    cameras: { setup: "Holds the lure up to camera", proof: "Casts and films the lure sinking", turn: "Slow retrieve with the camera on the line", observation: "Lure held up after the retrieve", next_step: "To camera with the lure" },
    marketingLine: "Fish can't resist the swimming action on this lure.", measures: true,
    expect: { offer: ["prediction_demo"], notOffer: ["cost_breakdown", "claim_check", "visual_transformation", "comparison"], cards: [], notCards: [], derived: [], marketingFacts: true },
  },
  {
    id: "software", name: "TaskLoop Project Planner", brand: "TaskLoop", category: "Software subscription", market: "US",
    challenges: ["digital product", "unsupported marketing claims", "complex specifications"],
    input: { product_name: "TaskLoop", product_info: "A project planner for small teams with a free plan and a Pro plan.", offer: "14-day free trial of Pro", audience: "Freelancers and small teams who track work in spreadsheets", objective: "Consideration" },
    facts: ["TaskLoop Free includes up to 3 projects", "TaskLoop Pro costs $12 per month", "Pro includes unlimited projects and calendar sync", "Works in the browser and on iOS", "Import tasks from a CSV file", "Teams save 5 hours a week"],
    customerFacts: ["14-day free trial of Pro"],
    viewer: "A freelancer outgrowing a spreadsheet", motivation: "Wants to see the real screens before paying", objection: "Planners all look alike until you use one",
    story: ["hook", "setup", "proof", "payoff", "next_step"],
    cards: {
      honest_test: { tension: "Does the Free plan really handle three projects?", demo: "Create three projects on screen, then import a CSV and select the tasks", opening: "The empty dashboard on a laptop", promise: "Three projects, on screen", payoff: "What the Free plan shows with three projects", cta: "Try the Pro trial on your own project list", interesting: "The Free plan has a stated limit that can be tested", basis: ["c1", "c2"], not: ["time saved", "team results"] },
      educational_discovery: { tension: "What does Pro add over Free?", demo: "Open the calendar view and click through the project list", opening: "The calendar view opening", promise: "What Pro adds, on screen", payoff: "The two listed extras, shown", cta: "Start the 14-day trial and compare", interesting: "Pro lists unlimited projects and calendar sync", basis: ["c2", "c3"], not: ["productivity gains"] },
      objection: { tension: "Is a CSV import really that simple?", demo: "Select a CSV file and import it into a new project", opening: "A spreadsheet next to the app", promise: "A CSV import, start to finish", payoff: "Where the tasks land", cta: "Import your own CSV in the trial", interesting: "Importing is a listed feature", basis: ["c5"], not: ["speed claims"] },
    },
    hooks: [{ says: "Can TaskLoop Free handle three projects?", camera: "Creates a new project on screen", on: "Free plan limit" }, { says: "What does TaskLoop Pro add?", camera: "Opens the calendar view on screen", on: "Pro vs Free" }, { says: "What does TaskLoop cost per month?", camera: "Scrolls to the plans on screen", on: "Plans" }],
    lines: { setup: "The page lists a free plan with up to three projects, and Pro at twelve dollars a month.", proof: "I'm creating three projects on screen, then importing a CSV file to see where the tasks land.", payoff: "Pro says unlimited projects and calendar sync, so I'm opening the calendar view next.", next_step: "Pro has a fourteen day free trial, so try it yourself." },
    cameras: { setup: "Screen recording of the plans page", proof: "Screen recording: creates three projects and imports a CSV", payoff: "Screen recording: opens the calendar view", next_step: "To camera with the laptop behind" },
    marketingLine: "Teams save five hours a week with TaskLoop.", measures: false,
    expect: { offer: ["honest_test"], notOffer: ["visual_transformation", "everyday_inconvenience", "unexpected_use", "claim_check", "cost_breakdown"], cards: [], notCards: ["obstacle", "same-detail"], derived: [], marketingFacts: true },
  },
  {
    id: "drill", name: "Forge 18V Cordless Drill Driver", brand: "Forge", category: "Cordless power drill", market: "AU",
    challenges: ["complex specifications", "measurable benefits", "visual demonstration", "unsupported marketing claims"],
    input: { product_name: "Forge 18V Drill Driver", product_info: "An 18V cordless drill driver with a 2.0Ah battery and a keyless chuck.", audience: "Home DIYers choosing a first cordless drill", objective: "Consideration" },
    price: { amount: "129.00", currency: "AUD" },
    facts: ["18V cordless drill driver", "Two speed gearbox: 0-450 and 0-1800 rpm", "13mm keyless chuck", "Up to 55Nm of torque", "2.0Ah lithium-ion battery", "Weighs 1.4kg without the battery", "21 clutch settings plus a drill mode", "Built-in LED work light", "Powerful enough for any job"],
    viewer: "A DIYer who has only used corded drills", motivation: "Wants to understand what the settings do before buying", objection: "Specs on a box don't show what the clutch does",
    story: ["hook", "setup", "proof", "turn", "observation", "next_step"],
    cards: {
      prediction_demo: { tension: "What does the clutch setting change on the same screw?", demo: "Drive one screw with the clutch low, then drive a second screw into the same board with it turned up", opening: "The clutch ring turned by hand", promise: "Two screws, two settings", payoff: "How the two screws end up", cta: "Check the full spec list before choosing", interesting: "There are 21 clutch settings plus a drill mode", basis: ["c7", "c4"], left_open: "How each screw sits", lesson: "prediction", not: ["that it suits every job"] },
      educational_discovery: { tension: "What do these specs actually mean in use?", demo: "Hold the drill and point to each setting on the body while reading the listing", opening: "The drill held up to the camera", promise: "The specs, one at a time", payoff: "Each spec next to the control it describes", cta: "Compare these specs with the drill you have", interesting: "Two speed ranges and a 55Nm top torque", basis: ["c2", "c4", "c5"], not: ["power claims"] },
      honest_test: { tension: "How does the 2.0Ah battery do on a short job?", demo: "Drive screws into a board until the first job is done and film the battery light", opening: "The battery clicked into the drill", promise: "A short real job", payoff: "How the job goes", cta: "Check the battery details on the page", interesting: "The battery size is listed", basis: ["c5"], left_open: "How far the battery gets", not: ["battery life claims"] },
    },
    hooks: [{ says: "What does the Forge clutch ring do?", camera: "Turns the clutch ring by hand", on: "21 settings" }, { says: "What does 55Nm of torque mean?", camera: "Holds the drill beside a screw and board", on: "55Nm" }, { says: "Which Forge speed would you pick?", camera: "Slides the speed switch on the drill", on: "Two speeds" }],
    lines: { setup: "The page says eighteen volts and up to fifty five newton metres of torque.", proof: "So I'm setting the clutch low, then driving one screw, then turning it up for the next.", turn: "Same screw, same board, different clutch setting. Let's see.", next_step: "Check the full spec list on the page before you choose." },
    cameras: { setup: "Holds the drill to camera", proof: "Drives one screw, turns the clutch ring, drives a second", turn: "Close on the two screw heads", observation: "Holds the board up to camera", next_step: "To camera with the drill" },
    marketingLine: "It's powerful enough for any job.", measures: true,
    expect: { offer: ["prediction_demo", "educational_discovery"], notOffer: ["visual_transformation", "claim_check", "cost_breakdown"], cards: [], notCards: [], derived: [], marketingFacts: true },
  },
  {
    id: "oversized", name: "Slouch Oversized Hoodie", brand: "Slouch", category: "Oversized clothing", market: "UK",
    challenges: ["subjective benefits", "visual demonstration", "limited measurable information"],
    input: { product_name: "Slouch Oversized Hoodie", product_info: "An oversized organic cotton hoodie with drop shoulders and a kangaroo pocket.", audience: "Shoppers who find sizing hard to judge online", objective: "Consideration" },
    price: { amount: "45.00", currency: "GBP" },
    facts: ["Oversized fit with drop shoulders", "100% organic cotton, 320gsm", "Sizes XS to XXL", "Kangaroo pocket", "Three colours: oat, black and moss", "Model is 175cm and wears size M", "Machine washable at 30 degrees", "Ultra soft and cosy"],
    viewer: "Someone who is unsure how an oversized cut will sit", motivation: "Wants to see the shape on a body before ordering", objection: "Oversized can mean shapeless",
    story: ["hook", "setup", "proof", "payoff", "next_step"],
    cards: {
      product_exploration: { tension: "What does the oversized shape look like from the side?", demo: "Turn slowly in the hoodie and point to the drop shoulders and pocket", opening: "A slow turn from the front", promise: "The shape, from three angles", payoff: "The cut as listed, shown on camera", cta: "Compare the sizes with your own measurements", interesting: "Drop shoulders and a kangaroo pocket", basis: ["c1", "c4"], not: ["that it flatters everyone"] },
      scenario: { tension: "Which size would suit a 175cm model?", demo: "Try on the medium and hold the sleeve out to the camera", opening: "The hoodie held up with its size tag", promise: "A size check against the listed model", payoff: "How the medium sits", cta: "Compare the sizes with your own measurements", interesting: "The page lists the model's height and size", basis: ["c6", "c3"], left_open: "How it fits", not: ["that it fits everyone"] },
      educational_discovery: { tension: "What does 320gsm cotton actually mean?", demo: "Hold the fabric to the light and stretch it between two hands", opening: "The fabric stretched between hands", promise: "A look at the fabric", payoff: "The fabric as listed", cta: "Check the care label against your routine", interesting: "The weight of the cotton is stated", basis: ["c2", "c7"], not: ["softness claims"] },
    },
    hooks: [{ says: "How oversized is the Slouch hoodie?", camera: "Turns slowly in the hoodie", on: "Oversized fit" }, { says: "Does size M suit 175cm?", camera: "Holds the sleeve out to the camera", on: "Size check" }, { says: "What is 320gsm cotton like?", camera: "Stretches the fabric between two hands", on: "320gsm" }],
    lines: { setup: "The page says a 175 centimetre model wears a medium, so I'm trying the medium first.", proof: "I'm turning slowly so you can see the drop shoulders and the kangaroo pocket from the side.", payoff: "The page lists one hundred percent organic cotton at three hundred and twenty gsm.", next_step: "Compare the sizes on the page with your own measurements." },
    cameras: { setup: "Holds the hoodie up with the tag visible, then puts it on", proof: "Turns slowly to show the side", payoff: "Holds the fabric to the light", next_step: "To camera in the hoodie" },
    measures: false,
    expect: { offer: ["product_exploration"], notOffer: ["cost_breakdown", "claim_check", "visual_transformation"], cards: [], notCards: ["claim-check"], derived: [], marketingFacts: false },
  },
  {
    id: "feeder", name: "SlowSnack Slow Feeder Bowl", brand: "SlowSnack", category: "Pet slow-feeder bowl", market: "US",
    challenges: ["visual demonstration", "unsupported marketing claims", "measurable benefits"],
    input: { product_name: "SlowSnack Slow Feeder Bowl", product_info: "A slow feeder bowl for dogs, with a raised ridge maze and a non-slip base.", audience: "Dog owners whose dogs eat very quickly", objective: "Consideration" },
    price: { amount: "16.99", currency: "USD" },
    facts: ["Raised ridges form a maze that slows eating", "Holds up to 400ml of dry food", "Non-slip silicone base", "Made from BPA-free plastic", "Dishwasher safe on the top rack", "Suits small to medium dogs", "Vets recommend slow feeders to prevent bloating", "Slows eating by up to 10 times"],
    viewer: "A dog owner whose dog finishes a bowl in seconds", motivation: "Wants to see the maze working before buying", objection: "A maze bowl may just frustrate the dog",
    story: ["hook", "setup", "proof", "turn", "observation", "next_step"],
    cards: {
      prediction_demo: { tension: "How does a dog get on with the ridge maze?", demo: "Fill the bowl to the 400ml mark with dry food, set it down and film the first minute", opening: "Dry food poured into the maze", promise: "A first minute at the bowl", payoff: "What the dog does with the maze, unedited", cta: "Check the size notes for your own dog", interesting: "The bowl's capacity is stated", basis: ["c1", "c2"], left_open: "How the dog gets on", lesson: "prediction", not: ["that it prevents bloating", "that every dog slows down"] },
      honest_test: { tension: "Does the base stay put while a dog eats?", demo: "Set the bowl on a tiled floor and film it during the first minute of eating", opening: "The bowl set on the floor", promise: "A real feeding", payoff: "Whether the bowl moves", cta: "Check the size notes for your own dog", interesting: "The base is listed as non-slip silicone", basis: ["c3"], left_open: "Whether it moves", not: ["that it never slides"] },
      objection: { tension: "Is 400ml enough for a bowl of dry food?", demo: "Pour 400ml of dry food into a measuring jug, then tip it into the bowl", opening: "A measuring jug at the 400ml line", promise: "The capacity, filled", payoff: "How full 400ml looks in the bowl", cta: "Check the size notes for your own dog", interesting: "The capacity is stated", basis: ["c2", "c6"], not: ["that it suits every dog"] },
    },
    hooks: [{ says: "How does the SlowSnack maze work?", camera: "Pours dry food into the ridges", on: "Maze bowl" }, { says: "How much does a SlowSnack bowl hold?", camera: "Pours 400ml into the bowl", on: "400ml" }, { says: "Does the SlowSnack base stay put?", camera: "Sets the bowl down on a tiled floor", on: "Non-slip base" }],
    lines: { setup: "These raised ridges make a maze, and the page says that slows eating down.", proof: "It holds up to four hundred millilitres of dry food, so I'm filling it to the top.", turn: "Now let's see how a dog gets on with it.", next_step: "Check the size notes on the page for your own dog." },
    cameras: { setup: "Runs a finger along the ridges", proof: "Pours dry food into the bowl to the top", turn: "Sets the bowl down on the floor", observation: "Film the dog at the bowl, no cuts", next_step: "To camera with the bowl" },
    marketingLine: "Vets recommend slow feeders to prevent bloating.", measures: true,
    expect: { offer: ["prediction_demo"], notOffer: ["cost_breakdown", "claim_check", "visual_transformation", "comparison"], cards: [], notCards: ["claim-check"], derived: [], marketingFacts: true },
  },
  {
    id: "coffee", name: "NightOwl Cold Brew Concentrate 500ml", brand: "NightOwl", category: "Coffee concentrate", market: "US",
    challenges: ["measurable benefits", "complex specifications", "products with derived arithmetic"],
    input: { product_name: "NightOwl Cold Brew Concentrate", product_info: "A 500ml bottle of cold brew coffee concentrate, mixed with water or milk.", audience: "Home coffee drinkers who want café-style cold brew without equipment", objective: "Consideration" },
    price: { amount: "14.00", currency: "USD" },
    facts: ["500ml bottle of cold brew concentrate", "Mix 1 part concentrate with 4 parts water or milk", "Use 25ml per serving", "Makes about 20 servings", "Brewed for 18 hours", "Single-origin Colombian beans", "No added sugar"],
    viewer: "A home coffee drinker pricing up cold brew", motivation: "Wants to know what a bottle actually makes", objection: "Concentrate sounds like it runs out fast",
    story: ["hook", "setup", "proof", "turn", "observation", "next_step"],
    cards: {
      claim_check: { tension: "Do the listing's twenty servings add up?", demo: "Measure 25ml into a jug, then show the sum on a phone calculator beside the 500ml bottle", opening: "A clear jug filled to the 25ml line beside the bottle", promise: "The maths checked on camera", payoff: "The listed numbers agree with each other", cta: "Do the sum on the bottle you buy", interesting: "Two listed numbers can be checked against each other", basis: ["c3", "c4", "$uses"], left_open: "How the coffee tastes", lesson: "claim-check", not: ["taste claims", "price comparison"] },
      cost_breakdown: { tension: "What does one serving cost at the listed price?", demo: "Show the price on the page, then measure 25ml into a glass", opening: "The listed price on screen next to a glass", promise: "A cost per serving", payoff: "The calculated price per serving with its conditions", cta: "Check the listed price and do the sum yourself", interesting: "The price and servings are both listed", basis: ["$price", "c4", "$cost"], not: ["that it is cheap"] },
      prediction_demo: { tension: "Does one part to four taste strong enough?", demo: "Pour 25ml into a glass and add 100ml of water, then taste on camera", opening: "A glass with 25ml of concentrate", promise: "A mix at the listed ratio", payoff: "What the mix looks like and what the creator tastes", cta: "Try the listed ratio at home", interesting: "The mixing ratio is listed", basis: ["c2", "c3"], left_open: "The taste", lesson: "prediction", not: ["taste claims"] },
    },
    hooks: [{ says: "Do NightOwl's twenty servings add up?", camera: "Pours to the 25ml line of a clear jug beside the bottle", on: "500ml ÷ 25ml = ?" }, { says: "Can 25ml of NightOwl make a coffee?", camera: "Pours 25ml into a glass", on: "One serving" }, { says: "What is the NightOwl mixing ratio?", camera: "Holds the bottle label to the camera", on: "1 part to 4" }],
    lines: { setup: "The listing says twenty five millilitres per serving, and that's this line on the jug.", proof: "The bottle's five hundred millilitres. Divide that by twenty five and you get twenty. Same as the listing.", turn: "But maths isn't coffee. So I'm mixing one serving to taste.", next_step: "Do that sum on your own bottle, then check the listing." },
    cameras: { setup: "Pours to the 25ml line of a jug", proof: "Phone calculator held to camera next to the bottle", turn: "Adds water to the concentrate in a glass", observation: "Sips and speaks, no cuts", next_step: "To camera with the bottle and jug" },
    marketingLine: "It's brewed for eighteen hours so it's the best cold brew around.", measures: true,
    expect: { offer: ["claim_check", "cost_breakdown", "prediction_demo"], notOffer: ["comparison", "visual_transformation", "unexpected_use"], cards: ["claim-check", "limit"], notCards: [], derived: ["uses_from_size_and_dose", "cost_per_use"], marketingFacts: false },
  },
  {
    id: "headphones", name: "Aria Wireless Noise Cancelling Headphones", brand: "Aria", category: "Wireless headphones", market: "US",
    challenges: ["complex specifications", "unsupported marketing claims", "visual demonstration limits"],
    input: { product_name: "Aria Wireless Headphones", product_info: "Over-ear wireless headphones with active noise cancelling and a folding design.", audience: "Commuters comparing wireless headphones", objective: "Consideration" },
    price: { amount: "149.00", currency: "USD" },
    facts: ["40mm dynamic drivers", "Bluetooth 5.3", "Up to 30 hours of battery with noise cancelling off", "Active noise cancelling", "Weighs 250g", "Fast charge: 10 minutes gives 5 hours of playback", "Folds flat into a hard case", "Best sound in its class"],
    viewer: "A commuter with a bag that is already full", motivation: "Wants to know how small they pack down", objection: "Specs sound the same on every box",
    story: ["hook", "setup", "proof", "payoff", "next_step"],
    cards: {
      educational_discovery: { tension: "What do these specs mean for a commuter?", demo: "Fold the headphones flat and slide them into the hard case, then hold up the case", opening: "The headphones in the open position", promise: "The fold, on camera", payoff: "The size of the case in the hand", cta: "Compare these numbers with your current headphones", interesting: "They fold flat into a hard case", basis: ["c7", "c5"], not: ["sound quality", "noise cancelling performance"] },
      prediction_demo: { tension: "How small is the case?", demo: "Fold the headphones, close the case and place it in a bag pocket", opening: "The case beside a phone for scale", promise: "A fold and pack", payoff: "How it sits in the bag", cta: "Check the case size on the page", interesting: "The fold is part of the listing", basis: ["c7"], left_open: "How it packs", lesson: "prediction", not: ["that it fits every bag"] },
      objection: { tension: "Does the fast charge number hold up as written?", demo: "Plug in the USB-C cable and show the charge screen before and after the listed time", opening: "The USB-C cable plugged in", promise: "The listed charge, as written", payoff: "What the screen shows after ten minutes", cta: "Check the fast charge line on the page", interesting: "Ten minutes is a stated charge time", basis: ["c6"], left_open: "The charge level", not: ["battery life claims"] },
    },
    hooks: [{ says: "How small do Aria headphones fold?", camera: "Folds the headphones flat", on: "Folds flat" }, { says: "What do ten minutes of Aria charging give?", camera: "Plugs in the USB-C cable", on: "10 min charge" }, { says: "What do 40mm drivers mean?", camera: "Holds the headphones to the camera", on: "40mm" }],
    lines: { setup: "The page says forty millimetre drivers, Bluetooth five point three, and two hundred fifty grams.", proof: "Here's the fold. I'm turning the cups flat and sliding them into the hard case.", payoff: "The listing says ten minutes of fast charging gives five hours of playback.", next_step: "Compare those numbers with your current headphones, then check the listing." },
    cameras: { setup: "Holds the headphones to camera", proof: "Folds the headphones and slides them into the case", payoff: "Holds the USB-C cable up", next_step: "To camera with the case" },
    marketingLine: "These have the best sound in their class.", measures: true,
    expect: { offer: ["educational_discovery"], notOffer: ["comparison", "visual_transformation", "claim_check"], cards: [], notCards: ["claim-check"], derived: [], marketingFacts: true },
  },
  {
    id: "suitcase", name: "Voyager 55 Carry-on Suitcase", brand: "Voyager", category: "Travel suitcase", market: "UK",
    challenges: ["measurable benefits", "visual demonstration", "unsupported marketing claims"],
    input: { product_name: "Voyager 55 Carry-on", product_info: "A hard-shell carry-on suitcase with four spinner wheels and a TSA lock.", audience: "Weekend travellers who only take hand luggage", objective: "Consideration" },
    price: { amount: "129.00", currency: "GBP" },
    facts: ["55 x 40 x 20 cm", "38L capacity", "Weighs 3.2kg", "Polycarbonate shell", "Four spinner wheels and a TSA lock", "Expands by 4cm", "5 year warranty", "Fits most airline carry-on limits"],
    viewer: "A hand-luggage-only traveller", motivation: "Wants to know what actually fits", objection: "Carry-on sizes differ by airline",
    story: ["hook", "setup", "proof", "turn", "observation", "next_step"],
    cards: {
      objection: { tension: "Do the listed dimensions match the case?", demo: "Lay a tape measure along each side of the case and read the numbers aloud", opening: "A tape measure along the case", promise: "The size, measured", payoff: "The measured sides against the listed ones", cta: "Check your airline's limits against these sizes", interesting: "The dimensions are listed in full", basis: ["c1"], not: ["that it fits any airline"] },
      prediction_demo: { tension: "How much does 38L hold?", demo: "Pack a weekend's clothes into the case and zip it shut", opening: "The open case beside a pile of clothes", promise: "A weekend packed", payoff: "How the packing ends up", cta: "Check your airline's limits against these sizes", interesting: "The capacity is listed in litres", basis: ["c2"], left_open: "How much fits", lesson: "prediction", not: ["that it fits any trip"] },
      educational_discovery: { tension: "What is in the spec list?", demo: "Hold the case up and point to the wheels, the lock and the shell", opening: "The case turned to show the wheels", promise: "The spec list, one item at a time", payoff: "Each listed feature next to the part it describes", cta: "Compare with the case you have now", interesting: "It lists four spinner wheels and a TSA lock", basis: ["c4", "c5"], not: ["durability claims"] },
    },
    hooks: [{ says: "How big is the Voyager 55 case?", camera: "Lays a tape measure along the case", on: "55 x 40 x 20" }, { says: "How much does 38L actually hold?", camera: "Opens the case beside a pile of clothes", on: "38L" }, { says: "What is in the Voyager spec list?", camera: "Turns the case to show the wheels", on: "Spec list" }],
    lines: { setup: "The page lists fifty five by forty by twenty centimetres and thirty eight litres.", proof: "I'm laying a tape measure along each side, then packing the case with what a weekend needs.", turn: "Now I'll zip it shut and see how much actually fits.", next_step: "Check your airline's carry-on limits against these sizes." },
    cameras: { setup: "Tape measure along the case", proof: "Packs clothes into the case", turn: "Zips the case shut", observation: "Lifts the closed case, no cuts", next_step: "To camera with the case" },
    marketingLine: "It fits most airline carry-on limits.", measures: true,
    expect: { offer: ["prediction_demo"], notOffer: ["cost_breakdown", "claim_check", "visual_transformation", "comparison"], cards: [], notCards: ["claim-check"], derived: [], marketingFacts: true },
  },
];
