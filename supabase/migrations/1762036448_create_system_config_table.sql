-- Migration: create_system_config_table
-- Created at: 1762036448

-- Tabla para almacenar configuraciones del sistema
CREATE TABLE IF NOT EXISTS system_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  config_key TEXT UNIQUE NOT NULL,
  config_value JSONB NOT NULL,
  category TEXT NOT NULL, -- 'general', 'integrations', 'notifications', 'security'
  updated_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS para system_config
ALTER TABLE system_config ENABLE ROW LEVEL SECURITY;

-- Políticas: Solo usuarios autenticados pueden leer
CREATE POLICY "Usuarios autenticados pueden leer configuración"
  ON system_config FOR SELECT
  TO authenticated
  USING (true);

-- Solo admins pueden modificar (asumiendo que existe un campo role en profiles)
CREATE POLICY "Admins pueden insertar configuración"
  ON system_config FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Admins pueden actualizar configuración"
  ON system_config FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role = 'admin'
    )
  );

-- Índices
CREATE INDEX idx_system_config_key ON system_config(config_key);
CREATE INDEX idx_system_config_category ON system_config(category);

-- Insertar configuraciones por defecto
INSERT INTO system_config (config_key, config_value, category) VALUES
('general_settings', '{"company_name": "", "language": "es", "timezone": "America/Santiago", "currency": "USD"}'::jsonb, 'general'),
('navision_integration', '{"enabled": false, "endpoint": "", "apiKey": ""}'::jsonb, 'integrations'),
('office365_integration', '{"enabled": false, "clientId": "", "tenantId": ""}'::jsonb, 'integrations'),
('printers_integration', '{"enabled": false, "devices": []}'::jsonb, 'integrations'),
('notification_settings', '{"email_alerts": true, "sms_alerts": false, "low_stock": true, "expiry_warnings": true, "daily_reports": false}'::jsonb, 'notifications'),
('security_settings', '{"require_2fa": false, "password_expiry_days": 90, "min_password_length": 8, "session_timeout": 30}'::jsonb, 'security')
ON CONFLICT (config_key) DO NOTHING;;