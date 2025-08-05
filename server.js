const express = require("express");
const multer = require("multer");
const XLSX = require("xlsx");
const { Parser } = require("json2csv");
const cors = require("cors");
const validator = require("validator");
const moment = require("moment");
const { v4: uuidv4 } = require("uuid");
const fs = require("fs");
const path = require("path");
const axios = require("axios");
require("dotenv").config();

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// Serve static files
app.use("/ui", express.static(path.join(__dirname, "public")));

// Storage for multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const outputDir = "./output";
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }
    cb(null, outputDir);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  },
});

const upload = multer({ storage });

// Global variables to store processing results
let processedData = null;
let errorReport = null;
let processingId = null;

class DataProcessor {
  constructor() {
    this.errors = [];
    this.warnings = [];
    this.successCount = 0;
    this.processedRecords = [];
  }

  // Helper function to convert column index to Excel column name (A, B, C, ..., AA, AB, etc.)
  getExcelColumnName(columnIndex) {
    let columnName = "";
    while (columnIndex >= 0) {
      columnName = String.fromCharCode(65 + (columnIndex % 26)) + columnName;
      columnIndex = Math.floor(columnIndex / 26) - 1;
    }
    return columnName;
  }

  // Main processing function
  async processMapping(mappingData) {
    try {
      console.log("Starting data processing...");
      this.errors = [];
      this.warnings = [];
      this.successCount = 0;
      this.processedRecords = [];

      const { rawSheetData, contract_extradata_mapping, metadata_mapping } =
        mappingData;

      if (!rawSheetData || !Array.isArray(rawSheetData)) {
        throw new Error("Invalid rawSheetData: must be an array");
      }

      console.log(`Processing ${rawSheetData.length} records...`);

      // Process each record
      for (let i = 0; i < rawSheetData.length; i++) {
        const record = rawSheetData[i];
        const processedRecord = await this.processRecord(
          record,
          contract_extradata_mapping,
          metadata_mapping,
          i
        );
        this.processedRecords.push(processedRecord);
      }

      console.log(
        `Processing completed. Success: ${this.successCount}, Errors: ${this.errors.length}, Warnings: ${this.warnings.length}`
      );

      return {
        processedData: this.processedRecords,
        errors: this.errors,
        warnings: this.warnings,
        stats: {
          totalRecords: rawSheetData.length,
          successCount: this.successCount,
          errorCount: this.errors.length,
          warningCount: this.warnings.length,
        },
      };
    } catch (error) {
      console.error("Processing error:", error);
      throw error;
    }
  }

  // Process individual record
  async processRecord(record, extraDataMapping, metadataMapping, index) {
    const processedRecord = {
      originalData: { ...record },
      processedData: { ...record }, // Keep original structure and column names
      cellErrors: {}, // Track errors per column/cell
      cellWarnings: {}, // Track warnings per column/cell
      recordErrors: [],
      recordWarnings: [],
      recordIndex: index,
    };

    try {
      // Process contract_extradata_mapping fields
      if (extraDataMapping) {
        for (const [fieldKey, fieldConfig] of Object.entries(
          extraDataMapping
        )) {
          try {
            const sheetColumn =
              fieldConfig.sheet_column_label || fieldConfig.sheet_column;
            if (!sheetColumn || !record.hasOwnProperty(sheetColumn)) {
              continue; // Skip if column doesn't exist in original data
            }

            const result = await this.processField(
              record,
              fieldKey,
              fieldConfig,
              index
            );

            // Replace value in the SAME column name as original
            processedRecord.processedData[sheetColumn] = result.value;

            if (result.errors.length > 0) {
              processedRecord.cellErrors[sheetColumn] = result.errors;
              processedRecord.recordErrors.push(
                ...result.errors.map((err) => `${sheetColumn}: ${err}`)
              );
            }
            if (result.warnings.length > 0) {
              processedRecord.cellWarnings[sheetColumn] = result.warnings;
              processedRecord.recordWarnings.push(
                ...result.warnings.map((warn) => `${sheetColumn}: ${warn}`)
              );
            }
          } catch (error) {
            const sheetColumn =
              fieldConfig.sheet_column_label || fieldConfig.sheet_column;
            const errorMsg = `Field '${sheetColumn}' processing failed: ${error.message}`;
            processedRecord.recordErrors.push(errorMsg);
            if (sheetColumn) {
              processedRecord.cellErrors[sheetColumn] = [errorMsg];
            }
            this.errors.push({
              recordIndex: index,
              rowNumber: index + 2, // +1 for header, +1 for 0-based to 1-based
              column: sheetColumn,
              field: fieldKey,
              error: errorMsg,
              originalValue: record[sheetColumn] || "N/A",
              location: `Row ${index + 2}, Column "${sheetColumn}"`,
              cellAddress: `${this.getExcelColumnName(
                Object.keys(record).indexOf(sheetColumn)
              )}${index + 2}`,
              severity: "error",
            });
          }
        }
      }

      // Process metadata_mapping fields
      if (metadataMapping) {
        for (const [fieldKey, fieldConfig] of Object.entries(metadataMapping)) {
          try {
            const sheetColumn =
              fieldConfig.sheet_column || fieldConfig.sheet_column_label;
            if (!sheetColumn || !record.hasOwnProperty(sheetColumn)) {
              continue; // Skip if column doesn't exist in original data
            }

            const result = await this.processField(
              record,
              fieldKey,
              fieldConfig,
              index
            );

            // Replace value in the SAME column name as original
            processedRecord.processedData[sheetColumn] = result.value;

            if (result.errors.length > 0) {
              processedRecord.cellErrors[sheetColumn] = result.errors;
              processedRecord.recordErrors.push(
                ...result.errors.map((err) => `${sheetColumn}: ${err}`)
              );
            }
            if (result.warnings.length > 0) {
              processedRecord.cellWarnings[sheetColumn] = result.warnings;
              processedRecord.recordWarnings.push(
                ...result.warnings.map((warn) => `${sheetColumn}: ${warn}`)
              );
            }
          } catch (error) {
            const sheetColumn =
              fieldConfig.sheet_column || fieldConfig.sheet_column_label;
            const errorMsg = `Metadata field '${sheetColumn}' processing failed: ${error.message}`;
            processedRecord.recordErrors.push(errorMsg);
            if (sheetColumn) {
              processedRecord.cellErrors[sheetColumn] = [errorMsg];
            }
            this.errors.push({
              recordIndex: index,
              rowNumber: index + 2, // +1 for header, +1 for 0-based to 1-based
              column: sheetColumn,
              field: fieldKey,
              error: errorMsg,
              originalValue: record[sheetColumn] || "N/A",
              location: `Row ${index + 2}, Column "${sheetColumn}"`,
              cellAddress: `${this.getExcelColumnName(
                Object.keys(record).indexOf(sheetColumn)
              )}${index + 2}`,
              severity: "error",
            });
          }
        }
      }

      // Add all record errors and warnings to global collections
      this.errors.push(
        ...processedRecord.recordErrors.map((error) => ({
          recordIndex: index,
          error: error,
          type: "record_error",
        }))
      );

      this.warnings.push(
        ...processedRecord.recordWarnings.map((warning) => ({
          recordIndex: index,
          warning: warning,
          type: "record_warning",
        }))
      );

      if (processedRecord.recordErrors.length === 0) {
        this.successCount++;
      }
    } catch (error) {
      const errorMsg = `Record processing failed: ${error.message}`;
      processedRecord.recordErrors.push(errorMsg);
      this.errors.push({
        recordIndex: index,
        error: errorMsg,
        type: "record_processing_error",
      });
    }

    return processedRecord;
  }

  // Process individual field
  async processField(
    record,
    fieldKey,
    fieldConfig,
    recordIndex,
    columnName = null
  ) {
    const result = {
      value: null,
      errors: [],
      warnings: [],
    };

    try {
      // Get the sheet column name
      const sheetColumn =
        columnName ||
        fieldConfig.sheet_column ||
        fieldConfig.sheet_column_label;
      if (!sheetColumn) {
        result.errors.push(`No sheet column defined for field '${fieldKey}'`);
        return result;
      }

      // Create location information for detailed error reporting
      const columnIndex = Object.keys(record).indexOf(sheetColumn);
      const rowNumber = recordIndex + 2; // +1 for header, +1 for 0-based to 1-based
      const cellAddress = `${this.getExcelColumnName(columnIndex)}${rowNumber}`;
      const location = `Row ${rowNumber}, Column "${sheetColumn}" (${cellAddress})`;

      // Get raw value from record
      let rawValue = record[sheetColumn];

      // Handle missing values
      if (rawValue === undefined || rawValue === null || rawValue === "") {
        if (fieldConfig.required) {
          result.errors.push(
            `❌ REQUIRED FIELD MISSING at ${location}: Field '${fieldKey}' is required but empty`
          );
          return result;
        }
        result.value = null;
        return result;
      }

      // Add location context to the result for use by field processors
      result.location = location;
      result.cellAddress = cellAddress;
      result.rowNumber = rowNumber;
      result.columnName = sheetColumn;

      // Process based on field type
      switch (fieldConfig.type) {
        case "string":
          result.value = this.processString(rawValue, fieldConfig, result);
          break;

        case "dropdown":
        case "enum":
          result.value = this.processDropdown(rawValue, fieldConfig, result);
          break;

        case "multi-dropdown":
        case "array of options":
          result.value = this.processMultiDropdown(
            rawValue,
            fieldConfig,
            result
          );
          break;

        case "email":
          result.value = this.processEmail(rawValue, fieldConfig, result);
          break;

        case "date":
          result.value = this.processDate(rawValue, fieldConfig, result);
          break;

        case "number":
        case "int":
        case "float":
          result.value = this.processNumber(rawValue, fieldConfig, result);
          break;

        case "currency":
          result.value = this.processCurrency(rawValue, fieldConfig, result);
          break;

        case "duration":
          result.value = this.processDuration(rawValue, fieldConfig, result);
          break;

        case "checkbox":
        case "boolean":
          result.value = this.processBoolean(rawValue, fieldConfig, result);
          break;

        case "paragraph":
          result.value = this.processParagraph(rawValue, fieldConfig, result);
          break;

        case "url":
          result.value = this.processUrl(rawValue, fieldConfig, result);
          break;

        default:
          result.warnings.push(
            `Unknown field type '${fieldConfig.type}' for field '${fieldKey}', treating as string`
          );
          result.value = this.processString(rawValue, fieldConfig, result);
      }
    } catch (error) {
      result.errors.push(`Field processing error: ${error.message}`);
    }

    return result;
  }

  // String processing
  processString(rawValue, fieldConfig, result) {
    try {
      let cleanValue = String(rawValue).trim();

      // Remove special characters if needed
      cleanValue = cleanValue.replace(/[^\w\s\-\.@]/gi, "");

      // Handle JSON-like arrays (remove brackets and quotes)
      if (cleanValue.startsWith("[") && cleanValue.endsWith("]")) {
        cleanValue = cleanValue.slice(1, -1).replace(/"/g, "");
      }

      return cleanValue;
    } catch (error) {
      result.errors.push(`String processing failed: ${error.message}`);
      return rawValue;
    }
  }

  // Dropdown processing
  processDropdown(rawValue, fieldConfig, result) {
    try {
      let cleanValue = String(rawValue).trim();

      // Handle JSON-like arrays - take first value
      if (cleanValue.startsWith("[") && cleanValue.endsWith("]")) {
        cleanValue = cleanValue
          .slice(1, -1)
          .replace(/"/g, "")
          .split(",")[0]
          .trim();
      }

      // First priority: Check option mapping with exact match
      if (
        fieldConfig.option_mapping &&
        fieldConfig.option_mapping[cleanValue] !== undefined
      ) {
        return fieldConfig.option_mapping[cleanValue];
      }

      // Second priority: Check if any option mapping key matches the clean value
      if (fieldConfig.option_mapping) {
        for (const [mappingKey, mappingValue] of Object.entries(
          fieldConfig.option_mapping
        )) {
          // Try exact match after cleaning brackets
          let keyToMatch = mappingKey;
          if (keyToMatch.startsWith("[") && keyToMatch.endsWith("]")) {
            keyToMatch = keyToMatch.slice(1, -1).replace(/"/g, "").trim();
          }

          if (keyToMatch === cleanValue) {
            return mappingValue;
          }

          // Also try the other way - if cleanValue has brackets but key doesn't
          if (cleanValue.startsWith("[") && cleanValue.endsWith("]")) {
            const cleanValueNoBrackets = cleanValue
              .slice(1, -1)
              .replace(/"/g, "")
              .trim();
            if (mappingKey === cleanValueNoBrackets) {
              return mappingValue;
            }
          }
        }
      }

      // Third priority: Check if value exists in options array (with bracket variations)
      if (fieldConfig.options && Array.isArray(fieldConfig.options)) {
        // Check exact match first
        if (fieldConfig.options.includes(cleanValue)) {
          return cleanValue;
        }

        // Check with bracket variations
        for (const option of fieldConfig.options) {
          let optionToMatch = option;
          if (optionToMatch.startsWith("[") && optionToMatch.endsWith("]")) {
            optionToMatch = optionToMatch.slice(1, -1).replace(/"/g, "").trim();
          }

          if (optionToMatch === cleanValue) {
            return cleanValue; // Return the original clean value
          }

          // Also check the reverse
          if (cleanValue.startsWith("[") && cleanValue.endsWith("]")) {
            const cleanValueNoBrackets = cleanValue
              .slice(1, -1)
              .replace(/"/g, "")
              .trim();
            if (option === cleanValueNoBrackets) {
              return cleanValue;
            }
          }
        }

        // If no match found, show error with better formatting
        const formattedOptions = fieldConfig.options.map((opt) => {
          if (opt.startsWith("[") && opt.endsWith("]")) {
            return opt.slice(1, -1).replace(/"/g, "");
          }
          return opt;
        });

        result.errors.push(
          `❌ DROPDOWN ERROR at ${
            result.location || "unknown location"
          }: Invalid value '${cleanValue}'. Valid options: ${formattedOptions.join(
            ", "
          )}`
        );
        return cleanValue; // Return original value for manual review
      }

      return cleanValue;
    } catch (error) {
      result.errors.push(`Dropdown processing failed: ${error.message}`);
      return rawValue;
    }
  }

  // Multi-dropdown processing
  processMultiDropdown(rawValue, fieldConfig, result) {
    try {
      let values = [];

      if (Array.isArray(rawValue)) {
        values = rawValue;
      } else {
        let cleanValue = String(rawValue).trim();

        // Handle JSON-like arrays
        if (cleanValue.startsWith("[") && cleanValue.endsWith("]")) {
          cleanValue = cleanValue.slice(1, -1).replace(/"/g, "");
        }

        // Split by comma
        values = cleanValue
          .split(",")
          .map((v) => v.trim())
          .filter((v) => v !== "");
      }

      const mappedValues = [];
      const invalidValues = [];

      for (const value of values) {
        let matched = false;

        // First priority: Check option mapping with exact match
        if (
          fieldConfig.option_mapping &&
          fieldConfig.option_mapping[value] !== undefined
        ) {
          mappedValues.push(fieldConfig.option_mapping[value]);
          matched = true;
          continue;
        }

        // Second priority: Check option mapping with bracket variations
        if (fieldConfig.option_mapping) {
          for (const [mappingKey, mappingValue] of Object.entries(
            fieldConfig.option_mapping
          )) {
            // Try exact match after cleaning brackets
            let keyToMatch = mappingKey;
            if (keyToMatch.startsWith("[") && keyToMatch.endsWith("]")) {
              keyToMatch = keyToMatch.slice(1, -1).replace(/"/g, "").trim();
            }

            if (keyToMatch === value) {
              mappedValues.push(mappingValue);
              matched = true;
              break;
            }

            // Also try the other way
            if (value.startsWith("[") && value.endsWith("]")) {
              const valueNoBrackets = value
                .slice(1, -1)
                .replace(/"/g, "")
                .trim();
              if (mappingKey === valueNoBrackets) {
                mappedValues.push(mappingValue);
                matched = true;
                break;
              }
            }
          }
        }

        if (matched) continue;

        // Third priority: Check options array with bracket variations
        if (fieldConfig.options && Array.isArray(fieldConfig.options)) {
          if (fieldConfig.options.includes(value)) {
            mappedValues.push(value);
            matched = true;
          } else {
            // Check with bracket variations
            for (const option of fieldConfig.options) {
              let optionToMatch = option;
              if (
                optionToMatch.startsWith("[") &&
                optionToMatch.endsWith("]")
              ) {
                optionToMatch = optionToMatch
                  .slice(1, -1)
                  .replace(/"/g, "")
                  .trim();
              }

              if (optionToMatch === value) {
                mappedValues.push(value);
                matched = true;
                break;
              }

              // Also check the reverse
              if (value.startsWith("[") && value.endsWith("]")) {
                const valueNoBrackets = value
                  .slice(1, -1)
                  .replace(/"/g, "")
                  .trim();
                if (option === valueNoBrackets) {
                  mappedValues.push(value);
                  matched = true;
                  break;
                }
              }
            }
          }
        } else {
          // No options defined, accept any value
          mappedValues.push(value);
          matched = true;
        }

        if (!matched) {
          invalidValues.push(value);
        }
      }

      if (invalidValues.length > 0) {
        const formattedOptions = fieldConfig.options
          ? fieldConfig.options.map((opt) => {
              if (opt.startsWith("[") && opt.endsWith("]")) {
                return opt.slice(1, -1).replace(/"/g, "");
              }
              return opt;
            })
          : [];

        result.errors.push(
          `Invalid multi-dropdown values: ${invalidValues.join(
            ", "
          )}. Valid options: ${formattedOptions.join(", ")}`
        );
      }

      return mappedValues;
    } catch (error) {
      result.errors.push(`Multi-dropdown processing failed: ${error.message}`);
      return [];
    }
  }

  // Email processing
  processEmail(rawValue, fieldConfig, result) {
    try {
      let emailValue = String(rawValue).trim();

      // Handle JSON-like arrays
      if (emailValue.startsWith("[") && emailValue.endsWith("]")) {
        emailValue = emailValue.slice(1, -1).replace(/"/g, "");
      }

      // Handle multiple emails - take first one
      if (emailValue.includes(",")) {
        emailValue = emailValue.split(",")[0].trim();
      }

      // Validate email
      if (!validator.isEmail(emailValue)) {
        result.errors.push(
          `❌ EMAIL ERROR at ${
            result.location || "unknown location"
          }: Invalid email format '${emailValue}'. Expected format: user@domain.com`
        );
        return emailValue; // Return as-is for manual review
      }

      return emailValue.toLowerCase();
    } catch (error) {
      result.errors.push(`Email processing failed: ${error.message}`);
      return rawValue;
    }
  }

  // Date processing
  processDate(rawValue, fieldConfig, result) {
    try {
      if (!rawValue) return null;

      let dateStr = String(rawValue).trim();

      // Handle dates with colons (like "2019-06-27:123")
      if (dateStr.includes(":")) {
        dateStr = dateStr.split(":")[0];
      }

      const parsedDate = moment(
        dateStr,
        ["YYYY-MM-DD", "MM/DD/YYYY", "DD/MM/YYYY", "YYYY/MM/DD"],
        true
      );

      if (!parsedDate.isValid()) {
        result.errors.push(
          `❌ DATE ERROR at ${
            result.location || "unknown location"
          }: Invalid date format '${rawValue}'. Expected format: YYYY-MM-DD (e.g., 2024-12-25)`
        );
        return rawValue;
      }

      return parsedDate.format("YYYY-MM-DD");
    } catch (error) {
      result.errors.push(`Date processing failed: ${error.message}`);
      return rawValue;
    }
  }

  // Number processing
  processNumber(rawValue, fieldConfig, result) {
    try {
      if (!rawValue && rawValue !== 0) return null;

      const numValue = Number(rawValue);

      if (isNaN(numValue)) {
        result.errors.push(`Invalid number format: ${rawValue}`);
        return rawValue;
      }

      if (fieldConfig.type === "int") {
        return Math.round(numValue);
      }

      return numValue;
    } catch (error) {
      result.errors.push(`Number processing failed: ${error.message}`);
      return rawValue;
    }
  }

  // Currency processing
  processCurrency(rawValue, fieldConfig, result) {
    try {
      if (!rawValue) return null;

      // Extract numeric value from currency string
      const numericValue = String(rawValue).replace(/[^\d.-]/g, "");
      const value = parseFloat(numericValue);

      if (isNaN(value)) {
        result.errors.push(`Invalid currency format: ${rawValue}`);
        return null;
      }

      return {
        value: value,
        type: "USD", // Default currency
      };
    } catch (error) {
      result.errors.push(`Currency processing failed: ${error.message}`);
      return null;
    }
  }

  // Duration processing
  processDuration(rawValue, fieldConfig, result) {
    try {
      if (!rawValue) return null;

      // For now, return a default duration structure
      return {
        value: 12,
        type: "MONTHS",
        days: 365,
      };
    } catch (error) {
      result.errors.push(`Duration processing failed: ${error.message}`);
      return null;
    }
  }

  // Boolean processing
  processBoolean(rawValue, fieldConfig, result) {
    try {
      if (!rawValue && rawValue !== false) return null;

      const strValue = String(rawValue).toLowerCase().trim();

      if (["true", "yes", "1", "y"].includes(strValue)) {
        return true;
      } else if (["false", "no", "0", "n"].includes(strValue)) {
        return false;
      }

      // Check option mapping
      if (
        fieldConfig.option_mapping &&
        fieldConfig.option_mapping[rawValue] !== undefined
      ) {
        return fieldConfig.option_mapping[rawValue];
      }

      result.warnings.push(
        `Ambiguous boolean value: ${rawValue}, defaulting to false`
      );
      return false;
    } catch (error) {
      result.errors.push(`Boolean processing failed: ${error.message}`);
      return false;
    }
  }

  // Paragraph processing
  processParagraph(rawValue, fieldConfig, result) {
    try {
      let cleanValue = String(rawValue).trim();

      // Clean up formatting but preserve structure
      cleanValue = cleanValue.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

      return cleanValue;
    } catch (error) {
      result.errors.push(`Paragraph processing failed: ${error.message}`);
      return rawValue;
    }
  }

  // URL processing (for Google Drive URLs)
  processUrl(rawValue, fieldConfig, result) {
    try {
      let cleanValue = String(rawValue).trim();

      if (!cleanValue) {
        return "";
      }

      // Validate URL format
      try {
        new URL(cleanValue);
      } catch (urlError) {
        result.errors.push(
          `❌ URL ERROR at ${
            result.location || "unknown location"
          }: Invalid URL format '${cleanValue}'. Expected format: https://drive.google.com/file/d/ID/view`
        );
        return cleanValue;
      }

      // Check if it's a Google Drive URL
      if (!cleanValue.includes("drive.google.com")) {
        result.warnings.push(
          `⚠️ URL WARNING at ${
            result.location || "unknown location"
          }: URL '${cleanValue}' is not a Google Drive URL. Expected Google Drive format.`
        );
      }

      return cleanValue;
    } catch (error) {
      result.errors.push(`URL processing failed: ${error.message}`);
      return rawValue;
    }
  }
}

// Google Drive Client for file operations
class GoogleDriveClient {
  constructor() {
    this.clientId = process.env.GOOGLE_CLIENT_ID;
    this.clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    this.refreshToken = process.env.GOOGLE_REFRESH_TOKEN;
    this.accessToken = null;
    this.tokenExpiry = null;

    // Check credentials on initialization
    if (!this.clientId || !this.clientSecret || !this.refreshToken) {
      if (!process.env.ACCESS_TOKEN) {
        console.warn(
          "⚠️  Google Drive credentials missing from environment variables"
        );
        console.warn(
          "   Option 1: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN"
        );
        console.warn("   Option 2: ACCESS_TOKEN (direct access token)");
      } else {
        console.log("✅ Using direct ACCESS_TOKEN for Google Drive");
      }
    }
  }

  // Extract file ID from Google Drive URL
  extractFileId(url) {
    const match = url.match(/\/file\/d\/([a-zA-Z0-9-_]+)/);
    return match ? match[1] : null;
  }

  // Refresh access token using refresh token
  async refreshAccessToken() {
    try {
      console.log("Refreshing Google Drive token...");

      if (!this.clientId || !this.clientSecret || !this.refreshToken) {
        throw new Error(
          `Missing Google Drive credentials: clientId=${!!this
            .clientId}, clientSecret=${!!this
            .clientSecret}, refreshToken=${!!this.refreshToken}`
        );
      }

      const response = await axios.post("https://oauth2.googleapis.com/token", {
        client_id: this.clientId,
        client_secret: this.clientSecret,
        refresh_token: this.refreshToken,
        grant_type: "refresh_token",
        "Content-Type": "application/x-www-form-urlencoded",
      });

      console.log("Google Drive token refreshed successfully", response.data);

      this.accessToken = response.data.access_token;
      this.tokenExpiry = Date.now() + response.data.expires_in * 1000;

      console.log("Google Drive access token refreshed successfully");
      return this.accessToken;
    } catch (error) {
      console.error(
        "Google Drive token refresh error:",
        error.response?.data || error.message
      );
      throw new Error(
        `Failed to refresh Google Drive token: ${
          error.response?.data?.error_description || error.message
        }`
      );
    }
  }

  // Get valid access token (refresh if needed)
  async getValidAccessToken() {
    // Use provided ACCESS_TOKEN from environment if available
    if (process.env.ACCESS_TOKEN) {
      console.log("Using provided ACCESS_TOKEN from environment");
      return process.env.ACCESS_TOKEN;
    }

    // Otherwise try to refresh token
    if (!this.accessToken || Date.now() >= this.tokenExpiry) {
      await this.refreshAccessToken();
    }
    return this.accessToken;
  }

  // Download file from Google Drive and convert to base64
  async downloadFileAsBase64(url) {
    try {
      const fileId = this.extractFileId(url);
      if (!fileId) {
        throw new Error(`Invalid Google Drive URL: ${url}`);
      }

      console.log(`📥 Downloading file from Google Drive: ${fileId}`);
      const accessToken = await this.getValidAccessToken();
      console.log(
        `🔑 Using access token: ${accessToken ? "Available" : "Missing"}`
      );

      const response = await axios.get(
        `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          responseType: "arraybuffer",
        }
      );

      // Get file metadata for filename
      const metadataResponse = await axios.get(
        `https://www.googleapis.com/drive/v3/files/${fileId}?fields=name,mimeType`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );

      const base64Content = Buffer.from(response.data).toString("base64");

      return {
        base64Content,
        fileName: metadataResponse.data.name,
        mimeType: metadataResponse.data.mimeType,
      };
    } catch (error) {
      throw new Error(
        `Failed to download file from Google Drive: ${error.message}`
      );
    }
  }
}

// SpotDraft API Client
class SpotDraftClient {
  constructor() {
    this.baseUrl =
      process.env.SPOTDRAFT_BASE_URL ||
      "https://api.in.dev.spotdraft.com/api/v2.1";
    this.clientId =
      process.env.SPOTDRAFT_CLIENT_ID ||
      "Id489d2a49-ef5a-4ee1-9cad-d3add07cce24";
    this.clientSecret =
      process.env.SPOTDRAFT_CLIENT_SECRET ||
      "a0f8b07c-6aed-4f84-a203-9b0d133ad4c3";
    this.userEmail =
      process.env.SPOTDRAFT_USER_EMAIL || "ashwin+himyl@spotdraft.com";
    this.organizationName =
      process.env.SPOTDRAFT_ORG_NAME || "Test Organization";
    this.pocFirstName = process.env.SPOTDRAFT_POC_FIRST_NAME || "Test";
    this.pocEmail = process.env.SPOTDRAFT_POC_EMAIL || "test@example.com";

    console.log(`🔗 SpotDraft Client initialized:`);
    console.log(`   Base URL: ${this.baseUrl}`);
    console.log(`   Client ID: ${this.clientId}`);
    console.log(`   User Email: ${this.userEmail}`);
  }

  // Get standard headers for SpotDraft API calls
  getAuthHeaders() {
    return {
      "Client-Id": this.clientId,
      "Client-Secret": this.clientSecret,
      "User-Email": this.userEmail,
      "Content-Type": "application/json",
    };
  }

  // Upload contract to SpotDraft
  async uploadContract(contractData) {
    try {
      const payload = {
        contract_name: contractData.contract_name,
        file_name: contractData.file_name,
        file_content: contractData.file_content,
        contract_type_id: contractData.contract_type_id,
        organization_entity_id: contractData.organization_entity_id,
        counterparty_details: [
          {
            is_individual: false,
            organization_name: this.organizationName,
            poc_details: {
              first_name: this.pocFirstName,
              email: this.pocEmail,
            },
          },
        ],
      };

      console.log(
        `Uploading contract to SpotDraft: ${this.baseUrl}/public/contracts/executed_contracts/123`,
        "client_id",
        this.clientId,
        "client_secret",
        this.clientSecret
      );
      const response = await axios.post(
        `${this.baseUrl}/public/contracts/executed_contracts/`,
        payload,
        {
          headers: this.getAuthHeaders(),
        }
      );

      console.log(`Contract uploaded successfully, ID: ${response.data.id}`);
      return response.data;
    } catch (error) {
      console.error(
        "SpotDraft upload error:",
        error.response?.data || error.message
      );

      let errorMessage = `Failed to upload contract to SpotDraft: ${
        error.response?.data?.detail || error.message
      }`;

      // Add helpful guidance for common authentication errors
      if (
        error.response?.data?.detail?.includes(
          "Headers are not in expected format"
        )
      ) {
        errorMessage +=
          "\n🔧 Authentication Issue: SpotDraft API expects different header format.";
        errorMessage +=
          "\n💡 Solution: Contact SpotDraft support for correct header format or API documentation.";
      } else if (error.response?.data?.detail?.includes("Missing Headers")) {
        errorMessage +=
          "\n🔧 Authentication Issue: SpotDraft API is missing required headers.";
        errorMessage +=
          "\n💡 Solution: Verify client-id, client-secret, and user-email are correctly formatted.";
      }

      throw new Error(errorMessage);
    }
  }

  // Create key pointers in bulk
  async createKeyPointers(contractId, keyPointers) {
    try {
      const compositeId = `T-${contractId}`;
      const payload = {
        key_pointers: keyPointers,
      };

      console.log(`Creating key pointers for contract: ${compositeId}`);
      const response = await axios.post(
        `${this.baseUrl}/public/contracts/${compositeId}/key_pointers/bulk`,
        payload,
        {
          headers: this.getAuthHeaders(),
        }
      );

      console.log(
        `Key pointers created successfully: ${keyPointers.length} pointers`
      );
      return response.data;
    } catch (error) {
      console.error(
        "SpotDraft key pointers error:",
        error.response?.data || error.message
      );
      throw new Error(
        `Failed to create key pointers: ${
          error.response?.data?.detail || error.message
        }`
      );
    }
  }
}

// Routes

// Health check
app.get("/", (req, res) => {
  res.json({
    status: "Server is running",
    timestamp: new Date().toISOString(),
    endpoints: {
      "/process": "POST - Process mapping data",
      "/status/:id": "GET - Check processing status",
      "/download/:id": "GET - Download processed data",
      "/errors/:id": "GET - Get error report",
    },
  });
});

// Process mapping data
app.post("/process", async (req, res) => {
  try {
    console.log("Received processing request");

    const mappingData = req.body;

    if (!mappingData) {
      return res.status(400).json({ error: "No mapping data provided" });
    }

    // Generate processing ID
    processingId = uuidv4();

    // Create processor instance
    const processor = new DataProcessor();

    // Process data
    const result = await processor.processMapping(mappingData);

    // Store results globally
    processedData = result;
    processedData.originalMapping = mappingData; // Store for SpotDraft upload
    errorReport = {
      id: processingId,
      timestamp: new Date().toISOString(),
      stats: result.stats,
      errors: result.errors,
      warnings: result.warnings,
    };

    // Generate output files
    await generateOutputFiles(result, processingId);

    // Get the absolute paths to generated files
    const outputDir = path.resolve("./output");
    const excelPath = path.join(
      outputDir,
      `processed_data_${processingId}.xlsx`
    );
    const csvPath = path.join(outputDir, `processed_data_${processingId}.csv`);
    const errorReportPath = path.join(
      outputDir,
      `error_report_${processingId}.json`
    );

    res.json({
      processingId: processingId,
      status: "completed",
      stats: result.stats,
      downloadUrl: `/download/${processingId}`,
      errorReportUrl: `/errors/${processingId}`,
      previewUrl: `/preview/${processingId}`,
      // Local file paths for direct access
      localFiles: {
        excel: {
          path: excelPath,
          exists: fs.existsSync(excelPath),
          url: `http://localhost:3000/share/${processingId}/xlsx`,
        },
        csv: {
          path: csvPath,
          exists: fs.existsSync(csvPath),
          url: `http://localhost:3000/share/${processingId}/csv`,
        },
        errorReport: {
          path: errorReportPath,
          exists: fs.existsSync(errorReportPath),
          url: `http://localhost:3000/errors/${processingId}`,
        },
      },
      // Quick access URLs
      fileUrls: {
        excel: `http://localhost:3000/share/${processingId}/xlsx`,
        csv: `http://localhost:3000/share/${processingId}/csv`,
        errorReport: `http://localhost:3000/errors/${processingId}`,
        preview: `http://localhost:3000/preview/${processingId}`,
      },
    });
  } catch (error) {
    console.error("Processing error:", error);
    res.status(500).json({
      error: "Processing failed",
      message: error.message,
      stack: process.env.NODE_ENV === "development" ? error.stack : undefined,
    });
  }
});

// Get processing status
app.get("/status/:id", (req, res) => {
  const { id } = req.params;

  if (id !== processingId) {
    return res.status(404).json({ error: "Processing ID not found" });
  }

  res.json({
    id: processingId,
    status: processedData ? "completed" : "processing",
    timestamp: new Date().toISOString(),
    stats: processedData ? processedData.stats : null,
  });
});

// Download processed data
app.get("/download/:id", async (req, res) => {
  const { id } = req.params;
  const { format = "xlsx" } = req.query;

  if (id !== processingId || !processedData) {
    return res.status(404).json({ error: "Processed data not found" });
  }

  try {
    const filename = `processed_data_${id}.${format}`;
    const filepath = path.join("./output", filename);

    if (fs.existsSync(filepath)) {
      res.download(filepath, filename);
    } else {
      res.status(404).json({ error: "File not found" });
    }
  } catch (error) {
    res.status(500).json({ error: "Download failed", message: error.message });
  }
});

// Get error report
app.get("/errors/:id", (req, res) => {
  const { id } = req.params;

  if (id !== processingId || !errorReport) {
    return res.status(404).json({ error: "Error report not found" });
  }

  res.json(errorReport);
});

// Preview processed data
app.get("/preview/:id", (req, res) => {
  const { id } = req.params;
  const { limit = 10 } = req.query;

  if (id !== processingId || !processedData) {
    return res.status(404).json({ error: "Processed data not found" });
  }

  const preview = {
    stats: processedData.stats,
    sampleRecords: processedData.processedData
      .slice(0, parseInt(limit))
      .map((record) => ({
        recordIndex: record.recordIndex,
        originalData: record.originalData,
        processedData: record.processedData,
        errorCount: record.recordErrors.length,
        warningCount: record.recordWarnings.length,
        cellErrors: record.cellErrors,
        cellWarnings: record.cellWarnings,
        hasErrors: record.recordErrors.length > 0,
        hasWarnings: record.recordWarnings.length > 0,
      })),
    errorSummary: processedData.errors.slice(0, 20),
    warningSummary: processedData.warnings.slice(0, 20),
  };

  res.json(preview);
});

// Upload to SpotDraft (new feature)
app.post("/upload-to-spotdraft/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const driveClient = new GoogleDriveClient();
    const spotdraftClient = new SpotDraftClient();

    // Check if we have mapping data in request body or from previous processing
    let mappingData,
      rawSheetData,
      useDirectData = false;

    if (
      req.body &&
      req.body.rawSheetData &&
      req.body.contract_extradata_mapping
    ) {
      // Direct mapping data provided in request
      mappingData = req.body;
      rawSheetData = req.body.rawSheetData;
      useDirectData = true;
      console.log("Using direct mapping data from request body");
    } else if (id === processingId && processedData) {
      // Use stored processed data
      mappingData = processedData.originalMapping;
      rawSheetData = processedData.processedData;
      useDirectData = false;

      if (processedData.stats.errorCount > 0) {
        return res.status(400).json({
          error: "Cannot upload to SpotDraft: Data contains errors",
          errorCount: processedData.stats.errorCount,
          message: "Please fix all errors before uploading to SpotDraft",
        });
      }
      console.log("Using stored processed data");
    } else {
      return res.status(404).json({
        error:
          "No data found. Either provide mapping data in request body or process data first using /process endpoint",
      });
    }

    if (!mappingData) {
      return res.status(400).json({ error: "Original mapping data not found" });
    }

    const uploadResults = [];
    const failedUploads = [];

    console.log(
      `Starting SpotDraft upload for ${rawSheetData.length} records...`
    );

    // Process each record
    for (let i = 0; i < rawSheetData.length; i++) {
      let record;

      if (useDirectData) {
        // For direct data, create a record structure similar to processed data
        record = {
          originalData: rawSheetData[i],
          processedData: rawSheetData[i],
          recordErrors: [],
          recordWarnings: [],
        };
      } else {
        // For processed data, use existing structure
        record = rawSheetData[i];
        if (record.recordErrors && record.recordErrors.length > 0) {
          continue; // Skip records with errors
        }
      }

      try {
        // Get mapping configurations
        const extraDataMapping = mappingData.contract_extradata_mapping || {};
        const metadataMapping = mappingData.metadata_mapping || {};

        // Extract required fields for SpotDraft contract upload
        const contractTypeField = extraDataMapping.contract_type_field;
        const entityField = extraDataMapping.entity_field;
        const uniqueIdField = extraDataMapping.unique_id_field;

        if (!contractTypeField || !entityField || !uniqueIdField) {
          throw new Error(
            "Missing required mapping fields: contract_type_field, entity_field, or unique_id_field"
          );
        }

        // Get values from the record
        const contractTypeColumnLabel = contractTypeField.sheet_column_label;
        const entityColumnLabel = entityField.sheet_column_label;
        const uniqueIdColumnLabel = uniqueIdField.sheet_column_label;

        const contractTypeValue = record.processedData[contractTypeColumnLabel];
        const entityValue = record.processedData[entityColumnLabel];
        const uniqueIdValue = record.processedData[uniqueIdColumnLabel];

        if (!contractTypeValue || !entityValue || !uniqueIdValue) {
          throw new Error(
            `Missing required values: contract_type=${contractTypeValue}, entity=${entityValue}, unique_id=${uniqueIdValue}`
          );
        }

        // Handle contract type ID - check if it's already an ID or needs mapping
        let contractTypeId;
        if (/^\d+$/.test(contractTypeValue)) {
          // Value is already numeric (SpotDraft ID)
          contractTypeId = parseInt(contractTypeValue);
          console.log(`Using direct contract type ID: ${contractTypeId}`);
        } else {
          // Value needs mapping
          contractTypeId =
            contractTypeField.option_mapping?.[contractTypeValue];
          if (!contractTypeId) {
            throw new Error(
              `Contract type '${contractTypeValue}' not found in mapping`
            );
          }
          console.log(
            `Mapped contract type '${contractTypeValue}' to ID: ${contractTypeId}`
          );
        }

        // Handle entity ID - check if it's already an ID or needs mapping
        let organizationEntityId;
        if (/^\d+$/.test(entityValue)) {
          // Value is already numeric (SpotDraft ID)
          organizationEntityId = parseInt(entityValue);
          console.log(`Using direct entity ID: ${organizationEntityId}`);
        } else {
          // Value needs mapping
          organizationEntityId = entityField.option_mapping?.[entityValue];
          if (!organizationEntityId) {
            throw new Error(`Entity '${entityValue}' not found in mapping`);
          }
          console.log(
            `Mapped entity '${entityValue}' to ID: ${organizationEntityId}`
          );
        }

        let fileContent = null;
        let fileName = `contract_${uniqueIdValue}.pdf`;

        // Handle file download if unique_id_field has type "url"
        if (uniqueIdField.type === "url" && uniqueIdValue) {
          try {
            const fileData = await driveClient.downloadFileAsBase64(
              uniqueIdValue
            );
            fileContent = fileData.base64Content;
            fileName = fileData.fileName;
            console.log(`Downloaded file: ${fileName} for record ${i + 1}`);
          } catch (fileError) {
            console.warn(
              `Failed to download file for record ${i + 1}: ${
                fileError.message
              }`
            );
            // Continue without file if download fails
          }
        }

        // Prepare contract data
        const contractData = {
          contract_name: "", // Empty string as requested
          file_name: fileName,
          file_content: fileContent || "", // Empty if no file
          contract_type_id: contractTypeId,
          organization_entity_id: organizationEntityId,
        };

        // Upload contract to SpotDraft
        console.log(`Uploading contract ${i + 1}/${rawSheetData.length}...`);
        const contractResponse = await spotdraftClient.uploadContract(
          contractData
        );
        const contractId = contractResponse.id;

        console.log(`Contract uploaded successfully: ID ${contractId}`);

        // Prepare key pointers from metadata_mapping
        const keyPointers = [];
        for (const [mappingKey, mappingConfig] of Object.entries(
          metadataMapping
        )) {
          if (mappingConfig.id && mappingConfig.sheet_column) {
            const value = record.processedData[mappingConfig.sheet_column];
            if (value !== undefined && value !== null && value !== "") {
              keyPointers.push({
                key_pointer_id: parseInt(mappingConfig.id) || mappingConfig.id,
                value: String(value),
              });
            }
          }
        }

        // Upload key pointers if any
        let keyPointersResponse = null;
        if (keyPointers.length > 0) {
          console.log(
            `Uploading ${keyPointers.length} key pointers for contract ${contractId}...`
          );
          keyPointersResponse = await spotdraftClient.createKeyPointers(
            contractId,
            keyPointers
          );
          console.log(
            `Key pointers uploaded successfully for contract ${contractId}`
          );
        }

        uploadResults.push({
          recordIndex: i,
          success: true,
          contractId: contractId,
          contractName: contractData.contract_name,
          fileName: fileName,
          keyPointersCount: keyPointers.length,
          contractResponse: contractResponse,
          keyPointersResponse: keyPointersResponse,
        });
      } catch (error) {
        console.error(`Failed to upload record ${i + 1}:`, error.message);
        failedUploads.push({
          recordIndex: i,
          success: false,
          error: error.message,
          recordData: record.processedData,
        });
      }
    }

    // Prepare response
    const totalRecords = useDirectData
      ? rawSheetData.length
      : processedData.stats.successCount;
    const response = {
      processingId: id,
      timestamp: new Date().toISOString(),
      dataSource: useDirectData ? "direct_mapping" : "processed_data",
      summary: {
        totalRecords: totalRecords,
        successfulUploads: uploadResults.length,
        failedUploads: failedUploads.length,
        successRate: `${Math.round(
          (uploadResults.length / totalRecords) * 100
        )}%`,
      },
      uploadResults: uploadResults,
      failedUploads: failedUploads,
      message:
        uploadResults.length > 0
          ? `✅ Successfully uploaded ${uploadResults.length} contracts to SpotDraft!`
          : `❌ No contracts were uploaded successfully.`,
    };

    console.log(
      `SpotDraft upload completed: ${uploadResults.length} successful, ${failedUploads.length} failed`
    );

    res.json(response);
  } catch (error) {
    console.error("SpotDraft upload error:", error);
    res.status(500).json({
      error: "SpotDraft upload failed",
      message: error.message,
      timestamp: new Date().toISOString(),
    });
  }
});

// Share files publicly via URL (for hackathon file sharing)
app.get("/share/:id/:format", async (req, res) => {
  const { id, format } = req.params;

  if (id !== processingId || !processedData) {
    return res.status(404).json({ error: "Processed data not found" });
  }

  try {
    const filename = `processed_data_${id}.${format}`;
    const filepath = path.join("./output", filename);

    if (fs.existsSync(filepath)) {
      const stats = fs.statSync(filepath);
      const fileSize = stats.size;

      // Set appropriate headers for file sharing
      res.setHeader("Content-Type", getContentType(format));
      res.setHeader("Content-Length", fileSize);
      res.setHeader("Content-Disposition", `inline; filename="${filename}"`);
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Cache-Control", "public, max-age=3600"); // Cache for 1 hour

      // Stream the file
      const fileStream = fs.createReadStream(filepath);
      fileStream.pipe(res);
    } else {
      res.status(404).json({ error: "File not found" });
    }
  } catch (error) {
    res
      .status(500)
      .json({ error: "File sharing failed", message: error.message });
  }
});

// Get shareable URLs for all generated files
app.get("/share-links/:id", (req, res) => {
  const { id } = req.params;

  if (id !== processingId || !processedData) {
    return res.status(404).json({ error: "Processed data not found" });
  }

  const baseUrl = `${req.protocol}://${req.get("host")}`;

  const shareLinks = {
    processingId: id,
    timestamp: new Date().toISOString(),
    stats: processedData.stats,
    files: {
      excel: {
        url: `${baseUrl}/share/${id}/xlsx`,
        directDownload: `${baseUrl}/download/${id}?format=xlsx`,
        format: "xlsx",
        description: "Excel file with error highlighting",
      },
      csv: {
        url: `${baseUrl}/share/${id}/csv`,
        directDownload: `${baseUrl}/download/${id}?format=csv`,
        format: "csv",
        description: "CSV file with error annotations",
      },
      errorReport: {
        url: `${baseUrl}/errors/${id}`,
        format: "json",
        description: "Detailed error report",
      },
      preview: {
        url: `${baseUrl}/preview/${id}`,
        format: "json",
        description: "Data preview with errors",
      },
    },
    embedCode: {
      iframe: `<iframe src="${baseUrl}/share/${id}/xlsx" width="100%" height="600px"></iframe>`,
      api: `fetch('${baseUrl}/errors/${id}').then(r => r.json()).then(data => console.log(data))`,
    },
  };

  res.json(shareLinks);
});

// Helper function to get content type based on file format
function getContentType(format) {
  switch (format.toLowerCase()) {
    case "xlsx":
      return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    case "csv":
      return "text/csv";
    case "json":
      return "application/json";
    default:
      return "application/octet-stream";
  }
}

// Helper function to generate output files
async function generateOutputFiles(result, id) {
  try {
    const outputDir = "./output";
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    // Generate Excel file
    const workbook = XLSX.utils.book_new();

    // Processed Data Sheet - Keep original column structure
    const processedDataForSheet = result.processedData.map(
      (record) => record.processedData
    );

    const processedSheet = XLSX.utils.json_to_sheet(processedDataForSheet);

    // Add error highlighting (red background) for cells with errors
    const range = XLSX.utils.decode_range(processedSheet["!ref"] || "A1");

    for (let rowIndex = 0; rowIndex < result.processedData.length; rowIndex++) {
      const record = result.processedData[rowIndex];
      const excelRowIndex = rowIndex + 2; // +1 for header, +1 for 0-based to 1-based

      // Get column names from the first row to find column indices
      const columnNames = Object.keys(processedDataForSheet[0] || {});

      for (const [columnName, errors] of Object.entries(
        record.cellErrors || {}
      )) {
        const columnIndex = columnNames.indexOf(columnName);
        if (columnIndex >= 0) {
          const cellAddress = XLSX.utils.encode_cell({
            r: excelRowIndex - 1,
            c: columnIndex,
          });

          if (!processedSheet[cellAddress]) continue;

          // Add error styling (red background)
          if (!processedSheet[cellAddress].s)
            processedSheet[cellAddress].s = {};
          processedSheet[cellAddress].s.fill = {
            fgColor: { rgb: "FFFF0000" }, // Red background
          };

          // Add error comment/note
          if (!processedSheet[cellAddress].c)
            processedSheet[cellAddress].c = [];
          processedSheet[cellAddress].c.push({
            a: "System",
            t: `ERROR: ${errors.join("; ")}`,
            h: 1,
          });
        }
      }

      // Add warning highlighting (yellow background)
      for (const [columnName, warnings] of Object.entries(
        record.cellWarnings || {}
      )) {
        const columnIndex = columnNames.indexOf(columnName);
        if (columnIndex >= 0) {
          const cellAddress = XLSX.utils.encode_cell({
            r: excelRowIndex - 1,
            c: columnIndex,
          });

          if (!processedSheet[cellAddress]) continue;

          // Add warning styling (yellow background) if no error already
          if (
            !processedSheet[cellAddress].s ||
            !processedSheet[cellAddress].s.fill
          ) {
            if (!processedSheet[cellAddress].s)
              processedSheet[cellAddress].s = {};
            processedSheet[cellAddress].s.fill = {
              fgColor: { rgb: "FFFFFF00" }, // Yellow background
            };
          }

          // Add warning comment/note
          if (!processedSheet[cellAddress].c)
            processedSheet[cellAddress].c = [];
          processedSheet[cellAddress].c.push({
            a: "System",
            t: `WARNING: ${warnings.join("; ")}`,
            h: 1,
          });
        }
      }
    }

    XLSX.utils.book_append_sheet(workbook, processedSheet, "Processed Data");

    // Errors Sheet
    const errorsSheet = XLSX.utils.json_to_sheet(result.errors);
    XLSX.utils.book_append_sheet(workbook, errorsSheet, "Errors");

    // Warnings Sheet
    const warningsSheet = XLSX.utils.json_to_sheet(result.warnings);
    XLSX.utils.book_append_sheet(workbook, warningsSheet, "Warnings");

    // Stats Sheet
    const statsSheet = XLSX.utils.json_to_sheet([result.stats]);
    XLSX.utils.book_append_sheet(workbook, statsSheet, "Statistics");

    // Write Excel file
    const excelFilename = `processed_data_${id}.xlsx`;
    XLSX.writeFile(workbook, path.join(outputDir, excelFilename));

    // Generate CSV file with error annotations
    const csvDataWithErrors = processedDataForSheet.map((record, index) => {
      const originalRecord = result.processedData[index];
      const annotatedRecord = { ...record };

      // Add error indicators to CSV (since CSV can't have colors)
      for (const [columnName, errors] of Object.entries(
        originalRecord.cellErrors || {}
      )) {
        if (annotatedRecord[columnName] !== undefined) {
          annotatedRecord[columnName] = `❌ ${
            annotatedRecord[columnName]
          } (ERROR: ${errors.join("; ")})`;
        }
      }

      // Add warning indicators to CSV
      for (const [columnName, warnings] of Object.entries(
        originalRecord.cellWarnings || {}
      )) {
        if (
          annotatedRecord[columnName] !== undefined &&
          !originalRecord.cellErrors?.[columnName]
        ) {
          annotatedRecord[columnName] = `⚠️ ${
            annotatedRecord[columnName]
          } (WARNING: ${warnings.join("; ")})`;
        }
      }

      return annotatedRecord;
    });

    const csvParser = new Parser();
    const csv = csvParser.parse(csvDataWithErrors);
    fs.writeFileSync(path.join(outputDir, `processed_data_${id}.csv`), csv);

    // Generate error report JSON
    const errorReportData = {
      id: id,
      timestamp: new Date().toISOString(),
      stats: result.stats,
      errors: result.errors,
      warnings: result.warnings,
      summary: {
        topErrors: getTopErrors(result.errors),
        topWarnings: getTopWarnings(result.warnings),
      },
    };

    fs.writeFileSync(
      path.join(outputDir, `error_report_${id}.json`),
      JSON.stringify(errorReportData, null, 2)
    );

    console.log(`Output files generated for processing ID: ${id}`);
  } catch (error) {
    console.error("Error generating output files:", error);
    throw error;
  }
}

// Helper functions
function getTopErrors(errors) {
  const errorCounts = {};
  errors.forEach((error) => {
    const key = error.error || error.message || "Unknown error";
    errorCounts[key] = (errorCounts[key] || 0) + 1;
  });

  return Object.entries(errorCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10)
    .map(([error, count]) => ({ error, count }));
}

function getTopWarnings(warnings) {
  const warningCounts = {};
  warnings.forEach((warning) => {
    const key = warning.warning || warning.message || "Unknown warning";
    warningCounts[key] = (warningCounts[key] || 0) + 1;
  });

  return Object.entries(warningCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10)
    .map(([warning, count]) => ({ warning, count }));
}

// Error handling middleware
app.use((error, req, res, next) => {
  console.error("Server error:", error);
  res.status(500).json({
    error: "Internal server error",
    message: error.message,
    timestamp: new Date().toISOString(),
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`SpotDraft Data Processor Server running on port ${PORT}`);
  console.log(`Available endpoints:`);
  console.log(`  GET  /                    - Health check and API info`);
  console.log(`  POST /process             - Process mapping data`);
  console.log(`  GET  /status/:id          - Check processing status`);
  console.log(`  GET  /download/:id        - Download processed data`);
  console.log(`  GET  /errors/:id          - Get error report`);
  console.log(`  GET  /preview/:id         - Preview processed data`);
  console.log(`\nOutput directory: ./output`);
});

module.exports = app;
