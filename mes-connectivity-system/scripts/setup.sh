#!/bin/bash

# Script de Inicialización del Sistema de Conectividad MES
# Versión: 1.0.0
# Fecha: 2025-01-15
# Descripción: Configuración completa del sistema MES para entornos de desarrollo y producción

set -e  # Salir en caso de error

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuración
PROJECT_NAME="mes-connectivity-system"
NODE_VERSION="18"
POSTGRES_VERSION="14"
REDIS_VERSION="7"
DOCKER_COMPOSE_FILE="docker-compose.yml"

# Funciones de utilidad
print_header() {
    echo -e "${BLUE}"
    echo "================================================================================"
    echo "                    SISTEMA DE CONECTIVIDAD MES"
    echo "                        Script de Inicialización"
    echo "================================================================================"
    echo -e "${NC}"
}

print_step() {
    echo -e "${GREEN}[PASO $1]${NC} $2"
}

print_warning() {
    echo -e "${YELLOW}[ADVERTENCIA]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[ÉXITO]${NC} $1"
}

# Verificar prerrequisitos
check_prerequisites() {
    print_step "1" "Verificando prerrequisitos del sistema..."
    
    # Verificar OS
    if [[ "$OSTYPE" == "linux-gnu"* ]]; then
        OS="linux"
        PACKAGE_MANAGER="apt"
    elif [[ "$OSTYPE" == "darwin"* ]]; then
        OS="macos"
        PACKAGE_MANAGER="brew"
    else
        print_error "OS no soportado: $OSTYPE"
        exit 1
    fi
    
    print_success "OS detectado: $OS"
    
    # Verificar herramientas esenciales
    local tools=("curl" "wget" "git" "node" "npm" "docker" "docker-compose")
    for tool in "${tools[@]}"; do
        if command -v $tool >/dev/null 2>&1; then
            print_success "$tool está instalado"
        else
            print_error "$tool no está instalado"
            if [[ "$tool" == "docker" || "$tool" == "docker-compose" ]]; then
                print_error "Docker y Docker Compose son requeridos. Instálelos primero."
                exit 1
            else
                print_warning "$tool no encontrado, pero no es crítico"
            fi
        fi
    done
    
    # Verificar versión de Node.js
    if command -v node >/dev/null 2>&1; then
        NODE_CURRENT=$(node -v | cut -d'.' -f1 | sed 's/v//')
        if [[ $NODE_CURRENT -ge $NODE_VERSION ]]; then
            print_success "Node.js $(node -v) está instalado"
        else
            print_error "Node.js $NODE_VERSION o superior es requerido. Versión actual: $(node -v)"
            exit 1
        fi
    fi
    
    # Verificar espacio en disco (mínimo 10GB)
    DISK_SPACE=$(df -BG . | awk 'NR==2{print $4}' | sed 's/G//')
    if [[ $DISK_SPACE -lt 10 ]]; then
        print_warning "Espacio en disco bajo: ${DISK_SPACE}GB. Se recomiendan mínimo 10GB."
    else
        print_success "Espacio en disco suficiente: ${DISK_SPACE}GB"
    fi
    
    # Verificar puertos disponibles
    local ports=(3000 5432 6379 8080)
    for port in "${ports[@]}"; do
        if netstat -tuln 2>/dev/null | grep -q ":$port "; then
            print_warning "Puerto $port está en uso"
        else
            print_success "Puerto $port está disponible"
        fi
    done
}

# Configurar variables de entorno
setup_environment() {
    print_step "2" "Configurando variables de entorno..."
    
    # Crear archivo .env.local si no existe
    if [[ ! -f ".env.local" ]]; then
        print_warning "Creando archivo .env.local desde template..."
        if [[ -f ".env.example" ]]; then
            cp .env.example .env.local
            print_success "Archivo .env.local creado desde .env.example"
            print_warning "IMPORTANTE: Revise y configure las variables en .env.local antes de continuar"
        else
            create_env_file
        fi
    else
        print_success "Archivo .env.local ya existe"
    fi
    
    # Cargar variables de entorno
    set -a  # Exportar automáticamente todas las variables
    source .env.local
    set +a
    
    # Validar variables críticas
    validate_environment_variables
}

# Crear archivo .env si no existe
create_env_file() {
    print_warning "Creando nuevo archivo .env.local..."
    cat > .env.local << EOF
# Configuración de desarrollo - MES Connectivity System
# Generado automáticamente el $(date)

# === CONFIGURACIÓN GENERAL ===
NODE_ENV=development
PORT=3000

# === SUPABASE CONFIGURATION ===
VITE_SUPABASE_URL=http://localhost:54321
VITE_SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_URL=http://localhost:54321
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here

# === BASE DE DATOS LOCAL (para desarrollo) ===
DATABASE_URL=postgresql://mes_user:password@localhost:5432/mes_connectivity
DB_POOL_SIZE=10
DB_TIMEOUT=30000

# === REDIS CONFIGURATION ===
REDIS_URL=redis://localhost:6379
CACHE_TTL=300
CACHE_MAX_ENTRIES=1000

# === INTEGRACIÓN SAP MES ===
SAP_MES_ENDPOINT=https://sap-mysap.company.com/mes/api
SAP_CLIENT_ID=mes_sap_client
SAP_CLIENT_SECRET=your_sap_client_secret
SAP_SCOPE=production.readwrite
SAP_TIMEOUT=30000

# === INTEGRACIÓN SIEMENS OPCENTER ===
SIEMENS_OPCENTER_ENDPOINT=https://opcenter.siemens.com/api/v2
SIEMENS_CLIENT_ID=opcenter_client
SIEMENS_CLIENT_SECRET=your_siemens_client_secret
SIEMENS_TENANT_ID=default_tenant
SIEMENS_TIMEOUT=30000

# === INTEGRACIÓN ROCKWELL FACTORYTALK ===
ROCKWELL_FACTORYTALK_ENDPOINT=https://factorytalk.rockwell.com/api/v3
ROCKWELL_API_KEY=your_rockwell_api_key
ROCKWELL_SECRET_KEY=your_rockwell_secret_key
ROCKWELL_PLANT_ID=plant_001
ROCKWELL_TIMEOUT=30000

# === CONFIGURACIÓN DE LOGGING ===
LOG_LEVEL=info
LOG_FORMAT=json
LOG_FILE_PATH=./logs/mes-system.log
LOG_MAX_SIZE=100MB
LOG_MAX_FILES=10

# === CONFIGURACIÓN DE SINCRONIZACIÓN ===
SYNC_INTERVAL_FULL=3600
SYNC_INTERVAL_INCREMENTAL=60
SYNC_BATCH_SIZE=1000
SYNC_RETRY_ATTEMPTS=3
SYNC_RETRY_DELAY=5000

# === CONFIGURACIÓN DE ALERTAS ===
ALERT_EMAIL_SMTP_HOST=smtp.company.com
ALERT_EMAIL_SMTP_PORT=587
ALERT_EMAIL_USERNAME=alerts@company.com
ALERT_EMAIL_PASSWORD=your_email_password
ALERT_WEBHOOK_URL=https://hooks.slack.com/your-webhook-url

# === CONFIGURACIÓN DE SEGURIDAD ===
JWT_SECRET=your-jwt-secret-key-32-characters-minimum
ENCRYPTION_KEY=your-encryption-key-32-chars
RATE_LIMIT_REQUESTS=1000
RATE_LIMIT_WINDOW=3600

# === CONFIGURACIÓN DE DESARROLLO ===
DEBUG_MODE=true
MOCK_INTEGRATIONS=true
TEST_DATA_GENERATION=true
DEVELOPMENT_PORT=3000
VITE_DEBUG_MODE=true
VITE_LOG_LEVEL=debug

# === URLs DE FRONTEND ===
VITE_WS_URL=ws://localhost:54321/realtime/v1/websocket
VITE_ENABLE_REAL_TIME=true

# === INTEGRACIONES ADICIONALES ===
VITE_SAP_ENDPOINT=https://sap-mysap.company.com/mes/api
VITE_SIEMENS_ENDPOINT=https://opcenter.company.com/api/v2
VITE_ROCKWELL_ENDPOINT=ftalk://factory.company.com/mes
VITE_OPCUA_ENDPOINT=opc.tcp://localhost:4840
EOF
    
    print_success "Archivo .env.local creado"
}

# Validar variables de entorno críticas
validate_environment_variables() {
    print_warning "Validando variables de entorno críticas..."
    
    local critical_vars=("SUPABASE_URL" "SUPABASE_SERVICE_ROLE_KEY" "JWT_SECRET")
    local warnings=0
    
    for var in "${critical_vars[@]}"; do
        if [[ -z "${!var}" ]] || [[ "${!var}" == *"your-"* ]]; then
            print_warning "$var no está configurada o contiene valores por defecto"
            ((warnings++))
        else
            print_success "$var está configurada"
        fi
    done
    
    if [[ $warnings -gt 0 ]]; then
        print_warning "Se encontraron $warnings variables sin configurar correctamente"
        print_warning "Revise el archivo .env.local y configure los valores apropiados"
        read -p "¿Desea continuar de todos modos? (y/N): " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            print_error "Inicialización cancelada por el usuario"
            exit 1
        fi
    fi
}

# Instalar dependencias
install_dependencies() {
    print_step "3" "Instalando dependencias del proyecto..."
    
    # Instalar dependencias de Node.js
    if [[ -f "package.json" ]]; then
        print_warning "Instalando dependencias de Node.js..."
        npm install
        print_success "Dependencias de Node.js instaladas"
    else
        print_error "package.json no encontrado"
        exit 1
    fi
    
    # Instalar Supabase CLI si no está instalado
    if ! command -v supabase >/dev/null 2>&1; then
        print_warning "Instalando Supabase CLI..."
        npm install -g supabase
        print_success "Supabase CLI instalado"
    else
        print_success "Supabase CLI ya está instalado: $(supabase --version)"
    fi
    
    # Verificar instalación de herramientas de desarrollo
    if command -v vite >/dev/null 2>&1; then
        print_success "Vite está disponible"
    else
        print_warning "Vite no encontrado, pero debería estar en node_modules"
    fi
}

# Configurar base de datos
setup_database() {
    print_step "4" "Configurando base de datos..."
    
    # Verificar si Supabase está ejecutándose
    if command -v supabase >/dev/null 2>&1; then
        # Iniciar Supabase localmente
        print_warning "Iniciando Supabase localmente..."
        supabase start
        print_success "Supabase iniciado"
        
        # Aplicar migraciones
        print_warning "Aplicando migraciones de base de datos..."
        supabase db push
        print_success "Migraciones aplicadas"
        
        # Verificar estructura de BD
        print_warning "Verificando estructura de base de datos..."
        supabase db status
        print_success "Base de datos configurada correctamente"
    else
        print_error "Supabase CLI no está disponible"
        print_warning "Asegúrese de que PostgreSQL esté ejecutándose y configurado"
        
        # Intentar conexión directa a PostgreSQL
        if command -v psql >/dev/null 2>&1; then
            print_warning "Probando conexión a PostgreSQL..."
            if psql -c "SELECT version();" >/dev/null 2>&1; then
                print_success "PostgreSQL está disponible"
            else
                print_error "No se puede conectar a PostgreSQL"
            fi
        fi
    fi
}

# Desplegar Edge Functions
deploy_edge_functions() {
    print_step "5" "Desplegando Edge Functions..."
    
    # Verificar si Supabase está configurado
    if ! supabase projects list >/dev/null 2>&1; then
        print_warning "Supabase no está configurado. Saltando despliegue de Edge Functions"
        return
    fi
    
    # Lista de Edge Functions a desplegar
    local functions=(
        "sap-mes-integration"
        "siemens-opcenter-integration"
        "rockwell-factorytalk-integration"
        "mes-realtime-sync"
        "inventory-sync-engine"
        "production-reports"
    )
    
    for func in "${functions[@]}"; do
        if [[ -d "supabase/functions/$func" ]]; then
            print_warning "Desplegando Edge Function: $func"
            supabase functions deploy $func
            print_success "Edge Function $func desplegada"
        else
            print_warning "Edge Function $func no encontrada, saltando"
        fi
    done
    
    # Verificar despliegue
    print_warning "Verificando despliegue de Edge Functions..."
    supabase functions list
    print_success "Edge Functions verificadas"
}

# Configurar Docker Compose
setup_docker() {
    print_step "6" "Configurando servicios Docker..."
    
    # Crear docker-compose.yml si no existe
    if [[ ! -f "$DOCKER_COMPOSE_FILE" ]]; then
        create_docker_compose
    fi
    
    # Crear directorio para datos
    mkdir -p data/postgres data/redis data/supabase
    
    # Configurar permisos
    chmod -R 755 data/
    
    print_success "Directorio de datos configurado"
}

# Crear docker-compose.yml
create_docker_compose() {
    print_warning "Creando archivo docker-compose.yml..."
    cat > $DOCKER_COMPOSE_FILE << 'EOF'
version: '3.8'

services:
  # Base de datos PostgreSQL para desarrollo local
  postgres:
    image: postgres:14
    container_name: mes-postgres
    environment:
      POSTGRES_DB: mes_connectivity
      POSTGRES_USER: mes_user
      POSTGRES_PASSWORD: password
      POSTGRES_HOST_AUTH_METHOD: trust
    ports:
      - "5432:5432"
    volumes:
      - ./data/postgres:/var/lib/postgresql/data
      - ./supabase/migrations:/docker-entrypoint-initdb.d
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U mes_user -d mes_connectivity"]
      interval: 10s
      timeout: 5s
      retries: 5
    networks:
      - mes-network

  # Redis para cache y sesiones
  redis:
    image: redis:7-alpine
    container_name: mes-redis
    ports:
      - "6379:6379"
    volumes:
      - ./data/redis:/data
    command: redis-server --appendonly yes --maxmemory 512mb --maxmemory-policy allkeys-lru
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 3s
      retries: 5
    networks:
      - mes-network

  # Supabase (opcional para desarrollo local)
  supabase:
    image: supabase/supabase:latest
    container_name: mes-supabase
    ports:
      - "54321:54321"
      - "54322:54322"
    environment:
      POSTGRES_HOST: postgres
      POSTGRES_PASSWORD: password
      ANON_KEY: your-anon-key-here
      SERVICE_ROLE_KEY: your-service-role-key-here
    depends_on:
      postgres:
        condition: service_healthy
    networks:
      - mes-network

  # Aplicación principal (desarrollo)
  mes-app:
    build:
      context: .
      dockerfile: Dockerfile.dev
    container_name: mes-app-dev
    ports:
      - "3000:3000"
      - "3001:3001"
    environment:
      - NODE_ENV=development
      - DATABASE_URL=postgresql://mes_user:password@postgres:5432/mes_connectivity
      - REDIS_URL=redis://redis:6379
    volumes:
      - .:/app
      - /app/node_modules
      - ./logs:/app/logs
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    networks:
      - mes-network

  # OPC-UA Server para testing
  opcua-server:
    image: open62541/opcua-server:latest
    container_name: mes-opcua-server
    ports:
      - "4840:4840"
    networks:
      - mes-network

networks:
  mes-network:
    driver: bridge

volumes:
  postgres-data:
  redis-data:
EOF
    
    print_success "Archivo docker-compose.yml creado"
}

# Crear datos de prueba
setup_test_data() {
    print_step "7" "Configurando datos de prueba..."
    
    # Crear directorios necesarios
    mkdir -p logs docs/data
    
    # Generar datos de prueba si está habilitado
    if [[ "${TEST_DATA_GENERATION:-false}" == "true" ]]; then
        print_warning "Generando datos de prueba..."
        node scripts/generate-test-data.js
        print_success "Datos de prueba generados"
    else
        print_warning "Generación de datos de prueba deshabilitada"
    fi
    
    # Crear archivo de configuración de pruebas
    cat > tests/config/test-environment.js << 'EOF'
// Configuración de entorno de pruebas
export const testConfig = {
  database: {
    url: process.env.TEST_DATABASE_URL || 'postgresql://mes_user:password@localhost:5432/mes_connectivity_test'
  },
  redis: {
    url: process.env.TEST_REDIS_URL || 'redis://localhost:6379/1'
  },
  mes: {
    mockIntegrations: true,
    testData: true
  }
};
EOF
    
    print_success "Configuración de pruebas creada"
}

# Configurar scripts y utilidades
setup_scripts() {
    print_step "8" "Configurando scripts y utilidades..."
    
    # Crear directorio de scripts
    mkdir -p scripts
    
    # Script de inicio rápido
    cat > scripts/start.sh << 'EOF'
#!/bin/bash
# Script de inicio rápido del sistema MES

echo "Iniciando Sistema de Conectividad MES..."

# Verificar que Docker esté ejecutándose
if ! docker info >/dev/null 2>&1; then
    echo "Error: Docker no está ejecutándose"
    exit 1
fi

# Iniciar servicios
docker-compose up -d

# Esperar a que los servicios estén listos
echo "Esperando a que los servicios estén listos..."
sleep 30

# Verificar estado
docker-compose ps

echo "Sistema iniciado. Acceda a http://localhost:3000"
echo "Para ver logs: docker-compose logs -f"
echo "Para detener: docker-compose down"
EOF
    
    chmod +x scripts/start.sh
    
    # Script de backup
    cat > scripts/backup.sh << 'EOF'
#!/bin/bash
# Script de backup del sistema MES

BACKUP_DIR="./backups"
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_NAME="mes_backup_$DATE"

echo "Creando backup: $BACKUP_NAME"

# Crear directorio de backup
mkdir -p "$BACKUP_DIR/$BACKUP_NAME"

# Backup de base de datos
echo "Respaldando base de datos..."
docker-compose exec -T postgres pg_dump -U mes_user mes_connectivity > "$BACKUP_DIR/$BACKUP_NAME/database.sql"

# Backup de archivos de configuración
echo "Respaldando configuración..."
cp .env.local "$BACKUP_DIR/$BACKUP_NAME/"
cp -r supabase/ "$BACKUP_DIR/$BACKUP_NAME/"

# Comprimir backup
echo "Comprimiendo backup..."
tar -czf "$BACKUP_DIR/$BACKUP_NAME.tar.gz" -C "$BACKUP_DIR" "$BACKUP_NAME"

# Limpiar directorio temporal
rm -rf "$BACKUP_DIR/$BACKUP_NAME"

echo "Backup completado: $BACKUP_DIR/$BACKUP_NAME.tar.gz"
EOF
    
    chmod +x scripts/backup.sh
    
    # Script de limpieza
    cat > scripts/cleanup.sh << 'EOF'
#!/bin/bash
# Script de limpieza del sistema MES

echo "Iniciando limpieza del sistema..."

# Limpiar logs antiguos
find ./logs -name "*.log" -mtime +30 -delete 2>/dev/null || true

# Limpiar cache de Node.js
npm cache clean --force

# Limpiar imágenes Docker no utilizadas
docker system prune -f

# Limpiar archivos temporales
find . -name "*.tmp" -delete 2>/dev/null || true
find . -name "*.log.*" -delete 2>/dev/null || true

echo "Limpieza completada"
EOF
    
    chmod +x scripts/cleanup.sh
    
    # Script de despliegue en Kubernetes
    cat > scripts/deploy-k8s.sh << 'EOF'
#!/bin/bash
# Script de despliegue en Kubernetes

echo "Desplegando sistema MES en Kubernetes..."

# Verificar que kubectl esté configurado
if ! kubectl cluster-info >/dev/null 2>&1; then
    echo "Error: kubectl no está configurado o no hay cluster disponible"
    exit 1
fi

# Aplicar configuración
kubectl apply -f kubernetes/deployment.yaml

# Verificar despliegue
kubectl get pods -n mes-system
kubectl get services -n mes-system

echo "Despliegue completado. Verificar estado con:"
echo "kubectl get pods -n mes-system"
echo "kubectl get ingress -n mes-system"
EOF
    
    chmod +x scripts/deploy-k8s.sh
    
    print_success "Scripts configurados"
}

# Verificar configuración final
verify_setup() {
    print_step "9" "Verificando configuración final..."
    
    # Verificar archivos críticos
    local critical_files=(
        "package.json"
        ".env.local"
        "vite.config.ts"
        "src/App.tsx"
        "supabase/migrations/001_create_mes_system.sql"
    )
    
    for file in "${critical_files[@]}"; do
        if [[ -f "$file" ]]; then
            print_success "$file existe"
        else
            print_error "$file no encontrado"
        fi
    done
    
    # Verificar dependencias de Node.js
    if [[ -d "node_modules" ]]; then
        print_success "node_modules existe"
    else
        print_error "node_modules no encontrado"
    fi
    
    # Verificar estructura de directorios
    local required_dirs=("src" "supabase" "docs" "kubernetes" "scripts")
    for dir in "${required_dirs[@]}"; do
        if [[ -d "$dir" ]]; then
            print_success "Directorio $dir existe"
        else
            print_warning "Directorio $dir no encontrado"
        fi
    done
    
    print_success "Verificación completada"
}

# Mostrar resumen final
show_summary() {
    print_step "10" "Resumen de configuración"
    
    echo ""
    echo -e "${GREEN}================================================================================${NC}"
    echo -e "${GREEN}                    CONFIGURACIÓN COMPLETADA${NC}"
    echo -e "${GREEN}================================================================================${NC}"
    echo ""
    echo -e "${BLUE}Sistema:${NC} $PROJECT_NAME"
    echo -e "${BLUE}Versión:${NC} 1.0.0"
    echo -e "${BLUE}Fecha:${NC} $(date)"
    echo ""
    echo -e "${YELLOW}URLs de Acceso:${NC}"
    echo "  • Aplicación:     http://localhost:3000"
    echo "  • API Local:      http://localhost:3000/api"
    echo "  • Documentación:  http://localhost:3000/docs"
    echo ""
    echo -e "${YELLOW}Servicios:${NC}"
    echo "  • PostgreSQL:     localhost:5432"
    echo "  • Redis:          localhost:6379"
    echo "  • Supabase:       localhost:54321"
    echo "  • OPC-UA Server:  localhost:4840"
    echo ""
    echo -e "${YELLOW}Comandos Útiles:${NC}"
    echo "  • Iniciar:        ./scripts/start.sh"
    echo "  • Backup:         ./scripts/backup.sh"
    echo "  • Cleanup:        ./scripts/cleanup.sh"
    echo "  • K8s Deploy:     ./scripts/deploy-k8s.sh"
    echo ""
    echo -e "${YELLOW}Archivos de Configuración:${NC}"
    echo "  • Variables:      .env.local"
    echo "  • Docker:         docker-compose.yml"
    echo "  • Kubernetes:     kubernetes/deployment.yaml"
    echo ""
    echo -e "${YELLOW}Documentación:${NC}"
    echo "  • Setup Guide:    docs/setup-guide.md"
    echo "  • API Docs:       docs/api-documentation.md"
    echo "  • User Manual:    docs/user-manual.md"
    echo "  • MES Integration: docs/mes-integration-guide.md"
    echo ""
    echo -e "${YELLOW}Próximos Pasos:${NC}"
    echo "  1. Revisar y configurar .env.local con sus credenciales"
    echo "  2. Ejecutar './scripts/start.sh' para iniciar el sistema"
    echo "  3. Acceder a http://localhost:3000 para verificar"
    echo "  4. Configurar integraciones MES en el dashboard"
    echo "  5. Revisar la documentación en docs/"
    echo ""
    echo -e "${GREEN}¡Sistema listo para usar!${NC}"
    echo ""
}

# Función principal
main() {
    print_header
    
    # Verificar si estamos en el directorio correcto
    if [[ ! -f "package.json" ]] || [[ ! -d "src" ]]; then
        print_error "Este script debe ejecutarse desde el directorio raíz del proyecto MES"
        print_error "Asegúrese de estar en el directorio que contiene package.json y src/"
        exit 1
    fi
    
    # Ejecutar pasos de configuración
    check_prerequisites
    setup_environment
    install_dependencies
    setup_database
    deploy_edge_functions
    setup_docker
    setup_test_data
    setup_scripts
    verify_setup
    show_summary
    
    print_success "Inicialización completada exitosamente"
}

# Verificar si el script se ejecuta directamente
if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
    main "$@"
fi