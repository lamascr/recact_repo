import { regionalConfigs, RegionalConfig } from '../data/regional-configs';
import {
  CulturalSystemConfig,
  CulturalSystemState,
  UserCulturalPreferences,
  CulturalSystemEvent,
  CulturalMetrics,
  CulturalAudit
} from '../types';

export class CulturalSystemService {
  private static instance: CulturalSystemService;
  private config: CulturalSystemConfig;
  private state: CulturalSystemState;
  private eventListeners: Map<string, Function[]> = new Map();
  private metrics: CulturalMetrics;
  private auditLog: CulturalAudit[] = [];

  private constructor() {
    this.config = {
      enabledRegions: Object.keys(regionalConfigs),
      defaultRegion: 'es-ES',
      fallbackRegion: 'en-US',
      autoDetect: true,
      cacheEnabled: true,
      cacheExpiry: 60,
      debugMode: false
    };

    this.state = {
      currentRegion: this.config.defaultRegion,
      isLoading: false,
      lastUpdated: new Date()
    };

    this.metrics = {
      regionChanges: 0,
      userSatisfaction: 0,
      performanceImpact: 0,
      customizations: 0,
      errorRate: 0
    };

    this.initializeSystem();
  }

  public static getInstance(): CulturalSystemService {
    if (!CulturalSystemService.instance) {
      CulturalSystemService.instance = new CulturalSystemService();
    }
    return CulturalSystemService.instance;
  }

  private async initializeSystem(): Promise<void> {
    try {
      await this.autoDetectRegion();
      this.auditLog.push({
        timestamp: new Date(),
        region: this.state.currentRegion,
        action: 'system-initialized',
        duration: 0,
        success: true
      });
    } catch (error) {
      this.handleError('init', error);
    }
  }

  // Configuración del sistema
  public updateConfig(newConfig: Partial<CulturalSystemConfig>): void {
    const oldConfig = { ...this.config };
    this.config = { ...this.config, ...newConfig };
    
    this.emit('config-changed', { oldConfig, newConfig });
    this.logAudit('config-updated', this.state.currentRegion, true);
  }

  public getConfig(): CulturalSystemConfig {
    return { ...this.config };
  }

  // Gestión de regiones
  public async setRegion(regionId: string, userInitiated: boolean = true): Promise<void> {
    if (!this.config.enabledRegions.includes(regionId)) {
      throw new Error(`Región ${regionId} no está habilitada`);
    }

    const startTime = Date.now();
    this.state.isLoading = true;

    try {
      const oldRegion = this.state.currentRegion;
      this.state.currentRegion = regionId;
      this.state.lastUpdated = new Date();
      
      // Guardar en localStorage si es cambio de usuario
      if (userInitiated) {
        localStorage.setItem('cultural-region', regionId);
      }

      this.emit('region-changed', { 
        oldRegion, 
        newRegion: regionId,
        userInitiated 
      });

      this.metrics.regionChanges++;
      this.logAudit('region-changed', regionId, true, Date.now() - startTime);
      
    } catch (error) {
      this.handleError('set-region', error);
      this.logAudit('region-changed', regionId, false, Date.now() - startTime);
    } finally {
      this.state.isLoading = false;
    }
  }

  public getCurrentRegion(): string {
    return this.state.currentRegion;
  }

  public getRegionConfig(regionId?: string): RegionalConfig {
    const id = regionId || this.state.currentRegion;
    const config = regionalConfigs[id];
    
    if (!config) {
      this.debug(`Configuración de región ${id} no encontrada, usando fallback`);
      return regionalConfigs[this.config.fallbackRegion];
    }
    
    return config;
  }

  public getAvailableRegions(): Array<{ id: string; name: string; country: string }> {
    return Object.values(regionalConfigs).map(config => ({
      id: config.id,
      name: config.name,
      country: config.country
    }));
  }

  // Detección automática de región
  private async autoDetectRegion(): Promise<void> {
    if (!this.config.autoDetect) return;

    try {
      const detected = this.detectRegionByBrowser();
      if (detected && detected !== this.state.currentRegion) {
        this.state.detectedRegion = detected;
        await this.setRegion(detected, false);
      }
    } catch (error) {
      this.debug('Error en detección automática:', error);
    }
  }

  private detectRegionByBrowser(): string | null {
    // Detectar por navegador
    const language = navigator.language || navigator.userLanguage || 'en-US';
    const region = language.split('-')[0] + '-' + language.split('-')[1]?.toUpperCase();
    
    // Verificar si la región está disponible
    if (this.config.enabledRegions.includes(region)) {
      return region;
    }

    // Detectar por zona horaria
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const regionTimezoneMap: Record<string, string> = {
      'Europe/Madrid': 'es-ES',
      'America/New_York': 'en-US',
      'Asia/Shanghai': 'zh-CN',
      'Asia/Riyadh': 'ar-SA',
      'Asia/Tokyo': 'ja-JP'
    };

    const detectedRegion = regionTimezoneMap[timezone];
    if (detectedRegion && this.config.enabledRegions.includes(detectedRegion)) {
      return detectedRegion;
    }

    return null;
  }

  // Preferencias del usuario
  public getUserPreferences(): UserCulturalPreferences | null {
    try {
      const stored = localStorage.getItem('cultural-preferences');
      return stored ? JSON.parse(stored) : null;
    } catch (error) {
      this.debug('Error al cargar preferencias:', error);
      return null;
    }
  }

  public updateUserPreferences(preferences: Partial<UserCulturalPreferences>): void {
    const current = this.getUserPreferences() || {
      preferredRegion: this.state.currentRegion,
      favoriteColors: [],
      preferredLanguage: 'es',
      accessibilitySettings: {
        highContrast: false,
        largeFonts: false,
        reducedMotion: false,
        screenReader: false,
        colorBlindness: {
          type: null,
          enhancedColors: false
        }
      },
      customOverrides: {}
    };

    const updated = { ...current, ...preferences };
    
    try {
      localStorage.setItem('cultural-preferences', JSON.stringify(updated));
      this.metrics.customizations++;
      this.emit('preferences-updated', updated);
      this.logAudit('preferences-updated', this.state.currentRegion, true);
    } catch (error) {
      this.handleError('update-preferences', error);
    }
  }

  // Eventos del sistema
  public on(event: string, callback: Function): void {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, []);
    }
    this.eventListeners.get(event)!.push(callback);
  }

  public off(event: string, callback: Function): void {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      const index = listeners.indexOf(callback);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    }
  }

  private emit(event: string, data?: any): void {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      listeners.forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          this.debug(`Error en callback de evento ${event}:`, error);
        }
      });
    }
  }

  // Métricas y auditoría
  public getMetrics(): CulturalMetrics {
    return { ...this.metrics };
  }

  public getAuditLog(): CulturalAudit[] {
    return [...this.auditLog];
  }

  private logAudit(
    action: string, 
    region: string, 
    success: boolean, 
    duration: number = 0,
    details?: any
  ): void {
    this.auditLog.push({
      timestamp: new Date(),
      region,
      action,
      duration,
      success,
      details
    });

    // Mantener solo los últimos 1000 registros
    if (this.auditLog.length > 1000) {
      this.auditLog = this.auditLog.slice(-1000);
    }

    if (!success) {
      this.metrics.errorRate++;
    }
  }

  // Utilidades
  public formatCurrency(amount: number, regionId?: string): string {
    const config = this.getRegionConfig(regionId);
    return new Intl.NumberFormat(config.locale, {
      style: 'currency',
      currency: config.currency
    }).format(amount);
  }

  public formatDate(date: Date, regionId?: string): string {
    const config = this.getRegionConfig(regionId);
    return new Intl.DateTimeFormat(config.locale, {
      dateStyle: 'full',
      timeStyle: 'short'
    }).format(date);
  }

  public formatNumber(number: number, regionId?: string): string {
    const config = this.getRegionConfig(regionId);
    return new Intl.NumberFormat(config.locale).format(number);
  }

  public getWorkingHours(regionId?: string): string {
    const config = this.getRegionConfig(regionId);
    return `${config.workingHours.standard.start} - ${config.workingHours.standard.end}`;
  }

  public isBusinessDay(date: Date = new Date(), regionId?: string): boolean {
    const config = this.getRegionConfig(regionId);
    const dayOfWeek = date.getDay();
    return config.businessConfig.businessDays.includes(dayOfWeek);
  }

  public getNextBusinessDay(regionId?: string): Date {
    const config = this.getRegionConfig(regionId);
    let date = new Date();
    
    while (!config.businessConfig.businessDays.includes(date.getDay())) {
      date.setDate(date.getDate() + 1);
    }
    
    return date;
  }

  // Gestión de errores
  private handleError(operation: string, error: any): void {
    const errorMessage = error instanceof Error ? error.message : String(error);
    this.state.error = `${operation}: ${errorMessage}`;
    this.emit('error', { operation, error: errorMessage });
    
    this.logAudit('error', this.state.currentRegion, false, 0, { operation, error: errorMessage });
  }

  private debug(...args: any[]): void {
    if (this.config.debugMode) {
      console.log('[CulturalSystem]', ...args);
    }
  }

  // Limpieza del sistema
  public reset(): void {
    this.state = {
      currentRegion: this.config.defaultRegion,
      isLoading: false,
      lastUpdated: new Date()
    };
    
    this.metrics = {
      regionChanges: 0,
      userSatisfaction: 0,
      performanceImpact: 0,
      customizations: 0,
      errorRate: 0
    };
    
    localStorage.removeItem('cultural-region');
    localStorage.removeItem('cultural-preferences');
    
    this.emit('system-reset', {});
    this.logAudit('system-reset', this.state.currentRegion, true);
  }

  public destroy(): void {
    this.eventListeners.clear();
    this.auditLog = [];
  }
}

// Exportar instancia singleton
export const culturalSystem = CulturalSystemService.getInstance();