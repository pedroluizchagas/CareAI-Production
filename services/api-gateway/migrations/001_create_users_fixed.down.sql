-- CareAI - Rollback Users Table Migration
-- Version: 001_fixed rollback

-- Drop triggers
DROP TRIGGER IF EXISTS update_users_updated_at ON users;
DROP TRIGGER IF EXISTS update_rate_limits_updated_at ON rate_limits;

-- Drop functions
DROP FUNCTION IF EXISTS update_updated_at_column();
DROP FUNCTION IF EXISTS clean_expired_sessions();
DROP FUNCTION IF EXISTS clean_expired_rate_limits();

-- Drop indexes
DROP INDEX IF EXISTS idx_users_email;
DROP INDEX IF EXISTS idx_users_created_at;
DROP INDEX IF EXISTS idx_users_email_verified;
DROP INDEX IF EXISTS idx_user_sessions_user_id;
DROP INDEX IF EXISTS idx_user_sessions_token_hash;
DROP INDEX IF EXISTS idx_user_sessions_expires_at;
DROP INDEX IF EXISTS idx_rate_limits_key;
DROP INDEX IF EXISTS idx_rate_limits_blocked_until;

-- Drop tables
DROP TABLE IF EXISTS rate_limits;
DROP TABLE IF EXISTS user_sessions;
DROP TABLE IF EXISTS users;
