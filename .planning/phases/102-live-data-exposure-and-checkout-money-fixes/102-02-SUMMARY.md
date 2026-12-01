---
phase: 102-live-data-exposure-and-checkout-money-fixes
plan: 02
subsystem: middleware-auth
tags: [security, auth, express, d-02]
requires: ["102-01"]
provides: ["credential guard on GET /api/kiosk/recipe-quote and /api/kiosk/sale/status"]
affects: [zoho-middleware/server.js]
key-files:
  created:
    - zoho-middleware/__tests__/credentialed-get-routes-102.test.js
    - .planning/todos/pending/kiosk-products-public-read.md
  modified:
    - zoho-middleware/server.js
decisions:
  - "Guard mounted in server.js (next to PII_GET_ROUTES) not in handlers, so 17 existing handler-level tests that call with headers {} stay untouched"
metrics:
  tasks: 2
  completed: 2026-12-01
requirements: [D-02]
---

# Phase 102 Plan 02: Credentialed GET routes Summary

recipe-quote and sale/status GETs now require a legacy key, kiosk device token or staff session via `authTiers.requireTiers(['legacy','device','session'])`, mounted in server.js as `CREDENTIALED_GET_ROUTES` before the route modules.

## Commits
- 971e33de: fix(102-02): require a credential on recipe-quote and sale/status GETs (D-02)
- docs commit: todo for /api/kiosk/products (see git log)

## TDD
RED run (before the server.js change): 4 of 9 failed on status assertions: recipe-quote no credential got 400 not 401, wrong api key 400 not 401, wrong device token 400 not 403, sale/status no credential got 200 not 401. GREEN: 9/9 pass.

## Test results
- zoho-middleware: 317 suites, 4403 tests passed; lint clean
- frontend: 271 suites, 3736 tests passed; lint clean
- No frontend source changed, so `npm run build` was not run.

## D-02 GET-route audit

| Route | File:line | Check | Data returned | Outcome |
|---|---|---|---|---|
| GET /api/kiosk/recipe-quote | pos-recipe.js:274 | none in handler; now server.js requireTiers legacy/device/session | recipe formula (item ids, qty, rates) | fixed here |
| GET /api/kiosk/sale/status | pos.js:1453 | none in handler; now server.js guard | Helcim transaction id + card type | fixed here |
| GET /api/pos/status | pos.js:1483 | none | terminal-enabled and token-set booleans only | safe |
| GET /api/orders/recent | pos.js:2904 | requireTiers legacy/session | recent orders | safe |
| GET /api/admin/inventory-ledger | pos.js:2976 | requireTiers legacy/session | ledger | safe |
| GET /api/kiosk/salesorders | pos.js:3015 | requireTiers legacy/device/session | sales orders | safe |
| GET /api/kiosk/salesorder-due | pos.js:3277 | requireTiers legacy/device/session | due orders | safe |
| GET /api/batch/search-invoices | pos.js:3773 | requireTiers legacy/session | invoices | safe |
| GET /api/batch/link-candidates | pos.js:3837 | requireTiers legacy/session | candidates | safe |
| GET /api/batch/customer-by-number | pos.js:4082 | requireTiers legacy/session | customer | safe |
| GET /api/batch/scan-invoices | pos.js:4199 | requireTiers legacy/session | invoices | safe |
| GET /api/contacts/search | pos.js:4538 | requireTiers legacy/device/session | contacts | safe |
| GET /api/batch/public/:id | pos.js:5267 | per-batch token (Phase 82 D-13/D-14) | batch public view | safe by design |
| GET /api/kiosk/salesorder/:id | pos.js:5479 | requireTiers legacy/device/session | sales order | safe |
| GET /api/recipes | recipes.js:396 | isRecipeStaff; anonymous gets active-only toPublicRecipe | projection | safe by design |
| GET /api/recipes/:id | recipes.js:466 | isRecipeStaff; anonymous gets projection, non-active 404 | projection | safe by design |
| GET /api/recipes/:id/availability | recipes.js:532 | requireTiers legacy/device/session | availability | safe |
| GET /api/products | catalog.js:393 | public by design | catalog | safe by design (fields fixed by 102-01) |
| GET /api/services | catalog.js:526 | public by design | catalog | safe by design (fields fixed by 102-01) |
| GET /api/ingredients | catalog.js:776 | public by design | catalog | safe by design (fields fixed by 102-01) |
| GET /api/kiosk/products | catalog.js:1027 | ?bust=1 gated; normal read public | whole sellable list, raw custom_fields incl. Internal Only, no cost fields | owner decision (todo kiosk-products-public-read.md) |
| GET /api/snapshot | catalog.js:1111 | server.js PII_GET_ROUTES legacy/session | snapshot | safe |
| GET /api/kiosk/past-sales/ledger | kiosk-history.js:181 | gate() requireTiers legacy/device/session | ledger | safe |
| GET /api/kiosk/past-sales/range | kiosk-history.js:278 | gate() | sales | safe |
| GET /api/kiosk/past-sales/customer | kiosk-history.js:367 | gate() | sales | safe |
| GET /api/kiosk/past-sales/invoice/:id | kiosk-history.js:411 | gate() | invoice | safe |

The grep of `router.get` in the five files matched this table exactly (26 routes); no extra routes found. Checks for the "safe" rows were taken from the plan's audit table, which was verified against the grep for route presence and line numbers, not re-read handler by handler.

## Deviations from Plan
None. The plan's cross-reference to the audit-table check column was trusted for handlers not re-read (noted above).

## Known Stubs
None.

## Self-Check: PASSED
