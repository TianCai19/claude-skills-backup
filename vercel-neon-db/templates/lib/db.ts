import { neon } from '@neondatabase/serverless';

// Database connection
// Environment variables should be set in Vercel dashboard
export const sql = neon(
  process.env.POSTGRES_URL ||
  process.env.DATABASE_URL ||
  ''
);

// Helper function for error handling
export function handleDatabaseError(error: any) {
  console.error('Database error:', error);

  // Return user-friendly error message
  if (error.code === '23505') {
    return 'Duplicate entry';
  }
  if (error.code === '23502') {
    return 'Missing required field';
  }
  if (error.code === '23503') {
    return 'Invalid reference';
  }

  return 'Database operation failed';
}

// Test database connection
export async function testConnection() {
  try {
    const result = await sql`SELECT NOW() as current_time, VERSION() as version`;
    console.log('✅ Database connected:', result[0]);
    return true;
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    return false;
  }
}