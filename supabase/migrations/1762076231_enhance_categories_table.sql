-- Migration: enhance_categories_table
-- Created at: 1762076231

-- Mejorar tabla categories con campos adicionales
ALTER TABLE categories 
ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;

-- Crear índices para mejorar rendimiento
CREATE INDEX IF NOT EXISTS idx_categories_parent_id ON categories(parent_id);
CREATE INDEX IF NOT EXISTS idx_categories_display_order ON categories(display_order);
CREATE INDEX IF NOT EXISTS idx_warehouse_zones_warehouse_type ON warehouse_zones(warehouse_type);
CREATE INDEX IF NOT EXISTS idx_product_qr_codes_product_id ON product_qr_codes(product_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id_read ON notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_generated_reports_report_type ON generated_reports(report_type, created_at DESC);

-- Insertar datos iniciales para warehouse_zones
INSERT INTO warehouse_zones (zone_code, zone_name, description, warehouse_type, capacity, x_position, y_position, width, height, color) VALUES
('A1', 'Zona A1 - Válvulas de Compuerta', 'Área principal para válvulas de compuerta', 'principal', 200, 50, 50, 150, 100, '#3B82F6'),
('A2', 'Zona A2 - Válvulas de Globo', 'Área para válvulas de globo y control', 'principal', 150, 220, 50, 150, 100, '#10B981'),
('B1', 'Zona B1 - Válvulas de Bola', 'Área para válvulas de bola y check', 'principal', 180, 50, 170, 150, 100, '#F59E0B'),
('B2', 'Zona B2 - Válvulas Especializadas', 'Área para válvulas especializadas', 'principal', 100, 220, 170, 150, 100, '#EF4444'),
('C1', 'Zona C1 - Repuestos', 'Área de repuestos y accesorios', 'secundario', 300, 400, 50, 150, 100, '#8B5CF6'),
('C2', 'Zona C2 - Instrumentación', 'Área de instrumentación y sensores', 'secundario', 120, 400, 170, 150, 100, '#EC4899'),
('D1', 'Zona D1 - Showroom', 'Sala de exhibición de productos', 'showroom', 50, 50, 300, 320, 80, '#06B6D4')
ON CONFLICT (zone_code) DO NOTHING;

-- Comentarios para documentación
COMMENT ON TABLE warehouse_zones IS 'Zonas del almacén con coordenadas para visualización en mapa 2D';
COMMENT ON TABLE product_qr_codes IS 'Códigos QR y de barras generados para productos siguiendo ISO/IEC 18004';
COMMENT ON TABLE notifications IS 'Sistema de notificaciones push para usuarios con prioridades';
COMMENT ON TABLE generated_reports IS 'Historial completo de reportes generados con metadata';;