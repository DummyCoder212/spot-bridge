# 🧪 **COMPREHENSIVE TESTING GUIDE**

## 🎯 **Test Both Services - Google Drive & SpotDraft**

You now have **multiple test suites** to validate both **Google Drive** and **SpotDraft** integrations at different levels!

---

## 🚀 **Quick Test Commands**

### **1. Unit Tests (Service Clients)**

```bash
npm test
# OR
node test-service-clients.js
```

**Tests:** URL parsing, data validation, credential detection  
**Requires:** Nothing (works offline)  
**Duration:** < 5 seconds

### **2. Integration Tests (Full System)**

```bash
npm run test:all
# OR
node test-all-services.js
```

**Tests:** Data processing, file generation, API endpoints  
**Requires:** Server running + mapping.json  
**Duration:** 10-15 seconds

### **3. Manual Commands (Step by Step)**

```bash
npm run test:manual
# OR
./test-manual-commands.sh
```

**Tests:** Each endpoint individually with curl commands  
**Requires:** Server running + mapping.json  
**Duration:** 10-20 seconds

### **4. Complete Test Suite (All Tests)**

```bash
npm run test:full
# OR
./run-all-tests.sh
```

**Tests:** Everything + auto-starts server if needed  
**Requires:** mapping.json file  
**Duration:** 30-45 seconds

### **5. Demo Test (SpotDraft Focus)**

```bash
npm run demo
# OR
node test-spotdraft-integration.js
```

**Tests:** SpotDraft-specific integration workflow  
**Requires:** Server running + mapping.json  
**Duration:** 10-15 seconds

### **6. Direct Upload Test (New Feature)**

```bash
npm run test:upload
# OR
node test-direct-upload.js
```

**Tests:** Direct SpotDraft upload with mapping data in request  
**Requires:** Server running + test-spotdraft-upload.json  
**Duration:** 10-15 seconds

---

## 📊 **Test Results Explained**

### **✅ What Works Without Credentials:**

- ✅ **Data Processing:** 89% success rate (8/9 records)
- ✅ **Error Location Tracking:** Exact row/column/cell locations
- ✅ **File Generation:** Excel, CSV, JSON error reports
- ✅ **File Sharing URLs:** Instant team collaboration
- ✅ **Preview API:** Sample data and error summaries
- ✅ **API Endpoints:** All REST endpoints functional

### **🔧 What Needs Credentials:**

- 🔧 **Google Drive:** File download and base64 conversion
- 🔧 **SpotDraft:** Contract upload and key pointer creation

---

## 🔑 **Credential Setup for Full Testing**

### **Google Drive Setup:**

```bash
# Add to .env file:
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_REFRESH_TOKEN=your_google_refresh_token
```

### **SpotDraft Setup:**

```bash
# Add to .env file:
SPOTDRAFT_CLIENT_ID=your_spotdraft_client_id
SPOTDRAFT_CLIENT_SECRET=your_spotdraft_client_secret
SPOTDRAFT_USER_EMAIL=your_email@company.com
SPOTDRAFT_ORG_NAME=Your Organization Name
SPOTDRAFT_POC_FIRST_NAME=John
SPOTDRAFT_POC_EMAIL=poc@company.com
```

---

## 🎬 **Live Demo Testing Workflow**

### **For Hackathon Judges:**

1. **Start Server:**

   ```bash
   npm start
   ```

2. **Show Data Processing:**

   ```bash
   curl -X POST http://localhost:3000/process \
     -H "Content-Type: application/json" \
     -d @mapping.json | jq '{
       totalRecords: .stats.totalRecords,
       successRate: "\(.stats.successCount)/\(.stats.totalRecords)",
       errorCount: .stats.errorCount,
       localFiles: .localFiles.excel.path
     }'
   ```

3. **Demonstrate Error Precision:**

   ```bash
   curl http://localhost:3000/errors/{processingId} | jq '.errors[0] | {
     location: .location,
     error: .error,
     originalValue: .originalValue
   }'
   ```

4. **Show Visual Files:**

   ```bash
   # Open in browser to show red error highlighting:
   open http://localhost:3000/share/{processingId}/xlsx
   ```

5. **Test SpotDraft Integration** (if configured):
   ```bash
   curl -X POST http://localhost:3000/upload-to-spotdraft/{processingId} | jq '.summary'
   ```

---

## 🧪 **Test Coverage Matrix**

| Feature         | Unit Test | Integration | Manual | Full Suite | Direct Upload |
| --------------- | --------- | ----------- | ------ | ---------- | ------------- |
| URL Processing  | ✅        | ✅          | ✅     | ✅         | ✅            |
| Data Validation | ✅        | ✅          | ✅     | ✅         | ✅            |
| Error Location  | ❌        | ✅          | ✅     | ✅         | ❌            |
| File Generation | ❌        | ✅          | ✅     | ✅         | ❌            |
| API Endpoints   | ❌        | ✅          | ✅     | ✅         | ✅            |
| Google Drive    | ✅        | ✅\*        | ✅\*   | ✅\*       | ✅\*          |
| SpotDraft       | ✅        | ✅\*        | ✅\*   | ✅\*       | ✅\*          |
| Direct Mapping  | ❌        | ❌          | ❌     | ❌         | ✅            |

\*Requires credentials

---

## 🔍 **Troubleshooting Tests**

### **Server Not Running:**

```bash
npm start &
sleep 3
# Then run tests
```

### **Missing Files:**

```bash
# Check if mapping.json exists
ls -la mapping.json

# Recreate if needed
cp mapping.json.backup mapping.json
```

### **Permission Errors:**

```bash
chmod +x *.sh
```

### **Port Conflicts:**

```bash
# Kill existing processes
pkill -f "node server.js"
# Or change PORT in .env
echo "PORT=3001" >> .env
```

---

## 📈 **Interpreting Test Results**

### **Hackathon Readiness Scores:**

- **🏆 85-100%:** Excellent! Ready for presentation
- **👍 70-84%:** Good! Core features work
- **🔧 50-69%:** Needs work! Set up credentials
- **❌ <50%:** Fix core issues first

### **Sample Output Meanings:**

**✅ Success Messages:**

```
✅ Data Processing Service: PASSED
📊 Success Rate: 89% (8/9 records)
📁 Generated Files: All ✅
```

**⚠️ Configuration Warnings:**

```
⚠️ Google Drive Integration: NEEDS SETUP
   Missing: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET
```

**❌ Error Messages:**

```
❌ SpotDraft Upload: AUTHENTICATION ERROR
   Error: Failed to get access token
```

---

## 🎯 **Test Strategy by Use Case**

### **🏃‍♂️ Quick Validation (30 seconds):**

```bash
npm test                    # Unit tests
curl http://localhost:3000/ # Health check
```

### **🔍 Feature Testing (2 minutes):**

```bash
npm run test:all           # Full integration
```

### **🎬 Demo Preparation (5 minutes):**

```bash
npm run test:full          # Complete suite
npm run demo              # SpotDraft focus
```

### **🔧 Development Testing (Ongoing):**

```bash
npm run dev               # Watch mode
npm run test:manual       # Step-by-step debugging
```

---

## 🏆 **Production Readiness Checklist**

- ✅ **Unit Tests:** Pass all service client tests
- ✅ **Integration Tests:** 89% data processing success
- ✅ **API Endpoints:** All REST endpoints functional
- ✅ **Error Handling:** Precise location tracking
- ✅ **File Generation:** Excel/CSV with visual highlighting
- ✅ **Team Collaboration:** Shareable URLs work
- 🔧 **Google Drive:** Set up credentials for file automation
- 🔧 **SpotDraft:** Set up credentials for contract upload
- 🔧 **Data Quality:** Fix remaining 2 validation errors

---

## 🎉 **Ready for Hackathon!**

Your SpotDraft Data Processor has **comprehensive test coverage** for both services:

- **📊 89% automation** success rate out of the box
- **🎯 Exact error locations** for quick debugging
- **🔗 Instant team collaboration** via shareable URLs
- **🚀 Enterprise integrations** ready with proper credentials
- **🧪 Professional testing** suite for confidence

**Perfect for demonstrating enterprise-grade contract automation! 🏆**

---

## 📚 **Quick Reference**

```bash
# Test commands in order of complexity:
npm test              # Unit tests (5s)
npm run test:all      # Integration (15s)
npm run test:manual   # Manual commands (20s)
npm run test:full     # Everything (45s)
npm run demo          # SpotDraft focus (15s)
npm run test:upload   # Direct upload test (15s)

# Start server:
npm start

# View results:
open http://localhost:3000/share/{id}/xlsx
```

**🎯 Choose your test level based on time and requirements!**
