'use strict';

// Phase 102 D-05 (server side): with a valid FIRSTBATCH the SERVER decides the
// per-line discount. Kit lines (not a service, not an ingredient, not on the
// ingredients cart) get exactly the promo percentage; every other line gets 0
// whatever the client sent. No kit line -> the promo is never applied or burned.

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

var MAKERS_FEE_ITEM = { item_id: '222', name: "Maker's Fee", sku: 'MAKERS-FEE', rate: 45 };
var MILLING = { item_id: '400', name: 'Grain Milling', rate: 5 };
var KIT = { item_id: '100', name: 'Wine Kit', rate: 100, quantity_available: 10 };
var TAKE_HOME_KIT = { item_id: '101', name: 'Take-home Kit', rate: 60, quantity_available: 10 };
var INGREDIENT = { item_id: '300', name: 'Pale Malt', rate: 10 };

function defaultCacheGet(key) {
  if (key === 'zoho:products') return Promise.resolve([KIT, TAKE_HOME_KIT]);
  if (key === 'zoho:services:v2') return Promise.resolve([MAKERS_FEE_ITEM, MILLING]);
  if (key === 'zoho:ingredients') return Promise.resolve([INGREDIENT]);
  return Promise.resolve(null); // promo redemption key: unredeemed
}

function line(item, discount) {
  var l = { item_id: item.item_id, name: item.name, quantity: 1, rate: item.rate };
  if (discount !== undefined) l.discount = discount;
  return l;
}

function post(items, extra) {
  return request(app)
    .post('/api/checkout')
    .send(Object.assign({
      customer: { name: 'Promo Scope', email: 'promo-scope@example.com', phone: '' },
      items: items,
      notes: '',
      promo_code: 'FIRSTBATCH'
    }, extra || {}))
    .expect(201)
    .then(function () {
      var call = zohoApi.zohoPost.mock.calls.find(function (c) { return c[0] === '/salesorders'; });
      expect(call).toBeTruthy();
      return call[1].line_items;
    });
}

function byId(lines, id) {
  return lines.find(function (li) { return li.item_id === id; });
}

function burned() {
  return cacheLib.set.mock.calls.some(function (c) {
    return String(c[0]).indexOf('promo:firstbatch:redeemed:') === 0;
  });
}

beforeEach(function () {
  jest.clearAllMocks();
  process.env.RECAPTCHA_SECRET_KEY = '';
  cacheLib.get.mockImplementation(defaultCacheGet);
  cacheLib.acquireLock.mockResolvedValue(true);
  zohoApi.zohoGet.mockResolvedValue({ contacts: [{ contact_id: 'cid-scope-001' }] });
  zohoApi.zohoPost.mockResolvedValue({
    salesorder: { salesorder_id: 'so-scope-1', salesorder_number: 'SO-SCOPE-001', total: 100 }
  });
});

describe('POST /api/checkout FIRSTBATCH scope is server-authoritative (D-05)', function () {
  test('kit gets 20%; ingredient and service lines get no discount even if the client sent one', function () {
    return post([line(KIT, 20), line(INGREDIENT, 20), line(MILLING, 20)]).then(function (lines) {
      expect(byId(lines, '100').discount).toBe('20%');
      expect(byId(lines, '300').discount).toBeUndefined();
      expect(byId(lines, '400').discount).toBeUndefined();
      expect(byId(lines, '222').rate).toBe(36);
    });
  });

  test('a client discount of 90 on the kit is ignored: kit gets exactly 20%', function () {
    return post([line(KIT, 90)]).then(function (lines) {
      expect(byId(lines, '100').discount).toBe('20%');
    });
  });

  test('a kit sent with discount "" or 0 or none still gets 20% from the server', function () {
    return post([line(KIT, '')]).then(function (lines) {
      expect(byId(lines, '100').discount).toBe('20%');
    }).then(function () {
      zohoApi.zohoPost.mockClear();
      return post([line(KIT, 0)]);
    }).then(function (lines) {
      expect(byId(lines, '100').discount).toBe('20%');
    }).then(function () {
      zohoApi.zohoPost.mockClear();
      return post([line(KIT)]);
    }).then(function (lines) {
      expect(byId(lines, '100').discount).toBe('20%');
    });
  });

  test('FIRSTBATCH on an ingredient-only cart: no discount, no lock, no burn', function () {
    return post([line(INGREDIENT, 20)]).then(function (lines) {
      expect(byId(lines, '300').discount).toBeUndefined();
      expect(cacheLib.acquireLock).not.toHaveBeenCalled();
      expect(burned()).toBe(false);
    });
  });

  test('FIRSTBATCH on the ingredients cart with a take-home kit line: no discount, no burn', function () {
    return post([line(TAKE_HOME_KIT, 20)], { cart_key: 'sv-cart-ingredients' }).then(function (lines) {
      expect(byId(lines, '101').discount).toBeUndefined();
      expect(cacheLib.acquireLock).not.toHaveBeenCalled();
      expect(burned()).toBe(false);
    });
  });

  test('a valid FIRSTBATCH kit order still burns the redemption', function () {
    return post([line(KIT)]).then(function () {
      expect(burned()).toBe(true);
    });
  });

  test('no promo code: every client discount is stripped', function () {
    return post([line(KIT, 20), line(INGREDIENT, 20)], { promo_code: undefined }).then(function (lines) {
      expect(byId(lines, '100').discount).toBeUndefined();
      expect(byId(lines, '300').discount).toBeUndefined();
      expect(byId(lines, '222').rate).toBe(45);
    });
  });
});
