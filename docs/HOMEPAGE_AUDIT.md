# Briefcraft homepage audit (v2 to v3)

Audited: `claude/homepage-redesign` (`site/index.html`). Implemented on `claude/homepage-premium`.

## Research limits
Browsing was available. I scraped linear.app, stripe.com, framer.com, notion.com, foreplay.co and apple.com and read headlines, section order, typography, colour and radius tokens. I did **not** watch their motion or review them as rendered screenshots, so motion principles below are inferred from structure, not observed.

## What I took from each (principles, not copying)
| Site | Observed | Principle used |
|---|---|---|
| Linear | Dark UI, Inter 15px body, 44px H1, 8px radius, pill buttons; sections follow a real workflow (Intake, Plan, Build, Review) | The product UI is the hero. Dense, calm, one accent. Explain with the workflow itself. |
| Stripe | White ground, 48px H1, one saturated brand colour, small radii | One plain promise at the top; clarity beats decoration. |
| Framer | 54px H1, "Start with the agent, refine on the canvas, publish" | Describe, generate, refine as a three-act story; show editing, not just output. |
| Notion | 80px H1, monochrome, black pill buttons, one-line section titles | Big confident type, restraint, plain words. |
| Foreplay | Dark with red accent, speaks in ad-team language (save, spot patterns, replicate) | Name the buyer's real workflow; use red sparingly. |
| Apple | Huge whitespace, one product idea per screen | One idea per section; let the product take the space. |

## Section audit

| Section | Problems found | Change |
|---|---|---|
| Nav | Six links plus two buttons; "Creator view" is unclear; "Start free" opens a not-live dialog. No sense of where you are on the page. | Five links, clearer labels, scroll position highlight, subtle shadow on scroll, skip link. |
| Hero | Three tick bullets repeat the strip below. Preview plays on its own but you can't choose anything, so it feels like a video. Primary CTA leads to a dead end. | Bullets removed. Visitors pick one of three products and the preview reruns with that product's data. A cursor visibly presses Generate. "Open this brief in the editor" links the hero to the real example. Primary CTA now leads to something that works. |
| Benefits strip | "Fewer revision rounds" is an outcome I can't prove. Repeats the hero. | Replaced with the evidence-label legend: the one trust asset that is specific to Briefcraft and needs no invented proof. |
| Bad vs good brief | Strong, but static. | Red-pen notes appear one by one when it scrolls into view. |
| How it works | Three icon cards: generic, and the icons say nothing. | Each step shows the real UI it describes. |
| Example briefs | Opens on the densest tab (Research). No hint that hooks are clickable. Product switcher is a plain toggle. No way to take anything away. | Opens on Hooks with a one-line prompt. Sliding switcher. "Copy script" button. |
| Creator view | The best moment in the page is hidden behind a tab: opens on a text card. | Opens on the teleprompter with a "Tap to play" hint and plays once, slowly, when it scrolls into view. |
| Features | Nine near-identical cards that repeat the hooks/script/shots already demonstrated. | Six hairline rows, each tagged "In the examples" or "At launch". |
| Pricing | Clear. Left column does the preview-vs-launch job well. | Unchanged except for copy consistency. |
| FAQ | Fine. | Unchanged. |
| Final CTA | One button that leads to a not-live dialog. | Adds the working "Try an example brief" next to "Start free". |
| Mobile | No persistent next step; tabs scroll with no hint. | Sticky bottom bar that changes with scroll position (hidden during the demos), fade on overflowing tabs. |

## Trust review
- No testimonials, customer logos, counts or performance claims anywhere.
- Examples are labelled as examples of a fictional product, written by hand to show the format.
- Preview vs launch is stated in the hero, the examples note, the features tags, the pricing section and the FAQ.

## Not changed
AI generation engine, knowledge libraries, billing, authentication, backend (none are touched; only `site/` and `docs/`).
