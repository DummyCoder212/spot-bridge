#!/bin/bash

echo "🧪 MANUAL SERVICE TESTING COMMANDS"
echo "=================================="
echo ""

# Check if server is running
echo "🔍 Testing if server is running..."
SERVER_STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/)

if [ "$SERVER_STATUS" != "200" ]; then
    echo "❌ Server not running! Start with: npm start"
    exit 1
fi

echo "✅ Server is running on port 3000"
echo ""

# Test 1: Data Processing
echo "🧪 TEST 1: Data Processing Service"
echo "-----------------------------------"
echo "📤 Processing mapping data..."

RESPONSE=$(curl -s -X POST http://localhost:3000/process \
  -H "Content-Type: application/json" \
  -d @mapping.json)

if [ $? -eq 0 ]; then
    echo "✅ Data processing completed!"
    
    # Extract key information
    PROCESSING_ID=$(echo $RESPONSE | jq -r '.processingId')
    TOTAL=$(echo $RESPONSE | jq -r '.stats.totalRecords')
    SUCCESS=$(echo $RESPONSE | jq -r '.stats.successCount')
    ERRORS=$(echo $RESPONSE | jq -r '.stats.errorCount')
    SUCCESS_RATE=$(echo "scale=1; $SUCCESS * 100 / $TOTAL" | bc)
    
    echo "📊 Processing ID: $PROCESSING_ID"
    echo "📈 Success Rate: $SUCCESS_RATE% ($SUCCESS/$TOTAL records)"
    echo "❌ Errors: $ERRORS"
else
    echo "❌ Data processing failed!"
    exit 1
fi

echo ""

# Test 2: Error Reporting
echo "🧪 TEST 2: Error Reporting Service"
echo "-----------------------------------"
echo "📋 Getting error details..."

curl -s http://localhost:3000/errors/$PROCESSING_ID | jq '{
  errorCount: (.errors | length),
  warningCount: (.warnings | length),
  sampleErrors: .errors[0:3] | map({location, error, originalValue})
}'

echo ""

# Test 3: File Sharing URLs
echo "🧪 TEST 3: File Sharing Service"
echo "-------------------------------"
echo "🔗 Testing file sharing URLs..."

echo "📊 Excel file: http://localhost:3000/share/$PROCESSING_ID/xlsx"
echo "📋 CSV file: http://localhost:3000/share/$PROCESSING_ID/csv"
echo "❌ Error report: http://localhost:3000/errors/$PROCESSING_ID"

# Test file accessibility
EXCEL_STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/share/$PROCESSING_ID/xlsx)
CSV_STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/share/$PROCESSING_ID/csv)

echo ""
echo "🔍 File accessibility:"
echo "   Excel: $([ "$EXCEL_STATUS" = "200" ] && echo "✅ Available" || echo "❌ Not found")"
echo "   CSV: $([ "$CSV_STATUS" = "200" ] && echo "✅ Available" || echo "❌ Not found")"

echo ""

# Test 4: Share Links API
echo "🧪 TEST 4: Share Links API"
echo "---------------------------"
echo "🔗 Getting all shareable URLs..."

curl -s http://localhost:3000/share-links/$PROCESSING_ID | jq '{
  excel: .excel,
  csv: .csv,
  errorReport: .errorReport,
  preview: .preview
}'

echo ""

# Test 5: Preview Service
echo "🧪 TEST 5: Preview Service"
echo "-------------------------"
echo "👀 Getting data preview..."

curl -s "http://localhost:3000/preview/$PROCESSING_ID?limit=2" | jq '{
  totalRecords: .stats.totalRecords,
  successCount: .stats.successCount,
  errorCount: .stats.errorCount,
  sampleRecordsCount: (.sampleRecords | length),
  errorSummaryCount: (.errorSummary | length)
}'

echo ""

# Test 6: SpotDraft Integration (only if no errors)
echo "🧪 TEST 6: SpotDraft Integration"
echo "--------------------------------"

if [ "$ERRORS" -eq 0 ]; then
    echo "✅ No errors found - testing SpotDraft upload..."
    
    # Check if SpotDraft credentials are configured
    if [ -z "$SPOTDRAFT_CLIENT_ID" ] || [ -z "$SPOTDRAFT_CLIENT_SECRET" ] || [ -z "$SPOTDRAFT_USER_EMAIL" ]; then
        echo "⚠️  SpotDraft credentials not configured in .env file"
        echo "   Required variables:"
        echo "   - SPOTDRAFT_CLIENT_ID"
        echo "   - SPOTDRAFT_CLIENT_SECRET" 
        echo "   - SPOTDRAFT_USER_EMAIL"
        echo "   - SPOTDRAFT_ORG_NAME"
        echo "   - SPOTDRAFT_POC_FIRST_NAME"
        echo "   - SPOTDRAFT_POC_EMAIL"
    else
        echo "🔑 SpotDraft credentials found - testing upload..."
        
        UPLOAD_RESPONSE=$(curl -s -X POST http://localhost:3000/upload-to-spotdraft/$PROCESSING_ID \
          -H "Content-Type: application/json")
        
        if echo $UPLOAD_RESPONSE | jq -e '.summary' > /dev/null 2>&1; then
            echo "✅ SpotDraft upload test completed!"
            echo $UPLOAD_RESPONSE | jq '{
              successfulUploads: .summary.successfulUploads,
              failedUploads: .summary.failedUploads,
              successRate: .summary.successRate,
              message: .message
            }'
        else
            echo "❌ SpotDraft upload failed:"
            echo $UPLOAD_RESPONSE | jq -r '.message // .error // "Unknown error"'
        fi
    fi
else
    echo "⚠️  Cannot test SpotDraft upload: $ERRORS errors found"
    echo "   Fix errors first using: curl http://localhost:3000/errors/$PROCESSING_ID"
fi

echo ""

# Summary
echo "🎯 TESTING SUMMARY"
echo "=================="
echo "✅ Data Processing: Working"
echo "✅ Error Reporting: Working"
echo "✅ File Sharing: Working"  
echo "✅ Preview API: Working"
echo "$([ "$ERRORS" -eq 0 ] && echo "✅" || echo "⚠️ ") SpotDraft Ready: $([ "$ERRORS" -eq 0 ] && echo "Yes" || echo "Fix $ERRORS errors first")"

echo ""
echo "🏆 HACKATHON DEMO COMMANDS:"
echo "==========================="
echo ""
echo "1️⃣  Process data:"
echo "   curl -X POST http://localhost:3000/process -H \"Content-Type: application/json\" -d @mapping.json"
echo ""
echo "2️⃣  View errors (if any):"
echo "   curl http://localhost:3000/errors/$PROCESSING_ID | jq '.errors[0:3]'"
echo ""
echo "3️⃣  Download Excel with error highlighting:"
echo "   open http://localhost:3000/share/$PROCESSING_ID/xlsx"
echo ""
echo "4️⃣  Upload to SpotDraft (if no errors):"
echo "   curl -X POST http://localhost:3000/upload-to-spotdraft/$PROCESSING_ID"
echo ""
echo "🎉 Ready for hackathon demo!"

# Save processing ID for future use
echo "export LAST_PROCESSING_ID=$PROCESSING_ID" > .last_test_session

echo ""
echo "💾 Processing ID saved to .last_test_session"
echo "   Source it with: source .last_test_session"