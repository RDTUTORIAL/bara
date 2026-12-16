# Timing study • Pala

Observed the public [template page](https://jiro.build/templates/food-drink/pizzeria-landing-page-pala) in Chromium, then opened its [preview frame](https://jiro.build/preview/template/food-drink/pizzeria-landing-page-pala) directly. No gated material was opened. The captures in this directory document behavior only. The application serves its own art, typography, text and code.

## Method

Playwright waited for network idle and fonts. Desktop was 1440 × 900. Touch emulation was 390 × 844. The wheel moved up to 120 CSS pixels per 120 ms, pausing for screenshots every 5% of travel and every 2% in sticky ranges. The desktop run also sampled local pin progress every 2%. A faster wheel input near the bottom and a reverse traversal tested recovery. Screenshot time and scroll smoothing introduce drift. The JSON beside each recording directory contains actual scroll offsets, timestamps, computed timing values, sticky parents, active step changes and requestAnimationFrame samples.

[Desktop scroll](reference/video/desktop.webm) · [Mobile scroll](reference/video/mobile.webm) · [Desktop controls](reference/video/desktop-controls.webm) · [Touch controls](reference/video/mobile-controls.webm). Use the dedicated controls takes for timings. An earlier desktop pass triggered the order panel while testing the selector buttons. The separate controls take isolates each button, keyboard change, hover and cart action. No checkout was submitted.

## Measured geometry

All numbers are CSS pixels. The end of a pin is the parent top plus its height minus the sticky viewport. The page heights were 20,481 and 19,373.

| Scene | Desktop top / height / pinned travel | Mobile top / height / pinned travel |
| --- | --- | --- |
| Carousel and menu | 0 / 2,430 / 1,530 | 0 / 2,279 / 1,435 |
| Preparation | 2,430 / 9,900 / 9,000 | 2,279 / 9,284 / 8,440 |
| Packing | 12,330 / 4,680 / 3,780 | 11,563 / 4,389 / 3,545 |
| Pantry | 17,010 / 1,581 / 0 | 15,952 / 1,649 / 0 |
| Visit and lid | 18,591 / 1,890 / 990 | 17,601 / 1,772 / 928 |

## Section observations and translation

| Preview behavior and timing | BARA interaction |
| --- | --- |
| On load the header spans the stage. As the menu comes up a compact strip follows the viewport. Navigation has quick 150 ms feedback with a longer 500–700 ms settling transition. On touch, links fold into a separate menu. Scrolling up restores the first state. | §5.1 Sticky wordmark, four anchors and cart. A translucent paper bar appears past 80 px. |
| Next, previous, named selectors and arrow keys move the same active product. Desktop samples show the name leaving over about 310 ms, controls changing over 420 ms, props in roughly 550 ms, thumbnail motion around 600 ms and the large layer settling over about 1.1 s. These start in the same frame. The steep initial move eases into a longer stop. Mobile title and control samples span about 220 and 390 ms. The pizza fills the lower portion on both sizes. | §5.2 Rotate and slide the whole pizza, roll the name first and finish the image last. BARA keeps the crust visible and provides a swipe gesture and ingredient text. |
| The order control gives short hover feedback and opens a right-hand sheet with a dimmed backdrop. The sheet occupies almost the full width on touch. Count changes and decrement-to-remove happen in place. Close and reopen preserve the current order. A distinct curved flight or magnetic distance could not be measured reliably. | §5.2 and §6.3 Curved flight, count bounce, modal cart and explicit remove. |
| Scrolling through the first 1.7 viewport heights shrinks the featured pizza into a four-plate menu. The plates settle as the section releases. Mobile has a cropped row. The menu link lands around y=1,602 on desktop. No dedicated hover-following detail view was evident. | §5.3 Use a separate accessible four-row menu, cursor-following preview and shared product image on detail. |
| Preparation stays in place. One caption and step marker lead each action. Desktop has a horizontal strip above a broad board. Mobile puts the caption over a vertical board. Step feedback uses a 300 ms smooth in-out transition. The assembly itself tracks distance and unwinds on reverse. | §5.4 Reuse the relative step windows, left rail on desktop, upper progress on touch. Scale the 11-viewport reference to the requested 8-viewport section. |
| The oven replaces the board for a longer beat. The cooked pizza returns before a sustained cutting sequence. Cheese then leaves appear individually in the earlier windows. Exact per-piece milliseconds depend on scroll velocity. | §5.4 Stagger 9 cheese pieces and 6 leaves by distance. Allocate the last 47% to baking and cutting. |
| Packing splits the box and order panel on desktop. The pizza is above the open box near 16% of the pin, inside by 30%, with a closed lid visible around 48%. The remainder holds the composition. The control transitions include 150, 300 and 700 ms ease-in-out. The depth sequence reverses with the wheel. | §5.5 Keep 4.2 viewports of travel. Fold the lid, hit the seal, then leave the sealed state visible. Add the requested velocity-sensitive band. |
| Ingredient buttons surround a central illustrated map. Hover links an ingredient to an origin. The controls declare 150–250 ms feedback. The map has no separate focusable pin buttons. The section scrolls naturally. | §5.6 Add discrete pins, paired list targets, a tap-selectable card and a separate looping ingredient strip. |
| The closing scene holds for about 1.1 viewports. Scrolling raises the lid to show printed artwork. Reversing closes it. Short ease-out and in-out transitions run 150–300 ms. | §§5.7–5.8 Separate hours and a location block from the kraft print. Reveal the footer on entry. |

### Step changes

On the downward desktop pass, the first sample with the new active marker was at 3,645, 4,410, 5,070, 5,790, 6,510, 7,230 and 9,007 px. Relative to the pinned stage these are approximately 13.5%, 22%, 29.3%, 37.3%, 45.3%, 53.3% and 73.1%. These are sampled thresholds, accurate to roughly a wheel increment. The visual label change marks the beginning of each stage. A change in velocity alters the time between markers. No fixed speed multiplier could be established for the moving band.

## Key frames

| Initial selection | Change underway | Drawer |
| --- | --- | --- |
| ![Desktop hero](reference/frames/desktop-controls-next-before.png) | ![Mid transition](reference/frames/desktop-controls-next-during.png) | ![Order panel](reference/frames/desktop-controls-order-after.png) |
| ![Assembly](reference/frames/desktop-method-50.png) | ![Oven](reference/frames/desktop-method-66.png) | ![Cutting](reference/frames/desktop-method-94.png) |
| ![Open box](reference/frames/desktop-order-30.png) | ![Origins](reference/frames/desktop-90.png) | ![Inside lid](reference/frames/desktop-100.png) |
| ![Mobile hero](reference/frames/mobile-00.png) | ![Mobile stage](reference/frames/mobile-30.png) | ![Mobile box](reference/frames/mobile-70.png) |
