/**
 * TestSuite - Gestión de colecciones de tests relacionados
 */

import { I18NNamespace } from '../../i18n/types/i18n.types';

export interface TestSuiteConfig {
  name: string;
  description: string;
  timeout?: number;
  retryCount?: number;
  skipOnFailure?: boolean;
}

export interface TestConfig {
  requiresRTL?: boolean;
  namespace?: I18NNamespace;
  critical?: boolean;
  performance?: boolean;
  isolation?: boolean;
}

export interface TestExecutionContext {
  language: string;
  rtl: boolean;
  namespace: I18NNamespace;
  timeout: number;
}

export interface TestResult {
  id: string;
  name: string;
  passed: boolean;
  duration: number;
  error?: string;
  warnings?: string[];
  metadata?: Record<string, any>;
  testSuite: string;
  language: string;
  rtl: boolean;
  namespace?: I18NNamespace;
}

export interface TestFunction {
  (context: TestExecutionContext): Promise<TestResult>;
}

export interface Test {
  id: string;
  name: string;
  description: string;
  config: TestConfig;
  execute: TestFunction;
  validate?: TestFunction;
  cleanup?: TestFunction;
}

export class TestSuite {
  public config: TestSuiteConfig;
  public tests: Test[];

  constructor(config: TestSuiteConfig) {
    this.config = {
      retryCount: 3,
      skipOnFailure: false,
      ...config,
    };
    this.tests = [];
  }

  /**
   * Añadir un test a la suite
   */
  public addTest(test: Test): void {
    this.tests.push(test);
  }

  /**
   * Añadir múltiples tests
   */
  public addTests(tests: Test[]): void {
    this.tests.push(...tests);
  }

  /**
   * Remover un test por ID
   */
  public removeTest(testId: string): void {
    this.tests = this.tests.filter(test => test.id !== testId);
  }

  /**
   * Obtener un test por ID
   */
  public getTest(testId: string): Test | undefined {
    return this.tests.find(test => test.id === testId);
  }

  /**
   * Obtener todos los tests
   */
  public getTests(): Test[] {
    return [...this.tests];
  }

  /**
   * Obtener tests por configuración
   */
  public getTestsByConfig(config: Partial<TestConfig>): Test[] {
    return this.tests.filter(test => {
      if (config.requiresRTL !== undefined && test.config.requiresRTL !== config.requiresRTL) {
        return false;
      }
      if (config.namespace && test.config.namespace !== config.namespace) {
        return false;
      }
      if (config.critical !== undefined && test.config.critical !== config.critical) {
        return false;
      }
      return true;
    });
  }

  /**
   * Crear un test básico
   */
  public static createTest(
    id: string,
    name: string,
    description: string,
    testFn: TestFunction,
    config: Partial<TestConfig> = {}
  ): Test {
    return {
      id,
      name,
      description,
      config: {
        requiresRTL: false,
        critical: false,
        performance: false,
        isolation: false,
        ...config,
      },
      execute: testFn,
    };
  }

  /**
   * Crear un test con validación opcional
   */
  public static createTestWithValidation(
    id: string,
    name: string,
    description: string,
    testFn: TestFunction,
    validateFn?: TestFunction,
    cleanupFn?: TestFunction,
    config: Partial<TestConfig> = {}
  ): Test {
    return {
      id,
      name,
      description,
      config: {
        requiresRTL: false,
        critical: false,
        performance: false,
        isolation: false,
        ...config,
      },
      execute: testFn,
      validate: validateFn,
      cleanup: cleanupFn,
    };
  }

  /**
   * Ejecutar un test específico
   */
  public async executeTest(
    testId: string, 
    context: TestExecutionContext
  ): Promise<TestResult> {
    const test = this.getTest(testId);
    if (!test) {
      throw new Error(`Test '${testId}' no encontrado en suite '${this.config.name}'`);
    }

    return this.executeSingleTest(test, context);
  }

  /**
   * Ejecutar todos los tests de la suite
   */
  public async executeAll(contexts: TestExecutionContext[]): Promise<TestResult[]> {
    const results: TestResult[] = [];

    for (const test of this.tests) {
      for (const context of contexts) {
        try {
          // Filtrar tests según el contexto
          if (test.config.requiresRTL && !context.rtl) {
            continue;
          }

          const result = await this.executeSingleTest(test, context);
          results.push(result);

          // Si el test falla y skipOnFailure está habilitado, continuar
          if (!result.passed && this.config.skipOnFailure) {
            console.warn(`⚠️ Test '${test.name}' falló, continuando...`);
          }

        } catch (error) {
          console.error(`❌ Error ejecutando test '${test.name}':`, error);
          
          const result: TestResult = {
            id: `error-${test.id}`,
            name: test.name,
            passed: false,
            duration: 0,
            error: error instanceof Error ? error.message : String(error),
            testSuite: this.config.name,
            language: context.language,
            rtl: context.rtl,
            namespace: context.namespace,
          };
          
          results.push(result);
        }
      }
    }

    return results;
  }

  /**
   * Ejecutar un test individual con reintentos
   */
  private async executeSingleTest(
    test: Test, 
    context: TestExecutionContext
  ): Promise<TestResult> {
    const startTime = Date.now();
    const maxRetries = this.config.retryCount || 1;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        // Ejecutar validación previa si existe
        if (test.validate) {
          const validationResult = await test.validate(context);
          if (!validationResult.passed) {
            throw new Error(`Test de validación falló: ${validationResult.error || 'Razón desconocida'}`);
          }
        }

        // Ejecutar el test principal
        const result = await this.executeWithTimeout(test.execute, context, context.timeout);
        const duration = Date.now() - startTime;

        // Limpieza posterior si existe
        if (test.cleanup) {
          try {
            await test.cleanup(context);
          } catch (cleanupError) {
            console.warn(`⚠️ Error en limpieza del test '${test.name}':`, cleanupError);
          }
        }

        return {
          ...result,
          id: test.id,
          name: test.name,
          duration,
          testSuite: this.config.name,
          language: context.language,
          rtl: context.rtl,
          namespace: context.namespace,
        };

      } catch (error) {
        // Si es el último intento, devolver el error
        if (attempt === maxRetries) {
          const duration = Date.now() - startTime;
          
          return {
            id: test.id,
            name: test.name,
            passed: false,
            duration,
            error: error instanceof Error ? error.message : String(error),
            testSuite: this.config.name,
            language: context.language,
            rtl: context.rtl,
            namespace: context.namespace,
          };
        }

        // Si no es el último intento, reintentar
        console.warn(`🔄 Reintentando test '${test.name}' (${attempt}/${maxRetries})`);
        
        // Pequeña pausa antes del reintento
        await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
      }
    }

    // Esta línea nunca debería alcanzarse, pero TypeScript la requiere
    throw new Error('Error inesperado en ejecución de test');
  }

  /**
   * Ejecutar una función con timeout
   */
  private async executeWithTimeout<T>(
    fn: () => Promise<T>, 
    context: TestExecutionContext, 
    timeoutMs: number
  ): Promise<T> {
    return new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        reject(new Error(`Test timed out after ${timeoutMs}ms`));
      }, timeoutMs);

      fn()
        .then(result => {
          clearTimeout(timeoutId);
          resolve(result);
        })
        .catch(error => {
          clearTimeout(timeoutId);
          reject(error);
        });
    });
  }

  /**
   * Filtrar tests por criterios
   */
  public filterTests(filters: {
    rtlOnly?: boolean;
    criticalOnly?: boolean;
    performanceOnly?: boolean;
    namespace?: I18NNamespace;
  }): Test[] {
    return this.tests.filter(test => {
      if (filters.rtlOnly && !test.config.requiresRTL) {
        return false;
      }
      if (filters.criticalOnly && !test.config.critical) {
        return false;
      }
      if (filters.performanceOnly && !test.config.performance) {
        return false;
      }
      if (filters.namespace && test.config.namespace !== filters.namespace) {
        return false;
      }
      return true;
    });
  }

  /**
   * Obtener estadísticas de la suite
   */
  public getStatistics(): {
    totalTests: number;
    rtlRequired: number;
    critical: number;
    performance: number;
    namespaces: Set<I18NNamespace>;
  } {
    const namespaces = new Set<I18NNamespace>();
    let rtlRequired = 0;
    let critical = 0;
    let performance = 0;

    this.tests.forEach(test => {
      if (test.config.namespace) {
        namespaces.add(test.config.namespace);
      }
      if (test.config.requiresRTL) rtlRequired++;
      if (test.config.critical) critical++;
      if (test.config.performance) performance++;
    });

    return {
      totalTests: this.tests.length,
      rtlRequired,
      critical,
      performance,
      namespaces,
    };
  }

  /**
   * Validar la estructura de la suite
   */
  public validate(): { valid: boolean; errors: string[]; warnings: string[] } {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (this.tests.length === 0) {
      warnings.push('La suite no tiene tests configurados');
    }

    // Validar IDs únicos
    const testIds = this.tests.map(t => t.id);
    const uniqueIds = new Set(testIds);
    if (testIds.length !== uniqueIds.size) {
      errors.push('IDs de test duplicados encontrados');
    }

    // Validar configuración RTL
    const rtlTests = this.tests.filter(t => t.config.requiresRTL);
    if (rtlTests.length > 0 && this.config.name !== 'rtl') {
      warnings.push(`${rtlTests.length} tests requieren RTL pero la suite no es específica para RTL`);
    }

    // Validar timeouts
    this.tests.forEach(test => {
      if (!test.execute) {
        errors.push(`Test '${test.id}' no tiene función de ejecución`);
      }
      if (test.config.requiresRTL && !test.config.namespace) {
        warnings.push(`Test '${test.id}' requiere RTL pero no especifica namespace`);
      }
    });

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Exportar configuración de la suite
   */
  public exportConfig(): TestSuiteConfig {
    return {
      ...this.config,
      testCount: this.tests.length,
      statistics: this.getStatistics(),
    };
  }
}

export default TestSuite;