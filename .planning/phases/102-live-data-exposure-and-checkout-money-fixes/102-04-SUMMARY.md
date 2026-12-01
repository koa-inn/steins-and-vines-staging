---
phase: 102-live-data-exposure-and-checkout-money-fixes
plan: 04
subsystem: checkout / cart
tags: [order-limits, checkout, cart, hops, D-03, D-04]
requires: [102-03]
provides:
  - js/lib/order-limits.js (+ verbatim server mirror zoho-middleware/lib/order-limits.js with isServerLineQtyValid)
  - cart getLineQtyLimit / isLooseWeightUnit
  - findLineOverLimit pre-payment guard on both submit paths
affects: [102-06 (switches routes/checkout.js to the mirror)]
key-files:
  created:
    - js/lib/order-limits.js
    - zoho-middleware/lib/order-limits.js
    - tests/frontend/order-limits-parity-102.test.js
    - tests/frontend/cart-gram-packs-102.test.js
    - tests/frontend/checkout-qty-guard-102.test.js
  modified:
    - package.json
    - js/modules/11-cart.js
    - js/modules/12-checkout.js
    - js/modules/15-hops.js
    - js/modules/16-catalog-subpage.js
    - js/main.js, js/main.min.js, js/modules/15-hops.min.js, js/modules/16-catalog-subpage.min.js (built)
metrics:
  completed: 2026-12-01
---

# Phase 102 Plan 04: Order limits and gram packs Summary

One shared per-line limit definition (count max 100, kg max min(15, stock), server max 100) with a parity-tested server mirror, gram items sold as whole packs, and a pre-payment guard so the site never charges a card for a line `/api/checkout` would reject.

## A-1 sign-off data: live g-unit items (stop condition checked, not tripped)

Live feed GET /api/ingredients on 2026-12-01 (212 items). Items with unit `g`:

| Name | Unit | Rate |
|------|------|------|
| Amarillo-100g | g | 9 |
| Amarillo-500g | g | 41 |
| Nugget-100g | g | 6 |
| Nugget-500g | g | 27 |
| UK Fuggle-100g | g | 7.5 |
| UK Fuggle-500g | g | 34 |

All six are named packs priced per pack (none under $1, all carry a pack size). The 8-item snapshot additionally listed Mosaic-100g ($10) and Mosaic-500g ($45), which are no longer on the live feed. A-1 holds on live data.

## Commits

- 2c375c53 feat(102-04): shared per-line order limits (D-03)
- da5a3fbb fix(102-04): gram packs as whole units, count lines capped at 100 (D-03, D-04)
- f097dd7e fix(102-04): pre-payment limit guard and loose-weight call sites (D-03, D-04)
- 0bd818a3 build(102-04): rebuild bundles

## RED evidence

- Task 1: with empty modules the parity test failed on `ORDER_LIMITS` being undefined (assertion/TypeError on behaviour), then 61/61 passed after the implementation.
- Task 2: 12 of 14 new tests failed (hasWeightConfig('g') true, getLineQtyLimit missing, kit qty 150 stored as 150, badge counted 1); the 2 pinned-behaviour tests (isWeightUnit('g'), getEffectiveMax Infinity) passed as intended.
- Task 3: 7 of 10 failed: findLineOverLimit missing and over-limit carts still reached `/api/payment/initialize` (no toast). The 3 within-limits tests passed.

## Results

- Frontend: 274 suites / 3821 tests, 0 failures (baseline 3736 + 85 new). Lint clean (0 warnings).
- Middleware: 322 suites / 4459 tests, 0 failures (unchanged by this plan beyond the new lib file, which has no middleware test of its own; it is covered by the frontend parity test). Lint clean.
- `npm run build` run once; main.js contains `function orderLimitMaxQty`.

## Deviations from Plan

1. **[Rule 1/3] 12-checkout.js uses `orderLimitIsLooseWeight` and a local `checkoutLineLimit()` instead of `isLooseWeightUnit` / `getLineQtyLimit` directly.** Existing checkout tests (checkout-disclosure, checkout-promo-totals) stub only `isWeightUnit`/`getEffectiveMax` globals and cannot be edited; calling the 11-cart helpers directly broke 8 of their tests. `checkoutLineLimit` calls `getLineQtyLimit` when defined (always, in the browser bundle) and falls back to `getEffectiveMax`.
2. **[Rule 1] Checkout ingredient price label.** `isWeightedPrice` (12-checkout.js) appended "/g" for g items, which would read "$9.00/g" for a pack; it now uses the loose-weight test (kg only). Not named in the plan but required for D-04 correctness.
3. **getLineQtyLimit for kg** honours fractional stock (3.85) per the plan behaviour list, instead of the plan formula `min(getEffectiveMax, ...)` which would truncate to 3 (getEffectiveMax parseInts stock). getEffectiveMax is unchanged; kg still returns 0 when getEffectiveMax is 0.
4. **Guard stock rule:** `findLineOverLimit` passes stock only for ingredient and service lines (as getLineQtyLimit does), not for every non-kit type as the plan text says, so a kit-purchase line carrying an `available` count cannot false-block.
5. **Guard is skipped once `_helcimTransactionId` is set** (re-entry after the card is charged) so a charged customer is never blocked mid-flow. It runs before the payment-enabled branch rather than inside it, so it also covers payment-disabled/kiosk submits.
6. `setupReservationFormForTest` test-only export added to 12-checkout.js to drive the submit handler; `hasWeightConfig`, `isLooseWeightUnit`, `getLineQtyLimit`, `updateReservationBar` added to the 11-cart.js test exports.
7. Math.min cap via `orderLimitMaxQty` also applied to `renderWeightControlCompact` (second copy of the same non-kg max line), not only `renderWeightControl`.
8. Build stamp side effects: admin.html, kiosk.html, brewpad.html, js/admin.js and js/admin.min.js were re-stamped by the build (stamp-only diffs verified) and restored. All other stamped pages are in the plan list. No extra files committed.

## Notes for the owner

- On subpages (16-catalog-subpage.js), g packs now show the stock badge ("In Stock: N g") because they are no longer treated as weight items; the unit label reads as grams, not packs. Cosmetic; flagging for the 102-07 sign-off.
- The `/api/checkout` validator itself is untouched (switches to `isServerLineQtyValid` in 102-06).

## Self-Check: PASSED

Files and commits verified present; working tree clean after the build commit; STATE.md and ROADMAP.md untouched.
