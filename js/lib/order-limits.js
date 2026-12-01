// Phase 102 D-03/D-04: per-line quantity limits shared by the website cart and /api/checkout. Mirrored in zoho-middleware/lib/order-limits.js — keep the two identical; tests/frontend/order-limits-parity-102.test.js enforces it.
var ORDER_LIMITS = {
  MAX_COUNT_QTY: 100,
  MAX_KG_QTY: 15,
  SERVER_MAX_LINE_QTY: 100
};

// Only kg items are sold by loose weight (fractional quantities, slider).
// Pre-packed gram items (e.g. Amarillo-100g) are whole units like pcs.
function orderLimitIsLooseWeight(unit) {
  var u = String(unit === null || unit === undefined ? '' : unit).trim().toLowerCase();
  return u === 'kg' || u.indexOf('kg') !== -1;
}

function orderLimitMaxQty(unit, stock, maxOrderQty) {
  var st = parseFloat(stock);
  if (orderLimitIsLooseWeight(unit)) {
    return st > 0 ? Math.min(ORDER_LIMITS.MAX_KG_QTY, st) : ORDER_LIMITS.MAX_KG_QTY;
  }
  var max = ORDER_LIMITS.MAX_COUNT_QTY;
  var mo = parseInt(maxOrderQty, 10);
  if (mo > 0) max = Math.min(max, mo);
  if (st > 0) max = Math.min(max, st);
  return max;
}

function orderLimitQtyAllowed(qty, unit, stock, maxOrderQty) {
  var q = Number(qty);
  if (!isFinite(q) || q <= 0) return false;
  if (q > orderLimitMaxQty(unit, stock, maxOrderQty)) return false;
  if (!orderLimitIsLooseWeight(unit) && Math.floor(q) !== q) return false;
  return true;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    ORDER_LIMITS: ORDER_LIMITS,
    orderLimitIsLooseWeight: orderLimitIsLooseWeight,
    orderLimitMaxQty: orderLimitMaxQty,
    orderLimitQtyAllowed: orderLimitQtyAllowed
  };
}
