#!/bin/bash
# Script de inicio rápido para Sistema de Base de Datos Distribuida
# Despliega todo el sistema con un solo comando

set -e

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Función para imprimir mensajes con color
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

print_header() {
    echo -e "\n${BLUE}================================${NC}"
    echo -e "${BLUE}$1${NC}"
    echo -e "${BLUE}================================${NC}\n"
}

# Función para verificar si Docker está instalado
check_docker() {
    if ! command -v docker &> /dev/null; then
        print_error "Docker no está instalado. Por favor instala Docker primero."
        exit 1
    fi
    
    if ! command -v docker-compose &> /dev/null; then
        print_error "Docker Compose no está instalado. Por favor instala Docker Compose primero."
        exit 1
    fi
    
    print_status "Docker y Docker Compose están instalados"
}

# Función para verificar recursos del sistema
check_system_resources() {
    print_status "Verificando recursos del sistema..."
    
    # Verificar memoria
    total_mem=$(free -m | awk 'NR==2{print $2}')
    if [ "$total_mem" -lt 8192 ]; then
        print_warning "Se recomienda al menos 8GB de RAM. Memoria disponible: ${total_mem}MB"
    fi
    
    # Verificar espacio en disco
    available_disk=$(df . | awk 'NR==2 {print $4}')
    if [ "$available_disk" -lt 10485760 ]; then  # 10GB en KB
        print_warning "Se recomienda al menos 10GB de espacio libre. Espacio disponible: $((available_disk/1048576))GB"
    fi
    
    print_status "Recursos del sistema verificados"
}

# Función para crear directorios necesarios
setup_directories() {
    print_status "Creando directorios necesarios..."
    
    mkdir -p logs/{primary,replica_us_east,replica_eu_west,replica_asia_pacific,proxy,app,test}
    mkdir -p backups
    mkdir -p data/{primary,replica_us_east,replica_eu_west,replica_asia_pacific}
    mkdir -p config/grafana/{provisioning/datasources,provisioning/dashboards}
    
    # Establecer permisos
    chmod 755 logs backups data
    chmod 755 logs/* data/*
    
    print_status "Directorios creados exitosamente"
}

# Función para instalar dependencias de Python
install_dependencies() {
    if command -v python3 &> /dev/null; then
        print_status "Instalando dependencias de Python..."
        pip3 install -r requirements.txt --user || print_warning "Error instalando dependencias de Python"
    else
        print_warning "Python3 no encontrado. Las dependencias se instalarán en los contenedores"
    fi
}

# Función para construir imágenes Docker
build_images() {
    print_status "Construyendo imágenes Docker..."
    
    # Construir imagen primaria
    print_status "Construyendo imagen del servidor primario..."
    docker build -f docker/primary/Dockerfile -t postgres-primary:latest docker/primary/
    
    # Construir imagen de réplicas
    print_status "Construyendo imagen de réplicas..."
    docker build -f docker/replicas/Dockerfile -t postgres-replica:latest docker/replicas/
    
    print_status "Imágenes Docker construidas exitosamente"
}

# Función para configurar Prometheus
setup_prometheus() {
    cat > config/prometheus.yml << EOF
global:
  scrape_interval: 15s
  evaluation_interval: 15s

rule_files:
  # - "first_rules.yml"
  # - "second_rules.yml"

scrape_configs:
  - job_name: 'prometheus'
    static_configs:
      - targets: ['localhost:9090']
  
  - job_name: 'postgres-primary'
    static_configs:
      - targets: ['primary:5432']
    metrics_path: '/metrics'
    scrape_interval: 30s
  
  - job_name: 'postgres-replicas'
    static_configs:
      - targets: ['replica_us_east:5432', 'replica_eu_west:5432', 'replica_asia_pacific:5432']
    metrics_path: '/metrics'
    scrape_interval: 30s
  
  - job_name: 'nginx'
    static_configs:
      - targets: ['proxy:80']
    metrics_path: '/nginx_status'
    scrape_interval: 30s
EOF
    
    print_status "Configuración de Prometheus creada"
}

# Función para configurar Grafana
setup_grafana() {
    # Data source
    cat > config/grafana/provisioning/datasources/prometheus.yml << EOF
apiVersion: 1

datasources:
  - name: Prometheus
    type: prometheus
    access: proxy
    url: http://prometheus:9090
    isDefault: true
EOF
    
    # Dashboard provider
    cat > config/grafana/provisioning/dashboards/dashboard.yml << EOF
apiVersion: 1

providers:
  - name: 'default'
    orgId: 1
    folder: ''
    type: file
    disableDeletion: false
    editable: true
    options:
      path: /var/lib/grafana/dashboards
EOF
    
    print_status "Configuración de Grafana creada"
}

# Función para configurar Redis
setup_redis() {
    cat > config/redis.conf << EOF
# Configuración básica de Redis
bind 0.0.0.0
port 6379
timeout 300
databases 16
save 900 1
save 300 10
save 60 10000
maxmemory 256mb
maxmemory-policy allkeys-lru
EOF
    
    print_status "Configuración de Redis creada"
}

# Función para iniciar el sistema
start_system() {
    print_status "Iniciando sistema de base de datos distribuida..."
    
    # Detener contenedores existentes si están corriendo
    docker-compose down 2>/dev/null || true
    
    # Iniciar servicios en orden
    print_status "Iniciando servicios base..."
    docker-compose up -d redis prometheus grafana
    
    print_status "Esperando que los servicios base estén listos..."
    sleep 30
    
    print_status "Iniciando base de datos primaria..."
    docker-compose up -d primary
    
    print_status "Esperando que la base de datos primaria esté lista..."
    sleep 60
    
    print_status "Iniciando réplicas..."
    docker-compose up -d replica_us_east replica_eu_west replica_asia_pacific
    
    print_status "Iniciando servicios de aplicación..."
    docker-compose up -d proxy management_app
    
    print_status "Sistema iniciado exitosamente"
}

# Función para verificar el estado del sistema
check_system_status() {
    print_status "Verificando estado del sistema..."
    
    # Verificar contenedores
    print_status "Estado de contenedores:"
    docker-compose ps
    
    # Verificar conectividad
    print_status "Verificando conectividad..."
    
    if docker exec postgres_primary pg_isready -U postgres &>/dev/null; then
        print_status "✓ Servidor primario listo"
    else
        print_error "✗ Servidor primario no disponible"
    fi
    
    for replica in replica_us_east replica_eu_west replica_asia_pacific; do
        if docker exec postgres_$replica pg_isready -U postgres &>/dev/null; then
            print_status "✓ Réplica $replica lista"
        else
            print_error "✗ Réplica $replica no disponible"
        fi
    done
    
    # Verificar puertos
    print_status "Verificando puertos accesibles:"
    netstat -tlnp 2>/dev/null | grep -E ":(5432|5434|5435|5436|8080|3000|9090)" || true
}

# Función para mostrar información de acceso
show_access_info() {
    print_header "Sistema de Base de Datos Distribuida - Información de Acceso"
    
    echo -e "${GREEN}Servicios disponibles:${NC}"
    echo "  • PostgreSQL Primario:      localhost:5432"
    echo "  • Réplica US-EAST:          localhost:5434"
    echo "  • Réplica EU-WEST:          localhost:5435"
    echo "  • Réplica ASIA-PACIFIC:     localhost:5436"
    echo "  • Proxy/Load Balancer:      localhost:8080"
    echo "  • Grafana Dashboard:        http://localhost:3000 (admin/admin)"
    echo "  • Prometheus:               http://localhost:9090"
    echo ""
    
    echo -e "${GREEN}Credenciales:${NC}"
    echo "  • PostgreSQL Usuario:       postgres"
    echo "  • PostgreSQL Contraseña:    postgres"
    echo "  • Base de Datos:            distributed_db"
    echo "  • Grafana Usuario:          admin"
    echo "  • Grafana Contraseña:       admin"
    echo ""
    
    echo -e "${GREEN}Comandos útiles:${NC}"
    echo "  • Ver logs:                 docker-compose logs -f [servicio]"
    echo "  • Parar sistema:            docker-compose down"
    echo "  • Reiniciar servicio:       docker-compose restart [servicio]"
    echo "  • Acceder a PostgreSQL:     psql -h localhost -U postgres -d distributed_db"
    echo "  • Estado de replicación:    docker exec postgres_primary psql -U postgres -c 'SELECT * FROM pg_stat_replication;'"
    echo ""
}

# Función para ejecutar tests
run_tests() {
    if [ "$RUN_TESTS" = "true" ]; then
        print_status "Ejecutando tests del sistema..."
        
        # Construir y ejecutar contenedor de tests
        docker-compose --profile testing up --build test_runner
        
        print_status "Tests completados"
    fi
}

# Función principal
main() {
    print_header "Sistema de Base de Datos Distribuida - Setup Automático"
    
    # Parsear argumentos
    SKIP_BUILD=false
    RUN_TESTS=false
    SKIP_SETUP=false
    
    while [[ $# -gt 0 ]]; do
        case $1 in
            --skip-build)
                SKIP_BUILD=true
                shift
                ;;
            --run-tests)
                RUN_TESTS=true
                shift
                ;;
            --skip-setup)
                SKIP_SETUP=true
                shift
                ;;
            --help)
                echo "Uso: $0 [opciones]"
                echo "Opciones:"
                echo "  --skip-build   No construir imágenes Docker"
                echo "  --run-tests    Ejecutar tests después del setup"
                echo "  --skip-setup   Saltar configuración inicial"
                echo "  --help         Mostrar esta ayuda"
                exit 0
                ;;
            *)
                print_error "Opción desconocida: $1"
                exit 1
                ;;
        esac
    done
    
    # Ejecutar pasos del setup
    check_docker
    check_system_resources
    
    if [ "$SKIP_SETUP" != "true" ]; then
        setup_directories
        setup_prometheus
        setup_grafana
        setup_redis
        install_dependencies
    fi
    
    if [ "$SKIP_BUILD" != "true" ]; then
        build_images
    fi
    
    start_system
    sleep 30  # Esperar que todo esté estabilizado
    check_system_status
    show_access_info
    
    if [ "$RUN_TESTS" = "true" ]; then
        run_tests
    fi
    
    print_header "¡Setup completado exitosamente!"
    print_status "El sistema está listo para usar."
}

# Manejar señales para limpieza
cleanup() {
    print_warning "Recibida señal de interrupción. Limpiando..."
    docker-compose down 2>/dev/null || true
    exit 1
}

trap cleanup SIGINT SIGTERM

# Ejecutar función principal
main "$@"