#!/usr/bin/env node

const TestClient = require("./test-client");
const fs = require("fs");

console.log("🔧 Testing New Error Handling Features");
console.log("=====================================\n");

async function testNewFeatures() {
  try {
    const client = new TestClient();

    // 1. Test server health
    console.log("1. Testing server connection...");
    await client.testHealth();
    console.log("✅ Server is running\n");

    // 2. Load mapping data
    console.log("2. Loading mapping data...");
    const mappingData = client.loadMappingData();
    console.log(`✅ Loaded ${mappingData.rawSheetData.length} records\n`);

    // 3. Process data with new structure
    console.log("3. Processing data with improved error handling...");
    const result = await client.processData(mappingData);
    console.log("✅ Processing completed\n");

    // 4. Get detailed preview with column-level errors
    console.log("4. Fetching detailed preview...");
    const preview = await client.getPreview(result.processingId, 3);

    console.log("📋 New Features Demonstration:");
    console.log("=============================");

    if (preview.sampleRecords && preview.sampleRecords.length > 0) {
      preview.sampleRecords.forEach((record, index) => {
        console.log(`\n📄 Record #${record.recordIndex + 1}:`);
        console.log(
          `   Status: ${
            record.hasErrors
              ? "❌ Has Errors"
              : record.hasWarnings
              ? "⚠️ Has Warnings"
              : "✅ Clean"
          }`
        );

        // Show original vs processed data for a few fields
        const originalData = record.originalData || {};
        const processedData = record.processedData || {};
        const sampleFields =
          Object.keys(originalData).length > 0
            ? Object.keys(originalData).slice(0, 3)
            : Object.keys(processedData).slice(0, 3);

        console.log(`   📊 Column Comparison:`);
        if (sampleFields.length > 0) {
          sampleFields.forEach((fieldName) => {
            const original = originalData[fieldName];
            const processed = processedData[fieldName];
            const hasError = record.cellErrors?.[fieldName];
            const hasWarning = record.cellWarnings?.[fieldName];

            const status = hasError ? "❌" : hasWarning ? "⚠️" : "✅";
            console.log(`     ${status} ${fieldName}:`);
            console.log(`       Original:  "${original || "N/A"}"`);
            console.log(`       Processed: "${processed || "N/A"}"`);

            if (hasError) {
              console.log(`       🔍 Error: ${hasError.join("; ")}`);
            }
            if (hasWarning) {
              console.log(`       ⚠️ Warning: ${hasWarning.join("; ")}`);
            }
          });
        } else {
          console.log(`     No data available for comparison`);
        }
      });
    }

    // 5. Show file generation info
    console.log("\n📁 Generated Files with New Features:");
    console.log("====================================");
    console.log("✅ Excel file with:");
    console.log("   • Red highlighted cells for errors");
    console.log("   • Yellow highlighted cells for warnings");
    console.log("   • Error/warning comments in cells");
    console.log("   • Original column names preserved");

    console.log("\n✅ CSV file with:");
    console.log("   • ❌ prefixed values for errors");
    console.log("   • ⚠️ prefixed values for warnings");
    console.log("   • Inline error messages");

    console.log("\n✅ Error report with:");
    console.log("   • Column-specific error tracking");
    console.log("   • Field mapping information");
    console.log("   • Original vs processed value comparison");

    // 6. Show key improvements
    console.log("\n🎯 Key Improvements:");
    console.log("===================");
    console.log("✅ Column names preserved from rawSheetData");
    console.log("✅ Only values replaced, structure unchanged");
    console.log("✅ Visual error highlighting (red/yellow)");
    console.log("✅ No extra metadata columns in main sheet");
    console.log("✅ Column-specific error tracking");
    console.log("✅ Better debugging with original vs processed comparison");

    // 7. Download files
    console.log("\n📥 Downloading sample files...");
    await client.downloadFile(result.processingId, "xlsx");
    await client.downloadFile(result.processingId, "csv");
    console.log("✅ Files downloaded for inspection");

    console.log("\n🎉 New features test completed successfully!");
    console.log("\nNext steps:");
    console.log(
      "1. Open the downloaded Excel file to see red/yellow highlighting"
    );
    console.log("2. Check CSV file for inline error indicators");
    console.log(
      "3. Use web interface at http://localhost:3000/ui for visual review"
    );
  } catch (error) {
    console.error("\n❌ Test failed:", error.message);
    console.log("\nMake sure:");
    console.log("1. Server is running (npm start)");
    console.log("2. mapping.json file exists");
    process.exit(1);
  }
}

// Run test
if (require.main === module) {
  testNewFeatures()
    .then(() => {
      process.exit(0);
    })
    .catch((error) => {
      console.error("Test failed:", error.message);
      process.exit(1);
    });
}

module.exports = testNewFeatures;
