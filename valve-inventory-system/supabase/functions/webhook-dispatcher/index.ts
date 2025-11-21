// Webhook Dispatcher Edge Function - Manejo avanzado de webhooks
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-webhook-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Max-Age': '86400',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { event, data, timestamp } = await req.json();
    
    // Validar formato del evento
    if (!event || !data) {
      return new Response(JSON.stringify({
        error: { code: 'INVALID_EVENT', message: 'Event and data are required' }
      }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    console.log(`Processing webhook event: ${event}`);

    // Buscar endpoints suscritos a este evento
    const subscribedEndpoints = await getWebhookSubscriptions(event);
    
    if (subscribedEndpoints.length === 0) {
      console.log(`No endpoints subscribed to event: ${event}`);
      return new Response(JSON.stringify({
        message: `No subscribers for event: ${event}`
      }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Procesar cada endpoint
    const results = await Promise.allSettled(
      subscribedEndpoints.map(endpoint => 
        sendWebhook(endpoint, event, data, timestamp)
      )
    );

    // Analizar resultados
    const successful = results.filter(r => r.status === 'fulfilled').length;
    const failed = results.filter(r => r.status === 'rejected').length;

    // Log del dispatch
    await logWebhookDispatch(event, data, results);

    // Retries para webhooks fallidos
    if (failed > 0) {
      await scheduleRetries(subscribedEndpoints, event, data, results);
    }

    return new Response(JSON.stringify({
      message: 'Webhook dispatch completed',
      event,
      total_endpoints: subscribedEndpoints.length,
      successful,
      failed,
      timestamp: new Date().toISOString()
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Webhook dispatcher error:', error);
    return new Response(JSON.stringify({
      error: {
        code: 'DISPATCHER_ERROR',
        message: 'Webhook dispatcher failed',
        details: error.message
      }
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

async function getWebhookSubscriptions(event: string) {
  // Simular consulta de base de datos
  // En producción, consultar webhook_subscriptions table
  return [
    {
      id: 'wh_001',
      name: 'ERP Inventory Sync',
      url: 'https://erp.company.com/webhooks/inventory',
      secret: 'wh_sec_abc123',
      events: ['stock_update', 'product_change'],
      status: 'active',
      retry_count: 0,
      max_retries: 3
    },
    {
      id: 'wh_002',
      name: 'Mobile App Notifications',
      url: 'https://mobile.company.com/webhooks/notifications',
      secret: 'wh_sec_def456',
      events: ['order_created', 'order_updated'],
      status: 'active',
      retry_count: 0,
      max_retries: 3
    },
    {
      id: 'wh_003',
      name: 'Analytics Service',
      url: 'https://analytics.company.com/webhooks/events',
      secret: 'wh_sec_ghi789',
      events: ['*'], // Wildcard - todos los eventos
      status: 'active',
      retry_count: 0,
      max_retries: 5
    }
  ].filter(endpoint => 
    endpoint.status === 'active' && 
    (endpoint.events.includes('*') || endpoint.events.includes(event))
  );
}

async function sendWebhook(endpoint: any, event: string, data: any, timestamp: string) {
  const payload = {
    id: `wh_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    type: event,
    data,
    timestamp,
    created_at: new Date().toISOString(),
    source: 'valve-inventory-api'
  };

  // Generar firma HMAC para verificación
  const signature = await generateWebhookSignature(JSON.stringify(payload), endpoint.secret);

  const headers = {
    'Content-Type': 'application/json',
    'X-Webhook-Signature': signature,
    'X-Webhook-Event': event,
    'X-Webhook-ID': payload.id,
    'User-Agent': 'ValveInventory-Webhook/1.0'
  };

  console.log(`Sending webhook to ${endpoint.url} for event ${event}`);

  const response = await fetch(endpoint.url, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  console.log(`Webhook sent successfully to ${endpoint.url}`);

  // Log exitoso
  await logWebhookDelivery(endpoint.id, 'success', response.status, null);

  return {
    endpoint_id: endpoint.id,
    status: 'success',
    response_status: response.status,
    timestamp: new Date().toISOString()
  };
}

async function generateWebhookSignature(payload: string, secret: string): Promise<string> {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(secret);
  const messageData = encoder.encode(payload);

  // Import key for HMAC
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  // Generate signature
  const signature = await crypto.subtle.sign('HMAC', cryptoKey, messageData);
  
  // Convert to hex string
  const hashArray = Array.from(new Uint8Array(signature));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  
  return `sha256=${hashHex}`;
}

async function logWebhookDispatch(event: string, data: any, results: any[]) {
  // En producción, insertar en api_usage_logs o webhook_logs table
  console.log('Webhook dispatch logged:', {
    event,
    timestamp: new Date().toISOString(),
    total_attempts: results.length,
    successful: results.filter(r => r.status === 'fulfilled').length,
    failed: results.filter(r => r.status === 'rejected').length,
    data_summary: {
      keys: Object.keys(data).length,
      has_errors: 'error' in data
    }
  });
}

async function logWebhookDelivery(endpointId: string, status: string, responseStatus: number, error: string | null) {
  // En producción, insertar en webhook_delivery_logs table
  console.log('Webhook delivery logged:', {
    endpoint_id: endpointId,
    status,
    response_status: responseStatus,
    error,
    timestamp: new Date().toISOString()
  });
}

async function scheduleRetries(subscribedEndpoints: any[], event: string, data: any, results: any[]) {
  const failedEndpoints = subscribedEndpoints.filter((_, index) => 
    results[index].status === 'rejected'
  );

  if (failedEndpoints.length === 0) return;

  console.log(`Scheduling retries for ${failedEndpoints.length} failed webhooks`);

  // Programar reintentos con exponential backoff
  for (let i = 0; i < failedEndpoints.length; i++) {
    const endpoint = failedEndpoints[i];
    const delay = Math.pow(2, i) * 1000; // 1s, 2s, 4s, 8s...
    
    setTimeout(async () => {
      await retryWebhook(endpoint, event, data, 1);
    }, delay);
  }
}

async function retryWebhook(endpoint: any, event: string, data: any, attempt: number) {
  if (attempt > endpoint.max_retries) {
    console.log(`Max retries reached for endpoint ${endpoint.id}`);
    await logWebhookDelivery(endpoint.id, 'failed', 0, 'Max retries exceeded');
    return;
  }

  try {
    console.log(`Retrying webhook ${endpoint.id} (attempt ${attempt + 1})`);
    
    const result = await sendWebhook(endpoint, event, data, new Date().toISOString());
    
    // Si el retry es exitoso, no hacer más nada
    if (result.status === 'success') {
      console.log(`Retry successful for endpoint ${endpoint.id}`);
      return;
    }
    
  } catch (error) {
    console.log(`Retry failed for endpoint ${endpoint.id}:`, error.message);
    
    // Programar siguiente retry
    setTimeout(() => {
      retryWebhook(endpoint, event, data, attempt + 1);
    }, Math.pow(2, attempt) * 5000); // 5s, 10s, 20s...
  }
}

// Función para verificar firma de webhook (cuando recibimos callbacks)
export async function verifyWebhookSignature(body: string, signature: string, secret: string): Promise<boolean> {
  const expectedSignature = await generateWebhookSignature(body, secret);
  return signature === expectedSignature;
}

// Función para testing de webhooks
export async function testWebhook(endpointId: string) {
  const endpoint = await getWebhookEndpoint(endpointId);
  if (!endpoint) {
    throw new Error('Endpoint not found');
  }

  const testData = {
    test: true,
    message: 'This is a test webhook',
    timestamp: new Date().toISOString()
  };

  const result = await sendWebhook(endpoint, 'test_event', testData, new Date().toISOString());
  return result;
}

async function getWebhookEndpoint(endpointId: string) {
  // Simular consulta de base de datos
  const endpoints = await getWebhookSubscriptions('test_event');
  return endpoints.find(ep => ep.id === endpointId);
}

// Función para configuración dinámica de endpoints
export async function configureWebhookEndpoint(config: {
  name: string;
  url: string;
  events: string[];
  secret?: string;
  max_retries?: number;
}) {
  const webhook = {
    id: `wh_${Date.now()}`,
    name: config.name,
    url: config.url,
    events: config.events,
    secret: config.secret || `wh_sec_${Math.random().toString(36).substring(2, 15)}`,
    status: 'active',
    retry_count: 0,
    max_retries: config.max_retries || 3,
    created_at: new Date().toISOString()
  };

  // En producción, insertar en webhook_subscriptions table
  console.log('Webhook endpoint configured:', webhook);

  return webhook;
}