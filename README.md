# GaadiCheck — Fix My Itch MVP 1

**Problem (Razorpay Fix My Itch, Top-10 #1):** first-time used-car buyers can't verify a car's history, condition, or future maintenance costs, so they overpay or buy a money pit.

**What it does:** enter car age, km driven, asking price, price when new, owners, fuel, service-history completeness, accident/insurance flags and your yearly driving. You get:

- **Condition-risk score 0–100** with plain-language reasons and point values
- **Fair-price band** vs the asking price, with the depreciation maths shown
- **5-year maintenance + running forecast** by year (routine service, wear, expected repairs, fuel/energy, insurance) with shown maths, visualised as live Three.js 3D bars (height = cost, colour = cost climb)
- **Pre-purchase inspection checklist** — tickable, adapts to accident/claim/service/fuel flags, printable
- Sample car preloaded; clean/risky presets to compare

## Honest limits
- **No real history database.** GaadiCheck cannot check RTO, insurance, loan, accident or odometer records. It only reasons over what you type — if the seller hides something and you don't flag it, the score won't know.
- **Estimates only.** Costs use stated assumptions (fuel prices, mileage, inflation, repair expectation) shown in the maths. Real bills vary by city, model, mechanic and luck.
- **Not a substitute for inspection.** An independent mechanic's check before paying is still essential.

## Run
Open `index.html` in a browser (Three.js loads from CDN). No build step.

## Tests
`node --test tests/logic.test.js` — 7 tests over the pure maths in `logic.js` (risk ordering, forecast arithmetic, fair band, checklist adaptation, input clamping).

## Files
`index.html` · `styles.css` · `app.js` (UI + Three.js) · `logic.js` (pure maths, browser + Node) · `tests/logic.test.js` · `DESIGN_NOTES.md`
