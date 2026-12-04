'use strict';

/**
 * Shared money-path safety primitives — D-11
 *
 * Extracted from routes/checkout.js so that routes/checkout.js and
 * routes/pos.js share a single source of truth for:
 *   - Idempotency lock acquisition (acquireIdempotencyLock)
 *   - Transaction-ID replay guard (assertTxnNotReplayed / markTxnUsed)
 *   - Void-before-reject (rejectWithVoid)
 *   - Void-on-failure with timeout (voidWithTimeout)
 *
 * Lazy-require pattern mirrors lib/checkout-helpers.js:
 *   - External dependencies are required at call time, not at module load.
 *   - This avoids circular dependencies and makes Jest mocking transparent.
 *
 * pos.js is wired to this lib in plans 45-06 / 45-07 / 45-08.
 * DO NOT modify the exported function signatures without updating those plans.
 */

var log = require('./logger');
var eventLog = require('./eventLog');
var captureExceptionSafe = require('./sentry-capture').captureExceptionSafe;
var zohoApiLib = require('./zoho-api');
var zohoGet = zohoApiLib.zohoGet;
var zohoPost = zohoApiLib.zohoPost;

// Lazy-require helpers — called once per function invocation if deps not provided
function getHelcim() { return require('./helcim'); }
function getMailer() { return require('./mailer'); }
function getWithTimeout() { return require('./checkout-helpers').withTimeout; }

/** Default idempotency key TTL (seconds) — matches checkout.js constant */
var CHECKOUT_IDEMPOTENCY_TTL = 600; // 10 minutes

/**
 * Acquire an idempotency lock for a checkout request.
 *
 * Replicates the lock gate from routes/checkout.js (lines 158-185).
 *
 * @param {object} cacheLib  - lib/cache instance (pass explicitly for testability)
 * @param {string} key       - Idempotency key from the request
 * @param {number} ttl       - Lock TTL in seconds (default: CHECKOUT_IDEMPOTENCY_TTL)
 * @param {object} [opts]    - { isProd?: boolean } — overrides NODE_ENV detection
 * @returns {Promise<{status: 'replay'|'acquired'|'contention'|'failclosed', cached?}>}
 *
 * Discriminated results:
 *   replay      — key already cached; caller should return 201 with result.cached
 *   acquired    — lock acquired; caller should proceed to checkout
 *   contention  — lock already held (concurrent duplicate) → caller returns 409
 *   failclosed  — Redis error in production → caller returns 409 (fail-CLOSED)
 *
 * In development (NODE_ENV unset / non-production), Redis errors return 'acquired'
 * (fail-OPEN) for local development convenience.
 */
async function acquireIdempotencyLock(cacheLib, key, ttl, opts) {
  var options = opts || {};
  var isProd = ('isProd' in options) ? !!options.isProd : (process.env.NODE_ENV === 'production');
  var lockTtl = ttl || CHECKOUT_IDEMPOTENCY_TTL;

  try {
    var cached = await cacheLib.get(key);
    if (cached) {
      log.info('[money-path] Idempotent replay: ' + key);
      return { status: 'replay', cached: cached };
    }
    var lockAcquired = await cacheLib.acquireLock(key, lockTtl);
    if (!lockAcquired) {
      return { status: 'contention' };
    }
    return { status: 'acquired' };
  } catch (e) {
    if (isProd) {
      log.warn('[money-path] Redis unavailable for idempotency-key lock — rejecting in prod (fail closed): ' + e.message);
      return { status: 'failclosed' };
    }
    log.warn('[money-path] Redis unavailable for idempotency-key lock — allowing through (dev): ' + e.message);
    return { status: 'acquired' };
  }
}

/**
 * Assert that a Helcim transaction ID has not already been processed.
 *
 * Replicates routes/checkout.js lines 248-270.
 * ALWAYS fails CLOSED on Redis error — a charged transactionId must never
 * create a duplicate Zoho order, regardless of environment.
 *
 * @param {object} cacheLib     - lib/cache instance
 * @param {string} transactionId - Helcim transaction ID to check
 * @param {string} [suffix]     - Cart-key suffix (e.g. ':sv-cart-ferment')
 * @returns {Promise<{status: 'ok'|'replay'|'failclosed'}>}
 */
async function assertTxnNotReplayed(cacheLib, transactionId, suffix) {
  var txnKey = 'helcim:txn:' + transactionId + (suffix || '');
  try {
    var existing = await cacheLib.get(txnKey);
    if (existing) {
      log.warn('[money-path] Replay attack detected — transaction_id already used: ' + transactionId);
      return { status: 'replay' };
    }
    return { status: 'ok' };
  } catch (e) {
    // Redis unavailable — fail closed always: a charged transactionId must never
    // create a duplicate Zoho order (no dev/prod distinction for the replay guard)
    log.warn('[money-path] Redis unavailable for transactionId replay check — rejecting (fail closed): ' + e.message);
    return { status: 'failclosed' };
  }
}

/**
 * Mark a Helcim transaction ID as used in Redis.
 *
 * Replicates routes/checkout.js lines 718-724.
 * Call immediately after a successful Zoho order creation.
 * Failures are swallowed (best-effort — the order is already created).
 *
 * @param {object} cacheLib     - lib/cache instance
 * @param {string} transactionId - Helcim transaction ID
 * @param {string} [suffix]     - Cart-key suffix (e.g. ':sv-cart-ferment')
 * @param {number} [ttl]        - TTL in seconds (default: 86400 = 24 hours)
 * @returns {Promise<void>}
 */
function markTxnUsed(cacheLib, transactionId, suffix, ttl) {
  var txnKey = 'helcim:txn:' + transactionId + (suffix || '');
  return cacheLib.set(txnKey, 'used', ttl || 86400).catch(function () {});
}

/**
 * Reject a checkout request, voiding any already-charged Helcim payment first.
 *
 * Replicates routes/checkout.js lines 45-61.
 *
 * The card is charged inside the HelcimPay iframe BEFORE the route handler runs.
 * A bare res.status(4xx) reject would orphan the charge (money taken, no order,
 * no void) — exactly the Jun 2026 incident (Helcim 50641064 / INV-000118).
 *
 * Fire-and-forget: the void runs asynchronously; the rejection response is sent
 * immediately. sendVoidFailureAlert is called if the void itself fails.
 *
 * Only attempts a void when a plausibly-valid payment_token is present.
 *
 * @param {object} res      - Express response object
 * @param {object} body     - Request body (used to read body.payment_token)
 * @param {number} status   - HTTP status code to send (e.g. 400)
 * @param {string} errorMsg - Error message for the response body
 * @param {object} [deps]   - { helcim?, mailer? } — lazily defaulted from lib/
 */
function rejectWithVoid(res, body, status, errorMsg, deps) {
  var helcim = (deps && deps.helcim) || getHelcim();
  var mailer = (deps && deps.mailer) || getMailer();
  var token = body && body.payment_token;
  if (typeof token === 'string' && token.length > 0 && token.length <= 500 && helcim.isEnabled()) {
    log.error('[money-path] Early reject after charge — voiding txn=' + token +
      ' (' + status + ': ' + errorMsg + ')');
    eventLog.logEvent('checkout.void_early_reject', {
      status: status,
      reason: String(errorMsg).substring(0, 80)
    });
    voidIfOwned(helcim, token, body && body.invoice_number, {
      mailer: mailer,
      reqId: (deps && deps.reqId) || null,
      phase: 'void_early_reject',
      reason: 'Early validation reject (' + status + ': ' + errorMsg + ')'
    });
  }
  return res.status(status).json({ error: errorMsg });
}

/** Server-minted web checkout reference bound at /api/payment/initialize (D-08). */
var WEB_REF_RE = /^WEB-[0-9a-f]{16}$/;

/**
 * A transaction id is canonical when the readback (raw string in the URL) and
 * the void (all-digit ids are sent as integers) are certain to address the
 * same Helcim transaction. An all-digit id must therefore have no leading zero
 * and fit a safe integer; other strings pass through both calls unchanged.
 */
function isCanonicalTxnId(id) {
  if (typeof id !== 'string' || id.length === 0) return false;
  if (!/^\d+$/.test(id)) return true;
  return /^[1-9]\d{0,14}$/.test(id);
}

/**
 * Classify whether a Helcim transaction (as read back) belongs to this checkout.
 *   unverifiable - readback missing / not an object
 *   legacy       - transaction carries no reference (pre-binding)
 *   owned        - reference equals the request's well-formed WEB- reference
 *   foreign      - any other reference
 */
function classifyTxnOwnership(readback, expectedRef) {
  if (!readback || typeof readback !== 'object') return 'unverifiable';
  if (!readback.invoiceNumber) return 'legacy';
  if (typeof expectedRef === 'string' && WEB_REF_RE.test(expectedRef) &&
      readback.invoiceNumber === expectedRef) {
    return 'owned';
  }
  return 'foreign';
}

/**
 * Send the foreign-transaction staff alert at most once per txn id per hour.
 * If the dedupe lock is unavailable, send anyway (visibility over silence).
 * The returned promise never rejects.
 */
function alertForeignTxnOnce(cacheLib, mailer, payload) {
  var lock;
  try {
    lock = (cacheLib && typeof cacheLib.acquireLock === 'function')
      ? Promise.resolve(cacheLib.acquireLock('checkout:foreign-txn-alert:' + payload.txnId, 3600))
      : Promise.resolve(true);
  } catch {
    lock = Promise.resolve(true);
  }
  return lock.catch(function () { return true; }).then(function (acquired) {
    if (!acquired) return null;
    return Promise.resolve(mailer.sendVoidFailureAlert(payload)).catch(function () {});
  }).catch(function (alertErr) {
    // Never reject: callers answer the customer regardless of the alert (WR-06).
    log.error('[money-path] Foreign-transaction alert failed for txn=' + payload.txnId + ': ' + (alertErr && alertErr.message));
    return null;
  });
}

/**
 * Void a charged transaction only if it is ours (or carries no reference).
 * A transaction whose reference differs from expectedRef is NOT voided; staff
 * are alerted instead. Fails closed: when ownership cannot be proven (readback
 * failed or returned nothing usable, or the id is not canonical) nothing is
 * voided and staff are alerted to check Helcim by hand.
 * A helcim without a readback function voids immediately.
 *
 * @param {object} helcim
 * @param {string} token       - Helcim transaction id
 * @param {string} expectedRef - request invoice_number
 * @param {object} opts        - { mailer, reqId, phase, reason, cache }
 * @returns {Promise<{voided:boolean, ownership:string}>}
 */
function voidIfOwned(helcim, token, expectedRef, opts) {
  var o = opts || {};
  var mailer = o.mailer || getMailer();
  var phase = o.phase || 'void_early_reject';
  var reason = o.reason || '';

  function doVoid(ownership) {
    var p;
    try { p = Promise.resolve(helcim.voidTransaction(token)); } catch (e) { p = Promise.reject(e); }
    p.catch(function (vErr) {
      log.error('[money-path] Void failed for txn=' + token + ' (' + phase + '): ' + vErr.message);
      captureExceptionSafe(vErr, {
        level: 'error',
        tags: { reqId: o.reqId || null, txnId: token, phase: phase }
      });
      mailer.sendVoidFailureAlert({
        txnId: token,
        amount: 0,
        error: reason + ' — void failed: ' + vErr.message,
        timestamp: new Date().toISOString()
      }).catch(function () {});
    });
    return { voided: true, ownership: ownership };
  }

  function skipUnverifiable(why) {
    log.error('[money-path] Not voiding txn=' + token + ' phase=' + phase + ' — ownership unverifiable: ' + why);
    eventLog.logEvent('checkout.void_skipped_unverifiable', { phase: phase, reason: String(reason).substring(0, 80) });
    captureExceptionSafe(new Error('Void skipped: payment ownership unverifiable'), {
      level: 'warning',
      tags: { reqId: o.reqId || null, txnId: token, phase: phase }
    });
    var cacheLib = o.cache;
    if (!cacheLib) { try { cacheLib = require('./cache'); } catch { cacheLib = null; } }
    return alertForeignTxnOnce(cacheLib, mailer, {
      txnId: token,
      amount: 0,
      error: 'Payment was not voided: its ownership could not be verified (' + why + '). ' +
        (reason ? reason + '. ' : '') + 'Check Helcim and void by hand if this charge has no order.',
      timestamp: new Date().toISOString()
    }).then(function () { return { voided: false, ownership: 'unverifiable' }; });
  }

  if (!isCanonicalTxnId(token)) {
    return skipUnverifiable('malformed transaction id');
  }

  if (typeof helcim.getCardTransactionById !== 'function') {
    return Promise.resolve(doVoid('legacy'));
  }

  var readP;
  try { readP = Promise.resolve(helcim.getCardTransactionById(token)); } catch (e) { readP = Promise.reject(e); }
  return readP.then(function (readback) {
    var cls = classifyTxnOwnership(readback, expectedRef);
    if (cls === 'unverifiable') return skipUnverifiable('empty readback');
    if (cls !== 'foreign') return doVoid(cls);
    log.error('[money-path] Refusing to void foreign txn=' + token + ' phase=' + phase);
    eventLog.logEvent('checkout.void_refused_foreign_txn', { phase: phase, reason: String(reason).substring(0, 80) });
    captureExceptionSafe(new Error('Void refused: payment reference mismatch'), {
      level: 'warning',
      tags: { reqId: o.reqId || null, txnId: token, phase: phase }
    });
    var cacheLib = o.cache;
    if (!cacheLib) { try { cacheLib = require('./cache'); } catch { cacheLib = null; } }
    return alertForeignTxnOnce(cacheLib, mailer, {
      txnId: token,
      amount: (readback && readback.amount) || 0,
      error: 'Void refused and not voided: payment reference does not match this checkout (possible tampering). Check Helcim; no action was taken.',
      timestamp: new Date().toISOString()
    }).then(function () { return { voided: false, ownership: 'foreign' }; });
  }, function (rbErr) {
    return skipUnverifiable('readback failed: ' + ((rbErr && rbErr.message) || 'unknown error'));
  });
}

/**
 * Void a Helcim transaction wrapped in a timeout.
 *
 * Replicates routes/checkout.js lines 825-873 (the void-on-failure block).
 * Returns a promise that resolves when the void has settled (success, timeout,
 * or failure) so callers can send the HTTP response in a .then() continuation.
 *
 * Timeout handling (mirrors checkout.js:846):
 *   - Timeout: logs for manual reconciliation; does NOT send a mailer alert.
 *   - Non-timeout error: logs CRITICAL + fires sendVoidFailureAlert.
 *
 * @param {object} helcimLib  - lib/helcim instance (pass explicitly)
 * @param {string} token      - Helcim transactionId to void
 * @param {number} amount     - Order amount (for alert payload)
 * @param {object} [opts]     - { withTimeout?, mailer?, eventLog?, timeoutMs? }
 * @returns {Promise<{ok: boolean, reason?: string}>}
 *   Always resolves (never rejects). `ok` is true ONLY when the void was
 *   confirmed successful. On a declined result, timeout, or error it resolves
 *   `{ ok: false, reason }` (reason: 'declined' | 'timeout' | 'error'). This
 *   lets callers that must not lose an orphan (e.g. the webhook cancel-void
 *   path) preserve their recovery record when the void did not confirm. All
 *   existing callers ignore the resolved value, so this enrichment is
 *   backward-compatible (the parameter signature is unchanged).
 */
function voidWithTimeout(helcimLib, token, amount, opts) {
  var deps = opts || {};
  var timeoutMs = deps.timeoutMs || 8000;
  var mailerDep = deps.mailer || getMailer();
  var eventLogDep = deps.eventLog || eventLog;
  var withTimeoutFn = deps.withTimeout || getWithTimeout();

  return withTimeoutFn(helcimLib.voidTransaction(token), timeoutMs)
    .then(function (voidResult) {
      if (!voidResult || !voidResult.ok) {
        log.error('[money-path] Helcim void returned non-ok: ' + JSON.stringify(voidResult));
        eventLogDep.logEvent('checkout.void_fired', {
          txnId: token,
          voidResult: 'declined'
        });
        // A declined reversal means the charge was NOT reversed — report failure
        // so callers do not treat this as a confirmed void.
        return { ok: false, reason: 'declined' };
      }
      log.info('[money-path] Voided txn=' + token);
      eventLogDep.logEvent('checkout.void_fired', {
        txnId: token,
        voidResult: 'success'
      });
      return { ok: true };
    })
    .catch(function (voidErr) {
      if (voidErr && voidErr.message && voidErr.message.indexOf('Timeout') === 0) {
        // Timeout — log for manual reconciliation; no mailer alert (checkout.js:846)
        log.error('[money-path] Helcim void timed out — manual void required for txn=' + token +
          ': ' + voidErr.message);
        captureExceptionSafe(voidErr, {
          level: 'error',
          tags: { reqId: deps.reqId || null, txnId: token, phase: 'void_failed' }
        });
        return { ok: false, reason: 'timeout' };
      }
      // Non-timeout failure — CRITICAL: alert staff immediately
      var voidFailTs = new Date().toISOString();
      log.error('[money-path] CRITICAL: Void failed for txn=' + token + ': ' + voidErr.message);
      captureExceptionSafe(voidErr, {
        level: 'error',
        tags: { reqId: deps.reqId || null, txnId: token, phase: 'void_failed' }
      });
      eventLogDep.logEvent('checkout.void_failed', {
        txnId: token,
        voidError: voidErr.message
      });
      return mailerDep.sendVoidFailureAlert({
        txnId: token,
        amount: amount,
        error: voidErr.message,
        timestamp: voidFailTs
      }).then(function () {
        return { ok: false, reason: 'error' };
      }).catch(function (mailErr) {
        log.error('[money-path] Void failure alert email failed: ' + mailErr.message);
        return { ok: false, reason: 'error' };
      });
    });
}

/**
 * Ensure an open/sent Zoho invoice exists for a sales order — 71-01.
 *
 * Fixes the kiosk SO-collect money-path bug (webhooks.js:206 pre-fix): a
 * customerpayment booked with `salesorders_to_apply` never reconciles against
 * any bookable invoice. This helper produces the finalized invoice_id a
 * caller must apply the payment to via `invoices: [{ invoice_id, amount_applied }]`.
 *
 * Flow:
 *   1. DEDUP PRE-CHECK — GET /salesorders/{soId} and look for an existing
 *      linked invoice, so a draft SO-invoice is REUSED rather than duplicated
 *      (the debug doc's core "don't duplicate the invoice" constraint).
 *   2. If none found, convert the SO to a new invoice via
 *      /invoices/fromsalesorder?salesorder_id=.
 *   3. FINALIZE — POST /invoices/{id}/status/sent to mark it sent/open (NOT
 *      /submit, which is the approval-workflow endpoint and 400s when approvals
 *      aren't configured). A genuine finalize failure REJECTS (fail-closed:
 *      never return a still-draft invoice_id for payment application). An
 *      "already sent" style error is treated as success — the invoice is already
 *      in the desired open/sent state.
 *
 * DEDUP PRE-CHECK FIELD PATH (documented per 71-01 plan — no in-repo
 * precedent for this shape prior to this change; it is mock-tested only in
 * collect-webhook-reconcile.test.js. 71-03's live-verify MUST confirm this
 * against a real Zoho `GET /salesorders/{id}` response before this is
 * trusted against production SOs — a wrong shape here silently
 * always-creates a new invoice, i.e. duplicate-invoice risk):
 *
 *   salesorder.invoices[].invoice_id   (first entry whose status !== 'void')
 *
 * Fallback (defensive, in case a Zoho SO response ever surfaces it flatly
 * instead of as an array — unverified, kept only as a secondary signal):
 *
 *   salesorder.invoice_id
 *
 * @param {string} soId - Zoho Sales Order ID
 * @returns {Promise<string>} resolves to a finalized (open/sent) invoice_id
 */
function ensureOpenInvoiceForSalesOrder(soId) {
  return zohoGet('/salesorders/' + soId).then(function (data) {
    var so = (data && data.salesorder) || {};
    var linkedInvoices = Array.isArray(so.invoices) ? so.invoices : [];
    var existing = linkedInvoices.filter(function (inv) {
      return inv && inv.invoice_id && (inv.status || '').toLowerCase() !== 'void';
    })[0];
    var existingInvoiceId = (existing && existing.invoice_id) || so.invoice_id || '';

    if (existingInvoiceId) {
      log.info('[money-path] ensureOpenInvoiceForSalesOrder: reusing existing invoice=' +
        existingInvoiceId + ' for SO=' + soId);
      return existingInvoiceId;
    }

    log.info('[money-path] ensureOpenInvoiceForSalesOrder: no linked invoice found — converting SO=' + soId);
    return zohoPost('/invoices/fromsalesorder?salesorder_id=' + soId, {}).then(function (invoiceData) {
      var invoice = (invoiceData && invoiceData.invoice) || {};
      var invoiceId = invoice.invoice_id || '';
      if (!invoiceId) {
        throw new Error('SO->invoice conversion did not return an invoice_id for SO=' + soId);
      }
      return invoiceId;
    });
  }).then(function (invoiceId) {
    // FINALIZE the draft invoice to 'sent'/'open' so a payment can be applied.
    // Use /status/sent — NOT /submit. /submit is the APPROVAL-workflow endpoint
    // and returns 400 (code 113024, "Approvals isn't configured") in orgs
    // without invoice approvals, which left the invoice draft + the payment
    // unapplied (caught on staging 2026-08-19). A genuine finalize failure
    // REJECTS (fail-closed: never apply a payment to a still-draft invoice). An
    // "already sent"/"already open" response is treated as success — the invoice
    // is already in the desired state.
    return zohoPost('/invoices/' + invoiceId + '/status/sent', {}).then(function () {
      return invoiceId;
    }).catch(function (finalizeErr) {
      var msg = ((finalizeErr && finalizeErr.message) || '').toLowerCase();
      var body = '';
      if (finalizeErr && finalizeErr.response && finalizeErr.response.data) {
        try { body = JSON.stringify(finalizeErr.response.data).toLowerCase(); } catch { body = ''; }
      }
      var alreadyOpen = msg.indexOf('already') !== -1 || body.indexOf('already') !== -1;
      if (alreadyOpen) {
        log.info('[money-path] ensureOpenInvoiceForSalesOrder: invoice=' + invoiceId +
          ' already sent/open — treating finalize as success');
        return invoiceId;
      }
      throw finalizeErr;
    });
  });
}

/**
 * Finalize a sales order's invoice and apply a customer payment to it — the ONE
 * correct booking for every "customer paid against an existing SO" money-path
 * (collect webhook + kiosk salesorder-pay). Extracting it keeps those callers
 * from drifting back to the salesorders_to_apply / draft-invoice bug (two
 * independent regressions caught on staging 2026-08-19).
 *
 *   1. ensureOpenInvoiceForSalesOrder(soId) — convert/reuse the SO's invoice and
 *      mark it sent/open (/status/sent).
 *   2. Read the invoice's real balance_due and clamp amount_applied to it: a
 *      prior deposit or SO->invoice tax/rounding can diverge from the charged
 *      amount, so clamping avoids a Zoho 400 over-apply and logs any >1c gap.
 *   3. POST /customerpayments applying to that invoice_id via invoices:[...]
 *      (NEVER salesorders_to_apply, which lands as an unapplied advance).
 *      Sole exception: lib/limited-releases-deposit.js books limited-release deposits as advances (Phase 100 D-01).
 *
 * Fail-closed: rejects on ANY finalize/apply failure — the caller must reverse
 * the charge or write a reconcile record; a rejection here is never "booked".
 *
 * payment.advance (Phase 100 D-02): apply an existing limited-release deposit
 * advance to the invoice via POST /invoices/{id}/credits BEFORE reading
 * balance_due, so the clamp sees the reduced balance. The advance itself was
 * booked by lib/limited-releases-deposit.js.
 *
 * @param {string} soId
 * @param {{customer_id:string, amount:number, payment_mode:string,
 *          reference_number:string, notes:string, date?:string,
 *          advance?:{payment_id:string, amount:number}}} payment
 * @returns {Promise<{invoiceId:string, appliedAmount:number, advanceApplied:number, payment:object}>}
 */
function finalizeSalesOrderInvoiceAndApplyPayment(soId, payment) {
  return ensureOpenInvoiceForSalesOrder(soId).then(function (invoiceId) {
    return applyAdvanceToInvoice(invoiceId, payment.advance).then(function (advanceApplied) {
    return zohoGet('/invoices/' + invoiceId).then(function (invData) {
      var invoice = (invData && invData.invoice) || {};
      var balanceDue = parseFloat(invoice.balance_due);
      var applyAmount = payment.amount;
      var TOLERANCE = 0.01;
      if (isFinite(balanceDue)) {
        applyAmount = Math.min(payment.amount, balanceDue);
        if (Math.abs(payment.amount - balanceDue) > TOLERANCE) {
          log.warn('[money-path] SO-invoice apply: charged $' + payment.amount +
            ' != invoice balance_due $' + balanceDue + ' for SO=' + soId +
            ' invoice=' + invoiceId + ' — applying $' + applyAmount + ' (reconciliation note)');
        }
      } else {
        log.warn('[money-path] SO-invoice apply: balance_due unreadable for invoice=' +
          invoiceId + ' — applying charged amount $' + payment.amount);
      }
      return zohoPost('/customerpayments', {
        customer_id: payment.customer_id,
        payment_mode: payment.payment_mode,
        amount: payment.amount,
        date: payment.date || new Date().toISOString().slice(0, 10),
        reference_number: payment.reference_number,
        notes: payment.notes,
        invoices: [{ invoice_id: invoiceId, amount_applied: applyAmount }]
      }).then(function (paymentResult) {
        return {
          invoiceId: invoiceId,
          appliedAmount: applyAmount,
          advanceApplied: advanceApplied,
          payment: paymentResult
        };
      });
    });
    });
  });
}

/**
 * Apply an existing deposit advance to an invoice (Phase 100 D-02).
 * Re-reads the payment's unused_amount so a retry (credit already applied) is a no-op.
 * @returns {Promise<number>} amount applied (0 when no advance / nothing unused)
 */
function applyAdvanceToInvoice(invoiceId, advance) {
  if (!advance || !advance.payment_id) return Promise.resolve(0);
  return zohoGet('/customerpayments/' + advance.payment_id).then(function (d) {
    var p = (d && d.payment) || {};
    var unused = parseFloat(p.unused_amount);
    if (!isFinite(unused) || unused < 0.01) return 0;
    var amt = Math.min(parseFloat(advance.amount), unused);
    if (!isFinite(amt)) amt = unused;
    return zohoPost('/invoices/' + invoiceId + '/credits', {
      invoice_payments: [{ payment_id: advance.payment_id, amount_applied: amt }]
    }).then(function () { return amt; });
  });
}

module.exports = {
  CHECKOUT_IDEMPOTENCY_TTL: CHECKOUT_IDEMPOTENCY_TTL,
  acquireIdempotencyLock: acquireIdempotencyLock,
  assertTxnNotReplayed: assertTxnNotReplayed,
  markTxnUsed: markTxnUsed,
  rejectWithVoid: rejectWithVoid,
  WEB_REF_RE: WEB_REF_RE,
  isCanonicalTxnId: isCanonicalTxnId,
  classifyTxnOwnership: classifyTxnOwnership,
  voidIfOwned: voidIfOwned,
  alertForeignTxnOnce: alertForeignTxnOnce,
  voidWithTimeout: voidWithTimeout,
  ensureOpenInvoiceForSalesOrder: ensureOpenInvoiceForSalesOrder,
  finalizeSalesOrderInvoiceAndApplyPayment: finalizeSalesOrderInvoiceAndApplyPayment
};
