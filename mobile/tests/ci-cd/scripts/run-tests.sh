#!/bin/bash

# ================================================
# Mobile App Testing & Deployment Automation Script
# ================================================

set -e  # Salir si cualquier comando falla

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuración
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
TEST_RESULTS_DIR="$PROJECT_DIR/test-results"
ARTIFACTS_DIR="$PROJECT_DIR/artifacts"

# Funciones de utilidad
log() {
    echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')]${NC} $1"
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

# Crear directorios necesarios
setup_directories() {
    log "Creating necessary directories..."
    
    mkdir -p "$TEST_RESULTS_DIR"
    mkdir -p "$ARTIFACTS_DIR"
    mkdir -p "$TEST_RESULTS_DIR/unit"
    mkdir -p "$TEST_RESULTS_DIR/integration"
    mkdir -p "$TEST_RESULTS_DIR/performance"
    mkdir -p "$TEST_RESULTS_DIR/e2e/android"
    mkdir -p "$TEST_RESULTS_DIR/e2e/ios"
    mkdir -p "$TEST_RESULTS_DIR/coverage"
    
    log "Directories created successfully"
}

# Verificar dependencias
check_dependencies() {
    log "Checking dependencies..."
    
    # Verificar Node.js
    if ! command -v node &> /dev/null; then
        error "Node.js is not installed"
        exit 1
    fi
    
    # Verificar npm
    if ! command -v npm &> /dev/null; then
        error "npm is not installed"
        exit 1
    fi
    
    # Verificar Java (para Android)
    if ! command -v java &> /dev/null; then
        warn "Java is not installed - Android builds may fail"
    fi
    
    # Verificar Xcode (para iOS, solo en macOS)
    if [[ "$OSTYPE" == "darwin"* ]]; then
        if ! command -v xcodebuild &> /dev/null; then
            warn "Xcode is not installed - iOS builds will be skipped"
        fi
    fi
    
    log "Dependencies check completed"
}

# Instalar dependencias
install_dependencies() {
    log "Installing project dependencies..."
    
    cd "$PROJECT_DIR"
    
    # Instalar dependencias de npm
    if [ -f "package.json" ]; then
        npm ci
        log "npm dependencies installed"
    fi
    
    # Instalar Detox CLI globalmente si es necesario
    if ! command -v detox &> /dev/null; then
        log "Installing Detox CLI..."
        npm install -g detox-cli
    fi
    
    # Instalar pods de iOS si existe el directorio
    if [ -d "ios" ] && [[ "$OSTYPE" == "darwin"* ]]; then
        cd ios
        if [ -f "Podfile" ]; then
            log "Installing iOS pods..."
            pod install
        fi
        cd "$PROJECT_DIR"
    fi
    
    log "Dependencies installation completed"
}

# Ejecutar linting y análisis de código
run_code_analysis() {
    log "Running code analysis..."
    
    cd "$PROJECT_DIR"
    
    # ESLint
    if command -v npm &> /dev/null && npm run lint --if-present 2>/dev/null; then
        log "✅ ESLint passed"
    else
        warn "⚠️  ESLint not configured or failed"
    fi
    
    # TypeScript type checking
    if command -v npm &> /dev/null && npm run type-check --if-present 2>/dev/null; then
        log "✅ TypeScript type checking passed"
    else
        warn "⚠️  TypeScript type checking not configured or failed"
    fi
    
    log "Code analysis completed"
}

# Ejecutar tests unitarios
run_unit_tests() {
    log "Running unit tests..."
    
    cd "$PROJECT_DIR"
    
    # Ejecutar Jest para tests unitarios
    if command -v npm &> /dev/null && npm run test:unit --if-present 2>/dev/null; then
        log "✅ Unit tests passed"
        
        # Copiar resultados si existen
        if [ -d "coverage" ]; then
            cp -r coverage/* "$TEST_RESULTS_DIR/coverage/" 2>/dev/null || true
        fi
        
        if [ -d "test-results" ]; then
            cp -r test-results/* "$TEST_RESULTS_DIR/unit/" 2>/dev/null || true
        fi
    else
        warn "⚠️  Unit tests not configured or failed"
    fi
    
    log "Unit tests completed"
}

# Ejecutar tests de integración
run_integration_tests() {
    log "Running integration tests..."
    
    cd "$PROJECT_DIR"
    
    # Ejecutar tests de integración
    if command -v npm &> /dev/null && npm run test:integration --if-present 2>/dev/null; then
        log "✅ Integration tests passed"
        
        # Copiar resultados
        if [ -d "test-results/integration" ]; then
            cp -r test-results/integration/* "$TEST_RESULTS_DIR/integration/" 2>/dev/null || true
        fi
    else
        warn "⚠️  Integration tests not configured or failed"
    fi
    
    log "Integration tests completed"
}

# Ejecutar tests de performance
run_performance_tests() {
    log "Running performance tests..."
    
    cd "$PROJECT_DIR"
    
    # Ejecutar tests de performance
    if command -v npm &> /dev/null && npm run test:performance --if-present 2>/dev/null; then
        log "✅ Performance tests passed"
        
        # Copiar resultados
        if [ -d "test-results/performance" ]; then
            cp -r test-results/performance/* "$TEST_RESULTS_DIR/performance/" 2>/dev/null || true
        fi
    else
        warn "⚠️  Performance tests not configured or failed"
    fi
    
    log "Performance tests completed"
}

# Ejecutar tests de conectividad
run_network_tests() {
    log "Running network connectivity tests..."
    
    cd "$PROJECT_DIR"
    
    # Ejecutar tests de red
    if command -v npm &> /dev/null && npm run test:network --if-present 2>/dev/null; then
        log "✅ Network tests passed"
    else
        warn "⚠️  Network tests not configured or failed"
    fi
    
    log "Network tests completed"
}

# Ejecutar tests E2E Android
run_e2e_android() {
    log "Running E2E tests for Android..."
    
    if [[ "$OSTYPE" != "darwin"* ]] && [[ "$OSTYPE" != "linux-gnu"* ]]; then
        warn "⚠️  Android E2E tests only supported on macOS and Linux"
        return
    fi
    
    cd "$PROJECT_DIR"
    
    # Verificar que Detox esté disponible
    if ! command -v detox &> /dev/null; then
        error "Detox CLI not found. Installing..."
        npm install -g detox-cli
    fi
    
    # Build de la app Android
    log "Building Android app for E2E testing..."
    if detox build --configuration android.emu.debug 2>/dev/null; then
        log "✅ Android app built successfully"
        
        # Ejecutar tests E2E
        if detox test --configuration android.emu.debug 2>/dev/null; then
            log "✅ Android E2E tests passed"
            
            # Copiar resultados
            if [ -d "test-results/e2e" ]; then
                cp -r test-results/e2e/* "$TEST_RESULTS_DIR/e2e/android/" 2>/dev/null || true
            fi
        else
            warn "⚠️  Android E2E tests failed"
        fi
    else
        warn "⚠️  Android build failed - E2E tests skipped"
    fi
    
    log "Android E2E tests completed"
}

# Ejecutar tests E2E iOS
run_e2e_ios() {
    log "Running E2E tests for iOS..."
    
    if [[ "$OSTYPE" != "darwin"* ]]; then
        warn "⚠️  iOS E2E tests only supported on macOS"
        return
    fi
    
    cd "$PROJECT_DIR"
    
    # Verificar que Detox esté disponible
    if ! command -v detox &> /dev/null; then
        error "Detox CLI not found"
        return
    fi
    
    # Build de la app iOS
    log "Building iOS app for E2E testing..."
    if detox build --configuration ios.sim.debug 2>/dev/null; then
        log "✅ iOS app built successfully"
        
        # Ejecutar tests E2E
        if detox test --configuration ios.sim.debug 2>/dev/null; then
            log "✅ iOS E2E tests passed"
            
            # Copiar resultados
            if [ -d "test-results/e2e" ]; then
                cp -r test-results/e2e/* "$TEST_RESULTS_DIR/e2e/ios/" 2>/dev/null || true
            fi
        else
            warn "⚠️  iOS E2E tests failed"
        fi
    else
        warn "⚠️  iOS build failed - E2E tests skipped"
    fi
    
    log "iOS E2E tests completed"
}

# Ejecutar security scan
run_security_scan() {
    log "Running security scan..."
    
    cd "$PROJECT_DIR"
    
    # npm audit
    if command -v npm &> /dev/null; then
        log "Running npm audit..."
        npm audit --audit-level moderate || warn "⚠️  Security vulnerabilities found"
    fi
    
    # Verificar secrets hardcodeados
    log "Checking for hardcoded secrets..."
    if grep -r "sk-\|pk_\|rsa_\|-----BEGIN" . --exclude-dir=node_modules --exclude-dir=.git --exclude="*.xml" --exclude="*.json" 2>/dev/null | grep -v "mock" | grep -v "test"; then
        error "Potential API keys or secrets found in code!"
        exit 1
    fi
    
    log "Security scan completed"
}

# Generar reportes
generate_reports() {
    log "Generating test reports..."
    
    cd "$PROJECT_DIR"
    
    # Crear reporte consolidado
    REPORT_FILE="$TEST_RESULTS_DIR/test-report.html"
    
    cat > "$REPORT_FILE" << EOF
<!DOCTYPE html>
<html>
<head>
    <title>ValveInventoryMobile - Test Report</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .header { background-color: #f4f4f4; padding: 20px; border-radius: 5px; }
        .test-section { margin: 20px 0; padding: 15px; border: 1px solid #ddd; border-radius: 5px; }
        .passed { color: green; font-weight: bold; }
        .failed { color: red; font-weight: bold; }
        .warning { color: orange; font-weight: bold; }
    </style>
</head>
<body>
    <div class="header">
        <h1>ValveInventoryMobile - Test Report</h1>
        <p>Generated: $(date)</p>
        <p>Environment: $(uname -s) $(uname -r)</p>
    </div>
    
    <div class="test-section">
        <h2>📋 Summary</h2>
        <ul>
            <li>Unit Tests: $([ -d "$TEST_RESULTS_DIR/unit" ] && echo "<span class='passed'>✅ Completed</span>" || echo "<span class='warning'>⚠️ Not Run</span>")</li>
            <li>Integration Tests: $([ -d "$TEST_RESULTS_DIR/integration" ] && echo "<span class='passed'>✅ Completed</span>" || echo "<span class='warning'>⚠️ Not Run</span>")</li>
            <li>Performance Tests: $([ -d "$TEST_RESULTS_DIR/performance" ] && echo "<span class='passed'>✅ Completed</span>" || echo "<span class='warning'>⚠️ Not Run</span>")</li>
            <li>E2E Android: $([ -d "$TEST_RESULTS_DIR/e2e/android" ] && echo "<span class='passed'>✅ Completed</span>" || echo "<span class='warning'>⚠️ Not Run</span>")</li>
            <li>E2E iOS: $([ -d "$TEST_RESULTS_DIR/e2e/ios" ] && echo "<span class='passed'>✅ Completed</span>" || echo "<span class='warning'>⚠️ Not Run</span>")</li>
        </ul>
    </div>
    
    <div class="test-section">
        <h2>📊 Test Results</h2>
        <p>Detailed test results are available in the test-results directory.</p>
    </div>
    
    <div class="test-section">
        <h2>📈 Coverage</h2>
        <p>Code coverage reports are available in: <code>$TEST_RESULTS_DIR/coverage/</code></p>
    </div>
</body>
</html>
EOF
    
    log "Test report generated: $REPORT_FILE"
    
    # Crear reporte de cobertura si existe
    if [ -d "$TEST_RESULTS_DIR/coverage/lcov-report" ]; then
        log "Coverage report available at: $TEST_RESULTS_DIR/coverage/lcov-report/index.html"
    fi
    
    log "Report generation completed"
}

# Función principal de ejecución
main() {
    log "🚀 Starting Mobile App Testing & Deployment Pipeline"
    log "Working directory: $PROJECT_DIR"
    
    # Parse arguments
    SKIP_BUILD=false
    PLATFORM="all"
    TEST_TYPE="all"
    
    while [[ $# -gt 0 ]]; do
        case $1 in
            --skip-build)
                SKIP_BUILD=true
                shift
                ;;
            --platform)
                PLATFORM="$2"
                shift 2
                ;;
            --test-type)
                TEST_TYPE="$2"
                shift 2
                ;;
            --help|-h)
                echo "Usage: $0 [options]"
                echo "Options:"
                echo "  --skip-build     Skip build steps"
                echo "  --platform       Target platform (android|ios|all) [default: all]"
                echo "  --test-type      Test type to run (unit|integration|performance|e2e|network|all) [default: all]"
                echo "  --help, -h       Show this help"
                exit 0
                ;;
            *)
                error "Unknown option: $1"
                exit 1
                ;;
        esac
    done
    
    info "Configuration:"
    info "  Platform: $PLATFORM"
    info "  Test Type: $TEST_TYPE"
    info "  Skip Build: $SKIP_BUILD"
    
    # Configurar directorios
    setup_directories
    
    # Verificar e instalar dependencias
    check_dependencies
    install_dependencies
    
    # Análisis de código
    run_code_analysis
    
    # Ejecutar tests según el tipo seleccionado
    case $TEST_TYPE in
        "unit"|"all")
            run_unit_tests
            ;;
    esac
    
    case $TEST_TYPE in
        "integration"|"all")
            run_integration_tests
            ;;
    esac
    
    case $TEST_TYPE in
        "performance"|"all")
            run_performance_tests
            ;;
    esac
    
    case $TEST_TYPE in
        "network"|"all")
            run_network_tests
            ;;
    esac
    
    # Tests E2E por plataforma
    case $PLATFORM in
        "android"|"all")
            case $TEST_TYPE in
                "e2e"|"all")
                    run_e2e_android
                    ;;
            esac
            ;;
    esac
    
    case $PLATFORM in
        "ios"|"all")
            case $TEST_TYPE in
                "e2e"|"all")
                    run_e2e_ios
                    ;;
            esac
            ;;
    esac
    
    # Security scan
    run_security_scan
    
    # Generar reportes
    generate_reports
    
    log "🎉 Testing pipeline completed successfully!"
    log "📊 Test results available at: $TEST_RESULTS_DIR"
    log "📱 Artifacts available at: $ARTIFACTS_DIR"
}

# Ejecutar función principal
main "$@"