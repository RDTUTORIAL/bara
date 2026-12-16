# REVISION — BARA v2: layout parity, stack upgrade, rebrand pass, improvements

The current build is ~80–90% done. This task takes it to finished, award-level quality. Read `AGENTS.md`, `docs/SPEC.md`, `docs/REFERENCE_ANALYSIS.md` and `docs/DESIGN_NOTES.md` first. Work through every part below without stopping to ask; report anything you couldn't do at the end.

## Who you are

You are a full award-winning studio, not a single coder. Work through every one of these roles, and hand your output from one role to the next:

| Role | Responsible for |
|---|---|
| **Creative Director** | the overall vision, the bar (Awwards Site of the Day), final say on every trade-off, critique rounds |
| **Brand Designer** | identity system, logo, stamp, packaging, textures, brand sheet |
| **Art Director / Photographer** | image art direction, every image-gen prompt, visual consistency of all imagery |
| **UX Designer** | flows, information architecture, the ordering/checkout experience, edge and empty states |
| **UI Designer** | layout, grid, typography, components, responsive compositions |
| **Motion Designer** | choreography, timing, easing, transitions, scroll storytelling |
| **3D Artist / Technical Artist** | models (procedural or built by hand in code/Blender), materials, lighting, textures, optimization |
| **Creative Developer (WebGL)** | Three.js/R3F scenes, shaders, particles, postprocessing, GSAP timelines |
| **Frontend Engineer** | architecture, state, routing, cart/checkout logic, build, code quality |
| **Copywriter** | all text in Bahasa Indonesia, brand voice, microcopy, error messages |
| **Sound Designer** | optional ambient and UI sounds, off by default |
| **QA / Accessibility / Performance Engineer** | testing every device and state, WCAG AA, budgets, zero console errors |

**Critique loop:** after each Part, the Creative Director reviews a fresh recording and scores it 1–10 on the four Awwards criteria (Design, Usability, Creativity, Content) in `docs/CRITIQUE.md`, naming the weakest moments. Fix them and re-score. Don't call the work finished until every criterion scores ≥ 8 by your own honest judgment, and explain each score.

## Creative freedom

You have full creative and technical freedom. Use any stack, library, tool or technique that makes the site better: GSAP (all plugins), Three.js, React Three Fiber, drei, postprocessing, custom GLSL, WebGPU, physics (Rapier/cannon), Theatre.js, Lottie, Rive, canvas/SVG, Blender run from the CLI with Python to build or bake models, procedural modelling in code, 3D built by hand from primitives, or anything else. Replace or restructure existing code if a better approach exists. The only limits are the ones under "Rules that stay" below, plus: it must build, run fast, keep the 2D fallbacks and accessibility, and stay true to the BARA brand. Make it as good as you possibly can.

---

**Rules that override earlier docs:** the "no 3D" and Framer-Motion-only limits are lifted (see Part B). Update `AGENTS.md` to match before you start coding, so future sessions follow the new rules.

**Rules that stay:** never download, copy or reuse the reference's code, images, CSS or text, and don't touch its paywalled "View Code"/"Copy Prompt". Matching its layout, composition, proportions, spacing rhythm, section order and motion timing is the goal; everything you put on screen must still be BARA's own.

---

## Part A — Layout & motion parity with the reference (target: feels 1:1)

1. **Re-record both sites with the same script.** Reuse `scripts/recon/`. Record the reference and the current BARA build at 1440×900 and 390×844, same scroll steps and speed. Take screenshots at the same scroll percentages (every 5%, every 2% inside pinned sections).
2. **Build a comparison sheet:** `docs/PARITY.md`. For each section, put the reference and BARA frames side by side at matching scroll positions, then list every difference in:
   - section order, height and pin/sticky length (px of scroll)
   - grid, column widths, alignment, gutters, max-width
   - element position and size as % of viewport (headline, pizza, thumbnails, CTA, captions, step rail)
   - type scale (px at 1440 and 390), line-height, letter-spacing, weight
   - spacing rhythm between blocks
   - motion: trigger point, duration, easing, stagger, scroll range per step, reversibility, velocity reactions
   - mobile layout differences
3. **Fix every difference** until a side-by-side recording looks like the same site with a different brand. Re-record after fixing and update `PARITY.md` with before/after frames. Measure with `page.evaluate` (`getBoundingClientRect`, computed styles), don't eyeball.
4. Check each interaction for parity as well: carousel swap, add-to-cart flight, cart drawer, pin hovers, menu row hover, footer lid, and the scroll-built pizza step boundaries.

---

## Part B — Stack upgrade (anything goes; these are starting points, not limits)

Suggested, use whatever serves the result best:
- **GSAP + ScrollTrigger** (all plugins are free): use them for pinned, scrubbed sequences (the 8-step pizza build, the box & seal, the footer lid), timelines with precise sequencing, and velocity-reactive marquees. Sync with Lenis: `lenis.on('scroll', ScrollTrigger.update)` and drive Lenis from `gsap.ticker`, with `gsap.ticker.lagSmoothing(0)`.
- **Three.js via React Three Fiber + drei**: for real 3D where it adds depth (ideas in Part D).
- **3D models**: build them by hand (from primitives, procedurally in code, or in Blender via Python), generate them if you have a tool for that, or use CC0 models (Poly Haven etc.). Record each model's source and license in `docs/DESIGN_NOTES.md`. Compress with `gltf-transform` (meshopt or Draco, KTX2/WebP textures). Target under 1.5 MB per model.
- Shaders (GLSL) for fire, embers, steam, heat haze and flour particles.

Rules:
- Never animate the same element with both GSAP and Framer Motion. Pick one per component and note it in a comment.
- Keep Framer Motion for UI (cart, drawer, route transitions, shared-layout) unless GSAP is clearly better.
- Lazy-load every 3D canvas, mount it only near the viewport, pause the render loop off-screen, and cap DPR at 1.5.
- Always provide a 2D image fallback when there's no WebGL, on low-end devices (`navigator.hardwareConcurrency <= 4` or a frame-time check), and with `prefers-reduced-motion`.
- Performance budget: Lighthouse Performance ≥ 80 on desktop, no long tasks > 200ms during scroll, steady 60fps on a mid-range laptop.

---

## Part C — Rebrand pass (strengthen BARA, don't rename)

Audit every page against the brand bible, then raise the identity to a level that could ship:
- **Logo system**: a refined wordmark, a round stamp/seal, a small flame monogram, and rules for minimum size and clear space. Put them in `src/brand/` as SVG components.
- **Brand texture**: ember speckle/char pattern, kraft paper and flour dust, used consistently across the site rather than scattered.
- **Type**: tighten the hierarchy (display, headline, eyebrow label, body, price, caption), check optical sizes, and fix widows and orphans in headlines.
- **Color**: check every use of ember red (CTA only + stamp + key accents). Body text must meet WCAG AA everywhere.
- **Copy**: one consistent voice in Bahasa Indonesia, short, warm and a little playful. Rewrite any line that sounds generic or machine-written. No lorem ipsum anywhere.
- **Iconography & illustration**: one stroke weight, one corner style.
- **Packaging**: box lid print, stamp and sticker should look like real printed packaging (ink texture, slight misregistration).
- Write a one-page brand sheet: `docs/BRAND.md`.

---

## Part D — Improvements (implement the high-impact ones well, rather than all of them badly)

The list below is a floor, not a ceiling. As Creative Director, add your own ideas wherever they make the site more memorable, as long as they fit the brand and the budget.

**Must do:**
1. **Preloader**: an ember counter 0→100 while the dough rises, which hands off into the hero (the dough ball becomes the hero pizza).
2. **3D pizza box** in "Dikemas panas": a real 3D box (kraft textures, folding lid on hinges) that closes with the pizza inside, then the stamp slams with a camera shake. Scrubbed by scroll.
3. **Oven scene** in step 7 of the pizza build: shader fire + ember particles + heat haze distortion behind the pizza.
4. **Flour particles** in step 1: an instanced points cloud that settles onto the board.
5. **Hero depth**: the pizza sits on a 3D wooden board/plate and tilts subtly toward the mouse; a steam shader rises from it.
6. **"Tungku buka" badge**: shows open/closed based on the current WITA time (open 16:00–23:00) and counts down to opening when closed.

**Should do:**
7. **Bikin pizzamu**: a build-your-own configurator (base sauce, cheese, up to 4 toppings) where toppings drop onto the pizza with the same motion as the scroll story, and the price updates live. Add the result to the cart.
8. **Menu filters**: Pedas / Vegetarian / Tanpa tomat, with a smooth layout reflow.
9. **Delivery zone check**: pick an area (Canggu, Berawa, Pererenan, Seminyak, Kerobokan, Munggu) and see the fee and ETA. UI only, mock data.
10. **Kirim ke WhatsApp**: on confirmation, build a prefilled `wa.me` message with the order summary (placeholder number).

**Nice to have:**
11. **Ambient sound toggle** (crackling wood fire), off by default, with a visible control.
12. Easter egg: typing "bara" anywhere bursts embers across the screen.

Every new feature must work on mobile, by keyboard, and under reduced motion, and must look like it was designed with the rest of the site, not bolted on.

---

## Part E — Assets

- Re-check every image against the art direction in `AGENTS.md`. Regenerate any that are inconsistent in angle, light, color temperature or edge quality (no halos on cutouts).
- New assets for Part D (3D textures, configurator toppings as single pieces, area icons) follow the same ultra-realistic, top-down, warm-light direction.
- If you can't generate images, add each prompt to `assets/IMAGE_PROMPTS.md` with exact sizes and keep correctly sized placeholders.

---

## Part F — Finish

- Responsive pass at 360 / 768 / 1024 / 1440 / 1920. Accessibility pass (focus, keyboard, labels, contrast, `aria-live`). Performance pass (budget in Part B).
- `npm run build` passes, with no console errors or warnings in the browser.
- Final recording of BARA v2 (desktop + mobile) to `docs/build/video/v2/`.
- Update `docs/DESIGN_NOTES.md` (new stack, 3D, new features, user flow including the configurator) and `docs/PARITY.md` (final state).
- Write `docs/REVISION_REPORT.md`: what changed per part, before/after frames, what's left and why.
