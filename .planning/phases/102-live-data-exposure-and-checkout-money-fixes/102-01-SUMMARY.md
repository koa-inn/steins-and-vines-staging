---
phase: 102-live-data-exposure-and-checkout-money-fixes
plan: 01
subsystem: api
tags: [express, catalog, allowlist, data-exposure, zoho]
requires: []
provides:
  - "lib/public-catalog.js allowlist projection (PUBLIC_FIELDS, PUBLIC_CF_KEYS, FORBIDDEN_KEYS, cfKey, projectPublicItem(s))"
  - "Unauthenticated /api/ingredients, /api/products, /api/services return only allowlisted fields on every serving path"
affects: [102-07 staging visual check, BrewPad/admin recipe costing (unchanged, credentialed)]
tech-stack:
  added: []
  patterns: ["allowlist projection at the response boundary; caches keep full objects"]
key-files:
  created:
    - zoho-middleware/lib/public-catalog.js
    - zoho-middleware/__tests__/public-catalog-102.test.js
    - zoho-middleware/__tests__/catalog-public-projection-102.test.js
  modified:
    - zoho-middleware/routes/catalog.js
key-decisions:
  - "Full objects only when authTiers.allowKiosk(resolveTier(req)); resolveTier failure fails closed to the public shape"
  - "Projection is applied BEFORE ledger.overlayStock (overlay only touches item_id/stock_on_hand, both allowlisted), on a new array, so caches and _kitItemIds keep the full objects"
requirements-completed: [D-01]
duration: ~35min
completed: 2026-12-01
---

# Phase 102 Plan 01: Public catalogue allowlist Summary

Allowlist projection (lib/public-catalog.js) on all public serving paths of the three catalogue feeds, removing purchase_rate, vendor/account names, reorder levels and Internal Only data from unauthenticated responses while caches and credentialed callers keep full objects.

## Commits
- 3789a74c feat(102-01): public catalogue allowlist module (D-01)
- 0a08880c fix(102-01): allowlist public catalogue feeds (D-01)

## RED evidence
- Task 1: with an empty module, 8 of 9 tests failed on assertions (e.g. `Expected: "function" Received: "undefined"` for projectPublicItem).
- Task 2: before wiring catalog.js, 18 of 22 route tests failed with `Expected substring: not "\"purchase_rate\""` (the unauthenticated paths still leaked); the legacy-tier and kiosk-unprojected tests passed, as expected.

## Live feed key names (production, names and counts only, no values)
Envelope on all three: `{source, items}`. Counts: ingredients 212 items, products 261, services 9.

Ingredients top-level keys of note (all 212 unless stated): purchase_rate, purchase_description, purchase_account_id/name, account_id/name, vendor_name, reorder_level (211), image_name, cf_internal_only (+_formatted/_unformatted), plus public ones: item_id, name, sku, unit, rate, stock_on_hand, description, brand, manufacturer, cf_type (193), cf_subcategory (173), millable, tax_id, tax_name, tax_percentage, sales_tax_rule_id, and hop-axis cf_* keys (46). Many other Zoho-native keys (item_name, status, upc, ean, dimensions, attribute_*, tags, etc.) are not read by public code and are now dropped.
Ingredients custom_fields labels (counts): Type 193, Tasting Notes 104, Favorite 212, Millable 212, Internal Only 212, Subcategory 173, Alpha Acid 46, Origin 46, Citrus 46, Tropical 46, Floral 46, Spicy 46, Pine 46, Herbal 46.
Products custom_fields labels: Type 261, Subcategory 250, Tasting Notes 246, Favorite 261, ABV 241, Batch Size (L) 261, Time 252, Millable 115, Internal Only 253, Body 217, Oak 215, Sweetness 220, Origin 18. Products also carry vendor_id and vendor_name (261).
Services: no custom_fields; same sensitive purchase/account/vendor keys on all 9.

Every live custom-field label maps (via cfKey) to a key already in the candidate allowlist or to Internal Only (dropped); no candidate additions were needed.

## Final allowlists
- PUBLIC_CF_KEYS: type, subcategory, tasting_notes, favorite, featured, pricing_from, tint, available, abv, time, batch_size_(l), body, oak, sweetness, origin, millable, alpha_acid, citrus, tropical, floral, spicy, pine, herbal
- PUBLIC_FIELDS.ingredients: item_id, name, sku, unit, rate, price_per_unit, stock, stock_on_hand, description, sales_description, category, category_name, tax_id, tax_name, tax_percentage, sales_tax_rule_id, max_order_qty, cf_type, cf_subcategory, millable, low_amount, high_amount, step, source, custom_fields
- PUBLIC_FIELDS.products: item_id, name, sku, unit, rate, stock, stock_on_hand, description, sales_description, brand, manufacturer, discount, _zoho_category, category_name, tax_id, tax_name, tax_percentage, sales_tax_rule_id, max_order_qty, cf_type, cf_subcategory, retail_kit, retail_instore, batch_size_liters, millable, source, custom_fields
- PUBLIC_FIELDS.services: item_id, name, sku, item_code, unit, rate, price, stock, stock_on_hand, description, discount, tax_id, tax_name, tax_percentage, sales_tax_rule_id, source

## Verification
- Middleware suite (Node 24): 318 suites, 4425 tests, all passed; middleware lint clean.
- Frontend suite: 271 suites, 3736 tests, all passed; frontend lint clean.
- New tests: 9 (module) + 22 (routes: 7 products paths + legacy, 8 ingredients paths + legacy, 3 services paths + legacy, kiosk-unprojected). Existing tests unchanged.

## Deviations from Plan
None. One implementation note: serving handlers were split into named functions (serveProducts, serveServices) so the tier is resolved once before the existing logic; behaviour is otherwise unchanged. No `npm run build` was needed (no js/modules changes).

## Known Stubs
None.

## Notes for follow-up
- Public pages' visual check on staging is covered by plan 102-07.
- Public image_name is dropped; the grep found no public reader, but plan 102-07 staging check should confirm product images still render.

## Self-Check: PASSED
