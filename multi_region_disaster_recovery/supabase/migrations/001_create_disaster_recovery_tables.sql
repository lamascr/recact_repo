-- Disaster Recovery Multi-Region - Database Schema
-- Creado: 2025-01-01
-- Propósito: Tablas para el sistema de disaster recovery

-- Habilitar extensiones necesarias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ===========================================
-- TABLA: disaster_events
-- ===========================================
-- Registra todos los eventos de disaster/incidentes

CREATE TABLE IF NOT EXISTS disaster_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    region VARCHAR(50) NOT NULL,
    severity VARCHAR(20) NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    event_type VARCHAR(100) NOT NULL,
    affected_services TEXT[] NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'detected' CHECK (status IN ('detected', 'investigating', 'confirmed', 'resolved', 'failed')),
    auto_failover BOOLEAN DEFAULT false,
    metrics JSONB,
    resolved_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    -- Constraints adicionales
    CONSTRAINT valid_region CHECK (region IN ('us-east-1', 'us-west-2', 'eastus', 'westus2', 'us-central1', 'europe-west1')),
    CONSTRAINT valid_event_type CHECK (event_type IN (
        'database_outage', 'storage_failure', 'network_issue', 'compute_failure',
        'security_breach', 'data_corruption', 'manual_trigger', 'planned_maintenance',
        'monitoring_alert', 'performance_degradation', 'replication_failure'
    ))
);

-- Índices para optimización
CREATE INDEX IF NOT EXISTS idx_disaster_events_timestamp ON disaster_events(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_disaster_events_region ON disaster_events(region);
CREATE INDEX IF NOT EXISTS idx_disaster_events_severity ON disaster_events(severity);
CREATE INDEX IF NOT EXISTS idx_disaster_events_status ON disaster_events(status);
CREATE INDEX IF NOT EXISTS idx_disaster_events_active ON disaster_events(status) WHERE status != 'resolved';

-- Trigger para actualizar updated_at
CREATE OR REPLACE FUNCTION update_disaster_events_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER trigger_update_disaster_events_updated_at
    BEFORE UPDATE ON disaster_events
    FOR EACH ROW
    EXECUTE FUNCTION update_disaster_events_updated_at();

-- ===========================================
-- TABLA: failover_plans
-- ===========================================
-- Almacena planes de failover y su ejecución

CREATE TABLE IF NOT EXISTS failover_plans (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    source_region VARCHAR(50) NOT NULL,
    target_region VARCHAR(50) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'failed', 'rolled_back')),
    estimated_rto INTEGER NOT NULL, -- en minutos
    actual_rto INTEGER, -- en minutos
    affected_users INTEGER DEFAULT 0,
    reason VARCHAR(255),
    priority VARCHAR(20) DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'critical')),
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_by VARCHAR(100),
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    -- Constraints
    CONSTRAINT valid_source_target_regions CHECK (source_region != target_region),
    CONSTRAINT valid_regions_check CHECK (
        source_region IN ('us-east-1', 'us-west-2', 'eastus', 'us-central1') AND
        target_region IN ('us-east-1', 'us-west-2', 'eastus', 'us-central1')
    )
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_failover_plans_source_region ON failover_plans(source_region);
CREATE INDEX IF NOT EXISTS idx_failover_plans_target_region ON failover_plans(target_region);
CREATE INDEX IF NOT EXISTS idx_failover_plans_status ON failover_plans(status);
CREATE INDEX IF NOT EXISTS idx_failover_plans_started_at ON failover_plans(started_at DESC);
CREATE INDEX IF NOT EXISTS idx_failover_plans_active ON failover_plans(status) WHERE status IN ('pending', 'in_progress');

-- Trigger para actualizar updated_at
CREATE OR REPLACE FUNCTION update_failover_plans_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER trigger_update_failover_plans_updated_at
    BEFORE UPDATE ON failover_plans
    FOR EACH ROW
    EXECUTE FUNCTION update_failover_plans_updated_at();

-- ===========================================
-- TABLA: failover_steps
-- ===========================================
-- Pasos individuales de los planes de failover

CREATE TABLE IF NOT EXISTS failover_steps (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    plan_id UUID NOT NULL REFERENCES failover_plans(id) ON DELETE CASCADE,
    step_order INTEGER NOT NULL,
    service VARCHAR(50) NOT NULL,
    action VARCHAR(20) NOT NULL CHECK (action IN ('stop', 'start', 'switch', 'wait', 'verify', 'rollback')),
    target_region VARCHAR(50) NOT NULL,
    parameters JSONB,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'failed', 'skipped')),
    timeout INTEGER DEFAULT 300, -- segundos
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    result JSONB,
    error_message TEXT,
    retry_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    -- Constraints
    CONSTRAINT valid_service CHECK (service IN ('database', 'storage', 'compute', 'network', 'routing', 'system')),
    CONSTRAINT valid_target_region CHECK (target_region IN ('us-east-1', 'us-west-2', 'eastus', 'us-central1'))
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_failover_steps_plan_id ON failover_steps(plan_id);
CREATE INDEX IF NOT EXISTS idx_failover_steps_step_order ON failover_steps(plan_id, step_order);
CREATE INDEX IF NOT EXISTS idx_failover_steps_status ON failover_steps(status);
CREATE INDEX IF NOT EXISTS idx_failover_steps_active ON failover_steps(status) WHERE status IN ('pending', 'in_progress');

-- Trigger para actualizar updated_at
CREATE OR REPLACE FUNCTION update_failover_steps_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER trigger_update_failover_steps_updated_at
    BEFORE UPDATE ON failover_steps
    FOR EACH ROW
    EXECUTE FUNCTION update_failover_steps_updated_at();

-- ===========================================
-- TABLA: communication_stakeholders
-- ===========================================
-- Personas y sistemas que deben ser notificados

CREATE TABLE IF NOT EXISTS communication_stakeholders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    role VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(50),
    slack_user VARCHAR(100),
    teams_user VARCHAR(100),
    escalation_level INTEGER NOT NULL CHECK (escalation_level BETWEEN 1 AND 10),
    timezone VARCHAR(50) DEFAULT 'UTC',
    notification_preferences JSONB DEFAULT '{"email": true, "sms": false, "slack": true, "phone": false, "teams": false}',
    is_active BOOLEAN DEFAULT true,
    last_notified_at TIMESTAMP WITH TIME ZONE,
    created_by VARCHAR(100),
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    -- Constraints
    CONSTRAINT unique_email_per_stakeholder UNIQUE(email),
    CONSTRAINT valid_role CHECK (role IN (
        'emergency_responder', 'database_admin', 'system_admin', 'network_admin',
        'security_admin', 'engineering_manager', 'operations_manager', 'cto',
        'business_stakeholder', 'customer_support', 'vendor_contact'
    ))
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_stakeholders_escalation_level ON communication_stakeholders(escalation_level);
CREATE INDEX IF NOT EXISTS idx_stakeholders_active ON communication_stakeholders(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_stakeholders_email ON communication_stakeholders(email);
CREATE INDEX IF NOT EXISTS idx_stakeholders_last_notified ON communication_stakeholders(last_notified_at DESC);

-- Trigger para actualizar updated_at
CREATE OR REPLACE FUNCTION update_stakeholders_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER trigger_update_stakeholders_updated_at
    BEFORE UPDATE ON communication_stakeholders
    FOR EACH ROW
    EXECUTE FUNCTION update_stakeholders_updated_at();

-- ===========================================
-- TABLA: communication_events
-- ===========================================
-- Eventos de comunicación enviados durante crisis

CREATE TABLE IF NOT EXISTS communication_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    event_type VARCHAR(100) NOT NULL,
    severity VARCHAR(20) NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    affected_regions TEXT[] NOT NULL,
    affected_services TEXT[] NOT NULL,
    estimated_resolution TIMESTAMP WITH TIME ZONE,
    plan_id UUID REFERENCES failover_plans(id),
    status VARCHAR(20) NOT NULL DEFAULT 'sent' CHECK (status IN ('draft', 'sent', 'delivered', 'failed', 'acknowledged', 'resolved')),
    acknowledged_at TIMESTAMP WITH TIME ZONE,
    escalated_at TIMESTAMP WITH TIME ZONE,
    escalation_reason TEXT,
    escalated_stakeholders UUID[],
    last_update_message TEXT,
    next_update_time TIMESTAMP WITH TIME ZONE,
    created_by VARCHAR(100),
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    -- Constraints
    CONSTRAINT valid_event_type_communication CHECK (event_type IN (
        'disaster_detected', 'failover_initiated', 'failover_completed', 'failover_failed',
        'system_recovered', 'rollback_completed', 'status_update', 'resolution_announcement',
        'escalation_notice', 'test_notification', 'drill_notification'
    ))
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_communication_events_timestamp ON communication_events(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_communication_events_event_type ON communication_events(event_type);
CREATE INDEX IF NOT EXISTS idx_communication_events_severity ON communication_events(severity);
CREATE INDEX IF NOT EXISTS idx_communication_events_plan_id ON communication_events(plan_id);
CREATE INDEX IF NOT EXISTS idx_communication_events_active ON communication_events(status) WHERE status NOT IN ('resolved');

-- Trigger para actualizar updated_at
CREATE OR REPLACE FUNCTION update_communication_events_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER trigger_update_communication_events_updated_at
    BEFORE UPDATE ON communication_events
    FOR EACH ROW
    EXECUTE FUNCTION update_communication_events_updated_at();

-- ===========================================
-- TABLA: communication_templates
-- ===========================================
-- Plantillas de mensajes para diferentes tipos de eventos

CREATE TABLE IF NOT EXISTS communication_templates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_type VARCHAR(100) NOT NULL,
    channel VARCHAR(20) NOT NULL CHECK (channel IN ('email', 'sms', 'slack', 'teams', 'phone', 'webhook')),
    subject VARCHAR(255),
    content TEXT NOT NULL,
    variables TEXT[] NOT NULL,
    is_escalation BOOLEAN DEFAULT false,
    priority INTEGER DEFAULT 1 CHECK (priority BETWEEN 1 AND 5),
    is_active BOOLEAN DEFAULT true,
    language_code VARCHAR(5) DEFAULT 'es',
    created_by VARCHAR(100),
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    -- Constraints
    CONSTRAINT unique_template_per_channel UNIQUE(event_type, channel, language_code)
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_communication_templates_event_type ON communication_templates(event_type);
CREATE INDEX IF NOT EXISTS idx_communication_templates_active ON communication_templates(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_communication_templates_language ON communication_templates(language_code);

-- Trigger para actualizar updated_at
CREATE OR REPLACE FUNCTION update_communication_templates_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER trigger_update_communication_templates_updated_at
    BEFORE UPDATE ON communication_templates
    FOR EACH ROW
    EXECUTE FUNCTION update_communication_templates_updated_at();

-- ===========================================
-- TABLA: notification_deliveries
-- ===========================================
-- Log de entregas de notificaciones

CREATE TABLE IF NOT EXISTS notification_deliveries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID NOT NULL REFERENCES communication_events(id) ON DELETE CASCADE,
    stakeholder_id UUID NOT NULL REFERENCES communication_stakeholders(id) ON DELETE CASCADE,
    channel VARCHAR(20) NOT NULL,
    status VARCHAR(20) NOT NULL CHECK (status IN ('pending', 'sent', 'delivered', 'failed', 'bounced', 'read')),
    sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    delivered_at TIMESTAMP WITH TIME ZONE,
    error_message TEXT,
    provider_message_id VARCHAR(255),
    retry_count INTEGER DEFAULT 0,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_notification_deliveries_event_id ON notification_deliveries(event_id);
CREATE INDEX IF NOT EXISTS idx_notification_deliveries_stakeholder_id ON notification_deliveries(stakeholder_id);
CREATE INDEX IF NOT EXISTS idx_notification_deliveries_status ON notification_deliveries(status);
CREATE INDEX IF NOT EXISTS idx_notification_deliveries_channel ON notification_deliveries(channel);
CREATE INDEX IF NOT EXISTS idx_notification_deliveries_sent_at ON notification_deliveries(sent_at DESC);

-- ===========================================
-- TABLA: dr_metrics
-- ===========================================
-- Métricas de performance del sistema DR

CREATE TABLE IF NOT EXISTS dr_metrics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    region VARCHAR(50) NOT NULL,
    rto_achieved DECIMAL(10,2) NOT NULL, -- Recovery Time Objective en minutos
    rpo_achieved DECIMAL(10,2) NOT NULL, -- Recovery Point Objective en segundos
    failover_success_rate DECIMAL(5,2) NOT NULL, -- Porcentaje
    mean_time_to_recovery DECIMAL(10,2) NOT NULL, -- MTTR en minutos
    data_loss_events INTEGER DEFAULT 0,
    last_failover_test TIMESTAMP WITH TIME ZONE,
    system_health VARCHAR(20) CHECK (system_health IN ('healthy', 'degraded', 'down')),
    active_failovers INTEGER DEFAULT 0,
    backup_status VARCHAR(50),
    replication_lag INTEGER DEFAULT 0, -- segundos
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    -- Constraints
    CONSTRAINT valid_region_metrics CHECK (region IN ('us-east-1', 'us-west-2', 'eastus', 'us-central1', 'global'))
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_dr_metrics_timestamp ON dr_metrics(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_dr_metrics_region ON dr_metrics(region);
CREATE INDEX IF NOT EXISTS idx_dr_metrics_system_health ON dr_metrics(system_health);
CREATE INDEX IF NOT EXISTS idx_dr_metrics_recent ON dr_metrics(timestamp DESC, region) WHERE timestamp > NOW() - INTERVAL '7 days';

-- ===========================================
-- TABLA: dr_alerts
-- ===========================================
-- Alertas del sistema DR

CREATE TABLE IF NOT EXISTS dr_alerts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    alert_type VARCHAR(50) NOT NULL,
    severity VARCHAR(20) NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    source_region VARCHAR(50),
    affected_services TEXT[],
    status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'acknowledged', 'resolved', 'suppressed')),
    acknowledged_at TIMESTAMP WITH TIME ZONE,
    acknowledged_by VARCHAR(100),
    acknowledgment_note TEXT,
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolved_by VARCHAR(100),
    resolution_note TEXT,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    -- Constraints
    CONSTRAINT valid_alert_type CHECK (alert_type IN (
        'database_down', 'storage_failure', 'network_issue', 'high_replication_lag',
        'rto_exceeded', 'rpo_exceeded', 'backup_failed', 'monitoring_failure',
        'security_breach', 'performance_degradation'
    ))
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_dr_alerts_timestamp ON dr_alerts(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_dr_alerts_type ON dr_alerts(alert_type);
CREATE INDEX IF NOT EXISTS idx_dr_alerts_severity ON dr_alerts(severity);
CREATE INDEX IF NOT EXISTS idx_dr_alerts_status ON dr_alerts(status);
CREATE INDEX IF NOT EXISTS idx_dr_alerts_active ON dr_alerts(status) WHERE status = 'active';

-- Trigger para actualizar updated_at
CREATE OR REPLACE FUNCTION update_dr_alerts_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER trigger_update_dr_alerts_updated_at
    BEFORE UPDATE ON dr_alerts
    FOR EACH ROW
    EXECUTE FUNCTION update_dr_alerts_updated_at();

-- ===========================================
-- TABLA: dr_tests
-- ===========================================
-- Tests de disaster recovery ejecutados

CREATE TABLE IF NOT EXISTS dr_tests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    test_type VARCHAR(50) NOT NULL,
    test_name VARCHAR(255),
    status VARCHAR(20) NOT NULL DEFAULT 'initiated' CHECK (status IN ('initiated', 'running', 'completed', 'failed', 'cancelled')),
    initiated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    initiated_by VARCHAR(100),
    test_environment VARCHAR(50),
    regions_tested TEXT[],
    services_tested TEXT[],
    duration_minutes INTEGER,
    results JSONB,
    success BOOLEAN,
    error_message TEXT,
    lessons_learned TEXT,
    recommendations TEXT[],
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    -- Constraints
    CONSTRAINT valid_test_type CHECK (test_type IN (
        'connectivity_test', 'failover_simulation', 'full_disaster_recovery',
        'backup_restore', 'communication_test', 'monitoring_test',
        'security_test', 'performance_test', 'compliance_test'
    ))
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_dr_tests_timestamp ON dr_tests(initiated_at DESC);
CREATE INDEX IF NOT EXISTS idx_dr_tests_type ON dr_tests(test_type);
CREATE INDEX IF NOT EXISTS idx_dr_tests_status ON dr_tests(status);
CREATE INDEX IF NOT EXISTS idx_dr_tests_environment ON dr_tests(test_environment);

-- Trigger para actualizar updated_at
CREATE OR REPLACE FUNCTION update_dr_tests_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER trigger_update_dr_tests_updated_at
    BEFORE UPDATE ON dr_tests
    FOR EACH ROW
    EXECUTE FUNCTION update_dr_tests_updated_at();

-- ===========================================
-- TABLA: event_acknowledgements
-- ===========================================
-- Registros de reconocimientos de eventos

CREATE TABLE IF NOT EXISTS event_acknowledgements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID NOT NULL REFERENCES communication_events(id) ON DELETE CASCADE,
    stakeholder_id UUID NOT NULL REFERENCES communication_stakeholders(id) ON DELETE CASCADE,
    acknowledged_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    note TEXT,
    acknowledgment_method VARCHAR(20) DEFAULT 'manual' CHECK (acknowledgment_method IN ('manual', 'automatic', 'api')),
    metadata JSONB,
    -- Constraints
    CONSTRAINT unique_acknowledgement UNIQUE(event_id, stakeholder_id)
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_event_acknowledgements_event_id ON event_acknowledgements(event_id);
CREATE INDEX IF NOT EXISTS idx_event_acknowledgements_stakeholder_id ON event_acknowledgements(stakeholder_id);
CREATE INDEX IF NOT EXISTS idx_event_acknowledgements_timestamp ON event_acknowledgements(acknowledged_at DESC);

-- ===========================================
-- FUNCIONES UTILITARIAS
-- ===========================================

-- Función para obtener stakeholders por nivel de escalación
CREATE OR REPLACE FUNCTION get_stakeholders_by_escalation_level(target_level INTEGER)
RETURNS TABLE (
    id UUID,
    name VARCHAR(255),
    email VARCHAR(255),
    escalation_level INTEGER,
    notification_preferences JSONB
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        cs.id,
        cs.name,
        cs.email,
        cs.escalation_level,
        cs.notification_preferences
    FROM communication_stakeholders cs
    WHERE cs.escalation_level <= target_level
        AND cs.is_active = true
    ORDER BY cs.escalation_level ASC;
END;
$$ LANGUAGE plpgsql;

-- Función para calcular métricas DR agregadas
CREATE OR REPLACE FUNCTION calculate_dr_metrics(
    start_time TIMESTAMP WITH TIME ZONE DEFAULT NOW() - INTERVAL '30 days',
    end_time TIMESTAMP WITH TIME ZONE DEFAULT NOW()
)
RETURNS TABLE (
    region VARCHAR(50),
    avg_rto_minutes DECIMAL(10,2),
    avg_rpo_seconds DECIMAL(10,2),
    failover_success_rate DECIMAL(5,2),
    total_failovers INTEGER,
    total_data_loss_events INTEGER,
    avg_mttr_minutes DECIMAL(10,2)
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        dr.region,
        ROUND(AVG(dr.rto_achieved), 2) as avg_rto_minutes,
        ROUND(AVG(dr.rpo_achieved), 2) as avg_rpo_seconds,
        ROUND(AVG(dr.failover_success_rate), 2) as failover_success_rate,
        SUM(dr.active_failovers)::INTEGER as total_failovers,
        SUM(dr.data_loss_events)::INTEGER as total_data_loss_events,
        ROUND(AVG(dr.mean_time_to_recovery), 2) as avg_mttr_minutes
    FROM dr_metrics dr
    WHERE dr.timestamp BETWEEN start_time AND end_time
    GROUP BY dr.region
    ORDER BY dr.region;
END;
$$ LANGUAGE plpgsql;

-- Función para obtener eventos activos
CREATE OR REPLACE FUNCTION get_active_disaster_events()
RETURNS TABLE (
    id UUID,
    timestamp TIMESTAMP WITH TIME ZONE,
    region VARCHAR(50),
    severity VARCHAR(20),
    event_type VARCHAR(100),
    affected_services TEXT[],
    status VARCHAR(20),
    age_minutes INTEGER
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        de.id,
        de.timestamp,
        de.region,
        de.severity,
        de.event_type,
        de.affected_services,
        de.status,
        EXTRACT(EPOCH FROM (NOW() - de.timestamp))/60 as age_minutes
    FROM disaster_events de
    WHERE de.status != 'resolved'
    ORDER BY 
        CASE de.severity 
            WHEN 'critical' THEN 1 
            WHEN 'high' THEN 2 
            WHEN 'medium' THEN 3 
            WHEN 'low' THEN 4 
        END,
        de.timestamp DESC;
END;
$$ LANGUAGE plpgsql;

-- ===========================================
-- DATOS INICIALES
-- ===========================================

-- Insertar stakeholders predeterminados
INSERT INTO communication_stakeholders (name, role, email, phone, escalation_level, notification_preferences) VALUES
('Emergency Response Team', 'emergency_responder', 'emergency@company.com', '+1-800-DR-TEAM', 1, '{"email": true, "sms": true, "slack": true, "phone": true, "teams": false}'),
('Database Administrator', 'database_admin', 'dba@company.com', '+1-800-DBA-TEAM', 2, '{"email": true, "sms": false, "slack": true, "phone": false, "teams": false}'),
('System Administrator', 'system_admin', 'sysadmin@company.com', '+1-800-SYS-ADMIN', 2, '{"email": true, "sms": false, "slack": true, "phone": false, "teams": false}'),
('Engineering Manager', 'engineering_manager', 'eng-manager@company.com', '+1-800-DR-MGR', 3, '{"email": true, "sms": false, "slack": true, "phone": false, "teams": false}'),
('Operations Manager', 'operations_manager', 'ops-manager@company.com', '+1-800-OPS-MGR', 3, '{"email": true, "sms": false, "slack": true, "phone": false, "teams": false}'),
('Security Administrator', 'security_admin', 'security@company.com', '+1-800-SEC-ADMIN', 3, '{"email": true, "sms": true, "slack": true, "phone": false, "teams": false}'),
('CTO', 'cto', 'cto@company.com', '+1-800-DR-CTO', 5, '{"email": true, "sms": true, "slack": true, "phone": true, "teams": false}')
ON CONFLICT (email) DO NOTHING;

-- Insertar templates de comunicación predeterminados
INSERT INTO communication_templates (event_type, channel, subject, content, variables, is_escalation) VALUES
(
    'disaster_detected',
    'email',
    'Desastre Detectado - Acción Requerida',
    'Estimado/a {stakeholder_name},

Se ha detectado un desastre de severidad {severity} en las regiones {affected_regions}.

Detalles del evento:
{event_message}

Regiones afectadas: {affected_regions}
Servicios afectados: {affected_services}
Tiempo estimado de resolución: {estimated_resolution}

Por favor confirme recepción de esta notificación y esté preparado para actuar según los runbooks de disaster recovery.

Este es un mensaje automático del sistema DR.',
    ARRAY['stakeholder_name', 'severity', 'affected_regions', 'event_message', 'affected_services', 'estimated_resolution'],
    false
),
(
    'failover_initiated',
    'email',
    'Failover Iniciado - Migración de Servicios',
    'Estimado/a {stakeholder_name},

Se ha iniciado el proceso de failover automático.

Detalles:
• Origen: {source_region}
• Destino: {target_region}
• Servicios afectados: {affected_services}
• Tiempo estimado: {estimated_rto} minutos

El sistema está en proceso de migración. Recibirá actualizaciones regulares.

Este es un mensaje automático del sistema DR.',
    ARRAY['stakeholder_name', 'source_region', 'target_region', 'affected_services', 'estimated_rto'],
    false
),
(
    'failover_completed',
    'email',
    'Failover Completado Exitosamente',
    'Estimado/a {stakeholder_name},

El proceso de failover se ha completado exitosamente.

Resumen:
• Origen: {source_region}
• Destino: {target_region}
• Duración total: {duration_minutes} minutos
• RTO alcanzado: {rto_achieved} minutos

Los servicios están ahora funcionando desde {target_region}. Todas las operaciones han sido restauradas.

Este es un mensaje automático del sistema DR.',
    ARRAY['stakeholder_name', 'source_region', 'target_region', 'duration_minutes', 'rto_achieved'],
    false
),
(
    'system_recovered',
    'email',
    'Sistema Completamente Recuperado',
    'Estimado/a {stakeholder_name},

El sistema ha sido completamente restaurado y todas las operaciones funcionan normalmente.

Se han resuelto todos los incidentes relacionados con el desastre anterior. El monitoreo ha confirmado que:
• Todas las bases de datos están operativas
• La replicación funciona correctamente
• Los servicios están disponibles
• No hay pérdida de datos

Tiempo total de recuperación: {total_recovery_time} minutos

Este es un mensaje automático del sistema DR.',
    ARRAY['stakeholder_name', 'total_recovery_time'],
    false
),
(
    'escalation_notice',
    'email',
    'ESCALACIÓN CRÍTICA - Respuesta Inmediata Requerida',
    'URGENTE - ESCALACIÓN CRÍTICA

Estimado/a {stakeholder_name},

Se requiere escalación inmediata para el siguiente incidente crítico:

Evento: {event_title}
Severidad: {severity}
Regiones afectadas: {affected_regions}
Tiempo transcurrido: {incident_age}

Este mensaje es una escalación automática. Por favor responda inmediatamente y active los procedimientos de emergencia correspondientes.

Este es un mensaje automático del sistema DR.',
    ARRAY['stakeholder_name', 'event_title', 'severity', 'affected_regions', 'incident_age'],
    true
)
ON CONFLICT (event_type, channel, language_code) DO NOTHING;

-- ===========================================
-- RLS POLICIES (Row Level Security)
-- ===========================================

-- Habilitar RLS en todas las tablas
ALTER TABLE disaster_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE failover_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE failover_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE communication_stakeholders ENABLE ROW LEVEL SECURITY;
ALTER TABLE communication_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE communication_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE dr_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE dr_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE dr_tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_acknowledgements ENABLE ROW LEVEL SECURITY;

-- Políticas de acceso (en un entorno real, estas serían más restrictivas)
-- Por ahora, permitimos acceso completo para simplicidad

-- ===========================================
-- COMENTARIOS PARA DOCUMENTACIÓN
-- ===========================================

COMMENT ON TABLE disaster_events IS 'Registra todos los eventos de disaster e incidentes del sistema DR';
COMMENT ON TABLE failover_plans IS 'Almacena planes de failover y su estado de ejecución';
COMMENT ON TABLE failover_steps IS 'Pasos individuales ejecutados durante los failovers';
COMMENT ON TABLE communication_stakeholders IS 'Personas y sistemas que deben ser notificados durante crisis';
COMMENT ON TABLE communication_events IS 'Eventos de comunicación enviados durante crisis';
COMMENT ON TABLE communication_templates IS 'Plantillas de mensajes para diferentes tipos de eventos';
COMMENT ON TABLE notification_deliveries IS 'Log detallado de entregas de notificaciones';
COMMENT ON TABLE dr_metrics IS 'Métricas de performance del sistema DR';
COMMENT ON TABLE dr_alerts IS 'Alertas específicas del sistema DR';
COMMENT ON TABLE dr_tests IS 'Tests de disaster recovery ejecutados';
COMMENT ON TABLE event_acknowledgements IS 'Registros de reconocimientos de eventos de crisis';

-- ===========================================
-- VERIFICACIÓN FINAL
-- ===========================================

-- Verificar que todas las tablas se crearon correctamente
DO $$
DECLARE
    table_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO table_count
    FROM information_schema.tables 
    WHERE table_schema = 'public' 
        AND table_name IN (
            'disaster_events', 'failover_plans', 'failover_steps',
            'communication_stakeholders', 'communication_events', 'communication_templates',
            'notification_deliveries', 'dr_metrics', 'dr_alerts', 'dr_tests',
            'event_acknowledgements'
        );
    
    IF table_count = 11 THEN
        RAISE NOTICE '✅ Todas las tablas del sistema DR se crearon exitosamente';
    ELSE
        RAISE EXCEPTION '❌ Error: Solo se crearon % tablas de las 11 esperadas', table_count;
    END IF;
END $$;

-- Mensaje final
SELECT '🚀 Sistema de Disaster Recovery Multi-Región - Base de datos configurada exitosamente!' as status,
       NOW() as setup_completed_at;
