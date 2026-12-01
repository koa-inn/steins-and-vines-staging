var crypto = require('crypto');
var express = require('express');
var helcimLib = require('../lib/helcim');
var log = require('../lib/logger');

var router = express.Router();

/**
 * POST /api/payment/initialize
 * Initialize a HelcimPay.js checkout session.
 * Returns a checkoutToken that the frontend uses to render the payment iframe.
 *
 * Expected body: { amount: number, currency?: string }
 * Returns: { checkoutToken: string, depositAmount: number }
 */
function handlePaymentInitialize(req, res) {
  if (!helcimLib.isEnabled()) {
    return res.status(503).json({ error: 'Payment gateway not configured' });
  }
  var amount = parseFloat(req.body && req.body.amount) || 0;
  if (amount <= 0) {
    return res.status(400).json({ error: 'Invalid amount' });
  }
  // Opt-in (D-08): bind a server-minted reference so /api/checkout can prove
  // the payment belongs to the request before voiding or booking it.
  var bind = !!(req.body && req.body.bind_reference === true);
  var invoiceNumber = bind ? 'WEB-' + crypto.randomBytes(8).toString('hex') : null;
  var initP = bind
    ? helcimLib.initializeCheckout(amount, 'CAD', {
      invoiceNumber: invoiceNumber,
      lineItems: [{ description: 'Online order', quantity: 1, price: amount, total: amount }]
    })
    : helcimLib.initializeCheckout(amount, 'CAD');
  initP
    .then(function (result) {
      var out = { checkoutToken: result.checkoutToken, secretToken: result.secretToken, depositAmount: amount };
      if (bind) out.invoiceNumber = invoiceNumber;
      res.json(out);
    })
    .catch(function (err) {
      log.error('[payment/initialize] Failed: ' + err.message);
      res.status(502).json({ error: 'Payment initialization failed' });
    });
}
router.post('/api/payment/initialize', handlePaymentInitialize);

/**
 * POST /api/payment/void
 * Void a transaction (used when Zoho order creation fails after payment).
 *
 * Expected body: { transaction_id: "..." }
 */
router.post('/api/payment/void', function (req, res) {
  var txnId = req.body && req.body.transaction_id;
  if (!txnId || typeof txnId !== 'string' || txnId.length > 64) {
    return res.status(400).json({ error: 'Invalid transaction_id' });
  }
  if (!helcimLib.isEnabled()) {
    return res.status(503).json({ error: 'Payment gateway not configured' });
  }

  helcimLib.voidTransaction(txnId)
    .then(function () {
      log.info('[payment/void] Voided txn=' + txnId);
      res.json({ ok: true, transaction_id: txnId, status: 'voided' });
    })
    .catch(function (err) {
      log.error('[payment/void] Error: ' + err.message);
      res.status(502).json({ error: 'Transaction void failed' });
    });
});

/**
 * POST /api/payment/refund
 * Refund a deposit (for cancellations).
 *
 * Expected body: { transaction_id: "...", amount: 50.00 }
 */
router.post('/api/payment/refund', function (req, res) {
  var body = req.body;
  if (!body || !body.transaction_id) {
    return res.status(400).json({ error: 'Missing transaction_id' });
  }
  if (typeof body.transaction_id !== 'string' || body.transaction_id.length > 64) {
    return res.status(400).json({ error: 'Invalid transaction_id' });
  }
  if (!helcimLib.isEnabled()) {
    return res.status(503).json({ error: 'Payment gateway not configured' });
  }

  var amount = parseFloat(body.amount);
  if (isNaN(amount) || amount <= 0 || amount > helcimLib.getDepositAmount()) {
    return res.status(400).json({ error: 'Invalid refund amount' });
  }

  helcimLib.refundTransaction(body.transaction_id, amount)
    .then(function (result) {
      log.info('[payment/refund] Refunded txn=' + body.transaction_id + ' amount=' + amount);
      res.json({
        ok: true,
        transaction_id: result.transactionId,
        original_transaction_id: body.transaction_id,
        amount: amount,
        status: 'refunded'
      });
    })
    .catch(function (err) {
      log.error('[payment/refund] Error: ' + err.message);
      res.status(502).json({ error: 'Refund could not be processed' });
    });
});

module.exports = router;
module.exports.handlePaymentInitialize = handlePaymentInitialize;
