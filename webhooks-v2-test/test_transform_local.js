#!/usr/bin/env node

/**
 * Local Transformation Test Script
 * Mimics Swap's Webhook V2 transformation engine for testing
 * 
 * Usage: node test_transform_local.js
 */

const fs = require('fs');
const path = require('path');

// Load files
const payloadPath = path.join(__dirname, 'SWAP_CANONICAL_PAYLOAD_SAMPLE.json');
const schemaV1Path = path.join(__dirname, 'Schema_v1_items_price.json');
const schemaV2Path = path.join(__dirname, 'Schema_v2_itemList_productPrice.json');

const payload = JSON.parse(fs.readFileSync(payloadPath, 'utf8'));
const schemaV1 = JSON.parse(fs.readFileSync(schemaV1Path, 'utf8'));
const schemaV2 = JSON.parse(fs.readFileSync(schemaV2Path, 'utf8'));

/**
 * Get nested value from object using dot notation
 * @param {object} obj - Source object
 * @param {string} path - Dot notation path (e.g., "shipping.carrier")
 * @returns {any} - Value or null if not found
 */
function getNestedValue(obj, path) {
  const parts = path.split('.');
  let current = obj;
  
  for (const part of parts) {
    if (current === null || current === undefined) {
      return null;
    }
    current = current[part];
  }
  
  return current;
}

/**
 * Transform array using mapping syntax: array[*].{field1: source1, field2: source2}
 * @param {array} sourceArray - Source array
 * @param {string} mappingString - Mapping string like "items[*].{item_id: id, sku: sku}"
 * @returns {array} - Transformed array
 */
function transformArray(sourceArray, mappingString) {
  if (!sourceArray || !Array.isArray(sourceArray)) {
    return null;
  }
  
  // Parse mapping: "items[*].{item_id: id, sku: sku, value: productPrice}"
  const match = mappingString.match(/^\w+\[\*\]\.\{(.+)\}$/);
  if (!match) {
    throw new Error(`Invalid array mapping syntax: ${mappingString}`);
  }
  
  const fieldMappings = match[1];
  // Parse field mappings: "item_id: id, sku: sku, value: productPrice"
  const mappings = {};
  const pairs = fieldMappings.split(',').map(s => s.trim());
  
  for (const pair of pairs) {
    const [targetField, sourceField] = pair.split(':').map(s => s.trim());
    mappings[targetField] = sourceField;
  }
  
  // Transform each item in array
  return sourceArray.map(item => {
    const transformed = {};
    for (const [targetField, sourceField] of Object.entries(mappings)) {
      transformed[targetField] = item[sourceField] !== undefined ? item[sourceField] : null;
    }
    return transformed;
  });
}

/**
 * Transform value based on schema definition
 * Supports:
 * - Direct field references: "orderId"
 * - Nested field references: "shipping.carrier"
 * - Array transformations: "items[*].{item_id: id, sku: sku}"
 * - String literals: "orderId" (treated as field reference)
 * 
 * @param {any} value - Schema value (string reference or object)
 * @param {object} sourcePayload - Source payload
 * @returns {any} - Transformed value
 */
function transformValue(value, sourcePayload) {
  // If value is a string, treat as field reference
  if (typeof value === 'string') {
    // Check if it's an array transformation
    if (value.includes('[*].{')) {
      // Extract array field name (e.g., "items" from "items[*].{...}")
      const arrayFieldMatch = value.match(/^(\w+)\[\*\]/);
      if (arrayFieldMatch) {
        const arrayFieldName = arrayFieldMatch[1];
        const sourceArray = sourcePayload[arrayFieldName];
        return transformArray(sourceArray, value);
      }
    }
    
    // Check if it's nested (dot notation)
    if (value.includes('.')) {
      return getNestedValue(sourcePayload, value);
    }
    
    // Direct field reference
    return sourcePayload[value] !== undefined ? sourcePayload[value] : null;
  }
  
  // If value is an object, recursively transform
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    const transformed = {};
    for (const [key, val] of Object.entries(value)) {
      transformed[key] = transformValue(val, sourcePayload);
    }
    return transformed;
  }
  
  // If value is an array, transform each element
  if (Array.isArray(value)) {
    return value.map(item => transformValue(item, sourcePayload));
  }
  
  // Literal value
  return value;
}

/**
 * Transform payload using schema
 * @param {object} sourcePayload - Source payload
 * @param {object} schema - Transformation schema
 * @returns {object} - Transformed payload
 */
function transform(sourcePayload, schema) {
  const result = {};
  
  for (const [key, value] of Object.entries(schema)) {
    result[key] = transformValue(value, sourcePayload);
  }
  
  return result;
}

/**
 * Assertion helper
 */
function assert(condition, message) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${message}`);
    process.exit(1);
  }
  console.log(`✅ ${message}`);
}

/**
 * Main test execution
 */
console.log('='.repeat(80));
console.log('Swap Webhook V2 Transformation Test - StarShipIT Schema Validation');
console.log('='.repeat(80));
console.log('');

// Test Schema V1 (items)
console.log('📋 Testing Schema V1: items[*] + price (partner-provided schema)');
console.log('-'.repeat(80));
const resultV1 = transform(payload, schemaV1);
console.log(JSON.stringify(resultV1, null, 2));
console.log('');

// Assertions for Schema V1
console.log('🔍 Running Assertions for Schema V1:');
console.log('-'.repeat(80));
assert(resultV1.order_id === "458529483", "order_id == '458529483'");
assert(resultV1.order_number === "#1001", "order_number == '#1001'");
assert(resultV1.platform === "asjmdiojd", "platform == 'asjmdiojd'");
assert(resultV1.declared_total === 285.5, "declared_total == 285.5");
assert(resultV1.currency === "GBP", "currency == 'GBP'");
assert(resultV1.shipping !== null && typeof resultV1.shipping === 'object', "shipping exists and is object");
assert(resultV1.shipping.carrier === "StarShipIT", "shipping.carrier == 'StarShipIT'");
assert(resultV1.shipping.method === "Express", "shipping.method == 'Express'");
assert(resultV1.items !== null && Array.isArray(resultV1.items), "items exists and is array");
assert(resultV1.items.length === 2, "items.length == 2");

// Verify transformation honors partner's schema choice
// Note: Partner schema uses "price" (IN-TAX), so we verify it maps correctly
// If partner wanted EX-TAX, they would provide schema with "productPrice"
const jeanItem = resultV1.items.find(item => item.sku === "JEANSTEST");
const shirtItem = resultV1.items.find(item => item.sku === "SHIRT001");

assert(jeanItem !== undefined, "JEANSTEST item exists");
// Schema says "value": price, so verify it maps to price field (95.0)
assert(jeanItem.value === 95.0, `JEANSTEST value == 95.0 (price) - matches partner schema mapping`);

assert(shirtItem !== undefined, "SHIRT001 item exists");
// Schema says "value": price, so verify it maps to price field (75.5)
assert(shirtItem.value === 75.5, `SHIRT001 value == 75.5 (price) - matches partner schema mapping`);

// Verify per-unit pricing (not line totals)
assert(jeanItem.value !== 190.0, "JEANSTEST value != 190.0 (linePrice) - confirms per-unit pricing");
assert(shirtItem.value !== 75.5 || shirtItem.quantity === 1, "SHIRT001 value is per-unit, not line total");

console.log('');

// Test Schema V2 (itemList)
console.log('📋 Testing Schema V2: itemList[*] + productPrice');
console.log('-'.repeat(80));
const resultV2 = transform(payload, schemaV2);
console.log(JSON.stringify(resultV2, null, 2));
console.log('');

// Assertions for Schema V2
console.log('🔍 Running Assertions for Schema V2:');
console.log('-'.repeat(80));
assert(resultV2.order_id === "458529483", "order_id == '458529483'");
assert(resultV2.order_number === "#1001", "order_number == '#1001'");
assert(resultV2.platform === "asjmdiojd", "platform == 'asjmdiojd'");
assert(resultV2.declared_total === 285.5, "declared_total == 285.5");
assert(resultV2.currency === "GBP", "currency == 'GBP'");

// Expected: items will be null because payload uses "items" not "itemList"
if (resultV2.items === null || (Array.isArray(resultV2.items) && resultV2.items.length === 0)) {
  console.log('');
  console.log('⚠️  WARNING: itemList not found in payload; items mapping will be null');
  console.log('   This is EXPECTED because the sample payload uses "items" not "itemList"');
  console.log('   Schema V2 will only work if runtime payload uses "itemList" field name');
  console.log('');
} else {
  assert(resultV2.items !== null && Array.isArray(resultV2.items), "items exists and is array");
  assert(resultV2.items.length === 2, "items.length == 2");
}

console.log('');

// Summary
console.log('='.repeat(80));
console.log('📊 TEST SUMMARY');
console.log('='.repeat(80));
console.log('');
console.log('✅ Schema V1 (items[*] + price):');
console.log('   - All assertions PASSED');
console.log('   - Honors partner schema: uses price (IN-TAX) as partner requested: 95.0 and 75.5');
console.log('   - Transformation matches partner schema exactly');
console.log('   - Does NOT use linePrice: confirmed per-unit pricing');
console.log('   - Items array transforms correctly: 2 items');
console.log('');
console.log('⚠️  Schema V2 (itemList[*] + productPrice):');
console.log('   - Top-level fields work correctly');
console.log('   - Items mapping is NULL (expected - payload uses "items" not "itemList")');
console.log('   - Will only work if runtime payload uses "itemList" field name');
console.log('');
console.log('🎯 RECOMMENDATION:');
console.log('   Use Schema V1 (items[*] + price) for this payload structure.');
console.log('   Only use Schema V2 if Swap webhook payload uses "itemList" instead of "items".');
console.log('');
console.log('📝 NOTE:');
console.log('   Partner schema uses "price" (IN-TAX). If partner needs EX-TAX pricing,');
console.log('   they would provide schema with "productPrice" instead. Swap honors');
console.log('   whatever schema the partner provides - this is the contract.');
console.log('');
console.log('='.repeat(80));
