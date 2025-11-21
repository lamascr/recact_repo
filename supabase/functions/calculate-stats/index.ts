import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Max-Age': '86400',
};

interface StatsRequest {
  includeAlerts?: boolean;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Obtener parámetros de la solicitud
    const body = await req.json().catch(() => ({})) as StatsRequest;
    const includeAlerts = body.includeAlerts ?? true;

    // Calcular estadísticas de productos
    const { data: products, error: productsError } = await supabase
      .from('products')
      .select('unit_price, stock_current, stock_minimum')
      .eq('is_active', true);

    if (productsError) {
      throw new Error(`Error al cargar productos: ${productsError.message}`);
    }

    // Calcular métricas
    const totalProducts = products.length;
    const inventoryValue = products.reduce((sum, p) => sum + (p.unit_price * p.stock_current), 0);
    const criticalProducts = products.filter(p => p.stock_current <= p.stock_minimum).length;

    // Calcular alertas si se solicita
    let activeAlerts = 0;
    let alertsData = null;

    if (includeAlerts) {
      const { data: alerts, error: alertsError } = await supabase
        .from('alerts')
        .select('*')
        .eq('is_resolved', false)
        .order('created_at', { ascending: false })
        .limit(5);

      if (alertsError) {
        console.warn('Error al cargar alertas:', alertsError.message);
      } else {
        activeAlerts = alerts?.length || 0;
        alertsData = alerts;
      }
    }

    // Calcular movimientos recientes para gráfico (últimas 4 semanas)
    const fourWeeksAgo = new Date();
    fourWeeksAgo.setDate(fourWeeksAgo.getDate() - 28);

    const { data: movements, error: movementsError } = await supabase
      .from('inventory_movements')
      .select('movement_type, quantity, created_at')
      .gte('created_at', fourWeeksAgo.toISOString());

    let weeklyData = { entries: [0, 0, 0, 0], exits: [0, 0, 0, 0] };

    if (!movementsError && movements) {
      // Agrupar por semanas
      const now = new Date();
      movements.forEach(m => {
        const movementDate = new Date(m.created_at);
        const weeksAgo = Math.floor((now.getTime() - movementDate.getTime()) / (7 * 24 * 60 * 60 * 1000));
        const weekIndex = 3 - Math.min(weeksAgo, 3);
        
        if (m.movement_type === 'entry') {
          weeklyData.entries[weekIndex] += m.quantity;
        } else if (m.movement_type === 'exit') {
          weeklyData.exits[weekIndex] += m.quantity;
        }
      });
    }

    const result = {
      stats: {
        totalProducts,
        inventoryValue: Math.round(inventoryValue * 100) / 100,
        activeAlerts,
        criticalProducts,
      },
      alerts: alertsData,
      chartData: weeklyData,
      timestamp: new Date().toISOString(),
    };

    return new Response(JSON.stringify({ data: result }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    console.error('Error en calculate-stats:', error);
    
    return new Response(JSON.stringify({
      error: {
        code: 'CALCULATION_ERROR',
        message: error.message || 'Error al calcular estadísticas',
      }
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
