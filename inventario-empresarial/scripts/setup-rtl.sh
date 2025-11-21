#!/bin/bash

# Script de configuración para soporte RTL completo
# Ejecutar después de la instalación inicial del proyecto

echo "🚀 Configurando soporte RTL completo..."

# 1. Instalar dependencias adicionales
echo "📦 Instalando dependencias RTL..."
pnpm add i18next react-i18next i18next-browser-languagedetector tailwindcss-rtl

# 2. Verificar archivos RTL
echo "✅ Verificando archivos RTL..."

RTL_FILES=(
    "src/hooks/useRTL.tsx"
    "src/hooks/useAdvancedRTL.ts"
    "src/hooks/useRTLFonts.ts"
    "src/services/RTLService.ts"
    "src/components/DirectionalComponents.tsx"
    "src/components/RTLLanguageSelector.tsx"
    "src/components/AdvancedRTLTestSuite.tsx"
    "src/components/RTLNavigation.tsx"
    "src/components/RegionalSettingsSection.tsx"
    "src/pages/RTLConfigurationPage.tsx"
    "src/styles/rtl-support.css"
    "RTL_IMPLEMENTATION_COMPLETE.md"
)

echo "📋 Verificando archivos RTL creados:"
for file in "${RTL_FILES[@]}"; do
    if [ -f "$file" ]; then
        echo "  ✅ $file"
    else
        echo "  ❌ $file (no encontrado)"
    fi
done

# 3. Verificar configuración de Tailwind
echo "🎨 Verificando configuración de Tailwind RTL..."
if grep -q "tailwindcss-rtl" tailwind.config.js; then
    echo "  ✅ tailwindcss-rtl configurado"
else
    echo "  ⚠️  tailwindcss-rtl no encontrado en tailwind.config.js"
fi

# 4. Verificar configuración i18n
echo "🌐 Verificando configuración i18n..."
if grep -q "RTL_LANGUAGES = \['ar', 'he', 'fa'\]" src/i18n/config.ts; then
    echo "  ✅ Idiomas RTL configurados (ar, he, fa)"
else
    echo "  ⚠️  Idiomas RTL no completamente configurados"
fi

# 5. Crear directorio de traducciones si no existe
echo "📝 Verificando traducciones RTL..."
for lang in ar he fa; do
    if [ -d "src/i18n/locales/$lang" ]; then
        echo "  ✅ Traducciones para $lang"
    else
        echo "  ⚠️  Traducciones para $lang no encontradas"
        mkdir -p "src/i18n/locales/$lang"
        echo "  📁 Creado directorio src/i18n/locales/$lang"
    fi
done

# 6. Mostrar información de uso
echo ""
echo "🎉 ¡Configuración RTL completada!"
echo ""
echo "📖 Para usar el soporte RTL:"
echo ""
echo "1. Importar el hook principal:"
echo "   import { useAdvancedRTL } from '@/hooks/useAdvancedRTL';"
echo ""
echo "2. Usar en componentes:"
echo "   const { direction, isRTL, getDirectionalClass } = useAdvancedRTL();"
echo ""
echo "3. Componentes direccionales:"
echo "   import { DirectionalFlex, DirectionalLayout } from '@/components/DirectionalComponents';"
echo ""
echo "4. Navegación RTL:"
echo "   import { RTLNavigation } from '@/components/RTLNavigation';"
echo ""
echo "5. Página de configuración completa:"
echo "   import RTLConfigurationPage from '@/pages/RTLConfigurationPage';"
echo ""
echo "🔗 Idiomas disponibles:"
echo "   • Español (es) - LTR"
echo "   • English (en) - LTR"
echo "   • العربية (ar) - RTL"
echo "   • עברית (he) - RTL"
echo "   • فارسی (fa) - RTL"
echo ""
echo "📊 Para acceder a la página de configuración RTL:"
echo "   http://localhost:5173/settings/rtl (o ruta correspondiente)"
echo ""
echo "🧪 Para ejecutar pruebas RTL:"
echo "   Importar y usar <AdvancedRTLTestSuite /> en cualquier página"
echo ""
echo "✨ El sistema está listo para usar. ¡Disfruta del soporte RTL completo!"
echo ""

# 6. Mostrar ejemplo de uso rápido
echo "💡 Ejemplo rápido de uso RTL:"
cat << 'EOF'

import React from 'react';
import { useAdvancedRTL } from '@/hooks/useAdvancedRTL';

const MiComponente = () => {
  const { direction, isRTL, getDirectionalClass, getDirectionalIcon } = useAdvancedRTL();
  
  return (
    <div className={`p-4 ${getDirectionalClass('text-left', 'text-right')}`}>
      <h1>Mi Componente</h1>
      <button className="flex items-center gap-2">
        {getDirectionalIcon('arrow', 'left')} Anterior
      </button>
    </div>
  );
};

export default MiComponente;

EOF

echo ""
echo "🎯 Documentación completa disponible en: RTL_IMPLEMENTATION_COMPLETE.md"
echo "🚀 ¡Listo para desarrollar con soporte RTL completo!"