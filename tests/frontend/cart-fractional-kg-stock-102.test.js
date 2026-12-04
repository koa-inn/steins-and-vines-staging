'use strict';

// Phase 102 review WR-04: fractional kg stock must survive on the stored cart
// line. The slider allowed 2.5 kg of 2.7 in stock, but the line was stored
// with stock 2, so the pre-payment guard then blocked it with "limit 2".
global.SHEETS_CONFIG = { SPREADSHEET_ID: 'test', MIDDLEWARE_URL: '' };
global.navigator = global.navigator || {};
global.navigator.vibrate = jest.fn();
global.trackEvent = jest.fn();
global.ga4AddToCart = jest.fn();

var limits = require('../../js/lib/order-limits.js');
global.ORDER_LIMITS = limits.ORDER_LIMITS;
global.orderLimitIsLooseWeight = limits.orderLimitIsLooseWeight;
global.orderLimitMaxQty = limits.orderLimitMaxQty;
global.orderLimitQtyAllowed = limits.orderLimitQtyAllowed;

var cart = require('../../js/modules/11-cart');

var INGREDIENT_KEY = 'sv-cart-ingredients';

function stored() { return JSON.parse(localStorage.getItem(INGREDIENT_KEY) || '[]'); }

function grain(over) {
  return Object.assign({
    name: 'Pale Malt', brand: '', _item_type: 'ingredient', sku: 'GR-PALE',
    unit: 'kg', stock: '2.7', price_per_unit: '4', max_order_qty: ''
  }, over);
}

// Same check 12-checkout.js findLineOverLimit runs on a stored line.
function lineAllowed(line) {
  return limits.orderLimitQtyAllowed(parseFloat(line.qty), line.unit, parseFloat(line.stock), line.max_order_qty);
}

beforeEach(function () {
  localStorage.clear();
  document.body.innerHTML = '';
  jest.clearAllMocks();
});

describe('fractional kg stock on the stored cart line', function () {
  test('2.5 kg of 2.7 in stock is stored with stock 2.7 and passes the checkout guard', function () {
    cart.setReservationQty(grain(), 2.5);
    var line = stored()[0];
    expect(line.qty).toBe(2.5);
    expect(line.stock).toBe(2.7);
    expect(lineAllowed(line)).toBe(true);
  });

  test('available takes precedence and keeps its fraction', function () {
    cart.setReservationQty(grain({ available: '1.25' }), 1);
    expect(stored()[0].stock).toBe(1.25);
  });

  test('a line stored with truncated stock is corrected when its quantity changes', function () {
    localStorage.setItem(INGREDIENT_KEY, JSON.stringify([{
      name: 'Pale Malt', brand: '', item_type: 'ingredient', sku: 'GR-PALE',
      unit: 'kg', stock: 2, qty: 2, price: '4', max_order_qty: ''
    }]));
    cart.setReservationQty(grain(), 2.5);
    var line = stored()[0];
    expect(line.qty).toBe(2.5);
    expect(line.stock).toBe(2.7);
    expect(lineAllowed(line)).toBe(true);
  });

  test('count items still store whole-number stock', function () {
    cart.setReservationQty(grain({ name: 'Airlock', sku: 'EQ-AIR', unit: 'pcs', stock: '7' }), 2);
    expect(stored()[0].stock).toBe(7);
  });
});

describe('getLineQtyLimit for kg stock under 1', function () {
  test('0.7 kg in stock allows up to 0.7', function () {
    expect(cart.getLineQtyLimit(grain({ stock: '0.7' }))).toBe(0.7);
  });
  test('0.7 kg can be added to the cart', function () {
    cart.setReservationQty(grain({ stock: '0.7' }), 0.5);
    expect(stored()[0].qty).toBe(0.5);
  });
  test('zero kg stock is still 0', function () {
    expect(cart.getLineQtyLimit(grain({ stock: '0' }))).toBe(0);
  });
});
