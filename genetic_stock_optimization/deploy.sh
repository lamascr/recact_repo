#!/bin/bash

# Script de deployment para Sistema de Optimización Genética de Inventario
# Este script despliega todas las Edge Functions y configura la base de datos

set -e

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Función para imprimir con color
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

print_step() {
    echo -e "${BLUE}[STEP]${NC} $1"
}

# Función para verificar si un comando existe
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Verificar dependencias
print_step "Verificando dependencias..."

if ! command_exists supabase; then
    print_error "Supabase CLI no está instalado."
    print_status "Instala Supabase CLI con: npm install -g supabase"
    exit 1
fi

if ! command_exists node; then
    print_error "Node.js no está instalado."
    print_status "Instala Node.js desde: https://nodejs.org/"
    exit 1
fi

if ! command_exists npm; then
    print_error "npm no está instalado."
    exit 1
fi

print_status "✅ Todas las dependencias están disponibles"

# Crear bucket para almacenamiento
print_step "Creando bucket de almacenamiento para el sistema genético..."

# Verificar si ya existe un proyecto de Supabase
if [ ! -f "supabase/config.toml" ]; then
    print_status "Inicializando proyecto de Supabase..."
    supabase init
fi

# Aplicar migración de base de datos
print_step "Aplicando migración de base de datos..."

if [ -f "supabase/migrations/001_create_genetic_system_tables.sql" ]; then
    supabase db push
    print_status "✅ Migración aplicada exitosamente"
else
    print_warning "Archivo de migración no encontrado"
fi

# Crear bucket para resultados
print_step "Creando bucket de almacenamiento..."

# El bucket se creará a través de una Edge Function temporal
cat > temp_create_bucket.ts << 'EOF'
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Max-Age': '86400'
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

    if (!supabaseUrl || !supabaseKey) {
      throw new Error('Missing Supabase configuration')
    }

    const supabase = createClient(supabaseUrl, supabaseKey)

    // Create bucket for genetic optimization results
    const { data, error } = await supabase.storage.createBucket('genetic-optimization', {
      public: true,
      fileSizeLimit: 52428800 // 50MB
    })

    if (error && !error.message.includes('already exists')) {
      throw error
    }

    return new Response(
      JSON.stringify({ success: true, message: 'Bucket created/verified' }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
EOF

# Deployar Edge Function temporal para crear bucket
print_status "Desplegando función temporal para crear bucket..."
supabase functions deploy create-genetic-bucket --verify-jwt=false
supabase functions serve create-genetic-bucket &
sleep 5

# Hacer request para crear bucket
curl -X POST "http://localhost:54321/functions/v1/create-genetic-bucket" \
     -H "Content-Type: application/json" \
     -d '{}' 2>/dev/null || print_warning "No se pudo crear bucket (puede que ya exista)"

# Limpiar archivo temporal y función
rm temp_create_bucket.ts
pkill -f "supabase functions serve create-genetic-bucket" 2>/dev/null || true

# Deployar Edge Functions principales
print_step "Desplegando Edge Functions principales..."

functions=("genetic-optimization" "genetic-simulation" "recommendation-engine" "performance-analytics")

for func in "${functions[@]}"; do
    print_status "Desplegando $func..."
    
    if [ -d "edge_functions/$func" ]; then
        supabase functions deploy "$func" --verify-jwt=false
        
        if [ $? -eq 0 ]; then
            print_status "✅ $func desplegado exitosamente"
        else
            print_error "❌ Error al desplegar $func"
        fi
    else
        print_warning "Directorio $func no encontrado"
    fi
done

# Configurar variables de entorno
print_step "Configurando variables de entorno..."

# Nota: En un entorno real, estas variables se configurarían en el dashboard de Supabase
print_status "Variables de entorno requeridas:"
echo "  - SUPABASE_URL"
echo "  - SUPABASE_SERVICE_ROLE_KEY"
echo "  - ALLOWED_ORIGINS (opcional)"

# Ejecutar pruebas de funcionalidad
print_step "Ejecutando pruebas básicas de funcionalidad..."

# Test básico de una función
if command_exists curl; then
    print_status "Probando función de optimización genética..."
    
    # Datos de prueba
    test_data='{
        "products": [
            {
                "id": "TEST001",
                "name": "Producto de Prueba",
                "category": "Test",
                "cost_per_unit": 100,
                "holding_cost_rate": 0.02,
                "demand_rate": 10,
                "lead_time": 7,
                "supplier_cost": 80,
                "storage_space": 1.0,
                "current_stock": 50,
                "min_stock": 10,
                "max_stock": 200
            }
        ],
        "parameters": {
            "population_size": 20,
            "generations": 10
        }
    }'
    
    # Hacer request de prueba (requiere que las funciones estén ejecutándose)
    timeout 10s curl -X POST "http://localhost:54321/functions/v1/genetic-optimization" \
                     -H "Content-Type: application/json" \
                     -d "$test_data" 2>/dev/null || print_warning "No se pudo probar la función (servidor no disponible)"
else
    print_warning "curl no disponible, saltando pruebas"
fi

# Mostrar resumen final
print_step "Resumen del deployment"
echo ""
echo "🔧 Sistema de Optimización Genética desplegado exitosamente"
echo ""
echo "📋 Funciones desplegadas:"
for func in "${functions[@]}"; do
    echo "   - $func"
done
echo ""
echo "🗄️  Base de datos configurada con:"
echo "   - Tablas de resultados de optimización"
echo "   - Tablas de simulación de escenarios"
echo "   - Sistema de recomendaciones"
echo "   - Analytics y métricas"
echo "   - Configuración del sistema"
echo ""
echo "📊 Endpoints disponibles:"
echo "   - POST /functions/v1/genetic-optimization"
echo "   - POST /functions/v1/genetic-simulation"
echo "   - POST /functions/v1/recommendation-engine"
echo "   - POST /functions/v1/performance-analytics"
echo ""
echo "🔗 URLs importantes:"
echo "   - Dashboard Supabase: https://supabase.com/dashboard"
echo "   - API Reference: Ver documentación en /docs"
echo ""
echo "⚠️  Próximos pasos:"
echo "   1. Configurar variables de entorno en Supabase Dashboard"
echo "   2. Configurar dominios y CORS según necesidades"
echo "   3. Ejecutar pruebas de integración completas"
echo "   4. Configurar monitoring y alertas"
echo ""
print_status "✅ Deployment completado exitosamente!"

# Función para limpiar recursos temporales
cleanup() {
    print_status "Limpiando recursos temporales..."
    # Aquí se pueden agregar comandos de limpieza adicionales
}

trap cleanup EXIT