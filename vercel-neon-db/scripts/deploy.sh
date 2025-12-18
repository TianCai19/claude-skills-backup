#!/bin/bash

# Vercel + Neon Quick Deployment Script
# This script automates the entire deployment process

set -e  # Exit on any error

echo "🚀 Vercel + Neon Quick Deployment"
echo "================================"
echo ""

# Check if Vercel CLI is installed
if ! command -v vercel &> /dev/null; then
    echo "❌ Vercel CLI not found. Please install it:"
    echo "   npm i -g vercel"
    exit 1
fi

# Check if logged in to Vercel
echo "📝 Checking Vercel authentication..."
if ! vercel whoami &> /dev/null; then
    echo "❌ Not logged in to Vercel. Please run:"
    echo "   vercel login"
    exit 1
fi
echo "✅ Authenticated with Vercel"
echo ""

# Check if project is linked
echo "🔗 Checking project link..."
if [ ! -f ".vercel/project.json" ]; then
    echo "📌 Linking project to Vercel..."
    vercel link
fi
echo ""

# Pull environment variables
echo "🔐 Pulling environment variables..."
vercel env pull .env.production
echo "✅ Environment variables pulled to .env.production"
echo ""

# Install dependencies
echo "📦 Installing dependencies..."
if [ -f "package.json" ]; then
    npm install
    # Also install dotenv for local scripts
    npm install --save-dev dotenv
else
    echo "⚠️  No package.json found. Creating basic one..."
    cat > package.json << EOF
{
  "name": "vercel-neon-app",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vercel dev",
    "build": "echo 'No build required'",
    "init-db": "node scripts/init-db.js"
  },
  "dependencies": {
    "@neondatabase/serverless": "^0.9.0"
  },
  "devDependencies": {
    "vercel": "^32.0.0",
    "dotenv": "^16.0.0"
  }
}
EOF
    npm install
fi
echo "✅ Dependencies installed"
echo ""

# Initialize database locally
if [ -f "scripts/init-db.js" ]; then
    echo "🗄️  Initializing database locally..."
    node scripts/init-db.js
    echo ""
else
    echo "⚠️  Database initialization script not found at scripts/init-db.js"
    echo "   Please create it before proceeding"
fi

# Deploy to Vercel
echo "🚀 Deploying to Vercel..."
vercel --prod
echo ""

# Get deployment URL
DEPLOYMENT_URL=$(vercel ls --scope $(vercel whoami | grep '^\w*' | head -1) | grep -E 'https://.*\.vercel\.app' | head -1 | awk '{print $2}')

echo ""
echo "✅ Deployment completed!"
echo ""
echo "📍 Your app is live at: ${DEPLOYMENT_URL}"
echo ""

# Verify deployment if verification script exists
if [ -f "scripts/verify-deployment.js" ]; then
    echo "🔍 Verifying deployment..."
    node scripts/verify-deployment.js "${DEPLOYMENT_URL}"
fi

echo ""
echo "📝 Next steps:"
echo "1. Visit your app: ${DEPLOYMENT_URL}"
echo "2. Test all functionality"
echo "3. Check Vercel logs if needed: vercel logs ${DEPLOYMENT_URL}"
echo ""
echo "💡 To update your database schema:"
echo "1. Modify scripts/init-db.js"
echo "2. Run: node scripts/init-db.js"
echo "3. Redeploy: vercel --prod"