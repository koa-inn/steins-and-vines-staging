---
title: "Retire unbound checkout payment paths (legacy / unreadable transactions still voidable and bookable)"
status: pending
created: 2026-12-01
source: Phase 102-03 (D-08) residual risk
area: middleware / money path / security
priority: medium
---

## What

Phase 102-03 binds a server-minted `WEB-<16 hex>` reference at `/api/payment/initialize`
(opt-in `bind_reference`) and gates `/api/checkout` on it. Existing tests pin some
behaviour, so two residual paths were kept for compatibility:

1. Unbound `/api/payment/initialize` calls (no `bind_reference`) are still allowed
   (`checkout.test.js` L493 pins `initializeCheckout(112.50, 'CAD')`).
2. Transactions classified `legacy` (no reference on the Helcim readback) or
   `unverifiable` (readback failed or no readback function) are still voided on reject
   and can still be attached to an order when the captured amount covers it. Pinned by
   `money-path.test.js` Test 5a, `checkout-route.test.js` L544 (and L182-190),
   `checkout-captured-amount.test.js` L330.

## Proposed retirement

After the bound client (102-05 Task 3) has been live on prod for about a week:

- Require `bind_reference` at initialize.
- Treat `legacy` / `unverifiable` as no-void + staff alert, and refuse to book them.

Needs owner approval because it changes the four pinned tests above.
