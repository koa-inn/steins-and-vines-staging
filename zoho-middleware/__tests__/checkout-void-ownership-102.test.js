'use strict';

/**
 * Phase 102-03 (D-08): /api/checkout only voids / books its own payment.
 * Harness mirrors checkout-captured-amount.test.js (do not edit that file).
 */

jest.mock('../lib/zohoAuth', function () {
  return { init: jest.fn().mockResolvedValue(), isAuthenticated: jest.fn().mockReturnValue(true) };
});
jest.mock('../lib/validateEnv', function () { return jest.fn(); });
jest.mock('../lib/checkRedis', function () { return jest.fn().mockResolvedValue(); });
jest.mock('../lib/checkMailer', function () { return jest.fn(); });
jest.mock('../lib/brewpad-integration', function () {
  return { syncBatch: jest.fn(), init: jest.fn(), createBatchesFromSale: jest.fn() };
});
jest.mock('node-cron', function () { return { schedule: jest.fn() }; });
jest.mock('@sentry/node', function () {
  return { init: jest.fn(), setupExpressErrorHandler: jest.fn(), captureException: jest.fn() };
});
jest.mock('../lib/mailerlite', function () {
  return { isConfigured: jest.fn().mockReturnValue(false), addSubscriber: jest.fn().mockResolvedValue() };
});
jest.mock('../lib/eventLog', function () { return { logEvent: jest.fn() }; });
jest.mock('../lib/inventory-ledger', function () {
  return { decrementStock: jest.fn().mockResolvedValue() };
});
jest.mock('../lib/checkout-helpers', function () {
  var actual = jest.requireActual('../lib/checkout-helpers');
  return Object.assign({}, actual, {
    verifyRecaptcha: jest.fn().mockResolvedValue({ success: true, score: 0.9 })
  });
});
jest.mock('../lib/helcim', function () {
  return {
    isEnabled: jest.fn().mockReturnValue(true),
    initializeCheckout: jest.fn().mockResolvedValue({ checkoutToken: 'tok-test-123' }),
    getDepositAmount: jest.fn().mockReturnValue(10000),
    voidTransaction: jest.fn().mockResolvedValue({ ok: true, transactionId: 'txn-mock' }),
    getTerminalDiagnostics: jest.fn().mockReturnValue({}),
    getDeviceCode: jest.fn().mockReturnValue(''),
    init: jest.fn(),
    verifyWebhookSignature: jest.fn().mockReturnValue(true),
    getCardTransactionById: jest.fn()
  };
});
jest.mock('../lib/zoho-api', function () {
  return { zohoPost: jest.fn(), zohoGet: jest.fn() };
});
jest.mock('../lib/cache', function () {
  return {
    get: jest.fn(),
    set: jest.fn().mockResolvedValue('OK'),
    del: jest.fn().mockResolvedValue(1),
    acquireLock: jest.fn().mockResolvedValue(true),
    isConnected: jest.fn().mockReturnValue(false),
    init: jest.fn().mockResolvedValue(),
    getClient: jest.fn().mockResolvedValue(null)
  };
});
jest.mock('../lib/mailer', function () {
  return {
    sendReservationNotification: jest.fn().mockResolvedValue(),
    sendOfflineOrderNotification: jest.fn().mockResolvedValue(),
    sendVoidFailureAlert: jest.fn().mockResolvedValue(),
    sendCustomerConfirmation: jest.fn().mockResolvedValue()
  };
});
jest.mock('axios', function () {
  return { post: jest.fn().mockResolvedValue({ data: { ok: true } }) };
});

process.env.API_SECRET_KEY = 'test-key';

var request = require('supertest');
var app = require('../server');
process.env.RECAPTCHA_SECRET_KEY = '';

var helcimLib = require('../lib/helcim');
var zohoApi = require('../lib/zoho-api');
var cacheLib = require('../lib/cache');
var mailer = require('../lib/mailer');
var helpers = require('../lib/checkout-helpers');

var REF_OWN = 'WEB-aaaaaaaaaaaaaaaa';
var REF_OTHER = 'WEB-bbbbbbbbbbbbbbbb';
var MOCK_CATALOG = [{ item_id: '12345', name: 'Wine Kit', rate: 49.99, quantity_available: 10 }];

function defaultCacheGet(key) {
  if (key === 'zoho:products') return Promise.resolve(MOCK_CATALOG);
  if (key === 'zoho:services:v2') return Promise.resolve([]);
  if (key === 'zoho:ingredients') return Promise.resolve([{ item_id: '12345', name: 'Wine Kit', rate: 49.99 }]);
  return Promise.resolve(null);
}

function body(overrides) {
  return Object.assign({
    customer: { name: 'Test User', email: 'test@example.com', phone: '' },
    items: [{ item_id: '12345', name: 'Wine Kit', quantity: 1, rate: 49.99 }],
    notes: '',
    cart_key: 'sv-cart-ingredients'
  }, overrides || {});
}

function zohoImpl(endpoint) {
  if (endpoint === '/invoices') {
    return Promise.resolve({ invoice: { invoice_id: 'inv-1', invoice_number: 'INV-001', total: 49.99 } });
  }
  return Promise.resolve({});
}

function flush() { return new Promise(function (r) { setTimeout(r, 30); }); }

beforeEach(function () {
  jest.clearAllMocks();
  process.env.RECAPTCHA_SECRET_KEY = '';
  var locks = {};
  cacheLib.get.mockImplementation(defaultCacheGet);
  cacheLib.acquireLock.mockImplementation(function (k) {
    if (locks[k]) return Promise.resolve(false);
    locks[k] = true;
    return Promise.resolve(true);
  });
  zohoApi.zohoGet.mockResolvedValue({ contacts: [{ contact_id: 'cid-001' }] });
  zohoApi.zohoPost.mockImplementation(zohoImpl);
  helcimLib.voidTransaction.mockResolvedValue({ ok: true });
  helpers.verifyRecaptcha.mockResolvedValue({ success: true, score: 0.9 });
});

describe('early reject (before reCAPTCHA)', function () {
  var bad = { items: [{ name: 'x', quantity: 1, rate: 1 }] }; // missing item_id

  test('foreign reference -> 400, no void, staff alert', async function () {
    helcimLib.getCardTransactionById.mockResolvedValue({ status: 'APPROVED', amount: 5, invoiceNumber: REF_OTHER });
    var res = await request(app).post('/api/checkout')
      .send(body(Object.assign({ payment_token: 'txn-victim', invoice_number: REF_OWN }, bad)));
    await flush();
    expect(res.status).toBe(400);
    expect(helcimLib.voidTransaction).not.toHaveBeenCalled();
    expect(mailer.sendVoidFailureAlert).toHaveBeenCalledTimes(1);
  });

  test('matching reference -> voided', async function () {
    helcimLib.getCardTransactionById.mockResolvedValue({ status: 'APPROVED', amount: 5, invoiceNumber: REF_OWN });
    await request(app).post('/api/checkout')
      .send(body(Object.assign({ payment_token: 'txn-victim', invoice_number: REF_OWN }, bad)));
    await flush();
    expect(helcimLib.voidTransaction).toHaveBeenCalledWith('txn-victim');
  });

  test('legacy (no reference) -> voided as before', async function () {
    helcimLib.getCardTransactionById.mockResolvedValue({ status: 'APPROVED', amount: 5, invoiceNumber: '' });
    await request(app).post('/api/checkout')
      .send(body(Object.assign({ payment_token: 'txn-victim', invoice_number: REF_OWN }, bad)));
    await flush();
    expect(helcimLib.voidTransaction).toHaveBeenCalledWith('txn-victim');
  });
});

describe('reCAPTCHA rejection', function () {
  test('foreign reference -> 400, no void', async function () {
    helpers.verifyRecaptcha.mockResolvedValue({ success: false, score: 0.1 });
    helcimLib.getCardTransactionById.mockResolvedValue({ status: 'APPROVED', amount: 5, invoiceNumber: REF_OTHER });
    var res = await request(app).post('/api/checkout')
      .send(body({ payment_token: 'txn-victim', invoice_number: REF_OWN }));
    await flush();
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/Request could not be verified/);
    expect(helcimLib.voidTransaction).not.toHaveBeenCalled();
  });
});

describe('ownership gate on a well-formed checkout', function () {
  test('foreign payment_token -> 409, no Zoho call, no void, alert', async function () {
    helcimLib.getCardTransactionById.mockResolvedValue({ status: 'APPROVED', amount: 49.99, invoiceNumber: REF_OTHER });
    var res = await request(app).post('/api/checkout')
      .send(body({ payment_token: 'txn-victim', invoice_number: REF_OWN }));
    await flush();
    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: 'Payment could not be verified for this order. Please contact us.' });
    expect(zohoApi.zohoPost).not.toHaveBeenCalled();
    expect(helcimLib.voidTransaction).not.toHaveBeenCalled();
    expect(mailer.sendVoidFailureAlert).toHaveBeenCalledTimes(1);
  });

  test('transaction_id ONLY, foreign reference, no invoice_number -> 409', async function () {
    helcimLib.getCardTransactionById.mockResolvedValue({ status: 'APPROVED', amount: 49.99, invoiceNumber: REF_OTHER });
    var res = await request(app).post('/api/checkout').send(body({ transaction_id: 'txn-victim' }));
    await flush();
    expect(res.status).toBe(409);
    expect(zohoApi.zohoPost).not.toHaveBeenCalled();
    expect(helcimLib.voidTransaction).not.toHaveBeenCalled();
  });

  test('transaction_id ONLY, legacy reference, Zoho failure -> voided (unchanged)', async function () {
    helcimLib.getCardTransactionById.mockResolvedValue({ status: 'APPROVED', amount: 49.99, invoiceNumber: '' });
    zohoApi.zohoPost.mockImplementation(function (endpoint) {
      if (endpoint === '/invoices') return Promise.reject(new Error('zoho down'));
      return Promise.resolve({});
    });
    await request(app).post('/api/checkout').send(body({ transaction_id: 'txn-legacy' }));
    await flush();
    expect(helcimLib.voidTransaction).toHaveBeenCalledWith('txn-legacy');
  });

  test('same foreign txn twice -> two 409s, one alert', async function () {
    helcimLib.getCardTransactionById.mockResolvedValue({ status: 'APPROVED', amount: 49.99, invoiceNumber: REF_OTHER });
    var r1 = await request(app).post('/api/checkout').send(body({ payment_token: 'txn-victim', invoice_number: REF_OWN }));
    var r2 = await request(app).post('/api/checkout').send(body({ payment_token: 'txn-victim', invoice_number: REF_OWN }));
    await flush();
    expect(r1.status).toBe(409);
    expect(r2.status).toBe(409);
    expect(mailer.sendVoidFailureAlert).toHaveBeenCalledTimes(1);
  });

  test('matching reference proceeds to Zoho', async function () {
    helcimLib.getCardTransactionById.mockResolvedValue({ status: 'APPROVED', amount: 49.99, invoiceNumber: REF_OWN });
    var res = await request(app).post('/api/checkout')
      .send(body({ payment_token: 'txn-own', invoice_number: REF_OWN }));
    await flush();
    expect(res.status).not.toBe(409);
    expect(zohoApi.zohoPost).toHaveBeenCalledWith('/invoices', expect.anything());
    expect(helcimLib.voidTransaction).not.toHaveBeenCalled();
  });

  test('dual-cart: same token + reference on two cart_keys both pass the gate', async function () {
    helcimLib.getCardTransactionById.mockResolvedValue({ status: 'APPROVED', amount: 49.99, invoiceNumber: REF_OWN });
    var r1 = await request(app).post('/api/checkout')
      .send(body({ payment_token: 'txn-own', invoice_number: REF_OWN, cart_key: 'sv-cart-ferment' }));
    var r2 = await request(app).post('/api/checkout')
      .send(body({ payment_token: 'txn-own', invoice_number: REF_OWN, cart_key: 'sv-cart-ingredients' }));
    expect(r1.status).not.toBe(409);
    expect(r2.status).not.toBe(409);
  });
});

// Review CR-01: ownership that cannot be proven must fail closed.
describe('ownership cannot be verified (review CR-01)', function () {
  test('early reject with readback failure -> 400, no void, staff alert', async function () {
    helcimLib.getCardTransactionById.mockRejectedValue(new Error('helcim timeout'));
    var res = await request(app).post('/api/checkout')
      .send(body({ items: [], payment_token: 'txn-own', invoice_number: REF_OWN }));
    await flush();
    expect(res.status).toBe(400);
    expect(helcimLib.voidTransaction).not.toHaveBeenCalled();
    expect(mailer.sendVoidFailureAlert).toHaveBeenCalledTimes(1);
  });

  test.each([
    ['payment_token', { payment_token: '050641064', invoice_number: REF_OWN }],
    ['transaction_id', { transaction_id: '050641064' }],
    ['payment_token with empty cart', { items: [], payment_token: '050641064', invoice_number: REF_OWN }]
  ])('non-canonical numeric %s -> 400, no readback, no void', async function (label, overrides) {
    helcimLib.getCardTransactionById.mockResolvedValue({ status: 'APPROVED', amount: 49.99, invoiceNumber: '' });
    var res = await request(app).post('/api/checkout').send(body(overrides));
    await flush();
    expect(res.status).toBe(400);
    expect(helcimLib.getCardTransactionById).not.toHaveBeenCalled();
    expect(helcimLib.voidTransaction).not.toHaveBeenCalled();
    expect(zohoApi.zohoPost).not.toHaveBeenCalled();
  });

  test('canonical numeric payment_token still passes the gate', async function () {
    helcimLib.getCardTransactionById.mockResolvedValue({ status: 'APPROVED', amount: 49.99, invoiceNumber: REF_OWN });
    var res = await request(app).post('/api/checkout')
      .send(body({ payment_token: '50641064', invoice_number: REF_OWN }));
    await flush();
    expect(res.status).not.toBe(400);
    expect(res.status).not.toBe(503);
    expect(zohoApi.zohoPost).toHaveBeenCalledWith('/invoices', expect.anything());
  });
});

// Review WR-06: the refusal must not wait on, or be lost to, the staff alert.
describe('foreign refusal does not depend on the staff alert (review WR-06)', function () {
  afterEach(function () {
    mailer.sendVoidFailureAlert.mockReset();
    mailer.sendVoidFailureAlert.mockResolvedValue();
    helcimLib.isEnabled.mockReset();
    helcimLib.isEnabled.mockReturnValue(true);
  });

  test('409 is sent while the alert email is still pending', async function () {
    mailer.sendVoidFailureAlert.mockReturnValue(new Promise(function () {}));
    helcimLib.getCardTransactionById.mockResolvedValue({ status: 'APPROVED', amount: 49.99, invoiceNumber: REF_OTHER });
    var res = await request(app).post('/api/checkout')
      .send(body({ payment_token: 'txn-victim', invoice_number: REF_OWN })).timeout(2000);
    expect(res.status).toBe(409);
    await flush();
    expect(mailer.sendVoidFailureAlert).toHaveBeenCalledTimes(1);
  });

  test('409 is sent when the alert throws synchronously', async function () {
    mailer.sendVoidFailureAlert.mockImplementation(function () { throw new Error('smtp exploded'); });
    helcimLib.getCardTransactionById.mockResolvedValue({ status: 'APPROVED', amount: 49.99, invoiceNumber: REF_OTHER });
    var res = await request(app).post('/api/checkout')
      .send(body({ payment_token: 'txn-victim', invoice_number: REF_OWN })).timeout(2000);
    expect(res.status).toBe(409);
    expect(helcimLib.voidTransaction).not.toHaveBeenCalled();
  });

  test('an unexpected throw inside checkout processing answers 500 instead of hanging', async function () {
    helcimLib.getCardTransactionById.mockResolvedValue({ status: 'APPROVED', amount: 49.99, invoiceNumber: REF_OWN });
    helcimLib.isEnabled.mockImplementation(function () { throw new Error('unexpected'); });
    var res = await request(app).post('/api/checkout')
      .send(body({ payment_token: 'txn-own', invoice_number: REF_OWN })).timeout(2000);
    expect(res.status).toBe(500);
    expect(zohoApi.zohoPost).not.toHaveBeenCalled();
  });
});
