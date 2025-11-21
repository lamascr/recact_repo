// Edge Function: alert-automation
// Automatización de workflows y reglas de alertas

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
      rule_id, 
      alert_id, 
      trigger_data = {},
      user_id 
    } = await req.json();

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    let result = {};

    switch (action) {
      case 'execute_rules':
        result = await executeAutomationRules(supabaseUrl, supabaseServiceKey, alert_id, trigger_data);
        break;
      
      case 'create_rule':
        result = await createAutomationRule(supabaseUrl, supabaseServiceKey, user_id, trigger_data);
        break;
      
      case 'update_rule':
        result = await updateAutomationRule(supabaseUrl, supabaseServiceKey, rule_id, trigger_data);
        break;
      
      case 'delete_rule':
        result = await deleteAutomationRule(supabaseUrl, supabaseServiceKey, rule_id);
        break;
      
      case 'run_workflow':
        result = await runWorkflow(supabaseUrl, supabaseServiceKey, trigger_data);
        break;
      
      case 'auto_resolve_alerts':
        result = await autoResolveAlerts(supabaseUrl, supabaseServiceKey);
        break;
      
      case 'escalate_workflow':
        result = await executeEscalationWorkflow(supabaseUrl, supabaseServiceKey, alert_id);
        break;
      
      case 'check_conditions':
        result = await checkAutomationConditions(supabaseUrl, supabaseServiceKey, trigger_data);
        break;
      
      default:
        throw new Error(`Acción no válida: ${action}`);
    }

    return new Response(JSON.stringify({ success: true, data: result }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Error en automatización de alertas:', error);
    
    return new Response(JSON.stringify({
      error: {
        code: 'AUTOMATION_ERROR',
        message: error.message
      }
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

// Ejecutar reglas de automatización
async function executeAutomationRules(supabaseUrl: string, serviceKey: string, alertId: string, triggerData: any) {
  // Obtener reglas activas
  const rulesResponse = await fetch(`${supabaseUrl}/rest/v1/alert_automation_rules?is_active=eq.true&select=*`, {
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey
    }
  });

  const rules = await rulesResponse.json();
  const executedRules = [];

  for (const rule of rules) {
    try {
      // Evaluar condiciones de la regla
      const conditionsMet = await evaluateRuleConditions(rule.trigger_conditions, alertId, triggerData, supabaseUrl, serviceKey);
      
      if (conditionsMet) {
        // Ejecutar acciones de la regla
        const actionResult = await executeRuleActions(rule.actions, alertId, rule, supabaseUrl, serviceKey);
        
        // Actualizar contador de ejecución
        await fetch(`${supabaseUrl}/rest/v1/alert_automation_rules?id=eq.${rule.id}`, {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            execution_count: rule.execution_count + 1,
            last_executed: new Date().toISOString()
          })
        });

        executedRules.push({
          rule_id: rule.id,
          rule_name: rule.name,
          action_result: actionResult,
          executed_at: new Date().toISOString()
        });
      }
    } catch (error) {
      console.error(`Error ejecutando regla ${rule.id}:`, error);
      executedRules.push({
        rule_id: rule.id,
        rule_name: rule.name,
        error: error.message,
        executed_at: new Date().toISOString()
      });
    }
  }

  return {
    alert_id: alertId,
    rules_evaluated: rules.length,
    rules_executed: executedRules.length,
    execution_results: executedRules
  };
}

// Crear nueva regla de automatización
async function createAutomationRule(supabaseUrl: string, serviceKey: string, userId: string, ruleData: any) {
  const newRule = {
    name: ruleData.name,
    description: ruleData.description,
    trigger_conditions: ruleData.trigger_conditions,
    actions: ruleData.actions,
    is_active: true,
    created_by: userId
  };

  const response = await fetch(`${supabaseUrl}/rest/v1/alert_automation_rules`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(newRule)
  });

  if (!response.ok) {
    throw new Error('Error creando regla de automatización');
  }

  const createdRule = await response.json();

  return {
    rule_id: createdRule[0]?.id,
    rule_name: newRule.name,
    created_successfully: true,
    created_at: new Date().toISOString()
  };
}

// Actualizar regla existente
async function updateAutomationRule(supabaseUrl: string, serviceKey: string, ruleId: string, ruleData: any) {
  const response = await fetch(`${supabaseUrl}/rest/v1/alert_automation_rules?id=eq.${ruleId}`, {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      ...ruleData,
      updated_at: new Date().toISOString()
    })
  });

  if (!response.ok) {
    throw new Error('Error actualizando regla de automatización');
  }

  return {
    rule_id: ruleId,
    updated_successfully: true,
    updated_at: new Date().toISOString()
  };
}

// Eliminar regla de automatización
async function deleteAutomationRule(supabaseUrl: string, serviceKey: string, ruleId: string) {
  const response = await fetch(`${supabaseUrl}/rest/v1/alert_automation_rules?id=eq.${ruleId}`, {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey
    }
  });

  if (!response.ok) {
    throw new Error('Error eliminando regla de automatización');
  }

  return {
    rule_id: ruleId,
    deleted_successfully: true,
    deleted_at: new Date().toISOString()
  };
}

// Ejecutar workflow
async function runWorkflow(supabaseUrl: string, serviceKey: string, workflowData: any) {
  const { workflow_type, alert_id, steps } = workflowData;
  
  let workflowResult = {};

  switch (workflow_type) {
    case 'critical_alert_workflow':
      workflowResult = await runCriticalAlertWorkflow(supabaseUrl, serviceKey, alert_id);
      break;
    
    case 'stock_reorder_workflow':
      workflowResult = await runStockReorderWorkflow(supabaseUrl, serviceKey, alert_id);
      break;
    
    case 'escalation_workflow':
      workflowResult = await runEscalationWorkflow(supabaseUrl, serviceKey, alert_id);
      break;
    
    case 'custom_workflow':
      workflowResult = await runCustomWorkflow(supabaseUrl, serviceKey, alert_id, steps);
      break;
    
    default:
      throw new Error(`Tipo de workflow no válido: ${workflow_type}`);
  }

  return {
    workflow_type,
    alert_id,
    result: workflowResult,
    executed_at: new Date().toISOString()
  };
}

// Resolución automática de alertas
async function autoResolveAlerts(supabaseUrl: string, serviceKey: string) {
  // Obtener alertas duplicadas o similares
  const duplicateAlertsQuery = `
    alert_type=eq.low_stock&is_resolved=eq.false&auto_generated=eq.true
  `;

  const alertsResponse = await fetch(`${supabaseUrl}/rest/v1/alerts?${duplicateAlertsQuery}&select=*`, {
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey
    }
  });

  const alerts = await alertsResponse.json();
  const resolvedAlerts = [];
  const duplicateGroups = groupDuplicateAlerts(alerts);

  for (const group of duplicateGroups) {
    if (group.length > 1) {
      // Mantener la más reciente, resolver las demás
      const keepAlert = group[0];
      const resolveAlerts = group.slice(1);

      for (const alert of resolveAlerts) {
        await fetch(`${supabaseUrl}/rest/v1/alerts?id=eq.${alert.id}`, {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            is_resolved: true,
            resolved_at: new Date().toISOString(),
            metadata: {
              ...alert.metadata,
              auto_resolved: true,
              resolved_reason: 'Duplicado de alerta más reciente',
              parent_alert_id: keepAlert.id
            }
          })
        });

        resolvedAlerts.push({
          resolved_alert_id: alert.id,
          kept_alert_id: keepAlert.id,
          resolved_reason: 'Duplicado'
        });
      }
    }
  }

  return {
    duplicate_groups_found: duplicateGroups.length,
    alerts_resolved: resolvedAlerts.length,
    resolved_alerts: resolvedAlerts
  };
}

// Workflow de alerta crítica
async function runCriticalAlertWorkflow(supabaseUrl: string, serviceKey: string, alertId: string) {
  const workflowSteps = [
    'notification_sent',
    'escalation_initiated',
    'assignment_made',
    'auto_resolve_check'
  ];

  const results = {};

  // Paso 1: Enviar notificaciones críticas
  await fetch(`${supabaseUrl}/functions/v1/send-notifications`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      type: 'alert_notification',
      alert_id: alertId,
      channels: ['push', 'email', 'sms']
    })
  });
  results[workflowSteps[0]] = true;

  // Paso 2: Iniciar escalación
  await fetch(`${supabaseUrl}/functions/v1/alert-automation`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      action: 'escalate_workflow',
      alert_id: alertId
    })
  });
  results[workflowSteps[1]] = true;

  // Paso 3: Asignar automáticamente
  await assignAlertAutomatically(supabaseUrl, serviceKey, alertId);
  results[workflowSteps[2]] = true;

  // Paso 4: Verificar resolución automática
  const autoResolveResult = await checkAutoResolveConditions(supabaseUrl, serviceKey, alertId);
  results[workflowSteps[3]] = autoResolveResult;

  return {
    workflow_name: 'critical_alert_workflow',
    steps_completed: workflowSteps.length,
    results: results,
    success: Object.values(results).every(r => r === true)
  };
}

// Workflow de reorden de stock
async function runStockReorderWorkflow(supabaseUrl: string, serviceKey: string, alertId: string) {
  // Obtener datos de la alerta
  const alertResponse = await fetch(`${supabaseUrl}/rest/v1/alerts?id=eq.${alertId}&select=*`, {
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
  const productId = alert.product_id;

  if (!productId) {
    return { error: 'No se puede ejecutar workflow sin product_id' };
  }

  // Obtener información del producto
  const productResponse = await fetch(`${supabaseUrl}/rest/v1/valve_products?id=eq.${productId}&select=*`, {
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey
    }
  });

  const products = await productResponse.json();
  if (products.length === 0) {
    throw new Error('Producto no encontrado');
  }

  const product = products[0];

  // Calcular cantidad de reorden
  const reorderQuantity = calculateReorderQuantity(product);
  
  // Generar orden de compra automática (simulado)
  const purchaseOrder = {
    product_id: productId,
    product_name: product.name,
    quantity: reorderQuantity,
    supplier_id: product.supplier_id || 'default',
    priority: alert.priority,
    estimated_delivery: getEstimatedDeliveryDate(7), // 7 días por defecto
    total_value: reorderQuantity * (product.price || 0),
    auto_generated: true
  };

  // Crear registro de orden de compra
  const poResponse = await fetch(`${supabaseUrl}/rest/v1/purchase_orders`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      ...purchaseOrder,
      created_from_alert_id: alertId
    })
  });

  // Notificar sobre la orden generada
  await fetch(`${supabaseUrl}/functions/v1/send-notifications`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      type: 'alert_notification',
      alert_id: alertId,
      channels: ['push', 'email'],
      template_data: {
        message: `Se ha generado automáticamente una orden de compra para ${product.name} (Cantidad: ${reorderQuantity})`
      }
    })
  });

  return {
    workflow_name: 'stock_reorder_workflow',
    purchase_order: purchaseOrder,
    reorder_quantity: reorderQuantity,
    estimated_cost: purchaseOrder.total_value,
    success: true
  };
}

// Verificar condiciones de automatización
async function checkAutomationConditions(supabaseUrl: string, serviceKey: string, conditions: any) {
  const results = {};

  // Verificar condiciones de stock
  if (conditions.stock_conditions) {
    results.stock_conditions = await evaluateStockConditions(conditions.stock_conditions, supabaseUrl, serviceKey);
  }

  // Verificar condiciones de tiempo
  if (conditions.time_conditions) {
    results.time_conditions = evaluateTimeConditions(conditions.time_conditions);
  }

  // Verificar condiciones de usuario
  if (conditions.user_conditions) {
    results.user_conditions = await evaluateUserConditions(conditions.user_conditions, supabaseUrl, serviceKey);
  }

  // Verificar condiciones de patrón
  if (conditions.pattern_conditions) {
    results.pattern_conditions = await evaluatePatternConditions(conditions.pattern_conditions, supabaseUrl, serviceKey);
  }

  const allConditionsMet = Object.values(results).every((result: any) => 
    typeof result === 'boolean' ? result : Object.values(result).every(v => v === true)
  );

  return {
    conditions_checked: Object.keys(results).length,
    conditions_met: allConditionsMet,
    results: results,
    checked_at: new Date().toISOString()
  };
}

// Funciones auxiliares

async function evaluateRuleConditions(conditions: any, alertId: string, triggerData: any, supabaseUrl: string, serviceKey: string): Promise<boolean> {
  // Evaluar condiciones complejas de la regla
  const { alert_conditions, time_conditions, pattern_conditions } = conditions;

  let allConditionsMet = true;

  // Evaluar condiciones de alerta
  if (alert_conditions) {
    const alertData = await getAlertData(alertId, supabaseUrl, serviceKey);
    const alertMatch = evaluateAlertConditions(alertData, alert_conditions);
    allConditionsMet &&= alertMatch;
  }

  // Evaluar condiciones de tiempo
  if (time_conditions) {
    const timeMatch = evaluateTimeConditions(time_conditions);
    allConditionsMet &&= timeMatch;
  }

  // Evaluar condiciones de patrón
  if (pattern_conditions) {
    const patternMatch = await evaluatePatternConditions(pattern_conditions, supabaseUrl, serviceKey);
    allConditionsMet &&= patternMatch;
  }

  return allConditionsMet;
}

async function executeRuleActions(actions: any, alertId: string, rule: any, supabaseUrl: string, serviceKey: string) {
  const actionResults = {};

  for (const action of actions) {
    try {
      switch (action.type) {
        case 'resolve_alert':
          await resolveAlert(alertId, action.parameters, supabaseUrl, serviceKey);
          actionResults[action.type] = true;
          break;
        
        case 'assign_alert':
          await assignAlert(alertId, action.parameters, supabaseUrl, serviceKey);
          actionResults[action.type] = true;
          break;
        
        case 'send_notification':
          await sendActionNotification(alertId, action.parameters, supabaseUrl, serviceKey);
          actionResults[action.type] = true;
          break;
        
        case 'create_task':
          await createActionTask(alertId, action.parameters, supabaseUrl, serviceKey);
          actionResults[action.type] = true;
          break;
        
        case 'escalate':
          await escalateAlert(alertId, action.parameters, supabaseUrl, serviceKey);
          actionResults[action.type] = true;
          break;
        
        case 'webhook':
          await callWebhook(action.parameters);
          actionResults[action.type] = true;
          break;
        
        default:
          actionResults[action.type] = false;
      }
    } catch (error) {
      actionResults[action.type] = { success: false, error: error.message };
    }
  }

  return actionResults;
}

async function getAlertData(alertId: string, supabaseUrl: string, serviceKey: string) {
  const response = await fetch(`${supabaseUrl}/rest/v1/alerts?id=eq.${alertId}&select=*`, {
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey
    }
  });

  const alerts = await response.json();
  return alerts.length > 0 ? alerts[0] : null;
}

function evaluateAlertConditions(alertData: any, conditions: any): boolean {
  if (!alertData) return false;

  // Evaluar prioridad
  if (conditions.priority && !conditions.priority.includes(alertData.priority)) {
    return false;
  }

  // Evaluar tipo
  if (conditions.alert_type && alertData.alert_type !== conditions.alert_type) {
    return false;
  }

  // Evaluar estado
  if (conditions.is_resolved !== undefined && alertData.is_resolved !== conditions.is_resolved) {
    return false;
  }

  return true;
}

function evaluateTimeConditions(conditions: any): boolean {
  const now = new Date();

  // Evaluar hora del día
  if (conditions.hours) {
    const currentHour = now.getHours();
    if (currentHour < conditions.hours.start || currentHour > conditions.hours.end) {
      return false;
    }
  }

  // Evaluar días de la semana
  if (conditions.days_of_week) {
    const currentDay = now.getDay();
    if (!conditions.days_of_week.includes(currentDay)) {
      return false;
    }
  }

  // Evaluar fecha específica
  if (conditions.specific_date) {
    const targetDate = new Date(conditions.specific_date);
    if (now.toDateString() !== targetDate.toDateString()) {
      return false;
    }
  }

  return true;
}

async function evaluatePatternConditions(conditions: any, supabaseUrl: string, serviceKey: string): Promise<boolean> {
  // Evaluar patrones de alertas similares
  if (conditions.similar_alerts_count) {
    const similarAlertsResponse = await fetch(
      `${supabaseUrl}/rest/v1/alerts?alert_type=eq.${conditions.alert_type}&created_at=gte.${getDateHoursAgo(24)}&select=id`,
      {
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey
        }
      }
    );

    const similarAlerts = await similarAlertsResponse.json();
    if (similarAlerts.length < conditions.similar_alerts_count) {
      return false;
    }
  }

  // Evaluar frecuencia de alertas
  if (conditions.alert_frequency) {
    const frequencyResponse = await fetch(
      `${supabaseUrl}/rest/v1/alerts?alert_type=eq.${conditions.alert_type}&created_at=gte.${getDateHoursAgo(conditions.alert_frequency.period_hours)}&select=id`,
      {
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey
        }
      }
    );

    const frequencyAlerts = await frequencyResponse.json();
    if (frequencyAlerts.length < conditions.alert_frequency.min_count) {
      return false;
    }
  }

  return true;
}

function groupDuplicateAlerts(alerts: any[]) {
  const groups = new Map<string, any[]>();

  alerts.forEach(alert => {
    // Agrupar por tipo de alerta y producto
    const key = `${alert.alert_type}_${alert.product_id || 'no_product'}`;
    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key)!.push(alert);
  });

  return Array.from(groups.values());
}

async function assignAlertAutomatically(supabaseUrl: string, serviceKey: string, alertId: string) {
  // Lógica simple de asignación automática
  // En un sistema real, esto sería más sofisticado considerando disponibilidad, carga de trabajo, etc.
  const assignmentRules = {
    'low_stock': 'inventory_manager',
    'system': 'technical_support',
    'expiration': 'quality_control'
  };

  // Obtener datos de la alerta
  const alertData = await getAlertData(alertId, supabaseUrl, serviceKey);
  if (!alertData) return;

  const assignmentRole = assignmentRules[alertData.alert_type] || 'general';

  // En un sistema real, aquí se obtendría el usuario correspondiente al rol
  const assignedUserId = '00000000-0000-0000-0000-000000000001'; // ID por defecto

  await fetch(`${supabaseUrl}/rest/v1/alerts?id=eq.${alertId}`, {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      assigned_to: assignedUserId,
      metadata: {
        ...alertData.metadata,
        auto_assigned: true,
        assigned_role: assignmentRole
      }
    })
  });
}

async function checkAutoResolveConditions(supabaseUrl: string, serviceKey: string, alertId: string) {
  // Verificar si la alerta puede resolverse automáticamente
  // Esto podría incluir verificar si el problema se ha solucionado
  
  const alertData = await getAlertData(alertId, supabaseUrl, serviceKey);
  if (!alertData) return false;

  // Ejemplo: si es una alerta de stock bajo y el stock se ha incrementado
  if (alertData.alert_type === 'low_stock' && alertData.product_id) {
    const productResponse = await fetch(`${supabaseUrl}/rest/v1/valve_products?id=eq.${alertData.product_id}&select=stock,minimum_stock`, {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    });

    const products = await productResponse.json();
    if (products.length > 0) {
      const product = products[0];
      if (product.stock > (product.minimum_stock || 0)) {
        // Auto-resolver si el stock está por encima del mínimo
        await fetch(`${supabaseUrl}/rest/v1/alerts?id=eq.${alertId}`, {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            is_resolved: true,
            resolved_at: new Date().toISOString(),
            metadata: {
              ...alertData.metadata,
              auto_resolved: true,
              resolution_reason: 'Stock restaurado automáticamente'
            }
          })
        });
        return true;
      }
    }
  }

  return false;
}

function calculateReorderQuantity(product: any): number {
  const currentStock = product.stock || 0;
  const minimumStock = product.minimum_stock || 10;
  const reorderPoint = minimumStock * 2;
  
  // Ordenar hasta el punto de reorden
  return Math.max(reorderPoint - currentStock, minimumStock);
}

function getEstimatedDeliveryDate(daysFromNow: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  return date.toISOString();
}

async function evaluateStockConditions(conditions: any, supabaseUrl: string, serviceKey: string) {
  const results = {};

  if (conditions.product_id) {
    const productResponse = await fetch(`${supabaseUrl}/rest/v1/valve_products?id=eq.${conditions.product_id}&select=stock,minimum_stock`, {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    });

    const products = await productResponse.json();
    if (products.length > 0) {
      const product = products[0];
      
      results.stock_below_minimum = product.stock <= (product.minimum_stock || 0);
      results.stock_percentage = product.minimum_stock > 0 ? (product.stock / product.minimum_stock) * 100 : 100;
      results.needs_reorder = product.stock <= ((product.minimum_stock || 0) * 0.5);
    }
  }

  return results;
}

async function evaluateUserConditions(conditions: any, supabaseUrl: string, serviceKey: string) {
  const results = {};

  if (conditions.user_roles) {
    // En un sistema real, aquí se verificarían los roles del usuario
    results.user_has_required_role = true; // Simplificado
  }

  if (conditions.user_online) {
    // Verificar si el usuario está en línea
    results.user_online_status = true; // Simplificado
  }

  return results;
}

// Funciones de acciones específicas
async function resolveAlert(alertId: string, parameters: any, supabaseUrl: string, serviceKey: string) {
  await fetch(`${supabaseUrl}/rest/v1/alerts?id=eq.${alertId}`, {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      is_resolved: true,
      resolved_at: new Date().toISOString(),
      metadata: {
        auto_resolved_by_rule: true,
        resolution_note: parameters.note || 'Resuelto automáticamente por regla'
      }
    })
  });
}

async function assignAlert(alertId: string, parameters: any, supabaseUrl: string, serviceKey: string) {
  await fetch(`${supabaseUrl}/rest/v1/alerts?id=eq.${alertId}`, {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      assigned_to: parameters.user_id,
      metadata: {
        auto_assigned_by_rule: true,
        assignment_note: parameters.note || 'Asignado automáticamente por regla'
      }
    })
  });
}

async function sendActionNotification(alertId: string, parameters: any, supabaseUrl: string, serviceKey: string) {
  await fetch(`${supabaseUrl}/functions/v1/send-notifications`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      type: 'alert_notification',
      alert_id: alertId,
      channels: parameters.channels || ['push'],
      template_data: parameters.template_data
    })
  });
}

async function createActionTask(alertId: string, parameters: any, supabaseUrl: string, serviceKey: string) {
  // Crear tarea en un sistema de tareas (simulado)
  const taskData = {
    title: parameters.title || 'Tarea generada por alerta',
    description: parameters.description || 'Tarea creada automáticamente desde una regla de alerta',
    related_alert_id: alertId,
    priority: parameters.priority || 'medium',
    status: 'pending',
    auto_generated: true
  };

  // Aquí se integraría con un sistema de gestión de tareas
  console.log('Tarea creada:', taskData);
}

async function escalateAlert(alertId: string, parameters: any, supabaseUrl: string, serviceKey: string) {
  await fetch(`${supabaseUrl}/functions/v1/alert-automation`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      action: 'escalate_workflow',
      alert_id: alertId
    })
  });
}

async function callWebhook(parameters: any) {
  if (parameters.url) {
    await fetch(parameters.url, {
      method: parameters.method || 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...parameters.headers
      },
      body: JSON.stringify(parameters.data || {})
    });
  }
}

async function executeEscalationWorkflow(supabaseUrl: string, serviceKey: string, alertId: string) {
  // Implementar workflow de escalación
  const alertData = await getAlertData(alertId, supabaseUrl, serviceKey);
  if (!alertData) return { error: 'Alerta no encontrada' };

  const escalationLevel = (alertData.escalation_level || 0) + 1;

  await fetch(`${supabaseUrl}/rest/v1/alerts?id=eq.${alertId}`, {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      escalation_level: escalationLevel,
      metadata: {
        ...alertData.metadata,
        escalated_at: new Date().toISOString(),
        escalation_reason: 'Workflow automático'
      }
    })
  });

  // Enviar notificaciones de escalación
  await sendActionNotification(alertId, {
    channels: ['push', 'email', 'sms'],
    template_data: {
      title: 'Alerta Escalada',
      message: `La alerta ha sido escalada al nivel ${escalationLevel}`
    }
  }, supabaseUrl, serviceKey);

  return {
    alert_id: alertId,
    escalation_level: escalationLevel,
    escalated_at: new Date().toISOString()
  };
}

async function runEscalationWorkflow(supabaseUrl: string, serviceKey: string, alertId: string) {
  return await executeEscalationWorkflow(supabaseUrl, serviceKey, alertId);
}

async function runCustomWorkflow(supabaseUrl: string, serviceKey: string, alertId: string, steps: any[]) {
  const results = {};

  for (const step of steps) {
    try {
      switch (step.type) {
        case 'condition':
          const conditionResult = await checkAutomationConditions(supabaseUrl, serviceKey, step.parameters);
          results[step.name] = conditionResult.conditions_met;
          break;
        
        case 'action':
          await executeRuleActions([step.parameters], alertId, {}, supabaseUrl, serviceKey);
          results[step.name] = true;
          break;
        
        case 'notification':
          await sendActionNotification(alertId, step.parameters, supabaseUrl, serviceKey);
          results[step.name] = true;
          break;
        
        default:
          results[step.name] = false;
      }
    } catch (error) {
      results[step.name] = { success: false, error: error.message };
    }
  }

  return {
    workflow_type: 'custom',
    steps_executed: steps.length,
    results: results
  };
}

// Funciones auxiliares
function getDateHoursAgo(hours: number): string {
  const date = new Date();
  date.setHours(date.getHours() - hours);
  return date.toISOString();
}