'use strict';

// Phase 102 D-08 (client half): ask /api/payment/initialize for a bound
// reference (bind_reference: true) and send the returned invoiceNumber as
// invoice_number with every /api/checkout request of that payment, including
// both dual-cart legs. Old middleware returns no invoiceNumber: send nothing.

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

var REF = 'WEB-0123456789abcdef';
var checkout;
var initResponse;

function kit() {
  return { name: 'Kit', brand: '', qty: 1, price: '100.00', item_type: 'kit', unit: '', tax_percentage: 0, discount: 0, zoho_item_id: 'k1' };
}
function grain() {
  return { name: 'Pale Malt', brand: '', qty: 1, price: '10.00', item_type: 'ingredient', unit: 'each', tax_percentage: 0, discount: 0, zoho_item_id: 'i1' };
}

function mockFetch() {
  global.fetch = jest.fn(function (url) {
    var u = String(url);
    var body = { ok: true };
    if (/\/api\/payment\/initialize$/.test(u)) body = initResponse;
    if (/\/api\/bookings$/.test(u)) body = { booking_id: 'b1', timeslot: '2026-12-05 10:00 AM' };
    return Promise.resolve({ json: function () { return Promise.resolve(body); } });
  });
}

function callsTo(re) {
  return global.fetch.mock.calls.filter(function (c) { return re.test(String(c[0])); })
    .map(function (c) { return JSON.parse(c[1].body); });
}

function flush() { return new Promise(function (r) { setTimeout(r, 50); }); }

// Helcim iframe reports a successful charge; the page resubmits on its own.
function paySuccess() {
  window.dispatchEvent(new MessageEvent('message', {
    origin: 'https://secure.helcim.app',
    data: {
      eventName: 'helcim-pay-js-tok',
      eventStatus: 'SUCCESS',
      eventMessage: JSON.stringify({ data: { data: { transactionId: '987654' } } })
    }
  }));
  return flush();
}

function submit() {
  document.getElementById('reservation-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  return flush();
}

// Each setupReservationForm call adds a window 'message' listener; drop them
// between tests so a stale module instance cannot answer the next test's event.
var _messageListeners = [];
var _realAdd = window.addEventListener.bind(window);
window.addEventListener = function (type, fn, opts) {
  if (type === 'message') _messageListeners.push(fn);
  return _realAdd(type, fn, opts);
};
afterEach(function () {
  _messageListeners.forEach(function (fn) { window.removeEventListener('message', fn); });
  _messageListeners = [];
});

beforeEach(function () {
  localStorage.clear();
  jest.clearAllMocks();
  jest.resetModules();
  initResponse = { checkoutToken: 'tok', secretToken: 'sec', invoiceNumber: REF };
  checkout = require('../../js/modules/12-checkout');
  checkout._setDualCartForTest(false);
  checkout._setTransactionIdForTest(null);
  checkout._setPaymentChargeInFlightForTest(false);
  mockFetch();
  window.history.pushState({}, '', '/reservation.html');
  document.body.innerHTML =
    '<form id="reservation-form">' +
    '<input id="res-name" value="Test Person" /><input id="res-email" value="t@example.com" />' +
    '<input id="res-phone" value="6045551234" />' +
    '<input type="radio" name="timeslot" value="2026-12-05 10:00 AM" checked />' +
    '<button type="submit">Pay</button></form><div id="payment-section" class="hidden"></div>';
  checkout.setupReservationFormForTest();
});

describe('single-cart payment reference', function () {
  beforeEach(function () {
    localStorage.setItem(FERMENT_CART_KEY, JSON.stringify([kit()]));
  });

  test('initialize asks for a bound reference', function () {
    return submit().then(function () {
      var init = callsTo(/\/api\/payment\/initialize$/);
      expect(init.length).toBe(1);
      expect(init[0].bind_reference).toBe(true);
      expect(init[0].amount).toBe(100);
    });
  });

  test('/api/checkout carries the returned invoice_number', function () {
    return submit().then(function () {
      return paySuccess();
    }).then(function () {
      var bodies = callsTo(/\/api\/checkout$/);
      expect(bodies.length).toBe(1);
      expect(bodies[0].invoice_number).toBe(REF);
    });
  });

  test('old middleware (no invoiceNumber): no invoice_number is sent', function () {
    initResponse = { checkoutToken: 'tok', secretToken: 'sec' };
    return submit().then(function () {
      return paySuccess();
    }).then(function () {
      var bodies = callsTo(/\/api\/checkout$/);
      expect(bodies.length).toBe(1);
      expect(bodies[0].invoice_number).toBeUndefined();
      expect(checkout._getPaymentStateForTest().invoiceNumber).toBeNull();
    });
  });

  test('a stored reference is cleared when the payment is aborted', function () {
    return submit().then(function () {
      expect(checkout._getPaymentStateForTest().invoiceNumber).toBe(REF);
      window.dispatchEvent(new MessageEvent('message', {
        origin: 'https://secure.helcim.app',
        data: { eventName: 'helcim-pay-js-tok', eventStatus: 'ABORTED' }
      }));
      expect(checkout._getPaymentStateForTest().invoiceNumber).toBeNull();
    });
  });
});

describe('dual-cart payment reference', function () {
  test('initialize asks for a bound reference and both legs carry invoice_number', function () {
    localStorage.setItem(FERMENT_CART_KEY, JSON.stringify([kit()]));
    localStorage.setItem(INGREDIENT_CART_KEY, JSON.stringify([grain()]));
    checkout._setDualCartForTest(true);
    return submit().then(function () {
      var init = callsTo(/\/api\/payment\/initialize$/);
      expect(init.length).toBe(1);
      expect(init[0].bind_reference).toBe(true);
      return paySuccess();
    }).then(function () {
      var bodies = callsTo(/\/api\/checkout$/);
      expect(bodies.length).toBe(2);
      bodies.forEach(function (b) { expect(b.invoice_number).toBe(REF); });
    });
  });
});
