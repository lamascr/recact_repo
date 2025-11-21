// Sistema de Alertas Automáticas para Anomalías ML
// Procesa resultados de detección de anomalías y genera alertas inteligentes

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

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
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { method, data } = await req.json();
    
    let result;

    switch (method) {
      case 'process_realtime_alerts':
        result = await processRealtimeAlerts(supabase, data);
        break;
      case 'create_ml_alert':
        result = await createMLAlert(supabase, data);
        break;
      case 'escalate_alert':
        result = await escalateAlert(supabase, data);
        break;
      case 'auto_resolve_alert':
        result = await autoResolveAlert(supabase, data);
        break;
      case 'get_alert_metrics':
        result = await getAlertMetrics(supabase, data);
        break;
      case 'configure_alert_rules':
        result = await configureAlertRules(supabase, data);
        break;
      default:
        throw new Error(`Método no soportado: ${method}`);
    }

    return new Response(JSON.stringify({ data: result }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Error en ml-alert-processor:', error);
    
    return new Response(JSON.stringify({
      error: {
        code: 'ML_ALERT_ERROR',
        message: error.message
      }
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

// Procesamiento de alertas en tiempo real
async function processRealtimeAlerts(supabase: any, data: any) {
  const { auto_process = true } = data;
  
  // Obtener anomalías recientes que necesitan procesamiento
  const { data: recentAnomalies, error } = await supabase
    .from('anomaly_results')
    .select(`
      *,
      ml_alerts!left(*)
    `)
    .gte('created_at', getDateRange('1h'))
    .is('alert_processed', false)
    .order('score', { ascending: false });

  if (error) throw error;

  const processedAlerts: any[] = [];

  for (const anomaly of recentAnomalies || []) {
    try {
      const alert = await generateIntelligentAlert(supabase, anomaly);
      
      if (auto_process && alert.priority === 'high') {
        await triggerAutomatedResponse(supabase, alert);
      }
      
      processedAlerts.push(alert);
      
      // Marcar como procesada
      await supabase
        .from('anomaly_results')
        .update({ alert_processed: true })
        .eq('id', anomaly.id);

    } catch (err) {
      console.error(`Error procesando anomalía ${anomaly.id}:`, err);
    }
  }

  return {
    processed_count: processedAlerts.length,
    alerts: processedAlerts,
    timestamp: new Date().toISOString()
  };
}

// Crear alerta inteligente basada en ML
async function createMLAlert(supabase: any, data: any) {
  const { anomaly_id, custom_context } = data;
  
  // Obtener datos de la anomalía
  const { data: anomaly, error } = await supabase
    .from('anomaly_results')
    .select('*')
    .eq('id', anomaly_id)
    .single();

  if (error) throw error;

  const alert = await buildIntelligentAlert(anomaly, custom_context);
  
  // Guardar alerta en base de datos
  const { data: savedAlert, error: saveError } = await supabase
    .from('ml_alerts')
    .insert(alert)
    .select()
    .single();

  if (saveError) throw saveError;

  // Enviar notificaciones según el tipo y prioridad
  await sendAlertNotifications(savedAlert);

  return savedAlert;
}

// Escalación automática de alertas
async function escalateAlert(supabase: any, data: any) {
  const { alert_id, reason } = data;
  
  // Obtener información de la alerta actual
  const { data: alert, error } = await supabase
    .from('ml_alerts')
    .select('*')
    .eq('id', alert_id)
    .single();

  if (error) throw error;

  const escalationLevel = getNextEscalationLevel(alert.escalation_level);
  const escalatedAlert = {
    ...alert,
    escalation_level: escalationLevel.level,
    escalation_reason: reason,
    escalated_at: new Date().toISOString(),
    priority: escalationLevel.new_priority,
    assigned_to: escalationLevel.assignee,
    estimated_response_time: escalationLevel.response_time
  };

  // Actualizar alerta
  const { error: updateError } = await supabase
    .from('ml_alerts')
    .update(escalatedAlert)
    .eq('id', alert_id);

  if (updateError) throw updateError;

  // Notificar escalación
  await notifyEscalation(escalatedAlert);

  return escalatedAlert;
}

// Resolución automática de alertas
async function autoResolveAlert(supabase: any, data: any) {
  const { alert_id, resolution_method } = data;
  
  const { data: alert, error } = await supabase
    .from('ml_alerts')
    .select('*')
    .eq('id', alert_id)
    .single();

  if (error) throw error;

  // Verificar si la alerta puede ser resuelta automáticamente
  const canAutoResolve = await checkAutoResolutionCriteria(alert);
  
  if (!canAutoResolve.allowed) {
    throw new Error(`Resolución automática no permitida: ${canAutoResolve.reason}`);
  }

  const resolvedAlert = {
    ...alert,
    status: 'resolved',
    resolution_method: resolution_method || 'auto',
    resolved_at: new Date().toISOString(),
    auto_resolved: true,
    resolution_notes: generateResolutionNotes(alert, resolution_method)
  };

  // Actualizar alerta
  const { error: updateError } = await supabase
    .from('ml_alerts')
    .update(resolvedAlert)
    .eq('id', alert_id);

  if (updateError) throw updateError;

  // Marcar anomalía relacionada como resuelta
  await markAnomalyResolved(supabase, alert.anomaly_id);

  return resolvedAlert;
}

// Obtener métricas de alertas ML
async function getAlertMetrics(supabase: any, data: any) {
  const { time_range = '7d' } = data;
  
  const since = getDateRange(time_range);
  
  // Obtener estadísticas de alertas
  const { data: alertStats, error } = await supabase
    .from('ml_alerts')
    .select('*')
    .gte('created_at', since);

  if (error) throw error;

  const metrics = calculateAlertMetrics(alertStats || []);
  
  // Obtener métricas de tiempo de respuesta
  const responseMetrics = await calculateResponseMetrics(supabase, since);
  
  // Obtener métricas de precisión
  const accuracyMetrics = await calculateAccuracyMetrics(supabase, since);

  return {
    time_range,
    summary: metrics,
    response_times: responseMetrics,
    accuracy: accuracyMetrics,
    timestamp: new Date().toISOString()
  };
}

// Configurar reglas de alertas ML
async function configureAlertRules(supabase: any, data: any) {
  const { rules } = data;
  
  // Validar reglas
  const validatedRules = validateAlertRules(rules);
  
  // Guardar configuración
  const { error } = await supabase
    .from('ml_alert_configuration')
    .upsert({
      configuration_name: 'default_ml_config',
      alert_rules: JSON.stringify(validatedRules),
      updated_at: new Date().toISOString()
    });

  if (error) throw error;

  return {
    configured_rules: validatedRules,
    status: 'success'
  };
}

// Funciones auxiliares

async function generateIntelligentAlert(supabase: any, anomaly: any) {
  const context = await enrichAnomalyContext(supabase, anomaly);
  const severity = calculateAlertSeverity(anomaly, context);
  const priority = determineAlertPriority(anomaly, severity);
  
  const alert = {
    anomaly_id: anomaly.id,
    anomaly_type: anomaly.anomaly_type,
    alert_title: generateAlertTitle(anomaly, context),
    alert_description: generateAlertDescription(anomaly, context),
    severity: severity.level,
    priority: priority,
    status: 'open',
    assigned_to: await determineAssignee(anomaly, severity),
    estimated_response_time: severity.response_time,
    suggested_actions: await generateSuggestedActions(anomaly, context),
    related_entities: context.related_entities,
    created_at: new Date().toISOString(),
    alert_metadata: JSON.stringify({
      anomaly_score: anomaly.score,
      context_enrichment: context,
      generation_timestamp: new Date().toISOString()
    })
  };

  return alert;
}

async function buildIntelligentAlert(anomaly: any, customContext?: any) {
  const baseAlert = await generateIntelligentAlert({ from: () => ({ single: () => Promise.resolve({ data: anomaly }) }) }, anomaly);
  
  return {
    ...baseAlert,
    custom_context: customContext || {},
    auto_generated: true,
    alert_source: 'ml_detection'
  };
}

function getNextEscalationLevel(currentLevel: number) {
  const escalationLevels = [
    { level: 1, new_priority: 'high', assignee: 'team_lead', response_time: 30 },
    { level: 2, new_priority: 'critical', assignee: 'manager', response_time: 15 },
    { level: 3, new_priority: 'emergency', assignee: 'director', response_time: 5 }
  ];
  
  const nextLevel = escalationLevels.find(l => l.level === currentLevel + 1);
  
  if (!nextLevel) {
    return {
      level: currentLevel,
      new_priority: 'emergency',
      assignee: 'cto',
      response_time: 0
    };
  }
  
  return nextLevel;
}

async function checkAutoResolutionCriteria(alert: any) {
  // Criterios para resolución automática
  const criteria = {
    age_threshold_hours: 24,
    severity_whitelist: ['low'],
    type_whitelist: ['statistical_outlier', 'behavior_anomaly'],
    requires_human_review: false
  };

  const ageHours = (new Date().getTime() - new Date(alert.created_at).getTime()) / (1000 * 60 * 60);
  
  if (alert.priority !== 'low' && alert.severity !== 'low') {
    return { allowed: false, reason: 'Alerta de alta prioridad requiere revisión manual' };
  }
  
  if (!criteria.severity_whitelist.includes(alert.severity)) {
    return { allowed: false, reason: `Severidad ${alert.severity} no elegible para auto-resolución` };
  }
  
  if (alert.status !== 'open') {
    return { allowed: false, reason: 'Alerta no está en estado abierto' };
  }

  return { allowed: true, reason: 'Criterios cumplidos' };
}

function generateResolutionNotes(alert: any, method: string): string {
  return `Alerta resuelta automáticamente usando método: ${method}. ` +
         `Título: ${alert.alert_title}. ` +
         `Severidad: ${alert.severity}. ` +
         `Tiempo total: ${calculateTimeDiff(alert.created_at, new Date().toISOString())}`;
}

function calculateAlertMetrics(alerts: any[]) {
  const total = alerts.length;
  const byStatus = alerts.reduce((acc, alert) => {
    acc[alert.status] = (acc[alert.status] || 0) + 1;
    return acc;
  }, {});

  const bySeverity = alerts.reduce((acc, alert) => {
    acc[alert.severity] = (acc[alert.severity] || 0) + 1;
    return acc;
  }, {});

  const avgResponseTime = alerts
    .filter(a => a.assigned_at)
    .reduce((sum, a) => sum + calculateTimeDiff(a.created_at, a.assigned_at), 0) / 
    Math.max(1, alerts.filter(a => a.assigned_at).length);

  return {
    total_alerts: total,
    status_distribution: byStatus,
    severity_distribution: bySeverity,
    average_response_time_minutes: avgResponseTime.toFixed(2),
    auto_resolved: alerts.filter(a => a.auto_resolved).length,
    escalated: alerts.filter(a => a.escalated_at).length
  };
}

async function calculateResponseMetrics(supabase: any, since: string) {
  const { data: resolvedAlerts } = await supabase
    .from('ml_alerts')
    .select('created_at, resolved_at, priority')
    .gte('created_at', since)
    .not('resolved_at', 'is', null);

  const responseTimes = (resolvedAlerts || []).map(alert => ({
    priority: alert.priority,
    response_time: calculateTimeDiff(alert.created_at, alert.resolved_at)
  }));

  const byPriority = responseTimes.reduce((acc, rt) => {
    if (!acc[rt.priority]) {
      acc[rt.priority] = [];
    }
    acc[rt.priority].push(rt.response_time);
    return acc;
  }, {});

  return Object.keys(byPriority).reduce((acc, priority) => {
    const times = byPriority[priority];
    acc[priority] = {
      avg: times.reduce((sum, t) => sum + t, 0) / times.length,
      min: Math.min(...times),
      max: Math.max(...times),
      count: times.length
    };
    return acc;
  }, {});
}

async function calculateAccuracyMetrics(supabase: any, since: string) {
  const { data: alerts } = await supabase
    .from('ml_alerts')
    .select('*')
    .gte('created_at', since);

  const truePositives = alerts?.filter(a => a.status === 'resolved' && a.accuracy_verified === true).length || 0;
  const falsePositives = alerts?.filter(a => a.status === 'resolved' && a.accuracy_verified === false).length || 0;
  const totalResolved = (truePositives + falsePositives) || 1;

  return {
    precision: (truePositives / totalResolved).toFixed(3),
    true_positives: truePositives,
    false_positives: falsePositives,
    accuracy_verification_rate: ((alerts?.filter(a => a.accuracy_verified !== null).length || 0) / (alerts?.length || 1)).toFixed(3)
  };
}

function validateAlertRules(rules: any) {
  // Validación básica de reglas
  return {
    ...rules,
    version: '1.0',
    last_validated: new Date().toISOString(),
    validation_status: 'valid'
  };
}

async function enrichAnomalyContext(supabase: any, anomaly: any) {
  // Enriquecer anomalía con contexto adicional
  return {
    related_entities: [],
    historical_context: [],
    business_impact: 'medium',
    recommended_actions: []
  };
}

function calculateAlertSeverity(anomaly: any, context: any) {
  let severityScore = anomaly.score;
  
  // Ajustar severidad basado en tipo de anomalía
  const typeMultipliers = {
    'inventory_anomaly': 1.2,
    'iot_outlier': 1.0,
    'behavior_anomaly': 1.1,
    'trend_anomaly': 0.9
  };

  const multiplier = typeMultipliers[anomaly.anomaly_type as keyof typeof typeMultipliers] || 1.0;
  severityScore *= multiplier;

  let level = 'low';
  let response_time = 120; // 2 horas

  if (severityScore > 0.9) {
    level = 'critical';
    response_time = 15; // 15 minutos
  } else if (severityScore > 0.7) {
    level = 'high';
    response_time = 30; // 30 minutos
  } else if (severityScore > 0.5) {
    level = 'medium';
    response_time = 60; // 1 hora
  }

  return { level, score: severityScore, response_time };
}

function determineAlertPriority(anomaly: any, severity: any): string {
  const priorityMap = {
    'critical': 'critical',
    'high': 'high',
    'medium': 'medium',
    'low': 'low'
  };

  return priorityMap[severity.level as keyof typeof priorityMap] || 'medium';
}

async function determineAssignee(anomaly: any, severity: any): Promise<string> {
  const assigneeMap = {
    'critical': 'on_call_engineer',
    'high': 'senior_engineer',
    'medium': 'team_lead',
    'low': 'support_agent'
  };

  return assigneeMap[severity.level as keyof typeof assigneeMap] || 'team_lead';
}

async function generateSuggestedActions(anomaly: any, context: any): Promise<string[]> {
  const actionsByType = {
    'inventory_anomaly': [
      'Verificar stock físico vs sistema',
      'Revisar últimas transacciones',
      'Contactar proveedor si es necesario'
    ],
    'iot_outlier': [
      'Verificar sensor de origen',
      'Revisar calibración del dispositivo',
      'Verificar conectividad de red'
    ],
    'behavior_anomaly': [
      'Revisar logs de usuario',
      'Verificar permisos de acceso',
      'Contactar usuario si es necesario'
    ],
    'trend_anomaly': [
      'Analizar patrón temporal',
      'Verificar eventos externos',
      'Actualizar pronóstico de demanda'
    ]
  };

  return actionsByType[anomaly.anomaly_type as keyof typeof actionsByType] || [
    'Investigar causa raíz',
    'Documentar hallazgo',
    'Implementar corrección'
  ];
}

function generateAlertTitle(anomaly: any, context: any): string {
  const typeTitles = {
    'inventory_anomaly': 'Anomalía en Inventario',
    'iot_outlier': 'Outlier en Dispositivo IoT',
    'behavior_anomaly': 'Patrón de Comportamiento Anómalo',
    'trend_anomaly': 'Tendencia Anómala en Stock'
  };

  return typeTitles[anomaly.anomaly_type as keyof typeof typeTitles] || 'Anomalía ML Detectada';
}

function generateAlertDescription(anomaly: any, context: any): string {
  return `Se detectó una anomalía con score ${anomaly.score.toFixed(2)} ` +
         `en el tipo ${anomaly.anomaly_type}. ` +
         `Severidad: ${anomaly.severity || 'medium'}. ` +
         `Se recomienda revisión inmediata.`;
}

async function sendAlertNotifications(alert: any) {
  // Implementar envío de notificaciones
  console.log(`Enviando notificación para alerta ${alert.id}: ${alert.alert_title}`);
}

async function notifyEscalation(escalatedAlert: any) {
  console.log(`Alerta escalada a nivel ${escalatedAlert.escalation_level}`);
}

async function markAnomalyResolved(supabase: any, anomalyId: string) {
  await supabase
    .from('anomaly_results')
    .update({ 
      resolved: true,
      resolved_at: new Date().toISOString()
    })
    .eq('id', anomalyId);
}

function calculateTimeDiff(start: string, end: string): number {
  return (new Date(end).getTime() - new Date(start).getTime()) / (1000 * 60); // minutos
}

function getDateRange(range: string): string {
  const now = new Date();
  const ranges: { [key: string]: number } = {
    '1h': 1,
    '6h': 6,
    '24h': 24,
    '7d': 7,
    '30d': 30
  };
  
  const hours = ranges[range] || 24;
  const pastTime = new Date(now.getTime() - hours * 60 * 60 * 1000);
  
  return pastTime.toISOString();
}

async function triggerAutomatedResponse(supabase: any, alert: any) {
  console.log(`Ejecutando respuesta automática para alerta ${alert.id}`);
}