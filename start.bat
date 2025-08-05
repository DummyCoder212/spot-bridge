@echo off
echo 🚀 SpotDraft Data Processor Setup
echo =================================

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed. Please install Node.js first.
    echo    Download from: https://nodejs.org/
    pause
    exit /b 1
)

echo ✅ Node.js is installed
node --version

REM Check if npm is installed
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ npm is not installed. Please install npm first.
    pause
    exit /b 1
)

echo ✅ npm is installed
npm --version

REM Install dependencies
echo.
echo 📦 Installing dependencies...
call npm install

if %errorlevel% neq 0 (
    echo ❌ Failed to install dependencies
    pause
    exit /b 1
)

echo ✅ Dependencies installed successfully!

REM Create output directory
if not exist "output" mkdir output
echo ✅ Output directory created

REM Start the server
echo.
echo 🌟 Starting SpotDraft Data Processor...
echo.
echo 📱 Web Interface: http://localhost:3000/ui
echo 🔌 API Endpoint: http://localhost:3000
echo.
echo Press Ctrl+C to stop the server
echo.

call npm start
pause