---
title: "GET /api/kiosk/products non-bust read is public and returns the whole sellable list with raw custom_fields"
status: pending
created: 2026-12-01
source: Phase 102 D-02 audit
area: middleware / security
priority: medium
---

## What

The normal (no `?bust=1`) read of `GET /api/kiosk/products` (`zoho-middleware/routes/catalog.js` ~l.1027) is public.
It returns every item with rate > 0, including items hidden from the public site (Internal Only, consignment),
with raw `custom_fields` including the `Internal Only` entry. It returns no cost fields (prod check: 0 `purchase_rate`).

The decision to keep it public is pinned by `zoho-middleware/__tests__/catalog-bust-auth.test.js:165`
("normal read (no bust) stays public"), so Phase 102 did not change it.

## Options

a. Gate it with `authTiers.requireTiers(['legacy','device','session'])`. `js/kiosk-core.js` ~L1061 already sends
   credentials on this call, so the kiosk keeps working. Needs the owner's OK to change the
   `catalog-bust-auth.test.js:165` test, which project rules forbid editing otherwise.
b. Keep it public and project the response like Phase 102 D-01 (drop `custom_fields` and any hidden-item entries).

## Decision needed

Owner picks (a) or (b).
