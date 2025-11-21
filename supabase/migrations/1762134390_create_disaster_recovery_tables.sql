-- Migration: create_disaster_recovery_tables
-- Created at: 1762134390

-- Sistema de Base de Datos para Disaster Recovery Multi-Región
-- Tablas para gestión de incidentes, failovers, backups y comunicaciones

-- Tabla de incidentes de disaster
CREATE TABLE disaster_incidents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    incident_id VARCHAR(255) UNIQUE NOT NULL,
    incident_type VARCHAR(100) NOT NULL, -- 'network', 'infrastructure', 'data_center', 'application', 'security'
    severity_level INTEGER NOT NULL CHECK (severity_level BETWEEN 1 AND 5), -- 1=Low, 5=Critical
    affected_regions JSONB NOT NULL, -- ["us-east-1", "eu-west-1"]
    affected_services JSONB NOT NULL, -- ["database", "api", "storage"]
    status VARCHAR(50) NOT NULL DEFAULT 'detected', -- 'detected', 'investigating', 'failover_initiated', 'failover_complete', 'resolved', 'failed'
    detection_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    failover_start_time TIMESTAMPTZ,
    failover_complete_time TIMESTAMPTZ,
    resolution_time TIMESTAMPTZ,
    detection_method VARCHAR(100), -- 'automated', 'manual', 'monitoring_alert'
    triggered_by VARCHAR(255), -- user_id o system
    impact_assessment JSONB,
    root_cause_analysis TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tabla de orquestación de failover
CREATE TABLE failover_orchestrations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    incident_id UUID REFERENCES disaster_incidents(id) ON DELETE CASCADE,
    orchestration_id VARCHAR(255) UNIQUE NOT NULL,
    source_region VARCHAR(100) NOT NULL,
    target_region VARCHAR(100) NOT NULL,
    failover_strategy VARCHAR(100) NOT NULL, -- 'hot_standby', 'warm_standby', 'cold_standby'
    services_to_failover JSONB NOT NULL,
    execution_status VARCHAR(50) NOT NULL DEFAULT 'pending', -- 'pending', 'in_progress', 'completed', 'failed', 'rollback'
    rto_target_minutes INTEGER NOT NULL,
    rpo_target_minutes INTEGER NOT NULL,
    actual_rto_minutes INTEGER,
    actual_rpo_minutes INTEGER,
    execution_steps JSONB,
    rollback_available BOOLEAN DEFAULT true,
    rollback_executed BOOLEAN DEFAULT false,
    validation_checks JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tabla de backups distribuidos
CREATE TABLE distributed_backups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    backup_id VARCHAR(255) UNIQUE NOT NULL,
    backup_type VARCHAR(100) NOT NULL, -- 'full', 'incremental', 'differential', 'snapshot'
    data_source VARCHAR(100) NOT NULL, -- 'database', 'file_storage', 'application_data'
    primary_region VARCHAR(100) NOT NULL,
    backup_regions JSONB NOT NULL, -- Regiones donde se almacena la réplica
    backup_locations JSONB NOT NULL, -- URLs y detalles de ubicación
    storage_provider VARCHAR(50) NOT NULL, -- 'aws_s3', 'azure_blob', 'gcp_storage', 'supabase'
    encryption_method VARCHAR(100) NOT NULL,
    backup_size_bytes BIGINT,
    compression_ratio DECIMAL(5,2),
    retention_days INTEGER NOT NULL,
    creation_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_verification TIMESTAMPTZ,
    verification_status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'verified', 'failed', 'corrupted'
    geo_redundant BOOLEAN DEFAULT true,
    cross_region_replication JSONB,
    backup_frequency VARCHAR(50), -- 'hourly', 'daily', 'weekly', 'monthly'
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tabla de comunicación durante desastres
CREATE TABLE disaster_communications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    incident_id UUID REFERENCES disaster_incidents(id) ON DELETE CASCADE,
    communication_id VARCHAR(255) UNIQUE NOT NULL,
    message_type VARCHAR(100) NOT NULL, -- 'alert', 'status_update', 'escalation', 'resolution'
    communication_channel VARCHAR(50) NOT NULL, -- 'email', 'sms', 'slack', 'teams', 'webhook'
    target_audience JSONB NOT NULL, -- ["technical_team", "management", "customers"]
    priority_level INTEGER NOT NULL CHECK (priority_level BETWEEN 1 AND 3), -- 1=Low, 2=Medium, 3=High
    message_content TEXT NOT NULL,
    delivery_status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'sent', 'delivered', 'failed'
    delivery_timestamp TIMESTAMPTZ,
    read_receipts JSONB,
    escalation_rule VARCHAR(100), -- 'time_based', 'severity_based', 'manual'
    scheduled_delay_minutes INTEGER DEFAULT 0,
    auto_resend BOOLEAN DEFAULT false,
    resend_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tabla de métricas de RTO/RPO
CREATE TABLE recovery_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    incident_id UUID REFERENCES disaster_incidents(id) ON DELETE CASCADE,
    failover_id UUID REFERENCES failover_orchestrations(id) ON DELETE CASCADE,
    metric_type VARCHAR(50) NOT NULL, -- 'rto', 'rpo', 'detection_time', 'resolution_time'
    target_value_minutes INTEGER NOT NULL,
    actual_value_minutes INTEGER NOT NULL,
    performance_status VARCHAR(50) NOT NULL, -- 'met', 'exceeded', 'critical_exceeded'
    measurement_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    business_impact_score INTEGER CHECK (business_impact_score BETWEEN 1 AND 10),
    service_availability_percentage DECIMAL(5,2),
    data_loss_minutes INTEGER,
    affected_users INTEGER,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tabla de runbooks ejecutados
CREATE TABLE runbook_executions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    incident_id UUID REFERENCES disaster_incidents(id) ON DELETE CASCADE,
    runbook_name VARCHAR(255) NOT NULL,
    execution_id VARCHAR(255) UNIQUE NOT NULL,
    execution_status VARCHAR(50) NOT NULL DEFAULT 'started', -- 'started', 'in_progress', 'completed', 'failed', 'cancelled'
    steps_completed JSONB,
    steps_failed JSONB,
    manual_interventions JSONB,
    execution_time_minutes INTEGER,
    success_criteria_met BOOLEAN,
    lessons_learned TEXT,
    executed_by VARCHAR(255),
    execution_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completion_timestamp TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tabla de configuración de regiones
CREATE TABLE region_configurations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    region_name VARCHAR(100) UNIQUE NOT NULL,
    cloud_provider VARCHAR(50) NOT NULL, -- 'aws', 'azure', 'gcp'
    region_code VARCHAR(50) NOT NULL, -- 'us-east-1', 'westeurope', 'asia-southeast1'
    availability_zones JSONB NOT NULL,
    services_supported JSONB NOT NULL, -- ["database", "storage", "compute", "network"]
    failover_priority INTEGER NOT NULL DEFAULT 1, -- 1=primary, 2=secondary, etc.
    health_check_endpoint VARCHAR(500),
    last_health_check TIMESTAMPTZ,
    health_status VARCHAR(50) DEFAULT 'unknown', -- 'healthy', 'degraded', 'unhealthy', 'unknown'
    capacity_utilization JSONB,
    cost_per_hour DECIMAL(10,4),
    compliance_certifications JSONB,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tabla de monitoreo y alertas
CREATE TABLE monitoring_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    alert_id VARCHAR(255) UNIQUE NOT NULL,
    metric_name VARCHAR(255) NOT NULL,
    metric_value DECIMAL(15,5),
    threshold_value DECIMAL(15,5),
    threshold_operator VARCHAR(10) NOT NULL, -- '>', '<', '>=', '<=', '=', '!='
    alert_severity VARCHAR(50) NOT NULL, -- 'info', 'warning', 'critical'
    source_region VARCHAR(100),
    source_service VARCHAR(100),
    alert_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolution_timestamp TIMESTAMPTZ,
    status VARCHAR(50) DEFAULT 'active', -- 'active', 'acknowledged', 'resolved', 'suppressed'
    acknowledged_by VARCHAR(255),
    acknowledged_at TIMESTAMPTZ,
    auto_response_executed BOOLEAN DEFAULT false,
    related_incident_id UUID REFERENCES disaster_incidents(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tabla de configuración de SLA
CREATE TABLE sla_configurations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_name VARCHAR(255) NOT NULL,
    service_type VARCHAR(100) NOT NULL, -- 'api', 'database', 'storage', 'compute'
    rto_target_minutes INTEGER NOT NULL,
    rpo_target_minutes INTEGER NOT NULL,
    availability_target DECIMAL(5,2) NOT NULL, -- 99.9%
    incident_types JSONB NOT NULL, -- Tipos de incidentes que aplican
    regions_covered JSONB NOT NULL,
    cost_per_minute_downtime DECIMAL(10,2),
    business_criticality INTEGER CHECK (business_criticality BETWEEN 1 AND 5),
    escalation_matrix JSONB,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índices para optimización
CREATE INDEX idx_disaster_incidents_status ON disaster_incidents(status);
CREATE INDEX idx_disaster_incidents_severity ON disaster_incidents(severity_level);
CREATE INDEX idx_disaster_incidents_timestamp ON disaster_incidents(detection_timestamp);
CREATE INDEX idx_failover_orchestrations_incident ON failover_orchestrations(incident_id);
CREATE INDEX idx_failover_orchestrations_status ON failover_orchestrations(execution_status);
CREATE INDEX idx_distributed_backups_type ON distributed_backups(backup_type);
CREATE INDEX idx_distributed_backups_region ON distributed_backups(primary_region);
CREATE INDEX idx_disaster_communications_incident ON disaster_communications(incident_id);
CREATE INDEX idx_disaster_communications_status ON disaster_communications(delivery_status);
CREATE INDEX idx_recovery_metrics_incident ON recovery_metrics(incident_id);
CREATE INDEX idx_monitoring_alerts_status ON monitoring_alerts(status);
CREATE INDEX idx_monitoring_alerts_severity ON monitoring_alerts(alert_severity);

-- Triggers para actualización automática de timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_disaster_incidents_updated_at BEFORE UPDATE ON disaster_incidents FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_failover_orchestrations_updated_at BEFORE UPDATE ON failover_orchestrations FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_distributed_backups_updated_at BEFORE UPDATE ON distributed_backups FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_disaster_communications_updated_at BEFORE UPDATE ON disaster_communications FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_runbook_executions_updated_at BEFORE UPDATE ON runbook_executions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_region_configurations_updated_at BEFORE UPDATE ON region_configurations FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_monitoring_alerts_updated_at BEFORE UPDATE ON monitoring_alerts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_sla_configurations_updated_at BEFORE UPDATE ON sla_configurations FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insertar configuración de regiones por defecto
INSERT INTO region_configurations (region_name, cloud_provider, region_code, availability_zones, services_supported, failover_priority, health_check_endpoint) VALUES
('us-east-1', 'aws', 'us-east-1', '["us-east-1a", "us-east-1b", "us-east-1c"]', '["database", "storage", "compute", "network"]', 1, 'https://healthcheck-us-east-1.example.com/health'),
('us-west-2', 'aws', 'us-west-2', '["us-west-2a", "us-west-2b", "us-west-2c"]', '["database", "storage", "compute", "network"]', 2, 'https://healthcheck-us-west-2.example.com/health'),
('eu-west-1', 'aws', 'eu-west-1', '["eu-west-1a", "eu-west-1b", "eu-west-1c"]', '["database", "storage", "compute", "network"]', 2, 'https://healthcheck-eu-west-1.example.com/health'),
('eastus', 'azure', 'eastus', '["1", "2", "3"]', '["database", "storage", "compute", "network"]', 2, 'https://healthcheck-eastus.example.com/health'),
('westeurope', 'azure', 'westeurope', '["1", "2", "3"]', '["database", "storage", "compute", "network"]', 2, 'https://healthcheck-westeurope.example.com/health'),
('asia-southeast1', 'gcp', 'asia-southeast1', '["a", "b", "c"]', '["database", "storage", "compute", "network"]', 3, 'https://healthcheck-asia-southeast1.example.com/health');

-- Insertar configuración de SLA por defecto
INSERT INTO sla_configurations (service_name, service_type, rto_target_minutes, rpo_target_minutes, availability_target, incident_types, regions_covered, cost_per_minute_downtime, business_criticality) VALUES
('API Principal', 'api', 15, 5, 99.95, '["infrastructure", "application", "network"]', '["us-east-1", "us-west-2", "eu-west-1"]', 500.00, 5),
('Base de Datos Principal', 'database', 30, 10, 99.9, '["infrastructure", "data_center"]', '["us-east-1", "eu-west-1"]', 1000.00, 5),
('Almacenamiento', 'storage', 60, 15, 99.5, '["infrastructure", "storage_failure"]', '["us-east-1", "us-west-2", "eu-west-1", "eastus"]', 200.00, 3),
('Servicios de Compute', 'compute', 45, 20, 99.0, '["infrastructure", "compute_failure"]', '["us-east-1", "us-west-2", "eu-west-1", "eastus", "asia-southeast1"]', 100.00, 2);;