// Edge Function: notification-manager
// Gestor centralizado de notificaciones y canales de comunicación

Deno.serve(async (req) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
    'Access-Control-Max-Age': '86400',
    'Access-Control-Allow-Credentials': 'false'
  };

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { 
      action, 
      user_id, 
      notification_data = {},
      channel_config = {},
      template_id,
      bulk_data = {}
    } = await req.json();

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    let result = {};

    switch (action) {
      case 'send_notification':
        result = await sendNotification(supabaseUrl, supabaseServiceKey, user_id, notification_data);
        break;
      
      case 'send_template':
        result = await sendTemplatedNotification(supabaseUrl, supabaseServiceKey, user_id, template_id, notification_data);
        break;
      
      case 'setup_channel':
        result = await setupNotificationChannel(supabaseUrl, supabaseServiceKey, user_id, channel_config);
        break;
      
      case 'update_channel':
        result = await updateNotificationChannel(supabaseUrl, supabaseServiceKey, user_id, channel_config);
        break;
      
      case 'test_channel':
        result = await testNotificationChannel(supabaseUrl, supabaseServiceKey, user_id, channel_config);
        break;
      
      case 'get_preferences':
        result = await getNotificationPreferences(supabaseUrl, supabaseServiceKey, user_id);
        break;
      
      case 'update_preferences':
        result = await updateNotificationPreferences(supabaseUrl, supabaseServiceKey, user_id, notification_data);
        break;
      
      case 'send_bulk':
        result = await sendBulkNotifications(supabaseUrl, supabaseServiceKey, bulk_data);
        break;
      
      case 'get_delivery_status':
        result = await getDeliveryStatus(supabaseUrl, supabaseServiceKey, notification_data.message_ids);
        break;
      
      case 'schedule_notification':
        result = await scheduleNotification(supabaseUrl, supabaseServiceKey, user_id, notification_data);
        break;
      
      case 'manage_silence':
        result = await manageNotificationSilence(supabaseUrl, supabaseServiceKey, user_id, notification_data);
        break;
      
      default:
        throw new Error(`Acción no válida: ${action}`);
    }

    return new Response(JSON.stringify({ success: true, data: result }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Error en gestión de notificaciones:', error);
    
    return new Response(JSON.stringify({
      error: {
        code: 'NOTIFICATION_MANAGER_ERROR',
        message: error.message
      }
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

// Enviar notificación
async function sendNotification(supabaseUrl: string, serviceKey: string, userId: string, notificationData: any) {
  const { 
    type, 
    title, 
    message, 
    channels = ['push'], 
    priority = 'medium',
    metadata = {},
    urgent = false 
  } = notificationData;

  // Verificar preferencias del usuario
  const preferences = await getNotificationPreferences(supabaseUrl, serviceKey, userId);
  
  // Filtrar canales según preferencias y horarios de silencio
  const availableChannels = filterChannelsByPreferences(channels, preferences, urgent);
  
  if (availableChannels.length === 0) {
    return {
      success: false,
      reason: 'No hay canales disponibles',
      channels_attempted: channels
    };
  }

  const deliveryResults = [];

  // Enviar por cada canal disponible
  for (const channel of availableChannels) {
    try {
      let result;

      switch (channel) {
        case 'push':
          result = await deliverPushNotification(userId, { title, message, type, priority, metadata });
          break;
        
        case 'email':
          result = await deliverEmailNotification(userId, { title, message, type, priority, metadata });
          break;
        
        case 'sms':
          result = await deliverSMSNotification(userId, { title, message, type, priority, metadata });
          break;
        
        case 'webhook':
          result = await deliverWebhookNotification(userId, { title, message, type, priority, metadata });
          break;
        
        case 'discord':
          result = await deliverDiscordNotification(userId, { title, message, type, priority, metadata });
          break;
        
        case 'slack':
          result = await deliverSlackNotification(userId, { title, message, type, priority, metadata });
          break;
        
        case 'whatsapp':
          result = await deliverWhatsAppNotification(userId, { title, message, type, priority, metadata });
          break;
      }

      deliveryResults.push({
        channel,
        success: result.success,
        message_id: result.message_id,
        delivery_time: new Date().toISOString(),
        error: result.error
      });

      // Registrar entrega en el historial
      await logNotificationDelivery(supabaseUrl, serviceKey, userId, channel, result, notificationData);

    } catch (error) {
      deliveryResults.push({
        channel,
        success: false,
        error: error.message,
        delivery_time: new Date().toISOString()
      });
    }
  }

  return {
    user_id: userId,
    notification_id: generateNotificationId(),
    channels_attempted: channels,
    channels_delivered: deliveryResults.filter(r => r.success).length,
    delivery_results: deliveryResults,
    sent_at: new Date().toISOString()
  };
}

// Enviar notificación con template
async function sendTemplatedNotification(supabaseUrl: string, serviceKey: string, userId: string, templateId: string, data: any) {
  // Obtener template
  const templateResponse = await fetch(`${supabaseUrl}/rest/v1/alert_templates?id=eq.${templateId}&is_active=eq.true&select=*`, {
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey
    }
  });

  const templates = await templateResponse.json();
  if (templates.length === 0) {
    throw new Error('Template no encontrado o inactivo');
  }

  const template = templates[0];
  
  // Procesar variables en el template
  const processedContent = processTemplate(template, data);
  
  // Crear datos de notificación
  const notificationData = {
    type: template.template_type,
    title: template.subject_template ? processTemplate({ body_template: template.subject_template }, data) : data.title || 'Notificación',
    message: processedContent,
    channels: [template.template_type],
    metadata: {
      template_id: templateId,
      template_name: template.name,
      original_data: data
    }
  };

  return await sendNotification(supabaseUrl, serviceKey, userId, notificationData);
}

// Configurar canal de notificación
async function setupNotificationChannel(supabaseUrl: string, serviceKey: string, userId: string, config: any) {
  const { channel_type, channel_data, priority = 1, enabled = true } = config;

  // Validar configuración del canal
  const validation = validateChannelConfig(channel_type, channel_data);
  if (!validation.valid) {
    throw new Error(`Configuración inválida para canal ${channel_type}: ${validation.error}`);
  }

  // Crear o actualizar canal
  const channelConfig = {
    user_id: userId,
    channel_type,
    channel_config: channel_data,
    is_enabled: enabled,
    priority
  };

  // Verificar si el canal ya existe
  const existingResponse = await fetch(
    `${supabaseUrl}/rest/v1/notification_channels?user_id=eq.${userId}&channel_type=eq.${channel_type}&select=id`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    }
  );

  const existing = await existingResponse.json();

  if (existing.length > 0) {
    // Actualizar canal existente
    await fetch(`${supabaseUrl}/rest/v1/notification_channels?id=eq.${existing[0].id}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        channel_config: channel_data,
        is_enabled: enabled,
        priority,
        updated_at: new Date().toISOString()
      })
    });

    return {
      action: 'updated',
      channel_id: existing[0].id,
      channel_type,
      success: true
    };
  } else {
    // Crear nuevo canal
    const createResponse = await fetch(`${supabaseUrl}/rest/v1/notification_channels`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(channelConfig)
    });

    const created = await createResponse.json();

    return {
      action: 'created',
      channel_id: created[0]?.id,
      channel_type,
      success: true
    };
  }
}

// Actualizar canal de notificación
async function updateNotificationChannel(supabaseUrl: string, serviceKey: string, userId: string, config: any) {
  return await setupNotificationChannel(supabaseUrl, serviceKey, userId, config);
}

// Probar canal de notificación
async function testNotificationChannel(supabaseUrl: string, serviceKey: string, userId: string, config: any) {
  const { channel_type } = config;

  // Enviar mensaje de prueba según el canal
  const testMessage = {
    title: '🧪 Prueba de Canal',
    message: `Esta es una prueba del canal ${channel_type}. Si recibes este mensaje, la configuración es correcta.`,
    type: 'test',
    metadata: {
      is_test: true,
      test_timestamp: new Date().toISOString()
    }
  };

  // Temporariamente configurar canal de prueba
  const tempConfig = {
    ...config,
    enabled: true
  };

  const result = await sendNotification(supabaseUrl, serviceKey, userId, {
    ...testMessage,
    channels: [channel_type]
  });

  return {
    channel_type,
    test_sent: result.channels_delivered > 0,
    delivery_result: result.delivery_results[0],
    test_message: testMessage
  };
}

// Obtener preferencias de notificación
async function getNotificationPreferences(supabaseUrl: string, serviceKey: string, userId: string) {
  // Obtener preferencias de usuario
  const preferencesResponse = await fetch(
    `${supabaseUrl}/rest/v1/user_alert_preferences?user_id=eq.${userId}&select=*`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    }
  );

  const preferences = await preferencesResponse.json();

  // Obtener canales configurados
  const channelsResponse = await fetch(
    `${supabaseUrl}/rest/v1/notification_channels?user_id=eq.${userId}&select=*`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    }
  );

  const channels = await channelsResponse.json();

  // Obtener configuración de silenciado
  const silenceResponse = await fetch(
    `${supabaseUrl}/rest/v1/notification_silence?user_id=eq.${userId}&select=*`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    }
  );

  const silence = await silenceResponse.json();

  return {
    user_id: userId,
    preferences: preferences,
    channels: channels,
    silence_settings: silence,
    last_updated: new Date().toISOString()
  };
}

// Actualizar preferencias de notificación
async function updateNotificationPreferences(supabaseUrl: string, serviceKey: string, userId: string, preferencesData: any) {
  const { alert_type_preferences, global_preferences, silence_settings } = preferencesData;

  const results = [];

  // Actualizar preferencias por tipo de alerta
  if (alert_type_preferences) {
    for (const preference of alert_type_preferences) {
      const response = await fetch(
        `${supabaseUrl}/rest/v1/user_alert_preferences?user_id=eq.${userId}&alert_type_id=eq.${preference.alert_type_id}`,
        {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            channels: preference.channels,
            enabled: preference.enabled,
            thresholds: preference.thresholds,
            quiet_hours_start: preference.quiet_hours_start,
            quiet_hours_end: preference.quiet_hours_end,
            timezone: preference.timezone,
            priority_override: preference.priority_override,
            updated_at: new Date().toISOString()
          })
        }
      );

      results.push({
        type: 'alert_preference',
        alert_type_id: preference.alert_type_id,
        success: response.ok
      });
    }
  }

  // Actualizar configuración de silenciado
  if (silence_settings) {
    const silenceData = {
      user_id: userId,
      enabled: silence_settings.enabled,
      start_time: silence_settings.start_time,
      end_time: silence_settings.end_time,
      days_of_week: silence_settings.days_of_week,
      timezone: silence_settings.timezone,
      exclude_channels: silence_settings.exclude_channels
    };

    // Verificar si existe configuración de silencio
    const existingResponse = await fetch(
      `${supabaseUrl}/rest/v1/notification_silence?user_id=eq.${userId}&select=id`,
      {
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey
        }
      }
    );

    const existing = await existingResponse.json();

    if (existing.length > 0) {
      // Actualizar
      await fetch(`${supabaseUrl}/rest/v1/notification_silence?id=eq.${existing[0].id}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(silenceData)
      });
    } else {
      // Crear
      await fetch(`${supabaseUrl}/rest/v1/notification_silence`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(silenceData)
      });
    }

    results.push({
      type: 'silence_settings',
      success: true
    });
  }

  return {
    user_id: userId,
    preferences_updated: results.filter(r => r.success).length,
    results: results,
    updated_at: new Date().toISOString()
  };
}

// Enviar notificaciones masivas
async function sendBulkNotifications(supabaseUrl: string, serviceKey: string, bulkData: any) {
  const { 
    target_criteria, 
    message_template, 
    channels = ['push'], 
    schedule_time,
    batch_size = 100 
  } = bulkData;

  // Obtener usuarios objetivo
  let targetUsersQuery = `${supabaseUrl}/rest/v1/profiles?select=user_id,email`;
  
  if (target_criteria.roles) {
    targetUsersQuery += `&role=in.(${target_criteria.roles.join(',')})`;
  }
  
  if (target_criteria.locations) {
    targetUsersQuery += `&location=in.(${target_criteria.locations.join(',')})`;
  }

  const usersResponse = await fetch(targetUsersQuery, {
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey
    }
  });

  const users = await usersResponse.json();
  const totalUsers = users.length;
  const results = [];

  // Procesar en lotes
  for (let i = 0; i < users.length; i += batch_size) {
    const batch = users.slice(i, i + batch_size);
    const batchPromises = batch.map(user => 
      sendNotification(supabaseUrl, serviceKey, user.user_id, message_template)
    );

    const batchResults = await Promise.allSettled(batchPromises);
    
    batchResults.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        results.push({
          user_id: batch[index].user_id,
          success: true,
          notification_id: result.value.notification_id
        });
      } else {
        results.push({
          user_id: batch[index].user_id,
          success: false,
          error: result.reason.message
        });
      }
    });
  }

  return {
    total_users: totalUsers,
    successful_deliveries: results.filter(r => r.success).length,
    failed_deliveries: results.filter(r => !r.success).length,
    results: results,
    sent_at: new Date().toISOString()
  };
}

// Obtener estado de entrega
async function getDeliveryStatus(supabaseUrl: string, serviceKey: string, messageIds: string[]) {
  const statusResults = [];

  for (const messageId of messageIds) {
    const response = await fetch(
      `${supabaseUrl}/rest/v1/notification_delivery_log?message_id=eq.${messageId}&select=*`,
      {
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey
        }
      }
    );

    const logs = await response.json();
    
    if (logs.length > 0) {
      statusResults.push({
        message_id: messageId,
        status: logs[0].delivery_status,
        channels: logs.map(log => ({
          channel: log.channel_type,
          status: log.delivery_status,
          delivered_at: log.delivered_at,
          error: log.error_message
        }))
      });
    } else {
      statusResults.push({
        message_id: messageId,
        status: 'not_found'
      });
    }
  }

  return {
    messages_checked: messageIds.length,
    statuses: statusResults
  };
}

// Programar notificación
async function scheduleNotification(supabaseUrl: string, serviceKey: string, userId: string, notificationData: any) {
  const { schedule_time, notification_data, recurring } = notificationData;

  const scheduledNotification = {
    user_id: userId,
    notification_data: notification_data,
    scheduled_time: schedule_time,
    status: 'scheduled',
    recurring_pattern: recurring || null,
    created_at: new Date().toISOString()
  };

  // En un sistema real, esto se guardaría en una tabla de trabajos programados
  // Por ahora, simulamos la programación
  console.log('Notificación programada:', scheduledNotification);

  return {
    notification_id: generateNotificationId(),
    user_id: userId,
    scheduled_time: schedule_time,
    status: 'scheduled',
    recurring: recurring || false,
    created_at: new Date().toISOString()
  };
}

// Gestionar silenciado de notificaciones
async function manageNotificationSilence(supabaseUrl: string, serviceKey: string, userId: string, silenceData: any) {
  const { 
    enable, 
    duration_minutes, 
    specific_channels, 
    reason 
  } = silenceData;

  const silenceUntil = enable ? 
    new Date(Date.now() + duration_minutes * 60 * 1000).toISOString() : 
    null;

  const silenceRecord = {
    user_id: userId,
    enabled: enable,
    silence_until: silenceUntil,
    excluded_channels: specific_channels || [],
    reason: reason,
    created_at: new Date().toISOString()
  };

  // Guardar configuración de silencio
  const response = await fetch(`${supabaseUrl}/rest/v1/notification_silence`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(silenceRecord)
  });

  return {
    user_id: userId,
    silence_enabled: enable,
    silence_until: silenceUntil,
    excluded_channels: specific_channels || [],
    reason: reason,
    updated_at: new Date().toISOString()
  };
}

// Funciones de entrega por canal

async function deliverPushNotification(userId: string, data: any) {
  // Simular entrega push
  console.log(`[PUSH] Enviando push a usuario ${userId}:`, data);
  
  return {
    success: true,
    message_id: `push_${Date.now()}_${userId}`,
    delivered_at: new Date().toISOString()
  };
}

async function deliverEmailNotification(userId: string, data: any) {
  // Simular entrega email
  console.log(`[EMAIL] Enviando email a usuario ${userId}:`, data);
  
  return {
    success: true,
    message_id: `email_${Date.now()}_${userId}`,
    delivered_at: new Date().toISOString()
  };
}

async function deliverSMSNotification(userId: string, data: any) {
  // Simular entrega SMS
  console.log(`[SMS] Enviando SMS a usuario ${userId}:`, data);
  
  return {
    success: true,
    message_id: `sms_${Date.now()}_${userId}`,
    delivered_at: new Date().toISOString()
  };
}

async function deliverWebhookNotification(userId: string, data: any) {
  // Simular entrega webhook
  console.log(`[WEBHOOK] Enviando webhook para usuario ${userId}:`, data);
  
  return {
    success: true,
    message_id: `webhook_${Date.now()}_${userId}`,
    delivered_at: new Date().toISOString()
  };
}

async function deliverDiscordNotification(userId: string, data: any) {
  // Simular entrega Discord
  console.log(`[DISCORD] Enviando notificación Discord para usuario ${userId}:`, data);
  
  return {
    success: true,
    message_id: `discord_${Date.now()}_${userId}`,
    delivered_at: new Date().toISOString()
  };
}

async function deliverSlackNotification(userId: string, data: any) {
  // Simular entrega Slack
  console.log(`[SLACK] Enviando notificación Slack para usuario ${userId}:`, data);
  
  return {
    success: true,
    message_id: `slack_${Date.now()}_${userId}`,
    delivered_at: new Date().toISOString()
  };
}

async function deliverWhatsAppNotification(userId: string, data: any) {
  // Simular entrega WhatsApp
  console.log(`[WHATSAPP] Enviando WhatsApp a usuario ${userId}:`, data);
  
  return {
    success: true,
    message_id: `whatsapp_${Date.now()}_${userId}`,
    delivered_at: new Date().toISOString()
  };
}

// Funciones auxiliares

function filterChannelsByPreferences(channels: string[], preferences: any, urgent: boolean): string[] {
  return channels.filter(channel => {
    // Verificar si el canal está habilitado
    const channelEnabled = preferences.channels?.find((c: any) => 
      c.channel_type === channel && c.is_enabled
    );
    
    if (!channelEnabled) return false;

    // Verificar horarios de silencio para notificaciones no urgentes
    if (!urgent && isInSilencePeriod(preferences.silence_settings)) {
      // Excepto para canales excluidos del silencio
      return !preferences.silence_settings?.exclude_channels?.includes(channel);
    }

    return true;
  });
}

function isInSilencePeriod(silenceSettings: any): boolean {
  if (!silenceSettings?.enabled || !silenceSettings.silence_until) {
    return false;
  }

  const now = new Date();
  const silenceUntil = new Date(silenceSettings.silence_until);
  
  return now < silenceUntil;
}

function validateChannelConfig(channelType: string, channelData: any): { valid: boolean; error?: string } {
  switch (channelType) {
    case 'push':
      if (!channelData.push_token) {
        return { valid: false, error: 'Token push requerido' };
      }
      break;
    
    case 'email':
      if (!channelData.email || !isValidEmail(channelData.email)) {
        return { valid: false, error: 'Email válido requerido' };
      }
      break;
    
    case 'sms':
      if (!channelData.phone || !isValidPhone(channelData.phone)) {
        return { valid: false, error: 'Número de teléfono válido requerido' };
      }
      break;
    
    case 'webhook':
      if (!channelData.url || !isValidURL(channelData.url)) {
        return { valid: false, error: 'URL webhook válida requerida' };
      }
      break;
    
    case 'discord':
      if (!channelData.webhook_url && !channelData.bot_token) {
        return { valid: false, error: 'URL de webhook o token de bot requerido para Discord' };
      }
      break;
    
    case 'slack':
      if (!channelData.webhook_url && !channelData.bot_token) {
        return { valid: false, error: 'URL de webhook o token de bot requerido para Slack' };
      }
      break;
  }

  return { valid: true };
}

function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

function isValidPhone(phone: string): boolean {
  const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
  return phoneRegex.test(phone.replace(/\s+/g, ''));
}

function isValidURL(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

function processTemplate(template: any, data: any): string {
  let content = template.body_template || '';
  
  // Reemplazar variables en el formato {{variable}}
  Object.keys(data).forEach(key => {
    const regex = new RegExp(`{{${key}}}`, 'g');
    content = content.replace(regex, data[key] || '');
  });

  return content;
}

async function logNotificationDelivery(supabaseUrl: string, serviceKey: string, userId: string, channel: string, result: any, notificationData: any) {
  const logEntry = {
    user_id: userId,
    channel_type: channel,
    message_id: result.message_id,
    delivery_status: result.success ? 'delivered' : 'failed',
    delivered_at: result.delivery_time,
    error_message: result.error,
    notification_data: notificationData
  };

  // En un sistema real, esto se guardaría en una tabla de logs
  console.log('Log de entrega:', logEntry);
}

function generateNotificationId(): string {
  return `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}