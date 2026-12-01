'use strict';

// Phase 102 D-03: the website must not take a payment for a line /api/checkout
// would reject (qty > 100, fractional count lines). The guard runs before
// /api/payment/initialize on both the single-cart and dual-cart submit paths.

global.SHEETS_CONFIG = { SPREADSHEET_ID: 'test', MIDDLEWARE_URL: 'http://localhost:3001' };
global.navigator = global.navigator || {};
global.navigator.vibrate = jest.fn();

var FERMENT_CART_KEY = 'sv-cart-ferment';
var INGREDIENT_CART_KEY = 'sv-cart-ingredients';
global.FERMENT_CART_KEY = FERMENT_CART_KEY;
global.INGREDIENT_CART_KEY = INGREDIENT_CART_KEY;

var _cartItems = { all: [] };
global.getReservation = function (cartKey) {
  try { var r = localStorage.getItem(cartKey); return r ? JSON.parse(r) : []; } catch (e) { return []; }
};
global.saveReservation = function (items, cartKey) { localStorage.setItem(cartKey, JSON.stringify(items)); };
global.getAllCartItems = function () { return _cartItems.all; };
global.isWeightUnit = function (u) { return /kg|^g$/i.test(u || ''); };
global.isLooseWeightUnit = function (u) { return /kg/i.test(u || ''); };
global.getEffectiveMax = function () { return Infinity; };
global.getLineQtyLimit = function () { return 100; };
global.getCartKey = function () { return FERMENT_CART_KEY; };
global.getCartKeyForTab = function () { return FERMENT_CART_KEY; };
global.setReservationQty = function () {};
global.refreshAllReserveControls = function () {};
global.updateReservationBar = function () {};
global.refreshReservationDependents = function () {};
global.renderCartSidebar = function () {};
global.trackEvent = jest.fn();
global.ga4BeginCheckout = jest.fn();
global.ga4Purchase = jest.fn();
global.formatCurrency = function (n) { return '$' + (Math.round(n * 100) / 100).toFixed(2); };
global.escapeHTML = function (s) { return String(s || ''); };
global.applyKitSpecificVisibility = function () {};
global.initCheckoutStepper = function () {};
global.setupContactValidation = function () {};
global.loadTimeslots = function () {};
global.updateCompletionEstimate = function () {};
global.appendHelcimPayIframe = jest.fn();

var _toasts = [];
global.showToast = function (msg, type) { _toasts.push({ msg: msg, type: type }); };

var checkout;

function buildDom() {
  document.body.innerHTML =
    '<form id="reservation-form">' +
    '<input id="res-name" value="Test Person" />' +
    '<input id="res-email" value="t@example.com" />' +
    '<input id="res-phone" value="6045551234" />' +
    '<input type="radio" name="timeslot" value="2026-12-05 10:00 AM" checked />' +
    '<button type="submit">Pay</button></form>' +
    '<div id="payment-section" class="hidden"></div>';
}

function fetchedUrls() {
  return global.fetch.mock.calls.map(function (c) { return String(c[0]); });
}

function submit() {
  document.getElementById('reservation-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  return new Promise(function (resolve) { setTimeout(resolve, 30); });
}

function line(over) {
  return Object.assign({
    name: 'Thing', brand: '', qty: 1, price: '10', item_type: 'ingredient',
    unit: 'pcs', stock: 500, max_order_qty: '', tax_percentage: 0, zoho_item_id: 'z1'
  }, over);
}

beforeEach(function () {
  localStorage.clear();
  _toasts = [];
  jest.clearAllMocks();
  jest.resetModules();
  // Fresh module per test: the submit handler keeps an in-flight flag in module state.
  checkout = require('../../js/modules/12-checkout');
  global.fetch = jest.fn(function () {
    return Promise.resolve({ json: function () { return Promise.resolve({ checkoutToken: 'tok', secretToken: 's' }); } });
  });
  checkout._setDualCartForTest(false);
  checkout._setTransactionIdForTest(null);
  checkout._setPaymentChargeInFlightForTest(false);
  buildDom();
  checkout.setupReservationFormForTest();
});

describe('findLineOverLimit', function () {
  test('returns null when every line is within limits', function () {
    expect(checkout.findLineOverLimit([line({ qty: 100 }), line({ unit: 'kg', qty: 0.57, stock: 40 })])).toBeNull();
  });
  test('kit over 100 is flagged', function () {
    var kit = line({ item_type: 'kit', unit: '', qty: 150, stock: 0, name: 'Big Kit' });
    expect(checkout.findLineOverLimit([kit])).toBe(kit);
  });
  test('fractional count line is flagged', function () {
    var l = line({ qty: 2.5, name: 'Amarillo-100g', unit: 'g' });
    expect(checkout.findLineOverLimit([l])).toBe(l);
  });
});

describe('single-cart submit', function () {
  test('kit line qty 150 shows a toast and never reaches payment', function () {
    _cartItems.all = [line({ item_type: 'kit', unit: '', qty: 150, stock: 0, name: 'Big Kit' })];
    return submit().then(function () {
      expect(fetchedUrls().filter(function (u) { return /payment\/initialize|\/api\/checkout/.test(u); })).toEqual([]);
      expect(_toasts.length).toBe(1);
      expect(_toasts[0].msg).toContain('Big Kit');
      expect(_toasts[0].type).toBe('error');
      expect(document.querySelector('button[type="submit"]').disabled).toBe(false);
    });
  });

  test('pcs line qty 2.5 is blocked', function () {
    _cartItems.all = [line({ qty: 2.5, name: 'Yeast Pack' })];
    return submit().then(function () {
      expect(fetchedUrls().filter(function (u) { return /payment\/initialize/.test(u); })).toEqual([]);
      expect(_toasts[0].msg).toContain('Yeast Pack');
    });
  });

  test('a cart within limits still initialises payment', function () {
    _cartItems.all = [line({ qty: 3 })];
    return submit().then(function () {
      expect(fetchedUrls().filter(function (u) { return /payment\/initialize/.test(u); }).length).toBe(1);
      expect(_toasts).toEqual([]);
    });
  });

  test('the guard also works after a blocked submit (flag reset)', function () {
    _cartItems.all = [line({ qty: 150 })];
    return submit().then(function () {
      _cartItems.all = [line({ qty: 3 })];
      return submit();
    }).then(function () {
      expect(fetchedUrls().filter(function (u) { return /payment\/initialize/.test(u); }).length).toBe(1);
    });
  });
});

describe('dual-cart submit', function () {
  beforeEach(function () { checkout._setDualCartForTest(true); });

  test('kit line qty 150 never reaches payment', function () {
    localStorage.setItem(FERMENT_CART_KEY, JSON.stringify([line({ item_type: 'kit', unit: '', qty: 150, stock: 0, name: 'Big Kit' })]));
    localStorage.setItem(INGREDIENT_CART_KEY, JSON.stringify([line({ qty: 2 })]));
    return submit().then(function () {
      expect(fetchedUrls().filter(function (u) { return /payment\/initialize/.test(u); })).toEqual([]);
      expect(_toasts[0].msg).toContain('Big Kit');
    });
  });

  test('an over-limit ingredient line is blocked', function () {
    localStorage.setItem(FERMENT_CART_KEY, JSON.stringify([line({ item_type: 'kit', unit: '', qty: 1, stock: 0 })]));
    localStorage.setItem(INGREDIENT_CART_KEY, JSON.stringify([line({ qty: 2.5, name: 'Hop Pack' })]));
    return submit().then(function () {
      expect(fetchedUrls().filter(function (u) { return /payment\/initialize/.test(u); })).toEqual([]);
      expect(_toasts[0].msg).toContain('Hop Pack');
    });
  });

  test('within limits proceeds to payment initialize', function () {
    localStorage.setItem(FERMENT_CART_KEY, JSON.stringify([line({ item_type: 'kit', unit: '', qty: 1, stock: 0 })]));
    localStorage.setItem(INGREDIENT_CART_KEY, JSON.stringify([line({ qty: 2 })]));
    return submit().then(function () {
      expect(fetchedUrls().filter(function (u) { return /payment\/initialize/.test(u); }).length).toBe(1);
    });
  });
});
