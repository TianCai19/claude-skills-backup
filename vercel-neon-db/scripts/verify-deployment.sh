#!/bin/bash

# Deployment Verification Script
# Automatically tests and verifies a deployed Vercel + Neon application

set -e

BASE_URL="$1"

if [ -z "$BASE_URL" ]; then
    echo "❌ Error: Please provide your app URL"
    echo "Usage: $0 https://your-app.vercel.app"
    exit 1
fi

echo "🔍 Verifying deployment at: $BASE_URL"
echo "======================================"

# Function to test endpoint
test_endpoint() {
    local endpoint="$1"
    local method="${2:-GET}"
    local data="$3"

    echo "Testing $method $endpoint..."

    if [ "$method" = "POST" ]; then
        response=$(curl -s -w "%{http_code}" -X POST \
            -H "Content-Type: application/json" \
            -d "$data" \
            "$BASE_URL$endpoint" 2>/dev/null)
    else
        response=$(curl -s -w "%{http_code}" "$BASE_URL$endpoint" 2>/dev/null)
    fi

    # Extract status code (last 3 digits)
    status_code="${response: -3}"
    # Extract body (everything except last 3 digits)
    body="${response%???}"

    if [ "$status_code" -eq 200 ] || [ "$status_code" -eq 201 ]; then
        echo "✅ $endpoint - Status: $status_code"
        return 0
    else
        echo "❌ $endpoint - Status: $status_code"
        echo "Response: $body"
        return 1
    fi
}

# Test main application
echo "1. Testing main application..."
if curl -s "$BASE_URL" > /dev/null; then
    echo "✅ Main application loads"
else
    echo "❌ Main application failed to load"
fi

# Test database initialization
echo "2. Testing database initialization..."
test_endpoint "/api/init-db" "POST" "{}"

# Test GET messages endpoint
echo "3. Testing GET messages endpoint..."
test_endpoint "/api/messages"

# Test POST messages endpoint
echo "4. Testing POST messages endpoint..."
test_message='{"name":"Test User","content":"Test message","mood":"happy"}'
test_endpoint "/api/messages" "POST" "$test_message"

# Test CORS headers
echo "5. Testing CORS headers..."
cors_response=$(curl -s -I -X OPTIONS "$BASE_URL/api/messages" 2>/dev/null)
if echo "$cors_response" | grep -q "Access-Control-Allow-Origin"; then
    echo "✅ CORS headers configured"
else
    echo "❌ CORS headers missing"
fi

echo ""
echo "🎯 Manual verification steps:"
echo "1. Open $BASE_URL in your browser"
echo "2. Check browser console for errors"
echo "3. Try posting a message"
echo "4. Refresh page to verify persistence"
echo "5. Check Vercel logs: vercel inspect $BASE_URL --logs"

echo ""
echo "🔗 Useful links:"
echo "- Vercel Dashboard: https://vercel.com/dashboard"
echo "- Your app: $BASE_URL"
echo "- API test: $BASE_URL/api/messages"

echo ""
echo "🎉 Verification complete!"