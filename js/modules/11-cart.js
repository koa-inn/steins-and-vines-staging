// In Node test environment constants.js is not loaded globally — require it.
if (typeof CART_KEYS === 'undefined' && typeof require !== 'undefined') {
  var _c = require('../lib/constants');
  var CART_KEYS    = _c.CART_KEYS;
  var PRODUCT_TABS = _c.PRODUCT_TABS;
}

// Test-only: js/lib/order-limits.js is concatenated ahead of this module in the
// browser bundle (inert there — the functions are already defined).
if (typeof orderLimitMaxQty === 'undefined' && typeof require === 'function') {
  var _ol = require('../lib/order-limits.js');
  var orderLimitIsLooseWeight = _ol.orderLimitIsLooseWeight;
  var orderLimitMaxQty = _ol.orderLimitMaxQty;
}

var RESERVATION_KEY    = CART_KEYS.LEGACY_RESERVATION;  // legacy, for migration only
var FERMENT_CART_KEY   = CART_KEYS.FERMENT;
var INGREDIENT_CART_KEY = CART_KEYS.INGREDIENTS;
var _activeCartTab = 'kits';                             // tracks which product tab is active

// In-memory fallback for environments where localStorage is unavailable (e.g. iOS Safari private browsing)
var _memoryStore = {};

function migrateReservationData() {
  try {
    var legacy = JSON.parse(localStorage.getItem(RESERVATION_KEY));
    if (!legacy || !legacy.length) return;
    var ferment = [];
    var ingredients = [];
    legacy.forEach(function (item) {
      var type = item.item_type || 'kit';
      if (type === 'kit') {
        ferment.push(item);
      } else {
        ingredients.push(item);
      }
    });
    if (ferment.length) localStorage.setItem(FERMENT_CART_KEY, JSON.stringify(ferment));
    if (ingredients.length) localStorage.setItem(INGREDIENT_CART_KEY, JSON.stringify(ingredients));
    localStorage.removeItem(RESERVATION_KEY);
  } catch (e) { /* ignore corrupt data */ }
}

function getCartKeyForTab(tab) {
  if (tab === 'ingredients') return INGREDIENT_CART_KEY;
  return FERMENT_CART_KEY;
}

function getCartKey(product) {
  var itemType = product._item_type || product.item_type || 'kit';
  if (itemType === 'ingredient') return INGREDIENT_CART_KEY;
  if (itemType === 'kit-purchase') return INGREDIENT_CART_KEY;
  return FERMENT_CART_KEY;
}

// CART-01 (audit #15): canonical line-item identity key. SKU is Zoho's unique
// id, so keying by it makes the SAME product merge into ONE cart line no matter
// which surface added it (catalog used `name|brand`, the search overlay used
// `name|` → duplicate lines). Falls back to `name|brand` when a product has no
// SKU (services/synthetic items, and older stored cart items) — which keeps the
// pre-existing behaviour (and existing tests) intact for those. Keys are derived
// from item fields at lookup time (never persisted), so stored carts don't orphan.
function getProductKey(product) {
  if (!product) return '';
  var sku = (product.sku != null ? String(product.sku) : '').trim(); // eslint-disable-line eqeqeq -- intentional loose equality to match both null and undefined
  if (sku) return sku;
  return product.name + '|' + (product.brand || '');
}

function getReservation(cartKey) {
  var key = cartKey || getCartKeyForTab(_activeCartTab);
  try {
    var stored = localStorage.getItem(key);
    if (stored !== null) return JSON.parse(stored) || [];
  } catch (e) { /* fall through to memory store */ }
  return _memoryStore[key] || [];
}

function saveReservation(items, cartKey) {
  var key = cartKey || getCartKeyForTab(_activeCartTab);
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch (e) {
    // localStorage unavailable (e.g. iOS private browsing quota exceeded) — use memory fallback
    _memoryStore[key] = items;
  }
  // Item #44d: Guarantee UI sync whenever data is saved
  window.dispatchEvent(new Event('reservation-changed'));
}

function getReservedQty(productKey, cartKey) {
  // When cartKey is specified, search only that cart (e.g. kit-purchase vs kit)
  var all = cartKey
    ? getReservation(cartKey)
    : [].concat(getReservation(FERMENT_CART_KEY), getReservation(INGREDIENT_CART_KEY));
  for (var i = 0; i < all.length; i++) {
    if (getProductKey(all[i]) === productKey) {
      return all[i].qty || 1;
    }
  }
  return 0;
}

function getAllCartItems() {
  var ferment = getReservation(FERMENT_CART_KEY);
  var ingredients = getReservation(INGREDIENT_CART_KEY);
  return ferment.concat(ingredients);
}

function isReserved(productKey) {
  return getReservedQty(productKey) > 0;
}

function getEffectiveMax(product) {
  var itemType = product._item_type || product.item_type || 'kit';
  var maxOrder = parseInt(product.max_order_qty, 10);
  if (isNaN(maxOrder) || maxOrder <= 0) maxOrder = Infinity;
  if (itemType === 'ingredient' || itemType === 'service') {
    var stock = parseInt(product.stock, 10) || 0;
    if (stock <= 0) return 0;
    return Math.min(maxOrder, stock);
  }
  return maxOrder;
}

// Phase 102 D-03: the quantity a cart line may actually reach. getEffectiveMax
// is Infinity for a kit without max_order_qty and truncates fractional kg stock;
// /api/checkout rejects any line over 100, so the UI clamps here instead.
function getLineQtyLimit(product) {
  var itemType = product._item_type || product.item_type || 'kit';
  var stockLimited = (itemType === 'ingredient' || itemType === 'service');
  var stock = stockLimited ? parseFloat(product.stock) : undefined;
  if (orderLimitIsLooseWeight(product.unit)) {
    // Fractional kg stock is honoured (including under 1 kg, which
    // getEffectiveMax would truncate to 0); max_order_qty still applies.
    if (stockLimited && !(stock > 0)) return 0;
    var kgLimit = orderLimitMaxQty(product.unit, stock, product.max_order_qty);
    var maxOrder = parseInt(product.max_order_qty, 10);
    return (maxOrder > 0) ? Math.min(kgLimit, maxOrder) : kgLimit;
  }
  var base = getEffectiveMax(product);
  if (base <= 0) return 0;
  return Math.min(base, orderLimitMaxQty(product.unit, stock, product.max_order_qty));
}

// Stock recorded on a cart line. Loose-weight (kg) stock keeps its fraction so
// the checkout guard computes the same limit the catalogue page allowed.
function getCartLineStock(product) {
  var raw = (product.available !== undefined && product.available !== '') ? product.available : product.stock;
  return isLooseWeightUnit(product.unit) ? (parseFloat(raw) || 0) : (parseInt(raw, 10) || 0);
}

// Cart line price. A Buy Kit ('kit-purchase') line is a take-home kit at the
// kit-only price (retail_kit, = the Zoho catalog rate the server books);
// every other kit is ferment-in-store (retail_instore = rate + fees). Reading
// retail_instore first for kit-purchase charged the in-store price for a
// kit-only sale — $50 over the booked total (reported 2026-10-03).
function getCartLinePrice(product) {
  if ((product._item_type || product.item_type) === 'kit-purchase') {
    return product.retail_kit || product.price || product.retail_instore || '';
  }
  return product.retail_instore || product.retail_kit || product.price_per_unit || product.price || '';
}

function setReservationQty(product, qty) {
  var cartKey = getCartKey(product);
  var items = getReservation(cartKey);
  var key = getProductKey(product);
  var idx = -1;
  for (var i = 0; i < items.length; i++) {
    if (getProductKey(items[i]) === key) {
      idx = i;
      break;
    }
  }

  var maxQty = getLineQtyLimit(product);
  if (maxQty <= 0 && qty > 0) return;
  if (qty > maxQty) qty = maxQty;
  if (!isLooseWeightUnit(product.unit)) qty = Math.floor(qty);

  if (qty <= 0) {
    if (idx !== -1) {
      items.splice(idx, 1);
      if (navigator.vibrate) navigator.vibrate(10);
    }
  } else if (idx !== -1) {
    items[idx].qty = qty;
    // Correct a kg line stored with truncated stock (review WR-04).
    if (isLooseWeightUnit(product.unit)) items[idx].stock = getCartLineStock(product);
    // Reprice a kit-only line stored before the price fix (was $240, not $190).
    if (items[idx].item_type === 'kit-purchase') items[idx].price = getCartLinePrice(product);
  } else {
    var effectiveStock = getCartLineStock(product);
    items.push({
      name: product.name,
      brand: product.brand || '',
      manufacturer: product.manufacturer || '',
      price: getCartLinePrice(product),
      discount: product.discount || '',
      stock: effectiveStock,
      time: product.time || '',
      qty: qty,
      item_type: product._item_type || product.item_type || 'kit',
      sku: product.sku || '',
      unit: product.unit || '',
      tax_percentage: parseFloat(product.tax_percentage) || 0,
      tax_name: product.tax_name || '',
      max_order_qty: product.max_order_qty || '',
      zoho_item_id: product.zoho_item_id || product.item_id || '',
      millable: product.millable || '',
      cartAddedAt: Date.now()
    });
    if (navigator.vibrate) navigator.vibrate(10);
  }

  saveReservation(items, cartKey);
  updateReservationBar();
  refreshAllReserveControls();
  
  // Re-render checkout page items when cart changes while on reservation.html
  if (document.body && document.body.getAttribute('data-page') === 'reservation') {
    if (typeof renderReservationItems === 'function') {
      renderReservationItems();
    }
    // In dual-cart mode Section B is rendered separately — keep it in sync too
    if (typeof _isDualCart !== 'undefined' && _isDualCart && typeof renderCheckoutIngredientSection === 'function') {
      renderCheckoutIngredientSection();
    }
    if (typeof refreshReservationDependents === 'function') {
      refreshReservationDependents();
    }
  }
}

function refreshAllReserveControls() {
  var wraps = document.querySelectorAll('.product-reserve-wrap');
  wraps.forEach(function (wrap) {
    if (!wrap._reserveProduct) return;
    var fn = wrap._reserveRenderer || renderReserveControl;
    fn(wrap, wrap._reserveProduct, wrap._reserveKey);
  });
}

function renderReserveControl(wrap, product, productKey) {
  wrap._reserveProduct = product;
  wrap._reserveKey = productKey;
  wrap._reserveRenderer = renderReserveControl;
  wrap.innerHTML = '';
  var qty = getReservedQty(productKey);
  var maxQty = getLineQtyLimit(product);

  if (qty === 0) {
    var reserveBtn = document.createElement('button');
    reserveBtn.type = 'button';
    if (maxQty <= 0) {
      reserveBtn.className = 'product-reserve-btn product-reserve-btn--disabled';
      reserveBtn.textContent = 'Out of Stock';
      reserveBtn.disabled = true;
    } else {
      reserveBtn.className = 'product-reserve-btn';
      var itemType = product._item_type || product.item_type || 'kit';
      reserveBtn.textContent = (itemType === 'kit') ? 'Reserve' : 'Add to Cart';
      reserveBtn.addEventListener('click', function () {
        setReservationQty(product, 1);
        trackEvent('add_to_cart', product.sku || '', product.name || '');
        ga4AddToCart(product, 1);
        renderReserveControl(wrap, product, productKey);
      });
    }
    wrap.appendChild(reserveBtn);
  } else {
    var controls = document.createElement('div');
    controls.className = 'product-qty-controls';

    var isWeight = isLooseWeightUnit(product.unit);
    var stepSize = isWeight ? 0.01 : 1;
    var decimals = isWeight ? 2 : 0;

    var minusBtn = document.createElement('button');
    minusBtn.type = 'button';
    minusBtn.className = 'qty-btn';
    minusBtn.textContent = '\u2212';
    minusBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var newQty = isWeight
        ? parseFloat((qty - stepSize).toFixed(decimals))
        : qty - 1;
      setReservationQty(product, newQty);
      renderReserveControl(wrap, product, productKey);
    });

    var qtyInput = document.createElement('input');
    qtyInput.type = 'text';
    qtyInput.className = 'qty-input';
    qtyInput.value = isWeight ? parseFloat(qty).toFixed(decimals) : qty;
    qtyInput.setAttribute('inputmode', isWeight ? 'decimal' : 'numeric');
    qtyInput.setAttribute('pattern', isWeight ? '[0-9]*\\.?[0-9]*' : '[0-9]*');
    qtyInput.setAttribute('aria-label', 'Quantity');
    qtyInput.setAttribute('autocomplete', 'off');
    qtyInput.addEventListener('change', function () {
      var val = parseFloat(qtyInput.value);
      if (isNaN(val) || val < 0) val = 0;
      if (val > maxQty) val = maxQty;
      if (isWeight) val = parseFloat(val.toFixed(decimals));
      else val = Math.round(val);
      qtyInput.value = isWeight ? val.toFixed(decimals) : val;
      setReservationQty(product, val);
      renderReserveControl(wrap, product, productKey);
    });
    qtyInput.addEventListener('click', function (e) { e.stopPropagation(); });
    qtyInput.addEventListener('focus', function () { qtyInput.select(); });

    var plusBtn = document.createElement('button');
    plusBtn.type = 'button';
    if (qty >= maxQty) {
      plusBtn.className = 'qty-btn qty-btn--disabled';
      plusBtn.disabled = true;
    } else {
      plusBtn.className = 'qty-btn';
      plusBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var newQty = isWeight
          ? parseFloat((qty + stepSize).toFixed(decimals))
          : qty + 1;
        setReservationQty(product, newQty);
        renderReserveControl(wrap, product, productKey);
      });
    }
    plusBtn.textContent = '+';

    controls.appendChild(minusBtn);
    if (isWeight) {
      var qtyCell = document.createElement('div');
      qtyCell.className = 'qty-input-cell';
      qtyCell.appendChild(qtyInput);
      var unitHint = document.createElement('span');
      unitHint.className = 'qty-unit-hint';
      unitHint.textContent = (product.unit || 'kg').toLowerCase();
      qtyCell.appendChild(unitHint);
      controls.appendChild(qtyCell);
    } else {
      controls.appendChild(qtyInput);
    }
    controls.appendChild(plusBtn);
    wrap.appendChild(controls);
  }
}

function isWeightUnit(unit) {
  var u = (unit || '').toLowerCase().trim();
  return u === 'kg' || u === 'g' || u.indexOf('kg') !== -1 || u.indexOf(' g') !== -1 || u === 'gram' || u === 'grams';
}

// Phase 102 D-04: only kg is sold by loose weight. Pre-packed gram items
// (Amarillo-100g etc.) are priced per pack and behave like pcs.
function isLooseWeightUnit(unit) {
  return orderLimitIsLooseWeight(unit);
}

function hasWeightConfig(item) {
  return isLooseWeightUnit(item.unit);
}

function renderWeightControl(wrap, product, productKey) {
  wrap._reserveProduct = product;
  wrap._reserveKey = productKey;
  wrap._reserveRenderer = renderWeightControl;
  wrap.innerHTML = '';
  var unit = (product.unit || '').trim();
  var unitLower = unit.toLowerCase();
  var isKg = unitLower === 'kg' || unitLower.indexOf('kg') !== -1;
  var minVal = parseFloat(product.low_amount) || (isKg ? 0.01 : 10);
  var stockAmt = parseFloat(product.stock) || 0;
  var maxVal = isKg
    ? (stockAmt > 0 ? Math.min(15, stockAmt) : 15)
    : Math.min(parseFloat(product.high_amount) || 5000, orderLimitMaxQty(unit, stockAmt, product.max_order_qty));
  var stepVal = isKg ? (parseFloat(product.step) || 0.01) : 10;
  var decimals = isKg ? 2 : 0;
  var pricePerUnit = parseFloat((product.price_per_unit || '0').replace(/[^0-9.]/g, '')) || 0;
  var currentQty = getReservedQty(productKey);

  if (stockAmt <= 0 && currentQty === 0) {
    var oosBtn = document.createElement('button');
    oosBtn.type = 'button';
    oosBtn.className = 'product-reserve-btn product-reserve-btn--disabled';
    oosBtn.textContent = 'Out of Stock';
    oosBtn.disabled = true;
    wrap.appendChild(oosBtn);
    return;
  }

  if (currentQty === 0) {
    var addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'product-reserve-btn';
    addBtn.textContent = 'Add to Cart';
    addBtn.addEventListener('click', function () {
      setReservationQty(product, minVal);
      trackEvent('add_to_cart', product.sku || '', product.name || '');
      ga4AddToCart(product, minVal);
      renderWeightControl(wrap, product, productKey);
    });
    wrap.appendChild(addBtn);
    return;
  }

  var initVal = currentQty;

  var container = document.createElement('div');
  container.className = 'weight-control';

  // Amount display badge
  var amountBadge = document.createElement('div');
  amountBadge.className = 'weight-control-amount-badge';
  amountBadge.textContent = parseFloat(initVal).toFixed(decimals) + ' ' + unit;
  container.appendChild(amountBadge);

  // Slider row: minus button, range, plus button
  var sliderRow = document.createElement('div');
  sliderRow.className = 'weight-control-slider-row';

  var minusBtn = document.createElement('button');
  minusBtn.type = 'button';
  minusBtn.className = 'weight-control-step-btn';
  minusBtn.textContent = '\u2212';
  minusBtn.setAttribute('aria-label', 'Decrease amount');

  var rangeInput = document.createElement('input');
  rangeInput.type = 'range';
  rangeInput.className = 'weight-control-range';
  rangeInput.min = String(minVal);
  rangeInput.max = String(maxVal);
  rangeInput.step = String(stepVal);
  rangeInput.value = String(initVal);
  rangeInput.setAttribute('aria-label', 'Select amount in ' + unit);

  var plusBtn = document.createElement('button');
  plusBtn.type = 'button';
  plusBtn.className = 'weight-control-step-btn';
  plusBtn.textContent = '+';
  plusBtn.setAttribute('aria-label', 'Increase amount');

  sliderRow.appendChild(minusBtn);
  sliderRow.appendChild(rangeInput);
  sliderRow.appendChild(plusBtn);
  container.appendChild(sliderRow);

  // Min/max labels below slider
  var rangeLabels = document.createElement('div');
  rangeLabels.className = 'weight-control-range-labels';
  var minLabel = document.createElement('span');
  minLabel.textContent = parseFloat(minVal).toFixed(decimals) + ' ' + unit;
  var maxLabel = document.createElement('span');
  maxLabel.textContent = parseFloat(maxVal).toFixed(decimals) + ' ' + unit;
  rangeLabels.appendChild(minLabel);
  rangeLabels.appendChild(maxLabel);
  container.appendChild(rangeLabels);

  // Exact input row
  var inputRow = document.createElement('div');
  inputRow.className = 'weight-control-input-row';

  var inputLabel = document.createElement('span');
  inputLabel.className = 'weight-control-input-label';
  inputLabel.textContent = 'Exact:';

  var numInput = document.createElement('input');
  numInput.type = 'number';
  numInput.className = 'weight-control-input';
  numInput.setAttribute('inputmode', 'decimal');
  numInput.min = String(minVal);
  numInput.max = String(maxVal);
  numInput.step = String(stepVal);
  numInput.value = parseFloat(initVal).toFixed(decimals);
  numInput.setAttribute('aria-label', 'Type exact amount in ' + unit);

  var unitLabel = document.createElement('span');
  unitLabel.className = 'weight-control-unit-label';
  unitLabel.textContent = unit;

  inputRow.appendChild(inputLabel);
  inputRow.appendChild(numInput);
  inputRow.appendChild(unitLabel);
  container.appendChild(inputRow);

  // Price display
  var priceDisplay = document.createElement('div');
  priceDisplay.className = 'weight-control-price';
  container.appendChild(priceDisplay);

  // Add to cart button
  var addBtn = document.createElement('button');
  addBtn.type = 'button';
  addBtn.className = 'weight-control-add';
  container.appendChild(addBtn);

  // Remove from cart button
  var removeBtn = document.createElement('button');
  removeBtn.type = 'button';
  removeBtn.className = 'weight-control-remove';
  removeBtn.setAttribute('aria-label', 'Remove from cart');
  removeBtn.textContent = '\u00D7';
  container.appendChild(removeBtn);

  // Helper: snap value to nearest step and clamp
  function snapVal(v) {
    var snapped = Math.round(v / stepVal) * stepVal;
    if (snapped < minVal) snapped = minVal;
    if (snapped > maxVal) snapped = maxVal;
    return parseFloat(snapped.toFixed(decimals + 2));
  }

  // Helper: compute fill percentage for the range track
  function fillPercent(v) {
    if (maxVal === minVal) return 0;
    return ((v - minVal) / (maxVal - minVal)) * 100;
  }

  // Update all UI from current slider value
  function syncUI() {
    var amt = snapVal(parseFloat(rangeInput.value) || minVal);
    var total = amt * pricePerUnit;
    amountBadge.textContent = parseFloat(amt).toFixed(decimals) + ' ' + unit;
    priceDisplay.textContent = parseFloat(amt).toFixed(decimals) + ' ' + unit + ' \u00D7 $' + pricePerUnit.toFixed(2) + '/' + unit + ' = $' + total.toFixed(2);

    if (currentQty > 0) {
      addBtn.textContent = 'Update Cart \u2014 $' + total.toFixed(2);
      addBtn.className = 'weight-control-add weight-control-add--update';
    } else {
      addBtn.textContent = 'Add to Cart \u2014 $' + total.toFixed(2);
      addBtn.className = 'weight-control-add';
    }

    // Update filled track via CSS custom property
    rangeInput.style.setProperty('--fill', fillPercent(amt) + '%');
  }

  syncUI();

  // Slider input
  rangeInput.addEventListener('input', function () {
    numInput.value = parseFloat(snapVal(parseFloat(rangeInput.value))).toFixed(decimals);
    syncUI();
  });

  // Numeric input
  numInput.addEventListener('input', function () {
    var val = parseFloat(numInput.value);
    if (isNaN(val)) return;
    if (val < minVal) val = minVal;
    if (val > maxVal) val = maxVal;
    rangeInput.value = String(val);
    syncUI();
  });

  numInput.addEventListener('blur', function () {
    var val = snapVal(parseFloat(numInput.value) || minVal);
    numInput.value = parseFloat(val).toFixed(decimals);
    rangeInput.value = String(val);
    syncUI();
  });

  // Step buttons
  minusBtn.addEventListener('click', function () {
    var val = snapVal((parseFloat(rangeInput.value) || minVal) - stepVal);
    rangeInput.value = String(val);
    numInput.value = parseFloat(val).toFixed(decimals);
    syncUI();
  });

  plusBtn.addEventListener('click', function () {
    var val = snapVal((parseFloat(rangeInput.value) || minVal) + stepVal);
    rangeInput.value = String(val);
    numInput.value = parseFloat(val).toFixed(decimals);
    syncUI();
  });

  // Add to cart
  addBtn.addEventListener('click', function () {
    var amt = snapVal(parseFloat(numInput.value) || minVal);
    setReservationQty(product, amt);
    trackEvent('add_to_cart', product.sku || '', product.name || '');
    ga4AddToCart(product, amt);
    renderWeightControl(wrap, product, productKey);
  });

  removeBtn.addEventListener('click', function () {
    setReservationQty(product, 0);
    updateReservationBar();
    renderWeightControl(wrap, product, productKey);
    refreshAllReserveControls();
  });

  wrap.appendChild(container);
}

function renderWeightControlCompact(wrap, product, productKey) {
  wrap._reserveProduct = product;
  wrap._reserveKey = productKey;
  wrap._reserveRenderer = renderWeightControlCompact;
  wrap.innerHTML = '';
  var unit = (product.unit || '').trim();
  var unitLower = unit.toLowerCase();
  var isKg = unitLower === 'kg' || unitLower.indexOf('kg') !== -1;
  var minVal = parseFloat(product.low_amount) || (isKg ? 0.01 : 10);
  var stockAmt = parseFloat(product.stock) || 0;
  var maxVal = isKg
    ? (stockAmt > 0 ? Math.min(15, stockAmt) : 15)
    : Math.min(parseFloat(product.high_amount) || 5000, orderLimitMaxQty(unit, stockAmt, product.max_order_qty));
  var stepVal = isKg ? (parseFloat(product.step) || 0.01) : 10;
  var decimals = isKg ? 2 : 0;
  var pricePerUnit = parseFloat((product.price_per_unit || '0').replace(/[^0-9.]/g, '')) || 0;
  var currentQty = getReservedQty(productKey);

  if (stockAmt <= 0 && currentQty === 0) {
    var oosBtn = document.createElement('button');
    oosBtn.type = 'button';
    oosBtn.className = 'product-reserve-btn product-reserve-btn--disabled';
    oosBtn.textContent = 'Out of Stock';
    oosBtn.disabled = true;
    wrap.appendChild(oosBtn);
    return;
  }

  if (currentQty === 0) {
    var addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'product-reserve-btn';
    addBtn.textContent = 'Add to Cart';
    addBtn.addEventListener('click', function () {
      setReservationQty(product, minVal);
      trackEvent('add_to_cart', product.sku || '', product.name || '');
      ga4AddToCart(product, minVal);
      renderWeightControlCompact(wrap, product, productKey);
    });
    wrap.appendChild(addBtn);
    return;
  }

  var initVal = currentQty;

  var container = document.createElement('div');
  container.className = 'weight-control-compact';

  // Top row: slider with amount badge
  var sliderRow = document.createElement('div');
  sliderRow.className = 'weight-control-compact-slider-row';

  var rangeInput = document.createElement('input');
  rangeInput.type = 'range';
  rangeInput.className = 'weight-control-range weight-control-range--compact';
  rangeInput.min = String(minVal);
  rangeInput.max = String(maxVal);
  rangeInput.step = String(stepVal);
  rangeInput.value = String(initVal);
  rangeInput.setAttribute('aria-label', 'Select amount in ' + unit);

  var amountTag = document.createElement('span');
  amountTag.className = 'weight-control-compact-amount';
  amountTag.textContent = parseFloat(initVal).toFixed(decimals) + ' ' + unit;

  sliderRow.appendChild(rangeInput);
  sliderRow.appendChild(amountTag);
  container.appendChild(sliderRow);

  // Bottom row: input + price + add button
  var actionRow = document.createElement('div');
  actionRow.className = 'weight-control-compact-action-row';

  var numInput = document.createElement('input');
  numInput.type = 'number';
  numInput.className = 'weight-control-input';
  numInput.setAttribute('inputmode', 'decimal');
  numInput.min = String(minVal);
  numInput.max = String(maxVal);
  numInput.step = String(stepVal);
  numInput.value = parseFloat(initVal).toFixed(decimals);

  var unitLabel = document.createElement('span');
  unitLabel.className = 'weight-control-unit-label';
  unitLabel.textContent = unit;

  var priceTag = document.createElement('span');
  priceTag.className = 'weight-control-compact-price';
  priceTag.textContent = '$' + (initVal * pricePerUnit).toFixed(2);

  var addBtn = document.createElement('button');
  addBtn.type = 'button';
  addBtn.className = 'weight-control-add';
  addBtn.textContent = currentQty > 0 ? 'Update' : 'Add';

  var removeBtnC = document.createElement('button');
  removeBtnC.type = 'button';
  removeBtnC.className = 'weight-control-remove';
  removeBtnC.setAttribute('aria-label', 'Remove from cart');
  removeBtnC.textContent = '\u00D7';

  actionRow.appendChild(numInput);
  actionRow.appendChild(unitLabel);
  actionRow.appendChild(priceTag);
  actionRow.appendChild(addBtn);
  actionRow.appendChild(removeBtnC);
  container.appendChild(actionRow);

  // Helper: snap value to nearest step and clamp
  function snapVal(v) {
    var snapped = Math.round(v / stepVal) * stepVal;
    if (snapped < minVal) snapped = minVal;
    if (snapped > maxVal) snapped = maxVal;
    return parseFloat(snapped.toFixed(decimals + 2));
  }

  function fillPercent(v) {
    if (maxVal === minVal) return 0;
    return ((v - minVal) / (maxVal - minVal)) * 100;
  }

  function syncCompactUI() {
    var amt = snapVal(parseFloat(rangeInput.value) || minVal);
    amountTag.textContent = parseFloat(amt).toFixed(decimals) + ' ' + unit;
    priceTag.textContent = '$' + (amt * pricePerUnit).toFixed(2);
    rangeInput.style.setProperty('--fill', fillPercent(amt) + '%');
  }

  syncCompactUI();

  rangeInput.addEventListener('input', function () {
    numInput.value = parseFloat(snapVal(parseFloat(rangeInput.value))).toFixed(decimals);
    syncCompactUI();
  });

  numInput.addEventListener('input', function () {
    var val = parseFloat(numInput.value);
    if (isNaN(val)) return;
    if (val < minVal) val = minVal;
    if (val > maxVal) val = maxVal;
    rangeInput.value = String(val);
    syncCompactUI();
  });

  numInput.addEventListener('blur', function () {
    var val = snapVal(parseFloat(numInput.value) || minVal);
    numInput.value = parseFloat(val).toFixed(decimals);
    rangeInput.value = String(val);
    syncCompactUI();
  });

  addBtn.addEventListener('click', function () {
    var amt = snapVal(parseFloat(numInput.value) || minVal);
    setReservationQty(product, amt);
    trackEvent('add_to_cart', product.sku || '', product.name || '');
    ga4AddToCart(product, amt);
    renderWeightControlCompact(wrap, product, productKey);
  });

  removeBtnC.addEventListener('click', function () {
    setReservationQty(product, 0);
    updateReservationBar();
    renderWeightControlCompact(wrap, product, productKey);
    refreshAllReserveControls();
  });

  wrap.appendChild(container);
}

// H4: Return the checkout URL — no param when both carts have items (dual-cart mode)
function getCheckoutUrl() {
  var ferment = getReservation(FERMENT_CART_KEY);
  var ingredient = getReservation(INGREDIENT_CART_KEY);
  if (ferment.length > 0 && ingredient.length > 0) return '/reservation.html';
  if (_activeCartTab === 'kits') return '/reservation.html?cart=ferment';
  if (_activeCartTab === 'ingredients') return '/reservation.html?cart=ingredient';
  return '/reservation.html';
}

function initReservationBar() {
  function getReservationBarHtml() {
    return '<div class="container">' +
      '<span class="reservation-bar-count"></span>' +
      '<span class="reservation-bar-actions">' +
      '<button type="button" class="reservation-bar-clear">Clear Cart</button>' +
      '<a href="/reservation.html" class="reservation-bar-link">Checkout &rarr;</a>' +
      '</span>' +
      '</div>';
  }
  var barHTML = getReservationBarHtml();

  // Fixed bar at bottom of viewport
  var bar = document.createElement('div');
  bar.className = 'reservation-bar hidden';
  bar.id = 'reservation-bar';
  bar.innerHTML = barHTML;
  document.body.appendChild(bar);

  // Inline bar at bottom of catalog
  var catalog = document.getElementById('product-catalog');
  if (catalog) {
    var inlineBar = document.createElement('div');
    inlineBar.className = 'reservation-bar reservation-bar-inline hidden';
    inlineBar.id = 'reservation-bar-inline';
    inlineBar.innerHTML = barHTML;
    catalog.parentNode.insertBefore(inlineBar, catalog);
  }

  // Bind clear buttons
  document.querySelectorAll('.reservation-bar-clear').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var msg = 'Clear your cart? This will remove all items.';
      if (!window.confirm(msg)) return;
      saveReservation([], FERMENT_CART_KEY);
      saveReservation([], INGREDIENT_CART_KEY);
      updateReservationBar();
      refreshAllReserveControls();
    });
  });

  updateReservationBar();
}

function updateReservationBar() {
  var bars = document.querySelectorAll('.reservation-bar');
  var items = getAllCartItems();
  var count = 0;
  items.forEach(function (item) {
    // Weight-based items count as 1 line item regardless of qty
    count += isLooseWeightUnit(item.unit) ? 1 : (parseFloat(item.qty) || 1);
  });

  var sidebar = document.getElementById('cart-sidebar');

  if (count === 0) {
    bars.forEach(function (bar) { bar.classList.add('hidden'); });
    document.documentElement.style.setProperty('--reservation-bar-height', '0px');
    if (sidebar) sidebar.classList.remove('cart-sidebar--active');
    return;
  }

  var checkoutUrl = getCheckoutUrl();
  var onlyKits = items.every(function(i) { return (i.item_type || 'kit') === 'kit'; });
  bars.forEach(function (bar) {
    // On desktop, if a sidebar is present on this page, hide the fixed floating bar
    // (the sidebar replaces it; the inline catalog bar still shows)
    if (sidebar && window.innerWidth >= 1024 && bar.id === 'reservation-bar') {
      bar.classList.add('hidden');
      return;
    }
    bar.classList.remove('hidden');
    var countEl = bar.querySelector('.reservation-bar-count');
    if (countEl) {
      var noun = onlyKits ? 'kit' : 'item';
      countEl.textContent = count + ' ' + noun + (count === 1 ? '' : 's') + ' in ' + (onlyKits ? 'reservation' : 'cart');
    }
    var clearBtn = bar.querySelector('.reservation-bar-clear');
    if (clearBtn) clearBtn.textContent = onlyKits ? 'Clear Reservation' : 'Clear Cart';
    var barLink = bar.querySelector('.reservation-bar-link');
    if (barLink) barLink.setAttribute('href', checkoutUrl);
  });

  // Sync sidebar on desktop
  if (sidebar && window.innerWidth >= 1024) {
    sidebar.classList.add('cart-sidebar--active');
    renderCartSidebar();
  } else if (sidebar) {
    sidebar.classList.remove('cart-sidebar--active');
  }

  // Update layout variable for floating bar
  var fixedBar = document.getElementById('reservation-bar');
  if (fixedBar && !fixedBar.classList.contains('hidden')) {
    document.documentElement.style.setProperty('--reservation-bar-height', fixedBar.offsetHeight + 'px');
  }
}

// ===== Shopping Cart Sidebar/Drawer (Unified) =====

// Editable +/- stepper for weight-based cart items (kg to the hundredth, g whole).
// Updates route through setReservationQty, which re-renders both cart views.
function buildCartWeightStepper(item, itemCartKey) {
  var unitLower = (item.unit || '').toLowerCase();
  var isKgUnit = unitLower === 'kg' || unitLower.indexOf('kg') !== -1;
  var step = isKgUnit ? 0.01 : 1;
  var decimals = isKgUnit ? 2 : 0;
  var max = getLineQtyLimit(item);

  var qtyControls = document.createElement('div');
  qtyControls.className = 'product-qty-controls product-qty-controls--weight';

  var apply = function (newQty) {
    newQty = Math.round(newQty * 1000) / 1000;
    setReservationQty(item, newQty);
  };

  var minusBtn = document.createElement('button');
  minusBtn.type = 'button';
  minusBtn.className = 'qty-btn';
  minusBtn.setAttribute('aria-label', 'Decrease quantity of ' + item.name);
  minusBtn.textContent = '−';
  minusBtn.addEventListener('click', function () {
    apply((parseFloat(item.qty) || 0) - step);
  });

  var valueGroup = document.createElement('span');
  valueGroup.className = 'qty-value-group';

  var qtyInput = document.createElement('input');
  qtyInput.type = 'text';
  qtyInput.className = 'qty-input';
  qtyInput.value = parseFloat(item.qty || 0).toFixed(decimals);
  qtyInput.setAttribute('aria-label', 'Quantity for ' + item.name);
  qtyInput.setAttribute('inputmode', 'decimal');
  qtyInput.setAttribute('pattern', '[0-9]*\\.?[0-9]*');
  qtyInput.setAttribute('autocomplete', 'off');
  qtyInput.addEventListener('change', function () {
    var val = parseFloat(qtyInput.value);
    if (isNaN(val) || val <= 0) { apply(0); return; }
    apply(val);
  });
  qtyInput.addEventListener('focus', function () { qtyInput.select(); });

  var unitLabel = document.createElement('span');
  unitLabel.className = 'qty-unit-label';
  unitLabel.textContent = item.unit || '';

  valueGroup.appendChild(qtyInput);
  valueGroup.appendChild(unitLabel);

  var plusBtn = document.createElement('button');
  plusBtn.type = 'button';
  plusBtn.textContent = '+';
  plusBtn.setAttribute('aria-label', 'Increase quantity of ' + item.name);
  if (max !== Infinity && (parseFloat(item.qty) || 0) >= max) {
    plusBtn.className = 'qty-btn qty-btn--disabled';
    plusBtn.disabled = true;
  } else {
    plusBtn.className = 'qty-btn';
    plusBtn.addEventListener('click', function () {
      apply((parseFloat(item.qty) || 0) + step);
    });
  }

  qtyControls.appendChild(minusBtn);
  qtyControls.appendChild(valueGroup);
  qtyControls.appendChild(plusBtn);
  return qtyControls;
}

function renderCartSidebar() {
  var container = document.getElementById('cart-sidebar-items');
  var totalEl = document.getElementById('cart-sidebar-total');
  if (!container) return;

  // Update sidebar checkout link — dual-cart mode when both carts have items
  var sidebarCheckoutLink = document.querySelector('.cart-sidebar-checkout');
  if (sidebarCheckoutLink) {
    sidebarCheckoutLink.setAttribute('href', getCheckoutUrl());
  }

  // Unified view — show all items from both carts
  var items = getAllCartItems();
  container.innerHTML = '';

  if (items.length === 0) {
    var emptyMsg = document.createElement('p');
    emptyMsg.className = 'cart-sidebar-empty';
    emptyMsg.textContent = 'Your cart is empty.';
    container.appendChild(emptyMsg);
    if (totalEl) totalEl.textContent = '$0.00';
    return;
  }

  var subtotal = 0;
  items.forEach(function (item) {
    var price = parseFloat((item.price || '0').replace(/[^0-9.]/g, '')) || 0;
    var disc = parseFloat(item.discount) || 0;
    if (disc > 0) price = price * (1 - disc / 100);
    var lineTotal = price * (item.qty || 1);
    subtotal += lineTotal;

    // Determine the correct cart key for this specific item
    var itemCartKey = getCartKey(item);

    var row = document.createElement('div');
    row.className = 'cart-sidebar-item';

    var info = document.createElement('div');
    info.className = 'cart-sidebar-item-info';

    var nameEl = document.createElement('div');
    nameEl.className = 'cart-sidebar-item-name';
    nameEl.textContent = item.manufacturer
      ? item.manufacturer + ' — ' + item.name
      : item.name;
    info.appendChild(nameEl);

    if (item.brand) {
      var brandEl = document.createElement('div');
      brandEl.className = 'cart-sidebar-item-brand';
      brandEl.textContent = item.brand;
      info.appendChild(brandEl);
    }

    // Type badge so the user can distinguish ferment kits from ingredients in the unified sidebar
    var sbItemType = item.item_type || 'kit';
    if (getAllCartItems().some(function(ci) { return (ci.item_type || 'kit') !== sbItemType; })) {
      var sbTypeBadge = document.createElement('div');
      sbTypeBadge.className = 'cart-sidebar-item-type';
      sbTypeBadge.textContent = sbItemType === 'kit' ? 'Ferment in Store' : 'Ingredient';
      info.appendChild(sbTypeBadge);
    }

    var priceEl = document.createElement('div');
    priceEl.className = 'cart-sidebar-item-price';
    if (disc > 0) {
      priceEl.innerHTML = '<span class="cart-price-original">' + formatCurrency(item.price) + '</span> ' + formatCurrency(price);
    } else if (price > 0 && (parseFloat(item.qty) || 1) > 1) {
      priceEl.textContent = formatCurrency(price);
    }
    info.appendChild(priceEl);
    row.appendChild(info);

    var controls = document.createElement('div');
    controls.className = 'cart-sidebar-item-controls';

    var itemIsWeighted = isLooseWeightUnit(item.unit);
    if (itemIsWeighted) {
      controls.appendChild(buildCartWeightStepper(item, itemCartKey));
    } else {
      var itemMax = getLineQtyLimit(item);
      var qtyControls = document.createElement('div');
      qtyControls.className = 'product-qty-controls';

      var minusBtn = document.createElement('button');
      minusBtn.type = 'button';
      minusBtn.className = 'qty-btn';
      minusBtn.textContent = '\u2212';
      minusBtn.addEventListener('click', (function (itm, cartKey) {
        return function () {
          var current = getReservation(cartKey);
          var removed = false;
          for (var i = 0; i < current.length; i++) {
            if (getProductKey(current[i]) === getProductKey(itm)) {
              current[i].qty = (current[i].qty || 1) - 1;
              if (current[i].qty <= 0) { current.splice(i, 1); removed = true; }
              break;
            }
          }
          saveReservation(current, cartKey);
        };
      })(item, itemCartKey));

      var qtySpan = document.createElement('span');
      qtySpan.className = 'qty-value';
      qtySpan.textContent = item.qty || 1;

      var plusBtn = document.createElement('button');
      plusBtn.type = 'button';
      plusBtn.textContent = '+';
      if ((item.qty || 1) >= itemMax) {
        plusBtn.className = 'qty-btn qty-btn--disabled';
        plusBtn.disabled = true;
      } else {
        plusBtn.className = 'qty-btn';
        plusBtn.addEventListener('click', (function (itm, max, cartKey) {
          return function () {
            var current = getReservation(cartKey);
            for (var i = 0; i < current.length; i++) {
              if (getProductKey(current[i]) === getProductKey(itm)) {
                var newQty = (current[i].qty || 1) + 1;
                if (newQty > max) newQty = max;
                current[i].qty = newQty;
                break;
              }
            }
            saveReservation(current, cartKey);
          };
        })(item, itemMax, itemCartKey));
      }

      qtyControls.appendChild(minusBtn);
      qtyControls.appendChild(qtySpan);
      qtyControls.appendChild(plusBtn);
      controls.appendChild(qtyControls);
    }

    var removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'cart-sidebar-remove';
    removeBtn.textContent = '\u00D7';
    removeBtn.title = 'Remove';
    removeBtn.addEventListener('click', (function (itm, cartKey) {
      return function () {
        var current = getReservation(cartKey);
        var filtered = current.filter(function (r) {
          return getProductKey(r) !== getProductKey(itm);
        });
        saveReservation(filtered, cartKey);
      };
    })(item, itemCartKey));
    controls.appendChild(removeBtn);

    var lineTotalEl = document.createElement('div');
    lineTotalEl.className = 'cart-sidebar-line-total';
    lineTotalEl.textContent = formatCurrency(lineTotal);
    controls.appendChild(lineTotalEl);

    row.appendChild(controls);

    // Maker's Fee — nested inside the kit row as an indented detail line
    if ((item.item_type || 'kit') === 'kit') {
      var feeRateSb = (_makersFeeItem && parseFloat(_makersFeeItem.rate)) ? parseFloat(_makersFeeItem.rate) : 45;
      var matFeeRateSb = (_materialsFeeItem && parseFloat(_materialsFeeItem.rate)) ? parseFloat(_materialsFeeItem.rate) : 5;
      var totalFeeSb = (feeRateSb + matFeeRateSb) * (parseFloat(item.qty) || 1);
      var feeDetailSb = document.createElement('div');
      feeDetailSb.className = 'cart-sidebar-fee-nested';
      feeDetailSb.textContent = '\u21B3 Includes fees (' + formatCurrency(totalFeeSb) + ')';
      row.appendChild(feeDetailSb);
    }

    container.appendChild(row);
  });

  if (totalEl) totalEl.textContent = formatCurrency(subtotal);
}

// ===== Mobile Cart Drawer =====

function renderCartDrawer() {
  var container = document.getElementById('cart-drawer-items');
  var footer = document.getElementById('cart-drawer-footer');
  var totalEl = document.getElementById('cart-drawer-total');
  var titleEl = document.getElementById('cart-drawer-title');
  var checkoutLink = document.getElementById('cart-drawer-checkout');
  if (!container) return;

  // Unified view — show all items from both carts
  var items = getAllCartItems();
  container.innerHTML = '';

  var allKits = items.length > 0 && items.every(function(i) { return (i.item_type || 'kit') === 'kit'; });
  if (titleEl) titleEl.textContent = allKits ? 'Your Reservation' : 'Your Cart';
  if (checkoutLink) {
    checkoutLink.setAttribute('href', getCheckoutUrl());
    checkoutLink.textContent = 'Checkout';
  }

  if (items.length === 0) {
    var emptyMsg = document.createElement('p');
    emptyMsg.className = 'cart-sidebar-empty';
    emptyMsg.textContent = 'Your cart is empty.';
    container.appendChild(emptyMsg);
    if (footer) footer.classList.add('hidden');
    return;
  }

  if (footer) footer.classList.remove('hidden');

  var subtotal = 0;
  items.forEach(function (item) {
    var price = parseFloat((item.price || '0').replace(/[^0-9.]/g, '')) || 0;
    var disc = parseFloat(item.discount) || 0;
    if (disc > 0) price = price * (1 - disc / 100);
    var lineTotal = price * (item.qty || 1);
    subtotal += lineTotal;

    // Determine the correct cart key for this specific item
    var itemCartKey = getCartKey(item);

    var row = document.createElement('div');
    row.className = 'cart-sidebar-item';

    var info = document.createElement('div');
    info.className = 'cart-sidebar-item-info';

    var nameEl = document.createElement('div');
    nameEl.className = 'cart-sidebar-item-name';
    nameEl.textContent = item.manufacturer
      ? item.manufacturer + ' — ' + item.name
      : item.name;
    info.appendChild(nameEl);

    if (item.brand) {
      var brandEl = document.createElement('div');
      brandEl.className = 'cart-sidebar-item-brand';
      brandEl.textContent = item.brand;
      info.appendChild(brandEl);
    }

    // Show a type badge when both cart types are present so the user can distinguish them
    var itemType = item.item_type || 'kit';
    var drawerHasMixed = items.some(function(ci) { return (ci.item_type || 'kit') !== itemType; });
    if (drawerHasMixed) {
      var typeBadge = document.createElement('div');
      typeBadge.className = 'cart-sidebar-item-type';
      typeBadge.textContent = itemType === 'kit' ? 'Ferment in Store' : 'Ingredient';
      info.appendChild(typeBadge);
    }

    var priceEl = document.createElement('div');
    priceEl.className = 'cart-sidebar-item-price';
    if (disc > 0) {
      priceEl.innerHTML = '<span class="cart-price-original">' + formatCurrency(item.price) + '</span> ' + formatCurrency(price);
    } else if (price > 0 && (parseFloat(item.qty) || 1) > 1) {
      priceEl.textContent = formatCurrency(price);
    }
    info.appendChild(priceEl);
    row.appendChild(info);

    var controls = document.createElement('div');
    controls.className = 'cart-sidebar-item-controls';

    var itemIsWeighted = isLooseWeightUnit(item.unit);
    if (itemIsWeighted) {
      controls.appendChild(buildCartWeightStepper(item, itemCartKey));
    } else {
      var itemMax = getLineQtyLimit(item);
      var qtyControls = document.createElement('div');
      qtyControls.className = 'product-qty-controls';

      var minusBtn = document.createElement('button');
      minusBtn.type = 'button';
      minusBtn.className = 'qty-btn';
      minusBtn.textContent = '\u2212';
      minusBtn.addEventListener('click', (function (itm, cartKey) {
        return function () {
          var current = getReservation(cartKey);
          var removed = false;
          for (var i = 0; i < current.length; i++) {
            if (getProductKey(current[i]) === getProductKey(itm)) {
              current[i].qty = (current[i].qty || 1) - 1;
              if (current[i].qty <= 0) { current.splice(i, 1); removed = true; }
              break;
            }
          }
          saveReservation(current, cartKey);
          updateReservationBar();
          renderCartDrawer();
          refreshAllReserveControls();
        };
      })(item, itemCartKey));

      var qtySpan = document.createElement('span');
      qtySpan.className = 'qty-value';
      qtySpan.textContent = item.qty || 1;

      var plusBtn = document.createElement('button');
      plusBtn.type = 'button';
      plusBtn.textContent = '+';
      if ((item.qty || 1) >= itemMax) {
        plusBtn.className = 'qty-btn qty-btn--disabled';
        plusBtn.disabled = true;
      } else {
        plusBtn.className = 'qty-btn';
        plusBtn.addEventListener('click', (function (itm, max, cartKey) {
          return function () {
            var current = getReservation(cartKey);
            for (var i = 0; i < current.length; i++) {
              if (getProductKey(current[i]) === getProductKey(itm)) {
                var newQty = (current[i].qty || 1) + 1;
                if (newQty > max) newQty = max;
                current[i].qty = newQty;
                break;
              }
            }
            saveReservation(current, cartKey);
            updateReservationBar();
            renderCartDrawer();
            refreshAllReserveControls();
          };
        })(item, itemMax, itemCartKey));
      }

      qtyControls.appendChild(minusBtn);
      qtyControls.appendChild(qtySpan);
      qtyControls.appendChild(plusBtn);
      controls.appendChild(qtyControls);
    }

    var removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'cart-sidebar-remove';
    removeBtn.textContent = '\u00D7';
    removeBtn.title = 'Remove';
    removeBtn.addEventListener('click', (function (itm, cartKey) {
      return function () {
        var current = getReservation(cartKey);
        var filtered = current.filter(function (r) {
          return getProductKey(r) !== getProductKey(itm);
        });
        saveReservation(filtered, cartKey);
        updateReservationBar();
        renderCartDrawer();
        refreshAllReserveControls();
      };
    })(item, itemCartKey));
    controls.appendChild(removeBtn);

    var lineTotalEl = document.createElement('div');
    lineTotalEl.className = 'cart-sidebar-line-total';
    lineTotalEl.textContent = formatCurrency(lineTotal);
    controls.appendChild(lineTotalEl);

    row.appendChild(controls);

    // Maker's Fee — nested inside the kit row as an indented detail line
    if ((item.item_type || 'kit') === 'kit') {
      var feeRateDr = (_makersFeeItem && parseFloat(_makersFeeItem.rate)) ? parseFloat(_makersFeeItem.rate) : 45;
      var matFeeRateDr = (_materialsFeeItem && parseFloat(_materialsFeeItem.rate)) ? parseFloat(_materialsFeeItem.rate) : 5;
      var totalFeeDr = (feeRateDr + matFeeRateDr) * (parseFloat(item.qty) || 1);
      var feeDetailDr = document.createElement('div');
      feeDetailDr.className = 'cart-sidebar-fee-nested';
      feeDetailDr.textContent = '\u21B3 Includes fees (' + formatCurrency(totalFeeDr) + ')';
      row.appendChild(feeDetailDr);
    }

    container.appendChild(row);
  });

  if (totalEl) totalEl.textContent = formatCurrency(subtotal);
}

var _cartDrawerScrollY = 0;

function openCartDrawer() {
  var drawer = document.getElementById('cart-drawer');
  var backdrop = document.getElementById('cart-drawer-backdrop');
  if (!drawer) return;
  // Close mobile nav if open to prevent ghost nav state (M15)
  if (document.body.classList.contains('nav-open')) {
    document.body.classList.remove('nav-open');
    var _nl = document.querySelector('.nav-list');
    var _nb = document.querySelector('.nav-backdrop');
    var _nt = document.querySelector('.nav-toggle');
    if (_nl) _nl.classList.remove('open');
    if (_nb) _nb.classList.remove('open');
    if (_nt) { _nt.setAttribute('aria-expanded', 'false'); _nt.innerHTML = '&#9776;'; }
  }
  renderCartDrawer();
  drawer.classList.add('open');
  if (backdrop) backdrop.classList.add('open');
  // iOS Safari fix: body position:fixed stops the page scrolling behind the
  // drawer, but causes a jump to top — offset with body.style.top to compensate.
  _cartDrawerScrollY = window.scrollY || window.pageYOffset || 0;
  document.body.classList.add('cart-drawer-open');
  document.body.style.top = '-' + _cartDrawerScrollY + 'px';
}

function closeCartDrawer() {
  var drawer = document.getElementById('cart-drawer');
  var backdrop = document.getElementById('cart-drawer-backdrop');
  if (!drawer) return;
  drawer.classList.remove('open');
  if (backdrop) backdrop.classList.remove('open');
  document.body.classList.remove('cart-drawer-open');
  document.body.style.top = '';
  window.scrollTo(0, _cartDrawerScrollY);
}

function initCartDrawer() {
  var backdrop = document.getElementById('cart-drawer-backdrop');
  var closeBtn = document.getElementById('cart-drawer-close');
  var clearBtn = document.getElementById('cart-drawer-clear');
  var checkoutLink = document.getElementById('cart-drawer-checkout');

  if (backdrop) backdrop.addEventListener('click', closeCartDrawer);
  if (closeBtn) closeBtn.addEventListener('click', closeCartDrawer);
  if (checkoutLink) checkoutLink.addEventListener('click', closeCartDrawer);
  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      if (!window.confirm('Clear your cart?')) return;
      saveReservation([], FERMENT_CART_KEY);
      saveReservation([], INGREDIENT_CART_KEY);
      _milledItemKeys = {};
      updateReservationBar();
      renderCartSidebar();
      renderCartDrawer();
      refreshAllReserveControls();
    });
  }

  var sidebarClearBtn = document.getElementById('cart-sidebar-clear');
  if (sidebarClearBtn) {
    sidebarClearBtn.addEventListener('click', function () {
      if (!window.confirm('Clear your cart?')) return;
      saveReservation([], FERMENT_CART_KEY);
      saveReservation([], INGREDIENT_CART_KEY);
      _milledItemKeys = {};
      updateReservationBar();
      renderCartSidebar();
      renderCartDrawer();
      refreshAllReserveControls();
    });
  }

  // Tap on reservation bar (not its buttons) to open drawer
  document.querySelectorAll('.reservation-bar').forEach(function (bar) {
    bar.addEventListener('click', function (e) {
      // Don't open if clicking the checkout link, clear button, or inline bar
      if (e.target.closest('.reservation-bar-link') || e.target.closest('.reservation-bar-clear')) return;
      if (bar.classList.contains('reservation-bar-inline')) return;
      
      // If sidebar is visible on desktop, clicking the bar shouldn't do much,
      // but if sidebar is hidden or we are on mobile, open the drawer.
      var sidebar = document.getElementById('cart-sidebar');
      var sidebarVisible = sidebar && sidebar.classList.contains('cart-sidebar--active') && getComputedStyle(sidebar).display !== 'none';
      
      if (sidebarVisible && window.innerWidth >= 1024) return;
      
      openCartDrawer();
    });
  });
}

// ===== Min-qty checkout guard =====

function hasMinQtyIngredients() {
  var items = getReservation(INGREDIENT_CART_KEY);
  for (var i = 0; i < items.length; i++) {
    if (parseFloat(items[i].qty) === 0.01) return true;
  }
  return false;
}

function showMinQtyConfirm(dest) {
  var overlay = document.createElement('div');
  overlay.className = 'min-qty-overlay';
  overlay.innerHTML =
    '<div class="min-qty-dialog">' +
    '<p class="min-qty-msg">One or more items in your cart is set to the minimum quantity (0.01\u00a0kg). Did you mean to adjust the amount before checking out?</p>' +
    '<div class="min-qty-actions">' +
    '<button type="button" class="btn btn-secondary min-qty-back">\u2190 Back</button>' +
    '<a href="' + dest + '" class="btn min-qty-continue">Continue with my order</a>' +
    '</div>' +
    '</div>';
  overlay.querySelector('.min-qty-back').addEventListener('click', function () {
    document.body.removeChild(overlay);
  });
  document.body.appendChild(overlay);
}

// ===== Reservation Page =====

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    getCartKey: getCartKey, getCartKeyForTab: getCartKeyForTab, getEffectiveMax: getEffectiveMax,
    migrateReservationData: migrateReservationData, getReservation: getReservation,
    saveReservation: saveReservation, getReservedQty: getReservedQty, isReserved: isReserved,
    setReservationQty: setReservationQty, isWeightUnit: isWeightUnit, hasMinQtyIngredients: hasMinQtyIngredients,
    renderReserveControl: renderReserveControl, renderWeightControl: renderWeightControl,
    getAllCartItems: getAllCartItems, getProductKey: getProductKey,
    hasWeightConfig: hasWeightConfig, isLooseWeightUnit: isLooseWeightUnit,
    getLineQtyLimit: getLineQtyLimit, updateReservationBar: updateReservationBar
  };
}
