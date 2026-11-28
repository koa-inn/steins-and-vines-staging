# Ingredient and equipment sales audit, with a customer recipe builder and catalogue

**Date:** 2026-11-28
**Requested by:** owner ("similar audit on our ingredient/equipment sales, specifically regarding implementing a recipe builder and catalogue that customers can browse")
**Method:** two read-only passes over the code (how ingredients and equipment are sold today; what recipe tooling a public builder could reuse), plus one read of the live public ingredient feed (field names and counts only). Items marked ✔ were checked by hand or against production; (I) marks inference.
**Status:** audit only. Nothing here is planned or approved yet.
**Companion:** `beer-batch-process-audit-2026-11-28.md`.

## Owner context (answers given 2026-11-28)

- Builder scope: customers build from scratch, with live estimates of gravity, bitterness, colour and alcohol.
- Outcome: buy the ingredients (take-home) and save or share the recipe. In-store booking from the builder was not selected.
- Checkout: pay online, pick up in store.
- Quantities: some items such as grain are sold by weight; some such as hops are pre-packed.

**This reverses an earlier recorded decision.** `.planning/PROJECT.md:119-126` lists "Customer-facing recipe builder — customers consult with staff, not self-serve" and "Online checkout for recipe products" as out of scope, and `research/FEATURES.md:242-268` calls the self-serve builder an anti-feature. Those entries need updating if this goes ahead.

## Bottom line

A builder for take-home ingredients is much smaller than it looks, because it does not need the kiosk's recipe-pricing engine or a new checkout: a built recipe is a list of ordinary ingredient lines that the existing ingredient cart can already buy. The real work is (1) fixing the online ingredient shop underneath it, which has several bugs and no fulfilment step, (2) entering brewing specs for grain and yeast, which do not exist yet, and (3) the builder page and its maths.

## Live exposures found (verified on production 2026-11-28) ✔

1. **Wholesale costs are public.** `GET /api/ingredients` returns raw Zoho item objects: `purchase_rate` on all 212 items (201 non-zero), `vendor_name`, `reorder_level`, account names. `routes/catalog.js` never strips them. Payload is 1.3 MB.
2. **Recipe formulas are readable without a login.** `GET /api/kiosk/recipe-quote` has no credential check (`routes/pos-recipe.js:274`); production returned 200 unauthenticated. It returns each ingredient's item id, quantity, rate and line total, which `toPublicRecipe` (`routes/recipes.js:58-83`) deliberately hides.

Owner told 2026-11-28; fix not yet approved.

## How ingredients and equipment are sold today

### Online
1. Catalogue pages (`ingredients.html`, `products/*.html`, `hops.html`) load `/api/ingredients`; browser copy 30-60 min, server copy 1 h.
2. Items are hidden when: service, zero price, kit, consignment, "Internal Only", or stock rounded down is 0 or less.
3. Cart: kg and g items get a slider (kg: 10 g steps to 15 kg; g: steps of 10 to 5000); everything else whole units. Cart lives in the browser.
4. Checkout on `reservation.html`: guest only, pickup only, optional flat milling charge.
5. Helcim charges the card in the browser before the order exists; `/api/checkout` then re-prices, creates a Zoho invoice and records the payment.
6. Staff get a "New reservation" email and a row in the admin Reservations tab. No pick list, no "ready for pickup" email.

### Kiosk
Text search only; weighed kg items via a browser `prompt()`; no barcode; the category filter is empty because no Zoho item has a built-in category; equipment, packaging and grain all sit under "Ingredients".

### Live catalogue facts (measured) ✔
- 212 public ingredient items: 174 `pcs`, 30 `kg`, 6 `g`, 2 `ft`.
- Custom fields in use: Type (193), Subcategory (173), Tasting Notes (104), Alpha Acid + Origin + six flavour scores (46 hops), Millable (17).
- No grain colour, grain extract potential or yeast attenuation anywhere.
- 22 of 258 ingredient SKUs have an image (repo count).

## Findings

### Online shop bugs and gaps

| # | Finding | Evidence |
|---|---|---|
| O1 | Quantities over 100 are rejected after the card is charged (then voided); the site allows g items up to 5000 | `js/modules/11-cart.js:335`, `routes/checkout.js:136-138` |
| O2 | No stock check when an order is placed | no stock reference in `checkout.js` |
| O3 | Items with under 1 kg in stock are hidden, and cart limits round down (3.85 kg caps at 3 kg) | `08-catalog-ingredients.js:354`, `16-catalog-subpage.js:212`, `11-cart.js:111-113` |
| O4 | Out-of-stock items vanish instead of showing sold out; conflicts with the recorded owner decision on negative stock | `ROADMAP.md:138` |
| O5 | Pre-packed gram items (unit `g`, e.g. a 100 g pack at $9) are treated as loose weight and would start at 10 units | `11-cart.js:314-337` |
| O6 | Steps are 10 g only; no bulk or sack pricing | `11-cart.js:336` |
| O7 | In a mixed kit + ingredient checkout, milling is charged on the kit order | `12-checkout.js:1509-1512` |
| O8 | FIRSTBATCH promo can discount ingredients (field-name mismatch `_item_type` vs `item_type`; hops page links to the kit cart) | `11-cart.js:168`, `12-checkout.js:885, 2051, 2131`, `checkout.js:383-390` |
| O9 | Every ingredient-only order makes a failing `/api/bookings` call | `12-checkout.js:2125-2126` |
| O10 | Weights are lost in fulfilment: the Reservations sheet drops quantities of 1 or less, emails show "× 0.5" with no unit | `apps-script/adminApi.gs:1240`, `lib/mailer.js:183, 265` |
| O11 | No pick list, no "ready for pickup" notice; the confirm draft uses kit wording | `js/admin.js:1879-1895` |
| O12 | Paid online orders are invoices, so they never appear in the kiosk's Sales Orders list | `routes/pos.js:3015-3050` |
| O13 | "Request an item" messages are stored in Redis only and no screen reads them | `routes/requests.js:22-48` |
| O14 | Two hops pages claim `/hops`; the root one is missing from the build stamp list | `package.json` `stamp:pages` |
| O15 | Known high-priority todo: `/api/checkout` can void a payment it does not own | `todos/pending/checkout-reject-with-void-no-ownership-check.md` |
| O16 | Thin product data: few images, no per-product pages, product schema only via JavaScript | `02-utils.js:190-260` |

### What a builder can reuse

- Public recipe catalogue already exists on `beer.html` (`07-catalog-kits.js:220-470`, public `GET /api/recipes`): name, style, description, in-store price, weeks. No ingredient list, ABV, IBU or colour, by design.
- Ingredient cart with weight sliders, milling option, checkout and payment.
- Hop alpha acid is already in the feed for 46 hops.
- Pure helpers: `js/lib/recipe-grouping.js`, `js/lib/recipe-picker.js`, `js/lib/constants.js`; unit conversion in `lib/recipe-scaling.js` (metric and count only).
- BeerXML import exists in the admin editor (`js/admin.js:9515-9643`) but drops hop timing and mash data.

### What is missing for a builder

| # | Gap | Evidence |
|---|---|---|
| R1 | No brewing specs for grain (extract potential, colour) or yeast (attenuation); ABV, IBU and SRM on shop recipes are typed by hand | no such fields in code or the live feed ✔ |
| R2 | Recipe lines have no role, hop timing or use, and no mash or process steps | `migrations/0003_recipes.sql` |
| R3 | Recipes use "Internal Only" items (e.g. bulk gypsum) that the public checkout rejects | `routes/recipes.js:120`, `checkout.js:328-337` |
| R4 | Shop recipes' hop lines probably point at bulk gram items, not the retail packs (I) | save-time unit check |
| R5 | Public checkout has no recipe concept (not needed for take-home if the builder emits plain cart lines) | `checkout.js:120-146` |
| R6 | No way to save a customer recipe; the kiosk sale path needs a stored active `recipe_id` | `recipe-sale-lines.js:421` |
| R7 | Staff editor code is entangled in `admin.js` / `brewpad.js` and not reusable as-is | — |
| R8 | The kiosk's modified-ingredients pricing prices unknown items at 0 and gives no credit for removals on locked recipes; must not be exposed to customers as-is | `recipe-sale-lines.js:230-240`, `recipe-scaling.js:289-291` |

Constraints: ES5 only; new pages need nav copied in, `sitemap.xml`, `stamp:pages`, and the right CSP (payment pages need the `reservation.html` CSP); Zoho quota 1,000 calls/day shared, so the builder must read cached data only.

## Recommended design

### Builder (take-home)
- A new public page. All maths runs in the browser from a slim ingredient feed; no Zoho calls.
- Customer sets batch size and efficiency (sensible default), then adds:
  - grain by weight (10 g steps);
  - hops by required grams with an addition time and use (boil, whirlpool, dry hop); the builder rounds up to whole retail packs and shows the leftover;
  - yeast and other additions by pack.
- Live estimates: original gravity, final gravity, alcohol, bitterness (Tinseth), colour (Morey), with style ranges for the chosen style.
- Live price: plain sum of the cart lines at catalogue price, plus optional milling. No locked prices, no adjustment lines.
- "Add all to cart" drops ordinary ingredient lines into the existing cart and checkout.
- Save or share: the recipe is encoded in the link (no account, no personal data stored). A later step can store recipes server-side under a short code.
- Printable brew sheet (ingredients, hop schedule, targets).

### Brewing spec data
- A small Postgres table keyed by Zoho item id: role, extract potential, colour, attenuation, pack weight in grams. Edited in BrewPad. About 30 grains plus yeasts to enter once; hop alpha acid already exists.
- Kept out of Zoho custom fields: no quota cost, validated, and versioned with the code.

### Recipe catalogue
- Extend the existing public recipe cards with style filter, ABV, IBU and colour.
- Add "Brew this at home": opens the recipe in the builder. This publishes the ingredient list, so it needs an owner decision per recipe (a "publish formula" flag).
- Once specs exist, BrewPad can calculate ABV, IBU and colour for shop recipes instead of hand entry.

### Shop underneath (do first)
1. Close the two exposures.
2. Fix O1, O5, O7, O8, O9 (charge-then-void, gram packs, milling, promo, failing booking call).
3. Show low and out-of-stock items honestly (O3, O4); stock check at order time (O2).
4. Fulfilment: a pick list with weights and units, grouped by recipe; "ready for pickup" email; orders visible on the kiosk (O10-O12).
5. Catalogue data: one hops page, images, kiosk categories from Type/Subcategory.

### Physical process
- Pick station: scale, labelled grain bins (SKU on the bin), printed pick list per order.
- One bag per recipe when milled, labelled with the order number and recipe name; the label can carry the recipe's share link as a QR.
- Pre-pack hops in fixed sizes that match the online pack sizes; barcode or SKU label on every pack.
- A pickup shelf with the order number on each bag; mark collected at the kiosk.
- A daily cutoff and a stated "ready in" time on the site.

## Suggested order

1. Exposures and checkout bugs (small, independent).
2. Fulfilment (pick list, ready email, stock check).
3. Spec data table and entry; calculated figures on shop recipes.
4. Builder v1 (build, estimate, price, add to cart, share link, brew sheet).
5. Recipe catalogue extensions and "Brew this at home".
6. Later: server-saved recipes, in-store booking from the builder, equipment suggestions.

## Open questions for the owner

1. May shop recipes' ingredient lists be published for "Brew this at home", all or selected ones?
2. Which hop pack sizes will be stocked online (e.g. 28 g and 100 g)?
3. Should milled grain for one recipe be combined in one bag?
4. Should staff be able to see customers' saved recipes (needs server storage), or is a private link enough to start?
5. Is beer ingredient sale for home brewing unaffected by the licence constraint recorded in `PROJECT.md`?

## Related existing items

ROADMAP Phase 91 (online grain-order recipe splitting, unplanned), Phase 61 (ingredients filter bar), Phase 62 (stock drawdown from in-house brewing); todos `checkout-reject-with-void-no-ownership-check.md`, `beer-cider-launch-pages.md`, `phase-101-deferred-review-findings.md`; `HANDOFF-beer-golive.md`; `.planning/notes/beer-page-audit-2026-10-14.md`.
