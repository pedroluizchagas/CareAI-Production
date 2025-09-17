-- Create settings table
CREATE TABLE IF NOT EXISTS settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    notifications JSONB NOT NULL DEFAULT '{}'::jsonb,
    appearance JSONB NOT NULL DEFAULT '{}'::jsonb,
    privacy JSONB NOT NULL DEFAULT '{}'::jsonb,
    general JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_settings_user_id ON settings(user_id);
CREATE INDEX IF NOT EXISTS idx_settings_created_at ON settings(created_at);

-- Create GIN indexes for JSONB fields for better querying
CREATE INDEX IF NOT EXISTS idx_settings_notifications ON settings USING GIN(notifications);
CREATE INDEX IF NOT EXISTS idx_settings_appearance ON settings USING GIN(appearance);
CREATE INDEX IF NOT EXISTS idx_settings_privacy ON settings USING GIN(privacy);
CREATE INDEX IF NOT EXISTS idx_settings_general ON settings USING GIN(general);

-- Create trigger to automatically update updated_at
CREATE TRIGGER update_settings_updated_at 
    BEFORE UPDATE ON settings 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Insert default settings for existing users
INSERT INTO settings (user_id, notifications, appearance, privacy, general)
SELECT 
    id,
    '{
        "tasks": true,
        "events": true,
        "goals": true,
        "finances": false,
        "email": true,
        "push": true
    }'::jsonb,
    '{
        "theme": "dark",
        "language": "pt-BR",
        "compactMode": false,
        "animationsEnabled": true
    }'::jsonb,
    '{
        "profileVisible": true,
        "dataSharing": false,
        "analytics": true
    }'::jsonb,
    '{
        "autoSave": true,
        "backupEnabled": true,
        "currency": "BRL",
        "dateFormat": "DD/MM/YYYY",
        "timeFormat": "24h"
    }'::jsonb
FROM users
WHERE id NOT IN (SELECT user_id FROM settings); 