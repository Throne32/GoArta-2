# Design System: GoArta Sunset Coast Homepage Variant

## Extension to the remaining pages

Apply this visual family to eight separate Stitch screens: Events, Event Details, Past Events, Past Event Details, Login, Sign Up, Profile Dashboard, and API Documentation. Preserve both existing homepage concepts and the existing AI Itinerary page.

Keep sunset scenery mainly in headers and authentication artwork. Put dense content on opaque cream or deep-indigo surfaces for contrast. Use Outfit for interface text and JetBrains Mono for API examples. Cards use restrained 24px corners; primary controls use 48px pill shapes. Functional pages need compact headers rather than repeated large marketing heroes.

- Events: labelled search, category/date/location filters, clear upcoming versus past navigation, result count, image-led results, pagination, and designed empty/error states.
- Event Details: breadcrumb, image, date/time/location, summary, highlights, entry/ticket options, share and calendar actions, and clear booking hierarchy.
- Past Events: archive filters, visible past status, date/location metadata, recaps and gallery access; never imply booking is available.
- Past Event Details: completed-event badge, recap, accessible photo gallery, highlights, and a route back to upcoming events.
- Login and Sign Up: separate route-specific forms with visible labels, autofill-friendly fields, show-password control, Google access, errors and success guidance, plus a home link.
- Profile Dashboard: profile summary, editable name/phone/bio, save/cancel feedback, booked-event list, and a cancellation confirmation design. Avoid invented analytics.
- API Documentation: compact brand header, endpoint navigation, readable request/response panels, copy controls, and code using the repository's OpenAPI contract. Contract examples are not proof of implemented backend behavior.

Use clearly labelled sample content for design previews; never invent endorsements, verified-host claims, live scarcity, contact details, or production statistics. Responsive layouts collapse below 768px with 44px minimum touch targets and no horizontal page overflow.

## 1. Visual Theme & Atmosphere

This is a separate homepage direction inspired by GoArta's existing AI Itinerary screen. It feels like a calm Goan sunset turning into an evening by the sea: immersive, playful, softly cinematic, and approachable. Density is 4/10, variance 6/10, and motion 6/10. Preserve the first editorial Stitch homepage unchanged.

## 2. Color Palette & Roles

- **Dusk Indigo** (#353C82) — Upper environmental background and deep structural surface.
- **Sunset Coral** (#D78068) — Lower environmental background blended softly into dusk; never used as a neon gradient.
- **Night Coast** (#111A4B) — Footer, deep contrast panels, and primary text on light surfaces.
- **Sea-Foam Glass** (rgba(255,255,255,0.16)) — Frosted navigation and floating panels.
- **Shell White** (#FFF9F1) — Primary text over the sunset and light content surfaces.
- **Warm Sand** (#C58B63) — The single functional accent for CTA fills, focus rings, and active states.

The indigo-to-coral blend is environmental scenery rather than button decoration. Do not use purple glow, neon blue, or gradient text.

## 3. Typography Rules

- **Display:** Outfit, 650–700 weight, tight tracking, controlled `clamp()` scale.
- **Body:** Outfit, 400–500 weight, relaxed line height, maximum 65 characters.
- **Mono:** JetBrains Mono for dates and event metadata.
- **Banned:** Inter, generic serif faces, glowing text, and oversized centered copy blocks.

## 4. Component Stylings

- **Navigation:** Rounded frosted-glass capsule with a thin white translucent border; desktop links remain simple and mobile uses a 44px menu control.
- **Buttons:** Fully rounded pills. Primary uses Warm Sand with Night Coast text; active state translates down 1px. No outer glow.
- **Cards:** Large soft rectangles with 1.5–2rem corners, translucent white surfaces, thin white borders, and very restrained blur. Use an asymmetric feature card plus horizontal event previews.
- **Inputs:** Capsule shape matching the itinerary prompt, visible labels where applicable, high contrast, and a single Warm Sand focus ring.
- **Images:** Rounded editorial frames with coastal Goan imagery; never obscure cultural subjects with text overlays.
- **States:** Layout-matched glass skeletons for loading, composed recovery panels for errors, and useful empty states.

## 5. Layout Principles

- Use a 12-column grid inside a 1400px maximum container.
- Build a left-aligned split hero: brand story and one CTA on the left, stylized sunset coast and Goan cultural collage on the right.
- Reuse the AI page's soft capsule and rounded-panel language without turning the homepage into a chat screen.
- Use exactly one primary hero CTA: **Explore Goa**.
- Events use one featured card with two offset supporting previews, never three identical cards.
- The AI itinerary teaser uses a wide frosted panel with a prompt-like sample field and **Plan my trip** action.
- The cultural mission is one calm, readable paragraph beneath a simple **Why GoArta** heading. Do not divide it into Ethos, Geography, Integrity, numbered pillars, or academic labels.
- Every element owns its own spatial zone; no overlapping text.

## 6. Responsive Rules

- Collapse to one column below 768px with imagery placed after hero copy.
- No horizontal page scrolling.
- Keep text at least 1rem and all targets at least 44px.
- Reduce blur and continuous animation on smaller devices.
- Use `min-height: 100dvh` for immersive sections.

## 7. Motion & Interaction

- Use stiffness 100 and damping 20 for spring-like component responses.
- Clouds, palms, or small coastal elements may float slowly using transform and opacity only.
- Stagger event preview reveals; never animate layout dimensions.
- Respect reduced motion and make all perpetual animation optional.

## 8. Anti-Patterns (Banned)

- Do not replace or edit the existing editorial homepage screen.
- No emojis, pure black, neon or glow, generic travel blue, gradient text, or custom cursor.
- No centered hero, three equal cards, text/image overlap, fake statistics, placeholder testimonials, or AI-copy clichés.
- No duplicated chat UI on the homepage; borrow its atmosphere and shape language only.
- No three-part mission framework or labels such as Ethos, Geography, or Integrity.
