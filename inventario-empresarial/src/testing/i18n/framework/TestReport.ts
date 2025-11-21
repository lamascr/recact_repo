/**
 * TestReport - Generación de reportes detallados de testing multiidioma
 */

import { TestResult } from './TestSuite';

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

export interface Statistics {
  total: number;
  passed: number;
  failed: number;
  successRate: number;
  averageDuration: number;
  totalDuration: number;
  byLanguage: Record<string, { passed: number; failed: number; total: number }>;
  bySuite: Record<string, { passed: number; failed: number; total: number }>;
  coverage: Coverage;
}

export interface Coverage {
  overall: number;
  byLanguage: Array<{ language: string; coverage: number; total: number; passed: number }>;
  byNamespace: Array<{ namespace: string; coverage: number; total: number; passed: number }>;
  minimumCoverage: number;
  maximumCoverage: number;
}

export interface PerformanceMetrics {
  slowestTests: Array<{ name: string; duration: number; language: string }>;
  fastestTests: Array<{ name: string; duration: number; language: string }>;
  averageDuration: Record<string, number>;
  timeoutCount: number;
  retryCount: number;
}

export interface TestReport {
  id: string;
  title: string;
  startTime: Date;
  endTime: Date;
  duration: number;
  results: TestResult[];
  statistics: Statistics;
  coverage: Coverage;
  performance: PerformanceMetrics;
  config: TestRunnerConfig;
  metadata: {
    environment: string;
    framework: string;
    version: string;
    user: string;
    nodeVersion: string;
  };
}

export interface ReportOptions {
  outputFormat: 'html' | 'json' | 'xml';
  includeScreenshots: boolean;
  includePerformanceMetrics: boolean;
  includeCoverageDetails: boolean;
  includeFailedTests: boolean;
  includeWarnings: boolean;
  template?: string;
  customCSS?: string;
  includeCharts: boolean;
}

export class TestReportGenerator implements TestReport {
  public id: string;
  public title: string;
  public startTime: Date;
  public endTime: Date;
  public duration: number;
  public results: TestResult[];
  public statistics: Statistics;
  public coverage: Coverage;
  public performance: PerformanceMetrics;
  public config: TestRunnerConfig;
  public metadata: TestReport['metadata'];

  constructor(options: {
    startTime: Date;
    endTime: Date;
    results: TestResult[];
    config: TestRunnerConfig;
    statistics: Statistics;
  }) {
    this.id = `report-${Date.now()}`;
    this.title = `Reporte de Testing Multiidioma - ${new Date().toLocaleDateString('es-ES')}`;
    this.startTime = options.startTime;
    this.endTime = options.endTime;
    this.duration = options.endTime.getTime() - options.startTime.getTime();
    this.results = options.results;
    this.config = options.config;
    this.statistics = options.statistics;
    this.coverage = this.calculateCoverage();
    this.performance = this.calculatePerformanceMetrics();
    this.metadata = this.generateMetadata();
  }

  /**
   * Generar metadatos del reporte
   */
  private generateMetadata(): TestReport['metadata'] {
    return {
      environment: process.env.NODE_ENV || 'development',
      framework: 'Custom I18n Testing Framework',
      version: '1.0.0',
      user: process.env.USER || 'unknown',
      nodeVersion: process.version,
    };
  }

  /**
   * Calcular métricas de cobertura
   */
  private calculateCoverage(): Coverage {
    const languageCoverage = this.config.languages.map(language => {
      const langResults = this.results.filter(r => r.language === language);
      const passed = langResults.filter(r => r.passed).length;
      const total = langResults.length;
      
      return {
        language,
        coverage: total > 0 ? (passed / total) * 100 : 0,
        total,
        passed,
      };
    });

    const namespaceCoverage = this.config.namespaces.map(namespace => {
      const nsResults = this.results.filter(r => r.namespace === namespace);
      const passed = nsResults.filter(r => r.passed).length;
      const total = nsResults.length;
      
      return {
        namespace,
        coverage: total > 0 ? (passed / total) * 100 : 0,
        total,
        passed,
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
   * Calcular métricas de rendimiento
   */
  private calculatePerformanceMetrics(): PerformanceMetrics {
    const sortedByDuration = [...this.results]
      .filter(r => r.passed)
      .sort((a, b) => b.duration - a.duration);

    const slowestTests = sortedByDuration.slice(0, 10).map(result => ({
      name: result.name,
      duration: result.duration,
      language: result.language,
    }));

    const fastestTests = sortedByDuration.slice(-10).reverse().map(result => ({
      name: result.name,
      duration: result.duration,
      language: result.language,
    }));

    // Calcular duración promedio por suite
    const averageDuration: Record<string, number> = {};
    Object.keys(this.statistics.bySuite).forEach(suite => {
      const suiteResults = this.results.filter(r => r.testSuite === suite && r.passed);
      if (suiteResults.length > 0) {
        const totalDuration = suiteResults.reduce((acc, r) => acc + r.duration, 0);
        averageDuration[suite] = totalDuration / suiteResults.length;
      }
    });

    // Contar timeouts y reintentos
    const timeoutCount = this.results.filter(r => 
      r.error && r.error.includes('timed out')
    ).length;

    const retryCount = this.results.filter(r => 
      r.metadata && r.metadata.retryCount > 0
    ).length;

    return {
      slowestTests,
      fastestTests,
      averageDuration,
      timeoutCount,
      retryCount,
    };
  }

  /**
   * Generar reporte en formato JSON
   */
  public toJSON(): string {
    return JSON.stringify({
      id: this.id,
      title: this.title,
      startTime: this.startTime.toISOString(),
      endTime: this.endTime.toISOString(),
      duration: this.duration,
      results: this.results,
      statistics: this.statistics,
      coverage: this.coverage,
      performance: this.performance,
      config: this.config,
      metadata: this.metadata,
    }, null, 2);
  }

  /**
   * Generar reporte en formato HTML
   */
  public toHTML(options: Partial<ReportOptions> = {}): string {
    const opts = {
      includeScreenshots: true,
      includePerformanceMetrics: true,
      includeCoverageDetails: true,
      includeFailedTests: true,
      includeCharts: true,
      ...options,
    };

    const failedTests = this.results.filter(r => !r.passed);
    const warningTests = this.results.filter(r => r.warnings && r.warnings.length > 0);

    return `
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${this.title}</title>
    <style>
        ${this.getCSS()}
    </style>
    ${opts.includeCharts ? this.getChartJS() : ''}
</head>
<body>
    <div class="container">
        <header class="report-header">
            <h1>${this.title}</h1>
            <div class="report-meta">
                <div class="meta-item">
                    <strong>Generado:</strong> ${this.endTime.toLocaleString('es-ES')}
                </div>
                <div class="meta-item">
                    <strong>Duración:</strong> ${this.formatDuration(this.duration)}
                </div>
                <div class="meta-item">
                    <strong>Tests ejecutados:</strong> ${this.statistics.total}
                </div>
                <div class="meta-item">
                    <strong>Tasa de éxito:</strong> <span class="success-rate ${this.statistics.successRate >= 95 ? 'high' : this.statistics.successRate >= 80 ? 'medium' : 'low'}">${this.statistics.successRate.toFixed(1)}%</span>
                </div>
            </div>
        </header>

        <section class="overview">
            <h2>Resumen General</h2>
            <div class="stats-grid">
                <div class="stat-card success">
                    <div class="stat-number">${this.statistics.passed}</div>
                    <div class="stat-label">Tests Exitosos</div>
                </div>
                <div class="stat-card error">
                    <div class="stat-number">${this.statistics.failed}</div>
                    <div class="stat-label">Tests Fallidos</div>
                </div>
                <div class="stat-card warning">
                    <div class="stat-number">${warningTests.length}</div>
                    <div class="stat-label">Advertencias</div>
                </div>
                <div class="stat-card info">
                    <div class="stat-number">${this.coverage.overall.toFixed(1)}%</div>
                    <div class="stat-label">Cobertura General</div>
                </div>
            </div>
        </section>

        ${opts.includeCoverageDetails ? this.renderCoverageSection() : ''}
        
        ${opts.includePerformanceMetrics ? this.renderPerformanceSection() : ''}
        
        <section class="results">
            <h2>Resultados Detallados</h2>
            ${this.renderResultsTable()}
        </section>

        ${opts.includeFailedTests && failedTests.length > 0 ? this.renderFailedTestsSection(failedTests) : ''}
        
        ${opts.includeWarnings && warningTests.length > 0 ? this.renderWarningsSection(warningTests) : ''}

        <section class="configuration">
            <h2>Configuración del Testing</h2>
            <div class="config-grid">
                <div class="config-section">
                    <h3>Idiomas Probados</h3>
                    <ul>
                        ${this.config.languages.map(lang => `<li>${lang}</li>`).join('')}
                    </ul>
                </div>
                <div class="config-section">
                    <h3>Namespaces</h3>
                    <ul>
                        ${this.config.namespaces.map(ns => `<li>${ns}</li>`).join('')}
                    </ul>
                </div>
                <div class="config-section">
                    <h3>Idiomas RTL</h3>
                    <ul>
                        ${this.config.rtlLanguages.map(lang => `<li>${lang}</li>`).join('')}
                    </ul>
                </div>
            </div>
        </section>

        <footer class="report-footer">
            <p>Generado por ${this.metadata.framework} v${this.metadata.version}</p>
            <p>Entorno: ${this.metadata.environment}</p>
        </footer>
    </div>

    <script>
        ${opts.includeCharts ? this.getChartScripts() : ''}
    </script>
</body>
</html>`;
  }

  /**
   * Generar reporte en formato XML
   */
  public toXML(): string {
    const escapeXML = (str: string) => 
      str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
         .replace(/"/g, '&quot;').replace(/'/g, '&apos;');

    return `<?xml version="1.0" encoding="UTF-8"?>
<report id="${this.id}" title="${escapeXML(this.title)}">
    <metadata>
        <startTime>${this.startTime.toISOString()}</startTime>
        <endTime>${this.endTime.toISOString()}</endTime>
        <duration>${this.duration}</duration>
        <environment>${this.metadata.environment}</environment>
        <framework>${this.metadata.framework}</framework>
        <version>${this.metadata.version}</version>
        <user>${this.metadata.user}</user>
        <nodeVersion>${this.metadata.nodeVersion}</nodeVersion>
    </metadata>
    
    <statistics>
        <total>${this.statistics.total}</total>
        <passed>${this.statistics.passed}</passed>
        <failed>${this.statistics.failed}</failed>
        <successRate>${this.statistics.successRate}</successRate>
        <averageDuration>${this.statistics.averageDuration}</averageDuration>
        <totalDuration>${this.statistics.totalDuration}</totalDuration>
    </statistics>

    <coverage overall="${this.coverage.overall}">
        ${this.coverage.byLanguage.map(lang => 
          `<language code="${lang.language}" coverage="${lang.coverage}" total="${lang.total}" passed="${lang.passed}"/>`
        ).join('\n        ')}
    </coverage>

    <results>
        ${this.results.map(result => 
          `<test id="${result.id}" name="${escapeXML(result.name)}" passed="${result.passed}" 
                 duration="${result.duration}" language="${result.language}" rtl="${result.rtl}">
             ${result.error ? `<error>${escapeXML(result.error)}</error>` : ''}
           </test>`
        ).join('\n        ')}
    </results>

    <performance>
        <slowestTests>
            ${this.performance.slowestTests.map(test => 
              `<test name="${escapeXML(test.name)}" duration="${test.duration}" language="${test.language}"/>`
            ).join('\n            ')}
        </slowestTests>
        <timeoutCount>${this.performance.timeoutCount}</timeoutCount>
        <retryCount>${this.performance.retryCount}</retryCount>
    </performance>
</report>`;
  }

  /**
   * Obtener CSS para el reporte HTML
   */
  private getCSS(): string {
    return `
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.6;
            color: #333;
            background-color: #f5f5f5;
        }

        .container {
            max-width: 1200px;
            margin: 0 auto;
            padding: 20px;
            background: white;
            box-shadow: 0 0 10px rgba(0,0,0,0.1);
            border-radius: 8px;
            margin-top: 20px;
        }

        .report-header {
            border-bottom: 2px solid #e0e0e0;
            padding-bottom: 20px;
            margin-bottom: 30px;
        }

        .report-header h1 {
            color: #2c3e50;
            margin-bottom: 15px;
        }

        .report-meta {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 10px;
        }

        .meta-item {
            background: #f8f9fa;
            padding: 10px;
            border-radius: 4px;
            border-left: 4px solid #007bff;
        }

        .overview {
            margin-bottom: 30px;
        }

        .overview h2 {
            color: #2c3e50;
            margin-bottom: 20px;
            border-bottom: 2px solid #e0e0e0;
            padding-bottom: 10px;
        }

        .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin-bottom: 30px;
        }

        .stat-card {
            background: white;
            border: 1px solid #e0e0e0;
            border-radius: 8px;
            padding: 20px;
            text-align: center;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }

        .stat-card .stat-number {
            font-size: 2em;
            font-weight: bold;
            margin-bottom: 5px;
        }

        .stat-card.success .stat-number { color: #28a745; }
        .stat-card.error .stat-number { color: #dc3545; }
        .stat-card.warning .stat-number { color: #ffc107; }
        .stat-card.info .stat-number { color: #17a2b8; }

        .success-rate.high { color: #28a745; }
        .success-rate.medium { color: #ffc107; }
        .success-rate.low { color: #dc3545; }

        section {
            margin-bottom: 40px;
        }

        section h2 {
            color: #2c3e50;
            margin-bottom: 20px;
            border-bottom: 2px solid #e0e0e0;
            padding-bottom: 10px;
        }

        .config-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
            gap: 20px;
        }

        .config-section {
            background: #f8f9fa;
            padding: 15px;
            border-radius: 6px;
            border-left: 4px solid #007bff;
        }

        .config-section h3 {
            color: #495057;
            margin-bottom: 10px;
        }

        .config-section ul {
            list-style: none;
            padding-left: 0;
        }

        .config-section li {
            background: white;
            margin: 5px 0;
            padding: 8px 12px;
            border-radius: 4px;
            border: 1px solid #dee2e6;
        }

        .results-table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 20px;
        }

        .results-table th,
        .results-table td {
            padding: 12px;
            text-align: left;
            border-bottom: 1px solid #e0e0e0;
        }

        .results-table th {
            background: #f8f9fa;
            font-weight: 600;
            color: #495057;
        }

        .results-table tr:hover {
            background: #f8f9fa;
        }

        .status-badge {
            padding: 4px 8px;
            border-radius: 4px;
            font-size: 0.8em;
            font-weight: bold;
            text-transform: uppercase;
        }

        .status-success {
            background: #d4edda;
            color: #155724;
        }

        .status-error {
            background: #f8d7da;
            color: #721c24;
        }

        .rtl-indicator {
            background: #e3f2fd;
            color: #0d47a1;
        }

        .coverage-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 15px;
        }

        .coverage-item {
            background: white;
            border: 1px solid #e0e0e0;
            border-radius: 6px;
            padding: 15px;
        }

        .coverage-bar {
            width: 100%;
            height: 10px;
            background: #e0e0e0;
            border-radius: 5px;
            overflow: hidden;
            margin: 10px 0;
        }

        .coverage-fill {
            height: 100%;
            background: linear-gradient(90deg, #dc3545 0%, #ffc107 70%, #28a745 100%);
            transition: width 0.3s ease;
        }

        .performance-list {
            list-style: none;
            padding: 0;
        }

        .performance-list li {
            background: #f8f9fa;
            margin: 5px 0;
            padding: 10px;
            border-radius: 4px;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }

        .report-footer {
            margin-top: 40px;
            padding-top: 20px;
            border-top: 2px solid #e0e0e0;
            text-align: center;
            color: #6c757d;
        }

        @media (max-width: 768px) {
            .container {
                margin: 10px;
                padding: 15px;
            }

            .stats-grid {
                grid-template-columns: 1fr;
            }

            .config-grid {
                grid-template-columns: 1fr;
            }

            .results-table {
                font-size: 0.9em;
            }

            .results-table th,
            .results-table td {
                padding: 8px;
            }
        }

        .chart-container {
            height: 300px;
            margin: 20px 0;
        }
    `;
  }

  /**
   * Obtener scripts de Chart.js para gráficos
   */
  private getChartJS(): string {
    return `
        <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    `;
  }

  /**
   * Obtener scripts para gráficos
   */
  private getChartScripts(): string {
    return `
        // Gráfico de cobertura por idioma
        const ctx1 = document.getElementById('coverageChart').getContext('2d');
        new Chart(ctx1, {
            type: 'bar',
            data: {
                labels: ${JSON.stringify(this.coverage.byLanguage.map(l => l.language))},
                datasets: [{
                    label: 'Cobertura (%)',
                    data: ${JSON.stringify(this.coverage.byLanguage.map(l => l.coverage))},
                    backgroundColor: ${JSON.stringify(this.coverage.byLanguage.map(l => 
                      l.coverage >= 95 ? '#28a745' : l.coverage >= 80 ? '#ffc107' : '#dc3545'
                    ))},
                    borderColor: ${JSON.stringify(this.coverage.byLanguage.map(l => 
                      l.coverage >= 95 ? '#1e7e34' : l.coverage >= 80 ? '#e0a800' : '#bd2130'
                    ))},
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 100,
                        ticks: {
                            callback: function(value) {
                                return value + '%';
                            }
                        }
                    }
                },
                plugins: {
                    title: {
                        display: true,
                        text: 'Cobertura de Testing por Idioma'
                    }
                }
            }
        });

        // Gráfico de resultados por suite
        const ctx2 = document.getElementById('suiteChart').getContext('2d');
        new Chart(ctx2, {
            type: 'doughnut',
            data: {
                labels: ['Exitosos', 'Fallidos'],
                datasets: [{
                    data: [${this.statistics.passed}, ${this.statistics.failed}],
                    backgroundColor: ['#28a745', '#dc3545'],
                    borderWidth: 2,
                    borderColor: '#fff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: true,
                        text: 'Distribución de Resultados'
                    },
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });
    `;
  }

  /**
   * Renderizar sección de cobertura
   */
  private renderCoverageSection(): string {
    return `
        <section class="coverage">
            <h2>Análisis de Cobertura</h2>
            <div class="overview-stats">
                <p><strong>Cobertura General:</strong> <span class="success-rate ${this.coverage.overall >= 95 ? 'high' : this.coverage.overall >= 80 ? 'medium' : 'low'}">${this.coverage.overall.toFixed(1)}%</span></p>
                <p><strong>Rango:</strong> ${this.coverage.minimumCoverage.toFixed(1)}% - ${this.coverage.maximumCoverage.toFixed(1)}%</p>
            </div>
            
            <div class="chart-container">
                <canvas id="coverageChart"></canvas>
            </div>

            <div class="coverage-grid">
                ${this.coverage.byLanguage.map(lang => `
                    <div class="coverage-item">
                        <h4>${lang.language.toUpperCase()}</h4>
                        <div class="coverage-bar">
                            <div class="coverage-fill" style="width: ${lang.coverage}%"></div>
                        </div>
                        <p>${lang.coverage.toFixed(1)}% (${lang.passed}/${lang.total})</p>
                    </div>
                `).join('')}
            </div>
        </section>
    `;
  }

  /**
   * Renderizar sección de rendimiento
   */
  private renderPerformanceSection(): string {
    return `
        <section class="performance">
            <h2>Métricas de Rendimiento</h2>
            
            <div class="performance-grid">
                <div class="performance-section">
                    <h3>Tests Más Lentos</h3>
                    <ul class="performance-list">
                        ${this.performance.slowestTests.slice(0, 5).map(test => `
                            <li>
                                <span>${test.name}</span>
                                <span>${this.formatDuration(test.duration)}</span>
                            </li>
                        `).join('')}
                    </ul>
                </div>

                <div class="performance-section">
                    <h3>Tests Más Rápidos</h3>
                    <ul class="performance-list">
                        ${this.performance.fastestTests.slice(0, 5).map(test => `
                            <li>
                                <span>${test.name}</span>
                                <span>${this.formatDuration(test.duration)}</span>
                            </li>
                        `).join('')}
                    </ul>
                </div>

                <div class="performance-section">
                    <h3>Estadísticas</h3>
                    <ul class="performance-list">
                        <li>
                            <span>Timeouts</span>
                            <span>${this.performance.timeoutCount}</span>
                        </li>
                        <li>
                            <span>Reintentos</span>
                            <span>${this.performance.retryCount}</span>
                        </li>
                        <li>
                            <span>Duración Promedio</span>
                            <span>${this.formatDuration(this.statistics.averageDuration)}</span>
                        </li>
                    </ul>
                </div>
            </div>

            <div class="chart-container">
                <canvas id="suiteChart"></canvas>
            </div>
        </section>
    `;
  }

  /**
   * Renderizar tabla de resultados
   */
  private renderResultsTable(): string {
    return `
        <table class="results-table">
            <thead>
                <tr>
                    <th>Test</th>
                    <th>Suite</th>
                    <th>Idioma</th>
                    <th>Estado</th>
                    <th>Duración</th>
                    <th>RTL</th>
                    ${this.results.some(r => r.error) ? '<th>Error</th>' : ''}
                </tr>
            </thead>
            <tbody>
                ${this.results.map(result => `
                    <tr>
                        <td>${result.name}</td>
                        <td>${result.testSuite}</td>
                        <td>${result.language}</td>
                        <td>
                            <span class="status-badge ${result.passed ? 'status-success' : 'status-error'}">
                                ${result.passed ? 'Éxito' : 'Fallo'}
                            </span>
                        </td>
                        <td>${this.formatDuration(result.duration)}</td>
                        <td>
                            ${result.rtl ? '<span class="status-badge rtl-indicator">RTL</span>' : ''}
                        </td>
                        ${result.error ? `<td style="color: #dc3545; font-size: 0.9em;">${result.error}</td>` : ''}
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
  }

  /**
   * Renderizar sección de tests fallidos
   */
  private renderFailedTestsSection(failedTests: TestResult[]): string {
    return `
        <section class="failed-tests">
            <h2>Tests Fallidos</h2>
            <div class="failed-tests-list">
                ${failedTests.map(test => `
                    <div class="failed-test-item">
                        <h4>${test.name} (${test.language})</h4>
                        <p><strong>Suite:</strong> ${test.testSuite}</p>
                        <p><strong>Error:</strong> <span style="color: #dc3545;">${test.error}</span></p>
                        ${test.metadata ? `<p><strong>Detalles:</strong> ${JSON.stringify(test.metadata)}</p>` : ''}
                    </div>
                `).join('')}
            </div>
        </section>
    `;
  }

  /**
   * Renderizar sección de advertencias
   */
  private renderWarningsSection(warningTests: TestResult[]): string {
    return `
        <section class="warnings">
            <h2>Advertencias</h2>
            <div class="warnings-list">
                ${warningTests.map(test => `
                    <div class="warning-item">
                        <h4>${test.name} (${test.language})</h4>
                        <ul>
                            ${test.warnings!.map(warning => `<li>${warning}</li>`).join('')}
                        </ul>
                    </div>
                `).join('')}
            </div>
        </section>
    `;
  }

  /**
   * Formatear duración en milisegundos
   */
  private formatDuration(ms: number): string {
    if (ms < 1000) {
      return `${ms}ms`;
    } else if (ms < 60000) {
      return `${(ms / 1000).toFixed(1)}s`;
    } else {
      const minutes = Math.floor(ms / 60000);
      const seconds = ((ms % 60000) / 1000).toFixed(0);
      return `${minutes}m ${seconds}s`;
    }
  }

  /**
   * Guardar reporte en archivo
   */
  public async saveToFile(filename: string, format?: 'html' | 'json' | 'xml'): Promise<void> {
    const fs = await import('fs/promises');
    const path = await import('path');
    
    const reportFormat = format || this.config.reportOptions?.outputFormat || 'html';
    let content: string;
    
    switch (reportFormat) {
      case 'json':
        content = this.toJSON();
        break;
      case 'xml':
        content = this.toXML();
        break;
      default:
        content = this.toHTML();
        break;
    }

    const fullPath = path.join(process.cwd(), 'testing-reports', filename);
    await fs.writeFile(fullPath, content, 'utf8');
    
    console.log(`✅ Reporte guardado en: ${fullPath}`);
  }
}

export default TestReportGenerator;