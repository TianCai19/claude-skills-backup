-- Database Migration Templates for Vercel + Neon Applications
-- Use these templates for common database migrations and updates

-- =============================================================================
-- Migration 001: Create basic messages table
-- =============================================================================

-- Use this for initial setup (also in init-db.js endpoint)
CREATE TABLE IF NOT EXISTS messages (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    mood VARCHAR(50) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create performance indexes
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_mood ON messages (mood);
CREATE INDEX IF NOT EXISTS idx_messages_name ON messages (name);

-- =============================================================================
-- Migration 002: Add user authentication (if needed)
-- =============================================================================

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    avatar_url VARCHAR(500),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Update messages table to reference users
ALTER TABLE messages
ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES users(id) ON DELETE SET NULL;

-- Create user index
CREATE INDEX IF NOT EXISTS idx_messages_user_id ON messages (user_id);

-- =============================================================================
-- Migration 003: Add message reactions/likes (social features)
-- =============================================================================

-- Reactions table
CREATE TABLE IF NOT EXISTS reactions (
    id SERIAL PRIMARY KEY,
    message_id INTEGER REFERENCES messages(id) ON DELETE CASCADE,
    reaction_type VARCHAR(20) NOT NULL, -- 'like', 'love', 'laugh', 'wow', 'sad', 'angry'
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(message_id, user_id, reaction_type)
);

-- Create reaction indexes
CREATE INDEX IF NOT EXISTS idx_reactions_message_id ON reactions (message_id);
CREATE INDEX IF NOT EXISTS idx_reactions_type ON reactions (reaction_type);

-- =============================================================================
-- Migration 004: Add message categories/tags
-- =============================================================================

-- Categories table
CREATE TABLE IF NOT EXISTS categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    color VARCHAR(7), -- Hex color code
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Message categories junction table
CREATE TABLE IF NOT EXISTS message_categories (
    message_id INTEGER REFERENCES messages(id) ON DELETE CASCADE,
    category_id INTEGER REFERENCES categories(id) ON DELETE CASCADE,
    PRIMARY KEY (message_id, category_id)
);

-- =============================================================================
-- Migration 005: Add message editing history
-- =============================================================================

-- Message history table
CREATE TABLE IF NOT EXISTS message_history (
    id SERIAL PRIMARY KEY,
    message_id INTEGER REFERENCES messages(id) ON DELETE CASCADE,
    old_content TEXT NOT NULL,
    new_content TEXT NOT NULL,
    edited_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    edited_by INTEGER REFERENCES users(id)
);

-- Create history index
CREATE INDEX IF NOT EXISTS idx_message_history_message_id ON message_history (message_id);

-- =============================================================================
-- Migration 006: Add message threading/replies
-- =============================================================================

-- Update messages table to support threading
ALTER TABLE messages
ADD COLUMN IF NOT EXISTS parent_id INTEGER REFERENCES messages(id) ON DELETE CASCADE;

-- Create parent_id index for threading
CREATE INDEX IF NOT EXISTS idx_messages_parent_id ON messages (parent_id);

-- Add root_path for efficient thread queries
ALTER TABLE messages
ADD COLUMN IF NOT EXISTS root_path INTEGER;

-- =============================================================================
-- Migration 007: Add message analytics
-- =============================================================================

-- Message views table
CREATE TABLE IF NOT EXISTS message_views (
    id SERIAL PRIMARY KEY,
    message_id INTEGER REFERENCES messages(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    viewed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(message_id, user_id)
);

-- Create views index
CREATE INDEX IF NOT EXISTS idx_message_views_message_id ON message_views (message_id);

-- =============================================================================
-- Migration 008: Add full-text search
-- =============================================================================

-- Add search vector for full-text search
ALTER TABLE messages
ADD COLUMN IF NOT EXISTS search_vector tsvector;

-- Create function to update search vector
CREATE OR REPLACE FUNCTION update_message_search_vector()
RETURNS TRIGGER AS $$
BEGIN
    NEW.search_vector :=
        setweight(to_tsvector('english', COALESCE(NEW.name, '')), 'A') ||
        setweight(to_tsvector('english', COALESCE(NEW.content, '')), 'B') ||
        setweight(to_tsvector('english', COALESCE(NEW.mood, '')), 'C');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for automatic search vector updates
CREATE TRIGGER IF NOT EXISTS update_message_search_vector_trigger
    BEFORE INSERT OR UPDATE ON messages
    FOR EACH ROW
    EXECUTE FUNCTION update_message_search_vector();

-- Create GIN index for fast full-text search
CREATE INDEX IF NOT EXISTS idx_messages_search_vector ON messages USING GIN (search_vector);

-- =============================================================================
-- Migration 009: Add soft delete functionality
-- =============================================================================

-- Add deleted_at column for soft deletes
ALTER TABLE messages
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;

-- Create index for soft deletes
CREATE INDEX IF NOT EXISTS idx_messages_deleted_at ON messages (deleted_at);

-- Create view for active messages (non-deleted)
CREATE OR REPLACE VIEW active_messages AS
SELECT * FROM messages
WHERE deleted_at IS NULL;

-- =============================================================================
-- Common Utility Functions
-- =============================================================================

-- Function to get message statistics
CREATE OR REPLACE FUNCTION get_message_statistics()
RETURNS TABLE (
    total_messages BIGINT,
    messages_last_24h BIGINT,
    messages_last_week BIGINT,
    top_mood VARCHAR(50),
    unique_authors BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        COUNT(*) as total_messages,
        COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '24 hours') as messages_last_24h,
        COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '7 days') as messages_last_week,
        (SELECT mood FROM messages GROUP BY mood ORDER BY COUNT(*) DESC LIMIT 1) as top_mood,
        COUNT(DISTINCT name) as unique_authors
    FROM messages
    WHERE deleted_at IS NULL;
END;
$$ LANGUAGE plpgsql;

-- Function to clean up old data (maintenance)
CREATE OR REPLACE FUNCTION cleanup_old_data(days_to_keep INTEGER DEFAULT 365)
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM messages
    WHERE created_at < NOW() - INTERVAL '1 day' * days_to_keep
      AND deleted_at IS NOT NULL;

    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- =============================================================================
-- Example Migration Scripts
-- =============================================================================

-- To run a specific migration, create an API endpoint like this:
/*
export async function POST(request) {
    const { migration_id } = await request.json();

    try {
        const migration_file = `migrations/${migration_id}.sql`;
        const sql = await fs.readFile(migration_file, 'utf8');
        await sql.query(sql);

        return new Response(JSON.stringify({
            success: true,
            message: `Migration ${migration_id} completed`
        }));
    } catch (error) {
        return new Response(JSON.stringify({
            success: false,
            error: error.message
        }), { status: 500 });
    }
}
*/