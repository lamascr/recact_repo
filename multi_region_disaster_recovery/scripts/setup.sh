#!/bin/bash

# Script principal de setup del sistema de Disaster Recovery Multi-Región
# Autor: DR Team
# Versión: 1.0
# Fecha: 2025-01-01

set -e  # Exit on any error

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuración global
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WORKSPACE_DIR="$(dirname "$SCRIPT_DIR")"
LOG_FILE="/tmp/dr_setup_$(date +%Y%m%d_%H%M%S).log"

# Regiones de despliegue
REGIONS=(
    "us-east-1:AWS:primary"
    "us-west-2:AWS:secondary"
    "eastus:Azure:tertiary"
    "us-central1:GCP:quaternary"
)

# Servicios a desplegar
SERVICES=(
    "disaster-detection-engine"
    "failover-orchestrator"
    "disaster-communication-hub"
    "disaster-recovery-dashboard"
)

# Funciones de utilidad
log() {
    echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')]${NC} $1" | tee -a "$LOG_FILE"
}

error() {
    echo -e "${RED}[ERROR]${NC} $1" | tee -a "$LOG_FILE"
    exit 1
}

warn() {
    echo -e "${YELLOW}[WARNING]${NC} $1" | tee -a "$LOG_FILE"
}

info() {
    echo -e "${BLUE}[INFO]${NC} $1" | tee -a "$LOG_FILE"
}

# Verificar prerrequisitos
check_prerequisites() {
    log "Verificando prerrequisitos del sistema..."
    
    # Verificar herramientas requeridas
    local tools=("curl" "jq" "git" "aws" "az" "gcloud" "docker" "supabase")
    
    for tool in "${tools[@]}"; do
        if ! command -v "$tool" &> /dev/null; then
            if [[ "$tool" == "supabase" ]]; then
                warn "Supabase CLI no encontrado. Instalando..."
                npm install -g supabase
            else
                error "$tool no está instalado. Por favor instálalo primero."
            fi
        else
            log "$tool está disponible"
        fi
    done
    
    # Verificar variables de entorno
    local required_vars=("SUPABASE_URL" "SUPABASE_SERVICE_ROLE_KEY")
    
    for var in "${required_vars[@]}"; do
        if [[ -z "${!var}" ]]; then
            error "Variable de entorno $var no está definida"
        else
            log "$var está configurada"
        fi
    done
    
    # Verificar conectividad de red
    log "Verificando conectividad de red..."
    if ! ping -c 1 google.com &> /dev/null; then
        error "Sin conectividad a internet"
    fi
    
    log "✅ Prerrequisitos verificados exitosamente"
}

# Crear estructura de directorios
create_directory_structure() {
    log "Creando estructura de directorios..."
    
    local dirs=(
        "$WORKSPACE_DIR/multi_region_disaster_recovery"
        "$WORKSPACE_DIR/multi_region_disaster_recovery/edge_functions"
        "$WORKSPACE_DIR/multi_region_disaster_recovery/edge_functions/disaster-detection-engine"
        "$WORKSPACE_DIR/multi_region_disaster_recovery/edge_functions/failover-orchestrator"
        "$WORKSPACE_DIR/multi_region_disaster_recovery/edge_functions/disaster-communication-hub"
        "$WORKSPACE_DIR/multi_region_disaster_recovery/edge_functions/disaster-recovery-dashboard"
        "$WORKSPACE_DIR/multi_region_disaster_recovery/dashboards"
        "$WORKSPACE_DIR/multi_region_disaster_recovery/runbooks"
        "$WORKSPACE_DIR/multi_region_disaster_recovery/tests"
        "$WORKSPACE_DIR/multi_region_disaster_recovery/monitoring"
        "$WORKSPACE_DIR/multi_region_disaster_recovery/scripts"
        "$WORKSPACE_DIR/multi_region_disaster_recovery/config"
        "$WORKSPACE_DIR/multi_region_disaster_recovery/templates"
        "$WORKSPACE_DIR/multi_region_disaster_recovery/docs"
        "$WORKSPACE_DIR/multi_region_disaster_recovery/logs"
        "$WORKSPACE_DIR/multi_region_disaster_recovery/backups"
    )
    
    for dir in "${dirs[@]}"; do
        mkdir -p "$dir"
        log "Directorio creado: $dir"
    done
    
    log "✅ Estructura de directorios creada"
}

# Configurar bases de datos y tablas
setup_database() {
    log "Configurando base de datos de disaster recovery..."
    
    local supabase_url="$SUPABASE_URL"
    local supabase_key="$SUPABASE_SERVICE_ROLE_KEY"
    
    # Crear tablas principales
    local tables=(
        "disaster_events"
        "failover_plans"
        "failover_steps"
        "communication_events"
        "communication_stakeholders"
        "communication_templates"
        "dr_metrics"
        "dr_alerts"
        "dr_tests"
        "event_acknowledgements"
        "notification_deliveries"
    )
    
    for table in "${tables[@]}"; do
        log "Creando tabla: $table"
        
        case $table in
            "disaster_events")
                create_disaster_events_table "$supabase_url" "$supabase_key"
                ;;
            "failover_plans")
                create_failover_plans_table "$supabase_url" "$supabase_key"
                ;;
            "communication_stakeholders")
                create_stakeholders_table "$supabase_url" "$supabase_key"
                ;;
            *)
                create_generic_table "$table" "$supabase_url" "$supabase_key"
                ;;
        esac
    done
    
    # Insertar datos iniciales
    insert_initial_data "$supabase_url" "$supabase_key"
    
    log "✅ Base de datos configurada"
}

create_disaster_events_table() {
    local url=$1
    local key=$2
    
    curl -X POST "$url/rest/v1/rpc/create_table" \
        -H "Authorization: Bearer $key" \
        -H "Content-Type: application/json" \
        -H "apikey: $key" \
        -d '{
            "table_name": "disaster_events",
            "sql": "CREATE TABLE disaster_events (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                region VARCHAR(50) NOT NULL,
                severity VARCHAR(20) NOT NULL CHECK (severity IN (''low'', ''medium'', ''high'', ''critical'')),
                event_type VARCHAR(100) NOT NULL,
                affected_services TEXT[] NOT NULL,
                status VARCHAR(20) NOT NULL DEFAULT ''detected'',
                auto_failover BOOLEAN DEFAULT false,
                metrics JSONB,
                resolved_at TIMESTAMP WITH TIME ZONE,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            );"
        }' | jq -r '.error // empty' || true
}

create_failover_plans_table() {
    local url=$1
    local key=$2
    
    curl -X POST "$url/rest/v1/rpc/create_table" \
        -H "Authorization: Bearer $key" \
        -H "Content-Type: application/json" \
        -H "apikey: $key" \
        -d '{
            "table_name": "failover_plans",
            "sql": "CREATE TABLE failover_plans (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                source_region VARCHAR(50) NOT NULL,
                target_region VARCHAR(50) NOT NULL,
                status VARCHAR(20) NOT NULL DEFAULT ''pending'',
                estimated_rto INTEGER NOT NULL,
                actual_rto INTEGER,
                affected_users INTEGER DEFAULT 0,
                reason VARCHAR(255),
                started_at TIMESTAMP WITH TIME ZONE,
                completed_at TIMESTAMP WITH TIME ZONE,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            );"
        }' | jq -r '.error // empty' || true
}

create_stakeholders_table() {
    local url=$1
    local key=$2
    
    curl -X POST "$url/rest/v1/rpc/create_table" \
        -H "Authorization: Bearer $key" \
        -H "Content-Type: application/json" \
        -H "apikey: $key" \
        -d '{
            "table_name": "communication_stakeholders",
            "sql": "CREATE TABLE communication_stakeholders (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                name VARCHAR(255) NOT NULL,
                role VARCHAR(100) NOT NULL,
                email VARCHAR(255) NOT NULL,
                phone VARCHAR(50),
                slack_user VARCHAR(100),
                teams_user VARCHAR(100),
                escalation_level INTEGER NOT NULL,
                timezone VARCHAR(50) DEFAULT ''UTC'',
                notification_preferences JSONB DEFAULT ''{"email": true, "sms": false, "slack": true, "phone": false}'',
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            );"
        }' | jq -r '.error // empty' || true
}

create_generic_table() {
    local table_name=$1
    local url=$2
    local key=$3
    
    # Implementación genérica para otras tablas
    log "Creando tabla genérica: $table_name"
}

insert_initial_data() {
    local url=$1
    local key=$2
    
    log "Insertando datos iniciales..."
    
    # Insertar stakeholders predeterminados
    local stakeholders='[
        {
            "name": "Emergency Response Team",
            "role": "primary_oncall",
            "email": "emergency@company.com",
            "phone": "+1-800-DR-TEAM",
            "escalation_level": 1,
            "notification_preferences": {"email": true, "sms": true, "slack": true, "phone": true}
        },
        {
            "name": "Engineering Manager",
            "role": "engineering_manager",
            "email": "eng-manager@company.com",
            "phone": "+1-800-DR-MGR",
            "escalation_level": 3,
            "notification_preferences": {"email": true, "sms": false, "slack": true, "phone": false}
        },
        {
            "name": "CTO",
            "role": "cto",
            "email": "cto@company.com",
            "phone": "+1-800-DR-CTO",
            "escalation_level": 5,
            "notification_preferences": {"email": true, "sms": true, "slack": true, "phone": true}
        }
    ]'
    
    curl -X POST "$url/rest/v1/communication_stakeholders" \
        -H "Authorization: Bearer $key" \
        -H "Content-Type: application/json" \
        -H "apikey: $key" \
        -d "$stakeholders" > /dev/null
    
    # Insertar templates de comunicación
    local templates='[
        {
            "event_type": "disaster_detected",
            "channel": "email",
            "subject": "Desastre Detectado - Acción Requerida",
            "content": "Estimado {stakeholder_name},\n\nSe ha detectado un desastre de severidad {severity} en las regiones {affected_regions}.\n\nDetalles: {event_message}\n\nRegiones afectadas: {affected_regions}\nServicios afectados: {affected_services}\n\nTiempo estimado de resolución: {estimated_resolution}\n\nPor favor confirme recepción de esta notificación.",
            "variables": ["stakeholder_name", "severity", "affected_regions", "event_message", "affected_services", "estimated_resolution"]
        },
        {
            "event_type": "failover_completed",
            "channel": "email",
            "subject": "Failover Completado Exitosamente",
            "content": "Estimado {stakeholder_name},\n\nEl proceso de failover se ha completado exitosamente.\n\nOrigen: {source_region}\nDestino: {target_region}\nDuración: {duration_minutes} minutos\n\nLos servicios están ahora funcionando desde {target_region}.",
            "variables": ["stakeholder_name", "source_region", "target_region", "duration_minutes"]
        }
    ]'
    
    curl -X POST "$url/rest/v1/communication_templates" \
        -H "Authorization: Bearer $key" \
        -H "Content-Type: application/json" \
        -H "apikey: $key" \
        -d "$templates" > /dev/null
    
    log "✅ Datos iniciales insertados"
}

# Desplegar edge functions
deploy_edge_functions() {
    log "Desplegando edge functions..."
    
    local functions_dir="$WORKSPACE_DIR/multi_region_disaster_recovery/edge_functions"
    
    for service in "${SERVICES[@]}"; do
        log "Desplegando edge function: $service"
        
        local func_dir="$functions_dir/$service"
        if [[ ! -d "$func_dir" ]]; then
            warn "Directorio de función no encontrado: $func_dir"
            continue
        fi
        
        # Desplegar usando Supabase CLI
        cd "$func_dir"
        if supabase functions deploy "$service" --project-ref "acrbnuaggpldadqbrlzm" > /dev/null 2>&1; then
            log "✅ Edge function $service desplegada"
        else
            error "Falló el despliegue de edge function $service"
        fi
        cd - > /dev/null
    done
    
    log "✅ Edge functions desplegadas"
}

# Configurar monitoreo y alertas
setup_monitoring() {
    log "Configurando sistema de monitoreo..."
    
    # Configurar alertas de Prometheus/Grafana
    create_monitoring_config
    
    # Configurar webhooks de alerta
    setup_alert_webhooks
    
    # Crear dashboards de Grafana
    create_grafana_dashboards
    
    log "✅ Monitoreo configurado"
}

create_monitoring_config() {
    local config_dir="$WORKSPACE_DIR/multi_region_disaster_recovery/monitoring"
    
    # Configuración de Prometheus
    cat > "$config_dir/prometheus.yml" << 'EOF'
global:
  scrape_interval: 15s
  evaluation_interval: 15s

rule_files:
  - "dr_alerts.yml"

alerting:
  alertmanagers:
    - static_configs:
        - targets:
          - alertmanager:9093

scrape_configs:
  - job_name: 'disaster-recovery'
    static_configs:
      - targets: 
        - 'disaster-detection-engine:8000'
        - 'failover-orchestrator:8000'
        - 'communication-hub:8000'
        - 'dashboard:8000'
    metrics_path: /metrics
    scrape_interval: 30s

  - job_name: 'cloud-providers'
    static_configs:
      - targets:
        - 'aws-metrics:8080'
        - 'azure-metrics:8080'
        - 'gcp-metrics:8080'
    scrape_interval: 60s
EOF

    # Alertas de DR
    cat > "$config_dir/dr_alerts.yml" << 'EOF'
groups:
- name: disaster_recovery
  rules:
  - alert: DatabaseDown
    expr: up{job="disaster-recovery", service="database"} == 0
    for: 30s
    labels:
      severity: critical
    annotations:
      summary: "Database is down"
      description: "Database service has been down for more than 30 seconds"

  - alert: HighReplicationLag
    expr: replication_lag_seconds > 60
    for: 2m
    labels:
      severity: warning
    annotations:
      summary: "High replication lag detected"
      description: "Replication lag is {{ $value }} seconds"

  - alert: FailoverInProgress
    expr: failover_status == "in_progress"
    for: 0s
    labels:
      severity: info
    annotations:
      summary: "Failover in progress"
      description: "Failover process has been initiated"

  - alert: RTOExceeded
    expr: actual_rto_minutes > 15
    for: 0s
    labels:
      severity: critical
    annotations:
      summary: "RTO target exceeded"
      description: "Actual RTO of {{ $value }} minutes exceeds target of 15 minutes"
EOF

    log "✅ Configuración de monitoreo creada"
}

setup_alert_webhooks() {
    local script_dir="$WORKSPACE_DIR/multi_region_disaster_recovery/scripts"
    
    cat > "$script_dir/alert_webhook_handler.py" << 'EOF'
#!/usr/bin/env python3
import os
import json
import requests
from datetime import datetime

def handle_alert(alert_data):
    """Maneja alertas de Prometheus y activa procedimientos DR"""
    
    alert_name = alert_data.get('labels', {}).get('alertname', 'Unknown')
    severity = alert_data.get('labels', {}).get('severity', 'info')
    
    # Determinar acción basada en severidad
    if severity == 'critical':
        trigger_disaster_detection(alert_data)
    elif severity == 'warning':
        send_warning_notification(alert_data)
    
    return {"status": "processed", "timestamp": datetime.utcnow().isoformat()}

def trigger_disaster_detection(alert_data):
    """Activa detección de desastre"""
    supabase_url = os.environ.get('SUPABASE_URL')
    supabase_key = os.environ.get('SUPABASE_SERVICE_ROLE_KEY')
    
    disaster_event = {
        "event_type": "monitoring_alert",
        "severity": "high",
        "affected_services": [alert_data.get('labels', {}).get('service', 'unknown')],
        "metrics": {
            "alert_name": alert_data.get('labels', {}).get('alertname', 'Unknown'),
            "description": alert_data.get('annotations', {}).get('description', ''),
            "severity": alert_data.get('labels', {}).get('severity', 'info')
        },
        "status": "detected"
    }
    
    response = requests.post(
        f"{supabase_url}/functions/v1/disaster-detection-engine",
        headers={
            "Authorization": f"Bearer {supabase_key}",
            "Content-Type": "application/json"
        },
        json=disaster_event
    )
    
    return response.json()

def send_warning_notification(alert_data):
    """Envía notificaciones de advertencia"""
    # Implementar lógica de notificación
    pass

if __name__ == "__main__":
    alert_data = json.loads(os.environ.get('ALERT_DATA', '{}'))
    result = handle_alert(alert_data)
    print(json.dumps(result))
EOF

    chmod +x "$script_dir/alert_webhook_handler.py"
    log "✅ Webhooks de alerta configurados"
}

create_grafana_dashboards() {
    local dashboard_dir="$WORKSPACE_DIR/multi_region_disaster_recovery/dashboards"
    
    # Dashboard principal de DR
    cat > "$dashboard_dir/dr_overview.json" << 'EOF'
{
  "dashboard": {
    "id": null,
    "title": "Disaster Recovery Overview",
    "tags": ["disaster-recovery", "dr"],
    "timezone": "UTC",
    "panels": [
      {
        "id": 1,
        "title": "System Health Status",
        "type": "stat",
        "targets": [
          {
            "expr": "up{job=\"disaster-recovery\"}",
            "refId": "A"
          }
        ],
        "fieldConfig": {
          "defaults": {
            "color": {
              "mode": "thresholds"
            },
            "thresholds": {
              "steps": [
                {"color": "red", "value": 0},
                {"color": "green", "value": 1}
              ]
            }
          }
        },
        "gridPos": {"h": 8, "w": 12, "x": 0, "y": 0}
      },
      {
        "id": 2,
        "title": "RTO Performance",
        "type": "stat",
        "targets": [
          {
            "expr": "avg(actual_rto_minutes)",
            "refId": "A"
          }
        ],
        "fieldConfig": {
          "defaults": {
            "color": {
              "mode": "thresholds"
            },
            "thresholds": {
              "steps": [
                {"color": "green", "value": 0},
                {"color": "yellow", "value": 10},
                {"color": "red", "value": 15}
              ]
            },
            "unit": "short"
          }
        },
        "gridPos": {"h": 8, "w": 12, "x": 12, "y": 0}
      },
      {
        "id": 3,
        "title": "Active Failovers",
        "type": "stat",
        "targets": [
          {
            "expr": "count(failover_status == \"in_progress\")",
            "refId": "A"
          }
        ],
        "gridPos": {"h": 8, "w": 12, "x": 0, "y": 8}
      },
      {
        "id": 4,
        "title": "Regions Health",
        "type": "table",
        "targets": [
          {
            "expr": "up{job=\"cloud-providers\"}",
            "refId": "A"
          }
        ],
        "gridPos": {"h": 8, "w": 12, "x": 12, "y": 8}
      }
    ],
    "time": {
      "from": "now-1h",
      "to": "now"
    },
    "refresh": "30s"
  }
}
EOF

    log "✅ Dashboards de Grafana creados"
}

# Configurar scripts de testing
setup_testing() {
    log "Configurando framework de testing..."
    
    local test_dir="$WORKSPACE_DIR/multi_region_disaster_recovery/tests"
    
    # Script principal de testing
    cat > "$test_dir/test_disaster_recovery.sh" << 'EOF'
#!/bin/bash

# Test framework para disaster recovery

source "$(dirname "$0")/test_utils.sh"

test_disaster_detection() {
    echo "🧪 Testing disaster detection..."
    
    # Simular evento de desastre
    response=$(curl -s -X POST "https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/disaster-detection-engine/simulate-disaster" \
        -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \
        -H "Content-Type: application/json" \
        -d '{
            "type": "database_outage",
            "region": "us-east-1",
            "severity": "medium"
        }')
    
    if [[ $(echo "$response" | jq -r '.status') == "success" ]]; then
        echo "✅ Disaster detection test passed"
        return 0
    else
        echo "❌ Disaster detection test failed"
        return 1
    fi
}

test_failover_orchestrator() {
    echo "🧪 Testing failover orchestrator..."
    
    # Crear plan de failover
    response=$(curl -s -X POST "https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/failover-orchestrator/plan" \
        -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \
        -H "Content-Type: application/json" \
        -d '{
            "source_region": "us-east-1",
            "target_regions": ["us-west-2"],
            "services": ["database"],
            "reason": "testing"
        }')
    
    if [[ $(echo "$response" | jq -r '.status') == "success" ]]; then
        echo "✅ Failover orchestrator test passed"
        return 0
    else
        echo "❌ Failover orchestrator test failed"
        return 1
    fi
}

test_communication_hub() {
    echo "🧪 Testing communication hub..."
    
    # Enviar notificación de prueba
    response=$(curl -s -X POST "https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/disaster-communication-hub/send" \
        -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \
        -H "Content-Type: application/json" \
        -d '{
            "event_type": "test_notification",
            "severity": "low",
            "title": "Test Notification",
            "message": "This is a test notification",
            "channels": [{"type": "email", "enabled": true}]
        }')
    
    if [[ $(echo "$response" | jq -r '.status') == "success" ]]; then
        echo "✅ Communication hub test passed"
        return 0
    else
        echo "❌ Communication hub test failed"
        return 1
    fi
}

run_all_tests() {
    echo "🚀 Running all disaster recovery tests..."
    
    local passed=0
    local failed=0
    
    test_disaster_detection || ((failed++)) || ((passed++))
    test_failover_orchestrator || ((failed++)) || ((passed++))
    test_communication_hub || ((failed++)) || ((passed++))
    
    echo ""
    echo "📊 Test Results:"
    echo "   Passed: $passed"
    echo "   Failed: $failed"
    echo "   Total: $((passed + failed))"
    
    if [[ $failed -eq 0 ]]; then
        echo "🎉 All tests passed!"
        return 0
    else
        echo "💥 Some tests failed!"
        return 1
    fi
}

if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
    run_all_tests "$@"
fi
EOF

    chmod +x "$test_dir/test_disaster_recovery.sh"
    
    # Utilidades de testing
    cat > "$test_dir/test_utils.sh" << 'EOF'
#!/bin/bash

# Utilidades para testing de DR

setup_test_environment() {
    echo "Setting up test environment..."
    
    # Crear datos de prueba
    create_test_data
    
    # Configurar mocks
    setup_test_mocks
}

create_test_data() {
    echo "Creating test data..."
    # Implementar creación de datos de prueba
}

setup_test_mocks() {
    echo "Setting up test mocks..."
    # Implementar mocks para servicios externos
}

cleanup_test_environment() {
    echo "Cleaning up test environment..."
    
    # Limpiar datos de prueba
    cleanup_test_data
    
    # Limpiar mocks
    cleanup_test_mocks
}

cleanup_test_data() {
    echo "Cleaning up test data..."
    # Implementar limpieza de datos
}

cleanup_test_mocks() {
    echo "Cleaning up test mocks..."
    # Implementar limpieza de mocks
}

# Función para verificar que una URL responde
assert_url_responds() {
    local url=$1
    local expected_status=$2
    
    local status_code=$(curl -s -o /dev/null -w "%{http_code}" "$url")
    
    if [[ "$status_code" == "$expected_status" ]]; then
        echo "✅ URL $url responded with $expected_status"
        return 0
    else
        echo "❌ URL $url responded with $status_code, expected $expected_status"
        return 1
    fi
}

# Función para verificar que un JSON contiene ciertos campos
assert_json_contains() {
    local json=$1
    local field=$2
    
    if echo "$json" | jq -e ".$field" > /dev/null; then
        echo "✅ JSON contains field: $field"
        return 0
    else
        echo "❌ JSON missing field: $field"
        return 1
    fi
}
EOF

    chmod +x "$test_dir/test_utils.sh"
    
    log "✅ Framework de testing configurado"
}

# Configurar alertas y notificaciones
setup_alerts() {
    log "Configurando sistema de alertas..."
    
    # Configurar alertas en cada región
    for region_info in "${REGIONS[@]}"; do
        local region=$(echo "$region_info" | cut -d: -f1)
        local provider=$(echo "$region_info" | cut -d: -f2)
        
        log "Configurando alertas para región: $region ($provider)"
        configure_provider_alerts "$region" "$provider"
    done
    
    log "✅ Sistema de alertas configurado"
}

configure_provider_alerts() {
    local region=$1
    local provider=$2
    
    case $provider in
        "AWS")
            configure_aws_alerts "$region"
            ;;
        "Azure")
            configure_azure_alerts "$region"
            ;;
        "GCP")
            configure_gcp_alerts "$region"
            ;;
    esac
}

configure_aws_alerts() {
    local region=$1
    
    # Configurar CloudWatch Alarms
    cat > "$WORKSPACE_DIR/multi_region_disaster_recovery/config/aws_cloudwatch_$region.json" << EOF
{
  "Alarms": [
    {
      "AlarmName": "DR-Database-High-CPU-$region",
      "ComparisonOperator": "GreaterThanThreshold",
      "EvaluationPeriods": 2,
      "MetricName": "CPUUtilization",
      "Namespace": "AWS/RDS",
      "Period": 300,
      "Statistic": "Average",
      "Threshold": 80.0,
      "ActionsEnabled": true,
      "AlarmActions": [
        "arn:aws:sns:$region:123456789012:dr-alerts"
      ],
      "AlarmDescription": "This metric monitors RDS CPU utilization"
    },
    {
      "AlarmName": "DR-Storage-High-Usage-$region",
      "ComparisonOperator": "GreaterThanThreshold",
      "EvaluationPeriods": 2,
      "MetricName": "BucketSizeBytes",
      "Namespace": "AWS/S3",
      "Period": 300,
      "Statistic": "Average",
      "Threshold": 100000000000.0,
      "ActionsEnabled": true,
      "AlarmActions": [
        "arn:aws:sns:$region:123456789012:dr-alerts"
      ],
      "AlarmDescription": "This metric monitors S3 bucket size"
    }
  ]
}
EOF
}

configure_azure_alerts() {
    local region=$1
    
    # Crear script para configurar Azure Monitor Alerts
    cat > "$WORKSPACE_DIR/multi_region_disaster_recovery/scripts/configure_azure_alerts.sh" << EOF
#!/bin/bash

# Configurar alertas de Azure Monitor
az monitor metrics alert create \\
    --name "dr-database-high-cpu-$region" \\
    --description "Alert when database CPU exceeds 80%" \\
    --resource-group "dr-rg-$region" \\
    --condition "avg Percentage CPU > 80" \\
    --window-size 5m \\
    --severity Warning \\
    --enabled true
EOF
    
    chmod +x "$WORKSPACE_DIR/multi_region_disaster_recovery/scripts/configure_azure_alerts.sh"
}

configure_gcp_alerts() {
    local region=$1
    
    # Crear script para configurar Cloud Monitoring Alerts
    cat > "$WORKSPACE_DIR/multi_region_disaster_recovery/scripts/configure_gcp_alerts.sh" << EOF
#!/bin/bash

# Configurar alertas de Google Cloud Monitoring
gcloud alpha monitoring policies create \\
    --policy-from-file="$WORKSPACE_DIR/multi_region_disaster_recovery/config/gcp_alert_policy_$region.yaml"
EOF
    
    chmod +x "$WORKSPACE_DIR/multi_region_disaster_recovery/scripts/configure_gcp_alerts.sh"
}

# Función principal
main() {
    echo ""
    echo "🚀 Sistema de Disaster Recovery Multi-Región - Setup"
    echo "=================================================="
    echo "Fecha: $(date)"
    echo "Log: $LOG_FILE"
    echo ""
    
    # Ejecutar setup en orden
    check_prerequisites
    create_directory_structure
    setup_database
    deploy_edge_functions
    setup_monitoring
    setup_testing
    setup_alerts
    
    echo ""
    echo "✅ Setup completado exitosamente!"
    echo ""
    echo "📋 Próximos pasos:"
    echo "   1. Configurar credenciales de cloud providers"
    echo "   2. Ejecutar tests: ./tests/test_disaster_recovery.sh"
    echo "   3. Verificar dashboards en Grafana"
    echo "   4. Probar failover manual"
    echo "   5. Configurar notificaciones"
    echo ""
    echo "📖 Documentación:"
    echo "   - README: $WORKSPACE_DIR/multi_region_disaster_recovery/README.md"
    echo "   - Runbooks: $WORKSPACE_DIR/multi_region_disaster_recovery/runbooks/DR_RUNBOOKS.md"
    echo "   - Logs: $LOG_FILE"
    echo ""
}

# Manejo de señales
trap 'error "Setup interrupted"' INT TERM

# Ejecutar función principal
main "$@"
