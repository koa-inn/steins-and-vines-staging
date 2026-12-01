'use strict';

/**
 * Public catalogue projection (Phase 102 D-01).
 *
 * The public feeds (GET /api/ingredients, /api/products, /api/services) used to
 * return whole Zoho item objects, including wholesale cost (purchase_rate),
 * vendor and account names, reorder levels and the Internal Only flag.
 *
 * This module is an ALLOWLIST, never a denylist: a key reaches the public only
 * if it is listed in PUBLIC_FIELDS (or is a flattened public custom field in
 * PUBLIC_CF_KEYS). Anything new Zoho adds stays private by default.
 *
 * Caches (Redis, file caches, last-good copies) keep FULL objects because
 * routes/checkout.js and recipe pricing read them. The projection is applied
 * only at the response boundary, on a new array, for callers that are not
 * credentialed (see routes/catalog.js publicProjector). Any new public serving
 * branch added to those routes must call the projector too.
 *
 * Allowlist derived from the public frontend (js/modules/*.js, js/lib) and
 * confirmed against the live feed's key names.
 *
 * Pure module: no I/O, no requires.
 */

// Flattened custom-field keys (cfKey(label)) the public frontend reads.
var PUBLIC_CF_KEYS = [
  'type', 'subcategory', 'tasting_notes', 'favorite', 'featured', 'pricing_from',
  'tint', 'available', 'abv', 'time', 'batch_size_(l)', 'body', 'oak', 'sweetness',
  'origin', 'millable', 'alpha_acid',
  'citrus', 'tropical', 'floral', 'spicy', 'pine', 'herbal'
];

var PUBLIC_FIELDS = {
  ingredients: [
    'item_id', 'name', 'sku', 'unit', 'rate', 'price_per_unit', 'stock', 'stock_on_hand',
    'description', 'sales_description', 'category', 'category_name', 'tax_id', 'tax_name',
    'tax_percentage', 'sales_tax_rule_id', 'max_order_qty', 'cf_type', 'cf_subcategory',
    'millable', 'low_amount', 'high_amount', 'step', 'source', 'custom_fields'
  ],
  products: [
    'item_id', 'name', 'sku', 'unit', 'rate', 'stock', 'stock_on_hand', 'description',
    'sales_description', 'brand', 'manufacturer', 'discount', '_zoho_category', 'category_name',
    'tax_id', 'tax_name', 'tax_percentage', 'sales_tax_rule_id', 'max_order_qty', 'cf_type',
    'cf_subcategory', 'retail_kit', 'retail_instore', 'batch_size_liters', 'millable',
    'source', 'custom_fields'
  ],
  services: [
    'item_id', 'name', 'sku', 'item_code', 'unit', 'rate', 'price', 'stock', 'stock_on_hand',
    'description', 'discount', 'tax_id', 'tax_name', 'tax_percentage', 'sales_tax_rule_id',
    'source'
  ]
};

// Keys that must never appear in a public response (used by tests and as
// documentation; the allowlist is what actually enforces this).
var FORBIDDEN_KEYS = [
  'purchase_rate', 'purchase_description', 'purchase_account_id', 'purchase_account_name',
  'account_id', 'account_name', 'vendor_id', 'vendor_name', 'reorder_level', 'internal_only',
  'cf_internal_only', 'cf_internal_only_unformatted'
];

var UNSAFE_KEYS = ['__proto__', 'constructor', 'prototype'];

function has(obj, key) {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

function cfKey(label) {
  return String(label || '').toLowerCase().replace(/\s+/g, '_');
}

function projectCustomFields(fields) {
  var out = [];
  if (!Array.isArray(fields)) return out;
  fields.forEach(function (f) {
    if (!f || typeof f !== 'object') return;
    var label = f.label;
    var key = cfKey(label);
    if (UNSAFE_KEYS.indexOf(key) !== -1) return;
    if (key === 'internal_only') return;
    if (PUBLIC_CF_KEYS.indexOf(key) === -1) return;
    out.push({ label: label, value: f.value });
  });
  return out;
}

function projectPublicItem(kind, item) {
  if (!has(PUBLIC_FIELDS, kind)) {
    throw new Error('public-catalog: unknown kind "' + kind + '"');
  }
  var out = {};
  if (!item || typeof item !== 'object') return out;
  PUBLIC_FIELDS[kind].forEach(function (k) {
    if (k === 'custom_fields') return;
    if (has(item, k)) out[k] = item[k];
  });
  // Snapshot-shaped items carry flattened custom-field keys at the top level.
  PUBLIC_CF_KEYS.forEach(function (k) {
    if (has(item, k) && !has(out, k)) out[k] = item[k];
  });
  if (kind !== 'services' && has(item, 'custom_fields')) {
    out.custom_fields = projectCustomFields(item.custom_fields);
  }
  return out;
}

function projectPublicItems(kind, items) {
  if (!Array.isArray(items)) return [];
  return items.map(function (item) { return projectPublicItem(kind, item); });
}

module.exports = {
  PUBLIC_FIELDS: PUBLIC_FIELDS,
  PUBLIC_CF_KEYS: PUBLIC_CF_KEYS,
  FORBIDDEN_KEYS: FORBIDDEN_KEYS,
  cfKey: cfKey,
  projectPublicItem: projectPublicItem,
  projectPublicItems: projectPublicItems
};
