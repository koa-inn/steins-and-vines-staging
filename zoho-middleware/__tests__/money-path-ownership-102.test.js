'use strict';

// Phase 102-03 (D-08): payment ownership classification and void gating.

jest.mock('../lib/logger', function () {
  return { info: jest.fn(), warn: jest.fn(), error: jest.fn() };
});
jest.mock('../lib/eventLog', function () {
  return { logEvent: jest.fn() };
});
jest.mock('../lib/sentry-capture', function () {
  return { captureExceptionSafe: jest.fn() };
});
jest.mock('../lib/helcim', function () {
  return { isEnabled: jest.fn().mockReturnValue(true), voidTransaction: jest.fn() };
});
jest.mock('../lib/mailer', function () {
  return { sendVoidFailureAlert: jest.fn().mockResolvedValue() };
});
jest.mock('../lib/cache', function () {
  return { get: jest.fn(), set: jest.fn(), acquireLock: jest.fn().mockResolvedValue(true) };
});

var moneyPath = require('../lib/money-path');
var eventLog = require('../lib/eventLog');

var REF_A = 'WEB-0123456789abcdef';

function flush() { return new Promise(function (r) { setImmediate(r); }); }

describe('classifyTxnOwnership', function () {
  test('unverifiable for falsy / non-object', function () {
    expect(moneyPath.classifyTxnOwnership(null, REF_A)).toBe('unverifiable');
    expect(moneyPath.classifyTxnOwnership(undefined, REF_A)).toBe('unverifiable');
    expect(moneyPath.classifyTxnOwnership('x', REF_A)).toBe('unverifiable');
  });
  test('legacy when no reference on readback', function () {
    expect(moneyPath.classifyTxnOwnership({ invoiceNumber: '' }, REF_A)).toBe('legacy');
    expect(moneyPath.classifyTxnOwnership({}, REF_A)).toBe('legacy');
  });
  test('owned when readback matches a well-formed expected ref', function () {
    expect(moneyPath.classifyTxnOwnership({ invoiceNumber: REF_A }, REF_A)).toBe('owned');
  });
  test('foreign otherwise', function () {
    var rb = { invoiceNumber: REF_A };
    expect(moneyPath.classifyTxnOwnership(rb, undefined)).toBe('foreign');
    expect(moneyPath.classifyTxnOwnership(rb, 'WEB-zzz')).toBe('foreign');
    expect(moneyPath.classifyTxnOwnership(rb, 'WEB-fedcba9876543210')).toBe('foreign');
    expect(moneyPath.classifyTxnOwnership({ invoiceNumber: 'KIOSK-1700000000000' }, REF_A)).toBe('foreign');
    expect(moneyPath.classifyTxnOwnership({ invoiceNumber: 'LR-00112233aabbccdd' }, REF_A)).toBe('foreign');
  });
});

describe('isCanonicalTxnId (review CR-01)', function () {
  test.each(['50641064', '1', 'txn-own', 'tok-123'])('accepts %s', function (id) {
    expect(moneyPath.isCanonicalTxnId(id)).toBe(true);
  });
  test.each([
    ['leading zero', '050641064'],
    ['zero', '0'],
    ['beyond safe integer', '12345678901234567890'],
    ['empty', ''],
    ['number', 50641064],
    ['null', null]
  ])('rejects %s', function (label, id) {
    expect(moneyPath.isCanonicalTxnId(id)).toBe(false);
  });
});

describe('voidIfOwned', function () {
  var helcim, mailer, cache;
  beforeEach(function () {
    jest.clearAllMocks();
    helcim = { voidTransaction: jest.fn().mockResolvedValue({ ok: true }) };
    mailer = { sendVoidFailureAlert: jest.fn().mockResolvedValue() };
    cache = { acquireLock: jest.fn().mockResolvedValue(true) };
  });

  test('no readback function -> synchronous legacy void', function () {
    moneyPath.voidIfOwned(helcim, 'tok-1', REF_A, { mailer: mailer, cache: cache });
    expect(helcim.voidTransaction).toHaveBeenCalledWith('tok-1');
  });

  test.each([
    ['owned', { invoiceNumber: REF_A, amount: 5 }],
    ['legacy', { invoiceNumber: '', amount: 5 }]
  ])('%s -> voids once', async function (cls, rb) {
    helcim.getCardTransactionById = jest.fn().mockResolvedValue(rb);
    var r = await moneyPath.voidIfOwned(helcim, 'tok-1', REF_A, { mailer: mailer, cache: cache });
    expect(helcim.voidTransaction).toHaveBeenCalledTimes(1);
    expect(r.voided).toBe(true);
    expect(r.ownership).toBe(cls);
  });

  // Review CR-01: ownership that cannot be proven must not void (fail closed).
  test('readback rejection -> no void, staff alert', async function () {
    helcim.getCardTransactionById = jest.fn().mockRejectedValue(new Error('boom'));
    var r = await moneyPath.voidIfOwned(helcim, 'tok-1', REF_A, { mailer: mailer, cache: cache });
    expect(helcim.voidTransaction).not.toHaveBeenCalled();
    expect(r.voided).toBe(false);
    expect(r.ownership).toBe('unverifiable');
    expect(mailer.sendVoidFailureAlert).toHaveBeenCalledTimes(1);
    expect(mailer.sendVoidFailureAlert.mock.calls[0][0].error).toContain('not voided');
  });

  test('non-object readback -> no void, staff alert', async function () {
    helcim.getCardTransactionById = jest.fn().mockResolvedValue(null);
    var r = await moneyPath.voidIfOwned(helcim, 'tok-1', REF_A, { mailer: mailer, cache: cache });
    expect(helcim.voidTransaction).not.toHaveBeenCalled();
    expect(r.voided).toBe(false);
    expect(r.ownership).toBe('unverifiable');
    expect(mailer.sendVoidFailureAlert).toHaveBeenCalledTimes(1);
  });

  test('non-canonical numeric id -> no readback, no void', async function () {
    helcim.getCardTransactionById = jest.fn().mockResolvedValue({ invoiceNumber: '', amount: 5 });
    var r = await moneyPath.voidIfOwned(helcim, '050641064', REF_A, { mailer: mailer, cache: cache });
    expect(helcim.getCardTransactionById).not.toHaveBeenCalled();
    expect(helcim.voidTransaction).not.toHaveBeenCalled();
    expect(r.voided).toBe(false);
  });

  test('foreign -> no void, alert + eventLog', async function () {
    helcim.getCardTransactionById = jest.fn().mockResolvedValue({ invoiceNumber: 'WEB-fedcba9876543210', amount: 9 });
    var r = await moneyPath.voidIfOwned(helcim, 'tok-1', REF_A, { mailer: mailer, cache: cache });
    expect(helcim.voidTransaction).not.toHaveBeenCalled();
    expect(r.voided).toBe(false);
    expect(r.ownership).toBe('foreign');
    expect(mailer.sendVoidFailureAlert).toHaveBeenCalledTimes(1);
    expect(mailer.sendVoidFailureAlert.mock.calls[0][0].error).toContain('not voided');
    expect(eventLog.logEvent).toHaveBeenCalledWith('checkout.void_refused_foreign_txn', expect.any(Object));
  });
});

describe('alertForeignTxnOnce', function () {
  var mailer;
  beforeEach(function () { mailer = { sendVoidFailureAlert: jest.fn().mockResolvedValue() }; });

  test('dedupes per txn id', async function () {
    var seen = {};
    var cache = { acquireLock: jest.fn(function (k) {
      if (seen[k]) return Promise.resolve(false);
      seen[k] = true; return Promise.resolve(true);
    }) };
    await moneyPath.alertForeignTxnOnce(cache, mailer, { txnId: 'a' });
    await moneyPath.alertForeignTxnOnce(cache, mailer, { txnId: 'a' });
    expect(mailer.sendVoidFailureAlert).toHaveBeenCalledTimes(1);
    await moneyPath.alertForeignTxnOnce(cache, mailer, { txnId: 'b' });
    expect(mailer.sendVoidFailureAlert).toHaveBeenCalledTimes(2);
    expect(cache.acquireLock).toHaveBeenCalledWith('checkout:foreign-txn-alert:a', 3600);
  });

  test('sends anyway when the lock call rejects', async function () {
    var cache = { acquireLock: jest.fn().mockRejectedValue(new Error('redis down')) };
    await moneyPath.alertForeignTxnOnce(cache, mailer, { txnId: 'a' });
    expect(mailer.sendVoidFailureAlert).toHaveBeenCalledTimes(1);
  });
});

describe('alertForeignTxnOnce never rejects (review WR-06)', function () {
  test('resolves when the mailer throws synchronously', async function () {
    var mailer = { sendVoidFailureAlert: jest.fn(function () { throw new Error('smtp exploded'); }) };
    var cache = { acquireLock: jest.fn().mockResolvedValue(true) };
    await expect(moneyPath.alertForeignTxnOnce(cache, mailer, { txnId: 't-sync' })).resolves.toBeNull();
  });
});

describe('rejectWithVoid routes through voidIfOwned', function () {
  test('responds immediately; foreign reference is not voided', async function () {
    var res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    var helcim = {
      isEnabled: jest.fn().mockReturnValue(true),
      voidTransaction: jest.fn().mockResolvedValue({ ok: true }),
      getCardTransactionById: jest.fn().mockResolvedValue({ invoiceNumber: 'WEB-fedcba9876543210' })
    };
    var mailer = { sendVoidFailureAlert: jest.fn().mockResolvedValue() };
    moneyPath.rejectWithVoid(res, { payment_token: 'tok-1', invoice_number: REF_A }, 400, 'x',
      { helcim: helcim, mailer: mailer });
    expect(res.status).toHaveBeenCalledWith(400);
    await flush();
    expect(helcim.voidTransaction).not.toHaveBeenCalled();
    expect(mailer.sendVoidFailureAlert).toHaveBeenCalledTimes(1);
  });
});
