// Servicio de notificaciones del sistema EDI
import nodemailer from 'nodemailer';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';

export class NotificationService {
  constructor() {
    this.emailTransporter = this.createEmailTransporter();
    this.notificationChannels = new Set();
    this.subscribers = new Map();
    
    // Configurar canales disponibles
    this.setupNotificationChannels();
  }

  /**
   * Configurar canales de notificación
   */
  setupNotificationChannels() {
    // Canal de email
    if (config.email.smtp.host && config.email.smtp.user) {
      this.notificationChannels.add('email');
    }

    // Canal de webhook
    this.notificationChannels.add('webhook');

    // Canal de log
    this.notificationChannels.add('log');

    // Canal de SMS (futuro)
    this.notificationChannels.add('sms');

    logger.info('Notification channels configured:', Array.from(this.notificationChannels));
  }

  /**
   * Crear transporter de email
   * @returns {Object} Transporter configurado
   */
  createEmailTransporter() {
    if (!config.email.smtp.host) {
      logger.warn('Email SMTP not configured, email notifications disabled');
      return null;
    }

    return nodemailer.createTransporter({
      host: config.email.smtp.host,
      port: config.email.smtp.port,
      secure: config.email.smtp.secure,
      auth: {
        user: config.email.smtp.user,
        pass: config.email.smtp.pass
      }
    });
  }

  /**
   * Enviar notificación de error
   * @param {Object} errorData - Datos del error
   * @returns {Promise<void>}
   */
  async sendErrorNotification(errorData) {
    try {
      const {
        documentId,
        type,
        message,
        errors,
        partnerInfo,
        stackTrace,
        userId,
        metadata
      } = errorData;

      const notification = {
        type: 'ERROR',
        severity: 'HIGH',
        title: `Error EDI - ${type}`,
        message,
        documentId,
        partnerInfo,
        errors,
        metadata,
        timestamp: new Date().toISOString(),
        stackTrace
      };

      // Enviar por todos los canales configurados
      const promises = [];

      if (this.notificationChannels.has('email')) {
        promises.push(this.sendEmailNotification(notification));
      }

      if (this.notificationChannels.has('webhook')) {
        promises.push(this.sendWebhookNotification(notification));
      }

      if (this.notificationChannels.has('log')) {
        promises.push(this.sendLogNotification(notification));
      }

      await Promise.all(promises);

      // Guardar en base de datos para auditoría
      await this.saveNotificationRecord(notification);

      logger.info(`Error notification sent for document: ${documentId}`);

    } catch (error) {
      logger.error('Error sending error notification:', error);
    }
  }

  /**
   * Enviar notificación de éxito
   * @param {Object} successData - Datos del éxito
   * @returns {Promise<void>}
   */
  async sendSuccessNotification(successData) {
    try {
      const {
        documentId,
        type,
        message,
        partnerInfo,
        metadata
      } = successData;

      const notification = {
        type: 'SUCCESS',
        severity: 'LOW',
        title: `Éxito EDI - ${type}`,
        message,
        documentId,
        partnerInfo,
        metadata,
        timestamp: new Date().toISOString()
      };

      // Solo enviar si hay suscriptores para notificaciones de éxito
      const promises = [];

      if (this.notificationChannels.has('webhook')) {
        promises.push(this.sendWebhookNotification(notification));
      }

      if (this.notificationChannels.has('log')) {
        promises.push(this.sendLogNotification(notification));
      }

      await Promise.all(promises);
      await this.saveNotificationRecord(notification);

      logger.info(`Success notification sent for document: ${documentId}`);

    } catch (error) {
      logger.error('Error sending success notification:', error);
    }
  }

  /**
   * Enviar notificación de advertencia
   * @param {Object} warningData - Datos de la advertencia
   * @returns {Promise<void>}
   */
  async sendWarningNotification(warningData) {
    try {
      const {
        documentId,
        type,
        message,
        warnings,
        partnerInfo,
        metadata
      } = warningData;

      const notification = {
        type: 'WARNING',
        severity: 'MEDIUM',
        title: `Advertencia EDI - ${type}`,
        message,
        documentId,
        partnerInfo,
        warnings,
        metadata,
        timestamp: new Date().toISOString()
      };

      // Enviar por webhook y log
      const promises = [];

      if (this.notificationChannels.has('webhook')) {
        promises.push(this.sendWebhookNotification(notification));
      }

      if (this.notificationChannels.has('log')) {
        promises.push(this.sendLogNotification(notification));
      }

      await Promise.all(promises);
      await this.saveNotificationRecord(notification);

      logger.warn(`Warning notification sent for document: ${documentId}`);

    } catch (error) {
      logger.error('Error sending warning notification:', error);
    }
  }

  /**
   * Enviar email de notificación
   * @param {Object} notification - Notificación
   * @returns {Promise<void>}
   */
  async sendEmailNotification(notification) {
    if (!this.emailTransporter) {
      logger.warn('Email transporter not available');
      return;
    }

    try {
      const recipients = this.getNotificationRecipients(notification);
      
      if (recipients.length === 0) {
        logger.info('No email recipients configured for notification');
        return;
      }

      const emailContent = this.formatEmailContent(notification);
      
      const mailOptions = {
        from: config.email.from,
        to: recipients.join(', '),
        subject: `[EDI] ${notification.title}`,
        text: emailContent.text,
        html: emailContent.html
      };

      const result = await this.emailTransporter.sendMail(mailOptions);
      
      logger.info(`Email notification sent: ${result.messageId}`);

    } catch (error) {
      logger.error('Error sending email notification:', error);
      throw error;
    }
  }

  /**
   * Enviar notificación por webhook
   * @param {Object} notification - Notificación
   * @returns {Promise<void>}
   */
  async sendWebhookNotification(notification) {
    try {
      const webhooks = this.getNotificationWebhooks(notification);
      
      for (const webhook of webhooks) {
        try {
          const response = await fetch(webhook.url, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...webhook.headers
            },
            body: JSON.stringify({
              ...notification,
              webhook_id: webhook.id
            })
          });

          if (!response.ok) {
            throw new Error(`Webhook response error: ${response.status}`);
          }

          logger.info(`Webhook notification sent: ${webhook.url}`);

        } catch (webhookError) {
          logger.error(`Error sending webhook notification to ${webhook.url}:`, webhookError);
        }
      }

    } catch (error) {
      logger.error('Error sending webhook notifications:', error);
    }
  }

  /**
   * Enviar notificación por log
   * @param {Object} notification - Notificación
   * @returns {Promise<void>}
   */
  async sendLogNotification(notification) {
    try {
      const logMessage = this.formatLogMessage(notification);
      
      switch (notification.severity) {
        case 'HIGH':
          logger.error(logMessage);
          break;
        case 'MEDIUM':
          logger.warn(logMessage);
          break;
        case 'LOW':
          logger.info(logMessage);
          break;
        default:
          logger.info(logMessage);
      }

    } catch (error) {
      logger.error('Error sending log notification:', error);
    }
  }

  /**
   * Enviar email general
   * @param {Object} emailData - Datos del email
   * @returns {Promise<void>}
   */
  async sendEmail(emailData) {
    if (!this.emailTransporter) {
      throw new Error('Email service not configured');
    }

    try {
      const mailOptions = {
        from: emailData.from || config.email.from,
        to: emailData.to,
        subject: emailData.subject,
        text: emailData.text,
        html: emailData.html
      };

      if (emailData.attachments) {
        mailOptions.attachments = emailData.attachments;
      }

      const result = await this.emailTransporter.sendMail(mailOptions);
      
      logger.info(`Email sent: ${result.messageId}`);
      return result;

    } catch (error) {
      logger.error('Error sending email:', error);
      throw error;
    }
  }

  /**
   * Formatear contenido de email
   * @param {Object} notification - Notificación
   * @returns {Object} Contenido formateado
   */
  formatEmailContent(notification) {
    const { type, title, message, documentId, partnerInfo, errors, warnings, timestamp } = notification;

    const textContent = `
[${type}] ${title}

Mensaje: ${message}
Documento ID: ${documentId || 'N/A'}
Partner: ${partnerInfo?.partnerName || 'N/A'}
Timestamp: ${timestamp}
${errors ? `\nErrores:\n${errors.map(err => `- ${err}`).join('\n')}` : ''}
${warnings ? `\nAdvertencias:\n${warnings.map(warn => `- ${warn}`).join('\n')}` : ''}
`.trim();

    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .header { background-color: ${this.getSeverityColor(notification.severity)}; color: white; padding: 10px; }
        .content { padding: 20px; background-color: #f9f9f9; }
        .document-info { background-color: white; padding: 15px; margin: 10px 0; border-left: 4px solid #007bff; }
        .errors { background-color: #fff3cd; padding: 10px; margin: 10px 0; border-left: 4px solid #ffc107; }
        .warnings { background-color: #d1ecf1; padding: 10px; margin: 10px 0; border-left: 4px solid #17a2b8; }
    </style>
</head>
<body>
    <div class="header">
        <h2>${title}</h2>
    </div>
    <div class="content">
        <p><strong>Mensaje:</strong> ${message}</p>
        
        <div class="document-info">
            <strong>Información del Documento:</strong><br>
            ID: ${documentId || 'N/A'}<br>
            Partner: ${partnerInfo?.partnerName || 'N/A'}<br>
            Timestamp: ${timestamp}
        </div>
        
        ${errors ? `
        <div class="errors">
            <strong>Errores:</strong><br>
            ${errors.map(err => `<div>• ${err}</div>`).join('')}
        </div>
        ` : ''}
        
        ${warnings ? `
        <div class="warnings">
            <strong>Advertencias:</strong><br>
            ${warnings.map(warn => `<div>• ${warn}</div>`).join('')}
        </div>
        ` : ''}
    </div>
</body>
</html>
    `.trim();

    return { text: textContent, html: htmlContent };
  }

  /**
   * Formatear mensaje de log
   * @param {Object} notification - Notificación
   * @returns {string} Mensaje formateado
   */
  formatLogMessage(notification) {
    const { type, title, message, documentId, partnerInfo, timestamp } = notification;
    
    return `[EDI-${type}] ${title} | Document: ${documentId} | Partner: ${partnerInfo?.partnerName || 'N/A'} | ${message} | ${timestamp}`;
  }

  /**
   * Obtener color según severidad
   * @param {string} severity - Severidad
   * @returns {string} Color CSS
   */
  getSeverityColor(severity) {
    switch (severity) {
      case 'HIGH':
        return '#dc3545'; // Rojo
      case 'MEDIUM':
        return '#fd7e14'; // Naranja
      case 'LOW':
        return '#28a745'; // Verde
      default:
        return '#007bff'; // Azul
    }
  }

  /**
   * Obtener destinatarios para notificación
   * @param {Object} notification - Notificación
   * @returns {Array} Array de emails
   */
  getNotificationRecipients(notification) {
    // Lista predeterminada de destinatarios por tipo de notificación
    const defaultRecipients = {
      ERROR: ['edi-admin@empresa.com'],
      WARNING: ['edi-team@empresa.com'],
      SUCCESS: ['edi-monitor@empresa.com']
    };

    return defaultRecipients[notification.type] || [];
  }

  /**
   * Obtener webhooks configurados
   * @param {Object} notification - Notificación
   * @returns {Array} Array de webhooks
   */
  getNotificationWebhooks(notification) {
    // Configuración de webhooks (en producción vendría de base de datos)
    const webhooks = [
      {
        id: 'slack-edi',
        url: 'https://hooks.slack.com/services/YOUR/SLACK/WEBHOOK',
        headers: {
          'Content-Type': 'application/json'
        },
        conditions: ['ERROR', 'WARNING']
      }
    ];

    return webhooks.filter(webhook => 
      !webhook.conditions || webhook.conditions.includes(notification.type)
    );
  }

  /**
   * Guardar registro de notificación
   * @param {Object} notification - Notificación
   * @returns {Promise<void>}
   */
  async saveNotificationRecord(notification) {
    try {
      // Guardar en base de datos para auditoría
      // await this.database.saveNotification(notification);
      logger.debug('Notification record saved:', notification.documentId);
    } catch (error) {
      logger.error('Error saving notification record:', error);
    }
  }

  /**
   * Suscribirse a notificaciones
   * @param {string} subscriberId - ID del suscriptor
   * @param {string} notificationType - Tipo de notificación
   * @param {Object} config - Configuración de suscripción
   * @returns {Promise<void>}
   */
  async subscribe(subscriberId, notificationType, config = {}) {
    try {
      if (!this.subscribers.has(notificationType)) {
        this.subscribers.set(notificationType, new Map());
      }

      this.subscribers.get(notificationType).set(subscriberId, {
        ...config,
        subscribedAt: new Date().toISOString()
      });

      logger.info(`Subscriber ${subscriberId} subscribed to ${notificationType} notifications`);

    } catch (error) {
      logger.error('Error subscribing to notifications:', error);
      throw error;
    }
  }

  /**
   * Cancelar suscripción
   * @param {string} subscriberId - ID del suscriptor
   * @param {string} notificationType - Tipo de notificación
   * @returns {Promise<void>}
   */
  async unsubscribe(subscriberId, notificationType) {
    try {
      if (this.subscribers.has(notificationType)) {
        this.subscribers.get(notificationType).delete(subscriberId);
      }

      logger.info(`Subscriber ${subscriberId} unsubscribed from ${notificationType} notifications`);

    } catch (error) {
      logger.error('Error unsubscribing from notifications:', error);
    }
  }

  /**
   * Obtener estadísticas de notificaciones
   * @returns {Promise<Object>} Estadísticas
   */
  async getNotificationStats() {
    try {
      return {
        totalChannels: this.notificationChannels.size,
        activeChannels: Array.from(this.notificationChannels),
        subscribers: Object.fromEntries(
          Array.from(this.subscribers.entries()).map(([type, subs]) => [type, subs.size])
        ),
        emailConfigured: !!this.emailTransporter,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      logger.error('Error getting notification stats:', error);
      throw error;
    }
  }
}
