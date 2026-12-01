'use strict';

// Phase 102 D-03 (server side): /api/checkout validates line quantities through
// the shared lib/order-limits module, so the website cart and the server share
// one definition. Behaviour is unchanged: 100 ok, 101 rejected, 0.57 ok, <=0 rejected.

jest.mock('../lib/zohoAuth', function () {
  return {
    init: jest.fn().mockResolvedValue(),
    isAuthenticated: jest.fn().mockReturnValue(true)
  };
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
jest.mock('../lib/eventLog', function () {
  return { logEvent: jest.fn() };
});
jest.mock('../lib/inventory-ledger', function () {
  return { decrementStock: jest.fn().mockResolvedValue() };
});
jest.mock('../lib/helcim', function () {
  return {
    isEnabled: jest.fn().mockReturnValue(true),
    initializeCheckout: jest.fn().mockResolvedValue({ checkoutToken: 'tok-test-123' }),
    getDepositAmount: jest.fn().mockReturnValue(10000),
    voidTransaction: jest.fn().mockResolvedValue({ ok: true, transactionId: 'txn-mock' }),
    getCardTransactionById: jest.fn(),
    getTerminalDiagnostics: jest.fn().mockReturnValue({}),
    getDeviceCode: jest.fn().mockReturnValue(''),
    init: jest.fn(),
    verifyWebhookSignature: jest.fn().mockReturnValue(true)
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

var zohoApi = require('../lib/zoho-api');
var cacheLib = require('../lib/cache');
var orderLimits = require('../lib/order-limits');

var MAKERS_FEE_ITEM = { item_id: '222', name: "Maker's Fee", sku: 'MAKERS-FEE', rate: 45 };
var MOCK_CATALOG = [{ item_id: '100', name: 'Wine Kit', rate: 49.99, quantity_available: 500 }];

function body(qty) {
  return {
    customer: { name: 'Qty Tester', email: 'qty-limit@example.com', phone: '' },
    items: [{ item_id: '100', name: 'Wine Kit', quantity: qty, rate: 49.99 }],
    notes: ''
  };
}

beforeEach(function () {
  jest.clearAllMocks();
  process.env.RECAPTCHA_SECRET_KEY = '';
  cacheLib.get.mockImplementation(function (key) {
    if (key === 'zoho:products') return Promise.resolve(MOCK_CATALOG);
    if (key === 'zoho:services:v2') return Promise.resolve([MAKERS_FEE_ITEM]);
    if (key === 'zoho:ingredients') return Promise.resolve([]);
    return Promise.resolve(null);
  });
  zohoApi.zohoGet.mockResolvedValue({ contacts: [{ contact_id: 'cid-qty-001' }] });
  zohoApi.zohoPost.mockResolvedValue({
    salesorder: { salesorder_id: 'so-qty-1', salesorder_number: 'SO-QTY-001', total: 49.99 }
  });
});

describe('POST /api/checkout quantity limit via shared order-limits (D-03)', function () {
  test('shared server max is 100', function () {
    expect(orderLimits.ORDER_LIMITS.SERVER_MAX_LINE_QTY).toBe(100);
  });

  test('the route calls the shared isServerLineQtyValid', function () {
    var spy = jest.spyOn(orderLimits, 'isServerLineQtyValid');
    return request(app).post('/api/checkout').send(body(2)).expect(201).then(function () {
      expect(spy).toHaveBeenCalledWith(2);
      spy.mockRestore();
    });
  });

  test('quantity 100 is accepted', function () {
    return request(app).post('/api/checkout').send(body(100)).expect(201);
  });

  test('quantity 0.57 is accepted', function () {
    return request(app).post('/api/checkout').send(body(0.57)).expect(201);
  });

  test('quantity 101 is rejected with Invalid quantity for item 0', function () {
    return request(app).post('/api/checkout').send(body(101)).expect(400).then(function (res) {
      expect(res.body.error).toBe('Invalid quantity for item 0');
    });
  });

  test('negative quantity is rejected', function () {
    return request(app).post('/api/checkout').send(body(-1)).expect(400).then(function (res) {
      expect(res.body.error).toBe('Invalid quantity for item 0');
    });
  });
});
