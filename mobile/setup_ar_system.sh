#!/bin/bash

# Script de instalación y configuración del sistema AR para identificación de válvulas
# Autor: Sistema de Inventario de Válvulas
# Versión: 1.0.0

set -e  # Exit on any error

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Funciones de utilidad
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
echo "=================================================="
echo "    Sistema AR para Identificación de Válvulas"
echo "            Instalación y Configuración"
echo "=================================================="
echo -e "${NC}"

# Verificar prerrequisitos
check_prerequisites() {
    log_info "Verificando prerrequisitos..."
    
    # Node.js
    if ! command -v node &> /dev/null; then
        log_error "Node.js no está instalado. Por favor instala Node.js >= 18"
        exit 1
    fi
    
    NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
    if [ "$NODE_VERSION" -lt 18 ]; then
        log_error "Node.js versión >= 18 requerida. Versión actual: $(node --version)"
        exit 1
    fi
    
    log_success "Node.js $(node --version) ✓"
    
    # npm
    if ! command -v npm &> /dev/null; then
        log_error "npm no está instalado"
        exit 1
    fi
    
    log_success "npm $(npm --version) ✓"
    
    # React Native CLI
    if ! command -v react-native &> /dev/null; then
        log_warning "React Native CLI no está instalado. Instalando..."
        npm install -g @react-native-community/cli
    fi
    
    log_success "React Native CLI instalado ✓"
    
    # Java (para Android)
    if ! command -v java &> /dev/null; then
        log_warning "Java no está instalado"
    else
        log_success "Java $(java -version 2>&1 | head -n 1) ✓"
    fi
}

# Instalar dependencias de AR
install_ar_dependencies() {
    log_info "Instalando dependencias de Realidad Aumentada..."
    
    # Dependencias principales de AR
    AR_DEPENDENCIES=(
        "react-native-arcore@^1.4.4"
        "react-native-arkit@^1.3.2"
        "react-native-vision-camera@^3.6.17"
        "react-native-zxing-js@^1.0.5"
        "react-native-permissions@^3.10.1"
        "three@^0.159.0"
        "react-native-three-ar@^0.73.0"
        "react-native-three-arkit@^1.3.1"
        "@react-native-async-storage/async-storage@^1.21.0"
        "react-native-image-picker@^7.1.0"
    )
    
    for dep in "${AR_DEPENDENCIES[@]}"; do
        log_info "Instalando $dep..."
        npm install --save $dep
    done
    
    log_success "Dependencias AR instaladas ✓"
}

# Configurar iOS
setup_ios() {
    log_info "Configurando iOS para AR..."
    
    # Verificar que estamos en macOS
    if [[ "$OSTYPE" != "darwin"* ]]; then
        log_warning "Configuración iOS solo disponible en macOS. Saltando..."
        return
    fi
    
    # Actualizar Podfile si existe
    if [ -f "ios/Podfile" ]; then
        log_info "Configurando Podfile para iOS AR..."
        
        # Crear backup
        cp ios/Podfile ios/Podfile.backup
        
        # Agregar pods de AR al final del Podfile
        cat >> ios/Podfile << EOF

# AR and Camera dependencies
pod 'react-native-arkit', :path => '../node_modules/react-native-arkit'
pod 'VisionCamera', :path => '../node_modules/react-native-vision-camera'
pod 'react-native-zxing-js', :path => '../node_modules/react-native-zxing-js'
pod 'three', :path => '../node_modules/three'

EOF
        
        log_success "Podfile actualizado ✓"
    else
        log_warning "No se encontró Podfile. Asegúrate de tener un proyecto iOS configurado."
    fi
}

# Configurar Android
setup_android() {
    log_info "Configurando Android para AR..."
    
    # Verificar estructura de Android
    if [ ! -d "android" ]; then
        log_error "Directorio android no encontrado. Asegúrate de estar en el directorio raíz del proyecto React Native."
        exit 1
    fi
    
    # Configurar build.gradle
    if [ -f "android/app/build.gradle" ]; then
        log_info "Configurando build.gradle para ARCore..."
        
        # Crear backup
        cp android/app/build.gradle android/app/build.gradle.backup
        
        # Verificar si ya existe ARCore dependencies
        if ! grep -q "com.google.ar:core" android/app/build.gradle; then
            # Agregar ARCore dependencies
            sed -i.bak '/dependencies {/a\
    implementation "com.google.ar:core:1.32.0"\
    implementation "com.google.ar.sceneform:core:1.15.0"\
    implementation "com.google.ar.sceneform.ux:sceneform-ux:1.15.0"' android/app/build.gradle
            log_success "Dependencias ARCore agregadas ✓"
        else
            log_info "Dependencias ARCore ya están presentes ✓"
        fi
    else
        log_warning "build.gradle no encontrado en android/app/"
    fi
    
    # Configurar AndroidManifest.xml
    if [ -f "android/app/src/main/AndroidManifest.xml" ]; then
        log_info "Configurando AndroidManifest.xml para permisos AR..."
        
        # Crear backup
        cp android/app/src/main/AndroidManifest.xml android/app/src/main/AndroidManifest.xml.backup
        
        # Agregar permisos AR si no existen
        if ! grep -q "android.hardware.camera.ar" android/app/src/main/AndroidManifest.xml; then
            sed -i.bak 's/<uses-feature android:name="android.hardware.camera.back" android:required="false" \/>/&\n    <uses-feature android:name="android.hardware.camera.ar" android:required="true" \/>/' android/app/src/main/AndroidManifest.xml
            log_success "Permisos ARCore agregados ✓"
        else
            log_info "Permisos ARCore ya están presentes ✓"
        fi
    else
        log_warning "AndroidManifest.xml no encontrado"
    fi
}

# Configurar archivos de configuración AR
setup_ar_config() {
    log_info "Configurando archivos AR..."
    
    # Crear directorio de configuración AR
    mkdir -p src/config/ar
    
    # Archivo de configuración AR
    cat > src/config/ar/defaultConfig.ts << 'EOF'
export const AR_DEFAULT_CONFIG = {
  enabled: true,
  cameraConfig: {
    resolution: 'high' as const,
    fps: 30,
    enableTorch: true,
  },
  detectionConfig: {
    autoDetect: true,
    qrScanEnabled: true,
    barcodeScanEnabled: true,
    visualDetectionEnabled: true,
    confidenceThreshold: 0.7,
  },
  uiConfig: {
    showOverlay: true,
    autoHideOverlay: true,
    overlayTimeout: 10,
    hapticFeedback: true,
  },
  learningConfig: {
    improveAccuracy: true,
    collectTrainingData: true,
    shareAnonymousData: false,
  },
};

export const AR_SUPPORTED_DEVICES = {
  android: {
    minVersion: '7.0',
    arCoreRequired: true,
    cameraResolution: {
      width: 1920,
      height: 1080,
    },
  },
  ios: {
    minVersion: '12.0',
    arkitRequired: true,
    cameraResolution: {
      width: 1920,
      height: 1080,
    },
  },
};
EOF
    
    log_success "Configuración AR creada ✓"
    
    # Archivo de constantes AR
    cat > src/constants/ar.ts << 'EOF'
export const AR_CONSTANTS = {
  // Detección
  MIN_CONFIDENCE_SCORE: 0.6,
  MAX_DETECTION_ATTEMPTS: 3,
  DETECTION_TIMEOUT: 10000, // 10 segundos
  
  // Cámara
  DEFAULT_FPS: 30,
  MIN_FPS: 15,
  MAX_FPS: 60,
  
  // Overlay
  OVERLAY_TIMEOUT: 10000,
  OVERLAY_PADDING: 20,
  OVERLAY_MAX_WIDTH: 400,
  
  // Performance
  MAX_HISTORY_ITEMS: 100,
  CLEANUP_INTERVAL: 300000, // 5 minutos
  
  // Database
  DB_SYNC_INTERVAL: 30000, // 30 segundos
  MAX_OFFLINE_DETECTIONS: 50,
  
  // UI
  ANIMATION_DURATION: 300,
  HAPTIC_FEEDBACK_ENABLED: true,
  
  // Error handling
  MAX_RETRY_ATTEMPTS: 3,
  ERROR_REPORTING_ENABLED: true,
};

export const AR_VALVE_TYPES = {
  BALL: 'ball',
  GATE: 'gate',
  GLOBE: 'globe',
  BUTTERFLY: 'butterfly',
  CHECK: 'check',
  PLUG: 'plug',
  DIAPHRAGM: 'diaphragm',
  NEEDLE: 'needle',
} as const;

export const AR_DETECTION_METHODS = {
  VISUAL: 'visual',
  QR: 'qr',
  BARCODE: 'barcode',
  MIXED: 'mixed',
} as const;
EOF
    
    log_success "Constantes AR creadas ✓"
}

# Crear directorios AR
create_ar_directories() {
    log_info "Creando estructura de directorios AR..."
    
    # Directorios principales
    DIRECTORIES=(
        "src/screens/ar"
        "src/components/ar"
        "src/services"
        "src/store/slices"
        "src/assets/images/ar"
        "src/assets/models"
        "src/assets/textures"
        "src/types"
    )
    
    for dir in "${DIRECTORIES[@]}"; do
        if [ ! -d "$dir" ]; then
            mkdir -p "$dir"
            log_info "Creado: $dir"
        fi
    done
    
    log_success "Estructura de directorios creada ✓"
}

# Verificar configuración
verify_installation() {
    log_info "Verificando instalación..."
    
    # Verificar archivos clave
    KEY_FILES=(
        "src/screens/ar/ARIdentificationScreen.tsx"
        "src/components/ar/ARCameraView.tsx"
        "src/components/ar/ValveOverlay.tsx"
        "src/services/valveDatabase.ts"
        "src/store/slices/arSlice.ts"
        "src/types/index.ts"
    )
    
    for file in "${KEY_FILES[@]}"; do
        if [ -f "$file" ]; then
            log_success "✓ $file"
        else
            log_error "✗ $file (faltante)"
        fi
    done
    
    # Verificar dependencias
    if npm list react-native-vision-camera > /dev/null 2>&1; then
        log_success "✓ react-native-vision-camera"
    else
        log_error "✗ react-native-vision-camera (no instalada)"
    fi
    
    if npm list react-native-arcore > /dev/null 2>&1; then
        log_success "✓ react-native-arcore"
    else
        log_error "✗ react-native-arcore (no instalada)"
    fi
}

# Limpiar instalación
cleanup_installation() {
    log_info "Limpiando instalación..."
    
    # Limpiar cache de npm
    npm cache clean --force
    log_success "Cache de npm limpiado"
    
    # Limpiar cache de Metro
    if command -v react-native &> /dev/null; then
        react-native start --reset-cache &
        sleep 5
        pkill -f "react-native start" || true
        log_success "Cache de Metro limpiado"
    fi
    
    # Limpiar builds anteriores
    if [ -d "android/app/build" ]; then
        rm -rf android/app/build
        log_success "Build de Android limpiado"
    fi
    
    if [ -d "ios/build" ]; then
        rm -rf ios/build
        log_success "Build de iOS limpiado"
    fi
}

# Mostrar siguiente pasos
show_next_steps() {
    echo -e "\n${GREEN}=================================================="
    echo "           Instalación Completada!"
    echo "==================================================${NC}\n"
    
    echo -e "${BLUE}Próximos pasos:${NC}"
    echo "1. Conectar dispositivo Android/iOS compatible con AR"
    echo "2. Ejecutar: ${YELLOW}npm run android${NC} (Android) o ${YELLOW}npm run ios${NC} (iOS)"
    echo "3. Autorizar permisos de cámara y AR cuando se solicite"
    echo "4. Navegar a 'Identificación AR' en el menú"
    echo "5. Comenzar a identificar válvulas!\n"
    
    echo -e "${YELLOW}Comandos útiles:${NC}"
    echo "• Verificar AR: ${YELLOW}npx react-native run-android${NC}"
    echo "• Limpiar cache: ${YELLOW}npm run clean${NC}"
    echo "• Reinstalar deps: ${YELLOW}rm -rf node_modules && npm install${NC}\n"
    
    echo -e "${BLUE}Documentación:${NC}"
    echo "• Guía completa: ${YELLOW}AR_SYSTEM_DOCUMENTATION.md${NC}"
    echo "• Configuración: ${YELLOW}src/config/ar/defaultConfig.ts${NC}"
    echo "• Tipos: ${YELLOW}src/types/index.ts${NC}\n"
    
    echo -e "${GREEN}¡Sistema AR listo para identificar válvulas! 🎯${NC}\n"
}

# Función principal
main() {
    # Verificar que estamos en el directorio correcto
    if [ ! -f "package.json" ]; then
        log_error "package.json no encontrado. Asegúrate de estar en el directorio raíz del proyecto React Native."
        exit 1
    fi
    
    check_prerequisites
    create_ar_directories
    install_ar_dependencies
    setup_ios
    setup_android
    setup_ar_config
    verify_installation
    cleanup_installation
    show_next_steps
}

# Manejar argumentos de línea de comandos
case "${1:-install}" in
    "install")
        main
        ;;
    "setup-ios")
        setup_ios
        ;;
    "setup-android")
        setup_android
        ;;
    "verify")
        verify_installation
        ;;
    "cleanup")
        cleanup_installation
        ;;
    "help"|"-h"|"--help")
        echo "Uso: $0 [comando]"
        echo ""
        echo "Comandos disponibles:"
        echo "  install      Instalación completa (por defecto)"
        echo "  setup-ios    Solo configurar iOS"
        echo "  setup-android  Solo configurar Android"
        echo "  verify       Verificar instalación"
        echo "  cleanup      Limpiar cache y builds"
        echo "  help         Mostrar esta ayuda"
        ;;
    *)
        log_error "Comando desconocido: $1"
        echo "Usa '$0 help' para ver comandos disponibles"
        exit 1
        ;;
esac