-- CareAI Database - Initialization Script
-- This script runs when PostgreSQL container starts

-- Create database if not exists
SELECT 'CREATE DATABASE careai_dev'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'careai_dev')\gexec

-- Create user if not exists
DO $$
BEGIN
   IF NOT EXISTS (SELECT FROM pg_user WHERE usename = 'careai') THEN
      CREATE USER careai WITH PASSWORD 'careai_dev_password';
   END IF;
END
$$;

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE careai_dev TO careai;

-- Connect to the careai_dev database
\c careai_dev;

-- Grant schema privileges
GRANT ALL ON SCHEMA public TO careai;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO careai;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO careai;

-- Alter default privileges for future objects
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO careai;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO careai;

-- Create migration tracking table
CREATE TABLE IF NOT EXISTS schema_migrations (
    version VARCHAR(255) PRIMARY KEY,
    applied_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert initial migration record
INSERT INTO schema_migrations (version) VALUES ('001') ON CONFLICT (version) DO NOTHING; 