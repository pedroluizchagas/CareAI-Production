-- CareAI Database - Rollback Migration 001
-- Description: Rollback initial schema migration

-- Drop triggers
DROP TRIGGER IF EXISTS update_users_updated_at ON users;
DROP TRIGGER IF EXISTS update_user_auth_updated_at ON user_auth;
DROP TRIGGER IF EXISTS update_tasks_updated_at ON tasks;
DROP TRIGGER IF EXISTS update_notes_updated_at ON notes;
DROP TRIGGER IF EXISTS update_chat_conversations_updated_at ON chat_conversations;
DROP TRIGGER IF EXISTS update_user_preferences_updated_at ON user_preferences;

-- Drop function
DROP FUNCTION IF EXISTS update_updated_at_column();

-- Drop tables (in reverse dependency order)
DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS user_preferences;
DROP TABLE IF EXISTS chat_messages;
DROP TABLE IF EXISTS chat_conversations;
DROP TABLE IF EXISTS notes;
DROP TABLE IF EXISTS tasks;
DROP TABLE IF EXISTS user_sessions;
DROP TABLE IF EXISTS user_auth;
DROP TABLE IF EXISTS users;

-- Drop custom types
DROP TYPE IF EXISTS message_type;
DROP TYPE IF EXISTS user_status;
DROP TYPE IF EXISTS task_priority;
DROP TYPE IF EXISTS task_status;

-- Note: Extensions are not dropped as they might be used by other applications 