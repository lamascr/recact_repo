import { 
  Alert, 
  AlertConfig, 
  AlertCondition, 
  AlertAction, 
  SentimentResult, 
  UrgencyLevel,
  FeedbackItem
} from '@/types';
import { v4 as uuidv4 } from 'uuid';
import { sentimentService } from './sentimentService';

export class AlertService {
  private configs: Map<string, AlertConfig> = new Map();
  private activeAlerts: Map<string, Alert> = new Map();
  private alertHistory: Alert[] = [];
  private cooldowns: Map<string, number> = new Map();

  constructor() {
    this.initializeDefaultConfigs();
  }

  /**
   * Inicializa configuraciones de alerta por defecto
   */
  private initializeDefaultConfigs(): void {
    const defaultConfigs: AlertConfig[] = [
      {
        id: 'critical-sentiment',
        name: 'Sentimiento Crítico',
        enabled: true,
        cooldown: 30, // 30 minutos
        conditions: [
          {
            type: 'sentiment_threshold',
            operator: 'lt',
            value: -0.8,
            timeframe: 60 // 1 hora
          }
        ],
        actions: [
          {
            type: 'email',
            target: 'admin@company.com',
            template: 'critical-sentiment'
          },
          {
            type: 'webhook',
            target: 'https://hooks.slack.com/services/...'
          }
        ]
      },
      {
        id: 'high-volume-negative',
        name: 'Volumen Alto de Feedback Negativo',
        enabled: true,
        cooldown: 60, // 1 hora
        conditions: [
          {
            type: 'volume_spike',
            operator: 'gt',
            value: 10,
            timeframe: 30 // 30 minutos
          }
        ],
        actions: [
          {
            type: 'email',
            target: 'support@company.com',
            template: 'volume-alert'
          }
        ]
      },
      {
        id: 'emotion-crisis',
        name: 'Crisis Emocional',
        enabled: true,
        cooldown: 45, // 45 minutos
        conditions: [
          {
            type: 'emotion_change',
            operator: 'eq',
            value: 'anger'
          }
        ],
        actions: [
          {
            type: 'webhook',
            target: 'https://teams.microsoft.com/...'
          }
        ]
      }
    ];

    defaultConfigs.forEach(config => {
      this.configs.set(config.id, config);
    });
  }

  /**
   * Evalúa si una nueva alerta debe ser activada
   */
  async evaluateAlert(result: SentimentResult, feedback: FeedbackItem): Promise<Alert[]> {
    const triggeredAlerts: Alert[] = [];
    
    for (const config of this.configs.values()) {
      if (!config.enabled) continue;
      
      // Verificar cooldown
      if (this.isInCooldown(config.id)) continue;
      
      // Evaluar condiciones
      if (await this.evaluateConditions(config.conditions, result, feedback)) {
        const alert = this.createAlert(config, result, feedback);
        triggeredAlerts.push(alert);
        
        // Establecer cooldown
        this.cooldowns.set(config.id, Date.now() + (config.cooldown * 60 * 1000));
      }
    }
    
    return triggeredAlerts;
  }

  /**
   * Evalúa las condiciones de una configuración de alerta
   */
  private async evaluateConditions(
    conditions: AlertCondition[], 
    result: SentimentResult, 
    feedback: FeedbackItem
  ): Promise<boolean> {
    for (const condition of conditions) {
      if (!await this.evaluateCondition(condition, result, feedback)) {
        return false;
      }
    }
    return true;
  }

  /**
   * Evalúa una condición individual
   */
  private async evaluateCondition(
    condition: AlertCondition, 
    result: SentimentResult, 
    feedback: FeedbackItem
  ): Promise<boolean> {
    let actualValue: any;
    
    switch (condition.type) {
      case 'sentiment_threshold':
        actualValue = result.sentiment;
        break;
      case 'emotion_change':
        actualValue = result.emotion;
        break;
      case 'urgency_alert':
        actualValue = result.urgency;
        break;
      default:
        return false;
    }
    
    return this.compareValues(actualValue, condition.operator, condition.value);
  }

  /**
   * Compara valores según el operador
   */
  private compareValues(actual: any, operator: string, expected: any): boolean {
    switch (operator) {
      case 'lt':
        return actual < expected;
      case 'gt':
        return actual > expected;
      case 'eq':
        return actual === expected;
      case 'contains':
        return String(actual).toLowerCase().includes(String(expected).toLowerCase());
      default:
        return false;
    }
  }

  /**
   * Crea una nueva alerta
   */
  private createAlert(config: AlertConfig, result: SentimentResult, feedback: FeedbackItem): Alert {
    const alert: Alert = {
      id: uuidv4(),
      configId: config.id,
      triggeredAt: new Date().toISOString(),
      status: 'active',
      severity: this.determineSeverity(result),
      message: this.generateAlertMessage(config, result, feedback),
      data: {
        sentiment: result.sentiment,
        emotion: result.emotion,
        confidence: result.confidence,
        urgency: result.urgency,
        feedbackText: feedback.text.substring(0, 200) + '...'
      },
      feedbackIds: [feedback.id]
    };
    
    this.activeAlerts.set(alert.id, alert);
    this.alertHistory.push(alert);
    
    // Ejecutar acciones
    this.executeAlertActions(config, alert);
    
    return alert;
  }

  /**
   * Determina la severidad de la alerta basada en el resultado
   */
  private determineSeverity(result: SentimentResult): UrgencyLevel {
    if (result.urgency === 'critical') return 'critical';
    if (result.sentiment < -0.7) return 'high';
    if (result.sentiment < -0.5) return 'medium';
    return 'low';
  }

  /**
   * Genera el mensaje de la alerta
   */
  private generateAlertMessage(config: AlertConfig, result: SentimentResult, feedback: FeedbackItem): string {
    const emotionText = {
      joy: 'alegría', sadness: 'tristeza', anger: 'ira', fear: 'miedo',
      disgust: 'disgusto', surprise: 'sorpresa', neutral: 'neutral'
    }[result.emotion];

    switch (config.id) {
      case 'critical-sentiment':
        return `Feedback crítico detectado: Sentimiento ${result.sentiment}, Emoción: ${emotionText}`;
      case 'high-volume-negative':
        return `Alto volumen de feedback negativo: ${result.sentiment} de sentimiento`;
      case 'emotion-crisis':
        return `Crisis emocional detectada: ${emotionText} con confianza ${(result.confidence * 100).toFixed(1)}%`;
      default:
        return `Alerta de ${config.name}: ${result.emotion} (${result.sentiment})`;
    }
  }

  /**
   * Ejecuta las acciones de la alerta
   */
  private async executeAlertActions(config: AlertConfig, alert: Alert): Promise<void> {
    for (const action of config.actions) {
      try {
        await this.executeAction(action, alert);
      } catch (error) {
        console.error(`Error ejecutando acción ${action.type}:`, error);
      }
    }
  }

  /**
   * Ejecuta una acción individual
   */
  private async executeAction(action: AlertAction, alert: Alert): Promise<void> {
    switch (action.type) {
      case 'email':
        await this.sendEmail(action.target, alert, action.template);
        break;
      case 'webhook':
        await this.sendWebhook(action.target, alert);
        break;
      case 'slack':
        await this.sendSlackMessage(action.target, alert);
        break;
      case 'teams':
        await this.sendTeamsMessage(action.target, alert);
        break;
    }
  }

  /**
   * Envía email de alerta
   */
  private async sendEmail(to: string, alert: Alert, template?: string): Promise<void> {
    // Implementación de envío de email
    console.log(`Enviando email a ${to}:`, {
      subject: `🚨 Alerta de Sentimientos - ${alert.severity.toUpperCase()}`,
      body: this.generateEmailBody(alert),
      template: template || 'default'
    });
    
    // En producción: integración con SendGrid, AWS SES, etc.
  }

  /**
   * Envía webhook
   */
  private async sendWebhook(url: string, alert: Alert): Promise<void> {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          alertId: alert.id,
          severity: alert.severity,
          message: alert.message,
          data: alert.data,
          timestamp: alert.triggeredAt
        })
      });
      
      if (!response.ok) {
        throw new Error(`Webhook failed: ${response.status}`);
      }
    } catch (error) {
      console.error('Error enviando webhook:', error);
    }
  }

  /**
   * Envía mensaje a Slack
   */
  private async sendSlackMessage(channel: string, alert: Alert): Promise<void> {
    const severityEmoji = {
      low: '🟡', medium: '🟠', high: '🔴', critical: '🚨'
    };
    
    const message = {
      channel,
      text: `${severityEmoji[alert.severity]} ${alert.message}`,
      attachments: [
        {
          color: this.getSlackColor(alert.severity),
          fields: [
            { title: 'Severity', value: alert.severity.toUpperCase(), short: true },
            { title: 'Confidence', value: `${(alert.data.confidence * 100).toFixed(1)}%`, short: true },
            { title: 'Sentiment', value: alert.data.sentiment.toString(), short: true },
            { title: 'Emotion', value: alert.data.emotion, short: true }
          ],
          footer: 'Sistema de Análisis de Sentimientos',
          ts: Math.floor(new Date(alert.triggeredAt).getTime() / 1000)
        }
      ]
    };
    
    console.log('Enviando mensaje a Slack:', message);
    
    // En producción: usar Slack API
  }

  /**
   * Envía mensaje a Teams
   */
  private async sendTeamsMessage(webhook: string, alert: Alert): Promise<void> {
    const teamsMessage = {
      '@type': 'MessageCard',
      '@context': 'http://schema.org/extensions',
      summary: `Alerta de Sentimientos - ${alert.severity}`,
      themeColor: this.getTeamsColor(alert.severity),
      sections: [
        {
          activityTitle: `${this.getSeverityEmoji(alert.severity)} ${alert.message}`,
          facts: [
            { name: 'Severidad', value: alert.severity.toUpperCase() },
            { name: 'Sentimiento', value: alert.data.sentiment.toString() },
            { name: 'Emoción', value: alert.data.emotion },
            { name: 'Confianza', value: `${(alert.data.confidence * 100).toFixed(1)}%` }
          ],
          markdown: true
        }
      ]
    };
    
    console.log('Enviando mensaje a Teams:', teamsMessage);
    
    // En producción: usar Teams Webhook
  }

  /**
   * Genera el cuerpo del email
   */
  private generateEmailBody(alert: Alert): string {
    return `
      <h2>🚨 Alerta de Análisis de Sentimientos</h2>
      <p><strong>Severidad:</strong> ${alert.severity.toUpperCase()}</p>
      <p><strong>Mensaje:</strong> ${alert.message}</p>
      <hr>
      <h3>Detalles del Análisis:</h3>
      <ul>
        <li><strong>Sentimiento:</strong> ${alert.data.sentiment}</li>
        <li><strong>Emoción:</strong> ${alert.data.emotion}</li>
        <li><strong>Confianza:</strong> ${(alert.data.confidence * 100).toFixed(1)}%</li>
        <li><strong>Urgencia:</strong> ${alert.data.urgency}</li>
      </ul>
      <h3>Feedback:</h3>
      <p>${alert.data.feedbackText}</p>
      <hr>
      <p><em>Generado automáticamente por el Sistema de Análisis de Sentimientos</em></p>
      <p>Timestamp: ${alert.triggeredAt}</p>
    `;
  }

  /**
   * Verifica si una configuración está en cooldown
   */
  private isInCooldown(configId: string): boolean {
    const cooldownUntil = this.cooldowns.get(configId);
    if (!cooldownUntil) return false;
    
    return Date.now() < cooldownUntil;
  }

  /**
   * Obtiene colores para Slack
   */
  private getSlackColor(severity: UrgencyLevel): string {
    const colors = {
      low: 'warning',
      medium: 'danger',
      high: 'danger',
      critical: 'danger'
    };
    return colors[severity];
  }

  /**
   * Obtiene colores para Teams
   */
  private getTeamsColor(severity: UrgencyLevel): string {
    const colors = {
      low: 'FFA500',      // Orange
      medium: 'FF6600',   // Dark Orange
      high: 'FF0000',     // Red
      critical: '8B0000'  // Dark Red
    };
    return colors[severity];
  }

  /**
   * Obtiene emoji de severidad
   */
  private getSeverityEmoji(severity: UrgencyLevel): string {
    const emojis = {
      low: '🟡',
      medium: '🟠',
      high: '🔴',
      critical: '🚨'
    };
    return emojis[severity];
  }

  /**
   * Obtiene todas las alertas activas
   */
  getActiveAlerts(): Alert[] {
    return Array.from(this.activeAlerts.values());
  }

  /**
   * Obtiene historial de alertas
   */
  getAlertHistory(limit?: number): Alert[] {
    const history = [...this.alertHistory].sort((a, b) => 
      new Date(b.triggeredAt).getTime() - new Date(a.triggeredAt).getTime()
    );
    
    return limit ? history.slice(0, limit) : history;
  }

  /**
   * Reconoce una alerta
   */
  acknowledgeAlert(alertId: string): boolean {
    const alert = this.activeAlerts.get(alertId);
    if (alert) {
      alert.status = 'acknowledged';
      return true;
    }
    return false;
  }

  /**
   * Resuelve una alerta
   */
  resolveAlert(alertId: string): boolean {
    const alert = this.activeAlerts.get(alertId);
    if (alert) {
      alert.status = 'resolved';
      this.activeAlerts.delete(alertId);
      return true;
    }
    return false;
  }

  /**
   * Crea una nueva configuración de alerta
   */
  createAlertConfig(config: AlertConfig): void {
    this.configs.set(config.id, config);
  }

  /**
   * Obtiene todas las configuraciones
   */
  getAlertConfigs(): AlertConfig[] {
    return Array.from(this.configs.values());
  }

  /**
   * Actualiza una configuración de alerta
   */
  updateAlertConfig(configId: string, updates: Partial<AlertConfig>): boolean {
    const config = this.configs.get(configId);
    if (config) {
      this.configs.set(configId, { ...config, ...updates });
      return true;
    }
    return false;
  }

  /**
   * Elimina una configuración de alerta
   */
  deleteAlertConfig(configId: string): boolean {
    return this.configs.delete(configId);
  }
}

export const alertService = new AlertService();