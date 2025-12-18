# Vercel + Neon Deployment Guide

## 🚀 Quick Start

The fastest way to deploy with Vercel + Neon:

```bash
# 1. Copy this skill to your project
cp -r ~/.claude/skills/vercel-neon-db/* .

# 2. Run the deployment script
chmod +x scripts/deploy.sh
./scripts/deploy.sh
```

That's it! The script handles everything for you.

## 📋 Manual Deployment Steps

If you prefer manual deployment:

### 1. Setup Project
```bash
# Copy templates
cp templates/vercel.json .
cp templates/package.json .
cp -r templates/api .

# Install dependencies
npm install
```

### 2. Configure Database
```bash
# Add environment variables via Vercel CLI
vercel env add DATABASE_URL
vercel env add POSTGRES_URL
# Select: Production, Preview, Development
```

### 3. Initialize Database Locally ⭐
```bash
# Pull environment variables
vercel env pull .env.production

# Initialize database
node scripts/init-db.js
```

### 4. Deploy
```bash
# Deploy to production
vercel --prod
```

## ⚠️ Important Notes

### Database Initialization
- **NEVER** rely on API endpoints to initialize your database
- **ALWAYS** run initialization locally before deployment
- Serverless functions have 10-second timeout limits

### Common Mistakes to Avoid

1. **Remote Database Initialization** ❌
   ```bash
   # This will fail due to timeout
   curl -X POST https://your-app.vercel.app/api/init-db
   ```

2. **SQL Query Mismatch** ❌
   ```javascript
   // Make sure queries match your table structure
   SELECT id, name, created_at, updated_at FROM users
   // If updated_at doesn't exist, this will fail!
   ```

3. **Missing CORS Headers** ❌
   ```javascript
   // Every API function needs this
   export async function OPTIONS() {
     return new Response(null, {
       status: 200,
       headers: {
         'Access-Control-Allow-Origin': '*',
         'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
         'Access-Control-Allow-Headers': 'Content-Type',
       },
     });
   }
   ```

### Best Practices ✅

1. **Local Initialization**
   ```bash
   # Always do this locally
   node scripts/init-db.js
   ```

2. **Environment Variable Check**
   ```bash
   # Verify before deployment
   vercel env ls
   ```

3. **Type-Safe Queries**
   ```javascript
   // Consider using an ORM like Prisma
   npx prisma init
   ```

## 🔧 Troubleshooting

### Database Connection Issues
```bash
# Test connection locally
node -e "
import { neon } from '@neondatabase/serverless';
import { config } from 'dotenv';
config({ path: '.env.local' });
const sql = neon(process.env.DATABASE_URL);
sql\`SELECT NOW()\`.then(console.log);
"
```

### API Timeouts
- Check your Vercel function logs
- Ensure database queries are optimized
- Consider splitting complex operations

### CORS Errors
- Add OPTIONS handlers to all API functions
- Check response headers

### ⚠️ Common Issues and Solutions

#### 1. Next.js Security Vulnerability
```bash
# Error: "Vulnerable version of Next.js detected"
# Solution: Upgrade to latest version
npm install next@latest react@latest react-dom@latest
npm run build  # Verify locally
```

#### 2. ES Modules Configuration Error
```bash
# Error: "module is not defined in ES module scope"
# Solution: Rename config files
mv postcss.config.js postcss.config.cjs
mv next.config.js next.config.cjs  # if needed
```

#### 3. Database Constraint Violations
```javascript
// Error: "null value in column 'id' violates not-null constraint"
// Solution: Generate required values
const id = Date.now().toString();
await sql`INSERT INTO table (id, ...) VALUES (${id}, ...)`;
```

#### 4. API Route Structure Error
```javascript
// Error: "[field] is not a valid Route export field"
// Solution: Keep API routes clean
// ✅ CORRECT: app/api/buddies/route.ts
export async function GET() { /* HTTP handler */ }
export async function POST() { /* HTTP handler */ }

// ❌ WRONG: Don't export utilities from API routes
// Put database connections in lib/db.ts instead
```

## 📚 Advanced Topics

### Using Prisma ORM
```bash
npm install prisma @prisma/client
npx prisma init
npx prisma migrate dev
```

### Custom Domains
```bash
# Add custom domain in Vercel dashboard
# Or via CLI
vercel domains add yourdomain.com
```

### Environment-Specific Databases
```bash
# Separate databases for different environments
vercel env add DATABASE_URL_STAGING
vercel env add DATABASE_URL_PRODUCTION
```

## 🆘 Getting Help

1. Check the [Neon documentation](https://neon.tech/docs)
2. Check the [Vercel documentation](https://vercel.com/docs)
3. Review the troubleshooting guide: `TROUBLESHOOTING.md`
4. Use the verification script: `scripts/verify-deployment.js`

## 📝 Summary

1. Initialize database **locally** before deployment
2. Keep SQL queries in sync with table structure
3. Handle CORS properly in all API functions
4. Use the provided scripts to automate deployment

Follow these guidelines and you'll have a smooth deployment experience!