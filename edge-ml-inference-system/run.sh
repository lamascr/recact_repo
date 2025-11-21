#!/bin/bash
# Edge Functions para IA en Tiempo Real - Script de Startup
# ==========================================================
# 
# Este script inicia el sistema MCP de Edge Functions para IA en tiempo real
# con todas las optimizaciones de performance y capacidades de edge computing.
#
# Características:
# - Motor de inferencia ML optimizado para tiempo real
# - Cache distribuido inteligente con TTL dinámico
# - Monitor de performance en tiempo real
# - Procesamiento distribuido con auto-scaling
# - Soporte para múltiples frameworks ML
# - Ensemble learning para mejor precisión
# - Batch y stream processing optimizado
#
# Autor: MiniMax Agent
# Fecha: 2025-11-03

set -e

# Configuración del sistema
export PYTHONPATH="$(dirname "$0")/src:$PYTHONPATH"
export PYTHONUNBUFFERED=1

# Configuración de performance
export OMP_NUM_THREADS=4
export MKL_NUM_THREADS=4
export NUMBA_NUM_THREADS=4

# Configuración de memoria
export PYTORCH_MPS_HIGH_WATERMARK_RATIO=0.0  # Deshabilitar MPS para mejor performance
export TF_ENABLE_ONEDNN_OPTS=1

# Configuración de logging
export ML_SYSTEM_LOG_LEVEL=INFO
export ML_SYSTEM_LOG_FORMAT="%(asctime)s - %(name)s - %(levelname)s - %(message)s"

# Directorio del script
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

# Crear entorno virtual si no existe
if [ ! -d ".venv" ]; then
    echo "Iniciando configuración del entorno virtual..." >&2
    uv venv
    echo "Instalando dependencias del sistema..." >&2
    echo "Nota: La instalación de dependencias puede tomar varios minutos. Por favor espere..." >&2
    uv sync --quiet
fi

# Verificar dependencias críticas
echo "Verificando dependencias críticas..." >&2

# Función para verificar si un comando existe
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Verificar herramientas del sistema
if ! command_exists python3; then
    echo "Error: Python 3 no está instalado" >&2
    exit 1
fi

if ! command_exists uv; then
    echo "Error: uv no está instalado" >&2
    exit 1
fi

# Verificar estructura del proyecto
required_files=("server.py" "pyproject.toml")
for file in "${required_files[@]}"; do
    if [ ! -f "$file" ]; then
        echo "Error: Archivo requerido no encontrado: $file" >&2
        exit 1
    fi
done

# Crear directorios necesarios
mkdir -p logs
mkdir -p models
mkdir -p cache

# Configurar variables de entorno específicas
export ML_SYSTEM_HOME="$SCRIPT_DIR"
export ML_SYSTEM_MODELS_DIR="$SCRIPT_DIR/models"
export ML_SYSTEM_CACHE_DIR="$SCRIPT_DIR/cache"
export ML_SYSTEM_LOGS_DIR="$SCRIPT_DIR/logs"

# Configuración de Redis (opcional)
if [ -n "$REDIS_URL" ]; then
    echo "Usando Redis configurado: $REDIS_URL" >&2
else
    echo "Redis no configurado, usando cache en memoria" >&2
    export REDIS_URL="redis://localhost:6379"
fi

# Configuración de Prometheus (opcional)
if [ -n "$PROMETHEUS_PORT" ]; then
    export PROMETHEUS_PORT=${PROMETHEUS_PORT:-8000}
fi

# Verificar puertos disponibles
check_port() {
    local port=$1
    if lsof -Pi :$port -sTCP:LISTEN -t >/dev/null 2>&1 ; then
        echo "Advertencia: Puerto $port está en uso" >&2
        return 1
    fi
    return 0
}

# Iniciar el servidor MCP
echo "Iniciando Sistema de Edge Functions para IA en Tiempo Real..." >&2
echo "Componentes disponibles:" >&2
echo "  ✓ Motor de Inferencia ML optimizado" >&2
echo "  ✓ Cache Distribuido inteligente" >&2
echo "  ✓ Monitor de Performance en tiempo real" >&2
echo "  ✓ Proxy TensorFlow.js para web" >&2
echo "  ✓ Procesador Distribuido con auto-scaling" >&2
echo "  ✓ Registro de Modelos con versionado" >&2
echo "  ✓ Stream Processor para tiempo real" >&2
echo "  ✓ Batch Processor optimizado" >&2
echo "  ✓ Validador de Modelos con seguridad" >&2
echo "  ✓ Inferencia Aumentada con ensemble" >&2
echo "" >&2

# Ejecutar servidor MCP en modo STDIO
exec uv run python3 server.py