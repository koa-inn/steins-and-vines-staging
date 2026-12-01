---
gsd_state_version: 1.0
milestone: v4.5
milestone_name: Security & Money-Path Closeout
status: executing
stopped_at: Phase 102 planned, ready to execute
last_updated: "2026-12-01T18:02:14.074Z"
last_activity: 2026-12-01 -- Phase 102 planning complete
progress:
  total_phases: 95
  completed_phases: 43
  total_plans: 385
  completed_plans: 375
  percent: 45
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-06-19)

**Core value:** Customers can discover, select, or co-create fermentation recipes and purchase them as a complete package — with ingredient inventory, pricing, and batch tracking handled automatically by the system.
**Current focus:** Phase 99 — dashboard-responsiveness-and-performance (complete; live on production 2026-11-13)

## Current Position

Phase: 99 (dashboard-responsiveness-and-performance) — COMPLETE 2026-11-13 (9/9)
**Phase 99 LIVE on production 2026-11-13 20:31 UTC** (`82a1df0c`, `prod-20261113-1`, Railway `3cfb9af1`; rollback target `280eae3e` / `prod-20261111-1`), with `a12d8d05` (calendar allow-list) and the middleware lint cleanup. Health ok, catalogs warmed, live bundle hash matches. Owner production confirmation pending.
Plan: 9 of 9
**Phase 99 COMPLETE on staging 2026-11-13:** D-05 gate PASS on the gzip-corrected harness (Lighthouse mobile 0.89 / 0.95 vs baseline 0.85, axe 0, no overflow at 360 / 320); v2 is the default dashboard (`4ea08134`) with a remembered Classic fallback; owner approved and confirmed on a laptop, iPad touch checks deferred (.planning/todos/pending/phase-99-ipad-touch-checks.md). Also on staging, not yet on production: `a12d8d05` (get_tasks_calendar allow-list fix for the v2 packaging calendar). Production is still `280eae3e` (`prod-20261111-1`). CI "Tests" is red on the middleware lint step (unused variables in routes/pos-recipe.js; pre-existing since 2026-11-11).
Phase 101 (kiosk-mixed-recipe-carts-and-full-tenders) — COMPLETE 2026-11-11 (15/15).
**Phase 101 LIVE on production 2026-11-11** (`280eae3e`, `prod-20261111-1`, Railway `78807aa2`; rollback target `bbca0f28`), with the six pre-prod review fixes. D-18 soak started 2026-11-11; see .planning/todos/pending/delete-legacy-recipe-sale-confirm.md. Owner confirmed on production 2026-11-11; first real mixed sale INV-000271 ($175.33, phone order, one invoice + one payment, batch SV-B-000254) verified.
Also open: Phase 87 — 87-19 Task 3 (first real sale). 87-20 rollback RETIRED 2026-11-03 (verify 0 mismatches); drift-check false-positive fix pending (quick task)
**Phase 94 COMPLETE 2026-10-27:** live on production `141901a7` (`prod-20261027-1`, Railway `896f6942`; rollback target `90dfb9c1`). B3 (215 typed) + B2 (40 completion dates) applied on staging + prod with owner OK; replay + verify 0 mismatches; D-13 PASS (57d/59d/175); verification passed 5/5; owner signed off. Staging batches now on Postgres (refreshed + flipped 2026-10-27). Open from Phase 94: code review CR-01 + WR-01..04 FIXED 2026-10-28 (6c296bcc..73970cfb), LIVE on prod 2026-10-28 (`3f64da2d`, `prod-20261028-1`, Railway `d8ffd7bd`; rollback `896f6942`); IN-01..05 open; replay CLI needs retry/longer timeout/resume (Apps Script ~14 s per batch); prod recipes lack `beer_category` (Phase 89 gap); batch list/detail age still now − start_date. body-parser patch `13805fe9` LIVE on prod in the same release (CI audit green).
Status: Phase 102 planned (8 plans, sequential waves 1-8, plan check passed on iteration 2), ready to execute. Previous: Phase 99 complete, live on production and owner-confirmed (2026-11-13); next is the v5.0 milestone close-out. The follow-redirects audit fix (`07cc9272`) is live on production since 2026-11-28 (`prod-20261128-1`, Railway `5883a200`, rollback `82a1df0c`). CI "Tests": lint, audit, middleware, frontend and artifact-drift pass; only `test-e2e` is red (needs Cloudflare Access service-token secrets, see `.planning/todos/pending/ci-e2e-cloudflare-access-secrets.md`)
Last activity: 2026-12-01 -- Phase 102 planning complete; Phases 102-109 added from the 2026-11-28 audits; audit fix released to production 2026-11-28 (prod-20261128-1)

**2026-10-27 production cutover (shop open, owner present):**

- **Phase 86 (86-20 COMPLETE).**
  - `OPS_DATA_STORE` and `STAFF_ACCESS_STORE` are `postgres` since 18:13:39Z (deploy `fd9fb39e`).
  - The owner overrode the 7-day bar after 8 days in dual. Post-flip `ops-verify` found 0 mismatches.
  - D-18 is closed: the Config `staff_emails` cell is blanked and the probe returns `unauthorized`.
  - `STAFF_EMAILS` already held 1 owner, so no trim was needed.
  - Record: `86-DUAL-LOG.md`, `86-20-SUMMARY.md`.
- **Phase 87 (87-19 window done).**
  - `BATCHES_STORE=postgres` since 18:40:18Z (deploy `90dfb9c1`).
  - The freeze lasted about 27 minutes and no sales arrived during it.
  - Promoted 214 / 1106 / 72 / 440. Verify found 0 mismatches; parity found 0 differences before and after.
  - Smoke passed; `create_batch` took 79 ms.
  - Record: `87-CUTOVER-LOG.md`.
- **Open:**
  1. The owner runs `setupBatchMirrorNotices()` (AS1, unconfirmed).
  2. 87-19 Task 3: the first real sale creates its batch; record the `create_batch` median.
  3. ~~87-20 rollback week~~ RETIRED 2026-11-03: day-7 `batches-verify` 0 mismatches; snapshots deleted. The daily drift check gives false `missing_in_sheet` alerts (ISO date bug), fix pending.
  4. Rollback order: Phase 87 first. OPS can only go back to `dual` while `BATCHES_STORE=postgres`.
- **Next:** Phase 94 (BrewPad Dashboard v2 foundations), now unblocked.
- **Deadline:** Railway config-as-code (`railway.toml`) stops applying on 2026-12-01. Move those settings to the dashboard first.
- **Still open from before:**
  - Hero copy mentions "stouts" (there is no stout recipe).
  - Handoff §6: whether batch `source` should be editable.
  - Footer price-label legibility.
  - The owner still has to confirm the BrewPad list fix `b8f5a34e`.

Older position notes (Phases 46-51, 76) are kept verbatim under "Accumulated Context → Earlier
position notes".

## Performance Metrics

**Velocity:**

- Total plans completed: 153 (prior milestone v4.1) + 11 (v4.2)
- Average duration: 3 min
- Total execution time: ~3 hrs

## Accumulated Context

### Earlier position notes (moved from Current Position on 2026-10-13, verbatim)

All 5 plans executed 2026-08-31 in 3 waves via parallel worktree executors. Gates green on the fully merged tree: middleware **1514/1514** (101 suites; baseline 1461, +53), frontend **1166/1166** (88 suites; baseline 1158, +8), both linters clean. Nothing pushed to staging or production.

**Plan status — only 50-04 is COMPLETE. The other four are paused at `gate="blocking"` human-verify checkpoints and MUST NOT be treated as done:**

- **50-01** (`lib/helcim.js`) — `voidTransaction` inspects the `/payment/reverse` body via `isReversalConfirmed` and REJECTS with `err.isUnconfirmedVoid` when no positive signal is present, instead of trusting any 2xx. Commits `cb755ed6`/`9d822248`, plus `1ff42de4`/`e12d6f26` closing a collision hole found in orchestrator review: the rejection interpolates Helcim's status, so a status like `reversal_pending` smuggled a substring past `isAlreadyVoidedError` and would have let reconcile silently clear the pending sentinel with no alert. Fixed structurally — `if (err.isUnconfirmedVoid === true) return false;` ahead of the substring match. **No SUMMARY (plan incomplete). Task 3 open: read the raw `[helcim] reverse response for txn=` line from a real prod void and confirm the accept-set.**
- **50-02** (`routes/pos.js`, salesorder-pay) — idempotency lock, deterministic Helcim key (sha256 of the effective key), unique per-attempt terminal reference, pending-charge record, honest `payment_voided`. T-50-11 rule established: on a 90s terminal timeout the lock is deliberately HELD (terminal may still approve late). Deviations: `pos-giftcard.test.js` T6/T7 reference-format assertions updated (they hardcoded the very collision D-50-01b removes), and both pending-charge writes reconciled to store `effectiveKey`. **Task 4 open: live double-tap on a $0.01 SO, confirm exactly ONE Helcim transaction.**
- **50-03** (`routes/pos.js`, confirm) — captured-amount verification (±$0.01, void + 402 on drift) and H4 lock release on failure / retain on unvoided charge. Added `getCardTransactionById` mock scaffolding to 7 pre-existing test files; **zero assertions changed** (verified in orchestrator review). **Task 4 open — HIGHEST BLAST RADIUS: if `getCardTransactionById().amount` is not populated for card-PRESENT transactions, every kiosk sale is charged, voided and 402'd. Run the UAT-RUNSHEET §0.1 read-only probe FIRST — it needs no deploy and gates everything else.**
- **50-04** (`js/kiosk-core.js`) — ✅ COMPLETE. One idempotency key per payment attempt (re-minted only for a genuine retry) + disable-on-click on the sale and salesorder-pay paths, both surfaces via the shared file; `kiosk-core.min.js` rebuilt. Plan premise was partly stale (the mint site had already been hoisted by an unrelated refactor); executor retargeted the RED test at the real remaining defect.
- **50-05** (`routes/pos-recipe.js`, `lib/reconcile.js`) — recipe-sale adopts the money-path primitives + pending record; reconcile now asks Zoho before voiding, with a D-50-08 discriminator routing `salesorder_id`-bearing records to a SALES-ORDER check (salesorder-pay's `fromsalesorder` invoice never carries the kiosk reference, so an invoice-only lookup would misclassify a paid SO as an orphan and void a paying customer). User approved adding `zoho-api` mocks to 3 pre-existing reconcile test files; **zero assertions changed**. **Task 4 open: three read-only Zoho probes (A: does a paid SO's balance go to 0? B: does the fromsalesorder invoice lack the kiosk reference? C: does the invoice reference lookup work for an ordinary kiosk sale?).**

**⚠ Operational behaviour change for the runbook (D-50-07):** while Zoho is unreachable, reconcile no longer auto-voids ANY orphan charge — every case fails closed and accumulates as a pending record for manual review. Correct trade (never void a settled sale), but orphan auto-recovery silently degrades to a manual queue during a Zoho outage.

**Note on the deploy story:** 50-01/02/03/05 all deploy straight to the PRODUCTION Railway middleware — there is no staging middleware for these routes. Every remaining checkpoint therefore needs a prod deploy plus real hardware, and they batch naturally into one terminal session (likely alongside the pending 73/75/76 cutovers). Phase 50 security gate not yet run — no `50-SECURITY.md` exists and `workflow.security_enforcement` is `true`.

**Phase 51 (gift-card-ledger-integrity) — ✅ COMPLETE 2026-09-02, live-verified, all 3 plans done (`51-01` `28c3d37e`, `51-02` `ba88bd9d`, `51-03` `36177ea9`+deploy).** Owner-narrowed scope (2026-09-02): criteria 1/2/6/7 only (the atomicity core) — criteria 3 (M9 sanitizer) and 4 (M18 bounds-checking) deferred to a follow-up phase, criterion 5 (M15 tax parity) moved out entirely. Apps Script Version 51 is the ACTIVE deployment (rollback target: Version 50). Live probes on a disposable test cert all PASS: same-`tx_ref` replay refused (criterion 6), crash-then-retry with a fresh `tx_ref` refused (criterion 7/D-12 — the defect this phase existed to close), `needs_manual_review` durable in a sheet cell (criterion 2), stuck claim cleared by a documented single-cell edit with no redeploy, reload duplicate-credit refused (criterion 1/H7). **Not done:** the Step 8 regression sweep (real kiosk sale + gift card, lookup, void, invoice-number path) — the `GiftCards` tab held no live customer certificates at deploy time so there was no real subject for the sale leg; `TEST-LEDGER-01` and its 4 probe ledger rows are still in the sheet, not yet cleaned up. **MONEY-03 itself is NOT closeable yet** — REQUIREMENTS.md still lists M9/M15/M18 as open. See `.planning/phases/51-gift-card-ledger-integrity/51-03-SUMMARY.md` for full probe data.

**Phase 76 next (as last recorded):** **staging deploy + BrewPad UAT, then prod cutover.** Apps-Script leg already owner-redeployed + live-probed (get_batches ok:true; update_batch + update_batch_schedule recognized on SV-B-000203). Remaining: (1) `git push origin main` → staging middleware auto-deploys + staging frontend; (2) live BrewPad UAT — confirm a GIS silent-refresh / Apps-Script "unauthorized" no longer forces a full re-login, and batch/dashboard/reading/schedule reads+writes flow via `/api/batch/admin-proxy` on `x-session-token`; **specifically re-test the iPad Safari third-party-cookie path** (the diagnosed root cause); (3) prod cutover — deploy middleware then `git push production main`. Verdict `human_needed` (all 11 must-haves + all automated gates green; only live checks remain). See `.planning/phases/76-.../76-VERIFICATION.md`.

**Phase 76 / STAFF-AUTH (BrewPad session-expiry hardening) — ✅ CODE COMPLETE + verified 2026-08-27.** Full single-credential migration (decisions D-01..D-05): BrewPad now authenticates every batch/dashboard/reading/schedule call via middleware `POST /api/batch/admin-proxy` on `x-session-token` only; Google token used solely at login. Dual-token machinery DELETED (not hardened) — `_tokenRefreshTimer`, `_silentRefreshTimer`, `handleUnauthorized`-on-Apps-Script-401, `isUnauthorizedError` all gone (grep 0). Full re-login fires ONLY on a real middleware `res.status===401` (single global `_handleMiddlewareResponse` interceptor), never a body substring. `sv_session` TTL now slides on use (`touchSession` fire-and-forget in `resolveTier`) — no hard 7-day cliff. Apps-Script `doPost` server_token allowlist extended with BrewPad's 10 write actions (owner-redeployed + live-probed). Verifier caught + closed a D-03 gap missed by SUMMARY/tests/lint: a residual `clearSession()` in `onTokenResponse`'s GIS-error else branch (reachable from `doSilentRefreshOnLoad` on iPad-Safari 3p-cookie GIS errors) — reproduced RED then fixed (`fix(76) d79084b3`), min artifact rebuilt via terser. Commits: 76-01 `9a6dc31b`/`a26a9d72`, 76-02 `d202f4a1`/`85ce6a93`/`2f3f6404`/`16c5ffd3`, 76-03 `c739f92d`/`a572275b`/`2e899904`/`d9bb07aa`, gap `fd5048c9`/`d79084b3`. Frontend 1151/1151, middleware 1459/1459, lint clean. Non-code owner sibling still open: review Cloudflare Access session-duration policy for `staging.steinsandvines.ca`.

Milestone: v4.5 Security & Money-Path Closeout — NOT complete (the 2026-07-08 `milestone_complete` flag was false; corrected 2026-07-10). Done: 46 (SEC-02 ✅), 48 (KIOSK-01 ✅ — de-fork live-verified standalone 2026-07-10, 22/22 threats secured), 51 (Phase complete for its narrowed scope 2026-09-02 — MONEY-03 itself still open, see above), 52 (RESIL-01 ✅), 53 (OBS-01 ✅), 54 (kiosk gift-card mgmt ✅ — UAT+security closed 2026-07-10). **Open phases:** 47 (SEC-01 — STATE narrative says closed-on-staging but ROADMAP checkbox is still `[ ]`; needs owner reconciliation), 49 (MONEY-01 — 49-01 code merged, 49-02 live-card UAT pending), 50 (MONEY-02, still gated on its four blocking-human checkpoints). MONEY-03's M9/M18 follow-up and M15 rehome still need their own phase.

**Phase 49 / MONEY-01 (H2) — 49-01 code done, merged to main.** `/api/checkout` now reads back the captured amount (`helcimLib.getCardTransactionById`) and verifies it covers the invoice total (±$0.01) BEFORE side-effects/customerpayments; short/unverifiable → tagged throw routed through the existing `moneyPath.voidWithTimeout` (single void path) → 402. RED→GREEN commits + 13-test regression `checkout-captured-amount.test.js`; full middleware suite 62/1187 green; lint clean. **Pending: 49-02** live-card UAT (checkpoint) — needs the new code deployed and a real card terminal, so it rides a prod deploy / Phase 46 cutover: confirm a legit order still books paid (no false-void) + a tamper attempt is voided.

> **Correction (2026-08-27, Phase 75):** the earlier "no staging middleware exists" claim is FALSE. A staging Railway middleware is live at `svmiddleware-staging.up.railway.app` (health 200) and **auto-deploys on `git push origin main`** — root `railway.toml` watches `zoho-middleware/**`. The staging frontend (`staging.steinsandvines.ca`, behind Cloudflare Access) routes to it by hostname (`js/sheets-config.js:66-67`). Middleware-only changes ARE testable on staging. Caveat: staging and prod share ONE Google Sheet, so batch/data writes on staging hit live production data.

**SEC-02 / Phase 46 (auth re-architecture) — ✅ COMPLETE 2026-07-08.** Owner production cutover (46-10) executed off-hours: new 3-tier auth live (device-token kiosk / Google-session admin+BrewPad / legacy key), all three surfaces verified, `API_SECRET_KEY` rotated → **leaked key dead (403)**, no surface locked out, public checkout intact. 46-10-SUMMARY.md written; ROADMAP + REQUIREMENTS marked SEC-02 closed. Prod now runs `origin/main` (device-token auth). Detail: `docs/RUNBOOK.md` § Phase 46 Auth Cutover Outcome.

**Phase 47 / SEC-01 (H1) — ✅ CLOSED on staging (2026-07-03).** Audit doc untracked+gitignored+excluded (`065ed99`); Actions-based `deploy-staging.yml` strips `.planning/`+audit docs (`7116801`); owner flipped staging Pages source → GitHub Actions; fixed a concurrency-group collision that had cancelled the deploy (`b9ac218`). Verified live: `.planning/` + audit docs → 404, `.well-known/security.txt` + site → 200. **Prod:** audit-doc removal rides the next prod deploy (Phase 46 cutover); prod `.planning/` already stripped pre-existing. Note: `Tests` CI is red on a pre-existing dev-only `form-data` advisory (v4.5 OBS-01 scope).

### Roadmap Evolution

- Phases 102-109 added (2026-12-01) from the two 2026-11-28 audits in `.planning/research/` (beer batch process; ingredient/equipment sales and recipe builder). 102 = live exposure and checkout money fixes (standalone, first). 103-105 = proposed v5.1 Beer Operations (quick fixes; Brew record, brew sheet and tags; packaging and pickup). 106-109 = proposed v5.2 Home-brew Shop & Recipe Builder (fulfilment and honest stock; brewing specs; customer recipe builder; catalogue + "Brew this at home"). Owner reversed the earlier out-of-scope decision on a customer-facing recipe builder (2026-11-28); PROJECT.md to be updated when 108 is planned. Shared pieces to build once: weigh list (104 → 106), ready-for-pickup notice (105 → 106), brewing maths (107 → 108). Open owner questions are listed in both audit files; 104 and 109 are blocked on them. Deferred, no phase yet: brew slots with deposits, cost and margin per batch, server-saved customer recipes, kiosk barcode scanning. v5.0 close-out still pending.

- Phase 101 added (2026-11-10): Kiosk mixed recipe carts and full tenders. The owner reported that adding a recipe cleared the kiosk cart and that recipe checkout skipped the payment-method choice. A guard (bbca0f28, live on prod 2026-11-10) blocks mixing for now; the owner chose a single combined sale (recipe inside /api/kiosk/sale) over two separate charges.

- Phase 100 added (2026-10-29): Limited Releases page and online deposits (LE26 + RQ27, $50 deposit per kit, supplier marketing assets). From todo `limited-releases-page-and-deposits.md` and the two `HANDOFF-limited-releases-*.md` specs. Owner wants it worked next, ahead of Phases 97–99, which stay planned.

- Phase 93 added (2026-10-17): Kiosk ledger week and month views. The owner requested it at Phase 92 UAT and chose per-day summary rows, Mon–Sun weeks and calendar months, and a count + gross footer.

- **Phase 90 added 2026-10-14: BrewPad batch invoice linking.** Owner handoff: 57/206 batches (28%)
  have no `zoho_so_number`. Every automated path links 63/63; the gap is BrewPad manual create
  (`js/brewpad.js:7591` has no invoice field). Kept separate from Phase 89 (different domain, touches the
  Phase 87 batch store, and depends on the open §6 owner decision about whether `source` is editable). Notes:
  `.planning/phases/90-brewpad-batch-invoice-linking/90-NOTES.md`.
  **Widened same day (owner choice):** also covers online grain-order recipe splitting at checkout, with
  milling charged once per order (already true online, `12-checkout.js:1359`). It shares no files with
  the batch-link work, so it should be separate plans.
  **Widened again (owner choice):** a kiosk one-tap canning bundle (owner handoff §B). §A, the can discount
  alias bug, is fixed in `eaf0b8cc` (staging). beer.html cans copy fix `f26946ad` (staging; production hotfix
  pending owner staging check, and it must be re-applied after the 85-13 `d2c66be9` push).

- **Phase 89 added 2026-10-14: Beer category field for recipes.** Owner wants beer recipe cards
  coloured like kit cards, from an explicit settable field rather than keyword inference from the
  free-text `style`. Spans 9 layers and the Apps Script redeploy boundary; must be sequenced with the
  Phase 85 production backfill (missing-header reject trap). Full touchpoint map and open decisions:
  `.planning/phases/89-beer-category-field-for-recipes/89-NOTES.md`.

- **Phase 81 added 2026-09-05: Recipe fermentation timeline.** Owner direction — beer recipes should
  carry a fermentation time so customers get an expected ready date ("ales ~3 weeks, lagers ~5").
  Owner's insight: it is importable from BeerXML, which is correct — `PRIMARY_AGE`/`SECONDARY_AGE`/
  `TERTIARY_AGE`/`AGE` are standard `RECIPE` fields, and `parseBeerXML` (`js/admin.js:9307`) already
  reads these files but extracts only name/style/abv/batch/ibu/colour and discards the timing.
  **Deliberately carved out of Phase 66 (OPS-05), whose criterion 1 already claimed "fermentation
  stages"** — 66 was amended to exclude it so the two do not both claim the same ground; hop timing,
  mash steps and hop-unit normalization stay in 66. Spans 5 layers and crosses the Apps Script
  redeploy boundary (one deployment serves staging AND prod), so the Phase 80 rule applies: add the
  sheet column FIRST, redeploy SECOND. Key risk: BeerXML timing fields are optional and often left at
  the exporting software's default, so they must pass through the importer's existing D-09 review
  table rather than being trusted on import.

- Phase 80 added 2026-09-04: BrewPad waitlist — work the queue (customer link, recipe link, contact action, manual reorder). Owner direction after Phase 78.

- Phase 77 added (2026-08-28): Ferment-in-store catalog filter panel UX. Owner UI report (screenshot): the "Filters & Sort" panel on `products/ferment-in-store.html` is overwhelming, un-scrollable, and wastes horizontal space on the Wine catalogue (238 kits → dozens of chips). Root causes found pre-planning: `.catalog-filter-row` fixed `width:40rem` + centered rows waste side space and force long chip groups into ~7 stacked rows; `.catalog-collapsible.open` has no `max-height`/`overflow` so it expands to full natural height with no internal scroll (`css/styles.css:2008-2041`). Shared `.catalog-*` component (also `products.html`) + `#mobile-catalog-bar` mobile variant — fix must verify desktop + mobile on both surfaces. Frontend-only; CSS-led (styles.css/catalog-subpage.css), JS only if interaction model changes. **NOTE for prod hygiene: beer/cider pages were removed from the site 2026-08-28 (Phase 72 unlaunched placeholders); when this or any phase touches shared nav/CSS, do not reintroduce beer/cider nav links.** Independent frontend polish; not blocked by Phase 76.
- Phase 76 added (2026-08-26): BrewPad session-expiry hardening — diagnosed during Phase 73 staging verification. BrewPad runs two credentials: durable 7-day `sv_session` (localStorage `sv_session_token` → `x-session-token`, authorizes middleware/recipes) vs ephemeral ~1hr Google OAuth token (GIS silent refresh, authorizes Apps-Script admin API). A GIS silent-refresh failure (third-party-cookie restrictions / embedded contexts) or an Apps-Script response containing "unauthorized" trips `handleUnauthorized()` → `clearSession()` which deletes the STILL-VALID `sv_session_token` → forced full re-login + cascading middleware 401s. Fixes (test-first): (1) only clear `sv_session` on a MIDDLEWARE `x-session-token` rejection, not on Apps-Script/Google-token 401; (2) tighten `isUnauthorizedError` from loose substring match to explicit status/flag; (3) non-blocking "reconnect" UX when silent refresh fails but `sv_session` is valid; (4) stretch: unify onto one `x-session-token` credential. Frontend-only (`js/brewpad.js` + min rebuild) unless #4 folded in. Owner non-code sibling: check Cloudflare Access session-duration policy for staging. Independent of 73/74/75; related to Phase 46 auth model.
- Phase 72 added (2026-08-22): Beer & Cider launch announcement pages (`beer.html` + `cider.html`) — owner product-launch ticket, OFF-THEME for the v4.5 money-path milestone (its own phase). Two one-time announcement pages mirroring existing top-level pages exactly (shared header/nav/footer, `<head>`+CSP+OG, `css/` classes, ES5-only, CSP-clean); each announces availability & dates + price & how-to-order, driving ONE action. Owner decisions (2026-08-22): primary CTA → existing ferment **booking flow** (`/api/bookings` + Cal.com, reuse component, no rebuild); build with **placeholder** price/dates/CTA content (owner fills real values before prod promotion); captured as backlog todo first then promoted to a phase. Nav updated across all pages + homepage feature cards; pages cross-link. Frontend-only, no middleware changes; feature branch on staging, prod promotion left to owner. Source: `.planning/todos/pending/beer-cider-launch-pages.md`.
- Phase 70 added (2026-08-12): Kiosk tender types — cash + phone-order card (owner ticket #4; owner chose to build both). Cash: new tender:'cash' branch reusing the /api/kiosk/sale pipeline (price anchoring, Phase 67 pre-charge assertion, idempotency) minus the terminal leg, books Zoho payment_mode:'cash'; extras = change-due calculator + cash+gift-card split. MOTO (phone order): via Helcim's hosted HelcimPay.js iframe (PAN never in our code/DOM — PCI SAQ-A), reusing the hardened /api/payment/initialize + captured-amount verify (Phase 49); the kiosk booking (stock/batch/gift-card) still runs, only the payment leg swaps terminal→HelcimPay. NEVER a card form in our pages (Option C rejected). Owner accepted card-not-present liability. Research-first (HelcimPay-on-kiosk plumbing + Zoho cash mode). Owner side-check (no code): whether the terminal keypad does manual entry (Option A, zero-code alternative). Source: `.planning/todos/pending/kiosk-cash-tender.md`, `kiosk-manual-card-entry-moto.md`.

- Phase 69 added (2026-08-12): BrewPad batch-view UX (owner tickets #2+#3). #2 mark-bottled staleness — completing the Bottling/Packaging task (bulk_update_batch_tasks) doesn't leave Ready-to-Bottle until a reload: server `_invalidateBatchCache` omits the `gds` dashboard-summary key (60s TTL) AND the client checkbox handler renderDashboard()s the cached _dashSummary without refetching. Fix both: add `gds` to the bust list (needs owner Apps Script redeploy, 64-03 pattern) + client refetch of the dashboard summary after a task write. #3 Ready-to-Bottle filter on the batch view, reusing `_dashSummary.readyToBottle` (single source of truth) rather than re-implementing the predicate. Browser-verifiable via Chrome. Source: `.planning/todos/pending/brewpad-bottled-status-stale-ui.md`, `brewpad-ready-to-bottle-filter.md`.

- Phase 68 added (2026-08-11): Kiosk terminal-push latency + cancel double-charge safety (owner ticket — "card reader isn't picking up until I cancel"). Recon found TWO problems: (1) the reader prompt shows before the slow `/api/kiosk/sale` pipeline (cold-cache `rebuildKioskCatalog` + up-to-12s gift-card lookup) reaches `terminalPurchase`; (2) `/api/pos/cancel`→`cancelTerminal()` is a NO-OP, so a cancel after a slow push leaves the reader live with no client polling/confirm → orphan-charge window. Scope: instrument the pipeline (capture the real bottleneck, no guess-fix) + close the cancel/orphan window via the existing moneyPath void/reconcile primitives. Latency root-cause reduction (pipeline reorder/pre-warm) DEFERRED to a telemetry-driven follow-up. Source: `.planning/todos/pending/kiosk-terminal-charge-lag.md`.

- Phase 67 added (2026-07-30): Kiosk tax quote-charge correctness (owner-reported, high priority). Source: `.planning/debug/kiosk-tax-under-quote.md` (INV-000160 — kiosk quoted 5% on a 12% GST+PST item; charge/invoice were correct, kiosk display was not). Scope: pre-charge assertion (server compares client-displayed total vs its computed `grandTotal`, rejects on mismatch instead of documented-ignoring `tax_total`), remove all three silent 5% fallbacks (kiosk-core.js:768 NaN→5, kiosk-core.js:605 `||0` inconsistency, pos.js computeTax `!pct&&!tax_id`→5), client in-memory catalog freshness at cart-start/checkout, regression tests (compound-tax 12% resolution, no-silent-fallback, quote==charge integration).
- Phase 54 added (2026-07-08): Gift-Card Management on the Kiosk Surface (owner-requested). Lookup + void on the staff-only standalone kiosk page (owner runs everything from the kiosk, never the admin-embedded kiosk). Backend: add `/api/kiosk/gift-card/void` to the kiosk device-token scope in `authTiers.js` — **owner decision D-54-GC, consciously supersedes D-46-02/T-46-07** (void was session/admin-only); residual leaked-token-void risk accepted (status-only, reason required, no cash movement). Frontend: kiosk-native `kgcm-*` panel authored in `kiosk-core.js` (admin's modal lives on `openModal`/`closeModal` which don't exist on kiosk), mirroring the `kgcr-` redeem pattern, via injected `buildAuthOptions()`. Depends on Phase 48; **land before the Phase 48 iPad UAT** so both are verified together. Phase 48 UAT scoped to standalone-kiosk-only per the same owner decision. Next: `/gsd:discuss-phase 54`.
- Phase 45 added (2026-06-29): Security & Money-Path Hardening (audit CRITICAL + HIGH). Source: `AUDIT-2026-06-29.md` — 7-lead multi-agent audit, 1 critical + 7 high verified (0 refuted). Headline: admin API key (= Railway `API_SECRET_KEY`) is published in git-tracked, publicly-served `js/sheets-config.js` → re-architect staff auth to server-side Google OAuth (no browser-shipped secret) + rotate. Plus: unguarded PII kiosk GETs, Redis-outage fail-open (rate-limit/locks/idempotency), kiosk `pos.js` re-implements `checkout.js` WITHOUT its safety guards (extract shared primitives — atomic lock, error-propagating payment recording, void-on-failure, timeout reconciliation; closes 4 highs incl. orphan-charge class), CI artifact-drift check, + quick-wins (deploy committed #2 e8b81ce/#10 7c68f05, KIOSK_PIN length-check, gitignore dump.rdb). Out of scope → phases 46+ (mediums/lows: mobile a11y, coverage floors/lint gate, webhook dedup, Sentry money-path, deps). Coordinate with un-started Phase 42 (kiosk de-fork) which overlaps the money-path work.
- Phase 44 added (2026-06-27): Kiosk gift card/certificate full lifecycle (GIFTCARD-01, owner-requested). Captured pre-discussion: full lifecycle (sell/redeem/balance/partial/reload); paper certificate w/ manually-assigned number (no barcode/digital v1); both forked surfaces. CRITICAL: gift-card sale is NOT taxed at sale (tax at redemption) + is a LIABILITY not revenue (Zoho deferred account) — NOT a custom line item. Redemption = tender path. Depends on Phase 43; plan after 43 ships. Interim stopgap: tax-exempt custom line can sell a certificate (no liability accounting).
- Phase 43 added (2026-06-26): Kiosk manual/custom line item with notes (KIOSK-02, owner-requested mid-milestone; independent of Phase 42). Locked decisions: tax = GST 5% default + per-line exempt toggle; price allows negative + large but UI confirms over $2k/negative; taxable custom line needs a GST tax_id (KIOSK_GST_TAX_ID env or catalog auto-discover) else fail-closed so terminal charge == Zoho invoice tax.

### Decisions

- [45-07]: D-12: balance lookup wraps axios.post in Promise.resolve() — fail-open even when Apps Script is unreachable; clamps gcApplied to min(realBalance, grandTotal) in both kiosk/sale and confirm paths before Helcim terminal / Zoho gift-card payment
- [45-07]: D-13: KIOSK_PENDING_CHARGE_PREFIX='kiosk:pending-charge:' (7-day TTL); written after every kiosk/sale terminal push and on salesorder-pay timeout (reference_number, amount, salesorder_id, idempotency_key, created_at); 45-08 reconciliation backstop consumes it
- [44-08 UAT]: Issue+reload money-in flow is DEFECTIVE as shipped — records a creditcard customerpayment (invoice→paid) with no real Helcim charge (phantom revenue). Owner-chosen fix model: **Cart + terminal checkout** — issue/reload add a gift-cert line to the kiosk cart, paid via the normal terminal flow, cert activated on payment SUCCESS (one cart invoice; no standalone pre-paid invoice). Gap G-44-01 in 44-08-UAT.md. Redeem path is correct (already charges terminal).
- [44-07]: GC panel gates terminal push on both surfaces — staff must Skip or Apply+Proceed before terminal starts (prevents accidental charges)
- [44-07]: gift_card_only path (202+pending:false, gift_card_only:true) → immediate /confirm with gift_card, no transaction_id; terminal skipped for full-coverage redemptions
- [44-07]: Management modal (admin-only): kgcm-* IDs; void sub-view is mode-switch within openModal; reason required; 409 = already voided
- [44-05]: Reload ordering asymmetry: reload_gift_card increments balance FIRST before Zoho invoice/payment (protects customer value); Zoho failure logs CRITICAL + needs_manual_review (no auto-reversal, T-44-20 accepted). Void is status-only (no Zoho money movement).
- [44-03]: Issue route void-on-Zoho-failure: void_gift_card(reason:'zoho_invoice_failed') called fire-and-forget when zohoPost throws after Sheets row created (T-44-12 atomic safety). All Apps Script gift-card actions use axios.post (doPost server_token dispatch).
- [44-01]: ZOHO_TAX_ZERO_ID not required for gift-card invoice lines — item's own 0%/EXEMPT setting is sufficient (live Probe B in S&V Zoho). 44-03 and 44-05 must NOT pass a tax_id on gift-card lines.
- [44-01]: payment_mode:'others' accepted by Zoho but defaults to Undeposited Funds (account_id=109900000000000316) — 44-04 must pass explicit account_id for 'Gift Cards Sold' liability when recording gift redemption payment.
- [44-01]: D-04 deferral journal: monthly Dr 'Gift Card Sales' (Income) Cr 'Gift Cards Sold' (Liability) for unredeemed balance from GiftCards sheet; manual bookkeeper cadence, NOT code in v1.
- [44-01]: Confirmed live IDs: KIOSK_GIFT_CARD_ITEM_ID=109900000000873211, Gift Card Sales account_id=109900000000873209.
- [v4.4 Roadmap]: Phases are risk-ordered — low-risk infra/hygiene first (38 `.planning` gitignore, 39 snapshot publish), then 40 facility images (build/asset, no money path), then 41 SKU cart key (public cart, has frontend tests), then 42 kiosk de-fork LAST (highest-risk money-path refactor)
- [v4.4 Roadmap]: Each of the 5 v1 requirements maps to exactly one phase (HYGIENE-01→38, DEPLOY-04→39, ASSET-01→40, CART-01→41, KIOSK-01→42); phases are independent, sequencing is risk-ordering not hard dependency
- [v4.4 Roadmap]: Phase 42 (KIOSK-01) is a behaviour-PRESERVING de-fork — must not weaken the v4.2-hardened money path (terminal charge → Zoho invoice/payment → void-on-failure → dual-cart); success requires existing kiosk tests passing + a new admin-vs-standalone parity check
- [v4.4 Roadmap]: Phase 42 must resolve the existing drift where the kiosk product-type discount feature lives only in kiosk.js — after de-fork it is identical on both the standalone and admin-embedded kiosk surfaces
- [v4.4 Roadmap]: Phase 38 — staging is served directly from the repo (no deploy-strip workflow), so `.gitignore` + `git rm -r --cached .planning` is the actual fix for staging; the prod deploy-strip step stays as defense-in-depth
- [v4.4 Roadmap]: Phase 40 extends the existing product image pipeline (which is complete, 0 missing webp) to facility/about — not a duplicated script
- [v4.3 Roadmap]: Phase 34 (server enrichment) must ship before Phase 35 (scaling) — `cf_type` unit field drives weight-vs-pcs rounding logic
- [v4.3 Roadmap]: Phase 37 (BrewPad Recipe Manager) depends only on Phase 34, not 35/36 — it is independent of the money path and can be sequenced separately if needed
- [v4.3 Roadmap]: SCALE-03/04 and MOD-02 must flow through `pos-recipe.js` / `lib/pricing.js` — never client-trusted pricing
- [v4.3 Roadmap]: Scale factor = target_volume_l ÷ recipe.batch_size_l; linear for weight (kg/g), Math.ceil for pcs/unit
- [v4.3 Roadmap]: Locked-price recipes scale ingredient-cost portion proportionally; service/materials fees stay fixed; dynamic recipes price from scaled ingredient costs
- [v4.3 Roadmap]: Apps Script schema changes (if any in Phase 35/37) require manual redeploy — flag as human-action checkpoint in plans
- [v4.2 Roadmap]: No separate staging middleware — middleware changes deploy to the prod Railway instance; staging site calls prod middleware
- [Phase ?]: D-06 global fee-inclusive: locked recipes now charge locked_price * scale_factor + service_fee + materials_fee at ALL scale factors (even 1x)
- [Phase ?]: SCALE-04: recipe_snapshot now contains scaledIngredients + target_volume_l + scale_factor, enabling batch creation from scaled sale data
- [35-06]: Server-quote approach chosen — client fetches /api/kiosk/recipe-quote (dry-run) to guarantee displayed price === charged price with no client-side drift
- [Phase ?]: 36-01 complete
- [36-02]: detectRecipeSale now forwards target_volume_l + scale_factor onto batch payload from server-built snapshot (T-36-04 mitigated)
- [36-03]: computeRecipeQuote extended with modifiedIngredients 5th param; all three money-path entry points (quote/sale/confirm) price via computeModifiedRecipeTotal; confirm snapshot freezes modified_base_ingredients + is_modified (MOD-02)
- [Phase ?]: No save-as-new affordance on kiosk surface — UI-SPEC §2 confirmed (36-05)
- [Phase ?]: GAP-4: kioskFetchRecipeQuote write paths ungated; server total written to #kiosk-recipe-summary-price (D-06)
- [Phase ?]: GAP-5: .kiosk-recipe-prompt-view toggled on admin #kiosk-recipe-prompt for bounded scroll; Add-to-Cart sticky bottom:0
- [Phase ?]: GAP-6: #tab-kiosk .admin-input + .kiosk-volume-input font-size:1rem prevents iOS auto-zoom; admin bundle rebuilt via npm run build
- [Phase ?]: GAP-7: #kiosk-recipe-price-preview standalone card outside modify-wrap; save-as-new below Add-to-Cart; .btn-secondary 44px targets; .kiosk-modify-group-header td CSS class
- [36-18]: GAP-8: kioskFetchRecipeQuote drops sale-type gate; uses in-store preview default; re-renders #kiosk-recipe-ingredients from scaled quote.ingredients on both admin + kiosk surfaces
- [36-20]: handleCardTransaction must resolve invoice+status via getCardTransactionById API primary path — Helcim minimal webhook payload never includes event.data fields; device-pending fallback caches APPROVED only when Redis has a pending invoice (no false positives)
- [Phase ?]: 36-21: BrewPad session fast path — valid stored token bypasses Google silent-refresh; checkAuthorization fallback on error not authorized:false
- [36-22]: afterBatchWrite opts.listAffecting=false for plato/task writes (no list card impact); refreshOpenDetail async-safe via _selectedBatchId guard; task toggles use task.batch_id not _selectedBatchId
- [Phase ?]: 44-02: balance-write column resolution is runtime (headers.indexOf) in all handlers except issueGiftCard appendRow — robust to column reordering
- [Phase ?]: 44-02: updateGiftCardInvoice has no LockService — invoice number overwrite is idempotent and safe without a mutex
- [Phase ?]: 44-02: get_gift_cards routed to Google OAuth doGet (admin panel), not server_token — follows existing batch-tracking list pattern
- [Phase ?]: giftCardActivationFailed closure preferred over promise rejection — invoice is paid; must not propagate to outer catch (void trigger)
- [Phase ?]: runConfirm() extracted from router.post callback to allow confirm-level Redis idempotency check to wrap full confirm body (mirrors sale handler pattern)
- [Phase ?]: resolveDiscount gift_cert exclusion (Rule 2): discounting a gift cert face value is semantically wrong; all three discount scope loops exclude gift_cert lines
- [44-10]: alert() used for gift_card_activation_failed (blocking native dialog on both kiosk.js + admin.js D-08 parity); cert number(s) shown; staff cannot skip before cleanup
- [44-10]: gift_cert cart line adds certificate to kiosk cart on both surfaces (D-08 parity); activated post-payment by 44-09 confirm chain; _kioskGiftCertCounter separate from _kioskCustomCounter to avoid key collisions
- [45-05]: D-11 complete — shared lib/money-path.js created (acquireIdempotencyLock, assertTxnNotReplayed, markTxnUsed, rejectWithVoid, voidWithTimeout); checkout.js refactored to consume it (zero behaviour change); pos.js adoption in 45-06/07/08. When wiring pos.js: pass module-scope helcimLib/mailer/eventLog as explicit deps to rejectWithVoid and voidWithTimeout calls for Jest-safe mock behavior
- [Phase 54-01]: D-54-GC executed — /api/kiosk/gift-card/void added to KIOSK_ROUTES, superseding D-46-02/T-46-07 (owner-accepted residual risk: status-only, reason-required, logged)
- [Phase 54-01]: D-54-GC-a executed — device-403 void tests flipped to not-403 in both auth-tiers-guard.test.js and pos-auth-tier.test.js; all other admin-grade device-403 negatives (PII/BrewPad/admin GET) left untouched
- [Phase 54-02]: Gift Cards entry button placed in shell-user bar next to Device Settings (not sales toolbar/discount popover) per D-54-01
- [Phase 54-02]: Reused kiosk-discount-mgmt-modal CSS classes for kgcm- overlay (generic, not id-scoped) — no CSS file changes needed
- [Phase 54-03]: Kiosk gift-card mgmt test uses real timers (no synchronous setTimeout mock) so flushPromises() drains the fetch(...).then().then() microtask chain, matching admin-gift-card-mgmt.test.js
- [Phase 72-01]: Secondary CTA link uses class="btn-secondary" alone (not "btn btn-secondary") — matches site-wide convention confirmed by repo grep; avoids conflicting CSS rules
- [Phase 72-01]: Added net-new twitter:title/twitter:description tags on beer.html/cider.html — about.html shell has no pre-existing twitter:title/description to inherit from (only twitter:card=summary)
- [Phase 72-02]: Stale beer waitlist banner repurposed (not removed) into a live Now Available Beer banner; orphaned beer-waitlist-iframe removed since its form target no longer exists (setupBeerWaitlistForm is null-guarded, no JS regression)
- [Phase 72-02]: content/home.json beer-title/beer-text updated and cider-title/cider-text added — required fix, since js/modules/13-init.js overwrites [data-content] elements from content/home.json at runtime and would have silently reverted the new banner HTML text
- [Phase 72-03]: Owner approved phase 72 first pass at the Task 2 checkpoint ("cool, seems good for the first pass"); banner disposition (repurposed stale waitlist banner into live Beer banner + new Cider banner, waitlist form/iframe removed) confirmed by approval, no revision requested
- [Phase 87]: Phase 87-01: owner approved design Q1-Q20 as recommended (2026-10-09)
- [Phase 87]: 87-17: owner approved Phase 87 ASVS review (risks A1-A7, notes A8-A9, public-path hardening) with no changes
- [Phase ?]: [101-04] priceRecipe takes optional preloadedCatalog; recipe data cloned per entry
- [Phase 101]: 101-05: RECIPE_SALE mutex dropped from merged /sale; idempotency lock + deterministic Helcim key protect against double charge
- [Phase ?]: 101-10: recipe-cart totals only from server cart-quote; proceedToPayment refuses while quote not ok

### Quick Tasks Completed

| # | Description | Date | Commit | Directory |
|---|-------------|------|--------|-----------|
| 261002-kkk | Migration guard follow-ups: reject NUL bytes in migration-allowlist, lint zoho-middleware scripts/ | 2026-10-02 | 7dae8f8a | [261002-kkk-migration-guard-follow-ups-reject-nul-by](./quick/261002-kkk-migration-guard-follow-ups-reject-nul-by/) |
| Phase 101 P04 | 20min | 2 tasks | 2 files |
| Phase 101 P05 | 45min | 3 tasks | 3 files |
| Phase 101 P10 | 40min | 2 tasks | 7 files |

### Pending Todos

- `remove-dead-beer-waitlist-handler.md` — **SUPERSEDED 2026-09-02, read before acting.** Its original instruction (delete `setupBeerWaitlistForm()` + its test as dead code) is now UNSAFE: phase 74-06 rewired that handler to the live `#beer-waitlist-form` on `beer.html`, so deleting it would take down beer waitlist signups. Only the `page === 'home'` call site (`js/modules/13-init.js:380`) is genuinely dead.

### Blockers/Concerns

- **[45 plan] Decision-coverage override (approved 2026-06-29):** Phase 45 plans intentionally do NOT cover D-01..D-05 (auth re-architecture — the CRITICAL key exposure). These are **split to Phase 46** (owner-approved). Decision-coverage gate is 10/15 by design; the 5 uncovered are the deferred set. verify-phase should treat their absence as expected, not a gap. Interim containment for the CRITICAL ships in Phase 45 Wave 1 (PII guards) + the audit's rotate-now option; residual key-validity-until-cutover risk documented (D-04).
- **[45-02 deploy ordering — plan-checker warning]:** 45-02 ships Wave-1 containments to prod, but 45-05 (checkout→money-path refactor, behaviorally inert) commits in Wave 1 first. Pin 45-02's `railway up` to the 45-01 commit (or gate 45-06/07/08 commits behind 45-02) so un-UAT'd kiosk money-path hardening (45-06/07/08) does NOT reach prod before the 45-09 live-card UAT (D-16/D-17).
- BEER_SALES_ENABLED is now `true` in Railway production (confirmed live 2026-06-26, intentionally enabled) — kiosk recipe sales + recipe discounts are active. (Was previously held false pending the federal brewing licence; ensure the licence status supports live beer sales at the kiosk POS.)
- Apps Script changes require manual redeploy (not in CI) — plan authors must flag this
- 36-02 BLOCKED: Apps Script create_batch handler must accept + persist target_volume_l and scale_factor; manual redeploy needed before SEL-02 is fully closed
- 80-06 Task 3: **§1-§6 all COMPLETE as of 2026-09-05.** Migration, Apps Script redeploy (v54->v55,
  rollback target 54), §4 probes, staging deploy and the full §6 UAT are done and recorded in
  `80-CUTOVER.md`. **UAT final: 13 PASS / 0 PARTIAL / 0 FAIL — every leg run, every leg green.**

  - **Leg 7 (contact end-to-end) PASSED 2026-09-05** — the last runnable leg. Contact sheet resolved
    `cal.com/steins-and-vines-tw8csc/beer-consult` (NOT `batch-start-appointment-kit`), which is the
    live proof of the WR-04 slug-selection fix; `get_waitlist` confirmed `status:"contacted"` +
    `contacted_at:2026-09-05T13:12:57.615Z`; owner confirmed email receipt. This also proved
    `RESEND_API_KEY` is restored on staging via a real successful send.

  - **Leg 4 UPGRADED to full PASS 2026-09-05** after the owner activated more recipes (now 3 active:
    `SV-R-000011`, `SV-R-000003`, `SV-R-000002`). The previously untestable half ran live on a fresh
    disposable row: two attached gave `recipe_ids="SV-R-000011|SV-R-000003"` (**the pipe-delimited
    multi-value assertion, exercised for the first time**), and removing one left exactly
    `"SV-R-000003"` with no stray pipe.

  - **Leg 13 (cleanup): first round DONE by owner and verified** — all five original probe rows and
    the Zoho test contact are gone; sheet confirmed back to exactly the 6 real customers.
    **ONE new row outstanding:** `phase80-uat4@example.com` (`210dd746-b666-4c62-87a2-b6bdd8855a31`,
    waiting, `recipe_ids="SV-R-000003"`), created to give leg 4 a subject rather than writing to a
    real customer. **CLEARED by the owner 2026-09-05 and verified** — `get_waitlist` returns exactly
    the 6 real customers, zero probe rows. **Leg 13 is fully closed.** **No UAT leg ever wrote to a
    real customer row** — re-verified after every leg.

  - **✅ PHASE COMPLETE 2026-09-05.** `80-06-SUMMARY.md` written (the missing summary that had kept
    the plan open), `80-VERIFICATION.md` written — verdict **PASSED**: all 5 goal capabilities
    delivered and live-verified, 6/6 plan must-haves, gates green (frontend 1643/1643, middleware
    1582/1582, lint clean), UAT 13/13. ROADMAP marked 6/6 + phase checked.

  - **Still open, NOT blocking the phase:** (a) production cutover §7, batched with 51/74/78/79 —
    must carry `CALCOM_EVENT_TYPE_BEER_WAITLIST=6955754` on production Railway or the Contact button
    fails closed there; (b) Phase 78's unrecovered rollback version numbers (inherited, not caused
    here); (c) WR-02 optimistic locking, carried forward by design since closing it needs a 14th
    column and a second redeploy that D-20 forbids.

  - Phase lessons preserved in `80-CUTOVER.md` §8 (the `.continue-here.md` checkpoint was retired).
  - **Queue-order question CLOSED 2026-09-05 (owner).** `beer.html`'s "we work through the list in
    order" remains accurate and stays verbatim. Pinning is NOT a general override: it is only for
    placing a word-of-mouth signup at their true point in the queue, or moving someone who defers.
    Nobody jumps ahead of an earlier signup. `signed_up_at` stays the ordering key and tiebreaker.
    This closes ROADMAP Phase 80 known-constraint 3, which had been left open pending exactly this
    rule.

  - **Production cutover (§7) is explicitly OUT of phase 80 scope** — batches with the pending
    51/74/78/79 pushes. Apps Script v55 already serves prod; frontend/middleware prod push has not
    happened. Non-blocking owner action: set `CALCOM_EVENT_TYPE_BEER_WAITLIST=6955754` on the
    PRODUCTION Railway environment (confirmed on staging, never verified on prod).

## Session Continuity

Last session: 2026-11-11T18:26:24.399Z
Stopped at: Phase 101 UI-SPEC approved
Resume file: None
