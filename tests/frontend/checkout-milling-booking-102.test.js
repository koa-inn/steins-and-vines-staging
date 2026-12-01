'use strict';

// Phase 102 D-06: milling is billed on the ingredient order in a dual-cart
// checkout (never on the kit order). D-07: an ingredient-only checkout makes no
// /api/bookings call.

global.SHEETS_CONFIG = { SPREADSHEET_ID: 'test', MIDDLEWARE_URL: 'http://localhost:3001' };
global.navigator = global.navigator || {};
global.navigator.vibrate = jest.fn();

var FERMENT_CART_KEY = 'sv-cart-ferment';
var INGREDIENT_CART_KEY = 'sv-cart-ingredients';
global.FERMENT_CART_KEY = FERMENT_CART_KEY;
global.INGREDIENT_CART_KEY = INGREDIENT_CART_KEY;

global.getReservation = function (cartKey) {
  try { var r = localStorage.getItem(cartKey); return r ? JSON.parse(r) : []; } catch (e) { return []; }
};
global.saveReservation = function (items, cartKey) { localStorage.setItem(cartKey, JSON.stringify(items)); };
global.getAllCartItems = function () {
  return global.getReservation(FERMENT_CART_KEY).concat(global.getReservation(INGREDIENT_CART_KEY));
};
global.isWeightUnit = function () { return false; };
global.isLooseWeightUnit = function () { return false; };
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
global.showToast = function () {};
global.formatCurrency = function (n) { return '$' + (Math.round(n * 100) / 100).toFixed(2); };
global.escapeHTML = function (s) { return String(s || ''); };
global.applyKitSpecificVisibility = function () {};
global.initCheckoutStepper = function () {};
global.setupContactValidation = function () {};
global.loadTimeslots = function () {};
global.updateCompletionEstimate = function () {};
global.appendHelcimPayIframe = jest.fn();
global.ga4BeginCheckout = jest.fn();
global.ga4Purchase = jest.fn();
global.getRecaptchaToken = function (action, cb) { cb('rc'); };
global.getCheckoutConsent = function () { return { terms_accepted: true, newsletter_opt_in: false }; };

var MILLING_ID = '900001';
var checkout;

function kit(over) {
  return Object.assign({ name: 'Kit', brand: '', qty: 1, price: '100.00', item_type: 'kit', unit: '', tax_percentage: 0, discount: 0, zoho_item_id: 'k1' }, over || {});
}
function grain(over) {
  return Object.assign({ name: 'Pale Malt', brand: '', qty: 1, price: '10.00', item_type: 'ingredient', unit: 'each', tax_percentage: 0, discount: 0, zoho_item_id: 'i1' }, over || {});
}

function checkoutBodies() {
  return global.fetch.mock.calls
    .filter(function (c) { return /\/api\/checkout$/.test(String(c[0])); })
    .map(function (c) { return JSON.parse(c[1].body); });
}
function urls() { return global.fetch.mock.calls.map(function (c) { return String(c[0]); }); }

function mockFetch() {
  global.fetch = jest.fn(function (url) {
    var u = String(url);
    var body = { ok: true };
    if (/\/api\/bookings$/.test(u)) body = { booking_id: 'b1', timeslot: '2026-12-05 10:00 AM' };
    if (/\/api\/contacts$/.test(u)) body = { ok: true };
    return Promise.resolve({ json: function () { return Promise.resolve(body); } });
  });
}

function runDual() {
  return new Promise(function (resolve) {
    checkout.submitDualCart({ name: 'T', email: 't@example.com', phone: '6045551234' }, 'rc',
      function (r) { resolve({ done: r }); },
      function (e) { resolve({ error: e }); },
      'txn-1');
  });
}

beforeEach(function () {
  localStorage.clear();
  jest.clearAllMocks();
  jest.resetModules();
  checkout = require('../../js/modules/12-checkout');
  checkout._setDualCartForTest(false);
  checkout._setTransactionIdForTest(null);
  checkout._setPaymentChargeInFlightForTest(false);
  mockFetch();
  document.body.innerHTML =
    '<form id="reservation-form">' +
    '<input id="res-name" value="Test Person" /><input id="res-email" value="t@example.com" />' +
    '<input id="res-phone" value="6045551234" />' +
    '<button type="submit">Pay</button></form><div id="payment-section" class="hidden"></div>';
});

describe('submitDualCart milling (D-06)', function () {
  test('milling line goes on the ingredient order only', function () {
    localStorage.setItem(FERMENT_CART_KEY, JSON.stringify([kit()]));
    localStorage.setItem(INGREDIENT_CART_KEY, JSON.stringify([grain()]));
    checkout._setMillingForTest({ 'sv-cart-ingredients:i1': true }, { item_id: MILLING_ID, rate: 5 });
    return runDual().then(function (res) {
      expect(res.error).toBeUndefined();
      var bodies = checkoutBodies();
      expect(bodies.length).toBe(2);
      var ferment = bodies.filter(function (b) { return b.cart_key === FERMENT_CART_KEY; })[0];
      var ingredient = bodies.filter(function (b) { return b.cart_key === INGREDIENT_CART_KEY; })[0];
      expect(ferment.items.filter(function (l) { return l.item_id === MILLING_ID; })).toEqual([]);
      var m = ingredient.items.filter(function (l) { return l.item_id === MILLING_ID; });
      expect(m.length).toBe(1);
      expect(m[0]).toEqual({ name: 'Milling Service', quantity: 1, rate: 5, item_id: MILLING_ID });
    });
  });

  test('no milling line on either leg when nothing is milled', function () {
    localStorage.setItem(FERMENT_CART_KEY, JSON.stringify([kit()]));
    localStorage.setItem(INGREDIENT_CART_KEY, JSON.stringify([grain()]));
    checkout._setMillingForTest({}, { item_id: MILLING_ID, rate: 5 });
    return runDual().then(function () {
      checkoutBodies().forEach(function (b) {
        expect(b.items.filter(function (l) { return l.item_id === MILLING_ID; })).toEqual([]);
      });
    });
  });
});

describe('single-cart booking (D-07)', function () {
  function submit() {
    checkout.setupReservationFormForTest();
    checkout._setTransactionIdForTest('txn-1'); // card already charged: submit proceeds to /api/checkout
    document.getElementById('reservation-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    return new Promise(function (r) { setTimeout(r, 50); });
  }

  test('ingredient-only checkout makes no /api/bookings call', function () {
    localStorage.setItem(INGREDIENT_CART_KEY, JSON.stringify([grain()]));
    window.history.pushState({}, '', '/reservation.html?cart=ingredient');
    return submit().then(function () {
      expect(urls().filter(function (u) { return /\/api\/bookings$/.test(u); })).toEqual([]);
      var bodies = checkoutBodies();
      expect(bodies.length).toBe(1);
      expect(bodies[0].timeslot).toBe('In-store pickup');
    });
  });

  test('kit checkout with a selected timeslot books once with the parsed date and time', function () {
    localStorage.setItem(FERMENT_CART_KEY, JSON.stringify([kit()]));
    window.history.pushState({}, '', '/reservation.html?cart=ferment');
    document.getElementById('reservation-form').insertAdjacentHTML('afterbegin',
      '<input type="radio" name="timeslot" value="2026-12-05 10:00 AM" checked />');
    return submit().then(function () {
      var bookings = global.fetch.mock.calls.filter(function (c) { return /\/api\/bookings$/.test(String(c[0])); });
      expect(bookings.length).toBe(1);
      var b = JSON.parse(bookings[0][1].body);
      expect(b.date).toBe('2026-12-05');
      expect(b.time).toBe('10:00 AM');
    });
  });

  test('Walk-in Immediate still skips the booking call', function () {
    localStorage.setItem(FERMENT_CART_KEY, JSON.stringify([kit()]));
    window.history.pushState({}, '', '/reservation.html?cart=ferment');
    document.getElementById('reservation-form').insertAdjacentHTML('afterbegin',
      '<input type="radio" name="timeslot" value="Walk-in — Immediate" checked />');
    return submit().then(function () {
      expect(urls().filter(function (u) { return /\/api\/bookings$/.test(u); })).toEqual([]);
    });
  });
});
