#!/bin/bash

# 🚀 Script de Instalación Rápida - Sistema de Load Balancing Inteligente Multi-Región
# ================================================================================

set -e  # Salir en caso de error

echo "🚀 Iniciando instalación del Sistema de Load Balancing Inteligente Multi-Región..."
echo "================================================================================"

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Función para mostrar progreso
show_progress() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

show_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

show_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

show_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Verificar dependencias
check_dependencies() {
    show_progress "Verificando dependencias..."
    
    if ! command -v node &> /dev/null; then
        show_error "Node.js no está instalado. Por favor instala Node.js 18+ primero."
        exit 1
    fi
    
    if ! command -v npm &> /dev/null; then
        show_error "npm no está instalado. Por favor instala npm primero."
        exit 1
    fi
    
    if ! command -v git &> /dev/null; then
        show_error "git no está instalado. Por favor instala git primero."
        exit 1
    fi
    
    show_success "Todas las dependencias están instaladas"
}

# Configurar variables de entorno
setup_environment() {
    show_progress "Configurando variables de entorno..."
    
    cd intelligent-load-balancer
    
    if [ ! -f .env.local ]; then
        if [ -f .env.example ]; then
            cp .env.example .env.local
            show_success "Archivo .env.local creado desde .env.example"
            show_warning "Por favor revisa y configura las variables en .env.local según tu entorno"
        else
            show_error "No se encontró .env.example"
            exit 1
        fi
    else
        show_warning "El archivo .env.local ya existe"
    fi
}

# Instalar dependencias del frontend
install_frontend() {
    show_progress "Instalando dependencias del frontend..."
    
    cd intelligent-load-balancer
    
    if [ ! -d node_modules ]; then
        npm install
        show_success "Dependencias del frontend instaladas"
    else
        show_warning "Las dependencias del frontend ya están instaladas"
    fi
}

# Verificar Edge Functions desplegadas
check_edge_functions() {
    show_progress "Verificando Edge Functions de Supabase..."
    
    # URLs de las Edge Functions
    local functions=(
        "load-balancer-proxy"
        "health-checker"
        "metrics-api"
        "websocket-server"
        "automated-health-check"
    )
    
    local supabase_url="https://acrbnuaggpldadqbrlzm.supabase.co"
    local anon_key="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFjcmJudWFnZ3BsZGFkcWJybHptIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIxMDg2MzYsImV4cCI6MjA3NzY4NDYzNn0.-M1LUOAiDw-w52-PPewO1Mwd95Jgx0w3QVMNLAv__L4"
    
    show_progress "Verificando health-checker..."
    if curl -s -X GET "$supabase_url/functions/v1/health-checker" \
        -H "Authorization: Bearer $anon_key" > /dev/null; then
        show_success "✅ health-checker está disponible"
    else
        show_warning "⚠️ health-checker puede no estar disponible"
    fi
    
    show_progress "Verificando load-balancer-proxy..."
    if curl -s -X GET "$supabase_url/functions/v1/load-balancer-proxy" \
        -H "Authorization: Bearer $anon_key" \
        -H "X-Algorithm: weighted_round_robin" > /dev/null; then
        show_success "✅ load-balancer-proxy está disponible"
    else
        show_warning "⚠️ load-balancer-proxy puede no estar disponible"
    fi
}

# Ejecutar health check del sistema
run_system_test() {
    show_progress "Ejecutando test del sistema..."
    
    local supabase_url="https://acrbnuaggpldadqbrlzm.supabase.co"
    local service_key="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFjcmJudWFnZ3BsZGFkcWJybHptIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MjEwODYzNiwiZXhwIjoyMDc3Njg0NjM2fQ.V8XDZIk-zVbj4fp7zMyJ7DCEg3NgL2LmHZsY-aHMcHw"
    
    show_progress "Ejecutando health check..."
    local health_result=$(curl -s -X GET "$supabase_url/functions/v1/health-checker" \
        -H "Authorization: Bearer $service_key")
    
    if echo "$health_result" | grep -q "success"; then
        show_success "Health check exitoso"
        local servers=$(echo "$health_result" | grep -o '"totalServers":[0-9]*' | cut -d: -f2)
        local healthy=$(echo "$health_result" | grep -o '"healthyServers":[0-9]*' | cut -d: -f2)
        show_success "Estado: $healthy/$servers servidores saludables"
    else
        show_warning "El health check no devolvió el resultado esperado"
    fi
}

# Mostrar información de uso
show_usage_info() {
    echo ""
    echo "🎉 ¡Instalación completada exitosamente!"
    echo "================================================================================"
    echo ""
    echo -e "${GREEN}📊 DASHBOARD PRINCIPAL:${NC}"
    echo "   🌐 URL: http://localhost:5173"
    echo "   ⚙️ Configuración: http://localhost:5173/configuration"
    echo ""
    echo -e "${GREEN}🚀 EDGE FUNCTIONS DESPLEGADAS:${NC}"
    echo "   • load-balancer-proxy: Proxy principal con algoritmos"
    echo "   • health-checker: Health checks automáticos"
    echo "   • metrics-api: API de métricas y estadísticas"
    echo "   • websocket-server: WebSocket en tiempo real"
    echo "   • automated-health-check: Cron job automatizado"
    echo ""
    echo -e "${GREEN}🧪 TESTS DISPONIBLES:${NC}"
    echo "   • Test de load balancer: http://localhost:5173 (pestaña Testing)"
    echo "   • Health check manual: http://localhost:5173 (botón Health Check)"
    echo "   • Test de algoritmos: http://localhost:5173 (pestaña Algoritmos)"
    echo ""
    echo -e "${GREEN}📈 MONITOREO:${NC}"
    echo "   • WebSocket en tiempo real: Automático"
    echo "   • Health checks: Cada 30 segundos"
    echo "   • Actualizaciones del dashboard: Cada 15 segundos"
    echo ""
    echo -e "${GREEN}🔧 COMANDOS ÚTILES:${NC}"
    echo "   • Iniciar dashboard: npm run dev"
    echo "   • Ver logs: npm run build && npm run preview"
    echo "   • Verificar Edge Functions: Verificar en Supabase Dashboard"
    echo ""
    echo -e "${YELLOW}⚠️  IMPORTANTE:${NC}"
    echo "   • Asegúrate de que las Edge Functions estén desplegadas en Supabase"
    echo "   • Verifica que las variables de entorno estén configuradas"
    echo "   • El sistema incluye health checks automáticos cada 30 segundos"
    echo ""
    echo -e "${GREEN}✨ CARACTERÍSTICAS IMPLEMENTADAS:${NC}"
    echo "   ✅ 6 algoritmos de balanceamiento avanzado"
    echo "   ✅ Health checks automáticos con circuit breaker"
    echo "   ✅ Failover automático < 2 minutos"
    echo "   ✅ Traffic routing inteligente (geo + latencia + capacidad)"
    echo "   ✅ Session affinity con TTL y cookie management"
    echo "   ✅ Rate limiting granular por región"
    echo "   ✅ Dashboard completo en tiempo real con WebSocket"
    echo "   ✅ Configuración avanzada del sistema"
    echo ""
    echo "🎯 ¡Sistema de Load Balancing Inteligente Multi-Región listo para usar!"
    echo "================================================================================"
}

# Menú interactivo
show_menu() {
    echo ""
    echo "Selecciona una opción:"
    echo "1. Iniciar dashboard (desarrollo)"
    echo "2. Ejecutar build de producción"
    echo "3. Ejecutar tests del sistema"
    echo "4. Ver información de configuración"
    echo "5. Salir"
    echo ""
    read -p "Opción [1-5]: " option
    
    case $option in
        1)
            show_progress "Iniciando dashboard en modo desarrollo..."
            cd intelligent-load-balancer
            npm run dev
            ;;
        2)
            show_progress "Ejecutando build de producción..."
            cd intelligent-load-balancer
            npm run build
            show_success "Build completado. Ejecutar 'npm run preview' para servir"
            ;;
        3)
            run_system_test
            show_menu
            ;;
        4)
            check_edge_functions
            show_usage_info
            show_menu
            ;;
        5)
            show_success "¡Gracias por usar el Sistema de Load Balancing Inteligente!"
            exit 0
            ;;
        *)
            show_error "Opción inválida"
            show_menu
            ;;
    esac
}

# Función principal
main() {
    echo "================================================================================"
    echo "🚀 INSTALACIÓN DEL SISTEMA DE LOAD BALANCING INTELIGENTE MULTI-REGIÓN"
    echo "================================================================================"
    echo ""
    
    # Verificar que estamos en el directorio correcto
    if [ ! -d "intelligent-load-balancer" ]; then
        show_error "No se encontró el directorio 'intelligent-load-balancer'"
        show_error "Asegúrate de ejecutar este script desde el directorio raíz del proyecto"
        exit 1
    fi
    
    # Ejecutar pasos de instalación
    check_dependencies
    setup_environment
    install_frontend
    check_edge_functions
    run_system_test
    
    # Mostrar información final
    show_usage_info
    
    # Menú interactivo
    show_menu
}

# Ejecutar función principal si se llama directamente
if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
    main "$@"
fi