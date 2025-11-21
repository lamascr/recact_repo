/**
 * TestRunner - Motor principal del sistema de testing multiidioma
 */

import { TESTING_CONFIG } from './index';
import { TestSuite, TestSuiteConfig, TestResult } from './TestSuite';
import { TestReport } from './TestReport';
import { TranslationTests } from './tests/TranslationTests';
import { RTLTests } from './tests/RTLTests';
import { MultiLanguageComponentTests } from './tests/MultiLanguageComponentTests';
import { RegionalFormatTests } from './tests/RegionalFormatTests';
import { LanguageDetectionTests } from './tests/LanguageDetectionTests';

export interface TestRunnerConfig {
  languages: string[];
  namespaces: string[];
  rtlLanguages: string[];
  reportOptions?: {
    outputFormat: 'html' | 'json' | 'xml';
    includeScreenshots: boolean;
    includePerformanceMetrics: boolean;
    verbose: boolean;
  };
  parallelExecution: boolean;
  timeout: number;
}

export interface TestExecutionContext {
  startTime: Date;
  testSuite: string;
  language: string;
  rtl: boolean;
  progress: number;
}

export class TestRunner {
  private config: TestRunnerConfig;
  private testSuites: Map<string, TestSuite>;
  private results: TestResult[];
  private currentExecution: TestExecutionContext | null = null;
  private progressCallbacks: ((context: TestExecutionContext) => void)[] = [];

  constructor(config: Partial<TestRunnerConfig> = {}) {
    this.config = {
      languages: config.languages || TESTING_CONFIG.supportedLanguages,
      namespaces: config.namespaces || TESTING_CONFIG.namespaces,
      rtlLanguages: config.rtlLanguages || TESTING_CONFIG.rtlLanguages,
      parallelExecution: config.parallelExecution || false,
      timeout: config.timeout || 300000, // 5 minutos
      reportOptions: config.reportOptions || {
        outputFormat: 'html',
        includeScreenshots: true,
        includePerformanceMetrics: true,
        verbose: true,
      },
    };

    this.testSuites = new Map();
    this.results = [];
    this.initializeTestSuites();
  }

  /**
   * Inicializar todas las suites de testing
   */
  private initializeTestSuites(): void {
    // Suite de traducciones
    this.testSuites.set('translation', new TestSuite({
      name: 'TranslationTests',
      description: 'Validación de traducciones completas',
      tests: new TranslationTests().getTests(),
      timeout: 60000,
    }));

    // Suite RTL/LTR
    this.testSuites.set('rtl', new TestSuite({
      name: 'RTLTests',
      description: 'Verificación de layouts RTL y LTR',
      tests: new RTLTests().getTests(),
      timeout: 90000,
    }));

    // Suite de componentes multiidioma
    this.testSuites.set('multilanguage', new TestSuite({
      name: 'MultiLanguageComponentTests',
      description: 'Testing de componentes multiidioma',
      tests: new MultiLanguageComponentTests().getTests(),
      timeout: 120000,
    }));

    // Suite de formatos regionales
    this.testSuites.set('regional', new TestSuite({
      name: 'RegionalFormatTests',
      description: 'Validación de formatos regionales',
      tests: new RegionalFormatTests().getTests(),
      timeout: 90000,
    }));

    // Suite de detección de idioma
    this.testSuites.set('detection', new TestSuite({
      name: 'LanguageDetectionTests',
      description: 'Testing de detección automática de idioma',
      tests: new LanguageDetectionTests().getTests(),
      timeout: 60000,
    }));
  }

  /**
   * Ejecutar todos los tests
   */
  public async runAllTests(): Promise<TestReport> {
    console.log('🚀 Iniciando sistema completo de testing multiidioma...');
    
    const startTime = new Date();
    this.results = [];
    this.currentExecution = {
      startTime,
      testSuite: 'all',
      language: 'all',
      rtl: false,
      progress: 0,
    };

    try {
      for (const [suiteName, testSuite] of this.testSuites) {
        await this.runTestSuite(suiteName, testSuite);
      }

      const endTime = new Date();
      const report = new TestReport({
        startTime,
        endTime,
        results: this.results,
        config: this.config,
        statistics: this.generateStatistics(),
      });

      await this.generateReport(report);
      return report;

    } catch (error) {
      console.error('❌ Error ejecutando tests:', error);
      throw error;
    } finally {
      this.currentExecution = null;
    }
  }

  /**
   * Ejecutar una suite específica
   */
  public async runTestSuite(suiteName: string): Promise<TestReport> {
    const testSuite = this.testSuites.get(suiteName);
    if (!testSuite) {
      throw new Error(`TestSuite '${suiteName}' no encontrada`);
    }

    console.log(`📋 Ejecutando suite: ${suiteName}`);
    
    const startTime = new Date();
    this.results = [];
    this.currentExecution = {
      startTime,
      testSuite: suiteName,
      language: 'all',
      rtl: false,
      progress: 0,
    };

    try {
      await this.runTestSuite(suiteName, testSuite);
      
      const endTime = new Date();
      const report = new TestReport({
        startTime,
        endTime,
        results: this.results,
        config: this.config,
        statistics: this.generateStatistics(),
      });

      await this.generateReport(report);
      return report;

    } catch (error) {
      console.error(`❌ Error ejecutando suite '${suiteName}':`, error);
      throw error;
    } finally {
      this.currentExecution = null;
    }
  }

  /**
   * Ejecutar tests para un idioma específico
   */
  public async runTestsForLanguage(language: string): Promise<TestReport> {
    if (!this.config.languages.includes(language)) {
      throw new Error(`Idioma '${language}' no está en la lista de idiomas soportados`);
    }

    console.log(`🌍 Ejecutando tests para idioma: ${language}`);
    
    const startTime = new Date();
    this.results = [];
    const isRTL = this.config.rtlLanguages.includes(language);
    
    this.currentExecution = {
      startTime,
      testSuite: 'language-specific',
      language,
      rtl: isRTL,
      progress: 0,
    };

    try {
      const testPromises = [];

      for (const [suiteName, testSuite] of this.testSuites) {
        testPromises.push(this.runTestSuite(suiteName, testSuite, language));
      }

      await Promise.all(testPromises);
      
      const endTime = new Date();
      const report = new TestReport({
        startTime,
        endTime,
        results: this.results,
        config: this.config,
        statistics: this.generateStatistics(language),
      });

      await this.generateReport(report);
      return report;

    } catch (error) {
      console.error(`❌ Error ejecutando tests para idioma '${language}':`, error);
      throw error;
    } finally {
      this.currentExecution = null;
    }
  }

  /**
   * Ejecutar tests RTL específicos
   */
  public async runRTLTests(): Promise<TestReport> {
    console.log('🔄 Ejecutando tests RTL específicos...');
    
    const startTime = new Date();
    this.results = [];
    
    this.currentExecution = {
      startTime,
      testSuite: 'rtl-specific',
      language: 'all-rtl',
      rtl: true,
      progress: 0,
    };

    try {
      const rtlTestSuite = this.testSuites.get('rtl');
      if (rtlTestSuite) {
        await this.runTestSuite('rtl', rtlTestSuite, undefined, true);
      }

      // Ejecutar tests de componentes RTL en todos los idiomas RTL
      const multilangTestSuite = this.testSuites.get('multilanguage');
      if (multilangTestSuite) {
        await this.runTestSuite('multilanguage-rtl', multilangTestSuite, undefined, true);
      }
      
      const endTime = new Date();
      const report = new TestReport({
        startTime,
        endTime,
        results: this.results,
        config: this.config,
        statistics: this.generateStatistics('rtl'),
      });

      await this.generateReport(report);
      return report;

    } catch (error) {
      console.error('❌ Error ejecutando tests RTL:', error);
      throw error;
    } finally {
      this.currentExecution = null;
    }
  }

  /**
   * Ejecutar una suite de tests con opciones específicas
   */
  private async runTestSuite(
    suiteName: string, 
    testSuite: TestSuite,
    targetLanguage?: string,
    rtlOnly: boolean = false
  ): Promise<void> {
    const languages = targetLanguage ? [targetLanguage] : this.config.languages;
    const testLanguages = rtlOnly ? 
      this.config.rtlLanguages : 
      (targetLanguage ? [targetLanguage] : this.config.languages);

    const totalTests = testSuite.tests.length * testLanguages.length;
    let completedTests = 0;

    for (const test of testSuite.tests) {
      for (const language of testLanguages) {
        const isRTL = this.config.rtlLanguages.includes(language);
        
        // Skip tests RTL en idiomas no-RTL si rtlOnly es true
        if (rtlOnly && !isRTL) continue;
        // Skip tests específicos RTL en idiomas no-RTL
        if (test.config?.requiresRTL && !isRTL) continue;

        try {
          this.updateProgress(suiteName, language, completedTests, totalTests);
          
          const result = await test.execute({
            language,
            rtl: isRTL,
            namespace: test.config?.namespace || 'common',
            timeout: testSuite.config.timeout,
          });

          result.testSuite = suiteName;
          result.language = language;
          this.results.push(result);

        } catch (error) {
          console.error(`❌ Error en test '${test.name}' para idioma '${language}':`, error);
          
          const result: TestResult = {
            id: `error-${Date.now()}`,
            name: test.name,
            passed: false,
            duration: 0,
            error: error instanceof Error ? error.message : String(error),
            testSuite,
            language,
            rtl: isRTL,
          };
          
          this.results.push(result);
        } finally {
          completedTests++;
        }
      }
    }

    this.updateProgress(suiteName, 'all', totalTests, totalTests);
  }

  /**
   * Actualizar progreso de ejecución
   */
  private updateProgress(
    suiteName: string, 
    language: string, 
    completed: number, 
    total: number
  ): void {
    const progress = total > 0 ? (completed / total) * 100 : 100;
    
    this.currentExecution = {
      startTime: this.currentExecution?.startTime || new Date(),
      testSuite: suiteName,
      language,
      rtl: this.config.rtlLanguages.includes(language),
      progress,
    };

    this.progressCallbacks.forEach(callback => {
      try {
        callback(this.currentExecution!);
      } catch (error) {
        console.warn('⚠️ Error en callback de progreso:', error);
      }
    });
  }

  /**
   * Generar estadísticas de resultados
   */
  private generateStatistics(filterLanguage?: string): TestReport['statistics'] {
    const filteredResults = filterLanguage ? 
      this.results.filter(r => r.language === filterLanguage) : 
      this.results;

    const passed = filteredResults.filter(r => r.passed).length;
    const failed = filteredResults.filter(r => !r.passed).length;
    const total = filteredResults.length;
    
    const byLanguage = new Map<string, { passed: number; failed: number; total: number }>();
    const bySuite = new Map<string, { passed: number; failed: number; total: number }>();
    
    filteredResults.forEach(result => {
      // Por idioma
      const langStats = byLanguage.get(result.language) || { passed: 0, failed: 0, total: 0 };
      langStats.total++;
      if (result.passed) langStats.passed++; else langStats.failed++;
      byLanguage.set(result.language, langStats);
      
      // Por suite
      const suiteStats = bySuite.get(result.testSuite) || { passed: 0, failed: 0, total: 0 };
      suiteStats.total++;
      if (result.passed) suiteStats.passed++; else suiteStats.failed++;
      bySuite.set(result.testSuite, suiteStats);
    });

    const duration = filteredResults.reduce((acc, r) => acc + r.duration, 0);

    return {
      total,
      passed,
      failed,
      successRate: total > 0 ? (passed / total) * 100 : 0,
      averageDuration: total > 0 ? duration / total : 0,
      totalDuration: duration,
      byLanguage: Object.fromEntries(byLanguage),
      bySuite: Object.fromEntries(bySuite),
      coverage: this.calculateCoverage(filteredResults),
    };
  }

  /**
   * Calcular cobertura de testing
   */
  private calculateCoverage(results: TestResult[]): TestReport['coverage'] {
    const languages = this.config.languages;
    const namespaces = this.config.namespaces;
    
    const languageCoverage = languages.map(lang => {
      const langResults = results.filter(r => r.language === lang);
      const passed = langResults.filter(r => r.passed).length;
      const total = langResults.length;
      return {
        language: lang,
        coverage: total > 0 ? (passed / total) * 100 : 0,
        total: total,
        passed: passed,
      };
    });

    const namespaceCoverage = namespaces.map(ns => {
      const nsResults = results.filter(r => r.namespace === ns);
      const passed = nsResults.filter(r => r.passed).length;
      const total = nsResults.length;
      return {
        namespace: ns,
        coverage: total > 0 ? (passed / total) * 100 : 0,
        total: total,
        passed: passed,
      };
    });

    const overallCoverage = languageCoverage.reduce((acc, lang) => acc + lang.coverage, 0) / languageCoverage.length;

    return {
      overall: overallCoverage,
      byLanguage: languageCoverage,
      byNamespace: namespaceCoverage,
      minimumCoverage: Math.min(...languageCoverage.map(l => l.coverage)),
      maximumCoverage: Math.max(...languageCoverage.map(l => l.coverage)),
    };
  }

  /**
   * Generar reporte final
   */
  private async generateReport(report: TestReport): Promise<void> {
    const reportManager = new (await import('./reporting/TestReporter')).TestReporter();
    await reportManager.generateReport(report, this.config.reportOptions);
  }

  /**
   * Registrar callback de progreso
   */
  public onProgress(callback: (context: TestExecutionContext) => void): void {
    this.progressCallbacks.push(callback);
  }

  /**
   * Obtener resultados actuales
   */
  public getCurrentResults(): TestResult[] {
    return [...this.results];
  }

  /**
   * Obtener configuración actual
   */
  public getConfig(): TestRunnerConfig {
    return { ...this.config };
  }

  /**
   * Limpiar resultados
   */
  public clearResults(): void {
    this.results = [];
  }
}

export default TestRunner;