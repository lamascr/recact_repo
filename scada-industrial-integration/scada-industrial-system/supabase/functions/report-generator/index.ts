// Edge Function para generador de reportes
// Sistema SCADA Industrial - Generación de reportes históricos

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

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
    const requestData = await req.json();
    const { action, reportType, deviceIds, tagIds, startTime, endTime, filters, format } = requestData;

    let result;

    switch (action) {
      case 'generate_historical':
        result = await generateHistoricalReport(deviceIds, tagIds, startTime, endTime, filters, format);
        break;
      case 'generate_alarm_report':
        result = await generateAlarmReport(deviceIds, startTime, endTime, filters, format);
        break;
      case 'generate_performance_report':
        result = await generatePerformanceReport(deviceIds, startTime, endTime, filters, format);
        break;
      case 'generate_trend_analysis':
        result = await generateTrendAnalysis(tagIds, startTime, endTime, filters);
        break;
      case 'generate_kpi_report':
        result = await generateKPIReport(deviceIds, startTime, endTime, filters, format);
        break;
      case 'generate_compliance_report':
        result = await generateComplianceReport(deviceIds, startTime, endTime, filters, format);
        break;
      case 'generate_capacity_report':
        result = await generateCapacityReport(deviceIds, startTime, endTime, filters, format);
        break;
      case 'get_report_list':
        result = await getReportList(requestData.userId, requestData.page, requestData.limit);
        break;
      case 'delete_report':
        result = await deleteReport(requestData.reportId);
        break;
      case 'schedule_report':
        result = await scheduleReport(requestData.scheduleConfig);
        break;
      case 'export_data':
        result = await exportData(deviceIds, tagIds, startTime, endTime, filters, format);
        break;
      case 'calculate_statistics':
        result = await calculateStatistics(tagIds, startTime, endTime, filters);
        break;
      default:
        throw new Error('Acción no válida');
    }

    return new Response(JSON.stringify({ 
      success: true, 
      data: result,
      timestamp: new Date().toISOString()
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Error en generador de reportes:', error);
    
    const errorResponse = {
      error: {
        code: 'REPORT_GENERATOR_ERROR',
        message: error.message,
        details: error.stack
      }
    };

    return new Response(JSON.stringify(errorResponse), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

// Simulación de generación de reporte histórico
async function generateHistoricalReport(deviceIds: string[], tagIds: string[], startTime: string, endTime: string, filters: any, format: string) {
  try {
    console.log('Generando reporte histórico...');
    
    // Simular tiempo de procesamiento proporcional al rango de tiempo
    const startDate = new Date(startTime);
    const endDate = new Date(endTime);
    const daysDiff = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    const processingTime = Math.min(daysDiff * 100, 5000); // Máximo 5 segundos
    
    await new Promise(resolve => setTimeout(resolve, processingTime));
    
    const reportId = `historical_${Date.now()}`;
    const dataPoints: any[] = [];
    
    // Generar datos simulados
    const hoursDiff = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60));
    
    for (let i = 0; i < Math.min(hoursDiff, 100); i++) { // Limitar a 100 puntos para demo
      const timestamp = new Date(startDate.getTime() + i * 60 * 60 * 1000).toISOString();
      
      const dataPoint = {
        timestamp: timestamp,
        deviceId: deviceIds[0] || 'simulated-device-1',
        tagValues: tagIds.map(tagId => ({
          tagId: tagId,
          value: Math.random() * 100,
          quality: Math.random() > 0.05 ? 'Good' : 'Bad',
          unit: 'units'
        }))
      };
      dataPoints.push(dataPoint);
    }
    
    const reportData = {
      reportId: reportId,
      reportType: 'Historical Data',
      title: `Reporte Histórico - ${startTime} a ${endTime}`,
      generationTime: new Date().toISOString(),
      dataRange: {
        startTime: startTime,
        endTime: endTime,
        totalHours: hoursDiff,
        dataPoints: dataPoints.length
      },
      deviceIds: deviceIds,
      tagIds: tagIds,
      filters: filters,
      data: dataPoints,
      summary: {
        totalValues: dataPoints.length * tagIds.length,
        goodQualityPercentage: 94.5,
        badQualityPercentage: 5.5,
        averageValue: 50.2,
        minValue: 0.1,
        maxValue: 99.8
      },
      format: format || 'json',
      fileUrl: format !== 'json' ? `/reports/${reportId}.${format}` : null
    };
    
    return {
      success: true,
      reportData: reportData
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de generación de reporte de alarmas
async function generateAlarmReport(deviceIds: string[], startTime: string, endTime: string, filters: any, format: string) {
  try {
    console.log('Generando reporte de alarmas...');
    
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const reportId = `alarm_${Date.now()}`;
    const alarms: any[] = [];
    
    // Generar alarmas simuladas
    for (let i = 0; i < 50; i++) {
      const alarmTime = new Date(new Date(startTime).getTime() + Math.random() * (new Date(endTime).getTime() - new Date(startTime).getTime())).toISOString();
      
      const alarm = {
        alarmId: `alarm_${reportId}_${i}`,
        timestamp: alarmTime,
        deviceId: deviceIds[Math.floor(Math.random() * deviceIds.length)] || 'simulated-device-1',
        alarmType: ['High', 'Low', 'Comm Fault', 'Device Fault', 'System'][Math.floor(Math.random() * 5)],
        severity: ['Critical', 'Major', 'Minor', 'Warning', 'Info'][Math.floor(Math.random() * 5)],
        description: `Simulated alarm condition ${i + 1}`,
        acknowledged: Math.random() > 0.3,
        acknowledgedBy: Math.random() > 0.3 ? 'Operator 1' : null,
        acknowledgedAt: Math.random() > 0.3 ? new Date(new Date(alarmTime).getTime() + Math.random() * 300000).toISOString() : null,
        cleared: Math.random() > 0.2,
        clearedAt: Math.random() > 0.2 ? new Date(new Date(alarmTime).getTime() + Math.random() * 600000).toISOString() : null,
        duration: Math.random() > 0.2 ? Math.floor(Math.random() * 600000) : null // en ms
      };
      alarms.push(alarm);
    }
    
    const reportData = {
      reportId: reportId,
      reportType: 'Alarm Report',
      title: `Reporte de Alarmas - ${startTime} a ${endTime}`,
      generationTime: new Date().toISOString(),
      dataRange: {
        startTime: startTime,
        endTime: endTime,
        totalAlarms: alarms.length
      },
      deviceIds: deviceIds,
      filters: filters,
      alarms: alarms,
      summary: {
        totalAlarms: alarms.length,
        critical: alarms.filter(a => a.severity === 'Critical').length,
        major: alarms.filter(a => a.severity === 'Major').length,
        minor: alarms.filter(a => a.severity === 'Minor').length,
        acknowledged: alarms.filter(a => a.acknowledged).length,
        unacknowledged: alarms.filter(a => !a.acknowledged).length,
        cleared: alarms.filter(a => a.cleared).length,
        active: alarms.filter(a => !a.cleared).length,
        averageResponseTime: '2.5 minutes'
      },
      format: format || 'json',
      fileUrl: format !== 'json' ? `/reports/${reportId}.${format}` : null
    };
    
    return {
      success: true,
      reportData: reportData
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de generación de reporte de rendimiento
async function generatePerformanceReport(deviceIds: string[], startTime: string, endTime: string, filters: any, format: string) {
  try {
    console.log('Generando reporte de rendimiento...');
    
    await new Promise(resolve => setTimeout(resolve, 2500));
    
    const reportId = `performance_${Date.now()}`;
    const performanceData: any[] = [];
    
    deviceIds.forEach(deviceId => {
      performanceData.push({
        deviceId: deviceId,
        availability: Math.random() * 5 + 95, // 95-100%
        meanTimeToFailure: Math.floor(Math.random() * 8760) + 1000, // horas
        meanTimeToRepair: Math.random() * 8 + 0.5, // horas
        communicationUptime: Math.random() * 3 + 97, // 97-100%
        dataQuality: Math.random() * 4 + 96, // 96-100%
        alarmsPerDay: Math.floor(Math.random() * 10),
        responseTime: Math.random() * 500 + 100, // ms
        throughput: Math.random() * 1000 + 500 // puntos/segundo
      });
    });
    
    const reportData = {
      reportId: reportId,
      reportType: 'Performance Report',
      title: `Reporte de Rendimiento - ${startTime} a ${endTime}`,
      generationTime: new Date().toISOString(),
      dataRange: {
        startTime: startTime,
        endTime: endTime,
        devicesAnalyzed: deviceIds.length
      },
      deviceIds: deviceIds,
      filters: filters,
      performanceData: performanceData,
      summary: {
        overallAvailability: performanceData.reduce((sum, d) => sum + d.availability, 0) / performanceData.length,
        averageUptime: performanceData.reduce((sum, d) => sum + d.communicationUptime, 0) / performanceData.length,
        averageDataQuality: performanceData.reduce((sum, d) => sum + d.dataQuality, 0) / performanceData.length,
        totalAlarms: performanceData.reduce((sum, d) => sum + d.alarmsPerDay, 0),
        averageResponseTime: performanceData.reduce((sum, d) => sum + d.responseTime, 0) / performanceData.length
      },
      format: format || 'json',
      fileUrl: format !== 'json' ? `/reports/${reportId}.${format}` : null
    };
    
    return {
      success: true,
      reportData: reportData
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de análisis de tendencias
async function generateTrendAnalysis(tagIds: string[], startTime: string, endTime: string, filters: any) {
  try {
    console.log('Generando análisis de tendencias...');
    
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    const reportId = `trend_${Date.now()}`;
    const trends: any[] = [];
    
    tagIds.forEach(tagId => {
      const trend = {
        tagId: tagId,
        trendDirection: Math.random() > 0.5 ? 'Increasing' : 'Decreasing',
        slope: Math.random() * 2 - 1, // -1 a 1
        correlation: Math.random() * 0.4 + 0.6, // 0.6 a 1.0
        seasonality: Math.random() > 0.7,
        forecast: {
          next24h: Math.random() * 100,
          nextWeek: Math.random() * 100,
          confidence: Math.random() * 0.3 + 0.7 // 0.7 a 1.0
        },
        anomalies: Math.floor(Math.random() * 5),
        statisticalData: {
          mean: Math.random() * 100,
          median: Math.random() * 100,
          standardDeviation: Math.random() * 20,
          min: Math.random() * 50,
          max: Math.random() * 150,
          quartile1: Math.random() * 75,
          quartile3: Math.random() * 125
        }
      };
      trends.push(trend);
    });
    
    return {
      success: true,
      reportId: reportId,
      analysisType: 'Trend Analysis',
      title: `Análisis de Tendencias - ${startTime} a ${endTime}`,
      generationTime: new Date().toISOString(),
      tagIds: tagIds,
      filters: filters,
      trends: trends,
      summary: {
        tagsAnalyzed: tagIds.length,
        increasing: trends.filter(t => t.trendDirection === 'Increasing').length,
        decreasing: trends.filter(t => t.trendDirection === 'Decreasing').length,
        seasonal: trends.filter(t => t.seasonality).length,
        withAnomalies: trends.filter(t => t.anomalies > 0).length,
        averageConfidence: trends.reduce((sum, t) => sum + t.forecast.confidence, 0) / trends.length
      }
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de generación de reporte KPI
async function generateKPIReport(deviceIds: string[], startTime: string, endTime: string, filters: any, format: string) {
  try {
    console.log('Generando reporte KPI...');
    
    await new Promise(resolve => setTimeout(resolve, 2200));
    
    const reportId = `kpi_${Date.now()}`;
    const kpis: any[] = [
      {
        name: 'OEE (Overall Equipment Effectiveness)',
        value: Math.random() * 20 + 75, // 75-95%
        target: 85,
        status: Math.random() > 0.3 ? 'Met' : 'Not Met',
        trend: Math.random() > 0.5 ? 'Improving' : 'Declining'
      },
      {
        name: 'Availability',
        value: Math.random() * 5 + 95, // 95-100%
        target: 98,
        status: Math.random() > 0.2 ? 'Met' : 'Not Met',
        trend: Math.random() > 0.4 ? 'Improving' : 'Stable'
      },
      {
        name: 'Quality Rate',
        value: Math.random() * 8 + 92, // 92-100%
        target: 95,
        status: Math.random() > 0.4 ? 'Met' : 'Not Met',
        trend: Math.random() > 0.6 ? 'Improving' : 'Declining'
      },
      {
        name: 'Energy Efficiency',
        value: Math.random() * 15 + 85, // 85-100%
        target: 90,
        status: Math.random() > 0.25 ? 'Met' : 'Not Met',
        trend: Math.random() > 0.5 ? 'Improving' : 'Stable'
      }
    ];
    
    const reportData = {
      reportId: reportId,
      reportType: 'KPI Report',
      title: `Reporte KPI - ${startTime} a ${endTime}`,
      generationTime: new Date().toISOString(),
      dataRange: {
        startTime: startTime,
        endTime: endTime,
        kpisAnalyzed: kpis.length
      },
      deviceIds: deviceIds,
      filters: filters,
      kpis: kpis,
      summary: {
        totalKpis: kpis.length,
        metTargets: kpis.filter(k => k.status === 'Met').length,
        notMetTargets: kpis.filter(k => k.status === 'Not Met').length,
        improving: kpis.filter(k => k.trend === 'Improving').length,
        declining: kpis.filter(k => k.trend === 'Declining').length,
        overallScore: kpis.reduce((sum, k) => sum + k.value, 0) / kpis.length
      },
      format: format || 'json',
      fileUrl: format !== 'json' ? `/reports/${reportId}.${format}` : null
    };
    
    return {
      success: true,
      reportData: reportData
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de generación de reporte de cumplimiento
async function generateComplianceReport(deviceIds: string[], startTime: string, endTime: string, filters: any, format: string) {
  try {
    console.log('Generando reporte de cumplimiento...');
    
    await new Promise(resolve => setTimeout(resolve, 2800));
    
    const reportId = `compliance_${Date.now()}`;
    const regulations: any[] = [
      {
        name: 'IEC 61850 Compliance',
        status: 'Compliant',
        score: Math.random() * 10 + 90,
        findings: Math.floor(Math.random() * 2),
        recommendations: Math.floor(Math.random() * 3)
      },
      {
        name: 'Data Quality Standards',
        status: Math.random() > 0.1 ? 'Compliant' : 'Non-Compliant',
        score: Math.random() * 15 + 80,
        findings: Math.floor(Math.random() * 5),
        recommendations: Math.floor(Math.random() * 4)
      },
      {
        name: 'Safety Protocols',
        status: Math.random() > 0.05 ? 'Compliant' : 'Non-Compliant',
        score: Math.random() * 8 + 92,
        findings: Math.floor(Math.random() * 1),
        recommendations: Math.floor(Math.random() * 2)
      }
    ];
    
    const reportData = {
      reportId: reportId,
      reportType: 'Compliance Report',
      title: `Reporte de Cumplimiento - ${startTime} a ${endTime}`,
      generationTime: new Date().toISOString(),
      dataRange: {
        startTime: startTime,
        endTime: endTime,
        regulationsChecked: regulations.length
      },
      deviceIds: deviceIds,
      filters: filters,
      regulations: regulations,
      summary: {
        totalRegulations: regulations.length,
        compliant: regulations.filter(r => r.status === 'Compliant').length,
        nonCompliant: regulations.filter(r => r.status === 'Non-Compliant').length,
        totalFindings: regulations.reduce((sum, r) => sum + r.findings, 0),
        totalRecommendations: regulations.reduce((sum, r) => sum + r.recommendations, 0),
        overallCompliance: regulations.reduce((sum, r) => sum + r.score, 0) / regulations.length
      },
      format: format || 'json',
      fileUrl: format !== 'json' ? `/reports/${reportId}.${format}` : null
    };
    
    return {
      success: true,
      reportData: reportData
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de generación de reporte de capacidad
async function generateCapacityReport(deviceIds: string[], startTime: string, endTime: string, filters: any, format: string) {
  try {
    console.log('Generando reporte de capacidad...');
    
    await new Promise(resolve => setTimeout(resolve, 1800));
    
    const reportId = `capacity_${Date.now()}`;
    const capacityData: any[] = [];
    
    deviceIds.forEach(deviceId => {
      capacityData.push({
        deviceId: deviceId,
        cpuUsage: Math.random() * 40 + 20, // 20-60%
        memoryUsage: Math.random() * 50 + 30, // 30-80%
        storageUsage: Math.random() * 60 + 20, // 20-80%
        networkUtilization: Math.random() * 30 + 10, // 10-40%
        throughput: Math.random() * 500 + 500, // 500-1000 requests/second
        responseTime: Math.random() * 200 + 50, // 50-250ms
        connectionsActive: Math.floor(Math.random() * 100 + 10),
        connectionsPeak: Math.floor(Math.random() * 200 + 50)
      });
    });
    
    const reportData = {
      reportId: reportId,
      reportType: 'Capacity Report',
      title: `Reporte de Capacidad - ${startTime} a ${endTime}`,
      generationTime: new Date().toISOString(),
      dataRange: {
        startTime: startTime,
        endTime: endTime,
        devicesAnalyzed: deviceIds.length
      },
      deviceIds: deviceIds,
      filters: filters,
      capacityData: capacityData,
      summary: {
        averageCpuUsage: capacityData.reduce((sum, d) => sum + d.cpuUsage, 0) / capacityData.length,
        averageMemoryUsage: capacityData.reduce((sum, d) => sum + d.memoryUsage, 0) / capacityData.length,
        averageStorageUsage: capacityData.reduce((sum, d) => sum + d.storageUsage, 0) / capacityData.length,
        totalActiveConnections: capacityData.reduce((sum, d) => sum + d.connectionsActive, 0),
        totalPeakConnections: capacityData.reduce((sum, d) => sum + d.connectionsPeak, 0),
        bottlenecks: capacityData.filter(d => d.cpuUsage > 80 || d.memoryUsage > 90).length
      },
      format: format || 'json',
      fileUrl: format !== 'json' ? `/reports/${reportId}.${format}` : null
    };
    
    return {
      success: true,
      reportData: reportData
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de obtención de lista de reportes
async function getReportList(userId: string, page: number = 1, limit: number = 20) {
  try {
    console.log('Obteniendo lista de reportes...');
    
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const reports: any[] = [];
    const totalReports = 50;
    const startIndex = (page - 1) * limit;
    const endIndex = Math.min(startIndex + limit, totalReports);
    
    for (let i = startIndex; i < endIndex; i++) {
      reports.push({
        reportId: `report_${i + 1}`,
        title: `Reporte ${i + 1}`,
        type: ['Historical', 'Alarm', 'Performance', 'KPI'][Math.floor(Math.random() * 4)],
        generationTime: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
        status: ['Completed', 'Generating', 'Failed'][Math.floor(Math.random() * 3)],
        fileSize: Math.floor(Math.random() * 10000) + 1000, // bytes
        format: ['json', 'pdf', 'excel'][Math.floor(Math.random() * 3)],
        downloadCount: Math.floor(Math.random() * 100),
        scheduled: Math.random() > 0.8,
        userId: userId
      });
    }
    
    return {
      success: true,
      reports: reports,
      pagination: {
        page: page,
        limit: limit,
        total: totalReports,
        totalPages: Math.ceil(totalReports / limit),
        hasNext: page < Math.ceil(totalReports / limit),
        hasPrevious: page > 1
      }
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de eliminación de reporte
async function deleteReport(reportId: string) {
  try {
    console.log('Eliminando reporte:', reportId);
    
    await new Promise(resolve => setTimeout(resolve, 300));
    
    return {
      success: true,
      reportId: reportId,
      message: 'Reporte eliminado correctamente',
      deletionTime: new Date().toISOString()
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de programación de reporte
async function scheduleReport(scheduleConfig: any) {
  try {
    console.log('Programando reporte...');
    
    await new Promise(resolve => setTimeout(resolve, 400));
    
    const scheduleId = `schedule_${Date.now()}`;
    
    return {
      success: true,
      scheduleId: scheduleId,
      schedule: scheduleConfig,
      status: 'Active',
      nextRun: scheduleConfig.frequency === 'daily' ? 
        new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() :
        scheduleConfig.frequency === 'weekly' ?
        new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() :
        new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      creationTime: new Date().toISOString()
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de exportación de datos
async function exportData(deviceIds: string[], tagIds: string[], startTime: string, endTime: string, filters: any, format: string) {
  try {
    console.log('Exportando datos...');
    
    const processingTime = Math.min((new Date(endTime).getTime() - new Date(startTime).getTime()) / (1000 * 60 * 60 * 1000) * 50, 3000);
    await new Promise(resolve => setTimeout(resolve, processingTime));
    
    const exportId = `export_${Date.now()}`;
    
    return {
      success: true,
      exportId: exportId,
      format: format || 'csv',
      dataRange: {
        startTime: startTime,
        endTime: endTime,
        devices: deviceIds.length,
        tags: tagIds.length
      },
      downloadUrl: `/exports/${exportId}.${format}`,
      fileSize: Math.floor(Math.random() * 10000000) + 1000000, // 1-10 MB
      recordCount: Math.floor(Math.random() * 1000000) + 100000, // 100K-1M records
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 horas
      exportTime: new Date().toISOString()
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de cálculo de estadísticas
async function calculateStatistics(tagIds: string[], startTime: string, endTime: string, filters: any) {
  try {
    console.log('Calculando estadísticas...');
    
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const statistics: any[] = [];
    
    tagIds.forEach(tagId => {
      const stats = {
        tagId: tagId,
        count: Math.floor(Math.random() * 10000) + 1000,
        min: Math.random() * 50,
        max: Math.random() * 150,
        mean: Math.random() * 100,
        median: Math.random() * 100,
        mode: Math.random() * 100,
        standardDeviation: Math.random() * 20,
        variance: Math.random() * 400,
        percentile25: Math.random() * 75,
        percentile50: Math.random() * 100,
        percentile75: Math.random() * 125,
        percentile90: Math.random() * 150,
        percentile95: Math.random() * 160,
        percentile99: Math.random() * 180,
        range: Math.random() * 100,
        interquartileRange: Math.random() * 50,
        skewness: Math.random() * 4 - 2, // -2 a 2
        kurtosis: Math.random() * 6 - 3 // -3 a 3
      };
      statistics.push(stats);
    });
    
    return {
      success: true,
      statistics: statistics,
      calculationTime: new Date().toISOString(),
      dataRange: {
        startTime: startTime,
        endTime: endTime,
        tagsAnalyzed: tagIds.length
      },
      filters: filters
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}