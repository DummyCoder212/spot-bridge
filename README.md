# SpotDraft Data Processor

A powerful Node.js server that processes and cleans contract mapping data for SpotDraft integration. This system intelligently transforms raw sheet data according to field mappings, handles various data types, and provides comprehensive error reporting.

## Features

- 🔄 **Intelligent Data Transformation**: Automatically converts and cleans data based on field types
- 📊 **Multiple Field Type Support**: Handles strings, dropdowns, multi-dropdowns, emails, dates, numbers, currency, etc.
- 🧹 **Data Cleaning**: Removes special characters, formats emails, validates dates
- ⚠️ **Error Handling**: Comprehensive error reporting with detailed field-level validation
- 📱 **Web UI**: Beautiful web interface for easy data processing and review
- 📥 **Export Options**: Generate Excel, CSV, and JSON reports
- 🎯 **Option Mapping**: Automatically maps dropdown values using configuration

## Installation

1. **Clone or download the project files**

2. **Install dependencies:**

   ```bash
   npm install
   ```

3. **Start the server:**

   ```bash
   npm start
   ```

   Or for development with auto-reload:

   ```bash
   npm run dev
   ```

4. **Access the web interface:**
   Open your browser and go to: `http://localhost:3000/ui`

## Usage

### Web Interface (Recommended)

1. Navigate to `http://localhost:3000/ui`
2. Upload your `mapping.json` file or paste JSON data
3. Click "Process Data"
4. Review the processing statistics and error reports
5. Download the processed data in Excel/CSV format

### API Endpoints

The server provides RESTful API endpoints for programmatic access:

#### Process Data

```http
POST /process
Content-Type: application/json

{
  "rawSheetData": [...],
  "contract_extradata_mapping": {...},
  "metadata_mapping": {...}
}
```

#### Check Status

```http
GET /status/{processingId}
```

#### Download Processed Data

```http
GET /download/{processingId}?format=xlsx
```

#### Get Error Report

```http
GET /errors/{processingId}
```

#### Preview Data

```http
GET /preview/{processingId}?limit=10
```

### Command Line Testing

Use the included test client to test the server:

```bash
node test-client.js
```

This will run a complete test using your `mapping.json` file.

## Field Type Processing

The system handles various field types with intelligent processing:

### String Fields

- Removes special characters
- Trims whitespace
- Handles JSON-like array strings

### Dropdown Fields

- Maps values using `option_mapping`
- Validates against allowed options
- Handles JSON array formats

### Multi-Dropdown Fields

- Splits comma-separated values
- Maps each value individually
- Returns array of processed values

### Email Fields

- Validates email format
- Extracts from JSON arrays
- Converts to lowercase
- Handles multiple emails (takes first)

### Date Fields

- Supports multiple date formats
- Handles dates with extra characters
- Converts to ISO format (YYYY-MM-DD)

### Number Fields

- Validates numeric values
- Handles integer/float distinction
- Processes currency strings

### Boolean Fields

- Converts various formats (yes/no, true/false, 1/0)
- Uses option mapping when available

## Configuration Structure

Your `mapping.json` should contain:

```json
{
  "rawSheetData": [
    {
      "ID": "999983",
      "Attorney Name": "John Doe",
      "Status": "Active"
      // ... other fields
    }
  ],
  "contract_extradata_mapping": {
    "field_name": {
      "sheet_column_label": "Column Name",
      "type": "dropdown",
      "required": true,
      "option_mapping": {
        "Active": "active",
        "Inactive": "inactive"
      }
    }
  },
  "metadata_mapping": {
    // Similar structure for metadata fields
  }
}
```

## Output Files

The system generates several output files:

1. **Processed Data (Excel/CSV)**: Clean, transformed data ready for SpotDraft
2. **Error Report (JSON)**: Detailed error analysis with statistics
3. **Processing Log**: Complete processing history

## Error Handling

The system provides comprehensive error handling:

- **Field-level errors**: Invalid data formats, missing required fields
- **Record-level errors**: Issues with entire records
- **Validation errors**: Option mapping failures, type mismatches
- **Warnings**: Non-critical issues that don't prevent processing

## File Structure

```
spotdraft-data-processor/
├── server.js              # Main server application
├── test-client.js          # Test client for API testing
├── package.json           # Dependencies and scripts
├── mapping.json           # Your input data file
├── sd:types.json          # SpotDraft type reference
├── public/
│   └── index.html         # Web interface
├── output/                # Generated output files
│   ├── processed_data_*.xlsx
│   ├── processed_data_*.csv
│   └── error_report_*.json
└── README.md              # This file
```

## API Response Format

### Processing Response

```json
{
  "processingId": "uuid",
  "status": "completed",
  "stats": {
    "totalRecords": 100,
    "successCount": 95,
    "errorCount": 5,
    "warningCount": 10
  },
  "downloadUrl": "/download/uuid",
  "errorReportUrl": "/errors/uuid"
}
```

### Error Report Format

```json
{
  "id": "uuid",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "stats": {...},
  "errors": [
    {
      "recordIndex": 0,
      "field": "email",
      "error": "Invalid email format",
      "originalValue": "invalid-email"
    }
  ],
  "warnings": [...]
}
```

## Troubleshooting

### Common Issues

1. **Server won't start**: Check if port 3000 is available
2. **File upload fails**: Ensure JSON is valid format
3. **Processing errors**: Check field mappings and data types
4. **Download fails**: Verify processing completed successfully

### Debug Mode

Set environment variable for detailed logging:

```bash
NODE_ENV=development npm start
```

### Check Server Health

Visit `http://localhost:3000/` to check server status and available endpoints.

## Examples

### Sample Field Configurations

```json
{
  "email_field": {
    "sheet_column_label": "Business Owner Email",
    "type": "email",
    "required": true
  },
  "status_field": {
    "sheet_column_label": "Contract Status",
    "type": "dropdown",
    "required": true,
    "option_mapping": {
      "Active": "active",
      "Expired": "expired"
    }
  },
  "region_field": {
    "sheet_column_label": "Regions",
    "type": "multi-dropdown",
    "required": false,
    "option_mapping": {
      "North America": "north_america",
      "EMEA": "emea"
    }
  }
}
```

### Sample Processing Result

```json
{
  "originalData": {
    "Business Owner Email": "[\"john.doe@company.com\"]",
    "Contract Status": "Active",
    "Regions": "North America,EMEA"
  },
  "transformedData": {
    "email_field": "john.doe@company.com",
    "status_field": "active",
    "region_field": ["north_america", "emea"]
  },
  "recordErrors": [],
  "recordWarnings": []
}
```

## Support

For issues or questions:

1. Check the error report for specific field issues
2. Review the processing statistics
3. Use the web interface for easier debugging
4. Check server logs for detailed error information

## License

MIT License - Feel free to modify and use as needed.
