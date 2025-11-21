import {
  AlarmCondition,
  AlarmType,
  AlarmLevel,
  SensorReading,
  ThresholdConfig,
  SensorDevice,
} from '../../types/iot';
import { Subject, Observable } from 'rxjs';
import moment from 'moment';
import PushNotification from 'react-native-push-notification';

export class AlertService {
  private alarmHistory: Map<string, AlarmCondition[]> = new Map();
  private activeAlarms: Map<string, AlarmCondition> = new Map();
  private thresholdConfigs: Map<SensorType, ThresholdConfig> = new Map();
  private alarmSubjects = {
    triggered: new Subject<AlarmCondition>(),
    resolved: new Subject<AlarmCondition>(),
    acknowledged: new Subject<AlarmCondition>(),
  };

  // Umbrales por defecto para sensores industriales
  private defaultThresholds: Map<SensorType, ThresholdConfig> = new Map([
    ['temperature', {
      sensorType: 'temperature',
      warning: { min: -10, max: 85 },
      critical: { min: -20, max: 100 },
      enabled: true,
    }],
    ['pressure', {
      sensorType: 'pressure',
      warning: { min: 0.5, max: 10 },
      critical: { min: 0, max: 15 },
      enabled: true,
    }],
    ['vibration', {
      sensorType: 'vibration',
      warning: { min: 0, max: 7.1 },
      critical: { min: 0, max: 18 },
      enabled: true,
    }],
    ['humidity', {
      sensorType: 'humidity',
      warning: { min: 20, max: 80 },
      critical: { min: 10, max: 90 },
      enabled: true,
    }],
    ['flow', {
      sensorType: 'flow',
      warning: { min: 1, max: 100 },
      critical: { min: 0, max: 150 },
      enabled: true,
    }],
    ['power', {
      sensorType: 'power',
      warning: { min: 0, max: 1000 },
      critical: { min: 0, max: 1500 },
      enabled: true,
    }],
  ]);

  constructor() {
    this.initializeDefaultThresholds();
    this.initializePushNotifications();
  }

  /**
   * Inicializa las configuraciones por defecto
   */
  private initializeDefaultThresholds() {
    for (const [sensorType, config] of this.defaultThresholds) {
      this.thresholdConfigs.set(sensorType, config);
    }
  }

  /**
   * Inicializa el sistema de notificaciones push
   */
  private initializePushNotifications() {
    PushNotification.configure({
      onNotification: function(notification) {
        console.log('NOTIFICATION:', notification);
      },
      permissions: {
        alert: true,
        badge: true,
        sound: true,
      },
      popInitialNotification: true,
      requestPermissions: Platform.OS === 'ios',
    });
  }

  /**
   * Configura umbrales personalizados para un tipo de sensor
   */
  public setThresholdConfig(config: ThresholdConfig): void {
    this.thresholdConfigs.set(config.sensorType, config);
    console.log(`Umbrales configurados para ${config.sensorType}:`, config);
  }

  /**
   * Obtiene la configuración de umbrales para un tipo de sensor
   */
  public getThresholdConfig(sensorType: SensorType): ThresholdConfig | undefined {
    return this.thresholdConfigs.get(sensorType);
  }

  /**
   * Habilita/deshabilita alarmas para un tipo de sensor
   */
  public setThresholdEnabled(sensorType: SensorType, enabled: boolean): void {
    const config = this.thresholdConfigs.get(sensorType);
    if (config) {
      config.enabled = enabled;
      this.thresholdConfigs.set(sensorType, config);
    }
  }

  /**
   * Verifica umbrales para una lectura de sensor
   */
  public checkThresholds(reading: SensorReading): AlarmCondition[] {
    const alarms: AlarmCondition[] = [];
    
    try {
      const thresholdConfig = this.thresholdConfigs.get(reading.type);
      
      if (!thresholdConfig || !thresholdConfig.enabled) {
        return alarms;
      }

      // Verificar umbrales críticos
      const criticalAlarm = this.checkThreshold(
        reading,
        thresholdConfig.critical,
        'critical'
      );
      
      if (criticalAlarm) {
        alarms.push(criticalAlarm);
        this.handleCriticalAlarm(criticalAlarm);
      }

      // Verificar umbrales de advertencia
      const warningAlarm = this.checkThreshold(
        reading,
        thresholdConfig.warning,
        'warning'
      );
      
      if (warningAlarm) {
        alarms.push(warningAlarm);
        this.handleWarningAlarm(warningAlarm);
      }

      // Verificar problemas de calidad de datos
      const dataQualityAlarm = this.checkDataQuality(reading);
      if (dataQualityAlarm) {
        alarms.push(dataQualityAlarm);
      }

    } catch (error) {
      console.error('Error verificando umbrales:', error);
    }

    return alarms;
  }

  /**
   * Verifica un umbral específico
   */
  private checkThreshold(
    reading: SensorReading,
    threshold: { min?: number; max?: number },
    level: AlarmLevel
  ): AlarmCondition | null {
    const { min, max } = threshold;
    let triggered = false;
    let message = '';

    // Verificar mínimo
    if (min !== undefined && reading.value < min) {
      triggered = true;
      message = `${reading.type.toUpperCase()} por debajo del mínimo (${reading.value} < ${min} ${reading.unit})`;
    }

    // Verificar máximo
    if (max !== undefined && reading.value > max) {
      triggered = true;
      message = `${reading.type.toUpperCase()} por encima del máximo (${reading.value} > ${max} ${reading.unit})`;
    }

    if (!triggered) {
      return null;
    }

    return {
      id: `alarm-${reading.deviceId}-${reading.type}-${Date.now()}`,
      sensorId: reading.deviceId,
      type: 'threshold_exceeded',
      level,
      message,
      timestamp: new Date(),
      acknowledged: false,
      threshold: min || max,
      currentValue: reading.value,
    };
  }

  /**
   * Verifica la calidad de los datos
   */
  private checkDataQuality(reading: SensorReading): AlarmCondition | null {
    let alarmType: AlarmType | null = null;
    let message = '';

    switch (reading.quality) {
      case 'invalid':
        alarmType = 'sensor_fault';
        message = 'Datos de sensor inválidos detectados';
        break;
      case 'poor':
        alarmType = 'communication_error';
        message = 'Calidad de señal de sensor deficiente';
        break;
      default:
        return null;
    }

    return {
      id: `quality-${reading.deviceId}-${Date.now()}`,
      sensorId: reading.deviceId,
      type: alarmType!,
      level: 'warning',
      message,
      timestamp: new Date(),
      acknowledged: false,
      currentValue: reading.value,
    };
  }

  /**
   * Maneja alarmas críticas
   */
  private handleCriticalAlarm(alarm: AlarmCondition): void {
    // Enviar notificación push inmediata
    this.sendCriticalNotification(alarm);
    
    // Agregar a alarmas activas
    this.activeAlarms.set(alarm.id, alarm);
    
    // Agregar al historial
    this.addToHistory(alarm);
    
    // Emitir evento
    this.alarmSubjects.triggered.next(alarm);
    
    console.log('🚨 ALARMA CRÍTICA:', alarm.message);
  }

  /**
   * Maneja alarmas de advertencia
   */
  private handleWarningAlarm(alarm: AlarmCondition): void {
    // Agregar a alarmas activas
    this.activeAlarms.set(alarm.id, alarm);
    
    // Agregar al historial
    this.addToHistory(alarm);
    
    // Emitir evento
    this.alarmSubjects.triggered.next(alarm);
    
    console.log('⚠️ ADVERTENCIA:', alarm.message);
  }

  /**
   * Envía notificación push para alarma crítica
   */
  private sendCriticalNotification(alarm: AlarmCondition): void {
    const notificationConfig = {
      channelId: "alarms",
      title: '🚨 Alarma Crítica',
      message: alarm.message,
      playSound: true,
      soundName: 'alarm.wav',
      importance: 'high' as const,
      visibility: 'public' as const,
      ongoing: true,
      id: alarm.id,
      userInfo: {
        alarmId: alarm.id,
        sensorId: alarm.sensorId,
        alarmType: alarm.type,
        level: alarm.level,
      },
    };

    try {
      PushNotification.localNotification(notificationConfig);
    } catch (error) {
      console.error('Error enviando notificación:', error);
    }
  }

  /**
   * Reconoce una alarma
   */
  public acknowledgeAlarm(alarmId: string, acknowledgedBy: string): boolean {
    const alarm = this.activeAlarms.get(alarmId);
    
    if (!alarm) {
      console.warn('Alarma no encontrada:', alarmId);
      return false;
    }

    alarm.acknowledged = true;
    alarm.acknowledgedBy = acknowledgedBy;
    alarm.acknowledgedAt = new Date();

    // Remover de alarmas activas si está resuelta
    if (this.isAlarmResolved(alarm)) {
      this.activeAlarms.delete(alarmId);
    }

    // Agregar al historial
    this.addToHistory(alarm);

    // Enviar notificación de reconocimiento
    this.sendAcknowledgeNotification(alarm);

    // Emitir evento
    this.alarmSubjects.acknowledged.next(alarm);

    console.log(`✅ Alarma reconocida por ${acknowledgedBy}:`, alarm.message);
    return true;
  }

  /**
   * Verifica si una alarma está resuelta
   */
  private isAlarmResolved(alarm: AlarmCondition): boolean {
    // Una alarma se considera resuelta si:
    // 1. Ha sido reconocida y hay valores dentro de rango
    // 2. Es una alarma temporal que ya no aplica
    return alarm.acknowledged;
  }

  /**
   * Envía notificación de reconocimiento
   */
  private sendAcknowledgeNotification(alarm: AlarmCondition): void {
    PushNotification.localNotification({
      channelId: "alarms",
      title: 'Alarma Reconocida',
      message: `${alarm.acknowledgedBy} ha reconocido: ${alarm.message}`,
      playSound: false,
      id: `ack-${alarm.id}`,
    });
  }

  /**
   * Resuelve una alarma
   */
  public resolveAlarm(alarmId: string, resolutionMessage?: string): boolean {
    const alarm = this.activeAlarms.get(alarmId);
    
    if (!alarm) {
      return false;
    }

    alarm.resolvedAt = new Date();
    this.activeAlarms.delete(alarmId);
    
    // Agregar al historial
    this.addToHistory(alarm);

    // Emitir evento
    this.alarmSubjects.resolved.next(alarm);

    console.log('🔧 Alarma resuelta:', alarmId, resolutionMessage);
    return true;
  }

  /**
   * Obtiene alarmas activas
   */
  public getActiveAlarms(): AlarmCondition[] {
    return Array.from(this.activeAlarms.values());
  }

  /**
   * Obtiene el historial de alarmas para un sensor
   */
  public getAlarmHistory(sensorId: string): AlarmCondition[] {
    return this.alarmHistory.get(sensorId) || [];
  }

  /**
   * Obtiene estadísticas de alarmas
   */
  public getAlarmStats(timeRange?: { start: Date; end: Date }): {
    total: number;
    critical: number;
    warning: number;
    acknowledged: number;
    resolved: number;
  } {
    const allAlarms = Array.from(this.alarmHistory.values()).flat();
    
    let filteredAlarms = allAlarms;
    
    if (timeRange) {
      filteredAlarms = allAlarms.filter(alarm => 
        alarm.timestamp >= timeRange.start && alarm.timestamp <= timeRange.end
      );
    }

    return {
      total: filteredAlarms.length,
      critical: filteredAlarms.filter(a => a.level === 'critical').length,
      warning: filteredAlarms.filter(a => a.level === 'warning').length,
      acknowledged: filteredAlarms.filter(a => a.acknowledged).length,
      resolved: filteredAlarms.filter(a => a.resolvedAt).length,
    };
  }

  /**
   * Busca alarmas por criterios
   */
  public searchAlarms(criteria: {
    sensorId?: string;
    type?: AlarmType;
    level?: AlarmLevel;
    acknowledged?: boolean;
    startDate?: Date;
    endDate?: Date;
  }): AlarmCondition[] {
    const allAlarms = Array.from(this.alarmHistory.values()).flat();

    return allAlarms.filter(alarm => {
      if (criteria.sensorId && alarm.sensorId !== criteria.sensorId) return false;
      if (criteria.type && alarm.type !== criteria.type) return false;
      if (criteria.level && alarm.level !== criteria.level) return false;
      if (criteria.acknowledged !== undefined && alarm.acknowledged !== criteria.acknowledged) return false;
      if (criteria.startDate && alarm.timestamp < criteria.startDate) return false;
      if (criteria.endDate && alarm.timestamp > criteria.endDate) return false;
      return true;
    });
  }

  /**
   * Genera reporte de tendencias de alarmas
   */
  public generateAlarmTrendReport(days: number = 30): {
    trend: 'increasing' | 'decreasing' | 'stable';
    totalAlarms: number;
    criticalPercentage: number;
    mostFrequentType: AlarmType;
    recommendations: string[];
  } {
    const endDate = new Date();
    const startDate = moment(endDate).subtract(days, 'days').toDate();
    
    const allAlarms = Array.from(this.alarmHistory.values()).flat();
    const periodAlarms = allAlarms.filter(alarm =>
      alarm.timestamp >= startDate && alarm.timestamp <= endDate
    );

    const criticalCount = periodAlarms.filter(a => a.level === 'critical').length;
    const warningCount = periodAlarms.filter(a => a.level === 'warning').length;
    
    // Análisis de tendencias
    const trend = this.calculateTrend(allAlarms, days);
    
    // Tipo más frecuente
    const typeCounts = periodAlarms.reduce((acc, alarm) => {
      acc[alarm.type] = (acc[alarm.type] || 0) + 1;
      return acc;
    }, {} as Record<AlarmType, number>);
    
    const mostFrequentType = Object.entries(typeCounts).reduce((a, b) =>
      typeCounts[a[0] as AlarmType] > typeCounts[b[1]] ? a : b
    )[0] as AlarmType;

    // Generar recomendaciones
    const recommendations = this.generateRecommendations(periodAlarms);

    return {
      trend,
      totalAlarms: periodAlarms.length,
      criticalPercentage: periodAlarms.length > 0 ? (criticalCount / periodAlarms.length) * 100 : 0,
      mostFrequentType,
      recommendations,
    };
  }

  /**
   * Calcula la tendencia de alarmas
   */
  private calculateTrend(alarms: AlarmCondition[], days: number): 'increasing' | 'decreasing' | 'stable' {
    const now = new Date();
    const firstHalf = alarms.filter(alarm => {
      const alarmDate = moment(alarm.timestamp);
      return alarmDate.isBetween(
        moment(now).subtract(days, 'days'),
        moment(now).subtract(days / 2, 'days')
      );
    }).length;
    
    const secondHalf = alarms.filter(alarm => {
      const alarmDate = moment(alarm.timestamp);
      return alarmDate.isBetween(
        moment(now).subtract(days / 2, 'days'),
        now
      );
    }).length;

    const difference = secondHalf - firstHalf;
    const threshold = Math.max(1, firstHalf * 0.2); // 20% de cambio significativo

    if (difference > threshold) return 'increasing';
    if (difference < -threshold) return 'decreasing';
    return 'stable';
  }

  /**
   * Genera recomendaciones basadas en el análisis de alarmas
   */
  private generateRecommendations(alarms: AlarmCondition[]): string[] {
    const recommendations: string[] = [];
    
    const criticalCount = alarms.filter(a => a.level === 'critical').length;
    const totalCount = alarms.length;
    
    if (totalCount === 0) {
      return ['Sistema operando dentro de parámetros normales'];
    }

    // Recomendaciones basadas en criticidad
    if (criticalCount / totalCount > 0.3) {
      recommendations.push('Alto porcentaje de alarmas críticas. Se recomienda revisión urgente del sistema.');
    }

    // Recomendaciones por tipo
    const typeCounts = alarms.reduce((acc, alarm) => {
      acc[alarm.type] = (acc[alarm.type] || 0) + 1;
      return acc;
    }, {} as Record<AlarmType, number>);

    if (typeCounts['low_battery'] > 0) {
      recommendations.push('Baterías bajas detectadas. Programar reemplazo de baterías.');
    }

    if (typeCounts['communication_error'] > 0) {
      recommendations.push('Errores de comunicación frecuentes. Verificar conexiones y obstáculos.');
    }

    if (typeCounts['threshold_exceeded'] > 0) {
      recommendations.push('Umbrales excedidos frecuentemente. Revisar configuraciones y calibración.');
    }

    return recommendations;
  }

  /**
   * Agrega alarma al historial
   */
  private addToHistory(alarm: AlarmCondition): void {
    const sensorAlarms = this.alarmHistory.get(alarm.sensorId) || [];
    sensorAlarms.push(alarm);
    
    // Mantener solo las últimas 1000 alarmas por sensor
    if (sensorAlarms.length > 1000) {
      sensorAlarms.splice(0, sensorAlarms.length - 1000);
    }
    
    this.alarmHistory.set(alarm.sensorId, sensorAlarms);
  }

  // Observables para eventos de alarmas
  public onAlarmTriggered(): Observable<AlarmCondition> {
    return this.alarmSubjects.triggered.asObservable();
  }

  public onAlarmResolved(): Observable<AlarmCondition> {
    return this.alarmSubjects.resolved.asObservable();
  }

  public onAlarmAcknowledged(): Observable<AlarmCondition> {
    return this.alarmSubjects.acknowledged.asObservable();
  }

  /**
   * Limpia alarmas antiguas del historial
   */
  public cleanupHistory(olderThanDays: number = 90): void {
    const cutoffDate = moment().subtract(olderThanDays, 'days').toDate();
    
    for (const [sensorId, alarms] of this.alarmHistory.entries()) {
      const recentAlarms = alarms.filter(alarm => alarm.timestamp >= cutoffDate);
      
      if (recentAlarms.length === 0) {
        this.alarmHistory.delete(sensorId);
      } else {
        this.alarmHistory.set(sensorId, recentAlarms);
      }
    }
    
    console.log('Historial de alarmas limpiado');
  }

  /**
   * Exporta datos de alarmas para análisis externo
   */
  public exportAlarms(format: 'json' | 'csv' = 'json'): string {
    const allAlarms = Array.from(this.alarmHistory.values()).flat();
    
    if (format === 'csv') {
      const headers = ['ID', 'Sensor ID', 'Tipo', 'Nivel', 'Mensaje', 'Timestamp', 'Reconocida', 'Reconocida por'];
      const rows = allAlarms.map(alarm => [
        alarm.id,
        alarm.sensorId,
        alarm.type,
        alarm.level,
        `"${alarm.message.replace(/"/g, '""')}"`,
        alarm.timestamp.toISOString(),
        alarm.acknowledged ? 'Sí' : 'No',
        alarm.acknowledgedBy || ''
      ]);
      
      return [headers, ...rows].map(row => row.join(',')).join('\n');
    }
    
    return JSON.stringify(allAlarms, null, 2);
  }
}