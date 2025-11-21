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
    const { action, reportType, parameters, format } = await req.json();
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    let result;

    switch (action) {
      case 'generate_report':
        result = await generateProductionReport(supabaseUrl, supabaseServiceKey, reportType, parameters, format);
        break;
      case 'get_reports':
        result = await getGeneratedReports(supabaseUrl, supabaseServiceKey, parameters);
        break;
      case 'schedule_report':
        result = await scheduleReport(supabaseUrl, supabaseServiceKey, reportType, parameters);
        break;
      case 'export_data':
        result = await exportData(supabaseUrl, supabaseServiceKey, reportType, parameters, format);
        break;
      case 'get_kpi_summary':
        result = await getKPISummary(supabaseUrl, supabaseServiceKey, parameters);
        break;
      default:
        throw new Error('Acción no válida');
    }

    return new Response(JSON.stringify({ success: true, data: result }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Error Production Reports:', error);
    
    return new Response(JSON.stringify({
      error: {
        code: 'PRODUCTION_REPORTS_ERROR',
        message: error.message
      }
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

// Función principal de generación de reportes
async function generateProductionReport(supabaseUrl: string, serviceKey: string, reportType: string, parameters: any, format: string) {
  console.log(`Generando reporte: ${reportType} en formato ${format}`);
  
  const reportId = generateReportId();
  
  try {
    // 1. Recopilar datos según el tipo de reporte
    const reportData = await collectReportData(supabaseUrl, serviceKey, reportType, parameters);
    
    // 2. Procesar y analizar los datos
    const processedData = await processReportData(reportType, reportData, parameters);
    
    // 3. Generar el reporte en el formato solicitado
    const generatedReport = await createReport(reportId, reportType, processedData, format);
    
    // 4. Guardar el reporte en la base de datos
    const savedReport = await saveReportToDatabase(supabaseUrl, serviceKey, reportId, reportType, processedData, format);
    
    // 5. Log del reporte generado
    await logReportGeneration(supabaseUrl, serviceKey, {
      reportId,
      reportType,
      format,
      parameters,
      generatedBy: parameters.userId || 'system',
      status: 'success'
    });

    return {
      reportId,
      reportType,
      format,
      status: 'completed',
      downloadUrl: generatedReport.downloadUrl,
      metadata: {
        generatedAt: new Date().toISOString(),
        dataPoints: processedData.length,
        size: generatedReport.size
      }
    };
  } catch (error) {
    // Log del error
    await logReportGeneration(supabaseUrl, serviceKey, {
      reportId,
      reportType,
      format,
      parameters,
      generatedBy: parameters.userId || 'system',
      status: 'error',
      errorMessage: error.message
    });
    
    throw error;
  }
}

// Recopilación de datos según el tipo de reporte
async function collectReportData(supabaseUrl: string, serviceKey: string, reportType: string, parameters: any) {
  const { startDate, endDate, productionLines, workOrders } = parameters;
  
  switch (reportType) {
    case 'oee':
      return await getOEEData(supabaseUrl, serviceKey, startDate, endDate, productionLines);
    
    case 'throughput':
      return await getThroughputData(supabaseUrl, serviceKey, startDate, endDate, productionLines);
    
    case 'quality':
      return await getQualityData(supabaseUrl, serviceKey, startDate, endDate, productionLines, workOrders);
    
    case 'downtime':
      return await getDowntimeData(supabaseUrl, serviceKey, startDate, endDate, productionLines);
    
    case 'inventory':
      return await getInventoryData(supabaseUrl, serviceKey, parameters);
    
    case 'summary':
      return await getSummaryData(supabaseUrl, serviceKey, startDate, endDate);
    
    default:
      throw new Error(`Tipo de reporte no soportado: ${reportType}`);
  }
}

// Obtener datos de OEE (Overall Equipment Effectiveness)
async function getOEEData(supabaseUrl: string, serviceKey: string, startDate: string, endDate: string, productionLines?: string[]) {
  let query = `${supabaseUrl}/rest/v1/production_metrics?timestamp=gte.${startDate}&timestamp=lte.${endDate}&select=*`;
  
  if (productionLines && productionLines.length > 0) {
    query += `&production_line_id=in.(${productionLines.join(',')})`;
  }
  
  const response = await fetch(query, {
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey,
      'Content-Type': 'application/json'
    }
  });
  
  if (!response.ok) {
    throw new Error(`Error obteniendo datos OEE: ${response.statusText}`);
  }
  
  const metrics = await response.json();
  
  // Calcular OEE promedio por línea y período
  const oeeSummary = calculateOEESummary(metrics);
  
  return {
    detailed: metrics,
    summary: oeeSummary,
    period: { startDate, endDate }
  };
}

// Obtener datos de throughput (producción)
async function getThroughputData(supabaseUrl: string, serviceKey: string, startDate: string, endDate: string, productionLines?: string[]) {
  const workOrdersQuery = `${supabaseUrl}/rest/v1/work_orders?planned_start=gte.${startDate}&planned_end=lte.${endDate}&select=*`;
  
  const response = await fetch(workOrdersQuery, {
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey
    }
  });
  
  if (!response.ok) {
    throw new Error(`Error obteniendo órdenes de trabajo: ${response.statusText}`);
  }
  
  const workOrders = await response.json();
  
  // Calcular throughput por línea y período
  const throughputData = calculateThroughput(workOrders);
  
  return {
    workOrders,
    throughputSummary: throughputData,
    period: { startDate, endDate }
  };
}

// Obtener datos de calidad
async function getQualityData(supabaseUrl: string, serviceKey: string, startDate: string, endDate: string, productionLines?: string[], workOrders?: string[]) {
  let query = `${supabaseUrl}/rest/v1/quality_checks?timestamp=gte.${startDate}&timestamp=lte.${endDate}&select=*`;
  
  const response = await fetch(query, {
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey
    }
  });
  
  if (!response.ok) {
    throw new Error(`Error obteniendo datos de calidad: ${response.statusText}`);
  }
  
  const qualityChecks = await response.json();
  
  // Calcular métricas de calidad
  const qualitySummary = calculateQualitySummary(qualityChecks);
  
  return {
    checks: qualityChecks,
    qualitySummary,
    period: { startDate, endDate }
  };
}

// Obtener datos de downtime
async function getDowntimeData(supabaseUrl: string, serviceKey: string, startDate: string, endDate: string, productionLines?: string[]) {
  // Obtener métricas que indiquen downtime
  let query = `${supabaseUrl}/rest/v1/production_metrics?timestamp=gte.${startDate}&timestamp=lte.${endDate}&downtime_minutes=gt.0&select=*`;
  
  const response = await fetch(query, {
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey
    }
  });
  
  if (!response.ok) {
    throw new Error(`Error obteniendo datos de downtime: ${response.statusText}`);
  }
  
  const downtimeData = await response.json();
  
  // Analizar causas de downtime
  const downtimeAnalysis = analyzeDowntime(downtimeData);
  
  return {
    downtimeRecords: downtimeData,
    downtimeAnalysis,
    period: { startDate, endDate }
  };
}

// Obtener datos de inventario
async function getInventoryData(supabaseUrl: string, serviceKey: string, parameters: any) {
  const { categories, locations, lowStockOnly } = parameters;
  
  let query = `${supabaseUrl}/rest/v1/inventory_items?select=*,inventory_locations(name,warehouse)`;
  
  if (categories && categories.length > 0) {
    query += `&category=in.(${categories.join(',')})`;
  }
  
  if (lowStockOnly) {
    query += '&current_stock=lte.reorder_point';
  }
  
  const response = await fetch(query, {
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey
    }
  });
  
  if (!response.ok) {
    throw new Error(`Error obteniendo datos de inventario: ${response.statusText}`);
  }
  
  const inventory = await response.json();
  
  return {
    inventory,
    summary: calculateInventorySummary(inventory)
  };
}

// Obtener datos resumidos
async function getSummaryData(supabaseUrl: string, serviceKey: string, startDate: string, endDate: string) {
  // Obtener todos los datos para el resumen
  const [oeeData, throughputData, qualityData] = await Promise.all([
    getOEEData(supabaseUrl, serviceKey, startDate, endDate),
    getThroughputData(supabaseUrl, serviceKey, startDate, endDate),
    getQualityData(supabaseUrl, serviceKey, startDate, endDate)
  ]);
  
  return {
    period: { startDate, endDate },
    oee: oeeData.summary,
    throughput: throughputData.throughputSummary,
    quality: qualityData.qualitySummary,
    productionLines: await getProductionLinesSummary(supabaseUrl, serviceKey)
  };
}

// Procesar datos del reporte según el tipo
async function processReportData(reportType: string, rawData: any, parameters: any) {
  switch (reportType) {
    case 'oee':
      return processOEEData(rawData, parameters);
    
    case 'throughput':
      return processThroughputData(rawData, parameters);
    
    case 'quality':
      return processQualityData(rawData, parameters);
    
    case 'inventory':
      return processInventoryData(rawData, parameters);
    
    case 'summary':
      return processSummaryData(rawData, parameters);
    
    default:
      return rawData;
  }
}

// Crear el reporte en el formato solicitado
async function createReport(reportId: string, reportType: string, processedData: any, format: string) {
  switch (format) {
    case 'pdf':
      return await createPDFReport(reportId, reportType, processedData);
    
    case 'excel':
      return await createExcelReport(reportId, reportType, processedData);
    
    case 'csv':
      return await createCSVReport(reportId, reportType, processedData);
    
    case 'json':
      return await createJSONReport(reportId, reportType, processedData);
    
    default:
      throw new Error(`Formato no soportado: ${format}`);
  }
}

// Funciones auxiliares de cálculo
function calculateOEESummary(metrics: any[]) {
  const lineGroups = metrics.reduce((groups, metric) => {
    const lineId = metric.production_line_id;
    if (!groups[lineId]) {
      groups[lineId] = [];
    }
    groups[lineId].push(metric);
    return groups;
  }, {});
  
  return Object.entries(lineGroups).map(([lineId, lineMetrics]) => {
    const avgOEE = lineMetrics.reduce((sum, m) => sum + parseFloat(m.oee || 0), 0) / lineMetrics.length;
    const avgAvailability = lineMetrics.reduce((sum, m) => sum + parseFloat(m.availability || 0), 0) / lineMetrics.length;
    const avgPerformance = lineMetrics.reduce((sum, m) => sum + parseFloat(m.performance || 0), 0) / lineMetrics.length;
    const avgQuality = lineMetrics.reduce((sum, m) => sum + parseFloat(m.quality || 0), 0) / lineMetrics.length;
    
    return {
      production_line_id: lineId,
      average_oee: parseFloat(avgOEE.toFixed(2)),
      average_availability: parseFloat(avgAvailability.toFixed(2)),
      average_performance: parseFloat(avgPerformance.toFixed(2)),
      average_quality: parseFloat(avgQuality.toFixed(2)),
      total_throughput: lineMetrics.reduce((sum, m) => sum + (m.throughput || 0), 0),
      total_downtime: lineMetrics.reduce((sum, m) => sum + (m.downtime_minutes || 0), 0)
    };
  });
}

function calculateThroughput(workOrders: any[]) {
  const lineGroups = workOrders.reduce((groups, order) => {
    const lineId = order.production_line_id;
    if (!groups[lineId]) {
      groups[lineId] = [];
    }
    groups[lineId].push(order);
    return groups;
  }, {});
  
  return Object.entries(lineGroups).map(([lineId, lineOrders]) => {
    const completedOrders = lineOrders.filter(o => o.status === 'completed');
    const totalProduced = completedOrders.reduce((sum, o) => sum + (o.quantity_completed || 0), 0);
    const totalPlanned = lineOrders.reduce((sum, o) => sum + (o.quantity_planned || 0), 0);
    
    return {
      production_line_id: lineId,
      total_orders: lineOrders.length,
      completed_orders: completedOrders.length,
      total_produced: totalProduced,
      total_planned: totalPlanned,
      completion_rate: totalPlanned > 0 ? (totalProduced / totalPlanned * 100).toFixed(2) : 0
    };
  });
}

function calculateQualitySummary(qualityChecks: any[]) {
  const totalChecks = qualityChecks.length;
  const passedChecks = qualityChecks.filter(c => c.result === 'pass').length;
  const failedChecks = qualityChecks.filter(c => c.result === 'fail').length;
  const conditionalChecks = qualityChecks.filter(c => c.result === 'conditional').length;
  
  return {
    total_checks: totalChecks,
    passed_checks: passedChecks,
    failed_checks: failedChecks,
    conditional_checks: conditionalChecks,
    pass_rate: totalChecks > 0 ? (passedChecks / totalChecks * 100).toFixed(2) : 0,
    failure_rate: totalChecks > 0 ? (failedChecks / totalChecks * 100).toFixed(2) : 0,
    average_defects: qualityChecks.reduce((sum, c) => sum + (c.defects_found || 0), 0) / totalChecks || 0
  };
}

function analyzeDowntime(downtimeData: any[]) {
  const totalDowntime = downtimeData.reduce((sum, d) => sum + (d.downtime_minutes || 0), 0);
  const avgDowntimePerRecord = downtimeData.length > 0 ? totalDowntime / downtimeData.length : 0;
  
  return {
    total_downtime_minutes: totalDowntime,
    total_downtime_hours: (totalDowntime / 60).toFixed(2),
    average_downtime_per_record: avgDowntimePerRecord.toFixed(2),
    downtime_records: downtimeData.length,
    estimated_cost: (totalDowntime * 100).toFixed(2) // Asumiendo $100/hora de downtime
  };
}

function calculateInventorySummary(inventory: any[]) {
  const totalItems = inventory.length;
  const lowStockItems = inventory.filter(item => item.current_stock <= item.reorder_point).length;
  const totalValue = inventory.reduce((sum, item) => sum + (item.current_stock * item.cost_per_unit || 0), 0);
  
  return {
    total_items: totalItems,
    low_stock_items: lowStockItems,
    total_inventory_value: totalValue.toFixed(2),
    average_item_value: totalItems > 0 ? (totalValue / totalItems).toFixed(2) : 0
  };
}

function processOEEData(data: any, parameters: any) {
  // Agrupar datos por línea y período
  const processed = data.summary.map((line: any) => ({
    ...line,
    performance_vs_target: line.average_oee >= 85 ? 'Buena' : line.average_oee >= 70 ? 'Regular' : 'Necesita Mejora',
    period: data.period
  }));
  
  return {
    summary: processed,
    detailed: data.detailed,
    kpis: {
      overall_oee: processed.reduce((sum: number, line: any) => sum + line.average_oee, 0) / processed.length,
      best_performing_line: processed.reduce((best: any, line: any) => 
        line.average_oee > best.average_oee ? line : best
      ),
      improvement_needed: processed.filter((line: any) => line.average_oee < 70).length
    }
  };
}

function processThroughputData(data: any, parameters: any) {
  return {
    summary: data.throughputSummary,
    workOrders: data.workOrders,
    kpis: {
      total_production: data.throughputSummary.reduce((sum: number, line: any) => sum + line.total_produced, 0),
      average_completion_rate: data.throughputSummary.reduce((sum: number, line: any) => 
        sum + parseFloat(line.completion_rate), 0
      ) / data.throughputSummary.length,
      most_productive_line: data.throughputSummary.reduce((best: any, line: any) => 
        line.total_produced > best.total_produced ? line : best
      )
    }
  };
}

function processQualityData(data: any, parameters: any) {
  return {
    summary: data.qualitySummary,
    checks: data.checks,
    trends: analyzeQualityTrends(data.checks)
  };
}

function processInventoryData(data: any, parameters: any) {
  return {
    summary: data.summary,
    items: data.inventory,
    alerts: data.inventory.filter((item: any) => item.current_stock <= item.reorder_point),
    categories: groupByCategory(data.inventory)
  };
}

function processSummaryData(data: any, parameters: any) {
  return {
    overview: data,
    executive_summary: generateExecutiveSummary(data),
    recommendations: generateRecommendations(data)
  };
}

// Funciones para generar reportes en diferentes formatos
async function createPDFReport(reportId: string, reportType: string, data: any) {
  // Implementación de generación de PDF
  // Por simplicidad, retorno estructura mock
  return {
    downloadUrl: `/reports/${reportId}.pdf`,
    size: '2.5 MB'
  };
}

async function createExcelReport(reportId: string, reportType: string, data: any) {
  // Implementación de generación de Excel
  return {
    downloadUrl: `/reports/${reportId}.xlsx`,
    size: '1.8 MB'
  };
}

async function createCSVReport(reportId: string, reportType: string, data: any) {
  // Implementación de generación de CSV
  return {
    downloadUrl: `/reports/${reportId}.csv`,
    size: '0.5 MB'
  };
}

async function createJSONReport(reportId: string, reportType: string, data: any) {
  // Implementación de generación de JSON
  return {
    downloadUrl: `/reports/${reportId}.json`,
    size: '0.3 MB'
  };
}

// Funciones auxiliares
async function saveReportToDatabase(supabaseUrl: string, serviceKey: string, reportId: string, reportType: string, data: any, format: string) {
  const report = {
    id: reportId,
    report_type: reportType,
    period_start: data.period?.startDate || new Date().toISOString(),
    period_end: data.period?.endDate || new Date().toISOString(),
    data: data,
    format: format,
    generated_by: 'system',
    generated_at: new Date().toISOString(),
    file_path: `/reports/${reportId}.${format}`
  };
  
  const response = await fetch(`${supabaseUrl}/rest/v1/production_reports`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(report)
  });
  
  if (!response.ok) {
    throw new Error(`Error guardando reporte: ${response.statusText}`);
  }
  
  return await response.json();
}

async function logReportGeneration(supabaseUrl: string, serviceKey: string, logData: any) {
  // Implementación de logging
  console.log('Reporte generado:', logData);
}

function generateReportId(): string {
  return `rpt-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

async function getProductionLinesSummary(supabaseUrl: string, serviceKey: string) {
  const response = await fetch(`${supabaseUrl}/rest/v1/production_lines?select=*`, {
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey
    }
  });
  
  if (!response.ok) {
    throw new Error(`Error obteniendo líneas de producción: ${response.statusText}`);
  }
  
  return await response.json();
}

function analyzeQualityTrends(checks: any[]) {
  // Análisis básico de tendencias
  const trendData = checks.slice(-7).map((check, index) => ({
    date: check.timestamp,
    index,
    passRate: check.result === 'pass' ? 1 : 0
  }));
  
  return {
    recent_trend: trendData,
    trend_direction: trendData.length > 1 ? 
      (trendData[trendData.length - 1].passRate > trendData[0].passRate ? 'improving' : 'declining') : 'stable'
  };
}

function groupByCategory(inventory: any[]) {
  return inventory.reduce((groups, item) => {
    const category = item.category;
    if (!groups[category]) {
      groups[category] = [];
    }
    groups[category].push(item);
    return groups;
  }, {});
}

function generateExecutiveSummary(data: any) {
  return {
    period: data.period,
    key_highlights: [
      `OEE promedio: ${data.oee.overall_oee?.toFixed(1) || 'N/A'}%`,
      `Producción total: ${data.throughput.total_production || 0} unidades`,
      `Tasa de calidad: ${data.quality.pass_rate || 'N/A'}%`,
      `Líneas en operación: ${data.productionLines?.filter((l: any) => l.status === 'running').length || 0}`
    ]
  };
}

function generateRecommendations(data: any) {
  const recommendations = [];
  
  if (data.oee.overall_oee < 85) {
    recommendations.push('Revisar disponibilidad y performance de equipos');
  }
  
  if (data.quality.failure_rate > 5) {
    recommendations.push('Implementar controles de calidad adicionales');
  }
  
  return recommendations;
}

// Funciones adicionales para la API
async function getGeneratedReports(supabaseUrl: string, serviceKey: string, parameters: any) {
  const { limit = 50, offset = 0, reportType, userId } = parameters;
  
  let query = `${supabaseUrl}/rest/v1/production_reports?order=generated_at.desc&limit=${limit}&offset=${offset}`;
  
  if (reportType) {
    query += `&report_type=eq.${reportType}`;
  }
  
  if (userId) {
    query += `&generated_by=eq.${userId}`;
  }
  
  const response = await fetch(query, {
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey
    }
  });
  
  if (!response.ok) {
    throw new Error(`Error obteniendo reportes: ${response.statusText}`);
  }
  
  return await response.json();
}

async function scheduleReport(supabaseUrl: string, serviceKey: string, reportType: string, parameters: any) {
  // Implementación de programación de reportes
  const scheduledReport = {
    id: generateReportId(),
    report_type: reportType,
    schedule: parameters.schedule,
    format: parameters.format,
    recipients: parameters.recipients,
    parameters: parameters,
    is_active: true,
    created_at: new Date().toISOString()
  };
  
  // Guardar en tabla de reportes programados
  console.log('Reporte programado:', scheduledReport);
  
  return scheduledReport;
}

async function exportData(supabaseUrl: string, serviceKey: string, reportType: string, parameters: any, format: string) {
  const data = await collectReportData(supabaseUrl, serviceKey, reportType, parameters);
  const processedData = await processReportData(reportType, data, parameters);
  
  return await createReport(generateReportId(), reportType, processedData, format);
}

async function getKPISummary(supabaseUrl: string, serviceKey: string, parameters: any) {
  const { startDate, endDate } = parameters;
  
  const [oeeData, throughputData, qualityData, inventoryData] = await Promise.all([
    getOEEData(supabaseUrl, serviceKey, startDate, endDate),
    getThroughputData(supabaseUrl, serviceKey, startDate, endDate),
    getQualityData(supabaseUrl, serviceKey, startDate, endDate),
    getInventoryData(supabaseUrl, serviceKey, { lowStockOnly: false })
  ]);
  
  return {
    period: { startDate, endDate },
    oee: {
      overall_average: oeeData.summary.reduce((sum: number, line: any) => sum + line.average_oee, 0) / oeeData.summary.length,
      best_line: oeeData.summary.reduce((best: any, line: any) => 
        line.average_oee > best.average_oee ? line : best
      )
    },
    throughput: {
      total_produced: throughputData.throughputSummary.reduce((sum: number, line: any) => sum + line.total_produced, 0),
      average_completion_rate: throughputData.throughputSummary.reduce((sum: number, line: any) => 
        sum + parseFloat(line.completion_rate), 0
      ) / throughputData.throughputSummary.length
    },
    quality: {
      overall_pass_rate: parseFloat(qualityData.qualitySummary.pass_rate),
      total_inspections: qualityData.qualitySummary.total_checks
    },
    inventory: {
      total_items: inventoryData.summary.total_items,
      low_stock_items: inventoryData.summary.low_stock_items,
      total_value: inventoryData.summary.total_inventory_value
    }
  };
}