// Edge Function: stock-alert-processor
// Procesa y genera alertas de stock automáticas

Deno.serve(async (req) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Max-Age': '86400',
  };

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';

    // Obtener umbrales de configuración
    const configRes = await fetch(
      `${supabaseUrl}/rest/v1/system_config?config_key=in.(low_stock_percentage,critical_stock_percentage)&select=*`,
      {
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
        },
      }
    );
    const configs = await configRes.json();
    const lowStockPct = Number(configs.find((c: any) => c.config_key === 'low_stock_percentage')?.config_value || 30);
    const criticalStockPct = Number(configs.find((c: any) => c.config_key === 'critical_stock_percentage')?.config_value || 10);

    // Obtener inventario con productos y ubicaciones
    const stockRes = await fetch(
      `${supabaseUrl}/rest/v1/inventory_stock?select=*,valve_products(id,name,sku),stock_locations(id,name,code)`,
      {
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
        },
      }
    );
    const stockData = await stockRes.json();

    let alertsCreated = 0;
    const newAlerts = [];

    for (const stock of stockData) {
      if (!stock.min_stock || stock.min_stock === 0) continue;

      const currentQty = Number(stock.quantity || 0);
      const minStock = Number(stock.min_stock || 0);
      const reorderPoint = Number(stock.reorder_point || minStock);

      // Calcular porcentaje
      const percentage = (currentQty / minStock) * 100;

      let alertType = '';
      let severity = 'medium';
      let message = '';

      if (percentage <= criticalStockPct) {
        alertType = 'critical_stock';
        severity = 'critical';
        message = `Stock crítico: ${stock.valve_products?.name} en ${stock.stock_locations?.name}. Cantidad actual: ${currentQty}, Mínimo: ${minStock}`;
      } else if (percentage <= lowStockPct) {
        alertType = 'low_stock';
        severity = 'high';
        message = `Stock bajo: ${stock.valve_products?.name} en ${stock.stock_locations?.name}. Cantidad actual: ${currentQty}, Punto de reorden: ${reorderPoint}`;
      } else if (currentQty <= reorderPoint) {
        alertType = 'reorder_point';
        severity = 'medium';
        message = `Punto de reorden alcanzado: ${stock.valve_products?.name} en ${stock.stock_locations?.name}. Considere realizar pedido.`;
      }

      if (alertType) {
        // Verificar si ya existe una alerta activa para este producto/ubicación
        const existingAlertRes = await fetch(
          `${supabaseUrl}/rest/v1/stock_alerts?product_id=eq.${stock.product_id}&location_id=eq.${stock.location_id}&alert_type=eq.${alertType}&is_active=eq.true&select=id`,
          {
            headers: {
              'apikey': supabaseKey,
              'Authorization': `Bearer ${supabaseKey}`,
            },
          }
        );
        const existingAlerts = await existingAlertRes.json();

        if (existingAlerts.length === 0) {
          // Crear nueva alerta
          newAlerts.push({
            product_id: stock.product_id,
            location_id: stock.location_id,
            alert_type: alertType,
            severity,
            message,
            threshold_value: alertType === 'reorder_point' ? reorderPoint : minStock,
            current_value: currentQty,
            is_active: true,
            acknowledged: false,
          });
        }
      }
    }

    // Insertar nuevas alertas
    if (newAlerts.length > 0) {
      await fetch(`${supabaseUrl}/rest/v1/stock_alerts`, {
        method: 'POST',
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal',
        },
        body: JSON.stringify(newAlerts),
      });
      alertsCreated = newAlerts.length;
    }

    return new Response(JSON.stringify({
      success: true,
      data: {
        alerts_created: alertsCreated,
        stock_items_checked: stockData.length,
        thresholds: {
          low_stock_percentage: lowStockPct,
          critical_stock_percentage: criticalStockPct,
        },
        processed_at: new Date().toISOString(),
      },
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (error: any) {
    return new Response(JSON.stringify({
      error: {
        code: 'ALERT_PROCESSING_ERROR',
        message: error.message,
      },
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
