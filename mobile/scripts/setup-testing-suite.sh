#!/bin/bash

# ================================================
# Mobile App Testing Suite Setup Script
# ================================================

set -e

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

log() {
    echo -e "${GREEN}[SETUP]${NC} $1"
}

warn() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

# Banner
echo -e "${BLUE}"
echo "╔══════════════════════════════════════════════════════════════╗"
echo "║                                                              ║"
echo "║           🚀 Mobile Testing Suite Setup                     ║"
echo "║          ValveInventoryMobile Testing Framework             ║"
echo "║                                                              ║"
echo "╚══════════════════════════════════════════════════════════════╝"
echo -e "${NC}"

# Verificar que estamos en el directorio correcto
if [ ! -f "package.json" ]; then
    error "package.json no encontrado. Ejecutar desde el directorio raíz del proyecto móvil."
    exit 1
fi

log "Iniciando configuración del entorno de testing..."

# Instalar dependencias básicas
log "📦 Instalando dependencias de testing..."
npm install --save-dev \
    detox \
    @testing-library/react-native \
    @testing-library/jest-native \
    jest-junit \
    jest-html-reporters \
    redux-mock-store \
    cross-env \
    wait-on

log "✅ Dependencias de testing instaladas"

# Instalar dependencias adicionales para diferentes OS
if [[ "$OSTYPE" == "darwin"* ]]; then
    log "🍎 Detectado macOS - Instalando herramientas adicionales..."
    # En macOS, instalar herramientas específicas si no existen
    if ! command -v xcodebuild &> /dev/null; then
        warn "Xcode no encontrado. Por favor instalar Xcode para desarrollo iOS."
    fi
    
    # Verificar simuladores iOS disponibles
    info "Simuladores iOS disponibles:"
    xcrun simctl list devices available | grep iPhone
    
elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
    log "🐧 Detectado Linux - Configurando herramientas Android..."
    # En Linux, verificar herramientas Android
    if ! command -v adb &> /dev/null; then
        warn "ADB no encontrado. Instalar Android SDK para testing Android."
    fi
    
    # Verificar emuladores Android
    info "Emuladores Android disponibles:"
    if [ -d "$HOME/.android/avd" ]; then
        ls "$HOME/.android/avd" | sed 's/.avd$//'
    else
        warn "No se encontraron emuladores Android. Usar 'android avd' para crear uno."
    fi
else
    warn "OS no soportado para testing automatizado: $OSTYPE"
fi

# Configurar archivos de entorno de testing
log "🔧 Configurando archivos de entorno..."

cat > .env.test << EOF
# Environment de testing
NODE_ENV=test

# Supabase Testing Configuration
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key-for-testing
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-for-testing

# Testing Database
TEST_DATABASE_URL=your-test-database-url

# Performance Testing
PERFORMANCE_THRESHOLD_MS=1000
MEMORY_THRESHOLD_MB=100

# Network Testing
SLOW_NETWORK_THRESHOLD_MS=500
OFFLINE_MODE_TIMEOUT_MS=1000
EOF

log "✅ Archivo .env.test creado"

# Configurar Detox
log "📱 Configurando Detox..."

if [ ! -f "detox.config.js" ]; then
    cp tests/e2e/config/detox.config.js .
    log "✅ Archivo detox.config.js configurado"
else
    info "detox.config.js ya existe"
fi

# Configurar Jest
log "⚡ Configurando Jest..."
if [ ! -f "jest.config.js" ]; then
    cp tests/setup/jest.config.js jest.config.js 2>/dev/null || true
    log "✅ Configuración de Jest actualizada"
else
    info "jest.config.js ya existe"
fi

# Crear directorios necesarios
log "📁 Creando estructura de directorios..."
mkdir -p test-results/{unit,integration,performance,e2e,coverage}
mkdir -p test-results/e2e/{android,ios}
mkdir -p coverage/lcov-report
mkdir -p artifacts
mkdir -p scripts
mkdir -p docs/testing

log "✅ Directorios creados"

# Configurar scripts de inicialización
log "📜 Creando scripts de inicialización..."

# Script para setup inicial
cat > scripts/setup-test-environment.sh << 'EOF'
#!/bin/bash
# Setup environment de testing
set -e
echo "🚀 Setting up test environment..."
source .env.test
echo "✅ Environment configured"
EOF

# Script para limpiar resultados de tests
cat > scripts/clean-test-results.sh << 'EOF'
#!/bin/bash
# Limpiar resultados de tests anteriores
echo "🧹 Cleaning test results..."
rm -rf test-results/*
rm -rf coverage/*
echo "✅ Test results cleaned"
EOF

chmod +x scripts/setup-test-environment.sh scripts/clean-test-results.sh

log "✅ Scripts de inicialización creados"

# Configurar Git hooks (si git está disponible)
if [ -d ".git" ]; then
    log "🔗 Configurando Git hooks..."
    
    # Pre-commit hook para ejecutar linting
    cat > .git/hooks/pre-commit << 'EOF'
#!/bin/bash
echo "🔍 Running pre-commit checks..."

# Ejecutar linting
npm run lint
if [ $? -ne 0 ]; then
    echo "❌ ESLint failed. Commit aborted."
    exit 1
fi

# Ejecutar type checking
npm run type-check
if [ $? -ne 0 ]; then
    echo "❌ TypeScript check failed. Commit aborted."
    exit 1
fi

# Ejecutar tests unitarios rápidos
npm run test:unit
if [ $? -ne 0 ]; then
    echo "❌ Unit tests failed. Commit aborted."
    exit 1
fi

echo "✅ Pre-commit checks passed"
EOF

    chmod +x .git/hooks/pre-commit
    log "✅ Git hooks configurados"
else
    info "Git no detectado - saltando configuración de hooks"
fi

# Crear Makefile para comandos comunes
log "⚙️  Creando Makefile..."
cat > Makefile << 'EOF'
# Mobile Testing Makefile

.PHONY: help setup test test-unit test-integration test-e2e test-all clean install-deps

help:
	@echo "Mobile Testing Suite Commands:"
	@echo "  make setup           - Setup testing environment"
	@echo "  make test           - Run all tests"
	@echo "  make test-unit      - Run unit tests"
	@echo "  make test-integration - Run integration tests"
	@echo "  make test-e2e       - Run E2E tests"
	@echo "  make test-all       - Run all tests with coverage"
	@echo "  make clean          - Clean test results"
	@echo "  make install-deps   - Install all dependencies"
	@echo "  make lint           - Run linting"
	@echo "  make type-check     - Run type checking"

setup:
	bash scripts/setup-test-environment.sh

test: test-unit test-integration test-network test-performance

test-unit:
	npm run test:unit

test-integration:
	npm run test:integration

test-network:
	npm run test:network

test-performance:
	npm run test:performance

test-e2e:
	npm run test:e2e

test-all:
	npm run test:all

test-coverage:
	npm run test:unit -- --coverage

clean:
	bash scripts/clean-test-results.sh
	rm -rf node_modules/.cache/jest

install-deps:
	npm install

lint:
	npm run lint

type-check:
	npm run type-check

build: clean lint type-check test-all
	@echo "Build completed successfully!"

android-emulator:
	emulator -avd Pixel_4_API_30 &

ios-simulator:
	xcrun simctl boot "iPhone 14"
EOF

log "✅ Makefile creado"

# Verificar configuración
log "🔍 Verificando configuración..."

# Verificar Node.js
node_version=$(node --version 2>/dev/null || echo "Not installed")
info "Node.js version: $node_version"

# Verificar npm
npm_version=$(npm --version 2>/dev/null || echo "Not installed")
info "npm version: $npm_version"

# Verificar React Native CLI
if command -v react-native &> /dev/null; then
    info "React Native CLI: $(react-native --version)"
else
    warn "React Native CLI not installed globally"
fi

# Verificar Detox
if command -v detox &> /dev/null; then
    info "Detox CLI: $(detox --version)"
else
    warn "Detox CLI not installed globally (npm install -g detox-cli)"
fi

# Mostrar resumen final
echo ""
echo -e "${GREEN}╔══════════════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║                     ✅ SETUP COMPLETED                       ║${NC}"
echo -e "${GREEN}╚══════════════════════════════════════════════════════════════╝${NC}"
echo ""
echo -e "${BLUE}📋 RESUMEN DE CONFIGURACIÓN:${NC}"
echo ""
echo -e "✅ Dependencias de testing instaladas"
echo -e "✅ Archivos de configuración creados"
echo -e "✅ Estructura de directorios establecida"
echo -e "✅ Scripts de automatización disponibles"
echo -e "✅ Git hooks configurados (si aplica)"
echo -e "✅ Makefile con comandos comunes creado"
echo ""
echo -e "${BLUE}🚀 PRÓXIMOS PASOS:${NC}"
echo ""
echo -e "1. ${YELLOW}Configurar variables de entorno:${NC}"
echo -e "   Edita ${YELLOW}.env.test${NC} con tus credenciales de testing"
echo ""
echo -e "2. ${YELLOW}Configurar dispositivos para E2E testing:${NC}"
if [[ "$OSTYPE" == "darwin"* ]]; then
    echo -e "   iOS: xcrun simctl create test_device \"iPhone 14\" iOS15.0"
    echo -e "   Android: avdmanager create avd -n test_device -k \"system-images;android-30;google_apis;x86_64\""
elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
    echo -e "   Android: avdmanager create avd -n test_device -k \"system-images;android-30;google_apis;x86_64\""
fi
echo ""
echo -e "3. ${YELLOW}Ejecutar tests:${NC}"
echo -e "   make test-unit      # Tests unitarios"
echo -e "   make test-all       # Todos los tests"
echo -e "   make test-e2e       # Tests E2E"
echo ""
echo -e "4. ${YELLOW}Ver documentación:${NC}"
echo -e "   open tests/docs/TESTING_DOCUMENTATION.md"
echo ""
echo -e "${BLUE}📖 COMANDOS ÚTILES:${NC}"
echo ""
echo -e "• ${YELLOW}make help${NC}           - Mostrar todos los comandos disponibles"
echo -e "• ${YELLOW}make setup${NC}         - Configurar entorno de testing"
echo -e "• ${YELLOW}make clean${NC}         - Limpiar resultados de tests"
echo -e "• ${YELLOW}make build${NC}         - Build completo con validaciones"
echo ""
echo -e "${GREEN}🎉 ¡Testing suite configurado exitosamente!${NC}"
echo ""

# Mostrar warnings adicionales basados en el OS
if [[ "$OSTYPE" == "darwin"* ]]; then
    echo -e "${YELLOW}🍎 CONSEJOS PARA macOS:${NC}"
    echo -e "• Instalar Xcode Command Line Tools: ${YELLOW}xcode-select --install${NC}"
    echo -e "• Verificar simuladores: ${YELLOW}xcrun simctl list devices available${NC}"
    echo ""
elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
    echo -e "${YELLOW}🐧 CONSEJOS PARA LINUX:${NC}"
    echo -e "• Instalar Android SDK: Descargar desde developer.android.com"
    echo -e "• Configurar ANDROID_HOME: ${YELLOW}export ANDROID_HOME=\$HOME/Android/Sdk${NC}"
    echo -e "• Verificar ADB: ${YELLOW}adb devices${NC}"
    echo ""
fi

echo -e "${BLUE}📚 DOCUMENTACIÓN DISPONIBLE:${NC}"
echo -e "• ${YELLOW}tests/docs/TESTING_DOCUMENTATION.md${NC} - Documentación completa"
echo -e "• ${YELLOW}tests/README.md${NC} - Resumen de la suite de testing"
echo -e "• ${YELLOW}tests/e2e/config/detox.setup.js${NC} - Configuración E2E"
echo ""

log "Setup completado exitosamente!"