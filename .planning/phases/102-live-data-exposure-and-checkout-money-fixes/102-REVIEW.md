---
phase: 102-live-data-exposure-and-checkout-money-fixes
reviewed: 2026-12-02T21:24:08Z
depth: standard
files_reviewed: 27
files_reviewed_list:
  - js/lib/order-limits.js
  - js/modules/11-cart.js
  - js/modules/12-checkout.js
  - js/modules/15-hops.js
  - js/modules/16-catalog-subpage.js
  - package.json
  - tests/frontend/cart-gram-packs-102.test.js
  - tests/frontend/checkout-milling-booking-102.test.js
  - tests/frontend/checkout-payment-reference-102.test.js
  - tests/frontend/checkout-promo-scope-102.test.js
  - tests/frontend/checkout-qty-guard-102.test.js
  - tests/frontend/order-limits-parity-102.test.js
  - zoho-middleware/__tests__/catalog-public-projection-102.test.js
  - zoho-middleware/__tests__/checkout-promo-scope-102.test.js
  - zoho-middleware/__tests__/checkout-qty-limit-102.test.js
  - zoho-middleware/__tests__/checkout-void-ownership-102.test.js
  - zoho-middleware/__tests__/credentialed-get-routes-102.test.js
  - zoho-middleware/__tests__/money-path-ownership-102.test.js
  - zoho-middleware/__tests__/payment-initialize-bind-102.test.js
  - zoho-middleware/__tests__/public-catalog-102.test.js
  - zoho-middleware/lib/money-path.js
  - zoho-middleware/lib/order-limits.js
  - zoho-middleware/lib/public-catalog.js
  - zoho-middleware/routes/catalog.js
  - zoho-middleware/routes/checkout.js
  - zoho-middleware/routes/payments.js
  - zoho-middleware/server.js
findings:
  critical: 2
  warning: 6
  info: 5
  total: 13
status: issues_found
---

# Phase 102: Code Review Report

**Reviewed:** 2026-12-02T21:24:08Z
**Depth:** standard
**Files Reviewed:** 27
**Status:** issues_found

## Narrative Findings (AI reviewer)

## Summary

Reviewed the Phase 102 diff (`01a3b091..HEAD`) with surrounding code. Method: code reading plus one runtime probe (Express route matching). No test suites were run and no Helcim call was made, so every statement about Helcim's behaviour is unverified and marked as such.

The data-exposure half (D-01, D-02) held up. The money half (D-08) has two blocking problems: the ownership check fails open, and the handling of payments that carry no `WEB-` reference rests on an untested assumption about what Helcim returns. Three of the warnings are older defects in the same void and replay paths; they are marked "pre-existing" and are not regressions, but they sit directly on the code this phase rewired.

Answers to the specific questions asked:

| Question | Answer |
|---|---|
| Can a caller void or claim a payment they do not own (D-08)? | Yes, in two ways: CR-01 (fail-open on readback failure) and the `legacy` class (CR-02). A bound `WEB-`, `KIOSK-` or `LR-` payment whose readback succeeds is correctly refused. |
| Legacy unbound paths | Depends on an unverified Helcim behaviour; one branch charges the customer with no order and no void (CR-02). |
| `secretToken` in the initialize response | Still returned to the browser; not needed there (WR-05). |
| Server FIRSTBATCH scope with no `cart_key` | Ingredient, equipment and service lines are never discounted. A take-home kit is indistinguishable from a ferment kit on that path (WR-03). |
| Order limits parity, gram packs, no charge-then-void | Client limit never exceeds the server limit; gram packs are whole units. One new false block for fractional kg stock (WR-04). |
| Public feed allowlist | Sound. No cost, vendor, account or internal key reaches an uncredentialed caller on any serving path, including nested `custom_fields`. |
| `CREDENTIALED_GET_ROUTES` matching | Sound. Probed on Express 4.21: trailing slash, mixed case, query string and HEAD all hit the guard; `//`, `%2D` and `/./` variants 404 on both guard and handler. Guard is registered before the route modules. |
| Client keeps the payment reference on both retry paths | Yes. Every place that clears `_helcimInvoiceNumber` also clears `_helcimTransactionId`; both error handlers keep both. |

Also checked and clean: D-06 (milling on the ingredient leg), D-07 (no booking call for ingredient-only orders), ES5 compliance of the frontend diff, the `concat:js` order in `package.json`.

## Critical Issues

### CR-01: Ownership check fails open, so a non-canonical transaction id voids someone else's payment

**File:** `zoho-middleware/lib/money-path.js:268-271`, `zoho-middleware/routes/checkout.js:965-989`, `zoho-middleware/routes/checkout.js:1014-1100`, `zoho-middleware/lib/helcim.js:191-193`
**Issue:** When the Helcim readback fails, `voidIfOwned` voids anyway (`return doVoid('unverifiable')`), and the gate in `chargeAndProceed` lets the request continue (`gateOk` stays false). The readback and the void do not use the same id: the readback sends the raw string in the URL, while `voidTransaction` runs it through `helcimTxnIdParam`, which turns any all-digit string into a number. `payment_token` is only checked for type and length (`checkout.js:114`).

So `payment_token: "050641064"` (leading zero) with an empty cart is read back as `/card-transactions/050641064` and voided as `cardTransactionId: 50641064`. One of two things is then true, and both are defects:

- Helcim rejects the padded id on GET: the readback fails, the class is `unverifiable`, and the real transaction 50641064 is voided. This works against bound `WEB-`, `KIOSK-` and `LR-` payments too, which defeats D-08. Helcim ids are sequential integers, so they are guessable.
- Helcim accepts the padded id on GET: the void is refused correctly, but the replay key `helcim:txn:050641064` differs from `helcim:txn:50641064`, so the owner of one payment can book it repeatedly.

The same fail-open applies to any Helcim timeout or 5xx on the readback (8 s timeout). After a failed gate readback, the five pre-validation voids at `checkout.js:1014-1100` call `helcimLib.voidTransaction` directly with no ownership check. Which Helcim branch applies is unverified; the code path on our side is certain.

**Fix:** Canonicalise the id once at the route entry and fail closed when ownership cannot be proven.
```js
// routes/checkout.js, before any rejectWithVoid call
var TXN_ID_RE = /^[1-9]\d{0,19}$/;
['payment_token', 'transaction_id'].forEach(function (k) {
  if (body && body[k] && !(typeof body[k] === 'string' && TXN_ID_RE.test(body[k]))) {
    badTxnId = true;
  }
});
if (badTxnId) return res.status(400).json({ error: 'Invalid payment reference' }); // no void

// lib/money-path.js voidIfOwned: readback failure
function (rbErr) {
  // do NOT void; alert staff to check Helcim by hand
  return alertForeignTxnOnce(cacheLib, mailer, { txnId: token, amount: 0,
    error: 'Void skipped: ownership could not be verified (' + reason + ').',
    timestamp: new Date().toISOString() })
    .then(function () { return { voided: false, ownership: 'unverifiable' }; });
}
```
In the gate, treat a failed readback as a 503 with no void and no order, and route the pre-validation voids through `voidIfOwned`. This changes the pinned test `money-path-ownership-102.test.js` "readback rejection -> voids once" and needs owner approval.

### CR-02: Handling of payments without a `WEB-` reference rests on an untested Helcim assumption; one branch leaves the customer charged with no order and no void

**File:** `zoho-middleware/lib/money-path.js:180-188`, `zoho-middleware/routes/checkout.js:974-987`, `zoho-middleware/routes/payments.js:26-33`
**Issue:** `classifyTxnOwnership` treats an empty `invoiceNumber` on the readback as `legacy` and anything else that does not match as `foreign`. The plan assumes an unbound HelcimPay payment reads back with an empty invoice number (102-03-PLAN T-102-16). Nothing in the repo confirms that, and the staging payment tests were deferred (102-07-STAGING-GATE.md). My recollection of Helcim's documentation is that HelcimPay creates an invoice for every purchase and returns a generated number (the documented sample response shows `"invoiceNumber": "INV001045"` with no `invoiceRequest` sent). I could not confirm this here.

- If Helcim auto-numbers: every unbound payment is `foreign`. An honest customer whose browser still runs the pre-102 `main.min.js` against the new middleware pays, gets a 409 "Payment could not be verified", and is not voided (`checkout.js:977-986` is deliberately "no order, no void"). The early-reject and reCAPTCHA paths also stop voiding for them. The release plan calls D-08 "safe in either order" (102-07-PLAN.md:36, 102-08-PLAN.md:33); under this branch it is not.
- If Helcim returns empty: `legacy` payments stay voidable and bookable by anyone who supplies the id. That is the documented residual risk (`retire-unbound-checkout-payment-paths.md`), and D-08 then protects only payments made after the bound client is live.

**Fix:** Before any production push, read back one unbound staging payment (`getCardTransactionById` on a payment initialised without `bind_reference`) and record the `invoiceNumber` value. If it is non-empty, the server must tell "unbound web payment" from "someone else's bound payment" by prefix rather than by emptiness, for example:
```js
var BOUND_PREFIX_RE = /^(WEB|LR|KIOSK)-/;
if (!readback.invoiceNumber || !BOUND_PREFIX_RE.test(readback.invoiceNumber)) return 'legacy';
```
and keep the two-step release (frontend first, cache window, then middleware) for D-08 as well as for the promo rule. Confirm the kiosk reference prefix list against `routes/pos.js` before using the pattern.

## Warnings

### WR-01: Reject-path voids ignore the dual-cart sibling order, so a failed second leg voids the payment for an order already booked (pre-existing)

**File:** `zoho-middleware/routes/checkout.js:184-191`, `zoho-middleware/routes/checkout.js:1014-1100`, `zoho-middleware/lib/money-path.js:149-168`, `js/modules/12-checkout.js:2041-2054`
**Issue:** Dual-cart checkout uses one Helcim payment for two orders. The catch block in `runCheckout` skips the void when the other `cart_key` already used the payment (`checkout.js:872-922`), but `rejectWithVoid`, the reCAPTCHA rejection and the pre-validation voids have no such guard. `voidIfOwned` classes the payment as `owned` and voids all of it. Concrete paths: the second leg's fresh reCAPTCHA token (`checkout_ingredient`) scores under 0.5; an ingredient id is missing from the catalogue; or the customer retries after a partial failure, at which point the client has emptied the ferment cart (`12-checkout.js:2048`) and resends the ferment leg with `items: []`, which hits "Cart is empty" and voids. Result: the kit order stays booked and marked paid in Zoho while the money is returned.
**Fix:** Move the sibling check into `voidIfOwned` (or a wrapper used by every void path): before voiding, look up `helcim:txn:<id>:<other cart_key>` and, if set or Redis is down, skip the void and send the existing "manual partial refund" alert. On the client, do not resend the ferment leg once `partialFermentResult.ok` is true.

### WR-02: Replay guard is keyed on an unvalidated client `cart_key`, and each leg is checked against the whole capture (pre-existing)

**File:** `zoho-middleware/routes/checkout.js:243-244`, `zoho-middleware/routes/checkout.js:616`, `zoho-middleware/routes/checkout.js:775`
**Issue:** The replay key is `helcim:txn:<id>:<body.cart_key>` and `cart_key` is never validated. The owner of one bound payment can post it again with `cart_key: "a"`, `"b"` and so on (new idempotency key each time); every request passes the ownership gate as `owned`, and the captured-amount check only requires the capture to cover that one order. One payment can therefore book many paid invoices. The same per-leg check lets a caller initialise for the larger leg only and still get both dual-cart orders. The ownership gate does not help because the caller does own the payment. Pickup is in store, which limits the practical gain.
**Fix:** Accept only `undefined`, `'sv-cart-ferment'` and `'sv-cart-ingredients'` for `cart_key` (400 otherwise, through `rejectWithVoid`), and keep a running total per transaction in Redis so the sum of orders booked against one payment cannot exceed the captured amount.

### WR-03: Single-cart checkout sends no `cart_key`, so the server treats a take-home kit as a ferment kit (pre-existing; gap acknowledged in 102-06-SUMMARY)

**File:** `js/modules/12-checkout.js:2217-2230`, `zoho-middleware/routes/checkout.js:335-344`, `zoho-middleware/routes/checkout.js:439-477`
**Issue:** `isKitLine` returns true for any products-catalogue item unless `cart_key` is `sv-cart-ingredients`. The single-cart submit never sends `cart_key`. For a cart holding only a take-home (`kit-purchase`) line this means, by code reading (not reproduced):
1. The server injects Maker's Fee and Materials Fee for it. The client charged `retail_kit` with no fees (`12-checkout.js:2129`, `11-cart.js:149`), so the capture is short, the order ends in 402 and the payment is voided. If this is right, online take-home kit purchases through the single-cart path fail after charging.
2. A hand-written request with `promo_code: 'FIRSTBATCH'` gets 20% off the take-home kit and burns the code, which D-05 says should not happen. The client hides the promo box, so honest customers are unaffected.

Ingredient, equipment and service lines are correctly never discounted on this path.
**Fix:** Send `cart_key: getActiveCheckoutCart() || undefined` on the single-cart submit, and add a middleware test for a take-home kit with `cart_key: 'sv-cart-ingredients'` asserting no fee lines. Check item 1 on staging first; it may need its own fix and regression test.

### WR-04: Fractional kg stock is honoured when adding to the cart but truncated on the stored line, so the pre-payment guard blocks an amount the slider allowed

**File:** `js/modules/11-cart.js:129-141`, `js/modules/11-cart.js:182-184`, `js/modules/12-checkout.js:30-47`
**Issue:** `getLineQtyLimit(product)` uses `parseFloat(product.stock)`, so a kg item with 2.7 in stock accepts 2.5 kg. `setReservationQty` then stores `stock: parseInt(product.stock, 10)`, which is 2. At checkout `findLineOverLimit` computes `min(15, 2) = 2`, flags the 2.5 kg line and shows "limit 2". The customer is not charged, but is told to reduce an amount the catalogue page just allowed. Separately, the "Fractional kg stock is honoured" comment is not true for stock under 1 kg: `getEffectiveMax` truncates to 0 and line 131 returns 0 first.
**Fix:** Store the untruncated value for loose-weight lines:
```js
var rawStock = (product.available !== undefined && product.available !== '') ? product.available : product.stock;
var effectiveStock = isLooseWeightUnit(product.unit) ? (parseFloat(rawStock) || 0) : (parseInt(rawStock, 10) || 0);
```
and in `getLineQtyLimit` compute the zero-stock check from `parseFloat` for loose-weight units.

### WR-05: `/api/payment/initialize` returns Helcim's `secretToken` to the browser

**File:** `zoho-middleware/routes/payments.js:36`, `js/modules/12-checkout.js:1888`
**Issue:** The secret token exists so a server can validate the hash on the HelcimPay response. Sending it to the page lets anyone who can read the response forge that hash. Nothing validates the hash today, and the client only uses the value as a second event-name match, which Helcim does not emit. This line was edited in this phase but the behaviour is older. With the D-08 readback in place the browser has no use for it.
**Fix:** Drop `secretToken` from the response and remove `_helcimSecretToken` and the `_nameMatchesSecret` branch from `12-checkout.js`. `checkout-payment-reference-102.test.js` and older tests reference the field, so this needs the owner's approval to touch them.

### WR-06: The gate waits on a staff email before answering, a throw there hangs the request, and each guessed id sends an email

**File:** `zoho-middleware/routes/checkout.js:980-986`, `zoho-middleware/routes/checkout.js:172-175`, `zoho-middleware/lib/money-path.js:194-207`
**Issue:** The 409 is sent only after `await moneyPath.alertForeignTxnOnce(...)`, so a slow SMTP server delays the customer-facing response. If `mailer.sendVoidFailureAlert` throws synchronously the rejection leaves `chargeAndProceed`; `processCheckout` is called without `await` or `.catch` (`checkout.js:172`, `175`), so no response is sent and the idempotency lock stays held. The alert is deduplicated per transaction id, not per caller: walking sequential ids produces one "possible tampering" email per id, up to the payment limiter's 10 requests a minute per IP.
**Fix:** Send the 409 first and fire the alert without awaiting it; add `.catch` to both `processCheckout(...)` calls that returns a 500 when headers are not sent; add a global cap (for example one foreign-transaction email per 10 minutes, with a count in the next one).

## Info

### IN-01: Loose-weight test matches any unit containing "kg"

**File:** `js/lib/order-limits.js:12`, `zoho-middleware/lib/order-limits.js:13`
**Issue:** `u.indexOf('kg') !== -1` would treat a unit such as `pkg` as loose weight (slider, fractional, 15 max). The current snapshot only has `pcs`, `ft`, `kg`, `g`, `L`, so nothing is affected today.
**Fix:** Match `/(^|[^a-z])kg$/` or an explicit list.

### IN-02: Dead non-kg branches left in the weight controls

**File:** `js/modules/11-cart.js:367`, `js/modules/11-cart.js:600`, `js/modules/12-checkout.js:768`
**Issue:** `hasWeightConfig` and `itemIsWeighted` are now true only for kg, so the gram branches (`high_amount || 5000`, step 10, `isKgUnit ? 0.01 : 1`) cannot run.
**Fix:** Remove them in a follow-up.

### IN-03: The server enforces only the 100 cap; the "identical files" comment overstates what the parity test checks

**File:** `zoho-middleware/lib/order-limits.js:2`, `zoho-middleware/lib/order-limits.js:37-48`, `zoho-middleware/routes/checkout.js:137`
**Issue:** `orderLimitQtyAllowed` is exported by the middleware copy but no route uses it; `/api/checkout` still accepts fractional count quantities and kg above 15. That satisfies D-03 (client limit never above server limit) but is not "one shared definition" in force on both sides. The parity test compares behaviour on a case table, not file contents, so the two files can drift outside those cases.
**Fix:** Either reword the header comment or add a test that compares the function sources.

### IN-04: `isAdminGrade` has no rejection handler (pre-existing)

**File:** `zoho-middleware/routes/catalog.js:761-765`, `zoho-middleware/routes/catalog.js:820-827`
**Issue:** If `resolveTier` rejects on the `include_internal=1` path the request hangs. The new `publicProjector` handles the same failure correctly (fails closed to the public shape).
**Fix:** Add `.catch(function () { return false; })` in `isAdminGrade`.

### IN-05: Credential-dependent feeds send no cache directive

**File:** `zoho-middleware/routes/catalog.js:420-424`, `zoho-middleware/routes/catalog.js:563-567`, `zoho-middleware/routes/catalog.js:819-831`
**Issue:** The same URL now returns the full or the projected shape depending on headers. No cache sits in front of the middleware today, so nothing leaks; a future CDN rule could serve a staff response to the public.
**Fix:** Set `Cache-Control: private, no-store` on credentialed responses, or `Vary: x-api-key, x-device-token, x-session-token, Cookie`.

---

_Reviewed: 2026-12-02T21:24:08Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
