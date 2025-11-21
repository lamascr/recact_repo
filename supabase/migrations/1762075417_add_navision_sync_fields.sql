-- Migration: add_navision_sync_fields
-- Created at: 1762075417

-- Agregar campos de sincronización Navision a tabla products
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS navision_sync_status VARCHAR(20) DEFAULT 'pending',
ADD COLUMN IF NOT EXISTS navision_sync_error TEXT,
ADD COLUMN IF NOT EXISTS navision_last_sync TIMESTAMPTZ;

-- Actualizar tabla sync_logs para incluir detalles de errores y advertencias
ALTER TABLE sync_logs 
ADD COLUMN IF NOT EXISTS error_details JSONB,
ADD COLUMN IF NOT EXISTS warnings JSONB;

-- Crear índice para mejorar consultas de sincronización
CREATE INDEX IF NOT EXISTS idx_products_sync_status ON products(navision_sync_status);
CREATE INDEX IF NOT EXISTS idx_sync_logs_direction_status ON sync_logs(direction, status, completed_at DESC);

-- Comentarios para documentación
COMMENT ON COLUMN products.navision_sync_status IS 'Estado de sincronización con Navision: pending, synced, error';
COMMENT ON COLUMN products.navision_sync_error IS 'Mensaje de error si la sincronización falló';
COMMENT ON COLUMN products.navision_last_sync IS 'Fecha y hora de última sincronización exitosa con Navision';
COMMENT ON COLUMN sync_logs.error_details IS 'Detalles JSON de errores por registro durante la sincronización';
COMMENT ON COLUMN sync_logs.warnings IS 'Advertencias JSON generadas durante la sincronización';;