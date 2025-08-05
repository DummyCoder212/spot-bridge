#!/usr/bin/env node

const axios = require("axios");

console.log("🧪 TESTING SPOTDRAFT HEADER FORMATS");
console.log("=====================================\n");

// Test credentials from server.js
const clientId = "Id489d2a49-ef5a-4ee1-9cad-d3add07cce24";
const clientSecret = "a0f8b07c-6aed-4f84-a203-9b0d133ad4c3";
const userEmail = "ashwin+himyl@spotdraft.com";
const baseUrl = "https://api.in.dev.spotdraft.com/api/v2.1";

const testPayload = {
  contract_name: "",
  file_name: "test_contract.pdf",
  file_content: "",
  contract_type_id: 13398,
  organization_entity_id: 7836,
  counterparty_details: [
    {
      is_individual: false,
      organization_name: "Test Organization",
      poc_details: {
        first_name: "Test",
        email: "test@example.com",
      },
    },
  ],
};

// Test different header formats
const headerFormats = [
  {
    name: "Format 1: Title Case with Hyphens",
    headers: {
      "Client-Id": clientId,
      "Client-Secret": clientSecret,
      "User-Email": userEmail,
      "Content-Type": "application/json",
    },
  },
  {
    name: "Format 2: Lowercase with Hyphens",
    headers: {
      "client-id": clientId,
      "client-secret": clientSecret,
      "user-email": userEmail,
      "Content-Type": "application/json",
    },
  },
  {
    name: "Format 3: X-Prefixed Title Case",
    headers: {
      "X-Client-Id": clientId,
      "X-Client-Secret": clientSecret,
      "X-User-Email": userEmail,
      "Content-Type": "application/json",
    },
  },
  {
    name: "Format 4: camelCase",
    headers: {
      clientId: clientId,
      clientSecret: clientSecret,
      userEmail: userEmail,
      "Content-Type": "application/json",
    },
  },
  {
    name: "Format 5: Authorization Header",
    headers: {
      Authorization: `Basic ${Buffer.from(
        `${clientId}:${clientSecret}`
      ).toString("base64")}`,
      "User-Email": userEmail,
      "Content-Type": "application/json",
    },
  },
  {
    name: "Format 6: Custom Authorization",
    headers: {
      Authorization: `Client ${clientId}:${clientSecret}`,
      "User-Email": userEmail,
      "Content-Type": "application/json",
    },
  },
];

async function testHeaderFormat(format) {
  try {
    console.log(`\n🔍 Testing: ${format.name}`);
    console.log("Headers:", JSON.stringify(format.headers, null, 2));

    const response = await axios.post(
      `${baseUrl}/public/contracts/executed_contracts/`,
      testPayload,
      {
        headers: format.headers,
        timeout: 10000,
      }
    );

    console.log("✅ SUCCESS! Contract uploaded:");
    console.log(`   Contract ID: ${response.data.id}`);
    console.log(`   Status: ${response.status}`);
    return true;
  } catch (error) {
    if (error.response) {
      console.log(
        `❌ FAILED: ${error.response.status} - ${error.response.statusText}`
      );
      console.log(`   Error: ${JSON.stringify(error.response.data)}`);
    } else if (error.request) {
      console.log("❌ FAILED: No response received");
      console.log(`   Error: ${error.message}`);
    } else {
      console.log("❌ FAILED: Request setup error");
      console.log(`   Error: ${error.message}`);
    }
    return false;
  }
}

async function runTests() {
  console.log("🚀 Starting SpotDraft header format tests...\n");

  let successCount = 0;
  let workingFormat = null;

  for (const format of headerFormats) {
    const success = await testHeaderFormat(format);
    if (success) {
      successCount++;
      workingFormat = format;
      break; // Stop at first success
    }

    // Wait between requests to avoid rate limiting
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  console.log("\n📊 TEST RESULTS:");
  console.log("================");

  if (successCount > 0) {
    console.log(`✅ Found working format: ${workingFormat.name}`);
    console.log("\n🎯 WORKING HEADERS:");
    console.log(JSON.stringify(workingFormat.headers, null, 2));

    console.log("\n🔧 UPDATE YOUR SERVER.JS:");
    console.log("getAuthHeaders() {");
    console.log("  return {");
    Object.entries(workingFormat.headers).forEach(([key, value]) => {
      if (key === "Content-Type") {
        console.log(`    '${key}': '${value}',`);
      } else if (key === "Authorization") {
        console.log(`    '${key}': '${value}', // Use this exact format`);
      } else {
        console.log(
          `    '${key}': this.${key.toLowerCase().replace(/-/g, "")},`
        );
      }
    });
    console.log("  };");
    console.log("}");
  } else {
    console.log("❌ No working header format found!");
    console.log("\n🔧 Possible Issues:");
    console.log("1. Invalid credentials");
    console.log("2. API endpoint changed");
    console.log("3. Different authentication method required");
    console.log("4. Network/firewall issues");
  }
}

if (require.main === module) {
  runTests()
    .then(() => {
      console.log("\n✅ Header format testing completed!");
    })
    .catch((error) => {
      console.error("❌ Test failed:", error.message);
      process.exit(1);
    });
}

module.exports = { testHeaderFormat, headerFormats };
