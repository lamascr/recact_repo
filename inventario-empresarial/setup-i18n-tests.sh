#!/bin/bash

# Script de Instalación y Configuración del Sistema de Testing de Idiomas
# Inventario Empresarial

set -e

echo "🌐 Sistema de Testing de Idiomas - Setup e Instalación"
echo "====================================================="

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Función para logging
log() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

error() {
    echo -e "${RED}[ERROR]${NC} $1"
    exit 1
}

# Verificar Node.js
check_node() {
    log "Verificando Node.js..."
    
    if ! command -v node &> /dev/null; then
        error "Node.js no está instalado. Por favor instala Node.js 18+ desde https://nodejs.org/"
    fi
    
    NODE_VERSION=$(node -v | sed 's/v//')
    REQUIRED_VERSION="18.0.0"
    
    if [ "$(printf '%s\n' "$REQUIRED_VERSION" "$NODE_VERSION" | sort -V | head -n1)" != "$REQUIRED_VERSION" ]; then
        error "Node.js versión $NODE_VERSION detectada. Se requiere versión 18.0.0 o superior."
    fi
    
    success "Node.js versión $NODE_VERSION detectado correctamente"
}

# Verificar pnpm
check_pnpm() {
    log "Verificando pnpm..."
    
    if ! command -v pnpm &> /dev/null; then
        warning "pnpm no está instalado. Instalando pnpm..."
        npm install -g pnpm
    fi
    
    PNPM_VERSION=$(pnpm -v)
    success "pnpm versión $PNPM_VERSION detectado correctamente"
}

# Instalar dependencias de testing
install_testing_dependencies() {
    log "Instalando dependencias de testing..."
    
    # Dependencias de testing
    pnpm install --save-dev \
        jest@^29.7.0 \
        @types/jest@^29.5.12 \
        @testing-library/react@^14.2.1 \
        @testing-library/jest-dom@^6.4.2 \
        @testing-library/user-event@^14.5.2 \
        jest-environment-jsdom@^29.7.0 \
        ts-jest@^29.1.2 \
        ts-node@^10.9.2
    
    success "Dependencias de testing instaladas correctamente"
}

# Verificar estructura de directorios
check_directories() {
    log "Verificando estructura de directorios..."
    
    REQUIRED_DIRS=(
        "src/testing/i18n"
        "src/i18n"
        "test-reports"
        "test-artifacts"
        "coverage"
    )
    
    for dir in "${REQUIRED_DIRS[@]}"; do
        if [ ! -d "$dir" ]; then
            log "Creando directorio: $dir"
            mkdir -p "$dir"
        fi
    done
    
    success "Estructura de directorios verificada"
}

# Verificar archivos de configuración
check_config_files() {
    log "Verificando archivos de configuración..."
    
    REQUIRED_FILES=(
        "package.json"
        "jest.config.js"
        "src/testing/i18n/test.config.ts"
        "src/testing/setupTests.ts"
        "src/testing/i18n/README.md"
    )
    
    MISSING_FILES=()
    
    for file in "${REQUIRED_FILES[@]}"; do
        if [ ! -f "$file" ]; then
            MISSING_FILES+=("$file")
        fi
    done
    
    if [ ${#MISSING_FILES[@]} -gt 0 ]; then
        error "Archivos faltantes: ${MISSING_FILES[*]}"
    fi
    
    success "Todos los archivos de configuración están presentes"
}

# Crear mocks necesarios
create_mocks() {
    log "Creando archivos de mock..."
    
    MOCKS_DIR="src/__mocks__"
    mkdir -p "$MOCKS_DIR"
    
    # Mock de i18next
    cat > "$MOCKS_DIR/i18next.ts" << 'EOF'
export const i18n = {
  changeLanguage: jest.fn().mockResolvedValue('es'),
  exists: jest.fn(),
  getFixedT: jest.fn(),
  init: jest.fn().mockResolvedValue(true),
  language: 'es',
  languages: ['es'],
  loadLanguages: jest.fn(),
  loadNamespaces: jest.fn(),
  t: jest.fn((key: string) => key),
  use: jest.fn(),
  options: {}
};

export default i18n;
EOF

    # Mock de react-i18next
    cat > "$MOCKS_DIR/react-i18next.ts" << 'EOF'
import React from 'react';

export const I18nextProvider = ({ children }: { children: React.ReactNode }) => children;

export const useTranslation = () => ({
  t: (key: string) => key,
  i18n: {
    language: 'es',
    changeLanguage: jest.fn()
  }
});

export default {
  I18nextProvider,
  useTranslation
};
EOF

    # Mock de file para imágenes
    cat > "$MOCKS_DIR/fileMock.js" << 'EOF'
module.exports = 'test-file-stub';
EOF

    success "Archivos de mock creados correctamente"
}

# Validar configuración de i18n
validate_i18n_config() {
    log "Validando configuración de i18n..."
    
    if [ ! -f "src/i18n/config.ts" ]; then
        error "Archivo src/i18n/config.ts no encontrado"
    fi
    
    # Verificar que el archivo contenga las configuraciones básicas
    if ! grep -q "supportedLanguages" src/i18n/config.ts; then
        error "Configuración de supportedLanguages no encontrada en i18n config"
    fi
    
    # Verificar idiomas RTL
    if ! grep -q "rtlLanguages\|RTL" src/i18n/config.ts; then
        warning "Configuración de idiomas RTL no encontrada"
    fi
    
    success "Configuración de i18n validada correctamente"
}

# Ejecutar test de validación
run_validation_test() {
    log "Ejecutando test de validación..."
    
    # Crear script temporal de validación
    cat > validate-config.js << 'EOF'
const { validateConfig } = require('./src/testing/i18n/test.config');

try {
  const errors = validateConfig(require('./src/testing/i18n/test.config').testConfig);
  if (errors.length > 0) {
    console.error('❌ Errores de configuración encontrados:');
    errors.forEach(error => console.error(`  - ${error}`));
    process.exit(1);
  }
  console.log('✅ Configuración validada correctamente');
} catch (error) {
  console.error('❌ Error validando configuración:', error.message);
  process.exit(1);
}
EOF
    
    if node validate-config.js; then
        rm validate-config.js
        success "Test de validación completado"
    else
        rm validate-config.js
        error "Test de validación fallido"
    fi
}

# Ejecutar test básico
run_basic_test() {
    log "Ejecutando test básico..."
    
    # Crear test básico temporal
    cat > basic-i18n-test.js << 'EOF'
const { TestRunner } = require('./src/testing/i18n/framework/TestRunner');
const { testConfig } = require('./src/testing/i18n/test.config');

async function basicTest() {
  try {
    const runner = new TestRunner(testConfig);
    console.log('🏃‍♂️ Ejecutando test básico...');
    const results = await runner.runQuickTest();
    console.log('✅ Test básico completado:', results.summary?.totalTests || 0, 'tests');
  } catch (error) {
    console.error('❌ Test básico fallido:', error.message);
    process.exit(1);
  }
}

basicTest();
EOF
    
    if node basic-i18n-test.js; then
        rm basic-i18n-test.js
        success "Test básico completado exitosamente"
    else
        rm basic-i18n-test.js
        error "Test básico fallido"
    fi
}

# Generar reporte inicial
generate_initial_report() {
    log "Generando reporte inicial..."
    
    mkdir -p test-reports/initial
    
    cat > test-reports/initial/setup-report.md << EOF
# Reporte de Configuración del Sistema de Testing de Idiomas

## Fecha de Setup
$(date)

## Entorno
- Node.js: $(node -v)
- pnpm: $(pnpm -v)
- Sistema: $(uname -s) $(uname -r)

## Configuración
- Idioma por defecto: es
- Idiomas soportados: es, en, fr, de, it, pt, zh, ja, ar, he, fa, ru
- Idiomas RTL: ar, he, fa

## Estado de Setup
✅ Completado exitosamente

## Próximos Pasos
1. Ejecutar: \`npm run test:i18n\`
2. Revisar reportes en: test-reports/
3. Configurar CI/CD siguiendo CI_CD_GUIDE.md
EOF
    
    success "Reporte inicial generado en test-reports/initial/setup-report.md"
}

# Mostrar resumen final
show_summary() {
    echo ""
    echo "🎉 ¡Setup Completado!"
    echo "====================="
    echo ""
    echo "📋 Resumen de instalación:"
    echo "  ✅ Node.js y pnpm verificados"
    echo "  ✅ Dependencias de testing instaladas"
    echo "  ✅ Estructura de directorios creada"
    echo "  ✅ Archivos de configuración verificados"
    echo "  ✅ Mocks creados"
    echo "  ✅ Configuración de i18n validada"
    echo "  ✅ Tests básicos ejecutados"
    echo "  ✅ Reporte inicial generado"
    echo ""
    echo "🚀 Próximos pasos:"
    echo "  1. Ejecutar tests completos: npm run test:i18n"
    echo "  2. Configurar CI/CD: Ver CI_CD_GUIDE.md"
    echo "  3. Revisar documentación: src/testing/i18n/README.md"
    echo "  4. Ver ejemplos prácticos: src/testing/i18n/EXAMPLES.md"
    echo ""
    echo "📊 Comandos útiles:"
    echo "  npm run test:i18n           # Tests completos"
    echo "  npm run test:translations   # Solo tests de traducción"
    echo "  npm run test:rtl           # Solo tests RTL"
    echo "  npm run test:coverage      # Análisis de cobertura"
    echo "  npm run test:debug         # Herramientas de debugging"
    echo ""
    echo "📁 Archivos generados:"
    echo "  test-reports/initial/setup-report.md"
    echo "  src/__mocks__/i18next.ts"
    echo "  src/__mocks__/react-i18next.ts"
    echo ""
    echo "✨ ¡El sistema está listo para usar!"
}

# Función principal
main() {
    echo "Iniciando configuración del sistema..."
    echo ""
    
    check_node
    check_pnpm
    install_testing_dependencies
    check_directories
    check_config_files
    create_mocks
    validate_i18n_config
    run_validation_test
    run_basic_test
    generate_initial_report
    show_summary
}

# Ejecutar función principal
main "$@"
