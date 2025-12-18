import { sql, testConnection } from './db.js';

// CORS headers helper
function setCORSHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };
}

// Handle CORS preflight requests
export async function OPTIONS() {
  return new Response(null, {
    status: 200,
    headers: setCORSHeaders(),
  });
}

// GET - Fetch all records
export async function GET() {
  try {
    // Test connection first
    await testConnection();

    const records = await sql`
      SELECT id, name, content, mood, timestamp
      FROM messages
      ORDER BY timestamp DESC
      LIMIT 100
    `;

    return new Response(JSON.stringify({
      success: true,
      data: records,
      count: records.length
    }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        ...setCORSHeaders(),
      },
    });
  } catch (error) {
    console.error('Error fetching records:', error);
    return new Response(JSON.stringify({
      success: false,
      error: 'Failed to fetch records',
      details: error.message
    }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        ...setCORSHeaders(),
      },
    });
  }
}

// POST - Create new record
export async function POST(request) {
  try {
    const { name, content, mood } = await request.json();

    // Validate required fields
    if (!name || !content || !mood) {
      return new Response(JSON.stringify({
        success: false,
        error: 'Missing required fields',
        required: ['name', 'content', 'mood']
      }), {
        status: 400,
        headers: {
          'Content-Type': 'application/json',
          ...setCORSHeaders(),
        },
      });
    }

    // Sanitize input
    const sanitizedName = name.trim().substring(0, 255);
    const sanitizedContent = content.trim().substring(0, 1000);
    const sanitizedMood = mood.trim().substring(0, 50);

    // Insert new record
    const result = await sql`
      INSERT INTO messages (name, content, mood)
      VALUES (${sanitizedName}, ${sanitizedContent}, ${sanitizedMood})
      RETURNING id, name, content, mood, timestamp
    `;

    return new Response(JSON.stringify({
      success: true,
      data: result[0],
      message: 'Record created successfully'
    }), {
      status: 201,
      headers: {
        'Content-Type': 'application/json',
        ...setCORSHeaders(),
      },
    });
  } catch (error) {
    console.error('Error creating record:', error);
    return new Response(JSON.stringify({
      success: false,
      error: 'Failed to create record',
      details: error.message
    }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        ...setCORSHeaders(),
      },
    });
  }
}

// DELETE - Clear all records (admin function)
export async function DELETE() {
  try {
    const result = await sql`DELETE FROM messages`;

    return new Response(JSON.stringify({
      success: true,
      message: 'All records deleted successfully',
      deletedCount: result.rowCount || 0
    }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        ...setCORSHeaders(),
      },
    });
  } catch (error) {
    console.error('Error deleting records:', error);
    return new Response(JSON.stringify({
      success: false,
      error: 'Failed to delete records',
      details: error.message
    }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        ...setCORSHeaders(),
      },
    });
  }
}