# 🚀 SpotDraft Integration Guide

## Overview

Complete integration with SpotDraft API including Google Drive file downloads and bulk key pointer creation for contract management automation.

---

## 🔧 **Environment Setup**

Create a `.env` file with the following configuration:

```bash
# Google Drive API Configuration
GOOGLE_CLIENT_ID=your_google_client_id_here
GOOGLE_CLIENT_SECRET=your_google_client_secret_here
GOOGLE_REFRESH_TOKEN=your_google_refresh_token_here

# SpotDraft API Configuration
SPOTDRAFT_BASE_URL=https://api.spotdraft.com/api/v2/
SPOTDRAFT_CLIENT_ID=your_spotdraft_client_id_here
SPOTDRAFT_CLIENT_SECRET=your_spotdraft_client_secret_here
SPOTDRAFT_USER_EMAIL=your_spotdraft_user_email_here

# SpotDraft Organization Details
SPOTDRAFT_ORG_NAME=Your Organization Name
SPOTDRAFT_POC_FIRST_NAME=John
SPOTDRAFT_POC_EMAIL=john.doe@yourcompany.com
```

---

## 📊 **New Features**

### ✅ **URL Field Type Support**

- Handles Google Drive URLs in mapping configuration
- Validates URL format and Google Drive domain
- Provides detailed error messages with exact locations

### ✅ **Google Drive Integration**

- Automatic token refresh mechanism
- File download and base64 conversion
- Support for any file type (PDF, DOCX, etc.)
- Robust error handling for access issues

### ✅ **SpotDraft Contract Upload**

- **OAuth 2.0 Client Credentials** authentication flow
- **User email** context for API operations
- Bulk contract creation with file attachments
- Automatic field mapping from spreadsheet data
- Contract type and entity mapping
- Comprehensive error reporting

### ✅ **Key Pointers Bulk Creation**

- Automatic key pointer generation from metadata mapping
- Bulk upload for performance
- Field validation and type conversion

---

## 🔗 **API Workflow**

### **Step 1: Process Data**

```bash
curl -X POST http://localhost:3000/process \
  -H "Content-Type: application/json" \
  -d @mapping.json
```

**Response:**

```json
{
  "processingId": "abc-123-def",
  "status": "completed",
  "stats": {
    "totalRecords": 9,
    "successCount": 8,
    "errorCount": 2
  },
  "localFiles": {
    "excel": {
      "path": "/Users/jasondsouza/Documents/untitled folder 3/output/processed_data_abc-123-def.xlsx",
      "exists": true,
      "url": "http://localhost:3000/share/abc-123-def/xlsx"
    }
  }
}
```

### **Step 2: Upload to SpotDraft** (Only if no errors)

```bash
curl -X POST http://localhost:3000/upload-to-spotdraft/abc-123-def \
  -H "Content-Type: application/json"
```

**Response:**

```json
{
  "processingId": "abc-123-def",
  "timestamp": "2024-01-01T12:00:00.000Z",
  "summary": {
    "totalRecords": 8,
    "successfulUploads": 6,
    "failedUploads": 2,
    "successRate": "75%"
  },
  "uploadResults": [
    {
      "recordIndex": 0,
      "success": true,
      "contractId": 12345,
      "contractName": "Acme Corporation NDA",
      "fileName": "contract_999983.pdf",
      "keyPointersCount": 15
    }
  ],
  "failedUploads": [
    {
      "recordIndex": 1,
      "success": false,
      "error": "Contract type 'Unknown Type' not found in mapping",
      "recordData": { "ID": "999828", "..." }
    }
  ],
  "message": "✅ Successfully uploaded 6 contracts to SpotDraft!"
}
```

---

## 📝 **Mapping Configuration**

### **Required Fields in `contract_extradata_mapping`:**

```json
{
  "contract_extradata_mapping": {
    "contract_type_field": {
      "sheet_column_label": "Contract Type Field",
      "type": "string",
      "option_mapping": {
        "IP NDA": 1001,
        "Supply": 1002,
        "Distribution": 1003
      }
    },
    "entity_field": {
      "sheet_column_label": "entityField",
      "type": "string",
      "option_mapping": {
        "Cabot Corporation": "cabot-corp-001",
        "Cabot Switzerland GmbH": "cabot-swiss-002"
      }
    },
    "unique_id_field": {
      "sheet_column_label": "Unique ID Field",
      "type": "url", // ← New URL type for Google Drive links
      "required": true
    }
  }
}
```

### **Google Drive URL Format:**

```
https://drive.google.com/file/d/1fW2QTEawcZi49Rx4lI-KuyBbvQC7u3NF/edit
```

### **Key Pointers from `metadata_mapping`:**

```json
{
  "metadata_mapping": {
    "effective_date": {
      "sheet_column": "Effective Date",
      "id": "100", // ← Used as key_pointer_id
      "type": "date"
    },
    "contract_value": {
      "sheet_column": "Contract Value Total",
      "id": "101",
      "type": "currency"
    }
  }
}
```

---

## 🎯 **Error Handling**

### **Processing Errors (Step 1):**

```json
{
  "error": "❌ URL ERROR at Row 2, Column \"File URL\" (F2): Invalid URL format 'not-a-url'. Expected format: https://drive.google.com/file/d/ID/view"
}
```

### **SpotDraft Upload Errors (Step 2):**

```json
{
  "error": "Cannot upload to SpotDraft: Data contains errors",
  "errorCount": 2,
  "message": "Please fix all errors before uploading to SpotDraft"
}
```

### **Individual Record Failures:**

```json
{
  "failedUploads": [
    {
      "recordIndex": 1,
      "success": false,
      "error": "Contract type 'Unknown Type' not found in mapping"
    },
    {
      "recordIndex": 3,
      "success": false,
      "error": "Failed to download file from Google Drive: File not accessible"
    }
  ]
}
```

---

## 🧪 **Testing & Demo**

### **Complete Integration Test:**

```bash
#!/bin/bash

echo "🏆 SPOTDRAFT INTEGRATION DEMO"
echo "=============================="

# Step 1: Process data
echo "🚀 Step 1: Processing mapping data..."
RESPONSE=$(curl -s -X POST http://localhost:3000/process \
  -H "Content-Type: application/json" \
  -d @mapping.json)

PROCESSING_ID=$(echo $RESPONSE | jq -r '.processingId')
ERROR_COUNT=$(echo $RESPONSE | jq -r '.stats.errorCount')

echo "📊 Processing ID: $PROCESSING_ID"
echo "❌ Errors found: $ERROR_COUNT"

if [ "$ERROR_COUNT" -eq 0 ]; then
  echo ""
  echo "✅ No errors found! Proceeding to SpotDraft upload..."

  # Step 2: Upload to SpotDraft
  UPLOAD_RESPONSE=$(curl -s -X POST http://localhost:3000/upload-to-spotdraft/$PROCESSING_ID \
    -H "Content-Type: application/json")

  SUCCESSFUL_UPLOADS=$(echo $UPLOAD_RESPONSE | jq -r '.summary.successfulUploads')
  FAILED_UPLOADS=$(echo $UPLOAD_RESPONSE | jq -r '.summary.failedUploads')
  SUCCESS_RATE=$(echo $UPLOAD_RESPONSE | jq -r '.summary.successRate')

  echo ""
  echo "📈 SPOTDRAFT UPLOAD RESULTS:"
  echo "✅ Successful uploads: $SUCCESSFUL_UPLOADS"
  echo "❌ Failed uploads: $FAILED_UPLOADS"
  echo "🎯 Success rate: $SUCCESS_RATE"

  # Show contract IDs
  echo ""
  echo "📋 Contract IDs created:"
  echo $UPLOAD_RESPONSE | jq -r '.uploadResults[] | "Contract ID: \(.contractId) - \(.contractName)"'

  # Show failures if any
  if [ "$FAILED_UPLOADS" -gt 0 ]; then
    echo ""
    echo "❌ Failed uploads:"
    echo $UPLOAD_RESPONSE | jq -r '.failedUploads[] | "Record \(.recordIndex): \(.error)"'
  fi

else
  echo ""
  echo "❌ Cannot upload to SpotDraft: $ERROR_COUNT errors found"
  echo "🔧 Please fix errors first using:"
  echo "curl http://localhost:3000/errors/$PROCESSING_ID"
fi

echo ""
echo "🎉 Demo completed!"
```

---

## 🔐 **Security & Best Practices**

### **Google Drive Setup:**

1. Create Google Cloud Project
2. Enable Google Drive API
3. Create OAuth 2.0 credentials
4. Get refresh token using OAuth flow
5. Store securely in environment variables

### **SpotDraft Setup:**

1. **Create OAuth Application** in SpotDraft dashboard
2. Get **Client ID** and **Client Secret**
3. Configure **user email** for API operations
4. Set up organization details and POC information
5. Configure proper entity and contract type mappings
6. Test with sample data first

### **SpotDraft Authentication Flow:**

1. System automatically requests access token using client credentials
2. Token includes user email context for proper authorization
3. All API calls use `Bearer {token}` + `X-User-Email` header
4. Tokens are cached and auto-refreshed when expired

### **Error Recovery:**

- Failed uploads can be retried individually
- Google Drive token auto-refreshes
- Detailed logging for troubleshooting
- Graceful handling of network issues

---

## 🎉 **Hackathon Demo Points**

1. **🎯 End-to-End Automation**: "From Excel to SpotDraft in 2 API calls"
2. **📁 Google Drive Integration**: "Automatically downloads and attaches contract files"
3. **🔄 Bulk Processing**: "Upload 100+ contracts in minutes"
4. **❌ Smart Error Handling**: "Precise error locations for quick fixes"
5. **🔗 Team Collaboration**: "Shareable URLs for instant review"
6. **📊 Real-time Progress**: "Live upload status and success rates"

**Perfect for enterprise contract management automation demos!** 🏆

---

## 📋 **API Reference Summary**

| Endpoint                   | Method | Purpose                              |
| -------------------------- | ------ | ------------------------------------ |
| `/process`                 | POST   | Process and validate mapping data    |
| `/upload-to-spotdraft/:id` | POST   | Upload to SpotDraft (no errors only) |
| `/errors/:id`              | GET    | Get detailed error report            |
| `/share/:id/xlsx`          | GET    | View Excel with error highlighting   |

**Ready for production-grade contract automation!** 🚀
