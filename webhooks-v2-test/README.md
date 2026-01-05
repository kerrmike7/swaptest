# Swap Webhook V2 Transformation Test - StarShipIT

This test suite validates the transformation schema for converting Swap's canonical payload to StarShipIT's expected format.

## Files

- `SWAP_CANONICAL_PAYLOAD_SAMPLE.json` - Sample Swap canonical payload
- `Schema_v1_items_productPrice.json` - Schema using `items[*]` (preferred)
- `Schema_v2_itemList_productPrice.json` - Schema using `itemList[*]` (fallback)
- `TRANSFORMATION_RESULT_EXPECTED_items.json` - Expected output for schema_v1
- `test_transform_local.js` - Local transformation test script

## Running Tests

```bash
node test_transform_local.js
```

## Test Results

The script validates:
1. ✅ Field mappings (order_id, order_number, platform, etc.)
2. ✅ Array transformation (items array with 2 items)
3. ✅ **CRITICAL**: Uses `productPrice` (EX-TAX), NOT `price` (IN-TAX)
4. ✅ **CRITICAL**: Uses per-unit `productPrice`, NOT `linePrice`
5. ✅ Schema V2 behavior when field name mismatch occurs

## Key Validations

### Price Mapping (Commercial Invoice Requirement)

**REQUIREMENT**: Commercial invoices must show EX-TAX pricing (excluding tax/duties).

**Validation**:
- ✅ JEANSTEST: `value == 80.0` (productPrice), NOT `95.0` (price)
- ✅ SHIRT001: `value == 65.0` (productPrice), NOT `75.5` (price)
- ✅ Confirms per-unit pricing, NOT line totals

### Field Name Risk: items vs itemList

**Risk**: If schema expects `itemList[*]` but payload uses `items`, output will be `null`.

**Test Results**:
- Schema V1 (`items[*]`): ✅ Works - transforms 2 items correctly
- Schema V2 (`itemList[*]`): ⚠️ Items are null - field name mismatch

**Recommendation**: Use Schema V1 unless runtime payload uses `itemList`.

## How to Use in Swap UI

### Step 1: Copy Schema

Copy the contents of `Schema_v1_items_productPrice.json`:

```json
{
  "order_id": "orderId",
  "order_number": "orderName",
  "platform": "storeId",
  "declared_total": "totalPaid",
  "currency": "currency",
  "shipping": {
    "carrier": "shipping.carrier",
    "method": "shipping.method"
  },
  "items": "items[*].{item_id: id, sku: sku, description: productTitle, quantity: quantity, value: productPrice}"
}
```

### Step 2: Paste in Swap UI

1. Open Swap Webhook V2 configuration UI
2. Navigate to "Edit Webhook" for your StarShipIT webhook
3. Paste the schema into the "Transform Schema (optional)" text area
4. Click **"TEST SCHEMA"** button

### Step 3: Verify Test Result Preview

The preview should show:

```json
{
  "order_id": "ORD-2024-123456",
  "order_number": "#1001",
  "platform": "store_abc123xyz",
  "declared_total": 285.5,
  "currency": "GBP",
  "shipping": {
    "carrier": "StarShipIT",
    "method": "Express"
  },
  "items": [
    {
      "item_id": "item_123",
      "sku": "JEANSTEST",
      "description": "Jeenstest",
      "quantity": 2,
      "value": 80.0
    },
    {
      "item_id": "item_456",
      "sku": "SHIRT001",
      "description": "Premium Shirt",
      "quantity": 1,
      "value": 65.0
    }
  ]
}
```

**Critical Checks**:
- ✅ `items` is an array (not null)
- ✅ `items.length == 2` (or matches your order item count)
- ✅ First item `value == 80.0` (productPrice, EX-TAX)
- ✅ Second item `value == 65.0` (productPrice, EX-TAX)
- ✅ Values are NOT 95.0 or 75.5 (which would be IN-TAX `price`)

### Step 4: Save and Test

1. Click **"SAVE"** to save the webhook configuration
2. Trigger a real webhook event (create test order in Shopify)
3. Monitor webhook.site endpoint: `https://webhook.site/aa80fc02-9168-40a2-a085-ef772`
4. Verify received payload:
   - ✅ Structure matches StarShipIT format
   - ✅ `items` array contains transformed items
   - ✅ `value` fields use EX-TAX pricing (productPrice)
   - ✅ No schema included in payload (only transformed data)

## Troubleshooting

### Items Array is Null

**Symptom**: Test Result Preview shows `"items": null`

**Causes**:
1. Field name mismatch: Schema uses `itemList[*]` but payload has `items`
   - **Solution**: Use Schema V1 (`items[*]`)
2. Array field doesn't exist in test payload
   - **Solution**: Verify Swap's canonical payload structure

### Values Show IN-TAX Pricing

**Symptom**: `value` shows 95.0 or 75.5 instead of 80.0 or 65.0

**Cause**: Schema uses `price` instead of `productPrice`

**Solution**: Update schema to use `productPrice`:
```json
"value": "productPrice"  // NOT "price"
```

### Shipping Fields are Null

**Symptom**: `shipping.carrier` or `shipping.method` is null

**Cause**: `shipping` object doesn't exist in payload or has different structure

**Solution**: Verify Swap payload includes `shipping: { carrier, method }`

## Schema Syntax Reference

### Direct Field Mapping
```json
"order_id": "orderId"
```

### Nested Field Mapping
```json
"shipping": {
  "carrier": "shipping.carrier",
  "method": "shipping.method"
}
```

### Array Transformation
```json
"items": "items[*].{item_id: id, sku: sku, value: productPrice}"
```

**Syntax**: `arrayField[*].{targetField1: sourceField1, targetField2: sourceField2}`

## Assumptions

The local transformer (`test_transform_local.js`) makes these assumptions about Swap's transform engine:

1. **Field References**: String values are treated as field references (e.g., `"orderId"` → `payload.orderId`)
2. **Dot Notation**: Supports nested access (e.g., `"shipping.carrier"` → `payload.shipping.carrier`)
3. **Array Mapping**: Syntax `array[*].{...}` transforms each array element
4. **Null Handling**: Missing fields return `null`
5. **Object Nesting**: Objects in schema are recursively transformed

**Note**: The actual Swap transform engine may have additional features. This test validates the core functionality needed for StarShipIT integration.
