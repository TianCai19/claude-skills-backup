import { neon } from '@neondatabase/serverless';

// Database connection setup with error handling
const databaseUrl = process.env.POSTGRES_URL || process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error('❌ Database URL not found in environment variables');
  console.error('Please run: vercel env add DATABASE_URL');
  throw new Error('DATABASE_URL environment variable is required');
}

export const sql = neon(databaseUrl);

// Test database connection
export async function testConnection() {
  try {
    const result = await sql`SELECT NOW() as current_time`;
    console.log('✅ Database connection successful:', result[0].current_time);
    return true;
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    return false;
  }
}