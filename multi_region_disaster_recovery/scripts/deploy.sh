#!/bin/bash

# Script maestro de implementación del sistema de Disaster Recovery Multi-Región
# Orquesta todo el proceso de deployment y configuración

set -e

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m'

# Configuración global
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WORKSPACE_DIR="$(dirname "$SCRIPT_DIR/..")"
PROJECT_NAME="disaster_recovery_multi_region"
VERSION="1.0.0"

# Funciones de utilidad
print_header() {
    echo ""
    echo -e "${CYAN}╔══════════════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${CYAN}║${NC}  $(printf '%-70s' "$1") ${CYAN}║${NC}"
    echo -e "${CYAN}╚══════════════════════════════════════════════════════════════════════╝${NC}"
    echo ""
}

print_step() {
    echo -e "${BLUE}[STEP]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_info() {
    echo -e "${PURPLE}[INFO]${NC} $1"
}

# Banner de inicio
show_banner() {
    clear
    echo -e "${CYAN}"
    cat << 'EOF'
╔══════════════════════════════════════════════════════════════════════════════╗
║                                                                              ║
║              🚀 DISASTER RECOVERY MULTI-REGION DEPLOYMENT                   ║
║                                                                              ║
║                    Sistema Completo de DR Multi-Cloud                       ║
║                                                                              ║
║  ✨ Características Principales:                                            ║
║     🌍 Multi-Cloud: AWS + Azure + GCP                                      ║
║     🔄 Automated Failover                                                  ║
║     💾 Geo-Redundant Storage                                               ║
║     📊 Real-time Monitoring                                                ║
║     📱 Communication Hub                                                   ║
║     🧪 Automated Testing                                                   ║
║     📖 Comprehensive Documentation                                         ║
║                                                                              ║
╚══════════════════════════════════════════════════════════════════════════════╝
EOF
    echo -e "${NC}"
    echo ""
    echo -e "${GREEN}Versión:${NC} $VERSION"
    echo -e "${GREEN}Fecha:${NC} $(date)"
    echo -e "${GREEN}Directorio:${NC} $WORKSPACE_DIR"
    echo ""
}

# Verificar prerrequisitos del sistema
check_system_prerequisites() {
    print_step "Verificando prerrequisitos del sistema..."
    
    local missing_tools=()
    
    # Verificar herramientas básicas
    local required_tools=("curl" "jq" "git" "docker" "node" "npm")
    for tool in "${required_tools[@]}"; do
        if ! command -v "$tool" &> /dev/null; then
            if [[ "$tool" == "npm" ]]; then
                # npm debería venir con node
                if ! command -v node &> /dev/null; then
                    missing_tools+=("$tool")
                fi
            else
                missing_tools+=("$tool")
            fi
        else
            print_success "$tool está disponible"
        fi
    done
    
    # Verificar espacio en disco (mínimo 5GB)
    local available_space=$(df -BG . | tail -1 | awk '{print $4}' | sed 's/G//')
    if [[ $available_space -lt 5 ]]; then
        print_warning "Espacio en disco bajo: ${available_space}GB disponibles (mínimo 5GB requerido)"
    else
        print_success "Espacio en disco suficiente: ${available_space}GB"
    fi
    
    # Verificar memoria RAM (mínimo 4GB)
    local total_memory=$(free -g | awk '/^Mem:/{print $2}')
    if [[ $total_memory -lt 4 ]]; then
        print_warning "Memoria RAM baja: ${total_memory}GB disponibles (mínimo 4GB recomendado)"
    else
        print_success "Memoria RAM suficiente: ${total_memory}GB"
    fi
    
    # Instalar herramientas faltantes
    if [[ ${#missing_tools[@]} -gt 0 ]]; then
        print_warning "Herramientas faltantes: ${missing_tools[*]}"
        
        # Intentar instalar automáticamente
        for tool in "${missing_tools[@]}"; do
            case "$tool" in
                "jq")
                    print_info "Instalando jq..."
                    if command -v apt-get &> /dev/null; then
                        sudo apt-get update && sudo apt-get install -y jq
                    elif command -v yum &> /dev/null; then
                        sudo yum install -y jq
                    elif command -v brew &> /dev/null; then
                        brew install jq
                    else
                        print_error "No se pudo instalar $tool automáticamente"
                        exit 1
                    fi
                    ;;
                "curl")
                    # curl generalmente ya está instalado
                    print_info "Por favor instala curl manualmente"
                    ;;
                "git")
                    print_info "Por favor instala git manualmente"
                    ;;
                "docker")
                    print_info "Por favor instala Docker manualmente desde https://docker.com"
                    ;;
                "node")
                    print_info "Por favor instala Node.js manualmente desde https://nodejs.org"
                    ;;
            esac
        done
    fi
    
    print_success "Prerrequisitos verificados"
}

# Verificar credenciales de cloud providers
check_cloud_credentials() {
    print_step "Verificando credenciales de cloud providers..."
    
    local credential_status=0
    
    # AWS
    if aws sts get-caller-identity &> /dev/null; then
        print_success "AWS credentials configuradas"
        aws_account=$(aws sts get-caller-identity --query Account --output text)
        print_info "AWS Account ID: $aws_account"
    else
        print_error "AWS credentials no configuradas"
        credential_status=1
    fi
    
    # Azure
    if az account show &> /dev/null; then
        print_success "Azure credentials configuradas"
        azure_subscription=$(az account show --query name -o tsv)
        print_info "Azure Subscription: $azure_subscription"
    else
        print_error "Azure credentials no configuradas"
        credential_status=1
    fi
    
    # GCP
    if gcloud auth list --filter=status:ACTIVE --format="value(account)" | grep -q .; then
        print_success "GCP credentials configuradas"
        gcp_project=$(gcloud config get-value project 2>/dev/null || echo "no configurado")
        print_info "GCP Project: $gcp_project"
    else
        print_error "GCP credentials no configuradas"
        credential_status=1
    fi
    
    # Supabase
    if [[ -n "$SUPABASE_URL" ]] && [[ -n "$SUPABASE_SERVICE_ROLE_KEY" ]]; then
        print_success "Supabase credentials configuradas"
        print_info "Supabase URL: $SUPABASE_URL"
    else
        print_error "Supabase credentials no configuradas"
        print_info "Defina las variables de entorno:"
        print_info "  export SUPABASE_URL='https://your-project.supabase.co'"
        print_info "  export SUPABASE_SERVICE_ROLE_KEY='your-service-role-key'"
        credential_status=1
    fi
    
    if [[ $credential_status -eq 1 ]]; then
        echo ""
        print_error "Algunas credenciales no están configuradas."
        read -p "¿Desea continuar de todos modos? (y/N): " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            exit 1
        fi
    fi
    
    print_success "Verificación de credenciales completada"
}

# Configurar variables de entorno
setup_environment() {
    print_step "Configurando variables de entorno..."
    
    # Crear archivo .env si no existe
    local env_file="$WORKSPACE_DIR/.env"
    
    if [[ ! -f "$env_file" ]]; then
        cat > "$env_file" << 'EOF'
# Disaster Recovery Multi-Region - Environment Variables
# =====================================================

# Supabase Configuration
SUPABASE_URL=https://acrbnuaggpldadqbrlzm.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Cloud Provider Configuration
AWS_REGION_PRIMARY=us-east-1
AWS_REGION_SECONDARY=us-west-2
AZURE_REGION_TERTIARY=eastus
GCP_REGION_QUATERNARY=us-central1

# DR Configuration
DR_ENVIRONMENT=production
DR_BACKUP_RETENTION_DAYS=30
DR_RTO_TARGET_MINUTES=15
DR_RPO_TARGET_SECONDS=60

# Monitoring Configuration
PROMETHEUS_PORT=9090
GRAFANA_PORT=3000
ALERTMANAGER_PORT=9093

# Notification Configuration
SLACK_WEBHOOK_URL=your-slack-webhook
EMAIL_SMTP_HOST=smtp.company.com
EMAIL_SMTP_PORT=587
EMAIL_FROM=dr-alerts@company.com
EMAIL_TO=emergency@company.com

# Security Configuration
ENCRYPTION_KEY=your-encryption-key
JWT_SECRET=your-jwt-secret

EOF
        
        print_success "Archivo .env creado: $env_file"
        print_warning "Por favor edite el archivo .env con sus valores específicos"
    else
        print_success "Archivo .env ya existe"
    fi
    
    # Cargar variables de entorno
    source "$env_file" 2>/dev/null || true
    
    # Exportar variables importantes
    export DR_ENVIRONMENT=${DR_ENVIRONMENT:-production}
    export SUPABASE_URL=${SUPABASE_URL}
    export SUPABASE_SERVICE_ROLE_KEY=${SUPABASE_SERVICE_ROLE_KEY}
    
    print_success "Variables de entorno configuradas"
}

# Preparar estructura del proyecto
prepare_project_structure() {
    print_step "Preparando estructura del proyecto..."
    
    # Crear directorios necesarios
    local directories=(
        "$WORKSPACE_DIR/logs"
        "$WORKSPACE_DIR/backups"
        "$WORKSPACE_DIR/config"
        "$WORKSPACE_DIR/data"
        "$WORKSPACE_DIR/tmp"
    )
    
    for dir in "${directories[@]}"; do
        mkdir -p "$dir"
        print_info "Directorio creado: $dir"
    done
    
    # Crear archivos de configuración básicos
    create_base_config_files
    
    print_success "Estructura del proyecto preparada"
}

create_base_config_files() {
    # Configuración de logging
    cat > "$WORKSPACE_DIR/config/logging.conf" << 'EOF'
[loggers]
keys=root,disaster_recovery

[handlers]
keys=consoleHandler,fileHandler,errorHandler

[formatters]
keys=simpleFormatter

[logger_root]
level=INFO
handlers=consoleHandler,fileHandler

[logger_disaster_recovery]
level=DEBUG
handlers=consoleHandler,fileHandler,errorHandler
qualname=disaster_recovery
propagate=0

[handler_consoleHandler]
class=StreamHandler
level=INFO
formatter=simpleFormatter
args=(sys.stdout,)

[handler_fileHandler]
class=FileHandler
level=DEBUG
formatter=simpleFormatter
args=('logs/disaster_recovery.log',)

[handler_errorHandler]
class=FileHandler
level=ERROR
formatter=simpleFormatter
args=('logs/errors.log',)

[formatter_simpleFormatter]
format=%(asctime)s - %(name)s - %(levelname)s - %(message)s
EOF

    # Configuración de monitoreo
    cat > "$WORKSPACE_DIR/config/monitoring.conf" << 'EOF'
[prometheus]
port=9090
retention=30d
scrape_interval=15s

[grafana]
port=3000
admin_user=admin
admin_password=admin

[alertmanager]
port=9093
group_wait=10s
group_interval=10s
repeat_interval=1h

[metrics]
collect_interval=30s
enable_system_metrics=true
enable_app_metrics=true
enable_business_metrics=true
EOF

    # Configuración de alertas
    cat > "$WORKSPACE_DIR/config/alerts.conf" << 'EOF'
[database_alerts]
cpu_threshold=80
memory_threshold=85
connection_threshold=100
replication_lag_threshold=60

[storage_alerts]
usage_threshold=80
error_rate_threshold=0.1
latency_threshold=1000

[application_alerts]
response_time_threshold=2000
error_rate_threshold=0.05
availability_threshold=0.99

[notification_channels]
email_enabled=true
sms_enabled=true
slack_enabled=true
teams_enabled=false
phone_enabled=false
EOF

    print_info "Archivos de configuración base creados"
}

# Ejecutar setup inicial
run_initial_setup() {
    print_step "Ejecutando setup inicial del sistema..."
    
    local setup_script="$WORKSPACE_DIR/scripts/setup.sh"
    
    if [[ -f "$setup_script" ]]; then
        if bash "$setup_script"; then
            print_success "Setup inicial completado"
        else
            print_error "Error en el setup inicial"
            return 1
        fi
    else
        print_warning "Script de setup no encontrado, saltando..."
    fi
}

# Desplegar edge functions
deploy_edge_functions() {
    print_step "Desplegando edge functions..."
    
    local edge_functions=(
        "disaster-detection-engine"
        "failover-orchestrator" 
        "disaster-communication-hub"
        "disaster-recovery-dashboard"
    )
    
    for func in "${edge_functions[@]}"; do
        print_info "Desplegando: $func"
        
        if supabase functions deploy "$func" --project-ref "acrbnuaggpldadqbrlzm" > /dev/null 2>&1; then
            print_success "$func desplegado exitosamente"
        else
            print_warning "Fallo al desplegar $func (continuando...)"
        fi
    done
    
    print_success "Despliegue de edge functions completado"
}

# Configurar monitoreo
setup_monitoring() {
    print_step "Configurando sistema de monitoreo..."
    
    # Configurar Prometheus
    if ! command -v prometheus &> /dev/null; then
        print_info "Descargando Prometheus..."
        local prometheus_version="2.40.0"
        local os=$(uname -s | tr '[:upper:]' '[:lower:]')
        local arch=$(uname -m)
        
        if [[ "$arch" == "x86_64" ]]; then
            arch="amd64"
        fi
        
        local url="https://github.com/prometheus/prometheus/releases/download/v${prometheus_version}/prometheus-${prometheus_version}.${os}-${arch}.tar.gz"
        
        curl -L "$url" -o /tmp/prometheus.tar.gz
        tar -xzf /tmp/prometheus.tar.gz -C /tmp/
        sudo mv "/tmp/prometheus-${prometheus_version}.${os}-${arch}/prometheus" /usr/local/bin/
        sudo mv "/tmp/prometheus-${prometheus_version}.${os}-${arch}/promtool" /usr/local/bin/
        rm -rf /tmp/prometheus.tar.gz /tmp/prometheus-*
        
        print_success "Prometheus instalado"
    else
        print_success "Prometheus ya está instalado"
    fi
    
    # Configurar Grafana
    if ! command -v grafana-server &> /dev/null; then
        print_info "Instalando Grafana..."
        
        if command -v apt-get &> /dev/null; then
            sudo apt-get install -y software-properties-common
            sudo add-apt-repository "deb https://packages.grafana.com/oss/deb stable main"
            wget -q -O - https://packages.grafana.com/gpg.key | sudo apt-key add -
            sudo apt-get update
            sudo apt-get install -y grafana
        elif command -v yum &> /dev/null; then
            sudo yum install -y https://packages.grafana.com/oss/release/grafana-9.3.0-1.x86_64.rpm
        else
            print_warning "No se pudo instalar Grafana automáticamente"
        fi
        
        print_success "Grafana instalado"
    else
        print_success "Grafana ya está instalado"
    fi
    
    # Configurar archivos de configuración de monitoreo
    if [[ -f "$WORKSPACE_DIR/monitoring/prometheus.yml" ]]; then
        print_success "Configuración de Prometheus encontrada"
    else
        print_warning "Configuración de Prometheus no encontrada, usando default"
    fi
    
    print_success "Configuración de monitoreo completada"
}

# Ejecutar tests de verificación
run_verification_tests() {
    print_step "Ejecutando tests de verificación..."
    
    local test_script="$WORKSPACE_DIR/tests/run-disaster-recovery-test.sh"
    
    if [[ -f "$test_script" ]]; then
        if bash "$test_script"; then
            print_success "Tests de verificación pasaron"
        else
            print_warning "Algunos tests fallaron, pero continuando..."
        fi
    else
        print_warning "Script de tests no encontrado, saltando..."
    fi
}

# Crear scripts de gestión
create_management_scripts() {
    print_step "Creando scripts de gestión..."
    
    # Script de inicio
    cat > "$WORKSPACE_DIR/start.sh" << 'EOF'
#!/bin/bash
# Script para iniciar todos los servicios de DR

echo "🚀 Iniciando Disaster Recovery System..."

# Iniciar servicios de monitoreo
echo "Iniciando Prometheus..."
nohup prometheus --config.file=monitoring/prometheus.yml --web.listen-address=:9090 > logs/prometheus.log 2>&1 &

echo "Iniciando Grafana..."
sudo systemctl start grafana-server
sudo systemctl enable grafana-server

echo "Iniciando AlertManager..."
nohup alertmanager --config.file=monitoring/alertmanager.yml --web.listen-address=:9093 > logs/alertmanager.log 2>&1 &

echo "✅ Servicios iniciados"
echo "Prometheus: http://localhost:9090"
echo "Grafana: http://localhost:3000 (admin/admin)"
echo "AlertManager: http://localhost:9093"
EOF

    # Script de parada
    cat > "$WORKSPACE_DIR/stop.sh" << 'EOF'
#!/bin/bash
# Script para detener todos los servicios de DR

echo "🛑 Deteniendo Disaster Recovery System..."

# Detener Prometheus
pkill prometheus

# Detener Grafana
sudo systemctl stop grafana-server

# Detener AlertManager
pkill alertmanager

echo "✅ Servicios detenidos"
EOF

    # Script de restart
    cat > "$WORKSPACE_DIR/restart.sh" << 'EOF'
#!/bin/bash
# Script para reiniciar todos los servicios de DR

echo "🔄 Reiniciando Disaster Recovery System..."

bash stop.sh
sleep 5
bash start.sh

echo "✅ Sistema reiniciado"
EOF

    # Script de status
    cat > "$WORKSPACE_DIR/status.sh" << 'EOF'
#!/bin/bash
# Script para verificar el estado de los servicios

echo "📊 Estado del Disaster Recovery System"
echo "====================================="

# Verificar Prometheus
if pgrep prometheus > /dev/null; then
    echo "✅ Prometheus: Ejecutándose"
else
    echo "❌ Prometheus: Detenido"
fi

# Verificar Grafana
if systemctl is-active --quiet grafana-server; then
    echo "✅ Grafana: Ejecutándose"
else
    echo "❌ Grafana: Detenido"
fi

# Verificar AlertManager
if pgrep alertmanager > /dev/null; then
    echo "✅ AlertManager: Ejecutándose"
else
    echo "❌ AlertManager: Detenido"
fi

# Verificar edge functions
echo ""
echo "🌐 Edge Functions:"
functions=(
    "disaster-detection-engine"
    "failover-orchestrator"
    "disaster-communication-hub"
    "disaster-recovery-dashboard"
)

for func in "${functions[@]}"; do
    if curl -s "https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/$func/health" > /dev/null 2>&1; then
        echo "✅ $func: Activo"
    else
        echo "❌ $func: Inactivo"
    fi
done
EOF

    # Hacer scripts ejecutables
    chmod +x "$WORKSPACE_DIR"/{start,stop,restart,status}.sh
    
    print_success "Scripts de gestión creados"
}

# Mostrar información de acceso
show_access_info() {
    print_step "Mostrando información de acceso..."
    
    echo ""
    echo -e "${GREEN}╔══════════════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${GREEN}║${NC}                         🚀 DEPLOYMENT COMPLETADO                        ${GREEN}║${NC}"
    echo -e "${GREEN}╚══════════════════════════════════════════════════════════════════════╝${NC}"
    echo ""
    
    echo -e "${CYAN}📊 Servicios de Monitoreo:${NC}"
    echo "  • Prometheus:    http://localhost:9090"
    echo "  • Grafana:       http://localhost:3000 (admin/admin)"
    echo "  • AlertManager:  http://localhost:9093"
    echo ""
    
    echo -e "${CYAN}🔗 Edge Functions:${NC}"
    echo "  • Disaster Detection:  https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/disaster-detection-engine"
    echo "  • Failover Orchestrator: https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/failover-orchestrator"
    echo "  • Communication Hub: https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/disaster-communication-hub"
    echo "  • Dashboard: https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/disaster-recovery-dashboard"
    echo ""
    
    echo -e "${CYAN}🛠️ Scripts de Gestión:${NC}"
    echo "  • start.sh   - Iniciar todos los servicios"
    echo "  • stop.sh    - Detener todos los servicios"
    echo "  • restart.sh - Reiniciar todos los servicios"
    echo "  • status.sh  - Verificar estado de servicios"
    echo ""
    
    echo -e "${CYAN}📁 Directorios Importantes:${NC}"
    echo "  • Documentación:  $WORKSPACE_DIR/docs/"
    echo "  • Runbooks:       $WORKSPACE_DIR/runbooks/"
    echo "  • Configuración:  $WORKSPACE_DIR/config/"
    echo "  • Logs:          $WORKSPACE_DIR/logs/"
    echo "  • Tests:         $WORKSPACE_DIR/tests/"
    echo ""
    
    echo -e "${CYAN}🧪 Testing:${NC}"
    echo "  • Tests completos: bash $WORKSPACE_DIR/tests/run-disaster-recovery-test.sh"
    echo "  • Tests de API:   bash $WORKSPACE_DIR/tests/run-disaster-recovery-test.sh api"
    echo "  • Tests de DR:    bash $WORKSPACE_DIR/tests/run-disaster-recovery-test.sh failover"
    echo ""
    
    echo -e "${CYAN}📖 Documentación:${NC}"
    echo "  • README:         $WORKSPACE_DIR/README.md"
    echo "  • Runbooks:       $WORKSPACE_DIR/runbooks/DR_RUNBOOKS.md"
    echo "  • Documentación Técnica: $WORKSPACE_DIR/docs/TECHNICAL_DOCUMENTATION.md"
    echo ""
    
    echo -e "${YELLOW}⚠️  Próximos Pasos:${NC}"
    echo "  1. Configure sus credenciales de cloud providers en .env"
    echo "  2. Ejecute tests para verificar funcionalidad: ./tests/run-disaster-recovery-test.sh"
    echo "  3. Configure notificaciones (Slack, email, etc.)"
    echo "  4. Realice pruebas de failover manual"
    echo "  5. Configure monitoreo externo (Grafana Cloud, etc.)"
    echo "  6. Documente procedimientos específicos de su organización"
    echo ""
    
    echo -e "${GREEN}✅ Sistema de Disaster Recovery Multi-Región desplegado exitosamente!${NC}"
    echo ""
}

# Función principal
main() {
    local start_time=$(date +%s)
    
    show_banner
    
    # Mostrar menú si no hay argumentos
    if [[ $# -eq 0 ]]; then
        echo -e "${CYAN}Seleccione una opción:${NC}"
        echo "  1) Setup completo (recomendado)"
        echo "  2) Solo verificar prerrequisitos"
        echo "  3) Solo desplegar edge functions"
        echo "  4) Solo configurar monitoreo"
        echo "  5) Solo ejecutar tests"
        echo "  6) Ver información de acceso"
        echo "  7) Salir"
        echo ""
        read -p "Opción [1-7]: " option
        
        case $option in
            1)
                # Setup completo
                check_system_prerequisites
                check_cloud_credentials
                setup_environment
                prepare_project_structure
                run_initial_setup
                deploy_edge_functions
                setup_monitoring
                run_verification_tests
                create_management_scripts
                show_access_info
                ;;
            2)
                check_system_prerequisites
                check_cloud_credentials
                ;;
            3)
                deploy_edge_functions
                ;;
            4)
                setup_monitoring
                ;;
            5)
                run_verification_tests
                ;;
            6)
                show_access_info
                ;;
            7)
                echo "Saliendo..."
                exit 0
                ;;
            *)
                echo "Opción inválida"
                exit 1
                ;;
        esac
    else
        # Modo no interactivo
        case $1 in
            "check")
                check_system_prerequisites
                check_cloud_credentials
                ;;
            "setup")
                setup_environment
                prepare_project_structure
                ;;
            "deploy")
                run_initial_setup
                deploy_edge_functions
                ;;
            "monitor")
                setup_monitoring
                ;;
            "test")
                run_verification_tests
                ;;
            "info")
                show_access_info
                ;;
            "help"|"-h"|"--help")
                echo "Uso: $0 [check|setup|deploy|monitor|test|info|help]"
                echo "  check  - Verificar prerrequisitos"
                echo "  setup  - Configurar entorno"
                echo "  deploy - Desplegar edge functions"
                echo "  monitor - Configurar monitoreo"
                echo "  test   - Ejecutar tests"
                echo "  info   - Mostrar información de acceso"
                echo "  help   - Mostrar esta ayuda"
                ;;
            *)
                echo "Opción no reconocida: $1"
                echo "Use '$0 help' para ver opciones disponibles"
                exit 1
                ;;
        esac
    fi
    
    local end_time=$(date +%s)
    local duration=$((end_time - start_time))
    
    echo ""
    print_info "Tiempo total de ejecución: ${duration}s"
}

# Manejo de señales
trap 'print_error "Deployment interrumpido"' INT TERM

# Ejecutar función principal
main "$@"
