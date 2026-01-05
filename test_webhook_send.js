#!/usr/bin/env node

/**
 * Send Test POST Request to webhook.site
 * This simulates what Swap will send when webhook fires
 */

const https = require('https');

const webhookUrl = 'https://webhook.site/8cf666e5-6728-49d8-aa5c-a42ea61f5dc6';

// Sample transformed payload (what Swap will send)
const testPayload = {
  order_id: "12741379752323",
  order_number: "#1051",
  platform: "daryan1",
  declared_total: 94.95,
  currency: "EUR",
  shipping: {
    carrier: "StarShipIT",
    method: "Express"
  },
  items: [
    {
      item_id: "item_test_123",
      sku: "JACKET001",
      description: "Classic Leather Jacket",
      quantity: 1,
      value: 94.95
    }
  ]
};

const payloadString = JSON.stringify(testPayload, null, 2);

const url = new URL(webhookUrl);
const options = {
  hostname: url.hostname,
  path: url.pathname,
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(payloadString),
    'X-Test-Source': 'swap-webhook-v2-test',
    'User-Agent': 'Swap-Webhook-V2/1.0'
  }
};

console.log('🚀 Sending test POST request to webhook.site...');
console.log('📡 URL:', webhookUrl);
console.log('📦 Payload:', payloadString);
console.log('');

const req = https.request(options, (res) => {
  console.log(`✅ Response Status: ${res.statusCode}`);
  console.log(`📋 Response Headers:`, res.headers);
  console.log('');
  
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    console.log('📥 Response Body:', data || '(empty)');
    console.log('');
    console.log('✅ Test request sent successfully!');
    console.log('💡 Check webhook.site to see the POST request');
    console.log('🔗 URL:', webhookUrl);
  });
});

req.on('error', (error) => {
  console.error('❌ Error sending request:', error.message);
  process.exit(1);
});

req.write(payloadString);
req.end();
