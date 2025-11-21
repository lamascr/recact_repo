#!/bin/bash

# Script de instalación automatizada del Sistema de Load Balancing Inteligente
# Versión: 1.0.0

set -e

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Función para logging
log() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

banner() {
    echo -e "${BLUE}"
    echo "================================================"
    echo "🚀 Sistema de Load Balancing Inteligente v1.0.0"
    echo "================================================"
    echo -e "${NC}"
}

# Verificar requisitos del sistema
check_requirements() {
    log "Verificando requisitos del sistema..."
    
    # Verificar Node.js
    if ! command -v node &> /dev/null; then
        error "Node.js no está instalado. Por favor instala Node.js 16+ desde https://nodejs.org"
        exit 1
    fi
    
    NODE_VERSION=$(node -v | sed 's/v//')
    REQUIRED_VERSION="16.0.0"
    
    if [ "$(printf '%s\n' "$REQUIRED_VERSION" "$NODE_VERSION" | sort -V | head -n1)" = "$REQUIRED_VERSION" ]; then
        log "✅ Node.js $NODE_VERSION detectado"
    else
        error "❌ Se requiere Node.js 16+ pero tienes $NODE_VERSION"
        exit 1
    fi
    
    # Verificar npm
    if ! command -v npm &> /dev/null; then
        error "npm no está disponible"
        exit 1
    fi
    
    log "✅ npm disponible"
    
    # Verificar puerto 3001
    if lsof -i :3001 &> /dev/null; then
        warn "⚠️ Puerto 3001 ya está en uso"
        read -p "¿Deseas continuar? (y/N): " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            exit 1
        fi
    fi
    
    log "✅ Verificación de requisitos completada"
}

# Instalar dependencias del frontend
install_frontend() {
    log "📦 Instalando dependencias del frontend..."
    
    cd frontend 2>/dev/null || cd .
    
    if [ ! -f "package.json" ]; then
        error "package.json no encontrado en frontend"
        exit 1
    fi
    
    npm install
    log "✅ Frontend dependencias instaladas"
}

# Instalar dependencias del backend
install_backend() {
    log "📦 Instalando dependencias del backend..."
    
    cd backend 2>/dev/null || cd .
    
    # Crear directorio de logs si no existe
    mkdir -p logs
    
    log "✅ Backend preparado (versión standalone disponible)"
}

# Crear scripts de inicio
create_scripts() {
    log "📝 Creando scripts de inicio..."
    
    # Script de inicio rápido
    cat > start.sh << 'EOF'
#!/bin/bash

# Script de inicio rápido
echo "🚀 Iniciando Sistema de Load Balancing..."

# Iniciar backend
echo "📡 Iniciando backend en puerto 3001..."
cd backend
node server.js &
BACKEND_PID=$!

# Esperar un momento para que el backend inicie
sleep 3

# Iniciar frontend
echo "🌐 Iniciando frontend en puerto 5173..."
cd ..
npm run dev &
FRONTEND_PID=$!

echo ""
echo "✅ Sistema iniciado:"
echo "   Backend API: http://localhost:3001"
echo "   Dashboard: http://localhost:5173"
echo ""
echo "Para detener el sistema, presiona Ctrl+C"

# Función de cleanup
cleanup() {
    echo ""
    echo "🛑 Deteniendo sistema..."
    kill $BACKEND_PID 2>/dev/null || true
    kill $FRONTEND_PID 2>/dev/null || true
    echo "✅ Sistema detenido"
    exit 0
}

# Manejar Ctrl+C
trap cleanup SIGINT

# Esperar indefinidamente
wait
EOF

    chmod +x start.sh
    
    # Script de solo backend
    cat > start-backend.sh << 'EOF'
#!/bin/bash
echo "📡 Iniciando solo backend..."
cd backend && node server.js
EOF

    chmod +x start-backend.sh
    
    # Script de solo frontend
    cat > start-frontend.sh << 'EOF'
#!/bin/bash
echo "🌐 Iniciando solo frontend..."
npm run dev
EOF

    chmod +x start-frontend.sh
    
    log "✅ Scripts creados"
}

# Crear configuración de ejemplo
create_example_config() {
    log "⚙️ Creando configuración de ejemplo..."
    
    cat > backend/config.example.js << 'EOF'
// Configuración de ejemplo para el Load Balancer
export const exampleConfig = {
  port: 3001,
  
  regions: {
    // Agregar tus propias regiones aquí
    mi_region: {
      name: 'Mi Región Personalizada',
      location: 'Mi Ciudad, País',
      coordinates: { lat: 0.0, lng: 0.0 },
      servers: [
        { 
          id: 'mi-servidor-1', 
          url: 'https://mi-api.com', 
          weight: 100, 
          health: true 
        }
      ]
    }
  },

  // Algoritmos disponibles:
  algorithms: {
    ROUND_ROBIN: 'round_robin',
    WEIGHTED_ROUND_ROBIN: 'weighted_round_robin',
    LEAST_CONNECTIONS: 'least_connections',
    GEO_BASED: 'geo_based',
    LEAST_RESPONSE_TIME: 'least_response_time',
    IP_HASH: 'ip_hash'
  },

  // Configuración de health checks
  healthCheck: {
    interval: 30000, // 30 segundos
    timeout: 5000,   // 5 segundos
    retryCount: 3,
    endpoint: '/health'
  },

  // Rate limiting por región
  rateLimit: {
    mi_region: { requests: 1000, window: 60000 }
  }
};
EOF

    log "✅ Configuración de ejemplo creada en backend/config.example.js"
}

# Crear archivo de documentación rápida
create_quick_guide() {
    log "📚 Creando guía rápida..."
    
    cat > QUICK_START.md << 'EOF'
# Guía de Inicio Rápido

## 🚀 Inicio Rápido

```bash
# Ejecutar el script de instalación
./install.sh

# Iniciar sistema completo
./start.sh
```

## 🔧 Comandos Individuales

```bash
# Solo backend
./start-backend.sh

# Solo frontend
./start-frontend.sh

# Instalación manual
cd backend && node server.js &
cd .. && npm run dev
```

## 📊 URLs Importantes

- **Dashboard**: http://localhost:5173
- **API Backend**: http://localhost:3001
- **Health Check**: http://localhost:3001/health
- **WebSocket**: ws://localhost:8080

## 🧪 Test Básico

```bash
# Test de load balancing
curl -X GET "http://localhost:3001/api/proxy/test" \
  -H "X-Algorithm: weighted_round_robin" \
  -H "X-Client-IP: 127.0.0.1"

# Ver métricas en tiempo real
curl http://localhost:3001/api/realtime-metrics
```

## 🔧 Personalización

1. **Modificar servidores**: Editar `backend/server.js`
2. **Cambiar algoritmos**: Usar header `X-Algorithm`
3. **Ajustar métricas**: Verificar logs en tiempo real

## 🆘 Solución de Problemas

### Backend no inicia
```bash
# Verificar puerto
netstat -tlnp | grep 3001

# Verificar logs
cd backend && tail -f logs/load-balancer.log
```

### Frontend no conecta
```bash
# Verificar CORS
curl -H "Origin: http://localhost:5173" http://localhost:3001/health
```

### Performance
- Monitorear memoria: `htop`
- Verificar logs de errores
- Ajustar intervalos si es necesario

## 📚 Documentación Completa

Ver `README.md` para documentación completa del sistema.
EOF

    log "✅ Guía rápida creada"
}

# Verificar instalación
verify_installation() {
    log "🔍 Verificando instalación..."
    
    # Verificar archivos
    required_files=(
        "backend/server.js"
        "frontend/package.json"
        "frontend/src/components/LoadBalancerDashboard.tsx"
        "start.sh"
    )
    
    for file in "${required_files[@]}"; do
        if [ ! -f "$file" ]; then
            error "❌ Archivo faltante: $file"
            return 1
        fi
    done
    
    log "✅ Todos los archivos presentes"
    
    # Verificar permisos de scripts
    if [ -f "start.sh" ] && [ ! -x "start.sh" ]; then
        warn "⚠️ Dando permisos de ejecución a start.sh"
        chmod +x start.sh
    fi
    
    log "✅ Verificación completada"
}

# Función principal
main() {
    banner
    
    log "Iniciando instalación del Sistema de Load Balancing Inteligente..."
    echo ""
    
    check_requirements
    install_backend
    create_scripts
    create_example_config
    create_quick_guide
    verify_installation
    
    echo ""
    log "🎉 ¡Instalación completada!"
    echo ""
    echo "📋 Próximos pasos:"
    echo "   1. Revisar QUICK_START.md para guía rápida"
    echo "   2. Ejecutar: ./start.sh"
    echo "   3. Abrir: http://localhost:5173"
    echo ""
    echo "📚 Documentación:"
    echo "   - README.md: Documentación completa"
    echo "   - QUICK_START.md: Guía rápida"
    echo "   - backend/config.example.js: Configuración de ejemplo"
    echo ""
    echo "🔧 Scripts disponibles:"
    echo "   - ./start.sh: Inicia sistema completo"
    echo "   - ./start-backend.sh: Solo backend"
    echo "   - ./start-frontend.sh: Solo frontend"
    echo ""
    log "✨ ¡Disfruta tu sistema de Load Balancing Inteligente!"
}

# Verificar si se ejecuta directamente
if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
    main "$@"
fi