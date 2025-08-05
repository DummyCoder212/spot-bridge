# 🚀 SpotDraft Data Processor API Documentation

## Overview

Complete API documentation for hackathon integration with **precise error locations**, **file sharing**, and **visual error highlighting**.

---

## 🎯 **NEW FEATURES for Hackathon**

### ✅ **Exact Error Location Pinpointing**

- **Row numbers** (e.g., Row 3)
- **Column names** (e.g., "Business Owner Email")
- **Excel cell addresses** (e.g., D3)
- **Visual coordinates** for easy debugging

### ✅ **Public File Sharing URLs**

- **Direct browser viewing** of processed files
- **Shareable links** for team collaboration
- **Embed codes** for integration
- **Cross-origin support** for web apps

---

## 📡 **API Endpoints**

### **1. Process Data**

```http
POST /process
Content-Type: application/json
```

**Request Payload:**

```json
{
  "rawSheetData": [
    {
      "ID": "999983",
      "Attorney Name": "John Doe",
      "Business Owner Email": "invalid-email",
      "Our Name": "Cabot Corporation",
      "Effective Date": "12"
    }
  ],
  "contract_extradata_mapping": {
    "our_name_field": {
      "sheet_column_label": "Our Name",
      "type": "dropdown",
      "required": true,
      "options": ["Cabot Corporation"],
      "option_mapping": {
        "Cabot Corporation": "cabot_corp"
      }
    }
  },
  "metadata_mapping": {
    "business_owner_email": {
      "sheet_column": "Business Owner Email",
      "type": "email",
      "required": true
    },
    "effective_date": {
      "sheet_column": "Effective Date",
      "type": "date",
      "required": true
    }
  }
}
```

**Response:**

```json
{
  "processingId": "abc-123-def",
  "status": "completed",
  "stats": {
    "totalRecords": 1,
    "successCount": 0,
    "errorCount": 2,
    "warningCount": 0
  },
  "downloadUrl": "/download/abc-123-def",
  "errorReportUrl": "/errors/abc-123-def",
  "previewUrl": "/preview/abc-123-def",
  "shareLinksUrl": "/share-links/abc-123-def"
}
```

### **2. Get Detailed Error Report (with locations)**

```http
GET /errors/{processingId}
```

**Response:**

```json
{
  "id": "abc-123-def",
  "timestamp": "2024-01-01T12:00:00.000Z",
  "stats": {
    "totalRecords": 1,
    "successCount": 0,
    "errorCount": 2,
    "warningCount": 0
  },
  "errors": [
    {
      "recordIndex": 0,
      "rowNumber": 2,
      "column": "Business Owner Email",
      "field": "business_owner_email",
      "error": "❌ EMAIL ERROR at Row 2, Column \"Business Owner Email\" (D2): Invalid email format 'invalid-email'. Expected format: user@domain.com",
      "originalValue": "invalid-email",
      "location": "Row 2, Column \"Business Owner Email\" (D2)",
      "cellAddress": "D2",
      "severity": "error"
    },
    {
      "recordIndex": 0,
      "rowNumber": 2,
      "column": "Effective Date",
      "field": "effective_date",
      "error": "❌ DATE ERROR at Row 2, Column \"Effective Date\" (E2): Invalid date format '12'. Expected format: YYYY-MM-DD (e.g., 2024-12-25)",
      "originalValue": "12",
      "location": "Row 2, Column \"Effective Date\" (E2)",
      "cellAddress": "E2",
      "severity": "error"
    }
  ]
}
```

### **3. Get Shareable File Links**

```http
GET /share-links/{processingId}
```

**Response:**

```json
{
  "processingId": "abc-123-def",
  "timestamp": "2024-01-01T12:00:00.000Z",
  "stats": {
    "totalRecords": 1,
    "successCount": 0,
    "errorCount": 2,
    "warningCount": 0
  },
  "files": {
    "excel": {
      "url": "http://localhost:3000/share/abc-123-def/xlsx",
      "directDownload": "http://localhost:3000/download/abc-123-def?format=xlsx",
      "format": "xlsx",
      "description": "Excel file with error highlighting"
    },
    "csv": {
      "url": "http://localhost:3000/share/abc-123-def/csv",
      "directDownload": "http://localhost:3000/download/abc-123-def?format=csv",
      "format": "csv",
      "description": "CSV file with error annotations"
    },
    "errorReport": {
      "url": "http://localhost:3000/errors/abc-123-def",
      "format": "json",
      "description": "Detailed error report"
    },
    "preview": {
      "url": "http://localhost:3000/preview/abc-123-def",
      "format": "json",
      "description": "Data preview with errors"
    }
  },
  "embedCode": {
    "iframe": "<iframe src=\"http://localhost:3000/share/abc-123-def/xlsx\" width=\"100%\" height=\"600px\"></iframe>",
    "api": "fetch('http://localhost:3000/errors/abc-123-def').then(r => r.json()).then(data => console.log(data))"
  }
}
```

### **4. Share File Publicly**

```http
GET /share/{processingId}/{format}
```

**Parameters:**

- `format`: `xlsx` | `csv`

**Response:** Direct file stream (viewable in browser)

### **5. Preview Processed Data**

```http
GET /preview/{processingId}?limit=5
```

**Response:**

```json
{
  "stats": {
    "totalRecords": 1,
    "successCount": 0,
    "errorCount": 2,
    "warningCount": 0
  },
  "sampleRecords": [
    {
      "recordIndex": 0,
      "originalData": {
        "ID": "999983",
        "Business Owner Email": "invalid-email",
        "Effective Date": "12"
      },
      "processedData": {
        "ID": "999983",
        "Business Owner Email": "invalid-email",
        "Effective Date": "12"
      },
      "errorCount": 2,
      "warningCount": 0,
      "cellErrors": {
        "Business Owner Email": [
          "❌ EMAIL ERROR at Row 2, Column \"Business Owner Email\" (D2): Invalid email format 'invalid-email'. Expected format: user@domain.com"
        ],
        "Effective Date": [
          "❌ DATE ERROR at Row 2, Column \"Effective Date\" (E2): Invalid date format '12'. Expected format: YYYY-MM-DD (e.g., 2024-12-25)"
        ]
      },
      "cellWarnings": {},
      "hasErrors": true,
      "hasWarnings": false
    }
  ]
}
```

---

## 🧪 **Curl Examples for Testing**

### **1. Process Sample Data**

```bash
curl -X POST http://localhost:3000/process \
  -H "Content-Type: application/json" \
  -d '{
    "rawSheetData": [
      {
        "ID": "999983",
        "Business Owner Email": "invalid-email",
        "Our Name": "Cabot Corporation",
        "Effective Date": "12"
      }
    ],
    "metadata_mapping": {
      "business_owner_email": {
        "sheet_column": "Business Owner Email",
        "type": "email",
        "required": true
      },
      "effective_date": {
        "sheet_column": "Effective Date",
        "type": "date",
        "required": true
      }
    }
  }'
```

### **2. Get Error Report with Locations**

```bash
curl http://localhost:3000/errors/abc-123-def
```

### **3. Get Shareable Links**

```bash
curl http://localhost:3000/share-links/abc-123-def
```

### **4. View Excel File in Browser**

```bash
# Open this URL in browser:
http://localhost:3000/share/abc-123-def/xlsx
```

### **5. Download for Integration**

```bash
curl http://localhost:3000/download/abc-123-def?format=xlsx \
  -o processed_data.xlsx
```

---

## 🎨 **Visual Error Highlighting**

### **Excel File Features:**

- 🔴 **Red cells** for errors with hover comments
- 🟡 **Yellow cells** for warnings
- **Cell comments** with detailed error messages
- **Original column names** preserved

### **CSV File Features:**

- ❌ **Error prefixes** on problematic values
- ⚠️ **Warning prefixes** for cautionary data
- **Inline error messages** in parentheses

### **Example Excel Output:**

```
| Row | ID     | Business Owner Email    | Effective Date |
|-----|--------|-------------------------|----------------|
| 1   | ID     | Business Owner Email    | Effective Date |
| 2   | 999983 | 🔴 invalid-email       | 🔴 12          |
```

### **Example CSV Output:**

```csv
ID,Business Owner Email,Effective Date
999983,❌ invalid-email (ERROR: Invalid email format),❌ 12 (ERROR: Invalid date format)
```

---

## 🔗 **Hackathon Integration Examples**

### **JavaScript Web App Integration**

```javascript
// Process data and get shareable links
const response = await fetch("http://localhost:3000/process", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(mappingData),
});

const result = await response.json();
const processingId = result.processingId;

// Get shareable links for team collaboration
const linksResponse = await fetch(
  `http://localhost:3000/share-links/${processingId}`
);
const shareLinks = await linksResponse.json();

// Display Excel file in iframe
document.getElementById("preview").innerHTML = shareLinks.embedCode.iframe;

// Get detailed errors for UI display
const errorsResponse = await fetch(shareLinks.files.errorReport.url);
const errors = await errorsResponse.json();

// Show errors with exact locations
errors.errors.forEach((error) => {
  console.log(`Error at ${error.cellAddress}: ${error.error}`);
});
```

### **React Component Example**

```jsx
function DataProcessor({ mappingData }) {
  const [result, setResult] = useState(null);
  const [shareLinks, setShareLinks] = useState(null);

  const processData = async () => {
    const response = await fetch("/process", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(mappingData),
    });

    const data = await response.json();
    setResult(data);

    // Get shareable links
    const linksResponse = await fetch(`/share-links/${data.processingId}`);
    const links = await linksResponse.json();
    setShareLinks(links);
  };

  return (
    <div>
      <button onClick={processData}>Process Data</button>

      {shareLinks && (
        <div>
          <h3>
            📊 Results ({result.stats.successCount}/{result.stats.totalRecords}{" "}
            successful)
          </h3>

          <div>
            <a href={shareLinks.files.excel.url} target="_blank">
              📗 View Excel File
            </a>
            <a href={shareLinks.files.csv.url} target="_blank">
              📄 View CSV File
            </a>
            <a href={shareLinks.files.errorReport.url} target="_blank">
              ❌ View Error Report
            </a>
          </div>

          {/* Embed Excel file directly */}
          <iframe
            src={shareLinks.files.excel.url}
            width="100%"
            height="600px"
          />
        </div>
      )}
    </div>
  );
}
```

### **Python Integration Example**

```python
import requests
import json

# Process data
response = requests.post('http://localhost:3000/process',
                        json=mapping_data,
                        headers={'Content-Type': 'application/json'})

result = response.json()
processing_id = result['processingId']

# Get shareable links
links_response = requests.get(f'http://localhost:3000/share-links/{processing_id}')
share_links = links_response.json()

# Download files for further processing
excel_url = share_links['files']['excel']['directDownload']
excel_response = requests.get(excel_url)

with open('processed_data.xlsx', 'wb') as f:
    f.write(excel_response.content)

# Get error details
errors_response = requests.get(share_links['files']['errorReport']['url'])
errors = errors_response.json()

for error in errors['errors']:
    print(f"❌ {error['cellAddress']}: {error['error']}")
```

---

## 🚀 **Hackathon Deployment**

### **Local Development**

```bash
npm start
# Server runs on http://localhost:3000
```

### **Production Deployment**

```bash
# Environment variables
export PORT=3000
export NODE_ENV=production

# Start server
npm start
```

### **Docker Deployment**

```dockerfile
FROM node:18
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

---

## 🎯 **Key Benefits for Hackathon**

1. **🎯 Precise Error Locations**: "Row 2, Column D (D2)" - know exactly where to fix
2. **🔗 Instant File Sharing**: Share URLs with team immediately
3. **📱 Cross-Platform**: Works in any browser, any programming language
4. **🎨 Visual Debugging**: Red/yellow highlighting makes errors obvious
5. **⚡ Fast Integration**: RESTful API, JSON responses, embed codes provided
6. **📊 Rich Metadata**: Statistics, locations, original vs processed values

Perfect for **hackathon demos** where you need to **quickly show data processing results** and **collaborate with team members**! 🏆
