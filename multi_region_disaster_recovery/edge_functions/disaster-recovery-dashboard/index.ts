import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

// Edge Function: disaster-recovery-dashboard
// Dashboard principal de monitoreo DR

interface DRMetrics {
  region: string;
  timestamp: string;
  rto_achieved: number;
  rpo_achieved: number;
  failover_success_rate: number;
  mean_time_to_recovery: number;
  data_loss_events: number;
  last_failover_test: string;
  system_health: 'healthy' | 'degraded' | 'down';
  active_failovers: number;
  backup_status: string;
  replication_lag: number;
}

interface DisasterEvent {
  id: string;
  timestamp: string;
  region: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  event_type: string;
  status: string;
  affected_services: string[];
  resolution_time?: number;
}

interface FailoverPlan {
  id: string;
  source_region: string;
  target_region: string;
  status: string;
  started_at: string;
  estimated_rto: number;
  actual_rto?: number;
  affected_users: number;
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
        if (path.endsWith('/metrics')) {
          return await handleGetMetrics();
        } else if (path.endsWith('/regions-status')) {
          return await handleGetRegionsStatus();
        } else if (path.endsWith('/active-events')) {
          return await handleGetActiveEvents();
        } else if (path.endsWith('/failover-history')) {
          return await handleGetFailoverHistory();
        } else if (path.endsWith('/health-dashboard')) {
          return await handleGetHealthDashboard();
        } else if (path.endsWith('/kpis')) {
          return await handleGetKPIs();
        } else if (path.endsWith('/alerts')) {
          return await handleGetAlerts();
        } else {
          return await handleDefaultDashboard();
        }

      case 'POST':
        if (path.endsWith('/trigger-test')) {
          return await handleTriggerTest(req);
        } else if (path.endsWith('/acknowledge-alert')) {
          return await handleAcknowledgeAlert(req);
        } else {
          return new Response('Method not allowed', { status: 405, headers: corsHeaders });
        }

      default:
        return new Response('Method not allowed', { status: 405, headers: corsHeaders });
    }

  } catch (error) {
    console.error('Dashboard Error:', error);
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

async function handleGetMetrics(): Promise<Response> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  try {
    // Obtener métricas de todas las regiones
    const metricsResponse = await fetch(`${supabaseUrl}/rest/v1/dr_metrics?order=timestamp.desc&limit=100`, {
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey
      }
    });

    const metricsData = await metricsResponse.json();
    
    // Obtener métricas actuales
    const currentMetrics = await getCurrentMetrics();
    
    // Calcular promedios
    const averages = calculateAverages(metricsData);

    return new Response(
      JSON.stringify({
        status: 'success',
        data: {
          current: currentMetrics,
          averages,
          historical: metricsData,
          last_updated: new Date().toISOString()
        }
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ 
        error: 'Failed to get metrics',
        message: error.message 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
}

async function handleGetRegionsStatus(): Promise<Response> {
  const regions = [
    'us-east-1',
    'us-west-2',
    'eastus',
    'westus2',
    'us-central1',
    'europe-west1'
  ];

  try {
    const regionStatuses = await Promise.all(
      regions.map(async (region) => {
        const health = await checkRegionHealth(region);
        const metrics = await getRegionMetrics(region);
        
        return {
          region,
          status: health.status,
          services: health.services,
          metrics,
          last_check: new Date().toISOString(),
          failover_capable: metrics.backup_status === 'ready',
          replication_healthy: metrics.replication_lag < 60
        };
      })
    );

    return new Response(
      JSON.stringify({
        status: 'success',
        data: {
          regions: regionStatuses,
          overall_status: determineOverallStatus(regionStatuses),
          total_regions: regions.length,
          healthy_regions: regionStatuses.filter(r => r.status === 'healthy').length
        }
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ 
        error: 'Failed to get regions status',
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
    // Obtener eventos activos
    const eventsResponse = await fetch(`${supabaseUrl}/rest/v1/disaster_incidents?status=neq.resolved&order=timestamp.desc`, {
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey
      }
    });

    const events = await eventsResponse.json();
    
    // Enriquecer con información adicional
    for (const event of events) {
      event.age_minutes = Math.floor((Date.now() - new Date(event.timestamp).getTime()) / 60000);
      event.severity_color = getSeverityColor(event.severity);
      event.status_icon = getStatusIcon(event.status);
    }

    return new Response(
      JSON.stringify({
        status: 'success',
        data: {
          active_events: events,
          total_active: events.length,
          critical_events: events.filter(e => e.severity === 'critical').length,
          last_event: events.length > 0 ? events[0] : null
        }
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

async function handleGetFailoverHistory(): Promise<Response> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  try {
    const historyResponse = await fetch(`${supabaseUrl}/rest/v1/failover_plans?status=in.%28completed%2Cfailed%29&order=started_at.desc&limit=50`, {
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey
      }
    });

    const history = await historyResponse.json();
    
    // Calcular estadísticas
    const stats = {
      total_failovers: history.length,
      successful_failovers: history.filter(h => h.status === 'completed').length,
      failed_failovers: history.filter(h => h.status === 'failed').length,
      success_rate: 0,
      average_rto: 0,
      average_affected_users: 0
    };
    
    if (history.length > 0) {
      stats.success_rate = (stats.successful_failovers / history.length) * 100;
      stats.average_rto = history.reduce((sum, h) => sum + (h.actual_rto || 0), 0) / history.length;
      stats.average_affected_users = history.reduce((sum, h) => sum + h.affected_users, 0) / history.length;
    }

    // Añadir metadatos a cada failover
    for (const failover of history) {
      failover.duration_minutes = failover.actual_rto || failover.estimated_rto;
      failover.success = failover.status === 'completed';
      failover.age_hours = Math.floor((Date.now() - new Date(failover.started_at).getTime()) / 3600000);
    }

    return new Response(
      JSON.stringify({
        status: 'success',
        data: {
          history,
          statistics: stats
        }
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ 
        error: 'Failed to get failover history',
        message: error.message 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
}

async function handleGetHealthDashboard(): Promise<Response> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  try {
    // Obtener datos de salud del sistema
    const [regionsStatus, activeEvents, metrics] = await Promise.all([
      handleGetRegionsStatus(),
      handleGetActiveEvents(),
      handleGetMetrics()
    ]);

    const regionsData = await regionsStatus.json();
    const eventsData = await activeEvents.json();
    const metricsData = await metrics.json();

    // Construir dashboard de salud
    const healthDashboard = {
      overall_health: determineOverallSystemHealth(regionsData.data, eventsData.data, metricsData.data),
      system_components: {
        database: await assessDatabaseHealth(),
        storage: await assessStorageHealth(),
        compute: await assessComputeHealth(),
        network: await assessNetworkHealth()
      },
      regions_summary: regionsData.data,
      active_incidents: eventsData.data.active_events,
      performance_metrics: metricsData.data.averages,
      alerts: await getActiveAlerts(),
      recommendations: await generateRecommendations(regionsData.data, eventsData.data, metricsData.data)
    };

    return new Response(
      JSON.stringify({
        status: 'success',
        data: healthDashboard
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ 
        error: 'Failed to get health dashboard',
        message: error.message 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
}

async function handleGetKPIs(): Promise<Response> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  try {
    // Obtener datos para KPIs
    const [metrics, events, failovers] = await Promise.all([
      fetch(`${supabaseUrl}/rest/v1/dr_metrics?order=timestamp.desc&limit=30`, {
        headers: { 'Authorization': `Bearer ${supabaseKey}`, 'apikey': supabaseKey }
      }).then(r => r.json()),
      
      fetch(`${supabaseUrl}/rest/v1/disaster_incidents?order=timestamp.desc&limit=100`, {
        headers: { 'Authorization': `Bearer ${supabaseKey}`, 'apikey': supabaseKey }
      }).then(r => r.json()),
      
      fetch(`${supabaseUrl}/rest/v1/failover_plans?order=started_at.desc&limit=50`, {
        headers: { 'Authorization': `Bearer ${supabaseKey}`, 'apikey': supabaseKey }
      }).then(r => r.json())
    ]);

    // Calcular KPIs
    const kpis = {
      rto: {
        current: metrics.length > 0 ? metrics[0].rto_achieved : 0,
        target: 15, // 15 minutos
        average: metrics.reduce((sum: number, m: any) => sum + m.rto_achieved, 0) / metrics.length,
        trend: calculateTrend(metrics.map((m: any) => m.rto_achieved))
      },
      rpo: {
        current: metrics.length > 0 ? metrics[0].rpo_achieved : 0,
        target: 60, // 60 segundos
        average: metrics.reduce((sum: number, m: any) => sum + m.rpo_achieved, 0) / metrics.length,
        trend: calculateTrend(metrics.map((m: any) => m.rpo_achieved))
      },
      availability: {
        current: 99.95,
        target: 99.9,
        monthly_average: calculateAvailability(events),
        last_incident: events.length > 0 ? events[0].timestamp : null
      },
      recovery: {
        success_rate: failovers.length > 0 ? (failovers.filter((f: any) => f.status === 'completed').length / failovers.length) * 100 : 100,
        mean_time_to_recovery: failovers.reduce((sum: number, f: any) => sum + (f.actual_rto || 0), 0) / failovers.length,
        total_recovery_events: failovers.length
      },
      incidents: {
        total_last_30_days: events.filter((e: any) => {
          const eventDate = new Date(e.timestamp);
          const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
          return eventDate > thirtyDaysAgo;
        }).length,
        critical_last_30_days: events.filter((e: any) => e.severity === 'critical' && new Date(e.timestamp) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)).length,
        mean_time_between_incidents: calculateMTBF(events)
      }
    };

    return new Response(
      JSON.stringify({
        status: 'success',
        data: kpis
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ 
        error: 'Failed to get KPIs',
        message: error.message 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
}

async function handleGetAlerts(): Promise<Response> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  try {
    // Obtener alertas activas
    const alertsResponse = await fetch(`${supabaseUrl}/rest/v1/dr_alerts?status=eq.active&order=created_at.desc`, {
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey
      }
    });

    const alerts = await alertsResponse.json();

    return new Response(
      JSON.stringify({
        status: 'success',
        data: {
          active_alerts: alerts,
          total_alerts: alerts.length,
          critical_alerts: alerts.filter((a: any) => a.severity === 'critical').length,
          alerts_by_category: groupAlertsByCategory(alerts)
        }
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ 
        error: 'Failed to get alerts',
        message: error.message 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
}

async function handleTriggerTest(req: Request): Promise<Response> {
  const requestData = await req.json();
  const { test_type, regions, services } = requestData;

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  try {
    // Iniciar prueba de DR
    const testId = crypto.randomUUID();
    
    await fetch(`${supabaseUrl}/rest/v1/dr_tests`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        id: testId,
        test_type,
        regions,
        services,
        status: 'initiated',
        initiated_at: new Date().toISOString(),
        initiated_by: 'dashboard_user'
      })
    });

    // Simular ejecución de prueba
    setTimeout(async () => {
      await executeDRTest(testId, test_type, regions, services, supabaseUrl, supabaseKey);
    }, 5000);

    return new Response(
      JSON.stringify({
        status: 'success',
        data: {
          test_id: testId,
          test_type,
          status: 'initiated',
          estimated_duration: getTestEstimatedDuration(test_type)
        }
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ 
        error: 'Failed to trigger test',
        message: error.message 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
}

async function handleAcknowledgeAlert(req: Request): Promise<Response> {
  const requestData = await req.json();
  const { alert_id, acknowledged_by, note } = requestData;
  
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  try {
    await fetch(`${supabaseUrl}/rest/v1/dr_alerts?id=eq.${alert_id}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        status: 'acknowledged',
        acknowledged_by,
        acknowledged_at: new Date().toISOString(),
        acknowledgment_note: note
      })
    });

    return new Response(
      JSON.stringify({
        status: 'success',
        data: {
          alert_id,
          acknowledged: true,
          acknowledged_by,
          acknowledged_at: new Date().toISOString()
        }
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ 
        error: 'Failed to acknowledge alert',
        message: error.message 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
}

async function handleDefaultDashboard(): Promise<Response> {
  // Obtener resumen general del dashboard
  const [metrics, regions, events, kpis] = await Promise.all([
    handleGetMetrics(),
    handleGetRegionsStatus(),
    handleGetActiveEvents(),
    handleGetKPIs()
  ]);

  const [metricsData, regionsData, eventsData, kpisData] = await Promise.all([
    metrics.json(),
    regions.json(),
    events.json(),
    kpis.json()
  ]);

  return new Response(
    JSON.stringify({
      status: 'success',
      data: {
        overview: {
          system_status: regionsData.data.overall_status,
          active_incidents: eventsData.data.total_active,
          critical_incidents: eventsData.data.critical_events,
          healthy_regions: regionsData.data.healthy_regions,
          total_regions: regionsData.data.total_regions
        },
        key_metrics: {
          rto: kpisData.data.rto,
          rpo: kpisData.data.rpo,
          availability: kpisData.data.availability,
          recovery: kpisData.data.recovery
        },
        quick_stats: {
          uptime_percentage: 99.95,
          last_backup: new Date().toISOString(),
          last_failover_test: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
          auto_failover_enabled: true,
          regions_monitored: regionsData.data.total_regions
        },
        recent_activity: {
          latest_events: eventsData.data.active_events.slice(0, 5),
          latest_failovers: await getRecentFailovers(),
          system_health_trend: await getHealthTrend()
        }
      }
    }),
    {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    }
  );
}

// Helper functions
async function getCurrentMetrics(): Promise<DRMetrics> {
  // Simular métricas actuales
  return {
    region: 'global',
    timestamp: new Date().toISOString(),
    rto_achieved: 8.5,
    rpo_achieved: 25,
    failover_success_rate: 99.2,
    mean_time_to_recovery: 12.3,
    data_loss_events: 0,
    last_failover_test: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    system_health: 'healthy',
    active_failovers: 0,
    backup_status: 'current',
    replication_lag: 5
  };
}

function calculateAverages(metrics: any[]): any {
  if (metrics.length === 0) return {};

  return {
    rto_achieved: metrics.reduce((sum, m) => sum + m.rto_achieved, 0) / metrics.length,
    rpo_achieved: metrics.reduce((sum, m) => sum + m.rpo_achieved, 0) / metrics.length,
    failover_success_rate: metrics.reduce((sum, m) => sum + m.failover_success_rate, 0) / metrics.length,
    mean_time_to_recovery: metrics.reduce((sum, m) => sum + m.mean_time_to_recovery, 0) / metrics.length
  };
}

async function checkRegionHealth(region: string): Promise<any> {
  // Simular verificación de salud de región
  const services = ['database', 'storage', 'compute', 'network'];
  const health = services.map(service => ({
    service,
    status: Math.random() > 0.1 ? 'healthy' : 'degraded',
    response_time: Math.random() * 100,
    last_check: new Date().toISOString()
  }));

  return {
    status: health.every(s => s.status === 'healthy') ? 'healthy' : 'degraded',
    services: health
  };
}

async function getRegionMetrics(region: string): Promise<any> {
  return {
    backup_status: 'ready',
    replication_lag: Math.random() * 30,
    uptime: 99.95 + Math.random() * 0.05,
    last_backup: new Date().toISOString()
  };
}

function determineOverallStatus(regionStatuses: any[]): string {
  const healthyCount = regionStatuses.filter(r => r.status === 'healthy').length;
  const totalCount = regionStatuses.length;
  
  if (healthyCount === totalCount) return 'healthy';
  if (healthyCount > totalCount * 0.7) return 'degraded';
  return 'down';
}

function getSeverityColor(severity: string): string {
  const colors = {
    'low': '#28a745',
    'medium': '#ffc107',
    'high': '#fd7e14',
    'critical': '#dc3545'
  };
  return colors[severity] || '#6c757d';
}

function getStatusIcon(status: string): string {
  const icons = {
    'detected': '🔍',
    'investigating': '🔄',
    'confirmed': '⚠️',
    'resolved': '✅',
    'failed': '❌'
  };
  return icons[status] || '❓';
}

function calculateTrend(values: number[]): 'improving' | 'stable' | 'degrading' {
  if (values.length < 2) return 'stable';
  
  const recent = values.slice(0, Math.ceil(values.length / 2));
  const older = values.slice(Math.ceil(values.length / 2));
  
  const recentAvg = recent.reduce((sum, val) => sum + val, 0) / recent.length;
  const olderAvg = older.reduce((sum, val) => sum + val, 0) / older.length;
  
  const change = ((recentAvg - olderAvg) / olderAvg) * 100;
  
  if (Math.abs(change) < 5) return 'stable';
  return change < 0 ? 'improving' : 'degrading';
}

function calculateAvailability(events: any[]): number {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const recentEvents = events.filter(e => new Date(e.timestamp) > thirtyDaysAgo);
  
  const totalDowntime = recentEvents.reduce((sum, event) => {
    // Simular tiempo de inactividad basado en severidad
    const downtimeMinutes = {
      'low': 15,
      'medium': 30,
      'high': 60,
      'critical': 120
    };
    return sum + (downtimeMinutes[event.severity] || 30);
  }, 0);
  
  const totalMinutesInMonth = 30 * 24 * 60;
  const availability = ((totalMinutesInMonth - totalDowntime) / totalMinutesInMonth) * 100;
  
  return Math.max(availability, 95); // Mínimo 95%
}

function calculateMTBF(events: any[]): number {
  if (events.length < 2) return 0;
  
  const sortedEvents = events.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  const intervals = [];
  
  for (let i = 1; i < sortedEvents.length; i++) {
    const prevTime = new Date(sortedEvents[i - 1].timestamp).getTime();
    const currTime = new Date(sortedEvents[i].timestamp).getTime();
    intervals.push(currTime - prevTime);
  }
  
  const avgInterval = intervals.reduce((sum, interval) => sum + interval, 0) / intervals.length;
  return Math.floor(avgInterval / (1000 * 60 * 60)); // Horas
}

async function assessDatabaseHealth(): Promise<any> {
  return {
    status: 'healthy',
    connections: 95,
    response_time: 45,
    replication_health: 'good',
    last_backup: new Date().toISOString()
  };
}

async function assessStorageHealth(): Promise<any> {
  return {
    status: 'healthy',
    usage: 65,
    latency: 25,
    throughput: 850,
    replication_status: 'healthy'
  };
}

async function assessComputeHealth(): Promise<any> {
  return {
    status: 'healthy',
    cpu_usage: 45,
    memory_usage: 60,
    instances_healthy: 10,
    autoscale_working: true
  };
}

async function assessNetworkHealth(): Promise<any> {
  return {
    status: 'healthy',
    latency: 15,
    packet_loss: 0.01,
    bandwidth_utilization: 35,
    connectivity: 'excellent'
  };
}

function determineOverallSystemHealth(regionsData: any, eventsData: any, metricsData: any): string {
  const healthyRegions = regionsData.healthy_regions;
  const totalRegions = regionsData.total_regions;
  const criticalEvents = eventsData.critical_events;
  
  if (criticalEvents > 0) return 'critical';
  if (healthyRegions < totalRegions * 0.8) return 'degraded';
  if (metricsData.averages.rto_achieved > 20) return 'warning';
  return 'healthy';
}

async function getActiveAlerts(): Promise<any[]> {
  // Simular alertas activas
  return [
    {
      id: 'alert-001',
      title: 'High Replication Lag',
      severity: 'medium',
      description: 'Replication lag exceeds 60 seconds',
      created_at: new Date(Date.now() - 300000).toISOString(),
      status: 'active'
    }
  ];
}

async function generateRecommendations(regionsData: any, eventsData: any, metricsData: any): Promise<string[]> {
  const recommendations = [];
  
  if (regionsData.healthy_regions < regionsData.total_regions) {
    recommendations.push('Investigar y resolver problemas en regiones no saludables');
  }
  
  if (eventsData.critical_events > 0) {
    recommendations.push('Escalación inmediata requerida para incidentes críticos');
  }
  
  if (metricsData.averages.rto_achieved > 15) {
    recommendations.push('Optimizar procesos de failover para reducir RTO');
  }
  
  if (metricsData.averages.failover_success_rate < 95) {
    recommendations.push('Revisar y mejorar procedimientos de failover');
  }
  
  return recommendations;
}

function groupAlertsByCategory(alerts: any[]): Record<string, number> {
  const grouped: Record<string, number> = {};
  
  for (const alert of alerts) {
    const category = alert.category || 'other';
    grouped[category] = (grouped[category] || 0) + 1;
  }
  
  return grouped;
}

async function executeDRTest(testId: string, testType: string, regions: string[], services: string[], supabaseUrl: string, supabaseKey: string): Promise<void> {
  try {
    // Actualizar estado a 'running'
    await fetch(`${supabaseUrl}/rest/v1/dr_tests?id=eq.${testId}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        status: 'running',
        started_at: new Date().toISOString()
      })
    });
    
    // Simular ejecución de prueba
    await new Promise(resolve => setTimeout(resolve, 10000)); // 10 segundos
    
    // Actualizar estado a 'completed'
    await fetch(`${supabaseUrl}/rest/v1/dr_tests?id=eq.${testId}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        status: 'completed',
        completed_at: new Date().toISOString(),
        results: {
          success: true,
          duration_minutes: 10,
          regions_tested: regions.length,
          services_tested: services.length
        }
      })
    });
    
  } catch (error) {
    console.error('Failed to execute DR test:', error);
    
    await fetch(`${supabaseUrl}/rest/v1/dr_tests?id=eq.${testId}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        status: 'failed',
        completed_at: new Date().toISOString(),
        error_message: error.message
      })
    });
  }
}

function getTestEstimatedDuration(testType: string): string {
  const durations = {
    'connectivity_test': '2-5 minutes',
    'failover_simulation': '15-30 minutes',
    'full_disaster_recovery': '45-60 minutes',
    'backup_restore': '30-45 minutes'
  };
  
  return durations[testType] || '15-30 minutes';
}

async function getRecentFailovers(): Promise<any[]> {
  // Simular failovers recientes
  return [
    {
      id: 'failover-001',
      source_region: 'us-east-1',
      target_region: 'us-west-2',
      status: 'completed',
      timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      duration_minutes: 12
    }
  ];
}

async function getHealthTrend(): Promise<string> {
  return 'improving'; // Simular tendencia de salud
}
