-- Migration: enhance_navision_sync_tracking
-- Created at: 1762075443

-- Agregar campos de sincronización Navision a tabla products
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS navision_sync_status VARCHAR(20) DEFAULT 'pending',
ADD COLUMN IF NOT EXISTS navision_sync_error TEXT,
ADD COLUMN IF NOT EXISTS navision_last_sync TIMESTAMPTZ;

-- Actualizar tabla navison_sync_log para incluir detalles de errores y advertencias
ALTER TABLE navison_sync_log 
ADD COLUMN IF NOT EXISTS error_details JSONB,
ADD COLUMN IF NOT EXISTS warnings JSONB;

-- Crear índices para mejorar consultas de sincronización
CREATE INDEX IF NOT EXISTS idx_products_sync_status ON products(navision_sync_status);
CREATE INDEX IF NOT EXISTS idx_products_navision_last_sync ON products(navision_last_sync DESC);
CREATE INDEX IF NOT EXISTS idx_navison_sync_log_direction_status ON navison_sync_log(direction, status, completed_at DESC);

-- Comentarios para documentación
COMMENT ON COLUMN products.navision_sync_status IS 'Estado de sincronización con Navision: pending, synced, error';
COMMENT ON COLUMN products.navision_sync_error IS 'Mensaje de error si la sincronización falló';
COMMENT ON COLUMN products.navision_last_sync IS 'Fecha y hora de última sincronización exitosa con Navision';
COMMENT ON COLUMN navison_sync_log.error_details IS 'Detalles JSON de errores por registro durante la sincronización';
COMMENT ON COLUMN navison_sync_log.warnings IS 'Advertencias JSON generadas durante la sincronización';;