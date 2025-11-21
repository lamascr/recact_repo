#!/bin/bash

# Script de Instalación y Despliegue del Sistema Global de Monitoring
# Global Monitoring and Alerting System Setup

set -e

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Logging functions
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Banner
echo -e "${BLUE}"
echo "╔══════════════════════════════════════════════════════════════════════════════╗"
echo "║                                                                              ║"
echo "║           🌐 GLOBAL MONITORING AND ALERTING SYSTEM 🌐                        ║"
echo "║                                                                              ║"
echo "║              Sistema de Observabilidad Distribuida con ML                    ║"
echo "║                                                                              ║"
echo "╚══════════════════════════════════════════════════════════════════════════════╝"
echo -e "${NC}"

# Verificar dependencias
check_dependencies() {
    log_info "Verificando dependencias del sistema..."
    
    local deps=("docker" "docker-compose" "python3" "pip3" "node" "npm")
    local missing_deps=()
    
    for dep in "${deps[@]}"; do
        if ! command -v "$dep" &> /dev/null; then
            missing_deps+=("$dep")
        fi
    done
    
    if [ ${#missing_deps[@]} -ne 0 ]; then
        log_error "Dependencias faltantes: ${missing_deps[*]}"
        log_info "Por favor instale las dependencias faltantes antes de continuar."
        exit 1
    fi
    
    # Verificar versión de Docker Compose
    if ! docker-compose --version | grep -q "v2"; then
        log_warning "Se recomienda Docker Compose v2 o superior"
    fi
    
    log_success "Todas las dependencias están disponibles"
}

# Crear directorios necesarios
setup_directories() {
    log_info "Creando estructura de directorios..."
    
    local dirs=(
        "logs"
        "data/prometheus"
        "data/grafana"
        "data/elasticsearch"
        "data/influxdb"
        "data/redis"
        "models/anomaly"
        "models/patterns"
        "models/predictive"
        "data/training"
        "data/patterns"
        "data/predictive"
        "config/ssl"
        "config/nginx"
        "config/alerting"
        "config/incidents"
        "reports/daily"
        "reports/weekly"
        "reports/monthly"
        "reports/alerts"
        "reports/sla"
    )
    
    for dir in "${dirs[@]}"; do
        mkdir -p "$dir"
        log_info "Creado directorio: $dir"
    done
    
    # Configurar permisos
    chmod -R 755 data/* logs/ reports/
    
    log_success "Estructura de directorios creada"
}

# Configurar variables de entorno
setup_environment() {
    log_info "Configurando variables de entorno..."
    
    cat > .env << EOF
# ===== CONFIGURACIÓN GLOBAL =====

# URLs de servicios
PROMETHEUS_URL=http://prometheus:9090
INFLUXDB_URL=http://influxdb:8086
REDIS_URL=redis://redis:6379
ELASTICSEARCH_URL=http://elasticsearch:9200
JAEGER_URL=http://jaeger:14268
GRAFANA_URL=http://grafana:3000
KIBANA_URL=http://kibana:5601

# Configuración de logging
LOG_LEVEL=INFO
LOG_RETENTION_DAYS=30

# Configuración de ML
ML_MODELS_PATH=/models
ANOMALY_DETECTION_ENABLED=true
PREDICTION_THRESHOLD=0.8

# Configuración de alertas
ALERT_THRESHOLD_CRITICAL=0.9
ALERT_THRESHOLD_WARNING=0.7
ESCALATION_MINUTES=5

# Configuración de regiones
REGIONS=us-east-1,eu-west-1,ap-southeast-1
PRIMARY_REGION=us-east-1

# Configuración de rendimiento
MAX_METRICS_PER_SECOND=1000
MAX_MEMORY_USAGE_MB=2048
WORKER_THREADS=4

# Configuración de seguridad
ENABLE_AUTHENTICATION=false
API_KEY=dev-key-$(openssl rand -hex 32)

# Configuración de SSL/TLS
SSL_ENABLED=false
SSL_CERT_PATH=./config/ssl/cert.pem
SSL_KEY_PATH=./config/ssl/key.pem

# Configuración de notificaciones
SMTP_SERVER=localhost
SMTP_PORT=587
SMTP_USERNAME=alerts@company.com
SMTP_PASSWORD=password
SLACK_WEBHOOK_URL=
PAGERDUTY_API_KEY=

# Configuración de base de datos
DB_HOST=localhost
DB_PORT=5432
DB_NAME=monitoring
DB_USER=monitoring
DB_PASSWORD=$(openssl rand -hex 16)

# Configuración de timezone
TIMEZONE=UTC
EOF

    log_success "Variables de entorno configuradas en .env"
}

# Generar certificados SSL autofirmados
generate_ssl_certificates() {
    if [ "$SSL_ENABLED" = "true" ]; then
        log_info "Generando certificados SSL autofirmados..."
        
        openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
            -keyout config/ssl/key.pem \
            -out config/ssl/cert.pem \
            -subj "/C=US/ST=State/L=City/O=Organization/CN=localhost"
        
        log_success "Certificados SSL generados"
    fi
}

# Construir imágenes Docker
build_images() {
    log_info "Construyendo imágenes Docker..."
    
    local services=(
        "services/metrics-collector"
        "services/log-aggregator"
        "services/tracing-engine"
        "services/alerting-ml"
        "services/sla-monitor"
        "services/incident-manager"
        "services/regional-metrics"
        "services/ml/anomaly-detector"
        "services/ml/pattern-analyzer"
        "services/ml/predictive-models"
        "dashboard"
    )
    
    for service in "${services[@]}"; do
        if [ -f "$service/Dockerfile" ]; then
            log_info "Construyendo imagen: $service"
            docker build -t global-monitoring-$(basename "$service"):latest "$service"
        fi
    done
    
    log_success "Imágenes Docker construidas"
}

# Configurar base de datos inicial
setup_database() {
    log_info "Configurando base de datos inicial..."
    
    # Crear esquema inicial (simulado)
    cat > data/init_db.sql << 'EOF'
-- Esquema inicial de la base de datos de monitoring
CREATE DATABASE IF NOT EXISTS monitoring;

USE monitoring;

-- Tabla de métricas
CREATE TABLE IF NOT EXISTS metrics (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    value DOUBLE NOT NULL,
    labels JSON,
    timestamp DATETIME NOT NULL,
    region VARCHAR(50),
    service VARCHAR(100),
    INDEX idx_name_timestamp (name, timestamp),
    INDEX idx_region_timestamp (region, timestamp)
);

-- Tabla de alertas
CREATE TABLE IF NOT EXISTS alerts (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    alert_id VARCHAR(255) UNIQUE NOT NULL,
    title VARCHAR(500) NOT NULL,
    description TEXT,
    severity ENUM('info', 'warning', 'critical') NOT NULL,
    status ENUM('active', 'acknowledged', 'resolved') DEFAULT 'active',
    created_at DATETIME NOT NULL,
    acknowledged_at DATETIME,
    resolved_at DATETIME,
    region VARCHAR(50),
    service VARCHAR(100),
    source VARCHAR(100)
);

-- Tabla de anomalías
CREATE TABLE IF NOT EXISTS anomalies (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    metric_name VARCHAR(255) NOT NULL,
    value DOUBLE NOT NULL,
    expected_value DOUBLE,
    confidence DOUBLE,
    anomaly_type VARCHAR(100),
    timestamp DATETIME NOT NULL,
    region VARCHAR(50),
    model_type VARCHAR(100)
);

-- Tabla de predicciones
CREATE TABLE IF NOT EXISTS predictions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    model_type VARCHAR(100) NOT NULL,
    prediction_type VARCHAR(100) NOT NULL,
    input_data JSON,
    prediction_result JSON,
    confidence DOUBLE,
    created_at DATETIME NOT NULL,
    region VARCHAR(50)
);
EOF

    log_success "Base de datos inicializada"
}

# Generar datos de ejemplo
generate_sample_data() {
    log_info "Generando datos de ejemplo..."
    
    # Crear datos de ejemplo para las últimas 24 horas
    cat > data/generate_sample_data.py << 'EOF'
#!/usr/bin/env python3
import random
import json
from datetime import datetime, timedelta

def generate_sample_metrics():
    """Generar métricas de ejemplo para el dashboard"""
    now = datetime.utcnow()
    metrics = []
    
    # Generar métricas para las últimas 24 horas (cada 15 minutos)
    for i in range(96):
        timestamp = now - timedelta(minutes=15*i)
        
        # Métricas de sistema
        metrics.append({
            "name": "system_cpu_usage",
            "value": random.uniform(20, 80),
            "timestamp": timestamp.isoformat(),
            "region": "us-east-1",
            "type": "gauge"
        })
        
        metrics.append({
            "name": "system_memory_usage",
            "value": random.uniform(30, 85),
            "timestamp": timestamp.isoformat(),
            "region": "us-east-1",
            "type": "gauge"
        })
        
        # Métricas de aplicación
        metrics.append({
            "name": "app_response_time",
            "value": random.uniform(50, 200),
            "timestamp": timestamp.isoformat(),
            "region": "us-east-1",
            "type": "histogram"
        })
        
        metrics.append({
            "name": "app_requests_per_minute",
            "value": random.uniform(1000, 5000),
            "timestamp": timestamp.isoformat(),
            "region": "us-east-1",
            "type": "counter"
        })
        
        # Métricas por región
        for region in ["us-east-1", "eu-west-1", "ap-southeast-1"]:
            metrics.append({
                "name": "regional_uptime",
                "value": random.uniform(99.0, 99.99),
                "timestamp": timestamp.isoformat(),
                "region": region,
                "type": "gauge"
            })
    
    return metrics

# Generar datos
sample_metrics = generate_sample_metrics()

# Guardar en archivo JSON
with open('/tmp/sample_metrics.json', 'w') as f:
    json.dump(sample_metrics, f, indent=2)

print(f"Generated {len(sample_metrics)} sample metrics")
EOF

    python3 data/generate_sample_data.py
    
    log_success "Datos de ejemplo generados"
}

# Iniciar servicios
start_services() {
    log_info "Iniciando servicios del sistema..."
    
    # Levantar servicios en orden de dependencia
    log_info "Levantando servicios base (database, cache)..."
    docker-compose up -d redis influxdb
    
    # Esperar que los servicios base estén listos
    sleep 30
    
    log_info "Levantando servicios de datos (elasticsearch, logstash)..."
    docker-compose up -d elasticsearch logstash kibana
    
    # Esperar que estén listos
    sleep 30
    
    log_info "Levantando servicios de monitoring (prometheus, grafana, jaeger)..."
    docker-compose up -d prometheus grafana jaeger alertmanager
    
    # Esperar que estén listos
    sleep 20
    
    log_info "Levantando servicios core..."
    docker-compose up -d metrics-collector log-aggregator tracing-engine
    
    log_info "Levantando servicios ML..."
    docker-compose up -d alerting-ml sla-monitor incident-manager
    
    log_info "Levantando servicios regionales..."
    docker-compose up -d regional-metrics-us regional-metrics-eu regional-metrics-asia
    
    log_info "Levantando componentes ML..."
    docker-compose up -d anomaly-detector pattern-analyzer predictive-models
    
    log_info "Levantando dashboard web..."
    docker-compose up -d dashboard-webapp nginx
    
    log_success "Servicios iniciados"
}

# Verificar salud del sistema
check_system_health() {
    log_info "Verificando salud del sistema..."
    
    local max_wait=300  # 5 minutos
    local elapsed=0
    
    while [ $elapsed -lt $max_wait ]; do
        # Verificar servicios críticos
        if docker-compose ps | grep -q "Up"; then
            log_success "Algunos servicios están ejecutándose"
            
            # Verificar endpoints críticos
            local endpoints=(
                "http://localhost:8080/health"
                "http://localhost:8083/health"
                "http://localhost:3000"
                "http://localhost:9090"
            )
            
            local healthy_count=0
            for endpoint in "${endpoints[@]}"; do
                if curl -s "$endpoint" > /dev/null 2>&1; then
                    ((healthy_count++))
                fi
            done
            
            if [ $healthy_count -ge 3 ]; then
                log_success "Sistema está saludable"
                return 0
            fi
        fi
        
        log_info "Esperando que los servicios estén listos... ($elapsed/$max_wait segundos)"
        sleep 10
        ((elapsed += 10))
    done
    
    log_error "Timeout esperando que el sistema esté saludable"
    return 1
}

# Mostrar información post-instalación
show_post_install_info() {
    log_success "¡Sistema Global de Monitoring instalado exitosamente!"
    echo
    echo -e "${GREEN}📊 DASHBOARDS DISPONIBLES:${NC}"
    echo "  • Dashboard Ejecutivo: http://localhost:8086"
    echo "  • Grafana: http://localhost:3000 (admin/admin123)"
    echo "  • Kibana: http://localhost:5601"
    echo "  • Jaeger Tracing: http://localhost:16686"
    echo
    echo -e "${GREEN}🔧 APIS DISPONIBLES:${NC}"
    echo "  • Métricas Collector: http://localhost:8080"
    echo "  • Alerting ML: http://localhost:8083"
    echo "  • Prometheus: http://localhost:9090"
    echo "  • InfluxDB: http://localhost:8086"
    echo
    echo -e "${GREEN}📈 SERVICIOS PRINCIPALES:${NC}"
    docker-compose ps | grep Up | awk '{print "  • " $1 " (" $3 ")"}'
    echo
    echo -e "${GREEN}📁 DIRECTORIOS IMPORTANTES:${NC}"
    echo "  • Logs: ./logs/"
    echo "  • Configuración: ./config/"
    echo "  • Reportes: ./reports/"
    echo "  • Modelos ML: ./models/"
    echo
    echo -e "${YELLOW}🔍 COMANDOS ÚTILES:${NC}"
    echo "  • Ver logs: docker-compose logs -f [servicio]"
    echo "  • Reiniciar servicios: docker-compose restart"
    echo "  • Parar sistema: docker-compose down"
    echo "  • Estado del sistema: ./scripts/health-check.sh"
    echo
    echo -e "${BLUE}📖 DOCUMENTACIÓN:${NC}"
    echo "  • README.md - Documentación principal"
    echo "  • docs/ - Documentación técnica completa"
    echo
    echo -e "${GREEN}✨ El sistema está listo para usar!${NC}"
}

# Función principal
main() {
    local start_time=$(date +%s)
    
    log_info "Iniciando instalación del Global Monitoring System..."
    
    # Ejecutar pasos de instalación
    check_dependencies
    setup_directories
    setup_environment
    generate_ssl_certificates
    build_images
    setup_database
    generate_sample_data
    start_services
    
    if check_system_health; then
        local end_time=$(date +%s)
        local duration=$((end_time - start_time))
        
        log_success "Instalación completada en $duration segundos"
        show_post_install_info
    else
        log_error "La instalación falló. Verifique los logs para más información."
        exit 1
    fi
}

# Ejecutar función principal si el script se ejecuta directamente
if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
    main "$@"
fi