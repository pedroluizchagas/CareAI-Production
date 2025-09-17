-- Criar tabela de assinatures para integração com Stripe
CREATE TABLE subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    stripe_customer_id VARCHAR(255) UNIQUE NOT NULL, -- ID do customer no Stripe
    stripe_subscription_id VARCHAR(255) UNIQUE, -- ID da assinatura no Stripe
    plan_id VARCHAR(50) NOT NULL, -- free, pro, business
    status VARCHAR(50) NOT NULL DEFAULT 'inactive', -- active, inactive, past_due, canceled, trialing
    current_period_start TIMESTAMP,
    current_period_end TIMESTAMP,
    cancel_at_period_end BOOLEAN DEFAULT FALSE,
    canceled_at TIMESTAMP,
    trial_start TIMESTAMP,
    trial_end TIMESTAMP,
    metadata JSONB DEFAULT '{}', -- Dados extras do Stripe
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Constraints
    UNIQUE(user_id) -- Um usuário pode ter apenas uma assinatura ativa
);

-- Criar índices para performance
CREATE INDEX idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX idx_subscriptions_stripe_customer_id ON subscriptions(stripe_customer_id);
CREATE INDEX idx_subscriptions_stripe_subscription_id ON subscriptions(stripe_subscription_id);
CREATE INDEX idx_subscriptions_status ON subscriptions(status);
CREATE INDEX idx_subscriptions_plan_id ON subscriptions(plan_id);

-- Criar tabela de eventos de pagamento para auditoria
CREATE TABLE payment_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    subscription_id UUID REFERENCES subscriptions(id) ON DELETE CASCADE,
    stripe_event_id VARCHAR(255) UNIQUE NOT NULL, -- ID do evento no Stripe
    event_type VARCHAR(100) NOT NULL, -- checkout.session.completed, invoice.payment_succeeded, etc.
    event_data JSONB NOT NULL, -- Dados completos do evento
    processed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para payment_events
CREATE INDEX idx_payment_events_user_id ON payment_events(user_id);
CREATE INDEX idx_payment_events_subscription_id ON payment_events(subscription_id);
CREATE INDEX idx_payment_events_stripe_event_id ON payment_events(stripe_event_id);
CREATE INDEX idx_payment_events_event_type ON payment_events(event_type);
CREATE INDEX idx_payment_events_created_at ON payment_events(created_at);

-- Trigger para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_subscriptions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER trigger_subscriptions_updated_at
    BEFORE UPDATE ON subscriptions
    FOR EACH ROW
    EXECUTE FUNCTION update_subscriptions_updated_at();

-- Nota: Sem plano gratuito - usuários devem fazer assinatura do Plano Essential
-- ou utilizar período de trial de 7 dias

-- Comentários para documentação
COMMENT ON TABLE subscriptions IS 'Armazena informações das assinaturas dos usuários integradas com Stripe';
COMMENT ON COLUMN subscriptions.stripe_customer_id IS 'ID do customer no Stripe - único por usuário';
COMMENT ON COLUMN subscriptions.stripe_subscription_id IS 'ID da assinatura no Stripe - NULL para planos gratuitos';
COMMENT ON COLUMN subscriptions.plan_id IS 'Identificador do plano: essential (único plano disponível)';
COMMENT ON COLUMN subscriptions.status IS 'Status da assinatura: active, inactive, past_due, canceled, trialing';
COMMENT ON COLUMN subscriptions.cancel_at_period_end IS 'Se a assinatura deve ser cancelada no final do período atual';
COMMENT ON COLUMN subscriptions.metadata IS 'Dados adicionais do Stripe em formato JSON';

COMMENT ON TABLE payment_events IS 'Log de eventos de pagamento do Stripe para auditoria';
COMMENT ON COLUMN payment_events.stripe_event_id IS 'ID único do evento no Stripe para evitar duplicação';
COMMENT ON COLUMN payment_events.event_type IS 'Tipo do evento do Stripe (webhook)';
COMMENT ON COLUMN payment_events.event_data IS 'Dados completos do evento em JSON para debug'; 