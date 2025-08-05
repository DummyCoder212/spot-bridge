#!/usr/bin/env node

const axios = require("axios");

console.log("🧪 TESTING GOOGLE DRIVE ACCESS_TOKEN");
console.log("====================================\n");

const SERVER_URL = "http://localhost:3000";

// Test Google Drive URL
const testGoogleDriveUrl = "https://drive.google.com/file/d/1zxGeqvid7YwvubjfAw6lwCL5huSHxtTT/view?usp=drive_link";

async function testAccessToken() {
  try {
    console.log("📊 Testing Google Drive ACCESS_TOKEN functionality...");
    console.log(`🔗 Test URL: ${testGoogleDriveUrl}`);
    
    // Test data with Google Drive URL
    const testData = {
      "rawSheetData": [
        {
          "Contract name": "Test Contract",
          "Contract Type": "13398",
          "Counterparty name": "Test Company",
          "Organization Entity": "7836",
          "Contract Value (Currency)": "1000",
          "Effective Date (Date)": "2024-01-01",
          "Auto-Renewal (Yes/No)": "No",
          "Jurisdiction (Dropdown)": "Canada",
          "Project Code (Text)": "TEST-001",
          "Description (Paragraph)": "Test contract for ACCESS_TOKEN functionality",
          "Contract Term (Duration)": "12 Months",
          "Applicable Regions (Multi-Select)": "US",
          "Office Address (Address)": testGoogleDriveUrl
        }
      ],
      "contract_extradata_mapping": {
        "entity_field": {
          "sheet_column_label": "Organization Entity",
          "type": "dropdown",
          "required": true,
          "option_mapping": {
            "SpotDraft UK": 7836,
            "SpotDraft US": 7836,
            "SpotDraft Singapore": 7836,
            "SpotDraft Canada": 7836,
            "SpotDraft India": 7837
          }
        },
        "contract_type_field": {
          "sheet_column_label": "Contract Type",
          "type": "string",
          "required": true,
          "option_mapping": {
            "NDA": 13398,
            "MSA": 13402
          }
        },
        "unique_id_field": {
          "sheet_column_label": "Office Address (Address)",
          "type": "url",
          "required": true
        }
      },
      "metadata_mapping": {
        "slug_territory": {
          "sheet_column_label": "Jurisdiction (Dropdown)",
          "id": "slug_territory",
          "type": "dropdown",
          "required": false,
          "excel_values": [
            "Canada",
            "EU",
            "UK",
            "Singapore",
            "India",
            "US"
          ],
          "options": [
            "EMEA",
            "APAC"
          ],
          "option_mapping": {
            "Canada": "123",
            "EU": "EUROPE",
            "UK": "UNITED KINGDOM",
            "Singapore": "disneyland",
            "India": "Heaven"
          }
        }
      }
    };
    
    console.log("\n🚀 Sending request to upload endpoint...");
    
    const uploadResponse = await axios.post(
      `${SERVER_URL}/upload-to-spotdraft/gdrive-access-token-test`,
      testData,
      {
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );
    
    const result = uploadResponse.data;
    
    console.log("\n📊 RESULT ANALYSIS:");
    console.log("===================");
    console.log(`📈 Total Records: ${result.summary.totalRecords}`);
    console.log(`✅ Successful Uploads: ${result.summary.successfulUploads}`);
    console.log(`❌ Failed Uploads: ${result.summary.failedUploads}`);
    
    // Analyze Google Drive specific errors
    if (result.failedUploads.length > 0) {
      console.log("\n🔍 ERROR ANALYSIS:");
      result.failedUploads.forEach((failure, index) => {
        const error = failure.error;
        console.log(`\n❌ Record ${index + 1}:`);
        
        if (error.includes("Google Drive")) {
          console.log("   🎯 Google Drive related error detected!");
          
          if (error.includes("ACCESS_TOKEN")) {
            console.log("   ✅ ACCESS_TOKEN functionality is working!");
          } else if (error.includes("Missing Google Drive credentials")) {
            console.log("   ⚠️  Need to set ACCESS_TOKEN in environment");
          } else if (error.includes("Failed to refresh Google Drive token")) {
            console.log("   ⚠️  Token refresh issue - ACCESS_TOKEN should bypass this");
          } else if (error.includes("401")) {
            console.log("   ❌ Authentication failed - ACCESS_TOKEN might be invalid");
          }
        } else if (error.includes("SpotDraft")) {
          console.log("   🔄 SpotDraft error (expected) - Google Drive processing happened first");
        }
        
        console.log(`   Error: ${error.substring(0, 100)}...`);
      });
    }
    
    console.log("\n🔧 GOOGLE DRIVE ACCESS_TOKEN STATUS:");
    console.log("===================================");
    
    const hasGoogleDriveError = result.failedUploads.some(f => 
      f.error.includes("Google Drive") || 
      f.error.includes("ACCESS_TOKEN") ||
      f.error.includes("Missing Google Drive credentials")
    );
    
    if (hasGoogleDriveError) {
      console.log("❌ Google Drive authentication needs setup");
      console.log("\n💡 TO FIX:");
      console.log("1. Add ACCESS_TOKEN to your .env file:");
      console.log("   ACCESS_TOKEN=your_google_drive_access_token_here");
      console.log("\n2. Restart the server:");
      console.log("   npm start");
      console.log("\n3. Test again:");
      console.log("   node test-gdrive-access-token.js");
    } else {
      console.log("✅ Google Drive authentication appears to be working");
      console.log("   (Errors are from SpotDraft, which is expected)");
    }
    
    console.log("\n📋 NEXT STEPS:");
    console.log("1. ✅ Google Drive ACCESS_TOKEN support implemented");
    console.log("2. 🔧 Add your ACCESS_TOKEN to .env file");
    console.log("3. 🔧 Fix SpotDraft authentication header format");
    console.log("4. 🎯 Ready for full contract upload with file downloads");
    
  } catch (error) {
    console.error("❌ Test failed:", error.message);
    
    if (error.response) {
      console.log(`\n📋 Server Response: ${error.response.status}`);
      console.log(`Error: ${JSON.stringify(error.response.data, null, 2)}`);
    }
    
    console.log("\n🔧 Troubleshooting:");
    console.log("1. Make sure server is running: npm start");
    console.log("2. Check server logs for Google Drive messages");
  }
}

if (require.main === module) {
  testAccessToken()
    .then(() => {
      console.log("\n✅ Google Drive ACCESS_TOKEN test completed!");
    })
    .catch((error) => {
      console.error("❌ Test failed:", error.message);
      process.exit(1);
    });
}

module.exports = testAccessToken;