# Phase 102 Context: Live data exposure and checkout money fixes

**Written:** 2026-12-01 by the orchestrator from the 2026-11-28 audit and the owner's replies in that session. No discuss-phase was run; assumptions are marked and must be surfaced to the owner at sign-off.
**Source audit:** `.planning/research/ingredient-equipment-sales-and-recipe-builder-audit-2026-11-28.md` (sections "Live exposures", findings O1, O5, O7, O8, O9, O15).
**Related todo:** `.planning/todos/pending/checkout-reject-with-void-no-ownership-check.md` (priority high).

## Phase Boundary

In scope: close the public data exposures and fix the online-checkout money bugs listed below. Small, independent fixes.

Out of scope (Phase 106): stock check at order time, hidden low/out-of-stock items, pick list, ready-for-pickup email, "request an item", duplicate hops page, kiosk categories. Out of scope entirely: any recipe builder work, any change to kiosk recipe pricing logic.

## Verified facts (production, 2026-11-28 and 2026-12-01)

- `GET /api/ingredients` (public) returns raw Zoho item objects: `purchase_rate` on 212 of 212 items, plus `vendor_name`, `reorder_level`, `purchase_description`, `purchase_account_*`, `account_*`, `cf_internal_only*`. About 1.3 MB.
- `GET /api/products` (public) contains `purchase_rate` 261 times; `GET /api/services` 9 times.
- `GET /api/kiosk/products` contains no `purchase_rate` (0 occurrences).
- `content/zoho-snapshot.json` (committed, public) contains no `purchase_rate`.
- `GET /api/kiosk/recipe-quote?recipe_id=...` returned HTTP 200 with no credentials. Route: `zoho-middleware/routes/pos-recipe.js:274`. GET requests skip the global `/api` auth guard (`server.js:519-578`), so each GET must check access itself.
- BrewPad and the admin recipe editors read `purchase_rate` from the ingredient feed with staff credentials and `include_internal=1` (`js/brewpad.js` ~:6367-6390, :6727; `js/admin.js` ~:8578).

## Implementation Decisions

### D-01 Public catalogue feeds use an allowlist
- Public responses of `/api/ingredients`, `/api/products` and `/api/services` return only fields the public site reads. Use an allowlist projection, not a denylist, applied at the response boundary on every path (Redis hit, file fallback, stale copy, snapshot fallback, fresh refresh).
- The planner must derive the allowlist by grepping the public frontend (`js/modules/*.js`, `js/lib/*.js`, the standalone page scripts such as hops and catalogue subpages, and `reservation`/checkout code) for every item field read, and list it in the plan.
- Never present in an unauthenticated response: `purchase_rate`, `purchase_description`, `purchase_account_id`, `purchase_account_name`, `account_id`, `account_name`, `vendor_name`, `reorder_level`, `cf_internal_only*`, and the "Internal Only" custom field entry.
- `custom_fields` in public responses is limited to labels the public pages read (currently Type, Subcategory, Tasting Notes, Alpha Acid, Origin, the six hop flavour scores, Millable, Favorite; the planner confirms by grep).
- Caches keep the full objects: server-side pricing in `routes/checkout.js` and recipe pricing read the same caches and must keep working unchanged.
- Staff callers (session or legacy credential, and the kiosk device tier where it already has access) keep the full objects, including cost, so BrewPad and admin recipe costing are unaffected. Verify BrewPad still shows cost after the change.
- A regression test asserts that an unauthenticated response for each of the three feeds contains none of the forbidden keys anywhere in the JSON, including when served from each fallback path.

### D-02 Recipe quote requires a credential
- `GET /api/kiosk/recipe-quote` returns 401 without a valid kiosk device token, staff session or legacy API key, using the same helper pattern as `GET /api/recipes/:id/availability` (`routes/recipes.js:537`).
- Confirm the kiosk client sends its credential on this GET; if it does not, fix the client call in `js/kiosk-core.js` in the same plan so the kiosk keeps working.
- The planner audits every other GET route under `routes/pos*.js`, `routes/recipes.js`, `routes/catalog.js` and `routes/kiosk-history.js` for the same pattern (GET with no in-handler credential check returning non-public data) and either fixes them in this phase or lists them explicitly as checked and safe. Findings go in the plan, not silently skipped.

### D-03 No charge-then-void on quantity limits
- The website must never let a customer pay for a quantity the server will reject. One shared definition of the per-line limits; the client limit is never higher than the server limit.
- Target: count-unit items max 100 (unchanged); `kg` items max 15 or stock, whichever is lower (unchanged client rule, already under 100).
- Add a regression test that drives the client limit helper and the server validator from the same cases.

### D-04 Gram-unit items are packs (ASSUMPTION A-1)
- The owner said hops and similar items are pre-packed and grain is sold by weight. The live feed has 6 items with unit `g`; the audit found at least one is a pack priced per pack (a 100 g pack at $9).
- Decision: on the public site only `kg` items are loose weight (slider). Items with unit `g` are whole units, step 1, like `pcs`.
- The planner must list the 6 live `g` items (name, rate) in the plan from the snapshot or cached feed. If any is clearly priced per gram, stop and flag it rather than applying the rule to that item.
- A-1 must be shown to the owner at staging sign-off.

### D-05 FIRSTBATCH applies to kits only, enforced by the server
- The server computes the eligible discount from the lines it has priced (kit lines only) and ignores any client-sent discount amount beyond what it computes. Ingredient, equipment and service lines are never discounted by this code.
- Client: fix the `_item_type` / `item_type` mismatch (`js/modules/11-cart.js:168`, `12-checkout.js:885, 2051, 2131`), and make the hops page checkout link open the ingredient cart so the promo box does not show for ingredient-only carts.

### D-06 Milling is charged on the ingredient order
- In a mixed kit + ingredient checkout, the milling line goes on the ingredient order (`12-checkout.js:1509-1512`).

### D-07 No booking call for ingredient-only orders
- Ingredient-only orders do not call `/api/bookings` (`12-checkout.js:2125-2126`).

### D-08 Checkout can only void its own payment
- Follow `.planning/todos/pending/checkout-reject-with-void-no-ownership-check.md` in full; read it and `100-RESEARCH.md` Pitfall 1 before planning. Move the todo to `done/` when complete.

## Constraints (non-negotiable, from CLAUDE.md and project memory)

- Regression test first for every fix; one logical change per commit.
- Do NOT modify existing tests. If an existing test pins behaviour that a fix must change, stop and ask the owner.
- Before every commit: `npm test`, `cd zoho-middleware && npm test`, `npm run lint`, and `cd zoho-middleware && npm run lint`. Node 24 (`source ~/.nvm/nvm.sh && nvm use 24`).
- Never edit `js/main.js` or `js/main.min.js`; edit `js/modules/` and run `npm run build`. Commit the built artifacts; restore stamp-only churn in unrelated pages.
- Frontend is ES5 only.
- No Zoho calls added to public request paths (1,000 calls/day quota shared by staging and production).
- No real customer data, costs or supplier names in tests, fixtures, logs or planning files. Use invented values.
- Staging first (`git push origin main`). Production only with explicit owner approval. Because D-01 changes a middleware response the frontend depends on, the plan must state the release order and why it is safe in both orders, or require one.
- After any middleware deploy, warm `GET /api/ingredients`.
- `kiosk.html` / `admin.html` are browser-cached for 10 minutes; verification needs a hard reload.
- Staging is behind Cloudflare Access; browser verification needs the owner signed in.

## Verification expectations

- Staging: unauthenticated fetch of the three feeds shows none of the forbidden keys; public catalogue pages, hops page, cart and checkout still render and price correctly; BrewPad recipe editor still shows cost; kiosk recipe quote still works on the kiosk and returns 401 without credentials.
- A test-mode or minimal real checkout on staging for an ingredient-only order and a mixed order, following the existing test-sale cleanup precedent (delete the Zoho payment, then the invoice).
- Owner sign-off items: A-1 (gram packs), promo behaviour, release to production.

## Deferred Ideas

- Shrinking the public feed further (pagination, per-category feeds) for page speed.
- Removing `cf_*_formatted` / `_unformatted` duplicates from staff feeds.
