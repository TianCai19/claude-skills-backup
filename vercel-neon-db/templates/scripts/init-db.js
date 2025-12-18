#!/usr/bin/env node
/**
 * Local Database Initialization Script
 *
 * IMPORTANT: Always run this script LOCALLY before deployment!
 * Never rely on remote API endpoints for database initialization.
 *
 * Usage:
 *   1. Set up environment variables: vercel env pull .env.production
 *   2. Run this script: node scripts/init-db.js
 */

import { neon } from '@neondatabase/serverless';
import { config } from 'dotenv';

// Load environment variables from .env.production
config({ path: '.env.production' });

const DATABASE_URL = process.env.POSTGRES_URL || process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error('\n❌ DATABASE_URL not found in environment variables');
  console.error('\nPlease run: vercel env pull .env.production');
  process.exit(1);
}

console.log('\n🚀 Starting database initialization...\n');

const sql = neon(DATABASE_URL);

// Define your tables here
const TABLES = {
  users: `
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )
  `,
  posts: `
    CREATE TABLE IF NOT EXISTS posts (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      title VARCHAR(255) NOT NULL,
      content TEXT,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )
  `,
  // Add more tables as needed
};

// Indexes for better performance
const INDEXES = [
  'CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)',
  'CREATE INDEX IF NOT EXISTS idx_posts_user_id ON posts(user_id)',
  'CREATE INDEX IF NOT EXISTS idx_posts_created_at ON posts(created_at DESC)',
  // Add more indexes as needed
];

// Sample data (optional)
const SAMPLE_DATA = [
  {
    table: 'users',
    data: [
      { name: 'Admin User', email: 'admin@example.com' },
      { name: 'Demo User', email: 'demo@example.com' }
    ]
  },
  {
    table: 'posts',
    data: [
      { user_id: 1, title: 'Welcome Post', content: 'This is the first post!' },
      { user_id: 2, title: 'Hello World', content: 'Hello from demo user!' }
    ]
  }
  // Add more sample data as needed
];

async function initializeDatabase() {
  const startTime = Date.now();

  try {
    console.log('📡 Testing database connection...');
    const testResult = await sql`SELECT NOW() as server_time, VERSION() as version`;
    console.log('✅ Connected to database successfully!');
    console.log(`   Server time: ${testResult[0].server_time}`);
    console.log(`   PostgreSQL: ${testResult[0].version.split(' ')[0]}\n`);

    // Create tables
    console.log('📝 Creating tables...');
    for (const [tableName, createSQL] of Object.entries(TABLES)) {
      await sql`${createSQL}`;
      console.log(`   ✓ ${tableName} table created`);
    }

    // Create indexes
    console.log('\n📊 Creating indexes...');
    for (const indexSQL of INDEXES) {
      await sql`${indexSQL}`;
      console.log('   ✓ Index created');
    }

    // Insert sample data
    console.log('\n📦 Inserting sample data...');
    for (const { table, data } of SAMPLE_DATA) {
      if (data.length > 0) {
        const columns = Object.keys(data[0]);
        const values = data.map(row =>
          sql`(${sql.join(columns.map(col => row[col]))})`
        );

        await sql`
          INSERT INTO ${sql(table)} (${sql.join(columns)})
          VALUES ${sql.join(values)}
          ON CONFLICT DO NOTHING
        `;
        console.log(`   ✓ ${data.length} records inserted into ${table}`);
      }
    }

    // Verify data
    console.log('\n🔍 Verifying data...');
    for (const [tableName] of Object.entries(TABLES)) {
      const count = await sql`SELECT COUNT(*) as count FROM ${sql(tableName)}`;
      console.log(`   ${tableName}: ${count[0].count} records`);
    }

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);

    console.log('\n✨ Database initialization completed successfully!');
    console.log(`⏱️  Total time: ${duration} seconds\n`);

  } catch (error) {
    console.error('\n❌ Database initialization failed!');
    console.error('\nError details:');
    console.error(error.message);

    if (error.code === '3D000') {
      console.error('\nHint: Database does not exist. Please check your DATABASE_URL.');
    } else if (error.code === '28P01') {
      console.error('\nHint: Authentication failed. Please check your credentials.');
    } else if (error.code === 'ECONNREFUSED') {
      console.error('\nHint: Connection refused. Please check if the database is running.');
    }

    process.exit(1);
  }
}

// Run initialization
initializeDatabase();