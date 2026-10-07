# Design System: GoArta Cultural Discovery

## 1. Visual Theme & Atmosphere

GoArta feels like a cultural journal encountered at coastal twilight: atmospheric, tactile, editorial, and locally grounded rather than resort-generic. Use an art-gallery-airy density of 4/10, confident offset asymmetry of 7/10, and fluid but restrained motion of 6/10. Photography and original GoArta illustrations provide cultural richness; the interface uses deep night-coast surfaces, warm sunset accents, and precise hierarchy.

## 2. Color Palette & Roles

- **Night Coast** (#0D1338) — Primary dark canvas, navigation, and immersive page sections.
- **Deep Navy** (#111A4B) — Structural panels and page depth.
- **Dusk Indigo** (#353C82) — Atmospheric transitions and secondary dark surfaces.
- **Shell White** (#FFF9F1) — Primary text on dark surfaces and warm editorial page canvas.
- **Sunset Coral** (#D78068) — Atmospheric hero warmth and rare emphasis.
- **Warm Sand** (#C58B63) — The single interactive accent for actions, focus rings, active states, and editorial markers.
- **Tidal Line** (rgba(255,249,241,0.16)) — Dividers and quiet borders on dark surfaces.

Do not introduce a second accent. Goa's blues, greens, and festival colors may appear naturally inside photography, but never as additional interface colors.

## 3. Typography Rules

- **Display:** Outfit, 600–700 weight, tight tracking. Headlines use `clamp(3.25rem, 8vw, 7.5rem)` and compact line-height around 0.92.
- **Body:** Satoshi or Outfit, 400–500 weight, relaxed 1.6 line-height, maximum 65 characters per line.
- **Editorial Accent:** Instrument Serif may be used sparingly for one or two expressive words in large marketing headlines, never for controls or dense interface copy.
- **Mono:** JetBrains Mono for dates and compact event metadata.
- **Banned:** Inter, Georgia, Times New Roman, Garamond, generic system-font presentation, all-caps paragraphs, and oversized headings without supporting hierarchy.

## 4. Component Stylings

- **Buttons:** Warm Sand or Sunset Coral fill with Night Coast text. Minimum 44px target, 999px pill radius, no glow, and a tactile 1px downward active movement.
- **Navigation:** Restrained frosted Night Coast bar with a fine Shell White border. Keep the brand left, three primary destinations centered, and account access right. Mobile collapses to one clearly labelled menu button.
- **Cards:** Use elevation only for a featured event or itinerary preview. Standard event items rely on photography, negative space, and top borders instead of a grid of identical floating cards.
- **Images:** Use rounded organic rectangles between 1.5rem and 2.5rem. Preserve full subjects, avoid text overlays that obscure faces or cultural details, and always include descriptive alt text.
- **Inputs:** Visible label above each field, Tidal Line border, Shell Surface fill, Terracotta Sun focus ring, helper text below, and inline error text.
- **Loaders:** Layout-matched skeletons with a subtle transform/opacity shimmer. Never use a circular spinner as the primary page state.
- **Empty and Error States:** Provide a composed explanation, one recovery action, and retain the surrounding navigation.

## 5. Layout Principles

- Use a 12-column CSS Grid inside a centered 1400px maximum container.
- The homepage hero is left-aligned and asymmetric: editorial headline and primary action on the left, a cultural image composition on the right.
- Include a small contextual photo inline with the hero typography on desktop; move it below the headline on mobile.
- Use one primary hero CTA only: **Explore upcoming events**.
- Feature sections alternate between wide editorial copy and image-led compositions. Never use three equal cards in a row.
- Full-height moments use `min-height: 100dvh`, never fixed viewport height.
- Do not overlap text, imagery, or controls. Every element owns a clear spatial zone.

## 6. Responsive Rules

- Below 768px, every multi-column composition becomes one column.
- Never allow horizontal page scrolling.
- Headline sizes use `clamp()` and body copy never drops below 1rem.
- Navigation becomes a simple mobile panel; all controls remain at least 44px tall.
- Inline headline imagery moves below the headline at mobile widths.
- Section spacing follows `clamp(3rem, 8vw, 6rem)`.

## 7. Motion & Interaction

- Use spring-like motion with stiffness 100 and damping 20 for interactive components.
- Lists and event previews reveal with short staggered opacity/translate cascades.
- Active visual elements may use a slow 4–6 second float or pulse loop with very small amplitude.
- Animate only transform and opacity. Respect `prefers-reduced-motion` and remove perpetual motion when requested.

## 8. Anti-Patterns (Banned)

- No emojis, pure black, neon gradients, purple or blue glow effects, or oversaturated interface colors.
- No generic testimonials, fake statistics, placeholder names, or filler business copy.
- No phrases such as “Elevate,” “Seamless,” “Unleash,” or “Next-Gen.”
- No centered high-variance hero, bouncing scroll arrows, custom cursor, or decorative content overlap.
- No three-column equal-card feature row.
- No broken external image links; prefer original GoArta assets or verified local imagery.
- No inaccessible icon-only controls, unlabeled fields, or touch targets below 44px.
