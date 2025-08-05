#!/usr/bin/env node

const axios = require("axios");

console.log("🧪 TESTING MORE SPOTDRAFT HEADER FORMATS");
console.log("==========================================\n");

// Test credentials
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

// More header format variations
const moreHeaderFormats = [
  {
    name: "Format 7: UPPERCASE",
    headers: {
      "CLIENT-ID": clientId,
      "CLIENT-SECRET": clientSecret,
      "USER-EMAIL": userEmail,
      "Content-Type": "application/json",
    },
  },
  {
    name: "Format 8: Snake Case",
    headers: {
      client_id: clientId,
      client_secret: clientSecret,
      user_email: userEmail,
      "Content-Type": "application/json",
    },
  },
  {
    name: "Format 9: With API-Key style",
    headers: {
      "API-Key": clientId,
      "API-Secret": clientSecret,
      "User-Email": userEmail,
      "Content-Type": "application/json",
    },
  },
  {
    name: "Format 10: With Organization",
    headers: {
      "Client-Id": clientId,
      "Client-Secret": clientSecret,
      "User-Email": userEmail,
      Organization: "Test Organization",
      "Content-Type": "application/json",
    },
  },
  {
    name: "Format 11: Bearer Token Style",
    headers: {
      Authorization: `Bearer ${clientId}:${clientSecret}`,
      "User-Email": userEmail,
      "Content-Type": "application/json",
    },
  },
  {
    name: "Format 12: Token Style",
    headers: {
      Token: `${clientId}:${clientSecret}`,
      "User-Email": userEmail,
      "Content-Type": "application/json",
    },
  },
  {
    name: "Format 13: Credentials Style",
    headers: {
      Credentials: `${clientId}:${clientSecret}`,
      "User-Email": userEmail,
      "Content-Type": "application/json",
    },
  },
  {
    name: "Format 14: All in Authorization",
    headers: {
      Authorization: `Client-Id ${clientId}, Client-Secret ${clientSecret}, User-Email ${userEmail}`,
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

      // Check if it's a different error than header format
      if (
        error.response.data.detail &&
        !error.response.data.detail.includes(
          "Headers are not in expected format"
        ) &&
        !error.response.data.detail.includes("Missing Headers")
      ) {
        console.log("🎯 DIFFERENT ERROR - Might be progress!");
      }
    } else {
      console.log(`❌ FAILED: ${error.message}`);
    }
    return false;
  }
}

async function runMoreTests() {
  console.log("🚀 Testing additional SpotDraft header formats...\n");

  let workingFormat = null;

  for (const format of moreHeaderFormats) {
    const success = await testHeaderFormat(format);
    if (success) {
      workingFormat = format;
      break; // Stop at first success
    }

    // Wait between requests
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  console.log("\n📊 ADDITIONAL TEST RESULTS:");
  console.log("===========================");

  if (workingFormat) {
    console.log(`✅ Found working format: ${workingFormat.name}`);
    console.log("\n🎯 WORKING HEADERS:");
    console.log(JSON.stringify(workingFormat.headers, null, 2));
  } else {
    console.log("❌ Still no working header format found!");
    console.log("\n💡 Suggestions:");
    console.log("1. Check SpotDraft API documentation");
    console.log("2. Contact SpotDraft support for header format");
    console.log("3. Try using Postman with these credentials");
    console.log("4. Check if API version is correct (v2.1)");
  }
}

if (require.main === module) {
  runMoreTests()
    .then(() => {
      console.log("\n✅ Additional header testing completed!");
    })
    .catch((error) => {
      console.error("❌ Test failed:", error.message);
      process.exit(1);
    });
}

module.exports = { testHeaderFormat, moreHeaderFormats };
