#!/bin/bash

echo "🏆 HACKATHON DEMO - SpotDraft Data Processor"
echo "============================================"
echo ""

# Step 1: Process data
echo "🚀 Step 1: Processing your mapping.json data..."
RESPONSE=$(curl -s -X POST http://localhost:3000/process \
  -H "Content-Type: application/json" \
  -d @mapping.json)

echo "✅ Processing complete!"
echo ""

# Extract key information
PROCESSING_ID=$(echo $RESPONSE | jq -r '.processingId')
TOTAL=$(echo $RESPONSE | jq -r '.stats.totalRecords')
SUCCESS=$(echo $RESPONSE | jq -r '.stats.successCount')
ERRORS=$(echo $RESPONSE | jq -r '.stats.errorCount')
SUCCESS_RATE=$(echo "scale=1; $SUCCESS * 100 / $TOTAL" | bc)

# Extract local file paths
EXCEL_LOCAL_PATH=$(echo $RESPONSE | jq -r '.localFiles.excel.path')
CSV_LOCAL_PATH=$(echo $RESPONSE | jq -r '.localFiles.csv.path')
ERROR_LOCAL_PATH=$(echo $RESPONSE | jq -r '.localFiles.errorReport.path')

echo "📊 PROCESSING RESULTS:"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📈 Processing ID: $PROCESSING_ID"
echo "📋 Total Records: $TOTAL"
echo "✅ Successful: $SUCCESS"
echo "❌ Errors: $ERRORS"
echo "🎯 Success Rate: $SUCCESS_RATE%"
echo ""

# Step 2: Get error details
if [ "$ERRORS" -gt 0 ]; then
  echo "🎯 Step 2: Getting exact error locations..."
  ERROR_RESPONSE=$(curl -s http://localhost:3000/errors/$PROCESSING_ID)
  
  echo "❌ ERROR DETAILS:"
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo $ERROR_RESPONSE | jq -r '.errors[] | "📍 \(.error)"'
  echo ""
fi

# Step 3: Get shareable file URLs
echo "🔗 Step 3: Getting shareable file URLs..."
SHARE_RESPONSE=$(curl -s http://localhost:3000/share-links/$PROCESSING_ID)

EXCEL_URL=$(echo $SHARE_RESPONSE | jq -r '.files.excel.url')
CSV_URL=$(echo $SHARE_RESPONSE | jq -r '.files.csv.url')
ERROR_URL=$(echo $SHARE_RESPONSE | jq -r '.files.errorReport.url')

echo "🔗 SHAREABLE FILE URLS:"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📗 Excel File (with error highlighting): $EXCEL_URL"
echo "📄 CSV File (with error annotations): $CSV_URL"
echo "📋 Error Report (detailed JSON): $ERROR_URL"
echo ""

echo "📂 LOCAL FILE PATHS (for direct access):"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📗 Excel: $EXCEL_LOCAL_PATH"
echo "📄 CSV: $CSV_LOCAL_PATH"
echo "📋 Error Report: $ERROR_LOCAL_PATH"
echo ""

# Step 4: Download files
echo "📥 Step 4: Downloading files for local use..."
curl -s $EXCEL_URL -o "hackathon_results_$PROCESSING_ID.xlsx"
curl -s $CSV_URL -o "hackathon_results_$PROCESSING_ID.csv"

echo "✅ Files downloaded successfully:"
echo "   📗 hackathon_results_$PROCESSING_ID.xlsx"
echo "   📄 hackathon_results_$PROCESSING_ID.csv"
echo ""

# Summary for hackathon demo
echo "🏆 HACKATHON DEMO SUMMARY:"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🎯 RESULTS: $SUCCESS/$TOTAL records processed successfully ($SUCCESS_RATE% success rate)"
echo "❌ ERRORS: $ERRORS data quality issues found with exact locations"
echo "📁 FILES: Excel & CSV generated with visual error highlighting"
echo "🔗 SHARING: URLs ready for team collaboration"
echo ""
echo "🚀 NEXT STEPS FOR HACKATHON:"
echo "1. Share Excel URL with team: $EXCEL_URL"
echo "2. Open downloaded Excel file to see red error highlighting"
echo "3. Use API endpoints in your hackathon app"
echo "4. Demo the exact error locations to judges"
echo ""
echo "🎉 Your SpotDraft data processor is hackathon-ready! 🏆"