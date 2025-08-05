# 🏆 HACKATHON CURL COMMANDS

## 🚀 **STEP 1: Process Your Data**

```bash
curl -X POST http://localhost:3000/process \
  -H "Content-Type: application/json" \
  -d @mapping.json
```

### 📊 **Expected Response:**

```json
{
  "processingId": "abc-123-def-456",
  "status": "completed",
  "stats": {
    "totalRecords": 9,
    "successCount": 7,
    "errorCount": 2,
    "warningCount": 0
  },
  "downloadUrl": "/download/abc-123-def-456",
  "errorReportUrl": "/errors/abc-123-def-456",
  "previewUrl": "/preview/abc-123-def-456",
  "localFiles": {
    "excel": {
      "path": "/Users/jasondsouza/Documents/untitled folder 3/output/processed_data_abc-123-def-456.xlsx",
      "exists": true,
      "url": "http://localhost:3000/share/abc-123-def-456/xlsx"
    },
    "csv": {
      "path": "/Users/jasondsouza/Documents/untitled folder 3/output/processed_data_abc-123-def-456.csv",
      "exists": true,
      "url": "http://localhost:3000/share/abc-123-def-456/csv"
    },
    "errorReport": {
      "path": "/Users/jasondsouza/Documents/untitled folder 3/output/error_report_abc-123-def-456.json",
      "exists": true,
      "url": "http://localhost:3000/errors/abc-123-def-456"
    }
  },
  "fileUrls": {
    "excel": "http://localhost:3000/share/abc-123-def-456/xlsx",
    "csv": "http://localhost:3000/share/abc-123-def-456/csv",
    "errorReport": "http://localhost:3000/errors/abc-123-def-456",
    "preview": "http://localhost:3000/preview/abc-123-def-456"
  }
}
```

---

## 🚀 **STEP 2: Upload to SpotDraft** (New Feature!)

**Only proceed if Step 1 shows 0 errors:**

```bash
curl -X POST http://localhost:3000/upload-to-spotdraft/{processingId} \
  -H "Content-Type: application/json"
```

### 📤 **SpotDraft Upload Response:**

```json
{
  "processingId": "abc-123-def-456",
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
      "contractName": "ConfidentialityNon-Disclosure - DanChem Technologies",
      "fileName": "contract_999983.pdf",
      "keyPointersCount": 15,
      "contractResponse": { "id": 12345, "status": "created" },
      "keyPointersResponse": { "created": 15, "failed": 0 }
    }
  ],
  "failedUploads": [
    {
      "recordIndex": 1,
      "success": false,
      "error": "Contract type 'Unknown Type' not found in mapping",
      "recordData": { "ID": "999828" }
    }
  ],
  "message": "✅ Successfully uploaded 6 contracts to SpotDraft!"
}
```

### 🔧 **Required Environment Variables:**

Create `.env` file with:

```bash
# Google Drive API
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_REFRESH_TOKEN=your_google_refresh_token

# SpotDraft API
SPOTDRAFT_BASE_URL=https://api.spotdraft.com/api/v2/
SPOTDRAFT_CLIENT_ID=your_spotdraft_client_id
SPOTDRAFT_CLIENT_SECRET=your_spotdraft_client_secret
SPOTDRAFT_USER_EMAIL=your_spotdraft_user_email
SPOTDRAFT_ORG_NAME=Your Organization Name
SPOTDRAFT_POC_FIRST_NAME=John
SPOTDRAFT_POC_EMAIL=john.doe@company.com
```

---

## 🎯 **STEP 3: Get Exact Error Locations**

```bash
curl http://localhost:3000/errors/{processingId}
```

### ❌ **Error Response with Exact Locations:**

```json
{
  "id": "abc-123-def-456",
  "timestamp": "2024-01-01T12:00:00.000Z",
  "stats": {
    "totalRecords": 9,
    "successCount": 7,
    "errorCount": 2,
    "warningCount": 0
  },
  "errors": [
    {
      "recordIndex": 0,
      "rowNumber": 2,
      "column": "Effective Date",
      "field": "effective_date",
      "error": "❌ DATE ERROR at Row 2, Column \"Effective Date\" (K2): Invalid date format '12'. Expected format: YYYY-MM-DD (e.g., 2024-12-25)",
      "originalValue": "12",
      "location": "Row 2, Column \"Effective Date\" (K2)",
      "cellAddress": "K2",
      "severity": "error"
    },
    {
      "recordIndex": 0,
      "rowNumber": 2,
      "column": "Contract Owner",
      "field": "contract_owner",
      "error": "❌ EMAIL ERROR at Row 2, Column \"Contract Owner\" (AC2): Invalid email format 'senioruser'. Expected format: user@domain.com",
      "originalValue": "senioruser",
      "location": "Row 2, Column \"Contract Owner\" (AC2)",
      "cellAddress": "AC2",
      "severity": "error"
    }
  ]
}
```

---

## 🔗 **STEP 3: Get Shareable File URLs**

```bash
curl http://localhost:3000/share-links/{processingId}
```

### 📤 **Shareable Links Response:**

```json
{
  "processingId": "abc-123-def-456",
  "timestamp": "2024-01-01T12:00:00.000Z",
  "stats": {
    "totalRecords": 9,
    "successCount": 7,
    "errorCount": 2,
    "warningCount": 0
  },
  "files": {
    "excel": {
      "url": "http://localhost:3000/share/abc-123-def-456/xlsx",
      "directDownload": "http://localhost:3000/download/abc-123-def-456?format=xlsx",
      "format": "xlsx",
      "description": "Excel file with error highlighting"
    },
    "csv": {
      "url": "http://localhost:3000/share/abc-123-def-456/csv",
      "directDownload": "http://localhost:3000/download/abc-123-def-456?format=csv",
      "format": "csv",
      "description": "CSV file with error annotations"
    },
    "errorReport": {
      "url": "http://localhost:3000/errors/abc-123-def-456",
      "format": "json",
      "description": "Detailed error report"
    },
    "preview": {
      "url": "http://localhost:3000/preview/abc-123-def-456",
      "format": "json",
      "description": "Data preview with errors"
    }
  },
  "embedCode": {
    "iframe": "<iframe src=\"http://localhost:3000/share/abc-123-def-456/xlsx\" width=\"100%\" height=\"600px\"></iframe>",
    "api": "fetch('http://localhost:3000/errors/abc-123-def-456').then(r => r.json()).then(data => console.log(data))"
  }
}
```

---

## 📥 **STEP 4: Download Files Directly**

### **Excel File (with red error highlighting):**

```bash
curl http://localhost:3000/download/{processingId}?format=xlsx \
  -o processed_data.xlsx
```

### **CSV File (with error annotations):**

```bash
curl http://localhost:3000/download/{processingId}?format=csv \
  -o processed_data.csv
```

---

## 🎨 **HACKATHON DEMO SCRIPT**

### **Complete One-Liner Demo:**

```bash
#!/bin/bash

echo "🏆 HACKATHON DEMO - Processing SpotDraft Data"
echo "============================================"

# Step 1: Process data
echo "🚀 Processing data..."
RESPONSE=$(curl -s -X POST http://localhost:3000/process \
  -H "Content-Type: application/json" \
  -d @mapping.json)

echo "📊 Response: $RESPONSE"

# Extract processing ID
PROCESSING_ID=$(echo $RESPONSE | jq -r '.processingId')
echo "🆔 Processing ID: $PROCESSING_ID"

# Extract stats
TOTAL=$(echo $RESPONSE | jq -r '.stats.totalRecords')
SUCCESS=$(echo $RESPONSE | jq -r '.stats.successCount')
ERRORS=$(echo $RESPONSE | jq -r '.stats.errorCount')

echo "📈 Results: $SUCCESS/$TOTAL successful ($ERRORS errors)"

# Step 2: Get exact error locations
echo ""
echo "🎯 Getting exact error locations..."
curl -s http://localhost:3000/errors/$PROCESSING_ID | jq '.errors[] | {
  location: .location,
  cellAddress: .cellAddress,
  column: .column,
  error: .error,
  originalValue: .originalValue
}'

# Step 3: Get shareable URLs
echo ""
echo "🔗 Getting shareable file URLs..."
SHARE_RESPONSE=$(curl -s http://localhost:3000/share-links/$PROCESSING_ID)
EXCEL_URL=$(echo $SHARE_RESPONSE | jq -r '.files.excel.url')
CSV_URL=$(echo $SHARE_RESPONSE | jq -r '.files.csv.url')

echo "📗 Excel File: $EXCEL_URL"
echo "📄 CSV File: $CSV_URL"

# Step 4: Download files
echo ""
echo "📥 Downloading files..."
curl -s $EXCEL_URL -o "hackathon_demo_$PROCESSING_ID.xlsx"
curl -s $CSV_URL -o "hackathon_demo_$PROCESSING_ID.csv"

echo "✅ Files downloaded:"
echo "   📗 hackathon_demo_$PROCESSING_ID.xlsx"
echo "   📄 hackathon_demo_$PROCESSING_ID.csv"

echo ""
echo "🎉 Hackathon demo complete!"
echo "🌐 Share these URLs with your team:"
echo "   Excel: $EXCEL_URL"
echo "   CSV: $CSV_URL"
```

---

## 🏆 **HACKATHON PRESENTATION FORMAT**

### **Success/Failure Display:**

```json
{
  "📊 PROCESSING RESULTS": {
    "Total Records": 9,
    "✅ Successful": 7,
    "❌ Errors": 2,
    "⚠️ Warnings": 0,
    "📈 Success Rate": "78%"
  },
  "🎯 ERROR DETAILS": [
    "❌ Row 2, Cell K2: Invalid date '12'",
    "❌ Row 2, Cell AC2: Invalid email 'senioruser'"
  ],
  "📁 FILE LOCATIONS": {
    "🔗 Excel (Visual Errors)": "http://localhost:3000/share/{id}/xlsx",
    "🔗 CSV (Annotated)": "http://localhost:3000/share/{id}/csv",
    "🔗 Error Report": "http://localhost:3000/errors/{id}"
  }
}
```

---

## 📱 **HACKATHON INTEGRATION CODE**

### **JavaScript Display:**

```javascript
async function processHackathonData() {
  // Process data
  const response = await fetch("http://localhost:3000/process", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(mappingData),
  });

  const result = await response.json();

  // Display results
  console.log(`🎯 HACKATHON RESULTS:`);
  console.log(
    `📊 Success Rate: ${Math.round(
      (result.stats.successCount / result.stats.totalRecords) * 100
    )}%`
  );
  console.log(
    `✅ ${result.stats.successCount}/${result.stats.totalRecords} records processed successfully`
  );
  console.log(`❌ ${result.stats.errorCount} errors found`);

  // Get shareable links
  const linksResponse = await fetch(`/share-links/${result.processingId}`);
  const shareLinks = await linksResponse.json();

  // Display file locations
  console.log(`📁 FILES READY:`);
  console.log(`🔗 Excel: ${shareLinks.files.excel.url}`);
  console.log(`🔗 CSV: ${shareLinks.files.csv.url}`);

  return {
    processingId: result.processingId,
    stats: result.stats,
    fileUrls: shareLinks.files,
  };
}
```

### **React Component:**

```jsx
function HackathonDemo() {
  const [results, setResults] = useState(null);

  const processData = async () => {
    const data = await processHackathonData();
    setResults(data);
  };

  return (
    <div className="hackathon-demo">
      <h2>🏆 SpotDraft Data Processor</h2>
      <button onClick={processData}>🚀 Process Data</button>

      {results && (
        <div className="results">
          <div className="stats">
            <h3>📊 Results</h3>
            <p>
              ✅ {results.stats.successCount}/{results.stats.totalRecords}{" "}
              successful
            </p>
            <p>❌ {results.stats.errorCount} errors</p>
            <p>
              📈{" "}
              {Math.round(
                (results.stats.successCount / results.stats.totalRecords) * 100
              )}
              % success rate
            </p>
          </div>

          <div className="files">
            <h3>📁 Generated Files</h3>
            <a href={results.fileUrls.excel.url} target="_blank">
              📗 View Excel
            </a>
            <a href={results.fileUrls.csv.url} target="_blank">
              📄 View CSV
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
```

---

## 🎯 **QUICK HACKATHON TEST**

### **One-Command Test:**

```bash
curl -X POST http://localhost:3000/process \
  -H "Content-Type: application/json" \
  -d @mapping.json \
  | jq '{
    processingId: .processingId,
    totalRecords: .stats.totalRecords,
    successCount: .stats.successCount,
    errorCount: .stats.errorCount,
    successRate: "\(.stats.successCount)/\(.stats.totalRecords) (\((.stats.successCount / .stats.totalRecords * 100) | round)%)",
    excelUrl: "http://localhost:3000/share/\(.processingId)/xlsx",
    csvUrl: "http://localhost:3000/share/\(.processingId)/csv",
    errorReport: "http://localhost:3000/errors/\(.processingId)"
  }'
```

### **Expected Output:**

```json
{
  "processingId": "abc-123-def-456",
  "totalRecords": 9,
  "successCount": 7,
  "errorCount": 2,
  "successRate": "7/9 (78%)",
  "excelUrl": "http://localhost:3000/share/abc-123-def-456/xlsx",
  "csvUrl": "http://localhost:3000/share/abc-123-def-456/csv",
  "errorReport": "http://localhost:3000/errors/abc-123-def-456"
}
```

---

## 🚀 **READY FOR HACKATHON!**

1. **Copy-paste the curl command** ✅
2. **Get instant results** with exact error locations ✅
3. **Share file URLs** with your team immediately ✅
4. **Professional visual output** with red error highlighting ✅
5. **Complete API** for integration ✅

**Perfect for hackathon demos! 🏆**
