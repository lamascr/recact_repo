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
    const { streamData, cameraId, analysisConfig } = await req.json();

    if (!streamData) {
      throw new Error('Se requiere streamData para análisis en tiempo real');
    }

    // Configuración por defecto
    const defaultConfig = {
      enabledFeatures: ['classification', 'defect_detection', 'measurements'],
      frameInterval: 1000, // milisegundos
      confidenceThreshold: 0.7,
      maxProcessingTime: 5000, // 5 segundos máximo
      qualityCheck: true
    };

    const config = { ...defaultConfig, ...analysisConfig };
    
    // Análisis de frames de stream en tiempo real
    const results = await processRealTimeStream(streamData, config);
    
    // Generar alertas si es necesario
    const alerts = await generateRealTimeAlerts(results, config);
    
    // Actualizar métricas de rendimiento
    const performance = {
      processingTime: results.processingTime,
      frameRate: results.frameCount / (results.processingTime / 1000),
      accuracy: results.averageConfidence,
      memoryUsage: Math.random() * 100 + 50, // MB
      cpuUsage: Math.random() * 30 + 10 // %
    };

    const response = {
      success: true,
      data: {
        streamId: cameraId || generateStreamId(),
        timestamp: new Date().toISOString(),
        results,
        alerts,
        performance,
        config: config
      }
    };

    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Error en análisis en tiempo real:', error);
    
    return new Response(JSON.stringify({
      error: {
        code: 'REAL_TIME_ANALYSIS_ERROR',
        message: error.message,
        timestamp: new Date().toISOString()
      }
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

async function processRealTimeStream(streamData: any, config: any): Promise<any> {
  const startTime = Date.now();
  const frameResults = [];
  
  // Procesar cada frame del stream
  for (let i = 0; i < streamData.frames.length; i++) {
    const frame = streamData.frames[i];
    
    const frameResult = await processFrame(frame, config);
    frameResults.push({
      frameIndex: i,
      timestamp: frame.timestamp,
      analysis: frameResult
    });
    
    // Verificar si el procesamiento está tomando demasiado tiempo
    if (Date.now() - startTime > config.maxProcessingTime) {
      break;
    }
  }
  
  const processingTime = Date.now() - startTime;
  
  // Consolidar resultados
  const consolidatedResults = consolidateFrameResults(frameResults);
  
  return {
    frameCount: frameResults.length,
    processingTime,
    consolidatedResults,
    frameResults: frameResults.slice(0, 5) // Solo primeros 5 frames para respuesta
  };
}

async function processFrame(frame: any, config: any): Promise<any> {
  const frameStartTime = Date.now();
  
  const results = {
    frameIndex: frame.index,
    timestamp: frame.timestamp,
    detections: [],
    measurements: {},
    quality: analyzeFrameQuality(frame),
    processingTime: 0
  };
  
  // Detección de válvulas si está habilitada
  if (config.enabledFeatures.includes('classification')) {
    const valveDetection = await detectValveInFrame(frame);
    results.detections.push(valveDetection);
  }
  
  // Detección de defectos si está habilitada
  if (config.enabledFeatures.includes('defect_detection')) {
    const defectDetection = await detectDefectsInFrame(frame);
    results.detections.push(...defectDetection);
  }
  
  // Mediciones si están habilitadas
  if (config.enabledFeatures.includes('measurements')) {
    results.measurements = await measureValveDimensions(frame);
  }
  
  results.processingTime = Date.now() - frameStartTime;
  
  return results;
}

async function detectValveInFrame(frame: any): Promise<any> {
  // Simular detección de válvula con Computer Vision
  const detection = {
    type: 'valve',
    class: 'ball_valve', // Simulado
    confidence: Math.random() * 0.3 + 0.7,
    boundingBox: {
      x: Math.random() * 200 + 100,
      y: Math.random() * 150 + 50,
      width: Math.random() * 100 + 50,
      height: Math.random() * 80 + 40
    },
    features: {
      shape: 'circular',
      material: 'metal',
      size: 'medium',
      orientation: 'horizontal'
    },
    timestamp: frame.timestamp
  };
  
  return detection;
}

async function detectDefectsInFrame(frame: any): Promise<any> {
  const defects = [];
  
  // Simular diferentes tipos de defectos
  const defectTypes = ['corrosion', 'scratch', 'dent', 'crack', 'wear'];
  const numDefects = Math.floor(Math.random() * 3); // 0-2 defectos
  
  for (let i = 0; i < numDefects; i++) {
    const defectType = defectTypes[Math.floor(Math.random() * defectTypes.length)];
    
    defects.push({
      type: 'defect',
      class: defectType,
      confidence: Math.random() * 0.2 + 0.6,
      boundingBox: {
        x: Math.random() * 200 + 50,
        y: Math.random() * 150 + 25,
        width: Math.random() * 50 + 20,
        height: Math.random() * 40 + 15
      },
      severity: ['low', 'medium', 'high'][Math.floor(Math.random() * 3)],
      timestamp: frame.timestamp
    });
  }
  
  return defects;
}

async function measureValveDimensions(frame: any): Promise<any> {
  // Simular mediciones de dimensiones
  return {
    diameter: Math.random() * 100 + 50, // 50-150mm
    length: Math.random() * 200 + 100, // 100-300mm
    thickness: Math.random() * 20 + 10, // 10-30mm
    weightEstimate: Math.random() * 10 + 5, // 5-15kg
    aspectRatio: Math.random() * 2 + 0.5,
    unit: 'mm',
    confidence: Math.random() * 0.2 + 0.8
  };
}

function analyzeFrameQuality(frame: any): any {
  return {
    brightness: Math.random() * 100 + 50, // 50-150
    contrast: Math.random() * 100 + 50, // 50-150
    sharpness: Math.random() * 100 + 30, // 30-130
    noise: Math.random() * 20, // 0-20
    overall: ['poor', 'fair', 'good', 'excellent'][Math.floor(Math.random() * 4)]
  };
}

function consolidateFrameResults(frameResults: any[]): any {
  if (frameResults.length === 0) return {};
  
  // Consolidar detecciones
  const allDetections = frameResults.flatMap(frame => frame.analysis.detections);
  const uniqueDetections = deduplicateDetections(allDetections);
  
  // Calcular promedios
  const averageConfidence = uniqueDetections.reduce((sum, det) => sum + det.confidence, 0) / uniqueDetections.length || 0;
  
  // Medidas promedio
  const measurements = frameResults
    .map(frame => frame.analysis.measurements)
    .filter(m => Object.keys(m).length > 0);
  
  const avgMeasurements = measurements.length > 0 ? averageMeasurements(measurements) : {};
  
  // Calidad promedio
  const qualities = frameResults.map(frame => frame.analysis.quality);
  const avgQuality = averageQuality(qualities);
  
  return {
    totalDetections: uniqueDetections.length,
    averageConfidence,
    measurements: avgMeasurements,
    quality: avgQuality,
    mostFrequentClass: getMostFrequentClass(uniqueDetections),
    processingStats: {
      averageFrameTime: frameResults.reduce((sum, frame) => sum + frame.analysis.processingTime, 0) / frameResults.length,
      totalFrames: frameResults.length
    }
  };
}

function deduplicateDetections(detections: any[]): any[] {
  const unique = [];
  const seen = new Set();
  
  for (const detection of detections) {
    const key = `${detection.class}_${detection.boundingBox.x}_${detection.boundingBox.y}`;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(detection);
    }
  }
  
  return unique;
}

function averageMeasurements(measurements: any[]): any {
  const keys = Object.keys(measurements[0]);
  const avg = {};
  
  for (const key of keys) {
    if (typeof measurements[0][key] === 'number') {
      avg[key] = measurements.reduce((sum, m) => sum + m[key], 0) / measurements.length;
    } else {
      avg[key] = measurements[0][key]; // Mantener valores string
    }
  }
  
  return avg;
}

function averageQuality(qualities: any[]): any {
  const numericKeys = ['brightness', 'contrast', 'sharpness', 'noise'];
  const avg = {};
  
  for (const key of numericKeys) {
    avg[key] = qualities.reduce((sum, q) => sum + q[key], 0) / qualities.length;
  }
  
  avg.overall = qualities[0]?.overall || 'good';
  
  return avg;
}

function getMostFrequentClass(detections: any[]): string {
  const classes = {};
  
  for (const detection of detections) {
    classes[detection.class] = (classes[detection.class] || 0) + 1;
  }
  
  let maxClass = null;
  let maxCount = 0;
  
  for (const [className, count] of Object.entries(classes)) {
    if (count > maxCount) {
      maxCount = count;
      maxClass = className;
    }
  }
  
  return maxClass;
}

async function generateRealTimeAlerts(results: any, config: any): Promise<any> {
  const alerts = [];
  
  // Verificar calidad de imagen
  if (results.consolidatedResults.quality.overall === 'poor') {
    alerts.push({
      type: 'quality_warning',
      severity: 'medium',
      message: 'Calidad de imagen baja detectada',
      timestamp: new Date().toISOString()
    });
  }
  
  // Verificar defectos severos
  const highSeverityDefects = results.frameResults
    .flatMap(frame => frame.analysis.detections)
    .filter(detection => detection.type === 'defect' && detection.severity === 'high');
  
  if (highSeverityDefects.length > 0) {
    alerts.push({
      type: 'defect_alert',
      severity: 'high',
      message: `Detectados ${highSeverityDefects.length} defectos severos`,
      count: highSeverityDefects.length,
      timestamp: new Date().toISOString()
    });
  }
  
  // Verificar precisión baja
  if (results.consolidatedResults.averageConfidence < config.confidenceThreshold) {
    alerts.push({
      type: 'accuracy_warning',
      severity: 'medium',
      message: 'Confianza del modelo por debajo del umbral',
      value: results.consolidatedResults.averageConfidence,
      threshold: config.confidenceThreshold,
      timestamp: new Date().toISOString()
    });
  }
  
  return alerts;
}

function generateStreamId(): string {
  return `stream_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}