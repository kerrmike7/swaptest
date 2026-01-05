/**
 * Webhook V2 Testing Utility
 * 
 * This script helps test Webhook V2 by:
 * 1. Simulating webhook payloads from Swap
 * 2. Testing schema transformations
 * 3. Validating transformed output
 * 4. Sending test requests to webhook.site
 */

const axios = require('axios');

// Configuration
const WEBHOOK_SITE_URL = 'https://webhook.site/6930e143-b6cc-4094-bb77-645b4c91debc';
const SWAP_API_URL = 'https://api-gateway.swap-os.com/shipping/v1/public';
const SWAP_API_KEY = process.env.SWAP_API_KEY || ''; // Set via environment variable

/**
 * Sample Swap payload structure (what Swap sends to webhook)
 */
const SAMPLE_SWAP_PAYLOAD = {
  orderId: "458529483",
  orderName: "#1001",
  storeId: "test-store-123",
  totalPaid: 120,
  totalVatPaid: 10,
  totalDutiesPaid: 10,
  currency: "GBP",
  mode: "B2C",
  exporter: {
    vatId: "GB123456789",
    taxId: null,
    name: "Acme Corp",
    email: "merchant@acme.com",
    phone: "+44 20 1234 5678",
    merchantSignature: null
  },
  importer: {
    companyName: null,
    ein: null,
    phone: "+44 20 9876 5432",
    addressLine1: "123 Main Street",
    addressLine2: "Apt 4B",
    province: null,
    provinceCode: null,
    city: "London",
    postcode: "SW1A 1AA",
    countryCode: "GB"
  },
  consignee: {
    email: "customer@example.com",
    phone: "+44 20 9876 5432"
  },
  shippingCost: 10,
  itemList: [
    {
      id: "item-001",
      sku: "PROD-001",
      variantId: "123456789",
      productPrice: 50,
      productVat: 5,
      productDuties: 5,
      linePrice: 100,
      lineVat: 10,
      lineDuties: 10,
      quantity: 2,
      countryOfOrigin: "CN",
      hsCode: "6204495060"
    },
    {
      id: "item-002",
      sku: "PROD-002",
      variantId: "987654321",
      productPrice: 75,
      productVat: 7.5,
      productDuties: 7.5,
      linePrice: 75,
      lineVat: 7.5,
      lineDuties: 7.5,
      quantity: 1,
      countryOfOrigin: "US",
      hsCode: "6204495070"
    }
  ]
};

/**
 * Sample transformation schema (what partner provides)
 * This is a simplified example - actual syntax may vary
 */
const SAMPLE_TRANSFORMATION_SCHEMA = {
  Reference: "orderId",
  Order_Number: "orderName",
  Payment_Info: {
    Total: "totalPaid",
    Currency: "currency",
    Mode: "mode"
  },
  Merchant_Details: {
    Name: "exporter.name",
    Tax_ID: "exporter.vatId"
  },
  Shipping_Destination: {
    Company: "importer.companyName",
    Address: "importer.addressLine1",
    City: "importer.city",
    Zip: "importer.postcode",
    Country: "importer.countryCode"
  },
  Inventory_Request: "itemList[*].{Item_SKU: sku, Qty_Needed: quantity, Unit_Value: productPrice, Customs_Code: hsCode}"
};

/**
 * Simple transformation function (mock - actual implementation depends on engine)
 * This is a placeholder to demonstrate the concept
 */
function transformPayload(payload, schema) {
  // This is a simplified mock transformation
  // In reality, this would use a proper transformation engine (JMESPath, JSONPath, etc.)
  console.log('⚠️  Note: This is a mock transformation. Actual webhook V2 uses a real transformation engine.');
  
  const transformed = {
    Reference: payload.orderId,
    Order_Number: payload.orderName,
    Payment_Info: {
      Total: payload.totalPaid,
      Currency: payload.currency,
      Mode: payload.mode
    },
    Merchant_Details: {
      Name: payload.exporter.name,
      Tax_ID: payload.exporter.vatId
    },
    Shipping_Destination: {
      Company: payload.importer.companyName || null,
      Address: payload.importer.addressLine1,
      City: payload.importer.city,
      Zip: payload.importer.postcode,
      Country: payload.importer.countryCode
    },
    Inventory_Request: payload.itemList.map(item => ({
      Item_SKU: item.sku,
      Qty_Needed: item.quantity,
      Unit_Value: item.productPrice,
      Customs_Code: item.hsCode
    }))
  };
  
  return transformed;
}

/**
 * Send test webhook to webhook.site
 */
async function sendTestWebhook(payload, transformed = false) {
  try {
    const url = transformed ? WEBHOOK_SITE_URL : WEBHOOK_SITE_URL;
    const response = await axios.post(url, payload, {
      headers: {
        'Content-Type': 'application/json',
        'X-Test-Source': 'swap-webhook-v2-test'
      }
    });
    
    console.log('✅ Webhook sent successfully');
    console.log(`📡 Status: ${response.status}`);
    console.log(`🔗 URL: ${url}`);
    return response;
  } catch (error) {
    console.error('❌ Error sending webhook:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
    throw error;
  }
}

/**
 * Test 1: Send raw Swap payload (V1 style)
 */
async function testV1Webhook() {
  console.log('\n🧪 Test 1: V1 Webhook (Raw Payload)');
  console.log('=' .repeat(50));
  await sendTestWebhook(SAMPLE_SWAP_PAYLOAD, false);
  console.log('📦 Payload sent (raw Swap format)');
  console.log('💡 Check webhook.site to see the raw payload');
}

/**
 * Test 2: Send transformed payload (V2 style)
 */
async function testV2Webhook() {
  console.log('\n🧪 Test 2: V2 Webhook (Transformed Payload)');
  console.log('=' .repeat(50));
  
  const transformed = transformPayload(SAMPLE_SWAP_PAYLOAD, SAMPLE_TRANSFORMATION_SCHEMA);
  console.log('🔄 Transformation applied');
  console.log('📤 Sending transformed payload...');
  
  await sendTestWebhook(transformed, true);
  console.log('📦 Transformed payload sent');
  console.log('💡 Check webhook.site to see the transformed payload');
}

/**
 * Test 3: Validate payload structure
 */
function validatePayload(payload) {
  console.log('\n🔍 Validating Payload Structure');
  console.log('=' .repeat(50));
  
  const requiredFields = ['orderId', 'storeId', 'totalPaid', 'currency', 'itemList'];
  const missing = requiredFields.filter(field => !(field in payload));
  
  if (missing.length > 0) {
    console.error('❌ Missing required fields:', missing);
    return false;
  }
  
  if (!Array.isArray(payload.itemList) || payload.itemList.length === 0) {
    console.error('❌ itemList must be a non-empty array');
    return false;
  }
  
  console.log('✅ Payload structure is valid');
  return true;
}

/**
 * Test 4: Compare V1 vs V2 payloads
 */
function comparePayloads(v1Payload, v2Payload) {
  console.log('\n📊 Comparing V1 vs V2 Payloads');
  console.log('=' .repeat(50));
  
  console.log('\nV1 Payload Size:', JSON.stringify(v1Payload).length, 'bytes');
  console.log('V2 Payload Size:', JSON.stringify(v2Payload).length, 'bytes');
  
  console.log('\nV1 Structure:');
  console.log('- Flat structure with Swap field names');
  console.log('- All Swap data included');
  
  console.log('\nV2 Structure:');
  console.log('- Transformed to partner format');
  console.log('- Field names match partner expectations');
  console.log('- Nested structure as per partner schema');
}

/**
 * Test 5: Test with Swap API (if API key provided)
 */
async function testSwapAPI() {
  if (!SWAP_API_KEY) {
    console.log('\n⚠️  Skipping API test - SWAP_API_KEY not set');
    console.log('   Set SWAP_API_KEY environment variable to test API integration');
    return;
  }
  
  console.log('\n🧪 Test 5: Swap API Integration');
  console.log('=' .repeat(50));
  
  try {
    const response = await axios.post(
      `${SWAP_API_URL}/invoices/test-carrier`,
      {
        orderId: "458529483",
        orderName: "#1001",
        storeId: "test-store-123",
        items: [
          { variantId: "123456789", sku: "PROD-001" }
        ]
      },
      {
        headers: {
          'x-api-key': SWAP_API_KEY,
          'Content-Type': 'application/json'
        }
      }
    );
    
    console.log('✅ API call successful');
    console.log('📦 Response:', JSON.stringify(response.data, null, 2));
  } catch (error) {
    console.error('❌ API call failed:', error.message);
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
    }
  }
}

/**
 * Main test runner
 */
async function runTests() {
  console.log('🚀 Webhook V2 Testing Utility');
  console.log('=' .repeat(50));
  console.log(`📡 Webhook.site URL: ${WEBHOOK_SITE_URL}`);
  console.log(`🔑 API Key: ${SWAP_API_KEY ? 'Set' : 'Not set'}`);
  
  // Validate sample payload
  if (!validatePayload(SAMPLE_SWAP_PAYLOAD)) {
    console.error('❌ Sample payload validation failed');
    return;
  }
  
  // Run tests
  try {
    await testV1Webhook();
    await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds
    
    await testV2Webhook();
    await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds
    
    const transformed = transformPayload(SAMPLE_SWAP_PAYLOAD, SAMPLE_TRANSFORMATION_SCHEMA);
    comparePayloads(SAMPLE_SWAP_PAYLOAD, transformed);
    
    await testSwapAPI();
    
    console.log('\n✅ All tests completed!');
    console.log('💡 Check webhook.site to view received payloads');
    console.log('🔗 URL: https://webhook.site/#!/view/6930e143-b6cc-4094-bb77-645b4c91debc');
  } catch (error) {
    console.error('\n❌ Test execution failed:', error.message);
  }
}

// Export functions for use in other scripts
module.exports = {
  SAMPLE_SWAP_PAYLOAD,
  SAMPLE_TRANSFORMATION_SCHEMA,
  transformPayload,
  sendTestWebhook,
  validatePayload,
  runTests
};

// Run tests if executed directly
if (require.main === module) {
  runTests().catch(console.error);
}
