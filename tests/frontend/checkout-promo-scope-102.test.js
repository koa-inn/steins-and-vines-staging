'use strict';

// Phase 102 D-05 (client): FIRSTBATCH applies to lines whose type is exactly
// 'kit'. Real cart lines carry item_type only (11-cart.js), never _item_type, so
// the checkout must read item_type. Fixtures here set ONLY item_type.

global.SHEETS_CONFIG = { SPREADSHEET_ID: 'test', MIDDLEWARE_URL: 'http://localhost:3001' };
global.navigator = global.navigator || {};
global.navigator.vibrate = jest.fn();

var FERMENT_CART_KEY = 'sv-cart-ferment';
var INGREDIENT_CART_KEY = 'sv-cart-ingredients';
global.FERMENT_CART_KEY = FERMENT_CART_KEY;
global.INGREDIENT_CART_KEY = INGREDIENT_CART_KEY;

var _all = [];
global.getReservation = function (cartKey) {
  try { var r = localStorage.getItem(cartKey); return r ? JSON.parse(r) : []; } catch (e) { return []; }
};
global.saveReservation = function (items, cartKey) { localStorage.setItem(cartKey, JSON.stringify(items)); };
global.getAllCartItems = function () { return _all; };
global.isWeightUnit = function (u) { return /kg/i.test(u || ''); };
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

var checkout;

function kit(over) {
  return Object.assign({ name: 'Kit', brand: '', qty: 1, price: '100.00', item_type: 'kit', unit: '', tax_percentage: 0, discount: 0, zoho_item_id: 'k1' }, over || {});
}
function ing(over) {
  return Object.assign({ name: 'Malt', brand: '', qty: 1, price: '10.00', item_type: 'ingredient', unit: 'each', tax_percentage: 0, discount: 0, zoho_item_id: 'i1' }, over || {});
}

function buildDom() {
  document.body.innerHTML =
    '<div id="reservation-items"></div><div id="reservation-empty" class="hidden"></div>' +
    '<form id="reservation-form">' +
    '<input id="res-name" value="Test Person" /><input id="res-email" value="t@example.com" />' +
    '<input id="res-phone" value="6045551234" />' +
    '<input type="radio" name="timeslot" value="2026-12-05 10:00 AM" checked />' +
    '<button type="submit">Pay</button></form><div id="payment-section" class="hidden"></div>';
}

function totalText() {
  var el = document.querySelector('#reservation-items');
  return el ? el.textContent : '';
}

beforeEach(function () {
  localStorage.clear();
  jest.clearAllMocks();
  jest.resetModules();
  window.history.pushState({}, '', '/reservation.html');
  checkout = require('../../js/modules/12-checkout');
  checkout._setDualCartForTest(false);
  checkout._setTransactionIdForTest(null);
  checkout._setPaymentChargeInFlightForTest(false);
  buildDom();
});

describe('line type helpers', function () {
  test('item_type is read first, _item_type is the fallback, default kit', function () {
    expect(checkout.checkoutLineType({ item_type: 'ingredient' })).toBe('ingredient');
    expect(checkout.checkoutLineType({ _item_type: 'service' })).toBe('service');
    expect(checkout.checkoutLineType({})).toBe('kit');
  });
  test('only kit lines are promo eligible', function () {
    expect(checkout.isPromoEligibleLine({ item_type: 'kit' })).toBe(true);
    expect(checkout.isPromoEligibleLine({ item_type: 'ingredient' })).toBe(false);
    expect(checkout.isPromoEligibleLine({ item_type: 'service' })).toBe(false);
    expect(checkout.isPromoEligibleLine({ item_type: 'kit-purchase' })).toBe(false);
  });
});

describe('rendered totals under FIRSTBATCH', function () {
  test('only the kit line is discounted (ingredient keeps full price)', function () {
    _all = [kit(), ing()];
    checkout._setPromoAppliedForTest({ code: 'FIRSTBATCH', discountPct: 20 });
    checkout.renderReservationItems();
    // kit 100 -> 80, ingredient 10 stays 10 => subtotal 90
    expect(totalText()).toContain('Subtotal$90.00');
    expect(totalText()).not.toContain('Subtotal$88.00');
  });

  test('kit-purchase line is not discounted', function () {
    _all = [kit({ item_type: 'kit-purchase', price: '50.00' }), kit({ price: '100.00' })];
    checkout._setPromoAppliedForTest({ code: 'FIRSTBATCH', discountPct: 20 });
    checkout.renderReservationItems();
    // 50 + 80 = 130
    expect(totalText()).toContain('Subtotal$130.00');
  });
});

describe('promo box visibility', function () {
  test('shown when a kit line is present', function () {
    _all = [kit(), ing()];
    checkout.renderReservationItems();
    expect(document.getElementById('promo-code-row')).not.toBeNull();
  });
  test('hidden for an ingredient-only cart', function () {
    _all = [ing()];
    checkout.renderReservationItems();
    expect(document.getElementById('promo-code-row')).toBeNull();
  });
  test('hidden for a kit-purchase-only cart', function () {
    _all = [kit({ item_type: 'kit-purchase' })];
    checkout.renderReservationItems();
    expect(document.getElementById('promo-code-row')).toBeNull();
  });
});

describe('charged amount', function () {
  test('payment initialize amount excludes promo on the ingredient line', function () {
    _all = [kit(), ing()];
    checkout._setPromoAppliedForTest({ code: 'FIRSTBATCH', discountPct: 20 });
    global.fetch = jest.fn(function () {
      return Promise.resolve({ json: function () { return Promise.resolve({ checkoutToken: 't', secretToken: 's' }); } });
    });
    checkout.setupReservationFormForTest();
    document.getElementById('reservation-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    return new Promise(function (r) { setTimeout(r, 30); }).then(function () {
      var call = global.fetch.mock.calls.filter(function (c) { return /payment\/initialize/.test(String(c[0])); })[0];
      expect(call).toBeDefined();
      expect(JSON.parse(call[1].body).amount).toBe(90);
    });
  });
});

describe('11-cart addToCart item_type', function () {
  test('stores item_type from a product carrying item_type but no _item_type', function () {
    var fs = require('fs');
    var src = fs.readFileSync(require('path').join(__dirname, '../../js/modules/11-cart.js'), 'utf8');
    expect(src).toContain("item_type: product._item_type || product.item_type || 'kit'");
  });
});

describe('hops page cart tab', function () {
  test('hops DOMContentLoaded init targets the ingredient cart', function () {
    var fs = require('fs');
    var src = fs.readFileSync(require('path').join(__dirname, '../../js/modules/15-hops.js'), 'utf8');
    expect(src).toMatch(/_activeCartTab = 'ingredients'/);
  });
});
