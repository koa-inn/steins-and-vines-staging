# Phase 102 — Staging Gate

Evidence for plan 102-07. Probe output records key names, counts and status codes only — no values, no card data, no customer details.

## Task 1 — Gates, two-step push, automated probes

### Local gates (HEAD `cb185535`, Node 24.21.0)

| Gate | Result |
|------|--------|
| Frontend `npm test` | 277 suites / 3841 tests passed, 0 failed |
| Middleware `npm test` | 324 suites / 4472 tests passed, 0 failed |
| Frontend lint | clean (0 warnings) |
| Middleware lint | clean (0 warnings) |
| `npm run build` | exit 0; stamp-only churn (27 files: `?v=` strings and `BUILD_TIMESTAMP`), restored; no drift in `js/main.js`, `js/main.min.js`, `js/modules/`, `js/lib/` |

### Release boundary

- First 102-06 commit: `7f00159d` refactor(102-06): checkout quantity check uses shared order limits (D-03) — matches 102-06-SUMMARY.md and `git log --reverse --grep='(102-06)'`.
- **B = `6405d2857d80e26fa6fecae69f7c30267aea6a71`** (parent of `7f00159d`).
- Files changed after B: `zoho-middleware/routes/checkout.js`, `zoho-middleware/__tests__/checkout-promo-scope-102.test.js`, `zoho-middleware/__tests__/checkout-qty-limit-102.test.js`, `102-06-SUMMARY.md`, `.planning/ROADMAP.md`. Nothing else.

### Push 1 — boundary B

- `git push origin 6405d285:main` — fast-forward `01a3b091..6405d285` at **2026-12-01T23:44:05Z**.
- Staging middleware before push: health ok, uptime ~1,565,460 s.
- Redeploy observed: uptime 14 s at 23:45:41Z. Health ok.
- Warm `GET /api/ingredients`: 200.

### Probes after push 1 (2026-12-01T23:45:57Z)

Forbidden keys checked anywhere in the response: `purchase_rate`, `purchase_description`, `purchase_account_id`, `purchase_account_name`, `account_id`, `account_name`, `vendor_id`, `vendor_name`, `reorder_level`, `internal_only`, `cf_internal_only*`, and an "Internal Only" label.

| # | Probe | Result |
|---|-------|--------|
| 1 | Unauthenticated `GET /api/ingredients` | 200, 212 items, 20 distinct keys, forbidden: none |
| 1 | Unauthenticated `GET /api/products` | 200, 261 items, 21 distinct keys, forbidden: none |
| 1 | Unauthenticated `GET /api/services` | 200, 9 items, 12 distinct keys, forbidden: none |
| 2 | `GET /api/kiosk/recipe-quote?recipe_id=x`, no credentials | 401 |
| 2 | `GET /api/kiosk/sale/status?ref=x`, no credentials | 401 |
| 3 | `POST /api/payment/initialize` `{amount: 1, bind_reference: true}`, staging Referer | 200; `invoiceNumber` matches `^WEB-[0-9a-f]{16}$` (HelcimPay session only, no charge) |

Ingredient feed keys seen: `cf_subcategory cf_type custom_fields description item_id items label millable name rate sales_tax_rule_id sku source stale_at stock_on_hand tax_id tax_name tax_percentage unit value`.

### Push 2 — 102-06 server promo commits

- `git push origin main` — fast-forward `6405d285..cb185535` at **2026-12-02T00:00:27Z** (16 min 22 s after push 1; minimum 15).
- Redeploy observed: uptime 12 s at 00:02:00Z. Health ok (authenticated, redis, database all true).
- Warm `GET /api/ingredients`: 200 at 00:02:01Z.
- `origin/main == main` (`cb185535`) at the time of the probes below; the gate-file commits come after.
- Probes re-run on the final deploy (after 00:02Z): all three feeds 200 with forbidden: none (212 / 261 / 9 items); recipe-quote 401; sale/status 401; initialize 200 with a `WEB-<16 hex>` invoiceNumber.
- Staging site itself answers 403 to an unauthenticated curl — that is Cloudflare Access, expected; the page checks are the owner's (Task 2).

## Task 2 — Owner browser checks, test checkouts and sign-off

### Browser pre-checks run by Claude in the owner's signed-in Chrome (2026-12-02)

Staging's catalogue differs from production's: the A-1 pack names (Amarillo, Nugget, UK Fuggle) are not on staging, so the hop-pack check used Citra-100g.

| Step | Check | Result |
|------|-------|--------|
| 1 | `products/hops.html` | PASS — alpha acid, flavour tags, prices and 100g/500g pills render; 0 broken images |
| 1 | `ingredients.html` (redirects to `products/ingredients-supplies.html`) | PASS — 150 priced rows, 0 broken images of 151 |
| 1 | `products/grains.html` | PASS — per-kg and per-pcs prices render |
| 1 | `beer.html` | PASS — recipe cards with weeks and batch size; 0 broken images |
| 1 | `wine.html` | PASS — kits show weeks, 23L, ABV, Ferment-in-Store and Kit-Only prices; 0 broken images of 77 |
| 2 | Add Citra-100g | PASS — added as 1; `+` went to 2, `−` back to 1; stepper, no slider |
| 2 | Cart → Checkout | PASS — `reservation.html?cart=ingredient`, no promo input visible |
| 3 | Gambrinus Pale Malt (kg) | PASS — weight slider, min 0.01, max 15 kg |
| 7 | BrewPad cost column, admin Vendor column | NOT RUN — both need staff Google sign-in |
| 8 | Kiosk recipe quote | NOT RUN — kiosk is PIN-locked |
| 4–6 | Test checkouts, Helcim binding proof, cleanup | NOT RUN — owner's (card entry, Helcim dashboard) |

### Owner verification

**Payment testing deferred by the owner on 2026-12-02.** Steps 4–6 (ingredient-only card checkout, Helcim binding proof, mixed kit + milled grain + FIRSTBATCH checkout, cleanup) have not been run on staging. Until they are:

- Plan 102-07 stays open — no SUMMARY, not marked complete.
- The `[checkout] payment ownership=owned txn=…` log evidence is not captured.
- `.planning/todos/pending/checkout-reject-with-void-no-ownership-check.md` is not marked partially resolved.
- Plan 102-08 (production release) has no staging approval for the money path.

Still pending as well: steps 7–8 (need staff Google sign-in and the kiosk PIN) and the four sign-offs (A-1 gram packs, promo behaviour, D-08 residual risk, `/api/kiosk/products`).

### For the owner's attention during the checks (from plan summaries)

- **A-1 gram items on the live feed (102-04):** Amarillo-100g, Amarillo-500g, Nugget-100g, Nugget-500g, UK Fuggle-100g, UK Fuggle-500g — all named packs priced per pack.
- **102-01:** `image_name` is no longer in public responses; no public reader was found by grep — confirm product images still render (step 1).
- **102-04:** gram packs on subpages now show the stock badge as "In Stock: N g" (cosmetic).
- **102-06:** single-cart checkout sends no `cart_key`, so the server cannot tell a take-home kit from a ferment kit there; the real client never sends a promo code for that cart.
