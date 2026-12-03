# AgriProfit release verification

Verified 3 December 2026 (IST) against the supplied MVP requirements, order lifecycle and QA plan. Test orders, samples, users and reviews were kept in isolated databases. The final delivery rerun used live OpenRouteService estimates on the isolated MongoDB app.

| Check | Evidence |
| --- | --- |
| Q01 Role sign-in | Chromium signed in as farmer, wholesaler, delivery partner, hub manager and government buyer against the isolated MongoDB app. The lifecycle suite also verified private operations access and admin persistence after restart. |
| Q02 Access control | Public privileged signup, unauthorized order reads, role changes, public admin profile reads and non-admin operations reads were rejected. Public profiles and unclaimed delivery jobs withheld private receiving details. |
| Q03 Stock reservations | Competing buyer requests for more than remaining stock resolved to one successful reservation and one conflict. Cancellation restored stock. |
| Q04 Optimization | The seeded comparison returned ₹25,500 via hub and ₹23,500 for the best direct route. Excess quantity returned no route. Order route options used the reserved quantity and original order price after the listing price changed. |
| Q05 Claiming a delivery | Concurrent claims from different drivers resulted in one assignment and one conflict. The driver browser advanced directly into My Jobs after acceptance. A pagination test verifies that jobs beyond the first page remain accessible. |
| Q06 Direct order | Browser completed listing, purchase, route choice, driver assignment, pickup, delivery and buyer receipt. The backend suite verified restart persistence. |
| Q07 Hub order | Browser completed first-mile pickup and delivery, shortage hold, reinspection, dispatch, last-mile delivery and government receipt. The API rejected premature and duplicate dispatch. |
| Q08 Reputation | Farmer, buyer and driver submitted ratings through the browser. The API rejected duplicate and ineligible ratings. |
| Q09 Government procurement | Browser completed an institutional order, checked analytics, published a requirement, and saw that requirement in the farmer workspace. |
| Q10 Samples | Browser exercised farmer decline, a new batch request, acceptance, dispatch, buyer approval and an order linked to that approved sample. The API confirmed approval alone created no order. |
| Q11 Responsive layouts | 28 authenticated route checks across the five roles at 320, 360, 390, 768, 1024 and 1440 pixels against the populated MongoDB app. No horizontal page overflow was detected. Hindi rendered and Marathi persisted across reload. |
| Q12 Accessibility | Axe returned no WCAG A/AA violations on eight representative mobile screens. The listing dialog was opened by keyboard, retained focus, closed on Escape and restored focus to its trigger. This was a targeted check across representative screens. |
| Q13 Source labels | Checked the dated MSAMB wholesale snapshot against its public report. Tests preserve the source, observation dates and historical cutoff. Live routing returned 212 km and 172 minutes for Nashik to Pune with district anchor coordinates. |
| Q14 Hosting | Production smoke covers the app shell, deep links, MongoDB health and authorization. The full write lifecycle was exercised on isolated MongoDB and SQLite. |
| Q15 Local fallback | Build and frontend tests plus the SQLite API and browser workflows passed with seeded roles. |

## Run the checked-in tests

```sh
npm ci
npm run build
npm test
npm run test:frontend
```

To repeat the backend lifecycle against MongoDB, set `AGRIPROFIT_QA_MONGODB_URI` to a disposable replica-set connection and run `node --test server/lifecycle.test.js`. The test creates a uniquely named test database and removes that database after the run. The test database name overrides the URI's default database.

## Production inputs

Routing uses the sensitive `OPENROUTESERVICE_API_KEY` Production variable and supported Maharashtra district anchors. Market prices use the bundled MSAMB snapshot. Government and hub actors use individually provisioned accounts. Payment settlement remains simulated by the MVP specification. QA exercised software records for simulated physical logistics and settlement.
