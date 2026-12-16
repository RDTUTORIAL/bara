# AGENTS.md — BARA website

Project: BARA, a wood-fired pizza website (Canggu, Bali) with online ordering. Award-level (Awwards SOTD) marketing site + mini e-commerce flow.
Use the public Pala preview on jiro.build to study section order, geometry, proportions, spacing and motion timing. Keep BARA's own art, language, code and CSS. Never extract or reuse the reference's implementation or assets, or access gated content.

Always:
- Follow the brand bible, motion system and quality rules below for every change, big or small.
- Keep `docs/DESIGN_NOTES.md` updated when you change tokens, pages, flows or animations.
- After any change, `npm run build` must pass with no console errors.
- Do not ask questions for small decisions; decide like a top studio would and note it in `docs/DESIGN_NOTES.md`.
- The full build task lives in `docs/SPEC.md`. Only run it when asked.
- `docs/REVISION.md` defines v2 and supersedes conflicting parts of the original spec. Preserve accessible ordering and the 2D experience across upgrades.

## 1. Stack & constraints

- Vite + React + TypeScript + Tailwind CSS
- Framer Motion for UI, drawer, shared layouts and route transitions. GSAP/ScrollTrigger and other motion tools are allowed. Document the animation owner per component. Never animate a single element with both GSAP and Framer Motion.
- Sync Lenis and ScrollTrigger on a single animation clock when both are used.
- Real 3D, custom shaders, procedural models, particles and canvas are welcome. Lazy-load canvases near the viewport, pause offscreen and cap DPR at 1.5. Provide image-based fallbacks with reduced motion, unavailable WebGL or low-end hardware (including hardwareConcurrency ≤ 4).
- Record the origin and license of each model in `docs/DESIGN_NOTES.md`. Aim for <1.5 MB per model. Keep the website free of prerecorded video.
- State: React context (or Zustand) for cart; persist cart to `localStorage` (wrapped in try/catch).
- Routing: React Router — routes listed in section 6.
- Images: `.webp` with transparent backgrounds for cutouts, lazy-loaded below the fold, explicit width/height to avoid layout shift.
- Must run with `npm install && npm run dev` and build cleanly with `npm run build`.

## 2. Brand bible

**Name:** BARA
**Descriptor:** Pizza Kayu Bakar · Canggu, Bali
**Tagline:** "Satu adonan. Dipanggang di atas bara."
**Stamp/seal text:** "BARA · Selalu Panas!"
**Philosophy:** Neapolitan technique, Balinese pantry. The dough (fermented 48 hours) and the mozzarella are made in-house every day. Everything else comes from small Balinese farmers and producers — the same ones every season. Wood-fired at ±450°C for 90 seconds.
**Voice:** warm, short, confident, a little playful. Copy language: Bahasa Indonesia (casual-polite). Short headlines, one-line descriptions.

### Colors (design tokens)
| Token | Hex | Use |
|---|---|---|
| `ember` | `#C8401E` | primary, CTAs, stamp |
| `ember-dark` | `#8E2A12` | hover, pressed |
| `cream` | `#F4EBDD` | main background |
| `flour` | `#FBF7F0` | cards, lighter surfaces |
| `charcoal` | `#1E1A17` | text, dark sections (oven) |
| `basil` | `#3F6B3A` | accents, "fresh" tags |
| `kraft` | `#C9A57A` | pizza box, footer |
| `ash` | `#8A817A` | secondary text |

Body text must meet WCAG AA on its background. Reserve ember for primary actions, stamps and key accents. Use the identity components in `src/brand/` and follow `docs/BRAND.md`.

### Typography
- Display: **Fraunces** (variable, use high optical size, weight 600–800, slight "SOFT" axis) — large, expressive headlines
- Body/UI: **Manrope** (400/500/700)
- Stamp/label accents: Fraunces italic, uppercase tracking for small labels
- Fluid type scale with `clamp()`; hero headline ~ clamp(3.5rem, 10vw, 10rem)

### Shape language
Round, warm, hand-made. Large radius (24–32px) on cards, pill buttons, circular pizza compositions, subtle paper/grain texture overlay (CSS noise, 3–4% opacity) across the site.

### Menu (4 pizzas)
| Name | Ingredients | Price |
|---|---|---|
| Margherita Bedugul | tomat Bedugul, mozzarella rumahan, basil Baturiti, minyak zaitun | Rp85.000 |
| Matah | ayam asap, sambal matah, daun jeruk, mozzarella | Rp105.000 |
| Pedas Tabanan | salami sapi pedas, cabai Tabanan, madu, mozzarella | Rp110.000 |
| Bianca Kusamba | tanpa tomat: mozzarella, bawang putih, rosemary, garam Kusamba | Rp90.000 |

Format prices as Indonesian Rupiah (`Intl.NumberFormat('id-ID', {style:'currency', currency:'IDR', maximumFractionDigits:0})`).

### Pantry (Bali ingredient map)
| Ingredient | Origin |
|---|---|
| Tomat | Bedugul, Tabanan |
| Basil | Baturiti, Tabanan |
| Cabai | Tabanan |
| Bawang merah | Kintamani, Bangli |
| Jeruk limau | Kintamani, Bangli |
| Garam laut | Kusamba, Klungkung |
| Minyak kelapa | Karangasem |
| Madu | Bali Barat |

Pantry headline: "Adonan dan keju kami buat sendiri. Sisanya dari tanah Bali."

## 3. Image art direction

All imagery is photographic and ultra-realistic, in ONE consistent art direction:
- Strict top-down (flat lay, 90°) for pizzas, ingredients, board, box
- Soft warm daylight from upper-left, gentle natural shadow
- Transparent background cutouts (`.webp`, alpha) unless stated
- Same color temperature across every image, slightly warm, high detail, natural imperfections (char spots on crust, flour dust)
- No text, no logos, no hands unless stated

When adding or replacing images: keep this art direction, put files in `public/img/`, keep exact sizes, and update `assets/IMAGE_PROMPTS.md`.

## 4. Global motion system

- Easing tokens: `out: [0.22, 1, 0.36, 1]`, `inOut: [0.65, 0, 0.35, 1]`, spring `{stiffness: 260, damping: 26}`
- Durations: micro 0.2s, UI 0.45s, section reveals 0.8–1.1s
- Headline reveal: split by words, each word slides up from a masked line (y: 110% → 0), stagger 0.06s
- Rolling text on change: text duplicated vertically inside an overflow-hidden mask; on change the old word rolls up and the new word rolls in
- Buttons: magnetic hover (max 8px), label roll on hover, press scale 0.96
- Custom cursor on desktop (small ember dot, grows over interactive items, shows "Pesan" over pizza images); disabled on touch
- Page transitions between routes: kraft-colored panel wipe
- Every animation respects `prefers-reduced-motion` (fall back to simple fades, no scroll-scrubbed transforms)
- Target 60fps: animate only `transform` and `opacity`, `will-change` only while animating

## 7. Responsive, accessibility, quality

- Breakpoints: 360, 768, 1024, 1440, 1920. Design mobile-first; every section must look intentional on 360px.
- Semantic HTML, one `h1`, logical heading order, alt text on all meaningful images, `aria-live` for cart count changes, focus-visible styles, full keyboard support (carousel, drawer with focus trap, checkout form), tap targets ≥ 44px.
- Lighthouse targets for v2 are desktop Performance ≥ 80, mobile Performance ≥ 85 and Accessibility ≥ 95. Aim for steady 60fps on a mid-range laptop and no tasks over 200 ms during scroll.
- Opening hours are 16.00–23.00 WITA. Keep the opening badge, visit section and checkout consistent.
- Preload hero pizza images; lazy-load the rest.
