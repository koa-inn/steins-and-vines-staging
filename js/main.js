// ===== Steins & Vines — Shared Constants =====
// Canonical identifiers used across frontend modules.
// Load this script before any page-specific JS (and before utils.js).
//
// For concatenated builds (main.min.js): listed first in the concat:js pipeline.
// For standalone pages (admin, kiosk, brewpad, batch): loaded via <script> tag.

// ---------------------------------------------------------------------------
// Cart storage keys
// ---------------------------------------------------------------------------
var CART_KEYS = {
  FERMENT:             'sv-cart-ferment',
  INGREDIENTS:         'sv-cart-ingredients',
  LEGACY_RESERVATION:  'sv-reservation'  // migration only — do not write new data here
};

// ---------------------------------------------------------------------------
// Product item type values (_item_type / item_type field)
// ---------------------------------------------------------------------------
var ITEM_TYPES = {
  KIT:          'kit',
  INGREDIENT:   'ingredient',
  SERVICE:      'service',
  KIT_PURCHASE: 'kit-purchase',  // kit added directly to ingredient cart for purchase
  RECIPE:       'recipe'
};

// ---------------------------------------------------------------------------
// Product tab identifiers (data-product-tab attribute values)
// ---------------------------------------------------------------------------
var PRODUCT_TABS = {
  KITS:        'kits',
  INGREDIENTS: 'ingredients',
  SERVICES:    'services'
};

// ---------------------------------------------------------------------------
// Kit category filter values (Zoho category_name substrings)
// Used to distinguish kit products from ingredients/services.
// ---------------------------------------------------------------------------
var KIT_CATEGORIES = ['wine', 'beer', 'cider', 'seltzer'];

// ---------------------------------------------------------------------------
// Category display name map (promoted from js/modules/17-search-overlay.js)
// Maps raw cf_subcategory / cf_type values to friendly grouped display labels.
// Consumed by search-overlay (groupResultsByCategory) and recipe-grouping helper.
// ---------------------------------------------------------------------------
var CATEGORY_DISPLAY_NAMES = {
  'Hops':      'Hops',
  'Grain':     'Grains',
  'Grains':    'Grains',
  'Yeast':     'Yeast',
  'Additive':  'Additives',
  'Additives': 'Additives',
  'Bottle':    'Packaging',
  'Bag':       'Packaging',
  'Packaging': 'Packaging',
  'Fermenter': 'Equipment',
  'Equipment': 'Equipment',
  'Hose':      'Equipment',
  'Tubing':    'Equipment',
  'Hose/Tubing': 'Equipment',
  'Wine':      'Wine Kits',
  'Beer':      'Beer Kits',
  'Cider':     'Cider Kits',
  'Seltzer':   'Seltzer Kits',
  'Ingredient': 'Ingredient',
  'Cleaning/Sanitization': 'Cleaning/Sanitization'
};

// ---------------------------------------------------------------------------
// Beer recipe categories (Phase 89, D-02)
// ---------------------------------------------------------------------------
// Keys are the CSS `.tint-*` beer keys; they must match
// zoho-middleware/lib/recipe-rules.js BEER_CATEGORY_KEYS and
// apps-script/adminApi.gs (drift test in Plan 89-03). The blank option
// "-- None (gold) --" is markup in the editors, not an entry here.
var BEER_CATEGORIES = [
  { key: 'pilsner', label: 'Pilsner' },
  { key: 'lager',   label: 'Lager' },
  { key: 'pale',    label: 'Pale ale' },
  { key: 'ipa',     label: 'IPA' },
  { key: 'session', label: 'Session' },
  { key: 'wheat',   label: 'Wheat' },
  { key: 'saison',  label: 'Saison' },
  { key: 'amber',   label: 'Amber' },
  { key: 'redale',  label: 'Red ale' },
  { key: 'brown',   label: 'Brown' },
  { key: 'porter',  label: 'Porter' },
  { key: 'stout',   label: 'Stout' }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    CART_KEYS:     CART_KEYS,
    ITEM_TYPES:    ITEM_TYPES,
    PRODUCT_TABS:  PRODUCT_TABS,
    KIT_CATEGORIES: KIT_CATEGORIES,
    CATEGORY_DISPLAY_NAMES: CATEGORY_DISPLAY_NAMES,
    BEER_CATEGORIES: BEER_CATEGORIES
  };
}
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
// ===== Steins & Vines — Shared Utility Functions =====
// Canonical implementations. Load this script before any page-specific JS.
// Note: showToast is NOT here — each page has a custom implementation
// (different container IDs, undo support, and CSS classes).

function escapeHTML(str) {
  if (!str) return '';
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function formatCurrency(val) {
  var num = typeof val === 'number' ? val : parseFloat(String(val).replace(/[^0-9.\-]/g, ''));
  if (isNaN(num)) return '';
  return '$' + num.toFixed(2);
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { escapeHTML: escapeHTML, formatCurrency: formatCurrency };
}
// ===== reCAPTCHA site key =====
window.RECAPTCHA_SITE_KEY = (typeof SHEETS_CONFIG !== 'undefined' && SHEETS_CONFIG.RECAPTCHA_SITE_KEY) ? SHEETS_CONFIG.RECAPTCHA_SITE_KEY : '';

// ===== Payment flag =====
var PAYMENT_DISABLED = false;
// ===== Deep-link (?item=SKU) =====
// Note: escapeHTML is defined in js/lib/utils.js (loaded first in the concat pipeline).
// In Node test environments, fall back to requiring the canonical implementation.
if (typeof escapeHTML === 'undefined' && typeof require !== 'undefined') {
  var escapeHTML = require('../lib/utils').escapeHTML;
}

var _deepLinkHandled = false;

function handleDeepLinkedItem() {
  if (_deepLinkHandled) return;
  var sku = (new URLSearchParams(window.location.search)).get('item');
  if (!sku) return;
  var el = document.querySelector('[data-sku="' + sku + '"]');
  if (!el) return;

  _deepLinkHandled = true;

  // Open notes / description toggle
  var notesWrap = el.querySelector('.notes-wrap') || el.querySelector('.product-notes');
  if (notesWrap && !notesWrap.classList.contains('open')) {
    notesWrap.classList.add('open');
    var toggleBtn = notesWrap.querySelector('button');
    if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'true');
  }

  // Table-view: open the sibling detail row directly (no click needed)
  if (el.tagName === 'TR') {
    var detailRow = el.nextElementSibling;
    if (detailRow && detailRow.classList.contains('table-detail-row')) {
      detailRow.classList.add('open');
      var chev = el.querySelector('.table-expand-chevron');
      if (chev) chev.classList.add('open');
      el.classList.add('expanded');
    }
  }

  // Subpage card view: click the card to open its detail panel
  if (el.classList.contains('subpage-card')) {
    el.click();
  }

  // Highlight ring then scroll into view
  el.classList.add('deep-link-highlight');
  setTimeout(function () {
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, 150);
}

function buildProductLinkBtn(sku) {
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'product-link-btn';
  btn.title = 'Copy link to this product';
  btn.setAttribute('aria-label', 'Copy link to this product');
  btn.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    var url = location.origin + location.pathname + '?item=' + encodeURIComponent(sku);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(function () {
        btn.classList.add('product-link-btn--copied');
        setTimeout(function () { btn.classList.remove('product-link-btn--copied'); }, 2000);
      });
    } else {
      var ta = document.createElement('textarea');
      ta.value = url;
      ta.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      btn.classList.add('product-link-btn--copied');
      setTimeout(function () { btn.classList.remove('product-link-btn--copied'); }, 2000);
    }
  });
  return btn;
}

// ===== Toast Notifications =====
function showToast(message, type) {
  var container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  var toast = document.createElement('div');
  toast.className = 'toast' + (type ? ' toast--' + type : '');
  toast.textContent = message;
  container.appendChild(toast);
  // Trigger reflow then animate in
  toast.offsetHeight;
  toast.classList.add('show');
  setTimeout(function () {
    toast.classList.remove('show');
    setTimeout(function () { toast.remove(); }, 300);
  }, 3500);
}

// ===== Responsive Product Image Helper =====

function setResponsiveImg(img, sku) {
  img.src = '/images/products/' + sku + '.png';
  img.width = 400;
  img.height = 400;
  img.srcset = '/images/products/' + sku + '-400w.webp 400w, /images/products/' + sku + '-800w.webp 800w';
  img.sizes = '(max-width: 768px) 45vw, 200px';
}

// Shared CSV fetch helper — used by all tab loaders
function fetchCSV(url) {
  return fetch(url).then(function (res) {
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.text();
  });
}

// Skeleton loading helper — creates placeholder cards that mimic real layout
function createSkeletonCard() {
  var card = document.createElement('div');
  card.className = 'skeleton-card';
  card.innerHTML =
    '<div class="skeleton-element skeleton-brand"></div>' +
    '<div class="skeleton-element skeleton-ornament"></div>' +
    '<div class="skeleton-element skeleton-title"></div>' +
    '<div class="skeleton-element skeleton-vintage"></div>' +
    '<div class="skeleton-element skeleton-detail"></div>' +
    '<div class="skeleton-badges">' +
      '<div class="skeleton-element skeleton-badge"></div>' +
      '<div class="skeleton-element skeleton-badge"></div>' +
      '<div class="skeleton-element skeleton-badge"></div>' +
    '</div>' +
    '<div class="skeleton-element skeleton-notes"></div>' +
    '<div class="skeleton-prices">' +
      '<div class="skeleton-element skeleton-price-box"></div>' +
      '<div class="skeleton-element skeleton-price-box"></div>' +
    '</div>' +
    '<div class="skeleton-element skeleton-btn"></div>';
  return card;
}

function showCatalogSkeletons(container, count) {
  if (!container) return;
  var grid = document.createElement('div');
  grid.className = 'catalog-skeleton-grid';
  for (var i = 0; i < count; i++) {
    grid.appendChild(createSkeletonCard());
  }
  container.appendChild(grid);
}

function parseCSVLine(line) {
  var result = [];
  var current = '';
  var inQuotes = false;
  for (var i = 0; i < line.length; i++) {
    var ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        result.push(current);
        current = '';
      } else {
        current += ch;
      }
    }
  }
  result.push(current);
  return result;
}

// ===== JSON-LD Product Schema =====

// Injects a Schema.org Product JSON-LD <script> tag into document.head.
// Uses data-schema-sku to avoid duplicate injection for the same SKU.
// productType: 'kit' | 'ingredient' | 'service'
function injectProductSchema(product, productType) {
  // Decorative JSON-LD for SEO only — must NEVER throw into the catalog render
  // path. A malformed value (e.g. a product name that breaks a selector) once
  // crashed the entire product grid; this helper is best-effort by contract.
  try {
    injectProductSchemaImpl(product, productType);
  } catch (e) { /* SEO markup is non-critical; never break render */ }
}

function injectProductSchemaImpl(product, productType) {
  if (!product || !product.name) return;

  // Clean and parse price
  var rawPrice;
  if (productType === 'kit') {
    rawPrice = product.retail_instore || product.retail_kit || product.price || '';
  } else {
    rawPrice = product.price_per_unit || product.price || '';
  }
  var cleanedPrice = parseFloat(String(rawPrice).replace(/[^0-9.]/g, '')) || 0;
  if (cleanedPrice <= 0) return; // skip zero-price items

  // Avoid duplicate injection. skuAttr can contain characters that are special
  // inside a CSS attribute selector (e.g. a product name with inch marks:
  // Muslin Strainer Bags (5" x 15")). Escape it before building the selector so
  // querySelector never throws a SyntaxError into the catalog render path.
  var skuAttr = product.sku || (product.name + '-nsku');
  var escapedAttr = (typeof CSS !== 'undefined' && CSS.escape)
    ? CSS.escape(skuAttr)
    : skuAttr.replace(/["\\]/g, '\\$&');
  var existing = document.querySelector('script[data-schema-sku="' + escapedAttr + '"]');
  if (existing) return;

  // Determine availability
  var available;
  if (productType === 'kit') {
    var kitStock = parseInt(product.stock, 10) || 0;
    var kitAvail = parseInt(product.available, 10) || 0;
    available = (kitStock > 0 || kitAvail > 0);
  } else {
    available = (parseInt(product.stock, 10) || 0) > 0;
  }

  // Build schema object
  var schema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    'name': product.name
  };

  if (product.brand) {
    schema['brand'] = { '@type': 'Brand', 'name': product.brand };
  }

  var descVal = (product.description || product.tasting_notes || product.subcategory || '').trim();
  if (descVal) {
    schema['description'] = descVal;
  }

  if (product.sku) {
    schema['image'] = 'https://steinsandvines.ca/images/products/' + product.sku + '.png';
    schema['sku'] = product.sku;
  }

  schema['offers'] = {
    '@type': 'Offer',
    'priceCurrency': 'CAD',
    'price': cleanedPrice,
    'availability': available
      ? 'https://schema.org/InStock'
      : 'https://schema.org/OutOfStock',
    'url': product.sku
      ? 'https://steinsandvines.ca/products.html?item=' + product.sku
      : 'https://steinsandvines.ca/products.html',
    'seller': { '@type': 'LocalBusiness', 'name': 'Steins & Vines' }
  };

  var scriptEl = document.createElement('script');
  scriptEl.type = 'application/ld+json';
  scriptEl.setAttribute('data-schema-sku', skuAttr);
  scriptEl.text = JSON.stringify(schema);
  document.head.appendChild(scriptEl);
}

// Injects (or replaces) an ItemList JSON-LD schema for the kits catalog.
// Call after the full kit list renders. Pass the array of rendered products.
function injectKitListSchema(products) {
  // Remove any existing ItemList schema
  var existing = document.querySelector('script[data-schema-type="ItemList"]');
  if (existing) existing.parentNode.removeChild(existing);

  if (!products || products.length === 0) return;

  var listItems = [];
  var pos = 1;
  for (var i = 0; i < products.length; i++) {
    var p = products[i];
    if (!p.name) continue;
    var entry = {
      '@type': 'ListItem',
      'position': pos,
      'name': p.name
    };
    if (p.sku) {
      entry['url'] = 'https://steinsandvines.ca/products.html?item=' + p.sku;
    }
    listItems.push(entry);
    pos++;
  }

  var schema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    'name': 'Ferment-in-Store Wine & Beer Kits',
    'url': 'https://steinsandvines.ca/products.html',
    'numberOfItems': listItems.length,
    'itemListElement': listItems
  };

  var scriptEl = document.createElement('script');
  scriptEl.type = 'application/ld+json';
  scriptEl.setAttribute('data-schema-type', 'ItemList');
  scriptEl.text = JSON.stringify(schema);
  document.head.appendChild(scriptEl);
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { escapeHTML: escapeHTML, parseCSVLine: parseCSVLine, injectProductSchema: injectProductSchema, injectKitListSchema: injectKitListSchema };
}
// ===== Anonymous Event Tracking =====

var _eventQueue = [];
var _EVENT_FLUSH_THRESHOLD = 5;

function trackEvent(type, sku, name) {
  var url = (typeof SHEETS_CONFIG !== 'undefined' && SHEETS_CONFIG.TRACK_EVENTS_URL)
    ? SHEETS_CONFIG.TRACK_EVENTS_URL
    : '';
  if (!url) return;
  _eventQueue.push({ type: type, sku: sku, name: name });
  if (_eventQueue.length >= _EVENT_FLUSH_THRESHOLD) {
    flushEvents();
  }
}

function flushEvents() {
  if (_eventQueue.length === 0) return;
  var url = (typeof SHEETS_CONFIG !== 'undefined' && SHEETS_CONFIG.TRACK_EVENTS_URL)
    ? SHEETS_CONFIG.TRACK_EVENTS_URL
    : '';
  if (!url) return;
  var payload = JSON.stringify({ events: _eventQueue });
  _eventQueue = [];
  if (navigator.sendBeacon) {
    navigator.sendBeacon(url, new Blob([payload], { type: 'application/json' }));
  }
}

document.addEventListener('visibilitychange', function () {
  if (document.visibilityState === 'hidden') {
    flushEvents();
  }
});

// ===== GA4 Ecommerce (Google Tag Manager dataLayer) =====
// Mirrors cart/checkout actions into the GTM dataLayer so GA4 can report
// revenue and the shopping funnel. GTM (GTM-NHRCGLC5) reads these events and
// forwards them to GA4 (G-WDYSXCM703). These helpers are defensive by design:
// analytics must NEVER throw into the cart or checkout flow.

function _ga4ParsePrice(v) {
  return parseFloat(String(v === null || v === undefined ? '0' : v).replace(/[^0-9.]/g, '')) || 0;
}

function _ga4Round(n) {
  return Math.round((parseFloat(n) || 0) * 100) / 100;
}

// Push a GA4 ecommerce event into the GTM dataLayer. Clears the previous
// ecommerce object first (per Google's recommendation) so item data never bleeds
// between events. Safe no-op if the page has no dataLayer.
function pushEcommerce(eventName, ecommerce) {
  try {
    if (typeof window === 'undefined') return;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ ecommerce: null });
    window.dataLayer.push({ event: eventName, ecommerce: ecommerce });
  } catch (e) { /* analytics must never break the page */ }
}

// Map internal cart/product items to GA4 ecommerce item objects.
function toGa4Items(items, category) {
  var out = [];
  if (!items || !items.length) return out;
  for (var i = 0; i < items.length; i++) {
    var it = items[i] || {};
    out.push({
      item_id: String(it.sku || it.zoho_item_id || it.item_id || it.name || ''),
      item_name: String(it.name || 'Item'),
      item_category: category || it.item_type || it._item_type || 'kit',
      price: _ga4ParsePrice(it.price || it.retail_instore || it.retail_kit || it.price_per_unit),
      quantity: parseFloat(it.qty) || 1
    });
  }
  return out;
}

// add_to_cart — called alongside the existing trackEvent('add_to_cart', ...) sites.
function ga4AddToCart(product, qty) {
  try {
    if (!product) return;
    var q = parseFloat(qty) || 1;
    // A Buy Kit clone keeps retail_instore but sells at its kit-only price
    // (same rule as getCartLinePrice in 11-cart.js).
    var rawPrice = (product._item_type || product.item_type) === 'kit-purchase'
      ? (product.retail_kit || product.price || product.retail_instore)
      : (product.retail_instore || product.retail_kit || product.price_per_unit || product.price);
    var price = _ga4ParsePrice(rawPrice);
    pushEcommerce('add_to_cart', {
      currency: 'CAD',
      value: _ga4Round(price * q),
      items: [{
        item_id: String(product.sku || product.zoho_item_id || product.item_id || product.name || ''),
        item_name: String(product.name || 'Item'),
        item_category: product._item_type || product.item_type || 'kit',
        price: price,
        quantity: q
      }]
    });
  } catch (e) { /* no-op */ }
}

// begin_checkout — fired once when a checkout is initiated.
function ga4BeginCheckout(items, value) {
  pushEcommerce('begin_checkout', {
    currency: 'CAD',
    value: _ga4Round(value),
    items: toGa4Items(items)
  });
}

// purchase — fired at most ONCE per transaction id (guards against double-firing
// if a success handler runs twice). transactionId must be unique per order.
var _ga4PurchasesSent = {};
function ga4Purchase(transactionId, value, tax, items) {
  try {
    var txn = String(transactionId || '');
    if (!txn) return;
    if (_ga4PurchasesSent[txn]) return;
    _ga4PurchasesSent[txn] = true;
    var ecom = {
      transaction_id: txn,
      value: _ga4Round(value),
      currency: 'CAD',
      items: items || []
    };
    if (tax !== null && tax !== undefined) ecom.tax = _ga4Round(tax);
    pushEcommerce('purchase', ecom);
  } catch (e) { /* no-op */ }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    trackEvent: trackEvent,
    flushEvents: flushEvents,
    pushEcommerce: pushEcommerce,
    toGa4Items: toGa4Items,
    ga4AddToCart: ga4AddToCart,
    ga4BeginCheckout: ga4BeginCheckout,
    ga4Purchase: ga4Purchase
  };
}
// ===== Label Card Shared Helpers =====

function getTintClass(product) {
  if (product.tint) return 'tint-' + product.tint.toLowerCase().replace(/\s+/g, '');
  if (!product.subcategory) return '';
  var sub = product.subcategory.toLowerCase().replace(/[^a-z]/g, '');
  var map = { red:'tint-red', white:'tint-white', rose:'tint-rose', ros:'tint-rose',
    fruit:'tint-fruit', specialty:'tint-specialty', pilsner:'tint-pilsner',
    amber:'tint-amber', wheat:'tint-wheat', ipa:'tint-ipa', pale:'tint-pale',
    session:'tint-session', saison:'tint-saison', lager:'tint-lager',
    stout:'tint-stout', porter:'tint-porter', redale:'tint-redale', brown:'tint-brown' };
  return map[sub] || '';
}

function buildLabelNotesToggle(product) {
  var wrap = document.createElement('div');
  wrap.className = 'notes-wrap';

  var toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'notes-toggle';
  toggle.setAttribute('aria-expanded', 'false');
  toggle.innerHTML = 'Tasting Notes <span class="chevron">&#9660;</span>';

  var body = document.createElement('div');
  body.className = 'notes-body';

  if (product.sku) {
    var imageCol = document.createElement('div');
    imageCol.className = 'notes-image';
    var img = document.createElement('img');
    setResponsiveImg(img, product.sku);
    img.alt = product.name || 'Product image';
    img.loading = 'lazy';
    img.onerror = function() { this.parentElement.remove(); };
    imageCol.appendChild(img);
    body.appendChild(imageCol);
  }

  if (product.tasting_notes) {
    var textCol = document.createElement('div');
    textCol.className = 'notes-text';
    var p = document.createElement('p');
    p.textContent = product.tasting_notes;
    textCol.appendChild(p);
    body.appendChild(textCol);
  }

  var traitBody = (product.body || '').trim();
  var traitOak = (product.oak || '').trim();
  var traitSweet = (product.sweetness || '').trim();
  if (traitBody || traitOak || traitSweet) {
    var traits = document.createElement('div');
    traits.className = 'wine-traits';
    var traitItems = [
      { label: 'Body', value: traitBody },
      { label: 'Oak', value: traitOak },
      { label: 'Sweetness', value: traitSweet }
    ];
    for (var ti = 0; ti < traitItems.length; ti++) {
      if (traitItems[ti].value) {
        var col = document.createElement('div');
        col.className = 'trait-col';
        var lbl = document.createElement('span');
        lbl.className = 'trait-label';
        lbl.textContent = traitItems[ti].label;
        var val = document.createElement('span');
        val.className = 'trait-value';
        val.textContent = traitItems[ti].value;
        col.appendChild(lbl);
        col.appendChild(val);
        traits.appendChild(col);
      }
    }
    body.appendChild(traits);
  }

  toggle.addEventListener('click', function (w, t, prod) {
    return function () {
      var isOpen = w.classList.toggle('open');
      t.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      if (isOpen) {
        trackEvent('detail', prod.sku || '', prod.name || '');
      }
    };
  }(wrap, toggle, product));

  wrap.appendChild(toggle);
  wrap.appendChild(body);
  return wrap;
}

function formatCurrency(val) {
  var num = typeof val === 'number' ? val : parseFloat(String(val).replace(/[^0-9.\-]/g, ''));
  if (isNaN(num)) return '';
  return '$' + num.toFixed(2);
}

// DISPLAY ESTIMATE ONLY — server recomputes authoritative totals at checkout
// opts.kitOnly suppresses the "Ferment in store" column. Beer is sold as a
// take-home kit only — the ferment-in-store experience is booked through the
// recipe waitlist instead, so showing an in-store price on a beer kit card
// would advertise a purchase path that does not exist.
function buildLabelPriceFooter(product, opts) {
  var options = opts || {};
  var discount = parseFloat(product.discount) || 0;
  var pricingFrom = (product.pricing_from || '').trim().toUpperCase() === 'TRUE';
  var plusSign = pricingFrom ? '+' : '';
  var instore = options.kitOnly ? '' : (product.retail_instore || '').trim();
  var kit = (product.retail_kit || '').trim();

  var footer = document.createElement('div');
  footer.className = 'price-footer';

  if (instore) {
    var col1 = document.createElement('div');
    col1.className = 'price-col';
    var lbl1 = document.createElement('div');
    lbl1.className = 'price-label';
    lbl1.textContent = 'Ferment in store';
    col1.appendChild(lbl1);
    var val1 = document.createElement('div');
    val1.className = 'price-value';
    if (discount > 0) {
      var num1 = parseFloat(instore.replace(/[^0-9.]/g, ''));
      var sale1 = formatCurrency(num1 * (1 - discount / 100));
      val1.innerHTML = '<s class="price-strike">' + formatCurrency(instore) + '</s> ' + sale1 + plusSign;
    } else {
      val1.textContent = formatCurrency(instore) + plusSign;
    }
    col1.appendChild(val1);
    footer.appendChild(col1);
  }

  if (kit) {
    var col2 = document.createElement('div');
    col2.className = 'price-col';
    var lbl2 = document.createElement('div');
    lbl2.className = 'price-label';
    lbl2.textContent = 'Kit only';
    col2.appendChild(lbl2);
    var val2 = document.createElement('div');
    val2.className = 'price-value';
    if (discount > 0) {
      var num2 = parseFloat(kit.replace(/[^0-9.]/g, ''));
      var sale2 = formatCurrency(num2 * (1 - discount / 100));
      val2.innerHTML = '<s class="price-strike">' + formatCurrency(kit) + '</s> ' + sale2 + plusSign;
    } else {
      val2.textContent = formatCurrency(kit) + plusSign;
    }
    col2.appendChild(val2);
    footer.appendChild(col2);
  }

  return footer;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { getTintClass: getTintClass, formatCurrency: formatCurrency };
}
// Reference to kits applyFilters so tab switcher can re-render
var applyKitsFilters = null;

// ===== Catalog View Toggle =====
var catalogViewDefaults = { kits: 'cards', ingredients: 'table', services: 'cards' };
var catalogViewMode = 'cards'; // active tab's current mode

function getCatalogViewMode(tab) {
  var stored = localStorage.getItem('catalogViewMode-' + tab);
  return stored || catalogViewDefaults[tab] || 'cards';
}

function syncToggleButtons(view) {
  var allToggleBtns = document.querySelectorAll('.view-toggle-btn');
  allToggleBtns.forEach(function (b) {
    b.classList.toggle('active', b.getAttribute('data-view') === view);
  });
}

function initCatalogViewToggle() {
  var allToggleBtns = document.querySelectorAll('.view-toggle-btn');
  // Set initial mode from the active tab (defaults to kits)
  var activeTab = document.querySelector('.product-tab-btn.active');
  var tab = activeTab ? activeTab.getAttribute('data-product-tab') : 'kits';
  catalogViewMode = getCatalogViewMode(tab);
  syncToggleButtons(catalogViewMode);

  allToggleBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var view = btn.getAttribute('data-view');
      if (view === catalogViewMode) return;
      catalogViewMode = view;
      // Save per-tab preference
      var curTab = document.querySelector('.product-tab-btn.active');
      var tabKey = curTab ? curTab.getAttribute('data-product-tab') : 'kits';
      localStorage.setItem('catalogViewMode-' + tabKey, view);
      syncToggleButtons(view);
      // Re-render the active tab
      if (tabKey === 'kits') {
        if (applyKitsFilters) applyKitsFilters();
      } else if (tabKey === 'ingredients') {
        renderIngredients();
      } else if (tabKey === 'services') {
        renderServices();
      }
    });
  });
}

function equalizeCardHeights() {
  var grids = document.querySelectorAll('.product-grid');
  if (window.innerWidth < 600) {
    grids.forEach(function (grid) {
      var cards = Array.prototype.slice.call(grid.children);
      cards.forEach(function (c) { c.style.minHeight = ''; });
    });
    return;
  }
  grids.forEach(function (grid) {
    var cards = Array.prototype.slice.call(grid.children);
    // Reset min-heights (write) so we measure natural size
    cards.forEach(function (c) { c.style.minHeight = ''; });
    // Batch reads then writes via rAF to avoid layout thrashing
    requestAnimationFrame(function () {
      var rows = {};
      // Read phase: measure all cards
      cards.forEach(function (card) {
        var top = card.offsetTop;
        if (!rows[top]) rows[top] = [];
        rows[top].push({ el: card, h: card.offsetHeight });
      });
      // Write phase: set min-heights per row
      Object.keys(rows).forEach(function (top) {
        var row = rows[top];
        if (row.length < 2) return;
        var max = row.reduce(function (m, c) { return Math.max(m, c.h); }, 0);
        row.forEach(function (c) { c.el.style.minHeight = max + 'px'; });
      });
    });
  });
}

var _eqResizeTimer;
if (typeof window !== 'undefined') {
  window.addEventListener('resize', function () {
    clearTimeout(_eqResizeTimer);
    _eqResizeTimer = setTimeout(equalizeCardHeights, 150);
  });
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { getCatalogViewMode: getCatalogViewMode };
}
// SV logo inline SVG for beer label cards (fill: currentColor for tinting)
var SV_LOGO_SVG = '<svg xmlns="http://www.w3.org/2000/svg" data-name="Layer 2" viewBox="0 0 797.15 942.65"><g data-name="Layer 1"><path d="M67.88 876.85c71.18 35.21 208.97 46.04 324.73 44.8-5.81-11.76-6.6-24.49-2.6-36.02-10.83-1.36-19.04-9.7-23.55-14.29l-.24-.26c-13.72-14.95-15.42-38.83-4.01-55.68.16-.28.36-.55.55-.84-3.89 4.75-8.86 9.15-14.76 13.01-2.12 1.41-4.61 2.12-7.1 2.12-.29 0-.58 0-.88-.02-4.25 3.63-8.63 6.24-12.13 8.16l-.28.15c-5.16 2.79-11.22 5.64-16.96 5.64-4.57 0-8.68-1.77-11.55-4.96-1.51-1.69-2.6-3.67-3.21-5.84-2.32.5-4.74.75-7.23.75-6.36 0-12.11-1.57-17.69-3.08-4.8-1.31-9.36-2.55-13.66-2.55-.52 0-1.05.02-1.57.05-.32.03-.65.05-.96.05-4.27 0-8.27-2.09-10.7-5.63-2.61-3.81-3-8.71-1.04-12.89 1.61-3.39 2.42-7.93 3.28-12.72 1.49-8.24 3.28-18.13 9.99-26.52-.32-.28-.63-.57-.94-.89l-.13-.13c-4.14-4.44-5.14-10.82-2.61-16.62 3.6-8.3 16.57-16.93 27.77-21.52.96-2.29 2.71-4.8 5.87-6.91 7.54-5 16.32-7.61 25.41-7.61 7.04 0 13.82 1.62 19.71 4.61-.52-1.64-1.04-3.24-1.52-4.75-30.02-32.79-53.73-70.34-76.66-106.68-40.01-63.37-74.95-118.7-132.47-135.18-.44 3.54-.79 6.68-.84 8.21-.37 11.6-.16 20.66.67 27.77.11.73.81 3.55 1.22 5.24 1.18 4.88 1.9 7.8 1.48 10.7 14.31-7.74 32.63-8.17 47.03-.57 14.24 7.51 22.12 21.54 21.99 38.84 8.06-.16 15.62 1.48 22.24 4.96 18.52 9.78 31.85 37.24 21.07 64.57-3.58 9.07-10.22 17.66-20.05 22.82 1.77 3.36 2.48 7.01 3.02 9.67.15.7.26 1.36.41 1.95l.1.39.08.41c2.24 13.4-1.22 27.04-9.21 36.49l-.21.28c-4.12 4.88-9.11 8.71-14.58 11.48.36.42.7.88 1.02 1.35l.28.42.24.44c8.3 15.52 6.28 36.75-4.72 49.39l-.19.23c-9.72 11.42-25.35 17.58-40.85 16.2-5.63-.31-11.06-1.82-16.15-4.51-15.78-8.32-24.73-25.48-24-43.04-2.61.58-5.35.55-8.13-.16l-.23-.06c-3.42-.66-7.02-1.99-10.79-3.99a53 53 0 0 1-3.02-1.7 55 55 0 0 1-7.2-4.78c-4.65 7.74-8.13 15.94-5.73 25.95 1.04 4.35 5.89 7.56 6.03 11.34.15 4.88-7.06 12.41-8.17 17.92-1.99 9.81.21 17.97-3.8 28.92-10.72 28.97-52.01 40.35-1.83 65.18ZM597.37 808.86a431 431 0 0 1-27.3 2.16c9.16 8.09 14.99 19.15 15.84 30.41l.03.34c.52 6.58-.37 13.02-2.38 19.02.57.05 1.15.13 1.72.26l.52.1.49.15c16.38 5.09 29.7 20.6 32.05 36.83 27.6-6.16 54.17-13.85 70.13-22.8-3.1-.52-6.28-1.17-9.36-2-2.16 2.08-5.94 4.53-11.82 4.53l-.55-.02c-23.94-.6-46.17-14.56-56.68-35.57-5.53-11.06-7.22-22.85-5.16-34.32-2.48.32-5 .62-7.53.91"/><path d="M730.53 857.31c-.21-1.74-19.62-20.58-17.91-29.01 9.13.88 16.07 4.43 25.92 3.44 25.53-2.61 37.76-29.37 58.61-41.67-29.24-18.15-33-59.51-77.44-44.36 1.87-12.54 11.06-18.54 17.95-26.6s-15.2-10.41-19.61-10.93c-12.76-1.51-25.14-1.22-37.03 4.05l1.72-9.26c-10.1-.31-19.4.84-27.51 3.36-27.17 8.38-41.02 32.08-27.07 68.08l-7.1 1.75c-21.75 2.3-43.66 3.39-65.52 2.6 1.35 6.26 1.48 12.97-.15 19.71 13.53-.13 27.09-1.02 40.55-2.51 2.79-.31 5.56-.63 8.35-1.01 7.17-.92 14.32-2.03 21.42-3.29-23.84 33.52 5.3 72.3 41.34 73.21 7.9.19.37-9.73 4.22-9.31 3.47 4.12 17.32 7.33 30.75 8.34 14.87 1.12 29.24-.49 28.5-6.58ZM362.76 814.56c.88-1.05 1.7-2.12 2.47-3.21-.97 1.15-1.8 2.24-2.47 3.21M500.68 824.29l-.23-.39c-13.19-22.9-43.09-22.07-59.38-2.92-19.37 24.99 2.43 64.19 34.95 58.99 28.4-3.67 38.39-32.49 24.65-55.68ZM608.06 900.34c-1.48-12.73-12.16-25.07-24.86-29.01-3.78-.78-5.21 3.39-7.46 5.71-4.04 5.25-9.73 9.03-16.07 11.68-4.83 2.09-9.76 3.78-15.1 4.46-2.45.39-5.38.73-7.22 2.38-3.96 4.46-3.97 11.08-2.42 17.18.55 2.16 1.3 4.25 2.12 6.16 9.75 23.57 39.78 30.96 56.52 16.02 9.67-7.9 15.54-20.57 14.64-32.73l-.03-.49c-.03-.45-.06-.91-.13-1.36ZM471.03 893.02c-.75-1.1-2.22-1.51-3.57-1.93-9.02-2.56-18.33-3.34-25.36-9.67-4.51-3.68-7.12-7.49-10.72-11.5-1.82-1.96-3.91-3.88-6.68-3.91-6.99.6-13.82 6.55-18.54 11.94-11.03 13.48-9.84 29.83-2.5 42.09.29.49.6.96.91 1.43 15.55 23.37 50 18.89 62.64-2.42 4.12-6.93 5.92-15.63 4.02-25.74l-.19-.29Z"/><path d="M536.91 811.18c3.68-4.05 6.16-8.37 7.61-12.75 2.24-6.76 2.04-13.7.06-20.22-1.44-4.83-3.89-9.42-7.06-13.54-12.71-16.64-37.11-25.51-55.86-10.41-3.39 2.72-6.58 6.24-9.5 10.64-.15.21-.29.44-.44.67l-.24.41c-2.42 4.61-4.93 13.92-5.39 21.34-.21 3.76.08 7.04 1.2 8.97 2.47 2.9 7.15 2.29 10.64 3.13 6.73.96 11.76 4.17 17.32 7.59.02.02.03.02.05.03 2.72 1.74 5.37 3.75 7.64 6.11 7.98 9.05 9.2 15.16 19.95 8.9 5.87-3.29 10.49-6.97 14.01-10.87ZM560.07 816.4c-2.27-1.38-5.4-3.91-8.38-4.93-1.57-.55-3.1-.68-4.46-.03-.62.31-1.22.78-1.75 1.46-4.85 6.47-9.37 12.41-17.5 15.23-3.94 2.24-11.81 2.63-11.11 8.58.5 6.02 1.33 14.3-.28 20.81-3.94 13.22-10.54 12.85 5.04 21.28 26.03 14.87 56.1-8.19 53.86-36.15l-.03-.42c-.75-9.8-6.78-19.59-15.39-25.82ZM464.69 762.36c.21-.66.36-1.35.42-2.06l-.08-.41c-10.62-12.39-23.08-15.33-34.19-12.57-9 2.24-17.14 8.22-22.72 15.96-4.8 6.63-7.72 14.55-7.72 22.51 0 10.75 5.32 21.55 18.52 29.37 12 8.09 14.3-3.6 22.35-9.81 3.62-3.08 9.62-5.11 14.45-7.61.08-.03.15-.06.21-.1 3.28-1.44 2.95-4.91 2.64-8.03-.16-1.56-.29-3.11-.36-4.67-.19-4.17.1-8.3 1.69-12.34 1.02-3.84 3.73-6.84 4.78-10.25ZM423.58 830.22l-.15-.34c-1.18-1.87-3.89-2.24-5.81-3.18-10.19-3.55-14.55-12.62-22.2-19.74-5.63-6.33-21.31 8.82-24.38 14.11-8.94 12.94-7.64 31.43 2.89 42.91 4.77 4.85 11.11 10.88 18.26 11.32 1.39-.21 2.5-1.18 3.44-2.21 3.05-3.49 6.68-7.38 10.44-10.17 4.25-3.44 10.85-5.37 15.91-8.71 2.71-2.21 1.04-7.14.91-11.01-.99-4.56 1.15-8.87.68-12.99ZM493.77 939.21c1.07.37 2.09.71 3.05.94.92.13 2.12.19 3.52.15.13.02.26 0 .37 0 4.07.1 8.39-.57 12.47-1.7 4.2-.99 8.3-2.48 11.29-4.54.02-.02.03-.03.06-.05.15-.1.32-.18.47-.26 1.56-.91 2.61-2.12 3.16-3.52.1-.15.19-.31.28-.47v-.49c.28-1.28.16-2.68-.37-4.15-.02-.08-.05-.15-.06-.23-.65-3.57-1.93-7.28-2.9-10.9-.05-.18-.1-.36-.15-.53-.26-1.18-.5-2.35-.7-3.49-.39-1.93-.5-3.91-.42-5.92.02-.31.03-.63.06-.96.02-.21.05-.42.06-.63.08-.7.18-1.41.28-2.12.06-.41.15-.81.23-1.22.03-.1.05-.19.06-.31.29-1.31.68-2.6.86-3.73.02-.02.02-.05.02-.06.18-.91.26-1.8-.06-2.5l-.15-.29c-.06-.05-.15-.08-.19-.13l-.02-.02-.06-.06c-.84-.99-2.04-1.48-3.26-1.91-.08-.03-.18-.05-.24-.1-.11-.03-.23-.08-.34-.11-1.83-.76-3.8-1.4-5.66-2.19-1.15-.53-2.25-1.14-3.31-1.9-2.85-1.98-5.79-6.18-8.3-6.33-.06.02-.15.02-.19.03-.02 0-.05.02-.08.02-.39-.02-.8.02-1.22.15-.34.16-.73.32-1.15.52-.06.02-.13.03-.19.06-2.4.86-5.21 2.25-7.93 3.68-.08.03-.18.1-.28.15-2.58 1.27-5.16 2.63-7.23 3.93-.03.02-.08.05-.11.06-.05.03-.1.05-.15.08-.29.15-.6.29-.86.44-.21.16-.42.37-.58.55v.02c-.11.08-.24.16-.34.24-.11.18-.16.37-.26.55-.05.08-.11.15-.16.23 0 .03-.02.05-.02.1-.67 1.22-.91 2.69-.94 4.27-.02.32-.02.63-.02.94 0 .15.02.29.02.45 0 1.85.15 3.75.16 5.56-.02.45-.03.91-.1 1.33 0 .24.02.47.03.71-.02.13-.02.29-.03.42.03.83.02 1.61-.02 2.38-.02.15-.02.31-.02.47-.02.06-.02.13-.03.21-.32 3.92-1.41 7.56-2.77 11.22-.1.29-.21.58-.32.88-.39.99-.79 2.01-1.22 3.05-.15.34-.28.68-.42 1.02-.05.13-.1.29-.15.42-.11.28-.21.55-.29.81-.02.05-.03.11-.05.16 0 .02 0 .03-.02.05-.03.08-.06.16-.08.28-.58 1.77-.84 3.57.71 4.88.28.21.55.42.89.67.29.19.62.44.92.65.06.05.11.1.18.13.29.21.55.41.88.63 3.75 2.56 8.77 5.56 13.23 7.27.06.02.11.05.16.06M96.83 644.7c2.34 4.99 6 9.54 11.11 13.19 22.06 16.77 48.54 3.7 54.85-21.62l.11-.44c6.49-24.75-14.69-44.52-38.96-42.38-10.8 1.44-19.24 7.69-24.44 15.96v.02c-6.54 10.36-8 23.94-2.68 35.26v.02ZM151.61 775.68c12.03 1.12 24.68-3.62 32.36-12.6l.31-.36c8.4-9.67 9.72-26.18 3.42-37.94-2.08-3.1-5.89-1.2-9.02-1.14-6.36.88-12.86-.39-19.04-2.89-4.75-1.85-9.29-4.04-13.43-7.19-1.95-1.39-4.22-3.16-6.6-3.28-7.78.52-13.3 8.69-16.07 15.91-9.29 22.87 6.37 48.4 28.07 49.47ZM95.37 664.07c.06-.08.11-.18.18-.26l.08-.32c.08-.49.03-.97-.11-1.46V662c-.21-.76-.65-1.54-1.04-2.27-4.49-7.9-10.36-14.76-10.93-23.91-.58-5.6.19-10.01.44-15.23.08-2.58-.06-5.32-1.96-7.22-5.21-4.35-13.96-4.88-20.87-4.38-16.77 1.78-27.07 13.85-30.34 27.31-8.66 36.12 41.49 61.57 64.57 27.77Z"/><path d="m182.77 576.08-.45.13c-7.22 2.29-21.86 11.82-23.48 18.03-.28 3.68 3.37 6.44 5.19 9.39 4.01 5.25 5.29 10.87 6.8 17.01.7 3.07 1.15 6.28 1.12 9.47-.65 11.66-3.97 16.71 7.7 19.69 66.53 18.18 64.32-87.4 3.13-73.73ZM201.89 699.78l.26-.31c6.15-7.25 8.64-18.12 6.94-28.25-1.1-4.44-1.62-13.12-7.67-12.36-7.75 1.17-14.9 2.19-22.43-1.41-4.23-1.12-9.93-6.2-13.48-1.62-3.76 4.48-8.81 10.75-14.35 14.16-11.69 6.44-16.01 1.67-10.98 18.1 7.82 27.94 44.24 32.49 61.71 11.69M112.62 574.38c2.77 13.74 12.31 7.23 22.07 8.43 4.67.34 10.28 3.08 15.36 4.65 3.24 1.25 5.37-1.38 7.28-3.75 3.52-4.36 7.2-8.48 12.49-10.82 3.96-2.35 8.77-2.21 11.95-4.95l.21-.32c3.78-54.25-83.3-46.04-69.37 6.75ZM102 552.74c.26-5.01-7.54-7.04-14.95-7.51-4.69-.28-9.23.06-11.45.66-7.38 1.41-13.96 5.43-18.78 10.96h-.02c-4.96 5.68-8.11 12.94-8.38 20.58 0 6.58.26 15.05 4.9 20.22 1.1.79 2.53.88 3.86.83 4.49-.34 9.63-.55 14.13.08 5.25.52 11.13 3.68 16.9 4.82 3.36.32 5.55-4.22 8.11-6.97 1.18-1.88 2.84-3.2 4.53-4.41v-.02c1.74-1.28 3.5-2.47 4.77-4.07l.13-.34c.45-2.08-1.17-4.18-1.85-6.13-.88-1.78-1.46-3.55-1.87-5.34v-.02c-1.65-7.57.36-15.16-.02-23.35ZM94.75 679.73c-.18.16-.34.34-.52.5l-.34.31c-.05.05-.11.08-.16.13-3.11 2.68-6.62 4.51-10.36 6.23-.96.42-1.91.84-2.92 1.28-.32.15-.65.28-.97.42-.13.05-.26.13-.39.18-.26.13-.52.24-.76.37-.05.02-.08.05-.13.08-.02 0-.03 0-.05.02-.08.03-.16.06-.26.13-1.59.83-3 1.88-2.82 3.86.05.34.1.66.18 1.05.05.34.13.73.18 1.09.02.06.03.15.05.21.05.34.1.66.18 1.02.83 4.33 2.25 9.81 4.17 14.01.03.05.05.11.08.16.47.97.96 1.91 1.44 2.71.57.73 1.35 1.59 2.34 2.5.08.1.18.18.26.26.91.94 1.88 1.83 2.92 2.69 2.09 1.72 4.43 3.28 6.83 4.61 3.57 2.17 7.43 3.94 10.88 4.54.03.02.05.02.06.02.18.05.34.1.52.15 1.69.42 3.23.31 4.56-.28.18-.03.34-.08.5-.15l.26-.24s.05-.06.08-.08c1.05-.7 1.95-1.74 2.56-3.11.05-.08.08-.15.11-.21 2.08-3.05 3.78-6.67 5.68-9.96.62-.99 1.25-1.96 1.9-2.89 1.04-1.59 2.3-3.02 3.73-4.35l.68-.62c.16-.15.32-.26.49-.39.53-.44 1.07-.86 1.64-1.28.31-.24.65-.47.97-.68.1-.06.18-.11.26-.16 1.1-.71 2.24-1.35 3.13-1.99.02 0 .03-.03.05-.05.75-.49 1.41-1.05 1.66-1.75l.1-.31c-.02-.08-.03-.15-.05-.23v-.11c.1-1.25-.41-2.38-.94-3.52-.03-.08-.08-.16-.11-.24-.05-.1-.1-.19-.15-.31-.75-1.77-1.66-3.54-2.42-5.37-.42-1.14-.78-2.32-.99-3.55-.62-3.29.21-8.19-1.43-10.01-.05-.02-.1-.08-.15-.1-.02-.02-.05-.03-.06-.05-.26-.28-.57-.52-.96-.73-.32-.13-.71-.28-1.14-.42-.05-.03-.11-.06-.16-.1-2.25-1.02-5.14-2-7.98-2.84-.1-.05-.19-.06-.29-.1-2.64-.88-5.35-1.7-7.66-2.21-.03-.02-.08-.03-.13-.05-.05 0-.1-.02-.15-.02-.31-.11-.62-.23-.91-.31-.24-.02-.54-.03-.76 0h-.02c-.13-.02-.28-.05-.41-.06-.18.05-.36.15-.55.21-.08.02-.18.02-.26.03-.03.03-.05.03-.08.06-1.28.39-2.45 1.25-3.55 2.3-.23.21-.44.44-.65.63-.1.11-.19.23-.29.32-1.25 1.28-2.45 2.69-3.67 3.94-.32.32-.65.62-.97.86-.16.18-.32.34-.47.5-.1.1-.19.19-.31.28-.36.39-.73.78-1.1 1.12v.02Z"/><path d="M0 522.05c15.79 3.58 23.59 20.84 41.24 7.84 1.03 5.68-2.2 9.6-4.1 14.09-1.9 4.45 8.35 2.26 10.39 1.84 3.72-.75 7.26-1.78 10.49-3.44.04-.02.06-.04.08-.04 1.17-.59 2.3-1.27 3.4-2.04.69-.4 1.37-.75 2.1-1.07 3.09-1.48 6.37-2.59 9.76-3.28 1.46-.32 3.36-.63 5.54-.81 8.37-7.62 9.54-18.74-.89-30.93l12.66-7.72c-.08 4.77 1.23 9.87 2.16 14.52 1.17 5.84 2.37 11.83 4.39 17.45.3.83.67 2.37 1.39 2.97.36.28.26.26.79.04.83-.34 1.64-1.09 2.41-1.58 1.25-.83 2.53-1.7 3.82-2.49.4-.24.79-.49 1.19-.71.47-.26 3.54-1.39 3.54-2.06.24-.57-2.39-9.93-2.71-12.6-.18-1.74-.36-3.52-.49-5.36-.59-7.99-.51-16.64-.26-24.28.14-4.31 1.68-14.8 2.73-23.51 0-.04.02-.1.02-.14.34.06.69.12 1.01.2.02 0 .06 0 .08.02 108.5 19.53 144.29 157.95 230.57 250.77 4.87 14.98 10.01 30.81 8.9 33.38-1.88 4.27-8.07 10.13-11.46 13.61 1.48-25.13-26.85-33.94-45.29-21.73-3.94 2.63 3.13 4.73 1.09 5.82-6.55-1.54-34.47 14.6-29.82 19.59.71.75 16.68 2.95 18.72 7.52-4.81 2.73-9.44 3.42-13.93 7.28-11.73 10.01-8.63 26.87-14.76 39.83 20.64-1.52 36.57 16.7 53.33-5.74 3.34 6.55.87 12.55.22 18.72-.67 6.17 11.02-.32 13.36-1.58 6.81-3.7 12.82-8.09 16.9-14.68l2.3 4.95c22.1-14.47 27.45-36.65 2.57-52.44l12.59-14.17c1.78 6.29 19.59 39.58 23.41 40.07.87-3.98 11-11.77 11.12-13 .06-.79-6.61-11.24-7.99-14.37-2.93-6.75-5.62-14.41-7.92-21.98 7.7 6.11 15.79 11.85 24.34 17.12 5.09-7.38 12.07-13.5 20.08-17.41-20.03-12.37-38.19-27.64-54.14-45-5.34-5.82-10.53-11.99-15.63-18.52-1.11-1.39-2.18-2.85-3.28-4.31-5.42-6.91-10.57-14.03-15.59-21.27-16.56-23.88-31.23-48.98-46.17-73.91 2.89-4.08 8.98-8.79 12.49-11.73-4.23 26.65 24.2 39.81 44.66 29.19 4.39-2.28-2.75-5.46-.51-6.39 6.63 2.55 37.34-11.04 33.05-16.98-.65-.89-17-5.36-18.62-10.49 5.28-2.28 10.17-2.45 15.26-5.98 13.22-9.14 11.83-27.56 19.55-40.59-21.53-1.11-36.13-22.68-55.92-.91-2.79-7.46.44-13.52 1.78-20.03 1.35-6.51-11.48-1.11-14.05-.06-7.46 3.05-14.17 6.93-19.1 13.44l-1.86-5.62c-24.5 12.57-32.43 35.56-8.33 55.76l-13.32 12.27c-9.4-15.57-19.02-30.99-29.39-45.95-13.32-19.17-28.34-37.72-45.69-53.55-13.36-12.19-28.51-22.44-44.86-30.2-1.23-.59-2.47-1.15-3.7-1.7-8.75-3.9-17.79-6.55-26.87-9.54-12.05-3.98-24.26-4.91-31.19-14.45-3.66-4.59-5.88-10.61-5.88-17.2 0-12.64 5.8-19.12 11.85-22.48l3.82-52.77c-9.78 7.78-20.54 15.28-29.13 24.6-.02.02-.04.02-.04.02a75 75 0 0 0-5.84 7.1c-29.35 40.74-17.08 72.64.55 90.08 4.81 4.79 10.01 8.47 14.88 10.98.22 13.75 1.68 33.66.02 35.62-2.39 2.75-8.35 5.74-11.69 7.54 6.83-18.46-12.35-31.52-28.97-26.56-3.56 1.05 1.27 4.23-.51 4.61-4.57-2.67-29.15 3.05-26.81 7.86.34.73 11.83 6 12.31 9.89-4.23.95-7.86.44-12.11 2.3C9.03 500.4 7.5 513.72-.03 522.05Z"/><path d="M137.15 44.1c-.89 5.72 1.72 9.28 1.42 14.09-5.42 82-22.8 330.16-23.33 337.64-.65 9.02 5.26 17.22 14.03 19.41 31.03 7.72 59.58 23.01 83.76 45.08 16.36 14.94 31.9 33.18 47.61 55.74 1.78 2.61 3.56 5.18 5.3 7.78 2.79-13.59 13.26-25.84 29.17-34 1.86-.95 3.88-1.44 5.92-1.44.87 0 1.72.08 2.57.26 4.81-3.34 9.64-5.56 13.5-7.14l.16-.06c4.53-1.86 10.41-3.98 15.81-3.98 7.04 0 10.98 3.54 12.72 5.68 1.88 2.3 2.97 5.07 3.28 8.03 1.19-.14 2.43-.2 3.68-.2 8.39 0 15.87 3.13 22.46 5.9 5.46 2.28 10.61 4.45 15.65 4.71 6 .32 11.2 4.71 12.19 11.1.46 3.05-.36 6.13-1.88 8.81-1.98 3.5-3.28 8.13-4.67 13.02-2.47 8.77-5.44 19.37-13.79 27.45.63.59 1.23 1.27 1.8 2.06 3.42 4.73 3.8 10.78 1.05 16.17-4.45 8.67-19.47 16.27-31.36 19.71-1.17 2.24-3.23 4.73-6.77 6.57a46.4 46.4 0 0 1-21.23 5.16c-2.18 0-4.35-.16-6.45-.44 6.89 11.14 13.99 22.18 21.37 32.83 5.16 7.48 10.09 14.21 15.14 20.68.04.08.97 1.31.97 1.31.77.99 1.54 2.02 2.3 3.01 4.87 6.23 9.91 12.19 14.96 17.73 18.62 20.26 39.58 36.73 62.45 49.13 12.19-.47 23.94 4.53 33.56 14.45 5.82-5.96 12.57-10.23 19.95-12.47 19.57-5.9 47.17 3.15 60.18 27.7 6.27.32 12.68.49 19.17.49 13.38 0 27.09-.65 41.69-1.98-4.91-22.46.95-37.93 7.48-47.47 7.62-11.1 19.31-19 34-23.17-.08-2.83.16-5.76.79-8.81 5.72-27.56 84.14-75.29 103.83-107.73 23.21-38.23 18.01-102.05 15.65-145.68-3.13-58.37-9.36-118.31-18.03-176.07-3.54-23.61-10.43-77.17-18.56-96.96-3.86-9.3-9.68-14.64-18.9-18.19-28.3-11.14-87.32-1.25-107.86-20.86-29.56-28.22 16.09-74.7-31.84-96.9C524.6-2.5 376.41-1.13 314.69 1.16c-35.2 1.29-142.73 5.64-167.31 26.79-4.89 4.23-9.22 9.44-10.23 16.15m496.03 159.75c14.41-1.58 32.37 4.81 40.7 17.04 9.72 14.41 16.5 78.48 18.66 99.08 4.08 39.18 7.64 84.95 8.81 124.23 1.27 43.16 3.62 77.73-32.77 106.93-44.86 36.09-36.85-26.89-39.3-54.5-5.56-62.47-10.23-125.08-15.28-187.55-2-24.93-8.35-54.16-8.47-78.78-.08-14.19 14.56-25.07 27.66-26.44Zm-459.4 40.63c1.27-2.55-.08-5.8 2.35-9.4 2.45-1.9 4.93-3.8 7.4-5.68 35.8-27.33 72.13-55.62 73.57-58.71 2.71-5.92-1.05-16.86 7.18-25.39 8.23-8.51 19.81-10.71 24.12-17.26 4.27-6.53 12.51-25.74 17.91-26.89 4.83-.97 14.6 13.52 21.65 21.87q1.305 1.515 2.43 2.73c6.73 6.99 13.06-8.65 15.02-19.95.12-.61.22-1.19.3-1.78 1.58-11.3 13.61-30.2 14.17-37.76.53-7.58 2.69-16.56 8.71-15.36 6 1.19 16.42 25.55 22.97 29.84 6.55 4.27 6.19 8.81 15.57 5.7 9.36-3.13 10.49-8.39 12.68-6.71 2.14 1.7 50.97 42.56 57.21 50.62 6.27 8.05 15.67 25.49 20.56 31.19 4.91 5.68 10.17 6.81 11.89 14.58.93 4.21 5.26 8.67 10.53 12.8 4.08 3.28 8.75 6.35 12.88 8.94 8.11 10.96 23.45 20.01 23.45 27.15 0 5.58 7.64 108 11.69 161.25.2 2.79-3.82 3.38-4.43.67-8.05-35.56-21.03-90.06-26.79-97.99-8.69-11.93-70.43-53.11-75.85-58.53-5.42-5.4 2.14 5.42 0 13.04-2.18 7.58-9.74 14.09-5.42 20.58 4.33 6.47 18.42 11.91 11.91 21.65-6.49 9.76-21.65 23.84-28.16 30.37-6.51 6.49-15.16 11.91-20.58 20.56-5.42 8.67-13.02 10.84-23.84 14.09-10.84 3.26-33.6 3.26-43.36 3.26s-65.02 40.09-75.85 50.93c-10.82 10.84-13 15.18-14.07 34.67-1.09 19.51-19.51-10.82-18.42-21.65 1.05-10.86-5.44-20.6 1.05-30.35 6.55-9.74 8.69-17.33 14.11-23.84s-36.85 0-43.36 6.51c-6.47 6.49-28.16 35.76-35.76 35.76-6.09 0-12.94-4.97-15.36-6.87-.55-.46-.87-1.15-.81-1.88.81-13.71 8.69-148.59 10.78-152.74Z"/></g></svg>';

function loadFeaturedProducts() {
  var promoSection = document.getElementById('promo-section');
  var newsContainer = document.getElementById('promo-news-content');
  var productsContainer = document.getElementById('promo-featured-products');
  if (!promoSection) return;

  // Show loading skeleton immediately (mimics card layout)
  if (productsContainer) {
    var skeletonWrap = document.createElement('div');
    skeletonWrap.className = 'promo-loading-skeleton';
    skeletonWrap.appendChild(createSkeletonCard());
    productsContainer.innerHTML = '';
    productsContainer.appendChild(skeletonWrap);
  }

  // Featured products API (Apps Script public endpoint — no auth required)
  var featuredApiUrl = (typeof SHEETS_CONFIG !== 'undefined' && SHEETS_CONFIG.FEATURED_API_URL)
    ? SHEETS_CONFIG.FEATURED_API_URL
    : null;

  // LocalStorage caching for homepage featured config (1 hour TTL)
  var HOMEPAGE_CACHE_KEY = 'sv-homepage-featured';
  var HOMEPAGE_CACHE_TS_KEY = 'sv-homepage-featured-ts';
  var CACHE_TTL = 60 * 60 * 1000; // 1 hour

  function getCache(key, tsKey) {
    try {
      var data = localStorage.getItem(key);
      var ts = parseInt(localStorage.getItem(tsKey), 10) || 0;
      if (data) return { data: data, fresh: (Date.now() - ts) < CACHE_TTL };
    } catch (e) {}
    return null;
  }

  function setCache(key, tsKey, data) {
    try {
      localStorage.setItem(key, data);
      localStorage.setItem(tsKey, String(Date.now()));
    } catch (e) {}
  }

  // Get cached homepage featured config (or fetch fresh)
  var homepageCached = getCache(HOMEPAGE_CACHE_KEY, HOMEPAGE_CACHE_TS_KEY);
  var cachedFeatured = null;
  if (homepageCached) { try { cachedFeatured = JSON.parse(homepageCached.data); } catch (e) {} }

  var configPromise;
  if (cachedFeatured && homepageCached.fresh) {
    configPromise = Promise.resolve({ isAppsScript: true, data: cachedFeatured });
  } else if (cachedFeatured) {
    // Stale: serve immediately, refresh in background
    configPromise = Promise.resolve({ isAppsScript: true, data: cachedFeatured });
    if (featuredApiUrl) {
      fetch(featuredApiUrl)
        .then(function (res) { return res.ok ? res.json() : null; })
        .then(function (json) {
          if (json && json.ok) setCache(HOMEPAGE_CACHE_KEY, HOMEPAGE_CACHE_TS_KEY, JSON.stringify({ skus: json.skus || [] }));
        }).catch(function () {});
    }
  } else if (featuredApiUrl) {
    configPromise = fetch(featuredApiUrl)
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (json) {
        if (json && json.ok) {
          var d = { skus: json.skus || [] };
          setCache(HOMEPAGE_CACHE_KEY, HOMEPAGE_CACHE_TS_KEY, JSON.stringify(d));
          return { isAppsScript: true, data: d };
        }
        // API returned non-ok — fall back to SHEETS_CONFIG static list
        var staticSkus = (typeof SHEETS_CONFIG !== 'undefined' && SHEETS_CONFIG.FEATURED_SKUS) || [];
        return { isAppsScript: true, data: { skus: staticSkus } };
      })
      .catch(function () {
        var staticSkus = (typeof SHEETS_CONFIG !== 'undefined' && SHEETS_CONFIG.FEATURED_SKUS) || [];
        if (staticSkus.length) return { isAppsScript: true, data: { skus: staticSkus } };
        return fetch('/content/home.json')
          .then(function (r) { return r.ok ? r.json() : {}; })
          .then(function (j) { return { isJson: true, data: j }; })
          .catch(function () { return { isAppsScript: true, data: { skus: [] } }; });
      });
  } else {
    configPromise = fetch('/content/home.json')
      .then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (j) { return { isJson: true, data: j }; })
      .catch(function () { return { isAppsScript: true, data: { skus: [] } }; });
  }

  var middlewareUrl = (typeof SHEETS_CONFIG !== 'undefined' && SHEETS_CONFIG.MIDDLEWARE_URL)
    ? SHEETS_CONFIG.MIDDLEWARE_URL : '';

  // Middleware cache (shared keys with products page for cross-page benefit)
  var MW_FP_KEY = 'sv-products-mw';
  var MW_FP_TS_KEY = 'sv-products-mw-ts';
  var MW_FP_TTL = 30 * 60 * 1000; // 30 minutes — matches 07-catalog-kits.js

  function getMWCache() {
    try {
      var data = localStorage.getItem(MW_FP_KEY);
      var ts = parseInt(localStorage.getItem(MW_FP_TS_KEY), 10) || 0;
      if (data) return { data: JSON.parse(data), fresh: (Date.now() - ts) < MW_FP_TTL };
    } catch (e) {}
    return null;
  }

  function setMWCache(items) {
    try {
      localStorage.setItem(MW_FP_KEY, JSON.stringify(items));
      localStorage.setItem(MW_FP_TS_KEY, String(Date.now()));
    } catch (e) {}
  }

  function fetchProductsFromMW() {
    return fetch(middlewareUrl + '/api/products')
      .then(function (r) {
        if (!r.ok) throw new Error('Middleware ' + r.status);
        return r.json();
      })
      .then(function (data) {
        var items = data.items || [];
        return items.map(function (z) {
          var obj = {
            name: z.name || '',
            sku: z.sku || '',
            item_id: z.item_id || '',
            brand: z.brand || '',
            stock: z.stock || (z.stock_on_hand != null ? String(z.stock_on_hand) : '0'), // eslint-disable-line eqeqeq -- intentional loose equality to match both null and undefined
            description: z.description || '',
            discount: z.discount != null ? String(z.discount) : '0', // eslint-disable-line eqeqeq -- intentional loose equality to match both null and undefined
            _zoho_category: z._zoho_category || z.category_name || '',
            type: z.type || '',
            subcategory: z.subcategory || '',
            tasting_notes: z.tasting_notes || '',
            retail_kit: z.retail_kit || '',
            retail_instore: z.retail_instore || '',
            manufacturer: z.manufacturer || ''
          };
          if (z.custom_fields && z.custom_fields.length) {
            z.custom_fields.forEach(function (cf) {
              var key = (cf.label || '').toLowerCase().replace(/\s+/g, '_');
              if (key && cf.value !== undefined && cf.value !== null) {
                obj[key] = String(cf.value);
              }
            });
          }
          if (z.rate != null) { // eslint-disable-line eqeqeq -- intentional loose equality to match both null and undefined
            var rateNum = parseFloat(z.rate);
            if (!obj.retail_kit) {
              obj.retail_kit = '$' + rateNum.toFixed(2);
            }
            if (!obj.retail_instore) {
              obj.retail_instore = '$' + (rateNum + 50).toFixed(2);
            }
          }
          return obj;
        }).filter(function (obj) {
          // Fall back to obj.type when category_name is absent from Zoho
          var cat = (obj.category || obj._zoho_category || obj.type || '').toLowerCase();
          if (!cat) return false;
          return KIT_CATEGORIES.some(function (kc) { return cat.indexOf(kc) !== -1; });
        });
      });
  }

  function loadProductsFromMiddleware() {
    var cached = getMWCache();
    if (cached) {
      if (!cached.fresh) {
        fetchProductsFromMW().then(setMWCache).catch(function () {});
      }
      return Promise.resolve(cached.data);
    }
    return fetchProductsFromMW().then(function (items) {
      setMWCache(items);
      return items;
    });
  }

  // Fallback: load kit products from the committed Zoho snapshot file.
  // This replaces the old Google Sheets published CSV fallback.
  // The snapshot is generated by: npm run snapshot (calls export-snapshot.js).
  function loadProductsFromSnapshot() {
    return fetch('/content/zoho-snapshot.json')
      .then(function (r) {
        if (!r.ok) throw new Error('Snapshot fetch failed: ' + r.status);
        return r.json();
      })
      .then(function (snap) {
        return (snap.products || []);
      });
  }

  var productsPromise = middlewareUrl
    ? loadProductsFromMiddleware().catch(function () { return loadProductsFromSnapshot(); })
    : loadProductsFromSnapshot();

  Promise.all([configPromise, productsPromise])
    .then(function (results) {
      var result = results[0];
      // Hide out-of-stock products from the featured carousel.
      var products = (results[1] || []).filter(function (p) {
        return (parseInt(p.stock, 10) || 0) > 0;
      });
      var config = { 'promo-featured-skus': [], 'instafeed-id': (typeof SHEETS_CONFIG !== 'undefined' && SHEETS_CONFIG.INSTAGRAM_FEED_ID) || '' };

      if (result && result.isAppsScript) {
        var skus = (result.data && result.data.skus) || [];
        skus.forEach(function (entry) {
          if (entry && entry.sku) config['promo-featured-skus'].push(entry);
        });
      } else if (result && result.isJson) {
        // Static fallback from content/home.json
        var jsonSkus = (result.data && result.data['promo-featured-skus']) || [];
        config['promo-featured-skus'] = jsonSkus;
      }

      // Render Behold Instagram feed widget
      if (newsContainer && config['instafeed-id']) {
        newsContainer.innerHTML = '<behold-widget feed-id="' + escapeHTMLPromo(config['instafeed-id']) + '"></behold-widget>';
      }

      // Parse and render products
      var featuredSkus = config['promo-featured-skus'] || [];
      renderFeaturedProducts(products, featuredSkus);
    })
    .catch(function () {
      // Both config and product loads failed — show inline error with retry
      if (productsContainer) {
        productsContainer.innerHTML = '';
        var errorDiv = document.createElement('div');
        errorDiv.className = 'catalog-error';
        var errorMsg = document.createElement('p');
        errorMsg.textContent = "Couldn't load products. Check your connection and try again.";
        var retryBtn = document.createElement('button');
        retryBtn.className = 'btn-retry btn-outline';
        retryBtn.type = 'button';
        retryBtn.textContent = 'Try again';
        retryBtn.addEventListener('click', function () {
          loadFeaturedProducts();
        });
        errorDiv.appendChild(errorMsg);
        errorDiv.appendChild(retryBtn);
        productsContainer.appendChild(errorDiv);
      } else if (promoSection) {
        promoSection.classList.add('hidden');
      }
    });

  function escapeHTMLPromo(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function renderNews(newsItems) {
    var html = '';
    newsItems.forEach(function (item) {
      html += '<div class="promo-news-item">';
      html += '<span class="promo-news-date">' + escapeHTMLPromo(item.date || '') + '</span>';
      html += '<h3>' + escapeHTMLPromo(item.title || '') + '</h3>';
      html += '<p>' + escapeHTMLPromo(item.text || '') + '</p>';
      html += '</div>';
    });
    newsContainer.innerHTML = html;
  }

  function parseCSV(csv) {
    var lines = csv.trim().split('\n');
    if (lines.length < 2) return [];
    var headers = lines[0].split(',').map(function (h) { return h.trim().toLowerCase().replace(/\s+/g, '_'); });
    var products = [];
    for (var i = 1; i < lines.length; i++) {
      var values = parseCSVLine(lines[i]);
      if (values.length < 2) continue;
      var obj = {};
      for (var j = 0; j < headers.length; j++) {
        obj[headers[j]] = (values[j] || '').trim();
      }
      products.push(obj);
    }
    return products;
  }

  function parseCSVLine(line) {
    var result = [];
    var current = '';
    var inQuotes = false;
    for (var i = 0; i < line.length; i++) {
      var c = line[i];
      if (c === '"') {
        inQuotes = !inQuotes;
      } else if (c === ',' && !inQuotes) {
        result.push(current);
        current = '';
      } else {
        current += c;
      }
    }
    result.push(current);
    return result;
  }

  function renderFeaturedProducts(products, featuredSkus) {
    var featured = [];

    // First priority: products matching SKUs from config
    if (featuredSkus && featuredSkus.length > 0) {
      featuredSkus.forEach(function (entry) {
        var sku = typeof entry === 'object' ? entry.sku : entry;
        var match = products.find(function (p) { return p.sku === sku || (p.item_id && p.item_id === sku); });
        if (match) {
          match._featuredDescription = (typeof entry === 'object' ? entry.description : '') || '';
          featured.push(match);
        }
      });
    }

    // Fallback: products with featured/favorite = TRUE
    if (featured.length === 0) {
      featured = products.filter(function (p) {
        return (p.featured || '').trim().toUpperCase() === 'TRUE' ||
               (p.favorite || '').trim().toUpperCase() === 'TRUE';
      }).slice(0, 3);
    }

    // Fallback: products with discounts
    if (featured.length === 0) {
      featured = products.filter(function (p) {
        return parseFloat(p.discount) > 0;
      }).slice(0, 3);
    }

    // Final fallback: first 3 products
    if (featured.length === 0) {
      featured = products.slice(0, 3);
    }

    if (featured.length === 0) {
      promoSection.classList.add('hidden');
      return;
    }

    productsContainer.innerHTML = '';
    var descContainer = document.getElementById('promo-featured-descriptions');
    if (descContainer) descContainer.innerHTML = '';
    var carouselIndex = 0;
    var isAnimating = false;

    featured.forEach(function (product, idx) {
      var card = createProductCard(product);
      card.dataset.carouselIndex = idx;
      // First card starts active
      if (idx === 0) {
        card.classList.add('promo-slide-active');
      }
      productsContainer.appendChild(card);

      // Create per-product description element (always create to keep indices in sync)
      if (descContainer) {
        var descEl = document.createElement('div');
        descEl.className = 'promo-featured-desc';
        if (idx === 0) descEl.classList.add('promo-slide-active');
        if (product._featuredDescription) {
          descEl.innerHTML = '<p>' + escapeHTMLPromo(product._featuredDescription) + '</p>';
        } else {
          descEl.classList.add('promo-featured-desc-empty');
        }
        descContainer.appendChild(descEl);
      }
    });

    // Lock carousel containers to tallest card/desc so height doesn't jump
    (function lockCarouselHeight() {
      var cards = productsContainer.querySelectorAll('.product-card, .label-wine, .label-beer');
      var descs = descContainer ? descContainer.querySelectorAll('.promo-featured-desc') : [];
      var i;

      // Temporarily show all cards in-flow so we can measure the container
      for (i = 0; i < cards.length; i++) {
        cards[i].style.position = 'relative';
        cards[i].style.opacity = '1';
        cards[i].style.transform = 'none';
      }

      // Measure container height (includes padding) with all cards in flow —
      // flex row means container height = tallest card + vertical padding
      var containerH = productsContainer.offsetHeight;
      if (containerH > 0) productsContainer.style.minHeight = containerH + 'px';

      // Restore cards
      for (i = 0; i < cards.length; i++) {
        cards[i].style.position = '';
        cards[i].style.opacity = '';
        cards[i].style.transform = '';
      }

      // Measure each description one at a time (they stack vertically, not flex row)
      if (descContainer && descs.length > 0) {
        var maxDescH = 0;
        for (i = 0; i < descs.length; i++) {
          if (descs[i].classList.contains('promo-featured-desc-empty')) continue;
          descs[i].style.position = 'relative';
          descs[i].style.opacity = '1';
          descs[i].style.transform = 'none';
          var dh = descs[i].offsetHeight;
          if (dh > maxDescH) maxDescH = dh;
          descs[i].style.position = '';
          descs[i].style.opacity = '';
          descs[i].style.transform = '';
        }
        if (maxDescH > 0) descContainer.style.minHeight = maxDescH + 'px';
      }
    })();

    // Set up carousel if multiple products
    if (featured.length > 1) {
      var nav = document.getElementById('promo-carousel-nav');
      var dotsContainer = document.getElementById('promo-carousel-dots');
      if (nav) nav.style.display = 'flex';

      if (dotsContainer) {
        dotsContainer.innerHTML = '';
        for (var i = 0; i < featured.length; i++) {
          var dot = document.createElement('button');
          dot.type = 'button';
          dot.className = 'promo-carousel-dot' + (i === 0 ? ' active' : '');
          dot.dataset.index = i;
          dot.setAttribute('aria-label', 'Slide ' + (i + 1) + ' of ' + featured.length);
          dot.setAttribute('aria-current', i === 0 ? 'true' : 'false');
          dotsContainer.appendChild(dot);
        }
      }

      function showSlide(newIndex) {
        if (isAnimating || newIndex === carouselIndex) return;
        isAnimating = true;

        var cards = productsContainer.querySelectorAll('.product-card, .label-wine, .label-beer');
        var dots = dotsContainer ? dotsContainer.querySelectorAll('.promo-carousel-dot') : [];
        var currentCard = cards[carouselIndex];
        var nextCard = cards[newIndex];

        // Slide current card out
        currentCard.classList.remove('promo-slide-active');
        currentCard.classList.add('promo-slide-exit');

        // Slide next card in
        nextCard.classList.add('promo-slide-active');

        // Transition descriptions in sync
        var descs = descContainer ? descContainer.querySelectorAll('.promo-featured-desc') : [];
        if (descs.length > 0) {
          if (descs[carouselIndex]) {
            descs[carouselIndex].classList.remove('promo-slide-active');
            descs[carouselIndex].classList.add('promo-slide-exit');
          }
          if (descs[newIndex]) {
            descs[newIndex].classList.add('promo-slide-active');
          }
        }

        // Update dots
        dots.forEach(function (d, i) {
          d.classList.toggle('active', i === newIndex);
          d.setAttribute('aria-current', i === newIndex ? 'true' : 'false');
        });

        // Clean up after animation
        setTimeout(function () {
          currentCard.classList.remove('promo-slide-exit');
          if (descs.length > 0 && descs[carouselIndex]) {
            descs[carouselIndex].classList.remove('promo-slide-exit');
          }
          carouselIndex = newIndex;
          isAnimating = false;
        }, 500);
      }

      var prevBtn = document.querySelector('.promo-carousel-prev');
      var nextBtn = document.querySelector('.promo-carousel-next');
      if (prevBtn) {
        prevBtn.addEventListener('click', function () {
          showSlide((carouselIndex - 1 + featured.length) % featured.length);
        });
      }
      if (nextBtn) {
        nextBtn.addEventListener('click', function () {
          showSlide((carouselIndex + 1) % featured.length);
        });
      }

      if (dotsContainer) {
        dotsContainer.addEventListener('click', function (e) {
          if (e.target.classList.contains('promo-carousel-dot')) {
            showSlide(parseInt(e.target.dataset.index, 10));
          }
        });
      }

      // Swipe gesture support for touch devices
      var touchStartX = 0;
      var touchStartY = 0;
      productsContainer.style.touchAction = 'pan-y';
      productsContainer.addEventListener('touchstart', function (e) {
        touchStartX = e.changedTouches[0].clientX;
        touchStartY = e.changedTouches[0].clientY;
      }, { passive: true });
      productsContainer.addEventListener('touchend', function (e) {
        var dx = e.changedTouches[0].clientX - touchStartX;
        var dy = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
          if (dx < 0) {
            showSlide((carouselIndex + 1) % featured.length);
          } else {
            showSlide((carouselIndex - 1 + featured.length) % featured.length);
          }
        }
      }, { passive: true });

      // Auto-rotate every 12 seconds, pause if More Information is open or user prefers reduced motion
      var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
      var carouselPaused = false;

      if (nav) {
        var pauseBtn = document.createElement('button');
        pauseBtn.type = 'button';
        pauseBtn.className = 'promo-carousel-pause';
        pauseBtn.setAttribute('aria-label', 'Pause slideshow');
        pauseBtn.textContent = '⏸';
        pauseBtn.addEventListener('click', function () {
          carouselPaused = !carouselPaused;
          pauseBtn.textContent = carouselPaused ? '▶' : '⏸';
          pauseBtn.setAttribute('aria-label', carouselPaused ? 'Play slideshow' : 'Pause slideshow');
        });
        nav.appendChild(pauseBtn);
      }

      setInterval(function () {
        if (carouselPaused || prefersReducedMotion.matches) return;
        var hasOpenNotes = productsContainer.querySelector('.product-notes.open, .notes-wrap.open');
        if (!hasOpenNotes) {
          showSlide((carouselIndex + 1) % featured.length);
        }
      }, 12000);
    }
  }

  function createProductCard(product) {
    var productType = (product.type || '').toLowerCase();
    var card;
    if (productType.indexOf('wine') !== -1) {
      card = buildFeaturedWineCard(product);
    } else if (productType.indexOf('beer') !== -1) {
      card = buildFeaturedBeerCard(product);
    } else {
      card = buildFeaturedDefaultCard(product);
    }
    return card;
  }

  function buildFeaturedWineCard(product) {
    var tint = getTintClass(product);
    var card = document.createElement('div');
    card.className = 'label-wine' + (tint ? ' ' + tint : '');
    if (product.sku) card.setAttribute('data-sku', product.sku);

    var discount = parseFloat(product.discount) || 0;
    if (discount > 0) {
      var badge = document.createElement('span');
      badge.className = 'discount-badge';
      badge.textContent = Math.round(discount) + '% OFF';
      card.appendChild(badge);
    }

    var body = document.createElement('div');
    body.className = 'label-body';

    var brand = document.createElement('div');
    brand.className = 'brand';
    brand.textContent = product.brand || '';

    if (product.manufacturer) {
      var producer = document.createElement('div');
      producer.className = 'producer';
      producer.textContent = product.manufacturer;
      body.appendChild(producer);
    }
    body.appendChild(brand);

    var ornament = document.createElement('div');
    ornament.className = 'ornament';
    body.appendChild(ornament);

    var wineName = document.createElement('div');
    wineName.className = 'wine-name';
    wineName.textContent = product.name || '';
    body.appendChild(wineName);

    if (product.subcategory) {
      var sub = document.createElement('div');
      sub.className = 'subcategory';
      sub.textContent = product.subcategory;
      body.appendChild(sub);
    }

    var fwBatchSize = (product['batch_size_(l)'] || product.batch_size_liters || '').trim();
    if (product.time || fwBatchSize) {
      var time = document.createElement('div');
      time.className = 'time';
      var fwTimeParts = [];
      if (product.time) fwTimeParts.push(product.time);
      if (fwBatchSize) fwTimeParts.push(fwBatchSize + 'L');
      time.textContent = fwTimeParts.join(' \u00b7 ');
      body.appendChild(time);
    }

    if (product.abv) {
      var abv = document.createElement('div');
      abv.className = 'abv';
      abv.textContent = product.abv + (product.abv.toLowerCase().indexOf('abv') === -1 ? ' ABV' : '');
      body.appendChild(abv);
    }

    card.appendChild(body);

    var instore = (product.retail_instore || '').trim();
    var kit = (product.retail_kit || '').trim();
    if (instore || kit) {
      card.appendChild(buildLabelPriceFooter(product));
    }

    var reserveWrap = document.createElement('div');
    reserveWrap.className = 'reserve-link';
    var productKey = getProductKey(product);
    renderFeaturedReserveControl(reserveWrap, product, productKey);
    card.appendChild(reserveWrap);

    return card;
  }

  function buildFeaturedBeerCard(product) {
    var tint = getTintClass(product);
    var card = document.createElement('div');
    card.className = 'label-beer' + (tint ? ' ' + tint : '');
    if (product.sku) card.setAttribute('data-sku', product.sku);

    var discount = parseFloat(product.discount) || 0;
    if (discount > 0) {
      var badge = document.createElement('span');
      badge.className = 'discount-badge';
      badge.textContent = Math.round(discount) + '% OFF';
      card.appendChild(badge);
    }

    var body = document.createElement('div');
    body.className = 'label-body';

    var logo = document.createElement('div');
    logo.className = 'sv-logo';
    logo.innerHTML = SV_LOGO_SVG;
    body.appendChild(logo);

    if (product.manufacturer) {
      var producer = document.createElement('div');
      producer.className = 'producer';
      producer.textContent = product.manufacturer;
      body.appendChild(producer);
    }

    var brand = document.createElement('div');
    brand.className = 'brand';
    brand.textContent = product.brand || '';
    body.appendChild(brand);

    var goldRule = document.createElement('div');
    goldRule.className = 'gold-rule';
    body.appendChild(goldRule);

    var beerName = document.createElement('div');
    beerName.className = 'beer-name';
    beerName.textContent = product.name || '';
    body.appendChild(beerName);

    if (product.subcategory) {
      var sub = document.createElement('div');
      sub.className = 'subcategory';
      sub.textContent = product.subcategory;
      body.appendChild(sub);
    }

    var fbBatchSize = (product['batch_size_(l)'] || product.batch_size_liters || '').trim();
    if (product.time || fbBatchSize) {
      var time = document.createElement('div');
      time.className = 'time';
      var fbTimeParts = [];
      if (product.time) fbTimeParts.push(product.time);
      if (fbBatchSize) fbTimeParts.push(fbBatchSize + 'L');
      time.textContent = fbTimeParts.join(' \u00b7 ');
      body.appendChild(time);
    }

    if (product.abv) {
      var abv = document.createElement('div');
      abv.className = 'abv';
      abv.textContent = product.abv + (product.abv.toLowerCase().indexOf('abv') === -1 ? ' ABV' : '');
      body.appendChild(abv);
    }

    card.appendChild(body);

    var instore = (product.retail_instore || '').trim();
    var kit = (product.retail_kit || '').trim();
    if (instore || kit) {
      card.appendChild(buildLabelPriceFooter(product));
    }

    var reserveWrap = document.createElement('div');
    reserveWrap.className = 'reserve-link';
    var productKey = getProductKey(product);
    renderFeaturedReserveControl(reserveWrap, product, productKey);
    card.appendChild(reserveWrap);

    return card;
  }

  function buildFeaturedDefaultCard(product) {
    var card = document.createElement('div');
    card.className = 'product-card';
    if (product.sku) {
      card.setAttribute('data-sku', product.sku);
    }

    var header = document.createElement('div');
    header.className = 'product-card-header';

    var cardBrand = document.createElement('p');
    cardBrand.className = 'product-brand';
    cardBrand.textContent = product.brand || '';

    if (product.manufacturer) {
      var cardProducer = document.createElement('p');
      cardProducer.className = 'product-producer';
      cardProducer.textContent = product.manufacturer;
      header.appendChild(cardProducer);
    }
    header.appendChild(cardBrand);

    var cardName = document.createElement('h4');
    cardName.textContent = product.name || '';
    header.appendChild(cardName);
    card.appendChild(header);

    var batchSize = (product['batch_size_(l)'] || product.batch_size_liters || '').trim();
    if (product.subcategory || product.time || batchSize) {
      var detailRow = document.createElement('div');
      detailRow.className = 'product-detail-row';
      var details = [];
      if (product.subcategory) details.push(product.subcategory);
      if (product.time) details.push(product.time);
      if (batchSize) details.push(batchSize + 'L');
      for (var d = 0; d < details.length; d++) {
        if (d > 0) {
          var sep = document.createElement('span');
          sep.className = 'detail-sep';
          sep.textContent = '\u00b7';
          detailRow.appendChild(sep);
        }
        var detailSpan = document.createElement('span');
        detailSpan.textContent = details[d];
        detailRow.appendChild(detailSpan);
      }
      card.appendChild(detailRow);
    }

    if (product.tasting_notes) {
      var notesWrap = document.createElement('div');
      notesWrap.className = 'product-notes';

      var notesToggle = document.createElement('button');
      notesToggle.type = 'button';
      notesToggle.className = 'product-notes-toggle';
      notesToggle.setAttribute('aria-expanded', 'false');
      notesToggle.innerHTML = 'More Information <span class="product-notes-chevron">&#9660;</span>';

      var notesBody = document.createElement('div');
      notesBody.className = 'product-notes-body';

      if (product.sku) {
        var imageCol = document.createElement('div');
        imageCol.className = 'product-notes-image';
        var img = document.createElement('img');
        setResponsiveImg(img, product.sku);
        img.alt = product.name || 'Product image';
        img.loading = 'lazy';
        img.onerror = function() { this.parentElement.remove(); };
        imageCol.appendChild(img);
        notesBody.appendChild(imageCol);
      }

      var textCol = document.createElement('div');
      textCol.className = 'product-notes-text';
      var notesP = document.createElement('p');
      notesP.textContent = product.tasting_notes;
      textCol.appendChild(notesP);
      notesBody.appendChild(textCol);

      notesToggle.addEventListener('click', function (wrap, toggle) {
        return function () {
          var isOpen = wrap.classList.toggle('open');
          toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        };
      }(notesWrap, notesToggle));

      notesWrap.appendChild(notesToggle);
      notesWrap.appendChild(notesBody);
      card.appendChild(notesWrap);
    }

    var discount = parseFloat(product.discount) || 0;

    if (discount > 0) {
      var badge = document.createElement('span');
      badge.className = 'product-discount-badge';
      badge.textContent = Math.round(discount) + '% OFF';
      card.appendChild(badge);
    }

    var pricingFrom = (product.pricing_from || '').trim().toUpperCase() === 'TRUE';
    var plusSign = pricingFrom ? '+' : '';
    var instore = (product.retail_instore || '').trim();
    var kit = (product.retail_kit || '').trim();
    if (instore || kit) {
      var priceRow = document.createElement('div');
      priceRow.className = 'product-prices';
      if (instore) {
        var instoreBox = document.createElement('div');
        instoreBox.className = 'product-price-box';
        if (discount > 0) {
          var instoreNum = parseFloat(instore.replace(/[^0-9.]/g, ''));
          var instoreSale = formatCurrency(instoreNum * (1 - discount / 100));
          instoreBox.innerHTML = '<span class="product-price-label">Ferment in store</span><span class="product-price-original">' + formatCurrency(instore) + '</span><span class="product-price-value">' + instoreSale + plusSign + '</span>';
        } else {
          instoreBox.innerHTML = '<span class="product-price-label">Ferment in store</span><span class="product-price-value">' + formatCurrency(instore) + plusSign + '</span>';
        }
        priceRow.appendChild(instoreBox);
      }
      if (kit) {
        var kitBox = document.createElement('div');
        kitBox.className = 'product-price-box';
        if (discount > 0) {
          var kitNum = parseFloat(kit.replace(/[^0-9.]/g, ''));
          var kitSale = formatCurrency(kitNum * (1 - discount / 100));
          kitBox.innerHTML = '<span class="product-price-label">Kit only</span><span class="product-price-original">' + formatCurrency(kit) + '</span><span class="product-price-value">' + kitSale + plusSign + '</span>';
        } else {
          kitBox.innerHTML = '<span class="product-price-label">Kit only</span><span class="product-price-value">' + formatCurrency(kit) + plusSign + '</span>';
        }
        priceRow.appendChild(kitBox);
      }
      card.appendChild(priceRow);
    }

    // Reserve button
    var reserveWrap = document.createElement('div');
    reserveWrap.className = 'product-reserve-wrap';
    var productKey = getProductKey(product);
    renderFeaturedReserveControl(reserveWrap, product, productKey);
    card.appendChild(reserveWrap);

    return card;
  }

  function renderFeaturedReserveControl(container, product, productKey) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'product-reserve-btn';
    btn.textContent = 'Reserve';

    btn.addEventListener('click', function () {
      // Add to reservation and navigate to products page
      if (!isReserved(productKey)) {
        setReservationQty(product, 1);
      }
      // Navigate to products page with SKU to scroll to product
      window.location.href = 'products.html?sku=' + encodeURIComponent(product.sku);
    });

    container.appendChild(btn);
  }
}
// KIT_CATEGORIES is defined in js/lib/constants.js (prepended to the concat pipeline).
// Node test env fallback — when this module is loaded in isolation via require():
if (typeof KIT_CATEGORIES === 'undefined' && typeof require !== 'undefined') {
  var KIT_CATEGORIES = require('../lib/constants').KIT_CATEGORIES;
}

/**
 * Flatten Zoho custom_fields array onto a target object.
 * Guards against prototype-pollution attacks (T-30-05-PP):
 * labels that normalise to __proto__, constructor, or prototype are skipped.
 * Same guard pattern used in js/modules/17-search-overlay.js:176.
 *
 * @param {Object} obj - Target object to flatten onto (mutated in place).
 * @param {Array}  customFields - Array of { label, value } objects from Zoho.
 */
function flattenCustomFields(obj, customFields) {
  if (!customFields || !customFields.length) return;
  customFields.forEach(function (cf) {
    var key = (cf.label || '').toLowerCase().replace(/\s+/g, '_');
    if (!key) return;
    // Prototype-pollution guard — skip dangerous keys (T-30-05-PP)
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') return;
    if (cf.value !== undefined && cf.value !== null) {
      obj[key] = String(cf.value);
    }
  });
}

/**
 * Test whether a product's resolved category matches a category filter.
 * When categoryFilter is falsy, reproduces the pre-existing "any kit category"
 * test used by loadProducts(). When categoryFilter is truthy, it must both be
 * a recognised KIT_CATEGORIES value AND be present in the product's resolved
 * category string.
 *
 * @param {Object} obj - Product-like object (category / _zoho_category / type).
 * @param {String} [categoryFilter] - e.g. 'wine' or 'beer'; falsy = match any kit category.
 * @returns {Boolean}
 */
function matchesKitCategory(obj, categoryFilter) {
  if (!obj) return false;
  var cat = (obj.category || obj._zoho_category || obj.type || '').toLowerCase();
  if (!cat) return false;
  if (categoryFilter) {
    var target = categoryFilter.toLowerCase();
    return KIT_CATEGORIES.indexOf(target) !== -1 && cat.indexOf(target) !== -1;
  }
  return KIT_CATEGORIES.some(function (kc) { return cat.indexOf(kc) !== -1; });
}

/**
 * Build the "Join the Waitlist" CTA node used by beer kit cards in place of
 * the wine cart controls (D-12 — beer is booked-ahead only, no cart path).
 * Deliberately does NOT carry the product-reserve-wrap class: that class is
 * walked by refreshAllReserveControls() (js/modules/11-cart.js) which expects
 * an _reserveRenderer, and this link has no cart state to refresh.
 *
 * @param {Document} [doc] - Optional document to build against (tests pass a jsdom document).
 * @returns {HTMLElement} A div.reserve-link wrapping a single a.btn anchor.
 */
function buildWaitlistCtaLink(doc) {
  var d = doc || (typeof document !== 'undefined' ? document : null);
  var wrap = d.createElement('div');
  wrap.className = 'reserve-link';

  var isBeerPage = false;
  if (d && d.body) {
    isBeerPage = d.body.getAttribute('data-page') === 'beer';
  }

  var link = d.createElement('a');
  link.className = 'btn';
  link.href = isBeerPage ? '#waitlist' : 'beer.html#waitlist';
  link.textContent = 'Join the Waitlist';

  wrap.appendChild(link);
  return wrap;
}

/**
 * Sort a filter row's unique values into their per-field domain order.
 * Pure function — no DOM, no closure state — so it can be shared by both
 * loadProducts()'s per-category call list and tested in isolation.
 *
 * @param {String} field - The product field the filter row is built from (e.g. 'subcategory', 'abv', 'time').
 * @param {Array} values - Unique values to sort (NOT mutated — a sorted copy is returned).
 * @param {String} [categoryFilter] - Active category ('wine' | 'beer' | ''), gates the wine-only subcategory order.
 * @returns {Array} A new, sorted array.
 */
function sortFilterValues(field, values, categoryFilter) {
  var out = (values || []).slice();

  if (field === 'time' || field === 'abv') {
    out.sort(function (a, b) {
      var numA = parseFloat(a) || 0;
      var numB = parseFloat(b) || 0;
      return numA - numB;
    });
  } else if (field === 'subcategory' && categoryFilter !== 'beer') {
    var styleOrder = ['red', 'white', 'rosé', 'rose', 'fruit', 'specialty'];
    out.sort(function (a, b) {
      var aIdx = styleOrder.indexOf(a.toLowerCase());
      var bIdx = styleOrder.indexOf(b.toLowerCase());
      if (aIdx === -1) aIdx = styleOrder.length;
      if (bIdx === -1) bIdx = styleOrder.length;
      return aIdx - bIdx;
    });
  } else if (field === 'body') {
    var bodyOrder = ['light', 'light-medium', 'medium', 'medium-full', 'full'];
    out.sort(function (a, b) {
      var aIdx = bodyOrder.indexOf(a.toLowerCase());
      var bIdx = bodyOrder.indexOf(b.toLowerCase());
      if (aIdx === -1) aIdx = bodyOrder.length;
      if (bIdx === -1) bIdx = bodyOrder.length;
      return aIdx - bIdx;
    });
  } else if (field === 'sweetness') {
    var sweetOrder = ['dry', 'off-dry', 'semi-sweet', 'sweet'];
    out.sort(function (a, b) {
      var aIdx = sweetOrder.indexOf(a.toLowerCase());
      var bIdx = sweetOrder.indexOf(b.toLowerCase());
      if (aIdx === -1) aIdx = sweetOrder.length;
      if (bIdx === -1) bIdx = sweetOrder.length;
      return aIdx - bIdx;
    });
  } else {
    out.sort();
  }

  return out;
}

/**
 * Compute the display string for a recipe's price slot (D-07).
 * Reads only `recipe.price` / `recipe.price_from` — the public payload never
 * carries any other pricing field (ingredients, locked_price, service_fee,
 * materials_fee, computed_price, pricing_mode are all server-stripped).
 *
 * @param {Object} recipe - Public recipe payload ({price, price_from}).
 * @returns {String} The exact string to render in the price slot.
 */
// Every beer recipe brews 28 L and packages about 25 L (beer.html FAQ); the
// card shows the take-home volume beside the price.
var RECIPE_TAKE_HOME_LITRES = 25;

function recipeDisplayPrice(recipe) {
  var price = recipe && recipe.price;
  if (typeof price !== 'number' || !isFinite(price)) {
    return 'Price set when you book';
  }
  var formatted = formatCurrency(price);
  return recipe.price_from ? 'From ' + formatted : formatted;
}

/**
 * Compute the "Ready in" display strings for a recipe's fermentation figure
 * (D-05/D-07/D-09). Reads only `recipe.ferment_days` — the ONE derived
 * integer the public payload carries for this feature (D-16); the frontend
 * never sees schedule_id, template names or step data.
 *
 * Returns null (column omitted, never "0 weeks") unless ferment_days is a
 * finite number > 0 AND rounds to at least 1 week — the D-09 unusable-value
 * floor treats a sub-4-day value identically to "no schedule at all".
 *
 * @param {Object} recipe - Public recipe payload ({ferment_days}).
 * @returns {{weeks: String, start: String}|null}
 */
function fermentTimeDisplay(recipe) {
  var days = recipe && recipe.ferment_days;
  if (typeof days !== 'number' || !isFinite(days) || days <= 0) return null;
  var weeks = Math.round(days / 7);
  if (weeks < 1) return null;
  var weekWord = weeks === 1 ? 'week' : 'weeks';
  return { weeks: 'about ' + weeks + ' ' + weekWord, start: 'from brew day' };
}

/**
 * Build a public recipe card — the plain `.product-card` idiom (D-02), never
 * the `.label-wine`/`.label-beer` bottle-label idiom, so a recipe never reads
 * as a purchasable product. Built entirely with createElement/textContent —
 * never innerHTML — since recipe name/style/description are staff-authored
 * free text rendered on a public page (T-74-12).
 *
 * Reads ONLY recipe_id, name, style, description, price, price_from — the
 * public payload's field allowlist (D-07, T-74-14).
 *
 * @param {Object} recipe - Public recipe payload.
 * @param {Document} [doc] - Optional document to build against (tests pass a stub).
 * @returns {HTMLElement} div.product-card
 */
// Injects the first-party Steins & Vines mark. Isolated in its own helper so
// buildRecipeCard's body stays free of innerHTML — T-74-12's mitigation
// evidence is a grep for innerHTML inside that function, and the only value
// ever passed here is a module-level constant, never recipe data.
function appendSvLogo(d, parent) {
  if (typeof SV_LOGO_SVG === 'undefined') return;
  var logo = d.createElement('div');
  logo.className = 'sv-logo';
  logo.innerHTML = SV_LOGO_SVG;
  parent.appendChild(logo);
}

// D-09: blank/unknown -> default gold. Whitelist the key against
// BEER_CATEGORIES before getTintClass, because `.label-beer[class*="tint-"]`
// matches any tint-* and getTintClass accepts any string (threat T-89-04).
function recipeTintClass(recipe) {
  var key = recipe && typeof recipe.beer_category === 'string' ? recipe.beer_category : '';
  if (!key) return '';
  if (typeof BEER_CATEGORIES === 'undefined' || typeof getTintClass !== 'function') return '';
  for (var i = 0; i < BEER_CATEGORIES.length; i++) {
    if (BEER_CATEGORIES[i].key === key) return getTintClass({ tint: key });
  }
  return '';
}

// Recipe cards use the same bottle-label idiom as kit cards (owner UAT
// 2026-09-01) so the two blocks read as one catalogue. The recipe IS the
// ferment-in-store product, so it carries the in-store price and the waitlist
// CTA, while beer kit cards carry a kit-only price and a buy control.
function buildRecipeCard(recipe, doc) {
  var d = doc || (typeof document !== 'undefined' ? document : null);

  var card = d.createElement('div');
  var tint = recipeTintClass(recipe);
  card.className = 'label-beer' + (tint ? ' ' + tint : '');
  card.setAttribute('data-recipe-id', recipe.recipe_id);

  var body = d.createElement('div');
  body.className = 'label-body';

  appendSvLogo(d, body);

  var goldRule = d.createElement('div');
  goldRule.className = 'gold-rule';
  body.appendChild(goldRule);

  var beerName = d.createElement('div');
  beerName.className = 'beer-name';
  beerName.textContent = recipe.name;
  body.appendChild(beerName);

  if (recipe.style) {
    var sub = d.createElement('div');
    sub.className = 'subcategory';
    sub.textContent = recipe.style;
    body.appendChild(sub);
  }

  if (recipe.description) {
    var desc = d.createElement('p');
    desc.className = 'service-description';
    desc.textContent = recipe.description;
    body.appendChild(desc);
  }

  var spacer = d.createElement('div');
  spacer.className = 'notes-spacer';
  body.appendChild(spacer);

  card.appendChild(body);

  var footer = d.createElement('div');
  footer.className = 'price-footer';
  var priceCol = d.createElement('div');
  priceCol.className = 'price-col';
  var priceLabel = d.createElement('div');
  priceLabel.className = 'price-label';
  priceLabel.textContent = 'Ferment in store';
  priceCol.appendChild(priceLabel);
  var priceValue = d.createElement('div');
  priceValue.className = 'price-value';
  priceValue.textContent = recipeDisplayPrice(recipe);
  if (typeof recipe.price === 'number' && isFinite(recipe.price)) {
    var priceUnit = d.createElement('span');
    priceUnit.className = 'price-unit';
    priceUnit.textContent = ' / ' + RECIPE_TAKE_HOME_LITRES + ' L';
    priceValue.appendChild(priceUnit);
  }
  priceCol.appendChild(priceValue);
  footer.appendChild(priceCol);

  // NEW — conditional second column (D-07/D-09), createElement-only (T-74-12):
  var fermTime = fermentTimeDisplay(recipe);
  if (fermTime) {
    var timeCol = d.createElement('div');
    timeCol.className = 'price-col';
    var timeLabel = d.createElement('div');
    timeLabel.className = 'price-label';
    timeLabel.textContent = 'Ready in';
    timeCol.appendChild(timeLabel);
    var timeValue = d.createElement('div');
    timeValue.className = 'price-value ferment-time-value';
    var weeksLine = d.createElement('span');
    weeksLine.className = 'ferment-time-weeks';
    weeksLine.textContent = fermTime.weeks;
    var startLine = d.createElement('span');
    startLine.className = 'ferment-time-start';
    startLine.textContent = fermTime.start;
    timeValue.appendChild(weeksLine);
    timeValue.appendChild(startLine);
    timeCol.appendChild(timeValue);
    footer.appendChild(timeCol);
  }

  card.appendChild(footer);

  card.appendChild(buildWaitlistCtaLink(d));

  return card;
}

// Closing card for the beer recipe grid (owner request 2026-10-14): same
// bottle-label idiom as a recipe card, inviting a custom recipe, with the same
// waitlist CTA. Static copy only — createElement/textContent (T-74-12).
function buildCustomRecipeCard(doc) {
  var d = doc || (typeof document !== 'undefined' ? document : null);

  var card = d.createElement('div');
  card.className = 'label-beer label-beer--custom';
  card.setAttribute('data-custom-recipe', 'true');

  var body = d.createElement('div');
  body.className = 'label-body';
  appendSvLogo(d, body);

  var goldRule = d.createElement('div');
  goldRule.className = 'gold-rule';
  body.appendChild(goldRule);

  var name = d.createElement('div');
  name.className = 'beer-name';
  name.textContent = 'Your Own Custom Recipe';
  body.appendChild(name);

  var sub = d.createElement('div');
  sub.className = 'subcategory';
  sub.textContent = 'Brewed to your taste';
  body.appendChild(sub);

  var desc = d.createElement('p');
  desc.className = 'service-description';
  desc.textContent = 'Don’t see what you’re after? Tell us what you like to drink and we’ll work with you to build a custom recipe. Any style, your call.';
  body.appendChild(desc);

  var spacer = d.createElement('div');
  spacer.className = 'notes-spacer';
  body.appendChild(spacer);
  card.appendChild(body);

  var footer = d.createElement('div');
  footer.className = 'price-footer';
  var priceCol = d.createElement('div');
  priceCol.className = 'price-col';
  var priceLabel = d.createElement('div');
  priceLabel.className = 'price-label';
  priceLabel.textContent = 'Ferment in store';
  priceCol.appendChild(priceLabel);
  var priceValue = d.createElement('div');
  priceValue.className = 'price-value';
  priceValue.textContent = 'Priced to your recipe';
  priceCol.appendChild(priceValue);
  footer.appendChild(priceCol);
  card.appendChild(footer);

  card.appendChild(buildWaitlistCtaLink(d));
  return card;
}

/**
 * Fetch active recipes for the public recipe block (D-05). Always resolves,
 * never rejects, to either { ok: true, recipes: [...] } or { ok: false }.
 * Recipes now carry `beer_category` (Phase 89), a beer-style colour key used
 * only for card tint. It is NOT a page-routing category: recipes are still
 * routed to the beer page by the fixed category check below, and a wine recipe
 * would still need its own routing decision, not a heuristic added here.
 *
 * @param {String} categoryFilter - the active page's category ('wine' | 'beer' | '').
 * @param {String} middlewareUrl - SHEETS_CONFIG.MIDDLEWARE_URL.
 * @returns {Promise<{ok: Boolean, recipes: Array}>}
 */
function fetchActiveRecipes(categoryFilter, middlewareUrl) {
  if (!categoryFilter) return Promise.resolve({ ok: true, recipes: [] });
  if (categoryFilter !== 'beer') return Promise.resolve({ ok: true, recipes: [] });

  return fetch((middlewareUrl || '') + '/api/recipes?status=active')
    .then(function (r) {
      if (!r.ok) throw new Error('Recipes fetch failed: ' + r.status);
      return r.json();
    })
    .then(function (data) {
      return { ok: true, recipes: data.recipes || [] };
    })
    .catch(function () {
      return { ok: false };
    });
}

/**
 * Paint the recipe block (D-01/D-02/D-04). No-ops cleanly when
 * #recipe-catalog is absent (every page without a recipe block). A
 * zero-item result renders nothing at all (D-04 — no heading, no wrapper,
 * no placeholder). A failed fetch shows an inline retry scoped to this
 * container only — it must never touch #product-catalog, so a recipe
 * failure never blanks a kit block that loaded successfully.
 *
 * @param {{ok: Boolean, recipes: Array}} result - fetchActiveRecipes()'s resolution.
 * @param {Boolean} showSubCopy - append the differentiating sub-copy line;
 *   passed in rather than re-queried so the caller (which already knows
 *   whether the kit block is also rendering) controls it (D-02).
 * @param {String} categoryFilter - forwarded to the retry click handler's re-fetch.
 * @param {String} middlewareUrl - forwarded to the retry click handler's re-fetch.
 * @param {Document} [doc] - Optional document to build against (tests pass a jsdom document).
 */
function renderRecipeBlock(result, showSubCopy, categoryFilter, middlewareUrl, doc) {
  var d = doc || (typeof document !== 'undefined' ? document : null);
  var recipeEl = d.getElementById('recipe-catalog');
  if (!recipeEl) return;

  recipeEl.innerHTML = '';

  if (!result.ok) {
    var errorDiv = d.createElement('div');
    errorDiv.className = 'catalog-error';
    var errorMsg = d.createElement('p');
    errorMsg.textContent = "Couldn't load recipes right now. Check your connection and try again.";
    var retryBtn = d.createElement('button');
    retryBtn.className = 'btn-retry btn-outline';
    retryBtn.type = 'button';
    retryBtn.textContent = 'Try again';
    retryBtn.addEventListener('click', function () {
      fetchActiveRecipes(categoryFilter, middlewareUrl).then(function (r) {
        renderRecipeBlock(r, showSubCopy, categoryFilter, middlewareUrl, d);
      });
    });
    errorDiv.appendChild(errorMsg);
    errorDiv.appendChild(retryBtn);
    recipeEl.appendChild(errorDiv);
    return;
  }

  if (!result.recipes || result.recipes.length === 0) return;

  var section = d.createElement('div');
  section.className = 'catalog-section';

  var sectionHeader = d.createElement('div');
  sectionHeader.className = 'catalog-section-header';

  var heading = d.createElement('h2');
  heading.className = 'catalog-section-title';
  heading.textContent = 'Beer Recipes';
  sectionHeader.appendChild(heading);

  if (showSubCopy) {
    var note = d.createElement('p');
    note.className = 'process-note';
    note.textContent = 'Book a session and brew your own batch in our studio.';
    sectionHeader.appendChild(note);
  }

  section.appendChild(sectionHeader);

  var grid = d.createElement('div');
  // +1 for the closing custom-recipe card, which counts toward the layout.
  grid.className = 'product-grid' + (result.recipes.length + 1 <= 3 ? ' product-grid--compact' : '');
  result.recipes.forEach(function (recipe) {
    grid.appendChild(buildRecipeCard(recipe, d));
  });
  grid.appendChild(buildCustomRecipeCard(d));
  section.appendChild(grid);

  recipeEl.appendChild(section);
}

/**
 * Decide which of the two catalog blocks renders first on a category page
 * (D-03). A pure, explicit comparison — never an emergent property of array
 * order. LOCKED tie-break: kits lead on an exact count tie (at launch /beer
 * has 1 kit and 1 active recipe).
 *
 * @param {Number} kitCount - in-stock kit count.
 * @param {Number} recipeCount - active recipe count (0 on a failed fetch).
 * @returns {Array} ['kits','recipes'] or ['recipes','kits'].
 */
function orderCatalogBlocks(kitCount, recipeCount) {
  return kitCount >= recipeCount ? ['kits', 'recipes'] : ['recipes', 'kits'];
}

  // Lifted to module scope so the beer buy path is unit-testable; it uses no
// loadProducts closure state, only module-level helpers from 02/04/11.
function buildBeerCard(product, doc) {
  var d = doc || (typeof document !== 'undefined' ? document : null);
  var tint = getTintClass(product);
  var card = d.createElement('div');
  card.className = 'label-beer' + (tint ? ' ' + tint : '');
  if (product.sku) card.setAttribute('data-sku', product.sku);

  var discount = parseFloat(product.discount) || 0;
  if (discount > 0) {
    var badge = d.createElement('span');
    badge.className = 'discount-badge';
    badge.textContent = Math.round(discount) + '% OFF';
    card.appendChild(badge);
  }

  var body = d.createElement('div');
  body.className = 'label-body';

  var logo = d.createElement('div');
  logo.className = 'sv-logo';
  logo.innerHTML = SV_LOGO_SVG;
  body.appendChild(logo);

  if (product.manufacturer) {
    var producer = d.createElement('div');
    producer.className = 'producer';
    producer.textContent = product.manufacturer;
    body.appendChild(producer);
  }

  var brand = d.createElement('div');
  brand.className = 'brand';
  brand.textContent = product.brand || '';
  body.appendChild(brand);

  var goldRule = d.createElement('div');
  goldRule.className = 'gold-rule';
  body.appendChild(goldRule);

  var beerName = d.createElement('div');
  beerName.className = 'beer-name';
  beerName.textContent = product.name || '';
  body.appendChild(beerName);

  if (product.subcategory) {
    var sub = d.createElement('div');
    sub.className = 'subcategory';
    sub.textContent = product.subcategory;
    body.appendChild(sub);
  }

  var bBatchSize = (product['batch_size_(l)'] || product.batch_size_liters || '').trim();
  if (product.time || bBatchSize) {
    var timeRow = d.createElement('div');
    timeRow.className = 'time';
    var timeParts = [];
    if (product.time) timeParts.push(product.time);
    if (bBatchSize) timeParts.push(bBatchSize + 'L');
    timeRow.textContent = timeParts.join(' \u00b7 ');
    body.appendChild(timeRow);
  }

  if (product.abv) {
    var abv = d.createElement('div');
    abv.className = 'abv';
    abv.textContent = product.abv + (product.abv.toLowerCase().indexOf('abv') === -1 ? ' ABV' : '');
    body.appendChild(abv);
  }

  if (product.tasting_notes || product.sku) {
    body.appendChild(buildLabelNotesToggle(product));
  }

  var spacer = d.createElement('div');
  spacer.className = 'notes-spacer';
  body.appendChild(spacer);

  card.appendChild(body);

  if (product.sku) card.appendChild(buildProductLinkBtn(product.sku));

  var kit = (product.retail_kit || '').trim();
  if (kit) {
    card.appendChild(buildLabelPriceFooter(product, { kitOnly: true }));
  }

  // D-12 (revised 2026-09-01, owner UAT): beer kits ARE purchasable, but as a
  // take-home kit only. There is deliberately no Reserve/ferment-in-store
  // control here — that experience is booked through the recipe waitlist, so
  // only the kit-buy path is offered.
  var beerProductKey = getProductKey(product);
  var beerKitBuyWrap = d.createElement('div');
  beerKitBuyWrap.className = 'reserve-link product-reserve-wrap';
  beerKitBuyWrap._reserveProduct = product;
  beerKitBuyWrap._reserveKey = beerProductKey;
  beerKitBuyWrap._reserveRenderer = renderKitBuyControl;
  renderKitBuyControl(beerKitBuyWrap, product);
  card.appendChild(beerKitBuyWrap);

  return card;
}

function loadProducts(categoryFilter) {
  var _categoryFilter = (categoryFilter || '').toLowerCase();
  var allProducts = [];
  var _kitsFuse = null;
  var userHasSorted = false;
  var activeFilters = { type: [], brand: [], manufacturer: [], subcategory: [], time: [], body: [], oak: [], sweetness: [], abv: [] };
  var saleFilterActive = false;
  // D-02 kit sub-copy, set once the recipe/kit join (below) knows whether
  // both blocks are rendering on this page — read by renderCatalog/renderSection.
  var _kitSubCopy = null;

  var middlewareUrl = (typeof SHEETS_CONFIG !== 'undefined' && SHEETS_CONFIG.MIDDLEWARE_URL)
    ? SHEETS_CONFIG.MIDDLEWARE_URL : '';

  // D-05/D-01: start the recipe fetch alongside the kit fetch below (not
  // sequentially after it) so neither block waits on the other unnecessarily.
  // Resolves synchronously-empty for every unscoped/wine caller (D-01
  // Pitfall 2 — recipes have no category field, routed to beer only).
  var recipePromise = fetchActiveRecipes(_categoryFilter, middlewareUrl);

  // Fallback: load kit products from the committed Zoho snapshot file.
  // This replaces the old Google Sheets published CSV fallback.
  // The snapshot is generated by: npm run snapshot (calls export-snapshot.js).
  function loadFromSnapshot() {
    return fetch('/content/zoho-snapshot.json')
      .then(function (r) {
        if (!r.ok) throw new Error('Snapshot fetch failed: ' + r.status);
        return r.json();
      })
      .then(function (snap) {
        return (snap.products || []);
      });
  }

  var MW_CACHE_KEY = 'sv-products-mw';
  var MW_CACHE_TS_KEY = 'sv-products-mw-ts';
  var MW_CACHE_TTL = 30 * 60 * 1000;

  function getCachedMW() {
    try {
      var data = localStorage.getItem(MW_CACHE_KEY);
      var ts = parseInt(localStorage.getItem(MW_CACHE_TS_KEY), 10) || 0;
      if (data) return { data: JSON.parse(data), fresh: (Date.now() - ts) < MW_CACHE_TTL };
    } catch (e) {}
    return null;
  }

  function setCachedMW(items) {
    if (!items || !items.length) return; // don't cache empty results — fallback to snapshot instead
    try {
      localStorage.setItem(MW_CACHE_KEY, JSON.stringify(items));
      localStorage.setItem(MW_CACHE_TS_KEY, String(Date.now()));
    } catch (e) {}
  }

  function fetchFromMiddleware() {
    return fetch(middlewareUrl + '/api/products')
      .then(function (r) {
        if (!r.ok) throw new Error('Middleware returned ' + r.status);
        return r.json();
      })
      .then(function (data) {
        var items = data.items || [];
        return items.map(function (z) {
          // Map middleware shaped response fields (handles both pre-shaped cache and raw Zoho)
          var obj = {
            name: z.name || '',
            sku: z.sku || '',
            brand: z.brand || '',
            stock: z.stock || (z.stock_on_hand != null ? String(z.stock_on_hand) : '0'), // eslint-disable-line eqeqeq -- intentional loose equality to match both null and undefined
            description: z.description || '',
            discount: z.discount != null ? String(z.discount) : '0', // eslint-disable-line eqeqeq -- intentional loose equality to match both null and undefined
            _zoho_category: z._zoho_category || z.category_name || '',
            zoho_item_id: z.item_id || '',
            tax_percentage: z.tax_percentage != null ? z.tax_percentage : 0, // eslint-disable-line eqeqeq -- intentional loose equality to match both null and undefined
            tax_name: z.tax_name || '',
            type: z.type || '',
            subcategory: z.subcategory || '',
            tasting_notes: z.tasting_notes || '',
            favorite: z.favorite || '',
            abv: z.abv || '',
            time: z.time || '',
            millable: z.millable || '',
            retail_kit: z.retail_kit || '',
            retail_instore: z.retail_instore || '',
            manufacturer: z.manufacturer || ''
          };
          // Flatten custom fields if present (raw Zoho response — overrides top-level fields)
          flattenCustomFields(obj, z.custom_fields);
          // Derive prices from rate only if not already set
          if (z.rate != null) { // eslint-disable-line eqeqeq -- intentional loose equality to match both null and undefined
            var rateNum = parseFloat(z.rate);
            if (!obj.retail_kit) {
              obj.retail_kit = '$' + rateNum.toFixed(2);
            }
            if (!obj.retail_instore) {
              obj.retail_instore = '$' + (rateNum + 50).toFixed(2);
            }
          }
          return obj;
        }).filter(function (obj) {
          // Exclude items with Type = Ingredient or Service
          var t = (obj.type || '').toLowerCase();
          if (t === 'ingredient' || t === 'service') return false;
          // Keep every kit category (wine, beer, cider, seltzer). This list is
          // what setCachedMW() writes to the shared `sv-products-mw` key, so it
          // must NOT be scoped to _categoryFilter: a beer-only cache written by
          // beer.html would leave wine.html (and every other reader) with no
          // kits for the 30-minute TTL. The page-level scope is applied once,
          // after loadFromMiddleware()/loadFromSnapshot() resolve, below.
          return matchesKitCategory(obj, '');
        });
      });
  }

  function loadFromMiddleware() {
    var cached = getCachedMW();

    if (cached && cached.data && cached.data.length > 0) {
      var promise = Promise.resolve(cached.data);
      if (!cached.fresh) {
        fetchFromMiddleware().then(setCachedMW).catch(function () {});
      }
      return promise;
    }

    return fetchFromMiddleware().then(function (items) {
      setCachedMW(items);
      return items;
    });
  }

  // Show skeleton loading on first load
  var catalog = document.getElementById('product-catalog');
  if (catalog) {
    showCatalogSkeletons(catalog, 6);
  }

  var recipeEl = document.getElementById('recipe-catalog');
  if (_categoryFilter && recipeEl) {
    showCatalogSkeletons(recipeEl, 2);
  }

  var _usedSnapshotFallback = false;
  var dataPromise = middlewareUrl
    ? loadFromMiddleware().catch(function () {
        _usedSnapshotFallback = true;
        return loadFromSnapshot();
      })
    : loadFromSnapshot();

  dataPromise
    .then(function (items) {
      // Filter out non-kit items that may have leaked from middleware
      items = items.filter(function (obj) {
        var t = (obj.type || '').toLowerCase();
        if (t === 'ingredient' || t === 'service') return false;
        return matchesKitCategory(obj, _categoryFilter);
      });
      items.forEach(function (obj) {
        obj._item_type = 'kit';
        if ((obj.favorite || '').toLowerCase() === 'true') {
          obj._favRand = Math.random();
        }
        allProducts.push(obj);
      });

      if (typeof Fuse !== 'undefined') {
        _kitsFuse = new Fuse(allProducts, {
          keys: ['name', 'brand', 'manufacturer', 'subcategory', 'tasting_notes'],
          threshold: 0.35,
          minMatchCharLength: 2,
          ignoreLocation: true
        });
      }

      if (_categoryFilter === 'beer') {
        // D-13: beer only builds Style + ABV — no Brand/Producer/Time/Body/Oak/Sweetness/Sale.
        buildFilterRow('filter-subcategory', 'subcategory', 'Style:');
        buildFilterRow('filter-abv', 'abv', 'ABV:');
      } else {
        if (_categoryFilter === 'wine') {
          // The page is already wine-scoped, so a Type row could only ever
          // offer "All" and "Wine" — hide it rather than spend a row on it.
          var typeRow = document.getElementById('filter-type');
          if (typeRow) typeRow.classList.add('hidden');
        } else {
          buildFilterRow('filter-type', 'type', 'Type:');
        }
        buildFilterRow('filter-brand', 'brand', 'Brand:');
        buildFilterRow('filter-manufacturer', 'manufacturer', 'Producer:');
        buildFilterRow('filter-subcategory', 'subcategory', 'Style:');
        buildFilterRow('filter-time', 'time', 'Production Time:');
        buildFilterRow('filter-body', 'body', 'Body:');
        buildFilterRow('filter-oak', 'oak', 'Oak:');
        buildFilterRow('filter-sweetness', 'sweetness', 'Sweetness:');
        buildSaleFilter();
      }
      // D-03/D-10: commit both blocks in a single paint. Neither block paints
      // until both fetches settle, so the final order never reflows (recipes
      // may resolve before or after the kit data above — recipePromise was
      // started alongside the kit fetch, not after it).
      recipePromise.then(function (recipeResult) {
        var kitCount = allProducts.filter(function (r) { return getAvailable(r) > 0; }).length;
        // A failed recipe fetch is treated as recipeCount === 0 for both the
        // D-03 ordering rule and the D-02 sub-copy differentiation rule.
        var effectiveRecipeCount = recipeResult.ok ? recipeResult.recipes.length : 0;
        var bothBlocksRender = kitCount > 0 && effectiveRecipeCount > 0;

        var order = orderCatalogBlocks(kitCount, effectiveRecipeCount);
        var catalogBlocks = document.getElementById('catalog-blocks');
        var productEl = document.getElementById('product-catalog');
        var recipeCatalogEl = document.getElementById('recipe-catalog');
        if (catalogBlocks && productEl && recipeCatalogEl && order[0] === 'recipes') {
          catalogBlocks.insertBefore(recipeCatalogEl, productEl);
        }

        _kitSubCopy = bothBlocksRender ? 'Take a kit home to ferment yourself.' : null;
        renderRecipeBlock(recipeResult, bothBlocksRender, _categoryFilter, middlewareUrl);

        // Only render kits if the kits tab is still active (guards against the
        // ?tab=ingredients URL param switching away before this async chain resolves)
        if (_activeCartTab === 'kits') applyFilters();
      });


      // Refresh button — clears middleware cache and reloads products (only once)
      if (!document.querySelector('#catalog-controls-kits .catalog-refresh-btn')) {
        var refreshBtn = document.createElement('button');
        refreshBtn.className = 'catalog-refresh-btn';
        refreshBtn.type = 'button';
        refreshBtn.title = 'Refresh products';
        refreshBtn.setAttribute('aria-label', 'Refresh products');
        refreshBtn.innerHTML = '&#8635;';
        refreshBtn.addEventListener('click', function () {
          try {
            localStorage.removeItem(MW_CACHE_KEY);
            localStorage.removeItem(MW_CACHE_TS_KEY);
          } catch(e) {}
          loadProducts();
        });
        var kitsViewToggle = document.querySelector('#catalog-controls-kits .catalog-view-toggle');
        if (kitsViewToggle) { kitsViewToggle.parentNode.insertBefore(refreshBtn, kitsViewToggle.nextSibling); }
      }

      // Check for SKU parameter and scroll to product (from homepage featured)
      var urlParams = new URLSearchParams(window.location.search);
      var targetSku = urlParams.get('sku');
      if (targetSku) {
        var scrollAttempts = 0;
        function tryScrollToProduct() {
          var targetCard = document.querySelector('[data-sku="' + targetSku + '"]');
          if (targetCard) {
            targetCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
            targetCard.classList.add('highlight');
            setTimeout(function () { targetCard.classList.remove('highlight'); }, 2000);
          } else if (scrollAttempts < 10) {
            scrollAttempts++;
            setTimeout(tryScrollToProduct, 100);
          } else {
            // SKU not found in current tab — try switching to ingredients
            var ingTab = document.querySelector('.product-tab-btn[data-product-tab="ingredients"]');
            if (ingTab && !ingTab.classList.contains('active')) {
              ingTab.click();
              var ingAttempts = 0;
              function tryScrollIngredient() {
                var card = document.querySelector('[data-sku="' + targetSku + '"]');
                if (card) {
                  card.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  card.classList.add('highlight');
                  setTimeout(function () { card.classList.remove('highlight'); }, 2000);
                } else if (ingAttempts < 10) {
                  ingAttempts++;
                  setTimeout(tryScrollIngredient, 100);
                }
              }
              setTimeout(tryScrollIngredient, 50);
            }
          }
        }
        setTimeout(tryScrollToProduct, 50);
      }

      // Expose so tab switcher can re-trigger kits rendering
      applyKitsFilters = applyFilters;

      var searchInput = document.getElementById('catalog-search');
      if (searchInput) {
        var searchTimer;
        searchInput.addEventListener('input', function () {
          clearTimeout(searchTimer);
          searchTimer = setTimeout(applyFilters, 180);
        });
      }

      var sortSelect = document.getElementById('catalog-sort');
      if (sortSelect) {
        sortSelect.addEventListener('change', function () {
          userHasSorted = true;
          applyFilters();
        });
      }

      var toggleBtn = document.getElementById('catalog-toggle');
      var collapsible = document.getElementById('catalog-collapsible');
      if (toggleBtn && collapsible) {
        toggleBtn.addEventListener('click', function () {
          var expanded = toggleBtn.getAttribute('aria-expanded') === 'true';
          toggleBtn.setAttribute('aria-expanded', String(!expanded));
          collapsible.classList.toggle('open');
        });
      }
    })
    .catch(function () {
      // Both middleware and snapshot failed — show error state with retry
      var catalogEl = document.getElementById('product-catalog');
      if (catalogEl) {
        catalogEl.innerHTML = '';
        var errorDiv = document.createElement('div');
        errorDiv.className = 'catalog-error';
        var errorMsg = document.createElement('p');
        errorMsg.textContent = "Couldn't load products. Check your connection and try again.";
        var retryBtn = document.createElement('button');
        retryBtn.className = 'btn-retry btn-outline';
        retryBtn.type = 'button';
        retryBtn.textContent = 'Try again';
        retryBtn.addEventListener('click', function () {
          loadProducts();
        });
        errorDiv.appendChild(errorMsg);
        errorDiv.appendChild(retryBtn);
        catalogEl.appendChild(errorDiv);
      }
    });

  function buildFilterRow(containerId, field, label) {
    var container = document.getElementById(containerId);
    if (!container) return;

    var labelSpan = document.createElement('span');
    labelSpan.className = 'catalog-filter-label';
    labelSpan.textContent = label;
    container.appendChild(labelSpan);

    var uniqueValues = [];
    allProducts.forEach(function (r) {
      var val = r[field] || '';
      if (val && uniqueValues.indexOf(val) === -1) {
        uniqueValues.push(val);
      }
    });

    uniqueValues = sortFilterValues(field, uniqueValues, _categoryFilter);

    if (uniqueValues.length === 0) {
      container.classList.add('hidden');
      return;
    }

    var allBtn = createFilterButton('All', containerId, field);
    allBtn.classList.add('active');
    container.appendChild(allBtn);

    uniqueValues.forEach(function (val) {
      var count = allProducts.filter(function (p) { return p[field] === val; }).length;
      container.appendChild(createFilterButton(val, containerId, field, count));
    });
  }

  function buildSaleFilter() {
    var hasSaleProducts = allProducts.some(function (p) {
      return parseFloat(p.discount) > 0;
    });
    var container = document.getElementById('filter-sale');
    if (!container || !hasSaleProducts) {
      if (container) container.classList.add('hidden');
      return;
    }
    var labelSpan = document.createElement('span');
    labelSpan.className = 'catalog-filter-label';
    labelSpan.textContent = 'Sale:';
    container.appendChild(labelSpan);

    var btn = document.createElement('button');
    btn.className = 'catalog-filter-btn';
    btn.type = 'button';
    btn.textContent = 'On Sale';
    btn.addEventListener('click', function () {
      saleFilterActive = !saleFilterActive;
      btn.classList.toggle('active', saleFilterActive);
      applyFilters();
    });
    container.appendChild(btn);
  }

  function createFilterButton(label, containerId, field, count) {
    var btn = document.createElement('button');
    btn.className = 'catalog-filter-btn';
    btn.type = 'button';
    btn.setAttribute('data-field', field);
    btn.setAttribute('data-value', label);
    var labelNode = document.createTextNode(label);
    btn.appendChild(labelNode);
    if (count !== undefined && label !== 'All') {
      var countBadge = document.createElement('span');
      countBadge.className = 'filter-btn-count';
      countBadge.textContent = String(count);
      btn.appendChild(countBadge);
    }
    btn.addEventListener('click', function () {
      if (label === 'All') {
        activeFilters[field] = [];
      } else {
        var idx = activeFilters[field].indexOf(label);
        if (idx !== -1) {
          activeFilters[field].splice(idx, 1);
        } else {
          activeFilters[field].push(label);
        }
      }
      var container = document.getElementById(containerId);
      var buttons = container.querySelectorAll('.catalog-filter-btn');
      buttons.forEach(function (b) { b.classList.remove('active'); });
      if (activeFilters[field].length === 0) {
        container.querySelector('[data-value="All"]').classList.add('active');
      } else {
        buttons.forEach(function (b) {
          if (activeFilters[field].indexOf(b.getAttribute('data-value')) !== -1) {
            b.classList.add('active');
          }
        });
      }
      applyFilters();
      updateFilterAvailability();
    });
    return btn;
  }

  function matchesFilters(product, excludeField) {
    var fields = ['type', 'brand', 'manufacturer', 'subcategory', 'time', 'body', 'oak', 'sweetness', 'abv'];
    for (var i = 0; i < fields.length; i++) {
      var f = fields[i];
      if (f === excludeField) continue;
      if (activeFilters[f].length > 0 && activeFilters[f].indexOf(product[f]) === -1) return false;
    }
    return true;
  }

  function updateFilterAvailability() {
    var fields = ['type', 'brand', 'manufacturer', 'subcategory', 'time', 'body', 'oak', 'sweetness', 'abv'];
    fields.forEach(function (field) {
      var containerId = 'filter-' + (field === 'subcategory' ? 'subcategory' : field);
      var container = document.getElementById(containerId);
      if (!container) return;
      var buttons = container.querySelectorAll('.catalog-filter-btn');
      buttons.forEach(function (btn) {
        var val = btn.getAttribute('data-value');
        if (val === 'All') return;
        var hasResults = allProducts.some(function (p) {
          return p[field] === val && matchesFilters(p, field);
        });
        if (hasResults) {
          btn.classList.remove('disabled');
          btn.disabled = false;
        } else {
          btn.classList.add('disabled');
          btn.disabled = true;
          btn.classList.remove('active');
          var idx = activeFilters[field].indexOf(val);
          if (idx !== -1) activeFilters[field].splice(idx, 1);
        }
      });
    });
  }

  function parsePrice(product) {
    var val = product.retail_instore || product.retail_kit || '0';
    return parseFloat(val.replace('$', '')) || 0;
  }

  function parseTimeValue(str) {
    var match = (str || '').match(/(\d+)/);
    return match ? parseInt(match[1], 10) : 0;
  }

  function applyFilters() {
    var searchInput = document.getElementById('catalog-search');
    var query = searchInput ? searchInput.value.trim() : '';

    var _kitsFuseSet = null;
    if (query && _kitsFuse) {
      var fuseResults = _kitsFuse.search(query);
      _kitsFuseSet = new Set(fuseResults.map(function (r) { return r.item; }));
    }

    var filtered = allProducts.filter(function (r) {
      if (activeFilters.type.length > 0 && activeFilters.type.indexOf(r.type) === -1) return false;
      if (activeFilters.brand.length > 0 && activeFilters.brand.indexOf(r.brand) === -1) return false;
      if (activeFilters.manufacturer.length > 0 && activeFilters.manufacturer.indexOf(r.manufacturer) === -1) return false;
      if (activeFilters.subcategory.length > 0 && activeFilters.subcategory.indexOf(r.subcategory) === -1) return false;
      if (activeFilters.time.length > 0 && activeFilters.time.indexOf(r.time) === -1) return false;
      if (activeFilters.body.length > 0 && activeFilters.body.indexOf(r.body) === -1) return false;
      if (activeFilters.oak.length > 0 && activeFilters.oak.indexOf(r.oak) === -1) return false;
      if (activeFilters.sweetness.length > 0 && activeFilters.sweetness.indexOf(r.sweetness) === -1) return false;
      if (activeFilters.abv.length > 0 && activeFilters.abv.indexOf(r.abv) === -1) return false;
      if (saleFilterActive && !(parseFloat(r.discount) > 0)) return false;
      if (!query) return true;
      if (_kitsFuse) return _kitsFuseSet.has(r);
      var name = (r.name || '').toLowerCase();
      var sub = (r.subcategory || '').toLowerCase();
      var notes = (r.tasting_notes || '').toLowerCase();
      var brand = (r.brand || '').toLowerCase();
      return name.indexOf(query) !== -1 || sub.indexOf(query) !== -1 || notes.indexOf(query) !== -1 || brand.indexOf(query) !== -1;
    });

    var sortSelect = document.getElementById('catalog-sort');
    var sortVal = sortSelect ? sortSelect.value : 'name-asc';

    filtered.sort(function (a, b) {
      if (!userHasSorted) {
        var favA = (a.favorite || '').toLowerCase() === 'true' ? 0 : 1;
        var favB = (b.favorite || '').toLowerCase() === 'true' ? 0 : 1;
        if (favA !== favB) return favA - favB;
        if (favA === 0 && favB === 0) return (a._favRand || 0) - (b._favRand || 0);
      }

      switch (sortVal) {
        case 'name-asc':
          return (a.name || '').localeCompare(b.name || '');
        case 'name-desc':
          return (b.name || '').localeCompare(a.name || '');
        case 'brand-asc':
          return (a.brand || '').localeCompare(b.brand || '');
        case 'brand-desc':
          return (b.brand || '').localeCompare(a.brand || '');
        case 'style-asc':
          return (a.subcategory || '').localeCompare(b.subcategory || '');
        case 'style-desc':
          return (b.subcategory || '').localeCompare(a.subcategory || '');
        case 'price-asc':
          return parsePrice(a) - parsePrice(b);
        case 'price-desc':
          return parsePrice(b) - parsePrice(a);
        case 'time-asc':
          return parseTimeValue(a.time) - parseTimeValue(b.time);
        case 'time-desc':
          return parseTimeValue(b.time) - parseTimeValue(a.time);
        case 'reserved-desc':
          return getReservedQty(getProductKey(b)) - getReservedQty(getProductKey(a));
        case 'reserved-asc':
          return getReservedQty(getProductKey(a)) - getReservedQty(getProductKey(b));
        default:
          return 0;
      }
    });

    renderCatalog(filtered);
    updateFilterSummary();
    var filterStatus = document.getElementById('filter-status');
    if (filterStatus) {
      filterStatus.textContent = ''; // clear first to ensure screen reader re-announcement
      filterStatus.textContent = 'Showing ' + filtered.length + ' product' + (filtered.length !== 1 ? 's' : '');
    }
  }

  var filterLabels = { type: 'Type', brand: 'Brand', subcategory: 'Style', time: 'Time', body: 'Body', oak: 'Oak', sweetness: 'Sweetness' };

  function updateFilterSummary() {
    var summary = document.getElementById('filter-summary');
    if (!summary) return;
    summary.innerHTML = '';
    var hasAny = false;
    var fields = Object.keys(activeFilters);
    fields.forEach(function (field) {
      activeFilters[field].forEach(function (val) {
        hasAny = true;
        var chip = document.createElement('button');
        chip.className = 'filter-chip';
        chip.type = 'button';
        var chipLabel = document.createTextNode((filterLabels[field] || field) + ': ' + val + ' ');
        var chipX = document.createElement('span');
        chipX.className = 'chip-x';
        chipX.textContent = '\u00d7';
        chip.appendChild(chipLabel);
        chip.appendChild(chipX);
        chip.addEventListener('click', function () {
          var idx = activeFilters[field].indexOf(val);
          if (idx !== -1) activeFilters[field].splice(idx, 1);
          // Sync the filter button UI
          var containerId = 'filter-' + field;
          var container = document.getElementById(containerId);
          if (container) {
            var buttons = container.querySelectorAll('.catalog-filter-btn');
            buttons.forEach(function (b) {
              if (b.getAttribute('data-value') === val) b.classList.remove('active');
              if (b.getAttribute('data-value') === 'All' && activeFilters[field].length === 0) b.classList.add('active');
            });
          }
          applyFilters();
          updateFilterAvailability();
        });
        summary.appendChild(chip);
      });
    });
    if (saleFilterActive) {
      hasAny = true;
      var saleChip = document.createElement('button');
      saleChip.className = 'filter-chip';
      saleChip.type = 'button';
      saleChip.innerHTML = 'On Sale <span class="chip-x">&times;</span>';
      saleChip.addEventListener('click', function () {
        saleFilterActive = false;
        var saleBtn = document.querySelector('#filter-sale .catalog-filter-btn');
        if (saleBtn) saleBtn.classList.remove('active');
        applyFilters();
      });
      summary.appendChild(saleChip);
    }
    if (hasAny) {
      var clearBtn = document.createElement('button');
      clearBtn.className = 'filter-chip filter-chip--clear';
      clearBtn.type = 'button';
      clearBtn.textContent = 'Clear all';
      clearBtn.addEventListener('click', function () {
        Object.keys(activeFilters).forEach(function (f) { activeFilters[f] = []; });
        saleFilterActive = false;
        // Reset all filter button UIs
        document.querySelectorAll('.catalog-filter-btn').forEach(function (b) {
          if (b.getAttribute('data-value') === 'All') {
            b.classList.add('active');
          } else {
            b.classList.remove('active');
          }
        });
        var saleBtn = document.querySelector('#filter-sale .catalog-filter-btn');
        if (saleBtn) saleBtn.classList.remove('active');
        applyFilters();
        updateFilterAvailability();
      });
      summary.appendChild(clearBtn);
    }
    summary.classList.toggle('hidden', !hasAny);
  }

  // Hoisted out of renderCatalog (was nested) so the dual-block ordering join
  // (D-03) can compute the in-stock kit count with the exact same rule before
  // renderCatalog itself runs.
  function getAvailable(r) {
    if (r.available !== undefined && r.available !== '') return parseInt(r.available, 10) || 0;
    return parseInt(r.stock, 10) || 0;
  }

  function renderCatalog(rows) {
    var catalog = document.getElementById('product-catalog');
    if (!catalog) return;

    // Remove existing sections, dividers, skeletons, and no-results message
    var sections = catalog.querySelectorAll('.catalog-section, .catalog-no-results, .catalog-divider, .catalog-skeleton-grid');
    sections.forEach(function (el) { el.parentNode.removeChild(el); });

    if (rows.length === 0) {
      var msg = document.createElement('p');
      msg.className = 'catalog-no-results';
      msg.textContent = 'No products found.';
      catalog.appendChild(msg);
      return;
    }

    // Out-of-stock products are hidden site-wide, including build-to-order kits
    // that would previously appear under an "Available to order" section.
    var inStock = rows.filter(function (r) { return getAvailable(r) > 0; });

    if (inStock.length === 0) {
      var noneMsg = document.createElement('p');
      noneMsg.className = 'catalog-no-results';
      noneMsg.textContent = 'No products found.';
      catalog.appendChild(noneMsg);
      return;
    }

    // D-02: category pages carry their own kit heading; every existing
    // unscoped caller (products.html, products/ingredients-supplies.html,
    // the hub) keeps the pre-existing default heading unchanged.
    var kitTitle = _categoryFilter === 'wine' ? 'Wine Kits'
      : (_categoryFilter === 'beer' ? 'Beer Kits' : 'Currently available');
    renderSection(catalog, kitTitle, inStock, undefined, _kitSubCopy);
    injectKitListSchema(inStock);
    equalizeCardHeights();
    setTimeout(handleDeepLinkedItem, 200);
  }

  function buildWineCard(product) {
    var tint = getTintClass(product);
    var card = document.createElement('div');
    card.className = 'label-wine' + (tint ? ' ' + tint : '');
    if (product.sku) card.setAttribute('data-sku', product.sku);

    var discount = parseFloat(product.discount) || 0;
    if (discount > 0) {
      var badge = document.createElement('span');
      badge.className = 'discount-badge';
      badge.textContent = Math.round(discount) + '% OFF';
      card.appendChild(badge);
    }

    var body = document.createElement('div');
    body.className = 'label-body';

    var brand = document.createElement('div');
    brand.className = 'brand';
    brand.textContent = product.brand || '';

    if (product.manufacturer) {
      var producer = document.createElement('div');
      producer.className = 'producer';
      producer.textContent = product.manufacturer;
      body.appendChild(producer);
    }
    body.appendChild(brand);

    var ornament = document.createElement('div');
    ornament.className = 'ornament';
    body.appendChild(ornament);

    var wineName = document.createElement('div');
    wineName.className = 'wine-name';
    wineName.textContent = product.name || '';
    body.appendChild(wineName);

    if (product.subcategory) {
      var sub = document.createElement('div');
      sub.className = 'subcategory';
      sub.textContent = product.subcategory;
      body.appendChild(sub);
    }

    var wBatchSize = (product['batch_size_(l)'] || product.batch_size_liters || '').trim();
    if (product.time || wBatchSize) {
      var timeRow = document.createElement('div');
      timeRow.className = 'time';
      var timeParts = [];
      if (product.time) timeParts.push(product.time);
      if (wBatchSize) timeParts.push(wBatchSize + 'L');
      timeRow.textContent = timeParts.join(' \u00b7 ');
      body.appendChild(timeRow);
    }

    if (product.abv) {
      var abv = document.createElement('div');
      abv.className = 'abv';
      abv.textContent = product.abv + (product.abv.toLowerCase().indexOf('abv') === -1 ? ' ABV' : '');
      body.appendChild(abv);
    }

    if (product.tasting_notes || product.sku || product.body || product.oak || product.sweetness) {
      body.appendChild(buildLabelNotesToggle(product));
    }

    var spacer = document.createElement('div');
    spacer.className = 'notes-spacer';
    body.appendChild(spacer);

    card.appendChild(body);

    if (product.sku) card.appendChild(buildProductLinkBtn(product.sku));

    var instore = (product.retail_instore || '').trim();
    var kit = (product.retail_kit || '').trim();
    if (instore || kit) {
      card.appendChild(buildLabelPriceFooter(product));
    }

    var reserveWrap = document.createElement('div');
    reserveWrap.className = 'reserve-link product-reserve-wrap';
    var productKey = getProductKey(product);
    reserveWrap._reserveProduct = product;
    reserveWrap._reserveKey = productKey;
    reserveWrap._reserveRenderer = renderReserveControl;
    renderReserveControl(reserveWrap, product, productKey);
    card.appendChild(reserveWrap);

    var kitBuyWrap = document.createElement('div');
    kitBuyWrap.className = 'reserve-link reserve-link--secondary product-reserve-wrap';
    kitBuyWrap._reserveProduct = product;
    kitBuyWrap._reserveKey = productKey;
    kitBuyWrap._reserveRenderer = renderKitBuyControl;
    renderKitBuyControl(kitBuyWrap, product);
    card.appendChild(kitBuyWrap);

    return card;
  }


  function buildDefaultCard(product) {
    var card = document.createElement('div');
    card.className = 'product-card';
    if (product.sku) {
      card.setAttribute('data-sku', product.sku);
    }

    var header = document.createElement('div');
    header.className = 'product-card-header';

    var cardBrand = document.createElement('p');
    cardBrand.className = 'product-brand';
    cardBrand.textContent = product.brand;

    if (product.manufacturer) {
      var cardProducer = document.createElement('p');
      cardProducer.className = 'product-producer';
      cardProducer.textContent = product.manufacturer;
      header.appendChild(cardProducer);
    }
    header.appendChild(cardBrand);

    var cardName = document.createElement('h4');
    cardName.textContent = product.name;
    header.appendChild(cardName);

    card.appendChild(header);

    var batchSize = (product['batch_size_(l)'] || product.batch_size_liters || '').trim();
    if (product.subcategory || product.time || batchSize) {
      var detailRow = document.createElement('div');
      detailRow.className = 'product-detail-row';
      var details = [];
      if (product.subcategory) details.push(product.subcategory);
      if (product.time) details.push(product.time);
      if (batchSize) details.push(batchSize + 'L');
      for (var d = 0; d < details.length; d++) {
        if (d > 0) {
          var sep = document.createElement('span');
          sep.className = 'detail-sep';
          sep.textContent = '\u00b7';
          detailRow.appendChild(sep);
        }
        var detailSpan = document.createElement('span');
        detailSpan.textContent = details[d];
        detailRow.appendChild(detailSpan);
      }
      card.appendChild(detailRow);
    }

    if (product.tasting_notes) {
      var notesWrap = document.createElement('div');
      notesWrap.className = 'product-notes';

      var notesToggle = document.createElement('button');
      notesToggle.type = 'button';
      notesToggle.className = 'product-notes-toggle';
      notesToggle.setAttribute('aria-expanded', 'false');
      notesToggle.innerHTML = 'More Information <span class="product-notes-chevron">&#9660;</span>';

      var notesBody = document.createElement('div');
      notesBody.className = 'product-notes-body';

      if (product.sku) {
        var imageCol = document.createElement('div');
        imageCol.className = 'product-notes-image';
        var img = document.createElement('img');
        setResponsiveImg(img, product.sku);
        img.alt = product.name || 'Product image';
        img.loading = 'lazy';
        img.onerror = function() { this.parentElement.remove(); };
        imageCol.appendChild(img);
        notesBody.appendChild(imageCol);
      }

      var textCol = document.createElement('div');
      textCol.className = 'product-notes-text';
      var notesP = document.createElement('p');
      notesP.textContent = product.tasting_notes;
      textCol.appendChild(notesP);
      notesBody.appendChild(textCol);

      notesToggle.addEventListener('click', function (wrap, toggle, prod) {
        return function () {
          var isOpen = wrap.classList.toggle('open');
          toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
          if (isOpen) {
            trackEvent('detail', prod.sku || '', prod.name || '');
          }
        };
      }(notesWrap, notesToggle, product));

      notesWrap.appendChild(notesToggle);
      notesWrap.appendChild(notesBody);
      card.appendChild(notesWrap);
    }

    var discount = parseFloat(product.discount) || 0;

    if (discount > 0) {
      var badge = document.createElement('span');
      badge.className = 'product-discount-badge';
      badge.textContent = Math.round(discount) + '% OFF';
      card.appendChild(badge);
    }

    var pricingFrom = (product.pricing_from || '').trim().toUpperCase() === 'TRUE';
    var plusSign = pricingFrom ? '+' : '';
    var instore = (product.retail_instore || '').trim();
    var kit = (product.retail_kit || '').trim();
    if (instore || kit) {
      var priceRow = document.createElement('div');
      priceRow.className = 'product-prices';
      if (instore) {
        var instoreBox = document.createElement('div');
        instoreBox.className = 'product-price-box';
        if (discount > 0) {
          var instoreNum = parseFloat(instore.replace(/[^0-9.]/g, ''));
          var instoreSale = formatCurrency(instoreNum * (1 - discount / 100));
          instoreBox.innerHTML = '<span class="product-price-label">Ferment in store</span><span class="product-price-original">' + formatCurrency(instore) + '</span><span class="product-price-value">' + instoreSale + plusSign + '</span>';
        } else {
          instoreBox.innerHTML = '<span class="product-price-label">Ferment in store</span><span class="product-price-value">' + formatCurrency(instore) + plusSign + '</span>';
        }
        priceRow.appendChild(instoreBox);
      }
      if (kit) {
        var kitBox = document.createElement('div');
        kitBox.className = 'product-price-box';
        if (discount > 0) {
          var kitNum = parseFloat(kit.replace(/[^0-9.]/g, ''));
          var kitSale = formatCurrency(kitNum * (1 - discount / 100));
          kitBox.innerHTML = '<span class="product-price-label">Kit only</span><span class="product-price-original">' + formatCurrency(kit) + '</span><span class="product-price-value">' + kitSale + plusSign + '</span>';
        } else {
          kitBox.innerHTML = '<span class="product-price-label">Kit only</span><span class="product-price-value">' + formatCurrency(kit) + plusSign + '</span>';
        }
        priceRow.appendChild(kitBox);
      }
      card.appendChild(priceRow);
    }

    if (product.sku) card.appendChild(buildProductLinkBtn(product.sku));

    var reserveWrap = document.createElement('div');
    reserveWrap.className = 'product-reserve-wrap';
    var productKey = getProductKey(product);
    // Standard properties for refreshAllReserveControls sync
    reserveWrap._reserveProduct = product;
    reserveWrap._reserveKey = productKey;
    reserveWrap._reserveRenderer = renderReserveControl;
    renderReserveControl(reserveWrap, product, productKey);
    card.appendChild(reserveWrap);

    var kitBuyWrapDefault = document.createElement('div');
    kitBuyWrapDefault.className = 'product-reserve-wrap product-reserve-wrap--secondary';
    // Use renderKitBuyControl as the renderer for this specific wrap
    kitBuyWrapDefault._reserveProduct = product;
    kitBuyWrapDefault._reserveKey = productKey;
    kitBuyWrapDefault._reserveRenderer = renderKitBuyControl;
    renderKitBuyControl(kitBuyWrapDefault, product);
    card.appendChild(kitBuyWrapDefault);

    return card;
  }

  function renderSection(catalog, title, items, extraClass, subCopy) {
    if (items.length === 0) return;

    var wrapper = document.createElement('div');
    wrapper.className = 'catalog-section' + (extraClass ? ' ' + extraClass : '');

    var sectionHeader = document.createElement('div');
    sectionHeader.className = 'catalog-section-header';

    var sectionHeading = document.createElement('h2');
    sectionHeading.className = 'catalog-section-title';
    sectionHeading.textContent = title;
    sectionHeader.appendChild(sectionHeading);

    if (extraClass === 'catalog-section--order') {
      var note = document.createElement('p');
      note.className = 'process-note';
      note.textContent = 'Allow up to 2 weeks for items to be ordered in.';
      sectionHeader.appendChild(note);
    } else if (subCopy) {
      // D-02 block-differentiation sub-copy — only passed when the sibling
      // recipe block is also rendering on this page (see loadProducts's
      // recipePromise join); with a single block on the page there's
      // nothing to differentiate.
      var subCopyNote = document.createElement('p');
      subCopyNote.className = 'process-note';
      subCopyNote.textContent = subCopy;
      sectionHeader.appendChild(subCopyNote);
    }

    wrapper.appendChild(sectionHeader);

    // Group by type, ordered by number of products (largest first)
    var groups = {};
    var groupOrder = [];
    items.forEach(function (r) {
      if (!groups[r.type]) {
        groups[r.type] = [];
        groupOrder.push(r.type);
      }
      groups[r.type].push(r);
    });
    groupOrder.sort(function (a, b) { return groups[b].length - groups[a].length; });

    // With a category filter active there is exactly one group, so an inner
    // "Wine"/"Beer" .product-group-title heading would immediately repeat
    // the block heading above it ("Wine Kits" -> "Wine"). Suppress it in
    // that case only; unscoped multi-group pages (hub/products) keep it.
    var suppressGroupHeading = !!(_categoryFilter && groupOrder.length === 1);

    if (catalogViewMode === 'table') {
      groupOrder.forEach(function (type) {
        var group = document.createElement('div');
        group.className = 'product-group';

        var heading = document.createElement('h3');
        heading.className = 'product-group-title';
        heading.textContent = type;
        if (!suppressGroupHeading) group.appendChild(heading);

        var table = document.createElement('table');
        table.className = 'catalog-table';
        var thead = document.createElement('thead');
        var sortSelect = document.getElementById('catalog-sort');
        var currentSort = sortSelect ? sortSelect.value : 'name-asc';
        var typeItems = groups[type];
        var kitsCols = [
          { label: 'Name', sort: 'name', field: 'name' },
          { label: 'Brand', sort: 'brand', field: 'brand' },
          { label: 'Style', sort: 'style', field: 'subcategory' },
          { label: 'Time', sort: 'time', field: 'time' },
          { label: 'In-Store Price', sort: 'price', field: 'retail_instore' },
          { label: 'Kit Price', sort: 'price', field: 'retail_kit' },
          { label: '', sort: null, field: null },
          { label: '', sort: null, field: null }
        ];
        // Determine which columns have data in this group
        var visibleCols = kitsCols.filter(function (col) {
          if (!col.field) return true; // always show (Name, Reserve)
          if (col.field === 'name') return true; // always show Name
          return typeItems.some(function (p) { return (p[col.field] || '').trim() !== ''; });
        });
        var visibleFields = {};
        visibleCols.forEach(function (col) { visibleFields[col.field || col.label] = true; });

        var theadTr = document.createElement('tr');
        visibleCols.forEach(function (col) {
          var th = document.createElement('th');
          th.textContent = col.label;
          if (col.field === 'retail_instore' || col.field === 'retail_kit') th.style.textAlign = 'right';
          if (col.sort) {
            th.setAttribute('data-sort', col.sort);
            var arrow = document.createElement('span');
            arrow.className = 'sort-arrow';
            var sortBase = currentSort.replace(/-asc$|-desc$/, '');
            if (sortBase === col.sort) {
              th.classList.add('sort-active');
              arrow.textContent = currentSort.indexOf('-desc') !== -1 ? '\u25BC' : '\u25B2';
            } else {
              arrow.textContent = '\u25B2';
            }
            th.appendChild(arrow);
            th.addEventListener('click', (function (sortKey) {
              return function () {
                var sel = document.getElementById('catalog-sort');
                if (!sel) return;
                var cur = sel.value;
                var base = cur.replace(/-asc$|-desc$/, '');
                if (base === sortKey) {
                  sel.value = sortKey + (cur.indexOf('-asc') !== -1 ? '-desc' : '-asc');
                } else {
                  sel.value = sortKey + '-asc';
                }
                userHasSorted = true;
                applyFilters();
              };
            })(col.sort));
          }
          theadTr.appendChild(th);
        });
        thead.appendChild(theadTr);
        table.appendChild(thead);

        var tbody = document.createElement('tbody');
        typeItems.forEach(function (product) {
          var tr = document.createElement('tr');
          var tint = getTintClass(product);
          if (tint) tr.className = tint;
          var discount = parseFloat(product.discount) || 0;
          var pricingFrom = (product.pricing_from || '').trim().toUpperCase() === 'TRUE';
          var plusSign = pricingFrom ? '+' : '';

          // Name + badge
          var tdName = document.createElement('td');
          tdName.setAttribute('data-label', 'Name');
          var nameSpan = document.createElement('span');
          nameSpan.className = 'table-name';
          nameSpan.textContent = product.name || '';
          tdName.appendChild(nameSpan);
          if (discount > 0) {
            var badge = document.createElement('span');
            badge.className = 'discount-badge-sm';
            badge.textContent = Math.round(discount) + '% OFF';
            tdName.appendChild(badge);
          }
          tr.appendChild(tdName);

          // Brand
          if (visibleFields['brand']) {
            var tdBrand = document.createElement('td');
            tdBrand.setAttribute('data-label', 'Brand');
            tdBrand.textContent = product.brand || '';
            tr.appendChild(tdBrand);
          }

          // Style (subcategory)
          if (visibleFields['subcategory']) {
            var tdStyle = document.createElement('td');
            tdStyle.setAttribute('data-label', 'Style');
            tdStyle.textContent = product.subcategory || '';
            tr.appendChild(tdStyle);
          }

          // Time
          if (visibleFields['time']) {
            var tdTime = document.createElement('td');
            tdTime.setAttribute('data-label', 'Time');
            tdTime.textContent = product.time || '';
            tr.appendChild(tdTime);
          }

          // In-Store price
          if (visibleFields['retail_instore']) {
            var tdInstore = document.createElement('td');
            tdInstore.setAttribute('data-label', 'In-Store');
            var instore = (product.retail_instore || '').trim();
            if (instore) {
              tdInstore.className = 'table-prices';
              if (discount > 0) {
                var instoreNum = parseFloat(instore.replace(/[^0-9.]/g, ''));
                var instoreSale = formatCurrency(instoreNum * (1 - discount / 100));
                tdInstore.innerHTML = '<span class="table-price-original">' + formatCurrency(instore) + '</span><span class="table-price-sale">' + instoreSale + plusSign + '</span>';
              } else {
                tdInstore.textContent = formatCurrency(instore) + plusSign;
              }
            }
            tr.appendChild(tdInstore);
          }

          // Kit price
          if (visibleFields['retail_kit']) {
            var tdKit = document.createElement('td');
            tdKit.setAttribute('data-label', 'Kit');
            var kit = (product.retail_kit || '').trim();
            if (kit) {
              tdKit.className = 'table-prices';
              if (discount > 0) {
                var kitNum = parseFloat(kit.replace(/[^0-9.]/g, ''));
                var kitSale = formatCurrency(kitNum * (1 - discount / 100));
                tdKit.innerHTML = '<span class="table-price-original">' + formatCurrency(kit) + '</span><span class="table-price-sale">' + kitSale + plusSign + '</span>';
              } else {
                tdKit.textContent = formatCurrency(kit) + plusSign;
              }
            }
            tr.appendChild(tdKit);
          }

          // Add to Cart (Reserve — ferment in store)
          var tdReserve = document.createElement('td');
          tdReserve.setAttribute('data-label', '');
          var productKey = getProductKey(product);
          renderReserveControl(tdReserve, product, productKey);
          tr.appendChild(tdReserve);

          // Buy Kit — take home
          var tdBuyKit = document.createElement('td');
          tdBuyKit.setAttribute('data-label', '');
          renderKitBuyControl(tdBuyKit, product);
          tr.appendChild(tdBuyKit);

          injectProductSchema(product, 'kit');

          // Mobile summary cells (hidden on desktop, shown on mobile via CSS)
          var metaParts = [];
          if (visibleFields['brand'] && (product.brand || '').trim()) metaParts.push(product.brand.trim());
          if (visibleFields['subcategory'] && (product.subcategory || '').trim()) metaParts.push(product.subcategory.trim());
          if (visibleFields['time'] && (product.time || '').trim()) metaParts.push(product.time.trim());
          var tdMobileMeta = document.createElement('td');
          tdMobileMeta.className = 'table-mobile-meta';
          if (metaParts.length) tdMobileMeta.textContent = metaParts.join(' \u00B7 ');
          tr.appendChild(tdMobileMeta);

          var priceHtmlParts = [];
          var mInstore = (product.retail_instore || '').trim();
          var mKit = (product.retail_kit || '').trim();
          if (mInstore) {
            var mInstoreNum = parseFloat(mInstore.replace(/[^0-9.]/g, ''));
            if (discount > 0 && mInstoreNum) {
              var mInstoreSale = formatCurrency(mInstoreNum * (1 - discount / 100));
              priceHtmlParts.push('<span class="mp-label">In-store</span> <span class="table-price-original">' + formatCurrency(mInstore) + '</span> <span class="table-price-sale">' + mInstoreSale + plusSign + '</span>');
            } else {
              priceHtmlParts.push('<span class="mp-label">In-store</span> ' + formatCurrency(mInstore) + plusSign);
            }
          }
          if (mKit) {
            var mKitNum = parseFloat(mKit.replace(/[^0-9.]/g, ''));
            if (discount > 0 && mKitNum) {
              var mKitSale = formatCurrency(mKitNum * (1 - discount / 100));
              priceHtmlParts.push('<span class="mp-label">Kit</span> <span class="table-price-original">' + formatCurrency(mKit) + '</span> <span class="table-price-sale">' + mKitSale + plusSign + '</span>');
            } else {
              priceHtmlParts.push('<span class="mp-label">Kit</span> ' + formatCurrency(mKit) + plusSign);
            }
          }
          var tdMobilePrices = document.createElement('td');
          tdMobilePrices.className = 'table-mobile-prices';
          if (priceHtmlParts.length) tdMobilePrices.innerHTML = priceHtmlParts.join(' <span class="mp-sep">\u00B7</span> ');
          tr.appendChild(tdMobilePrices);

          // Add expand chevron to name cell
          var chevron = document.createElement('span');
          chevron.className = 'table-expand-chevron';
          chevron.innerHTML = '&#9660;';
          tdName.insertBefore(chevron, tdName.firstChild);

          // Build detail row
          var detailTr = document.createElement('tr');
          detailTr.className = 'table-detail-row';
          var detailTd = document.createElement('td');
          detailTd.setAttribute('colspan', String(visibleCols.length + 2));
          detailTd.className = 'table-detail-cell';

          var detailContent = document.createElement('div');
          detailContent.className = 'table-detail-content';

          if (product.sku) {
            var detailImg = document.createElement('div');
            detailImg.className = 'table-detail-image';
            var img = document.createElement('img');
            setResponsiveImg(img, product.sku);
            img.alt = product.name || 'Product image';
            img.loading = 'lazy';
            img.onerror = function() { this.parentElement.remove(); };
            detailImg.appendChild(img);
            detailContent.appendChild(detailImg);
          }

          var detailText = document.createElement('div');
          detailText.className = 'table-detail-text';

          if (product.tasting_notes) {
            var notesP = document.createElement('p');
            notesP.className = 'table-detail-notes';
            notesP.textContent = product.tasting_notes;
            detailText.appendChild(notesP);
          }

          if (product.description && !product.tasting_notes) {
            var descP = document.createElement('p');
            descP.className = 'table-detail-notes';
            descP.textContent = product.description;
            detailText.appendChild(descP);
          }

          var detailTraitBody = (product.body || '').trim();
          var detailTraitOak = (product.oak || '').trim();
          var detailTraitSweet = (product.sweetness || '').trim();
          if (detailTraitBody || detailTraitOak || detailTraitSweet) {
            var traitParts = [];
            if (detailTraitBody) traitParts.push('<strong>Body:</strong> ' + escapeHTML(detailTraitBody));
            if (detailTraitOak) traitParts.push('<strong>Oak:</strong> ' + escapeHTML(detailTraitOak));
            if (detailTraitSweet) traitParts.push('<strong>Sweetness:</strong> ' + escapeHTML(detailTraitSweet));
            var traitsP = document.createElement('p');
            traitsP.className = 'table-detail-traits';
            traitsP.innerHTML = traitParts.join(' \u00B7 ');
            detailText.appendChild(traitsP);
          }

          var detailMeta = [];
          if (product.abv) detailMeta.push(product.abv + (product.abv.toLowerCase().indexOf('abv') === -1 ? ' ABV' : ''));
          var detailBatch = (product['batch_size_(l)'] || product.batch_size_liters || '').trim();
          if (detailBatch) detailMeta.push(detailBatch + 'L batch');
          if (detailMeta.length) {
            var metaP = document.createElement('p');
            metaP.className = 'table-detail-meta';
            metaP.textContent = detailMeta.join(' \u00B7 ');
            detailText.appendChild(metaP);
          }

          detailContent.appendChild(detailText);
          detailTd.appendChild(detailContent);
          detailTr.appendChild(detailTd);

          // Only add detail row if there's content
          if (detailContent.children.length > 0 && detailText.children.length > 0) {
            tbody.appendChild(tr);
            tbody.appendChild(detailTr);

            // Click to toggle
            (function(mainRow, detail, chev) {
              var skipClick = false;
              mainRow.addEventListener('mousedown', function(e) {
                if (e.target.closest('.product-reserve-wrap')) skipClick = true;
              });
              mainRow.style.cursor = 'pointer';
              mainRow.addEventListener('click', function(e) {
                if (skipClick) { skipClick = false; return; }
                if (e.target.closest('.product-reserve-wrap')) return;
                var isOpen = detail.classList.toggle('open');
                chev.classList.toggle('open', isOpen);
                mainRow.classList.toggle('expanded', isOpen);
                if (isOpen) {
                  trackEvent('detail', product.sku || '', product.name || '');
                }
              });
            })(tr, detailTr, chevron);
          } else {
            tbody.appendChild(tr);
          }
        });
        table.appendChild(tbody);
        group.appendChild(table);
        wrapper.appendChild(group);
      });
    } else {
      groupOrder.forEach(function (type) {
        var group = document.createElement('div');
        group.className = 'product-group';

        var heading = document.createElement('h3');
        heading.className = 'product-group-title';
        heading.textContent = type;
        if (!suppressGroupHeading) group.appendChild(heading);

        var grid = document.createElement('div');
        // UI-SPEC §2: caps a 1-3 card grid at 320px columns so a single
        // stretched card doesn't blow up to full container width.
        grid.className = 'product-grid' + (groups[type].length <= 3 ? ' product-grid--compact' : '');

        groups[type].forEach(function (product) {
          var productType = (product.type || '').toLowerCase();
          var card;
          if (productType.indexOf('wine') !== -1) {
            card = buildWineCard(product);
          } else if (productType.indexOf('beer') !== -1) {
            card = buildBeerCard(product);
          } else {
            card = buildDefaultCard(product);
          }
          grid.appendChild(card);
          injectProductSchema(product, 'kit');
        });

        group.appendChild(grid);
        wrapper.appendChild(group);
      });
    }

    catalog.appendChild(wrapper);
  }
}

// Renders a secondary "Buy Kit" button for kit products.
// Adds the kit to the ingredient cart (sv-cart-ingredients) with _item_type='kit-purchase'
// so it does NOT trigger the ferment-in-store reservation flow at checkout.
function renderKitBuyControl(wrap, product) {
  // Register for refreshAllReserveControls() so cart clears/removes update this button
  wrap._reserveProduct = product;
  wrap._reserveKey = getProductKey(product);
  wrap._reserveRenderer = renderKitBuyControl;

  wrap.innerHTML = '';
  // Build a kit-purchase product object: same fields but different type and price
  var kitProduct = {};
  for (var k in product) {
    if (Object.prototype.hasOwnProperty.call(product, k)) {
      kitProduct[k] = product[k];
    }
  }
  kitProduct._item_type = 'kit-purchase';
  // Use kit-only price for take-home purchases
  kitProduct.price = product.retail_kit || product.retail_instore || product.price || '';

  // Scope qty lookup to ingredient cart to avoid cross-contamination with Reserve (ferment) qty
  var productKey = getProductKey(product);
  var existingQty = getReservedQty(productKey, INGREDIENT_CART_KEY);

  if (existingQty === 0) {
    var buyBtn = document.createElement('button');
    buyBtn.type = 'button';
    buyBtn.className = 'product-reserve-btn product-reserve-btn--secondary';
    buyBtn.textContent = 'Buy Kit';
    buyBtn.addEventListener('click', function () {
      setReservationQty(kitProduct, 1);
      trackEvent('add_to_cart', product.sku || '', product.name + ' (kit)');
      ga4AddToCart(kitProduct, 1);
      renderKitBuyControl(wrap, product);
    });
    wrap.appendChild(buyBtn);
  } else {
    var controls = document.createElement('div');
    controls.className = 'product-qty-controls';

    var minusBtn = document.createElement('button');
    minusBtn.type = 'button';
    minusBtn.className = 'qty-btn';
    minusBtn.textContent = '\u2212';
    minusBtn.setAttribute('aria-label', 'Decrease take-home kit quantity');
    minusBtn.addEventListener('click', function () {
      setReservationQty(kitProduct, existingQty - 1);
      renderKitBuyControl(wrap, product);
    });

    var qtySpan = document.createElement('span');
    qtySpan.className = 'qty-value';
    qtySpan.textContent = String(existingQty);

    var plusBtn = document.createElement('button');
    plusBtn.type = 'button';
    plusBtn.className = 'qty-btn';
    plusBtn.textContent = '+';
    plusBtn.setAttribute('aria-label', 'Increase take-home kit quantity');
    plusBtn.addEventListener('click', function () {
      setReservationQty(kitProduct, existingQty + 1);
      renderKitBuyControl(wrap, product);
    });

    controls.appendChild(minusBtn);
    controls.appendChild(qtySpan);
    controls.appendChild(plusBtn);
    wrap.appendChild(controls);
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { loadProducts: loadProducts, appendSvLogo: appendSvLogo, buildBeerCard: buildBeerCard, flattenCustomFields: flattenCustomFields, matchesKitCategory: matchesKitCategory, buildWaitlistCtaLink: buildWaitlistCtaLink, sortFilterValues: sortFilterValues, recipeDisplayPrice: recipeDisplayPrice, fermentTimeDisplay: fermentTimeDisplay, recipeTintClass: recipeTintClass, buildRecipeCard: buildRecipeCard, buildCustomRecipeCard: buildCustomRecipeCard, fetchActiveRecipes: fetchActiveRecipes, renderRecipeBlock: renderRecipeBlock, orderCatalogBlocks: orderCatalogBlocks };
}
var _allIngredients = [];
var _ingredientsFuse = null;
var _ingredientFilters = { unit: [], category: [], subcategory: [], price: [] };
var _ingredientTypeOrder = null; // stable section order, set once on first load

// Returns the display price and unit for an ingredient.
function ingDisplayPrice(item) {
  var unit = (item.unit || '').trim();
  var price = parseFloat((item.price_per_unit || '0').replace(/[^0-9.]/g, '')) || 0;
  return { price: price, unit: unit };
}

function loadIngredients(callback) {
  var middlewareUrl = (typeof SHEETS_CONFIG !== 'undefined' && SHEETS_CONFIG.MIDDLEWARE_URL)
    ? SHEETS_CONFIG.MIDDLEWARE_URL : '';

  // Fallback: load ingredient data from the committed Zoho snapshot file.
  // This replaces the old Google Sheets published CSV fallback.
  // The snapshot is generated by: npm run snapshot (calls export-snapshot.js).
  function loadFromSnapshot() {
    return fetch('/content/zoho-snapshot.json')
      .then(function (r) {
        if (!r.ok) throw new Error('Snapshot fetch failed: ' + r.status);
        return r.json();
      })
      .then(function (snap) {
        return (snap.ingredients || []);
      });
  }

  var MW_CACHE_KEY = 'sv-ingredients-mw';
  var MW_CACHE_TS_KEY = 'sv-ingredients-mw-ts';
  var MW_CACHE_TTL = 30 * 60 * 1000;

  function getCachedMW() {
    try {
      var data = localStorage.getItem(MW_CACHE_KEY);
      var ts = parseInt(localStorage.getItem(MW_CACHE_TS_KEY), 10) || 0;
      if (data) return { data: JSON.parse(data), fresh: (Date.now() - ts) < MW_CACHE_TTL };
    } catch (e) {}
    return null;
  }

  function setCachedMW(items) {
    try {
      localStorage.setItem(MW_CACHE_KEY, JSON.stringify(items));
      localStorage.setItem(MW_CACHE_TS_KEY, String(Date.now()));
    } catch (e) {}
  }

  function fetchFromMiddleware() {
    return fetch(middlewareUrl + '/api/ingredients')
      .then(function (r) {
        if (!r.ok) throw new Error('Middleware returned ' + r.status);
        return r.json();
      })
      .then(function (data) {
        var items = data.items || [];
        return items.map(function (z) {
          var obj = {
            name: z.name || '',
            unit: z.unit || '',
            price_per_unit: z.price_per_unit != null ? String(z.price_per_unit) : (z.rate != null ? String(z.rate) : ''), // eslint-disable-line eqeqeq -- intentional loose equality to match both null and undefined
            stock: z.stock != null ? String(z.stock) : (z.stock_on_hand != null ? String(z.stock_on_hand) : '0'), // eslint-disable-line eqeqeq -- intentional loose equality to match both null and undefined
            description: z.description || '',
            sku: z.sku || '',
            category: z.category || z.category_name || '',
            zoho_item_id: z.item_id || '',
            low_amount: '',
            high_amount: '',
            step: '',
            tax_percentage: z.tax_percentage != null ? z.tax_percentage : 0, // eslint-disable-line eqeqeq -- intentional loose equality to match both null and undefined
            tax_name: z.tax_name || ''
          };
          if (z.custom_fields && z.custom_fields.length) {
            z.custom_fields.forEach(function (cf) {
              var key = (cf.label || '').toLowerCase().replace(/\s+/g, '_');
              if (key && cf.value !== undefined && cf.value !== null) {
                obj[key] = String(cf.value);
              }
            });
          }
          return obj;
        });
      });
  }

  function loadFromMiddleware() {
    var cached = getCachedMW();

    if (cached) {
      var promise = Promise.resolve(cached.data);
      if (!cached.fresh) {
        fetchFromMiddleware().then(setCachedMW).catch(function () {});
      }
      return promise;
    }

    return fetchFromMiddleware().then(function (items) {
      setCachedMW(items);
      return items;
    });
  }

  var dataPromise = middlewareUrl
    ? loadFromMiddleware().catch(function () { return loadFromSnapshot(); })
    : loadFromSnapshot();

  dataPromise
    .then(function (items) {
      _allIngredients = items.filter(function (r) {
        var p = parseFloat(r.price_per_unit || r.rate || r.price || '0') || 0;
        if (p <= 0) return false;
        // Exclude kit items (wine/beer/cider/seltzer) that the middleware may return
        // if _kitItemIds hasn't been populated yet (cold start or direct-to-ingredients load)
        var itemType = (r.type || '').toLowerCase();
        if (KIT_CATEGORIES.some(function (kc) { return itemType.indexOf(kc) !== -1; })) return false;
        return true;
      });
      if (typeof Fuse !== 'undefined') {
        _ingredientsFuse = new Fuse(_allIngredients, {
          keys: ['name', 'description', 'category', 'subcategory'],
          threshold: 0.35,
          minMatchCharLength: 2,
          ignoreLocation: true
        });
      }
      buildIngredientFilters();
      wireIngredientEvents();
      renderIngredients();
      if (callback) callback();
    }, function () {
      // Data fetch genuinely failed (middleware AND snapshot rejected). ONLY
      // this path shows the connection-error banner. A throw during render above
      // is a code bug, not a connectivity problem, so it is deliberately NOT
      // caught here — otherwise a render bug masquerades as "check your
      // connection" while the data actually loaded fine (see 202744d incident).
      var catalog = document.getElementById('product-catalog');
      if (catalog) {
        catalog.innerHTML = '';
        var errorDiv = document.createElement('div');
        errorDiv.className = 'catalog-error';
        var errorMsg = document.createElement('p');
        errorMsg.textContent = "Couldn't load products. Check your connection and try again.";
        var retryBtn = document.createElement('button');
        retryBtn.className = 'btn-retry btn-outline';
        retryBtn.type = 'button';
        retryBtn.textContent = 'Try again';
        retryBtn.addEventListener('click', function () {
          loadIngredients(callback);
        });
        errorDiv.appendChild(errorMsg);
        errorDiv.appendChild(retryBtn);
        catalog.appendChild(errorDiv);
      }
      if (callback) callback();
    });
}

function buildIngredientFilterRow(containerId, field, label, values) {
  var container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = '';

  if (values.length === 0) { container.classList.add('hidden'); return; }
  container.classList.remove('hidden');

  var labelSpan = document.createElement('span');
  labelSpan.className = 'catalog-filter-label';
  labelSpan.textContent = label;
  container.appendChild(labelSpan);

  var allBtn = document.createElement('button');
  allBtn.className = 'catalog-filter-btn active';
  allBtn.type = 'button';
  allBtn.textContent = 'All';
  allBtn.setAttribute('data-value', 'All');
  allBtn.addEventListener('click', function () {
    _ingredientFilters[field] = [];
    var btns = container.querySelectorAll('.catalog-filter-btn');
    btns.forEach(function (b) { b.classList.remove('active'); });
    allBtn.classList.add('active');
    renderIngredients();
  });
  container.appendChild(allBtn);

  values.forEach(function (val) {
    var btn = document.createElement('button');
    btn.className = 'catalog-filter-btn';
    btn.type = 'button';
    btn.textContent = val;
    btn.setAttribute('data-value', val);
    btn.addEventListener('click', function () {
      var idx = _ingredientFilters[field].indexOf(val);
      if (idx !== -1) {
        _ingredientFilters[field].splice(idx, 1);
      } else {
        _ingredientFilters[field].push(val);
      }
      var btns = container.querySelectorAll('.catalog-filter-btn');
      btns.forEach(function (b) { b.classList.remove('active'); });
      if (_ingredientFilters[field].length === 0) {
        container.querySelector('[data-value="All"]').classList.add('active');
      } else {
        btns.forEach(function (b) {
          if (_ingredientFilters[field].indexOf(b.getAttribute('data-value')) !== -1) {
            b.classList.add('active');
          }
        });
      }
      renderIngredients();
    });
    container.appendChild(btn);
  });
}

function buildIngredientFilters() {
  // Capture stable section order once on first load.
  // Groups by type (Zoho cf_type: Ingredient, Equipment, etc.)
  if (!_ingredientTypeOrder) {
    var catsSeen = [];
    _allIngredients.forEach(function (r) {
      var c = (r.type || '').trim() || 'Other';
      if (catsSeen.indexOf(c) === -1) catsSeen.push(c);
    });
    var pinned = catsSeen.filter(function (c) { return c === 'Ingredient'; });
    var rest = catsSeen.filter(function (c) { return c !== 'Ingredient'; }).sort();
    _ingredientTypeOrder = pinned.concat(rest);
  }

  // Category filter (uses Zoho cf_type: Ingredient, Equipment, etc.)
  var categories = [];
  _allIngredients.forEach(function (r) {
    var val = (r.type || '').trim();
    if (val && categories.indexOf(val) === -1) categories.push(val);
  });
  categories.sort();
  buildIngredientFilterRow('filter-category', 'category', 'Category:', categories);

  // Subcategory filter
  var subcategories = [];
  _allIngredients.forEach(function (r) {
    var val = (r.subcategory || '').trim();
    if (val && subcategories.indexOf(val) === -1) subcategories.push(val);
  });
  subcategories.sort();
  buildIngredientFilterRow('filter-subcategory-ing', 'subcategory', 'Subcategory:', subcategories);

  // Unit filter
  var units = [];
  _allIngredients.forEach(function (r) {
    var val = (r.unit || '').trim();
    if (val && units.indexOf(val) === -1) units.push(val);
  });
  units.sort();
  buildIngredientFilterRow('filter-unit', 'unit', 'Unit:', units);

  // Price range filter
  var priceBrackets = ['Under $5', '$5 – $15', '$15 – $30', 'Over $30'];
  buildIngredientFilterRow('filter-price', 'price', 'Price:', priceBrackets);
}

function wireIngredientEvents() {
  var searchInput = document.getElementById('ingredient-search');
  if (searchInput) {
    var timer;
    searchInput.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(renderIngredients, 180);
    });
  }

  var sortSelect = document.getElementById('ingredient-sort');
  if (sortSelect) {
    sortSelect.addEventListener('change', function () {
      renderIngredients();
    });
  }
}

function renderIngredients() {
  // Guard: don't overwrite the kits catalog if the user isn't on the ingredients tab
  if (_activeCartTab !== 'ingredients') return;
  var catalog = document.getElementById('product-catalog');
  if (!catalog) return;

  // Clear existing rendered sections (including request form so it always re-appends at the bottom)
  var sections = catalog.querySelectorAll('.catalog-section, .catalog-no-results, .catalog-divider, .catalog-skeleton-grid, .product-request-section');
  sections.forEach(function (el) { el.parentNode.removeChild(el); });

  var searchInput = document.getElementById('ingredient-search');
  var query = searchInput ? searchInput.value.trim() : '';

  var _ingFuseSet = null;
  if (query && _ingredientsFuse) {
    var ingFuseResults = _ingredientsFuse.search(query);
    _ingFuseSet = new Set(ingFuseResults.map(function (r) { return r.item; }));
  }

  var filtered = _allIngredients.filter(function (r) {
    if (_ingredientFilters.unit.length > 0 && _ingredientFilters.unit.indexOf(r.unit) === -1) return false;
    if (_ingredientFilters.category.length > 0 && _ingredientFilters.category.indexOf(r.type || '') === -1) return false;
    if (_ingredientFilters.subcategory.length > 0 && _ingredientFilters.subcategory.indexOf(r.subcategory || '') === -1) return false;
    if (_ingredientFilters.price.length > 0) {
      var p = parseFloat(r.price_per_unit) || 0;
      var matchPrice = _ingredientFilters.price.some(function (bracket) {
        if (bracket === 'Under $5') return p < 5;
        if (bracket === '$5 – $15') return p >= 5 && p <= 15;
        if (bracket === '$15 – $30') return p > 15 && p <= 30;
        if (bracket === 'Over $30') return p > 30;
        return false;
      });
      if (!matchPrice) return false;
    }
    if (!query) return true;
    if (_ingFuseSet) return _ingFuseSet.has(r);
    var name = (r.name || '').toLowerCase();
    var desc = (r.description || '').toLowerCase();
    return name.indexOf(query) !== -1 || desc.indexOf(query) !== -1;
  });

  var sortSelect = document.getElementById('ingredient-sort');
  var sortVal = sortSelect ? sortSelect.value : 'category-asc';

  filtered.sort(function (a, b) {
    switch (sortVal) {
      case 'name-asc': return (a.name || '').localeCompare(b.name || '');
      case 'name-desc': return (b.name || '').localeCompare(a.name || '');
      case 'price-asc': return (parseFloat(a.price_per_unit) || 0) - (parseFloat(b.price_per_unit) || 0);
      case 'price-desc': return (parseFloat(b.price_per_unit) || 0) - (parseFloat(a.price_per_unit) || 0);
      case 'category-asc': {
        var ca = ((a.category || '') + ' ' + (a.subcategory || '')).trim();
        var cb = ((b.category || '') + ' ' + (b.subcategory || '')).trim();
        return ca.localeCompare(cb) || (a.name || '').localeCompare(b.name || '');
      }
      case 'category-desc': {
        var cd = ((a.category || '') + ' ' + (a.subcategory || '')).trim();
        var ce = ((b.category || '') + ' ' + (b.subcategory || '')).trim();
        return ce.localeCompare(cd) || (a.name || '').localeCompare(b.name || '');
      }
      default: return 0;
    }
  });

  if (filtered.length === 0) {
    var msg = document.createElement('p');
    msg.className = 'catalog-no-results';
    msg.textContent = 'No ingredients or supplies found.';
    catalog.appendChild(msg);
    buildProductRequestForm();
    return;
  }

  var inStock = filtered.filter(function (r) { return (parseInt(r.stock, 10) || 0) > 0; });

  if (inStock.length === 0) {
    var msg = document.createElement('p');
    msg.className = 'catalog-no-results';
    msg.textContent = filtered.length > 0
      ? 'No ingredients or supplies currently in stock. Check back soon!'
      : 'No ingredients or supplies found.';
    catalog.appendChild(msg);
    buildProductRequestForm();
    return;
  }

  // Group by type (Zoho cf_type: Ingredient, Equipment, etc.)
  var catGroups = {};
  inStock.forEach(function (r) {
    var c = (r.type || '').trim() || 'Other';
    if (!catGroups[c]) catGroups[c] = [];
    catGroups[c].push(r);
  });

  // Use stable order; fall back to alphabetical if somehow not set yet
  var catOrder = (_ingredientTypeOrder || Object.keys(catGroups).sort()).filter(function (c) {
    return catGroups[c] && catGroups[c].length > 0;
  });

  var showTitles = catOrder.length > 1;
  catOrder.forEach(function (c) {
    renderIngredientSection(catalog, showTitles ? c : null, catGroups[c]);
  });
  equalizeCardHeights();
  buildProductRequestForm();
  setTimeout(handleDeepLinkedItem, 200);
}

function renderIngredientSection(catalog, title, items, extraClass) {
  if (items.length === 0) return;

  var wrapper = document.createElement('div');
  wrapper.className = 'catalog-section' + (extraClass ? ' ' + extraClass : '');

  if (title) {
    var sectionHeader = document.createElement('div');
    sectionHeader.className = 'catalog-section-header';
    var TYPE_DISPLAY = { 'Ingredient': 'Ingredients' };
    var heading = document.createElement('h2');
    heading.className = 'catalog-section-title';
    heading.textContent = TYPE_DISPLAY[title] || title;
    sectionHeader.appendChild(heading);
    wrapper.appendChild(sectionHeader);
  }

  if (catalogViewMode === 'table') {
    var table = document.createElement('table');
    table.className = 'catalog-table';
    var thead = document.createElement('thead');
    var ingSortSelect = document.getElementById('ingredient-sort');
    var ingCurrentSort = ingSortSelect ? ingSortSelect.value : 'name-asc';
    var ingCols = [
      { label: 'Name', sort: 'name' },
      { label: 'Subcategory', sort: 'category' },
      { label: 'Unit', sort: null },
      { label: 'Price', sort: 'price' },
      { label: '', sort: null }
    ];
    var ingTheadTr = document.createElement('tr');
    ingCols.forEach(function (col) {
      var th = document.createElement('th');
      th.textContent = col.label;
      if (col.label === 'Price') th.style.textAlign = 'right';
      if (col.sort) {
        th.setAttribute('data-sort', col.sort);
        var arrow = document.createElement('span');
        arrow.className = 'sort-arrow';
        var sortBase = ingCurrentSort.replace(/-asc$|-desc$/, '');
        if (sortBase === col.sort) {
          th.classList.add('sort-active');
          arrow.textContent = ingCurrentSort.indexOf('-desc') !== -1 ? '\u25BC' : '\u25B2';
        } else {
          arrow.textContent = '\u25B2';
        }
        th.appendChild(arrow);
        th.addEventListener('click', (function (sortKey) {
          return function () {
            var sel = document.getElementById('ingredient-sort');
            if (!sel) return;
            var cur = sel.value;
            var base = cur.replace(/-asc$|-desc$/, '');
            if (base === sortKey) {
              sel.value = sortKey + (cur.indexOf('-asc') !== -1 ? '-desc' : '-asc');
            } else {
              sel.value = sortKey + '-asc';
            }
            renderIngredients();
          };
        })(col.sort));
      }
      ingTheadTr.appendChild(th);
    });
    thead.appendChild(ingTheadTr);
    table.appendChild(thead);

    var tbody = document.createElement('tbody');
    items.forEach(function (item) {
      var tr = document.createElement('tr');
      if (item.sku) tr.setAttribute('data-sku', item.sku);

      var tdName = document.createElement('td');
      tdName.setAttribute('data-label', 'Name');
      tdName.className = 'table-name';
      tdName.textContent = item.name || '';
      if (item.sku) tdName.appendChild(buildProductLinkBtn(item.sku));
      tr.appendChild(tdName);

      var tdCat = document.createElement('td');
      tdCat.setAttribute('data-label', 'Subcategory');
      tdCat.textContent = (item.subcategory || '').trim();
      tr.appendChild(tdCat);

      var _tdDp = ingDisplayPrice(item);
      var tdUnit = document.createElement('td');
      tdUnit.setAttribute('data-label', 'Unit');
      tdUnit.textContent = _tdDp.unit;
      tr.appendChild(tdUnit);

      var tdPrice = document.createElement('td');
      tdPrice.setAttribute('data-label', 'Price');
      if (_tdDp.price) tdPrice.textContent = formatCurrency(_tdDp.price);
      tr.appendChild(tdPrice);

      var tdCart = document.createElement('td');
      tdCart.setAttribute('data-label', '');
      var ingStockVal = parseInt(item.stock, 10) || 0;
      if (ingStockVal > 0) {
        var ingForCart = {
          name: item.name,
          brand: '',
          retail_instore: '',
          retail_kit: '',
          price_per_unit: item.price_per_unit || '',
          price: item.price_per_unit || '',
          discount: '',
          stock: item.stock,
          time: '',
          sku: item.sku || '',
          unit: item.unit || '',
          low_amount: item.low_amount || '',
          high_amount: item.high_amount || '',
          step: item.step || '',
          _item_type: 'ingredient',
          max_order_qty: item.max_order_qty || '',
          zoho_item_id: item.zoho_item_id || '',
          millable: item.millable || '',
          tax_percentage: item.tax_percentage != null ? item.tax_percentage : 0, // eslint-disable-line eqeqeq -- intentional loose equality to match both null and undefined
          tax_name: item.tax_name || ''
        };
        var ingReserveWrap = document.createElement('div');
        ingReserveWrap.className = 'product-reserve-wrap';
        var ingProductKey = getProductKey(item);
        var ingRenderer = hasWeightConfig(item) ? renderWeightControlCompact : renderReserveControl;
        
        // Standard properties for sync
        ingReserveWrap._reserveProduct = ingForCart;
        ingReserveWrap._reserveKey = ingProductKey;
        ingReserveWrap._reserveRenderer = ingRenderer;
        
        ingRenderer(ingReserveWrap, ingForCart, ingProductKey);
        tdCart.appendChild(ingReserveWrap);
      }
      tr.appendChild(tdCart);
      injectProductSchema(item, 'ingredient');

      var hasDetail = (item.description || '').trim() || item.sku;
      if (hasDetail) {
        // Add chevron
        var iChevron = document.createElement('span');
        iChevron.className = 'table-expand-chevron';
        iChevron.innerHTML = '&#9660;';
        tdName.insertBefore(iChevron, tdName.firstChild);

        var iDetailTr = document.createElement('tr');
        iDetailTr.className = 'table-detail-row';
        var iDetailTd = document.createElement('td');
        iDetailTd.setAttribute('colspan', '5');
        iDetailTd.className = 'table-detail-cell';
        var iDetailContent = document.createElement('div');
        iDetailContent.className = 'table-detail-content';

        if (item.sku) {
          var iImgWrap = document.createElement('div');
          iImgWrap.className = 'table-detail-image';
          var iImg = document.createElement('img');
          setResponsiveImg(iImg, item.sku);
          iImg.alt = item.name || 'Product image';
          iImg.loading = 'lazy';
          iImg.onerror = function() { this.parentElement.remove(); };
          iImgWrap.appendChild(iImg);
          iDetailContent.appendChild(iImgWrap);
        }

        if (item.description) {
          var iTextDiv = document.createElement('div');
          iTextDiv.className = 'table-detail-text';
          var iDescP = document.createElement('p');
          iDescP.textContent = item.description;
          iTextDiv.appendChild(iDescP);
          iDetailContent.appendChild(iTextDiv);
        }

        iDetailTd.appendChild(iDetailContent);
        iDetailTr.appendChild(iDetailTd);

        tbody.appendChild(tr);
        tbody.appendChild(iDetailTr);

        (function(mainRow, detail, chev) {
          var skipClick = false;
          mainRow.addEventListener('mousedown', function(e) {
            if (e.target.closest('.product-reserve-wrap')) skipClick = true;
          });
          mainRow.style.cursor = 'pointer';
          mainRow.addEventListener('click', function(e) {
            if (skipClick) { skipClick = false; return; }
            if (e.target.closest('.product-reserve-wrap')) return;
            var isOpen = detail.classList.toggle('open');
            chev.classList.toggle('open', isOpen);
            mainRow.classList.toggle('expanded', isOpen);
          });
        })(tr, iDetailTr, iChevron);
      } else {
        tbody.appendChild(tr);
      }
    });
    table.appendChild(tbody);
    wrapper.appendChild(table);
  } else {
    var grid = document.createElement('div');
    grid.className = 'product-grid';

    items.forEach(function (item) {
      var card = document.createElement('div');
      card.className = 'product-card';
      if (item.sku) card.setAttribute('data-sku', item.sku);

      var header = document.createElement('div');
      header.className = 'product-card-header';

      var cardName = document.createElement('h4');
      cardName.textContent = item.name;
      header.appendChild(cardName);
      if (item.sku) header.appendChild(buildProductLinkBtn(item.sku));

      var subcat = (item.subcategory || '').trim();
      if (subcat) {
        var catLabel = document.createElement('span');
        catLabel.className = 'product-card-category';
        catLabel.textContent = subcat;
        header.appendChild(catLabel);
      }

      card.appendChild(header);

      // Unit + price detail row
      var _cardDp = ingDisplayPrice(item);
      var unit = _cardDp.unit;
      var priceNum = _cardDp.price;
      if (unit || priceNum) {
        var detailRow = document.createElement('div');
        detailRow.className = 'product-detail-row';
        var details = [];
        if (unit) details.push(unit);
        if (priceNum) details.push(formatCurrency(priceNum));
        for (var d = 0; d < details.length; d++) {
          if (d > 0) {
            var sep = document.createElement('span');
            sep.className = 'detail-sep';
            sep.textContent = '\u00b7';
            detailRow.appendChild(sep);
          }
          var span = document.createElement('span');
          span.textContent = details[d];
          detailRow.appendChild(span);
        }
        card.appendChild(detailRow);
      }

      // Collapsible description (reusing product-notes pattern)
      if (item.description) {
        var notesWrap = document.createElement('div');
        notesWrap.className = 'product-notes';

        var notesToggle = document.createElement('button');
        notesToggle.type = 'button';
        notesToggle.className = 'product-notes-toggle';
        notesToggle.setAttribute('aria-expanded', 'false');
        notesToggle.innerHTML = 'More Information <span class="product-notes-chevron">&#9660;</span>';

        var notesBody = document.createElement('div');
        notesBody.className = 'product-notes-body';
        var notesP = document.createElement('p');
        notesP.textContent = item.description;
        notesBody.appendChild(notesP);

        notesToggle.addEventListener('click', (function (wrap, toggle) {
          return function () {
            var isOpen = wrap.classList.toggle('open');
            toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
          };
        })(notesWrap, notesToggle));

        notesWrap.appendChild(notesToggle);
        notesWrap.appendChild(notesBody);
        card.appendChild(notesWrap);
      }

      // Stock badge
      var stockVal = parseInt(item.stock, 10) || 0;
      var badge = document.createElement('span');
      badge.className = 'stock-badge';
      if (stockVal > 0) {
        badge.classList.add('stock-badge--in');
        badge.textContent = 'In Stock';
      } else {
        badge.classList.add('stock-badge--out');
        badge.textContent = 'Out of Stock';
      }
      card.appendChild(badge);

      if (stockVal > 0) {
        var ingredientForCart = {
          name: item.name,
          brand: '',
          retail_instore: '',
          retail_kit: '',
          price_per_unit: item.price_per_unit || '',
          price: item.price_per_unit || '',
          discount: '',
          stock: item.stock,
          time: '',
          sku: item.sku || '',
          unit: item.unit || '',
          low_amount: item.low_amount || '',
          high_amount: item.high_amount || '',
          step: item.step || '',
          _item_type: 'ingredient',
          max_order_qty: item.max_order_qty || '',
          zoho_item_id: item.zoho_item_id || '',
          millable: item.millable || '',
          tax_percentage: item.tax_percentage != null ? item.tax_percentage : 0, // eslint-disable-line eqeqeq -- intentional loose equality to match both null and undefined
          tax_name: item.tax_name || ''
        };
        var reserveWrap = document.createElement('div');
        reserveWrap.className = 'product-reserve-wrap';
        var productKey = getProductKey(item);
        var renderer = hasWeightConfig(item) ? renderWeightControl : renderReserveControl;
        
        // Standard properties for sync
        reserveWrap._reserveProduct = ingredientForCart;
        reserveWrap._reserveKey = productKey;
        reserveWrap._reserveRenderer = renderer;
        
        renderer(reserveWrap, ingredientForCart, productKey);
        card.appendChild(reserveWrap);
      }

      grid.appendChild(card);
      injectProductSchema(item, 'ingredient');
    });

    wrapper.appendChild(grid);
  }

  catalog.appendChild(wrapper);
}

function buildProductRequestForm() {
  var container = document.getElementById('product-catalog');
  if (!container) return;
  if (document.getElementById('product-request-section')) return; // already built

  var middlewareUrl = (typeof SHEETS_CONFIG !== 'undefined' && SHEETS_CONFIG.MIDDLEWARE_URL)
    ? SHEETS_CONFIG.MIDDLEWARE_URL : '';

  var section = document.createElement('div');
  section.id = 'product-request-section';
  section.className = 'product-request-section';

  section.innerHTML =
    '<h3 class="product-request-heading">Don\'t see what you\'re looking for?</h3>' +
    '<p class="product-request-subtext">Let us know and we\'ll do our best to stock it.</p>' +
    '<form id="product-request-form" class="product-request-form" novalidate>' +
      '<div class="product-request-row">' +
        '<div class="product-request-field">' +
          '<label for="pr-name">Your Name</label>' +
          '<input type="text" id="pr-name" name="name" autocomplete="name" required>' +
        '</div>' +
        '<div class="product-request-field">' +
          '<label for="pr-email">Email Address</label>' +
          '<input type="email" id="pr-email" name="email" autocomplete="email" required>' +
        '</div>' +
      '</div>' +
      '<div class="product-request-field">' +
        '<label for="pr-items">Items You\'d Like Us to Stock</label>' +
        '<textarea id="pr-items" name="items" rows="3" placeholder="e.g. Lalvin EC-1118 yeast, oak chips, glass carboys…" required></textarea>' +
      '</div>' +
      '<button type="submit" class="btn product-request-submit">Send Request</button>' +
      '<p class="product-request-status" id="product-request-status"></p>' +
    '</form>';

  container.appendChild(section);

  var form = document.getElementById('product-request-form');
  var status = document.getElementById('product-request-status');

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    status.textContent = '';
    status.className = 'product-request-status';

    var name = document.getElementById('pr-name').value.trim();
    var email = document.getElementById('pr-email').value.trim();
    var items = document.getElementById('pr-items').value.trim();

    if (!name || !email || !items) {
      status.textContent = 'Please fill in all fields.';
      status.classList.add('product-request-status--error');
      return;
    }

    var submitBtn = form.querySelector('.product-request-submit');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending…';

    var url = middlewareUrl + '/product-requests';

    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name, email: email, items: items })
    })
    .then(function (r) { return r.json(); })
    .then(function (data) {
      if (data.ok) {
        form.reset();
        status.textContent = 'Thanks! We\'ll keep your request in mind.';
        status.classList.add('product-request-status--success');
        submitBtn.disabled = false;
        submitBtn.textContent = 'Send Request';
      } else {
        throw new Error(data.error || 'Submission failed');
      }
    })
    .catch(function (err) {
      status.textContent = err.message || 'Something went wrong. Please try again.';
      status.classList.add('product-request-status--error');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Send Request';
    });
  });
}

// ===== Services =====
var _allServices = [];
var _servicesSortVal = 'name-asc';

function loadServices(callback) {
  var middlewareUrl = (typeof SHEETS_CONFIG !== 'undefined' && SHEETS_CONFIG.MIDDLEWARE_URL)
    ? SHEETS_CONFIG.MIDDLEWARE_URL : '';

  // Fallback: load service data from the committed Zoho snapshot file.
  // This replaces the old Google Sheets published CSV fallback.
  // The snapshot is generated by: npm run snapshot (calls export-snapshot.js).
  function loadFromSnapshot() {
    return fetch('/content/zoho-snapshot.json')
      .then(function (r) {
        if (!r.ok) throw new Error('Snapshot fetch failed: ' + r.status);
        return r.json();
      })
      .then(function (snap) {
        return (snap.services || []);
      });
  }

  var MW_CACHE_KEY = 'sv-services-mw';
  var MW_CACHE_TS_KEY = 'sv-services-mw-ts';
  var MW_CACHE_TTL = 30 * 60 * 1000;

  function getCachedMW() {
    try {
      var data = localStorage.getItem(MW_CACHE_KEY);
      var ts = parseInt(localStorage.getItem(MW_CACHE_TS_KEY), 10) || 0;
      if (data) return { data: JSON.parse(data), fresh: (Date.now() - ts) < MW_CACHE_TTL };
    } catch (e) {}
    return null;
  }

  function setCachedMW(items) {
    try {
      localStorage.setItem(MW_CACHE_KEY, JSON.stringify(items));
      localStorage.setItem(MW_CACHE_TS_KEY, String(Date.now()));
    } catch (e) {}
  }

  function fetchFromMiddleware() {
    return fetch(middlewareUrl + '/api/services')
      .then(function (r) {
        if (!r.ok) throw new Error('Middleware returned ' + r.status);
        return r.json();
      })
      .then(function (data) {
        var items = data.items || [];
        return items.map(function (z) {
          return {
            name: z.name || '',
            price: z.rate != null ? String(z.rate) : '', // eslint-disable-line eqeqeq -- intentional loose equality to match both null and undefined
            description: z.description || '',
            sku: z.sku || '',
            stock: z.stock_on_hand != null ? String(z.stock_on_hand) : '0', // eslint-disable-line eqeqeq -- intentional loose equality to match both null and undefined
            discount: z.discount != null ? String(z.discount) : '0' // eslint-disable-line eqeqeq -- intentional loose equality to match both null and undefined
          };
        });
      });
  }

  function loadFromMiddleware() {
    var cached = getCachedMW();

    if (cached) {
      var promise = Promise.resolve(cached.data);
      if (!cached.fresh) {
        fetchFromMiddleware().then(setCachedMW).catch(function () {});
      }
      return promise;
    }

    return fetchFromMiddleware().then(function (items) {
      setCachedMW(items);
      return items;
    });
  }

  var dataPromise = middlewareUrl
    ? loadFromMiddleware().catch(function () { return loadFromSnapshot(); })
    : loadFromSnapshot();

  dataPromise
    .then(function (items) {
      _allServices = items.filter(function (r) {
        var p = parseFloat(r.price_per_unit || r.rate || r.price || '0') || 0;
        return p > 0;
      });
      renderServices();
      wireServiceEvents();
      if (callback) callback();
    })
    .catch(function () {
      // Both middleware and snapshot failed — show error state with retry
      var catalog = document.getElementById('product-catalog');
      if (catalog) {
        catalog.innerHTML = '';
        var errorDiv = document.createElement('div');
        errorDiv.className = 'catalog-error';
        var errorMsg = document.createElement('p');
        errorMsg.textContent = "Couldn't load products. Check your connection and try again.";
        var retryBtn = document.createElement('button');
        retryBtn.className = 'btn-retry btn-outline';
        retryBtn.type = 'button';
        retryBtn.textContent = 'Try again';
        retryBtn.addEventListener('click', function () {
          loadServices(callback);
        });
        errorDiv.appendChild(errorMsg);
        errorDiv.appendChild(retryBtn);
        catalog.appendChild(errorDiv);
      }
      if (callback) callback();
    });
}

function wireServiceEvents() {
  var searchInput = document.getElementById('service-search');
  if (searchInput) {
    var timer;
    searchInput.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(renderServices, 180);
    });
  }
}

function renderServices() {
  var catalog = document.getElementById('product-catalog');
  if (!catalog) return;

  var sections = catalog.querySelectorAll('.catalog-section, .catalog-no-results, .catalog-divider, .catalog-skeleton-grid');
  sections.forEach(function (el) { el.parentNode.removeChild(el); });

  var searchInput = document.getElementById('service-search');
  var query = searchInput ? searchInput.value.toLowerCase() : '';

  var filtered = _allServices.filter(function (r) {
    if (!query) return true;
    var name = (r.name || '').toLowerCase();
    var desc = (r.desription || r.description || '').toLowerCase();
    return name.indexOf(query) !== -1 || desc.indexOf(query) !== -1;
  });

  filtered.sort(function (a, b) {
    switch (_servicesSortVal) {
      case 'name-asc': return (a.name || '').localeCompare(b.name || '');
      case 'name-desc': return (b.name || '').localeCompare(a.name || '');
      case 'price-asc': return (parseFloat((a.price || '').replace(/[^0-9.]/g, '')) || 0) - (parseFloat((b.price || '').replace(/[^0-9.]/g, '')) || 0);
      case 'price-desc': return (parseFloat((b.price || '').replace(/[^0-9.]/g, '')) || 0) - (parseFloat((a.price || '').replace(/[^0-9.]/g, '')) || 0);
      default: return 0;
    }
  });

  if (filtered.length === 0) {
    var msg = document.createElement('p');
    msg.className = 'catalog-no-results';
    msg.textContent = 'No services found.';
    catalog.appendChild(msg);
    return;
  }

  var wrapper = document.createElement('div');
  wrapper.className = 'catalog-section';

  var sectionHeader = document.createElement('div');
  sectionHeader.className = 'catalog-section-header';
  var heading = document.createElement('h2');
  heading.className = 'catalog-section-title';
  heading.textContent = 'Our Services';
  sectionHeader.appendChild(heading);
  wrapper.appendChild(sectionHeader);

  if (catalogViewMode === 'table') {
    var table = document.createElement('table');
    table.className = 'catalog-table';
    var thead = document.createElement('thead');
    var svcCols = [
      { label: 'Name', sort: 'name' },
      { label: 'Description', sort: null },
      { label: 'Price', sort: 'price' }
    ];
    var svcTheadTr = document.createElement('tr');
    svcCols.forEach(function (col) {
      var th = document.createElement('th');
      th.textContent = col.label;
      if (col.label === 'Price') th.style.textAlign = 'right';
      if (col.sort) {
        th.setAttribute('data-sort', col.sort);
        var arrow = document.createElement('span');
        arrow.className = 'sort-arrow';
        var sortBase = _servicesSortVal.replace(/-asc$|-desc$/, '');
        if (sortBase === col.sort) {
          th.classList.add('sort-active');
          arrow.textContent = _servicesSortVal.indexOf('-desc') !== -1 ? '\u25BC' : '\u25B2';
        } else {
          arrow.textContent = '\u25B2';
        }
        th.appendChild(arrow);
        th.addEventListener('click', (function (sortKey) {
          return function () {
            var base = _servicesSortVal.replace(/-asc$|-desc$/, '');
            if (base === sortKey) {
              _servicesSortVal = sortKey + (_servicesSortVal.indexOf('-asc') !== -1 ? '-desc' : '-asc');
            } else {
              _servicesSortVal = sortKey + '-asc';
            }
            renderServices();
          };
        })(col.sort));
      }
      svcTheadTr.appendChild(th);
    });
    thead.appendChild(svcTheadTr);
    table.appendChild(thead);

    var tbody = document.createElement('tbody');
    filtered.forEach(function (svc) {
      var tr = document.createElement('tr');

      var tdName = document.createElement('td');
      tdName.setAttribute('data-label', 'Name');
      tdName.className = 'table-name';
      tdName.textContent = svc.name || '';
      var discount = parseFloat(svc.discount) || 0;
      if (discount > 0) {
        var badge = document.createElement('span');
        badge.className = 'discount-badge-sm';
        badge.textContent = Math.round(discount) + '% OFF';
        tdName.appendChild(badge);
      }
      tr.appendChild(tdName);

      var tdDesc = document.createElement('td');
      tdDesc.setAttribute('data-label', 'Description');
      tdDesc.textContent = (svc.desription || svc.description || '').trim();
      tr.appendChild(tdDesc);

      var tdPrice = document.createElement('td');
      tdPrice.setAttribute('data-label', 'Price');
      var price = (svc.price || '').trim();
      if (price) {
        tdPrice.className = 'table-prices';
        if (discount > 0) {
          var priceNum = parseFloat(price.replace(/[^0-9.]/g, ''));
          var salePrice = formatCurrency(priceNum * (1 - discount / 100));
          tdPrice.innerHTML = '<span class="table-price-original">' + formatCurrency(price) + '</span><span class="table-price-sale">' + salePrice + '</span>';
        } else {
          tdPrice.textContent = formatCurrency(price);
        }
      }
      tr.appendChild(tdPrice);
      injectProductSchema(svc, 'service');

      var svcDescText = (svc.desription || svc.description || '').trim();
      var svcHasDetail = svcDescText || svc.sku;
      if (svcHasDetail) {
        // Add chevron
        var svcChevron = document.createElement('span');
        svcChevron.className = 'table-expand-chevron';
        svcChevron.innerHTML = '&#9660;';
        tdName.insertBefore(svcChevron, tdName.firstChild);

        var svcDetailTr = document.createElement('tr');
        svcDetailTr.className = 'table-detail-row';
        var svcDetailTd = document.createElement('td');
        svcDetailTd.setAttribute('colspan', '3');
        svcDetailTd.className = 'table-detail-cell';
        var svcDetailContent = document.createElement('div');
        svcDetailContent.className = 'table-detail-content';

        if (svc.sku) {
          var svcImgWrap = document.createElement('div');
          svcImgWrap.className = 'table-detail-image';
          var svcImg = document.createElement('img');
          setResponsiveImg(svcImg, svc.sku);
          svcImg.alt = svc.name || 'Product image';
          svcImg.loading = 'lazy';
          svcImg.onerror = function() { this.parentElement.remove(); };
          svcImgWrap.appendChild(svcImg);
          svcDetailContent.appendChild(svcImgWrap);
        }

        if (svcDescText) {
          var svcTextDiv = document.createElement('div');
          svcTextDiv.className = 'table-detail-text';
          var svcDescP = document.createElement('p');
          svcDescP.textContent = svcDescText;
          svcTextDiv.appendChild(svcDescP);
          svcDetailContent.appendChild(svcTextDiv);
        }

        svcDetailTd.appendChild(svcDetailContent);
        svcDetailTr.appendChild(svcDetailTd);

        tbody.appendChild(tr);
        tbody.appendChild(svcDetailTr);

        (function(mainRow, detail, chev) {
          var skipClick = false;
          mainRow.addEventListener('mousedown', function(e) {
            if (e.target.closest('.product-reserve-wrap')) skipClick = true;
          });
          mainRow.style.cursor = 'pointer';
          mainRow.addEventListener('click', function(e) {
            if (skipClick) { skipClick = false; return; }
            if (e.target.closest('.product-reserve-wrap')) return;
            var isOpen = detail.classList.toggle('open');
            chev.classList.toggle('open', isOpen);
            mainRow.classList.toggle('expanded', isOpen);
          });
        })(tr, svcDetailTr, svcChevron);
      } else {
        tbody.appendChild(tr);
      }
    });
    table.appendChild(tbody);
    wrapper.appendChild(table);
  } else {
    var grid = document.createElement('div');
    grid.className = 'service-bubbles-grid';

    filtered.forEach(function (svc) {
      var bubble = document.createElement('div');
      bubble.className = 'service-bubble';

      var nameEl = document.createElement('h3');
      nameEl.className = 'service-bubble-name';
      nameEl.textContent = svc.name;
      bubble.appendChild(nameEl);

      var descText = (svc.desription || svc.description || '').trim();
      if (descText) {
        var descEl = document.createElement('p');
        descEl.className = 'service-bubble-desc';
        descEl.textContent = descText;
        bubble.appendChild(descEl);
      }

      var price = (svc.price || '').trim();
      var discount = parseFloat(svc.discount) || 0;

      if (price) {
        var footer = document.createElement('div');
        footer.className = 'service-bubble-footer';

        var priceEl = document.createElement('span');
        priceEl.className = 'service-bubble-price';

        if (discount > 0) {
          var priceNum = parseFloat(price.replace(/[^0-9.]/g, ''));
          var salePrice = formatCurrency(priceNum * (1 - discount / 100));
          priceEl.innerHTML = '<s>' + formatCurrency(price) + '</s> ' + salePrice;
          var badge = document.createElement('span');
          badge.className = 'discount-badge-sm';
          badge.textContent = Math.round(discount) + '% OFF';
          footer.appendChild(badge);
        } else {
          priceEl.textContent = formatCurrency(price);
        }

        footer.appendChild(priceEl);
        bubble.appendChild(footer);
      }

      grid.appendChild(bubble);
      injectProductSchema(svc, 'service');
    });

    wrapper.appendChild(grid);
  }

  catalog.appendChild(wrapper);
}

function parseCSVLine(line) {
  var result = [];
  var current = '';
  var inQuotes = false;
  for (var i = 0; i < line.length; i++) {
    var ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        result.push(current);
        current = '';
      } else {
        current += ch;
      }
    }
  }
  result.push(current);
  return result;
}

// ===== Reservation System =====
function initProductTabs() {
  var tabs = document.getElementById('product-tabs');
  if (!tabs) return;

  tabs.addEventListener('click', function (e) {
    var btn = e.target.closest('.product-tab-btn');
    if (!btn) return;

    var tab = btn.getAttribute('data-product-tab');

    // On dedicated tab pages, clicking a tab navigates to that tab's URL
    var currentPage = document.body.getAttribute('data-page');
    var DEDICATED_TAB_PAGES = ['ferment-in-store', 'ingredients-supplies'];
    if (DEDICATED_TAB_PAGES.indexOf(currentPage) !== -1) {
      var TAB_URLS = {
        'kits': '/products/ferment-in-store.html',
        'ingredients': '/products/ingredients-supplies.html'
      };
      if (TAB_URLS[tab] && location.pathname !== TAB_URLS[tab]) {
        location.href = TAB_URLS[tab];
        return;
      }
    }

    _activeCartTab = tab;

    // Swap active button
    var allBtns = tabs.querySelectorAll('.product-tab-btn');
    allBtns.forEach(function (b) {
      b.classList.remove('active');
      b.setAttribute('aria-selected', 'false');
    });
    btn.classList.add('active');
    btn.setAttribute('aria-selected', 'true');

    // Show/hide controls
    var controlIds = ['catalog-controls-kits', 'catalog-controls-ingredients'];
    controlIds.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.classList.add('hidden');
    });
    var activeControls = document.getElementById('catalog-controls-' + tab);
    if (activeControls) activeControls.classList.remove('hidden');

    // Sync view mode to the new tab's preference
    catalogViewMode = getCatalogViewMode(tab);
    syncToggleButtons(catalogViewMode);

    // Show/hide tab-specific notes
    var millNote = document.getElementById('ingredients-mill-note');
    if (millNote) millNote.classList.toggle('hidden', tab !== 'ingredients');
    var pickupNote = document.getElementById('ingredients-pickup-note');
    if (pickupNote) pickupNote.classList.toggle('hidden', tab !== 'ingredients');
    var categoryTeaser = document.getElementById('ingredients-category-teaser');
    if (categoryTeaser) categoryTeaser.classList.toggle('hidden', tab !== 'ingredients');

    var batchNote = document.getElementById('kits-batch-note');
    if (batchNote) batchNote.classList.toggle('hidden', tab !== 'kits');
    var processNote = document.getElementById('kits-process-note');
    if (processNote) processNote.classList.toggle('hidden', tab !== 'kits');
    var priceNote = document.getElementById('kits-price-note');
    if (priceNote) priceNote.classList.toggle('hidden', tab !== 'kits');
    var guaranteeNote = document.getElementById('kits-guarantee-note');
    if (guaranteeNote) guaranteeNote.classList.toggle('hidden', tab !== 'kits');

    // Always show reservation bar if there are items
    updateReservationBar();

    // Clear rendered catalog sections
    var catalog = document.getElementById('product-catalog');
    if (catalog) {
      var sections = catalog.querySelectorAll('.catalog-section, .catalog-no-results, .catalog-divider, .catalog-skeleton-grid, .product-request-section');
      sections.forEach(function (el) { el.parentNode.removeChild(el); });
    }

    // Load the appropriate tab
    if (tab === 'kits') {
      if (applyKitsFilters) {
        applyKitsFilters();
      } else {
        // Products still loading — show skeletons so the user sees loading state
        if (catalog) showCatalogSkeletons(catalog, 6);
      }
    } else if (tab === 'ingredients') {
      if (_allIngredients.length === 0) {
        if (catalog) showCatalogSkeletons(catalog, 8);
        loadIngredients(function () {});
      } else {
        renderIngredients();
      }
    }
  });

  // Arrow key navigation between tabs (WAI-ARIA tabs pattern)
  tabs.addEventListener('keydown', function (e) {
    var allBtns = Array.prototype.slice.call(tabs.querySelectorAll('.product-tab-btn'));
    var idx = allBtns.indexOf(document.activeElement);
    if (idx === -1) return;
    if (e.key === 'ArrowRight') {
      allBtns[(idx + 1) % allBtns.length].focus();
      e.preventDefault();
    } else if (e.key === 'ArrowLeft') {
      allBtns[(idx - 1 + allBtns.length) % allBtns.length].focus();
      e.preventDefault();
    }
  });

  // Wire up ingredients filter/sort toggle
  var ingredientToggle = document.getElementById('ingredient-toggle');
  var ingredientCollapsible = document.getElementById('ingredient-collapsible');
  if (ingredientToggle && ingredientCollapsible) {
    ingredientToggle.addEventListener('click', function () {
      var expanded = ingredientToggle.getAttribute('aria-expanded') === 'true';
      ingredientToggle.setAttribute('aria-expanded', String(!expanded));
      ingredientCollapsible.classList.toggle('open');
    });
  }
}

function initAboutTabs() {
  var tabs = document.getElementById('about-tabs');
  if (!tabs) return;

  var servicesLoaded = false;

  tabs.addEventListener('click', function (e) {
    var btn = e.target.closest('.product-tab-btn');
    if (!btn) return;
    var tab = btn.getAttribute('data-about-tab');

    var allBtns = tabs.querySelectorAll('.product-tab-btn');
    allBtns.forEach(function (b) {
      b.classList.remove('active');
      b.setAttribute('aria-selected', 'false');
    });
    btn.classList.add('active');
    btn.setAttribute('aria-selected', 'true');

    ['info', 'story', 'services'].forEach(function (name) {
      var panel = document.getElementById('about-panel-' + name);
      if (panel) panel.classList.toggle('hidden', name !== tab);
    });

    if (tab === 'services') {
      catalogViewMode = getCatalogViewMode('services');
      syncToggleButtons(catalogViewMode);
      if (!servicesLoaded) {
        servicesLoaded = true;
        loadServices(function () {});
      } else {
        renderServices();
      }
    }
  });

  // Arrow key navigation between tabs (WAI-ARIA tabs pattern)
  tabs.addEventListener('keydown', function (e) {
    var allBtns = Array.prototype.slice.call(tabs.querySelectorAll('.product-tab-btn'));
    var idx = allBtns.indexOf(document.activeElement);
    if (idx === -1) return;
    if (e.key === 'ArrowRight') {
      allBtns[(idx + 1) % allBtns.length].focus();
      e.preventDefault();
    } else if (e.key === 'ArrowLeft') {
      allBtns[(idx - 1 + allBtns.length) % allBtns.length].focus();
      e.preventDefault();
    }
  });

  // ?tab= deep linking (e.g. about.html?tab=services)
  var params = new URLSearchParams(window.location.search);
  var initTab = params.get('tab');
  if (initTab) {
    var targetBtn = tabs.querySelector('[data-about-tab="' + initTab + '"]');
    if (targetBtn) targetBtn.click();
  }
}

// ===== Ingredients & Supplies =====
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
// =============================================================================
// 12a-checkout-validation.js
// Form validation, reCAPTCHA, phone formatting, and kit-visibility helpers.
// Loaded before 12-checkout.js in the concat:js pipeline.
// =============================================================================

// --- C1: reCAPTCHA v3 token helper ---
function getRecaptchaToken(action, callback) {
  if (typeof grecaptcha === 'undefined' || !window.RECAPTCHA_SITE_KEY) {
    callback('');
    return;
  }
  grecaptcha.ready(function () {
    grecaptcha.execute(window.RECAPTCHA_SITE_KEY, { action: action }).then(function (token) {
      callback(token);
    }).catch(function () { callback(''); });
  });
}

// --- H8: Client-side form validation ---
function validateCheckoutForm() {
  var name = document.getElementById('res-name');
  var email = document.getElementById('res-email');
  var phone = document.getElementById('res-phone');
  var errors = [];
  if (!name || !name.value.trim()) errors.push('Name is required');
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) errors.push('Valid email is required');
  if (!phone || !phone.value.trim()) errors.push('Phone number is required');
  // Terms acknowledgement (BPCPA s.18.3): required whenever the page carries
  // the box, except staff-run kiosk checkouts (ID checked and slip signed in
  // store; simplifyKioskCheckout hides the box there).
  var terms = document.getElementById('res-terms');
  if (terms && !terms.checked && !document.body.classList.contains('kiosk-mode')) {
    errors.push('Please tick the box to accept the Terms & Conditions');
  }
  var errorContainer = document.getElementById('form-error-announce') || document.querySelector('[role="alert"]');
  if (errorContainer) {
    errorContainer.textContent = errors.join('. ');
    errorContainer.style.display = errors.length ? '' : 'none';
  }
  return errors.length === 0;
}

// What the customer consented to at checkout; travels with the order as
// terms_accepted / newsletter_opt_in. Missing controls read as false.
function getCheckoutConsent() {
  var terms = document.getElementById('res-terms');
  var news = document.getElementById('res-newsletter');
  return {
    terms_accepted: !!(terms && terms.checked),
    newsletter_opt_in: !!(news && news.checked)
  };
}

// #10/#21: renumber visible stepper digits after hiding steps
function renumberVisibleSteps() {
  var steps = document.querySelectorAll('.stepper-step:not(.hidden)');
  var n = 1;
  steps.forEach(function (step) {
    var digit = step.querySelector('.stepper-digit');
    if (digit) digit.textContent = n++;
  });
}

function formatPhoneInput(rawValue) {
  var digits = rawValue.replace(/\D/g, '').slice(0, 10);
  if (digits.length > 6) {
    return '(' + digits.slice(0, 3) + ') ' + digits.slice(3, 6) + '-' + digits.slice(6);
  } else if (digits.length > 3) {
    return '(' + digits.slice(0, 3) + ') ' + digits.slice(3);
  } else if (digits.length > 0) {
    return '(' + digits;
  }
  return digits;
}

// Auto-format phone input as user types: (604) 567-4565
(function () {
  var phoneInput = document.getElementById('res-phone');
  if (!phoneInput) return;
  phoneInput.addEventListener('input', function () {
    var pos = this.selectionStart;
    var before = this.value.length;
    this.value = formatPhoneInput(this.value);
    var after = this.value.length;
    var newPos = pos + (after - before);
    this.setSelectionRange(newPos, newPos);
  });
})();

function isValidEmail(val) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
}

function isValidPhone(val) {
  var digits = val.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

// Show or hide elements that are only relevant for ferment-in-store kit orders.
// Called on initial render and on every cart re-render so the page stays in sync.
function applyKitSpecificVisibility(hasKits) {
  var kitOnlyIds = [
    'reservation-intro-strip',
    'reservation-guarantee-note',
    'reservation-dropin-note',
    'kit-instore-reminder',
    'res-terms-age'
  ];
  kitOnlyIds.forEach(function (id) {
    var el = document.getElementById(id);
    if (!el) return;
    if (hasKits) {
      el.classList.remove('hidden');
    } else {
      el.classList.add('hidden');
    }
  });
}

function setupContactValidation() {
  var n = document.getElementById('name'); var e = document.getElementById('email'); if (!n && !e) return;
  var err = function (i, m) { i.classList.add('field-error'); var eE = i.parentElement.querySelector('.form-error-msg') || document.createElement('div'); eE.className = 'form-error-msg'; eE.textContent = m; i.parentElement.appendChild(eE); eE.classList.add('visible'); };
  var clr = function (i) { i.classList.remove('field-error'); var eE = i.parentElement.querySelector('.form-error-msg'); if (eE) eE.classList.remove('visible'); };
  if (n) { n.addEventListener('blur', function () { if (!this.value.trim()) err(this, 'Name is required.'); else clr(this); }); n.addEventListener('focus', function () { clr(this); }); }
  if (e) { e.addEventListener('blur', function () { var v = this.value.trim(); if (!v) err(this, 'Email is required.'); else if (!isValidEmail(v)) err(this, 'Invalid email.'); else clr(this); }); e.addEventListener('focus', function () { clr(this); }); }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    getRecaptchaToken: getRecaptchaToken,
    validateCheckoutForm: validateCheckoutForm,
    getCheckoutConsent: getCheckoutConsent,
    renumberVisibleSteps: renumberVisibleSteps,
    formatPhoneInput: formatPhoneInput,
    isValidEmail: isValidEmail,
    isValidPhone: isValidPhone,
    applyKitSpecificVisibility: applyKitSpecificVisibility,
    setupContactValidation: setupContactValidation
  };
}
// =============================================================================
// 12c-checkout-scheduling.js
// Timeslot calendar, slot rendering, and completion estimate helpers.
// Loaded before 12-checkout.js in the concat:js pipeline.
// =============================================================================

// Pure helpers — testable and reusable outside the DOMContentLoaded scope

// Returns the completion estimate text string, or null when the element should be hidden.
// Extracted from updateCompletionEstimate so the date math can be unit-tested independently.
function calcCompletionRange(items, timeslotValue) {
  var maxWeeks = 0;
  var hasTimeProp = false;
  items.forEach(function (item) {
    if (item.time) hasTimeProp = true;
    var weeks = parseInt(item.time, 10);
    if (!isNaN(weeks) && weeks > maxWeeks) maxWeeks = weeks;
  });

  if (maxWeeks === 0) {
    return hasTimeProp ? 'varies' : null;
  }

  var datePart = timeslotValue.split(' ')[0];
  var startDate = new Date(datePart + 'T00:00:00');
  if (isNaN(startDate.getTime())) return null;

  var weekStart = new Date(startDate);
  weekStart.setDate(weekStart.getDate() + (maxWeeks * 7));
  var weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6);

  var opts = { month: 'long', day: 'numeric' };
  var startStr = weekStart.toLocaleDateString('en-US', opts);
  var endOpts = weekStart.getMonth() === weekEnd.getMonth() ? { day: 'numeric' } : opts;
  var endStr = weekEnd.toLocaleDateString('en-US', endOpts);
  var yearStr = weekEnd.getFullYear();

  return 'Estimated ready the week of ' + startStr + '\u2013' + endStr + ', ' + yearStr
    + ' (approximately ' + maxWeeks + ' week' + (maxWeeks !== 1 ? 's' : '')
    + ' from your appointment). This is an estimate \u2014 actual times may vary.';
}

function formatTimeslot(ts) {
  var parts = ts.split(' ');
  if (parts.length < 2) return ts;
  var d = new Date(parts[0] + 'T00:00:00');
  if (isNaN(d.getTime())) return ts;
  var day = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  return day + ' at ' + parts.slice(1).join(' ');
}

function loadTimeslots() {
  var container = document.getElementById('timeslot-groups'); if (!container) return;
  var items = getAllCartItems(); var hasOut = items.some(function (i) { return (i.stock || 0) === 0; });
  var cutoff = null; if (hasOut) { cutoff = new Date(); cutoff.setDate(cutoff.getDate() + 14); cutoff.setHours(0, 0, 0, 0); }
  container.innerHTML = '';
  if (hasOut) { var n = document.createElement('p'); n.className = 'timeslot-notice'; n.textContent = 'Some items need to be ordered. 2-week lead time required.'; container.appendChild(n); }

  var isK = document.body.classList.contains('kiosk-mode');
  if (isK && !hasOut && items.length > 0) {
    var sWrap = document.createElement('div'); sWrap.className = 'start-now-wrap';
    sWrap.innerHTML = '<p class="start-now-note">All items in stock \u2014 start now.</p><button type="button" class="btn start-now-btn">Start Now</button><p class="start-now-or">or choose a timeslot below</p>';
    var imm = document.createElement('input'); imm.type = 'radio'; imm.name = 'timeslot'; imm.value = 'Walk-in \u2014 Immediate'; imm.className = 'hidden';
    container.appendChild(imm);
    sWrap.querySelector('button').addEventListener('click', function () {
      imm.checked = true; this.classList.add('start-now-selected');
      container.querySelectorAll('input[name="timeslot"]:not([value="Walk-in \u2014 Immediate"])').forEach(function (r) { r.checked = false; });
      if (document.getElementById('completion-estimate')) document.getElementById('completion-estimate').classList.add('hidden');
    });
    container.appendChild(sWrap);
  }

  var cal = document.createElement('div'); cal.className = 'cal'; container.appendChild(cal);
  var slots = document.createElement('div'); slots.className = 'cal-slots'; container.appendChild(slots);
  var selD = null; var rIdx = 0; var now = new Date(); var mList = [];
  for (var m = 0; m < 4; m++) { var d = new Date(now.getFullYear(), now.getMonth() + m, 1); mList.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')); }
  var curM = 0; var cache = {};

  function render() {
    cal.innerHTML = ''; var ym = mList[curM]; var y = parseInt(ym.substring(0, 4)); var m = parseInt(ym.substring(5, 7)) - 1;
    var hdr = document.createElement('div'); hdr.className = 'cal-header';
    hdr.innerHTML = '<button type="button" class="cal-nav" ' + (curM === 0 ? 'disabled' : '') + '>\u2039</button>' +
      '<span class="cal-title">' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m] + ' ' + y + '</span>' +
      '<button type="button" class="cal-nav" ' + (curM === mList.length - 1 ? 'disabled' : '') + '>\u203A</button>';
    hdr.querySelectorAll('.cal-nav').forEach(function (b, i) { b.addEventListener('click', function () { if (i === 0) curM--; else curM++; render(); }); });
    cal.appendChild(hdr);
    var grid = document.createElement('div'); grid.className = 'cal-grid';
    ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].forEach(function (l) { var d = document.createElement('div'); d.className = 'cal-dow'; d.textContent = l; grid.appendChild(d); });
    cal.appendChild(grid);

    var mw = (typeof SHEETS_CONFIG !== 'undefined') ? (SHEETS_CONFIG.MIDDLEWARE_URL || '') : '';
    fetch(mw + '/api/bookings/availability?year=' + y + '&month=' + (m + 1)).then(function (r) { return r.json(); }).then(function (data) {
      grid.innerHTML = ''; ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].forEach(function (l) { var d = document.createElement('div'); d.className = 'cal-dow'; d.textContent = l; grid.appendChild(d); });
      var first = new Date(y, m, 1); var start = first.getDay(); var days = new Date(y, m + 1, 0).getDate();
      var today = new Date(); today.setHours(0, 0, 0, 0); var tStr = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
      for (var e = 0; e < start; e++) { var em = document.createElement('div'); em.className = 'cal-day cal-day--disabled'; grid.appendChild(em); }
      var avail = {}; (data.dates || []).forEach(function (d) { avail[d.date] = { available: true, slots: d.slots_count || 0 }; });
      for (var d = 1; d <= days; d++) {
        var ds = y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
        var c = document.createElement('button'); c.type = 'button'; c.className = 'cal-day'; c.textContent = d;
        var cd = new Date(ds + 'T00:00:00'); var past = cd < today; var info = avail[ds]; var hasS = !!(info && info.available); var cut = cutoff && cd < cutoff;
        if (ds === tStr) c.classList.add('cal-day--today'); if (ds === selD) c.classList.add('cal-day--selected');
        if (past || !hasS || cut) { c.classList.add('cal-day--disabled'); c.disabled = true; }
        else {
          c.classList.add('cal-day--available');
          if (info.slots > 0 && info.slots <= 3) { var b = document.createElement('span'); b.className = 'cal-day-spots'; b.textContent = info.slots + ' left'; c.appendChild(b); }
          (function (date) { c.addEventListener('click', function () { selD = date; render(); renderSlots(date); }); })(ds);
        }
        grid.appendChild(c);
      }
    }).catch(function (err) {
      console.error('[calendar] Failed to load availability:', err); // eslint-disable-line no-console -- operational: reports booking-availability load failure for troubleshooting
      grid.innerHTML = '<p class="calendar-error" style="grid-column:1/-1">Unable to load availability. Please refresh or call us at (604) 567-4565.</p>';
    });
  }

  function renderSlots(ds) {
    slots.innerHTML = '<p>Loading times...</p>';
    var mw = (typeof SHEETS_CONFIG !== 'undefined') ? (SHEETS_CONFIG.MIDDLEWARE_URL || '') : '';
    fetch(mw + '/api/bookings/slots?date=' + ds).then(function (r) { return r.json(); }).then(function (data) {
      slots.innerHTML = '<h3>' + new Date(ds + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) + '</h3>';
      var slotList = data.slots || [];
      if (slotList.length === 0) {
        slots.innerHTML += '<p class="calendar-empty">No available times for this date. Please select another day.</p>';
        return;
      }
      // Filter out slots within 2 hours of now (for today only)
      var now = new Date();
      var isToday = ds === now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
      var cutoffMs = isToday ? now.getTime() + (2 * 60 * 60 * 1000) : 0;
      var availableSlots = slotList.filter(function (s) {
        if (!isToday) return true;
        var time = s.time || s;
        var parts = time.match(/(\d+):(\d+)\s*(AM|PM)/i);
        if (!parts) return true;
        var h = parseInt(parts[1], 10);
        var m = parseInt(parts[2], 10);
        var ampm = parts[3].toUpperCase();
        if (ampm === 'PM' && h !== 12) h += 12;
        if (ampm === 'AM' && h === 12) h = 0;
        var slotDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m);
        return slotDate.getTime() >= cutoffMs;
      });

      if (availableSlots.length === 0) {
        slots.innerHTML += '<p class="calendar-empty">No available times remaining today. Please select another day.</p>';
        return;
      }

      var fs = document.createElement('fieldset'); fs.className = 'timeslot-fieldset';
      var g = document.createElement('div'); g.className = 'cal-slots-grid';
      availableSlots.forEach(function (s) {
        var time = s.time || s; var id = 'ts-' + (rIdx++);
        var o = document.createElement('div'); o.className = 'timeslot-option';
        o.innerHTML = '<input type="radio" name="timeslot" id="' + id + '" value="' + ds + ' ' + time + '"><label for="' + id + '">' + time + '</label>';
        g.appendChild(o);
      });
      fs.appendChild(g); slots.appendChild(fs);
    }).catch(function (err) {
      console.error('[calendar] Failed to load slots:', err); // eslint-disable-line no-console -- operational: reports booking-slots load failure for troubleshooting
      slots.innerHTML = '<p class="calendar-error">Unable to load available times. Please refresh or call us at (604) 567-4565.</p>';
    });
  }
  render();
  container.addEventListener('change', function (e) {
    if (e.target.name === 'timeslot') {
      updateCompletionEstimate(e.target.value);
      var sn = container.querySelector('.start-now-btn'); if (sn && e.target.value !== 'Walk-in \u2014 Immediate') sn.classList.remove('start-now-selected');
      setTimeout(function () { var f = document.getElementById('reservation-form-section'); if (f) f.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 600);
    }
  });
}

function updateCompletionEstimate(ts) {
  var estimateEl = document.getElementById('completion-estimate');
  if (estimateEl) estimateEl.removeAttribute('data-default-hint');
  var el = document.getElementById('completion-estimate'); var txt = document.getElementById('completion-estimate-text');
  if (!el || !txt) return; var items = getAllCartItems(); if (items.length === 0) { el.classList.add('hidden'); return; }
  var res = calcCompletionRange(items, ts);
  if (res === null) el.classList.add('hidden'); else { txt.textContent = res; el.classList.remove('hidden'); }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    calcCompletionRange: calcCompletionRange,
    formatTimeslot: formatTimeslot,
    loadTimeslots: loadTimeslots,
    updateCompletionEstimate: updateCompletionEstimate
  };
}
// Milling state — persists across re-renders and page reloads via sessionStorage
var _milledItemKeys = {};      // set of cart item keys the customer wants milled
var _millingServiceItem = null; // Zoho service item for milling fee (fetched lazily)

// Restore milled keys from sessionStorage
try {
  var _savedMilledKeys = sessionStorage.getItem('sv-milled-keys');
  if (_savedMilledKeys) _milledItemKeys = JSON.parse(_savedMilledKeys);
} catch (e) {}

// Test-only: js/lib/order-limits.js is concatenated ahead of this module in the
// browser bundle (inert there — the functions are already defined).
if (typeof orderLimitQtyAllowed === 'undefined' && typeof require === 'function') {
  var _olc = require('../lib/order-limits.js');
  var orderLimitQtyAllowed = _olc.orderLimitQtyAllowed;
  var orderLimitMaxQty = _olc.orderLimitMaxQty;
  var orderLimitIsLooseWeight = _olc.orderLimitIsLooseWeight;
}

// Phase 102 D-05: a cart line's type. Real lines carry item_type (11-cart.js);
// _item_type is the legacy fallback. Only 'kit' lines are promo-eligible, the
// same rule as the Maker's Fee kit count and the server (take-home
// 'kit-purchase', ingredient and service lines are never discounted).
function checkoutLineType(i) { return (i && (i.item_type || i._item_type)) || 'kit'; }
function isPromoEligibleLine(i) { return checkoutLineType(i) === 'kit'; }

// Phase 102 D-03: first cart line /api/checkout would reject (qty over the
// limit, or a fractional count line), or null when every line is fine. Run
// before the card is charged so an honest customer is never charged then voided.
function lineLimitStock(item) {
  var t = item.item_type || item._item_type || 'kit';
  return (t === 'ingredient' || t === 'service') ? parseFloat(item.stock) : undefined;
}

// Quantity cap for a checkout table row: the cart's getLineQtyLimit (11-cart.js),
// falling back to getEffectiveMax where the cart module is not loaded.
function checkoutLineLimit(item) {
  return (typeof getLineQtyLimit === 'function') ? getLineQtyLimit(item) : getEffectiveMax(item);
}

function findLineOverLimit(items) {
  for (var i = 0; i < items.length; i++) {
    var it = items[i];
    if (!orderLimitQtyAllowed(parseFloat(it.qty), it.unit, lineLimitStock(it), it.max_order_qty)) return it;
  }
  return null;
}

function showLineOverLimitToast(item) {
  var limit = orderLimitMaxQty(item.unit, lineLimitStock(item), item.max_order_qty);
  showToast('Please change the quantity of ' + (item.name || 'an item') + ' (limit ' + limit + ') before paying.', 'error');
}

function saveMilledKeys() {
  try {
    var keys = Object.keys(_milledItemKeys);
    if (keys.length > 0) {
      sessionStorage.setItem('sv-milled-keys', JSON.stringify(_milledItemKeys));
    } else {
      sessionStorage.removeItem('sv-milled-keys');
    }
  } catch (e) {}
}

// Maker's fee state
var _makersFeeItem = null;     // Zoho item for MAKERS-FEE (fetched lazily when kits present)
var _materialsFeeItem = null;  // Zoho item for MAT-FEE (fetched lazily when kits present)
var _makersFeeLoaded = false;  // true once fetch has been attempted (covers both fee items)
var _prevHasKits = null;       // tracks previous hasKits state to avoid redundant timeslot reloads

// Payment state
var _paymentConfig = null;
var _helcimTransactionId = null;
var _helcimCheckoutToken = null;
var _helcimSecretToken = null;
var _helcimInvoiceNumber = null; // D-08: server-minted payment reference bound at initialize; never logged
var _awaitingPaymentSubmit = false;
var _checkoutSubmitting = false;
var _paymentChargeInFlight = false;
var _checkoutIdempotencyKey = null;
var _PAYMENT_COOLDOWN_MS = 30000;
var _paymentCooldownTimer = null;

// H3: Reset payment state when page is restored from bfcache
window.addEventListener('pageshow', function (event) {
  if (event.persisted) {
    _helcimTransactionId = null;
    _helcimCheckoutToken = null;
    _helcimSecretToken = null;
    _helcimInvoiceNumber = null;
    _checkoutIdempotencyKey = null;
    _checkoutSubmitting = false;
    clearPaymentCooldown();
  }
});

// Dual-cart state — set true when both ferment and ingredient carts have items
// and the page is loaded without a ?cart= param (or with no specific single-cart intent)
var _isDualCart = false;

// Promo code state — set when a valid promo code is applied at checkout
var _promoApplied = null; // { code: 'FIRSTBATCH', discountPct: 20 } or null

function extractHelcimTransactionId(postMessageData) {
  var em = postMessageData && postMessageData.eventMessage;
  if (typeof em === 'string') { try { em = JSON.parse(em); } catch (e) { return ''; } }
  // Helcim wraps the response: { data: { hash, data: { transactionId, ... } }, status: 200 }
  var inner = em && em.data && em.data.data;
  if (inner && inner.transactionId) return String(inner.transactionId);
  // Fallback: flat structure (em.data.transactionId)
  var flat = em && em.data;
  return (flat && flat.transactionId) ? String(flat.transactionId) : '';
}

// --- Checkout form draft persistence ---
var _FORM_DRAFT_KEY = 'sv-checkout-form-draft';

function saveCheckoutFormDraft() {
  try {
    var name  = (document.getElementById('res-name')  || {}).value || '';
    var email = (document.getElementById('res-email') || {}).value || '';
    var phone = (document.getElementById('res-phone') || {}).value || '';
    if (!name && !email && !phone) {
      localStorage.removeItem(_FORM_DRAFT_KEY);
      return;
    }
    localStorage.setItem(_FORM_DRAFT_KEY, JSON.stringify({ name: name, email: email, phone: phone }));
  } catch (e) {}
}

function restoreCheckoutFormDraft() {
  try {
    var raw = localStorage.getItem(_FORM_DRAFT_KEY);
    if (!raw) return;
    var draft = JSON.parse(raw);
    if (!draft.name && !draft.email && !draft.phone) return;
    var nameEl  = document.getElementById('res-name');
    var emailEl = document.getElementById('res-email');
    var phoneEl = document.getElementById('res-phone');
    if (nameEl  && draft.name)  nameEl.value  = draft.name;
    if (emailEl && draft.email) emailEl.value = draft.email;
    if (phoneEl && draft.phone) phoneEl.value = draft.phone;
  } catch (e) {}
}

function clearCheckoutFormDraft() {
  try { localStorage.removeItem(_FORM_DRAFT_KEY); } catch (e) {}
}

// Form validation functions defined in 12a-checkout-validation.js:
//   getRecaptchaToken, validateCheckoutForm, renumberVisibleSteps,
//   formatPhoneInput, isValidEmail, isValidPhone,
//   applyKitSpecificVisibility, setupContactValidation

// Scheduling functions defined in 12c-checkout-scheduling.js:
//   calcCompletionRange, formatTimeslot, loadTimeslots, updateCompletionEstimate

// In Node/test environment, load the sub-modules so their exports are available.
(function () {
  if (typeof module !== 'undefined' && module.exports) {
    var _valMod = require('./12a-checkout-validation');
    var _schMod = require('./12c-checkout-scheduling');
    // Bring extracted functions into scope for the module.exports block below
    if (typeof getRecaptchaToken === 'undefined') { getRecaptchaToken = _valMod.getRecaptchaToken; }
    if (typeof validateCheckoutForm === 'undefined') { validateCheckoutForm = _valMod.validateCheckoutForm; }
    if (typeof getCheckoutConsent === 'undefined') { getCheckoutConsent = _valMod.getCheckoutConsent; }
    if (typeof renumberVisibleSteps === 'undefined') { renumberVisibleSteps = _valMod.renumberVisibleSteps; }
    if (typeof formatPhoneInput === 'undefined') { formatPhoneInput = _valMod.formatPhoneInput; }
    if (typeof isValidEmail === 'undefined') { isValidEmail = _valMod.isValidEmail; }
    if (typeof isValidPhone === 'undefined') { isValidPhone = _valMod.isValidPhone; }
    if (typeof applyKitSpecificVisibility === 'undefined') { applyKitSpecificVisibility = _valMod.applyKitSpecificVisibility; }
    if (typeof setupContactValidation === 'undefined') { setupContactValidation = _valMod.setupContactValidation; }
    if (typeof calcCompletionRange === 'undefined') { calcCompletionRange = _schMod.calcCompletionRange; }
    if (typeof formatTimeslot === 'undefined') { formatTimeslot = _schMod.formatTimeslot; }
    if (typeof loadTimeslots === 'undefined') { loadTimeslots = _schMod.loadTimeslots; }
    if (typeof updateCompletionEstimate === 'undefined') { updateCompletionEstimate = _schMod.updateCompletionEstimate; }
  }
}());

// --- H4: Determine which cart to use based on ?cart= URL param ---
function getActiveCheckoutCart() {
  var params = new URLSearchParams(window.location.search);
  var cartParam = params.get('cart');
  if (cartParam === 'ferment') return FERMENT_CART_KEY;
  if (cartParam === 'ingredient') return INGREDIENT_CART_KEY;
  return null; // show all / merged
}

function initReservationPage() {
  // H4: Filter items by ?cart= URL param if present; fall back to all items if that cart is empty
  var _checkoutCartKey = getActiveCheckoutCart();
  var initialItems = _checkoutCartKey ? getReservation(_checkoutCartKey) : getAllCartItems();
  if (initialItems.length === 0 && _checkoutCartKey) {
    // Specific cart is empty — fall back to all items so kit items are never silently lost
    initialItems = getAllCartItems();
  }
  if (initialItems.length === 0) {
    setTimeout(function () { window.location.href = '/products.html'; }, 1500);
  }

  // Dual-cart detection: both carts have items AND no specific ?cart= param forces a single cart
  var _dualFermentItems = getReservation(FERMENT_CART_KEY);
  var _dualIngredientItems = getReservation(INGREDIENT_CART_KEY);
  if (!_checkoutCartKey && _dualFermentItems.length > 0 && _dualIngredientItems.length > 0) {
    _isDualCart = true;
  }

  initCheckoutStepper();

  // M1: Show which cart is being checked out
  var params = new URLSearchParams(window.location.search);
  var cartParam = params.get('cart');

  var initialHasKits = initialItems.some(function (item) { return (item.item_type || 'kit') === 'kit'; });

  // Fetch maker's fee item lazily when kit items are present
  var mwUrlForFees = (typeof SHEETS_CONFIG !== 'undefined') ? (SHEETS_CONFIG.MIDDLEWARE_URL || '') : '';
  if (initialHasKits && mwUrlForFees && !_makersFeeLoaded) {
    _makersFeeLoaded = true;
    fetch(mwUrlForFees + '/api/services')
      .then(function (r) { return r.json(); })
      .then(function (data) {
        var services = data.items || [];
        for (var i = 0; i < services.length; i++) {
          var sku = (services[i].sku || services[i].item_code || '').toUpperCase();
          var name = (services[i].name || '').toLowerCase();
          if (sku === 'MAKERS-FEE' || name.indexOf('makers fee') !== -1 || name.indexOf("maker's fee") !== -1) {
            _makersFeeItem = services[i];
          }
          if (sku === 'MAT-FEE' || name.indexOf('materials fee') !== -1) {
            _materialsFeeItem = services[i];
          }
        }
        renderReservationItems();
      })
      .catch(function () {});
  }

  // Fetch milling service item if cart contains any grain ingredients
  var hasMillableGrains = initialItems.some(function (item) {
    return (item.item_type || '') === 'ingredient' && isWeightUnit(item.unit) &&
      (item.millable || '').toLowerCase() === 'true';
  });
  if (hasMillableGrains && mwUrlForFees && !_millingServiceItem) {
    fetch(mwUrlForFees + '/api/services')
      .then(function (r) { return r.json(); })
      .then(function (data) {
        var services = data.items || [];
        for (var i = 0; i < services.length; i++) {
          if ((services[i].name || '').toLowerCase().indexOf('mill') !== -1) {
            _millingServiceItem = services[i];
            break;
          }
        }
        // Re-render whichever section contains the milling UI
        if (_isDualCart) {
          renderCheckoutIngredientSection();
        } else {
          renderReservationItems();
        }
      })
      .catch(function () {});
  }

  renderReservationItems();
  restoreCheckoutFormDraft();

  var items = getAllCartItems();
  var hasKits = items.some(function (item) { return (item.item_type || 'kit') === 'kit'; });

  if (hasKits) {
    loadTimeslots();
    var estimateEl = document.getElementById('completion-estimate');
    var estimateText = document.getElementById('completion-estimate-text');
    if (estimateEl && estimateText && estimateEl.classList.contains('hidden')) {
      estimateEl.classList.remove('hidden');
      estimateText.textContent = 'Your batch will be ready to bottle approximately 4\u20136 weeks after your start date. We\u2019ll notify you when it\u2019s time.';
      estimateEl.setAttribute('data-default-hint', '1');
    }
  } else {
    var picker = document.getElementById('timeslot-picker');
    if (picker) picker.classList.add('hidden');
    var step2 = document.querySelector('.stepper-step[data-step="2"]');
    if (step2) { step2.classList.add('hidden'); step2.setAttribute('aria-hidden', 'true'); }
    renumberVisibleSteps();
  }

  var pageH1 = document.querySelector('.page-header h1');
  if (pageH1) pageH1.style.visibility = '';

  (function () {
    function addContinueBtn(sectionId, targetId, label) {
      var section = document.getElementById(sectionId);
      var target = document.getElementById(targetId);
      if (!section || !target) return;
      var wrap = document.createElement('div');
      wrap.className = 'checkout-continue-wrap';
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn checkout-continue-btn';
      btn.textContent = label;
      btn.addEventListener('click', function () {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      wrap.appendChild(btn);
      section.appendChild(wrap);
    }
    addContinueBtn('reservation-list', hasKits ? 'timeslot-picker' : 'reservation-form-section',
      hasKits ? 'Continue \u2014 Select a time \u203A' : 'Continue \u2014 Your details \u203A');
    if (hasKits) {
      addContinueBtn('timeslot-picker', 'reservation-form-section', 'Continue \u2014 Your details \u203A');
    }
  }());

  applyKitSpecificVisibility(hasKits);

  if (!hasKits && items.length > 0) {
    var pageTitle = document.querySelector('[data-content="page-title"]');
    if (pageTitle) pageTitle.textContent = 'Complete Your Order';
    document.title = 'Order | Steins & Vines';
    var reservedTitle = document.querySelector('[data-content="reserved-items-title"]');
    if (reservedTitle) reservedTitle.textContent = 'Your items';
    var submitBtn = document.querySelector('[data-content="submit-btn"]');
    if (submitBtn) submitBtn.textContent = 'Submit Payment';
    var formNote = document.querySelector('[data-content="form-note"]');
    if (formNote) formNote.textContent = 'A confirmation email will be sent to the address provided above. All orders are in-store pickup only.';
  }

  // Dual-cart: customise labels and submit button before setup
  if (_isDualCart) {
    var dualPageTitle = document.querySelector('[data-content="page-title"]');
    if (dualPageTitle) dualPageTitle.textContent = 'Complete Your Orders';
    document.title = 'Checkout | Steins & Vines';
    var dualSubmitBtn = document.querySelector('[data-content="submit-btn"]');
    if (dualSubmitBtn) dualSubmitBtn.textContent = 'Submit Payment';

    // Update timeslot heading to clarify it's for ferment only
    var timeslotTitle = document.querySelector('#timeslot-picker [data-content="timeslot-title"]');
    if (timeslotTitle) timeslotTitle.textContent = 'Select a Timeslot for Your Ferment Booking';
    var timeslotPicker = document.getElementById('timeslot-picker');
    if (timeslotPicker) {
      var timeslotNote = document.createElement('p');
      timeslotNote.className = 'dual-cart-timeslot-note';
      timeslotNote.textContent = 'Your ingredient order will be held for in-store pickup \u2014 no timeslot needed.';
      timeslotPicker.insertBefore(timeslotNote, timeslotPicker.querySelector('#timeslot-groups'));
    }
  }

  setupReservationForm();

  // Dual-cart: render the banner and ingredient section after main form is set up
  if (_isDualCart) {
    renderDualCartBanner();
    renderCheckoutIngredientSection();
  }
}

function initCheckoutStepper() {
  var stepper = document.getElementById('checkout-stepper');
  if (!stepper) return;
  var stepSections = { 1: 'reservation-list', 2: 'timeslot-picker', 3: 'reservation-form-section', 4: 'reservation-confirm' };
  stepper.querySelectorAll('.stepper-step').forEach(function (step) {
    step.addEventListener('click', function () {
      if (!step.classList.contains('stepper-step--done')) return;
      var section = document.getElementById(stepSections[parseInt(step.getAttribute('data-step'), 10)]);
      if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var stepNum = parseInt(entry.target.getAttribute('data-checkout-step'), 10);
          if (stepNum) updateStepper(stepNum);
        }
      });
    }, { threshold: 0.3, rootMargin: '-80px 0px 0px 0px' });
    document.querySelectorAll('[data-checkout-step]').forEach(function (s) { observer.observe(s); });
  }
}

function updateStepper(activeStep) {
  document.querySelectorAll('.stepper-step').forEach(function (step) {
    var num = parseInt(step.getAttribute('data-step'), 10);
    step.classList.remove('stepper-step--active', 'stepper-step--done');
    if (num < activeStep) step.classList.add('stepper-step--done');
    else if (num === activeStep) step.classList.add('stepper-step--active');
  });
}

function refreshReservationDependents() {
  var items = getAllCartItems();
  var hasKits = items.some(function (item) { return (item.item_type || 'kit') === 'kit'; });
  var kitsJustAppeared = (hasKits && _prevHasKits !== true);
  _prevHasKits = hasKits;

  if (hasKits) {
    if (kitsJustAppeared) { loadTimeslots(); }
    var selected = document.querySelector('input[name="timeslot"]:checked');
    if (selected) updateCompletionEstimate(selected.value);
    else if (document.getElementById('completion-estimate')) document.getElementById('completion-estimate').classList.add('hidden');
  } else {
    var picker = document.getElementById('timeslot-picker');
    if (picker) picker.classList.add('hidden');
  }

  var mwUrl = (typeof SHEETS_CONFIG !== 'undefined') ? (SHEETS_CONFIG.MIDDLEWARE_URL || '') : '';
  if (hasKits && mwUrl && !_makersFeeLoaded) {
    _makersFeeLoaded = true;
    fetch(mwUrl + '/api/services').then(function (r) { return r.json(); }).then(function (data) {
      var svcs = data.items || [];
      for (var i = 0; i < svcs.length; i++) {
        var sku = (svcs[i].sku || svcs[i].item_code || '').toUpperCase();
        var name = (svcs[i].name || '').toLowerCase();
        if (sku === 'MAKERS-FEE' || name.indexOf('makers fee') !== -1) {
          _makersFeeItem = svcs[i];
        }
        if (sku === 'MAT-FEE' || name.indexOf('materials fee') !== -1) {
          _materialsFeeItem = svcs[i];
        }
      }
      renderReservationItems();
    }).catch(function () {});
  }
}

// =============================================================================
// Promo code functions
// =============================================================================

function applyPromoCode() {
  var codeInput = document.getElementById('promo-code-input');
  var code = (codeInput ? codeInput.value : '').trim();
  var promoEmailEl = document.getElementById('promo-email-input');
  var mainEmailEl = document.getElementById('res-email');
  var email = (promoEmailEl ? promoEmailEl.value : '').trim();
  if (!email && mainEmailEl) email = mainEmailEl.value.trim();
  var msgEl = document.getElementById('promo-code-msg');
  var applyBtn = document.getElementById('promo-code-apply');

  // Clear previous messages
  if (msgEl) { msgEl.textContent = ''; msgEl.className = 'promo-code-msg'; }

  // Validate client-side
  if (!code) {
    if (msgEl) { msgEl.textContent = 'Enter a promo code.'; msgEl.className = 'promo-code-msg promo-code-msg--error'; }
    return;
  }
  if (!email || email.indexOf('@') === -1) {
    if (msgEl) { msgEl.textContent = 'Please enter your email to apply the code.'; msgEl.className = 'promo-code-msg promo-code-msg--error'; }
    if (promoEmailEl) promoEmailEl.focus();
    return;
  }

  // Sync promo email to the main checkout email field
  if (mainEmailEl && !mainEmailEl.value.trim()) mainEmailEl.value = email;

  // Loading state
  if (applyBtn) { applyBtn.textContent = 'Checking...'; applyBtn.classList.add('btn-loading'); applyBtn.setAttribute('aria-disabled', 'true'); }

  var mw = (typeof SHEETS_CONFIG !== 'undefined') ? (SHEETS_CONFIG.MIDDLEWARE_URL || '') : '';
  fetch(mw + '/api/promo/validate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: code, email: email })
  }).then(function (r) { return r.json().then(function (d) { return { status: r.status, data: d }; }); })
  .then(function (result) {
    if (result.data.ok) {
      _promoApplied = { code: result.data.code, discountPct: result.data.discountPct };
      renderReservationItems(); // re-render with discount badges + applied chip
      if (_isDualCart) renderCheckoutIngredientSection();
    } else {
      if (msgEl) { msgEl.textContent = result.data.error || 'Invalid promo code.'; msgEl.className = 'promo-code-msg promo-code-msg--error'; }
      if (applyBtn) { applyBtn.textContent = 'Apply Code'; applyBtn.classList.remove('btn-loading'); applyBtn.removeAttribute('aria-disabled'); }
    }
  }).catch(function () {
    if (msgEl) { msgEl.textContent = 'Could not verify code — check your connection and try again.'; msgEl.className = 'promo-code-msg promo-code-msg--error'; }
    if (applyBtn) { applyBtn.textContent = 'Apply Code'; applyBtn.classList.remove('btn-loading'); applyBtn.removeAttribute('aria-disabled'); }
  });
}

// The "Estimated ready the week of ..." line the customer saw before paying.
// Sent with the ferment order so the confirmation email (the customer's copy of
// the contract) carries the same completion date. Empty when nothing is shown.
function getReadyEstimateForCheckout() {
  var wrap = document.getElementById('completion-estimate');
  var textEl = document.getElementById('completion-estimate-text');
  if (!wrap || !textEl || wrap.classList.contains('hidden')) return '';
  return (textEl.textContent || '').trim().substring(0, 200);
}

function renderPromoWidget(container) {
  // Only render for ferment cart (not ingredient-only checkout)
  var cartKey = (typeof URLSearchParams !== 'undefined')
    ? (new URLSearchParams(window.location.search).get('cart') || 'ferment')
    : 'ferment';
  if (cartKey === 'ingredient') return;

  // D-05: no promo box when nothing being checked out can take the discount
  var _promoCartKey = getActiveCheckoutCart();
  var _promoItems = _isDualCart ? getReservation(FERMENT_CART_KEY)
    : (_promoCartKey ? getReservation(_promoCartKey) : getAllCartItems());
  if (_promoItems.length === 0 && _promoCartKey && !_isDualCart) _promoItems = getAllCartItems();
  if (!_promoItems.some(isPromoEligibleLine)) return;

  var row = document.createElement('div');
  row.className = 'promo-code-row';
  row.id = 'promo-code-row';

  if (_promoApplied) {
    // Applied state: show chip with remove button
    row.innerHTML =
      '<div class="promo-code-applied" id="promo-code-applied">' +
        '<span class="promo-code-chip">' +
          '<span class="promo-code-chip-label">FIRSTBATCH — 20% off kits</span>' +
          '<button type="button" class="promo-code-remove" aria-label="Remove promo code">Remove Code</button>' +
        '</span>' +
      '</div>';
    var removeBtn = row.querySelector('.promo-code-remove');
    if (removeBtn) {
      removeBtn.addEventListener('click', function () {
        _promoApplied = null;
        renderReservationItems();
        if (_isDualCart) renderCheckoutIngredientSection();
      });
    }
  } else {
    // Not-applied state: show email + code inputs with apply button
    var existingEmail = '';
    var mainEmailEl = document.getElementById('res-email');
    if (mainEmailEl && mainEmailEl.value.trim()) existingEmail = mainEmailEl.value.trim();
    row.innerHTML =
      '<div class="promo-code-field">' +
        '<label class="promo-code-label">Have a promo code?</label>' +
        '<span id="promo-code-hint" class="promo-code-hint">FIRSTBATCH takes 20% off kits and fees on your first batch. One use per email address; can\u2019t be combined with other offers.</span>' +
        '<div class="promo-code-input-wrap">' +
          '<input type="email" id="promo-email-input" class="promo-code-input promo-code-email"' +
          ' placeholder="Your email" autocomplete="email" inputmode="email"' +
          ' value="' + escapeHTML(existingEmail) + '" />' +
          '<input type="text" id="promo-code-input" class="promo-code-input"' +
          ' placeholder="Code" autocomplete="off"' +
          ' aria-describedby="promo-code-msg" maxlength="32" />' +
          '<button type="button" id="promo-code-apply" class="btn promo-code-apply-btn">Apply</button>' +
        '</div>' +
        '<span id="promo-code-msg" class="promo-code-msg" role="status" aria-live="polite"></span>' +
      '</div>';
    var applyBtn = row.querySelector('#promo-code-apply');
    if (applyBtn) {
      applyBtn.addEventListener('click', applyPromoCode);
    }
    // Sync promo email → main checkout email on input
    var promoEmailInput = row.querySelector('#promo-email-input');
    if (promoEmailInput) {
      promoEmailInput.addEventListener('input', function () {
        var mainEl = document.getElementById('res-email');
        if (mainEl) mainEl.value = promoEmailInput.value;
      });
      promoEmailInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); applyPromoCode(); }
      });
    }
    // Allow Enter key in code input to trigger apply
    var inputEl = row.querySelector('#promo-code-input');
    if (inputEl) {
      inputEl.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); applyPromoCode(); }
      });
    }
  }

  container.appendChild(row);
}

function renderReservationItems() {
  var container = document.getElementById('reservation-items');
  var emptyMsg = document.getElementById('reservation-empty');
  if (!container) return;

  // H4: Only show items from the active checkout cart (based on ?cart= URL param)
  // In dual-cart mode, Section A shows only ferment items; ingredient items are in Section B.
  // Fall back to all items if the specific cart is empty (prevents silent loss of kit items)
  var _renderCartKey = getActiveCheckoutCart();
  var items;
  if (_isDualCart) {
    items = getReservation(FERMENT_CART_KEY);
  } else {
    items = _renderCartKey ? getReservation(_renderCartKey) : getAllCartItems();
    if (items.length === 0 && _renderCartKey) items = getAllCartItems();
  }
  var hasKits = items.some(function (i) { return (i.item_type || 'kit') === 'kit'; });
  applyKitSpecificVisibility(hasKits);
  container.innerHTML = '';

  if (items.length === 0) {
    if (emptyMsg) {
      // Adjust empty state copy based on cart type
      var emptyTextEl = emptyMsg.querySelector('[data-content="reserved-empty-text"]');
      var emptyLinkEl = emptyMsg.querySelector('[data-content="reserved-empty-link"]');
      var isIngCart = _renderCartKey === INGREDIENT_CART_KEY;
      if (emptyTextEl) emptyTextEl.textContent = isIngCart ? 'Your cart is empty.' : 'No items reserved.';
      if (emptyLinkEl) {
        emptyLinkEl.textContent = isIngCart ? 'Browse ingredients' : 'Browse our catalog';
        emptyLinkEl.setAttribute('href', isIngCart ? '/ingredients.html' : '/products.html');
      }
      emptyMsg.classList.remove('hidden');
    }
    // In dual-cart mode only hide the form if the ingredient cart is also empty
    var ingStillHasItems = _isDualCart && getReservation(INGREDIENT_CART_KEY).length > 0;
    if (!ingStillHasItems) {
      ['timeslot-picker', 'reservation-form-section'].forEach(function(id) {
        var el = document.getElementById(id); if (el) el.classList.add('hidden');
      });
    }
    return;
  }

  if (emptyMsg) emptyMsg.classList.add('hidden');
  var picker = document.getElementById('timeslot-picker');
  var formSection = document.getElementById('reservation-form-section');
  if (picker) { if (hasKits) picker.classList.remove('hidden'); else picker.classList.add('hidden'); }
  if (formSection) formSection.classList.remove('hidden');

  // --- M15: Cross-cart note ---
  var fermentItems = getReservation(FERMENT_CART_KEY);
  var ingredientItems = getReservation(INGREDIENT_CART_KEY);
  var cartParam = (new URLSearchParams(window.location.search)).get('cart');
  if (cartParam === 'ferment' && ingredientItems.length > 0) {
    var crossNote = document.createElement('p');
    crossNote.className = 'cart-cross-note';
    crossNote.textContent = 'You also have items in your Ingredients & Supplies cart. These are separate \u2014 you\u2019ll need to check out separately.';
    container.appendChild(crossNote);
  } else if (cartParam === 'ingredient' && fermentItems.length > 0) {
    var crossNote = document.createElement('p');
    crossNote.className = 'cart-cross-note';
    crossNote.textContent = 'You also have items in your Ferment-in-Store cart. These are separate \u2014 you\u2019ll need to check out separately.';
    container.appendChild(crossNote);
  }

  var table = document.createElement('table');
  table.className = 'catalog-table reservation-table';
  var thead = document.createElement('thead');
  var hasTime = items.some(function (it) { return (it.time || '').trim() !== ''; });
  var hasBrand = items.some(function (it) { return (it.brand || '').trim() !== ''; });
  var hasManufacturer = items.some(function (it) { return (it.manufacturer || '').trim() !== ''; });
  var theadTr = document.createElement('tr');
  ['Name', 'Type', 'Producer', 'Brand', 'Time', 'Price', 'Status', 'Qty', ''].forEach(function (label) {
    if (label === 'Time' && !hasTime) return;
    if (label === 'Brand' && !hasBrand) return;
    if (label === 'Producer' && !hasManufacturer) return;
    var th = document.createElement('th'); th.textContent = label;
    if (label === 'Price') th.style.textAlign = 'right';
    if (label === 'Status') th.style.textAlign = 'center';
    if (label === '') th.style.textAlign = 'right';
    if (label === 'Type') th.className = 'res-col-type';
    if (label === 'Qty') th.className = 'res-col-qty';
    theadTr.appendChild(th);
  });
  thead.appendChild(theadTr); table.appendChild(thead);
  var colCount = theadTr.children.length;

  var tbody = document.createElement('tbody');
  var totalKitQty = 0;
  items.forEach(function (item) {
    if ((item.item_type || 'kit') === 'kit') {
      totalKitQty += (parseFloat(item.qty) || 1);
    }
    var tr = document.createElement('tr');

    // Name + discount badge + bottle yield for kits
    var tdName = document.createElement('td');
    tdName.setAttribute('data-label', 'Name');
    var nameSpan = document.createElement('span');
    nameSpan.className = 'table-name';
    nameSpan.textContent = item.name;
    tdName.appendChild(nameSpan);
    // Apply promo discount to kits at render time (NOT persisted to localStorage)
    var effectiveDiscount = parseFloat(item.discount) || 0;
    if (_promoApplied && isPromoEligibleLine(item)) {
      effectiveDiscount = _promoApplied.discountPct;
    }
    if (effectiveDiscount > 0) {
      var badge = document.createElement('span');
      badge.className = 'discount-badge-sm';
      badge.textContent = Math.round(effectiveDiscount) + '% OFF';
      tdName.appendChild(badge);
    }
    if ((item.item_type || 'kit') === 'kit') {
      var batchL = parseFloat(item['batch_size_(l)'] || item.batch_size_liters || 23);
      var bottlesApprox = Math.floor(batchL * 1000 / 750) - 1;
      var yieldSpan = document.createElement('span');
      yieldSpan.className = 'table-name-sub';
      yieldSpan.textContent = '~' + bottlesApprox + ' bottles';
      tdName.appendChild(yieldSpan);
    }
    tr.appendChild(tdName);

    // Type
    var tdType = document.createElement('td');
    tdType.setAttribute('data-label', 'Type');
    tdType.className = 'res-col-type';
    var typeLabel = (item.item_type || 'kit').charAt(0).toUpperCase() + (item.item_type || 'kit').slice(1);
    tdType.textContent = typeLabel;
    tr.appendChild(tdType);

    // Producer
    if (hasManufacturer) {
      var tdManufacturer = document.createElement('td');
      tdManufacturer.setAttribute('data-label', 'Producer');
      tdManufacturer.textContent = item.manufacturer || '';
      tr.appendChild(tdManufacturer);
    }

    // Brand
    if (hasBrand) {
      var tdBrand = document.createElement('td');
      tdBrand.setAttribute('data-label', 'Brand');
      tdBrand.textContent = item.brand || '';
      tr.appendChild(tdBrand);
    }

    // Time
    if (hasTime) {
      var tdTime = document.createElement('td');
      tdTime.setAttribute('data-label', 'Time');
      tdTime.textContent = item.time || '';
      tr.appendChild(tdTime);
    }

    // Price
    var tdPrice = document.createElement('td');
    tdPrice.setAttribute('data-label', 'Price');
    if (item.price) {
      if (effectiveDiscount > 0) {
        var origNum = parseFloat((item.price || '0').replace('$', '')) || 0;
        var disc = effectiveDiscount;
        tdPrice.className = 'table-prices';
        tdPrice.innerHTML = '<span class="table-price-original">' + formatCurrency(item.price) + '</span><span class="table-price-sale">' + formatCurrency(origNum * (1 - disc / 100)) + '</span>';
      } else {
        tdPrice.textContent = formatCurrency(item.price);
      }
    }
    tr.appendChild(tdPrice);

    // Stock status
    var tdStock = document.createElement('td');
    tdStock.setAttribute('data-label', 'Status');
    var stockNum = parseInt(item.stock, 10) || 0;
    var stockBadge = document.createElement('span');
    stockBadge.className = 'reservation-item-stock';
    if (stockNum > 0) {
      stockBadge.classList.add('reservation-item-stock--available');
      stockBadge.textContent = 'In Stock';
    } else {
      stockBadge.classList.add('reservation-item-stock--order');
      stockBadge.textContent = 'Ships in 2+ weeks';
      stockBadge.title = 'This item requires extra lead time \u2014 timeslots within 2 weeks may be unavailable';
    }
    tdStock.appendChild(stockBadge);
    tr.appendChild(tdStock);

    // Qty controls
    var tdQty = document.createElement('td');
    tdQty.setAttribute('data-label', 'Qty');
    var itemIsWeighted = orderLimitIsLooseWeight(item.unit);
    var itemMax = checkoutLineLimit(item);
    var unitLower = (item.unit || '').toLowerCase();
    var isKgUnit = unitLower === 'kg' || unitLower.indexOf('kg') !== -1;
    var qtyStep = itemIsWeighted ? (isKgUnit ? 0.01 : 1) : 1;
    var qtyControls = document.createElement('div');
    qtyControls.className = 'product-qty-controls' + (itemIsWeighted ? ' product-qty-controls--weight' : '');

    var itemCartKey = getCartKey(item);
    var applyQtyChange = (function (cartKey) {
      return function (newQty) {
        newQty = Math.round(newQty * 1000) / 1000;
        if (itemMax !== Infinity && newQty > itemMax) newQty = itemMax;
        var current = getReservation(cartKey);
        for (var ci = 0; ci < current.length; ci++) {
          var isMatch = item.zoho_item_id
            ? current[ci].zoho_item_id === item.zoho_item_id
            : getProductKey(current[ci]) === getProductKey(item);
          if (isMatch) {
            if (newQty <= 0) { current.splice(ci, 1); } else { current[ci].qty = newQty; }
            break;
          }
        }
        saveReservation(current, cartKey);
        renderReservationItems();
        refreshReservationDependents();
        updateReservationBar();
        refreshAllReserveControls();
      };
    })(itemCartKey);

    var minusBtn = document.createElement('button');
    minusBtn.type = 'button';
    minusBtn.className = 'qty-btn';
    minusBtn.setAttribute('aria-label', 'Decrease quantity of ' + item.name);
    minusBtn.textContent = '\u2212';

    var qtyInput = document.createElement('input');
    qtyInput.type = 'text';
    qtyInput.className = 'qty-input';
    var decimalsA = itemIsWeighted ? 2 : 0;
    qtyInput.value = itemIsWeighted ? parseFloat(item.qty || 1).toFixed(decimalsA) : String(item.qty != null ? item.qty : 1); // eslint-disable-line eqeqeq -- intentional loose equality to match both null and undefined
    qtyInput.setAttribute('aria-label', 'Quantity for ' + item.name);
    qtyInput.setAttribute('inputmode', itemIsWeighted ? 'decimal' : 'numeric');
    qtyInput.setAttribute('pattern', itemIsWeighted ? '[0-9]*\\.?[0-9]*' : '[0-9]*');
    qtyInput.setAttribute('autocomplete', 'off');

    var currentQty = parseFloat(item.qty) || 1;
    var plusBtn = document.createElement('button');
    plusBtn.type = 'button';
    plusBtn.textContent = '+';
    plusBtn.setAttribute('aria-label', 'Increase quantity of ' + item.name);
    if (itemMax !== Infinity && currentQty >= itemMax) {
      plusBtn.className = 'qty-btn qty-btn--disabled';
      plusBtn.disabled = true;
    } else {
      plusBtn.className = 'qty-btn';
    }

    minusBtn.addEventListener('click', function () {
      var cur = parseFloat(qtyInput.value) || 0;
      applyQtyChange(cur - qtyStep);
    });
    plusBtn.addEventListener('click', function () {
      var cur = parseFloat(qtyInput.value) || 0;
      applyQtyChange(cur + qtyStep);
    });

    qtyInput.addEventListener('change', function () {
      var val = parseFloat(qtyInput.value);
      if (isNaN(val) || val <= 0) {
        qtyInput.value = itemIsWeighted ? parseFloat(item.qty || 1).toFixed(decimalsA) : String(item.qty != null ? item.qty : 1); // eslint-disable-line eqeqeq -- intentional loose equality to match both null and undefined
        return;
      }
      if (!itemIsWeighted) val = Math.round(val);
      applyQtyChange(val);
    });
    qtyInput.addEventListener('focus', function () { qtyInput.select(); });

    var unitLabel = document.createElement('span');
    unitLabel.className = 'qty-unit-label';
    unitLabel.textContent = (itemIsWeighted && item.unit) ? item.unit : '';
    var valueGroup = document.createElement('span');
    valueGroup.className = 'qty-value-group';
    valueGroup.appendChild(qtyInput);
    valueGroup.appendChild(unitLabel);
    qtyControls.appendChild(minusBtn);
    qtyControls.appendChild(valueGroup);
    qtyControls.appendChild(plusBtn);
    tdQty.appendChild(qtyControls);
    tr.appendChild(tdQty);

    // Remove button
    var tdRemove = document.createElement('td');
    tdRemove.setAttribute('data-label', '');
    var removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'reservation-item-remove';
    removeBtn.textContent = 'Remove';
    removeBtn.addEventListener('click', (function (itm, cartKey) {
      return function () {
        var current = getReservation(cartKey);
        var filtered = current.filter(function (r) {
          if (itm.zoho_item_id) return r.zoho_item_id !== itm.zoho_item_id;
          return getProductKey(r) !== getProductKey(itm);
        });
        saveReservation(filtered, cartKey);
        renderReservationItems();
        refreshReservationDependents();
        updateReservationBar();
        refreshAllReserveControls();
      };
    })(item, itemCartKey));
    tdRemove.appendChild(removeBtn);
    tr.appendChild(tdRemove);

    tbody.appendChild(tr);

    // Per-kit inline breakdown: Kit supplies → Maker's Fee → Materials Fee → Kit Total
    if ((item.item_type || 'kit') === 'kit') {
      var bFeeRateBase = (_makersFeeItem && parseFloat(_makersFeeItem.rate)) ? parseFloat(_makersFeeItem.rate) : 45;
      // Apply promo discount to Maker's Fee in breakdown display when promo is active
      var bFeeRate = (_promoApplied) ? Math.round(bFeeRateBase * (1 - _promoApplied.discountPct / 100) * 100) / 100 : bFeeRateBase;
      var bMatFeeRateBase = (_materialsFeeItem && parseFloat(_materialsFeeItem.rate)) ? parseFloat(_materialsFeeItem.rate) : 5;
      var bMatFeeRate = (_promoApplied) ? Math.round(bMatFeeRateBase * (1 - _promoApplied.discountPct / 100) * 100) / 100 : bMatFeeRateBase;
      var bPrice = parseFloat(String(item.price || '0').replace(/[^0-9.]/g, '')) || 0;
      var bDisc = effectiveDiscount; // use effectiveDiscount which includes promo override
      if (bDisc > 0) bPrice *= (1 - bDisc / 100);
      var bQty = parseFloat(item.qty) || 1;
      var bSupplies = (bPrice - bFeeRate - bMatFeeRate) * bQty;
      if (bSupplies < 0) bSupplies = 0;
      var bFee = bFeeRate * bQty;
      var bMatFee = bMatFeeRate * bQty;
      var bTotal = bPrice * bQty;
      var bFeeName = (_makersFeeItem && _makersFeeItem.name) ? _makersFeeItem.name : "Maker's Fee";
      var bMatFeeName = (_materialsFeeItem && _materialsFeeItem.name) ? _materialsFeeItem.name : 'Materials Fee';
      var breakTr = document.createElement('tr');
      breakTr.className = 'kit-breakdown-row';
      var breakTd = document.createElement('td');
      breakTd.colSpan = colCount;
      breakTd.className = 'kit-breakdown-cell';
      var breakWrap = document.createElement('div');
      breakWrap.className = 'order-summary-totals kit-breakdown-totals';
      breakWrap.innerHTML =
        '<div class="reservation-subtotal reservation-subtotal--breakdown"><span>Kit supplies</span><span>' + formatCurrency(bSupplies) + '</span></div>' +
        '<div class="reservation-subtotal reservation-subtotal--breakdown"><span>' + bFeeName + '</span><span>' + formatCurrency(bFee) + '</span></div>' +
        '<div class="reservation-subtotal reservation-subtotal--breakdown"><span>' + bMatFeeName + '</span><span>' + formatCurrency(bMatFee) + '</span></div>' +
        '<div class="reservation-subtotal reservation-subtotal--breakdown reservation-subtotal--breakdown-total"><span>Kit Total</span><span>' + formatCurrency(bTotal) + '</span></div>';
      breakTd.appendChild(breakWrap);
      breakTr.appendChild(breakTd);
      tbody.appendChild(breakTr);
    }

  });

  table.appendChild(tbody);
  var tWrap = document.createElement('div'); tWrap.className = 'reservation-table-wrap'; tWrap.appendChild(table); container.appendChild(tWrap);

  // Milling UI: in dual-cart mode, this renders in renderCheckoutIngredientSection().
  // In non-dual-cart ingredient-only checkout, render it here.
  if (!_isDualCart) {
    renderMillingSection(items, container);
  }

  // Promo code widget — rendered below the items table, above the totals summary
  renderPromoWidget(container);

  // --- Totals Summary ---
  // DISPLAY ESTIMATE ONLY — server recomputes authoritative totals at checkout
  var sub = 0; items.forEach(function (i) {
    var p = parseFloat(String(i.price || '0').replace(/[^0-9.]/g, '')) || 0;
    // Apply promo discount to kit items at render time
    var d = parseFloat(i.discount) || 0;
    if (_promoApplied && isPromoEligibleLine(i)) {
      d = _promoApplied.discountPct;
    }
    if (d > 0) p *= (1 - d / 100); sub += p * (i.qty || 1);
  });

  // Group taxes by name for breakdown display
  var taxGroups = {};
  items.forEach(function (i) {
    var p = parseFloat(String(i.price || '0').replace(/[^0-9.]/g, '')) || 0;
    var d = parseFloat(i.discount) || 0;
    if (_promoApplied && isPromoEligibleLine(i)) {
      d = _promoApplied.discountPct;
    }
    if (d > 0) p *= (1 - d / 100);
    var pct = parseFloat(i.tax_percentage) || 0;
    if (pct > 0) {
      var name = (i.tax_name && i.tax_name.trim()) ? i.tax_name.trim() : (pct + '%');
      if (!taxGroups[name]) taxGroups[name] = 0;
      taxGroups[name] += p * (i.qty || 1) * (pct / 100);
    }
  });
  // Add Maker's Fee GST (fee is not a cart item — read from _makersFeeItem)
  if (_makersFeeItem && (parseFloat(_makersFeeItem.tax_percentage) || 0) > 0) {
    var mfTaxPct = parseFloat(_makersFeeItem.tax_percentage);
    var mfRateBase = parseFloat(_makersFeeItem.rate) || 45;
    // Apply promo discount to Maker's Fee in tax calculation when promo active
    var mfRate = _promoApplied ? Math.round(mfRateBase * (1 - _promoApplied.discountPct / 100) * 100) / 100 : mfRateBase;
    var mfKitQty = 0;
    items.forEach(function (i) {
      if ((i.item_type || 'kit') === 'kit') mfKitQty += (parseFloat(i.qty) || 1);
    });
    var mfTaxAmt = Math.round(mfRate * mfKitQty * (mfTaxPct / 100) * 100) / 100;
    if (mfTaxAmt > 0) {
      var mfTaxLabel = (_makersFeeItem.tax_name && _makersFeeItem.tax_name.trim())
        ? _makersFeeItem.tax_name.trim() : 'GST';
      if (!taxGroups[mfTaxLabel]) taxGroups[mfTaxLabel] = 0;
      taxGroups[mfTaxLabel] += mfTaxAmt;
    }
  }
  // Add Materials Fee tax (GST+PST — read from _materialsFeeItem)
  if (_materialsFeeItem && (parseFloat(_materialsFeeItem.tax_percentage) || 0) > 0) {
    var matTaxPct = parseFloat(_materialsFeeItem.tax_percentage);
    var matRateBase = parseFloat(_materialsFeeItem.rate) || 5;
    var matRate = _promoApplied ? Math.round(matRateBase * (1 - _promoApplied.discountPct / 100) * 100) / 100 : matRateBase;
    var matKitQty = 0;
    items.forEach(function (i) {
      if ((i.item_type || 'kit') === 'kit') matKitQty += (parseFloat(i.qty) || 1);
    });
    var matTaxAmt = Math.round(matRate * matKitQty * (matTaxPct / 100) * 100) / 100;
    if (matTaxAmt > 0) {
      var matTaxLabel = (_materialsFeeItem.tax_name && _materialsFeeItem.tax_name.trim())
        ? _materialsFeeItem.tax_name.trim() : 'GST+PST';
      if (!taxGroups[matTaxLabel]) taxGroups[matTaxLabel] = 0;
      taxGroups[matTaxLabel] += matTaxAmt;
    }
  }
  var taxTotal = 0;
  var taxNames = Object.keys(taxGroups);
  taxNames.forEach(function (n) { taxTotal += taxGroups[n]; });

  var sWrap = document.createElement('div');
  sWrap.className = 'order-summary-totals';

  // Subtotal row — per-kit breakdowns are shown inline above each kit row
  var itemsSubRow = document.createElement('div');
  itemsSubRow.className = 'reservation-subtotal';
  itemsSubRow.innerHTML = '<span>Subtotal</span><span>' + formatCurrency(sub) + '</span>';
  sWrap.appendChild(itemsSubRow);

  // Tax breakdown rows
  taxNames.forEach(function (name) {
    var taxRow = document.createElement('div');
    taxRow.className = 'reservation-subtotal reservation-subtotal--detail';
    taxRow.innerHTML = '<span>' + name + '</span><span>' + formatCurrency(taxGroups[name]) + '</span>';
    sWrap.appendChild(taxRow);
  });

  // Promo savings row — inserted above Total row when promo is applied
  if (_promoApplied) {
    var savingsTotal = 0;
    items.forEach(function (i) {
      if (isPromoEligibleLine(i)) {
        var p = parseFloat(String(i.price || '0').replace(/[^0-9.]/g, '')) || 0;
        savingsTotal += p * (i.qty || 1) * (_promoApplied.discountPct / 100);
      }
    });
    // Also include Maker's Fee + Materials Fee savings if loaded
    var kitQtyForSavings = items.reduce(function (sum, i) {
      return (isPromoEligibleLine(i)) ? sum + (parseFloat(i.qty) || 1) : sum;
    }, 0);
    if (_makersFeeItem && _makersFeeItem.rate) {
      savingsTotal += parseFloat(_makersFeeItem.rate) * kitQtyForSavings * (_promoApplied.discountPct / 100);
    }
    if (_materialsFeeItem && _materialsFeeItem.rate) {
      savingsTotal += parseFloat(_materialsFeeItem.rate) * kitQtyForSavings * (_promoApplied.discountPct / 100);
    }
    if (savingsTotal > 0) {
      var savingsRow = document.createElement('div');
      savingsRow.className = 'reservation-subtotal reservation-subtotal--savings';
      savingsRow.id = 'promo-savings-row';
      savingsRow.innerHTML = '<span>Promo Discount (FIRSTBATCH)</span><span class="promo-savings-amount">-' + formatCurrency(savingsTotal) + '</span>';
      sWrap.appendChild(savingsRow);
    }
  }

  // Total row — sub already includes Maker's Fee so no feeRate added here
  var grandTotal = sub + taxTotal;
  var totalRow = document.createElement('div');
  totalRow.className = 'reservation-subtotal reservation-subtotal--total';
  totalRow.innerHTML = '<span>Total (CAD)</span><span>' + formatCurrency(grandTotal) + '</span>';
  sWrap.appendChild(totalRow);

  container.appendChild(sWrap);

  var cWrap = document.createElement('div'); cWrap.className = 'reservation-clear-wrap';
  var cBtn = document.createElement('button'); cBtn.className = 'btn-secondary reservation-clear-btn';
  cBtn.textContent = _isDualCart ? 'Clear Ferment Cart' : 'Clear Cart';
  cBtn.addEventListener('click', function () {
    if (_isDualCart) {
      if (confirm('Remove all ferment items? Your ingredient order will not be affected.')) {
        saveReservation([], FERMENT_CART_KEY);
        renderReservationItems();
        refreshReservationDependents();
        updateReservationBar();
        refreshAllReserveControls();
      }
    } else {
      if (confirm('Remove all items?')) {
        saveReservation([], FERMENT_CART_KEY);
        saveReservation([], INGREDIENT_CART_KEY);
        renderReservationItems();
        refreshReservationDependents();
        updateReservationBar();
        refreshAllReserveControls();
      }
    }
  });
  cWrap.appendChild(cBtn); container.appendChild(cWrap);

  window.dispatchEvent(new Event('reservation-changed'));
}

// =============================================================================
// Dual-cart functions — only active when _isDualCart is true
// =============================================================================

// Renders the milling checkbox UI into the given container for the given items.
// Called from both renderReservationItems (non-dual) and renderCheckoutIngredientSection (dual).
function renderMillingSection(items, container) {
  var millableGrains = items.filter(function (item) {
    return isWeightUnit(item.unit) && (item.millable || '').toLowerCase() === 'true';
  });
  if (millableGrains.length === 0) return;

  var millingWrap = document.createElement('div');
  millingWrap.className = 'milling-section';

  var millingTitle = document.createElement('div');
  millingTitle.className = 'milling-title';
  millingTitle.innerHTML = '&#9881; Grain Milling';
  millingWrap.appendChild(millingTitle);

  var millAllRow = document.createElement('div');
  millAllRow.className = 'milling-item-row milling-item-row--all';
  var millAllId = 'mill-all-grains';
  var millAllCb = document.createElement('input');
  millAllCb.type = 'checkbox';
  millAllCb.id = millAllId;
  millAllCb.className = 'milling-checkbox';
  var millAllLbl = document.createElement('label');
  millAllLbl.htmlFor = millAllId;
  millAllLbl.appendChild(millAllCb);
  millAllLbl.appendChild(document.createTextNode(' Mill all grains'));
  millAllRow.appendChild(millAllLbl);
  millingWrap.appendChild(millAllRow);

  millableGrains.forEach(function (grain, idx) {
    var itemKey = grain.zoho_item_id || (grain.name + '|' + (grain.brand || ''));
    var cbId = 'mill-grain-' + idx;
    var row = document.createElement('div');
    row.className = 'milling-item-row';
    var cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.id = cbId;
    cb.className = 'milling-checkbox';
    cb.setAttribute('data-mill-key', itemKey);
    if (_milledItemKeys[itemKey]) cb.checked = true;
    var lbl = document.createElement('label');
    lbl.htmlFor = cbId;
    lbl.appendChild(cb);
    lbl.appendChild(document.createTextNode(' Mill ' + grain.name));
    row.appendChild(lbl);
    millingWrap.appendChild(row);

    cb.addEventListener('change', (function (key) {
      return function () {
        if (this.checked) { _milledItemKeys[key] = true; } else { delete _milledItemKeys[key]; }
        var numMilled = Object.keys(_milledItemKeys).length;
        millAllCb.checked = numMilled === millableGrains.length;
        millAllCb.indeterminate = numMilled > 0 && numMilled < millableGrains.length;
        saveMilledKeys();
        updateMillingTotals();
      };
    })(itemKey));
  });

  var initMilled = Object.keys(_milledItemKeys).length;
  millAllCb.checked = initMilled === millableGrains.length && millableGrains.length > 0;
  millAllCb.indeterminate = initMilled > 0 && initMilled < millableGrains.length;

  millAllCb.addEventListener('change', function () {
    if (this.checked) {
      millableGrains.forEach(function (g) {
        var k = g.zoho_item_id || (g.name + '|' + (g.brand || ''));
        _milledItemKeys[k] = true;
      });
    } else {
      _milledItemKeys = {};
    }
    var cbs = millingWrap.querySelectorAll('.milling-checkbox[data-mill-key]');
    Array.prototype.forEach.call(cbs, function (c) {
      c.checked = !!_milledItemKeys[c.getAttribute('data-mill-key')];
    });
    saveMilledKeys();
    updateMillingTotals();
  });

  var feeRow = document.createElement('div');
  feeRow.className = 'milling-fee-row';
  if (Object.keys(_milledItemKeys).length > 0 && _millingServiceItem) {
    feeRow.innerHTML = 'Milling fee: <strong>' + formatCurrency(parseFloat(_millingServiceItem.rate) || 0) + '</strong>';
  } else if (Object.keys(_milledItemKeys).length > 0) {
    feeRow.innerHTML = 'Milling fee: loading\u2026';
  } else {
    feeRow.classList.add('hidden');
  }
  millingWrap.appendChild(feeRow);
  container.appendChild(millingWrap);
}

// Called by milling checkboxes to refresh totals — re-renders the ingredient section
// which recalculates subtotal/tax including the milling fee.
// In non-dual mode, re-renders the main reservation items instead.
function updateMillingTotals() {
  if (_isDualCart) {
    renderCheckoutIngredientSection();
  } else {
    renderReservationItems();
    refreshReservationDependents();
    updateReservationBar();
  }
}

function renderDualCartBanner() {
  var banner = document.getElementById('dual-cart-banner');
  if (!banner) return;
  banner.innerHTML = '<div class="dual-cart-banner-intro">You have 2 separate orders \u2014 complete both below.</div>'
    + '<div class="dual-cart-banner-row">'
    + '<span class="dual-cart-banner-item"><strong>Ferment Booking</strong> \u2014 timeslot required</span>'
    + '<span class="dual-cart-banner-item"><strong>Ingredients &amp; Supplies</strong> \u2014 in-store pickup, no timeslot</span>'
    + '</div>';
  banner.classList.remove('hidden');
}

function renderCheckoutIngredientSection() {
  var section = document.getElementById('ingredient-order-section');
  if (!section) return;

  var items = getReservation(INGREDIENT_CART_KEY);
  if (items.length === 0) {
    section.classList.add('hidden');
    return;
  }
  section.classList.remove('hidden');

  var itemsContainer = document.getElementById('ingredient-order-items');
  if (!itemsContainer) return;
  itemsContainer.innerHTML = '';

  var table = document.createElement('table');
  table.className = 'catalog-table reservation-table';
  var thead = document.createElement('thead');
  var tr = document.createElement('tr');
  ['Name', 'Price', 'Qty', 'Subtotal', ''].forEach(function (label) {
    var th = document.createElement('th');
    th.textContent = label;
    if (label !== 'Name' && label !== 'Qty') th.style.textAlign = 'right';
    if (label === 'Qty') th.className = 'res-col-qty';
    tr.appendChild(th);
  });
  thead.appendChild(tr);
  table.appendChild(thead);

  var tbody = document.createElement('tbody');
  var subtotal = 0;
  var taxTotal = 0;
  var ingTaxGroups = {};

  items.forEach(function (item) {
    var row = document.createElement('tr');
    var price = parseFloat(String(item.price || '0').replace(/[^0-9.]/g, '')) || 0;
    var disc = parseFloat(item.discount) || 0;
    if (disc > 0) price = price * (1 - disc / 100);
    var qty = parseFloat(item.qty) || 1;
    var lineTotal = price * qty;
    subtotal += lineTotal;
    var taxPct = parseFloat(item.tax_percentage) || 0;
    var taxAmt = lineTotal * (taxPct / 100);
    taxTotal += taxAmt;
    if (taxPct > 0) {
      var taxLabel = (item.tax_name && item.tax_name.trim()) ? item.tax_name.trim() : (taxPct + '%');
      if (!ingTaxGroups[taxLabel]) ingTaxGroups[taxLabel] = 0;
      ingTaxGroups[taxLabel] += taxAmt;
    }

    var tdName = document.createElement('td');
    tdName.setAttribute('data-label', 'Name');
    tdName.textContent = item.name;
    if (item.discount && parseFloat(item.discount) > 0) {
      var badge = document.createElement('span');
      badge.className = 'discount-badge-sm';
      badge.textContent = Math.round(parseFloat(item.discount)) + '% OFF';
      tdName.appendChild(badge);
    }

    var tdPrice = document.createElement('td');
    tdPrice.setAttribute('data-label', 'Price');
    tdPrice.style.textAlign = 'right';
    var isWeightedPrice = item.unit && orderLimitIsLooseWeight(item.unit);
    tdPrice.textContent = formatCurrency(price) + (isWeightedPrice ? '/' + item.unit.toLowerCase() : '');

    var isWeightedQty = orderLimitIsLooseWeight(item.unit);
    var unitLowerIng = (item.unit || '').toLowerCase();
    var isKgIng = unitLowerIng === 'kg' || unitLowerIng.indexOf('kg') !== -1;
    var qtyStepIng = isWeightedQty ? (isKgIng ? (parseFloat(item.step) || 0.01) : 1) : 1;
    var itemMaxIng = checkoutLineLimit(item);

    var applyIngQtyChange = (function (itm, step, isWt, isKg) {
      return function (newQty) {
        var snapped = isWt
          ? parseFloat((Math.round(newQty / step) * step).toFixed(isKg ? 2 : 0))
          : Math.round(newQty);
        var cur = getReservation(INGREDIENT_CART_KEY);
        if (snapped <= 0) {
          cur = cur.filter(function (r) {
            if (itm.zoho_item_id) return r.zoho_item_id !== itm.zoho_item_id;
            return getProductKey(r) !== getProductKey(itm);
          });
        } else {
          for (var j = 0; j < cur.length; j++) {
            var isMatch = itm.zoho_item_id
              ? cur[j].zoho_item_id === itm.zoho_item_id
              : getProductKey(cur[j]) === getProductKey(itm);
            if (isMatch) { cur[j].qty = snapped; break; }
          }
        }
        saveReservation(cur, INGREDIENT_CART_KEY);
        renderCheckoutIngredientSection();
        refreshReservationDependents();
        updateReservationBar();
      };
    })(item, qtyStepIng, isWeightedQty, isKgIng);

    // Qty cell — unified product-qty-controls matching Section A
    var tdQty = document.createElement('td');
    tdQty.setAttribute('data-label', 'Qty');
    var qtyControlsIng = document.createElement('div');
    qtyControlsIng.className = 'product-qty-controls' + (isWeightedQty ? ' product-qty-controls--weight' : '');

    var minusBtnIng = document.createElement('button');
    minusBtnIng.type = 'button';
    minusBtnIng.className = 'qty-btn';
    minusBtnIng.setAttribute('aria-label', 'Decrease quantity of ' + item.name);
    minusBtnIng.textContent = '\u2212';

    var decimalsIng = isWeightedQty ? (isKgIng ? 2 : 0) : 0;
    var qtyInputIng = document.createElement('input');
    qtyInputIng.type = 'text';
    qtyInputIng.className = 'qty-input';
    qtyInputIng.value = isWeightedQty ? parseFloat(qty).toFixed(decimalsIng) : String(Math.round(qty));
    qtyInputIng.setAttribute('aria-label', 'Quantity for ' + item.name);
    qtyInputIng.setAttribute('inputmode', isWeightedQty ? 'decimal' : 'numeric');
    qtyInputIng.setAttribute('pattern', isWeightedQty ? '[0-9]*\\.?[0-9]*' : '[0-9]*');
    qtyInputIng.setAttribute('autocomplete', 'off');

    var plusBtnIng = document.createElement('button');
    plusBtnIng.type = 'button';
    plusBtnIng.textContent = '+';
    plusBtnIng.setAttribute('aria-label', 'Increase quantity of ' + item.name);
    if (itemMaxIng !== Infinity && qty >= itemMaxIng) {
      plusBtnIng.className = 'qty-btn qty-btn--disabled';
      plusBtnIng.disabled = true;
    } else {
      plusBtnIng.className = 'qty-btn';
    }

    minusBtnIng.addEventListener('click', (function (inp, step) {
      return function () { applyIngQtyChange((parseFloat(inp.value) || 0) - step); };
    })(qtyInputIng, qtyStepIng));

    plusBtnIng.addEventListener('click', (function (inp, step) {
      return function () { applyIngQtyChange((parseFloat(inp.value) || 0) + step); };
    })(qtyInputIng, qtyStepIng));

    qtyInputIng.addEventListener('change', (function (inp) {
      return function () {
        var val = parseFloat(inp.value);
        if (isNaN(val) || val <= 0) { applyIngQtyChange(0); return; }
        applyIngQtyChange(val);
      };
    })(qtyInputIng));
    qtyInputIng.addEventListener('focus', function () { qtyInputIng.select(); });

    var unitLabelIng = document.createElement('span');
    unitLabelIng.className = 'qty-unit-label';
    unitLabelIng.textContent = (isWeightedQty && item.unit) ? item.unit : '';
    var valueGroupIng = document.createElement('span');
    valueGroupIng.className = 'qty-value-group';
    valueGroupIng.appendChild(qtyInputIng);
    valueGroupIng.appendChild(unitLabelIng);
    qtyControlsIng.appendChild(minusBtnIng);
    qtyControlsIng.appendChild(valueGroupIng);
    qtyControlsIng.appendChild(plusBtnIng);
    tdQty.appendChild(qtyControlsIng);

    var tdSub = document.createElement('td');
    tdSub.setAttribute('data-label', 'Subtotal');
    tdSub.style.textAlign = 'right';
    tdSub.textContent = formatCurrency(lineTotal);

    // Remove button in its own column — matches Section A pattern
    var tdRemove = document.createElement('td');
    tdRemove.setAttribute('data-label', '');
    var removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'reservation-item-remove';
    removeBtn.textContent = 'Remove';
    removeBtn.setAttribute('aria-label', 'Remove ' + item.name);
    removeBtn.addEventListener('click', (function (itm) {
      return function () {
        var current = getReservation(INGREDIENT_CART_KEY);
        var filtered = current.filter(function (r) {
          if (itm.zoho_item_id) return r.zoho_item_id !== itm.zoho_item_id;
          return getProductKey(r) !== getProductKey(itm);
        });
        saveReservation(filtered, INGREDIENT_CART_KEY);
        renderCheckoutIngredientSection();
        refreshReservationDependents();
        updateReservationBar();
        refreshAllReserveControls();
      };
    })(item));
    tdRemove.appendChild(removeBtn);

    row.appendChild(tdName);
    row.appendChild(tdPrice);
    row.appendChild(tdQty);
    row.appendChild(tdSub);
    row.appendChild(tdRemove);
    tbody.appendChild(row);
  });

  table.appendChild(tbody);
  var tWrapIng = document.createElement('div');
  tWrapIng.className = 'reservation-table-wrap';
  tWrapIng.appendChild(table);
  itemsContainer.appendChild(tWrapIng);

  // Milling checkboxes — rendered via shared function
  renderMillingSection(items, itemsContainer);

  // Compute milling fee for totals
  var millingFeeAmount = 0;
  if (Object.keys(_milledItemKeys).length > 0 && _millingServiceItem) {
    millingFeeAmount = parseFloat(_millingServiceItem.rate) || 0;
    subtotal += millingFeeAmount;
    var millingTaxPct = parseFloat(_millingServiceItem.tax_percentage) || 0;
    if (millingTaxPct > 0) {
      var mlTaxAmt = millingFeeAmount * (millingTaxPct / 100);
      taxTotal += mlTaxAmt;
      var mlTaxLabel = (_millingServiceItem.tax_name && _millingServiceItem.tax_name.trim())
        ? _millingServiceItem.tax_name.trim() : 'GST';
      if (!ingTaxGroups[mlTaxLabel]) ingTaxGroups[mlTaxLabel] = 0;
      ingTaxGroups[mlTaxLabel] += mlTaxAmt;
    }
  }

  // Show/hide milling fee row
  var feeRowEl = itemsContainer.querySelector('.milling-fee-row');
  if (feeRowEl) {
    if (millingFeeAmount > 0) {
      feeRowEl.innerHTML = 'Milling fee: <strong>' + formatCurrency(millingFeeAmount) + '</strong>';
      feeRowEl.classList.remove('hidden');
    } else {
      feeRowEl.innerHTML = '';
      feeRowEl.classList.add('hidden');
    }
  }

  // Totals summary
  var sWrap = document.createElement('div');
  sWrap.className = 'order-summary-totals';

  var subRow = document.createElement('div');
  subRow.className = 'reservation-subtotal';
  subRow.innerHTML = '<span>Subtotal</span><span>' + formatCurrency(subtotal) + '</span>';
  sWrap.appendChild(subRow);

  var ingTaxNames = Object.keys(ingTaxGroups);
  ingTaxNames.forEach(function (name) {
    var taxRow = document.createElement('div');
    taxRow.className = 'reservation-subtotal reservation-subtotal--detail';
    taxRow.innerHTML = '<span>' + name + '</span><span>' + formatCurrency(ingTaxGroups[name]) + '</span>';
    sWrap.appendChild(taxRow);
  });

  var totalRow = document.createElement('div');
  totalRow.className = 'reservation-subtotal reservation-subtotal--total';
  totalRow.innerHTML = '<span>Total (CAD)</span><span>' + formatCurrency(subtotal + taxTotal) + '</span>';
  sWrap.appendChild(totalRow);

  itemsContainer.appendChild(sWrap);

  // Clear Ingredients button — above the combined total
  var cWrapIng = document.createElement('div'); cWrapIng.className = 'reservation-clear-wrap';
  var cBtnIng = document.createElement('button'); cBtnIng.className = 'btn-secondary reservation-clear-btn';
  cBtnIng.textContent = 'Clear Ingredients';
  cBtnIng.addEventListener('click', function () {
    if (confirm('Remove all ingredient items?')) {
      saveReservation([], INGREDIENT_CART_KEY);
      _milledItemKeys = {};
      saveMilledKeys();
      renderCheckoutIngredientSection();
      renderReservationItems();
      refreshReservationDependents();
      updateReservationBar();
      refreshAllReserveControls();
    }
  });
  cWrapIng.appendChild(cBtnIng); itemsContainer.appendChild(cWrapIng);

  // Combined grand total across both carts
  var fermentItems = getReservation(FERMENT_CART_KEY);
  var fermentTotal = 0;
  fermentItems.forEach(function (i) {
    var p = parseFloat(String(i.price || '0').replace(/[^0-9.]/g, '')) || 0;
    var d = parseFloat(i.discount) || 0;
    if (_promoApplied && isPromoEligibleLine(i)) {
      d = _promoApplied.discountPct;
    }
    if (d > 0) p *= (1 - d / 100);
    var pct = parseFloat(i.tax_percentage) || 0;
    fermentTotal += p * (i.qty || 1) * (1 + pct / 100);
  });
  // Maker's Fee is already included in the kit price (e.g. $280 = $230 supplies + $50 fee),
  // but its GST is NOT included in the kit's tax_percentage (kits are zero-rated).
  // Add only the Maker's Fee tax to fermentTotal, not the fee itself.
  if (_makersFeeItem && (parseFloat(_makersFeeItem.tax_percentage) || 0) > 0) {
    var mfRateBase2 = parseFloat(_makersFeeItem.rate) || 45;
    var mfRateCombined = _promoApplied ? Math.round(mfRateBase2 * (1 - _promoApplied.discountPct / 100) * 100) / 100 : mfRateBase2;
    var mfTaxPctCombined = parseFloat(_makersFeeItem.tax_percentage);
    var mfKitQtyCombined = 0;
    fermentItems.forEach(function (i) {
      if ((i.item_type || 'kit') === 'kit') mfKitQtyCombined += (parseFloat(i.qty) || 1);
    });
    fermentTotal += mfRateCombined * mfKitQtyCombined * (mfTaxPctCombined / 100);
  }
  // Add Materials Fee tax (GST+PST) to fermentTotal
  if (_materialsFeeItem && (parseFloat(_materialsFeeItem.tax_percentage) || 0) > 0) {
    var matRateBase2 = parseFloat(_materialsFeeItem.rate) || 5;
    var matRateCombined = _promoApplied ? Math.round(matRateBase2 * (1 - _promoApplied.discountPct / 100) * 100) / 100 : matRateBase2;
    var matTaxPctCombined = parseFloat(_materialsFeeItem.tax_percentage);
    var matKitQtyCombined = 0;
    fermentItems.forEach(function (i) {
      if ((i.item_type || 'kit') === 'kit') matKitQtyCombined += (parseFloat(i.qty) || 1);
    });
    fermentTotal += matRateCombined * matKitQtyCombined * (matTaxPctCombined / 100);
  }
  var combinedTotal = fermentTotal + subtotal + taxTotal;
  var grandWrap = document.createElement('div');
  grandWrap.className = 'dual-cart-grand-total';
  grandWrap.innerHTML = '<span>Combined Total (both orders)</span><span>' + formatCurrency(combinedTotal) + '</span>';
  itemsContainer.appendChild(grandWrap);

  // Update the submit button text in the ingredient section
  var ingSubmitBtn = document.getElementById('ingredient-submit-btn');
  if (ingSubmitBtn) {
    ingSubmitBtn.textContent = 'Complete Both Orders';
  }

  window.dispatchEvent(new Event('reservation-changed'));
}

function submitDualCart(contactData, recaptchaToken, onDone, onError, transactionId) {
  var mw = (typeof SHEETS_CONFIG !== 'undefined') ? (SHEETS_CONFIG.MIDDLEWARE_URL || '') : '';
  var fermentItems = getReservation(FERMENT_CART_KEY);
  var ingredientItems = getReservation(INGREDIENT_CART_KEY);
  var fermentResult = null;
  var ingredientResult = null;
  var fermentError = null;
  var ingredientError = null;

  // Helper: build line items array from cart items, applying promo discount to kit items
  function buildLines(items) {
    return items.map(function (i) {
      var discountVal = i.discount || 0;
      // Apply promo discount to kit items at submission time (not ingredient/service)
      if (_promoApplied && isPromoEligibleLine(i)) {
        discountVal = _promoApplied.discountPct;
      }
      return {
        name: i.name,
        quantity: i.qty || 1,
        rate: parseFloat(String(i.price || '0').replace(/[^0-9.]/g, '')) || 0,
        item_id: i.zoho_item_id,
        discount: discountVal
      };
    });
  }

  // Step 1: POST ferment cart
  var fermentLines = buildLines(fermentItems);

  // Get the selected timeslot (required for ferment order)
  var sel = document.querySelector('input[name="timeslot"]:checked');
  var slot = sel ? sel.value : '';
  var parts = slot ? slot.split(' ') : [];
  var honeypotVal = document.getElementById('res-website') ? document.getElementById('res-website').value : '';

  // Book timeslot for ferment order first, then POST both checkouts sequentially
  var bookingProm = (slot && slot !== 'Walk-in \u2014 Immediate')
    ? fetch(mw + '/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: parts[0],
          time: parts.slice(1).join(' '),
          customer: { name: contactData.name, email: contactData.email },
          notes: fermentItems.map(function (i) { return i.name; }).join(', ')
        })
      }).then(function (r) { return r.json(); })
    : Promise.resolve({ booking_id: null, timeslot: slot || 'In-store pickup' });

  bookingProm.then(function (bD) {
    var resolvedTimeslot = bD.timeslot || slot;

    // POST ferment order
    return fetch(mw + '/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer: contactData,
        items: fermentLines,
        payment_token: transactionId || '',
        timeslot: resolvedTimeslot,
        honeypot: honeypotVal,
        recaptcha_token: recaptchaToken,
        cart_key: FERMENT_CART_KEY,
        promo_code: _promoApplied ? _promoApplied.code : undefined,
        ready_estimate: getReadyEstimateForCheckout(),
        terms_accepted: getCheckoutConsent().terms_accepted,
        newsletter_opt_in: getCheckoutConsent().newsletter_opt_in,
        idempotency_key: _checkoutIdempotencyKey,
        invoice_number: _helcimInvoiceNumber || undefined
      })
    }).then(function (r) { return r.json(); })
    .then(function (fR) {
      if (!fR || (!fR.ok && !fR.success)) {
        // Ferment order failed — surface as error, do not continue to ingredient order
        throw new Error(fR && fR.error ? fR.error : 'Ferment booking could not be processed. Please try again or call us.');
      }
      fermentResult = fR;

      // Step 2: POST ingredient order (reuse same contact, no timeslot needed)
      // Fetch a fresh reCAPTCHA token — Google rejects reused tokens as "timeout-or-duplicate"
      var ingLines = buildLines(ingredientItems);
      // D-06: milling is for ingredients (grain), so it is billed on the ingredient order
      if (Object.keys(_milledItemKeys).length > 0 && _millingServiceItem && _millingServiceItem.item_id) {
        ingLines.push({ name: 'Milling Service', quantity: 1, rate: _millingServiceItem.rate, item_id: _millingServiceItem.item_id });
      }
      return new Promise(function (resolve) {
        getRecaptchaToken('checkout_ingredient', function (ingToken) { resolve(ingToken); });
      }).then(function (ingToken) {
        return fetch(mw + '/api/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customer: contactData,
            items: ingLines,
            payment_token: transactionId || '',
            timeslot: '',
            honeypot: honeypotVal,
            recaptcha_token: ingToken,
            cart_key: INGREDIENT_CART_KEY,
            terms_accepted: getCheckoutConsent().terms_accepted,
            newsletter_opt_in: false, // consent already sent with the ferment leg above
            idempotency_key: _checkoutIdempotencyKey ? _checkoutIdempotencyKey + '-ing' : undefined,
            invoice_number: _helcimInvoiceNumber || undefined
          })
        }).then(function (r) { return r.json(); });
      });
    })
    .then(function (iR) {
      ingredientResult = iR;
      var ingSuccess = iR && (iR.ok || iR.success);
      onDone({ ferment: fermentResult, ingredient: ingredientResult, ingredientFailed: !ingSuccess });
    });
  }).catch(function (err) {
    onError(err, fermentResult);
  });
}

function showDualCartConfirmation(results) {
  ['reservation-list', 'timeslot-picker', 'reservation-form-section',
    'ingredient-order-section', 'dual-cart-banner'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  });

  var stepper = document.getElementById('checkout-stepper');
  if (stepper) stepper.classList.add('hidden');

  updateStepper(4);
  var conf = document.getElementById('reservation-confirm');
  if (conf) conf.classList.remove('hidden');

  var fermentNum = results.ferment && (results.ferment.salesorder_number || results.ferment.order_number) || null;
  var ingNum = results.ingredient && (results.ingredient.salesorder_number || results.ingredient.order_number) || null;

  if (document.getElementById('confirm-order-number')) {
    var numHtml = '';
    if (fermentNum) numHtml += 'Ferment Booking: ' + fermentNum;
    if (!results.ingredientFailed && ingNum) {
      numHtml += (numHtml ? '<br>' : '') + 'Ingredient Order: ' + ingNum;
    }
    document.getElementById('confirm-order-number').innerHTML = numHtml;
  }

  var summaryEl = document.getElementById('confirm-summary');
  if (summaryEl) {
    var fermentItems = getReservation(FERMENT_CART_KEY);
    var ingItems = getReservation(INGREDIENT_CART_KEY);
    var html = '';
    if (fermentItems.length > 0) {
      html += '<div class="confirm-summary-row confirm-summary-section-header"><span><strong>Ferment Booking</strong></span></div>';
      fermentItems.forEach(function (i) {
        html += '<div class="confirm-summary-row"><span>' + escapeHTML(i.name || 'Item') + '</span><span>\u00D7' + (i.qty || 1) + '</span></div>';
      });
    }
    if (!results.ingredientFailed && ingItems.length > 0) {
      html += '<div class="confirm-summary-row confirm-summary-section-header"><span><strong>Ingredient Order</strong></span></div>';
      ingItems.forEach(function (i) {
        html += '<div class="confirm-summary-row"><span>' + escapeHTML(i.name || 'Item') + '</span><span>\u00D7' + (i.qty || 1) + '</span></div>';
      });
    }
    summaryEl.innerHTML = html;
  }

  // Clear promo state after successful checkout (prevents stale state on back-navigation)
  _promoApplied = null;

  // Clear carts that succeeded
  localStorage.removeItem(FERMENT_CART_KEY);
  if (!results.ingredientFailed) {
    localStorage.removeItem(INGREDIENT_CART_KEY);
  }
  clearCheckoutFormDraft();

  if (results.ingredientFailed) {
    // Partial success — show a notice inside the confirmation
    var noPayNotice = document.querySelector('.confirm-no-payment-notice');
    if (noPayNotice) {
      noPayNotice.classList.remove('hidden');
      noPayNotice.textContent = 'Your ferment booking is confirmed'
        + (fermentNum ? ' (' + fermentNum + ')' : '')
        + '. Your ingredient order could not be processed \u2014 please try again or call us at (604)\u00A0567-4565.';
    }
    // Update the confirmation heading to reflect partial success
    var confTitle = document.querySelector('[data-content="confirm-title"]');
    if (confTitle) confTitle.textContent = 'Ferment Booking Confirmed';
    var confText = document.querySelector('[data-content="confirm-text"]');
    if (confText) confText.textContent = 'Your ferment booking is confirmed. Unfortunately your ingredient order could not be submitted automatically. Please call us or visit the store to complete that order.';
  } else {
    var noPayNotice = document.querySelector('.confirm-no-payment-notice');
    if (noPayNotice) {
      if (typeof PAYMENT_DISABLED !== 'undefined' && PAYMENT_DISABLED) {
        noPayNotice.classList.remove('hidden');
        noPayNotice.textContent = 'No payment has been taken \u2014 we\u2019ll contact you to arrange payment.';
      } else {
        noPayNotice.classList.add('hidden');
      }
    }
    var confTitle = document.querySelector('[data-content="confirm-title"]');
    if (confTitle) confTitle.textContent = 'Both Orders Submitted';
    var confText = document.querySelector('[data-content="confirm-text"]');
    if (confText) confText.textContent = "Thank you! Both orders have been received. We\u2019ll be in touch to confirm your ferment appointment and your ingredient order details.";
    var nextList = document.querySelector('.confirm-next ol');
    if (nextList) {
      nextList.innerHTML = '<li>We\'ll confirm your ferment appointment and ingredient order via email</li>'
        + '<li>Visit us at your scheduled time to start fermentation (~15 min)</li>'
        + '<li>Pick up your ingredient order at the same visit or separately</li>'
        + '<li>We\'ll notify you when your batch is ready to bottle</li>';
    }
  }
}

function generateIdempotencyKey() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return Date.now().toString(36) + '-' + Math.random().toString(36).substr(2, 9);
}

function clearPaymentCooldown() {
  _paymentChargeInFlight = false;
  if (_paymentCooldownTimer) {
    clearTimeout(_paymentCooldownTimer);
    _paymentCooldownTimer = null;
  }
}

function setupBeerWaitlistForm() {
  var f = document.getElementById('beer-waitlist-form'); if (!f) return;
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var em = document.getElementById('beer-waitlist-email').value.trim(); if (!em) return;
    var btn = f.querySelector('[type="submit"]'); if (btn) { btn.disabled = true; btn.textContent = 'Joining...'; }
    var mw = (typeof SHEETS_CONFIG !== 'undefined') ? (SHEETS_CONFIG.MIDDLEWARE_URL || '') : '';
    // CASL express consent: the statement shown beside the form travels with
    // the signup so the middleware can record exactly what was agreed to.
    var consentEl = document.getElementById('beer-waitlist-consent');
    var consentText = consentEl ? (consentEl.textContent || '').replace(/\s+/g, ' ').trim() : '';
    fetch(mw + '/api/waitlist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: em, consent: true, consent_text: consentText })
    }).then(function (r) { return r.json(); }).then(function (d) {
      if (d.success) {
        f.classList.add('hidden');
        document.getElementById('beer-waitlist-confirm').classList.remove('hidden');
      } else {
        throw new Error(d.error || 'Could not join waitlist. Please try again.');
      }
    }).catch(function (err) {
      if (btn) { btn.disabled = false; btn.textContent = 'Join Waitlist'; }
      showToast(err.message || 'Could not join waitlist. Please try again.', 'error');
    });
  });
}

function updateDualCartTotalSummary() {
  if (!_isDualCart) return;
  var existingRow = document.getElementById('dual-cart-total-summary');
  var form = document.getElementById('reservation-form');
  if (!form) return;
  var submitBtn = form.querySelector('button[type="submit"]');
  if (!submitBtn) return;

  var fermentItems = getReservation(FERMENT_CART_KEY);
  var ingredientItems = getReservation(INGREDIENT_CART_KEY);
  var fermentTotal = 0;
  fermentItems.forEach(function (i) {
    var p = parseFloat(String(i.price || '0').replace(/[^0-9.]/g, '')) || 0;
    var d = parseFloat(i.discount) || 0;
    if (_promoApplied && isPromoEligibleLine(i)) {
      d = _promoApplied.discountPct;
    }
    if (d > 0) p *= (1 - d / 100);
    var pct = parseFloat(i.tax_percentage) || 0;
    fermentTotal += p * (i.qty || 1) * (1 + pct / 100);
  });
  // Add Maker's Fee tax (fee is already in kit price, but GST is not)
  if (_makersFeeItem && (parseFloat(_makersFeeItem.tax_percentage) || 0) > 0) {
    var mfRBase3 = parseFloat(_makersFeeItem.rate) || 45;
    var mfR = _promoApplied ? Math.round(mfRBase3 * (1 - _promoApplied.discountPct / 100) * 100) / 100 : mfRBase3;
    var mfTP = parseFloat(_makersFeeItem.tax_percentage);
    var mfKQ = 0;
    fermentItems.forEach(function (i) {
      if ((i.item_type || 'kit') === 'kit') mfKQ += (parseFloat(i.qty) || 1);
    });
    fermentTotal += mfR * mfKQ * (mfTP / 100);
  }
  // Add Materials Fee tax (GST+PST)
  if (_materialsFeeItem && (parseFloat(_materialsFeeItem.tax_percentage) || 0) > 0) {
    var matRBase3 = parseFloat(_materialsFeeItem.rate) || 5;
    var matR = _promoApplied ? Math.round(matRBase3 * (1 - _promoApplied.discountPct / 100) * 100) / 100 : matRBase3;
    var matTP = parseFloat(_materialsFeeItem.tax_percentage);
    var matKQ = 0;
    fermentItems.forEach(function (i) {
      if ((i.item_type || 'kit') === 'kit') matKQ += (parseFloat(i.qty) || 1);
    });
    fermentTotal += matR * matKQ * (matTP / 100);
  }
  var ingTotal = 0;
  ingredientItems.forEach(function (i) {
    var p = parseFloat(String(i.price || '0').replace(/[^0-9.]/g, '')) || 0;
    var d = parseFloat(i.discount) || 0;
    if (d > 0) p *= (1 - d / 100);
    var pct = parseFloat(i.tax_percentage) || 0;
    ingTotal += p * (i.qty || 1) * (1 + pct / 100);
  });
  // Add milling fee + its tax
  if (Object.keys(_milledItemKeys).length > 0 && _millingServiceItem) {
    var mlR = parseFloat(_millingServiceItem.rate) || 0;
    var mlTP = parseFloat(_millingServiceItem.tax_percentage) || 0;
    ingTotal += mlR * (1 + mlTP / 100);
  }

  var row = existingRow || document.createElement('div');
  row.id = 'dual-cart-total-summary';
  row.className = 'dual-cart-total-summary';
  row.innerHTML = '<span>Ferment: <strong>' + formatCurrency(fermentTotal) + '</strong></span>'
    + '<span class="dual-cart-total-summary-sep">&nbsp;&bull;&nbsp;</span>'
    + '<span>Ingredients: <strong>' + formatCurrency(ingTotal) + '</strong></span>'
    + '<span class="dual-cart-total-summary-sep">&nbsp;&bull;&nbsp;</span>'
    + '<span class="dual-cart-total-summary-grand">Combined Total: <strong>' + formatCurrency(fermentTotal + ingTotal) + '</strong></span>';
  if (!existingRow) {
    submitBtn.parentNode.insertBefore(row, submitBtn);
  }
}

function setupReservationForm() {
  var f = document.getElementById('reservation-form'); if (!f) return;
  var sec = document.getElementById('payment-section'); var err = document.getElementById('payment-error');
  var mw = (typeof SHEETS_CONFIG !== 'undefined') ? (SHEETS_CONFIG.MIDDLEWARE_URL || '') : '';

  // Auto-save form draft on input so partial fills survive page reload
  ['res-name', 'res-email', 'res-phone'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.addEventListener('input', saveCheckoutFormDraft);
  });
  if (!document.body.classList.contains('kiosk-mode') && sec && (typeof PAYMENT_DISABLED === 'undefined' || !PAYMENT_DISABLED)) {
    _paymentConfig = { enabled: true, env: 'helcim' };

    // Show payment section, hide offline notice
    sec.classList.remove('hidden');
    var offlineNotice = document.getElementById('payment-offline-notice');
    if (offlineNotice) offlineNotice.classList.add('hidden');

    // Listen for payment result via postMessage from Helcim iframe.
    // Uses dynamic _helcimCheckoutToken so the listener works with
    // tokens fetched at submit time (not page load).
    window.addEventListener('message', function (event) {
      // H4: Validate postMessage origin — only accept from Helcim payment iframe
      if (event.origin !== 'https://secure.helcim.app' && event.origin !== 'https://myhelcim.com') {
        return;
      }
      var data = event.data || {};
      if (typeof data === 'string') { try { data = JSON.parse(data); } catch (e) { return; } }
      var _nameMatchesCheckout = _helcimCheckoutToken && data.eventName === 'helcim-pay-js-' + _helcimCheckoutToken;
      var _nameMatchesSecret = _helcimSecretToken && data.eventName === 'helcim-pay-js-' + _helcimSecretToken;
      if (!_nameMatchesCheckout && !_nameMatchesSecret) return;
      if (data.eventStatus === 'SUCCESS') {
        _helcimTransactionId = extractHelcimTransactionId(data);
        _paymentChargeInFlight = true;
        _paymentCooldownTimer = setTimeout(clearPaymentCooldown, _PAYMENT_COOLDOWN_MS);
        if (typeof removeHelcimPayIframe === 'function') removeHelcimPayIframe();
        if (_awaitingPaymentSubmit) {
          _awaitingPaymentSubmit = false;
          _checkoutSubmitting = false; // allow re-entry on payment completion
          f.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        }
      } else if (data.eventStatus === 'ABORTED') {
        _helcimTransactionId = null;
        _helcimCheckoutToken = null;
        _helcimSecretToken = null;
        _helcimInvoiceNumber = null;
        _awaitingPaymentSubmit = false;
        var sub2 = f.querySelector('button[type="submit"]');
        if (sub2) { sub2.disabled = false; sub2.textContent = 'Submit Payment'; }
        _checkoutSubmitting = false;
        showToast('Payment cancelled — please try again.', 'error');
      }
    });
  }
  window.addEventListener('reservation-changed', updateDualCartTotalSummary);
  setTimeout(updateDualCartTotalSummary, 600);

  f.addEventListener('submit', function (e) {
    e.preventDefault();
    if (_checkoutSubmitting) return;
    if (_paymentChargeInFlight && !_helcimTransactionId) {
      showToast('Payment processing — please wait...', 'info');
      return;
    }
    if (!navigator.onLine) { showToast('Offline', 'error'); return; }

    // H8: Client-side validation before proceeding
    if (!validateCheckoutForm()) {
      var errorContainer = document.getElementById('form-error-announce') || document.querySelector('[role="alert"]');
      if (errorContainer) errorContainer.focus && errorContainer.focus();
      return;
    }

    _checkoutSubmitting = true;
    if (!_helcimTransactionId) {
      _checkoutIdempotencyKey = generateIdempotencyKey();
      // GA4 funnel: fire begin_checkout once, on the initial submit only.
      // (Payment re-entry sets _helcimTransactionId, so this block is skipped then.)
      var _bcItems = getAllCartItems();
      var _bcValue = 0;
      for (var _bci = 0; _bci < _bcItems.length; _bci++) {
        var _bcP = parseFloat(String(_bcItems[_bci].price || '0').replace(/[^0-9.]/g, '')) || 0;
        _bcValue += _bcP * (parseFloat(_bcItems[_bci].qty) || 1);
      }
      ga4BeginCheckout(_bcItems, _bcValue);
    }

    // Dual-cart path: both carts have items and no specific ?cart= was supplied
    if (_isDualCart) {
      var _dualSub = f.querySelector('button[type="submit"]');
      var _dualOriginalText = _dualSub ? _dualSub.textContent : '';
      if (_dualSub) { _dualSub.disabled = true; _dualSub.textContent = 'Processing...'; }

      // Require timeslot for the ferment booking
      var _dualSel = document.querySelector('input[name="timeslot"]:checked');
      if (!_dualSel) { showToast('Please select a timeslot for your ferment booking.', 'error'); _checkoutSubmitting = false; if (_dualSub) { _dualSub.disabled = false; _dualSub.textContent = _dualOriginalText; } return; }

      // Calculate combined charge for both carts (subtotal + tax)
      var _dualFermentItems = getReservation(FERMENT_CART_KEY);
      var _dualIngredientItems = getReservation(INGREDIENT_CART_KEY);
      var _dualOver = findLineOverLimit(_dualFermentItems.concat(_dualIngredientItems));
      if (_dualOver && !_helcimTransactionId) { // never block after the card is charged
        showLineOverLimitToast(_dualOver);
        _checkoutSubmitting = false;
        if (_dualSub) { _dualSub.disabled = false; _dualSub.textContent = _dualOriginalText; }
        return;
      }
      var _dualCharge = 0;
      _dualFermentItems.forEach(function (i) {
        var p = parseFloat(String(i.price || '0').replace(/[^0-9.]/g, '')) || 0;
        var d = parseFloat(i.discount) || 0;
        // Apply promo discount to kit items in charge calculation
        if (_promoApplied && isPromoEligibleLine(i)) {
          d = _promoApplied.discountPct;
        }
        if (d > 0) p *= (1 - d / 100);
        _dualCharge += p * (i.qty || 1) * (1 + (parseFloat(i.tax_percentage) || 0) / 100);
      });
      if (_makersFeeItem && (parseFloat(_makersFeeItem.tax_percentage) || 0) > 0) {
        var _mfRBase = parseFloat(_makersFeeItem.rate) || 45;
        // Apply promo discount to Maker's Fee in charge calculation
        var _mfR = _promoApplied ? Math.round(_mfRBase * (1 - _promoApplied.discountPct / 100) * 100) / 100 : _mfRBase;
        var _mfTP = parseFloat(_makersFeeItem.tax_percentage);
        var _mfKQ = 0;
        _dualFermentItems.forEach(function (i) { if ((i.item_type || 'kit') === 'kit') _mfKQ += (parseFloat(i.qty) || 1); });
        // Add only the MF tax (the MF rate itself is already in kit item prices)
        _dualCharge += _mfR * _mfKQ * (_mfTP / 100);
      }
      // Add Materials Fee tax (GST+PST)
      if (_materialsFeeItem && (parseFloat(_materialsFeeItem.tax_percentage) || 0) > 0) {
        var _matRBase = parseFloat(_materialsFeeItem.rate) || 5;
        var _matR = _promoApplied ? Math.round(_matRBase * (1 - _promoApplied.discountPct / 100) * 100) / 100 : _matRBase;
        var _matTP = parseFloat(_materialsFeeItem.tax_percentage);
        var _matKQ = 0;
        _dualFermentItems.forEach(function (i) { if ((i.item_type || 'kit') === 'kit') _matKQ += (parseFloat(i.qty) || 1); });
        _dualCharge += _matR * _matKQ * (_matTP / 100);
      }
      _dualIngredientItems.forEach(function (i) {
        var p = parseFloat(String(i.price || '0').replace(/[^0-9.]/g, '')) || 0;
        var d = parseFloat(i.discount) || 0; if (d > 0) p *= (1 - d / 100);
        _dualCharge += p * (i.qty || 1) * (1 + (parseFloat(i.tax_percentage) || 0) / 100);
      });
      if (Object.keys(_milledItemKeys).length > 0 && _millingServiceItem) {
        var _mlR = parseFloat(_millingServiceItem.rate) || 0;
        var _mlTP = parseFloat(_millingServiceItem.tax_percentage) || 0;
        _dualCharge += _mlR * (1 + _mlTP / 100);
      }
      _dualCharge = Math.round(_dualCharge * 100) / 100;

      // Helper: proceed with dual-cart submission after payment (or without if disabled)
      function _proceedDualSubmit(txnId) {
        getRecaptchaToken('checkout', function (dualToken) {
          var contactData = {
            name: document.getElementById('res-name').value,
            email: document.getElementById('res-email').value,
            phone: document.getElementById('res-phone').value
          };
          var mwForDual = (typeof SHEETS_CONFIG !== 'undefined') ? (SHEETS_CONFIG.MIDDLEWARE_URL || '') : '';
          fetch(mwForDual + '/api/contacts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(contactData)
          }).catch(function () {}).then(function () {
            submitDualCart(contactData, dualToken,
              function (results) {
                _checkoutSubmitting = false;
                // GA4: fire purchase once on confirmed dual-cart success, before carts are cleared.
                var _pFermentItems = getReservation(FERMENT_CART_KEY);
                var _pIngItems = results.ingredientFailed ? [] : getReservation(INGREDIENT_CART_KEY);
                var _pTxn = (results.ferment && (results.ferment.salesorder_number || results.ferment.order_number))
                  || (results.ingredient && (results.ingredient.salesorder_number || results.ingredient.order_number))
                  || txnId || _checkoutIdempotencyKey;
                ga4Purchase(_pTxn, _dualCharge, null,
                  toGa4Items(_pFermentItems, 'Ferment Sessions').concat(toGa4Items(_pIngItems, 'Ingredients & Supplies')));
                clearPaymentCooldown();
                _helcimTransactionId = null;
                _helcimCheckoutToken = null;
                _helcimSecretToken = null;
                _helcimInvoiceNumber = null;
                _checkoutIdempotencyKey = null;
                showDualCartConfirmation(results);
              },
              function (err, partialFermentResult) {
                _checkoutSubmitting = false;
                _helcimCheckoutToken = null;
                _helcimSecretToken = null;
                clearPaymentCooldown();
                if (partialFermentResult && partialFermentResult.ok) {
                  showToast('Kit order confirmed! Ingredient order failed — please contact us or try again.', 'error');
                  saveReservation([], FERMENT_CART_KEY);
                  if (typeof refreshAllReserveControls === 'function') refreshAllReserveControls();
                } else {
                  showToast(err.message || 'Checkout failed. Please try again.', 'error');
                }
                if (_dualSub) { _dualSub.disabled = false; _dualSub.textContent = _dualOriginalText; }
              },
              txnId
            );
          });
        });
      }

      // If payment is enabled and there's a charge, initialize Helcim first
      if (_paymentConfig && _paymentConfig.enabled && _dualCharge > 0) {
        if (!_helcimTransactionId || typeof _helcimTransactionId !== 'string' || _helcimTransactionId.length === 0) {
          if (typeof appendHelcimPayIframe !== 'function') {
            showToast('Payment not available — please refresh and try again.', 'error');
            _checkoutSubmitting = false; if (_dualSub) { _dualSub.disabled = false; _dualSub.textContent = _dualOriginalText; }
            return;
          }
          _awaitingPaymentSubmit = true;
          if (_dualSub) _dualSub.textContent = 'Initializing payment...';
          var mwForPay = (typeof SHEETS_CONFIG !== 'undefined') ? (SHEETS_CONFIG.MIDDLEWARE_URL || '') : '';
          fetch(mwForPay + '/api/payment/initialize', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ amount: _dualCharge, bind_reference: true })
          }).then(function (r) { return r.json(); }).then(function (cfg) {
            if (!cfg || !cfg.checkoutToken) {
              throw new Error(cfg && cfg.error ? cfg.error : 'Payment initialization failed');
            }
            _helcimCheckoutToken = cfg.checkoutToken;
            _helcimSecretToken = cfg.secretToken || '';
            _helcimInvoiceNumber = (typeof cfg.invoiceNumber === 'string') ? cfg.invoiceNumber : null;
            if (_dualSub) _dualSub.textContent = 'Waiting for payment...';
            appendHelcimPayIframe(cfg.checkoutToken);
          }).catch(function () {
            _awaitingPaymentSubmit = false;
            _helcimCheckoutToken = null;
            _helcimSecretToken = null;
            _helcimInvoiceNumber = null;
            showToast('Payment not available — please try again later.', 'error');
            _checkoutSubmitting = false; if (_dualSub) { _dualSub.disabled = false; _dualSub.textContent = _dualOriginalText; }
          });
          return;
        }
        // Payment already completed (re-entry after postMessage) — proceed with transaction ID
        _proceedDualSubmit(_helcimTransactionId);
      } else {
        // Payment disabled or zero charge — proceed without payment
        _proceedDualSubmit('');
      }
      return; // dual-cart path handled; prevent fall-through to single-cart logic
    }

    // H4: Only submit items from the active checkout cart
    var _submitCartKey = getActiveCheckoutCart();
    var items = _submitCartKey ? getReservation(_submitCartKey) : getAllCartItems();
    var hasK = items.some(function (i) { return (i.item_type || 'kit') === 'kit'; });
    var sel = document.querySelector('input[name="timeslot"]:checked');
    if (hasK && !sel) { showToast('Please select a timeslot to continue.', 'error'); _checkoutSubmitting = false; return; }

    var sub = f.querySelector('button[type="submit"]');
    var originalBtnText = sub.textContent;
    var _overItem = findLineOverLimit(items);
    if (_overItem && !_helcimTransactionId) { // never block after the card is charged
      showLineOverLimitToast(_overItem);
      _checkoutSubmitting = false;
      return;
    }
    sub.disabled = true; sub.textContent = 'Processing...';

    var orderTot = 0; items.forEach(function (i) { var p = parseFloat(String(i.price || '0').replace(/[^0-9.]/g, '')) || 0; var d = parseFloat(i.discount) || 0; if (_promoApplied && isPromoEligibleLine(i)) { d = _promoApplied.discountPct; } if (d > 0) p *= (1 - d / 100); orderTot += p * (i.qty || 1); });
    var tax = 0; items.forEach(function (i) { var p = parseFloat(String(i.price || '0').replace(/[^0-9.]/g, '')) || 0; var d = parseFloat(i.discount) || 0; if (_promoApplied && isPromoEligibleLine(i)) { d = _promoApplied.discountPct; } if (d > 0) p *= (1 - d / 100); tax += p * (i.qty || 1) * ((parseFloat(i.tax_percentage) || 0) / 100); });
    if (_makersFeeItem && (parseFloat(_makersFeeItem.tax_percentage) || 0) > 0) {
      var _scMfRateBase = parseFloat(_makersFeeItem.rate) || 45;
      // Apply promo discount to Maker's Fee in single-cart charge calculation
      var _scMfRate = _promoApplied ? Math.round(_scMfRateBase * (1 - _promoApplied.discountPct / 100) * 100) / 100 : _scMfRateBase;
      var _scMfTax = parseFloat(_makersFeeItem.tax_percentage);
      var _scMfKitQty = 0;
      items.forEach(function (i) { if ((i.item_type || 'kit') === 'kit') _scMfKitQty += (parseFloat(i.qty) || 1); });
      tax += _scMfRate * _scMfKitQty * (_scMfTax / 100);
    }
    // Add Materials Fee tax (GST+PST) in single-cart charge calculation
    if (_materialsFeeItem && (parseFloat(_materialsFeeItem.tax_percentage) || 0) > 0) {
      var _scMatRateBase = parseFloat(_materialsFeeItem.rate) || 5;
      var _scMatRate = _promoApplied ? Math.round(_scMatRateBase * (1 - _promoApplied.discountPct / 100) * 100) / 100 : _scMatRateBase;
      var _scMatTax = parseFloat(_materialsFeeItem.tax_percentage);
      var _scMatKitQty = 0;
      items.forEach(function (i) { if ((i.item_type || 'kit') === 'kit') _scMatKitQty += (parseFloat(i.qty) || 1); });
      tax += _scMatRate * _scMatKitQty * (_scMatTax / 100);
    }
    if (Object.keys(_milledItemKeys).length > 0 && _millingServiceItem) {
      var _scMlRate = parseFloat(_millingServiceItem.rate) || 0;
      var _scMlTax = parseFloat(_millingServiceItem.tax_percentage) || 0;
      orderTot += _scMlRate;
      tax += _scMlRate * (_scMlTax / 100);
    }
    var charge = Math.round((orderTot + tax) * 100) / 100;

    // If payment is required and not yet completed, initialize Helcim with the
    // correct charge amount and open the iframe. Token is fetched fresh each time
    // so it always reflects the current cart total (fixes stale-token bug).
    if (_paymentConfig && _paymentConfig.enabled && charge > 0) {
      if (!_helcimTransactionId || typeof _helcimTransactionId !== 'string' || _helcimTransactionId.length === 0) {
        if (typeof appendHelcimPayIframe !== 'function') {
          showToast('Payment not available — please refresh and try again.', 'error');
          sub.disabled = false; sub.textContent = originalBtnText; _checkoutSubmitting = false; return;
        }
        _awaitingPaymentSubmit = true;
        sub.textContent = 'Initializing payment...';
        fetch(mw + '/api/payment/initialize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ amount: Math.round(charge * 100) / 100, bind_reference: true })
        }).then(function (r) { return r.json(); }).then(function (cfg) {
          if (!cfg || !cfg.checkoutToken) {
            throw new Error(cfg && cfg.error ? cfg.error : 'Payment initialization failed');
          }
          _helcimCheckoutToken = cfg.checkoutToken;
          _helcimSecretToken = cfg.secretToken || '';
          _helcimInvoiceNumber = (typeof cfg.invoiceNumber === 'string') ? cfg.invoiceNumber : null;
          sub.textContent = 'Waiting for payment...';
          appendHelcimPayIframe(cfg.checkoutToken);
        }).catch(function (initErr) {
          _awaitingPaymentSubmit = false;
          _helcimCheckoutToken = null;
          _helcimSecretToken = null;
          _helcimInvoiceNumber = null;
          showToast('Payment not available — please try again later.', 'error');
          sub.disabled = false; sub.textContent = originalBtnText; _checkoutSubmitting = false;
        });
        return; // resume automatically after HELCIM_PAY_JS_PAYMENT_SUCCESS
      }
    }

    // C1: Collect honeypot value
    var honeypotVal = document.getElementById('res-website') ? document.getElementById('res-website').value : '';

    // C1: Wrap submission in reCAPTCHA token collection
    getRecaptchaToken('checkout', function (recaptchaToken) {
      // #4: Card is now charged server-side inside /api/checkout using payment_token.
      // The separate /api/payment/charge call has been removed to eliminate the
      // ghost-charge window where the card could be charged but the order never created.
      var pProm = Promise.resolve({});

      pProm.then(function (pR) {
        return fetch(mw + '/api/contacts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: document.getElementById('res-name').value, email: document.getElementById('res-email').value, phone: document.getElementById('res-phone').value }) }).then(function (r) { return r.json(); }).then(function (cD) {
          var slot = sel ? sel.value : 'In-store pickup'; var parts = slot.split(' ');
          // D-07: only kit orders with a chosen timeslot book; ingredient-only orders do not
          var needsBooking = hasK && !!sel && slot !== 'Walk-in \u2014 Immediate';
          var bProm = !needsBooking ? Promise.resolve({ booking_id: null, timeslot: slot }) : fetch(mw + '/api/bookings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ date: parts[0], time: parts.slice(1).join(' '), customer: { name: document.getElementById('res-name').value, email: document.getElementById('res-email').value }, notes: items.map(function (i) { return i.name; }).join(', ') }) }).then(function (r) { return r.json(); });
          return bProm.then(function (bD) {
            var lines = items.map(function (i) {
              var lineDiscount = i.discount || 0;
              // Apply promo discount to kit items at submission time
              if (_promoApplied && isPromoEligibleLine(i)) {
                lineDiscount = _promoApplied.discountPct;
              }
              return { name: i.name, quantity: i.qty || 1, rate: parseFloat(String(i.price || '0').replace(/[^0-9.]/g, '')) || 0, item_id: i.zoho_item_id, discount: lineDiscount };
            });
            // M8: Milling service null guard
            if (Object.keys(_milledItemKeys).length > 0 && _millingServiceItem && _millingServiceItem.item_id) {
              lines.push({ name: 'Milling Service', quantity: 1, rate: _millingServiceItem.rate, item_id: _millingServiceItem.item_id });
            }
            return fetch(mw + '/api/checkout', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                customer: { name: document.getElementById('res-name').value, email: document.getElementById('res-email').value, phone: document.getElementById('res-phone').value },
                items: lines,
                payment_token: (charge > 0 && _paymentConfig && _paymentConfig.enabled) ? _helcimTransactionId : '',
                timeslot: bD.timeslot,
                honeypot: honeypotVal,
                recaptcha_token: recaptchaToken,
                promo_code: _promoApplied ? _promoApplied.code : undefined,
                ready_estimate: getReadyEstimateForCheckout(),
                terms_accepted: getCheckoutConsent().terms_accepted,
                newsletter_opt_in: getCheckoutConsent().newsletter_opt_in,
                idempotency_key: _checkoutIdempotencyKey,
                invoice_number: _helcimInvoiceNumber || undefined
              })
            }).then(function (r) { return r.json(); });
          });
        });
      }).then(function (oR) {
        // M6: Validate response before showing success
        if (!oR || (!oR.ok && !oR.success)) {
          throw new Error(oR && oR.error ? oR.error : 'Checkout failed. Please try again or call us.');
        }

        // GA4: fire purchase once on confirmed success, before cart/idempotency state is cleared.
        ga4Purchase((oR && oR.salesorder_number) || _checkoutIdempotencyKey, charge, tax, toGa4Items(items));

        clearPaymentCooldown();
        _helcimTransactionId = null;
        _helcimCheckoutToken = null;
        _helcimSecretToken = null;
        _helcimInvoiceNumber = null;
        _checkoutIdempotencyKey = null;

        // Clear promo state after successful checkout (prevents stale state on back-navigation)
        _promoApplied = null;

        // H4: Only clear the cart that was checked out
        var checkoutCartKey = getActiveCheckoutCart();
        if (checkoutCartKey) {
          localStorage.removeItem(checkoutCartKey);
        } else {
          localStorage.removeItem(FERMENT_CART_KEY);
          localStorage.removeItem(INGREDIENT_CART_KEY);
        }
        clearCheckoutFormDraft();

        ['reservation-list', 'timeslot-picker', 'reservation-form-section'].forEach(function (id) {
          var el = document.getElementById(id); if (el) el.classList.add('hidden');
        });
        updateStepper(4);
        var conf = document.getElementById('reservation-confirm');
        if (conf) conf.classList.remove('hidden');
        if (document.getElementById('confirm-order-number')) {
          document.getElementById('confirm-order-number').textContent = 'Order #' + (oR.salesorder_number || 'REF-' + Date.now().toString(36).toUpperCase());
        }

        // H6: Populate confirm summary
        var summaryEl = document.getElementById('confirm-summary');
        if (summaryEl) {
          var summaryHtml = '';
          for (var si = 0; si < items.length; si++) {
            summaryHtml += '<p>' + items[si].name + ' \u00D7' + (items[si].qty || 1) + '</p>';
          }
          summaryEl.innerHTML = summaryHtml;
        }

        // H6: Show "no payment taken" notice if payment disabled or offline
        var noPayNotice = document.querySelector('.confirm-no-payment-notice');
        if (noPayNotice) {
          if ((typeof PAYMENT_DISABLED !== 'undefined' && PAYMENT_DISABLED) || !(_paymentConfig && _paymentConfig.enabled) || charge === 0) {
            noPayNotice.classList.remove('hidden');
            noPayNotice.textContent = 'No payment has been taken \u2014 we\u2019ll contact you to arrange payment.';
          } else {
            noPayNotice.classList.add('hidden');
          }
        }

        // Dynamic What's Next / title / CTA for ingredient-only orders
        var checkoutCartKeyForNext = getActiveCheckoutCart();
        var isIngredientOnly = checkoutCartKeyForNext === INGREDIENT_CART_KEY ||
          (!checkoutCartKeyForNext && !items.some(function(i) { return (i.item_type || 'kit') === 'kit'; }));
        if (isIngredientOnly) {
          var nextList = document.querySelector('.confirm-next ol');
          if (nextList) {
            nextList.innerHTML = '<li>We\'ll confirm your order via email</li>'
              + '<li>Your items will be held for in-store pickup</li>'
              + '<li>Visit us at your convenience to collect</li>';
          }
          // Update confirmation heading and CTA for non-reservation (ingredient) flow
          var ingConfTitle = document.querySelector('[data-content="confirm-title"]');
          if (ingConfTitle) ingConfTitle.textContent = 'Order Placed';
          var ingCtaLink = document.querySelector('[data-content="confirm-cta"]');
          if (ingCtaLink) {
            ingCtaLink.textContent = 'Back to ingredients';
            ingCtaLink.setAttribute('href', '/ingredients.html');
          }
        }
      }).catch(function (err) {
        showToast(err.message, 'error');
        // M14: Restore submit button after error
        // Keep _helcimTransactionId alive so retry reuses same payment (C2 fix)
        _helcimCheckoutToken = null;
        _helcimSecretToken = null;
        clearPaymentCooldown();
        sub.disabled = false; sub.textContent = originalBtnText; _checkoutSubmitting = false;
      });
    }); // end getRecaptchaToken
  }); // end f.addEventListener('submit')
}

function setupContactSubmit() {
  var f = document.getElementById('contact-form'); if (!f) return;
  f.addEventListener('submit', function (e) {
    e.preventDefault(); var btn = f.querySelector('[type="submit"]'); btn.disabled = true; btn.textContent = 'Sending...';
    var mw = (typeof SHEETS_CONFIG !== 'undefined') ? (SHEETS_CONFIG.MIDDLEWARE_URL || '') : '';
    fetch(mw + '/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: document.getElementById('name').value, email: document.getElementById('email').value, message: document.getElementById('message').value }) }).then(function (r) { return r.json(); }).then(function (d) {
      if (d.success) { f.style.display = 'none'; var s = document.createElement('div'); s.className = 'contact-success'; s.innerHTML = '<p>Thanks! We\'ll be in touch.</p>'; f.parentNode.insertBefore(s, f.nextSibling); }
      else throw new Error(d.error);
    }).catch(function (err) { btn.disabled = false; btn.textContent = 'Send'; showToast(err.message, 'error'); });
  });
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { formatTimeslot: formatTimeslot, renderReservationItems: renderReservationItems, getReadyEstimateForCheckout: getReadyEstimateForCheckout, formatPhoneInput: formatPhoneInput, isValidEmail: isValidEmail, isValidPhone: isValidPhone, calcCompletionRange: calcCompletionRange, applyPromoCode: applyPromoCode, renderCheckoutIngredientSection: renderCheckoutIngredientSection,
    saveCheckoutFormDraft: saveCheckoutFormDraft,
    restoreCheckoutFormDraft: restoreCheckoutFormDraft,
    clearCheckoutFormDraft: clearCheckoutFormDraft,
    // Test-only helpers — only available in Node/test environment
    _setDualCartForTest: function (v) { _isDualCart = v; },
    _setPromoAppliedForTest: function (v) { _promoApplied = v; },
    _setPaymentChargeInFlightForTest: function (v) { _paymentChargeInFlight = v; },
    _setTransactionIdForTest: function (v) { _helcimTransactionId = v; },
    _setSecretTokenForTest: function (v) { _helcimSecretToken = v; },
    _getPaymentStateForTest: function () { return { chargeInFlight: _paymentChargeInFlight, checkoutToken: _helcimCheckoutToken, secretToken: _helcimSecretToken, transactionId: _helcimTransactionId, idempotencyKey: _checkoutIdempotencyKey, invoiceNumber: _helcimInvoiceNumber }; },
    _extractHelcimTransactionId: extractHelcimTransactionId,
    generateIdempotencyKey: generateIdempotencyKey,
    clearPaymentCooldown: clearPaymentCooldown,
    // Test-only: call setupBeerWaitlistForm() against whatever DOM is present
    setupBeerWaitlistFormForTest: setupBeerWaitlistForm,
    // Test-only: wire the checkout form submit handler against the current DOM
    setupReservationFormForTest: setupReservationForm,
    findLineOverLimit: findLineOverLimit,
    checkoutLineType: checkoutLineType,
    isPromoEligibleLine: isPromoEligibleLine,
    submitDualCart: submitDualCart,
    _setMillingForTest: function (keys, svc) { _milledItemKeys = keys; _millingServiceItem = svc; }
  };
}
// REVIEW-03 (Phase 59): content photos (.facility-photo-img) are loading="lazy"
// and below the fold, so their 8px-bordered box renders EMPTY until the image
// lazy-loads on scroll — which the external review read as a "broken/blank frame".
// A brand-tone placeholder + shimmer (CSS, on .facility-photo-img:not(.is-loaded))
// fills that box. This helper is the progressive enhancement that removes the
// shimmer once each image finishes (or errors), by adding `is-loaded`. The image
// itself is never hidden by JS — the placeholder sits behind it — so if this does
// not run, images still display normally.
function initFacilityPhotoPlaceholders() {
  var imgs = document.querySelectorAll('.facility-photo-img');
  for (var i = 0; i < imgs.length; i++) {
    (function (img) {
      if (img.complete && img.naturalWidth > 0) {
        img.classList.add('is-loaded');
        return;
      }
      function markLoaded() { img.classList.add('is-loaded'); }
      img.addEventListener('load', markLoaded);
      // Mark a broken image loaded too, so the placeholder never shimmers forever.
      img.addEventListener('error', markLoaded);
    }(imgs[i]));
  }
}

// ===== Promo Banner =====
function initPromoBanner() {
  // D-02: Skip if already dismissed via localStorage
  try {
    if (localStorage.getItem('sv-promo-banner-dismissed')) return;
  } catch (e) { /* localStorage unavailable — proceed */ }

  // Skip banner in kiosk mode
  var isKiosk = (window.location.search.indexOf('kiosk=1') !== -1) ||
                (window.navigator.standalone === true);
  if (isKiosk) return;

  // Fetch content/home.json (may already be cached by content loader)
  // Root-absolute path: the promo banner is site-wide, so this must resolve from
  // any directory depth (e.g. /products/* subpages), not just the site root.
  fetch('/content/home.json')
    .then(function (r) { return r.ok ? r.json() : {}; })
    .then(function (data) {
      var config = data['promo-banner'];
      if (!config || !config.enabled) return;

      var el = document.getElementById('promo-banner');
      if (!el) return;

      // Populate banner content
      var tagEl = el.querySelector('.promo-banner-tag');
      var textEl = el.querySelector('.promo-banner-text');
      var ctaEl = el.querySelector('.promo-banner-cta');
      var dismissEl = el.querySelector('.promo-banner-dismiss');

      if (tagEl) tagEl.textContent = config.tag || '';
      if (textEl) textEl.innerHTML = config.text || '';
      if (ctaEl) {
        ctaEl.textContent = config.cta || '';
        ctaEl.href = config['cta-href'] || '#';
      }

      // Show banner by removing .hidden class (project convention)
      el.classList.remove('hidden');

      // Dismiss handler
      if (dismissEl) {
        dismissEl.addEventListener('click', function () {
          el.classList.add('hidden');
          try {
            localStorage.setItem('sv-promo-banner-dismissed', '1');
          } catch (e) { /* silently fail */ }
        });
      }
    })
    .catch(function () { /* silently fail — banner is non-critical */ });
}

// Mobile nav toggle
document.addEventListener('DOMContentLoaded', function () {
  // Kiosk mode: activated by ?kiosk=1 or iPad home-screen launch
  var IS_KIOSK = (window.location.search.indexOf('kiosk=1') !== -1) ||
                 (window.navigator.standalone === true);

  if (IS_KIOSK) {
    document.body.classList.add('kiosk-mode');
    // Propagate ?kiosk=1 to all internal links
    var links = document.querySelectorAll('a[href]');
    links.forEach(function(link) {
      var href = link.getAttribute('href');
      if (href && href.indexOf('http') !== 0 && href.indexOf('mailto:') !== 0 && href.indexOf('tel:') !== 0) {
        link.setAttribute('href', href + (href.indexOf('?') !== -1 ? '&' : '?') + 'kiosk=1');
      }
    });
    initKioskMode();
  }

  var toggle = document.querySelector('.nav-toggle');
  var navList = document.querySelector('.nav-list');

  // Create backdrop overlay for mobile nav
  var navBackdrop = document.createElement('div');
  navBackdrop.className = 'nav-backdrop';
  var mainNav = document.querySelector('.main-nav');
  if (mainNav) {
    mainNav.appendChild(navBackdrop);
  } else {
    var header = document.querySelector('header');
    if (header && header.parentNode) {
      header.parentNode.insertBefore(navBackdrop, header.nextSibling);
    }
  }

  var _navPrevFocus = null;

  function closeNav() {
    if (navList) navList.classList.remove('open');
    navBackdrop.classList.remove('open');
    document.body.classList.remove('nav-open');
    if (toggle) { toggle.setAttribute('aria-expanded', 'false'); toggle.innerHTML = '&#9776;'; }
    var mainEl = document.querySelector('main');
    var footerEl = document.querySelector('footer');
    if (mainEl) mainEl.removeAttribute('aria-hidden');
    if (footerEl) footerEl.removeAttribute('aria-hidden');
    if (_navPrevFocus) { _navPrevFocus.focus(); _navPrevFocus = null; }
  }

  function openNav() {
    _navPrevFocus = document.activeElement;
    navList.classList.add('open');
    navBackdrop.classList.add('open');
    document.body.classList.add('nav-open');
    toggle.setAttribute('aria-expanded', 'true');
    toggle.innerHTML = '&times;';
    var mainEl = document.querySelector('main');
    var footerEl = document.querySelector('footer');
    if (mainEl) mainEl.setAttribute('aria-hidden', 'true');
    if (footerEl) footerEl.setAttribute('aria-hidden', 'true');
    var firstLink = navList.querySelector('a');
    if (firstLink) firstLink.focus();
  }

  if (toggle && navList) {
    toggle.addEventListener('click', function () {
      if (navList.classList.contains('open')) {
        closeNav();
      } else {
        openNav();
      }
    });

    // Close mobile nav when backdrop is tapped
    navBackdrop.addEventListener('click', function () {
      closeNav();
    });

    // Auto-close mobile nav when a link is tapped (except dropdown parent)
    var navLinks = navList.querySelectorAll('a');
    navLinks.forEach(function (link) {
      link.addEventListener('click', function (e) {
        var isDropdownParent = link.parentElement && link.parentElement.classList.contains('nav-dropdown');
        if (isDropdownParent && window.innerWidth <= 768) return;
        closeNav();
      });
    });

    // Focus trap + Escape key for mobile nav
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && navList.classList.contains('open')) {
        closeNav();
        return;
      }
      if (e.key !== 'Tab' || !navList.classList.contains('open')) return;
      var focusable = navList.querySelectorAll('a, button, [tabindex]:not([tabindex="-1"])');
      if (focusable.length === 0) return;
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
  }

  // Phone popover (call or text)
  var phoneWrap = document.querySelector('.header-phone-wrap');
  var phonePopover = document.querySelector('.header-phone-popover');
  if (phoneWrap && phonePopover) {
    phoneWrap.addEventListener('click', function (e) {
      if (e.target.closest('.header-phone-popover')) return;
      phonePopover.classList.toggle('open');
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.header-phone-wrap')) {
        phonePopover.classList.remove('open');
      }
    });
  }

  // Nav dropdown toggle for mobile (touch devices)
  var navDropdown = document.querySelector('.nav-dropdown');
  if (navDropdown) {
    var dropdownLink = navDropdown.querySelector(':scope > a');
    if (dropdownLink) {
      dropdownLink.addEventListener('click', function (e) {
        if (window.innerWidth <= 768) {
          e.preventDefault();
          navDropdown.classList.toggle('open');
        }
      });
    }
  }

  // Dismiss open tasting-notes tooltips when tapping outside
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('.product-notes-btn')) return;
    var openTips = document.querySelectorAll('.product-notes-tooltip.show');
    openTips.forEach(function (tip) { tip.classList.remove('show'); });
  });

  // Content loader — fetches shared.json + page-specific JSON, merges, and applies
  var page = document.body.getAttribute('data-page');
  if (page) {
    // Pages that ship an editorial content/<page>.json. Catalog/product subpages
    // (grains, yeast, hops, ...) and error/util pages have no page JSON — they use
    // shared.json + the static fallback markup only. Fetching a non-existent file
    // logs a console 404 regardless of graceful JS handling, so gate the request.
    var PAGES_WITH_CONTENT = ['home', 'about', 'contact', 'products', 'ingredients', 'reservation', 'admin'];
    // Root-absolute paths so they resolve from any directory depth (e.g. /products/*).
    var sharedFetch = fetch('/content/shared.json')
      .then(function (res) { return res.ok ? res.json() : {}; })
      .catch(function () { return {}; });
    var pageFetch = PAGES_WITH_CONTENT.indexOf(page) !== -1
      ? fetch('/content/' + page + '.json')
          .then(function (res) { return res.ok ? res.json() : {}; })
          .catch(function () { return {}; })
      : Promise.resolve({});

    Promise.all([sharedFetch, pageFetch])
      .then(function (results) {
        var shared = results[0];
        var pageData = results[1];
        // Page-specific values override shared
        var data = {};
        var key;
        for (key in shared) { if (shared.hasOwnProperty(key)) data[key] = shared[key]; }
        for (key in pageData) { if (pageData.hasOwnProperty(key)) data[key] = pageData[key]; }

        var els = document.querySelectorAll('[data-content]');
        els.forEach(function (el) {
          var k = el.getAttribute('data-content');
          if (data[k] !== undefined) {
            el.innerHTML = data[k];
          }
        });
      })
      .catch(function () {
        // Silently fail — fallback text already in HTML
      });
  }

  // Expose header height as CSS variable for sticky offsets
  var siteHeader = document.querySelector('.site-header');
  if (siteHeader) {
    var setHeaderHeight = function () {
      document.documentElement.style.setProperty('--header-height', siteHeader.offsetHeight + 'px');
    };
    setHeaderHeight();
    window.addEventListener('resize', setHeaderHeight);
  }

  // Expose product-tabs height as CSS variable for sticky offsets
  var productTabs = document.getElementById('product-tabs');
  if (productTabs) {
    var setTabsHeight = function () {
      document.documentElement.style.setProperty('--tabs-height', productTabs.offsetHeight + 'px');
    };
    setTabsHeight();
    window.addEventListener('resize', setTabsHeight);
  }

  // Migrate legacy single-cart data into dual carts
  migrateReservationData();

  // Warn if any cart item is older than 14 days
  (function () {
    var FOURTEEN_DAYS = 14 * 24 * 60 * 60 * 1000;
    var now = Date.now();
    var allItems = [];
    try { allItems = allItems.concat(JSON.parse(localStorage.getItem(FERMENT_CART_KEY)) || []); } catch (e) {}
    try { allItems = allItems.concat(JSON.parse(localStorage.getItem(INGREDIENT_CART_KEY)) || []); } catch (e) {}
    var hasStale = false;
    for (var i = 0; i < allItems.length; i++) {
      if (allItems[i].cartAddedAt && (now - allItems[i].cartAddedAt) > FOURTEEN_DAYS) {
        hasStale = true;
        break;
      }
    }
    if (hasStale) {
      showToast('Some items in your cart were added more than 14 days ago \u2014 prices or availability may have changed.', 'warn');
    }
  }());

  // Dynamic preconnect to middleware origin for reduced connection latency
  var _mwPreconnectUrl = (typeof SHEETS_CONFIG !== 'undefined' && SHEETS_CONFIG.MIDDLEWARE_URL)
    ? SHEETS_CONFIG.MIDDLEWARE_URL : '';
  if (_mwPreconnectUrl) {
    try {
      var _pcLink = document.createElement('link');
      _pcLink.rel = 'preconnect';
      _pcLink.href = new URL(_mwPreconnectUrl).origin;
      document.head.appendChild(_pcLink);
    } catch(e) {}
  }

  // Landing copy "Read more" toggle on product sub-pages
  var lcToggle = document.querySelector('.landing-copy-toggle');
  if (lcToggle) {
    lcToggle.addEventListener('click', function () {
      var section = document.getElementById('landing-copy');
      var expanded = section.classList.toggle('is-expanded');
      lcToggle.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      lcToggle.textContent = expanded ? 'Show less' : lcToggle.getAttribute('data-label');
    });
    lcToggle.setAttribute('data-label', lcToggle.textContent);
  }

  // Product catalog loader — shared by products.html, ingredients.html, and clean-URL sub-pages
  if (page === 'products' || page === 'ingredients' || page === 'ingredients-supplies') {
    loadProducts();
    initReservationBar();
    initCartDrawer();
    initMobileBottomControls();
    initProductTabs();
    initCatalogViewToggle();
    // Preload ingredients immediately so the first tab switch is instant
    if (_allIngredients.length === 0) loadIngredients(function () {});

    // Auto-switch tab: ?tab= param overrides default; ingredients pages default to ingredients tab
    var tabParam = new URLSearchParams(window.location.search).get('tab');
    if (tabParam) {
      var tabBtn = document.querySelector('.product-tab-btn[data-product-tab="' + tabParam + '"]');
      if (tabBtn) tabBtn.click();
    } else if (page === 'ingredients' || page === 'ingredients-supplies') {
      var ingTabBtn = document.querySelector('.product-tab-btn[data-product-tab="ingredients"]');
      if (ingTabBtn) ingTabBtn.click();
    }
  }

  // Category-scoped catalogue pages — /wine and /beer (D-09); also wires the
  // beer waitlist form, which has never been reachable on its own page (D-11).
  initCategoryCatalogPage(page);

  // Reservation page
  if (page === 'reservation') {
    initReservationPage();
  }

  // About page: tabs, FAQ, hours, services
  if (page === 'about') {
    loadFAQ();
    loadOpenHours();
    initAboutTabs();
    initCatalogViewToggle();
  }

  // Contact form inline validation
  if (page === 'contact') {
    loadOpenHours();
    setupContactValidation();
    setupContactSubmit();
  }

  // Featured products on homepage
  if (page === 'home') {
    loadFeaturedProducts();
    initCartDrawer();
    setupBeerWaitlistForm();
    initPromoBanner();
  }

  // Hops + ingredient subpages — cart drawer for standalone catalogs
  if (['hops', 'grains', 'yeast', 'additives', 'packaging', 'equipment'].indexOf(page) !== -1) {
    initCartDrawer();
  }

  // NOTE: loadFooterHours() is intentionally NOT called. It derives hours
  // from the bookable timeslots CSV, which drifts if the first slot of the
  // day isn't exactly at opening time (e.g. buffered by 30 min for setup).
  // The footer's static HTML is the source of truth. To change hours, update
  // the three places listed above BUSINESS_HOURS. The function is kept here
  // in case you ever want CSV-driven display back.
  // loadFooterHours();

  // Re-evaluate the header open/closed badge every minute (based on Vancouver time)
  renderOpenStatus();
  setInterval(renderOpenStatus, 60 * 1000);

  // REVIEW-03: fill lazy content-image frames with a placeholder until they load
  initFacilityPhotoPlaceholders();

  // Social links on all pages
  loadSocialLinks();

  // Listen for cart changes to refresh all UI controls (e.g. product card quantities)
  window.addEventListener('reservation-changed', function() {
    if (typeof updateReservationBar === 'function') updateReservationBar();
    if (typeof renderCartSidebar === 'function') renderCartSidebar();
    if (typeof renderCartDrawer === 'function') renderCartDrawer();
    if (typeof refreshAllReserveControls === 'function') refreshAllReserveControls();
  });
});

// ===== Category-Scoped Catalogue Pages (/wine, /beer) =====
// D-09: /wine and /beer each render their own category-scoped catalogue via
// loadProducts(page) (contract established by plan 74-02). D-11: beer.html's
// waitlist form has carried data-page="beer" and #beer-waitlist-form since
// 2026-08-31, but the waitlist-form setup call below was only ever reachable
// from the page === 'home' branch — so it has never been wired on its own
// page and has
// been doing a native submit + full-page reload instead of posting to
// /api/waitlist. Extracted to a module-scope function so it is directly
// testable (see tests/frontend/init-category-page.test.js) and callable from
// the DOMContentLoaded dispatch above without disturbing any existing branch.
function initCategoryCatalogPage(page) {
  if (page !== 'wine' && page !== 'beer') return false;

  loadProducts(page);
  initReservationBar();
  initCartDrawer();
  initMobileBottomControls();
  initCatalogViewToggle();
  // Neither wine.html nor beer.html carries div.product-tabs#product-tabs
  // (the hub's tab switcher), so initProductTabs()/loadIngredients() are
  // intentionally NOT called here.

  if (page === 'beer') {
    setupBeerWaitlistForm();
    initFaqToggles();
  }

  return true;
}

// ===== Static FAQ accordions =====
// Binds any .faq-item/.faq-question markup that ships in the HTML (beer.html)
// the same way loadFAQ() binds the items it renders from about.json. Safe to
// call more than once: a bound button is marked and skipped.
function initFaqToggles(root) {
  var scope = root || document;
  var buttons = scope.querySelectorAll('.faq-item .faq-question');
  Array.prototype.forEach.call(buttons, function (btn) {
    if (btn.getAttribute('data-faq-bound') === '1') return;
    btn.setAttribute('data-faq-bound', '1');
    btn.addEventListener('click', function () {
      var item = btn.closest ? btn.closest('.faq-item') : btn.parentElement.parentElement;
      if (!item) return;
      var open = item.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });
}

// ===== Mobile Bottom Controls =====
// Moves .catalog-controls elements to a direct body child so position:fixed
// works reliably on iOS Safari regardless of DOM nesting depth.
//
// Lifecycle (2026-09-16 mobile audit):
//  - The bar is only .is-visible while the catalogue it controls is inside
//    the viewport. beer.html and wine.html carry two thousand pixels of
//    copy above the catalogue and a waitlist/FAQ/footer below it; a bar
//    pinned over all of that hid ~14% of a phone screen and the footer's end.
//  - It tears down (controls restored to their original slots) when the
//    viewport grows to >= 1024px, e.g. a tablet rotated to landscape, and
//    rebuilds if it shrinks again.
var _mobileBar = null;

function initMobileBottomControls() {
  if (window.innerWidth >= 1024) return;
  if (_mobileBar) return;
  var controls = Array.prototype.slice.call(document.querySelectorAll('.catalog-controls'));
  if (controls.length === 0) return;

  var wrap = document.getElementById('mobile-catalog-bar');
  if (!wrap) {
    wrap = document.createElement('div');
    wrap.id = 'mobile-catalog-bar';
    document.body.appendChild(wrap);
  } else {
    wrap.innerHTML = '';
  }
  // Remember where each control came from so teardown can put it back.
  var homes = controls.map(function (ctrl) {
    return { el: ctrl, parent: ctrl.parentNode, next: ctrl.nextSibling };
  });
  controls.forEach(function (ctrl) { wrap.appendChild(ctrl); });

  // Measure heights after first paint so CSS vars reflect actual layout
  requestAnimationFrame(function () {
    var catH = wrap.offsetHeight || 56;
    document.documentElement.style.setProperty('--catalog-bar-height', catH + 'px');
    var fixedBar = document.getElementById('reservation-bar');
    if (fixedBar && !fixedBar.classList.contains('hidden')) {
      document.documentElement.style.setProperty('--reservation-bar-height', fixedBar.offsetHeight + 'px');
    }
  });

  // Visibility: only while the catalogue block is in the viewport.
  var target = document.getElementById('catalog-blocks') || document.getElementById('product-catalog');
  function update() {
    if (!target) { wrap.classList.add('is-visible'); return; }
    var r = target.getBoundingClientRect();
    var inView = r.top < window.innerHeight && r.bottom > 0;
    if (inView) wrap.classList.add('is-visible'); else wrap.classList.remove('is-visible');
  }
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; update(); });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();

  _mobileBar = { wrap: wrap, homes: homes, onScroll: onScroll, mql: null, onChange: null };

  // Tear down when the viewport crosses into the desktop layout.
  if (typeof window.matchMedia === 'function') {
    var mql = window.matchMedia('(min-width: 1024px)');
    var onChange = function (e) {
      if (e.matches) {
        teardownMobileBottomControls();
      } else {
        initMobileBottomControls();
      }
    };
    if (mql.addEventListener) mql.addEventListener('change', onChange);
    else if (mql.addListener) mql.addListener(onChange);
    _mobileBar.mql = mql;
    _mobileBar.onChange = onChange;
  }
}

function teardownMobileBottomControls() {
  if (!_mobileBar) return;
  var state = _mobileBar;
  _mobileBar = null;
  window.removeEventListener('scroll', state.onScroll);
  window.removeEventListener('resize', state.onScroll);
  if (state.mql) {
    if (state.mql.removeEventListener) state.mql.removeEventListener('change', state.onChange);
    else if (state.mql.removeListener) state.mql.removeListener(state.onChange);
  }
  state.homes.forEach(function (h) {
    if (h.parent) h.parent.insertBefore(h.el, h.next && h.next.parentNode === h.parent ? h.next : null);
  });
  if (state.wrap.parentNode) state.wrap.parentNode.removeChild(state.wrap);
  document.documentElement.style.removeProperty('--catalog-bar-height');
}

// ===== Kiosk Mode =====

function initKioskMode() {
  createKioskBottomNav();
  initKioskAttractScreen();
  simplifyKioskCheckout();
}

function createKioskBottomNav() {
  var nav = document.createElement('nav');
  nav.className = 'kiosk-nav';
  nav.setAttribute('aria-label', 'Kiosk navigation');

  // Back button
  var backBtn = document.createElement('button');
  backBtn.type = 'button';
  backBtn.className = 'kiosk-nav-btn';
  backBtn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg><span>Back</span>';
  backBtn.addEventListener('click', function () { window.history.back(); });

  // Home button
  var homeBtn = document.createElement('a');
  homeBtn.className = 'kiosk-nav-btn';
  homeBtn.href = 'products.html?kiosk=1';
  homeBtn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg><span>Home</span>';

  // Cart button
  var cartBtn = document.createElement('a');
  cartBtn.className = 'kiosk-nav-btn';
  cartBtn.href = 'reservation.html?kiosk=1';
  cartBtn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M7 18c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm10 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zM7.17 14.75l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49A1 1 0 0 0 20 4H5.21l-.94-2H1v2h2l3.6 7.59-1.35 2.44C4.52 15.37 5.48 17 7 17h12v-2H7.42c-.14 0-.25-.11-.25-.25z"/></svg><span>Cart</span>';

  var badge = document.createElement('span');
  badge.className = 'kiosk-nav-badge';
  badge.id = 'kiosk-cart-badge';
  cartBtn.appendChild(badge);

  nav.appendChild(backBtn);
  nav.appendChild(homeBtn);
  nav.appendChild(cartBtn);
  document.body.appendChild(nav);

  // Update cart badge (show total across both carts)
  function updateKioskBadge() {
    var items = [].concat(getReservation(FERMENT_CART_KEY), getReservation(INGREDIENT_CART_KEY));
    var count = 0;
    items.forEach(function (it) { count += (it.qty || 1); });
    badge.textContent = count > 0 ? String(count) : '';
  }
  updateKioskBadge();
  window.addEventListener('storage', updateKioskBadge);
  window.addEventListener('reservation-changed', updateKioskBadge);
}

// Clears all cart and milled-item state for the current kiosk customer.
// Called on idle reset (attract screen) to prevent cart leaks between customers.
// Exported for unit testing via module.exports below.
function _clearKioskSession() {
  try {
    // Dual carts (sv-cart-ferment, sv-cart-ingredients)
    localStorage.removeItem('sv-cart-ferment');
    localStorage.removeItem('sv-cart-ingredients');
    // Legacy reservation key — cleared for backward compatibility
    localStorage.removeItem(typeof RESERVATION_KEY !== 'undefined' ? RESERVATION_KEY : 'sv-reservation');
    // Milled-item state (persisted in sessionStorage by 12-checkout.js)
    sessionStorage.removeItem('sv-milled-keys');
  } catch (e) {}
}

function initKioskAttractScreen() {
  // Create attract screen overlay
  var attract = document.createElement('div');
  attract.className = 'kiosk-attract';
  attract.id = 'kiosk-attract';
  attract.innerHTML = '<img src="images/SV_Logo_PrimaryCircle_offwhite.svg" alt="" class="kiosk-attract-logo">'
    + '<div class="kiosk-attract-title">Tap to Start</div>'
    + '<div class="kiosk-attract-tagline">Craft your own wine & beer — browse our selection and reserve your kit today.</div>';
  document.body.appendChild(attract);

  var IDLE_TIMEOUT = 2 * 60 * 1000; // 2 minutes
  var idleTimer = null;

  function resetIdleTimer() {
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(showAttractScreen, IDLE_TIMEOUT);
  }

  function showAttractScreen() {
    // Clear all cart/session state on idle so the next customer starts fresh
    _clearKioskSession();
    attract.classList.add('active');
  }

  function dismissAttractScreen() {
    if (!attract.classList.contains('active')) return;
    attract.classList.remove('active');
    resetIdleTimer();
    // Navigate to products page
    if (window.location.pathname.indexOf('products.html') === -1) {
      window.location.href = 'products.html?kiosk=1';
    }
  }

  attract.addEventListener('click', dismissAttractScreen);
  attract.addEventListener('touchstart', dismissAttractScreen);

  // Listen for user activity
  var activityEvents = ['touchstart', 'click', 'scroll', 'keydown'];
  activityEvents.forEach(function (evt) {
    document.addEventListener(evt, function () {
      if (!attract.classList.contains('active')) {
        resetIdleTimer();
      }
    }, { passive: true });
  });

  resetIdleTimer();
}

// Terminal processing overlay for kiosk
function showTerminalOverlay(msg, sub) {
  var overlay = document.getElementById('kiosk-terminal-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.className = 'kiosk-terminal-overlay';
    overlay.id = 'kiosk-terminal-overlay';
    overlay.innerHTML = '<div class="kiosk-terminal-spinner"></div>'
      + '<div class="kiosk-terminal-msg" id="kiosk-terminal-msg"></div>'
      + '<div class="kiosk-terminal-sub" id="kiosk-terminal-sub"></div>';
    document.body.appendChild(overlay);
  }
  var msgEl = document.getElementById('kiosk-terminal-msg');
  var subEl = document.getElementById('kiosk-terminal-sub');
  if (msgEl) msgEl.textContent = msg || 'Processing...';
  if (subEl) subEl.textContent = sub || '';
  overlay.classList.add('active');
}

function hideTerminalOverlay() {
  var overlay = document.getElementById('kiosk-terminal-overlay');
  if (overlay) overlay.classList.remove('active');
}

function simplifyKioskCheckout() {
  // On reservation page in kiosk mode: hide email and phone, simplify to name-only
  var page = document.body.getAttribute('data-page');
  if (page !== 'reservation') return;

  // Staff-run kiosk checkout: the customer checks ID and signs the batch slip
  // in store, so the online acknowledgement box is hidden and not required.
  var consentBlock = document.getElementById('checkout-consent');
  if (consentBlock) {
    consentBlock.classList.add('kiosk-hide');
    var termsBox = document.getElementById('res-terms');
    if (termsBox) termsBox.removeAttribute('required');
  }

  var emailGroup = document.getElementById('res-email');
  var phoneGroup = document.getElementById('res-phone');
  if (emailGroup && emailGroup.parentElement) {
    emailGroup.parentElement.classList.add('kiosk-hide');
    emailGroup.removeAttribute('required');
  }
  if (phoneGroup && phoneGroup.parentElement) {
    phoneGroup.parentElement.classList.add('kiosk-hide');
    phoneGroup.removeAttribute('required');
  }

  // Simplify the stepper labels for kiosk
  var stepperSteps = document.querySelectorAll('.stepper-step');
  if (stepperSteps.length >= 4) {
    // Step 3 becomes "Your Name" instead of "Your Details"
    var step3Label = stepperSteps[2].querySelector('.stepper-label');
    if (step3Label) step3Label.textContent = 'Your Name';
  }
}

function loadOpenHours() {
  var container = document.getElementById('open-hours');
  if (!container) return;

  var DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  var remoteUrl = (typeof SHEETS_CONFIG !== 'undefined' && SHEETS_CONFIG.PUBLISHED_SCHEDULE_CSV_URL)
    ? SHEETS_CONFIG.PUBLISHED_SCHEDULE_CSV_URL
    : null;
  var localUrl = '/content/timeslots.csv';

  function parseAndRender(csv) {
    var lines = csv.trim().split('\n');
    if (lines.length < 2) return false;

    var headers = lines[0].split(',');
    var slots = [];
    for (var i = 1; i < lines.length; i++) {
      var values = lines[i].split(',');
      if (values.length < 3) continue;
      var obj = {};
      for (var j = 0; j < headers.length; j++) {
        obj[headers[j].trim()] = values[j].trim();
      }
      slots.push(obj);
    }

    // Consider all slots (regardless of status) to show full default hours
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    slots = slots.filter(function (s) {
      var d = new Date(s.date + 'T00:00:00');
      return d >= today;
    });

    if (slots.length === 0) return false;

    // Group by day-of-week, track earliest start and latest end
    var dayMap = {};
    slots.forEach(function (s) {
      var d = new Date(s.date + 'T00:00:00');
      var dow = d.getDay();
      var timeParts = s.time.match(/(\d+):(\d+)\s*(AM|PM)/i);
      if (!timeParts) return;
      var h = parseInt(timeParts[1], 10);
      var m = parseInt(timeParts[2], 10);
      var ampm = timeParts[3].toUpperCase();
      if (ampm === 'PM' && h !== 12) h += 12;
      if (ampm === 'AM' && h === 12) h = 0;
      var mins = h * 60 + m;

      if (!dayMap[dow]) dayMap[dow] = { min: mins, max: mins };
      if (mins < dayMap[dow].min) dayMap[dow].min = mins;
      if (mins > dayMap[dow].max) dayMap[dow].max = mins;
    });

    // Convert minutes back to time string
    function minsToStr(mins) {
      var h = Math.floor(mins / 60);
      var m = mins % 60;
      var ampm = h >= 12 ? 'PM' : 'AM';
      var hr12 = h > 12 ? h - 12 : (h === 0 ? 12 : h);
      var mm = m < 10 ? '0' + m : '' + m;
      return hr12 + ':' + mm + ' ' + ampm;
    }

    // Build the hours list for each day Sun–Sat
    var html = '<h2>Open Hours</h2><ul class="open-hours-list">';
    for (var dow = 0; dow < 7; dow++) {
      var info = dayMap[dow];
      html += '<li class="open-hours-row' + (info ? '' : ' closed') + '">';
      html += '<span class="open-hours-day">' + DAY_NAMES[dow] + '</span>';
      if (info) {
        // The last slot starts at max, so end time is +30 min
        html += '<span class="open-hours-time">' + minsToStr(info.min) + ' &ndash; ' + minsToStr(info.max + 30) + '</span>';
      } else {
        html += '<span class="open-hours-time">Closed</span>';
      }
      html += '</li>';
    }
    html += '</ul>';
    container.innerHTML = html;
    return true;
  }

  function fetchAndRender(url) {
    return fetch(url)
      .then(function (res) { return res.text(); })
      .then(function (csv) { return parseAndRender(csv); });
  }

  // Try remote first, fall back to local CSV
  var attempt = remoteUrl ? fetchAndRender(remoteUrl) : Promise.resolve(false);
  attempt
    .then(function (success) {
      if (!success) return fetchAndRender(localUrl);
    })
    .catch(function () {
      return fetchAndRender(localUrl).catch(function () {});
    });
}

function loadTestimonials() {
  var container = document.getElementById('testimonials-grid');
  if (!container) return;

  fetch('/content/reviews.json')
    .then(function (res) { return res.ok ? res.json() : {}; })
    .then(function (data) {
      var reviews = data.reviews;
      if (!reviews || !reviews.length) return;

      var html = '';
      reviews.forEach(function (r) {
        var stars = '';
        for (var i = 0; i < 5; i++) {
          stars += i < r.rating ? '&#9733;' : '&#9734;';
        }
        html += '<div class="testimonial-card">'
          + '<div class="testimonial-stars" aria-label="' + r.rating + ' out of 5 stars">' + stars + '</div>'
          + '<blockquote class="testimonial-text"><p>' + escapeHTML(r.text) + '</p>'
          + '<footer class="testimonial-name">&mdash; ' + escapeHTML(r.name) + '</footer>'
          + '</blockquote>'
          + '<a href="' + escapeHTML(r.url) + '" class="testimonial-link"'
          + ' target="_blank" rel="noopener">View on Google</a>'
          + '</div>';
      });
      container.innerHTML = html;
    })
    .catch(function () { /* silently fail - testimonials are non-critical */ });
}

function loadFAQ() {
  var container = document.getElementById('faq-list');
  if (!container) return;

  fetch('/content/about.json')
    .then(function (res) { return res.ok ? res.json() : {}; })
    .then(function (data) {
      var faqs = data.faqs;
      if (!faqs || faqs.length === 0) return;

      var html = '';
      faqs.forEach(function (faq) {
        html += '<div class="faq-item">';
        html += '<button type="button" class="faq-question">' + escapeHTML(faq.question) + '</button>';
        html += '<div class="faq-answer"><p>' + escapeHTML(faq.answer) + '</p></div>';
        html += '</div>';
      });
      container.innerHTML = html;

      // Toggle FAQ answers
      container.querySelectorAll('.faq-question').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var item = this.parentElement;
          item.classList.toggle('open');
        });
      });
    })
    .catch(function (err) {
      console.error('[FAQ] Error loading:', err); // eslint-disable-line no-console -- operational: reports FAQ load failure for troubleshooting
    });
}

var HOURS_DAY_ABBR = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Canonical storefront hours. When changing hours, update THREE places:
//   1. This BUSINESS_HOURS constant (drives the header open/closed badge)
//   2. The static <div class="footer-hours">...</div> in every public HTML page
//      (index, about, contact, products, ingredients, reservation, products/*)
//   3. The "openingHoursSpecification" block in the LocalBusiness JSON-LD in
//      every public HTML page (same 8 files)
// Keys = day-of-week (0=Sun). Values = { open, close } in minutes since local
// midnight, interpreted in America/Vancouver time. Days not listed are closed.
var BUSINESS_HOURS = {
  2: { open: 10 * 60, close: 16 * 60 },   // Tue 10AM-4PM
  3: { open: 10 * 60, close: 16 * 60 },   // Wed 10AM-4PM
  4: { open: 12 * 60, close: 19 * 60 },   // Thu 12PM-7PM
  5: { open: 10 * 60, close: 16 * 60 },   // Fri 10AM-4PM
  6: { open: 10 * 60, close: 16 * 60 }    // Sat 10AM-4PM
};

function renderOpenStatus() {
  var els = document.querySelectorAll('.open-status');
  if (!els.length) return;

  // Current weekday + minutes-since-midnight in America/Vancouver (handles PST/PDT).
  var parts = {};
  try {
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Vancouver',
      weekday: 'short',
      hour: '2-digit', hour12: false,
      minute: '2-digit'
    }).formatToParts(new Date()).forEach(function (p) { parts[p.type] = p.value; });
  } catch (e) {
    return;
  }
  var weekdayIndex = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  var dow = weekdayIndex[parts.weekday];
  var h = parseInt(parts.hour, 10);
  if (h === 24) h = 0; // some engines output '24' at midnight
  var currentMins = h * 60 + parseInt(parts.minute, 10);

  var today = BUSINESS_HOURS[dow];
  var isOpen = !!(today && currentMins >= today.open && currentMins < today.close);

  for (var j = 0; j < els.length; j++) {
    els[j].hidden = false;
    els[j].className = 'open-status' + (isOpen ? ' is-open' : ' is-closed');
    els[j].textContent = isOpen ? 'Open' : 'Closed';
  }
}

function loadFooterHours() {
  var container = document.getElementById('footer-hours');
  if (!container) return;

  var DAY_ABBR = HOURS_DAY_ABBR;

  var remoteUrl = (typeof SHEETS_CONFIG !== 'undefined' && SHEETS_CONFIG.PUBLISHED_SCHEDULE_CSV_URL)
    ? SHEETS_CONFIG.PUBLISHED_SCHEDULE_CSV_URL
    : null;
  var localUrl = '/content/timeslots.csv';

  function parseAndRender(csv) {
    var lines = csv.trim().split('\n');
    if (lines.length < 2) return false;

    var headers = lines[0].split(',');
    var slots = [];
    for (var i = 1; i < lines.length; i++) {
      var values = lines[i].split(',');
      if (values.length < 3) continue;
      var obj = {};
      for (var j = 0; j < headers.length; j++) {
        obj[headers[j].trim()] = values[j].trim();
      }
      slots.push(obj);
    }

    var today = new Date();
    today.setHours(0, 0, 0, 0);
    slots = slots.filter(function (s) {
      var d = new Date(s.date + 'T00:00:00');
      return d >= today;
    });

    if (slots.length === 0) return false;

    // Group by day-of-week, track earliest start and latest end
    var dayMap = {};
    slots.forEach(function (s) {
      var d = new Date(s.date + 'T00:00:00');
      var dow = d.getDay();
      var timeParts = s.time.match(/(\d+):(\d+)\s*(AM|PM)/i);
      if (!timeParts) return;
      var h = parseInt(timeParts[1], 10);
      var m = parseInt(timeParts[2], 10);
      var ampm = timeParts[3].toUpperCase();
      if (ampm === 'PM' && h !== 12) h += 12;
      if (ampm === 'AM' && h === 12) h = 0;
      var mins = h * 60 + m;

      if (!dayMap[dow]) dayMap[dow] = { min: mins, max: mins };
      if (mins < dayMap[dow].min) dayMap[dow].min = mins;
      if (mins > dayMap[dow].max) dayMap[dow].max = mins;
    });

    function minsToStr(mins) {
      var h = Math.floor(mins / 60);
      var m = mins % 60;
      var ampm = h >= 12 ? 'PM' : 'AM';
      var hr12 = h > 12 ? h - 12 : (h === 0 ? 12 : h);
      return hr12 + (m > 0 ? ':' + (m < 10 ? '0' + m : m) : '') + ampm;
    }

    // Build compact hours display
    var html = '';
    for (var dow = 0; dow < 7; dow++) {
      var info = dayMap[dow];
      html += '<span class="footer-hours-day' + (info ? '' : ' closed') + '">';
      html += '<span class="footer-hours-abbr">' + DAY_ABBR[dow] + '</span> ';
      if (info) {
        html += minsToStr(info.min) + '–' + minsToStr(info.max + 30);
      } else {
        html += 'Closed';
      }
      html += '</span>';
    }
    container.innerHTML = html;
    return true;
  }

  function fetchAndRender(url) {
    return fetch(url)
      .then(function (res) { return res.text(); })
      .then(function (csv) { return parseAndRender(csv); });
  }

  var attempt = remoteUrl ? fetchAndRender(remoteUrl) : Promise.resolve(false);
  attempt
    .then(function (success) {
      if (!success) return fetchAndRender(localUrl);
    })
    .catch(function () {
      return fetchAndRender(localUrl).catch(function () {});
    });
}

// ===== Social Links =====

function loadSocialLinks() {
  var container = document.querySelector('.footer-social');
  if (!container) return;

  var homepageCsvUrl = (typeof SHEETS_CONFIG !== 'undefined' && SHEETS_CONFIG.PUBLISHED_HOMEPAGE_CSV_URL)
    ? SHEETS_CONFIG.PUBLISHED_HOMEPAGE_CSV_URL
    : null;

  if (!homepageCsvUrl) return; // Keep hardcoded links if no sheet configured

  fetch(homepageCsvUrl)
    .then(function (res) { return res.ok ? res.text() : ''; })
    .then(function (csv) {
      if (!csv.trim()) return;

      var lines = csv.trim().split('\n');
      var socialLinks = {};

      for (var i = 1; i < lines.length; i++) {
        var values = parseCSVLine(lines[i]);
        var type = (values[0] || '').toLowerCase().trim();
        if (type === 'social') {
          var platform = (values[2] || '').toLowerCase().trim(); // Title column = platform name
          var url = (values[4] || '').trim(); // SKU column = URL
          if (platform && url) {
            socialLinks[platform] = url;
          }
        }
      }

      // Update existing links if we found any
      if (Object.keys(socialLinks).length > 0) {
        var igLink = container.querySelector('a[aria-label*="Instagram"]');
        var fbLink = container.querySelector('a[aria-label*="Facebook"]');

        if (igLink && socialLinks.instagram) {
          igLink.href = socialLinks.instagram;
        }
        if (fbLink && socialLinks.facebook) {
          fbLink.href = socialLinks.facebook;
        }
      }
    })
    .catch(function () {
      // Keep hardcoded links on error
    });

  function parseCSVLine(line) {
    var result = [];
    var current = '';
    var inQuotes = false;
    for (var i = 0; i < line.length; i++) {
      var c = line[i];
      if (c === '"') {
        inQuotes = !inQuotes;
      } else if (c === ',' && !inQuotes) {
        result.push(current);
        current = '';
      } else {
        current += c;
      }
    }
    result.push(current);
    return result;
  }
}

// ===== Homepage Promo Section =====

// ===== Responsive Product Image Helper =====

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    // Test-only: invoke the kiosk idle-reset cart clearing logic directly
    _resetKioskSessionForTest: _clearKioskSession,
    // REVIEW-03: lazy content-image placeholder load-state helper
    initFacilityPhotoPlaceholders: initFacilityPhotoPlaceholders,
    // D-09/D-11: /wine and /beer category-catalogue dispatch + beer waitlist wiring
    initCategoryCatalogPage: initCategoryCatalogPage,
    // Mobile bottom catalogue bar lifecycle (2026-09-16 audit)
    initMobileBottomControls: initMobileBottomControls,
    teardownMobileBottomControls: teardownMobileBottomControls,
    // Static FAQ accordion binder (beer.html)
    initFaqToggles: initFaqToggles
  };
}
