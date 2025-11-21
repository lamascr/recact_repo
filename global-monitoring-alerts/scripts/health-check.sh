#!/bin/bash

# Script de Health Check para Global Monitoring System
# Verifica el estado de todos los componentes del sistema

set -e

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Estado global
HEALTH_STATUS=0

# Logging functions
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[✓]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[⚠]${NC} $1"
}

log_error() {
    echo -e "${RED}[✗]${NC} $1"
    HEALTH_STATUS=1
}

# Banner
echo -e "${BLUE}"
echo "╔══════════════════════════════════════════════════════════════╗"
echo "║          🔍 GLOBAL MONITORING SYSTEM HEALTH CHECK           ║"
echo "╚══════════════════════════════════════════════════════════════╝"
echo -e "${NC}"

# Verificar servicios Docker
check_docker_services() {
    echo
    log_info "🔧 Verificando servicios Docker..."
    
    local services=(
        "monitoring-prometheus"
        "monitoring-grafana" 
        "monitoring-elasticsearch"
        "monitoring-logstash"
        "monitoring-kibana"
        "monitoring-jaeger"
        "monitoring-influxdb"
        "monitoring-redis"
        "monitoring-alertmanager"
        "core-metrics-collector"
        "core-log-aggregator"
        "core-tracing-engine"
        "core-alerting-ml"
        "core-sla-monitor"
        "core-incident-manager"
        "regional-metrics-us"
        "regional-metrics-eu"
        "regional-metrics-asia"
        "ml-anomaly-detector"
        "ml-pattern-analyzer"
        "ml-predictive-models"
        "monitoring-dashboard"
        "monitoring-nginx"
    )
    
    local running_services=0
    local total_services=${#services[@]}
    
    for service in "${services[@]}"; do
        if docker ps --format '{{.Names}}' | grep -q "^${service}$"; then
            log_success "Servicio ejecutándose: $service"
            ((running_services++))
        else
            log_error "Servicio no ejecutándose: $service"
        fi
    done
    
    echo
    log_info "Servicios ejecutándose: $running_services/$total_services"
    
    if [ $running_services -eq $total_services ]; then
        log_success "Todos los servicios Docker están ejecutándose"
    elif [ $running_services -gt $((total_services * 80 / 100)) ]; then
        log_warning "Mayoría de servicios ejecutándose ($running_services/$total_services)"
    else
        log_error "Muchos servicios no están ejecutándose ($running_services/$total_services)"
    fi
}

# Verificar endpoints HTTP
check_http_endpoints() {
    echo
    log_info "🌐 Verificando endpoints HTTP..."
    
    local endpoints=(
        "http://localhost:8080/health:Metrics Collector"
        "http://localhost:8083/health:Alerting ML"
        "http://localhost:8084/health:SLA Monitor"
        "http://localhost:8085/health:Incident Manager"
        "http://localhost:9090/-/healthy:Prometheus"
        "http://localhost:9093/-/healthy:AlertManager"
        "http://localhost:3000/api/health:Grafana"
        "http://localhost:9200/_cluster/health:Elasticsearch"
        "http://localhost:5601/api/status:Kibana"
        "http://localhost:16686/api/services:Jaeger"
        "http://localhost:8086/health:InfluxDB"
        "http://localhost:6379:Redis"
        "http://localhost:8086/:Dashboard Web"
    )
    
    local healthy_endpoints=0
    local total_endpoints=${#endpoints[@]}
    
    for endpoint_info in "${endpoints[@]}"; do
        local url=$(echo "$endpoint_info" | cut -d':' -f1-)
        local name=$(echo "$endpoint_info" | cut -d':' -f2-)
        
        if curl -s -f "$url" > /dev/null 2>&1; then
            log_success "Endpoint saludable: $name"
            ((healthy_endpoints++))
        else
            log_error "Endpoint no responde: $name ($url)"
        fi
    done
    
    echo
    log_info "Endpoints saludables: $healthy_endpoints/$total_endpoints"
    
    if [ $healthy_endpoints -eq $total_endpoints ]; then
        log_success "Todos los endpoints responden correctamente"
    elif [ $healthy_endpoints -gt $((total_endpoints * 80 / 100)) ]; then
        log_warning "Mayoría de endpoints responden ($healthy_endpoints/$total_endpoints)"
    else
        log_error "Muchos endpoints no responden ($healthy_endpoints/$total_endpoints)"
    fi
}

# Verificar métricas de Prometheus
check_prometheus_metrics() {
    echo
    log_info "📊 Verificando métricas de Prometheus..."
    
    # Obtener métricas de ejemplo
    local metrics_to_check=(
        "up"
        "http_requests_total"
        "container_cpu_usage_seconds_total"
        "container_memory_usage_bytes"
        "node_memory_MemTotal_bytes"
    )
    
    local working_metrics=0
    
    for metric in "${metrics_to_check[@]}"; do
        if curl -s "http://localhost:9090/api/v1/query?query=${metric}" | jq -e '.status == "success"' > /dev/null 2>&1; then
            log_success "Métrica disponible: $metric"
            ((working_metrics++))
        else
            log_error "Métrica no disponible: $metric"
        fi
    done
    
    log_info "Métricas funcionando: $working_metrics/${#metrics_to_check[@]}"
}

# Verificar almacenamiento
check_storage() {
    echo
    log_info "💾 Verificando almacenamiento..."
    
    # Verificar espacios en disco
    local disk_usage=$(df -h / | awk 'NR==2 {print $5}' | sed 's/%//')
    
    if [ "$disk_usage" -lt 80 ]; then
        log_success "Espacio en disco disponible: ${disk_usage}%"
    elif [ "$disk_usage" -lt 90 ]; then
        log_warning "Espacio en disco limitado: ${disk_usage}%"
    else
        log_error "Espacio en disco crítico: ${disk_usage}%"
    fi
    
    # Verificar permisos de directorios importantes
    local dirs=(
        "logs"
        "data"
        "config"
        "reports"
        "models"
    )
    
    for dir in "${dirs[@]}"; do
        if [ -d "$dir" ] && [ -r "$dir" ] && [ -w "$dir" ]; then
            log_success "Directorio accesible: $dir"
        else
            log_error "Directorio inaccesible: $dir"
        fi
    done
}

# Verificar conectividad de base de datos
check_databases() {
    echo
    log_info "🗄️ Verificando conectividad de bases de datos..."
    
    # Verificar InfluxDB
    if curl -s -f "http://localhost:8086/health" > /dev/null 2>&1; then
        log_success "InfluxDB: Conexión exitosa"
    else
        log_error "InfluxDB: No responde"
    fi
    
    # Verificar Redis
    if docker exec monitoring-redis redis-cli ping 2>/dev/null | grep -q "PONG"; then
        log_success "Redis: Conexión exitosa"
    else
        log_error "Redis: No responde"
    fi
    
    # Verificar Elasticsearch
    if curl -s "http://localhost:9200/_cluster/health?pretty" | jq -e '.status == "green" or .status == "yellow"' > /dev/null 2>&1; then
        log_success "Elasticsearch: Cluster saludable"
    else
        log_error "Elasticsearch: Cluster no saludable"
    fi
}

# Verificar configuración de ML
check_ml_configuration() {
    echo
    log_info "🤖 Verificando configuración de ML..."
    
    # Verificar directorios de modelos
    local ml_dirs=(
        "models/anomaly"
        "models/patterns"
        "models/predictive"
        "data/training"
    )
    
    for dir in "${ml_dirs[@]}"; do
        if [ -d "$dir" ]; then
            log_success "Directorio ML existe: $dir"
        else
            log_warning "Directorio ML no existe: $dir"
        fi
    done
    
    # Verificar archivos de configuración ML
    local ml_configs=(
        "config/alerting/alerting.yml"
        "config/incidents/incidents.yml"
    )
    
    for config in "${ml_configs[@]}"; do
        if [ -f "$config" ]; then
            log_success "Configuración ML existe: $config"
        else
            log_warning "Configuración ML no existe: $config"
        fi
    done
}

# Verificar logs de errores
check_error_logs() {
    echo
    log_info "📋 Verificando logs de errores..."
    
    local log_files=(
        "logs/metrics_collector.log"
        "logs/alerting_ml.log"
        "logs/sla_monitor.log"
        "logs/incident_manager.log"
    )
    
    local recent_errors=0
    
    for log_file in "${log_files[@]}"; do
        if [ -f "$log_file" ]; then
            # Contar errores en las últimas 24 horas
            local errors=$(find "$log_file" -mtime -1 -exec grep -i "error\|exception\|critical" {} \; 2>/dev/null | wc -l)
            if [ "$errors" -eq 0 ]; then
                log_success "Sin errores recientes en: $log_file"
            elif [ "$errors" -lt 10 ]; then
                log_warning "Pocos errores recientes ($errors) en: $log_file"
            else
                log_error "Muchos errores recientes ($errors) en: $log_file"
            fi
            ((recent_errors += errors))
        else
            log_warning "Archivo de log no existe: $log_file"
        fi
    done
    
    if [ $recent_errors -eq 0 ]; then
        log_success "No hay errores recientes en los logs"
    else
        log_warning "Total de errores recientes: $recent_errors"
    fi
}

# Verificar métricas de rendimiento
check_performance_metrics() {
    echo
    log_info "⚡ Verificando métricas de rendimiento..."
    
    # CPU Usage
    local cpu_usage=$(top -bn1 | grep "Cpu(s)" | awk '{print $2}' | cut -d'%' -f1)
    if (( $(echo "$cpu_usage < 80" | bc -l) )); then
        log_success "Uso de CPU normal: ${cpu_usage}%"
    else
        log_warning "Uso de CPU elevado: ${cpu_usage}%"
    fi
    
    # Memory Usage
    local memory_usage=$(free | grep Mem | awk '{printf "%.1f", $3/$2 * 100.0}')
    if (( $(echo "$memory_usage < 80" | bc -l) )); then
        log_success "Uso de memoria normal: ${memory_usage}%"
    else
        log_warning "Uso de memoria elevado: ${memory_usage}%"
    fi
    
    # Network latency a servicios internos
    local internal_services=("localhost:8080" "localhost:8083" "localhost:9090")
    
    for service in "${internal_services[@]}"; do
        local host=$(echo "$service" | cut -d':' -f1)
        local port=$(echo "$service" | cut -d':' -f2)
        local latency=$(curl -o /dev/null -s -w '%{time_total}\n' "http://$service/health" 2>/dev/null || echo "999")
        
        if (( $(echo "$latency < 1" | bc -l) )); then
            log_success "Latencia normal a $service: ${latency}s"
        else
            log_warning "Latencia alta a $service: ${latency}s"
        fi
    done
}

# Generar reporte de salud
generate_health_report() {
    echo
    log_info "📋 Generando reporte de salud..."
    
    local report_file="reports/health-check-$(date +%Y%m%d-%H%M%S).json"
    local timestamp=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
    
    # Verificar si el directorio reports existe
    mkdir -p reports
    
    cat > "$report_file" << EOF
{
  "timestamp": "$timestamp",
  "system": "Global Monitoring System",
  "version": "1.0.0",
  "overall_status": "$( [ $HEALTH_STATUS -eq 0 ] && echo "healthy" || echo "degraded" )",
  "components": {
    "docker_services": "checked",
    "http_endpoints": "checked", 
    "database_connectivity": "checked",
    "storage": "checked",
    "ml_configuration": "checked",
    "performance_metrics": "checked"
  },
  "metrics": {
    "services_running": "assessed",
    "endpoints_responsive": "assessed",
    "storage_available": "assessed",
    "performance_normal": "assessed"
  },
  "recommendations": [
    "Verificar servicios que no estén ejecutándose",
    "Revisar logs de errores para troubleshooting",
    "Considerar aumentar recursos si performance es degradada",
    "Actualizar modelos ML si es necesario"
  ]
}
EOF

    log_success "Reporte de salud generado: $report_file"
}

# Función principal
main() {
    log_info "Iniciando health check completo..."
    
    local start_time=$(date +%s)
    
    # Ejecutar verificaciones
    check_docker_services
    check_http_endpoints
    check_prometheus_metrics
    check_storage
    check_databases
    check_ml_configuration
    check_error_logs
    check_performance_metrics
    
    # Generar reporte
    generate_health_report
    
    local end_time=$(date +%s)
    local duration=$((end_time - start_time))
    
    echo
    log_info "Health check completado en $duration segundos"
    
    if [ $HEALTH_STATUS -eq 0 ]; then
        log_success "🎉 Sistema Global de Monitoring está saludable"
        echo
        echo -e "${GREEN}✅ Estado general: HEALTHY${NC}"
        echo -e "${BLUE}📊 Dashboards disponibles:${NC}"
        echo "   • Dashboard Ejecutivo: http://localhost:8086"
        echo "   • Grafana: http://localhost:3000"
        echo "   • Kibana: http://localhost:5601"
        echo "   • Jaeger: http://localhost:16686"
    else
        log_warning "⚠️ Sistema Global de Monitoring tiene problemas"
        echo
        echo -e "${YELLOW}⚠️ Estado general: DEGRADED${NC}"
        echo -e "${RED}❌ Revise los errores anteriores y los logs${NC}"
    fi
    
    return $HEALTH_STATUS
}

# Ejecutar función principal
if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
    main "$@"
fi