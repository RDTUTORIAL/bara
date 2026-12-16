# SPEC — Build BARA (one-shot task)

Read `AGENTS.md` first: it holds the stack, brand bible, image art direction, motion system and quality rules. This file is the build task. Execute it end to end without stopping to ask; report anything you couldn't do at the end.

## 0. PHASE 0 — Study the reference with a browser BEFORE writing any code

Reference URL: https://jiro.build/templates/food-drink/pizzeria-landing-page-pala

Use a browser agent (Playwright MCP / browser tool if available; otherwise `npm i -D playwright && npx playwright install chromium` and write a script in `scripts/recon/`). Goal: understand the motion choreography precisely, so BARA matches its timing, sequencing and feel.

1. **Open and locate the preview.** The template may render inside an iframe or a preview frame on the page. If so, find the frame and work inside it (or open the iframe's own URL directly). Wait for network idle and fonts.
2. **Record video.** Use Playwright `recordVideo` at 1440×900 (desktop) and again at 390×844 (mobile, touch emulation). Save to `docs/reference/video/`.
3. **Slow scripted scroll.** Scroll the whole page with `mouse.wheel` in small steps (e.g. 120px every 120ms) so scroll-linked animations play naturally, then scroll back up to the top to check reversibility. Also do one fast flick scroll to see velocity-reactive elements (marquee).
4. **Scroll-position screenshots.** Take a screenshot every 5% of total scroll height (and every 2% inside sticky/pinned sections) → `docs/reference/frames/desktop-XX.png` and `mobile-XX.png`.
5. **Interactions.** Hover and click: carousel next/prev, thumbnails, arrow keys, the order/CTA button, cart open/close, add/remove/qty in cart, map pins, menu rows, buttons (magnetic/label roll). Screenshot before/during/after and keep it in the video.
6. **Measure, don't guess.** Via `page.evaluate`, log for each section: total height, which elements are `position: sticky`/pinned and for how many px, and the scroll ranges where each step changes. Read computed `transition`/`animation` values and observe transform changes over time (sample `getComputedStyle(el).transform` with `requestAnimationFrame` during an interaction) to estimate durations, easing and stagger.
7. **Write `docs/REFERENCE_ANALYSIS.md`**: for every section — layout, what animates, trigger (load / scroll range / hover / click), duration, easing feel, stagger, sticky length, mobile differences, reversibility. Include a table mapping each reference interaction to its BARA equivalent in section 5 of this prompt. Embed the key frames.
8. Then build BARA so its motion timing and sequencing match your analysis, while all visuals and content follow the brand bible.

Rules for this phase: observe only. Do not download, copy or reuse the reference's images, code, CSS, copy, or the paywalled "View Code"/"Copy Prompt" content. Do not attempt to bypass any login or paywall. If the preview can't be reached, say so in `REFERENCE_ANALYSIS.md` and proceed from the spec in section 5.

## 3. Image asset system (ultra-realistic)

All imagery is photographic and ultra-realistic, in ONE consistent art direction:
- Strict top-down (flat lay, 90°) for pizzas, ingredients, board, box
- Soft warm daylight from upper-left, gentle natural shadow
- Transparent background cutouts (`.webp`, alpha) unless stated
- Same color temperature across every image, slightly warm, high detail, natural imperfections (char spots on crust, flour dust)
- No text, no logos, no hands unless stated

**If you have an image-generation tool, generate every asset below with these prompts. If you do not, create `assets/IMAGE_PROMPTS.md` containing each filename, size, and the full prompt, and render labelled placeholders at the exact sizes so real files can be dropped in without code changes.**

Base prompt suffix for every image:
`ultra-realistic food photography, top-down 90 degree flat lay, soft warm natural daylight from upper left, subtle soft shadow, high detail, shot on medium format, 8k, isolated on transparent background, no text, no logo`

| File (in `public/img/`) | Size | Subject prompt |
|---|---|---|
| `pizza-margherita.webp` | 1600² | Neapolitan margherita, leopard-spotted charred puffy cornicione, red tomato sauce, melted white mozzarella patches, fresh basil leaves, drizzle of olive oil |
| `pizza-matah.webp` | 1600² | Neapolitan pizza topped with shredded smoked chicken, Balinese sambal matah (sliced shallots, red chili, lemongrass), thin kaffir lime leaf strips, melted mozzarella |
| `pizza-pedas.webp` | 1600² | Neapolitan pizza with cupped spicy beef salami, sliced red bird's-eye chilies, glossy honey drizzle, mozzarella |
| `pizza-bianca.webp` | 1600² | white pizza with no tomato, mozzarella, roasted garlic slivers, rosemary sprigs, flaky sea salt crystals |
| `prop-chili-lime.webp` | 800² | small cluster of fresh red chilies and halved limes |
| `prop-basil-garlic.webp` | 800² | fresh basil sprig and whole garlic bulb |
| `method-board.webp` | 1800² | round worn wooden pizza board, light wood, flour-dusted |
| `method-flour.webp` | 1200² | scattered fine white flour dust, organic spread, transparent background |
| `method-dough-ball.webp` | 1000² | smooth proofed pizza dough ball, slight flour dust |
| `method-dough-base.webp` | 1600² | hand-stretched raw round pizza base, thicker rim |
| `method-sauce.webp` | 1600² | spiral of red tomato sauce spread on raw dough (sauce layer only, aligned to dough-base) |
| `method-mozzarella.webp` | 400² | single torn piece of fresh mozzarella |
| `method-basil.webp` | 300² | single fresh basil leaf |
| `method-oven.webp` | 2000×1400 | front of a dome wood-fired brick oven, glowing mouth, dark surroundings (not transparent) |
| `method-flames.webp` | 1200×600 | wood fire flames and glowing embers, isolated on transparent background |
| `method-peel.webp` | 1600×600 | long metal pizza peel, side view, transparent |
| `method-knife.webp` | 1200×200 | pizza wheel cutter, top-down, transparent |
| `method-slice.webp` | 900² | one triangular slice of margherita, cheese slightly stretching |
| `box-open.webp` | 1800² | open plain kraft cardboard pizza box, top-down, empty |
| `box-closed.webp` | 1800² | closed plain kraft cardboard pizza box, top-down, no print |
| `map-bali.webp` | 2000×1400 | aged cream paper print of the island of Bali, minimal topographic line style, no labels (flat illustration, not photo) |
| `deli-tomato.webp` … `deli-honey.webp` | 600² | one per pantry ingredient (tomatoes, basil, chilies, shallots, limes, sea salt in small bowl, coconut oil in glass bottle, honey jar with dipper) |
| `texture-kraft.webp` | 2000² | seamless kraft cardboard texture, not transparent |

Also create in SVG (not image-gen): BARA wordmark, round stamp/seal logo ("BARA · Selalu Panas! · Pizza Kayu Bakar" around a flame mark), cart icon, map pins.

## 5. Home page — sections & exact behavior

### 5.1 Navbar
Sticky, transparent over hero, becomes cream with blur after 80px scroll. Left: wordmark. Center: Menu · Cara Kami · Bahan · Lokasi (smooth-scroll anchors). Right: cart button with item count badge (badge bounces when count changes).

### 5.2 Hero — pizza carousel + order
- Label "Menu malam ini", headline "Empat pizza. Satu adonan."
- Huge rolling pizza name (Fraunces) — rolls to the new name on change.
- Center: big top-down pizza image. On change: outgoing pizza rotates +90° and slides/fades out, incoming rotates in from −90° to 0° with a slight scale overshoot. Pizza also slowly idles-rotates (60s per turn).
- Background props (`prop-*`) float with mouse parallax (desktop) and drift on scroll.
- Small preview thumbnails of the next/previous pizzas at the edges; clickable; arrow keys + swipe on mobile.
- Ingredient line and price below, both rolling on change.
- CTA pill: "Pesan {name} · {price}". On click: a copy of the pizza image flies along a curved path into the cart icon (shrink + rotate), badge bounces, cart drawer opens.

### 5.3 Menu list
Section "Menu malam ini" as a 4-row list (name, ingredients, price). Hovering a row shows the pizza image following the cursor (desktop); on mobile each row shows a thumbnail. Each row has "+ Tambah" adding to cart. Clicking a row opens the pizza detail (route 6.2) with a shared-element `layoutId` transition of the image.

### 5.4 "Cara kami membuatnya" — scroll-built pizza (the signature section)
A tall section (~800vh) with a sticky full-viewport stage. Scroll progress drives a step index; a left rail lists the 8 steps with the active one highlighted and a progress line filling. Each step has a short caption that rolls in.
1. **Tepung** — board fades in, flour dust sprinkles in (scale + opacity, slight blur to sharp)
2. **Adonan** — dough ball drops onto board with a squash-and-stretch bounce
3. **Bentuk** — dough ball morphs (crossfade + scale) into the stretched base, which spins a quarter turn
4. **Saus** — sauce layer reveals in a spiral (radial/conic mask growing from center)
5. **Mozzarella** — 9 mozzarella pieces drop in one by one at fixed positions with small random rotation, staggered
6. **Basil** — 6 basil leaves flutter in (rotate + fall), staggered
7. **Tungku** — background crossfades to dark charcoal + oven image; peel slides in under the pizza and carries it into the oven; flames flicker (looping scale/opacity jitter); the raw pizza crossfades to the baked `pizza-margherita`; peel pulls it back out
8. **Potong** — pizza wheel sweeps across 4 times (8 slices) drawing cut lines; one slice pulls out and lifts toward the viewer
Scroll is fully reversible (scrolling up un-builds the pizza). On mobile, the same sequence with a smaller stage and the step rail as a top progress bar.

### 5.5 "Dikemas panas" — box & seal
Sticky stage: the finished pizza drops into `box-open`, the lid folds closed (3D-ish rotateX on the lid half with perspective, then crossfade to `box-closed`), the round stamp slams onto the lid (scale 1.6 → 1 with overshoot, slight rotation, tiny screen shake), steam wisps (CSS/SVG) rise. Headline "Dikemas, disegel, milikmu." Subline "Dipotong delapan, langsung masuk kotak panas." A diagonal marquee band "SELALU PANAS · BARA ·" loops across, speed reacts to scroll velocity.

### 5.6 "Bahan dari tanah Bali" — pantry map
Map of Bali with pins at each pantry origin. Pins drop in sequentially when the section enters. Hover/tap a pin → card pops with the ingredient image, name, origin. A list beside the map mirrors the pins (hover list item highlights its pin and vice versa). Below: infinite marquee of all ingredient images. Mobile: map on top, list below, tap to highlight.

### 5.7 Location & hours
Fictional address "Canggu, Bali", hours, WhatsApp-style "Pesan antar" button, simple embedded static map image or styled block (no external API key needed).

### 5.8 Footer — inside the box lid
Footer looks like the inside of the kraft pizza box lid (`texture-kraft`), with content "printed" on it in ember ink: big stamp logo, tagline, nav links, socials, "© BARA Pizza Kayu Bakar". When the footer enters, the lid appears to open upward (rotateX from 90° to 0°).

## 6. Additional routes (needed for a full user flow)

1. `/` — Home (section 5)
2. `/menu/:slug` — Pizza detail: large image, ingredients with origins, size option (Reguler 28cm / Besar 33cm, +Rp25.000), extra toppings (checkboxes with prices), quantity stepper, add to cart
3. **Cart drawer** (overlay, available everywhere): slides in from right, lists items with thumbnail, options, qty stepper, remove (item collapses smoothly), subtotal, delivery fee Rp15.000, total, "Checkout" button; empty state with illustration + "Lihat menu"
4. `/checkout` — 3-step form with step indicator: (1) Data diri (nama, no. HP), (2) Pengiriman (antar / ambil sendiri, alamat, waktu), (3) Pembayaran (QRIS / transfer / bayar di tempat — UI only, no real payment). Inline validation, error states, disabled states, order summary sidebar (sticky on desktop, collapsible on mobile)
5. `/pesanan/:id` — Confirmation: animated stamp "Pesanan diterima", order summary, a simple 4-stage status tracker (Diterima → Dipanggang → Dikemas → Diantar) that animates through stages on a timer for demo
6. `404` — playful "Pizza ini sudah habis" page

## 8. Documentation output (for my report)

Create `docs/DESIGN_NOTES.md` containing:
- Brand summary (name, philosophy, tone)
- Color tokens and typography with reasoning
- Sitemap (tree)
- User flow: browse → pick pizza → customize → cart → checkout → confirmation (as a Mermaid flowchart)
- List of every interaction/animation per section with trigger, duration, easing
- Any decisions you made that weren't specified

## 9. Acceptance checklist (verify before finishing)

- [ ] All 4 pizzas swap in the hero with rotating transition, rolling text, and working "Pesan" CTA with fly-to-cart
- [ ] Scroll story builds the pizza in all 8 steps, reversible, works on mobile
- [ ] Box closes and gets stamped; marquee reacts to scroll velocity
- [ ] Map pins and list are linked both ways
- [ ] Footer box-lid opens on enter
- [ ] Cart persists after refresh; totals and Rupiah formatting correct
- [ ] Checkout validates each step; confirmation tracker animates
- [ ] Reduced-motion mode works
- [ ] No console errors; `npm run build` passes
- [ ] Every image either generated or listed in `assets/IMAGE_PROMPTS.md` with a correctly sized placeholder

Final check: record your own build with the same Playwright scroll script (desktop + mobile) into `docs/build/video/` and compare side by side with the reference recordings; fix any section whose pacing, sticky length or easing feels off.

Work order: Phase 0 recon → scaffold + tokens → asset pipeline/placeholders → layout of all sections → motion → cart/checkout logic → responsive pass → a11y/perf pass → docs → run the checklist.
