// Edge Function: advanced-analytics
// Cálculo de métricas avanzadas y KPIs del inventario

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

  const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';

  try {
    const { analytics_type = 'dashboard', date_range = 7 } = await req.json().catch(() => ({}));

    // Obtener productos
    const productsRes = await fetch(
      `${supabaseUrl}/rest/v1/products?select=*,categories(name,color)`,
      {
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
        }
      }
    );
    const products = await productsRes.json();

    // Obtener movimientos recientes
    const movementsRes = await fetch(
      `${supabaseUrl}/rest/v1/inventory_movements?select=*&order=movement_date.desc&limit=100`,
      {
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
        }
      }
    );
    const movements = await movementsRes.json();

    // Obtener alertas activas
    const alertsRes = await fetch(
      `${supabaseUrl}/rest/v1/alerts?select=*&is_active=eq.true`,
      {
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
        }
      }
    );
    const alerts = await alertsRes.json();

    // Calcular métricas
    const analytics = calculateAdvancedAnalytics(products, movements, alerts, date_range);

    return new Response(JSON.stringify({
      success: true,
      data: analytics
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error: any) {
    console.error('Error calculando analytics:', error);
    return new Response(JSON.stringify({
      error: {
        code: 'ANALYTICS_ERROR',
        message: error.message
      }
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

function calculateAdvancedAnalytics(products: any[], movements: any[], alerts: any[], dateRange: number) {
  // KPIs principales
  const totalProducts = products.length;
  const totalValue = products.reduce((sum, p) => sum + (p.unit_price * p.stock_current || 0), 0);
  const criticalStock = products.filter(p => p.stock_current <= p.stock_minimum).length;
  const outOfStock = products.filter(p => p.stock_current === 0).length;
  
  // Productos por categoría
  const byCategory: Record<string, any> = {};
  products.forEach(p => {
    const catName = p.categories?.name || 'Sin categoría';
    if (!byCategory[catName]) {
      byCategory[catName] = {
        name: catName,
        count: 0,
        value: 0,
        color: p.categories?.color || '#6B7280'
      };
    }
    byCategory[catName].count++;
    byCategory[catName].value += (p.unit_price * p.stock_current || 0);
  });

  const categoryData = Object.values(byCategory).sort((a, b) => b.count - a.count);

  // Análisis ABC (clasificación por valor)
  const sortedByValue = [...products]
    .map(p => ({
      ...p,
      totalValue: (p.unit_price * p.stock_current || 0)
    }))
    .sort((a, b) => b.totalValue - a.totalValue);

  let accumulatedValue = 0;
  const abcAnalysis = sortedByValue.map(p => {
    accumulatedValue += p.totalValue;
    const percentage = (accumulatedValue / totalValue) * 100;
    let classification = 'C';
    if (percentage <= 80) classification = 'A';
    else if (percentage <= 95) classification = 'B';
    
    return {
      sku: p.sku,
      name: p.name,
      value: p.totalValue,
      classification
    };
  });

  // Top 10 productos por valor
  const top10Products = sortedByValue.slice(0, 10).map(p => ({
    sku: p.sku,
    name: p.name,
    stock: p.stock_current,
    value: p.totalValue,
    category: p.categories?.name || 'Sin categoría'
  }));

  // Movimientos en el período
  const recentMovements = movements.slice(0, dateRange).map(m => ({
    date: m.movement_date,
    type: m.movement_type,
    quantity: m.quantity,
    product_id: m.product_id
  }));

  // Tendencias de stock (últimos 7 días simulado)
  const stockTrend = generateStockTrend(products, movements, dateRange);

  // Productos sin movimiento (estancados)
  const lastMovementDates = new Map();
  movements.forEach(m => {
    if (!lastMovementDates.has(m.product_id)) {
      lastMovementDates.set(m.product_id, new Date(m.movement_date));
    }
  });

  const stagnantProducts = products
    .filter(p => {
      const lastMove = lastMovementDates.get(p.id);
      if (!lastMove) return true;
      const daysSinceMove = (Date.now() - lastMove.getTime()) / (1000 * 60 * 60 * 24);
      return daysSinceMove > 30;
    })
    .map(p => ({
      sku: p.sku,
      name: p.name,
      stock: p.stock_current,
      daysSinceMovement: lastMovementDates.has(p.id) 
        ? Math.floor((Date.now() - lastMovementDates.get(p.id).getTime()) / (1000 * 60 * 60 * 24))
        : 999
    }))
    .sort((a, b) => b.daysSinceMovement - a.daysSinceMovement)
    .slice(0, 10);

  // Rotación promedio
  const totalMovements = movements.length;
  const avgRotation = totalProducts > 0 ? totalMovements / totalProducts : 0;

  return {
    kpis: {
      totalProducts,
      totalValue: Math.round(totalValue * 100) / 100,
      criticalStock,
      outOfStock,
      activeAlerts: alerts.length,
      avgRotation: Math.round(avgRotation * 100) / 100,
      inventoryHealth: calculateInventoryHealth(products)
    },
    categoryDistribution: categoryData,
    abcAnalysis: abcAnalysis.slice(0, 20),
    abcSummary: {
      classA: abcAnalysis.filter(p => p.classification === 'A').length,
      classB: abcAnalysis.filter(p => p.classification === 'B').length,
      classC: abcAnalysis.filter(p => p.classification === 'C').length
    },
    top10Products,
    recentMovements,
    stockTrend,
    stagnantProducts,
    alerts: alerts.map(a => ({
      type: a.alert_type,
      severity: a.severity,
      message: a.message,
      created_at: a.created_at
    }))
  };
}

function calculateInventoryHealth(products: any[]): number {
  if (products.length === 0) return 100;
  
  let healthScore = 100;
  const criticalCount = products.filter(p => p.stock_current <= p.stock_minimum).length;
  const outOfStockCount = products.filter(p => p.stock_current === 0).length;
  
  healthScore -= (criticalCount / products.length) * 30;
  healthScore -= (outOfStockCount / products.length) * 50;
  
  return Math.max(0, Math.round(healthScore));
}

function generateStockTrend(products: any[], movements: any[], days: number) {
  const trend = [];
  const today = new Date();
  
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];
    
    // Calcular stock total aproximado para ese día
    const dayMovements = movements.filter(m => {
      const mDate = new Date(m.movement_date).toISOString().split('T')[0];
      return mDate === dateStr;
    });
    
    const totalStock = products.reduce((sum, p) => sum + (p.stock_current || 0), 0);
    const variance = dayMovements.reduce((sum, m) => {
      return sum + (m.movement_type === 'entrada' ? m.quantity : -m.quantity);
    }, 0);
    
    trend.push({
      date: dateStr,
      totalStock: Math.max(0, totalStock - variance),
      movements: dayMovements.length
    });
  }
  
  return trend;
}
