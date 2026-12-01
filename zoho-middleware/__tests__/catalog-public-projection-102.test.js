'use strict';

// Phase 102 D-01: the three public catalogue feeds return an allowlisted shape on
// EVERY serving path for unauthenticated callers. Caches keep full objects;
// legacy-key callers keep full objects. Fixtures are invented.

var mockRouteHandlers = {};
var mockFiles = {};

jest.mock('express', function () {
  var router = {
    get: jest.fn(function (path, handler) { mockRouteHandlers[path] = handler; }),
    post: jest.fn(function (path, handler) { mockRouteHandlers[path] = handler; })
  };
  var express = function () {};
  express.Router = function () { return router; };
  return express;
});

jest.mock('../lib/zoho-api', function () {
  return {
    inventoryGet: jest.fn(),
    fetchAllItems: jest.fn(),
    fetchItemDetailsBulk: jest.fn()
  };
});

jest.mock('../lib/cache', function () {
  return {
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
    acquireLock: jest.fn(),
    releaseLock: jest.fn(),
    isConnected: jest.fn().mockReturnValue(false)
  };
});

jest.mock('../lib/logger', function () {
  return { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() };
});

jest.mock('../lib/inventory-ledger', function () {
  return {
    reconcile: jest.fn().mockResolvedValue(),
    overlayStock: jest.fn(function (items) {
      return Promise.resolve(items.map(function (i) { return Object.assign({}, i, { overlaid: true }); }));
    })
  };
});

jest.mock('fs', function () {
  return {
    readFileSync: jest.fn(function (p) {
      var keys = Object.keys(mockFiles);
      for (var i = 0; i < keys.length; i++) {
        if (String(p).indexOf(keys[i]) !== -1) return mockFiles[keys[i]];
      }
      throw new Error('no file');
    }),
    writeFile: jest.fn(function (path, data, cb) { if (cb) cb(null); })
  };
});

var C = require('../lib/constants');
var pc = require('../lib/public-catalog');

var store;
var ENV_KEY;

beforeAll(function () {
  ENV_KEY = process.env.API_SECRET_KEY;
  process.env.API_SECRET_KEY = 'test-secret';
});
afterAll(function () {
  if (ENV_KEY === undefined) { delete process.env.API_SECRET_KEY; } else { process.env.API_SECRET_KEY = ENV_KEY; }
});

function load() {
  mockRouteHandlers = {};
  mockFiles = {};
  jest.resetModules();
  var router = require('../routes/catalog');
  var mocks = {
    router: router,
    zohoApi: require('../lib/zoho-api'),
    cache: require('../lib/cache'),
    ledger: require('../lib/inventory-ledger')
  };
  store = {};
  mocks.cache.get.mockImplementation(function (k) {
    return Promise.resolve(Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null);
  });
  mocks.cache.set.mockImplementation(function (k, v) { store[k] = v; return Promise.resolve(true); });
  mocks.cache.del.mockImplementation(function (k) { delete store[k]; return Promise.resolve(true); });
  mocks.cache.acquireLock.mockResolvedValue(true);
  mocks.cache.releaseLock.mockResolvedValue();
  mocks.zohoApi.fetchAllItems.mockRejectedValue(new Error('zoho unavailable'));
  mocks.zohoApi.fetchItemDetailsBulk.mockResolvedValue({});
  return mocks;
}

function call(path, req) {
  return new Promise(function (resolve) {
    var res = {
      statusCode: 200,
      headersSent: false,
      status: function (c) { this.statusCode = c; return this; },
      json: function (body) { this.headersSent = true; resolve({ status: this.statusCode, body: body }); }
    };
    var r = Object.assign({ query: {}, headers: {} }, req || {});
    mockRouteHandlers[path](r, res);
  });
}

var LEGACY = { headers: { 'x-api-key': 'test-secret' } };

function sensitive(extra) {
  return Object.assign({
    item_id: '9001',
    name: 'Test Item',
    sku: 'TI-1',
    rate: 7.5,
    unit: 'ea',
    stock_on_hand: 4,
    tax_id: 't1',
    tax_percentage: 5,
    sales_tax_rule_id: 'r1',
    purchase_rate: 1.25,
    purchase_description: 'wholesale note',
    purchase_account_id: 'pa1',
    purchase_account_name: 'COGS',
    account_id: 'a1',
    account_name: 'Sales',
    vendor_id: 'v1',
    vendor_name: 'Example Supplier Ltd',
    reorder_level: 5,
    cf_internal_only: false,
    cf_internal_only_unformatted: false,
    custom_fields: [
      { label: 'Type', value: 'wine' },
      { label: 'Internal Only', value: false }
    ]
  }, extra || {});
}

function assertNoForbidden(body) {
  var s = JSON.stringify(body);
  pc.FORBIDDEN_KEYS.forEach(function (k) {
    expect(s).not.toContain('"' + k + '"');
  });
  expect(s).not.toMatch(/"cf_internal_only/);
  expect(s).not.toContain('Internal Only');
  // and it is still a usable item
  expect(body.items.length).toBeGreaterThan(0);
  expect(body.items[0].item_id).toBeDefined();
  expect(body.items[0].name).toBeDefined();
}

describe('GET /api/products public projection', function () {
  test('cache', function () {
    var m = load();
    store[C.CACHE_KEYS.PRODUCTS] = [sensitive()];
    return call('/api/products').then(function (r) {
      expect(r.body.source).toBe('cache');
      assertNoForbidden(r.body);
      expect(m.cache.set).not.toHaveBeenCalledWith(C.CACHE_KEYS.PRODUCTS, expect.anything(), expect.anything());
      expect(store[C.CACHE_KEYS.PRODUCTS][0].purchase_rate).toBe(1.25);
    });
  });

  test('file-cache', function () {
    load();
    mockFiles['products-cache.json'] = JSON.stringify([sensitive()]);
    return call('/api/products').then(function (r) {
      expect(r.body.source).toBe('file-cache');
      assertNoForbidden(r.body);
      expect(store[C.CACHE_KEYS.PRODUCTS][0].purchase_rate).toBe(1.25);
    });
  });

  test('stale (last-good)', function () {
    load();
    store[C.CACHE_KEYS.PRODUCTS_LASTGOOD] = [sensitive()];
    return call('/api/products').then(function (r) {
      expect(r.body.source).toBe('stale');
      assertNoForbidden(r.body);
      expect(store[C.CACHE_KEYS.PRODUCTS_LASTGOOD][0].vendor_name).toBe('Example Supplier Ltd');
    });
  });

  test('snapshot', function () {
    load();
    mockFiles['zoho-snapshot.json'] = JSON.stringify({
      products: [{ item_id: 's1', name: 'Snap Kit', retail_kit: '$99', vendor_name: 'Example Supplier Ltd', purchase_rate: 3, internal_only: true }]
    });
    return call('/api/products').then(function (r) {
      expect(r.body.source).toBe('snapshot');
      assertNoForbidden(r.body);
      expect(r.body.items[0].retail_kit).toBe('$99');
    });
  });

  test('zoho (fresh refresh)', function () {
    var m = load();
    m.zohoApi.fetchAllItems.mockResolvedValue([sensitive({ product_type: 'goods', custom_fields: undefined })]);
    m.zohoApi.fetchItemDetailsBulk.mockResolvedValue({
      '9001': { custom_fields: [{ label: 'Type', value: 'wine' }, { label: 'Internal Only', value: false }], vendor_name: 'Example Supplier Ltd', vendor_id: 'v1' }
    });
    return call('/api/products').then(function (r) {
      expect(r.body.source).toBe('zoho');
      assertNoForbidden(r.body);
      expect(store[C.CACHE_KEYS.PRODUCTS][0].vendor_name).toBe('Example Supplier Ltd');
    });
  });

  test('cache-after-lock-wait', function () {
    var m = load();
    m.cache.acquireLock.mockResolvedValue(false);
    var first = true;
    m.cache.get.mockImplementation(function (k) {
      if (k === C.CACHE_KEYS.PRODUCTS) {
        if (first) { first = false; return Promise.resolve(null); }
        return Promise.resolve([sensitive()]);
      }
      return Promise.resolve(null);
    });
    return call('/api/products').then(function (r) {
      expect(r.body.source).toBe('cache');
      assertNoForbidden(r.body);
    });
  });

  test('overlay failure on cache path', function () {
    var m = load();
    store[C.CACHE_KEYS.PRODUCTS] = [sensitive()];
    m.ledger.overlayStock.mockRejectedValue(new Error('redis down'));
    return call('/api/products').then(function (r) {
      expect(r.body.source).toBe('cache');
      assertNoForbidden(r.body);
    });
  });

  test('legacy key keeps full objects', function () {
    load();
    store[C.CACHE_KEYS.PRODUCTS] = [sensitive()];
    return call('/api/products', LEGACY).then(function (r) {
      expect(r.body.items[0].purchase_rate).toBe(1.25);
      expect(r.body.items[0].vendor_name).toBe('Example Supplier Ltd');
    });
  });
});

describe('GET /api/ingredients public projection', function () {
  test('cache', function () {
    load();
    store[C.CACHE_KEYS.INGREDIENTS] = [sensitive()];
    return call('/api/ingredients').then(function (r) {
      expect(r.body.source).toBe('cache');
      assertNoForbidden(r.body);
      expect(store[C.CACHE_KEYS.INGREDIENTS][0].purchase_rate).toBe(1.25);
    });
  });

  test('file-cache', function () {
    load();
    mockFiles['ingredients-cache.json'] = JSON.stringify([sensitive()]);
    return call('/api/ingredients').then(function (r) {
      expect(r.body.source).toBe('file-cache');
      assertNoForbidden(r.body);
      expect(store[C.CACHE_KEYS.INGREDIENTS][0].purchase_rate).toBe(1.25);
    });
  });

  test('stale (last-good)', function () {
    load();
    store[C.CACHE_KEYS.INGREDIENTS_LASTGOOD] = [sensitive()];
    return call('/api/ingredients').then(function (r) {
      expect(r.body.source).toBe('stale');
      assertNoForbidden(r.body);
    });
  });

  test('snapshot', function () {
    load();
    mockFiles['zoho-snapshot.json'] = JSON.stringify({
      ingredients: [{ item_id: 'i1', name: 'Snap Ingredient', rate: 2, vendor_name: 'Example Supplier Ltd', purchase_rate: 1 }]
    });
    return call('/api/ingredients').then(function (r) {
      expect(r.body.source).toBe('snapshot');
      assertNoForbidden(r.body);
    });
  });

  test('zoho (fresh refresh)', function () {
    var m = load();
    m.zohoApi.fetchAllItems.mockResolvedValue([sensitive({ product_type: 'goods', custom_fields: undefined })]);
    m.zohoApi.fetchItemDetailsBulk.mockResolvedValue({
      '9001': { custom_fields: [{ label: 'Type', value: 'Grain' }, { label: 'Internal Only', value: false }] }
    });
    return call('/api/ingredients').then(function (r) {
      expect(r.body.source).toBe('zoho');
      assertNoForbidden(r.body);
      expect(store[C.CACHE_KEYS.INGREDIENTS][0].purchase_rate).toBe(1.25);
    });
  });

  test('overlay failure on cache path', function () {
    var m = load();
    store[C.CACHE_KEYS.INGREDIENTS] = [sensitive()];
    m.ledger.overlayStock.mockRejectedValue(new Error('redis down'));
    return call('/api/ingredients').then(function (r) {
      expect(r.body.source).toBe('cache');
      assertNoForbidden(r.body);
    });
  });

  test('overlay failure on stale path', function () {
    var m = load();
    store[C.CACHE_KEYS.INGREDIENTS_LASTGOOD] = [sensitive()];
    m.ledger.overlayStock.mockRejectedValue(new Error('redis down'));
    return call('/api/ingredients').then(function (r) {
      expect(r.body.source).toBe('stale');
      assertNoForbidden(r.body);
    });
  });

  test('include_internal=1 without credentials is projected', function () {
    load();
    store[C.CACHE_KEYS.INGREDIENTS] = [sensitive()];
    store[C.CACHE_KEYS.INGREDIENTS_ALL] = [sensitive()];
    return call('/api/ingredients', { query: { include_internal: '1' } }).then(function (r) {
      assertNoForbidden(r.body);
    });
  });

  test('legacy key keeps full objects', function () {
    load();
    store[C.CACHE_KEYS.INGREDIENTS] = [sensitive()];
    return call('/api/ingredients', LEGACY).then(function (r) {
      expect(r.body.items[0].purchase_rate).toBe(1.25);
      expect(r.body.items[0].vendor_name).toBe('Example Supplier Ltd');
    });
  });
});

describe('GET /api/services public projection', function () {
  test('cache', function () {
    load();
    store[C.CACHE_KEYS.SERVICES] = [sensitive()];
    return call('/api/services').then(function (r) {
      expect(r.body.source).toBe('cache');
      assertNoForbidden(r.body);
      expect(r.body.items[0].tax_id).toBe('t1');
      expect(r.body.items[0].sales_tax_rule_id).toBe('r1');
      expect(store[C.CACHE_KEYS.SERVICES][0].purchase_rate).toBe(1.25);
    });
  });

  test('zoho (fresh)', function () {
    var m = load();
    m.zohoApi.fetchAllItems.mockResolvedValue([sensitive({ product_type: 'service' })]);
    m.zohoApi.fetchItemDetailsBulk.mockResolvedValue({});
    return call('/api/services').then(function (r) {
      expect(r.body.source).toBe('zoho');
      assertNoForbidden(r.body);
    });
  });

  test('snapshot', function () {
    load();
    mockFiles['zoho-snapshot.json'] = JSON.stringify({
      services: [{ sku: 'SVC-1', name: 'Snap Service', price: '$20', purchase_rate: 2, account_name: 'Sales' }]
    });
    return call('/api/services').then(function (r) {
      expect(r.body.source).toBe('snapshot');
      assertNoForbidden(r.body);
    });
  });

  test('legacy key keeps full objects', function () {
    load();
    store[C.CACHE_KEYS.SERVICES] = [sensitive()];
    return call('/api/services', LEGACY).then(function (r) {
      expect(r.body.items[0].purchase_rate).toBe(1.25);
    });
  });
});

describe('GET /api/kiosk/products stays unprojected', function () {
  test('stale last-good keeps full items', function () {
    var m = load();
    store[C.CACHE_KEYS.KIOSK_PRODUCTS_LASTGOOD] = [sensitive()];
    m.zohoApi.fetchAllItems.mockRejectedValue(new Error('zoho down'));
    return call('/api/kiosk/products').then(function (r) {
      expect(r.body.source).toBe('stale');
      expect(r.body.items[0].custom_fields).toEqual(sensitive().custom_fields);
      expect(r.body.items[0].vendor_name).toBe('Example Supplier Ltd');
    });
  });
});
