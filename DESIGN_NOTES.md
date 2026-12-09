# GaadiCheck — design notes

Palette (own, per brief): asphalt charcoal `#14171a / #1b1f23 / #20262b`, signal amber `#f5a623 / #ffc95c`, teal `#1fc8b4`, off-white `#f4f1e8`, red only for high risk. Type: Archivo (display) + Inter (body) + JetBrains Mono (labels, maths, numbers).

## References inspected (web search + page fetch, 9 Dec 2026)
Honest method note: references were inspected via search results and fetched page text describing the galleries/styles, not a live visual browser session.

1. **godly.website** (via search) — dark, confident product pages where one saturated accent lights a near-black field and the product/data module sits inside the hero, not below marketing copy.
   - Adapted: amber as the single loud signal on asphalt; live score/forecast visible from the first screen.
   - Not copied: no layout, imagery or copy from any listed site.
2. **dark.design / dark-mode design galleries** (via search; Relay Prism + Moss Board style pages fetched) — calm charcoal surfaces, small uppercase mono labels, amber used sparingly as a product colour, hairline borders instead of shadows.
   - Adapted: mono eyebrows, hairline panel borders, amber reserved for risk/price signals, teal for positive/fair.
   - Not copied: their spectrum gradients, serif headlines, route diagrams, checkerboard.
3. **land-book.com** (gallery + design-system page fetched) — large tight display type, pill-shaped interactive elements, dotted-grid canvas behind interactive areas, generous section rhythm, asymmetric hero (copy left, product card right).
   - Adapted: dotted-grid background texture, pill presets/buttons, asymmetric hero with the input panel as the product card.
   - Not copied: warm off-white canvas (inverted to asphalt for a night-road feel), gallery/testimonial patterns.
4. **onepagelove.com** (via search) — single-scroll story: problem → tool → proof → action, each band earning the next.
   - Adapted: one page flow — verdict → reasons → fair price → 5-year cost → printable checklist → limits.
   - Not copied: any template structure or section design.
5. **minimal.gallery** (via search) — restraint test: fewer colours, more space, one type hierarchy doing the work; remove until it breaks.
   - Adapted: only two accent colours, no stock photos, no decorative illustration; density lives in the data cards, air around them.
   - Not copied: light minimal aesthetic (wrong mood for a car-at-night inspection tool).
6. **Automotive dark templates surfaced in search** (Grand Tour style page) — near-black automotive pages, amber horizon glow, mono spec labels.
   - Adapted: amber horizon glow in the background gradient + dashed road-line motif at the top.
   - Not copied: script type, luxury showroom layout, champagne palette.

## Background study
References use: (a) near-black field + one coloured glow (godly/dark galleries), (b) dotted grid for workspace feel (land-book), (c) dusk/amber horizon (automotive). GaadiCheck rebuilds that quality from its own scene: asphalt gradient + amber glow top-right + teal glow left + faint dotted grid + dashed centre-line road strip. No reference asset used. Contrast checked by construction: body text `#f4f1e8` / muted `#b9c0c6` on `#14171a`–`#20262b` panels.

## 3D
Meaningful only: five Three.js bars = five yearly total costs (height = cost, colour teal→amber→red as cost climbs), updating live with inputs. Canvas buffer sized from the canvas element itself; pauses off-screen (IntersectionObserver); `prefers-reduced-motion` renders static final heights; HTML labels under the canvas carry exact values so the chart is readable without WebGL interpretation.

## Fingerprint vs sibling MVPs
Asphalt/amber/teal + Archivo black display + road-dash motif + gauge/band/bars data shapes. Distinct from a generic centred-container + proof-strip template: asymmetric hero, instrument-panel cards, mono maths blocks.
