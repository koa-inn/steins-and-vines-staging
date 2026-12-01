// Phase 102 D-03/D-04: the client limit helper and the server validator must
// agree. Both files are driven from one shared case table.
var client = require('../../js/lib/order-limits.js');
var server = require('../../zoho-middleware/lib/order-limits.js');

describe('order limits constants', function () {
  test('client and server constants', function () {
    [client, server].forEach(function (m) {
      expect(m.ORDER_LIMITS.MAX_COUNT_QTY).toBe(100);
      expect(m.ORDER_LIMITS.MAX_KG_QTY).toBe(15);
      expect(m.ORDER_LIMITS.SERVER_MAX_LINE_QTY).toBe(100);
    });
  });
});

describe('orderLimitIsLooseWeight', function () {
  var cases = [
    ['kg', true], ['KG', true], [' Kg ', true],
    ['g', false], ['grams', false], ['pcs', false], ['L', false],
    ['ft', false], ['', false], [null, false]
  ];
  [client, server].forEach(function (m, idx) {
    cases.forEach(function (c) {
      test((idx ? 'server ' : 'client ') + JSON.stringify(c[0]), function () {
        expect(m.orderLimitIsLooseWeight(c[0])).toBe(c[1]);
      });
    });
  });
});

describe('orderLimitMaxQty', function () {
  var cases = [
    ['kg', 3.85, '', 3.85],
    ['kg', 40, '', 15],
    ['kg', 0, '', 15],
    ['g', 500, '', 100],
    ['pcs', 7, '', 7],
    ['pcs', 250, '', 100],
    ['pcs', 250, '5', 5],
    ['', undefined, '', 100]
  ];
  [client, server].forEach(function (m, idx) {
    cases.forEach(function (c) {
      test((idx ? 'server ' : 'client ') + JSON.stringify(c), function () {
        expect(m.orderLimitMaxQty(c[0], c[1], c[2])).toBe(c[3]);
      });
    });
  });
});

describe('orderLimitQtyAllowed', function () {
  var cases = [
    [0, 'pcs', 50, '', false],
    [-1, 'pcs', 50, '', false],
    [NaN, 'pcs', 50, '', false],
    [101, 'pcs', 500, '', false],
    [1.5, 'pcs', 50, '', false],
    [15.01, 'kg', 40, '', false],
    [1, 'pcs', 50, '', true],
    [100, 'pcs', 500, '', true],
    [0.57, 'kg', 40, '', true],
    [15, 'kg', 40, '', true]
  ];
  [client, server].forEach(function (m, idx) {
    cases.forEach(function (c) {
      test((idx ? 'server ' : 'client ') + JSON.stringify(c), function () {
        expect(m.orderLimitQtyAllowed(c[0], c[1], c[2], c[3])).toBe(c[4]);
      });
    });
  });
});

describe('client/server parity from one shared case table', function () {
  var table = [];
  var units = ['kg', 'g', 'pcs', 'L', '', 'ft'];
  var stocks = [undefined, 0, 3.85, 7, 40, 250];
  var maxes = ['', '5', '0'];
  var qtys = [0, -1, 0.57, 1, 1.5, 3.85, 5, 15, 15.01, 99, 100, 101, 150];
  units.forEach(function (u) {
    stocks.forEach(function (s) {
      maxes.forEach(function (mx) {
        qtys.forEach(function (q) { table.push([q, u, s, mx]); });
      });
    });
  });

  test('client never allows what the server rejects', function () {
    table.forEach(function (c) {
      if (client.orderLimitQtyAllowed(c[0], c[1], c[2], c[3])) {
        expect(server.isServerLineQtyValid(c[0])).toBe(true);
      }
    });
  });

  test('client max never exceeds the server max', function () {
    table.forEach(function (c) {
      expect(client.orderLimitMaxQty(c[1], c[2], c[3]))
        .toBeLessThanOrEqual(server.ORDER_LIMITS.SERVER_MAX_LINE_QTY);
    });
  });

  test('server mirror agrees with the client on every case', function () {
    table.forEach(function (c) {
      expect(server.orderLimitMaxQty(c[1], c[2], c[3])).toBe(client.orderLimitMaxQty(c[1], c[2], c[3]));
      expect(server.orderLimitQtyAllowed(c[0], c[1], c[2], c[3]))
        .toBe(client.orderLimitQtyAllowed(c[0], c[1], c[2], c[3]));
    });
  });

  test('isServerLineQtyValid matches the checkout rule', function () {
    expect(server.isServerLineQtyValid(0)).toBe(false);
    expect(server.isServerLineQtyValid(-1)).toBe(false);
    expect(server.isServerLineQtyValid(NaN)).toBe(false);
    expect(server.isServerLineQtyValid(100)).toBe(true);
    expect(server.isServerLineQtyValid(100.5)).toBe(false);
    expect(server.isServerLineQtyValid(0.57)).toBe(true);
  });
});
