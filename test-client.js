const axios = require("axios");
const fs = require("fs");
const path = require("path");

const SERVER_URL = "http://localhost:3000";

class TestClient {
  constructor() {
    this.baseURL = SERVER_URL;
  }

  // Load mapping data from file
  loadMappingData() {
    try {
      const mappingPath = path.join(__dirname, "mapping.json");
      const mappingData = JSON.parse(fs.readFileSync(mappingPath, "utf8"));
      console.log(
        `Loaded mapping data with ${mappingData.rawSheetData.length} records`
      );
      return mappingData;
    } catch (error) {
      console.error("Error loading mapping data:", error.message);
      throw error;
    }
  }

  // Test server health
  async testHealth() {
    try {
      console.log("Testing server health...");
      const response = await axios.get(`${this.baseURL}/`);
      console.log("✅ Server is healthy:", response.data.status);
      return response.data;
    } catch (error) {
      console.error("❌ Server health check failed:", error.message);
      throw error;
    }
  }

  // Process mapping data
  async processData(mappingData) {
    try {
      console.log("Sending data for processing...");
      const response = await axios.post(
        `${this.baseURL}/process`,
        mappingData,
        {
          timeout: 60000, // 1 minute timeout
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      console.log("✅ Processing completed:", response.data);
      return response.data;
    } catch (error) {
      console.error(
        "❌ Processing failed:",
        error.response?.data || error.message
      );
      throw error;
    }
  }

  // Check processing status
  async checkStatus(processingId) {
    try {
      console.log(`Checking status for ID: ${processingId}`);
      const response = await axios.get(
        `${this.baseURL}/status/${processingId}`
      );
      console.log("Status:", response.data);
      return response.data;
    } catch (error) {
      console.error(
        "❌ Status check failed:",
        error.response?.data || error.message
      );
      throw error;
    }
  }

  // Get error report
  async getErrorReport(processingId) {
    try {
      console.log(`Getting error report for ID: ${processingId}`);
      const response = await axios.get(
        `${this.baseURL}/errors/${processingId}`
      );
      console.log("Error report received");
      return response.data;
    } catch (error) {
      console.error(
        "❌ Error report failed:",
        error.response?.data || error.message
      );
      throw error;
    }
  }

  // Get preview data
  async getPreview(processingId, limit = 5) {
    try {
      console.log(`Getting preview for ID: ${processingId}`);
      const response = await axios.get(
        `${this.baseURL}/preview/${processingId}?limit=${limit}`
      );
      console.log("Preview data received");
      return response.data;
    } catch (error) {
      console.error(
        "❌ Preview failed:",
        error.response?.data || error.message
      );
      throw error;
    }
  }

  // Download processed file
  async downloadFile(processingId, format = "xlsx") {
    try {
      console.log(
        `Downloading file for ID: ${processingId} in format: ${format}`
      );
      const response = await axios.get(
        `${this.baseURL}/download/${processingId}?format=${format}`,
        {
          responseType: "stream",
        }
      );

      const filename = `downloaded_${processingId}.${format}`;
      const writer = fs.createWriteStream(filename);

      response.data.pipe(writer);

      return new Promise((resolve, reject) => {
        writer.on("finish", () => {
          console.log(`✅ File downloaded: ${filename}`);
          resolve(filename);
        });
        writer.on("error", reject);
      });
    } catch (error) {
      console.error(
        "❌ Download failed:",
        error.response?.data || error.message
      );
      throw error;
    }
  }

  // Run complete test
  async runCompleteTest() {
    try {
      console.log("🚀 Starting complete test...\n");

      // 1. Test server health
      await this.testHealth();
      console.log("");

      // 2. Load mapping data
      const mappingData = this.loadMappingData();
      console.log("");

      // 3. Process data
      const processResult = await this.processData(mappingData);
      const processingId = processResult.processingId;
      console.log("");

      // 4. Check status
      await this.checkStatus(processingId);
      console.log("");

      // 5. Get error report
      const errorReport = await this.getErrorReport(processingId);
      console.log(`📊 Processing Statistics:
        - Total Records: ${errorReport.stats.totalRecords}
        - Successful: ${errorReport.stats.successCount}
        - Errors: ${errorReport.stats.errorCount}
        - Warnings: ${errorReport.stats.warningCount}
      `);
      console.log("");

      // 6. Get preview
      const preview = await this.getPreview(processingId, 3);
      console.log(`📋 Preview (first 3 records):`);
      preview.sampleRecords.forEach((record, index) => {
        console.log(
          `  Record ${index + 1}: ${record.recordErrors.length} errors, ${
            record.recordWarnings.length
          } warnings`
        );
      });
      console.log("");

      // 7. Download files
      await this.downloadFile(processingId, "xlsx");
      await this.downloadFile(processingId, "csv");
      console.log("");

      // 8. Show sample errors and warnings
      if (errorReport.errors.length > 0) {
        console.log(
          `❌ Sample Errors (showing first 5 of ${errorReport.errors.length}):`
        );
        errorReport.errors.slice(0, 5).forEach((error, index) => {
          console.log(
            `  ${index + 1}. Record ${error.recordIndex}: ${error.error}`
          );
        });
        console.log("");
      }

      if (errorReport.warnings.length > 0) {
        console.log(
          `⚠️  Sample Warnings (showing first 5 of ${errorReport.warnings.length}):`
        );
        errorReport.warnings.slice(0, 5).forEach((warning, index) => {
          console.log(
            `  ${index + 1}. Record ${warning.recordIndex}: ${warning.warning}`
          );
        });
        console.log("");
      }

      console.log("✅ Complete test finished successfully!");
      return {
        processingId,
        stats: errorReport.stats,
        errorReport,
        preview,
      };
    } catch (error) {
      console.error("❌ Complete test failed:", error.message);
      throw error;
    }
  }
}

// Run test if called directly
if (require.main === module) {
  const client = new TestClient();

  client
    .runCompleteTest()
    .then((result) => {
      console.log("\n🎉 Test completed successfully!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("\n💥 Test failed:", error.message);
      process.exit(1);
    });
}

module.exports = TestClient;
