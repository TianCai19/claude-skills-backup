#!/bin/bash

# Vercel + Neon Project Setup Script
# Automatically configures a new project with all required templates and configurations

set -e

echo "🚀 Vercel + Neon Project Setup"
echo "=============================="

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "❌ Error: package.json not found. Please run this in your project directory."
    exit 1
fi

# Get the skill directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SKILL_DIR="$(dirname "$SCRIPT_DIR")"

echo "📁 Copying templates..."

# Copy vercel.json
if [ -f "$SKILL_DIR/templates/vercel.json" ]; then
    cp "$SKILL_DIR/templates/vercel.json" .
    echo "✅ vercel.json copied"
else
    echo "❌ vercel.json template not found"
fi

# Copy package.json updates
if [ -f "$SKILL_DIR/templates/package.json" ]; then
    # Backup original package.json
    cp package.json package.json.backup
    echo "💾 Backed up original package.json to package.json.backup"

    # Merge with template (simplified merge)
    npm pkg set "type=module"
    npm pkg set "scripts.dev=vercel dev"
    npm pkg set "scripts.build=echo 'No build step required for static site'"
    npm pkg set "scripts.start=vercel dev"
    npm pkg set "dependencies.@neondatabase/serverless=^0.9.0"
    echo "✅ package.json updated"
else
    echo "❌ package.json template not found"
fi

# Copy API directory
if [ -d "$SKILL_DIR/templates/api" ]; then
    if [ ! -d "api" ]; then
        mkdir api
    fi
    cp -r "$SKILL_DIR/templates/api/"* api/
    echo "✅ API templates copied"
else
    echo "❌ API templates not found"
fi

# Copy additional assets
if [ -d "$SKILL_DIR/assets" ]; then
    cp -r "$SKILL_DIR/assets/"* .
    echo "✅ Additional assets copied"
fi

echo ""
echo "🔧 Next steps:"
echo "1. Set up your Neon database:"
echo "   vercel env add DATABASE_URL"
echo "   vercel env add POSTGRES_URL"
echo ""
echo "2. Install dependencies:"
echo "   npm install"
echo ""
echo "3. Deploy to Vercel:"
echo "   vercel --prod"
echo ""
echo "4. Initialize database:"
echo "   curl -X POST https://your-app.vercel.app/api/init-db"
echo ""
echo "🎉 Setup complete! Your project is ready for deployment."

# Make the script executable
chmod +x "$0"