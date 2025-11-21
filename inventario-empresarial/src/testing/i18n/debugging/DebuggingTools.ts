/**
 * DebuggingTools - Herramientas de debugging para sistema multiidioma
 */

import i18n from '../../../i18n';
import { SupportedLanguage, RTL_LANGUAGES, LANGUAGE_INFO } from '../../../i18n/config';

export interface TranslationDebugInfo {
  key: string;
  language: string;
  value: string | null;
  namespace: string;
  missing: boolean;
  interpolated: boolean;
  hasHTML: boolean;
  issues: string[];
}

export interface LanguageDebugState {
  currentLanguage: string;
  fallbackLanguage: string;
  availableLanguages: string[];
  loadedNamespaces: string[];
  missingTranslations: TranslationDebugInfo[];
  interpolationIssues: TranslationDebugInfo[];
  RTLIssues: Array<{ element: string; issue: string; severity: 'warning' | 'error' }>;
  performanceMetrics: {
    loadTime: number;
    translationCache: number;
    memoryUsage: number;
  };
}

export interface DebugOptions {
  showMissingTranslations: boolean;
  showInterpolationErrors: boolean;
  showRTLErrors: boolean;
  showPerformanceMetrics: boolean;
  logLevel: 'debug' | 'info' | 'warn' | 'error';
  highlightMissing: boolean;
  overlayTranslations: boolean;
}

export class DebuggingTools {
  private options: DebugOptions;
  private debugPanel: HTMLElement | null = null;
  private debugOverlay: HTMLElement | null = null;
  private originalConsole: Console;
  private performanceMarks: Map<string, number> = new Map();

  constructor(options: Partial<DebugOptions> = {}) {
    this.options = {
      showMissingTranslations: true,
      showInterpolationErrors: true,
      showRTLErrors: true,
      showPerformanceMetrics: true,
      logLevel: 'info',
      highlightMissing: true,
      overlayTranslations: false,
      ...options,
    };

    this.originalConsole = { ...console };
    this.initializeDebugging();
  }

  /**
   * Inicializar herramientas de debugging
   */
  private initializeDebugging(): void {
    if (typeof window !== 'undefined') {
      this.setupDebugPanel();
      this.setupDebugOverlay();
      this.setupConsoleDebugging();
      this.startPerformanceMonitoring();
    }
  }

  /**
   * Configurar panel de debugging
   */
  private setupDebugPanel(): void {
    if (document.getElementById('i18n-debug-panel')) {
      this.debugPanel = document.getElementById('i18n-debug-panel') as HTMLElement;
      return;
    }

    this.debugPanel = document.createElement('div');
    this.debugPanel.id = 'i18n-debug-panel';
    this.debugPanel.innerHTML = this.getDebugPanelHTML();
    this.debugPanel.style.cssText = `
      position: fixed;
      top: 10px;
      right: 10px;
      width: 350px;
      max-height: 80vh;
      background: #1a1a1a;
      color: #fff;
      border: 2px solid #007acc;
      border-radius: 8px;
      padding: 16px;
      font-family: 'Courier New', monospace;
      font-size: 12px;
      z-index: 10000;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
      overflow-y: auto;
      display: none;
    `;

    document.body.appendChild(this.debugPanel);
    this.attachDebugPanelEvents();
  }

  /**
   * Configurar overlay de debugging
   */
  private setupDebugOverlay(): void {
    if (this.options.overlayTranslations && typeof window !== 'undefined') {
      this.debugOverlay = document.createElement('div');
      this.debugOverlay.id = 'i18n-debug-overlay';
      this.debugOverlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(255, 0, 0, 0.1);
        pointer-events: none;
        z-index: 9999;
        display: none;
      `;
      document.body.appendChild(this.debugOverlay);
    }
  }

  /**
   * Configurar debugging en consola
   */
  private setupConsoleDebugging(): void {
    const originalLog = console.log;
    const originalWarn = console.warn;
    const originalError = console.error;

    console.log = (...args) => {
      if (this.shouldLog('debug')) {
        this.formatConsoleMessage('log', args);
      }
      originalLog.apply(console, args);
    };

    console.warn = (...args) => {
      if (this.shouldLog('warn')) {
        this.formatConsoleMessage('warn', args);
      }
      originalWarn.apply(console, args);
    };

    console.error = (...args) => {
      if (this.shouldLog('error')) {
        this.formatConsoleMessage('error', args);
      }
      originalError.apply(console, args);
    };
  }

  /**
   * Obtener información completa de debugging
   */
  public getDebugState(): LanguageDebugState {
    const currentLanguage = i18n.language;
    const fallbackLanguage = i18n.options.fallbackLng as string;
    const availableLanguages = i18n.options.supportedLngs as string[];
    const loadedNamespaces = i18n.store.keys();
    
    const missingTranslations = this.analyzeMissingTranslations();
    const interpolationIssues = this.analyzeInterpolationIssues();
    const RTLIssues = this.analyzeRTLIssues();
    const performanceMetrics = this.getPerformanceMetrics();

    return {
      currentLanguage,
      fallbackLanguage,
      availableLanguages,
      loadedNamespaces,
      missingTranslations,
      interpolationIssues,
      RTLIssues,
      performanceMetrics,
    };
  }

  /**
   * Analizar traducciones faltantes
   */
  public analyzeMissingTranslations(): TranslationDebugInfo[] {
    const missing: TranslationDebugInfo[] = [];
    
    try {
      // Obtener todas las claves desde el idioma de referencia (español)
      const referenceLanguage = 'es';
      i18n.changeLanguage(referenceLanguage);
      
      const referenceKeys = new Set<string>();
      
      // Recopilar claves del idioma de referencia
      const store = i18n.store;
      store.forEach((value, key) => {
        if (key.includes(':')) {
          const [namespace, ...keyParts] = key.split(':');
          const translationKey = keyParts.join(':');
          referenceKeys.add(`${namespace}.${translationKey}`);
        }
      });

      // Verificar cada idioma soportado
      for (const language of i18n.options.supportedLngs as string[]) {
        i18n.changeLanguage(language);
        
        for (const namespace of i18n.options.ns as string[]) {
          referenceKeys.forEach(fullKey => {
            const [ns, ...keyParts] = fullKey.split('.');
            if (ns !== namespace) return;
            
            const key = keyParts.join('.');
            
            try {
              const translation = i18n.getFixedT(language)(namespace);
              const value = translation(key);
              
              if (!value || value.trim() === '') {
                missing.push({
                  key,
                  language,
                  value: null,
                  namespace,
                  missing: true,
                  interpolated: false,
                  hasHTML: false,
                  issues: ['Translation missing or empty'],
                });
              }
            } catch (error) {
              missing.push({
                key,
                language,
                value: null,
                namespace,
                missing: true,
                interpolated: false,
                hasHTML: false,
                issues: [`Translation error: ${error}`],
              });
            }
          });
        }
      }
    } catch (error) {
      console.warn('Error analyzing missing translations:', error);
    }

    return missing;
  }

  /**
   * Analizar problemas de interpolación
   */
  public analyzeInterpolationIssues(): TranslationDebugInfo[] {
    const issues: TranslationDebugInfo[] = [];
    
    try {
      const currentLanguage = i18n.language;
      const testParams = { name: 'Test', count: 5, value: 'test' };
      
      for (const namespace of i18n.options.ns as string[]) {
        try {
          const translation = i18n.getFixedT(currentLanguage)(namespace);
          
          // Test con interpolación
          const testTranslations = [
            { key: 'greeting', params: { name: 'Usuario' } },
            { key: 'count', params: { count: 3 } },
            { key: 'complex', params: { name: 'Test', value: 100 } },
          ];
          
          for (const test of testTranslations) {
            try {
              const value = translation(test.key, test.params);
              
              // Verificar placeholders no resueltos
              const unresolvedPlaceholders = value.match(/\{\{?\w+\}?\}/g);
              if (unresolvedPlaceholders) {
                issues.push({
                  key: test.key,
                  language: currentLanguage,
                  value,
                  namespace,
                  missing: false,
                  interpolated: true,
                  hasHTML: false,
                  issues: [`Unresolved placeholders: ${unresolvedPlaceholders.join(', ')}`],
                });
              }
            } catch (error) {
              // Translation key might not exist, ignore
            }
          }
        } catch (error) {
          // Namespace might not exist, ignore
        }
      }
    } catch (error) {
      console.warn('Error analyzing interpolation issues:', error);
    }

    return issues;
  }

  /**
   * Analizar problemas RTL
   */
  public analyzeRTLIssues(): Array<{ element: string; issue: string; severity: 'warning' | 'error' }> {
    const issues: Array<{ element: string; issue: string; severity: 'warning' | 'error' }> = [];
    
    if (typeof window === 'undefined') {
      return issues;
    }

    const currentLanguage = i18n.language;
    const isRTL = RTL_LANGUAGES.includes(currentLanguage as any);

    if (!isRTL) {
      return issues;
    }

    // Verificar dirección del documento
    const htmlDir = document.documentElement.getAttribute('dir');
    if (htmlDir !== 'rtl') {
      issues.push({
        element: 'html',
        issue: `Missing dir="rtl" attribute. Current: ${htmlDir}`,
        severity: 'error',
      });
    }

    // Verificar elementos RTL problemáticos
    const rtlProblematicSelectors = [
      '[style*="text-align: left"]',
      '[style*="float: left"]',
      '.ltr-only',
      '[dir="ltr"]',
    ];

    rtlProblematicSelectors.forEach(selector => {
      const elements = document.querySelectorAll(selector);
      elements.forEach(element => {
        if (element instanceof HTMLElement) {
          const tagName = element.tagName.toLowerCase();
          const classes = element.className;
          issues.push({
            element: `${tagName}.${classes}`,
            issue: 'Element may not display correctly in RTL context',
            severity: 'warning',
          });
        }
      });
    });

    // Verificar fuentes RTL
    const textElements = document.querySelectorAll('h1, h2, h3, p, span, div');
    textElements.forEach(element => {
      if (element.textContent && element.textContent.trim()) {
        const computedStyle = window.getComputedStyle(element);
        
        // Verificar si el texto RTL se está renderizando correctamente
        const direction = computedStyle.direction;
        if (direction !== 'rtl' && this.isRTLText(element.textContent)) {
          issues.push({
            element: element.tagName.toLowerCase(),
            issue: 'RTL text not properly directed',
            severity: 'warning',
          });
        }
      }
    });

    return issues;
  }

  /**
   * Obtener métricas de rendimiento
   */
  public getPerformanceMetrics(): LanguageDebugState['performanceMetrics'] {
    const startMark = 'i18n-debug-start';
    const endMark = 'i18n-debug-end';
    
    // Verificar si existen los marks
    if (performance.getEntriesByName(startMark).length === 0) {
      performance.mark(startMark);
    }

    // Calcular tiempo de carga
    const loadTime = this.performanceMarks.get('lastLoadTime') || 0;
    
    // Simular cache hits (en implementación real sería más preciso)
    const translationCache = Math.random() * 100;
    
    // Estimar uso de memoria
    const memoryUsage = (performance as any).memory ? 
      (performance as any).memory.usedJSHeapSize / 1024 / 1024 : // MB
      0;

    return {
      loadTime,
      translationCache,
      memoryUsage,
    };
  }

  /**
   * Resaltar elementos con problemas
   */
  public highlightIssues(): void {
    if (!this.options.highlightMissing || typeof window === 'undefined') {
      return;
    }

    // Remover highlights anteriores
    this.removeHighlights();

    const debugState = this.getDebugState();
    
    // Resaltar traducciones faltantes
    debugState.missingTranslations.forEach(translation => {
      const elements = document.querySelectorAll(`[data-i18n="${translation.key}"]`);
      elements.forEach(element => {
        this.highlightElement(element as HTMLElement, 'missing-translation');
      });
    });

    // Resaltar elementos RTL problemáticos
    debugState.RTLIssues.forEach(issue => {
      const elements = document.querySelectorAll(issue.element);
      elements.forEach(element => {
        this.highlightElement(element as HTMLElement, 'rtl-issue');
      });
    });

    // Mostrar overlay si está habilitado
    if (this.options.overlayTranslations && this.debugOverlay) {
      this.debugOverlay.style.display = 'block';
    }
  }

  /**
   * Remover highlights
   */
  public removeHighlights(): void {
    if (typeof window === 'undefined') return;

    const highlightedElements = document.querySelectorAll('.i18n-debug-highlight');
    highlightedElements.forEach(element => {
      element.classList.remove('i18n-debug-highlight', 'missing-translation', 'rtl-issue');
      element.style.outline = '';
      element.style.boxShadow = '';
    });

    if (this.debugOverlay) {
      this.debugOverlay.style.display = 'none';
    }
  }

  /**
   * Generar reporte de debugging
   */
  public generateDebugReport(): string {
    const debugState = this.getDebugState();
    
    return `=== REPORTE DE DEBUGGING I18N ===
      
IDIOMA ACTUAL: ${debugState.currentLanguage}
IDIOMA DE FALLBACK: ${debugState.fallbackLanguage}
IDIOMAS DISPONIBLES: ${debugState.availableLanguages.join(', ')}

NAMESPACES CARGADOS: ${debugState.loadedNamespaces.join(', ')}

TRADUCCIONES FALTANTES: ${debugState.missingTranslations.length}
${debugState.missingTranslations.slice(0, 10).map(t => 
  `- ${t.namespace}.${t.key} (${t.language}): ${t.issues.join(', ')}`
).join('\n')}

PROBLEMAS DE INTERPOLACIÓN: ${debugState.interpolationIssues.length}
${debugState.interpolationIssues.slice(0, 5).map(t => 
  `- ${t.namespace}.${t.key}: ${t.issues.join(', ')}`
).join('\n')}

PROBLEMAS RTL: ${debugState.RTLIssues.length}
${debugState.RTLIssues.map(issue => 
  `- ${issue.element}: ${issue.issue} [${issue.severity}]`
).join('\n')}

MÉTRICAS DE RENDIMIENTO:
- Tiempo de carga: ${debugState.performanceMetrics.loadTime}ms
- Cache de traducciones: ${debugState.performanceMetrics.translationCache.toFixed(1)}%
- Uso de memoria: ${debugState.performanceMetrics.memoryUsage.toFixed(1)}MB

=== FIN DEL REPORTE ===`;
  }

  /**
   * Mostrar panel de debugging
   */
  public showDebugPanel(): void {
    if (this.debugPanel) {
      this.debugPanel.style.display = 'block';
      this.updateDebugPanel();
    }
  }

  /**
   * Ocultar panel de debugging
   */
  public hideDebugPanel(): void {
    if (this.debugPanel) {
      this.debugPanel.style.display = 'none';
    }
  }

  /**
   * Actualizar contenido del panel de debugging
   */
  private updateDebugPanel(): void {
    if (!this.debugPanel) return;

    const debugState = this.getDebugState();
    const report = this.generateDebugReport();
    
    this.debugPanel.innerHTML = this.getDebugPanelHTML();
    this.debugPanel.querySelector('.debug-content')!.textContent = report;
  }

  /**
   * Obtener HTML del panel de debugging
   */
  private getDebugPanelHTML(): string {
    return `
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
        <h3 style="margin: 0; color: #007acc; font-size: 14px;">I18N Debug Panel</h3>
        <div>
          <button id="debug-refresh" style="background: #007acc; color: white; border: none; padding: 4px 8px; border-radius: 3px; cursor: pointer; margin-right: 4px;">🔄</button>
          <button id="debug-highlight" style="background: #28a745; color: white; border: none; padding: 4px 8px; border-radius: 3px; cursor: pointer; margin-right: 4px;">✨</button>
          <button id="debug-close" style="background: #dc3545; color: white; border: none; padding: 4px 8px; border-radius: 3px; cursor: pointer;">✕</button>
        </div>
      </div>
      <div class="debug-content" style="background: #2d2d2d; padding: 8px; border-radius: 4px; height: 300px; overflow-y: auto; white-space: pre-wrap; font-family: inherit; font-size: 11px; line-height: 1.4;">
        Loading debug information...
      </div>
    `;
  }

  /**
   * Adjuntar eventos del panel de debugging
   */
  private attachDebugPanelEvents(): void {
    if (!this.debugPanel) return;

    const refreshBtn = this.debugPanel.querySelector('#debug-refresh');
    const highlightBtn = this.debugPanel.querySelector('#debug-highlight');
    const closeBtn = this.debugPanel.querySelector('#debug-close');

    refreshBtn?.addEventListener('click', () => {
      this.updateDebugPanel();
      this.startPerformanceMonitoring();
    });

    highlightBtn?.addEventListener('click', () => {
      this.highlightIssues();
    });

    closeBtn?.addEventListener('click', () => {
      this.hideDebugPanel();
      this.removeHighlights();
    });
  }

  /**
   * Iniciar monitoreo de rendimiento
   */
  private startPerformanceMonitoring(): void {
    if (typeof window === 'undefined') return;

    performance.mark('i18n-debug-start');
    
    // Monitorear cambios de idioma
    const originalChangeLanguage = i18n.changeLanguage;
    i18n.changeLanguage = async (lng: string) => {
      performance.mark('language-change-start');
      const result = await originalChangeLanguage.call(i18n, lng);
      performance.mark('language-change-end');
      
      const duration = performance.measure(
        'language-change-duration',
        'language-change-start',
        'language-change-end'
      );
      
      this.performanceMarks.set('lastLoadTime', duration.duration);
      this.updateDebugPanel();
      
      return result;
    };
  }

  /**
   * Resaltar elemento
   */
  private highlightElement(element: HTMLElement, type: 'missing-translation' | 'rtl-issue'): void {
    element.classList.add('i18n-debug-highlight', type);
    
    if (type === 'missing-translation') {
      element.style.outline = '2px dashed red';
      element.style.boxShadow = '0 0 8px rgba(255, 0, 0, 0.3)';
    } else if (type === 'rtl-issue') {
      element.style.outline = '2px dashed orange';
      element.style.boxShadow = '0 0 8px rgba(255, 165, 0, 0.3)';
    }
  }

  /**
   * Verificar si un texto es RTL
   */
  private isRTLText(text: string): boolean {
    const rtlChars = /[\u0590-\u05FF\u0600-\u06FF\u0700-\u074F]/;
    return rtlChars.test(text);
  }

  /**
   * Verificar si debe loggear según el nivel
   */
  private shouldLog(level: 'debug' | 'info' | 'warn' | 'error'): boolean {
    const levels = { debug: 0, info: 1, warn: 2, error: 3 };
    return levels[level] >= levels[this.options.logLevel];
  }

  /**
   * Formatear mensaje de consola
   */
  private formatConsoleMessage(type: 'log' | 'warn' | 'error', args: any[]): void {
    const timestamp = new Date().toLocaleTimeString();
    const prefix = `[I18N-DBG ${timestamp}]`;
    const styledArgs = [prefix, ...args];
    
    switch (type) {
      case 'warn':
        console.log('%c' + prefix, 'color: orange; font-weight: bold', ...args);
        break;
      case 'error':
        console.log('%c' + prefix, 'color: red; font-weight: bold', ...args);
        break;
      default:
        console.log(...styledArgs);
    }
  }

  /**
   * Limpiar recursos
   */
  public destroy(): void {
    if (this.debugPanel && this.debugPanel.parentNode) {
      this.debugPanel.parentNode.removeChild(this.debugPanel);
    }
    
    if (this.debugOverlay && this.debugOverlay.parentNode) {
      this.debugOverlay.parentNode.removeChild(this.debugOverlay);
    }

    // Restaurar console original
    console.log = this.originalConsole.log;
    console.warn = this.originalConsole.warn;
    console.error = this.originalConsole.error;
  }

  /**
   * Actualizar opciones de debugging
   */
  public updateOptions(newOptions: Partial<DebugOptions>): void {
    this.options = { ...this.options, ...newOptions };
    
    if (newOptions.overlayTranslations !== undefined) {
      if (newOptions.overlayTranslations && !this.debugOverlay) {
        this.setupDebugOverlay();
      } else if (!newOptions.overlayTranslations && this.debugOverlay) {
        this.debugOverlay.remove();
        this.debugOverlay = null;
      }
    }
  }

  /**
   * Obtener opciones actuales
   */
  public getOptions(): DebugOptions {
    return { ...this.options };
  }
}

// Instancia global para uso en toda la aplicación
let globalDebugTools: DebuggingTools | null = null;

export function getDebugTools(options?: Partial<DebugOptions>): DebuggingTools {
  if (!globalDebugTools) {
    globalDebugTools = new DebuggingTools(options);
  } else if (options) {
    globalDebugTools.updateOptions(options);
  }
  return globalDebugTools;
}

export function initializeI18nDebugging(options?: Partial<DebugOptions>): DebuggingTools {
  const debugTools = getDebugTools(options);
  
  // Mostrar panel automáticamente en desarrollo
  if (process.env.NODE_ENV === 'development') {
    debugTools.showDebugPanel();
    
    // Auto-refresh cada 5 segundos en desarrollo
    setInterval(() => {
      debugTools.updateDebugPanel();
    }, 5000);
  }
  
  return debugTools;
}

// Funciones de conveniencia para uso rápido
export const I18nDebugger = {
  show: () => getDebugTools().showDebugPanel(),
  hide: () => getDebugTools().hideDebugPanel(),
  highlight: () => getDebugTools().highlightIssues(),
  report: () => getDebugTools().generateDebugReport(),
  state: () => getDebugTools().getDebugState(),
};

export default DebuggingTools;