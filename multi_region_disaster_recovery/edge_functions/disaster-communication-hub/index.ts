import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

// Edge Function: disaster-communication-hub
// Gestiona la comunicación durante crisis y desastres

interface CommunicationEvent {
  id: string;
  timestamp: string;
  event_type: 'disaster_detected' | 'failover_initiated' | 'failover_completed' | 'failover_failed' | 'system_recovered' | 'rollback_completed';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  message: string;
  affected_regions: string[];
  affected_services: string[];
  estimated_resolution?: string;
  plan_id?: string;
  channels: CommunicationChannel[];
  stakeholders: Stakeholder[];
  metadata: Record<string, any>;
}

interface CommunicationChannel {
  type: 'email' | 'sms' | 'slack' | 'teams' | 'phone' | 'status_page' | 'webhook';
  enabled: boolean;
  priority: number;
  config: Record<string, any>;
}

interface Stakeholder {
  id: string;
  name: string;
  role: string;
  email: string;
  phone?: string;
  slack_user?: string;
  teams_user?: string;
  escalation_level: number;
  notification_preferences: {
    email: boolean;
    sms: boolean;
    slack: boolean;
    phone: boolean;
  };
  timezone: string;
}

interface MessageTemplate {
  id: string;
  event_type: string;
  channel: string;
  subject?: string;
  content: string;
  variables: string[];
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
  'Access-Control-Max-Age': '86400',
  'Access-Control-Allow-Credentials': 'false'
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const path = url.pathname;

    switch (req.method) {
      case 'POST':
        if (path.endsWith('/send')) {
          return await handleSendNotification(req);
        } else if (path.endsWith('/escalate')) {
          return await handleEscalate(req);
        } else if (path.endsWith('/status')) {
          return await handleUpdateStatus(req);
        } else if (path.endsWith('/acknowledge')) {
          return await handleAcknowledge(req);
        } else {
          return await handleDefaultAction(req);
        }

      case 'GET':
        if (path.endsWith('/active-events')) {
          return await handleGetActiveEvents();
        } else if (path.endsWith('/event-history')) {
          return await handleGetEventHistory();
        } else if (path.endsWith('/stakeholders')) {
          return await handleGetStakeholders();
        } else if (path.endsWith('/templates')) {
          return await handleGetTemplates();
        } else {
          return await handleGetActiveEvents();
        }

      default:
        return new Response('Method not allowed', { status: 405, headers: corsHeaders });
    }

  } catch (error) {
    console.error('Communication Hub Error:', error);
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error', 
        message: error.message,
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});

async function handleSendNotification(req: Request): Promise<Response> {
  const eventData: CommunicationEvent = await req.json();
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  try {
    // Validar datos del evento
    if (!eventData.event_type || !eventData.message || !eventData.channels) {
      return new Response(
        JSON.stringify({ error: 'Invalid communication event data' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Registrar evento de comunicación
    const eventId = crypto.randomUUID();
    const event = {
      ...eventData,
      id: eventId,
      timestamp: new Date().toISOString()
    };

    await fetch(`${supabaseUrl}/rest/v1/communication_events`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(event)
    });

    // Obtener stakeholders a notificar
    const stakeholders = await getStakeholdersForEvent(event);
    
    // Obtener templates de mensaje
    const templates = await getMessageTemplates(event.event_type);
    
    // Enviar notificaciones por canales
    const notificationResults = await sendNotificationsAcrossChannels(
      event, 
      stakeholders, 
      templates, 
      supabaseUrl, 
      supabaseKey
    );

    // Registrar resultados de notificación
    for (const result of notificationResults) {
      await fetch(`${supabaseUrl}/rest/v1/notification_deliveries`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${supabaseKey}`,
          'apikey': supabaseKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          event_id: eventId,
          channel: result.channel,
          stakeholder_id: result.stakeholder_id,
          status: result.status,
          delivered_at: result.delivered_at,
          error_message: result.error_message,
          metadata: result.metadata
        })
      });
    }

    // Actualizar estado del evento si es necesario
    if (eventData.severity === 'critical') {
      await triggerEscalation(eventId, stakeholders, supabaseUrl, supabaseKey);
    }

    return new Response(
      JSON.stringify({
        status: 'success',
        data: {
          event_id: eventId,
          notifications_sent: notificationResults.length,
          delivery_results: notificationResults,
          channels_used: [...new Set(notificationResults.map(r => r.channel))],
          stakeholders_notified: stakeholders.length
        }
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    console.error('Failed to send notification:', error);
    return new Response(
      JSON.stringify({ 
        error: 'Failed to send notification',
        message: error.message 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
}

async function handleEscalate(req: Request): Promise<Response> {
  const requestData = await req.json();
  const { event_id, escalation_reason, escalation_level } = requestData;
  
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  try {
    // Obtener evento actual
    const eventResponse = await fetch(`${supabaseUrl}/rest/v1/communication_events?id=eq.${event_id}`, {
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey
      }
    });

    const events = await eventResponse.json();
    
    if (events.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Event not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const event = events[0];
    
    // Obtener stakeholders de nivel superior
    const escalatedStakeholders = await getEscalatedStakeholders(event, escalation_level || event.stakeholders.length + 1);
    
    // Enviar notificaciones de escalación
    const escalationTemplate = await getEscalationTemplate(event.event_type);
    const escalationResults = await sendEscalationNotifications(
      event, 
      escalatedStakeholders, 
      escalationTemplate, 
      escalation_reason,
      supabaseUrl, 
      supabaseKey
    );

    // Actualizar evento con información de escalación
    await fetch(`${supabaseUrl}/rest/v1/communication_events?id=eq.${event_id}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        escalated_at: new Date().toISOString(),
        escalation_reason,
        escalated_stakeholders: escalatedStakeholders.map(s => s.id)
      })
    });

    return new Response(
      JSON.stringify({
        status: 'success',
        data: {
          event_id,
          escalated_stakeholders: escalatedStakeholders.length,
          escalation_results: escalationResults,
          next_escalation_level: escalation_level ? escalation_level + 1 : 1
        }
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ 
        error: 'Failed to escalate notification',
        message: error.message 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
}

async function handleUpdateStatus(req: Request): Promise<Response> {
  const requestData = await req.json();
  const { event_id, status, message, next_update } = requestData;
  
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  try {
    // Actualizar estado del evento
    await fetch(`${supabaseUrl}/rest/v1/communication_events?id=eq.${event_id}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        status,
        last_update_message: message,
        next_update_time: next_update,
        updated_at: new Date().toISOString()
      })
    });

    // Enviar actualización a stakeholders
    const eventResponse = await fetch(`${supabaseUrl}/rest/v1/communication_events?id=eq.${event_id}`, {
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey
      }
    });

    const events = await eventResponse.json();
    const event = events[0];
    
    if (event && status !== 'resolved') {
      await sendStatusUpdate(event, message, supabaseUrl, supabaseKey);
    }

    return new Response(
      JSON.stringify({
        status: 'success',
        data: {
          event_id,
          status_updated: true,
          next_update_time: next_update
        }
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ 
        error: 'Failed to update status',
        message: error.message 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
}

async function handleAcknowledge(req: Request): Promise<Response> {
  const requestData = await req.json();
  const { event_id, stakeholder_id, note } = requestData;
  
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  try {
    // Registrar acknowledgement
    await fetch(`${supabaseUrl}/rest/v1/event_acknowledgements`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        event_id,
        stakeholder_id,
        acknowledged_at: new Date().toISOString(),
        note: note || ''
      })
    });

    // Verificar si todos los stakeholders críticos han acknowledge
    const acknowledgements = await fetch(`${supabaseUrl}/rest/v1/event_acknowledgements?event_id=eq.${event_id}`, {
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey
      }
    });

    const ackList = await acknowledgements.json();
    const eventResponse = await fetch(`${supabaseUrl}/rest/v1/communication_events?id=eq.${event_id}`, {
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey
      }
    });

    const events = await eventResponse.json();
    const event = events[0];
    
    const requiredStakeholders = event.stakeholders.filter((s: any) => s.escalation_level <= 2);
    const acknowledgedIds = ackList.map((a: any) => a.stakeholder_id);
    
    const allAcknowledged = requiredStakeholders.every((s: any) => acknowledgedIds.includes(s.id));

    return new Response(
      JSON.stringify({
        status: 'success',
        data: {
          event_id,
          stakeholder_id,
          acknowledged: true,
          all_required_acknowledged: allAcknowledged,
          total_acknowledgements: ackList.length
        }
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ 
        error: 'Failed to acknowledge event',
        message: error.message 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
}

async function handleGetActiveEvents(): Promise<Response> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/communication_events?status=neq.resolved&order=timestamp.desc`, {
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey
      }
    });

    const events = await response.json();

    // Enriquecer eventos con información de acknowledgement
    for (const event of events) {
      const ackResponse = await fetch(`${supabaseUrl}/rest/v1/event_acknowledgements?event_id=eq.${event.id}`, {
        headers: {
          'Authorization': `Bearer ${supabaseKey}`,
          'apikey': supabaseKey
        }
      });

      const acknowledgements = await ackResponse.json();
      event.acknowledgements = acknowledgements;
      event.acknowledged_count = acknowledgements.length;
    }

    return new Response(
      JSON.stringify({
        status: 'success',
        data: events
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ 
        error: 'Failed to get active events',
        message: error.message 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
}

async function handleGetEventHistory(): Promise<Response> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/communication_events?order=timestamp.desc&limit=100`, {
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey
      }
    });

    const events = await response.json();

    return new Response(
      JSON.stringify({
        status: 'success',
        data: {
          total_events: events.length,
          events
        }
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ 
        error: 'Failed to get event history',
        message: error.message 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
}

async function handleGetStakeholders(): Promise<Response> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/communication_stakeholders?order=escalation_level.asc`, {
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey
      }
    });

    const stakeholders = await response.json();

    return new Response(
      JSON.stringify({
        status: 'success',
        data: stakeholders
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ 
        error: 'Failed to get stakeholders',
        message: error.message 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
}

async function handleGetTemplates(): Promise<Response> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/communication_templates`, {
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey
      }
    });

    const templates = await response.json();

    return new Response(
      JSON.stringify({
        status: 'success',
        data: templates
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ 
        error: 'Failed to get templates',
        message: error.message 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
}

async function handleDefaultAction(req: Request): Promise<Response> {
  return new Response(
    JSON.stringify({ 
      message: 'Disaster Communication Hub API',
      endpoints: {
        'POST /send': 'Send notification',
        'POST /escalate': 'Escalate notification',
        'POST /status': 'Update event status',
        'POST /acknowledge': 'Acknowledge event',
        'GET /active-events': 'Get active events',
        'GET /event-history': 'Get event history',
        'GET /stakeholders': 'Get stakeholders',
        'GET /templates': 'Get message templates'
      }
    }),
    {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    }
  );
}

// Helper functions
async function getStakeholdersForEvent(event: CommunicationEvent): Promise<Stakeholder[]> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  try {
    // Determinar qué niveles de stakeholders notificar según severidad
    let maxEscalationLevel = 3; // Por defecto
    
    switch (event.severity) {
      case 'critical':
        maxEscalationLevel = 5;
        break;
      case 'high':
        maxEscalationLevel = 4;
        break;
      case 'medium':
        maxEscalationLevel = 3;
        break;
      case 'low':
        maxEscalationLevel = 2;
        break;
    }

    const response = await fetch(`${supabaseUrl}/rest/v1/communication_stakeholders?escalation_level=lte.${maxEscalationLevel}&order=escalation_level.asc`, {
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey
      }
    });

    return await response.json();
  } catch (error) {
    console.error('Failed to get stakeholders:', error);
    return [];
  }
}

async function getMessageTemplates(eventType: string): Promise<MessageTemplate[]> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/communication_templates?event_type=eq.${eventType}`, {
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey
      }
    });

    return await response.json();
  } catch (error) {
    console.error('Failed to get templates:', error);
    return [];
  }
}

async function sendNotificationsAcrossChannels(
  event: CommunicationEvent, 
  stakeholders: Stakeholder[], 
  templates: MessageTemplate[],
  supabaseUrl: string, 
  supabaseKey: string
): Promise<any[]> {
  const results: any[] = [];

  for (const channel of event.channels) {
    if (!channel.enabled) continue;

    for (const stakeholder of stakeholders) {
      if (!stakeholder.notification_preferences[channel.type] && channel.type !== 'status_page') {
        continue;
      }

      const template = templates.find(t => t.channel === channel.type);
      const message = template ? generateMessageFromTemplate(template, event, stakeholder) : generateDefaultMessage(event, stakeholder, channel.type);

      try {
        const result = await sendMessage(channel, stakeholder, message);
        results.push({
          channel: channel.type,
          stakeholder_id: stakeholder.id,
          status: 'sent',
          delivered_at: new Date().toISOString(),
          metadata: { message_length: message.length }
        });
      } catch (error) {
        results.push({
          channel: channel.type,
          stakeholder_id: stakeholder.id,
          status: 'failed',
          error_message: error.message
        });
      }
    }
  }

  return results;
}

function generateMessageFromTemplate(template: MessageTemplate, event: CommunicationEvent, stakeholder: Stakeholder): string {
  let content = template.content;
  
  // Reemplazar variables
  for (const variable of template.variables) {
    const replacement = getVariableValue(variable, event, stakeholder);
    content = content.replace(new RegExp(`{${variable}}`, 'g'), replacement);
  }
  
  return content;
}

function generateDefaultMessage(event: CommunicationEvent, stakeholder: Stakeholder, channel: string): string {
  const baseMessage = `[${event.severity.toUpperCase()}] ${event.title}\n\n${event.message}`;
  
  if (channel === 'email') {
    return `${baseMessage}\n\nRegiones afectadas: ${event.affected_regions.join(', ')}\nServicios afectados: ${event.affected_services.join(', ')}`;
  }
  
  return baseMessage;
}

function getVariableValue(variable: string, event: CommunicationEvent, stakeholder: Stakeholder): string {
  const variables: Record<string, string> = {
    'stakeholder_name': stakeholder.name,
    'event_title': event.title,
    'event_message': event.message,
    'affected_regions': event.affected_regions.join(', '),
    'affected_services': event.affected_services.join(', '),
    'severity': event.severity,
    'timestamp': new Date(event.timestamp).toLocaleString(),
    'estimated_resolution': event.estimated_resolution || 'TBD'
  };
  
  return variables[variable] || '';
}

async function sendMessage(channel: CommunicationChannel, stakeholder: Stakeholder, message: string): Promise<any> {
  switch (channel.type) {
    case 'email':
      return await sendEmail(stakeholder, message, channel.config);
    case 'sms':
      return await sendSMS(stakeholder, message, channel.config);
    case 'slack':
      return await sendSlackMessage(stakeholder, message, channel.config);
    case 'teams':
      return await sendTeamsMessage(stakeholder, message, channel.config);
    case 'webhook':
      return await sendWebhook(message, channel.config);
    default:
      throw new Error(`Unsupported channel type: ${channel.type}`);
  }
}

async function sendEmail(stakeholder: Stakeholder, message: string, config: any): Promise<any> {
  // Implementar envío de email
  console.log(`Sending email to ${stakeholder.email}: ${message}`);
  return { success: true, message_id: crypto.randomUUID() };
}

async function sendSMS(stakeholder: Stakeholder, message: string, config: any): Promise<any> {
  if (!stakeholder.phone) {
    throw new Error('No phone number available');
  }
  
  console.log(`Sending SMS to ${stakeholder.phone}: ${message}`);
  return { success: true, message_id: crypto.randomUUID() };
}

async function sendSlackMessage(stakeholder: Stakeholder, message: string, config: any): Promise<any> {
  if (!stakeholder.slack_user) {
    throw new Error('No Slack user ID available');
  }
  
  // Aquí se integraría con la API de Slack
  console.log(`Sending Slack message to ${stakeholder.slack_user}: ${message}`);
  return { success: true, message_id: crypto.randomUUID() };
}

async function sendTeamsMessage(stakeholder: Stakeholder, message: string, config: any): Promise<any> {
  if (!stakeholder.teams_user) {
    throw new Error('No Teams user ID available');
  }
  
  console.log(`Sending Teams message to ${stakeholder.teams_user}: ${message}`);
  return { success: true, message_id: crypto.randomUUID() };
}

async function sendWebhook(message: string, config: any): Promise<any> {
  const response = await fetch(config.url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...config.headers
    },
    body: JSON.stringify({
      message,
      timestamp: new Date().toISOString(),
      source: 'disaster_communication_hub'
    })
  });
  
  if (!response.ok) {
    throw new Error(`Webhook failed: ${response.statusText}`);
  }
  
  return { success: true, response: await response.text() };
}

async function triggerEscalation(eventId: string, stakeholders: Stakeholder[], supabaseUrl: string, supabaseKey: string): Promise<void> {
  // Auto-escalar si el evento es crítico y nadie responde
  setTimeout(async () => {
    const acknowledgements = await fetch(`${supabaseUrl}/rest/v1/event_acknowledgements?event_id=eq.${eventId}`, {
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey
      }
    });

    const ackList = await acknowledgements.json();
    
    if (ackList.length === 0) {
      await handleEscalate(new Request(supabaseUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event_id: eventId,
          escalation_reason: 'No acknowledgements received within timeout',
          escalation_level: 3
        })
      }));
    }
  }, 300000); // 5 minutos timeout
}

async function getEscalatedStakeholders(event: CommunicationEvent, level: number): Promise<Stakeholder[]> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  const response = await fetch(`${supabaseUrl}/rest/v1/communication_stakeholders?escalation_level=gte.${level}&order=escalation_level.asc`, {
    headers: {
      'Authorization': `Bearer ${supabaseKey}`,
      'apikey': supabaseKey
    }
  });

  return await response.json();
}

async function getEscalationTemplate(eventType: string): Promise<MessageTemplate | null> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  const response = await fetch(`${supabaseUrl}/rest/v1/communication_templates?event_type=eq.${eventType}&is_escalation=eq.true`, {
    headers: {
      'Authorization': `Bearer ${supabaseKey}`,
      'apikey': supabaseKey
    }
  });

  const templates = await response.json();
  return templates.length > 0 ? templates[0] : null;
}

async function sendEscalationNotifications(
  event: CommunicationEvent, 
  stakeholders: Stakeholder[], 
  template: MessageTemplate | null, 
  reason: string,
  supabaseUrl: string, 
  supabaseKey: string
): Promise<any[]> {
  const escalationMessage = template 
    ? generateMessageFromTemplate(template, event, {} as Stakeholder)
    : `[ESCALATION] ${event.title}\n\nReason: ${reason}\n${event.message}`;

  const results: any[] = [];

  for (const stakeholder of stakeholders) {
    try {
      await sendEmail(stakeholder, escalationMessage, {});
      results.push({ 
        stakeholder_id: stakeholder.id, 
        status: 'escalated',
        delivered_at: new Date().toISOString()
      });
    } catch (error) {
      results.push({ 
        stakeholder_id: stakeholder.id, 
        status: 'escalation_failed',
        error: error.message
      });
    }
  }

  return results;
}

async function sendStatusUpdate(event: CommunicationEvent, message: string, supabaseUrl: string, supabaseKey: string): Promise<void> {
  // Obtener stakeholders que receive status updates
  const stakeholders = await getStakeholdersForEvent(event);
  
  const statusMessage = `[UPDATE] ${event.title}\n\n${message}`;
  
  for (const stakeholder of stakeholders) {
    try {
      await sendEmail(stakeholder, statusMessage, {});
    } catch (error) {
      console.error(`Failed to send status update to ${stakeholder.email}:`, error);
    }
  }
}
