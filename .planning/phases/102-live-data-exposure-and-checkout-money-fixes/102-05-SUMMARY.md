---
phase: 102-live-data-exposure-and-checkout-money-fixes
plan: 05
subsystem: checkout / cart
tags: [checkout, promo, milling, bookings, payment-reference, D-05, D-06, D-07, D-08]
requires: [102-03, 102-04]
provides:
  - checkoutLineType / isPromoEligibleLine (FIRSTBATCH only on 'kit' lines)
  - milling billed on the ingredient leg of a dual-cart checkout
  - no /api/bookings call for ingredient-only orders
  - bind_reference + invoice_number plumbing for the Helcim payment reference
key-files:
  created:
    - tests/frontend/checkout-promo-scope-102.test.js
    - tests/frontend/checkout-milling-booking-102.test.js
    - tests/frontend/checkout-payment-reference-102.test.js
  modified:
    - js/modules/11-cart.js
    - js/modules/12-checkout.js
    - js/modules/15-hops.js
    - js/main.js, js/main.min.js, js/modules/15-hops.min.js (built)
    - stamped public pages (build only), including reservation.html
requirements-completed: [D-05, D-06, D-07, D-08]
metrics:
  completed: 2026-12-01
---

# Phase 102 Plan 05: Client money fixes Summary

The checkout now discounts only `kit` lines under FIRSTBATCH, bills milling on the ingredient order, skips the booking call for ingredient-only orders, and sends the server-bound payment reference with every `/api/checkout` request.

## Commits

- 6435b5ba fix(102-05): FIRSTBATCH applies to ferment kits only on the client (D-05)
- c6476f7e fix(102-05): milling on the ingredient order, no booking for ingredient-only orders (D-06, D-07)
- 3dfdb797 fix(102-05): send the bound payment reference (D-08)
- f00ebf77 build(102-05): rebuild bundles

## RED evidence

- Task 1: 9 of 10 new tests failed on behaviour (missing checkoutLineType/isPromoEligibleLine, Subtotal $88.00 instead of $90.00 because the ingredient line was discounted, kit-purchase discounted to $120 instead of $130, promo box shown for ingredient-only and kit-purchase-only carts, missing source lines); only the "box shown with a kit" case passed as intended. The charge test fixture initially lacked `#payment-section` and `ga4BeginCheckout` (test setup, fixed before GREEN) so its RED was confirmed via the same ingredient-discount arithmetic as the rendered-total cases.
- Task 2: 2 of 5 failed on assertions: milling line sat on the ferment body and not the ingredient body; ingredient-only submit POSTed `/api/bookings`. The 3 pinned-behaviour cases (no milling, kit booking, Walk-in skip) passed.
- Task 3: 5 of 5 failed: no `bind_reference`, no `invoice_number` on checkout bodies (single and both dual legs), `invoiceNumber` state absent.

## Results

- Frontend: 277 suites / 3841 tests, 0 failures (baseline 274 / 3821 + 20 new). Lint clean.
- Middleware: 322 suites / 4459 tests, 0 failures. Lint clean.
- `npm run build` run once; main.js and main.min.js contain `bind_reference`.
- Existing tests unmodified.

## Deviations from Plan

1. **[Rule 1] Reference not cleared on retry paths.** The plan said to clear the reference at every `_helcimCheckoutToken` reset. Two of those resets (single-cart checkout error catch, dual-cart error callback) deliberately keep `_helcimTransactionId` so a retry reuses the same charged payment; clearing the reference there would make the retry send no `invoice_number` and fall through the server's legacy path. The reference is cleared wherever the transaction id is cleared (bfcache restore, ABORTED, both success paths) and in both initialize `.catch` blocks.
2. **Test-only exports added** to 12-checkout.js: `checkoutLineType`, `isPromoEligibleLine`, `submitDualCart`, `_setMillingForTest`, and `invoiceNumber` in `_getPaymentStateForTest`.
3. **Promo widget item source:** `renderPromoWidget` mirrors `renderReservationItems` (ferment cart in dual mode, else active cart with all-carts fallback) when deciding whether any promo-eligible line exists.
4. **reservation.html** was re-stamped by the build (it is in package.json stamp:pages though not in the plan files list) and committed with the build.
5. Build also re-stamped admin.html, kiosk.html, brewpad.html, js/admin.js, js/admin.min.js (stamp-only diffs verified); restored, not committed, as in 102-04.
6. Two source-grep assertions (11-cart item_type line, 15-hops `_activeCartTab`) stand in for behaviour tests because those modules run in the browser bundle scope; flagged as weaker coverage.

## Known Stubs

None.

## Self-Check: PASSED

Files and commits verified present; working tree clean after the build commit; STATE.md and ROADMAP.md untouched.
