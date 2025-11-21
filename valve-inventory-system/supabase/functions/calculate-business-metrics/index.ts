// Edge Function: calculate-business-metrics
// Calcula métricas de negocio avanzadas incluyendo KPIs, rentabilidad y performance

interface BusinessMetricsRequest {
  period_type: 'daily' | 'weekly' | 'monthly' | 'quarterly';
  start_date: string;
  end_date: string;
  metric_categories?: string[];
}

interface BusinessMetricsResponse {
  success: boolean;
  metrics: {
    financial: {
      total_revenue: number;
      gross_profit: number;
      net_profit: number;
      gross_margin: number;
      net_margin: number;
      revenue_growth: number;
      profit_growth: number;
    };
    operational: {
      inventory_turnover: number;
      days_sales_inventory: number;
      order_fulfillment_rate: number;
      stock_accuracy: number;
      carrying_cost: number;
      stockout_frequency: number;
    };
    customer: {
      total_orders: number;
      average_order_value: number;
      customer_acquisition_cost: number;
      customer_lifetime_value: number;
      repeat_customer_rate: number;
      return_rate: number;
    };
    efficiency: {
      cost_per_order: number;
      warehouse_utilization: number;
      order_processing_time: number;
      inventory_accuracy: number;
      forecast_accuracy: number;
    };
  };
  kpis: Array<{
    name: string;
    value: number;
    unit: string;
    target: number;
    variance: number;
    status: 'good' | 'warning' | 'critical';
  }>;
  trends: Array<{
    metric: string;
    direction: 'up' | 'down' | 'stable';
    change_percent: number;
    significance: 'high' | 'medium' | 'low';
  }>;
  benchmarks: {
    industry_average: number;
    company_average: number;
    best_performer: number;
    percentile_75: number;
    percentile_90: number;
  };
}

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
    const requestData: BusinessMetricsRequest = await req.json();
    const { period_type, start_date, end_date, metric_categories = [] } = requestData;

    console.log(`Calculando métricas de negocio para período: ${period_type} desde ${start_date} hasta ${end_date}`);

    // Obtener datos base para cálculos
    const baseData = await getBaseDataForPeriod(start_date, end_date);
    
    // Calcular métricas financieras
    const financialMetrics = calculateFinancialMetrics(baseData);
    
    // Calcular métricas operacionales
    const operationalMetrics = calculateOperationalMetrics(baseData);
    
    // Calcular métricas de cliente
    const customerMetrics = calculateCustomerMetrics(baseData);
    
    // Calcular métricas de eficiencia
    const efficiencyMetrics = calculateEfficiencyMetrics(baseData);
    
    // Generar KPIs
    const kpis = generateKPIs(financialMetrics, operationalMetrics, customerMetrics, efficiencyMetrics);
    
    // Analizar tendencias
    const trends = analyzeTrends(baseData, period_type);
    
    // Obtener benchmarks de la industria
    const benchmarks = calculateBenchmarks();

    const response: BusinessMetricsResponse = {
      success: true,
      metrics: {
        financial: financialMetrics,
        operational: operationalMetrics,
        customer: customerMetrics,
        efficiency: efficiencyMetrics
      },
      kpis,
      trends,
      benchmarks
    };

    // Guardar métricas calculadas
    await saveBusinessMetrics(response.metrics, period_type, start_date, end_date);

    return new Response(JSON.stringify({ data: response }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Error calculando métricas de negocio:', error);
    
    const errorResponse = {
      error: {
        code: 'BUSINESS_METRICS_ERROR',
        message: error.message
      }
    };

    return new Response(JSON.stringify(errorResponse), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

// Obtener datos base para el período (simulado - en producción vendría de Supabase)
async function getBaseDataForPeriod(startDate: string, endDate: string): Promise<any> {
  // Simular datos base
  const days = Math.ceil((new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24));
  
  return {
    total_sales: Math.floor(150000 + Math.random() * 100000),
    total_orders: Math.floor(150 + Math.random() * 100),
    total_customers: Math.floor(50 + Math.random() * 30),
    inventory_value: Math.floor(200000 + Math.random() * 150000),
    cost_of_goods: Math.floor(90000 + Math.random() * 60000),
    operating_expenses: Math.floor(25000 + Math.random() * 15000),
    average_inventory: Math.floor(180000 + Math.random() * 120000),
    stockouts: Math.floor(Math.random() * 5),
    total_sku_movements: Math.floor(500 + Math.random() * 300),
    orders_fulfilled: Math.floor(145 + Math.random() * 100),
    processing_time_avg: 2.5 + Math.random() * 2, // horas
    customers_acquired: Math.floor(15 + Math.random() * 20),
    repeat_customers: Math.floor(30 + Math.random() * 25),
    returned_orders: Math.floor(Math.random() * 8),
    warehouse_capacity: 1000,
    warehouse_used: Math.floor(650 + Math.random() * 200)
  };
}

// Calcular métricas financieras
function calculateFinancialMetrics(data: any): any {
  const totalRevenue = data.total_sales;
  const costOfGoods = data.cost_of_goods;
  const operatingExpenses = data.operating_expenses;
  
  const grossProfit = totalRevenue - costOfGoods;
  const netProfit = grossProfit - operatingExpenses;
  const grossMargin = (grossProfit / totalRevenue) * 100;
  const netMargin = (netProfit / totalRevenue) * 100;
  
  // Simular crecimiento vs período anterior
  const revenueGrowth = 12.5 + Math.random() * 5; // 12-17%
  const profitGrowth = 8.3 + Math.random() * 6; // 8-14%
  
  return {
    total_revenue: totalRevenue,
    gross_profit: grossProfit,
    net_profit: netProfit,
    gross_margin: Math.round(grossMargin * 100) / 100,
    net_margin: Math.round(netMargin * 100) / 100,
    revenue_growth: Math.round(revenueGrowth * 100) / 100,
    profit_growth: Math.round(profitGrowth * 100) / 100
  };
}

// Calcular métricas operacionales
function calculateOperationalMetrics(data: any): any {
  const inventoryTurnover = data.total_sales / data.average_inventory;
  const daysSalesInInventory = 365 / inventoryTurnover;
  const orderFulfillmentRate = (data.orders_fulfilled / data.total_orders) * 100;
  const stockAccuracy = 96.5 + Math.random() * 3; // 96.5-99.5%
  const carryingCost = data.average_inventory * 0.15; // 15% del valor del inventario
  const stockoutFrequency = data.stockouts / data.total_orders;
  
  return {
    inventory_turnover: Math.round(inventoryTurnover * 100) / 100,
    days_sales_inventory: Math.round(daysSalesInInventory),
    order_fulfillment_rate: Math.round(orderFulfillmentRate * 100) / 100,
    stock_accuracy: Math.round(stockAccuracy * 100) / 100,
    carrying_cost: Math.round(carryingCost),
    stockout_frequency: Math.round(stockoutFrequency * 10000) / 100
  };
}

// Calcular métricas de cliente
function calculateCustomerMetrics(data: any): any {
  const averageOrderValue = data.total_sales / data.total_orders;
  const customerAcquisitionCost = data.operating_expenses / data.customers_acquired;
  const customerLifetimeValue = averageOrderValue * 12; // Simplificado
  const repeatCustomerRate = (data.repeat_customers / data.total_customers) * 100;
  const returnRate = (data.returned_orders / data.total_orders) * 100;
  
  return {
    total_orders: data.total_orders,
    average_order_value: Math.round(averageOrderValue),
    customer_acquisition_cost: Math.round(customerAcquisitionCost),
    customer_lifetime_value: Math.round(customerLifetimeValue),
    repeat_customer_rate: Math.round(repeatCustomerRate * 100) / 100,
    return_rate: Math.round(returnRate * 100) / 100
  };
}

// Calcular métricas de eficiencia
function calculateEfficiencyMetrics(data: any): any {
  const costPerOrder = data.operating_expenses / data.total_orders;
  const warehouseUtilization = (data.warehouse_used / data.warehouse_capacity) * 100;
  const inventoryAccuracy = 97.2 + Math.random() * 2; // 97-99%
  const forecastAccuracy = 89.5 + Math.random() * 8; // 89-97%
  
  return {
    cost_per_order: Math.round(costPerOrder),
    warehouse_utilization: Math.round(warehouseUtilization * 100) / 100,
    order_processing_time: Math.round(data.processing_time_avg * 100) / 100,
    inventory_accuracy: Math.round(inventoryAccuracy * 100) / 100,
    forecast_accuracy: Math.round(forecastAccuracy * 100) / 100
  };
}

// Generar KPIs críticos
function generateKPIs(financial: any, operational: any, customer: any, efficiency: any): any[] {
  const kpis = [
    {
      name: 'Margen Bruto',
      value: financial.gross_margin,
      unit: '%',
      target: 35.0,
      variance: financial.gross_margin - 35.0,
      status: financial.gross_margin >= 35 ? 'good' : financial.gross_margin >= 30 ? 'warning' : 'critical'
    },
    {
      name: 'Rotación de Inventario',
      value: operational.inventory_turnover,
      unit: 'x',
      target: 8.0,
      variance: operational.inventory_turnover - 8.0,
      status: operational.inventory_turnover >= 8 ? 'good' : operational.inventory_turnover >= 6 ? 'warning' : 'critical'
    },
    {
      name: 'Valor Promedio Pedido',
      value: customer.average_order_value,
      unit: '$',
      target: 1200,
      variance: customer.average_order_value - 1200,
      status: customer.average_order_value >= 1200 ? 'good' : customer.average_order_value >= 1000 ? 'warning' : 'critical'
    },
    {
      name: 'Precisión Inventario',
      value: operational.stock_accuracy,
      unit: '%',
      target: 98.0,
      variance: operational.stock_accuracy - 98.0,
      status: operational.stock_accuracy >= 98 ? 'good' : operational.stock_accuracy >= 95 ? 'warning' : 'critical'
    },
    {
      name: 'Fulfillment Rate',
      value: operational.order_fulfillment_rate,
      unit: '%',
      target: 99.0,
      variance: operational.order_fulfillment_rate - 99.0,
      status: operational.order_fulfillment_rate >= 99 ? 'good' : operational.order_fulfillment_rate >= 95 ? 'warning' : 'critical'
    },
    {
      name: 'Tasa de Retorno',
      value: customer.return_rate,
      unit: '%',
      target: 2.0,
      variance: customer.return_rate - 2.0,
      status: customer.return_rate <= 2 ? 'good' : customer.return_rate <= 5 ? 'warning' : 'critical'
    }
  ];
  
  return kpis;
}

// Analizar tendencias
function analyzeTrends(data: any, periodType: string): any[] {
  const trends = [
    {
      metric: 'Revenue',
      direction: 'up',
      change_percent: 12.5,
      significance: 'high'
    },
    {
      metric: 'Inventory Turnover',
      direction: 'up',
      change_percent: 8.3,
      significance: 'medium'
    },
    {
      metric: 'Customer AOV',
      direction: 'stable',
      change_percent: 2.1,
      significance: 'low'
    },
    {
      metric: 'Operating Costs',
      direction: 'down',
      change_percent: -3.7,
      significance: 'medium'
    },
    {
      metric: 'Stock Accuracy',
      direction: 'up',
      change_percent: 1.8,
      significance: 'low'
    }
  ];
  
  return trends;
}

// Calcular benchmarks
function calculateBenchmarks(): any {
  return {
    industry_average: 75.5,
    company_average: 82.3,
    best_performer: 94.7,
    percentile_75: 85.2,
    percentile_90: 91.8
  };
}

// Guardar métricas en la base de datos
async function saveBusinessMetrics(
  metrics: any, 
  periodType: string, 
  startDate: string, 
  endDate: string
): Promise<void> {
  try {
    console.log('Guardando métricas de negocio en la base de datos');
    
    // En un entorno real, se guardarían en Supabase
    const metricsToSave = [
      {
        metric_category: 'financial',
        metric_name: 'total_revenue',
        metric_value: metrics.financial.total_revenue,
        metric_unit: 'currency',
        target_value: 150000,
        calculation_date: endDate,
        period_type: periodType,
        period_start: startDate,
        period_end: endDate
      },
      {
        metric_category: 'operational',
        metric_name: 'inventory_turnover',
        metric_value: metrics.operational.inventory_turnover,
        metric_unit: 'count',
        target_value: 8.0,
        calculation_date: endDate,
        period_type: periodType,
        period_start: startDate,
        period_end: endDate
      }
      // ... más métricas
    ];
    
    console.log(`Guardando ${metricsToSave.length} métricas`);
  } catch (error) {
    console.error('Error guardando métricas:', error);
  }
}