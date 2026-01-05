# Swap Test Repository

This repository contains schemas, test files, and documentation for Swap Webhooks V2 testing.

## Contents

### Schema Files
- `starshipit_schema.json` - Main StarShipIt transformation schema
- `starshipit_schema_final.json` - Final validated schema
- `starshipit_schema_simple.json` - Simplified schema version
- `URGENT_SCHEMA_FIX.json` - Schema fix documentation
- `SWAP_CANONICAL_PAYLOAD_SAMPLE.json` - Sample canonical payload structure
- `TRANSFORMATION_RESULT_EXAMPLE.json` - Example transformation output

### Test Folder: `webhooks-v2-test/`
Contains test schemas and transformation utilities:
- `Schema_v1_items_price.json` - Schema v1 using price field
- `Schema_v1_items_productPrice.json` - Schema v1 using productPrice field
- `Schema_v2_itemList_productPrice.json` - Schema v2 using itemList
- `test_transform_local.js` - Local transformation testing script
- `TRANSFORMATION_RESULT_EXPECTED_items.json` - Expected transformation results

### Documentation
- Various markdown files documenting webhook implementation, testing plans, and troubleshooting guides

## Usage

This repository is used for:
1. Schema versioning and testing
2. Transformation validation
3. Test payload generation
4. Documentation of webhook implementation

## Testing

Run local transformation tests:
```bash
cd webhooks-v2-test
node test_transform_local.js
```
