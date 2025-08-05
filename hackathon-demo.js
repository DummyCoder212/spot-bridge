#!/usr/bin/env node

const axios = require("axios");
const fs = require("fs");

const SERVER_URL = "http://localhost:3000";

console.log("🏆 HACKATHON DEMO - SpotDraft Data Processor");
console.log("==========================================\n");

// Sample problematic data for demonstration
const sampleData = {
  rawSheetData: [
    {
      ID: "999001",
      "Attorney Name": "John Doe",
      "Business Owner Email": "invalid-email-format", // ❌ Error: Invalid email
      "Our Name": "Cabot Corporation",
      "Effective Date": "12", // ❌ Error: Invalid date
      Region: "North America",
      Status: "Active",
    },
    {
      ID: "999002",
      "Attorney Name": "Jane Smith",
      "Business Owner Email": "jane.smith@company.com", // ✅ Valid
      "Our Name": "Cabot Switzerland GmbH",
      "Effective Date": "2024-01-15", // ✅ Valid
      Region: "EMEA",
      Status: "Expired",
    },
    {
      ID: "999003",
      "Attorney Name": "Bob Wilson",
      "Business Owner Email": "bob@corp.com", // ✅ Valid
      "Our Name": "Cabot Corporation",
      "Effective Date": "2023-12-01", // ✅ Valid
      Region: "APAC",
      Status: "Active",
    },
  ],
  metadata_mapping: {
    business_owner_email: {
      sheet_column: "Business Owner Email",
      type: "email",
      required: true,
    },
    effective_date: {
      sheet_column: "Effective Date",
      type: "date",
      required: true,
    },
    our_name: {
      sheet_column: "Our Name",
      type: "dropdown",
      required: true,
      options: ["Cabot Corporation", "Cabot Switzerland GmbH"],
      option_mapping: {
        "Cabot Corporation": "cabot_corp",
        "Cabot Switzerland GmbH": "cabot_swiss",
      },
    },
  },
};

async function hackathonDemo() {
  try {
    console.log("🚀 Step 1: Processing sample data with intentional errors...");

    // Process the data
    const response = await axios.post(`${SERVER_URL}/process`, sampleData);
    const result = response.data;

    console.log(`✅ Processing complete! ID: ${result.processingId}`);
    console.log(
      `📊 Results: ${result.stats.successCount}/${result.stats.totalRecords} successful (${result.stats.errorCount} errors)`
    );

    const processingId = result.processingId;

    console.log("\n🎯 Step 2: Getting exact error locations...");

    // Get detailed error report
    const errorsResponse = await axios.get(
      `${SERVER_URL}/errors/${processingId}`
    );
    const errorReport = errorsResponse.data;

    console.log("❌ DETAILED ERROR ANALYSIS:");
    errorReport.errors.forEach((error, index) => {
      console.log(`\n  Error #${index + 1}:`);
      console.log(
        `    📍 Location: ${error.location || `Row ${error.recordIndex + 2}`}`
      );
      console.log(`    📝 Column: ${error.column}`);
      console.log(`    📋 Original Value: "${error.originalValue}"`);
      console.log(`    🔍 Issue: ${error.error || error.message}`);
      if (error.cellAddress) {
        console.log(`    📐 Excel Cell: ${error.cellAddress}`);
      }
    });

    console.log("\n🔗 Step 3: Getting shareable file links...");

    // Get shareable links
    try {
      const shareResponse = await axios.get(
        `${SERVER_URL}/share-links/${processingId}`
      );
      const shareLinks = shareResponse.data;

      console.log("📤 SHAREABLE LINKS FOR TEAM:");
      console.log(`  🔗 Excel File: ${shareLinks.files.excel.url}`);
      console.log(`  🔗 CSV File: ${shareLinks.files.csv.url}`);
      console.log(`  🔗 Error Report: ${shareLinks.files.errorReport.url}`);
      console.log(`  🔗 Data Preview: ${shareLinks.files.preview.url}`);

      console.log("\n📋 EMBED CODES:");
      console.log(`  HTML: ${shareLinks.embedCode.iframe}`);
      console.log(`  API: ${shareLinks.embedCode.api}`);
    } catch (shareError) {
      console.log(
        "⚠️ Share links feature may need server restart to be available"
      );
    }

    console.log("\n📥 Step 4: Downloading processed files...");

    // Download Excel file
    const excelResponse = await axios.get(
      `${SERVER_URL}/download/${processingId}?format=xlsx`,
      {
        responseType: "stream",
      }
    );

    const excelFilename = `hackathon_demo_${processingId}.xlsx`;
    const writer = fs.createWriteStream(excelFilename);
    excelResponse.data.pipe(writer);

    await new Promise((resolve, reject) => {
      writer.on("finish", resolve);
      writer.on("error", reject);
    });

    console.log(`✅ Excel file downloaded: ${excelFilename}`);
    console.log("   📍 Open this file to see:");
    console.log("   • 🔴 Red highlighted error cells");
    console.log("   • 📝 Error comments on hover");
    console.log("   • 📊 Clean data with original column names");

    // Download CSV file
    const csvResponse = await axios.get(
      `${SERVER_URL}/download/${processingId}?format=csv`,
      {
        responseType: "stream",
      }
    );

    const csvFilename = `hackathon_demo_${processingId}.csv`;
    const csvWriter = fs.createWriteStream(csvFilename);
    csvResponse.data.pipe(csvWriter);

    await new Promise((resolve, reject) => {
      csvWriter.on("finish", resolve);
      csvWriter.on("error", reject);
    });

    console.log(`✅ CSV file downloaded: ${csvFilename}`);
    console.log("   📍 Open this file to see:");
    console.log("   • ❌ Error prefixes on problematic values");
    console.log("   • 📝 Inline error messages");

    console.log("\n🎨 Step 5: Testing direct file sharing...");

    // Test direct file sharing URLs
    try {
      console.log(
        `🔗 Direct Excel URL: ${SERVER_URL}/share/${processingId}/xlsx`
      );
      console.log(`🔗 Direct CSV URL: ${SERVER_URL}/share/${processingId}/csv`);
      console.log(
        "   💡 These URLs can be shared with your team for instant viewing!"
      );
    } catch (error) {
      console.log("⚠️ Direct sharing URLs available after server restart");
    }

    console.log("\n🏆 HACKATHON INTEGRATION EXAMPLES:");
    console.log("=================================");

    console.log("\n📱 JavaScript Integration:");
    console.log(`
// Process data
const response = await fetch('${SERVER_URL}/process', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(mappingData)
});

const result = await response.json();

// Get errors with exact locations
const errors = await fetch('${SERVER_URL}/errors/' + result.processingId)
  .then(r => r.json());

errors.errors.forEach(error => {
  console.log(\`❌ \${error.cellAddress}: \${error.error}\`);
});
    `);

    console.log("\n🐍 Python Integration:");
    console.log(`
import requests

# Process data
response = requests.post('${SERVER_URL}/process', json=mapping_data)
result = response.json()

# Get shareable links
links = requests.get(f'${SERVER_URL}/share-links/{result["processingId"]}').json()

# Share Excel file URL with team
excel_url = links['files']['excel']['url']
print(f"📊 View results: {excel_url}")
    `);

    console.log("\n⚛️ React Component:");
    console.log(`
function DataProcessor() {
  const [errors, setErrors] = useState([]);
  
  const processData = async () => {
    const result = await fetch('/process', { method: 'POST', body: JSON.stringify(data) })
      .then(r => r.json());
    
    const errorData = await fetch(\`/errors/\${result.processingId}\`)
      .then(r => r.json());
    
    setErrors(errorData.errors);
  };
  
  return (
    <div>
      {errors.map(error => (
        <div key={error.cellAddress} className="error-item">
          📍 {error.location}: {error.error}
        </div>
      ))}
    </div>
  );
}
    `);

    console.log("\n🎯 KEY FEATURES FOR HACKATHON:");
    console.log("=============================");
    console.log("✅ Exact error locations (Row 2, Column D, Cell D2)");
    console.log("✅ Visual error highlighting (red/yellow cells)");
    console.log("✅ Instant file sharing via URLs");
    console.log("✅ Cross-platform API (works with any language)");
    console.log("✅ Real-time error detection and reporting");
    console.log("✅ Team collaboration with shareable links");
    console.log("✅ Original data structure preserved");
    console.log("✅ Professional Excel/CSV output");

    console.log("\n📊 DEMO SUMMARY:");
    console.log("===============");
    console.log(`Processing ID: ${processingId}`);
    console.log(`Total Records: ${result.stats.totalRecords}`);
    console.log(
      `Success Rate: ${Math.round(
        (result.stats.successCount / result.stats.totalRecords) * 100
      )}%`
    );
    console.log(`Errors Found: ${result.stats.errorCount}`);
    console.log(`Files Generated: Excel, CSV, Error Report`);
    console.log("Status: ✅ Ready for team sharing and integration!");

    console.log("\n🌐 Next Steps:");
    console.log(
      "1. Open the downloaded Excel file to see visual error highlighting"
    );
    console.log("2. Visit http://localhost:3000/ui for web interface");
    console.log("3. Use the API in your hackathon project");
    console.log("4. Share file URLs with your team for collaboration");
  } catch (error) {
    console.error("❌ Demo failed:", error.message);
    console.log("\nTroubleshooting:");
    console.log("1. Make sure server is running: npm start");
    console.log("2. Check server logs for any errors");
    console.log("3. Verify all dependencies: npm install");
  }
}

// Run the demo
if (require.main === module) {
  hackathonDemo()
    .then(() => {
      console.log("\n🎉 Hackathon demo completed successfully!");
      console.log("Your SpotDraft data processor is ready for integration! 🚀");
    })
    .catch((error) => {
      console.error("Demo failed:", error.message);
      process.exit(1);
    });
}

module.exports = hackathonDemo;
