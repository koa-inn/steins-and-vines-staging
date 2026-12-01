---
phase: 102-live-data-exposure-and-checkout-money-fixes
plan: 03
subsystem: payments
tags: [helcim, checkout, money-path, ownership, security]
requires: [102-02]
provides:
  - "classifyTxnOwnership / voidIfOwned / alertForeignTxnOnce / WEB_REF_RE in lib/money-path.js"
  - "opt-in bind_reference at POST /api/payment/initialize"
  - "ownership gate at top of chargeAndProceed in routes/checkout.js"
affects: [102-05]
tech-stack:
  patterns: ["server-minted payment reference bound at initialize and re-read from Helcim before void/booking"]
key-files:
  created:
    - zoho-middleware/__tests__/money-path-ownership-102.test.js
    - zoho-middleware/__tests__/payment-initialize-bind-102.test.js
    - zoho-middleware/__tests__/checkout-void-ownership-102.test.js
    - .planning/todos/pending/retire-unbound-checkout-payment-paths.md
  modified:
    - zoho-middleware/lib/money-path.js
    - zoho-middleware/routes/payments.js
    - zoho-middleware/routes/checkout.js
decisions:
  - "Gate covers both payment_token and transaction_id-only requests by running before the no-payment_token branch"
  - "Legacy (no reference) and unreadable transactions keep today's behaviour; recorded in follow-up todo"
requirements-completed: [D-08]
metrics:
  tasks: 2
  completed: 2026-12-01
---

# Phase 102 Plan 03: Checkout payment ownership (D-08) Summary

/api/checkout now refuses to void or book a Helcim transaction whose readback reference differs from the request's invoice_number, using a WEB-<16 hex> reference minted at opt-in /api/payment/initialize.

## Tasks and commits

| Task | Commit | Description |
|------|--------|-------------|
| 1 | d31b87f6 | money-path helpers + opt-in reference binding |
| 2 | a7918e0b | ownership gate in checkout.js, reCAPTCHA void via voidIfOwned |
| 2 (docs) | see git log | follow-up todo retire-unbound-checkout-payment-paths.md |

## RED evidence

- Task 1: 14 of 15 new tests failed with `moneyPath.classifyTxnOwnership / voidIfOwned / alertForeignTxnOnce is not a function` and (initialize) `Expected: not undefined` for the missing bound call; rejectWithVoid foreign case failed with `Expected number of calls: 0, Received: 1` (it voided a foreign txn).
- Task 2: 4 of 10 failed before the gate (reCAPTCHA foreign void, foreign payment_token 409, transaction_id-only foreign 409, dedupe); the early-reject cases already passed because Task 1 routed rejectWithVoid through voidIfOwned.

## Tests

- Middleware: 322 suites / 4459 tests passed, 0 failed (baseline 319/4434 + 3 new suites, 25 new tests).
- Frontend: 271 suites / 3736 tests passed, 0 failed (untouched).
- Both linters clean (0 warnings).
- No existing tests modified.

## Deviations from Plan

- [Rule 1 - Lint] Two catch bindings unused in money-path.js triggered `--max-warnings 0`; changed to optional catch binding. No behaviour change.
- Gate ownership log line and alert wording follow the plan; the staff alert for a refused void reuses sendVoidFailureAlert as specified.

## Known Stubs

None.

## Threat surface

No new surface beyond the plan's threat model. Residual T-102-16 (legacy/unreadable transactions) accepted and tracked in the follow-up todo.

## Self-Check: PASSED
