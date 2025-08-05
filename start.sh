#!/bin/bash

echo "🚀 SpotDraft Data Processor Setup"
echo "================================="

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    echo "   Download from: https://nodejs.org/"
    exit 1
fi

echo "✅ Node.js version: $(node --version)"

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm first."
    exit 1
fi

echo "✅ npm version: $(npm --version)"

# Install dependencies
echo ""
echo "📦 Installing dependencies..."
npm install

if [ $? -eq 0 ]; then
    echo "✅ Dependencies installed successfully!"
else
    echo "❌ Failed to install dependencies"
    exit 1
fi

# Create output directory
mkdir -p output
echo "✅ Output directory created"

# Start the server
echo ""
echo "🌟 Starting SpotDraft Data Processor..."
echo ""
echo "📱 Web Interface: http://localhost:3000/ui"
echo "🔌 API Endpoint: http://localhost:3000"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""

npm start