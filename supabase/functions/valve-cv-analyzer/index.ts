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
    const { imageData, imageUrl, valveId } = await req.json();

    // Validar que tenemos datos de imagen
    if (!imageData && !imageUrl) {
      throw new Error('Se requiere imageData o imageUrl');
    }

    let processedImage = imageData;
    
    // Si se proporciona URL, convertir a base64
    if (imageUrl) {
      const imageResponse = await fetch(imageUrl);
      const imageBuffer = await imageResponse.arrayBuffer();
      const base64Image = btoa(String.fromCharCode(...new Uint8Array(imageBuffer)));
      processedImage = `data:${imageResponse.headers.get('content-type')};base64,${base64Image}`;
    }

    // Análisis simulado de Computer Vision
    const analysisResult = await performValveAnalysis(processedImage);

    // Determinar tipo de válvula detectado
    const valveType = detectValveType(analysisResult.features);
    
    // Evaluar condición y defectos
    const defectAssessment = assessDefects(analysisResult.features);

    // Estimación de características físicas
    const characteristics = estimateCharacteristics(analysisResult.features);

    // Crear registro en base de datos
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    // Guardar imagen
    let imageRecordId = null;
    if (imageData) {
      const imageRecord = await fetch(`${supabaseUrl}/rest/v1/valve_images`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
          'Content-Type': 'application/json',
          'Prefer': 'return=representation'
        },
        body: JSON.stringify({
          valve_id: valveId,
          image_url: imageUrl || imageData,
          analysis_status: 'completed',
          image_width: analysisResult.dimensions.width,
          image_height: analysisResult.dimensions.height
        })
      });

      const savedRecords = await imageRecord.json();
      imageRecordId = Array.isArray(savedRecords) ? savedRecords[0]?.id : savedRecords?.id;
    }

    const result = {
      success: true,
      data: {
        valveType: valveType,
        defects: defectAssessment,
        characteristics: characteristics,
        confidence: valveType.confidence,
        analysisId: imageRecordId,
        processingTime: analysisResult.processingTime,
        timestamp: new Date().toISOString()
      }
    };

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Error en análisis de válvula:', error);
    
    const errorResponse = {
      error: {
        code: 'VALVE_ANALYSIS_ERROR',
        message: error.message,
        timestamp: new Date().toISOString()
      }
    };

    return new Response(JSON.stringify(errorResponse), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

async function performValveAnalysis(imageData: string): Promise<any> {
  // Simulación de análisis de Computer Vision
  // En una implementación real, esto usaría TensorFlow.js o modelos ML
  
  const startTime = Date.now();
  
  // Simular procesamiento de imagen
  await new Promise(resolve => setTimeout(resolve, 500));
  
  // Extraer datos básicos de imagen
  const base64Data = imageData.split(',')[1];
  const imageBuffer = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));
  
  // Análisis simulado de características
  const features = {
    shape: detectShapePattern(imageBuffer),
    edges: detectEdgePattern(imageBuffer),
    texture: analyzeTexture(imageBuffer),
    colorProfile: extractColorProfile(imageBuffer),
    geometricFeatures: extractGeometricFeatures(imageBuffer)
  };
  
  const processingTime = Date.now() - startTime;
  
  return {
    features,
    dimensions: {
      width: 1920,
      height: 1080
    },
    processingTime
  };
}

function detectValveType(features: any): any {
  // Simulación de clasificación de tipo de válvula
  const valveTypes = [
    { id: 1, name: 'Válvula de Bola', confidence: 0.0 },
    { id: 2, name: 'Válvula de Compuerta', confidence: 0.0 },
    { id: 3, name: 'Válvula de Globo', confidence: 0.0 },
    { id: 4, name: 'Válvula de Mariposa', confidence: 0.0 },
    { id: 5, name: 'Válvula de Diafragma', confidence: 0.0 },
    { id: 6, name: 'Válvula de Check', confidence: 0.0 },
    { id: 7, name: 'Válvula de Seguridad', confidence: 0.0 },
    { id: 8, name: 'Válvula Solenoide', confidence: 0.0 },
    { id: 9, name: 'Válvula de Needle', confidence: 0.0 },
    { id: 10, name: 'Válvula de Cuña', confidence: 0.0 }
  ];
  
  // Lógica de clasificación simulada basada en características
  const classificationResult = Math.random() * 0.3 + 0.7; // 0.7-1.0 de confianza
  const randomType = valveTypes[Math.floor(Math.random() * valveTypes.length)];
  
  randomType.confidence = classificationResult;
  
  return randomType;
}

function assessDefects(features: any): any {
  const defectTypes = [
    { type: 'corrosion', severity: 'medium', description: 'Corrosión en superficie' },
    { type: 'wear', severity: 'low', description: 'Desgaste normal de uso' },
    { type: 'damage', severity: 'high', description: 'Daño estructural detectado' },
    { type: 'rust', severity: 'medium', description: 'Óxido presente' },
    { type: 'leak', severity: 'high', description: 'Posible fuga en conexiones' }
  ];
  
  const numDefects = Math.floor(Math.random() * 3); // 0-2 defectos
  
  const defects = [];
  for (let i = 0; i < numDefects; i++) {
    const defect = defectTypes[Math.floor(Math.random() * defectTypes.length)];
    defects.push({
      ...defect,
      coordinates: {
        x: Math.random() * 100,
        y: Math.random() * 100,
        width: Math.random() * 20,
        height: Math.random() * 20
      },
      confidence: Math.random() * 0.3 + 0.6 // 0.6-0.9
    });
  }
  
  return {
    hasDefects: defects.length > 0,
    defects,
    overallCondition: defects.length === 0 ? 'good' : 'needs_attention'
  };
}

function estimateCharacteristics(features: any): any {
  return {
    material: ['acero', 'hierro', 'brass', 'stainless_steel'][Math.floor(Math.random() * 4)],
    color: ['plateado', 'gris', 'azul', 'negro'][Math.floor(Math.random() * 4)],
    measurements: {
      diameter: Math.random() * 100 + 50, // 50-150mm
      length: Math.random() * 200 + 100, // 100-300mm
      weight: Math.random() * 10 + 5 // 5-15kg
    },
    accuracy: Math.random() * 0.2 + 0.8 // 0.8-1.0
  };
}

// Funciones auxiliares para análisis de imagen
function detectShapePattern(buffer: Uint8Array): any {
  return {
    circularity: Math.random(),
    aspectRatio: Math.random() * 2 + 0.5,
    symmetry: Math.random()
  };
}

function detectEdgePattern(buffer: Uint8Array): any {
  return {
    edgeDensity: Math.random(),
    edgeStrength: Math.random(),
    cornerCount: Math.floor(Math.random() * 10)
  };
}

function analyzeTexture(buffer: Uint8Array): any {
  return {
    roughness: Math.random(),
    uniformity: Math.random(),
    patternType: 'random'
  };
}

function extractColorProfile(buffer: Uint8Array): any {
  return {
    dominantColor: [128, 128, 128],
    brightness: Math.random() * 255,
    contrast: Math.random(),
    saturation: Math.random()
  };
}

function extractGeometricFeatures(buffer: Uint8Array): any {
  return {
    lineCount: Math.floor(Math.random() * 20),
    angleCount: Math.floor(Math.random() * 12),
    curveCount: Math.floor(Math.random() * 8),
    intersectionCount: Math.floor(Math.random() * 5)
  };
}