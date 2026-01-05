# Test Goal Clarification

## What We're Testing

**Goal**: Prove Swap can transform ANY schema that a partner provides, regardless of what fields they choose.

**Not Testing**: Whether the partner's schema choices are "correct" for their business needs.

---

## Partner Schema (What StarShipIT Gives Swap)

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
  "items": "items[*].{item_id: id, sku: sku, description: productTitle, quantity: quantity, value: price}"
}
```

**This schema says:**
- Map `value` to `price` (IN-TAX)
- This is StarShipIT's choice
- Swap must honor this choice

---

## Swap's Canonical Payload (What Swap Has)

```json
{
  "orderId": "458529483",
  "orderName": "#1001",
  "items": [
    {
      "id": "item_123",
      "sku": "JEANSTEST",
      "productTitle": "Jeenstest",
      "quantity": 2,
      "price": 95.0,           // IN-TAX (includes tax + duties)
      "productPrice": 80.0,    // EX-TAX (excludes tax + duties)
      "productVat": 8.0,
      "productDuties": 7.0
    }
  ]
}
```

---

## Transformation Result (What Partner Gets)

```json
{
  "order_id": "458529483",
  "order_number": "#1001",
  "items": [
    {
      "item_id": "item_123",
      "sku": "JEANSTEST",
      "description": "Jeenstest",
      "quantity": 2,
      "value": 95.0  // This is what partner asked for (price = IN-TAX)
    }
  ]
}
```

**Swap transformed according to partner's schema:**
- ✅ Used `price` (95.0) because schema said `"value": price`
- ✅ Did NOT use `productPrice` (80.0) because schema didn't ask for it
- ✅ Partner gets what they requested

---

## Why This Is Correct

1. **Partner defines their needs** - StarShipIT decides what fields they want
2. **Swap honors the contract** - Transform exactly as schema specifies
3. **Partner receives usable data** - In their expected format
4. **Business decisions are partner's** - If they want EX-TAX later, they provide new schema

---

## Test Assertions (Updated)

### What to Assert:
- ✅ Transformation executes without errors
- ✅ Output structure matches schema
- ✅ Field mappings work correctly
- ✅ Items array transforms (not null)
- ✅ Values match what schema requests (`price` = 95.0, not `productPrice` = 80.0)

### What NOT to Assert:
- ❌ That partner should use `productPrice` instead of `price`
- ❌ That values should be EX-TAX
- ❌ That partner's schema is "optimal"

---

## If Partner Changes Their Mind

If StarShipIT later decides they need EX-TAX pricing:

1. **Partner provides new schema:**
   ```json
   "value": productPrice  // Changed from "price"
   ```

2. **Swap uses new schema:**
   - No code changes needed
   - Just update schema in UI
   - Transformation engine handles it

3. **Partner gets new format:**
   ```json
   "value": 80.0  // Now EX-TAX (productPrice)
   ```

**The schema is the contract - partner controls it, Swap honors it.**

---

## Summary

**Your schema is correct** - it's what the partner provided.

**The test proves** - Swap can transform according to ANY partner schema.

**Business decisions** - Partner's responsibility, not part of technical test.

**Swap's job** - Transform correctly, deliver reliably, honor the schema contract.
