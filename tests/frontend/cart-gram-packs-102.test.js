'use strict';

// Phase 102 D-03/D-04: pre-packed gram items are whole units; count lines are
// capped at the server limit of 100.
global.SHEETS_CONFIG = { SPREADSHEET_ID: 'test', MIDDLEWARE_URL: '' };
global.navigator = global.navigator || {};
global.navigator.vibrate = jest.fn();
global.trackEvent = jest.fn();
global.ga4AddToCart = jest.fn();

// In the browser main.js defines these before 11-cart; load them for Jest.
var limits = require('../../js/lib/order-limits.js');
global.ORDER_LIMITS = limits.ORDER_LIMITS;
global.orderLimitIsLooseWeight = limits.orderLimitIsLooseWeight;
global.orderLimitMaxQty = limits.orderLimitMaxQty;
global.orderLimitQtyAllowed = limits.orderLimitQtyAllowed;

var cart = require('../../js/modules/11-cart');

var INGREDIENT_KEY = 'sv-cart-ingredients';
var FERMENT_KEY = 'sv-cart-ferment';

beforeEach(function () {
  localStorage.clear();
  document.body.innerHTML = '';
  jest.clearAllMocks();
});

function gPack(over) {
  return Object.assign({
    name: 'Amarillo-100g', brand: '', _item_type: 'ingredient', sku: 'HP-A100',
    unit: 'g', stock: '50', price_per_unit: '9', max_order_qty: ''
  }, over);
}

describe('loose-weight classification', function () {
  test('hasWeightConfig: only kg is loose weight', function () {
    expect(cart.hasWeightConfig({ unit: 'g' })).toBe(false);
    expect(cart.hasWeightConfig({ unit: 'kg' })).toBe(true);
  });

  test('isWeightUnit still classifies g as a weight unit', function () {
    expect(cart.isWeightUnit('g')).toBe(true);
  });

  test('isLooseWeightUnit', function () {
    expect(cart.isLooseWeightUnit('kg')).toBe(true);
    expect(cart.isLooseWeightUnit('g')).toBe(false);
    expect(cart.isLooseWeightUnit('pcs')).toBe(false);
  });
});

describe('getLineQtyLimit', function () {
  test('kit with no max_order_qty is capped at 100', function () {
    expect(cart.getLineQtyLimit({ _item_type: 'kit', max_order_qty: '' })).toBe(100);
  });
  test('kit stock does not limit', function () {
    expect(cart.getLineQtyLimit({ _item_type: 'kit', max_order_qty: '', stock: '3' })).toBe(100);
  });
  test('count ingredient with big stock capped at 100', function () {
    expect(cart.getLineQtyLimit({ _item_type: 'ingredient', unit: 'pcs', stock: '250' })).toBe(100);
  });
  test('kg capped at 15', function () {
    expect(cart.getLineQtyLimit({ _item_type: 'ingredient', unit: 'kg', stock: '40' })).toBe(15);
  });
  test('kg below 15 follows fractional stock', function () {
    expect(cart.getLineQtyLimit({ _item_type: 'ingredient', unit: 'kg', stock: '3.85' })).toBe(3.85);
  });
  test('out of stock is 0', function () {
    expect(cart.getLineQtyLimit({ _item_type: 'ingredient', unit: 'pcs', stock: '0' })).toBe(0);
  });
  test('getEffectiveMax is unchanged (Infinity for a kit)', function () {
    expect(cart.getEffectiveMax({ _item_type: 'kit' })).toBe(Infinity);
  });
});

describe('setReservationQty clamps', function () {
  test('kit line requested 150 stores 100', function () {
    var kit = { name: 'Big Kit', brand: 'RJS', _item_type: 'kit', sku: 'K1', max_order_qty: '' };
    cart.setReservationQty(kit, 150);
    expect(JSON.parse(localStorage.getItem(FERMENT_KEY))[0].qty).toBe(100);
  });

  test('g line requested 2.5 stores an integer', function () {
    cart.setReservationQty(gPack(), 2.5);
    var q = JSON.parse(localStorage.getItem(INGREDIENT_KEY))[0].qty;
    expect(Math.floor(q)).toBe(q);
    expect(q).toBeGreaterThanOrEqual(1);
  });
});

describe('renderReserveControl for a g pack', function () {
  test('first add sets 1, plus steps by 1, input is whole-number', function () {
    var wrap = document.createElement('div');
    var p = gPack();
    var key = cart.getProductKey(p);
    cart.renderReserveControl(wrap, p, key);
    wrap.querySelector('.product-reserve-btn').click();
    expect(cart.getReservedQty(key)).toBe(1);

    var input = wrap.querySelector('.qty-input');
    expect(input.value).toBe('1');
    expect(input.getAttribute('inputmode')).toBe('numeric');

    var btns = wrap.querySelectorAll('.qty-btn');
    btns[btns.length - 1].click();
    expect(cart.getReservedQty(key)).toBe(2);
  });
});

describe('cart badge', function () {
  test('g line of qty 3 counts 3', function () {
    document.body.innerHTML = '<div class="reservation-bar hidden"><span class="reservation-bar-count"></span>' +
      '<button class="reservation-bar-clear"></button><a class="reservation-bar-link"></a></div>';
    cart.saveReservation([{ name: 'Amarillo-100g', brand: '', qty: 3, unit: 'g', item_type: 'ingredient', price: '9', stock: 50 }], INGREDIENT_KEY);
    cart.updateReservationBar();
    expect(document.querySelector('.reservation-bar-count').textContent).toMatch(/^3 items/);
  });
});
