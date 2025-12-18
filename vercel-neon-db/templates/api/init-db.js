import { sql, testConnection } from './db.js';

export async function POST() {
  try {
    // Test database connection first
    const isConnected = await testConnection();
    if (!isConnected) {
      throw new Error('Database connection failed');
    }

    // Create messages table with optimal structure
    await sql`
      CREATE TABLE IF NOT EXISTS messages (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        content TEXT NOT NULL,
        mood VARCHAR(50) NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `;

    // Create indexes for performance optimization
    await sql`CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages (created_at DESC)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_messages_mood ON messages (mood)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_messages_name ON messages (name)`;

    // Create trigger for updated_at
    await sql`
      CREATE OR REPLACE FUNCTION update_updated_at_column()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = CURRENT_TIMESTAMP;
        RETURN NEW;
      END;
      $$ language 'plpgsql'
    `;

    await sql`
      CREATE TRIGGER IF NOT EXISTS update_messages_updated_at
        BEFORE UPDATE ON messages
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column()
    `;

    // Get table statistics
    const stats = await sql`
      SELECT
        COUNT(*) as total_messages,
        COUNT(DISTINCT name) as unique_authors,
        COUNT(DISTINCT mood) as unique_moods
      FROM messages
    `;

    const currentStats = stats[0] || { total_messages: 0, unique_authors: 0, unique_moods: 0 };

    return new Response(JSON.stringify({
      success: true,
      message: 'Database initialized successfully',
      setup: {
        tableCreated: true,
        indexesCreated: true,
        triggerCreated: true
      },
      statistics: currentStats,
      timestamp: new Date().toISOString()
    }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });
  } catch (error) {
    console.error('Error initializing database:', error);
    return new Response(JSON.stringify({
      success: false,
      error: 'Failed to initialize database',
      details: error.message,
      timestamp: new Date().toISOString()
    }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }
}

export async function OPTIONS() {
  return new Response(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}