/**
 * Tests para la funcionalidad de localización regional
 */
import {
  getRegionalConfig,
  formatCurrency,
  formatDate,
  formatNumber,
  formatAddress,
  formatPhone,
  convertTemperature,
  convertDistance,
  detectRegionByBrowser,
  detectRegionByTimezone
} from '../lib/regional-utils';
import { RegionCode } from '../types/regional';

// Configuración de test
const TEST_REGIONS: RegionCode[] = [
  'es-ES', 'es-MX', 'es-AR',
  'en-US', 'en-GB',
  'fr-FR', 'de-DE',
  'ja-JP'
];

// Datos de prueba
const TEST_DATA = {
  currency: 1234.56,
  negativeCurrency: -1234.56,
  number: 1234567.89,
  negativeNumber: -1234567.89,
  date: new Date('2024-12-25T10:30:00Z'),
  address: {
    name: 'Juan Pérez',
    street: 'Calle Principal 123',
    city: 'Madrid',
    state: 'Madrid',
    postalCode: '28001',
    country: 'España'
  },
  phone: '1234567890',
  temperature: 25,
  distance: 100
};

// Clases de test
export class RegionalLocalizationTests {
  private passedTests = 0;
  private failedTests = 0;
  private testResults: Array<{ name: string; passed: boolean; error?: string }> = [];

  // Método principal para ejecutar todos los tests
  async runAllTests(): Promise<void> {
    console.log('🧪 Iniciando tests de localización regional...\n');

    await this.testRegionalConfigs();
    await this.testCurrencyFormatting();
    await this.testDateFormatting();
    await this.testNumberFormatting();
    await this.testAddressFormatting();
    await this.testPhoneFormatting();
    await this.testUnitConversions();
    await this.testRegionDetection();
    await this.testFallbackSystem();
    await this.testEdgeCases();

    this.printResults();
  }

  // Test de configuraciones regionales
  private async testRegionalConfigs(): Promise<void> {
    console.log('📋 Testing configuraciones regionales...');
    
    for (const region of TEST_REGIONS) {
      try {
        const config = getRegionalConfig(region);
        
        // Validar estructura básica
        this.assert(config.code === region, `Código de región incorrecto para ${region}`);
        this.assert(config.currency && config.currency.symbol, `Configuración de moneda faltante para ${region}`);
        this.assert(config.dateTime && config.dateTime.dateFormat, `Configuración de fecha faltante para ${region}`);
        this.assert(config.number && config.number.decimalSeparator, `Configuración de número faltante para ${region}`);
        
        this.passedTests++;
      } catch (error) {
        this.handleError('Configuración regional', region, error);
      }
    }
  }

  // Test de formateo de monedas
  private async testCurrencyFormatting(): Promise<void> {
    console.log('💰 Testing formateo de monedas...');
    
    const testCases = [
      { region: 'es-ES', expected: '1.234,56 €' },
      { region: 'es-MX', expected: '$1,234.56' },
      { region: 'en-US', expected: '$1,234.56' },
      { region: 'en-GB', expected: '£1,234.56' },
      { region: 'fr-FR', expected: '1 234,56 €' },
      { region: 'de-DE', expected: '1.234,56 €' },
      { region: 'ja-JP', expected: '¥1,235' } // Sin decimales para JPY
    ];

    for (const testCase of testCases) {
      try {
        const result = formatCurrency(TEST_DATA.currency, testCase.region);
        this.assert(
          result === testCase.expected,
          `Formato de moneda incorrecto para ${testCase.region}. Esperado: "${testCase.expected}", Obtenido: "${result}"`
        );
        this.passedTests++;
      } catch (error) {
        this.handleError('Formato de moneda', testCase.region, error);
      }
    }

    // Test con números negativos
    for (const region of ['es-ES', 'en-US']) {
      try {
        const result = formatCurrency(TEST_DATA.negativeCurrency, region);
        this.assert(
          result.includes('-') || result.includes('('),
          `Formato negativo incorrecto para ${region}: ${result}`
        );
        this.passedTests++;
      } catch (error) {
        this.handleError('Moneda negativa', region, error);
      }
    }
  }

  // Test de formateo de fechas
  private async testDateFormatting(): Promise<void> {
    console.log('📅 Testing formateo de fechas...');
    
    const testCases = [
      { region: 'es-ES', short: '25/12/24', long: '25 de diciembre de 2024' },
      { region: 'en-US', short: '12/25/24', long: 'December 25, 2024' },
      { region: 'en-GB', short: '25/12/24', long: '25 December 2024' },
      { region: 'fr-FR', short: '25/12/24', long: '25 décembre 2024' },
      { region: 'de-DE', short: '25.12.24', long: '25. Dezember 2024' },
      { region: 'ja-JP', short: '24/12/25', long: '2024年12月25日' }
    ];

    for (const testCase of testCases) {
      try {
        const shortResult = formatDate(TEST_DATA.date, testCase.region, 'short');
        const longResult = formatDate(TEST_DATA.date, testCase.region, 'long');
        
        this.assert(
          shortResult === testCase.short,
          `Formato de fecha corta incorrecto para ${testCase.region}. Esperado: "${testCase.short}", Obtenido: "${shortResult}"`
        );
        
        this.assert(
          longResult === testCase.long,
          `Formato de fecha larga incorrecto para ${testCase.region}. Esperado: "${testCase.long}", Obtenido: "${longResult}"`
        );
        
        this.passedTests += 2;
      } catch (error) {
        this.handleError('Formato de fecha', testCase.region, error);
      }
    }
  }

  // Test de formateo de números
  private async testNumberFormatting(): Promise<void> {
    console.log('🔢 Testing formateo de números...');
    
    const testCases = [
      { region: 'es-ES', expected: '1.234.567,89' },
      { region: 'es-MX', expected: '1,234,567.89' },
      { region: 'en-US', expected: '1,234,567.89' },
      { region: 'en-GB', expected: '1,234,567.89' },
      { region: 'fr-FR', expected: '1 234 567,89' },
      { region: 'de-DE', expected: '1.234.567,89' }
    ];

    for (const testCase of testCases) {
      try {
        const result = formatNumber(TEST_DATA.number, testCase.region);
        this.assert(
          result === testCase.expected,
          `Formato de número incorrecto para ${testCase.region}. Esperado: "${testCase.expected}", Obtenido: "${result}"`
        );
        this.passedTests++;
      } catch (error) {
        this.handleError('Formato de número', testCase.region, error);
      }
    }
  }

  // Test de formateo de direcciones
  private async testAddressFormatting(): Promise<void> {
    console.log('🏠 Testing formateo de direcciones...');
    
    for (const region of TEST_REGIONS) {
      try {
        const result = formatAddress(TEST_DATA.address, region);
        
        // Verificar que la dirección contiene elementos básicos
        this.assert(result.includes('Madrid'), `Ciudad faltante en dirección para ${region}`);
        this.assert(result.includes('28001'), `Código postal faltante en dirección para ${region}`);
        this.assert(result.length > 10, `Dirección muy corta para ${region}: ${result}`);
        
        this.passedTests++;
      } catch (error) {
        this.handleError('Formato de dirección', region, error);
      }
    }
  }

  // Test de formateo de teléfonos
  private async testPhoneFormatting(): Promise<void> {
    console.log('📞 Testing formateo de teléfonos...');
    
    for (const region of TEST_REGIONS) {
      try {
        const local = formatPhone(TEST_DATA.phone, region, 'local');
        const international = formatPhone(TEST_DATA.phone, region, 'international');
        
        this.assert(local.length > 5, `Teléfono local muy corto para ${region}: ${local}`);
        this.assert(international.length > 5, `Teléfono internacional muy corto para ${region}: ${international}`);
        this.assert(international.length >= local.length, `Teléfono internacional más corto que local para ${region}`);
        
        this.passedTests += 2;
      } catch (error) {
        this.handleError('Formato de teléfono', region, error);
      }
    }
  }

  // Test de conversiones de unidades
  private async testUnitConversions(): Promise<void> {
    console.log('🌡️ Testing conversiones de unidades...');
    
    // Test de temperatura
    const celsiusToFahrenheit = convertTemperature(25, 'celsius', 'fahrenheit');
    this.assert(Math.abs(celsiusToFahrenheit - 77) < 0.1, `Conversión C->F incorrecta: ${celsiusToFahrenheit}`);
    
    const fahrenheitToCelsius = convertTemperature(77, 'fahrenheit', 'celsius');
    this.assert(Math.abs(fahrenheitToCelsius - 25) < 0.1, `Conversión F->C incorrecta: ${fahrenheitToCelsius}`);
    
    // Test de distancia
    const metersToFeet = convertDistance(100, 'metric', 'imperial');
    this.assert(Math.abs(metersToFeet - 328.084) < 0.1, `Conversión m->ft incorrecta: ${metersToFeet}`);
    
    const feetToMeters = convertDistance(328.084, 'imperial', 'metric');
    this.assert(Math.abs(feetToMeters - 100) < 0.1, `Conversión ft->m incorrecta: ${feetToMeters}`);
    
    this.passedTests += 4;
  }

  // Test de detección de región
  private async testRegionDetection(): Promise<void> {
    console.log('🌍 Testing detección de región...');
    
    try {
      const browserRegion = detectRegionByBrowser();
      const timezoneRegion = detectRegionByTimezone();
      
      this.assert(typeof browserRegion === 'string', `Detección por navegador inválida: ${browserRegion}`);
      this.assert(typeof timezoneRegion === 'string', `Detección por zona horaria inválida: ${timezoneRegion}`);
      
      this.passedTests += 2;
    } catch (error) {
      this.handleError('Detección de región', 'general', error);
    }
  }

  // Test del sistema de fallback
  private async testFallbackSystem(): Promise<void> {
    console.log('🔄 Testing sistema de fallback...');
    
    try {
      // Test con región no soportada
      const fallbackConfig = getRegionalConfig('xx-XX' as RegionCode, {
        priority: ['es-ES', 'en-US'],
        defaultRegion: 'es-ES',
        partialMatch: true
      });
      
      this.assert(fallbackConfig.code === 'es-ES', `Fallback no funcionó correctamente`);
      this.passedTests++;
    } catch (error) {
      this.handleError('Sistema de fallback', 'xx-XX', error);
    }
  }

  // Test de casos extremos
  private async testEdgeCases(): Promise<void> {
    console.log('⚠️ Testing casos extremos...');
    
    // Números muy grandes
    const largeNumber = 999999999999999;
    for (const region of ['es-ES', 'en-US']) {
      try {
        const result = formatNumber(largeNumber, region);
        this.assert(result.length > 5, `Número muy grande no formateado correctamente para ${region}: ${result}`);
        this.passedTests++;
      } catch (error) {
        this.handleError('Número muy grande', region, error);
      }
    }
    
    // Fechas en límites
    try {
      const pastDate = new Date('1900-01-01');
      const futureDate = new Date('2099-12-31');
      
      for (const region of ['es-ES', 'en-US']) {
        const pastFormatted = formatDate(pastDate, region, 'short');
        const futureFormatted = formatDate(futureDate, region, 'short');
        
        this.assert(pastFormatted.length > 0, `Fecha pasada no formateada para ${region}`);
        this.assert(futureFormatted.length > 0, `Fecha futura no formateada para ${region}`);
        
        this.passedTests += 2;
      }
    } catch (error) {
      this.handleError('Fechas extremas', 'general', error);
    }
  }

  // Método de aserción
  private assert(condition: boolean, message: string): void {
    if (!condition) {
      throw new Error(message);
    }
  }

  // Manejo de errores
  private handleError(testName: string, region: string, error: any): void {
    this.failedTests++;
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`❌ ${testName} [${region}]: ${errorMessage}`);
    this.testResults.push({ name: `${testName} [${region}]`, passed: false, error: errorMessage });
  }

  // Impresión de resultados
  private printResults(): void {
    console.log('\n📊 Resultados de los tests:');
    console.log(`✅ Tests pasados: ${this.passedTests}`);
    console.log(`❌ Tests fallidos: ${this.failedTests}`);
    console.log(`📈 Tasa de éxito: ${((this.passedTests / (this.passedTests + this.failedTests)) * 100).toFixed(2)}%`);
    
    if (this.failedTests > 0) {
      console.log('\n❌ Tests fallidos:');
      this.testResults
        .filter(result => !result.passed)
        .forEach(result => {
          console.log(`  - ${result.name}: ${result.error}`);
        });
    }
    
    console.log('\n🎉 Tests de localización regional completados!\n');
  }
}

// Función de utilidad para ejecutar tests en desarrollo
export function runLocalizationTests(): void {
  const testRunner = new RegionalLocalizationTests();
  testRunner.runAllTests().catch(console.error);
}

// Test rápido para desarrollo
export function quickRegionalTest(region: RegionCode = 'es-ES'): void {
  console.log(`🔍 Test rápido para región: ${region}\n`);
  
  const config = getRegionalConfig(region);
  
  console.log(`💰 Moneda: ${formatCurrency(1234.56, region)}`);
  console.log(`📅 Fecha: ${formatDate(new Date(), region, 'long')}`);
  console.log(`🔢 Número: ${formatNumber(1234567.89, region)}`);
  console.log(`📞 Teléfono: ${formatPhone('1234567890', region, 'local')}`);
  console.log(`🏠 Dirección: ${formatAddress(TEST_DATA.address, region)}`);
  
  console.log('\n✅ Test rápido completado!');
}