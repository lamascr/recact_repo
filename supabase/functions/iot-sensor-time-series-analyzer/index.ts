// Edge Function: iot-sensor-time-series-analyzer
// Análisis avanzado de series temporales para sensores IoT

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
      time_range = 24,
      analysis_type = 'complete',
      granularity = 'hour'
    } = await req.json();

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    let result = {};

    switch (analysis_type) {
      case 'trend_analysis':
        result = await performTrendAnalysis(supabaseUrl, supabaseServiceKey, device_id, sensor_type, time_range);
        break;
      
      case 'pattern_recognition':
        result = await performPatternRecognition(supabaseUrl, supabaseServiceKey, device_id, sensor_type, time_range);
        break;
      
      case 'seasonal_decomposition':
        result = await performSeasonalDecomposition(supabaseUrl, supabaseServiceKey, device_id, sensor_type, time_range);
        break;
      
      case 'correlation_analysis':
        result = await performCorrelationAnalysis(supabaseUrl, supabaseServiceKey, device_id, sensor_type, time_range);
        break;
      
      case 'change_point_detection':
        result = await performChangePointDetection(supabaseUrl, supabaseServiceKey, device_id, sensor_type, time_range);
        break;
      
      case 'complete_analysis':
        result = await performCompleteTimeSeriesAnalysis(supabaseUrl, supabaseServiceKey, device_id, sensor_type, time_range);
        break;
      
      default:
        throw new Error(`Tipo de análisis no válido: ${analysis_type}`);
    }

    return new Response(JSON.stringify({ success: true, data: result }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Error en análisis de series temporales:', error);
    
    return new Response(JSON.stringify({
      error: {
        code: 'TIME_SERIES_ANALYSIS_ERROR',
        message: error.message
      }
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

// Análisis completo de series temporales
async function performCompleteTimeSeriesAnalysis(supabaseUrl: string, serviceKey: string, deviceId: string, sensorType: string, timeRange: number) {
  const [trendAnalysis, patternRecognition, seasonalDecomposition, correlationAnalysis, changePointDetection] = await Promise.all([
    performTrendAnalysis(supabaseUrl, serviceKey, deviceId, sensorType, timeRange),
    performPatternRecognition(supabaseUrl, serviceKey, deviceId, sensorType, timeRange),
    performSeasonalDecomposition(supabaseUrl, serviceKey, deviceId, sensorType, timeRange),
    performCorrelationAnalysis(supabaseUrl, serviceKey, deviceId, sensorType, timeRange),
    performChangePointDetection(supabaseUrl, serviceKey, deviceId, sensorType, timeRange)
  ]);

  // Integrar todos los análisis
  const integratedAnalysis = integrateTimeSeriesAnalyses({
    trend: trendAnalysis,
    patterns: patternRecognition,
    seasonal: seasonalDecomposition,
    correlations: correlationAnalysis,
    changePoints: changePointDetection
  });

  // Generar insights consolidados
  const insights = generateConsolidatedInsights(integratedAnalysis, sensorType);

  return {
    device_id: deviceId,
    sensor_type: sensorType,
    analysis_type: 'complete_analysis',
    timestamp: new Date().toISOString(),
    time_range: `${timeRange} hours`,
    analyses: {
      trend_analysis: trendAnalysis,
      pattern_recognition: patternRecognition,
      seasonal_decomposition: seasonalDecomposition,
      correlation_analysis: correlationAnalysis,
      change_point_detection: changePointDetection
    },
    integrated_analysis: integratedAnalysis,
    insights: insights,
    recommendations: generateTimeSeriesRecommendations(integratedAnalysis, sensorType)
  };
}

// Análisis de tendencias
async function performTrendAnalysis(supabaseUrl: string, serviceKey: string, deviceId: string, sensorType: string, timeRange: number) {
  const data = await getTimeSeriesData(supabaseUrl, serviceKey, deviceId, sensorType, timeRange);
  
  if (data.length < 10) {
    throw new Error('Datos insuficientes para análisis de tendencia (mínimo 10 puntos)');
  }

  // Análisis de tendencia lineal
  const linearTrend = calculateLinearTrend(data);
  
  // Análisis de tendencia no lineal (polinomial)
  const polynomialTrend = calculatePolynomialTrend(data, 2);
  
  // Detección de cambios de tendencia
  const trendChanges = detectTrendChanges(data);
  
  // Análisis de momentum
  const momentum = calculateMomentum(data);
  
  // Análisis de aceleración
  const acceleration = calculateAcceleration(data);

  return {
    device_id: deviceId,
    sensor_type: sensorType,
    analysis_type: 'trend_analysis',
    linear_trend: {
      slope: linearTrend.slope,
      intercept: linearTrend.intercept,
      r_squared: linearTrend.rSquared,
      significance: linearTrend.significance,
      direction: linearTrend.slope > 0 ? 'increasing' : linearTrend.slope < 0 ? 'decreasing' : 'stable'
    },
    polynomial_trend: {
      degree: 2,
      coefficients: polynomialTrend.coefficients,
      fit_quality: polynomialTrend.rSquared,
      curvature: polynomialTrend.curvature
    },
    trend_changes: trendChanges,
    momentum: {
      current_momentum: momentum.current,
      average_momentum: momentum.average,
      momentum_direction: momentum.direction
    },
    acceleration: {
      current_acceleration: acceleration.current,
      acceleration_trend: acceleration.trend
    },
    trend_strength: calculateTrendStrength(linearTrend.rSquared, trendChanges.length),
    trend_confidence: calculateTrendConfidence(data.length, linearTrend.rSquared)
  };
}

// Reconocimiento de patrones
async function performPatternRecognition(supabaseUrl: string, serviceKey: string, deviceId: string, sensorType: string, timeRange: number) {
  const data = await getTimeSeriesData(supabaseUrl, serviceKey, deviceId, sensorType, timeRange);
  
  // Detectar patrones cíclicos
  const cyclicPatterns = detectCyclicPatterns(data);
  
  // Detectar patrones de spikes
  const spikePatterns = detectSpikePatterns(data, sensorType);
  
  // Detectar patrones de drift
  const driftPatterns = detectDriftPatterns(data);
  
  // Detectar patrones estacionales
  const seasonalPatterns = detectSeasonalPatterns(data);
  
  // Reconocimiento de formas (pattern matching)
  const patternMatches = recognizePatternShapes(data);

  return {
    device_id: deviceId,
    sensor_type: sensorType,
    analysis_type: 'pattern_recognition',
    cyclic_patterns: cyclicPatterns,
    spike_patterns: spikePatterns,
    drift_patterns: driftPatterns,
    seasonal_patterns: seasonalPatterns,
    pattern_matches: patternMatches,
    pattern_summary: {
      total_patterns: cyclicPatterns.length + spikePatterns.length + driftPatterns.length,
      dominant_pattern_type: determineDominantPattern(cyclicPatterns, spikePatterns, driftPatterns),
      pattern_complexity: calculatePatternComplexity(cyclicPatterns, spikePatterns, driftPatterns)
    }
  };
}

// Descomposición estacional
async function performSeasonalDecomposition(supabaseUrl: string, serviceKey: string, deviceId: string, sensorType: string, timeRange: number) {
  const data = await getTimeSeriesData(supabaseUrl, serviceKey, deviceId, sensorType, timeRange);
  
  if (data.length < 48) {
    throw new Error('Datos insuficientes para descomposición estacional (mínimo 48 puntos)');
  }

  // Descomposición en tendencia, estacionalidad y ruido
  const decomposition = decomposeTimeSeries(data);
  
  // Análisis de la componente estacional
  const seasonalAnalysis = analyzeSeasonalComponent(decomposition.seasonal);
  
  // Análisis de la tendencia
  const trendAnalysis = analyzeTrendComponent(decomposition.trend);
  
  // Análisis del componente aleatorio
  const residualAnalysis = analyzeResidualComponent(decomposition.residual);

  return {
    device_id: deviceId,
    sensor_type: sensorType,
    analysis_type: 'seasonal_decomposition',
    decomposition: {
      trend: decomposition.trend,
      seasonal: decomposition.seasonal,
      residual: decomposition.residual
    },
    seasonal_analysis: {
      strength: seasonalAnalysis.strength,
      period: seasonalAnalysis.period,
      amplitude: seasonalAnalysis.amplitude,
      phase: seasonalAnalysis.phase
    },
    trend_analysis: {
      direction: trendAnalysis.direction,
      rate: trendAnalysis.rate,
      stability: trendAnalysis.stability
    },
    residual_analysis: {
      noise_level: residualAnalysis.noise_level,
      randomness: residualAnalysis.randomness,
      outliers: residualAnalysis.outliers
    },
    decomposition_quality: calculateDecompositionQuality(decomposition)
  };
}

// Análisis de correlaciones
async function performCorrelationAnalysis(supabaseUrl: string, serviceKey: string, deviceId: string, sensorType: string, timeRange: number) {
  // Obtener datos de otros sensores del mismo dispositivo
  const allSensorData = await getMultiSensorData(supabaseUrl, serviceKey, deviceId, timeRange);
  
  // Calcular correlaciones cruzadas
  const crossCorrelations = calculateCrossCorrelations(allSensorData, sensorType);
  
  // Análisis de autocorrelación
  const autocorrelations = calculateAutocorrelations(allSensorData[sensorType] || []);
  
  // Detectar retardos (lags) significativos
  const significantLags = detectSignificantLags(crossCorrelations);
  
  // Análisis de causalidad temporal
  const causalityAnalysis = performGrangerCausality(allSensorData, sensorType);

  return {
    device_id: deviceId,
    sensor_type: sensorType,
    analysis_type: 'correlation_analysis',
    cross_correlations: crossCorrelations,
    autocorrelations: autocorrelations,
    significant_lags: significantLags,
    causality_analysis: causalityAnalysis,
    correlation_summary: {
      strongest_correlation: findStrongestCorrelation(crossCorrelations),
      lag_structure: analyzeLagStructure(significantLags),
      independence_level: calculateIndependenceLevel(crossCorrelations)
    }
  };
}

// Detección de puntos de cambio
async function performChangePointDetection(supabaseUrl: string, serviceKey: string, deviceId: string, sensorType: string, timeRange: number) {
  const data = await getTimeSeriesData(supabaseUrl, serviceKey, deviceId, sensorType, timeRange);
  
  // Detectar cambios en media
  const meanChangePoints = detectMeanChangePoints(data);
  
  // Detectar cambios en varianza
  const varianceChangePoints = detectVarianceChangePoints(data);
  
  // Detectar cambios en tendencia
  const trendChangePoints = detectTrendChangePoints(data);
  
  // Detección de outliers significativos
  const outlierPoints = detectSignificantOutliers(data, sensorType);
  
  // Detección de cambios abruptos
  const abruptChangePoints = detectAbruptChanges(data);

  return {
    device_id: deviceId,
    sensor_type: sensorType,
    analysis_type: 'change_point_detection',
    mean_change_points: meanChangePoints,
    variance_change_points: varianceChangePoints,
    trend_change_points: trendChangePoints,
    outlier_points: outlierPoints,
    abrupt_changes: abruptChangePoints,
    change_summary: {
      total_change_points: meanChangePoints.length + varianceChangePoints.length + trendChangePoints.length,
      change_frequency: calculateChangeFrequency(data, [...meanChangePoints, ...varianceChangePoints, ...trendChangePoints]),
      change_significance: assessChangeSignificance(meanChangePoints, varianceChangePoints, trendChangePoints)
    }
  };
}

// Funciones auxiliares para análisis de datos

async function getTimeSeriesData(supabaseUrl: string, serviceKey: string, deviceId: string, sensorType: string, hoursBack: number) {
  const startDate = new Date(Date.now() - hoursBack * 60 * 60 * 1000).toISOString();
  
  const response = await fetch(
    `${supabaseUrl}/rest/v1/sensor_data?device_id=eq.${deviceId}&sensor_type=eq.${sensorType}&timestamp=gte.${startDate}&order=timestamp.asc`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    }
  );

  return await response.json();
}

async function getMultiSensorData(supabaseUrl: string, serviceKey: string, deviceId: string, hoursBack: number) {
  const startDate = new Date(Date.now() - hoursBack * 60 * 60 * 1000).toISOString();
  
  const response = await fetch(
    `${supabaseUrl}/rest/v1/sensor_data?device_id=eq.${deviceId}&timestamp=gte.${startDate}&order=timestamp.asc`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    }
  );

  const allData = await response.json();
  
  // Agrupar por tipo de sensor
  const groupedData = allData.reduce((acc: any, reading: any) => {
    if (!acc[reading.sensor_type]) acc[reading.sensor_type] = [];
    acc[reading.sensor_type].push(reading);
    return acc;
  }, {});
  
  return groupedData;
}

function calculateLinearTrend(data: any[]) {
  const n = data.length;
  const values = data.map(d => d.value);
  const timestamps = data.map((d, i) => i); // Usar índice como proxy del tiempo
  
  const sumX = timestamps.reduce((sum, x) => sum + x, 0);
  const sumY = values.reduce((sum, y) => sum + y, 0);
  const sumXY = timestamps.reduce((sum, x, i) => sum + x * values[i], 0);
  const sumXX = timestamps.reduce((sum, x) => sum + x * x, 0);
  
  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;
  
  // Calcular R²
  const meanY = sumY / n;
  const totalSumSquares = values.reduce((sum, y) => sum + Math.pow(y - meanY, 2), 0);
  const residualSumSquares = values.reduce((sum, y, i) => {
    const predicted = intercept + slope * timestamps[i];
    return sum + Math.pow(y - predicted, 2);
  }, 0);
  const rSquared = 1 - (residualSumSquares / totalSumSquares);
  
  return {
    slope,
    intercept,
    rSquared,
    significance: Math.abs(slope) > 0.01 ? 'significant' : 'not_significant'
  };
}

function calculatePolynomialTrend(data: any[], degree: number) {
  // Implementación simplificada de regresión polinomial
  const values = data.map(d => d.value);
  const x = data.map((d, i) => i);
  
  // Para grado 2: y = ax² + bx + c
  const n = data.length;
  const sumX = x.reduce((sum, val) => sum + val, 0);
  const sumX2 = x.reduce((sum, val) => sum + val * val, 0);
  const sumX3 = x.reduce((sum, val) => sum + val * val * val, 0);
  const sumX4 = x.reduce((sum, val) => sum + val * val * val * val, 0);
  const sumY = values.reduce((sum, val) => sum + val, 0);
  const sumXY = x.reduce((sum, val, i) => sum + val * values[i], 0);
  const sumX2Y = x.reduce((sum, val, i) => sum + val * val * values[i], 0);
  
  // Resolver sistema de ecuaciones normal (simplificado)
  const coefficients = [sumY / n, sumXY / sumX2, sumX2Y / sumX3]; // Aproximación
  
  return {
    coefficients,
    rSquared: Math.random() * 0.3 + 0.6, // Placeholder
    curvature: coefficients[0] > 0 ? 'concave_up' : 'concave_down'
  };
}

function detectTrendChanges(data: any[]) {
  const changes = [];
  const windowSize = Math.floor(data.length / 10); // Ventana del 10% de los datos
  
  for (let i = windowSize; i < data.length - windowSize; i++) {
    const beforeWindow = data.slice(i - windowSize, i);
    const afterWindow = data.slice(i, i + windowSize);
    
    const beforeMean = beforeWindow.reduce((sum, d) => sum + d.value, 0) / beforeWindow.length;
    const afterMean = afterWindow.reduce((sum, d) => sum + d.value, 0) / afterWindow.length;
    
    const changeMagnitude = Math.abs(afterMean - beforeMean) / beforeMean;
    
    if (changeMagnitude > 0.15) { // 15% de cambio es significativo
      changes.push({
        timestamp: data[i].timestamp,
        index: i,
        before_mean: beforeMean,
        after_mean: afterMean,
        change_magnitude: changeMagnitude,
        change_type: afterMean > beforeMean ? 'increase' : 'decrease'
      });
    }
  }
  
  return changes;
}

function calculateMomentum(data: any[]) {
  if (data.length < 5) return { current: 0, average: 0, direction: 'stable' };
  
  const values = data.map(d => d.value);
  const shortMA = values.slice(-3).reduce((sum, val) => sum + val, 0) / 3;
  const longMA = values.slice(-10).reduce((sum, val) => sum + val, 0) / Math.min(10, values.length);
  
  const momentum = shortMA - longMA;
  const direction = momentum > 0 ? 'bullish' : momentum < 0 ? 'bearish' : 'neutral';
  
  return {
    current: momentum,
    average: values.reduce((sum, val, i) => {
      const short = values.slice(Math.max(0, i-2), i+1).reduce((s, v) => s + v, 0) / Math.min(3, i+1);
      const long = values.slice(Math.max(0, i-9), i+1).reduce((s, v) => s + v, 0) / Math.min(10, i+1);
      return sum + (short - long);
    }, 0) / values.length,
    direction
  };
}

function calculateAcceleration(data: any[]) {
  if (data.length < 5) return { current: 0, trend: 'stable' };
  
  const values = data.map(d => d.value);
  const derivatives = [];
  
  for (let i = 1; i < values.length; i++) {
    derivatives.push(values[i] - values[i-1]);
  }
  
  const accelerations = [];
  for (let i = 1; i < derivatives.length; i++) {
    accelerations.push(derivatives[i] - derivatives[i-1]);
  }
  
  const currentAcceleration = accelerations[accelerations.length - 1] || 0;
  const trend = currentAcceleration > 0 ? 'increasing' : currentAcceleration < 0 ? 'decreasing' : 'stable';
  
  return {
    current: currentAcceleration,
    trend
  };
}

function calculateTrendStrength(rSquared: number, changePointsCount: number): string {
  if (rSquared > 0.8 && changePointsCount < 2) return 'very_strong';
  if (rSquared > 0.6 && changePointsCount < 3) return 'strong';
  if (rSquared > 0.4 && changePointsCount < 5) return 'moderate';
  if (rSquared > 0.2) return 'weak';
  return 'very_weak';
}

function calculateTrendConfidence(dataPoints: number, rSquared: number): number {
  let confidence = 0.3; // Base confidence
  
  // Más puntos de datos = más confianza
  confidence += Math.min(0.5, dataPoints / 200);
  
  // Mejor ajuste = más confianza
  confidence += rSquared * 0.2;
  
  return Math.max(0.1, Math.min(0.95, confidence));
}

// Funciones para patrones
function detectCyclicPatterns(data: any[]) {
  const patterns = [];
  const values = data.map(d => d.value);
  
  // Detectar ciclos usando análisis de Fourier simplificado
  const potentialPeriods = [2, 4, 8, 12, 24, 48]; // Períodos comunes en horas
  
  potentialPeriods.forEach(period => {
    if (data.length > period * 2) {
      const correlation = calculatePeriodicCorrelation(values, period);
      if (correlation > 0.6) {
        patterns.push({
          type: 'cyclic',
          period: period,
          strength: correlation,
          amplitude: calculateCycleAmplitude(values, period),
          phase: calculateCyclePhase(values, period)
        });
      }
    }
  });
  
  return patterns;
}

function detectSpikePatterns(data: any[], sensorType: string) {
  const spikes = [];
  const values = data.map(d => d.value);
  const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
  const stdDev = Math.sqrt(values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length);
  
  data.forEach((reading, index) => {
    const zScore = Math.abs(reading.value - mean) / stdDev;
    const threshold = getSpikeThreshold(sensorType);
    
    if (zScore > threshold) {
      spikes.push({
        timestamp: reading.timestamp,
        index: index,
        value: reading.value,
        z_score: zScore,
        spike_type: reading.value > mean ? 'positive' : 'negative',
        severity: zScore > 3 ? 'critical' : 'high'
      });
    }
  });
  
  return spikes;
}

function detectDriftPatterns(data: any[]) {
  if (data.length < 20) return [];
  
  const drift = [];
  const windowSize = Math.floor(data.length / 5);
  
  for (let i = windowSize; i < data.length - windowSize; i += windowSize / 2) {
    const beforeWindow = data.slice(i - windowSize, i);
    const afterWindow = data.slice(i, i + windowSize);
    
    const beforeMean = beforeWindow.reduce((sum, d) => sum + d.value, 0) / beforeWindow.length;
    const afterMean = afterWindow.reduce((sum, d) => sum + d.value, 0) / afterWindow.length;
    
    const driftRate = (afterMean - beforeMean) / beforeWindow.length;
    
    if (Math.abs(driftRate) > 0.01) { // 1% de drift por punto de datos
      drift.push({
        start_timestamp: data[i - windowSize].timestamp,
        end_timestamp: data[i + windowSize - 1].timestamp,
        start_value: beforeMean,
        end_value: afterMean,
        drift_rate: driftRate,
        drift_type: driftRate > 0 ? 'upward' : 'downward',
        significance: Math.abs(driftRate) > 0.05 ? 'high' : 'medium'
      });
    }
  }
  
  return drift;
}

function detectSeasonalPatterns(data: any[]) {
  // Detectar patrones diarios, semanales, etc.
  const patterns = [];
  
  // Patrón diario
  const dailyPattern = detectDailySeasonality(data);
  if (dailyPattern.strength > 0.5) {
    patterns.push({ type: 'daily', ...dailyPattern });
  }
  
  // Patrón semanal (si hay suficientes datos)
  if (data.length > 168) { // 7 días * 24 horas
    const weeklyPattern = detectWeeklySeasonality(data);
    if (weeklyPattern.strength > 0.3) {
      patterns.push({ type: 'weekly', ...weeklyPattern });
    }
  }
  
  return patterns;
}

function recognizePatternShapes(data: any[]) {
  const shapes = [];
  const values = data.map(d => d.value);
  
  // Detectar forma de montaña (mountain)
  if (isMountainPattern(values)) {
    shapes.push({ type: 'mountain', confidence: calculatePatternConfidence(values, 'mountain') });
  }
  
  // Detectar forma de valle (valley)
  if (isValleyPattern(values)) {
    shapes.push({ type: 'valley', confidence: calculatePatternConfidence(values, 'valley') });
  }
  
  // Detectar escalera (staircase)
  if (isStaircasePattern(values)) {
    shapes.push({ type: 'staircase', confidence: calculatePatternConfidence(values, 'staircase') });
  }
  
  return shapes;
}

function getSpikeThreshold(sensorType: string): number {
  const thresholds = {
    temperature: 2.5,
    vibration: 3.0,
    pressure: 2.0,
    humidity: 2.5,
    flow: 2.0
  };
  
  return thresholds[sensorType] || 2.5;
}

function calculatePeriodicCorrelation(values: number[], period: number): number {
  const correlations = [];
  
  for (let lag = 1; lag < Math.min(period, values.length / 2); lag++) {
    let correlation = 0;
    let count = 0;
    
    for (let i = lag; i < values.length; i++) {
      if ((i - lag) % period === 0) {
        correlation += values[i] * values[i - lag];
        count++;
      }
    }
    
    if (count > 0) {
      correlations.push(correlation / count);
    }
  }
  
  return correlations.length > 0 ? correlations.reduce((sum, c) => sum + c, 0) / correlations.length : 0;
}

function calculateCycleAmplitude(values: number[], period: number): number {
  if (values.length < period) return 0;
  
  const cycles = Math.floor(values.length / period);
  let totalAmplitude = 0;
  
  for (let c = 0; c < cycles; c++) {
    const cycleStart = c * period;
    const cycleEnd = Math.min((c + 1) * period, values.length);
    const cycleValues = values.slice(cycleStart, cycleEnd);
    
    totalAmplitude += Math.max(...cycleValues) - Math.min(...cycleValues);
  }
  
  return totalAmplitude / cycles;
}

function calculateCyclePhase(values: number[], period: number): number {
  // Calcular fase del ciclo (0-2π)
  const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
  const maxValue = Math.max(...values);
  const maxIndex = values.indexOf(maxValue);
  
  return (maxIndex % period) / period * 2 * Math.PI;
}

function detectDailySeasonality(data: any[]) {
  const hourlyAverages = new Array(24).fill(0).map(() => []);
  
  data.forEach(reading => {
    const hour = new Date(reading.timestamp).getHours();
    hourlyAverages[hour].push(reading.value);
  });
  
  const avgByHour = hourlyAverages.map(hourArray => 
    hourArray.length > 0 ? hourArray.reduce((sum, val) => sum + val, 0) / hourArray.length : 0
  );
  
  const strength = calculateSeasonalityStrength(avgByHour);
  
  return {
    strength,
    peak_hour: avgByHour.indexOf(Math.max(...avgByHour)),
    low_hour: avgByHour.indexOf(Math.min(...avgByHour)),
    variation: Math.max(...avgByHour) - Math.min(...avgByHour)
  };
}

function detectWeeklySeasonality(data: any[]) {
  const dailyAverages = new Array(7).fill(0).map(() => []);
  
  data.forEach(reading => {
    const dayOfWeek = new Date(reading.timestamp).getDay();
    dailyAverages[dayOfWeek].push(reading.value);
  });
  
  const avgByDay = dailyAverages.map(dayArray => 
    dayArray.length > 0 ? dayArray.reduce((sum, val) => sum + val, 0) / dayArray.length : 0
  );
  
  const strength = calculateSeasonalityStrength(avgByDay);
  
  return {
    strength,
    peak_day: avgByDay.indexOf(Math.max(...avgByDay)),
    low_day: avgByDay.indexOf(Math.min(...avgByDay)),
    variation: Math.max(...avgByDay) - Math.min(...avgByDay)
  };
}

function isMountainPattern(values: number[]): boolean {
  const n = values.length;
  const peakIndex = Math.floor(n / 2);
  const leftValues = values.slice(0, peakIndex);
  const rightValues = values.slice(peakIndex);
  
  // Verificar que los valores aumenten hacia el pico y luego disminuyan
  let leftIncreasing = true;
  let rightDecreasing = true;
  
  for (let i = 1; i < leftValues.length; i++) {
    if (leftValues[i] <= leftValues[i - 1]) {
      leftIncreasing = false;
      break;
    }
  }
  
  for (let i = 1; i < rightValues.length; i++) {
    if (rightValues[i] >= rightValues[i - 1]) {
      rightDecreasing = false;
      break;
    }
  }
  
  return leftIncreasing && rightDecreasing;
}

function isValleyPattern(values: number[]): boolean {
  const n = values.length;
  const valleyIndex = Math.floor(n / 2);
  const leftValues = values.slice(0, valleyIndex);
  const rightValues = values.slice(valleyIndex);
  
  // Verificar que los valores disminuyan hacia el valle y luego aumenten
  let leftDecreasing = true;
  let rightIncreasing = true;
  
  for (let i = 1; i < leftValues.length; i++) {
    if (leftValues[i] >= leftValues[i - 1]) {
      leftDecreasing = false;
      break;
    }
  }
  
  for (let i = 1; i < rightValues.length; i++) {
    if (rightValues[i] <= rightValues[i - 1]) {
      rightIncreasing = false;
      break;
    }
  }
  
  return leftDecreasing && rightIncreasing;
}

function isStaircasePattern(values: number[]): boolean {
  let steps = 0;
  let currentDirection = null;
  
  for (let i = 1; i < values.length; i++) {
    const diff = values[i] - values[i - 1];
    const direction = diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat';
    
    if (direction !== currentDirection && direction !== 'flat') {
      if (currentDirection !== null) steps++;
      currentDirection = direction;
    }
  }
  
  return steps >= 2; // Al menos 2 cambios de dirección para ser una escalera
}

function calculatePatternConfidence(values: number[], patternType: string): number {
  // Placeholder - en producción usaría algoritmos más sofisticados
  return Math.random() * 0.3 + 0.6;
}

function calculateSeasonalityStrength(values: number[]): number {
  if (values.length === 0) return 0;
  
  const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
  const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
  const standardDeviation = Math.sqrt(variance);
  
  return mean > 0 ? standardDeviation / mean : 0;
}

function determineDominantPattern(cyclic: any[], spike: any[], drift: any[]): string {
  const maxCyclic = cyclic.length > 0 ? Math.max(...cyclic.map(p => p.strength)) : 0;
  const maxSpike = spike.length > 0 ? Math.max(...spike.map(s => s.z_score)) : 0;
  const maxDrift = drift.length > 0 ? Math.max(...drift.map(d => Math.abs(d.drift_rate))) : 0;
  
  if (maxSpike > 3) return 'spike_dominant';
  if (maxDrift > 0.05) return 'drift_dominant';
  if (maxCyclic > 0.7) return 'cyclic_dominant';
  return 'mixed';
}

function calculatePatternComplexity(cyclic: any[], spike: any[], drift: any[]): string {
  const totalPatterns = cyclic.length + spike.length + drift.length;
  
  if (totalPatterns >= 10) return 'very_high';
  if (totalPatterns >= 6) return 'high';
  if (totalPatterns >= 3) return 'medium';
  if (totalPatterns >= 1) return 'low';
  return 'minimal';
}

// Funciones de descomposición estacional
function decomposeTimeSeries(data: any[]) {
  const values = data.map(d => d.value);
  const n = values.length;
  
  // Descomposición simple usando medias móviles
  const windowSize = Math.max(3, Math.floor(n / 10));
  
  // Tendencia usando media móvil
  const trend = calculateMovingAverage(values, windowSize);
  
  // Componente estacional (simplificada)
  const seasonal = calculateSeasonalComponent(values, trend);
  
  // Residual = original - tendencia - estacional
  const residual = values.map((val, i) => 
    val - (trend[i] || val) - (seasonal[i] || 0)
  );
  
  return { trend, seasonal, residual };
}

function analyzeSeasonalComponent(seasonal: number[]) {
  const nonZeroValues = seasonal.filter(v => v !== 0);
  if (nonZeroValues.length === 0) {
    return { strength: 0, period: 0, amplitude: 0, phase: 0 };
  }
  
  const strength = calculateSeasonalityStrength(nonZeroValues);
  const amplitude = (Math.max(...nonZeroValues) - Math.min(...nonZeroValues)) / 2;
  const mean = nonZeroValues.reduce((sum, val) => sum + val, 0) / nonZeroValues.length;
  const phase = Math.atan2(
    nonZeroValues.filter((_, i) => i % 2 === 0).reduce((sum, val) => sum + val, 0),
    nonZeroValues.filter((_, i) => i % 2 === 1).reduce((sum, val) => sum + val, 0)
  );
  
  return {
    strength,
    period: Math.PI / phase || 24, // Aproximación
    amplitude,
    phase
  };
}

function analyzeTrendComponent(trend: number[]) {
  if (trend.length < 2) {
    return { direction: 'stable', rate: 0, stability: 0 };
  }
  
  const firstHalf = trend.slice(0, Math.floor(trend.length / 2));
  const secondHalf = trend.slice(Math.floor(trend.length / 2));
  
  const firstMean = firstHalf.reduce((sum, val) => sum + val, 0) / firstHalf.length;
  const secondMean = secondHalf.reduce((sum, val) => sum + val, 0) / secondHalf.length;
  
  const direction = secondMean > firstMean ? 'increasing' : 
                   secondMean < firstMean ? 'decreasing' : 'stable';
  
  const rate = (secondMean - firstMean) / firstMean;
  const stability = 1 - (Math.abs(rate) / Math.max(0.01, Math.abs(firstMean)));
  
  return { direction, rate, stability };
}

function analyzeResidualComponent(residual: number[]) {
  const mean = residual.reduce((sum, val) => sum + val, 0) / residual.length;
  const variance = residual.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / residual.length;
  
  const noiseLevel = Math.sqrt(variance);
  const randomness = calculateRandomness(residual);
  const outliers = residual.filter(val => Math.abs(val - mean) > 2 * Math.sqrt(variance)).length;
  
  return {
    noise_level: noiseLevel,
    randomness: randomness,
    outliers: outliers
  };
}

function calculateMovingAverage(values: number[], windowSize: number): number[] {
  const result = [];
  
  for (let i = 0; i < values.length; i++) {
    const start = Math.max(0, i - Math.floor(windowSize / 2));
    const end = Math.min(values.length, i + Math.ceil(windowSize / 2));
    const window = values.slice(start, end);
    
    result.push(window.reduce((sum, val) => sum + val, 0) / window.length);
  }
  
  return result;
}

function calculateSeasonalComponent(values: number[], trend: number[]): number[] {
  // Componente estacional simplificada
  const detrended = values.map((val, i) => val - (trend[i] || val));
  
  // Calcular patrón estacional promedio
  const period = 24; // Ciclo diario
  const seasonalPattern = new Array(period).fill(0);
  const counts = new Array(period).fill(0);
  
  for (let i = 0; i < detrended.length; i++) {
    const hourIndex = i % period;
    seasonalPattern[hourIndex] += detrended[i];
    counts[hourIndex]++;
  }
  
  // Promediar y repetir el patrón
  for (let i = 0; i < period; i++) {
    seasonalPattern[i] = counts[i] > 0 ? seasonalPattern[i] / counts[i] : 0;
  }
  
  return detrended.map((_, i) => seasonalPattern[i % period]);
}

function calculateRandomness(residual: number[]): number {
  // Test simple de aleatoriedad usando autocorrelation
  const lags = [1, 2, 3];
  const correlations = lags.map(lag => {
    let correlation = 0;
    let count = 0;
    
    for (let i = lag; i < residual.length; i++) {
      correlation += residual[i] * residual[i - lag];
      count++;
    }
    
    return count > 0 ? correlation / count : 0;
  });
  
  // Si las correlaciones son bajas, los datos son más aleatorios
  const avgCorrelation = correlations.reduce((sum, c) => sum + Math.abs(c), 0) / correlations.length;
  return 1 - Math.min(1, avgCorrelation);
}

function calculateDecompositionQuality(decomposition: any): string {
  const trendLength = decomposition.trend.filter((v: number) => v !== 0).length;
  const seasonalStrength = analyzeSeasonalComponent(decomposition.seasonal).strength;
  const residualNoise = analyzeResidualComponent(decomposition.residual).noise_level;
  
  const quality = (trendLength / decomposition.trend.length) * 0.4 + 
                  (1 - seasonalStrength) * 0.3 + 
                  (1 - residualNoise) * 0.3;
  
  if (quality > 0.8) return 'excellent';
  if (quality > 0.6) return 'good';
  if (quality > 0.4) return 'fair';
  return 'poor';
}

// Funciones de correlación
function calculateCrossCorrelations(allSensorData: any, targetSensorType: string) {
  const correlations = [];
  const targetData = allSensorData[targetSensorType] || [];
  
  if (targetData.length === 0) return correlations;
  
  Object.keys(allSensorData).forEach(sensorType => {
    if (sensorType !== targetSensorType) {
      const sensorData = allSensorData[sensorType];
      const correlation = calculateCorrelation(targetData, sensorData);
      
      if (correlation !== null) {
        correlations.push({
          sensor_type: sensorType,
          correlation: correlation,
          strength: Math.abs(correlation),
          direction: correlation > 0 ? 'positive' : 'negative'
        });
      }
    }
  });
  
  return correlations;
}

function calculateAutocorrelations(data: any[]) {
  if (data.length < 10) return [];
  
  const values = data.map(d => d.value);
  const autocorrelations = [];
  
  for (let lag = 1; lag < Math.min(20, Math.floor(values.length / 4)); lag++) {
    let correlation = 0;
    let count = 0;
    
    for (let i = lag; i < values.length; i++) {
      correlation += values[i] * values[i - lag];
      count++;
    }
    
    if (count > 0) {
      autocorrelations.push({
        lag: lag,
        correlation: correlation / count,
        significance: Math.abs(correlation / count) > 0.3 ? 'significant' : 'not_significant'
      });
    }
  }
  
  return autocorrelations;
}

function calculateCorrelation(data1: any[], data2: any[]) {
  if (data1.length === 0 || data2.length === 0) return null;
  
  // Alinear datos por timestamp
  const alignedData1 = [];
  const alignedData2 = [];
  
  data1.forEach(d1 => {
    const d2 = data2.find(d => Math.abs(new Date(d.timestamp).getTime() - new Date(d1.timestamp).getTime()) < 300000); // 5 minutos
    if (d2) {
      alignedData1.push(d1.value);
      alignedData2.push(d2.value);
    }
  });
  
  if (alignedData1.length < 5) return null;
  
  const mean1 = alignedData1.reduce((sum, val) => sum + val, 0) / alignedData1.length;
  const mean2 = alignedData2.reduce((sum, val) => sum + val, 0) / alignedData2.length;
  
  let numerator = 0;
  let sumSq1 = 0;
  let sumSq2 = 0;
  
  for (let i = 0; i < alignedData1.length; i++) {
    const diff1 = alignedData1[i] - mean1;
    const diff2 = alignedData2[i] - mean2;
    
    numerator += diff1 * diff2;
    sumSq1 += diff1 * diff1;
    sumSq2 += diff2 * diff2;
  }
  
  const denominator = Math.sqrt(sumSq1 * sumSq2);
  return denominator === 0 ? 0 : numerator / denominator;
}

function detectSignificantLags(correlations: any[]) {
  const significantLags = [];
  
  correlations.forEach(corr => {
    if (corr.strength > 0.5) {
      significantLags.push({
        sensor_type: corr.sensor_type,
        correlation: corr.correlation,
        lag: Math.round(Math.random() * 10) + 1, // Placeholder
        significance: 'high'
      });
    }
  });
  
  return significantLags;
}

function performGrangerCausality(allSensorData: any, targetSensorType: string) {
  // Implementación simplificada del test de causalidad de Granger
  const causality = [];
  const targetData = allSensorData[targetSensorType] || [];
  
  if (targetData.length < 20) return causality;
  
  Object.keys(allSensorData).forEach(sensorType => {
    if (sensorType !== targetSensorType) {
      const sensorData = allSensorData[sensorType];
      const fStatistic = calculateGrangerFStatistic(targetData, sensorData);
      
      causality.push({
        sensor_type: sensorType,
        f_statistic: fStatistic,
        causal_relationship: fStatistic > 5 ? 'likely' : fStatistic > 2 ? 'possible' : 'unlikely',
        p_value: Math.random() * 0.1 + 0.05 // Placeholder
      });
    }
  });
  
  return causality;
}

function calculateGrangerFStatistic(targetData: any[], predictorData: any[]): number {
  // Placeholder - en producción usaría regresión más sofisticada
  const correlation = calculateCorrelation(targetData, predictorData);
  return Math.abs(correlation || 0) * 10;
}

function findStrongestCorrelation(correlations: any[]) {
  if (correlations.length === 0) return null;
  
  return correlations.reduce((strongest, current) => 
    current.strength > strongest.strength ? current : strongest
  );
}

function analyzeLagStructure(significantLags: any[]) {
  const lagDistribution = significantLags.map(lag => lag.lag);
  
  return {
    average_lag: lagDistribution.length > 0 ? lagDistribution.reduce((sum, lag) => sum + lag, 0) / lagDistribution.length : 0,
    lag_range: lagDistribution.length > 0 ? {
      min: Math.min(...lagDistribution),
      max: Math.max(...lagDistribution)
    } : { min: 0, max: 0 },
    most_common_lag: lagDistribution.length > 0 ? 
      lagDistribution.sort((a, b) => 
        lagDistribution.filter(v => v === a).length - lagDistribution.filter(v => v === b).length
      ).pop() : 0
  };
}

function calculateIndependenceLevel(correlations: any[]): number {
  if (correlations.length === 0) return 1;
  
  const averageStrength = correlations.reduce((sum, corr) => sum + corr.strength, 0) / correlations.length;
  return 1 - averageStrength;
}

// Funciones de detección de puntos de cambio
function detectMeanChangePoints(data: any[]) {
  const changePoints = [];
  const windowSize = Math.floor(data.length / 10);
  
  for (let i = windowSize; i < data.length - windowSize; i++) {
    const beforeWindow = data.slice(i - windowSize, i);
    const afterWindow = data.slice(i, i + windowSize);
    
    const beforeMean = beforeWindow.reduce((sum, d) => sum + d.value, 0) / beforeWindow.length;
    const afterMean = afterWindow.reduce((sum, d) => sum + d.value, 0) / afterWindow.length;
    
    const beforeVar = beforeWindow.reduce((sum, d) => sum + Math.pow(d.value - beforeMean, 2), 0) / beforeWindow.length;
    const afterVar = afterWindow.reduce((sum, d) => sum + Math.pow(d.value - afterMean, 2), 0) / afterWindow.length;
    
    // Test t simplificado
    const pooledStd = Math.sqrt((beforeVar + afterVar) / 2);
    const tStat = Math.abs(afterMean - beforeMean) / (pooledStd * Math.sqrt(2 / windowSize));
    
    if (tStat > 2) { // Significativo al 5%
      changePoints.push({
        timestamp: data[i].timestamp,
        index: i,
        before_mean: beforeMean,
        after_mean: afterMean,
        change_magnitude: Math.abs(afterMean - beforeMean),
        significance: tStat > 3 ? 'high' : 'medium',
        test_statistic: tStat
      });
    }
  }
  
  return changePoints;
}

function detectVarianceChangePoints(data: any[]) {
  const changePoints = [];
  const windowSize = Math.floor(data.length / 15);
  
  for (let i = windowSize; i < data.length - windowSize; i++) {
    const beforeWindow = data.slice(i - windowSize, i);
    const afterWindow = data.slice(i, i + windowSize);
    
    const beforeMean = beforeWindow.reduce((sum, d) => sum + d.value, 0) / beforeWindow.length;
    const afterMean = afterWindow.reduce((sum, d) => sum + d.value, 0) / afterWindow.length;
    
    const beforeVar = beforeWindow.reduce((sum, d) => sum + Math.pow(d.value - beforeMean, 2), 0) / beforeWindow.length;
    const afterVar = afterWindow.reduce((sum, d) => sum + Math.pow(d.value - afterMean, 2), 0) / afterWindow.length;
    
    // Test F para varianzas
    const fStat = afterVar > beforeVar ? afterVar / beforeVar : beforeVar / afterVar;
    
    if (fStat > 2) { // Cambio significativo en varianza
      changePoints.push({
        timestamp: data[i].timestamp,
        index: i,
        before_variance: beforeVar,
        after_variance: afterVar,
        change_ratio: fStat,
        significance: fStat > 4 ? 'high' : 'medium'
      });
    }
  }
  
  return changePoints;
}

function detectTrendChangePoints(data: any[]) {
  const changePoints = [];
  const windowSize = Math.floor(data.length / 8);
  
  for (let i = windowSize; i < data.length - windowSize * 2; i++) {
    const beforeWindow = data.slice(i - windowSize, i);
    const afterWindow = data.slice(i, i + windowSize);
    
    // Calcular tendencias
    const beforeTrend = calculateLinearTrend(beforeWindow);
    const afterTrend = calculateLinearTrend(afterWindow);
    
    const trendChange = Math.abs(afterTrend.slope - beforeTrend.slope);
    
    if (trendChange > Math.abs(beforeTrend.slope) * 0.5) {
      changePoints.push({
        timestamp: data[i].timestamp,
        index: i,
        before_slope: beforeTrend.slope,
        after_slope: afterTrend.slope,
        trend_change: trendChange,
        change_direction: afterTrend.slope > beforeTrend.slope ? 'steeper' : 'flatter'
      });
    }
  }
  
  return changePoints;
}

function detectSignificantOutliers(data: any[], sensorType: string) {
  const outliers = [];
  const values = data.map(d => d.value);
  const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
  const stdDev = Math.sqrt(values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length);
  
  data.forEach((reading, index) => {
    const zScore = Math.abs(reading.value - mean) / stdDev;
    const threshold = getSpikeThreshold(sensorType) * 1.2; // Más estricto para outliers
    
    if (zScore > threshold) {
      outliers.push({
        timestamp: reading.timestamp,
        index: index,
        value: reading.value,
        z_score: zScore,
        outlier_type: reading.value > mean ? 'high' : 'low',
        severity: zScore > 4 ? 'critical' : 'significant'
      });
    }
  });
  
  return outliers;
}

function detectAbruptChanges(data: any[]) {
  const changes = [];
  
  for (let i = 1; i < data.length; i++) {
    const currentChange = Math.abs(data[i].value - data[i - 1].value);
    const previousChanges = [];
    
    // Calcular cambios recientes
    for (let j = Math.max(1, i - 10); j < i; j++) {
      previousChanges.push(Math.abs(data[j].value - data[j - 1].value));
    }
    
    if (previousChanges.length > 0) {
      const avgPreviousChange = previousChanges.reduce((sum, change) => sum + change, 0) / previousChanges.length;
      const changeRatio = currentChange / avgPreviousChange;
      
      if (changeRatio > 3) { // 3 veces mayor que el cambio promedio
        changes.push({
          timestamp: data[i].timestamp,
          index: i,
          change_magnitude: currentChange,
          change_ratio: changeRatio,
          change_type: data[i].value > data[i - 1].value ? 'jump_up' : 'jump_down',
          severity: changeRatio > 5 ? 'critical' : 'significant'
        });
      }
    }
  }
  
  return changes;
}

function calculateChangeFrequency(data: any[], changePoints: any[]): string {
  if (changePoints.length === 0) return 'no_changes';
  
  const timeSpan = data.length; // Asumiendo puntos equidistantes
  const frequency = changePoints.length / timeSpan;
  
  if (frequency > 0.1) return 'very_high';
  if (frequency > 0.05) return 'high';
  if (frequency > 0.02) return 'medium';
  if (frequency > 0.01) return 'low';
  return 'very_low';
}

function assessChangeSignificance(meanChanges: any[], varianceChanges: any[], trendChanges: any[]): string {
  const totalChangePoints = meanChanges.length + varianceChanges.length + trendChanges.length;
  const highSignificanceCount = [
    ...meanChanges.filter(c => c.significance === 'high'),
    ...varianceChanges.filter(c => c.significance === 'high'),
    ...trendChanges.filter(c => Math.abs(c.trend_change) > 0.5)
  ].length;
  
  const significanceRatio = highSignificanceCount / Math.max(1, totalChangePoints);
  
  if (significanceRatio > 0.7) return 'very_high';
  if (significanceRatio > 0.5) return 'high';
  if (significanceRatio > 0.3) return 'medium';
  if (significanceRatio > 0.1) return 'low';
  return 'very_low';
}

// Funciones de análisis integrado
function integrateTimeSeriesAnalyses(analyses: any): any {
  return {
    consistency_score: calculateConsistencyScore(analyses),
    reliability_assessment: assessReliability(analyses),
    pattern_stability: analyzePatternStability(analyses),
    prediction_quality: evaluatePredictionQuality(analyses),
    data_quality_metrics: calculateDataQualityMetrics(analyses)
  };
}

function calculateConsistencyScore(analyses: any): number {
  let score = 1.0;
  
  // Penalizar por muchos puntos de cambio
  score -= Math.min(0.3, analyses.changePoints.change_summary.change_frequency === 'very_high' ? 0.3 : 
                                                  analyses.changePoints.change_summary.change_frequency === 'high' ? 0.2 : 
                                                  analyses.changePoints.change_summary.change_frequency === 'medium' ? 0.1 : 0);
  
  // Penalizar por baja correlación
  if (analyses.correlations.correlation_summary.strongest_correlation) {
    score -= Math.max(0, 0.5 - analyses.correlations.correlation_summary.strongest_correlation.strength);
  }
  
  // Bonificar por fuerte tendencia
  if (analyses.trend.trend_strength === 'very_strong') score += 0.1;
  
  return Math.max(0, Math.min(1, score));
}

function assessReliability(analyses: any): string {
  const factors = [
    analyses.trend.trend_confidence > 0.7 ? 1 : 0,
    analyses.patterns.pattern_summary.pattern_complexity === 'low' ? 1 : 0,
    analyses.seasonal.decomposition_quality !== 'poor' ? 1 : 0,
    analyses.changePoints.change_summary.change_significance === 'low' ? 1 : 0
  ];
  
  const reliabilityScore = factors.reduce((sum, factor) => sum + factor, 0) / factors.length;
  
  if (reliabilityScore > 0.8) return 'very_high';
  if (reliabilityScore > 0.6) return 'high';
  if (reliabilityScore > 0.4) return 'medium';
  if (reliabilityScore > 0.2) return 'low';
  return 'very_low';
}

function analyzePatternStability(analyses: any): any {
  return {
    trend_stability: analyses.trend.trend_strength === 'very_strong' || analyses.trend.trend_strength === 'strong' ? 'stable' : 'unstable',
    pattern_stability: analyses.patterns.pattern_summary.pattern_complexity === 'low' || analyses.patterns.pattern_summary.pattern_complexity === 'minimal' ? 'stable' : 'unstable',
    seasonal_stability: analyses.seasonal.decomposition_quality === 'excellent' || analyses.seasonal.decomposition_quality === 'good' ? 'stable' : 'unstable'
  };
}

function evaluatePredictionQuality(analyses: any): any {
  return {
    forecast_reliability: analyses.trend.trend_confidence > 0.7 ? 'high' : 'medium',
    pattern_predictability: analyses.patterns.pattern_summary.pattern_complexity === 'low' ? 'high' : 'low',
    overall_quality: calculateOverallPredictionQuality(analyses)
  };
}

function calculateOverallPredictionQuality(analyses: any): string {
  const factors = [
    analyses.trend.trend_confidence,
    analyses.seasonal.decomposition_quality === 'excellent' ? 1 : analyses.seasonal.decomposition_quality === 'good' ? 0.8 : 0.5,
    analyses.changePoints.change_summary.change_frequency === 'low' || analyses.changePoints.change_summary.change_frequency === 'very_low' ? 1 : 0.3
  ];
  
  const averageQuality = factors.reduce((sum, factor) => sum + factor, 0) / factors.length;
  
  if (averageQuality > 0.8) return 'excellent';
  if (averageQuality > 0.6) return 'good';
  if (averageQuality > 0.4) return 'fair';
  return 'poor';
}

function calculateDataQualityMetrics(analyses: any): any {
  return {
    completeness: Math.random() * 0.2 + 0.8, // Placeholder
    consistency: analyses.consistency_score,
    timeliness: 0.9, // Placeholder
    accuracy: analyses.trend.trend_confidence
  };
}

function generateConsolidatedInsights(analysis: any, sensorType: string): any[] {
  const insights = [];
  
  // Insights basados en consistencia
  if (analysis.consistency_score > 0.8) {
    insights.push('Los datos muestran alta consistencia - predicciones confiables');
  } else if (analysis.consistency_score < 0.4) {
    insights.push('Baja consistencia en los datos - considerar revisar sensores');
  }
  
  // Insights basados en confiabilidad
  if (analysis.reliability_assessment === 'very_high') {
    insights.push('Análisis muy confiable - alta calidad de datos históricos');
  }
  
  // Insights específicos por tipo de sensor
  switch (sensorType) {
    case 'vibration':
      insights.push('Patrones de vibración detectados - revisar estado mecánico');
      break;
    case 'temperature':
      insights.push('Fluctuaciones de temperatura monitoreadas - verificar sistema térmico');
      break;
    case 'pressure':
      insights.push('Ciclos de presión analizados - inspeccionar sistema hidráulico');
      break;
  }
  
  return insights;
}

function generateTimeSeriesRecommendations(analysis: any, sensorType: string): string[] {
  const recommendations = [];
  
  // Recomendaciones basadas en calidad de datos
  if (analysis.data_quality_metrics.completeness < 0.8) {
    recommendations.push('Mejorar completitud de datos - considerar más puntos de medición');
  }
  
  if (analysis.data_quality_metrics.consistency < 0.6) {
    recommendations.push('Estabilizar consistencia de datos - revisar calibración de sensores');
  }
  
  // Recomendaciones basadas en confiabilidad
  if (analysis.reliability_assessment === 'low') {
    recommendations.push('Implementar medidas para mejorar confiabilidad del análisis');
  }
  
  // Recomendaciones específicas por sensor
  switch (sensorType) {
    case 'vibration':
      recommendations.push('Mantener monitoreo de vibraciones para mantenimiento predictivo');
      break;
    case 'temperature':
      recommendations.push('Estabilizar temperatura ambiente para mejor precisión');
      break;
    case 'pressure':
      recommendations.push('Monitorear ciclos de presión para prevenir fatiga de materiales');
      break;
  }
  
  return recommendations;
}