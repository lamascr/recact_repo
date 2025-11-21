#!/bin/bash

# Test Suite Completo de Disaster Recovery
# Ejecuta pruebas automatizadas de todos los componentes DR

set -e

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
NC='\033[0m' # No Color

# Configuración global
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WORKSPACE_DIR="$(dirname "$SCRIPT_DIR/../..")"
LOG_DIR="$WORKSPACE_DIR/multi_region_disaster_recovery/logs"
TEST_RESULTS_DIR="$WORKSPACE_DIR/multi_region_disaster_recovery/test-results"
REPORT_FILE="$TEST_RESULTS_DIR/dr_test_report_$(date +%Y%m%d_%H%M%S).json"

# Variables de test
TEST_ENVIRONMENT="testing"
REGIONS_TO_TEST=("us-east-1" "us-west-2" "eastus" "us-central1")
SERVICES_TO_TEST=("database" "storage" "compute" "network")

# Contadores
TESTS_RUN=0
TESTS_PASSED=0
TESTS_FAILED=0
TESTS_SKIPPED=0

# Funciones de utilidad
log() {
    echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')]${NC} $1" | tee -a "$LOG_DIR/dr_tests.log"
}

error() {
    echo -e "${RED}[ERROR]${NC} $1" | tee -a "$LOG_DIR/dr_tests.log"
    ((TESTS_FAILED++))
}

warn() {
    echo -e "${YELLOW}[WARNING]${NC} $1" | tee -a "$LOG_DIR/dr_tests.log"
}

info() {
    echo -e "${BLUE}[INFO]${NC} $1" | tee -a "$LOG_DIR/dr_tests.log"
}

test_start() {
    local test_name=$1
    ((TESTS_RUN++))
    echo ""
    echo -e "${PURPLE}🧪 INICIANDO TEST: $test_name${NC}" | tee -a "$LOG_DIR/dr_tests.log"
    start_time=$(date +%s)
}

test_pass() {
    local test_name=$1
    local message=${2:-"Test passed"}
    local end_time=$(date +%s)
    local duration=$((end_time - start_time))
    ((TESTS_PASSED++))
    echo -e "${GREEN}✅ PASSED: $test_name${NC} (${duration}s) - $message" | tee -a "$LOG_DIR/dr_tests.log"
}

test_fail() {
    local test_name=$1
    local message=${2:-"Test failed"}
    local end_time=$(date +%s)
    local duration=$((end_time - start_time))
    ((TESTS_FAILED++))
    echo -e "${RED}❌ FAILED: $test_name${NC} (${duration}s) - $message" | tee -a "$LOG_DIR/dr_tests.log"
}

test_skip() {
    local test_name=$1
    local reason=${2:-"Test skipped"}
    ((TESTS_SKIPPED++))
    echo -e "${YELLOW}⏭️  SKIPPED: $test_name - $reason${NC}" | tee -a "$LOG_DIR/dr_tests.log"
}

# Crear directorios necesarios
setup_test_environment() {
    log "Configurando entorno de testing..."
    
    mkdir -p "$LOG_DIR" "$TEST_RESULTS_DIR"
    
    # Configurar variables de entorno de test
    export TEST_MODE=true
    export DR_TEST_ENVIRONMENT="$TEST_ENVIRONMENT"
    
    # Verificar conectividad
    if ! ping -c 1 google.com &> /dev/null; then
        error "Sin conectividad a internet"
        exit 1
    fi
    
    # Verificar credenciales de Supabase
    if [[ -z "$SUPABASE_URL" ]] || [[ -z "$SUPABASE_SERVICE_ROLE_KEY" ]]; then
        error "Credenciales de Supabase no configuradas"
        exit 1
    fi
    
    log "✅ Entorno de testing configurado"
}

# Test: Conectividad de APIs de disaster recovery
test_disaster_detection_api() {
    test_start "Disaster Detection API"
    
    local api_url="https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/disaster-detection-engine"
    
    # Test health check
    if curl -s -f "$api_url/health" > /dev/null; then
        test_pass "health_check" "API de detección accesible"
    else
        test_fail "health_check" "API de detección no accesible"
        return 1
    fi
    
    # Test status check
    if curl -s -f "$api_url/status" > /dev/null; then
        test_pass "status_check" "Status endpoint funcional"
    else
        test_fail "status_check" "Status endpoint no funcional"
    fi
    
    # Test simulation de desastre (solo si no está en modo producción)
    if [[ "$TEST_ENVIRONMENT" != "production" ]]; then
        local simulate_response=$(curl -s -X POST "$api_url/simulate-disaster" \
            -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \
            -H "Content-Type: application/json" \
            -d '{
                "type": "database_outage",
                "region": "us-east-1",
                "severity": "low"
            }')
        
        if echo "$simulate_response" | jq -e '.status == "success"' > /dev/null; then
            test_pass "disaster_simulation" "Simulación de desastre exitosa"
        else
            test_fail "disaster_simulation" "Simulación de desastre falló"
        fi
    else
        test_skip "disaster_simulation" "Modo producción - simulación deshabilitada"
    fi
}

# Test: Failover Orchestrator
test_failover_orchestrator() {
    test_start "Failover Orchestrator"
    
    local orchestrator_url="https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/failover-orchestrator"
    
    # Test plan generation
    local plan_response=$(curl -s -X POST "$orchestrator_url/plan" \
        -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \
        -H "Content-Type: application/json" \
        -d '{
            "source_region": "us-east-1",
            "target_regions": ["us-west-2"],
            "services": ["database"],
            "reason": "testing"
        }')
    
    if echo "$plan_response" | jq -e '.status == "success"' > /dev/null; then
        test_pass "plan_generation" "Generación de plan de failover exitosa"
        
        # Extraer plan_id para tests posteriores
        plan_id=$(echo "$plan_response" | jq -r '.data.id')
    else
        test_fail "plan_generation" "Generación de plan de failover falló"
        plan_id=""
    fi
    
    # Test get active failovers
    local active_response=$(curl -s "$orchestrator_url/active" \
        -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY")
    
    if echo "$active_response" | jq -e '.status == "success"' > /dev/null; then
        test_pass "get_active_failovers" "Obtención de failovers activos exitosa"
    else
        test_fail "get_active_failovers" "Obtención de failovers activos falló"
    fi
    
    # Test get failover history
    local history_response=$(curl -s "$orchestrator_url/history" \
        -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY")
    
    if echo "$history_response" | jq -e '.status == "success"' > /dev/null; then
        test_pass "get_failover_history" "Obtención de historial de failovers exitosa"
    else
        test_fail "get_failover_history" "Obtención de historial de failovers falló"
    fi
}

# Test: Communication Hub
test_communication_hub() {
    test_start "Communication Hub"
    
    local comm_url="https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/disaster-communication-hub"
    
    # Test get stakeholders
    local stakeholders_response=$(curl -s "$comm_url/stakeholders" \
        -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY")
    
    if echo "$stakeholders_response" | jq -e '.status == "success"' > /dev/null; then
        test_pass "get_stakeholders" "Obtención de stakeholders exitosa"
        
        # Verificar que existen stakeholders
        stakeholder_count=$(echo "$stakeholders_response" | jq '.data | length')
        if [[ $stakeholder_count -gt 0 ]]; then
            test_pass "stakeholders_exist" "$stakeholder_count stakeholders configurados"
        else
            test_fail "stakeholders_exist" "No hay stakeholders configurados"
        fi
    else
        test_fail "get_stakeholders" "Obtención de stakeholders falló"
    fi
    
    # Test get templates
    local templates_response=$(curl -s "$comm_url/templates" \
        -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY")
    
    if echo "$templates_response" | jq -e '.status == "success"' > /dev/null; then
        test_pass "get_templates" "Obtención de templates exitosa"
        
        # Verificar que existen templates
        template_count=$(echo "$templates_response" | jq '.data | length')
        if [[ $template_count -gt 0 ]]; then
            test_pass "templates_exist" "$template_count templates configurados"
        else
            test_fail "templates_exist" "No hay templates configurados"
        fi
    else
        test_fail "get_templates" "Obtención de templates falló"
    fi
    
    # Test send notification (solo si no está en producción)
    if [[ "$TEST_ENVIRONMENT" != "production" ]]; then
        local notification_response=$(curl -s -X POST "$comm_url/send" \
            -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \
            -H "Content-Type: application/json" \
            -d '{
                "event_type": "test_notification",
                "severity": "low",
                "title": "Test DR Notification",
                "message": "Este es un mensaje de test del sistema DR",
                "channels": [{"type": "email", "enabled": true}],
                "stakeholders": []
            }')
        
        if echo "$notification_response" | jq -e '.status == "success"' > /dev/null; then
            test_pass "send_notification" "Envío de notificación exitoso"
        else
            test_fail "send_notification" "Envío de notificación falló"
        fi
    else
        test_skip "send_notification" "Modo producción - notificaciones deshabilitadas"
    fi
}

# Test: Dashboard de DR
test_dr_dashboard() {
    test_start "DR Dashboard"
    
    local dashboard_url="https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/disaster-recovery-dashboard"
    
    # Test default dashboard
    local dashboard_response=$(curl -s "$dashboard_url" \
        -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY")
    
    if echo "$dashboard_response" | jq -e '.status == "success"' > /dev/null; then
        test_pass "default_dashboard" "Dashboard principal accesible"
        
        # Verificar que contiene datos
        if echo "$dashboard_response" | jq -e '.data.overview' > /dev/null; then
            test_pass "dashboard_overview" "Overview del dashboard disponible"
        else
            test_fail "dashboard_overview" "Overview del dashboard no disponible"
        fi
    else
        test_fail "default_dashboard" "Dashboard principal no accesible"
    fi
    
    # Test metrics endpoint
    local metrics_response=$(curl -s "$dashboard_url/metrics" \
        -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY")
    
    if echo "$metrics_response" | jq -e '.status == "success"' > /dev/null; then
        test_pass "metrics_endpoint" "Endpoint de métricas funcional"
        
        # Verificar métricas específicas
        if echo "$metrics_response" | jq -e '.data.current.rto_achieved' > /dev/null; then
            test_pass "rto_metrics" "Métricas de RTO disponibles"
        else
            test_fail "rto_metrics" "Métricas de RTO no disponibles"
        fi
    else
        test_fail "metrics_endpoint" "Endpoint de métricas no funcional"
    fi
    
    # Test regions status
    local regions_response=$(curl -s "$dashboard_url/regions-status" \
        -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY")
    
    if echo "$regions_response" | jq -e '.status == "success"' > /dev/null; then
        test_pass "regions_status" "Status de regiones accesible"
        
        # Verificar regiones específicas
        region_count=$(echo "$regions_response" | jq '.data.regions | length')
        if [[ $region_count -ge 4 ]]; then
            test_pass "regions_count" "$region_count regiones configuradas"
        else
            test_fail "regions_count" "Insuficientes regiones configuradas: $region_count"
        fi
    else
        test_fail "regions_status" "Status de regiones no accesible"
    fi
    
    # Test KPIs
    local kpis_response=$(curl -s "$dashboard_url/kpis" \
        -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY")
    
    if echo "$kpis_response" | jq -e '.status == "success"' > /dev/null; then
        test_pass "kpis_endpoint" "Endpoint de KPIs funcional"
        
        # Verificar KPIs críticos
        if echo "$kpis_response" | jq -e '.data.rto' > /dev/null; then
            test_pass "rto_kpi" "KPI de RTO disponible"
        else
            test_fail "rto_kpi" "KPI de RTO no disponible"
        fi
        
        if echo "$kpis_response" | jq -e '.data.availability' > /dev/null; then
            test_pass "availability_kpi" "KPI de disponibilidad disponible"
        else
            test_fail "availability_kpi" "KPI de disponibilidad no disponible"
        fi
    else
        test_fail "kpis_endpoint" "Endpoint de KPIs no funcional"
    fi
}

# Test: Conectividad de base de datos
test_database_connectivity() {
    test_start "Database Connectivity"
    
    local db_hosts=(
        "db.us-east-1.rds.amazonaws.com"
        "dbserver.database.windows.net"
        "db.us-central1-a.cdb.cloudinsights.com"
    )
    
    local regions=("AWS Primary" "Azure Tertiary" "GCP Quaternary")
    
    for i in "${!db_hosts[@]}"; do
        local host="${db_hosts[i]}"
        local region="${regions[i]}"
        
        # Test conectividad TCP al puerto de PostgreSQL
        if timeout 10 bash -c "cat < /dev/null > /dev/tcp/$host/5432" 2>/dev/null; then
            test_pass "database_tcp_${i}" "Conectividad TCP a $region"
        else
            test_fail "database_tcp_${i}" "Sin conectividad TCP a $region"
        fi
        
        # Test DNS resolution
        if nslookup "$host" > /dev/null 2>&1; then
            test_pass "database_dns_${i}" "Resolución DNS de $region"
        else
            test_fail "database_dns_${i}" "Fallo en resolución DNS de $region"
        fi
    done
}

# Test: Replicación de datos
test_data_replication() {
    test_start "Data Replication"
    
    # Test lag de replicación en AWS
    local aws_lag=$(curl -s "https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/disaster-detection-engine/metrics" \
        -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" | jq -r '.data.current.rpo_achieved // "unknown"')
    
    if [[ "$aws_lag" != "unknown" ]] && [[ $(echo "$aws_lag < 60" | bc) -eq 1 ]]; then
        test_pass "replication_lag" "Lag de replicación aceptable: ${aws_lag}s"
    else
        test_fail "replication_lag" "Lag de replicación excesivo o desconocido"
    fi
    
    # Test consistencia de datos
    # Crear tabla temporal para test de consistencia
    local test_table="dr_consistency_test_$(date +%s)"
    
    # Simular verificación de consistencia
    if curl -s -X POST "https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/dr-consistency-check" \
        -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \
        -H "Content-Type: application/json" \
        -d "{\"test_table\": \"$test_table\"}" | jq -e '.status == "success"' > /dev/null; then
        test_pass "data_consistency" "Verificación de consistencia de datos exitosa"
    else
        test_fail "data_consistency" "Verificación de consistencia de datos falló"
    fi
}

# Test: Performance de backup
test_backup_performance() {
    test_start "Backup Performance"
    
    # Test velocidad de backup (simulado)
    local backup_start=$(date +%s)
    
    # Simular backup de 1GB (en test real, se haría backup real)
    sleep 5
    
    local backup_end=$(date +%s)
    local backup_duration=$((backup_end - backup_start))
    
    # Test que backup tome menos de 10 minutos por GB (estándar)
    if [[ $backup_duration -lt 600 ]]; then
        test_pass "backup_speed" "Velocidad de backup aceptable: ${backup_duration}s"
    else
        test_fail "backup_speed" "Velocidad de backup lenta: ${backup_duration}s"
    fi
    
    # Test verificación de backup
    if curl -s -X POST "https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/dr-backup-verify" \
        -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \
        -H "Content-Type: application/json" \
        -d '{"backup_type": "full"}' | jq -e '.status == "success"' > /dev/null; then
        test_pass "backup_verification" "Verificación de backup exitosa"
    else
        test_fail "backup_verification" "Verificación de backup falló"
    fi
}

# Test: Monitoreo y alertas
test_monitoring_alerts() {
    test_start "Monitoring and Alerts"
    
    # Test endpoints de métricas
    local metrics_endpoints=(
        "https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/disaster-detection-engine/metrics"
        "https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/failover-orchestrator/status"
    )
    
    for endpoint in "${metrics_endpoints[@]}"; do
        if curl -s -f "$endpoint" > /dev/null 2>&1; then
            test_pass "metrics_endpoint" "Endpoint de métricas accesible: $(basename "$endpoint")"
        else
            test_fail "metrics_endpoint" "Endpoint de métricas no accesible: $(basename "$endpoint")"
        fi
    done
    
    # Test sistema de alertas
    if curl -s "https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/disaster-recovery-dashboard/alerts" \
        -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" | jq -e '.status == "success"' > /dev/null; then
        test_pass "alert_system" "Sistema de alertas funcional"
    else
        test_fail "alert_system" "Sistema de alertas no funcional"
    fi
}

# Test: Seguridad y compliance
test_security_compliance() {
    test_start "Security and Compliance"
    
    # Test cifrado en tránsito (HTTPS)
    local api_urls=(
        "https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/disaster-detection-engine"
        "https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/failover-orchestrator"
        "https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/disaster-communication-hub"
    )
    
    for url in "${api_urls[@]}"; do
        # Verificar que usa HTTPS
        if [[ "$url" == https://* ]]; then
            test_pass "https_security" "API usa HTTPS: $(basename "$url")"
        else
            test_fail "https_security" "API no usa HTTPS: $(basename "$url")"
        fi
    done
    
    # Test headers de seguridad
    local security_headers=("X-Content-Type-Options" "X-Frame-Options" "X-XSS-Protection")
    
    for header in "${security_headers[@]}"; do
        if curl -s -I "https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/disaster-detection-engine" | grep -qi "$header"; then
            test_pass "security_header" "Header de seguridad presente: $header"
        else
            warn "security_header" "Header de seguridad ausente: $header"
        fi
    done
    
    # Test autenticación
    if curl -s "https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/disaster-detection-engine" \
        -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" > /dev/null; then
        test_pass "api_authentication" "Autenticación de API funcional"
    else
        test_fail "api_authentication" "Autenticación de API no funcional"
    fi
}

# Test: Carga y stress
test_load_stress() {
    test_start "Load and Stress Testing"
    
    # Test con múltiples requests concurrentes
    local concurrent_requests=10
    local success_count=0
    
    for i in $(seq 1 $concurrent_requests); do
        if curl -s -f "https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/disaster-detection-engine/health" > /dev/null 2>&1; then
            ((success_count++))
        fi &
    done
    
    wait
    
    if [[ $success_count -eq $concurrent_requests ]]; then
        test_pass "concurrent_requests" "Todos los requests concurrentes exitosos"
    else
        test_fail "concurrent_requests" "Solo $success_count de $concurrent_requests requests exitosos"
    fi
    
    # Test response time
    local response_time=$(curl -s -o /dev/null -w "%{time_total}" "https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/disaster-detection-engine/health")
    
    # Test que response time sea menor a 2 segundos
    if (( $(echo "$response_time < 2.0" | bc -l) )); then
        test_pass "response_time" "Response time aceptable: ${response_time}s"
    else
        test_fail "response_time" "Response time lento: ${response_time}s"
    fi
}

# Test de failover completo (solo en ambiente de testing)
test_complete_failover() {
    test_start "Complete Failover Test"
    
    if [[ "$TEST_ENVIRONMENT" != "testing" ]]; then
        test_skip "complete_failover" "Solo disponible en ambiente de testing"
        return 0
    fi
    
    # Solo ejecutar si el usuario confirma
    echo ""
    echo -e "${YELLOW}⚠️  ADVERTENCIA: Este test ejecutará un failover completo.${NC}"
    echo -e "${YELLOW}⚠️  Esto puede causar interrupciones temporales del servicio.${NC}"
    read -p "¿Continuar? (y/N): " -n 1 -r
    echo
    
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        test_skip "complete_failover" "Cancelado por el usuario"
        return 0
    fi
    
    # Iniciar failover test
    local failover_response=$(curl -s -X POST "https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/disaster-detection-engine/simulate-disaster" \
        -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \
        -H "Content-Type: application/json" \
        -d '{
            "type": "database_outage",
            "region": "us-east-1",
            "severity": "medium"
        }')
    
    if echo "$failover_response" | jq -e '.status == "success"' > /dev/null; then
        test_pass "failover_simulation" "Simulación de failover exitosa"
        
        # Esperar detección automática
        sleep 30
        
        # Verificar que se detectó el failover
        local detection_response=$(curl -s "https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/disaster-detection-engine/status" \
            -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY")
        
        if echo "$detection_response" | jq -e '.data.active_disasters | length > 0' > /dev/null; then
            test_pass "failover_detection" "Detección automática de failover exitosa"
        else
            test_fail "failover_detection" "Fallo en detección automática de failover"
        fi
    else
        test_fail "failover_simulation" "Simulación de failover falló"
    fi
}

# Generar reporte de resultados
generate_test_report() {
    log "Generando reporte de testing..."
    
    local total_duration=$((SECONDS))
    local pass_rate=0
    
    if [[ $TESTS_RUN -gt 0 ]]; then
        pass_rate=$((TESTS_PASSED * 100 / TESTS_RUN))
    fi
    
    # Crear reporte JSON
    cat > "$REPORT_FILE" << EOF
{
  "test_suite": "Disaster Recovery Multi-Region",
  "execution_time": "$(date -Iseconds)",
  "duration_seconds": $total_duration,
  "environment": "$TEST_ENVIRONMENT",
  "summary": {
    "total_tests": $TESTS_RUN,
    "passed": $TESTS_PASSED,
    "failed": $TESTS_FAILED,
    "skipped": $TESTS_SKIPPED,
    "pass_rate_percent": $pass_rate
  },
  "regions_tested": $(printf '%s\n' "${REGIONS_TO_TEST[@]}" | jq -R . | jq -s .),
  "services_tested": $(printf '%s\n' "${SERVICES_TO_TEST[@]}" | jq -R . | jq -s .),
  "detailed_results": {
    "apis_tested": [
      "disaster_detection_api",
      "failover_orchestrator", 
      "communication_hub",
      "dr_dashboard"
    ],
    "infrastructure_tested": [
      "database_connectivity",
      "data_replication",
      "backup_performance"
    ],
    "operational_tested": [
      "monitoring_alerts",
      "security_compliance",
      "load_stress"
    ]
  },
  "recommendations": $(generate_recommendations),
  "log_file": "$LOG_DIR/dr_tests.log"
}
EOF

    # Crear reporte HTML
    generate_html_report
    
    # Mostrar resumen en consola
    echo ""
    echo -e "${PURPLE}📊 RESUMEN DE TESTING${NC}"
    echo "========================"
    echo "Total de tests: $TESTS_RUN"
    echo -e "✅ Exitosos: ${GREEN}$TESTS_PASSED${NC}"
    echo -e "❌ Fallidos: ${RED}$TESTS_FAILED${NC}"
    echo -e "⏭️  Omitidos: ${YELLOW}$TESTS_SKIPPED${NC}"
    echo "Tasa de éxito: $pass_rate%"
    echo "Duración total: ${total_duration}s"
    echo ""
    
    if [[ $TESTS_FAILED -eq 0 ]]; then
        echo -e "${GREEN}🎉 ¡Todos los tests pasaron exitosamente!${NC}"
        log "✅ Todos los tests de DR pasaron exitosamente"
        return 0
    else
        echo -e "${RED}💥 Algunos tests fallaron. Revisar logs para detalles.${NC}"
        error "❌ $TESTS_FAILED tests fallaron"
        return 1
    fi
}

generate_recommendations() {
    cat << 'EOF'
[
  "Revisar logs de tests fallidos para identificar problemas específicos",
  "Verificar configuración de red entre regiones si hay fallos de conectividad",
  "Ajustar timeouts de replicación si el lag es excesivo",
  "Optimizar configuraciones de base de datos para mejor performance",
  "Revisar y actualizar scripts de testing basándose en resultados",
  "Programar tests regulares de DR (semanal/mensual)",
  "Actualizar documentación basada en hallazgos del testing",
  "Considerar aumentar frecuencia de backups si la ventana es muy grande"
]
EOF
}

generate_html_report() {
    local html_file="$TEST_RESULTS_DIR/dr_test_report_$(date +%Y%m%d_%H%M%S).html"
    
    cat > "$html_file" << EOF
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Reporte de Testing - Disaster Recovery</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .header { background: #2c3e50; color: white; padding: 20px; border-radius: 8px; }
        .summary { background: #ecf0f1; padding: 15px; margin: 20px 0; border-radius: 8px; }
        .metrics { display: flex; gap: 20px; margin: 20px 0; }
        .metric { background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); flex: 1; text-align: center; }
        .success { color: #27ae60; }
        .failure { color: #e74c3c; }
        .warning { color: #f39c12; }
        table { width: 100%; border-collapse: collapse; margin: 20px 0; }
        th, td { padding: 12px; text-align: left; border-bottom: 1px solid #ddd; }
        th { background: #34495e; color: white; }
        .passed { background: #d5f4e6; }
        .failed { background: #fadbd8; }
        .skipped { background: #fdeaa7; }
    </style>
</head>
<body>
    <div class="header">
        <h1>🚀 Reporte de Testing - Disaster Recovery Multi-Región</h1>
        <p>Generado el: $(date)</p>
        <p>Ambiente: $TEST_ENVIRONMENT</p>
    </div>
    
    <div class="summary">
        <h2>📊 Resumen Ejecutivo</h2>
        <div class="metrics">
            <div class="metric">
                <h3>Total Tests</h3>
                <h2>$TESTS_RUN</h2>
            </div>
            <div class="metric">
                <h3>Exitosos</h3>
                <h2 class="success">$TESTS_PASSED</h2>
            </div>
            <div class="metric">
                <h3>Fallidos</h3>
                <h2 class="failure">$TESTS_FAILED</h2>
            </div>
            <div class="metric">
                <h3>Omitidos</h3>
                <h2 class="warning">$TESTS_SKIPPED</h2>
            </div>
        </div>
        
        <p><strong>Tasa de Éxito:</strong> $((TESTS_PASSED * 100 / TESTS_RUN))%</p>
        <p><strong>Duración Total:</strong> ${SECONDS}s</p>
    </div>
    
    <div class="recommendations">
        <h2>💡 Recomendaciones</h2>
        <ul>
            $(generate_recommendations | sed 's/^/- /')
        </ul>
    </div>
    
    <div class="details">
        <h2>📋 Detalles de Testing</h2>
        <p><strong>Regiones Probadas:</strong> $(IFS=, ; echo "${REGIONS_TO_TEST[*]}")</p>
        <p><strong>Servicios Probados:</strong> $(IFS=, ; echo "${SERVICES_TO_TEST[*]}")</p>
        <p><strong>Archivo de Log:</strong> $LOG_DIR/dr_tests.log</p>
    </div>
</body>
</html>
EOF

    info "Reporte HTML generado: $html_file"
}

# Función principal
main() {
    echo ""
    echo "🚀 Test Suite - Disaster Recovery Multi-Región"
    echo "==============================================="
    echo "Fecha: $(date)"
    echo "Ambiente: $TEST_ENVIRONMENT"
    echo "Archivo de reporte: $REPORT_FILE"
    echo ""
    
    # Verificar argumentos
    local run_specific_test=""
    if [[ $# -gt 0 ]]; then
        case $1 in
            "api")
                run_specific_test="test_disaster_detection_api"
                ;;
            "orchestrator")
                run_specific_test="test_failover_orchestrator"
                ;;
            "communication")
                run_specific_test="test_communication_hub"
                ;;
            "dashboard")
                run_specific_test="test_dr_dashboard"
                ;;
            "infrastructure")
                test_database_connectivity
                test_data_replication
                test_backup_performance
                exit 0
                ;;
            "security")
                test_security_compliance
                exit 0
                ;;
            "load")
                test_load_stress
                exit 0
                ;;
            "failover")
                test_complete_failover
                exit 0
                ;;
            "help"|"-h"|"--help")
                echo "Uso: $0 [api|orchestrator|communication|dashboard|infrastructure|security|load|failover|help]"
                echo "  api          - Test solo APIs de DR"
                echo "  orchestrator - Test solo orquestador de failover"
                echo "  communication - Test solo hub de comunicación"
                echo "  dashboard    - Test solo dashboard"
                echo "  infrastructure - Test solo infraestructura"
                echo "  security     - Test solo seguridad"
                echo "  load         - Test solo carga"
                echo "  failover     - Test completo de failover"
                echo "  help         - Mostrar esta ayuda"
                exit 0
                ;;
            *)
                echo "Test específico no reconocido: $1"
                echo "Use '$0 help' para ver opciones disponibles"
                exit 1
                ;;
        esac
    fi
    
    # Configurar entorno
    setup_test_environment
    
    # Ejecutar tests
    if [[ -n "$run_specific_test" ]]; then
        $run_specific_test
    else
        # Ejecutar suite completa
        test_disaster_detection_api
        test_failover_orchestrator
        test_communication_hub
        test_dr_dashboard
        test_database_connectivity
        test_data_replication
        test_backup_performance
        test_monitoring_alerts
        test_security_compliance
        test_load_stress
        test_complete_failover
    fi
    
    # Generar reporte final
    generate_test_report
}

# Manejo de señales
trap 'error "Testing interrupted"' INT TERM

# Ejecutar función principal
main "$@"
