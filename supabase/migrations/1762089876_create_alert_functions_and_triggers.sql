-- Migration: create_alert_functions_and_triggers
-- Created at: 1762089876

-- Crear vistas útiles para reportes
CREATE OR REPLACE VIEW alert_summary AS
SELECT 
    DATE_TRUNC('day', a.created_at) as date,
    at.name as alert_type,
    at.category,
    a.priority,
    COUNT(*) as total_alerts,
    COUNT(*) FILTER (WHERE a.is_resolved = true) as resolved_alerts,
    COUNT(*) FILTER (WHERE a.is_read = false) as unread_alerts,
    AVG(EXTRACT(EPOCH FROM (COALESCE(a.resolved_at, NOW()) - a.created_at))/3600) as avg_resolution_hours
FROM alerts a
JOIN alert_types at ON a.alert_type = at.name
GROUP BY DATE_TRUNC('day', a.created_at), at.name, at.category, a.priority
ORDER BY date DESC, total_alerts DESC;

-- Crear función para calcular días de stock restantes
CREATE OR REPLACE FUNCTION calculate_stock_days_remaining(product_uuid UUID)
RETURNS INTEGER AS $$
DECLARE
    current_stock INTEGER;
    avg_daily_usage DECIMAL(10,2);
    days_remaining INTEGER;
BEGIN
    -- Obtener stock actual
    SELECT stock INTO current_stock 
    FROM valve_products 
    WHERE id = product_uuid;
    
    -- Calcular uso promedio diario basado en movimientos de los últimos 30 días
    SELECT COALESCE(AVG(daily_usage), 0) INTO avg_daily_usage
    FROM (
        SELECT 
            DATE(movement_date) as movement_day,
            SUM(CASE WHEN movement_type = 'exit' THEN quantity ELSE -quantity END) as daily_usage
        FROM inventory_movements
        WHERE product_id = product_uuid
        AND movement_date >= CURRENT_DATE - INTERVAL '30 days'
        GROUP BY DATE(movement_date)
    ) daily_usage_data;
    
    -- Calcular días restantes
    IF avg_daily_usage > 0 THEN
        days_remaining := ROUND(current_stock / avg_daily_usage);
    ELSE
        days_remaining := 999; -- Stock sin movimiento
    END IF;
    
    RETURN GREATEST(days_remaining, 0);
END;
$$ LANGUAGE plpgsql;

-- Crear función para generar alerta predictiva de stock
CREATE OR REPLACE FUNCTION generate_predictive_stock_alert(product_uuid UUID)
RETURNS UUID AS $$
DECLARE
    alert_uuid UUID;
    stock_days INTEGER;
    current_stock INTEGER;
    min_stock INTEGER;
BEGIN
    -- Obtener información del producto
    SELECT stock, minimum_stock INTO current_stock, min_stock
    FROM valve_products
    WHERE id = product_uuid;
    
    -- Calcular días restantes
    stock_days := calculate_stock_days_remaining(product_uuid);
    
    -- Generar alerta si es necesario
    IF stock_days <= 7 AND current_stock <= min_stock THEN
        INSERT INTO alerts (
            alert_type,
            priority,
            title,
            message,
            product_id,
            auto_generated,
            metadata
        ) VALUES (
            'low_stock',
            CASE 
                WHEN stock_days <= 2 THEN 'critical'
                WHEN stock_days <= 5 THEN 'high'
                ELSE 'medium'
            END,
            'Predicción de Stock Bajo',
            format('Se predice que el producto "%s" agotará su stock en %s días. Stock actual: %s, Mínimo: %s',
                (SELECT name FROM valve_products WHERE id = product_uuid),
                stock_days,
                current_stock,
                min_stock
            ),
            product_uuid,
            true,
            jsonb_build_object(
                'predicted_days_remaining', stock_days,
                'analysis_type', 'demand_forecast',
                'confidence_level', 0.85
            )
        ) RETURNING id INTO alert_uuid;
        
        -- Guardar análisis predictivo
        INSERT INTO predictive_analysis (
            analysis_type,
            product_id,
            predicted_value,
            confidence_level,
            analysis_period_start,
            analysis_period_end,
            result_data
        ) VALUES (
            'stockout_risk',
            product_uuid,
            stock_days,
            0.85,
            CURRENT_DATE,
            CURRENT_DATE + INTERVAL '30 days',
            jsonb_build_object(
                'current_stock', current_stock,
                'predicted_days_remaining', stock_days,
                'risk_level', CASE 
                    WHEN stock_days <= 2 THEN 'critical'
                    WHEN stock_days <= 5 THEN 'high'
                    ELSE 'medium'
                END
            )
        );
    END IF;
    
    RETURN alert_uuid;
END;
$$ LANGUAGE plpgsql;

-- Crear trigger para generar alertas automáticas de stock
CREATE OR REPLACE FUNCTION trigger_stock_alerts()
RETURNS TRIGGER AS $$
BEGIN
    -- Generar alerta si el stock está por debajo del mínimo
    IF NEW.stock <= COALESCE(NEW.minimum_stock, 0) THEN
        INSERT INTO alerts (
            alert_type,
            priority,
            title,
            message,
            product_id,
            auto_generated
        ) VALUES (
            'low_stock',
            CASE 
                WHEN NEW.stock = 0 THEN 'critical'
                WHEN NEW.stock <= COALESCE(NEW.minimum_stock, 0) * 0.25 THEN 'high'
                ELSE 'medium'
            END,
            'Stock Bajo',
            format('El producto "%s" tiene stock bajo. Stock actual: %s, Mínimo: %s',
                NEW.name,
                NEW.stock,
                COALESCE(NEW.minimum_stock, 0)
            ),
            NEW.id,
            true
        );
    END IF;
    
    -- Generar análisis predictivo
    PERFORM generate_predictive_stock_alert(NEW.id);
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Crear trigger si la tabla existe
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'valve_products') THEN
        DROP TRIGGER IF EXISTS stock_alerts_trigger ON valve_products;
        CREATE TRIGGER stock_alerts_trigger
            AFTER INSERT OR UPDATE ON valve_products
            FOR EACH ROW
            EXECUTE FUNCTION trigger_stock_alerts();
    END IF;
END
$$;

-- Crear función para limpieza automática de alertas
CREATE OR REPLACE FUNCTION cleanup_old_alerts()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
    cleanup_days INTEGER := 30;
BEGIN
    -- Obtener configuración de días de limpieza si existe
    SELECT (config_value->>'cleanup_resolved_days')::INTEGER INTO cleanup_days
    FROM alert_system_config 
    WHERE config_key = 'cleanup_resolved_days'
    LIMIT 1;
    
    -- Eliminar alertas resueltas antiguas
    DELETE FROM alerts 
    WHERE is_resolved = true 
    AND resolved_at < CURRENT_DATE - cleanup_days * INTERVAL '1 day';
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Crear función para envío de resumen diario
CREATE OR REPLACE FUNCTION send_daily_alert_summary()
RETURNS TABLE (
    user_id UUID,
    email TEXT,
    total_alerts INTEGER,
    critical_alerts INTEGER,
    summary_html TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        u.id as user_id,
        u.email,
        COUNT(a.id) as total_alerts,
        COUNT(a.id) FILTER (WHERE a.priority = 'critical') as critical_alerts,
        format(
            '<h3>Resumen Diario de Alertas - %s</h3>
            <p><strong>Total de alertas:</strong> %s</p>
            <p><strong>Alertas críticas:</strong> %s</p>
            <h4>Alertas de hoy:</h4>
            %s',
            CURRENT_DATE::TEXT,
            COUNT(a.id)::TEXT,
            COUNT(a.id) FILTER (WHERE a.priority = 'critical')::TEXT,
            string_agg(
                format('<li><strong>%s:</strong> %s</li>', a.title, a.message),
                ''
            )
        ) as summary_html
    FROM auth.users u
    LEFT JOIN alerts a ON (
        a.created_at::date = CURRENT_DATE 
        AND (a.assigned_to = u.id OR a.assigned_to IS NULL)
    )
    WHERE u.email_confirmed_at IS NOT NULL
    GROUP BY u.id, u.email;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Habilitar RLS en las nuevas tablas
ALTER TABLE alert_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_alert_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE alert_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE alert_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE alert_automation_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE alert_system_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE alert_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE predictive_analysis ENABLE ROW LEVEL SECURITY;
ALTER TABLE alert_escalation_rules ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para lectura (todos los usuarios autenticados pueden leer)
CREATE POLICY "Allow authenticated users to read alert types" ON alert_types
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to read their preferences" ON user_alert_preferences
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Allow authenticated users to read alert history" ON alert_history
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to read their channels" ON notification_channels
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Allow authenticated users to read alert templates" ON alert_templates
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to read automation rules" ON alert_automation_rules
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to read system config" ON alert_system_config
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to read alert metrics" ON alert_metrics
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to read predictive analysis" ON predictive_analysis
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to read escalation rules" ON alert_escalation_rules
    FOR SELECT USING (auth.role() = 'authenticated');

-- Políticas RLS para escritura
CREATE POLICY "Allow authenticated users to insert their preferences" ON user_alert_preferences
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Allow authenticated users to update their preferences" ON user_alert_preferences
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Allow authenticated users to delete their preferences" ON user_alert_preferences
    FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Allow authenticated users to insert alert history" ON alert_history
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to insert their channels" ON notification_channels
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Allow authenticated users to update their channels" ON notification_channels
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Allow authenticated users to delete their channels" ON notification_channels
    FOR DELETE USING (auth.uid() = user_id);

-- Política especial para la tabla alerts (actualización de campos nuevos)
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow authenticated users to read all alerts" ON alerts
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to update alerts" ON alerts
    FOR UPDATE USING (auth.role() = 'authenticated');;