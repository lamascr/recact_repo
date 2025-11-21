// Edge Function: calculate-valve-stats
// Calcula estadísticas del dashboard para válvulas hidráulicas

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

    // Obtener total de productos
    const productsRes = await fetch(`${supabaseUrl}/rest/v1/valve_products?select=id,status,category_id`, {
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
      },
    });
    const products = await productsRes.json();
    const totalProducts = products.length;
    const activeProducts = products.filter((p: any) => p.status === 'active').length;

    // Obtener stock total
    const stockRes = await fetch(`${supabaseUrl}/rest/v1/inventory_stock?select=quantity,total_value`, {
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
      },
    });
    const stock = await stockRes.json();
    const totalQuantity = stock.reduce((sum: number, s: any) => sum + Number(s.quantity || 0), 0);
    const totalValue = stock.reduce((sum: number, s: any) => sum + Number(s.total_value || 0), 0);

    // Obtener categorías
    const categoriesRes = await fetch(`${supabaseUrl}/rest/v1/valve_categories?select=id,name,code`, {
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
      },
    });
    const categories = await categoriesRes.json();

    // Contar productos por categoría
    const productsByCategory = categories.map((cat: any) => {
      const count = products.filter((p: any) => p.category_id === cat.id).length;
      return {
        category: cat.name,
        code: cat.code,
        count,
      };
    });

    // Obtener ubicaciones
    const locationsRes = await fetch(`${supabaseUrl}/rest/v1/stock_locations?select=id,name,code&is_active=eq.true`, {
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
      },
    });
    const locations = await locationsRes.json();

    // Stock por ubicación
    const stockByLocation = await Promise.all(
      locations.map(async (loc: any) => {
        const locStockRes = await fetch(
          `${supabaseUrl}/rest/v1/inventory_stock?location_id=eq.${loc.id}&select=quantity,total_value`,
          {
            headers: {
              'apikey': supabaseKey,
              'Authorization': `Bearer ${supabaseKey}`,
            },
          }
        );
        const locStock = await locStockRes.json();
        const qty = locStock.reduce((sum: number, s: any) => sum + Number(s.quantity || 0), 0);
        const val = locStock.reduce((sum: number, s: any) => sum + Number(s.total_value || 0), 0);
        
        return {
          location: loc.name,
          code: loc.code,
          quantity: qty,
          value: val,
        };
      })
    );

    // Obtener alertas activas
    const alertsRes = await fetch(`${supabaseUrl}/rest/v1/stock_alerts?is_active=eq.true&select=id,severity`, {
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
      },
    });
    const alerts = await alertsRes.json();
    const activeAlerts = alerts.length;
    const criticalAlerts = alerts.filter((a: any) => a.severity === 'high' || a.severity === 'critical').length;

    // Movimientos recientes (últimos 7 días)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const movementsRes = await fetch(
      `${supabaseUrl}/rest/v1/inventory_movements?movement_date=gte.${sevenDaysAgo.toISOString()}&select=id,movement_type,quantity`,
      {
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
        },
      }
    );
    const movements = await movementsRes.json();
    const recentMovements = movements.length;

    return new Response(JSON.stringify({
      data: {
        summary: {
          totalProducts,
          activeProducts,
          totalQuantity: Math.round(totalQuantity),
          totalValue: Math.round(totalValue * 100) / 100,
          activeAlerts,
          criticalAlerts,
          recentMovements,
          locations: locations.length,
        },
        productsByCategory,
        stockByLocation,
        calculatedAt: new Date().toISOString(),
      },
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (error: any) {
    return new Response(JSON.stringify({
      error: {
        code: 'CALCULATION_ERROR',
        message: error.message,
      },
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
