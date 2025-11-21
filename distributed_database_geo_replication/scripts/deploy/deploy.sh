#!/bin/bash

# ==============================================================================
# SCRIPT DE DESPLIEGUE AUTOMÁTICO
# Base de Datos Distribuida con Geo-Replication PostgreSQL
# ==============================================================================

set -e  # Exit on any error

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Directorio base del proyecto
BASE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Funciones de utilidad
log() {
    echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')] $1${NC}"
}

warn() {
    echo -e "${YELLOW}[$(date +'%Y-%m-%d %H:%M:%S')] WARNING: $1${NC}"
}

error() {
    echo -e "${RED}[$(date +'%Y-%m-%d %H:%M:%S')] ERROR: $1${NC}"
    exit 1
}

info() {
    echo -e "${BLUE}[$(date +'%Y-%m-%d %H:%M:%S')] INFO: $1${NC}"
}

# Variables de entorno
ENVIRONMENT=${1:-"development"}
SKIP_SETUP=${2:-"false"}

# ==============================================================================
# FUNCIONES PRINCIPALES
# ==============================================================================

check_prerequisites() {
    log "Verificando prerrequisitos del sistema..."
    
    # Verificar Docker
    if ! command -v docker &> /dev/null; then
        error "Docker no está instalado. Instalar Docker primero."
    fi
    
    # Verificar Docker Compose
    if ! command -v docker-compose &> /dev/null; then
        error "Docker Compose no está instalado. Instalar Docker Compose primero."
    fi
    
    # Verificar Python 3
    if ! python3 --version &> /dev/null; then
        error "Python 3 no está instalado. Instalar Python 3.9+ primero."
    fi
    
    # Verificar jq
    if ! command -v jq &> /dev/null; then
        warn "jq no está instalado. Instalando jq..."
        sudo apt-get update && sudo apt-get install -y jq
    fi
    
    # Verificar herramientas de red
    if ! command -v netstat &> /dev/null && ! command -v ss &> /dev/null; then
        warn "Herramientas de red no encontradas. Algunas verificaciones pueden fallar."
    fi
    
    log "Prerrequisitos verificados."
}

setup_environment() {
    log "Configurando entorno $ENVIRONMENT..."
    
    # Crear archivo de variables de entorno específicas del entorno
    env_file="$BASE_DIR/.env.$ENVIRONMENT"
    
    case $ENVIRONMENT in
        "development")
            cat > "$env_file" << 'EOF'
# Entorno de Desarrollo
DEBUG=true
LOG_LEVEL=DEBUG
DB_PASSWORD=dev_password_123
REPLICA_PASSWORD=replica_dev_456
REPLICATION_PASSWORD=replication_dev_789
SSL_ENABLED=false
MONITORING_ENABLED=true
BACKUP_ENABLED=false
EOF
            ;;
        "staging")
            cat > "$env_file" << 'EOF'
# Entorno de Staging
DEBUG=false
LOG_LEVEL=INFO
DB_PASSWORD=$(openssl rand -base64 32)
REPLICA_PASSWORD=$(openssl rand -base64 32)
REPLICATION_PASSWORD=$(openssl rand -base64 32)
SSL_ENABLED=true
MONITORING_ENABLED=true
BACKUP_ENABLED=true
BACKUP_RETENTION_DAYS=7
EOF
            ;;
        "production")
            cat > "$env_file" << 'EOF'
# Entorno de Producción
DEBUG=false
LOG_LEVEL=WARN
DB_PASSWORD=$(openssl rand -base64 32)
REPLICA_PASSWORD=$(openssl rand -base64 32)
REPLICATION_PASSWORD=$(openssl rand -base64 32)
SSL_ENABLED=true
MONITORING_ENABLED=true
BACKUP_ENABLED=true
BACKUP_RETENTION_DAYS=30
ALERT_EMAIL=admin@company.com
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/YOUR/WEBHOOK/URL
EOF
            ;;
        *)
            error "Entorno no soportado: $ENVIRONMENT. Usar: development, staging, production"
            ;;
    esac
    
    # Usar variables de entorno del archivo específico
    source "$env_file"
    
    log "Entorno $ENVIRONMENT configurado."
}

deploy_infrastructure() {
    log "Desplegando infraestructura..."
    
    cd "$BASE_DIR"
    
    # Construir imágenes Docker
    log "Construyendo imágenes Docker..."
    docker-compose build --no-cache
    
    # Verificar red Docker
    if ! docker network ls | grep -q db_network; then
        log "Creando red Docker..."
        docker network create db_network
    fi
    
    # Verificar volúmenes
    log "Creando volúmenes Docker..."
    docker volume create --name postgres_primary_data || true
    docker volume create --name postgres_replica1_data || true
    docker volume create --name postgres_replica2_data || true
    docker volume create --name postgres_replica3_data || true
    docker volume create --name postgres_replica4_data || true
    docker volume create --name redis_data || true
    
    log "Infraestructura preparada."
}

start_services() {
    log "Iniciando servicios..."
    
    cd "$BASE_DIR"
    
    # Iniciar servicios en orden
    log "Iniciando Redis..."
    docker-compose up -d redis
    
    # Esperar a que Redis esté listo
    log "Esperando a que Redis esté listo..."
    sleep 10
    
    # Iniciar base de datos primaria
    log "Iniciando PostgreSQL primario..."
    docker-compose up -d postgres-primary
    
    # Esperar a que la base primaria esté lista
    log "Esperando a que PostgreSQL primario esté listo..."
    for i in {1..60}; do
        if docker exec postgres-primary pg_isready -U postgres > /dev/null 2>&1; then
            log "PostgreSQL primario está listo"
            break
        fi
        if [ $i -eq 60 ]; then
            error "PostgreSQL primario no respondió en el tiempo esperado"
        fi
        sleep 2
    done
    
    # Iniciar réplicas
    log "Iniciando réplicas de lectura..."
    docker-compose up -d postgres-replica-us-west
    docker-compose up -d postgres-replica-eu-west
    docker-compose up -d postgres-replica-ap-southeast
    docker-compose up -d postgres-replica-sa-east
    
    log "Servicios iniciados."
}

verify_deployment() {
    log "Verificando despliegue..."
    
    # Verificar contenedores activos
    log "Verificando contenedores..."
    active_containers=$(docker-compose ps --services --filter "status=running" | wc -l)
    if [ "$active_containers" -lt 5 ]; then
        error "No todos los contenedores están corriendo. Estado actual:"
        docker-compose ps
        exit 1
    fi
    
    # Verificar conectividad de bases de datos
    log "Verificando conectividad de bases de datos..."
    
    for container in postgres-primary postgres-replica-us-west postgres-replica-eu-west postgres-replica-ap-southeast postgres-replica-sa-east; do
        if docker exec "$container" pg_isready -U postgres > /dev/null 2>&1; then
            log "✓ $container - OK"
        else
            error "✗ $container - FAIL"
        fi
    done
    
    # Verificar Redis
    log "Verificando Redis..."
    if docker exec redis redis-cli ping > /dev/null 2>&1; then
        log "✓ Redis - OK"
    else
        error "✗ Redis - FAIL"
    fi
    
    # Verificar replicación
    log "Verificando replicación..."
    sleep 30  # Dar tiempo a que la replicación se establezca
    
    primary_lsn=$(docker exec postgres-primary psql -U postgres -d distributed_db -t -c "SELECT pg_current_wal_lsn();" | xargs)
    replica_lsn=$(docker exec postgres-replica-us-west psql -U postgres -d distributed_db -t -c "SELECT pg_last_wal_receive_lsn();" | xargs)
    
    if [ -n "$primary_lsn" ] && [ -n "$replica_lsn" ]; then
        log "✓ Replicación configurada - Primary: $primary_lsn, Replica: $replica_lsn"
    else
        warn "No se pudo verificar el estado de replicación"
    fi
    
    log "Verificación de despliegue completada."
}

setup_monitoring() {
    log "Configurando sistema de monitoreo..."
    
    # Verificar si existe el directorio de scripts
    if [ ! -d "$SCRIPT_DIR" ]; then
        warn "Directorio de scripts no encontrado"
        return
    fi
    
    # Ejecutar health check inicial
    if [ -f "$SCRIPT_DIR/health_check.py" ]; then
        log "Ejecutando health check inicial..."
        python3 "$SCRIPT_DIR/health_check.py" --init
    fi
    
    # Configurar monitoreo de contenedores
    if command -v docker events &> /dev/null; then
        log "Configurando monitoreo de eventos Docker..."
        # Iniciar monitoring en background si existe el script
        if [ -f "$SCRIPT_DIR/monitoring/events_monitor.py" ]; then
            python3 "$SCRIPT_DIR/monitoring/events_monitor.py" &
        fi
    fi
    
    log "Sistema de monitoreo configurado."
}

run_migrations() {
    log "Ejecutando migraciones de base de datos..."
    
    # Crear extensiones y esquema inicial
    docker exec postgres-primary psql -U postgres -d distributed_db << 'EOF'
-- Extensiones necesarias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_stat_statements";
CREATE EXTENSION IF NOT EXISTS "pg_repack";

-- Verificar esquema de replicación
SELECT * FROM geo_replication.regions;
EOF
    
    log "Migraciones completadas."
}

setup_backups() {
    log "Configurando sistema de backups..."
    
    # Verificar configuración de backups
    if [ -f "$SCRIPT_DIR/backup/backup_manager.py" ]; then
        log "Inicializando sistema de backup..."
        python3 "$SCRIPT_DIR/backup/backup_manager.py" --config "$BASE_DIR/config/database.yml" || true
    fi
    
    # Configurar cron jobs para backups (solo en staging/production)
    if [ "$ENVIRONMENT" != "development" ]; then
        log "Configurando cron jobs para backups..."
        
        # Backup completo diario a las 2 AM
        (crontab -l 2>/dev/null; echo "0 2 * * * cd $BASE_DIR && python3 src/backup/backup_manager.py --full-backup us-east-1") | crontab -
        
        # Backup incremental cada 15 minutos
        (crontab -l 2>/dev/null; echo "*/15 * * * * cd $BASE_DIR && python3 src/backup/backup_manager.py --incremental-backup us-east-1") | crontab -
    fi
    
    log "Sistema de backups configurado."
}

run_health_checks() {
    log "Ejecutando health checks del sistema..."
    
    # Health check completo
    if [ -f "$SCRIPT_DIR/health_check.py" ]; then
        log "Ejecutando health check completo..."
        python3 "$SCRIPT_DIR/health_check.py" --full
    fi
    
    # Verificar logs por errores
    log "Verificando logs por errores..."
    
    for container in postgres-primary postgres-replica-us-west postgres-replica-eu-west postgres-replica-ap-southeast postgres-replica-sa-east; do
        error_count=$(docker logs "$container" 2>&1 | grep -c ERROR || true)
        if [ "$error_count" -gt 0 ]; then
            warn "Container $container tiene $error_count errores en los logs"
        fi
    done
    
    log "Health checks completados."
}

show_deployment_info() {
    log "================================================"
    log "         DESPLIEGUE COMPLETADO EXITOSAMENTE"
    log "================================================"
    log ""
    log "Servicios disponibles:"
    log "  📊 PostgreSQL Primary:    localhost:5432"
    log "  📊 PostgreSQL Replica US: localhost:5433"
    log "  📊 PostgreSQL Replica EU: localhost:5434"
    log "  📊 PostgreSQL Replica AP: localhost:5435"
    log "  📊 PostgreSQL Replica SA: localhost:5436"
    log "  🟦 Redis:                 localhost:6379"
    log "  📈 Dashboard:             http://localhost:8080"
    log ""
    log "Credenciales por defecto:"
    log "  👤 Usuario: postgres"
    log "  🔑 Password: $DB_PASSWORD"
    log "  🗄️  Database: distributed_db"
    log ""
    log "Comandos útiles:"
    log "  📋 Ver estado: $BASE_DIR/status.sh"
    log "  🛑 Detener: $BASE_DIR/stop.sh"
    log "  📊 Health check: python3 $SCRIPT_DIR/health_check.py --full"
    log "  📈 Dashboard: http://localhost:8080"
    log ""
    log "Logs:"
    log "  📜 Ver logs: docker-compose logs -f"
    log "  📜 Logs específicos: docker logs <container_name>"
    log ""
    log "Archivos importantes:"
    log "  📄 Configuración: $BASE_DIR/config/database.yml"
    log "  📄 Docker Compose: $BASE_DIR/docker-compose.yml"
    log "  🔧 Scripts: $BASE_DIR/scripts/"
    log ""
    log "¡Sistema de base de datos distribuida listo para usar! 🎉"
    log ""
}

# ==============================================================================
# FUNCIÓN PRINCIPAL
# ==============================================================================

main() {
    log "=========================================="
    log "  INICIANDO DESPLIEGUE AUTOMÁTICO"
    log "  Base de Datos Distribuida con Geo-Replication"
    log "  Entorno: $ENVIRONMENT"
    log "=========================================="
    
    # Verificar que estamos en el directorio correcto
    if [ ! -f "$BASE_DIR/README.md" ]; then
        error "No se encontró README.md. Asegúrate de ejecutar este script desde el directorio raíz del proyecto."
    fi
    
    # Ejecutar pasos de despliegue
    check_prerequisites
    
    if [ "$SKIP_SETUP" != "true" ]; then
        setup_environment
    else
        info "Saltando configuración de entorno (--skip-setup)"
    fi
    
    deploy_infrastructure
    start_services
    
    # Dar tiempo a que los servicios estén completamente listos
    log "Esperando a que todos los servicios estén completamente listos..."
    sleep 30
    
    verify_deployment
    setup_monitoring
    run_migrations
    setup_backups
    run_health_checks
    
    show_deployment_info
    
    log "¡Despliegue completado exitosamente!"
}

# ==============================================================================
# MANEJO DE SEÑALES
# ==============================================================================

cleanup() {
    error "Despliegue interrumpido. Limpiando..."
    
    # Limpiar contenedores parcialmente iniciados
    if [ -d "$BASE_DIR" ]; then
        cd "$BASE_DIR"
        docker-compose down --remove-orphans 2>/dev/null || true
    fi
    
    exit 1
}

trap cleanup INT TERM

# ==============================================================================
# EJECUCIÓN
# ==============================================================================

# Verificar argumentos
if [ $# -gt 2 ]; then
    echo "Uso: $0 [environment] [--skip-setup]"
    echo "Environment: development, staging, production (default: development)"
    echo "Options:"
    echo "  --skip-setup    Saltar configuración de entorno"
    exit 1
fi

# Ejecutar función principal
main "$@"