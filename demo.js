#!/usr/bin/env node

const TestClient = require("./test-client");
const fs = require("fs");
const path = require("path");

console.log("🎬 SpotDraft Data Processor Demo");
console.log("================================\n");

async function runDemo() {
  try {
    // Check if server is running
    console.log("🔍 Checking if server is running...");
    const client = new TestClient();

    try {
      await client.testHealth();
    } catch (error) {
      console.log("❌ Server is not running. Please start the server first:");
      console.log("   npm start");
      console.log("   or");
      console.log("   ./start.sh (Linux/Mac)");
      console.log("   start.bat (Windows)\n");
      return;
    }

    // Check if mapping file exists
    const mappingPath = path.join(__dirname, "mapping.json");
    if (!fs.existsSync(mappingPath)) {
      console.log(
        "❌ mapping.json file not found. Please ensure the file exists in the project directory.\n"
      );
      return;
    }

    console.log("✅ Found mapping.json file");
    console.log("✅ Server is running\n");

    // Run the complete test
    console.log("🚀 Starting complete data processing demo...\n");

    const result = await client.runCompleteTest();

    console.log("\n📊 Final Results Summary:");
    console.log("========================");
    console.log(`Processing ID: ${result.processingId}`);
    console.log(`Total Records: ${result.stats.totalRecords}`);
    console.log(`Successful: ${result.stats.successCount}`);
    console.log(`Errors: ${result.stats.errorCount}`);
    console.log(`Warnings: ${result.stats.warningCount}`);

    const successRate = (
      (result.stats.successCount / result.stats.totalRecords) *
      100
    ).toFixed(1);
    console.log(`Success Rate: ${successRate}%`);

    console.log("\n📁 Generated Files:");
    console.log("=================");
    console.log("- downloaded_" + result.processingId + ".xlsx (Excel format)");
    console.log("- downloaded_" + result.processingId + ".csv (CSV format)");
    console.log("- ./output/processed_data_" + result.processingId + ".xlsx");
    console.log("- ./output/error_report_" + result.processingId + ".json");

    console.log("\n🌐 Web Interface:");
    console.log("================");
    console.log("Open your browser and navigate to:");
    console.log("http://localhost:3000/ui");

    console.log("\n💡 Next Steps:");
    console.log("=============");
    console.log("1. Review the downloaded files");
    console.log("2. Check the error report for any issues");
    console.log("3. Use the web interface for easier data review");
    console.log("4. Fix any errors in your source data and reprocess");

    if (result.stats.errorCount > 0) {
      console.log("\n⚠️  Note: There were errors during processing.");
      console.log("   Please review the error report and fix the source data.");
    }

    if (result.stats.warningCount > 0) {
      console.log("\n⚠️  Note: There were warnings during processing.");
      console.log("   These are non-critical but may need attention.");
    }
  } catch (error) {
    console.error("\n💥 Demo failed:", error.message);
    console.log("\nTroubleshooting:");
    console.log("1. Make sure the server is running: npm start");
    console.log("2. Check that mapping.json exists and is valid");
    console.log("3. Verify all dependencies are installed: npm install");
    process.exit(1);
  }
}

// Show usage instructions
function showUsage() {
  console.log("📖 Demo Usage Instructions:");
  console.log("===========================\n");

  console.log("This demo will:");
  console.log("1. Check if the server is running");
  console.log("2. Load the mapping.json file");
  console.log("3. Process the data through the API");
  console.log("4. Generate reports and download files");
  console.log("5. Show processing statistics\n");

  console.log("Prerequisites:");
  console.log("- Server must be running (npm start)");
  console.log("- mapping.json file must exist");
  console.log("- All dependencies must be installed\n");

  console.log("To start the demo, run:");
  console.log("node demo.js\n");
}

// Main execution
if (require.main === module) {
  const args = process.argv.slice(2);

  if (args.includes("--help") || args.includes("-h")) {
    showUsage();
    process.exit(0);
  }

  runDemo()
    .then(() => {
      console.log("\n🎉 Demo completed successfully!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("\n💥 Demo failed:", error.message);
      process.exit(1);
    });
}

module.exports = { runDemo, showUsage };
