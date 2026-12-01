'use strict';

// Phase 102-03 (D-08): opt-in reference binding at payment initialize.

jest.mock('../lib/logger', function () {
  return { info: jest.fn(), warn: jest.fn(), error: jest.fn() };
});
jest.mock('../lib/helcim', function () {
  return {
    isEnabled: jest.fn().mockReturnValue(true),
    initializeCheckout: jest.fn().mockResolvedValue({ checkoutToken: 'ct', secretToken: 'st' })
  };
});

var helcim = require('../lib/helcim');
var handle = require('../routes/payments').handlePaymentInitialize;

function run(body) {
  return new Promise(function (resolve) {
    var res = {
      status: function () { return res; },
      json: function (b) { resolve(b); }
    };
    handle({ body: body }, res);
  });
}

describe('handlePaymentInitialize bind_reference', function () {
  beforeEach(function () { helcim.initializeCheckout.mockClear(); });

  test('binds a minted WEB- reference and returns it', async function () {
    var out = await run({ amount: 49.5, bind_reference: true });
    var args = helcim.initializeCheckout.mock.calls[0];
    expect(args[0]).toBe(49.5);
    expect(args[1]).toBe('CAD');
    expect(args[2].invoiceNumber).toMatch(/^WEB-[0-9a-f]{16}$/);
    expect(args[2].lineItems).toEqual([{ description: 'Online order', quantity: 1, price: 49.5, total: 49.5 }]);
    expect(out.invoiceNumber).toBe(args[2].invoiceNumber);
  });

  test('two calls mint different references', async function () {
    var a = await run({ amount: 49.5, bind_reference: true });
    var b = await run({ amount: 49.5, bind_reference: true });
    expect(a.invoiceNumber).not.toBe(b.invoiceNumber);
  });

  test('without the flag the call is unchanged', async function () {
    var out = await run({ amount: 49.5 });
    expect(helcim.initializeCheckout.mock.calls[0]).toEqual([49.5, 'CAD']);
    expect(out.invoiceNumber).toBeUndefined();
  });
});
