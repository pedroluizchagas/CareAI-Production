-- Rollback da migração de assinaturas

-- Remover triggers
DROP TRIGGER IF EXISTS trigger_subscriptions_updated_at ON subscriptions;
DROP FUNCTION IF EXISTS update_subscriptions_updated_at();

-- Remover tabelas (ordem importante devido às foreign keys)
DROP TABLE IF EXISTS payment_events;
DROP TABLE IF EXISTS subscriptions; 