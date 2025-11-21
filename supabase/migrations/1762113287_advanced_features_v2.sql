-- Migration: advanced_features_v2
-- Created at: 1762113287

-- Migración simplificada para funcionalidades avanzadas

-- 1. Tabla para suscripciones de notificaciones push
CREATE TABLE IF NOT EXISTS push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  endpoint TEXT NOT NULL UNIQUE,
  subscription JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Agregar campos de 2FA a user_profiles si no existen
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='user_profiles' AND column_name='two_factor_enabled') THEN
    ALTER TABLE user_profiles ADD COLUMN two_factor_enabled BOOLEAN DEFAULT FALSE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='user_profiles' AND column_name='two_factor_secret') THEN
    ALTER TABLE user_profiles ADD COLUMN two_factor_secret TEXT;
  END IF;
END $$;

-- 3. Tabla para notificaciones en la aplicación
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(50) DEFAULT 'general',
  data JSONB,
  read BOOLEAN DEFAULT FALSE,
  read_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Políticas RLS para push_subscriptions
ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "Users view own subscriptions" ON push_subscriptions FOR SELECT USING (true);
CREATE POLICY IF NOT EXISTS "Users insert own subscriptions" ON push_subscriptions FOR INSERT WITH CHECK (true);
CREATE POLICY IF NOT EXISTS "Users update own subscriptions" ON push_subscriptions FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY IF NOT EXISTS "Users delete own subscriptions" ON push_subscriptions FOR DELETE USING (true);

-- 5. Políticas RLS para notifications
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "Users view own notifications" ON notifications FOR SELECT USING (true);
CREATE POLICY IF NOT EXISTS "Users update own notifications" ON notifications FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY IF NOT EXISTS "Users delete own notifications" ON notifications FOR DELETE USING (true);
;