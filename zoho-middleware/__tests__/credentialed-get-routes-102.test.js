'use strict';

// Phase 102 D-02: GET /api/kiosk/recipe-quote and /api/kiosk/sale/status sit
// behind the global GET exemption; server.js must require a credential on them.
// Full-app supertest; mock roster mirrors auth-tiers-guard.test.js.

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
jest.mock('../lib/inventory-ledger', function () { return { decrementStock: jest.fn().mockResolvedValue() }; });
jest.mock('../lib/cache', function () {
  return {
    get: jest.fn().mockResolvedValue(null),
    set: jest.fn().mockResolvedValue('OK'),
    del: jest.fn().mockResolvedValue(1),
    acquireLock: jest.fn().mockResolvedValue(true),
    isConnected: jest.fn().mockReturnValue(false),
    init: jest.fn().mockResolvedValue(),
    getClient: jest.fn().mockResolvedValue(null)
  };
});
jest.mock('../lib/zoho-api', function () {
  return {
    zohoPost: jest.fn().mockResolvedValue({}),
    zohoGet: jest.fn().mockResolvedValue({ salesorders: [] }),
    zohoPut: jest.fn().mockResolvedValue({}),
    inventoryGet: jest.fn().mockResolvedValue({}),
    inventoryPut: jest.fn().mockResolvedValue({}),
    ZOHO_INVENTORY_BASE: 'https://inventory.zoho.com/api/v1'
  };
});
jest.mock('axios', function () { return { post: jest.fn().mockResolvedValue({ data: { ok: true } }) }; });

// lib/session — mock-mirrors-real-contract: getSession(sid) -> Promise<{email}|null>.
// Controllable per test via mockResolvedValueOnce / mockRejectedValueOnce so the
// fail-closed (rejection) path can be exercised without a real Redis/cache.
jest.mock('../lib/session', function () {
  return {
    createSession: jest.fn().mockResolvedValue('mock-sid'),
    getSession: jest.fn().mockResolvedValue(null),
    destroySession: jest.fn().mockResolvedValue(),
    touchSession: jest.fn().mockResolvedValue(null)
  };
});

// lib/deviceToken — mock-mirrors-real-contract: matches(sent) is true only when
// sent === KIOSK_DEVICE_TOKEN and non-empty (fail closed when unset).
jest.mock('../lib/deviceToken', function () {
  return {
    getKey: function () { return process.env.KIOSK_DEVICE_TOKEN || ''; },
    matches: function (sent) {
      var key = process.env.KIOSK_DEVICE_TOKEN || '';
      return !!key && typeof sent === 'string' && sent === key;
    }
  };
});

jest.mock('../lib/helcim', function () {
  var actual = jest.requireActual('../lib/helcim');
  return Object.assign({}, actual, {
    pollTerminalResult: jest.fn().mockResolvedValue({ approved: false, status: 'PENDING' })
  });
});

process.env.API_SECRET_KEY = 'integration-secret';
process.env.MW_API_KEY = 'integration-secret';
process.env.KIOSK_DEVICE_TOKEN = 'integration-device-token';
process.env.BEER_SALES_ENABLED = 'true';

var request = require('supertest');
var app = require('../server');
var session = require('../lib/session');
var helcim = require('../lib/helcim');

var API_KEY = 'integration-secret';
var DEVICE_TOKEN = 'integration-device-token';

// recipe-quote without recipe_id returns 400 from the handler, so a 400 proves
// the guard let the request through to the handler.
var QUOTE = '/api/kiosk/recipe-quote';
var STATUS = '/api/kiosk/sale/status?ref=KIOSK-1';

describe('Phase 102 D-02 credentialed GET routes', function () {
  beforeEach(function () {
    session.getSession.mockReset();
    session.getSession.mockResolvedValue(null);
    helcim.pollTerminalResult.mockClear();
  });

  test('recipe-quote: no credential -> 401', function () {
    return request(app).get(QUOTE).then(function (res) {
      expect(res.status).toBe(401);
    });
  });

  test('recipe-quote: wrong api key -> 401', function () {
    return request(app).get(QUOTE).set('x-api-key', 'wrong').then(function (res) {
      expect(res.status).toBe(401);
    });
  });

  test('recipe-quote: wrong device token -> 403', function () {
    return request(app).get(QUOTE).set('x-device-token', 'wrong').then(function (res) {
      expect(res.status).toBe(403);
    });
  });

  test('recipe-quote: valid device token reaches handler', function () {
    return request(app).get(QUOTE).set('x-device-token', DEVICE_TOKEN).then(function (res) {
      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Missing recipe_id');
    });
  });

  test('recipe-quote: valid session reaches handler', function () {
    session.getSession.mockResolvedValueOnce({ email: 'staff@steinsandvines.ca' });
    return request(app).get(QUOTE).set('Cookie', 'sv_session=valid-sid').then(function (res) {
      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Missing recipe_id');
    });
  });

  test('recipe-quote: valid legacy key reaches handler', function () {
    return request(app).get(QUOTE).set('x-api-key', API_KEY).then(function (res) {
      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Missing recipe_id');
    });
  });

  test('sale/status: no credential -> 401 and Helcim never polled', function () {
    return request(app).get(STATUS).then(function (res) {
      expect(res.status).toBe(401);
      expect(helcim.pollTerminalResult).not.toHaveBeenCalled();
    });
  });

  test('sale/status: valid device token reaches handler', function () {
    return request(app).get(STATUS).set('x-device-token', DEVICE_TOKEN).then(function (res) {
      expect(res.status).toBe(200);
      expect(helcim.pollTerminalResult).toHaveBeenCalledWith('KIOSK-1');
    });
  });

  test('guard is exact-path: GET /api/products is not 401/403', function () {
    return request(app).get('/api/products').then(function (res) {
      expect([401, 403]).not.toContain(res.status);
    });
  });
});
