/**
 * TestReporter - Generación de reportes de testing multiidioma
 */

import { TestRunnerConfig, TestReport } from '../framework/TestReport';

export interface ReportConfig {
  outputFormat: 'html' | 'json' | 'xml' | 'pdf';
  includeScreenshots: boolean;
  includePerformanceMetrics: boolean;
  includeCoverageDetails: boolean;
  includeFailedTests: boolean;
  includeWarnings: boolean;
  includeCharts: boolean;
  template?: string;
  customCSS?: string;
  outputPath?: string;
  filename?: string;
}

export interface ReportSection {
  id: string;
  title: string;
  content: string;
  order: number;
}

export interface ReportTheme {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  fontFamily: string;
}

export class TestReporter {
  private config: ReportConfig;
  private themes: Map<string, ReportTheme>;

  constructor(config: Partial<ReportConfig> = {}) {
    this.config = {
      outputFormat: 'html',
      includeScreenshots: true,
      includePerformanceMetrics: true,
      includeCoverageDetails: true,
      includeFailedTests: true,
      includeWarnings: true,
      includeCharts: true,
      ...config,
    };

    this.themes = this.initializeThemes();
  }

  /**
   * Generar reporte completo
   */
  public async generateReport(
    report: TestReport, 
    config?: Partial<ReportConfig>
  ): Promise<string> {
    const finalConfig = { ...this.config, ...config };
    
    switch (finalConfig.outputFormat) {
      case 'html':
        return this.generateHTMLReport(report, finalConfig);
      case 'json':
        return this.generateJSONReport(report, finalConfig);
      case 'xml':
        return this.generateXMLReport(report, finalConfig);
      case 'pdf':
        return this.generatePDFReport(report, finalConfig);
      default:
        throw new Error(`Unsupported output format: ${finalConfig.outputFormat}`);
    }
  }

  /**
   * Generar reporte HTML
   */
  private async generateHTMLReport(report: TestReport, config: ReportConfig): Promise<string> {
    const sections = this.createReportSections(report, config);
    const theme = this.themes.get('default')!;

    const html = `
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${report.title}</title>
    ${this.getCSS(theme, config)}
    ${config.includeCharts ? this.getChartDependencies() : ''}
</head>
<body>
    ${this.getHeader(report, theme)}
    
    <div class="container">
        ${this.getExecutiveSummary(report, theme)}
        
        ${config.includeCoverageDetails ? this.getCoverageSection(report, theme) : ''}
        
        ${config.includePerformanceMetrics ? this.getPerformanceSection(report, theme) : ''}
        
        ${this.getTestResultsSection(report, config, theme)}
        
        ${config.includeFailedTests ? this.getFailedTestsSection(report, theme) : ''}
        
        ${config.includeWarnings ? this.getWarningsSection(report, theme) : ''}
        
        ${this.getLanguageAnalysisSection(report, theme)}
        
        ${this.getRTLAnalysisSection(report, theme)}
        
        ${this.getRecommendationsSection(report, theme)}
        
        ${this.getConfigurationSection(report, theme)}
        
        ${config.includeScreenshots ? this.getScreenshotsSection(report, theme) : ''}
    </div>
    
    ${config.includeCharts ? this.getChartScripts(report) : ''}
    ${this.getFooter(report, theme)}
</body>
</html>`;

    if (config.outputPath) {
      await this.saveToFile(config.outputPath, html);
    }

    return html;
  }

  /**
   * Generar reporte JSON
   */
  private generateJSONReport(report: TestReport, config: ReportConfig): string {
    const jsonData = {
      reportInfo: {
        id: report.id,
        title: report.title,
        generatedAt: new Date().toISOString(),
        version: report.metadata.version,
        environment: report.metadata.environment,
      },
      summary: {
        totalTests: report.statistics.total,
        passedTests: report.statistics.passed,
        failedTests: report.statistics.failed,
        successRate: report.statistics.successRate,
        totalDuration: report.duration,
        averageDuration: report.statistics.averageDuration,
      },
      testResults: report.results.map(result => ({
        id: result.id,
        name: result.name,
        testSuite: result.testSuite,
        language: result.language,
        rtl: result.rtl,
        passed: result.passed,
        duration: result.duration,
        error: result.error,
        warnings: result.warnings,
        metadata: result.metadata,
      })),
      statistics: report.statistics,
      coverage: report.coverage,
      performance: report.performance,
      metadata: report.metadata,
    };

    const jsonString = JSON.stringify(jsonData, null, 2);
    
    if (config.outputPath) {
      this.saveToFile(config.outputPath, jsonString);
    }

    return jsonString;
  }

  /**
   * Generar reporte XML
   */
  private generateXMLReport(report: TestReport, config: ReportConfig): string {
    const escapeXML = (str: string) => 
      str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
         .replace(/"/g, '&quot;').replace(/'/g, '&apos;');

    return `<?xml version="1.0" encoding="UTF-8"?>
<report id="${report.id}" title="${escapeXML(report.title)}">
    <metadata>
        <generatedAt>${new Date().toISOString()}</generatedAt>
        <version>${report.metadata.version}</version>
        <environment>${report.metadata.environment}</environment>
        <duration>${report.duration}</duration>
    </metadata>
    
    <summary>
        <totalTests>${report.statistics.total}</totalTests>
        <passedTests>${report.statistics.passed}</passedTests>
        <failedTests>${report.statistics.failed}</failedTests>
        <successRate>${report.statistics.successRate}</successRate>
        <averageDuration>${report.statistics.averageDuration}</averageDuration>
    </summary>
    
    <statistics>
        ${Object.entries(report.statistics.byLanguage).map(([lang, stats]) => 
          `<language code="${lang}" passed="${stats.passed}" failed="${stats.failed}" total="${stats.total}" successRate="${(stats.passed / stats.total * 100).toFixed(2)}"/>`
        ).join('\n        ')}
    </statistics>
    
    <testResults>
        ${report.results.map(result => 
          `<test id="${result.id}" name="${escapeXML(result.name)}" suite="${escapeXML(result.testSuite)}" 
                 language="${result.language}" rtl="${result.rtl}" passed="${result.passed}" duration="${result.duration}">
             ${result.error ? `<error>${escapeXML(result.error)}</error>` : ''}
             ${result.warnings ? `<warnings>${result.warnings.map(w => `<warning>${escapeXML(w)}</warning>`).join('')}</warnings>` : ''}
           </test>`
        ).join('\n        ')}
    </testResults>
    
    <coverage overall="${report.coverage.overall}">
        ${report.coverage.byLanguage.map(lang => 
          `<language code="${lang.language}" coverage="${lang.coverage}" total="${lang.total}" passed="${lang.passed}"/>`
        ).join('\n        ')}
    </coverage>
</report>`;
  }

  /**
   * Generar reporte PDF (simplificado)
   */
  private async generatePDFReport(report: TestReport, config: ReportConfig): Promise<string> {
    // En implementación real, usar librerías como jsPDF o Puppeteer
    // Por ahora, generar HTML que puede ser convertido a PDF
    const html = await this.generateHTMLReport(report, { ...config, outputFormat: 'html' });
    const pdfPath = config.outputPath?.replace(/\.html$/, '.pdf') || 'report.pdf';
    
    console.log(`PDF report would be generated at: ${pdfPath}`);
    console.log(`Use browser print function or external tool to convert HTML to PDF`);
    
    return `PDF report generation requested for: ${pdfPath}`;
  }

  /**
   * Crear secciones del reporte
   */
  private createReportSections(report: TestReport, config: ReportConfig): ReportSection[] {
    const sections: ReportSection[] = [];

    // Sección de resumen ejecutivo
    sections.push({
      id: 'executive-summary',
      title: 'Resumen Ejecutivo',
      content: this.getExecutiveSummary(report, this.themes.get('default')!),
      order: 1,
    });

    // Sección de cobertura
    if (config.includeCoverageDetails) {
      sections.push({
        id: 'coverage',
        title: 'Análisis de Cobertura',
        content: this.getCoverageSection(report, this.themes.get('default')!),
        order: 2,
      });
    }

    // Sección de rendimiento
    if (config.includePerformanceMetrics) {
      sections.push({
        id: 'performance',
        title: 'Métricas de Rendimiento',
        content: this.getPerformanceSection(report, this.themes.get('default')!),
        order: 3,
      });
    }

    // Sección de resultados de tests
    sections.push({
      id: 'test-results',
      title: 'Resultados de Tests',
      content: this.getTestResultsSection(report, config, this.themes.get('default')!),
      order: 4,
    });

    // Sección de tests fallidos
    if (config.includeFailedTests) {
      sections.push({
        id: 'failed-tests',
        title: 'Tests Fallidos',
        content: this.getFailedTestsSection(report, this.themes.get('default')!),
        order: 5,
      });
    }

    return sections.sort((a, b) => a.order - b.order);
  }

  /**
   * Obtener CSS del reporte
   */
  private getCSS(theme: ReportTheme, config: ReportConfig): string {
    const customCSS = config.customCSS || '';
    
    return `
        <style>
            ${customCSS}
            
            * {
                margin: 0;
                padding: 0;
                box-sizing: border-box;
            }

            body {
                font-family: ${theme.fontFamily};
                background-color: ${theme.backgroundColor};
                color: ${theme.textColor};
                line-height: 1.6;
            }

            .container {
                max-width: 1200px;
                margin: 0 auto;
                padding: 20px;
            }

            .header {
                background: linear-gradient(135deg, ${theme.primaryColor}, ${theme.secondaryColor});
                color: white;
                padding: 30px;
                border-radius: 12px;
                margin-bottom: 30px;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
            }

            .header h1 {
                font-size: 2.5em;
                margin-bottom: 10px;
                font-weight: 300;
            }

            .header .meta {
                display: flex;
                gap: 20px;
                flex-wrap: wrap;
                margin-top: 15px;
            }

            .meta-item {
                background: rgba(255, 255, 255, 0.2);
                padding: 8px 16px;
                border-radius: 20px;
                font-size: 0.9em;
            }

            .section {
                background: white;
                margin: 20px 0;
                padding: 25px;
                border-radius: 12px;
                box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
                border: 1px solid #e0e0e0;
            }

            .section h2 {
                color: ${theme.primaryColor};
                border-bottom: 2px solid ${theme.accentColor};
                padding-bottom: 10px;
                margin-bottom: 20px;
                font-size: 1.8em;
                font-weight: 500;
            }

            .stats-grid {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                gap: 20px;
                margin: 20px 0;
            }

            .stat-card {
                background: linear-gradient(135deg, #f8f9fa, #e9ecef);
                border: 1px solid #dee2e6;
                border-radius: 12px;
                padding: 20px;
                text-align: center;
                transition: transform 0.2s ease;
            }

            .stat-card:hover {
                transform: translateY(-2px);
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
            }

            .stat-card .stat-number {
                font-size: 2.5em;
                font-weight: bold;
                margin-bottom: 5px;
            }

            .stat-card .stat-label {
                color: #6c757d;
                font-size: 0.9em;
                text-transform: uppercase;
                letter-spacing: 0.5px;
            }

            .stat-card.success .stat-number { color: #28a745; }
            .stat-card.error .stat-number { color: #dc3545; }
            .stat-card.warning .stat-number { color: #ffc107; }
            .stat-card.info .stat-number { color: ${theme.primaryColor}; }

            .progress-bar {
                width: 100%;
                height: 8px;
                background: #e9ecef;
                border-radius: 4px;
                overflow: hidden;
                margin: 10px 0;
            }

            .progress-fill {
                height: 100%;
                background: linear-gradient(90deg, ${theme.primaryColor}, ${theme.secondaryColor});
                transition: width 0.3s ease;
            }

            .table-container {
                overflow-x: auto;
                margin: 20px 0;
            }

            table {
                width: 100%;
                border-collapse: collapse;
                font-size: 0.9em;
            }

            th {
                background: ${theme.primaryColor};
                color: white;
                padding: 12px 8px;
                text-align: left;
                font-weight: 500;
            }

            td {
                padding: 10px 8px;
                border-bottom: 1px solid #e9ecef;
            }

            tr:hover {
                background: #f8f9fa;
            }

            .status-badge {
                padding: 4px 12px;
                border-radius: 20px;
                font-size: 0.8em;
                font-weight: bold;
                text-transform: uppercase;
                letter-spacing: 0.5px;
            }

            .status-success {
                background: #d4edda;
                color: #155724;
                border: 1px solid #c3e6cb;
            }

            .status-error {
                background: #f8d7da;
                color: #721c24;
                border: 1px solid #f5c6cb;
            }

            .status-warning {
                background: #fff3cd;
                color: #856404;
                border: 1px solid #ffeaa7;
            }

            .rtl-indicator {
                background: #e3f2fd;
                color: #0d47a1;
                border: 1px solid #bbdefb;
            }

            .chart-container {
                height: 300px;
                margin: 20px 0;
                padding: 10px;
                background: white;
                border-radius: 8px;
                border: 1px solid #e0e0e0;
            }

            .coverage-item {
                background: #f8f9fa;
                border: 1px solid #dee2e6;
                border-radius: 8px;
                padding: 15px;
                margin: 10px 0;
            }

            .coverage-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 10px;
            }

            .coverage-bar {
                width: 100%;
                height: 6px;
                background: #e9ecef;
                border-radius: 3px;
                overflow: hidden;
            }

            .coverage-fill {
                height: 100%;
                background: linear-gradient(90deg, 
                  ${report.coverage.overall >= 95 ? '#28a745' : 
                    report.coverage.overall >= 80 ? '#ffc107' : '#dc3545'}, 
                  ${report.coverage.overall >= 95 ? '#20c997' : 
                    report.coverage.overall >= 80 ? '#fd7e14' : '#e83e8c'}
                );
            }

            .recommendation {
                background: #e8f5e8;
                border-left: 4px solid #28a745;
                padding: 15px;
                margin: 10px 0;
                border-radius: 0 8px 8px 0;
            }

            .priority-high {
                border-left-color: #dc3545;
                background: #f8f9fa;
            }

            .priority-medium {
                border-left-color: #ffc107;
                background: #fffef7;
            }

            .priority-low {
                border-left-color: #17a2b8;
                background: #f0fdff;
            }

            .footer {
                margin-top: 40px;
                padding: 20px;
                text-align: center;
                color: #6c757d;
                border-top: 1px solid #e9ecef;
                font-size: 0.9em;
            }

            @media print {
                body { 
                    background: white;
                }
                .section {
                    page-break-inside: avoid;
                    box-shadow: none;
                    border: 1px solid #ddd;
                }
                .chart-container {
                    page-break-inside: avoid;
                }
            }

            @media (max-width: 768px) {
                .container {
                    padding: 10px;
                }
                
                .header {
                    padding: 20px;
                }
                
                .header h1 {
                    font-size: 2em;
                }
                
                .stats-grid {
                    grid-template-columns: 1fr;
                }
                
                .section {
                    padding: 15px;
                }
            }
        </style>
    `;
  }

  /**
   * Obtener dependencias de gráficos
   */
  private getChartDependencies(): string {
    return `
        <script src="https://cdn.jsdelivr.net/npm/chart.js@4.0.1/dist/chart.min.js"></script>
        <script src="https://cdn.jsdelivr.net/npm/chartjs-adapter-date-fns@2.0.0/dist/chartjs-adapter-date-fns.bundle.min.js"></script>
    `;
  }

  /**
   * Obtener header del reporte
   */
  private getHeader(report: TestReport, theme: ReportTheme): string {
    const formattedDuration = this.formatDuration(report.duration);
    const formattedDate = new Date().toLocaleString('es-ES');
    
    return `
        <div class="header">
            <h1>${report.title}</h1>
            <p>Sistema de Testing Multiidioma - Inventario Empresarial</p>
            <div class="meta">
                <div class="meta-item">📅 ${formattedDate}</div>
                <div class="meta-item">⏱️ ${formattedDuration}</div>
                <div class="meta-item">🧪 ${report.statistics.total} tests</div>
                <div class="meta-item">✅ ${report.statistics.successRate.toFixed(1)}% éxito</div>
            </div>
        </div>
    `;
  }

  /**
   * Obtener resumen ejecutivo
   */
  private getExecutiveSummary(report: TestReport, theme: ReportTheme): string {
    const successRateClass = report.statistics.successRate >= 95 ? 'success' : 
                           report.statistics.successRate >= 80 ? 'warning' : 'error';
    
    return `
        <div class="section">
            <h2>📊 Resumen Ejecutivo</h2>
            <div class="stats-grid">
                <div class="stat-card success">
                    <div class="stat-number">${report.statistics.passed}</div>
                    <div class="stat-label">Tests Exitosos</div>
                </div>
                <div class="stat-card error">
                    <div class="stat-number">${report.statistics.failed}</div>
                    <div class="stat-label">Tests Fallidos</div>
                </div>
                <div class="stat-card ${successRateClass}">
                    <div class="stat-number">${report.statistics.successRate.toFixed(1)}%</div>
                    <div class="stat-label">Tasa de Éxito</div>
                </div>
                <div class="stat-card info">
                    <div class="stat-number">${report.coverage.overall.toFixed(1)}%</div>
                    <div class="stat-label">Cobertura General</div>
                </div>
            </div>
            
            <div class="progress-bar">
                <div class="progress-fill" style="width: ${report.statistics.successRate}%"></div>
            </div>
            
            <p><strong>Evaluación General:</strong> ${this.getGeneralAssessment(report)}</p>
        </div>
    `;
  }

  /**
   * Obtener sección de cobertura
   */
  private getCoverageSection(report: TestReport, theme: ReportTheme): string {
    return `
        <div class="section">
            <h2>📈 Análisis de Cobertura</h2>
            
            <div class="stats-grid">
                <div class="stat-card info">
                    <div class="stat-number">${report.coverage.overall.toFixed(1)}%</div>
                    <div class="stat-label">Cobertura General</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${report.coverage.minimumCoverage.toFixed(1)}%</div>
                    <div class="stat-label">Cobertura Mínima</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${report.coverage.maximumCoverage.toFixed(1)}%</div>
                    <div class="stat-label">Cobertura Máxima</div>
                </div>
            </div>
            
            <h3>Cobertura por Idioma</h3>
            ${report.coverage.byLanguage.map(lang => `
                <div class="coverage-item">
                    <div class="coverage-header">
                        <strong>${lang.language.toUpperCase()}</strong>
                        <span>${lang.coverage.toFixed(1)}%</span>
                    </div>
                    <div class="coverage-bar">
                        <div class="coverage-fill" style="width: ${lang.coverage}%"></div>
                    </div>
                    <small>${lang.passed}/${lang.total} tests exitosos</small>
                </div>
            `).join('')}
            
            <h3>Cobertura por Namespace</h3>
            ${report.coverage.byNamespace.map(ns => `
                <div class="coverage-item">
                    <div class="coverage-header">
                        <strong>${ns.namespace}</strong>
                        <span>${ns.coverage.toFixed(1)}%</span>
                    </div>
                    <div class="coverage-bar">
                        <div class="coverage-fill" style="width: ${ns.coverage}%"></div>
                    </div>
                    <small>${ns.passed}/${ns.total} tests exitosos</small>
                </div>
            `).join('')}
            
            <div class="chart-container">
                <canvas id="coverageChart"></canvas>
            </div>
        </div>
    `;
  }

  /**
   * Obtener sección de rendimiento
   */
  private getPerformanceSection(report: TestReport, theme: ReportTheme): string {
    return `
        <div class="section">
            <h2>⚡ Métricas de Rendimiento</h2>
            
            <div class="stats-grid">
                <div class="stat-card info">
                    <div class="stat-number">${this.formatDuration(report.statistics.averageDuration)}</div>
                    <div class="stat-label">Duración Promedio</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${report.performance.timeoutCount}</div>
                    <div class="stat-label">Timeouts</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${report.performance.retryCount}</div>
                    <div class="stat-label">Reintentos</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${this.formatDuration(report.statistics.totalDuration)}</div>
                    <div class="stat-label">Duración Total</div>
                </div>
            </div>
            
            <h3>Tests Más Lentos</h3>
            <ul>
                ${report.performance.slowestTests.slice(0, 5).map(test => `
                    <li><strong>${test.name}</strong> (${test.language}) - ${this.formatDuration(test.duration)}</li>
                `).join('')}
            </ul>
            
            <h3>Tests Más Rápidos</h3>
            <ul>
                ${report.performance.fastestTests.slice(0, 5).map(test => `
                    <li><strong>${test.name}</strong> (${test.language}) - ${this.formatDuration(test.duration)}</li>
                `).join('')}
            </ul>
        </div>
    `;
  }

  /**
   * Obtener sección de resultados de tests
   */
  private getTestResultsSection(report: TestReport, config: ReportConfig, theme: ReportTheme): string {
    const sortedResults = [...report.results].sort((a, b) => {
      if (a.passed !== b.passed) return b.passed - a.passed; // Passed primero
      return b.duration - a.duration; // Más lentos primero
    });

    return `
        <div class="section">
            <h2>🧪 Resultados de Tests</h2>
            
            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Test</th>
                            <th>Suite</th>
                            <th>Idioma</th>
                            <th>Estado</th>
                            <th>Duración</th>
                            <th>RTL</th>
                            ${report.results.some(r => r.error) ? '<th>Error</th>' : ''}
                        </tr>
                    </thead>
                    <tbody>
                        ${sortedResults.map(result => `
                            <tr>
                                <td>${result.name}</td>
                                <td>${result.testSuite}</td>
                                <td>${result.language}</td>
                                <td>
                                    <span class="status-badge ${result.passed ? 'status-success' : 'status-error'}">
                                        ${result.passed ? '✅ Éxito' : '❌ Fallo'}
                                    </span>
                                </td>
                                <td>${this.formatDuration(result.duration)}</td>
                                <td>
                                    ${result.rtl ? '<span class="status-badge rtl-indicator">RTL</span>' : ''}
                                </td>
                                ${result.error ? `<td style="color: #dc3545; font-size: 0.8em;">${result.error}</td>` : ''}
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
  }

  /**
   * Obtener sección de tests fallidos
   */
  private getFailedTestsSection(report: TestReport, theme: ReportTheme): string {
    const failedTests = report.results.filter(r => !r.passed);
    
    if (failedTests.length === 0) {
      return `
        <div class="section">
            <h2>❌ Tests Fallidos</h2>
            <p>🎉 ¡No hay tests fallidos! Todos los tests han pasado exitosamente.</p>
        </div>
      `;
    }

    return `
        <div class="section">
            <h2>❌ Tests Fallidos</h2>
            <div class="stat-card error" style="margin-bottom: 20px;">
                <div class="stat-number">${failedTests.length}</div>
                <div class="stat-label">Tests que necesitan atención</div>
            </div>
            
            ${failedTests.map(test => `
                <div class="coverage-item" style="border-left: 4px solid #dc3545;">
                    <h4>${test.name} (${test.language})</h4>
                    <p><strong>Suite:</strong> ${test.testSuite}</p>
                    <p><strong>Duración:</strong> ${this.formatDuration(test.duration)}</p>
                    ${test.error ? `<p><strong>Error:</strong> <span style="color: #dc3545;">${test.error}</span></p>` : ''}
                    ${test.warnings ? `<p><strong>Advertencias:</strong> ${test.warnings.join(', ')}</p>` : ''}
                    ${test.metadata ? `<details><summary>Ver detalles</summary><pre>${JSON.stringify(test.metadata, null, 2)}</pre></details>` : ''}
                </div>
            `).join('')}
        </div>
    `;
  }

  /**
   * Obtener sección de advertencias
   */
  private getWarningsSection(report: TestReport, theme: ReportTheme): string {
    const warningTests = report.results.filter(r => r.warnings && r.warnings.length > 0);
    
    if (warningTests.length === 0) {
      return `
        <div class="section">
            <h2>⚠️ Advertencias</h2>
            <p>✅ No hay advertencias reportadas.</p>
        </div>
      `;
    }

    return `
        <div class="section">
            <h2>⚠️ Advertencias</h2>
            <div class="stat-card warning" style="margin-bottom: 20px;">
                <div class="stat-number">${warningTests.length}</div>
                <div class="stat-label">Tests con advertencias</div>
            </div>
            
            ${warningTests.map(test => `
                <div class="coverage-item" style="border-left: 4px solid #ffc107;">
                    <h4>${test.name} (${test.language})</h4>
                    <ul>
                        ${test.warnings!.map(warning => `<li>${warning}</li>`).join('')}
                    </ul>
                </div>
            `).join('')}
        </div>
    `;
  }

  /**
   * Obtener sección de análisis por idioma
   */
  private getLanguageAnalysisSection(report: TestReport, theme: ReportTheme): string {
    return `
        <div class="section">
            <h2>🌍 Análisis por Idioma</h2>
            
            ${Object.entries(report.statistics.byLanguage).map(([lang, stats]) => `
                <div class="coverage-item">
                    <div class="coverage-header">
                        <strong>${lang.toUpperCase()}</strong>
                        <span>${((stats.passed / stats.total) * 100).toFixed(1)}%</span>
                    </div>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${(stats.passed / stats.total) * 100}%"></div>
                    </div>
                    <small>${stats.passed}/${stats.total} tests exitosos</small>
                </div>
            `).join('')}
            
            <div class="chart-container">
                <canvas id="languageChart"></canvas>
            </div>
        </div>
    `;
  }

  /**
   * Obtener sección de análisis RTL
   */
  private getRTLAnalysisSection(report: TestReport, theme: ReportTheme): string {
    const rtlResults = report.results.filter(r => r.rtl);
    const rtlPassed = rtlResults.filter(r => r.passed).length;
    const rtlSuccessRate = rtlResults.length > 0 ? (rtlPassed / rtlResults.length) * 100 : 0;
    
    return `
        <div class="section">
            <h2>🔄 Análisis RTL</h2>
            
            <div class="stats-grid">
                <div class="stat-card info">
                    <div class="stat-number">${rtlResults.length}</div>
                    <div class="stat-label">Tests RTL</div>
                </div>
                <div class="stat-card success">
                    <div class="stat-number">${rtlPassed}</div>
                    <div class="stat-label">Tests RTL Exitosos</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${rtlSuccessRate.toFixed(1)}%</div>
                    <div class="stat-label">Éxito RTL</div>
                </div>
            </div>
            
            <h3>Idiomas RTL Probados</h3>
            ${['ar', 'he', 'fa'].map(rtlLang => {
              const langResults = report.results.filter(r => r.language === rtlLang);
              const langPassed = langResults.filter(r => r.passed).length;
              const langRate = langResults.length > 0 ? (langPassed / langResults.length) * 100 : 0;
              
              return `
                <div class="coverage-item">
                    <div class="coverage-header">
                        <strong>${rtlLang.toUpperCase()}</strong>
                        <span>${langRate.toFixed(1)}%</span>
                    </div>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${langRate}%"></div>
                    </div>
                    <small>${langPassed}/${langResults.length} tests exitosos</small>
                </div>
              `;
            }).join('')}
        </div>
    `;
  }

  /**
   * Obtener sección de recomendaciones
   */
  private getRecommendationsSection(report: TestReport, theme: ReportTheme): string {
    const recommendations = this.generateRecommendations(report);
    
    return `
        <div class="section">
            <h2>💡 Recomendaciones</h2>
            
            ${recommendations.map((rec, index) => `
                <div class="recommendation priority-${rec.priority}">
                    <h4>${rec.title}</h4>
                    <p>${rec.description}</p>
                    ${rec.action ? `<p><strong>Acción recomendada:</strong> ${rec.action}</p>` : ''}
                </div>
            `).join('')}
        </div>
    `;
  }

  /**
   * Obtener sección de configuración
   */
  private getConfigurationSection(report: TestReport, theme: ReportTheme): string {
    return `
        <div class="section">
            <h2>⚙️ Configuración del Testing</h2>
            
            <div class="stats-grid">
                <div class="coverage-item">
                    <h4>Idiomas Probados</h4>
                    <ul>
                        ${report.config.languages.map(lang => `<li>${lang}</li>`).join('')}
                    </ul>
                </div>
                <div class="coverage-item">
                    <h4>Namespaces</h4>
                    <ul>
                        ${report.config.namespaces.map(ns => `<li>${ns}</li>`).join('')}
                    </ul>
                </div>
                <div class="coverage-item">
                    <h4>Idiomas RTL</h4>
                    <ul>
                        ${report.config.rtlLanguages.map(lang => `<li>${lang}</li>`).join('')}
                    </ul>
                </div>
                <div class="coverage-item">
                    <h4>Configuración de Reportes</h4>
                    <ul>
                        <li>Formato: ${report.config.reportOptions?.outputFormat || 'html'}</li>
                        <li>Screenshots: ${report.config.reportOptions?.includeScreenshots ? 'Incluidos' : 'Excluidos'}</li>
                        <li>Métricas: ${report.config.reportOptions?.includePerformanceMetrics ? 'Incluidas' : 'Excluidas'}</li>
                        <li>Ejecución paralela: ${report.config.parallelExecution ? 'Habilitada' : 'Deshabilitada'}</li>
                    </ul>
                </div>
            </div>
        </div>
    `;
  }

  /**
   * Obtener sección de screenshots
   */
  private getScreenshotsSection(report: TestReport, theme: ReportTheme): string {
    return `
        <div class="section">
            <h2>📸 Capturas de Pantalla</h2>
            <p>Las capturas de pantalla se generarían aquí en un entorno real con tests visuales.</p>
            <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; text-align: center; color: #6c757d;">
                <p>📷 Área reservada para capturas de pantalla de tests visuales</p>
                <p>Esta funcionalidad requiere herramientas como Puppeteer o Cypress para capturar screenshots durante los tests.</p>
            </div>
        </div>
    `;
  }

  /**
   * Obtener scripts de gráficos
   */
  private getChartScripts(report: TestReport): string {
    return `
        <script>
            // Gráfico de cobertura por idioma
            const coverageCtx = document.getElementById('coverageChart').getContext('2d');
            new Chart(coverageCtx, {
                type: 'bar',
                data: {
                    labels: ${JSON.stringify(report.coverage.byLanguage.map(l => l.language.toUpperCase()))},
                    datasets: [{
                        label: 'Cobertura (%)',
                        data: ${JSON.stringify(report.coverage.byLanguage.map(l => l.coverage))},
                        backgroundColor: ${JSON.stringify(report.coverage.byLanguage.map(l => 
                          l.coverage >= 95 ? '#28a745' : l.coverage >= 80 ? '#ffc107' : '#dc3545'
                        ))},
                        borderColor: ${JSON.stringify(report.coverage.byLanguage.map(l => 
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
            const suiteCtx = document.getElementById('languageChart').getContext('2d');
            new Chart(suiteCtx, {
                type: 'doughnut',
                data: {
                    labels: ['Exitosos', 'Fallidos'],
                    datasets: [{
                        data: [${report.statistics.passed}, ${report.statistics.failed}],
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
                            text: 'Distribución General de Resultados'
                        },
                        legend: {
                            position: 'bottom'
                        }
                    }
                }
            });
        </script>
    `;
  }

  /**
   * Obtener footer del reporte
   */
  private getFooter(report: TestReport, theme: ReportTheme): string {
    return `
        <div class="footer">
            <p><strong>Sistema de Testing Multiidioma</strong> - Inventario Empresarial</p>
            <p>Generado el ${new Date().toLocaleString('es-ES')} | Versión ${report.metadata.version}</p>
            <p>Entorno: ${report.metadata.environment} | Usuario: ${report.metadata.user}</p>
            <p>Framework: ${report.metadata.framework} | Node.js: ${report.metadata.nodeVersion}</p>
        </div>
    `;
  }

  /**
   * Inicializar temas
   */
  private initializeThemes(): Map<string, ReportTheme> {
    const themes = new Map<string, ReportTheme>();
    
    themes.set('default', {
      primaryColor: '#007acc',
      secondaryColor: '#0056b3',
      accentColor: '#17a2b8',
      backgroundColor: '#f8f9fa',
      textColor: '#333333',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    });

    themes.set('dark', {
      primaryColor: '#0d6efd',
      secondaryColor: '#6610f2',
      accentColor: '#20c997',
      backgroundColor: '#212529',
      textColor: '#ffffff',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    });

    return themes;
  }

  /**
   * Generar evaluación general
   */
  private getGeneralAssessment(report: TestReport): string {
    if (report.statistics.successRate >= 95) {
      return '🎉 ¡Excelente! El sistema tiene una cobertura y calidad muy alta.';
    } else if (report.statistics.successRate >= 80) {
      return '✅ Bueno. El sistema funciona bien pero hay margen de mejora.';
    } else if (report.statistics.successRate >= 60) {
      return '⚠️ Aceptable. Se requieren mejoras significativas.';
    } else {
      return '❌ Crítico. El sistema necesita atención inmediata.';
    }
  }

  /**
   * Generar recomendaciones
   */
  private generateRecommendations(report: TestReport): Array<{title: string; description: string; action?: string; priority: string}> {
    const recommendations: Array<{title: string; description: string; action?: string; priority: string}> = [];

    // Recomendaciones basadas en tasa de éxito
    if (report.statistics.successRate < 80) {
      recommendations.push({
        title: 'Mejorar Tasa de Éxito General',
        description: `La tasa de éxito actual es ${report.statistics.successRate.toFixed(1)}%. Se recomienda investigar y resolver los tests fallidos.`,
        action: 'Revisar tests fallidos y implementar fixes',
        priority: 'high',
      });
    }

    // Recomendaciones basadas en cobertura
    if (report.coverage.overall < 90) {
      recommendations.push({
        title: 'Aumentar Cobertura de Testing',
        description: `La cobertura actual es ${report.coverage.overall.toFixed(1)}%. Se recomienda mejorar la cobertura de tests.`,
        action: 'Añadir más casos de test para idiomas y namespaces faltantes',
        priority: 'medium',
      });
    }

    // Recomendaciones RTL
    const rtlResults = report.results.filter(r => r.rtl);
    const rtlPassed = rtlResults.filter(r => r.passed).length;
    const rtlSuccessRate = rtlResults.length > 0 ? (rtlPassed / rtlResults.length) * 100 : 0;
    
    if (rtlSuccessRate < 90) {
      recommendations.push({
        title: 'Mejorar Soporte RTL',
        description: `Los tests RTL tienen ${rtlSuccessRate.toFixed(1)}% de éxito. El soporte RTL es crítico para la experiencia de usuario.`,
        action: 'Revisar y corregir problemas de layout RTL',
        priority: 'high',
      });
    }

    // Recomendaciones de rendimiento
    if (report.performance.timeoutCount > 0) {
      recommendations.push({
        title: 'Optimizar Rendimiento',
        description: `Se detectaron ${report.performance.timeoutCount} timeouts. Esto puede indicar problemas de rendimiento.`,
        action: 'Revisar y optimizar tests que exceden el timeout',
        priority: 'medium',
      });
    }

    return recommendations;
  }

  /**
   * Formatear duración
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
   * Guardar archivo
   */
  private async saveToFile(path: string, content: string): Promise<void> {
    try {
      const fs = await import('fs/promises');
      await fs.writeFile(path, content, 'utf8');
      console.log(`✅ Reporte guardado en: ${path}`);
    } catch (error) {
      console.error(`❌ Error guardando reporte:`, error);
    }
  }
}

export default TestReporter;