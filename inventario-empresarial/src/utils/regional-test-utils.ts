/**
 * Utilidad para ejecutar tests de localización regional desde la consola del navegador
 * 
 * Uso en la consola del navegador:
 * - Ejecutar todos los tests: runRegionalTests()
 * - Test rápido de región: testRegion('es-ES')
 * - Verificar región actual: checkCurrentRegion()
 */

// Importar desde el contexto de la aplicación
import { runLocalizationTests, quickRegionalTest } from './tests/regional-tests';
import { useRegional } from './contexts/RegionalContext';

// Función para ejecutar todos los tests
export function runRegionalTests() {
  console.log('🧪 Iniciando tests de localización regional...');
  console.log('⏳ Por favor espera a que completen todos los tests...\n');
  
  try {
    runLocalizationTests();
  } catch (error) {
    console.error('❌ Error ejecutando tests:', error);
  }
}

// Función para test rápido de una región específica
export function testRegion(region: string = 'es-ES') {
  console.log(`🔍 Ejecutando test rápido para región: ${region}\n`);
  
  try {
    quickRegionalTest(region as any);
  } catch (error) {
    console.error('❌ Error en test rápido:', error);
  }
}

// Función para verificar la región actual y configuración
export function checkCurrentRegion() {
  console.log('🌍 Verificando configuración regional actual...\n');
  
  try {
    // Nota: Esta función requiere que el RegionalProvider esté activo
    // En un contexto de aplicación real, usarías el hook useRegional()
    
    const savedRegion = localStorage.getItem('regional-preference');
    console.log('📍 Región guardada:', savedRegion || 'No encontrada');
    
    const browserLang = navigator.language;
    console.log('🌐 Idioma del navegador:', browserLang);
    
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    console.log('🕐 Zona horaria:', timezone);
    
    console.log('\n✅ Para ver todos los tests, ejecuta: runRegionalTests()');
    console.log('✅ Para test rápido de una región, ejecuta: testRegion("es-ES")');
    
  } catch (error) {
    console.error('❌ Error verificando región:', error);
  }
}

// Función para listar regiones disponibles
export function listSupportedRegions() {
  console.log('📋 Regiones soportadas:');
  
  const regions = [
    { code: 'es-ES', name: 'España', flag: '🇪🇸' },
    { code: 'es-MX', name: 'México', flag: '🇲🇽' },
    { code: 'es-AR', name: 'Argentina', flag: '🇦🇷' },
    { code: 'es-CO', name: 'Colombia', flag: '🇨🇴' },
    { code: 'es-CL', name: 'Chile', flag: '🇨🇱' },
    { code: 'es-PE', name: 'Perú', flag: '🇵🇪' },
    { code: 'es-VE', name: 'Venezuela', flag: '🇻🇪' },
    { code: 'en-US', name: 'Estados Unidos', flag: '🇺🇸' },
    { code: 'en-GB', name: 'Reino Unido', flag: '🇬🇧' },
    { code: 'en-CA', name: 'Canadá', flag: '🇨🇦' },
    { code: 'en-AU', name: 'Australia', flag: '🇦🇺' },
    { code: 'en-IN', name: 'India', flag: '🇮🇳' },
    { code: 'fr-FR', name: 'Francia', flag: '🇫🇷' },
    { code: 'fr-CA', name: 'Canadá (Francés)', flag: '🇨🇦' },
    { code: 'de-DE', name: 'Alemania', flag: '🇩🇪' },
    { code: 'ja-JP', name: 'Japón', flag: '🇯🇵' }
  ];
  
  regions.forEach(region => {
    console.log(`  ${region.flag} ${region.code} - ${region.name}`);
  });
  
  console.log('\n💡 Uso: testRegion("código-de-región")');
}

// Función para cambiar región de prueba
export function setTestRegion(regionCode: string) {
  try {
    localStorage.setItem('regional-preference', regionCode);
    console.log(`✅ Región cambiada a: ${regionCode}`);
    console.log('🔄 Recarga la página para aplicar los cambios');
  } catch (error) {
    console.error('❌ Error cambiando región:', error);
  }
}

// Función de ayuda general
export function showRegionalHelp() {
  console.log(`
🧪 Utilidades de Testing - Localización Regional
═══════════════════════════════════════════════════

📋 COMANDOS DISPONIBLES:

• runRegionalTests()          - Ejecuta todos los tests
• testRegion('es-ES')         - Test rápido de región específica  
• checkCurrentRegion()        - Verificar configuración actual
• listSupportedRegions()      - Mostrar regiones disponibles
• setTestRegion('es-ES')      - Cambiar región de prueba
• showRegionalHelp()          - Mostrar esta ayuda

📖 EJEMPLOS:

// Ejecutar todos los tests
runRegionalTests()

// Test rápido de España
testRegion('es-ES')

// Test rápido de Japón  
testRegion('ja-JP')

// Ver región actual
checkCurrentRegion()

// Cambiar a Estados Unidos
setTestRegion('en-US')

🔗 Para más información, consulta:
   src/docs/REGIONAL_LOCALIZATION_GUIDE.md
`);
}

// Mensaje de bienvenida
console.log(`
🌍 Sistema de Localización Regional Cargado
════════════════════════════════════════════

✅ Todas las utilidades están disponibles en la consola

💡 Ejecuta showRegionalHelp() para ver todos los comandos disponibles
`);

// Hacer las funciones disponibles globalmente para testing
if (typeof window !== 'undefined') {
  (window as any).runRegionalTests = runRegionalTests;
  (window as any).testRegion = testRegion;
  (window as any).checkCurrentRegion = checkCurrentRegion;
  (window as any).listSupportedRegions = listSupportedRegions;
  (window as any).setTestRegion = setTestRegion;
  (window as any).showRegionalHelp = showRegionalHelp;
}