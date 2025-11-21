import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

// Edge Function: disaster-detection-engine
// Detecta automáticamente desastres en múltiples regiones

interface DisasterEvent {
  id: string;
  timestamp: string;
  region: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  event_type: 'database_outage' | 'network_issue' | 'storage_failure' | 'compute_failure' | 'manual_trigger';
  affected_services: string[];
  metrics: Record<string, any>;
  status: 'detected' | 'investigating' | 'confirmed' | 'resolved';
  auto_failover: boolean;
}

interface HealthMetrics {
  region: string;
  timestamp: string;
  services: {
    database: { status: 'healthy' | 'degraded' | 'down'; response_time: number; error_rate: number };
    storage: { status: 'healthy' | 'degraded' | 'down'; latency: number; throughput: number };
    compute: { status: 'healthy' | 'degraded' | 'down'; cpu_usage: number; memory_usage: number };
    network: { status: 'healthy' | 'degraded' | 'down'; latency: number; packet_loss: number };
  };
  overall_status: 'healthy' | 'degraded' | 'down';
  last_backup: string;
  replication_lag: number;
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
      case 'GET':
        if (path.endsWith('/health')) {
          return await handleHealthCheck();
        } else if (path.endsWith('/status')) {
          return await handleStatusCheck();
        } else if (path.endsWith('/metrics')) {
          return await handleMetricsRequest();
        } else {
          return await handleGetDisasters();
        }

      case 'POST':
        if (path.endsWith('/trigger-failover')) {
          return await handleTriggerFailover(req);
        } else if (path.endsWith('/simulate-disaster')) {
          return await handleSimulateDisaster(req);
        } else {
          return await handleCreateDisaster(req);
        }

      case 'PUT':
        return await handleUpdateDisaster(req);

      default:
        return new Response('Method not allowed', { status: 405, headers: corsHeaders });
    }

  } catch (error) {
    console.error('Disaster Detection Error:', error);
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

async function handleHealthCheck(): Promise<Response> {
  const region = Deno.env.get('REGION') || 'us-east-1';
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  try {
    // Realizar health checks en servicios críticos
    const healthMetrics: HealthMetrics = {
      region,
      timestamp: new Date().toISOString(),
      services: {
        database: await checkDatabaseHealth(supabaseUrl, supabaseKey),
        storage: await checkStorageHealth(),
        compute: await checkComputeHealth(),
        network: await checkNetworkHealth()
      },
      overall_status: 'unknown',
      last_backup: '',
      replication_lag: 0
    };

    // Determinar estado general
    const serviceStatuses = Object.values(healthMetrics.services).map(s => s.status);
    if (serviceStatuses.every(s => s === 'healthy')) {
      healthMetrics.overall_status = 'healthy';
    } else if (serviceStatuses.some(s => s === 'down')) {
      healthMetrics.overall_status = 'down';
    } else {
      healthMetrics.overall_status = 'degraded';
    }

    // Obtener información de backup y replicación
    const backupInfo = await getBackupInfo(supabaseUrl, supabaseKey);
    healthMetrics.last_backup = backupInfo.last_backup;
    healthMetrics.replication_lag = backupInfo.replication_lag;

    return new Response(
      JSON.stringify({
        status: 'success',
        data: healthMetrics,
        detection_timestamp: new Date().toISOString()
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    console.error('Health check failed:', error);
    return new Response(
      JSON.stringify({
        status: 'error',
        error: 'Health check failed',
        message: error.message,
        timestamp: new Date().toISOString()
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
}

async function checkDatabaseHealth(url: string, key: string): Promise<HealthMetrics['services']['database']> {
  try {
    const response = await fetch(`${url}/functions/v1/disaster-check-database`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${key}`,
        'Content-Type': 'application/json'
      }
    });

    const data = await response.json();
    
    return {
      status: data.status || 'degraded',
      response_time: data.response_time || 0,
      error_rate: data.error_rate || 0
    };
  } catch (error) {
    console.error('Database health check failed:', error);
    return {
      status: 'down',
      response_time: 0,
      error_rate: 100
    };
  }
}

async function checkStorageHealth(): Promise<HealthMetrics['services']['storage']> {
  // Simular check de storage
  return {
    status: 'healthy',
    latency: Math.random() * 100,
    throughput: Math.random() * 1000
  };
}

async function checkComputeHealth(): Promise<HealthMetrics['services']['compute']> {
  // Simular check de compute
  return {
    status: 'healthy',
    cpu_usage: Math.random() * 80,
    memory_usage: Math.random() * 70
  };
}

async function checkNetworkHealth(): Promise<HealthMetrics['services']['network']> {
  // Simular check de network
  return {
    status: 'healthy',
    latency: Math.random() * 50,
    packet_loss: Math.random() * 2
  };
}

async function getBackupInfo(url: string, key: string): Promise<{last_backup: string, replication_lag: number}> {
  try {
    const response = await fetch(`${url}/rest/v1/disaster_recovery_metrics?select=last_backup,replication_lag&order=timestamp.desc&limit=1`, {
      headers: {
        'Authorization': `Bearer ${key}`,
        'apikey': key
      }
    });

    const data = await response.json();
    
    if (data && data.length > 0) {
      return {
        last_backup: data[0].last_backup || '',
        replication_lag: data[0].replication_lag || 0
      };
    }
    
    return {
      last_backup: new Date().toISOString(),
      replication_lag: 0
    };
  } catch (error) {
    console.error('Failed to get backup info:', error);
    return {
      last_backup: '',
      replication_lag: 0
    };
  }
}

async function handleStatusCheck(): Promise<Response> {
  const region = Deno.env.get('REGION') || 'us-east-1';
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  try {
    // Obtener estado de disaster recovery
    const response = await fetch(`${supabaseUrl}/rest/v1/disaster_incidents?select=*&order=timestamp.desc&limit=10`, {
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey
      }
    });

    const disasters = await response.json();

    return new Response(
      JSON.stringify({
        status: 'success',
        data: {
          region,
          active_disasters: disasters.filter((d: DisasterEvent) => d.status !== 'resolved'),
          last_incident: disasters.length > 0 ? disasters[0] : null,
          system_status: await determineOverallSystemStatus(),
          auto_failover_enabled: true,
          regions_available: await getAvailableRegions()
        }
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ error: 'Failed to get status' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
}

async function handleGetDisasters(): Promise<Response> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/disaster_incidents?select=*&order=timestamp.desc&limit=100`, {
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey
      }
    });

    const disasters = await response.json();

    return new Response(
      JSON.stringify({
        status: 'success',
        data: disasters
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ error: 'Failed to get disasters' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
}

async function handleTriggerFailover(req: Request): Promise<Response> {
  const requestData = await req.json();
  const { region, reason, services } = requestData;
  
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  try {
    // Iniciar failover automático
    const failoverResponse = await fetch(`${supabaseUrl}/functions/v1/failover-orchestrator`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        source_region: region,
        target_regions: await getBackupRegions(region),
        services: services || ['database', 'storage', 'compute'],
        reason: reason || 'manual_trigger',
        timestamp: new Date().toISOString()
      })
    });

    const result = await failoverResponse.json();

    // Registrar evento de disaster
    const disasterEvent: DisasterEvent = {
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      region,
      severity: 'high',
      event_type: 'manual_trigger',
      affected_services: services || [],
      metrics: { failover_reason: reason },
      status: 'confirmed',
      auto_failover: true
    };

    await fetch(`${supabaseUrl}/rest/v1/disaster_incidents`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(disasterEvent)
    });

    // Enviar notificaciones
    await sendDisasterNotification(disasterEvent);

    return new Response(
      JSON.stringify({
        status: 'success',
        data: {
          disaster_id: disasterEvent.id,
          failover_initiated: result,
          estimated_rto: '10-15 minutes',
          notification_sent: true
        }
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ 
        error: 'Failed to trigger failover',
        message: error.message 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
}

async function handleSimulateDisaster(req: Request): Promise<Response> {
  const requestData = await req.json();
  const { type, region, severity = 'medium' } = requestData;

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  try {
    // Crear evento simulado
    const disasterEvent: DisasterEvent = {
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      region,
      severity,
      event_type: type,
      affected_services: ['database', 'storage'],
      metrics: { simulation: true, test_id: crypto.randomUUID() },
      status: 'detected',
      auto_failover: false
    };

    await fetch(`${supabaseUrl}/rest/v1/disaster_incidents`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(disasterEvent)
    });

    // Simular detección y respuesta
    setTimeout(async () => {
      await handleUpdateDisasterStatus(disasterEvent.id, 'confirmed');
    }, 5000);

    return new Response(
      JSON.stringify({
        status: 'success',
        data: disasterEvent
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ 
        error: 'Failed to simulate disaster',
        message: error.message 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
}

async function handleCreateDisaster(req: Request): Promise<Response> {
  const disasterEvent: DisasterEvent = await req.json();
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/disaster_incidents`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        ...disasterEvent,
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString()
      })
    });

    const result = await response.json();

    return new Response(
      JSON.stringify({
        status: 'success',
        data: result
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ error: 'Failed to create disaster event' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
}

async function handleUpdateDisaster(req: Request): Promise<Response> {
  const disasterEvent = await req.json();
  const { id, ...updateData } = disasterEvent;
  
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/disaster_incidents?id=eq.${id}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(updateData)
    });

    const result = await response.json();

    return new Response(
      JSON.stringify({
        status: 'success',
        data: result
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ error: 'Failed to update disaster event' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
}

// Helper functions
async function determineOverallSystemStatus(): Promise<string> {
  const region = Deno.env.get('REGION') || 'us-east-1';
  
  // Implementar lógica de determinación de estado
  // Aquí se evaluarían múltiples métricas para determinar el estado general
  return 'healthy';
}

async function getAvailableRegions(): Promise<string[]> {
  return [
    'us-east-1',
    'us-west-2', 
    'eastus',
    'westus2',
    'us-central1',
    'europe-west1'
  ];
}

async function getBackupRegions(primaryRegion: string): Promise<string[]> {
  const backupMap: Record<string, string[]> = {
    'us-east-1': ['us-west-2', 'eastus'],
    'us-west-2': ['us-east-1', 'us-central1'],
    'eastus': ['westus2', 'us-east-1'],
    'us-central1': ['us-west-2', 'europe-west1']
  };

  return backupMap[primaryRegion] || [];
}

async function sendDisasterNotification(event: DisasterEvent): Promise<void> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  try {
    await fetch(`${supabaseUrl}/functions/v1/disaster-communication-hub`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        event,
        channels: ['email', 'slack', 'sms'],
        priority: event.severity === 'critical' ? 'high' : 'normal'
      })
    });
  } catch (error) {
    console.error('Failed to send notification:', error);
  }
}

async function handleUpdateDisasterStatus(disasterId: string, status: string): Promise<void> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  try {
    await fetch(`${supabaseUrl}/rest/v1/disaster_incidents?id=eq.${disasterId}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ status })
    });
  } catch (error) {
    console.error('Failed to update disaster status:', error);
  }
}

async function handleMetricsRequest(): Promise<Response> {
  const region = Deno.env.get('REGION') || 'us-east-1';
  
  // Simular métricas de DR
  const metrics = {
    region,
    timestamp: new Date().toISOString(),
    rto_achieved: 8.5, // minutos
    rpo_achieved: 25,  // segundos
    failover_success_rate: 99.2,
    mean_time_to_recovery: 12.3,
    data_loss_events: 0,
    last_failover_test: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
  };

  return new Response(
    JSON.stringify({
      status: 'success',
      data: metrics
    }),
    {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    }
  );
}
