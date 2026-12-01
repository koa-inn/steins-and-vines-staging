---
phase: 102-live-data-exposure-and-checkout-money-fixes
plan: 06
subsystem: checkout
tags: [checkout, promo, order-limits, middleware]
requires: [102-03, 102-04, 102-05]
provides:
  - server quantity check reads lib/order-limits (D-03)
  - server-authoritative FIRSTBATCH line discounts, kits only (D-05)
key-files:
  modified: [zoho-middleware/routes/checkout.js]
  created:
    - zoho-middleware/__tests__/checkout-qty-limit-102.test.js
    - zoho-middleware/__tests__/checkout-promo-scope-102.test.js
requirements: [D-03, D-05]
duration: ~15min
completed: 2026-12-01
---

# Phase 102 Plan 06: Server promo scope and shared quantity limit Summary

/api/checkout now validates quantity through the shared order-limits module and, under a valid FIRSTBATCH, sets line discounts itself (kit lines get exactly 20%, all others 0).

## Commits
- 7f00159d refactor(102-06): checkout quantity check uses shared order limits (D-03) — FIRST 102-06 commit; its parent 6405d285 is the release boundary for 102-07.
- 92651bb5 fix(102-06): server decides FIRSTBATCH line discounts, kits only (D-05)

## RED evidence
- Task 1: spy assertion "the route calls the shared isServerLineQtyValid" failed (spy never called); boundary cases already passed (behaviour unchanged by design).
- Task 2: 5 of 7 cases failed before the fix: ingredient/service lines kept the client 20%, kit with discount 90 got "90%", kit with discount ""/0/none got no discount, ingredient-only and take-home-kit carts still discounted/burned.

## Implementation
- `isKitLine` / `hasKitLine` in runCheckout; FIRSTBATCH block only entered when hasKitLine (no lock, no discount, no burn without a kit). The Maker's Fee kit count reuses isKitLine (same result as before).
- With promoDiscount > 0 every body.items line gets a numeric discount (promo % for kits, 0 otherwise); logs "Promo not applicable to non-kit line" for overridden non-kit discounts. No-promo strip unchanged. checkout-helpers.js unchanged.

## Deviations from Plan
- The plan's test note says `require('../lib/order-limits').SERVER_MAX_LINE_QTY`; the constant is exported as `ORDER_LIMITS.SERVER_MAX_LINE_QTY`, so the test asserts that path. No behaviour impact.

## Known limit
The single-cart submit sends no cart_key, so the server cannot tell a take-home kit-purchase line from a ferment kit there. The client never sends promo_code for such a cart (promo box hidden without a 'kit' line, per 102-05). Dual-cart checkouts with cart_key 'sv-cart-ingredients' are excluded server-side. A hand-crafted request mixing a take-home kit under a single-cart submit with FIRSTBATCH would still discount it (only the 20% the promo allows).

## Release order (T-102-30)
102-05 client must ship and the cache window elapse before this server commit; an old cached client sending a promo-discounted ingredient line gets a higher server total and the order is voided, not lost.

## Test results (Node 24)
- Middleware: 324 suites / 4472 tests passed, 0 failed; lint clean.
- Frontend: 277 suites / 3841 tests passed, 0 failed; lint clean.
- No existing tests modified; `npm run build` not run.

## Self-Check: PASSED
