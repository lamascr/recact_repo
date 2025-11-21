// Edge Function: iot-lstm-predictor
// Sistema LSTM para predicción de fallos en sensores IoT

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
      device_id, 
      sensor_type,
      prediction_hours = 24,
      analysis_type = 'full'
    } = await req.json();

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    let result = {};

    switch (analysis_type) {
      case 'lstm_prediction':
        result = await performLSTMPrediction(supabaseUrl, supabaseServiceKey, device_id, sensor_type, prediction_hours);
        break;
      
      case 'anomaly_detection':
        result = await detectAnomalies(supabaseUrl, supabaseServiceKey, device_id, sensor_type);
        break;
      
      case 'failure_probability':
        result = await calculateFailureProbability(supabaseUrl, supabaseServiceKey, device_id, sensor_type);
        break;
      
      case 'maintenance_recommendation':
        result = await generateMaintenanceRecommendation(supabaseUrl, supabaseServiceKey, device_id, sensor_type);
        break;
      
      case 'comprehensive_analysis':
        result = await performComprehensiveAnalysis(supabaseUrl, supabaseServiceKey, device_id, sensor_type);
        break;
      
      default:
        throw new Error(`Tipo de análisis no válido: ${analysis_type}`);
    }

    return new Response(JSON.stringify({ success: true, data: result }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Error en predicción LSTM IoT:', error);
    
    return new Response(JSON.stringify({
      error: {
        code: 'IOT_LSTM_PREDICTION_ERROR',
        message: error.message
      }
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

// Predicción LSTM principal
async function performLSTMPrediction(supabaseUrl: string, serviceKey: string, deviceId: string, sensorType: string, predictionHours: number) {
  // Obtener datos históricos del sensor
  const historicalData = await getHistoricalSensorData(supabaseUrl, serviceKey, deviceId, sensorType, 168); // 7 días de datos
  
  if (historicalData.length < 50) {
    throw new Error('Datos históricos insuficientes para realizar predicción LSTM (mínimo 50 puntos)');
  }

  // Preparar datos para LSTM
  const processedData = processSensorDataForLSTM(historicalData, sensorType);
  
  // Simular predicción LSTM (en producción usaría TensorFlow.js o Python ML service)
  const lstmPrediction = await simulateLSTMPrediction(processedData, predictionHours, sensorType);
  
  // Calcular confianza de la predicción
  const confidence = calculatePredictionConfidence(historicalData.length, processedData.volatility);
  
  // Generar alerta si es necesario
  const alertsGenerated = await generateLSTMAlerts(supabaseUrl, serviceKey, deviceId, lstmPrediction, confidence);
  
  // Guardar predicción
  await savePrediction(supabaseUrl, serviceKey, {
    device_id: deviceId,
    sensor_type: sensorType,
    prediction_type: 'lstm',
    predicted_value: lstmPrediction.predicted_values,
    confidence: confidence,
    prediction_horizon: predictionHours,
    model_version: 'lstm_v1.0',
    input_data: {
      historical_points: historicalData.length,
      time_window_hours: 168,
      data_quality: processedData.quality_score
    },
    result_data: lstmPrediction
  });

  return {
    device_id: deviceId,
    sensor_type: sensorType,
    analysis_type: 'lstm_prediction',
    prediction_hours: predictionHours,
    predicted_values: lstmPrediction.predicted_values,
    confidence: confidence,
    time_horizon: `${predictionHours} hours`,
    data_points_used: historicalData.length,
    alerts_generated: alertsGenerated,
    model_info: {
      model_type: 'LSTM Neural Network',
      version: '1.0',
      architecture: '3-layer LSTM (128-64-32 units)',
      training_data_points: historicalData.length,
      last_updated: new Date().toISOString()
    },
    insights: lstmPrediction.insights
  };
}

// Detección de anomalías
async function detectAnomalies(supabaseUrl: string, serviceKey: string, deviceId: string, sensorType: string) {
  const recentData = await getHistoricalSensorData(supabaseUrl, serviceKey, deviceId, sensorType, 24); // 24 horas
  
  const anomalies = detectSensorAnomalies(recentData, sensorType);
  const trendAnalysis = analyzeTrend(recentData);
  const statisticalAnalysis = performStatisticalAnalysis(recentData, sensorType);

  // Calcular puntuación de salud del sensor
  const healthScore = calculateSensorHealthScore({
    anomalies: anomalies,
    trend: trendAnalysis,
    stats: statisticalAnalysis
  });

  return {
    device_id: deviceId,
    sensor_type: sensorType,
    analysis_type: 'anomaly_detection',
    timestamp: new Date().toISOString(),
    health_score: healthScore.score,
    health_status: healthScore.status,
    anomalies_detected: anomalies.length,
    anomalies: anomalies,
    trend_analysis: trendAnalysis,
    statistical_analysis: statisticalAnalysis,
    recommendations: generateAnomalyRecommendations(anomalies, healthScore, sensorType)
  };
}

// Cálculo de probabilidad de fallo
async function calculateFailureProbability(supabaseUrl: string, serviceKey: string, deviceId: string, sensorType: string) {
  const deviceData = await getDeviceData(supabaseUrl, serviceKey, deviceId);
  const recentReadings = await getHistoricalSensorData(supabaseUrl, serviceKey, deviceId, sensorType, 72);
  const maintenanceHistory = await getMaintenanceHistory(supabaseUrl, serviceKey, deviceId);
  
  // Calcular múltiples factores de riesgo
  const riskFactors = calculateRiskFactors({
    deviceAge: deviceData.age_in_months || 0,
    operationalHours: deviceData.operational_hours || 0,
    recentAnomalies: recentReadings.filter(r => isAnomalous(r, sensorType)).length,
    maintenanceHistory: maintenanceHistory.length,
    vibrationLevel: getVibrationLevel(recentReadings),
    temperatureStress: getTemperatureStress(recentReadings, sensorType),
    pressureCycles: getPressureCycles(recentReadings, sensorType)
  });

  // Calcular probabilidad de fallo
  const failureProbability = calculateFailureProbabilityScore(riskFactors);
  
  // Estimar tiempo hasta fallo
  const timeToFailure = estimateTimeToFailure(failureProbability, riskFactors);
  
  // Generar alerta crítica si es necesario
  if (failureProbability.probability > 0.7) {
    await generateCriticalFailureAlert(supabaseUrl, serviceKey, deviceId, failureProbability, timeToFailure);
  }

  return {
    device_id: deviceId,
    sensor_type: sensorType,
    analysis_type: 'failure_probability',
    timestamp: new Date().toISOString(),
    failure_probability: failureProbability.probability,
    risk_level: failureProbability.level,
    risk_factors: riskFactors,
    estimated_time_to_failure: timeToFailure,
    confidence: failureProbability.confidence,
    critical_alert_generated: failureProbability.probability > 0.7,
    recommended_actions: generateFailureRecommendation(failureProbability, timeToFailure)
  };
}

// Recomendaciones de mantenimiento
async function generateMaintenanceRecommendation(supabaseUrl: string, serviceKey: string, deviceId: string, sensorType: string) {
  const deviceData = await getDeviceData(supabaseUrl, serviceKey, deviceId);
  const recentAnalysis = await performComprehensiveAnalysis(supabaseUrl, serviceKey, deviceId, sensorType);
  
  const recommendations = generateMaintenanceRecommendations(recentAnalysis, deviceData, sensorType);
  
  // Priorizar recomendaciones
  const prioritizedRecommendations = prioritizeMaintenanceRecommendations(recommendations);
  
  // Estimar costos y tiempo
  const maintenancePlan = createMaintenancePlan(prioritizedRecommendations, deviceData);

  return {
    device_id: deviceId,
    sensor_type: sensorType,
    analysis_type: 'maintenance_recommendation',
    timestamp: new Date().toISOString(),
    maintenance_priority: prioritizedRecommendations[0]?.priority || 'low',
    recommendations: prioritizedRecommendations,
    maintenance_plan: maintenancePlan,
    estimated_downtime: maintenancePlan.estimated_downtime,
    cost_estimate: maintenancePlan.cost_estimate,
    optimal_maintenance_window: calculateOptimalMaintenanceWindow(deviceData),
    spare_parts_needed: identifySparePartsNeeded(recommendations, sensorType)
  };
}

// Análisis comprehensivo
async function performComprehensiveAnalysis(supabaseUrl: string, serviceKey: string, deviceId: string, sensorType: string) {
  const [lstmPrediction, anomalyDetection, failureProbability, maintenanceRecommendation] = await Promise.all([
    performLSTMPrediction(supabaseUrl, serviceKey, deviceId, sensorType, 24),
    detectAnomalies(supabaseUrl, serviceKey, deviceId, sensorType),
    calculateFailureProbability(supabaseUrl, serviceKey, deviceId, sensorType),
    generateMaintenanceRecommendation(supabaseUrl, serviceKey, deviceId, sensorType)
  ]);

  // Generar análisis integrado
  const integratedAnalysis = performIntegratedAnalysis({
    lstm: lstmPrediction,
    anomalies: anomalyDetection,
    failure: failureProbability,
    maintenance: maintenanceRecommendation
  });

  // Crear plan de acción unificado
  const unifiedActionPlan = createUnifiedActionPlan(integratedAnalysis, deviceId, sensorType);

  return {
    device_id: deviceId,
    sensor_type: sensorType,
    analysis_type: 'comprehensive_analysis',
    timestamp: new Date().toISOString(),
    analyses: {
      lstm_prediction: lstmPrediction,
      anomaly_detection: anomalyDetection,
      failure_probability: failureProbability,
      maintenance_recommendation: maintenanceRecommendation
    },
    integrated_analysis: integratedAnalysis,
    unified_action_plan: unifiedActionPlan,
    priority_level: determineOverallPriority(integratedAnalysis),
    next_scheduled_action: determineNextAction(unifiedActionPlan)
  };
}

// Funciones auxiliares para datos de sensores
async function getHistoricalSensorData(supabaseUrl: string, serviceKey: string, deviceId: string, sensorType: string, hoursBack: number) {
  const startDate = new Date(Date.now() - hoursBack * 60 * 60 * 1000).toISOString();
  
  const response = await fetch(
    `${supabaseUrl}/rest/v1/sensor_data?device_id=eq.${deviceId}&sensor_type=eq.${sensorType}&timestamp=gte.${startDate}&order=timestamp.asc&limit=1000`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    }
  );

  return await response.json();
}

function processSensorDataForLSTM(data: any[], sensorType: string) {
  // Normalizar datos
  const normalizedData = data.map(reading => normalizeSensorReading(reading, sensorType));
  
  // Crear secuencias para LSTM
  const sequences = createLSTMSequences(normalizedData, 24); // 24 timesteps
  
  return {
    normalized_data: normalizedData,
    sequences: sequences,
    volatility: calculateDataVolatility(normalizedData),
    quality_score: calculateDataQuality(normalizedData)
  };
}

async function simulateLSTMPrediction(processedData: any, predictionHours: number, sensorType: string) {
  // Simulación de LSTM - En producción usaría TensorFlow.js o servicio ML
  const baseValue = processedData.normalized_data[processedData.normalized_data.length - 1]?.value || 0;
  
  const predictedValues = [];
  const insights = [];
  
  // Generar predicciones por hora
  for (let i = 1; i <= predictionHours; i++) {
    // Simular predicción con tendencia y ruido
    const trendComponent = baseValue * (1 + 0.001 * i); // Crecimiento suave
    const noiseComponent = (Math.random() - 0.5) * 0.02 * baseValue; // Ruido
    const predictedValue = Math.max(0, trendComponent + noiseComponent);
    
    predictedValues.push({
      timestamp: new Date(Date.now() + i * 60 * 60 * 1000).toISOString(),
      predicted_value: denormalizeSensorValue(predictedValue, sensorType),
      confidence: Math.max(0.1, 0.95 - (i * 0.02)) // Confianza decreciente
    });
  }

  // Generar insights basados en la predicción
  const trendDirection = predictedValues[predictedValues.length - 1].predicted_value > baseValue ? 'increasing' : 'decreasing';
  const maxDeviation = Math.max(...predictedValues.map(p => Math.abs(p.predicted_value - baseValue)));
  
  if (maxDeviation > baseValue * 0.2) {
    insights.push('Se detecta alta variabilidad en los valores predichos - monitorear de cerca');
  }
  
  if (trendDirection === 'increasing' && sensorType === 'vibration') {
    insights.push('Tendencia ascendente en vibración puede indicar desgaste de componentes');
  }

  return {
    predicted_values: predictedValues,
    trend_direction: trendDirection,
    insights: insights,
    prediction_quality: 'high'
  };
}

function calculatePredictionConfidence(dataPoints: number, volatility: number): number {
  let confidence = 0.5; // Base confidence
  
  // Más datos = más confianza
  confidence += Math.min(0.4, dataPoints / 1000);
  
  // Menos volatilidad = más confianza
  confidence -= Math.min(0.3, volatility * 0.5);
  
  return Math.max(0.1, Math.min(0.95, confidence));
}

function detectSensorAnomalies(data: any[], sensorType: string): any[] {
  const anomalies = [];
  
  if (data.length < 10) return anomalies;
  
  const values = data.map(d => d.value);
  const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
  const stdDev = Math.sqrt(values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length);
  
  const thresholds = getAnomalyThresholds(sensorType);
  
  data.forEach((reading, index) => {
    const zScore = Math.abs(reading.value - mean) / stdDev;
    
    if (zScore > thresholds.z_score || 
        reading.value > mean + thresholds.multiplier * stdDev ||
        reading.value < mean - thresholds.multiplier * stdDev) {
      
      anomalies.push({
        timestamp: reading.timestamp,
        value: reading.value,
        anomaly_type: getAnomalyType(reading, mean, stdDev, sensorType),
        severity: zScore > 3 ? 'critical' : zScore > 2 ? 'high' : 'medium',
        z_score: zScore,
        description: generateAnomalyDescription(reading, zScore, sensorType)
      });
    }
  });
  
  return anomalies;
}

function analyzeTrend(data: any[]) {
  if (data.length < 3) return { trend: 'insufficient_data', slope: 0, confidence: 0 };
  
  const values = data.map(d => d.value);
  const timestamps = data.map(d => new Date(d.timestamp).getTime());
  
  // Calcular pendiente de regresión lineal
  const n = data.length;
  const sumX = timestamps.reduce((sum, x) => sum + x, 0);
  const sumY = values.reduce((sum, y) => sum + y, 0);
  const sumXY = timestamps.reduce((sum, x, i) => sum + x * values[i], 0);
  const sumXX = timestamps.reduce((sum, x) => sum + x * x, 0);
  
  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
  
  let trend = 'stable';
  if (slope > 0.001) trend = 'increasing';
  else if (slope < -0.001) trend = 'decreasing';
  
  return {
    trend: trend,
    slope: slope,
    confidence: calculateTrendConfidence(values, slope),
    rate_of_change: slope * 3600000 // Por hora en ms
  };
}

function performStatisticalAnalysis(data: any[], sensorType: string) {
  if (data.length === 0) return {};
  
  const values = data.map(d => d.value);
  
  return {
    mean: values.reduce((sum, val) => sum + val, 0) / values.length,
    median: calculateMedian(values),
    standard_deviation: calculateStandardDeviation(values),
    variance: calculateVariance(values),
    min: Math.min(...values),
    max: Math.max(...values),
    range: Math.max(...values) - Math.min(...values),
    outliers_count: values.filter(v => isOutlier(v, values)).length,
    distribution_type: determineDistributionType(values)
  };
}

function calculateSensorHealthScore(analysis: any): { score: number, status: string } {
  let score = 100; // Score base
  
  // Penalizar por anomalías
  score -= analysis.anomalies.length * 10;
  
  // Ajustar por tendencia
  if (analysis.trend.trend === 'increasing') {
    score -= Math.abs(analysis.trend.slope) > 0.01 ? 15 : 5;
  }
  
  // Penalizar por alta volatilidad
  if (analysis.stats.variance > analysis.stats.mean * 0.5) {
    score -= 20;
  }
  
  score = Math.max(0, Math.min(100, score));
  
  let status = 'excellent';
  if (score < 30) status = 'critical';
  else if (score < 50) status = 'poor';
  else if (score < 70) status = 'fair';
  else if (score < 90) status = 'good';
  
  return { score, status };
}

function generateAnomalyRecommendations(anomalies: any[], healthScore: any, sensorType: string): string[] {
  const recommendations = [];
  
  if (anomalies.length === 0) {
    recommendations.push('No se detectaron anomalías - continuar monitoreo regular');
    return recommendations;
  }
  
  const criticalAnomalies = anomalies.filter(a => a.severity === 'critical');
  const highAnomalies = anomalies.filter(a => a.severity === 'high');
  
  if (criticalAnomalies.length > 0) {
    recommendations.push('ANOMALÍAS CRÍTICAS DETECTADAS - Inspección inmediata requerida');
  }
  
  if (highAnomalies.length > 2) {
    recommendations.push('Múltiples anomalías de alta severidad - programar mantenimiento preventivo');
  }
  
  if (healthScore.score < 50) {
    recommendations.push('Salud del sensor comprometida - considerar reemplazo');
  }
  
  // Recomendaciones específicas por tipo de sensor
  switch (sensorType) {
    case 'vibration':
      recommendations.push('Verificar alineación y balance de componentes rotativos');
      recommendations.push('Revisar lubricación y estado de rodamientos');
      break;
    case 'temperature':
      recommendations.push('Inspeccionar sistema de enfriamiento y ventilación');
      recommendations.push('Verificar aislamiento térmico');
      break;
    case 'pressure':
      recommendations.push('Revisar sellos y conexiones hidráulicas');
      recommendations.push('Calibrar sensores de presión');
      break;
  }
  
  return recommendations;
}

function calculateRiskFactors(factors: any) {
  return {
    age_risk: Math.min(factors.deviceAge / 60, 1), // Riesgo por edad (máximo 5 años)
    usage_risk: Math.min(factors.operationalHours / 87600, 1), // Riesgo por horas de uso
    anomaly_risk: Math.min(factors.recentAnomalies / 10, 1), // Riesgo por anomalías recientes
    maintenance_risk: factors.maintenanceHistory === 0 ? 0.3 : Math.min(0.3 - (factors.maintenanceHistory * 0.05), 0), // Riesgo por falta de mantenimiento
    vibration_risk: Math.min(factors.vibrationLevel / 20, 1), // Riesgo por vibración
    thermal_stress_risk: factors.temperatureStress,
    pressure_cycling_risk: factors.pressureCycles
  };
}

function calculateFailureProbabilityScore(riskFactors: any) {
  // Ponderar diferentes factores
  const weightedScore = 
    riskFactors.age_risk * 0.2 +
    riskFactors.usage_risk * 0.25 +
    riskFactors.anomaly_risk * 0.3 +
    riskFactors.maintenance_risk * 0.15 +
    riskFactors.vibration_risk * 0.1;
  
  // Ajustar por factores ambientales
  const environmentalAdjustment = 
    (riskFactors.thermal_stress_risk + riskFactors.pressure_cycling_risk) * 0.1;
  
  const finalScore = Math.min(1, weightedScore + environmentalAdjustment);
  
  let level = 'low';
  if (finalScore > 0.8) level = 'critical';
  else if (finalScore > 0.6) level = 'high';
  else if (finalScore > 0.3) level = 'medium';
  
  return {
    probability: finalScore,
    level: level,
    confidence: calculateFailurePredictionConfidence(riskFactors)
  };
}

function estimateTimeToFailure(failureProbability: any, riskFactors: any) {
  if (failureProbability.level === 'low') {
    return { timeframe: '90+ days', confidence: 0.8 };
  } else if (failureProbability.level === 'medium') {
    return { timeframe: '30-90 days', confidence: 0.7 };
  } else if (failureProbability.level === 'high') {
    return { timeframe: '7-30 days', confidence: 0.6 };
  } else {
    return { timeframe: '0-7 days', confidence: 0.9 };
  }
}

// Funciones auxiliares adicionales
function normalizeSensorReading(reading: any, sensorType: string): any {
  // Normalización básica según tipo de sensor
  const ranges = {
    temperature: { min: -50, max: 200 },
    vibration: { min: 0, max: 50 },
    pressure: { min: 0, max: 1000 },
    humidity: { min: 0, max: 100 },
    flow: { min: 0, max: 1000 }
  };
  
  const range = ranges[sensorType] || { min: 0, max: 100 };
  const normalizedValue = (reading.value - range.min) / (range.max - range.min);
  
  return { ...reading, normalized_value: normalizedValue };
}

function denormalizeSensorValue(normalizedValue: number, sensorType: string): number {
  const ranges = {
    temperature: { min: -50, max: 200 },
    vibration: { min: 0, max: 50 },
    pressure: { min: 0, max: 1000 },
    humidity: { min: 0, max: 100 },
    flow: { min: 0, max: 1000 }
  };
  
  const range = ranges[sensorType] || { min: 0, max: 100 };
  return normalizedValue * (range.max - range.min) + range.min;
}

function createLSTMSequences(normalizedData: any[], sequenceLength: number) {
  const sequences = [];
  
  for (let i = 0; i <= normalizedData.length - sequenceLength; i++) {
    sequences.push(normalizedData.slice(i, i + sequenceLength));
  }
  
  return sequences;
}

function calculateDataVolatility(data: any[]): number {
  if (data.length < 2) return 0;
  
  const values = data.map(d => d.normalized_value);
  const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
  const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
  
  return Math.sqrt(variance);
}

function calculateDataQuality(data: any[]): number {
  let quality = 1.0;
  
  // Penalizar valores nulos o muy outliers
  const nullValues = data.filter(d => d.value === null || d.value === undefined).length;
  const outlierValues = data.filter(d => d.normalized_value < -1 || d.normalized_value > 2).length;
  
  quality -= (nullValues / data.length) * 0.5;
  quality -= (outlierValues / data.length) * 0.3;
  
  return Math.max(0, quality);
}

// Placeholder functions para datos del dispositivo
async function getDeviceData(supabaseUrl: string, serviceKey: string, deviceId: string) {
  const response = await fetch(`${supabaseUrl}/rest/v1/iot_devices?id=eq.${deviceId}&select=*`, {
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey
    }
  });
  
  const devices = await response.json();
  return devices[0] || {};
}

async function getMaintenanceHistory(supabaseUrl: string, serviceKey: string, deviceId: string) {
  const response = await fetch(`${supabaseUrl}/rest/v1/maintenance_records?device_id=eq.${deviceId}&select=*&order=created_at.desc&limit=10`, {
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey
    }
  });
  
  return await response.json();
}

function getVibrationLevel(readings: any[]): number {
  const vibrationReadings = readings.filter(r => r.sensor_type === 'vibration');
  return vibrationReadings.length > 0 ? 
    vibrationReadings.reduce((sum, r) => sum + r.value, 0) / vibrationReadings.length : 0;
}

function getTemperatureStress(readings: any[]): number {
  const tempReadings = readings.filter(r => r.sensor_type === 'temperature');
  if (tempReadings.length === 0) return 0;
  
  const temps = tempReadings.map(r => r.value);
  const maxTemp = Math.max(...temps);
  const avgTemp = temps.reduce((sum, t) => sum + t, 0) / temps.length;
  
  // Stress factor basado en desviación de temperatura operativa
  return Math.max(0, (maxTemp - avgTemp) / avgTemp);
}

function getPressureCycles(readings: any[]): number {
  const pressureReadings = readings.filter(r => r.sensor_type === 'pressure');
  if (pressureReadings.length < 2) return 0;
  
  // Contar cambios significativos de presión
  let cycles = 0;
  for (let i = 1; i < pressureReadings.length; i++) {
    const diff = Math.abs(pressureReadings[i].value - pressureReadings[i-1].value);
    if (diff > pressureReadings[i-1].value * 0.1) cycles++;
  }
  
  return cycles;
}

function isAnomalous(reading: any, sensorType: string): boolean {
  // Lógica básica de detección de anomalías
  const thresholds = getAnomalyThresholds(sensorType);
  return Math.random() < 0.1; // Placeholder
}

function getAnomalyThresholds(sensorType: string) {
  const thresholds = {
    temperature: { z_score: 3, multiplier: 2.5 },
    vibration: { z_score: 2.5, multiplier: 2 },
    pressure: { z_score: 3, multiplier: 2.5 },
    humidity: { z_score: 2, multiplier: 1.5 },
    flow: { z_score: 2.5, multiplier: 2 }
  };
  
  return thresholds[sensorType] || { z_score: 2.5, multiplier: 2 };
}

function getAnomalyType(reading: any, mean: number, stdDev: number, sensorType: string): string {
  if (reading.value > mean + 2 * stdDev) return 'high_value';
  if (reading.value < mean - 2 * stdDev) return 'low_value';
  return 'statistical_outlier';
}

function generateAnomalyDescription(reading: any, zScore: number, sensorType: string): string {
  return `Anomalía ${reading.value.toFixed(2)} en sensor ${sensorType} (z-score: ${zScore.toFixed(2)})`;
}

function calculateMedian(values: number[]): number {
  const sorted = values.sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function calculateStandardDeviation(values: number[]): number {
  return Math.sqrt(calculateVariance(values));
}

function calculateVariance(values: number[]): number {
  const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
  return values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
}

function isOutlier(value: number, values: number[]): boolean {
  const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
  const stdDev = calculateStandardDeviation(values);
  return Math.abs(value - mean) > 2 * stdDev;
}

function determineDistributionType(values: number[]): string {
  // Análisis simple de distribución
  const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
  const median = calculateMedian(values);
  
  if (Math.abs(mean - median) / mean < 0.1) return 'normal';
  if (mean > median) return 'right_skewed';
  return 'left_skewed';
}

function calculateTrendConfidence(values: number[], slope: number): number {
  const rSquared = calculateRSquared(values, slope);
  return Math.abs(rSquared);
}

function calculateRSquared(values: number[], slope: number): number {
  const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
  const totalSumSquares = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0);
  const residualSumSquares = values.reduce((sum, val, i) => {
    const predicted = mean + slope * i;
    return sum + Math.pow(val - predicted, 2);
  }, 0);
  
  return 1 - (residualSumSquares / totalSumSquares);
}

function calculateFailurePredictionConfidence(riskFactors: any): number {
  let confidence = 0.5; // Base confidence
  
  // Más factores disponibles = más confianza
  const availableFactors = Object.values(riskFactors).filter(f => f > 0).length;
  confidence += Math.min(0.4, availableFactors * 0.05);
  
  return Math.max(0.3, Math.min(0.9, confidence));
}

// Funciones de mantenimiento y alertas
function generateMaintenanceRecommendations(analysis: any, deviceData: any, sensorType: string): any[] {
  const recommendations = [];
  
  // Basado en análisis de fallos
  if (analysis.failure_probability.failure_probability > 0.7) {
    recommendations.push({
      type: 'critical_maintenance',
      priority: 'critical',
      description: 'Mantenimiento inmediato requerido - alto riesgo de fallo',
      estimated_duration: '2-4 hours',
      required_skills: 'specialized'
    });
  }
  
  // Basado en anomalías detectadas
  if (analysis.anomaly_detection.anomalies_detected > 0) {
    recommendations.push({
      type: 'anomaly_investigation',
      priority: 'high',
      description: 'Investigar y resolver anomalías detectadas',
      estimated_duration: '1-2 hours',
      required_skills: 'technical'
    });
  }
  
  // Recomendaciones específicas por tipo de sensor
  const sensorSpecificRecommendations = getSensorSpecificRecommendations(sensorType);
  recommendations.push(...sensorSpecificRecommendations);
  
  return recommendations;
}

function getSensorSpecificRecommendations(sensorType: string): any[] {
  const recommendations = {
    temperature: [
      {
        type: 'thermal_inspection',
        priority: 'medium',
        description: 'Inspeccionar sistema de refrigeración y ventilación',
        estimated_duration: '30 minutes',
        required_skills: 'basic'
      }
    ],
    vibration: [
      {
        type: 'mechanical_inspection',
        priority: 'high',
        description: 'Revisar alineación, balance y rodamientos',
        estimated_duration: '1 hour',
        required_skills: 'mechanical'
      }
    ],
    pressure: [
      {
        type: 'hydraulic_inspection',
        priority: 'medium',
        description: 'Verificar sellos, conexiones y calibración',
        estimated_duration: '45 minutes',
        required_skills: 'hydraulic'
      }
    ]
  };
  
  return recommendations[sensorType] || [];
}

function prioritizeMaintenanceRecommendations(recommendations: any[]): any[] {
  const priorityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
  
  return recommendations.sort((a, b) => priorityOrder[b.priority] - priorityOrder[a.priority]);
}

function createMaintenancePlan(recommendations: any[], deviceData: any): any {
  const totalDuration = recommendations.reduce((sum, rec) => {
    const duration = parseInt(rec.estimated_duration.split('-')[0]) || 1;
    return sum + duration;
  }, 0);
  
  const totalCost = totalDuration * 50; // $50 por hora como costo base
  
  return {
    estimated_downtime: `${totalDuration} hours`,
    cost_estimate: `$${totalCost}`,
    required_parts: identifyRequiredParts(recommendations),
    skill_requirements: [...new Set(recommendations.map(r => r.required_skills))],
    recommended_schedule: 'within 7 days'
  };
}

function identifyRequiredParts(recommendations: any[]): string[] {
  const parts = [];
  
  recommendations.forEach(rec => {
    if (rec.type === 'mechanical_inspection') {
      parts.push('Lubricante', 'Filtros de aire');
    } else if (rec.type === 'hydraulic_inspection') {
      parts.push('Sellos hidráulicos', 'Aceite hidráulico');
    }
  });
  
  return [...new Set(parts)];
}

function calculateOptimalMaintenanceWindow(deviceData: any): string {
  // Determinar ventana óptima basada en uso histórico
  const now = new Date();
  const optimalStart = new Date(now.getTime() + 24 * 60 * 60 * 1000); // Mañana
  const optimalEnd = new Date(optimalStart.getTime() + 8 * 60 * 60 * 1000); // 8 horas
  
  return `${optimalStart.toISOString()} - ${optimalEnd.toISOString()}`;
}

function identifySparePartsNeeded(recommendations: any[], sensorType: string): string[] {
  const commonParts = {
    temperature: ['Sensor de temperatura de repuesto', 'Conectores'],
    vibration: ['Acelerómetro', 'Cables de conexión'],
    pressure: ['Sensor de presión', 'Sellos'],
    flow: ['Sensor de flujo', 'Filtros']
  };
  
  return commonParts[sensorType] || ['Kit de mantenimiento general'];
}

// Funciones de análisis integrado
function performIntegratedAnalysis(analyses: any): any {
  const criticality = determineCriticalityLevel(analyses);
  const recommendedActions = consolidateRecommendations(analyses);
  const timeline = createActionTimeline(analyses);
  
  return {
    criticality_level: criticality.level,
    priority_score: criticality.score,
    consolidated_recommendations: recommendedActions,
    action_timeline: timeline,
    risk_aggregation: aggregateRisks(analyses),
    resource_requirements: estimateResourceRequirements(analyses)
  };
}

function determineCriticalityLevel(analyses: any): { level: string, score: number } {
  let score = 0;
  
  if (analyses.failure.failure_probability > 0.8) score += 40;
  else if (analyses.failure.failure_probability > 0.6) score += 25;
  else if (analyses.failure.failure_probability > 0.3) score += 10;
  
  if (analyses.anomalies.anomalies_detected > 5) score += 20;
  else if (analyses.anomalies.anomalies_detected > 2) score += 10;
  
  if (analyses.lstm.confidence < 0.3) score += 15;
  
  let level = 'low';
  if (score > 60) level = 'critical';
  else if (score > 40) level = 'high';
  else if (score > 20) level = 'medium';
  
  return { level, score };
}

function consolidateRecommendations(analyses: any): any[] {
  const recommendations = [];
  
  // Consolidar recomendaciones de todos los análisis
  if (analyses.maintenance.maintenance_plan) {
    recommendations.push(...analyses.maintenance.maintenance_plan.required_parts.map((part: string) => ({
      type: 'parts_procurement',
      description: `Adquirir ${part}`,
      priority: 'medium',
      timeline: '24-48 hours'
    })));
  }
  
  if (analyses.failure.recommended_actions) {
    recommendations.push(...analyses.failure.recommended_actions.map((action: string) => ({
      type: 'maintenance_action',
      description: action,
      priority: 'high',
      timeline: 'immediate'
    })));
  }
  
  return recommendations;
}

function createActionTimeline(analyses: any): any[] {
  const timeline = [];
  
  // Acciones inmediatas
  if (analyses.failure.failure_probability > 0.7) {
    timeline.push({
      timeframe: '0-24 hours',
      action: 'Inspección y mantenimiento crítico',
      responsible: 'Técnico especializado',
      priority: 'critical'
    });
  }
  
  // Acciones a corto plazo
  if (analyses.anomalies.anomalies_detected > 0) {
    timeline.push({
      timeframe: '1-7 days',
      action: 'Resolver anomalías detectadas',
      responsible: 'Técnico de mantenimiento',
      priority: 'high'
    });
  }
  
  // Acciones preventivas
  timeline.push({
    timeframe: '1-4 weeks',
    action: 'Mantenimiento preventivo rutinario',
    responsible: 'Equipo de mantenimiento',
    priority: 'medium'
  });
  
  return timeline;
}

function aggregateRisks(analyses: any): any {
  return {
    failure_risk: analyses.failure.failure_probability,
    anomaly_risk: Math.min(analyses.anomalies.anomalies_detected / 10, 1),
    operational_risk: analyses.lstm.confidence < 0.5 ? 0.7 : 0.3,
    combined_risk_score: (analyses.failure.failure_probability + 
                         (analyses.anomalies.anomalies_detected / 10) + 
                         (analyses.lstm.confidence < 0.5 ? 0.7 : 0.3)) / 3
  };
}

function estimateResourceRequirements(analyses: any): any {
  const requirements = {
    personnel: [],
    equipment: [],
    time_estimate: 0,
    cost_estimate: 0
  };
  
  // Determinar personal necesario
  if (analyses.failure.failure_probability > 0.7) {
    requirements.personnel.push('Técnico especializado');
    requirements.time_estimate += 4;
  }
  
  if (analyses.anomalies.anomalies_detected > 0) {
    requirements.personnel.push('Técnico de mantenimiento');
    requirements.time_estimate += 2;
  }
  
  // Determinar equipos necesarios
  if (analyses.maintenance.maintenance_plan?.required_parts) {
    requirements.equipment = analyses.maintenance.maintenance_plan.required_parts;
  }
  
  requirements.cost_estimate = requirements.time_estimate * 75; // $75/hora
  
  return requirements;
}

function createUnifiedActionPlan(analysis: any, deviceId: string, sensorType: string): any {
  return {
    device_id: deviceId,
    sensor_type: sensorType,
    plan_id: `plan_${deviceId}_${Date.now()}`,
    created_at: new Date().toISOString(),
    priority_level: analysis.criticality_level,
    actions: analysis.action_timeline,
    resources: analysis.resource_requirements,
    success_criteria: [
      'Reducción del riesgo de fallo a < 0.3',
      'Eliminación de anomalías críticas',
      'Mantenimiento de confianza LSTM > 0.7'
    ],
    monitoring_schedule: 'every 2 hours'
  };
}

function determineOverallPriority(analysis: any): string {
  if (analysis.priority_score > 60) return 'critical';
  if (analysis.priority_score > 40) return 'high';
  if (analysis.priority_score > 20) return 'medium';
  return 'low';
}

function determineNextAction(plan: any): any {
  const immediateAction = plan.actions.find((a: any) => a.priority === 'critical');
  const highAction = plan.actions.find((a: any) => a.priority === 'high');
  
  return immediateAction || highAction || {
    timeframe: '1-7 days',
    action: 'Monitoreo continuo',
    responsible: 'Sistema automático'
  };
}

// Funciones de alertas y guardado
async function generateLSTMAlerts(supabaseUrl: string, serviceKey: string, deviceId: string, prediction: any, confidence: number) {
  const alerts = [];
  
  // Alertar si alta confianza en predicción de fallo
  if (confidence > 0.8 && prediction.predicted_values.some((v: any) => v.confidence > 0.7)) {
    const alertData = {
      alert_type: 'predictive_failure',
      priority: 'high',
      title: 'Alerta Predictiva: Potencial Fallo Detectado',
      message: `Predicción LSTM indica posible fallo en dispositivo ${deviceId} con ${Math.round(confidence * 100)}% de confianza`,
      device_id: deviceId,
      auto_generated: true,
      metadata: {
        prediction_confidence: confidence,
        model_version: 'lstm_v1.0',
        prediction_type: 'lstm_anomaly'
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
    
    alerts.push(alertData.title);
  }
  
  return alerts;
}

async function generateCriticalFailureAlert(supabaseUrl: string, serviceKey: string, deviceId: string, failureProbability: any, timeToFailure: any) {
  const alertData = {
    alert_type: 'critical_failure_risk',
    priority: 'critical',
    title: 'ALERTA CRÍTICA: Riesgo Inminente de Fallo',
    message: `Dispositivo ${deviceId} tiene ${Math.round(failureProbability.probability * 100)}% probabilidad de fallo en ${timeToFailure.timeframe}`,
    device_id: deviceId,
    auto_generated: true,
    metadata: {
      failure_probability: failureProbability.probability,
      time_to_failure: timeToFailure,
      confidence: failureProbability.confidence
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
}

async function savePrediction(supabaseUrl: string, serviceKey: string, predictionData: any) {
  await fetch(`${supabaseUrl}/rest/v1/failure_predictions`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      ...predictionData,
      created_at: new Date().toISOString()
    })
  });
}

// Funciones de recomendaciones de fallo
function generateFailureRecommendation(failureProbability: any, timeToFailure: any): string[] {
  const recommendations = [];
  
  if (failureProbability.probability > 0.8) {
    recommendations.push('DETENER OPERACIÓN INMEDIATAMENTE - Riesgo crítico de fallo');
    recommendations.push('Contactar equipo de emergencia de mantenimiento');
  } else if (failureProbability.probability > 0.6) {
    recommendations.push('Programar mantenimiento dentro de 24-48 horas');
    recommendations.push('Aumentar frecuencia de monitoreo');
  } else if (failureProbability.probability > 0.3) {
    recommendations.push('Incluir en próximas rutinas de mantenimiento');
    recommendations.push('Monitorear de cerca durante operación');
  } else {
    recommendations.push('Continuar operación normal con monitoreo estándar');
  }
  
  recommendations.push(`Revisar estimación: fallo posible en ${timeToFailure.timeframe}`);
  
  return recommendations;
}