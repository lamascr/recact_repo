#!/bin/bash
# =====================================
# SCRIPT DE CORRECCIÓN: Error HTTP 500
# Fecha: 2025-11-02
# Propósito: Corregir Edge Function generate-report
# =====================================

echo "=== SCRIPT DE CORRECCIÓN - ERROR HTTP 500 ==="
echo ""

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 1. Verificar archivos de corrección
echo -e "${YELLOW}[1/6] Verificando archivos de corrección...${NC}"
FILES=(
    "supabase/migrations/1759611000_fix_reports_table_and_bucket.sql"
    "supabase/functions/create-bucket-reports-temp/index.ts"
    "diagnostico_edge_function.js"
    "analisis_tecnico_error_http500_edge_function.md"
)

for file in "${FILES[@]}"; do
    if [ -f "$file" ]; then
        echo -e "${GREEN}✅ $file${NC}"
    else
        echo -e "${RED}❌ $file${NC}"
    fi
done
echo ""

# 2. Mostrar migración SQL
echo -e "${YELLOW}[2/6] Contenido de migración SQL:${NC}"
echo "---"
head -30 "supabase/migrations/1759611000_fix_reports_table_and_bucket.sql"
echo "..."
echo "---"
echo ""

# 3. Instrucciones para aplicar migración
echo -e "${YELLOW}[3/6] INSTRUCCIONES PARA APLICAR MIGRACIÓN:${NC}"
echo -e "${GREEN}Opción 1 - Supabase CLI:${NC}"
echo "supabase db push"
echo ""
echo -e "${GREEN}Opción 2 - Supabase Dashboard:${NC}"
echo "1. Ir a https://supabase.com/dashboard/project/ihxondlqswejvynileap"
echo "2. SQL Editor"
echo "3. Copiar y ejecutar contenido de:"
echo "   supabase/migrations/1759611000_fix_reports_table_and_bucket.sql"
echo ""

# 4. Crear bucket
echo -e "${YELLOW}[4/6] CREAR BUCKET 'reports':${NC}"
echo -e "${GREEN}Opción 1 - Edge Function temporal:${NC}"
echo "1. Desplegar create-bucket-reports-temp:"
echo "   supabase functions deploy create-bucket-reports-temp"
echo "2. Llamar función:"
echo "   curl -X POST https://ihxondlqswejvynileap.supabase.co/functions/v1/create-bucket-reports-temp \\"
echo "        -H 'Authorization: Bearer YOUR_SERVICE_ROLE_KEY'"
echo ""
echo -e "${GREEN}Opción 2 - Supabase Dashboard:${NC}"
echo "1. Storage -> Create a new bucket"
echo "2. Nombre: 'reports'"
echo "3. Public: ✅ (true)"
echo "4. Allowed MIME types: application/pdf, text/html, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
echo "5. File size limit: 10MB (10485760 bytes)"
echo ""

# 5. Test de diagnóstico
echo -e "${YELLOW}[5/6] TEST DE DIAGNÓSTICO:${NC}"
echo -e "${GREEN}Opción 1 - Consola del navegador:${NC}"
echo "1. Abrir https://kc1d46ojfntx.space.minimax.io/reports"
echo "2. F12 -> Console"
echo "3. Copiar y pegar contenido de: diagnostico_edge_function.js"
echo "4. Ejecutar y capturar output"
echo ""
echo -e "${GREEN}Opción 2 - Test directo:${NC}"
echo "1. Autenticarse en el sistema"
echo "2. Intentar generar reporte de stock"
echo "3. F12 -> Network -> Verificar response"
echo ""

# 6. Validación final
echo -e "${YELLOW}[6/6] VALIDACIÓN FINAL:${NC}"
echo -e "${GREEN}✅ Verificar que:${NC}"
echo "- Migración aplicada correctamente"
echo "- Bucket 'reports' existe en Storage"
echo "- Edge Function responde HTTP 200"
echo "- Reporte se genera y abre en nueva pestaña"
echo "- Toast de confirmación aparece"
echo ""

# Resumen
echo "=== RESUMEN DE CORRECCIONES ==="
echo -e "${GREEN}1. Aplicar migración SQL${NC} - /workspace/supabase/migrations/1759611000_fix_reports_table_and_bucket.sql"
echo -e "${GREEN}2. Crear bucket 'reports'${NC} - /workspace/supabase/functions/create-bucket-reports-temp/index.ts"
echo -e "${GREEN}3. Verificar funcionamiento${NC} - /workspace/diagnostico_edge_function.js"
echo ""
echo -e "${YELLOW}📋 DOCUMENTACIÓN COMPLETA:${NC} /workspace/analisis_tecnico_error_http500_edge_function.md"
echo ""
echo -e "${RED}⚠️  IMPORTANTE:${NC} Ejecutar pasos en orden. No omitir migración SQL."
echo ""
echo "=== FIN SCRIPT DE CORRECCIÓN ==="