// Edge Function: process-alerts
// Procesa y gestiona alertas automáticas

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
    const { action, alert_id, product_id, alert_type, priority } = await req.json();

    // Conectar a Supabase
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    let result = {};

    switch (action) {
      case 'generate_stock_alerts':
        result = await generateStockAlerts(supabaseUrl, supabaseServiceKey);
        break;
      
      case 'process_predictive_alerts':
        result = await processPredictiveAlerts(supabaseUrl, supabaseServiceKey);
        break;
      
      case 'escalate_alerts':
        result = await escalateAlerts(supabaseUrl, supabaseServiceKey);
        break;
      
      case 'cleanup_alerts':
        result = await cleanupAlerts(supabaseUrl, supabaseServiceKey);
        break;
      
      case 'calculate_stock_days':
        result = await calculateStockDays(supabaseUrl, supabaseServiceKey, product_id);
        break;
      
      default:
        throw new Error(`Acción no válida: ${action}`);
    }

    return new Response(JSON.stringify({ success: true, data: result }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Error procesando alertas:', error);
    
    return new Response(JSON.stringify({
      error: {
        code: 'ALERT_PROCESSING_ERROR',
        message: error.message
      }
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

// Función para generar alertas de stock
async function generateStockAlerts(supabaseUrl: string, serviceKey: string) {
  const response = await fetch(`${supabaseUrl}/rest/v1/valve_products?select=*`, {
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey
    }
  });

  if (!response.ok) {
    throw new Error('Error obteniendo productos');
  }

  const products = await response.json();
  const alertsGenerated = [];

  for (const product of products) {
    if (product.stock <= (product.minimum_stock || 0)) {
      // Calcular días restantes
      const stockDays = await calculateProductStockDays(supabaseUrl, serviceKey, product.id);
      
      // Determinar prioridad
      let alertPriority = 'medium';
      if (product.stock === 0) alertPriority = 'critical';
      else if (stockDays <= 2) alertPriority = 'critical';
      else if (stockDays <= 5) alertPriority = 'high';

      // Crear alerta
      const alertData = {
        alert_type: 'low_stock',
        priority: alertPriority,
        title: 'Alerta de Stock Bajo',
        message: `El producto "${product.name}" tiene stock bajo. Stock actual: ${product.stock}, Mínimo: ${product.minimum_stock || 0}. Días estimados restantes: ${stockDays}`,
        product_id: product.id,
        auto_generated: true,
        metadata: {
          current_stock: product.stock,
          minimum_stock: product.minimum_stock,
          predicted_days_remaining: stockDays
        }
      };

      const alertResponse = await fetch(`${supabaseUrl}/rest/v1/alerts`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(alertData)
      });

      if (alertResponse.ok) {
        alertsGenerated.push({
          product_id: product.id,
          product_name: product.name,
          priority: alertPriority,
          stock_days: stockDays
        });
      }
    }
  }

  return {
    alerts_generated: alertsGenerated.length,
    details: alertsGenerated
  };
}

// Función para procesar alertas predictivas
async function processPredictiveAlerts(supabaseUrl: string, serviceKey: string) {
  // Obtener productos con bajo movimiento o tendencias negativas
  const response = await fetch(`${supabaseUrl}/rest/v1/rpc/calculate_stock_days_remaining`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey,
      'Content-Type': 'application/json'
    }
  });

  const predictions = await response.json();
  const predictiveAlerts = [];

  for (const prediction of predictions) {
    if (prediction.days_remaining <= 7 && prediction.stock <= prediction.minimum_stock) {
      // Crear alerta predictiva
      const alertData = {
        alert_type: 'low_stock',
        priority: prediction.days_remaining <= 2 ? 'critical' : 'high',
        title: 'Predicción de Agotamiento de Stock',
        message: `Predicción: El producto ${prediction.product_name} se agotará en ${prediction.days_remaining} días basado en patrones de uso.`,
        product_id: prediction.product_id,
        auto_generated: true,
        metadata: {
          analysis_type: 'demand_forecast',
          predicted_days_remaining: prediction.days_remaining,
          confidence_level: 0.85,
          model_version: 'v1.0'
        }
      };

      await fetch(`${supabaseUrl}/rest/v1/alerts`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(alertData)
      });

      predictiveAlerts.push(prediction);
    }
  }

  return {
    predictive_alerts: predictiveAlerts.length,
    predictions: predictiveAlerts
  };
}

// Función para escalar alertas
async function escalateAlerts(supabaseUrl: string, serviceKey: string) {
  // Obtener alertas críticas sin resolver que han pasado el tiempo de escalación
  const escalationQuery = `
    escalation_level < 3 
    AND priority IN ('critical', 'high')
    AND is_resolved = false
    AND created_at < NOW() - INTERVAL '${getEscalationTimeout()} minutes'
  `;

  const response = await fetch(`${supabaseUrl}/rest/v1/alerts?select=*&${escalationQuery}`, {
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey
    }
  });

  const alertsToEscalate = await response.json();
  let escalatedCount = 0;

  for (const alert of alertsToEscalate) {
    // Incrementar nivel de escalación
    await fetch(`${supabaseUrl}/rest/v1/alerts?id=eq.${alert.id}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        escalation_level: alert.escalation_level + 1,
        metadata: {
          ...alert.metadata,
          escalated_at: new Date().toISOString(),
          escalation_reason: 'Timeout de resolución'
        }
      })
    });

    escalatedCount++;
  }

  return {
    alerts_escalated: escalatedCount,
    escalation_timeout: getEscalationTimeout()
  };
}

// Función para limpiar alertas antiguas
async function cleanupAlerts(supabaseUrl: string, serviceKey: string) {
  const response = await fetch(`${supabaseUrl}/rest/v1/rpc/cleanup_old_alerts`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey,
      'Content-Type': 'application/json'
    }
  });

  const result = await response.json();
  
  return {
    alerts_cleaned: result,
    cleanup_date: new Date().toISOString()
  };
}

// Función para calcular días de stock de un producto
async function calculateStockDays(supabaseUrl: string, serviceKey: string, productId: string) {
  const response = await fetch(`${supabaseUrl}/rest/v1/rpc/calculate_stock_days_remaining`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ product_uuid: productId })
  });

  return await response.json();
}

// Función auxiliar para calcular días de stock de un producto
async function calculateProductStockDays(supabaseUrl: string, serviceKey: string, productId: string): Promise<number> {
  // Obtener stock actual
  const productResponse = await fetch(`${supabaseUrl}/rest/v1/valve_products?id=eq.${productId}&select=stock,minimum_stock`, {
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey
    }
  });

  const products = await productResponse.json();
  if (products.length === 0) return 0;

  const product = products[0];
  const currentStock = product.stock || 0;

  // Calcular uso promedio diario de los últimos 30 días
  const movementResponse = await fetch(
    `${supabaseUrl}/rest/v1/inventory_movements?product_id=eq.${productId}&movement_date=gte.${getDateDaysAgo(30)}&select=movement_type,quantity,movement_date`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    }
  );

  const movements = await movementResponse.json();
  const dailyUsage = calculateAverageDailyUsage(movements);

  if (dailyUsage === 0) return 999; // Sin movimiento

  return Math.max(0, Math.round(currentStock / dailyUsage));
}

// Función auxiliar para calcular uso promedio diario
function calculateAverageDailyUsage(movements: any[]): number {
  if (movements.length === 0) return 0;

  const dailyUsage = new Map<string, number>();
  
  movements.forEach(movement => {
    const date = movement.movement_date.split('T')[0];
    const currentUsage = dailyUsage.get(date) || 0;
    
    // Sumar exits como uso positivo, entradas como negativo
    const usage = movement.movement_type === 'exit' ? movement.quantity : -movement.quantity;
    dailyUsage.set(date, currentUsage + usage);
  });

  const totalUsage = Array.from(dailyUsage.values()).reduce((sum, usage) => sum + Math.max(0, usage), 0);
  const daysWithUsage = dailyUsage.size;
  
  return daysWithUsage > 0 ? totalUsage / daysWithUsage : 0;
}

// Funciones auxiliares
function getEscalationTimeout(): number {
  return 15; // 15 minutos para críticas, se puede hacer configurable
}

function getDateDaysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString().split('T')[0];
}