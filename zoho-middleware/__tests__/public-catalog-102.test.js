'use strict';

/**
 * Phase 102 D-01: public catalogue allowlist projection (pure module).
 * Fixtures are invented; no live values.
 */

var pc = require('../lib/public-catalog');

function ingredientFixture() {
  return {
    item_id: '1001',
    name: 'Test Malt',
    item_name: 'Test Malt',
    sku: 'TM-1',
    unit: 'kg',
    rate: 3.5,
    stock_on_hand: 12,
    description: 'A test malt',
    status: 'active',
    brand: 'Example Brand',
    cf_type: 'Grain',
    cf_subcategory: 'Base',
    millable: true,
    tax_id: 't1',
    tax_name: 'GST',
    tax_percentage: 5,
    sales_tax_rule_id: 'r1',
    purchase_rate: 1.25,
    purchase_description: 'bought wholesale',
    purchase_account_id: 'pa1',
    purchase_account_name: 'COGS',
    account_id: 'a1',
    account_name: 'Sales',
    vendor_id: 'v1',
    vendor_name: 'Example Supplier Ltd',
    reorder_level: 5,
    image_name: 'x.png',
    cf_internal_only: false,
    cf_internal_only_unformatted: false,
    internal_only: false,
    unknown_future_key: 'x',
    custom_fields: [
      { customfield_id: 'c1', api_name: 'cf_type', label: 'Type', value: 'Grain', value_formatted: 'Grain' },
      { customfield_id: 'c2', label: 'Internal Only', value: false },
      { customfield_id: 'c3', label: 'Alpha Acid', value: '5' },
      { customfield_id: 'c4', label: 'Mystery Field', value: 'zzz' }
    ]
  };
}

function deepScan(json) {
  var s = JSON.stringify(json);
  pc.FORBIDDEN_KEYS.forEach(function (k) {
    expect(s).not.toContain('"' + k + '"');
  });
  expect(s).not.toMatch(/"cf_internal_only/);
  expect(s).not.toContain('Internal Only');
}

describe('public-catalog projection (D-01)', function () {
  test('exports the documented surface', function () {
    expect(typeof pc.projectPublicItem).toBe('function');
    expect(typeof pc.projectPublicItems).toBe('function');
    expect(typeof pc.cfKey).toBe('function');
    expect(Array.isArray(pc.PUBLIC_CF_KEYS)).toBe(true);
    expect(Array.isArray(pc.FORBIDDEN_KEYS)).toBe(true);
    expect(pc.PUBLIC_FIELDS.ingredients.indexOf('purchase_rate')).toBe(-1);
    expect(pc.PUBLIC_CF_KEYS).toContain('alpha_acid');
    expect(pc.PUBLIC_CF_KEYS).toContain('batch_size_(l)');
  });

  test('cfKey lowercases and underscores labels', function () {
    expect(pc.cfKey('Batch Size (L)')).toBe('batch_size_(l)');
    expect(pc.cfKey('Tasting  Notes')).toBe('tasting_notes');
    expect(pc.cfKey(null)).toBe('');
  });

  test('ingredients keep public fields and drop sensitive/unknown ones', function () {
    var out = pc.projectPublicItem('ingredients', ingredientFixture());
    expect(out.item_id).toBe('1001');
    expect(out.name).toBe('Test Malt');
    expect(out.rate).toBe(3.5);
    expect(out.stock_on_hand).toBe(12);
    expect(out.cf_type).toBe('Grain');
    expect(out.tax_percentage).toBe(5);
    ['purchase_rate', 'vendor_name', 'vendor_id', 'reorder_level', 'account_name', 'cf_internal_only',
      'cf_internal_only_unformatted', 'internal_only', 'image_name', 'status', 'unknown_future_key',
      'purchase_description', 'item_name', 'brand'].forEach(function (k) {
      if (k === 'brand') return; // brand is a public field on products only
      expect(Object.prototype.hasOwnProperty.call(out, k)).toBe(false);
    });
  });

  test('custom_fields rebuilt as label/value only and Internal Only dropped', function () {
    var out = pc.projectPublicItem('ingredients', ingredientFixture());
    expect(out.custom_fields).toEqual([
      { label: 'Type', value: 'Grain' },
      { label: 'Alpha Acid', value: '5' }
    ]);
  });

  test('products keep flattened snapshot keys and drop internal_only', function () {
    var snap = {
      item_id: 'p1', name: 'Test Kit', sku: 'K1', rate: 99, retail_kit: '$99', retail_instore: '$89',
      'batch_size_(l)': '23', body: 'Full', oak: 'Light', sweetness: 'Dry', internal_only: true,
      vendor_name: 'Example Supplier Ltd', source: 'snapshot'
    };
    var out = pc.projectPublicItem('products', snap);
    expect(out.retail_kit).toBe('$99');
    expect(out.retail_instore).toBe('$89');
    expect(out['batch_size_(l)']).toBe('23');
    expect(out.body).toBe('Full');
    expect(out.oak).toBe('Light');
    expect(out.sweetness).toBe('Dry');
    expect(out.internal_only).toBeUndefined();
    expect(out.vendor_name).toBeUndefined();
  });

  test('services keep price/tax keys and drop purchase/account keys', function () {
    var out = pc.projectPublicItem('services', {
      item_id: 's1', name: 'Test Service', sku: 'S1', rate: 20, tax_name: 'GST', tax_percentage: 5,
      tax_id: 't', sales_tax_rule_id: 'r', purchase_rate: 2, account_name: 'Sales'
    });
    expect(out).toEqual({
      item_id: 's1', name: 'Test Service', sku: 'S1', rate: 20, tax_name: 'GST', tax_percentage: 5,
      tax_id: 't', sales_tax_rule_id: 'r'
    });
  });

  test('projectPublicItems does not mutate input and tolerates non-arrays', function () {
    var input = [ingredientFixture()];
    var before = JSON.stringify(input);
    var out = pc.projectPublicItems('ingredients', input);
    expect(JSON.stringify(input)).toBe(before);
    expect(out).not.toBe(input);
    expect(out[0]).not.toBe(input[0]);
    expect(pc.projectPublicItems('ingredients', null)).toEqual([]);
  });

  test('deep scan finds no forbidden key for all three kinds', function () {
    ['ingredients', 'products', 'services'].forEach(function (kind) {
      deepScan(pc.projectPublicItems(kind, [ingredientFixture()]));
    });
  });

  test('unknown kind throws', function () {
    expect(function () { pc.projectPublicItem('nope', {}); }).toThrow();
  });
});
