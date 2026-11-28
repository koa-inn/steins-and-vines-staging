# Beer batch sales and production process audit

**Date:** 2026-11-28
**Requested by:** owner ("comprehensive overview of our beer batch sales and production process ... streamlined, better tracked, easier to use; physical and software changes")
**Method:** three read-only passes over the code (sale flow, BrewPad production flow, inventory and reporting). Nothing was run and the shop floor was not observed. Seven headline findings were spot-checked by hand (marked ✔). Items marked (I) are inferences.
**Status:** audit only. Nothing here is planned or approved yet.

## Owner context (answers given 2026-11-28)

- Pain is worst at: the sale, brew-day prep, packaging and pickup. Fermentation tracking was not named.
- Batches are identified on the floor by a printed tag or label.
- Two staff, two laptops.
- Target volume: about one brew per week, split into several batches, which can be different recipes "within reason".

## Bottom line

The software handles the money side of a beer sale well, but the production record it creates is an empty shell, and tracking stops when the batch is packaged. It has no concept of the shop's real working unit: one weekly brew that splits into several batches.

## How it works today

1. **Sale (kiosk):** recipe, in-store or take-out, volume, tender. Invoice, payment and Zoho stock deduction are automatic (`zoho-middleware/routes/pos.js` `/api/kiosk/sale`, `lib/recipe-sale-lines.js`).
2. **Batch record:** an in-store recipe sale creates a batch automatically, `pending`, source `kiosk_recipe`, no schedule, vessel or dates (`lib/brewpad-integration.js:858-878` ✔, `lib/batch-pg-create.js`).
3. **Activation (BrewPad):** per batch, staff choose schedule, start date, vessel, shelf, bin (`js/brewpad.js` `openScheduleActivateSheet` ~:14135), then print the tag.
4. **Fermentation:** staff tick tasks and enter readings; due dates come from the schedule template.
5. **Packaging:** manual invite email with a Cal.com link, customer books, staff tick the packaging task, which completes the batch.
6. **Pickup:** not recorded.

Take-out recipe sales, the website and the waitlist never create a batch.

## Findings

### At the sale

| # | Finding | Evidence |
|---|---|---|
| S1 | A customer is optional for an in-store recipe; the batch becomes "Walk-in Customer" | `brewpad-integration.js:864-866` ✔ |
| S2 | Phone number is never written to the batch | insert column list, `batch-pg-create.js:54-62` ✔ |
| S3 | Kiosk kit batches are saved with a blank email (recipe batches keep it), so they can never get an invite | `batch-pg-create.js:276` ✔ |
| S4 | The kiosk receipt never shows the batch number | `js/kiosk-core.js:3500` passes `[]` ✔ |
| S5 | A failed batch create retries 3 times then is dropped with a log line only | `brewpad-integration.js:444-493` |
| S6 | Kiosk hides Add to Cart on `cannot_brew`/`unknown` although the server allows an override; availability uses the base batch size, not the chosen volume | `kiosk-core.js:1675-1678`, `routes/recipes.js:589-610` |
| S7 | Stock is stale after each recipe sale; two sales that together exceed stock both pass (known WR-04) | `pos.js:2482-2486`, `recipe-sale-lines.js:55-82` |
| S8 | No deposit or sales-order path for beer; the waitlist is email only with no link to a sale or batch | `kiosk-core.js:1746, 3256` |
| S9 | Take-out recipe sales leave no pick list and no record outside the invoice | `pos.js:960, 980` |
| S10 | Stock overrides are logged with a reference and count only, no staff identity | `pos.js:1128-1140` |
| S11 | Scan invoices / bulk create does not recognise recipe invoices; a lost recipe batch could be recreated named after an ingredient (I) | `brewpad-integration.js:56-77, 232-242` |
| S12 | "Unit X of N" counts existing sibling batches, not units sold | `brewpad.js:3958-3983` |
| S13 | Fees cannot be set to 0 in either recipe editor; the two editors cover different fields; locked prices are maintained by hand | `brewpad.js:7322-7323`, `admin.js:9071-9072` |

### Brew-day prep

| # | Finding | Evidence |
|---|---|---|
| B1 | No "brew" entity: nothing groups the batches of one brew day; no combined grain bill, weigh sheet, or single OG/volume entry | no brew/parent column in `migrations/*.sql` ✔ |
| B2 | Each batch is activated one at a time (5-7 taps); the recipe's `schedule_id` is not pre-filled | `brewpad.js:14067-14073` |
| B3 | Activation is two writes; if the second fails the batch is active with no tasks | `brewpad.js:14281-14321` |
| B4 | Brew-day ingredient use is not recorded; stock only moves at the sale | `pos.js:2487` |
| B5 | The printed tag is the wine vessel card: wine agreement text (chitosan, "wine must") on beer batches, three handwritten transfer lines, no unit number or batch type, first 8 tasks only | `brewpad.js:13435-13614`, agreement text `:13586` ✔ |

### During fermentation

| # | Finding | Evidence |
|---|---|---|
| F1 | Ticking a transfer from the batch detail pane frees the old vessel without asking for the new one; Skip does the same elsewhere | `brewpad.js:17494-17538`, `batch-pg-tasks.js:186-213` |
| F2 | Steps have no types; the dashboard guesses dry hop / cold crash from title text | `brewpad.js:1799-1810` |
| F3 | The tag QR is a working login: anyone scanning it can tick non-packaging tasks and add readings | `brewpad.js:13389`, `batch-store.js:341-372` |
| F4 | Readings are re-sent once on network failure with no duplicate guard | `brewpad.js:5161-5169` |
| F5 | The status badge cycles complete back to primary with no conflict check | `brewpad.js:12805-12836` |

### Packaging and pickup

| # | Finding | Evidence |
|---|---|---|
| P1 | No packaging date can be set in BrewPad; the packaging step is always saved with `day_offset: -1` ("TBD") | `brewpad.js:16827` ✔ |
| P2 | The invite is manual, worded "bottling", and uses the bottling Cal.com link even for canning | `lib/mailer.js:397-441` |
| P3 | Bookings are matched to batches by email at read time, 14 days ahead, and never saved to the batch | `lib/packaging-bookings.js:52-104`, `routes/webhooks.js:555-567` |
| P4 | "Bottled" status is stale in the list for up to 10 minutes after the packaging tick (existing todo) | `brewpad.js:10686-10698` |
| P5 | Ticking packaging while another task is open does nothing visible; the batch leaves "Ready to bottle" | `batch-pg-tasks.js:161-163` |
| P6 | Nothing records what was packaged (date, count, litres); the canning bundle is an unlinked kiosk sale | `lib/kiosk-bundles.js` |
| P7 | No "ready for pickup" or "picked up" state | not found in schema |
| P8 | Zoho invoice batch status is not updated on completion by task; the badge sync may also be sending an invoice number where Zoho wants an id (I) | `brewpad.js:5494-5501, 12784` |

### Tracking and reporting

- No cost or margin per batch or recipe; `purchase_rate` is displayed live and never saved.
- Locked prices drift from ingredient cost (handoff example: West Coast IPA $40 vs $58.96 of ingredients at retail).
- No stock count, adjustment or receiving tooling; stock lives only in Zoho.
- No recipe id on the invoice, so no revenue per recipe.
- Recipe edits overwrite in place; no version history.
- Batch to invoice, customer and recipe links are free text with no foreign keys.
- Can answer today: batches in progress, overdue tasks, days start to completion, current vessel use, unlinked batches.
- Cannot answer: days per stage, days to pickup, ingredient usage per month, vessel use over time, margin.
- v2 "Needs attention" omits: pending batches awaiting a schedule, missing readings, ready batches with no email, booked-not-packaged, packaged-not-collected, failed batch creates.

## Recommendations

### Software: small fixes
1. Save email and phone on every kiosk batch; require a customer for in-store beer.
2. Show the batch number on the kiosk receipt; alert in BrewPad when a batch create fails.
3. Pre-fill the recipe's schedule at activation.
4. Refresh the list after the packaging tick; warn when other tasks are still open.
5. Ask for the new vessel on every transfer.
6. Beer tag: no wine agreement; add recipe, unit number, brew date, hop additions.
7. Let BrewPad set the packaging date; canning invite with the right link.

### Software: a "Brew" record (the main change)
One record per brew day that owns its batches: pick pending batches and activate them together with vessels; print one brew sheet (combined grain bill and weigh list, per-batch hops and yeast); enter OG and volume once for all batches; print all tags at once.

### Software: packaging and pickup
- Packaging record: date, package type, count; link the canning bundle sale to the batch.
- "Ready for pickup" and "Picked up" states with a pickup shelf list.
- Automatic ready-to-package email; save the booking to the batch.
- Extend "Needs attention" (list above).

### Software: larger
- Brew slots: publish the weekly brew with places and take a deposit (website or kiosk); converts the waitlist into bookings.
- Cost snapshot at the sale: margin per batch, warning when a locked price falls below ingredient cost.
- Stock: fix the stale-stock check; decide whether ingredients come off at the sale or at the brew.

### Physical process
- Fixed weekly rhythm: order cutoff, prep day, brew day, one or two fixed packaging days; book packaging at the sale.
- Number fermenters to match BrewPad vessel names.
- Pre-weigh per-batch additions into bags labelled with the batch number, from the brew sheet.
- Scan the tag at the fermenter to tick tasks and enter readings on a phone (works today).
- Keep QR tags out of customer reach, or change the QR to require a staff login.
- Labelled pickup shelf; scan the batch out on collection.

## Open questions for the owner

1. When one brew splits into different recipes, is it one base wort with different hops and yeast per fermenter, or separate mashes on the same day?
2. Is beer usually sold before the brew or after it? (Decides whether stock comes off at the sale or the brew.)
3. Do customers attend brew day, or only packaging?
4. Is packaging always cans, and always by appointment?

## Suggested order

The seven small fixes first, then the Brew record as its own phase, then packaging and pickup.

## Related existing items

`.planning/todos/pending/`: `brewpad-bottled-status-stale-ui.md`, `brewpad-writes-retry-once.md`, `phase-101-deferred-review-findings.md` (WR-04, WR-05, LO-01..04), `recipe-og-target-fg-capture.md`, `reassign-customer-new-version-null.md`, `admin-write-attribution-kiosk-middleware.md`. Root handoffs: `HANDOFF-batch-invoice-linking.md`, `HANDOFF-beer-golive.md`, `HANDOFF-contact-name-format.md`, `HANDOFF-bookkeeping-agent.md` (C5, C6), `HANDOFF-kiosk-canning-bundle.md`.
