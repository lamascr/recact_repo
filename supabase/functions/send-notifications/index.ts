// Edge Function: send-notifications
// Gestiona el envío de notificaciones por múltiples canales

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
      type, 
      alert_id, 
      user_id, 
      channels = ['push'], 
      template_data = {},
      priority = 'medium'
    } = await req.json();

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    let result = {};

    switch (type) {
      case 'alert_notification':
        result = await sendAlertNotification(supabaseUrl, supabaseServiceKey, alert_id, channels);
        break;
      
      case 'email_digest':
        result = await sendEmailDigest(supabaseUrl, supabaseServiceKey, user_id, template_data);
        break;
      
      case 'push_notification':
        result = await sendPushNotification(supabaseUrl, supabaseServiceKey, alert_id, template_data);
        break;
      
      case 'webhook_notification':
        result = await sendWebhookNotification(supabaseUrl, supabaseServiceKey, alert_id, template_data);
        break;
      
      case 'bulk_notification':
        result = await sendBulkNotification(supabaseUrl, supabaseServiceKey, template_data);
        break;
      
      default:
        throw new Error(`Tipo de notificación no válido: ${type}`);
    }

    return new Response(JSON.stringify({ success: true, data: result }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Error enviando notificaciones:', error);
    
    return new Response(JSON.stringify({
      error: {
        code: 'NOTIFICATION_ERROR',
        message: error.message
      }
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

// Enviar notificación de alerta
async function sendAlertNotification(supabaseUrl: string, serviceKey: string, alertId: string, channels: string[]) {
  // Obtener datos de la alerta
  const alertResponse = await fetch(`${supabaseUrl}/rest/v1/alerts?id=eq.${alertId}&select=*,product:products(name,sku)`, {
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey
    }
  });

  const alerts = await alertResponse.json();
  if (alerts.length === 0) {
    throw new Error('Alerta no encontrada');
  }

  const alert = alerts[0];
  const notificationResults = [];

  // Enviar por cada canal especificado
  for (const channel of channels) {
    let result;
    
    switch (channel) {
      case 'push':
        result = await sendPushNotification(supabaseUrl, serviceKey, alertId, {
          title: alert.title,
          body: alert.message,
          alert_type: alert.alert_type,
          priority: alert.priority,
          product_name: alert.product?.name,
          product_sku: alert.product?.sku
        });
        break;
      
      case 'email':
        result = await sendEmailNotification(supabaseUrl, serviceKey, alert, channel);
        break;
      
      case 'sms':
        result = await sendSMSNotification(supabaseUrl, serviceKey, alert, channel);
        break;
      
      case 'webhook':
        result = await sendWebhookNotification(supabaseUrl, serviceKey, alertId, {
          alert_data: alert,
          channel: 'webhook'
        });
        break;
      
      case 'discord':
        result = await sendDiscordNotification(supabaseUrl, serviceKey, alert, channel);
        break;
      
      case 'slack':
        result = await sendSlackNotification(supabaseUrl, serviceKey, alert, channel);
        break;
    }
    
    notificationResults.push({
      channel,
      success: result.success,
      message_id: result.message_id,
      error: result.error
    });
  }

  return {
    alert_id: alertId,
    channels_sent: channels.length,
    results: notificationResults,
    sent_at: new Date().toISOString()
  };
}

// Enviar digest por email
async function sendEmailDigest(supabaseUrl: string, serviceKey: string, userId: string, templateData: any) {
  // Obtener resumen de alertas del día
  const summaryResponse = await fetch(`${supabaseUrl}/rest/v1/rpc/send_daily_alert_summary`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({})
  });

  const summaries = await summaryResponse.json();
  const userSummary = summaries.find((s: any) => s.user_id === userId);

  if (!userSummary) {
    return { message: 'No hay resumen disponible para el usuario' };
  }

  // Obtener configuración del usuario
  const userResponse = await fetch(`${supabaseUrl}/rest/v1/profiles?user_id=eq.${userId}&select=*`, {
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey
    }
  });

  const users = await userResponse.json();
  if (users.length === 0) {
    throw new Error('Usuario no encontrado');
  }

  const user = users[0];
  const userEmail = user.email;

  // Generar HTML del email
  const emailHtml = generateDigestEmailHTML(userSummary, templateData);

  // Aquí se integraría con un servicio de email como SendGrid, Resend, etc.
  // Por ahora simulamos el envío
  const emailSent = await simulateEmailSend(userEmail, emailHtml, 'Resumen Diario de Alertas');

  return {
    user_id: userId,
    email: userEmail,
    digest_sent: emailSent,
    total_alerts: userSummary.total_alerts,
    critical_alerts: userSummary.critical_alerts,
    sent_at: new Date().toISOString()
  };
}

// Enviar notificación push
async function sendPushNotification(supabaseUrl: string, serviceKey: string, alertId: string, data: any) {
  // Obtener configuración de push del usuario
  const channelsResponse = await fetch(`${supabaseUrl}/rest/v1/notification_channels?channel_type=eq.push&is_enabled=eq.true&select=*`, {
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey
    }
  });

  const channels = await channelsResponse.json();
  
  // Obtener tokens push de los usuarios relevantes
  const pushTokens = channels
    .filter((channel: any) => channel.channel_config?.push_token)
    .map((channel: any) => ({
      token: channel.channel_config.push_token,
      user_id: channel.user_id
    }));

  if (pushTokens.length === 0) {
    return { success: false, message: 'No hay tokens push disponibles' };
  }

  // Aquí se integraría con Firebase Cloud Messaging o similar
  const pushResult = await simulatePushSend(pushTokens, data);

  return {
    success: pushResult.success,
    tokens_sent: pushTokens.length,
    message_id: pushResult.message_id,
    error: pushResult.error
  };
}

// Enviar notificación webhook
async function sendWebhookNotification(supabaseUrl: string, serviceKey: string, alertId: string, data: any) {
  // Obtener URLs de webhook configuradas
  const webhookResponse = await fetch(`${supabaseUrl}/rest/v1/notification_channels?channel_type=eq.webhook&is_enabled=eq.true&select=*`, {
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey
    }
  });

  const webhooks = await webhookResponse.json();
  const results = [];

  for (const webhook of webhooks) {
    try {
      const webhookUrl = webhook.channel_config?.url;
      if (!webhookUrl) continue;

      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'ValveTech-AlertSystem/1.0'
        },
        body: JSON.stringify({
          alert_id: alertId,
          timestamp: new Date().toISOString(),
          ...data
        })
      });

      results.push({
        url: webhookUrl,
        success: response.ok,
        status: response.status,
        response: response.statusText
      });
    } catch (error) {
      results.push({
        url: webhook.channel_config?.url,
        success: false,
        error: error.message
      });
    }
  }

  return {
    webhooks_sent: results.length,
    results: results
  };
}

// Enviar notificación masiva
async function sendBulkNotification(supabaseUrl: string, serviceKey: string, templateData: any) {
  // Obtener todas las alertas activas no resueltas
  const alertsResponse = await fetch(`${supabaseUrl}/rest/v1/alerts?is_resolved=eq.false&select=*`, {
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey
    }
  });

  const alerts = await alertsResponse.json();
  const sentCount = alerts.length;

  // Enviar notificaciones para cada alerta
  for (const alert of alerts) {
    await sendAlertNotification(supabaseUrl, serviceKey, alert.id, ['push', 'email']);
  }

  return {
    bulk_notifications_sent: sentCount,
    sent_at: new Date().toISOString()
  };
}

// Funciones auxiliares para diferentes canales

async function sendEmailNotification(supabaseUrl: string, serviceKey: string, alert: any, channel: string) {
  // Simulación de envío de email
  return {
    success: true,
    message_id: `email_${alert.id}_${Date.now()}`,
    channel: 'email'
  };
}

async function sendSMSNotification(supabaseUrl: string, serviceKey: string, alert: any, channel: string) {
  // Simulación de envío de SMS
  return {
    success: true,
    message_id: `sms_${alert.id}_${Date.now()}`,
    channel: 'sms'
  };
}

async function sendDiscordNotification(supabaseUrl: string, serviceKey: string, alert: any, channel: string) {
  // Simulación de envío a Discord
  return {
    success: true,
    message_id: `discord_${alert.id}_${Date.now()}`,
    channel: 'discord'
  };
}

async function sendSlackNotification(supabaseUrl: string, serviceKey: string, alert: any, channel: string) {
  // Simulación de envío a Slack
  return {
    success: true,
    message_id: `slack_${alert.id}_${Date.now()}`,
    channel: 'slack'
  };
}

// Funciones de simulación para desarrollo
async function simulateEmailSend(email: string, html: string, subject: string) {
  console.log(`[EMAIL SIMULATION] Sending email to: ${email}`);
  console.log(`Subject: ${subject}`);
  console.log(`HTML length: ${html.length} characters`);
  
  return {
    success: true,
    message_id: `email_${Date.now()}`,
    recipient: email
  };
}

async function simulatePushSend(tokens: any[], data: any) {
  console.log(`[PUSH SIMULATION] Sending push notification to ${tokens.length} tokens`);
  console.log('Data:', JSON.stringify(data, null, 2));
  
  return {
    success: true,
    message_id: `push_${Date.now()}`,
    tokens_sent: tokens.length
  };
}

// Generar HTML para email digest
function generateDigestEmailHTML(summary: any, templateData: any): string {
  const { total_alerts, critical_alerts, summary_html } = summary;
  
  return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .header { background-color: #3B82F6; color: white; padding: 20px; text-align: center; }
            .content { padding: 20px; }
            .stats { background-color: #F3F4F6; padding: 15px; border-radius: 8px; margin: 20px 0; }
            .alert { background-color: #FEF2F2; border-left: 4px solid #EF4444; padding: 10px; margin: 10px 0; }
            .footer { background-color: #F9FAFB; padding: 20px; text-align: center; color: #6B7280; }
        </style>
    </head>
    <body>
        <div class="header">
            <h1>🔔 Resumen Diario de Alertas</h1>
            <p>${new Date().toLocaleDateString('es-ES', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
            })}</p>
        </div>
        
        <div class="content">
            <div class="stats">
                <h3>📊 Estadísticas del Día</h3>
                <p><strong>Total de alertas:</strong> ${total_alerts}</p>
                <p><strong>Alertas críticas:</strong> <span style="color: #EF4444;">${critical_alerts}</span></p>
                <p><strong>Alertas resueltas:</strong> ${total_alerts - critical_alerts}</p>
            </div>
            
            ${summary_html || '<p>No hay alertas para mostrar.</p>'}
        </div>
        
        <div class="footer">
            <p>Sistema de Alertas ValveTech Pro</p>
            <p>Este es un mensaje automático, por favor no respondas a este email.</p>
        </div>
    </body>
    </html>
  `;
}