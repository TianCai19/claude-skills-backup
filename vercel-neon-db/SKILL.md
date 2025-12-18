---
name: vercel-neon-db
description: "Complete deployment system for Vercel + Neon PostgreSQL database web applications. Provides battle-tested templates, automated setup scripts, and troubleshooting guides to avoid common deployment errors. Use when deploying any web application requiring database persistence: (1) Full-stack web apps with user data, (2) Social features and messaging systems, (3) Content management systems, (4) Any application needing cross-user data persistence"
---

# Vercel + Neon Database Deployment System

Deploy database-backed web applications on Vercel with zero configuration errors using proven templates and automated setup.

## ⚠️ Critical Update: Database Initialization Best Practice

**IMPORTANT**: Vercel Serverless functions have execution time limits (default 10 seconds) and cold start delays. **Never rely on remote API endpoints for database initialization**. Always initialize database locally before deployment.

## Quick Deployment (2 minutes)

### 1. Initialize Project
```bash
# Copy template files
cp ~/.claude/skills/vercel-neon-db/templates/vercel.json .
cp ~/.claude/skills/vercel-neon-db/templates/package.json .
cp -r ~/.claude/skills/vercel-neon-db/templates/lib lib/
cp -r ~/.claude/skills/vercel-neon-db/templates/api app/api/

# Install dependencies
npm install
```

### 2. Setup Database
```bash
# Create Neon database via Vercel
vercel env add DATABASE_URL
vercel env add POSTGRES_URL
# Set for: Production, Preview, Development
```

### 3. Initialize Database Locally ⭐️
```bash
# Pull environment variables to .env.local
vercel env pull .env.local

# Verify database URL exists
grep DATABASE_URL .env.local

# Initialize database locally (DO NOT skip this step!)
node scripts/init-db.js
```

### 4. Local Testing
```bash
# Test build (catches Next.js version issues)
npm run build

# Start dev server
npm run dev

# Test API endpoints
curl http://localhost:3000/api/categories
```

### 5. Deploy
```bash
# Deploy to production
vercel --prod
```

### 6. Verify Deployment
```bash
# Test production API endpoints
curl https://your-app.vercel.app/api/categories
curl https://your-app.vercel.app/api/buddies
```

## Critical Success Factors

### Environment Variables (Must Have)
```bash
DATABASE_URL=postgresql://user:pass@host/db?sslmode=require
POSTGRES_URL=postgresql://user:pass@host/db?sslmode=require
```

### Essential File Configuration
- `"type": "module"` in package.json (ES modules requirement)
- `"outputDirectory": "."` in vercel.json (static site build)
- CORS handlers in all API functions (cross-origin requests)

### Database Connection Setup
Use `@neondatabase/serverless` package only:
```javascript
import { neon } from '@neondatabase/serverless';
const sql = neon(process.env.POSTGRES_URL || process.env.DATABASE_URL);
```

## Templates and Scripts

### File Templates (`templates/`)
- `vercel.json` - Optimized Vercel configuration
- `package.json` - Dependencies and build settings
- `api/db.js` - Database connection with error handling
- `api/messages.js` - Complete CRUD API with CORS
- `api/init-db.js` - Database initialization endpoint
- `api/test-db.js` - Database connection test
- `api/health.js` - Health check endpoint

### Automation Scripts (`scripts/`)
- `setup-project.sh` - Automated project initialization
- `init-db.js` - Local database initialization (NEW!)
- `verify-deployment.sh` - Post-deployment verification
- `debug-api.sh` - API debugging tools

### Assets (`assets/`)
- `example-front-end.js` - Frontend API integration example
- `test-endpoints.js` - Automated API testing
- `migration-templates.sql` - Database migration examples

## Common Error Prevention

### ⭐️ Database Initialization Errors
**Problem**: Remote API endpoints timeout during database initialization
**Root Cause**:
- Vercel functions have 10-second timeout
- Cold start delays
- Neon database connection pool limits

**Solution**: Always initialize database locally:
```bash
# NEVER do this (will timeout):
curl -X POST https://your-app.vercel.app/api/init-db

# ALWAYS do this:
node scripts/init-db.js
```

### Environment Variable Errors
**Problem**: "No database URL found"
**Solution**: Always set variables for Production, Preview, Development
```bash
vercel env add DATABASE_URL
# Select all three environments
```

### Build Configuration Errors
**Problem**: "No Output Directory found"
**Solution**: Use provided vercel.json template with correct outputDirectory

### CORS Issues
**Problem**: "Blocked by CORS policy"
**Solution**: Every API function needs OPTIONS handler

### Function Timeouts
**Problem**: API functions timing out
**Solution**:
- Use `@neondatabase/serverless`
- Set maxDuration: 10 in vercel.json
- Avoid complex operations in single function

### SQL Query Errors
**Problem**: "column does not exist"
**Solution**: Ensure API queries match exact table structure
```javascript
// Before deployment, verify table structure
node scripts/verify-schema.js
```

### ⚠️ NEW: Database Constraint Violations
**Problem**: "null value in column 'id' violates not-null constraint"
**Root Cause**: Table has NOT NULL constraints but INSERT doesn't provide values
**Solution**: Generate required values before insertion
```javascript
// Always provide required fields
const id = Date.now().toString(); // or use UUID
await sql`
  INSERT INTO buddies (id, title, description, ...)
  VALUES (${id}, ${title}, ${description}, ...)
`;
```

### ⚠️ NEW: Next.js Security Vulnerability (CVE-2025-66478)
**Problem**: "Vulnerable version of Next.js detected"
**Root Cause**: Next.js 15.1.0 has critical security vulnerability
**Solution**: Always upgrade to latest patch version
```bash
# Check for outdated packages
npm audit

# Upgrade to latest versions
npm install next@latest react@latest react-dom@latest

# Verify build locally
npm run build
```

### ⚠️ NEW: ES Modules Configuration Issues
**Problem**: "module is not defined in ES module scope"
**Root Cause**: Setting `"type": "module"` affects all .js files
**Solution**: Use .cjs extension for CommonJS config files
```bash
# Rename config files that use module.exports
mv postcss.config.js postcss.config.cjs
mv next.config.js next.config.cjs  # if needed
```

### ⚠️ NEW: API Route Structure Errors
**Problem**: "[field] is not a valid Route export field"
**Root Cause**: Placing non-API files in app/api/ directory
**Solution**: Keep API routes clean, separate concerns
```javascript
// ❌ WRONG: app/api/db/route.js exporting sql
export { sql }; // This will fail!

// ✅ CORRECT: lib/db.ts for database connection
// app/api/buddies/route.ts only handles HTTP requests
```

## Database Initialization Script (NEW!)

Create `scripts/init-db.js`:
```javascript
#!/usr/bin/env node
import { neon } from '@neondatabase/serverless';
import { config } from 'dotenv';

// Load local environment variables (use .env.production for CI/CD)
config({ path: '.env.local' });

const DATABASE_URL = process.env.POSTGRES_URL || process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error('❌ DATABASE_URL not found');
  process.exit(1);
}

const sql = neon(DATABASE_URL);

async function initDatabase() {
  try {
    console.log('🔌 Connecting to database...');

    // Drop existing tables (optional)
    await sql`DROP TABLE IF EXISTS teachers CASCADE`;
    await sql`DROP TABLE IF EXISTS students CASCADE`;

    // Create tables
    await sql`
      CREATE TABLE teachers (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        phone VARCHAR(50),
        experience TEXT,
        specialization TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `;

    await sql`
      CREATE TABLE students (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        phone VARCHAR(50),
        learning_goals TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `;

    // Create indexes
    await sql`CREATE INDEX idx_teachers_created_at ON teachers(created_at DESC)`;
    await sql`CREATE INDEX idx_students_created_at ON students(created_at DESC)`;

    // Insert sample data
    await sql`
      INSERT INTO teachers (name, email, experience)
      VALUES ('Sample Teacher', 'teacher@example.com', '5 years experience')
    `;

    console.log('✅ Database initialized successfully!');

    // Verify data
    const count = await sql`SELECT COUNT(*) as count FROM teachers`;
    console.log(`📊 Teachers count: ${count[0].count}`);

  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

initDatabase();
```

## Verification Checklist

### Pre-Deployment
- [ ] Neon database created and active
- [ ] Environment variables set for Production
- [ ] Templates copied to project
- [ ] Dependencies installed locally
- [ ] **Database initialized locally** ⭐️
- [ ] API queries match table structure

### Post-Deployment
- [ ] Application loads without build errors
- [ ] Health check endpoint responding
- [ ] API endpoints responding
- [ ] No CORS errors in browser
- [ ] Data persists across refreshes

## Advanced Customization

### Custom Database Schema
Modify local `scripts/init-db.js`:
```javascript
await sql`
  CREATE TABLE IF NOT EXISTS your_table (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    custom_field TEXT,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
  )
`;
```

### Multiple Endpoints
Copy `templates/api/messages.js` to `api/your-endpoint.js` and customize:
- SQL queries (must match table structure!)
- Request validation
- Response formatting

### ORM Integration (Recommended)
Consider using Prisma or Drizzle for type safety:
```bash
npm install prisma @prisma/client
npx prisma init
```

## Troubleshooting Tools

### Automated Verification
```bash
# Run post-deployment checks
~/.claude/skills/vercel-neon-db/scripts/verify-deployment.sh https://your-app.vercel.app
```

### API Debugging
```bash
# Test all endpoints automatically
~/.claude/skills/vercel-neon-db/scripts/debug-api.sh https://your-app.vercel.app
```

### Environment Variable Check
```bash
# Verify all required variables are set
vercel env ls
```

### Database Connection Test
Create `scripts/test-connection.js`:
```javascript
import { neon } from '@neondatabase/serverless';
import { config } from 'dotenv';
config({ path: '.env.production' });

const sql = neon(process.env.DATABASE_URL);

sql`SELECT NOW() as time, VERSION() as version`
  .then(r => console.log('✅ Connected:', r[0]))
  .catch(e => console.error('❌ Failed:', e));
```

## Best Practices

### Performance Optimization
- Use Neon's automatic connection pooling
- Add database indexes for frequent queries
- Implement proper error handling for graceful degradation
- Use edge functions for read-heavy operations
- **Avoid complex database operations in serverless functions**

### Security Considerations
- Always use SSL connections (`sslmode=require`)
- Validate all input data on server
- Use parameterized queries (Neon handles automatically)
- Never expose database credentials in frontend

### Monitoring and Maintenance
- Track function execution times in Vercel dashboard
- Monitor database usage in Neon console
- Set up error logging for production debugging
- Plan for database scaling with proper indexing

## Migration Support

### From Local Development
1. **Export local schema and data**
2. **Run local initialization script** (NOT remote!)
3. **Use migration scripts** if needed
4. **Verify data integrity**

### Between Projects
Copy the entire `templates/` directory and customize:
- Database schema in `init-db.js`
- API endpoints in corresponding files
- Frontend integration in example files

## Resource References

### Essential Reading
- Neon documentation: [neon.tech/docs](https://neon.tech/docs)
- Vercel serverless functions: [vercel.com/docs/concepts/functions](https://vercel.com/docs/concepts/functions)
- Serverless best practices: [vercel.com/docs/concepts/serverless-functions](https://vercel.com/docs/concepts/serverless-functions)
- Database optimization patterns in `references/performance.md`

### Support Tools
- Automated setup scripts in `scripts/`
- Example implementations in `assets/`
- Troubleshooting guides in `references/debugging.md`

## Skill Usage Instructions

This skill activates when deploying web applications requiring database functionality. It provides:
1. Zero-configuration templates for immediate deployment
2. **Local database initialization scripts** (critical for success!)
3. Automated verification scripts for post-deployment testing
4. Comprehensive error prevention based on real deployment experience
5. Troubleshooting tools for rapid problem resolution

Use this skill as the first step for any Vercel deployment requiring Neon database integration. Templates are designed to work out-of-the-box and prevent all common deployment errors encountered in production environments.

### Remember
- **Always initialize database locally before deployment**
- **Never rely on remote API endpoints for database setup**
- **Verify API queries match exact table structure**
- **Use the provided scripts to avoid common pitfalls**

## 🆕 NEW: Project Status Checker Command

### Intelligent Status Detection
Use the built-in command to automatically detect your project's current state and get precise next-step recommendations:

```bash
/check-project-status
```

### What It Checks
- ✅ Package.json and dependencies
- ✅ Vercel linkage status
- ✅ Environment variables configuration
- ✅ Database connection readiness
- ✅ Database initialization status
- ✅ Local development server
- ✅ Build status
- ✅ Production deployment status

### Smart Recommendations
The command provides:
- 🚀 Exact commands to execute next
- ⚠️ Security vulnerability warnings (e.g., Next.js 15.1.0)
- 💡 Problem-specific solutions
- 📋 Complete deployment checklist
- 🎯 Stage-specific optimization tips

### Example Outputs

**For New Projects:**
```markdown
#### 🚀 Initialize Project
```bash
npx create-next-app@latest . --typescript --tailwind --app
npm install @neondatabase/serverless dotenv
```
```

**For Security Issues:**
```markdown
#### ⚠️ Security Vulnerability Warning
Detected vulnerable Next.js 15.1.0!

**Solution:**
```bash
npm install next@latest react@latest react-dom@latest
```
```

**For Deployment:**
```markdown
#### 🚀 Deploy to Production
**Before deploying:**
- [ ] All tests passing
- [ ] Environment variables set for Production
- [ ] Local build successful

**Execute:**
```bash
vercel --prod
```
```

This command eliminates the need to remember complex deployment workflows - just run it and get precise guidance for your current situation!