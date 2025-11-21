import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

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
    const { action, productData, categoryId, textData } = await req.json();

    if (action === 'suggest_categories') {
      // IA para sugerir categorías automáticamente
      const suggestions = await generateCategorySuggestions(productData, textData);
      
      return new Response(
        JSON.stringify({ 
          data: {
            suggestions,
            confidence: calculateOverallConfidence(suggestions),
            reasoning: generateReasoning(suggestions)
          }
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    if (action === 'analyze_text') {
      // Análisis de texto para clasificación
      const analysis = await analyzeTextForCategorization(textData);
      
      return new Response(
        JSON.stringify({ data: analysis }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    if (action === 'cluster_similar') {
      // Clustering de productos similares
      const clusters = await clusterSimilarCategories(categoryId);
      
      return new Response(
        JSON.stringify({ data: clusters }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    if (action === 'predict_categorization') {
      // Predicción de categorización
      const prediction = await predictBestCategorization(productData);
      
      return new Response(
        JSON.stringify({ data: prediction }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    if (action === 'auto_tagging') {
      // Auto-tagging inteligente
      const tags = await generateIntelligentTags(productData, textData);
      
      return new Response(
        JSON.stringify({ data: tags }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    throw new Error('Acción no válida');

  } catch (error) {
    return new Response(
      JSON.stringify({
        error: {
          code: 'AI_CATEGORY_ERROR',
          message: error.message
        }
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});

// Funciones de IA para categorización
async function generateCategorySuggestions(productData: any, textData?: string) {
  const suggestions = [];
  
  // Análisis basado en nombre y descripción del producto
  const keywords = extractKeywords(textData || productData.name || '');
  const categoryMapping = {
    'válvula': ['Válvulas Industriales', 'Componentes de Control'],
    'compuerta': ['Válvulas de Compuerta', 'Control de Flujo'],
    'bola': ['Válvulas de Bola', 'Válvulas de Paso'],
    'mariposa': ['Válvulas de Mariposa', 'Válvulas de Registro'],
    'check': ['Válvulas Check', 'Válvulas de Retención'],
    'presión': ['Válvulas de Presión', 'Control de Presión'],
    'temperatura': ['Válvulas de Temperatura', 'Control Térmico'],
    'gas': ['Válvulas para Gas', 'Sistemas de Gas'],
    'agua': ['Válvulas de Agua', 'Sistemas Hidráulicos'],
    'aceite': ['Válvulas para Aceite', 'Sistemas Lubricantes']
  };

  for (const keyword of keywords) {
    for (const [key, categories] of Object.entries(categoryMapping)) {
      if (keyword.toLowerCase().includes(key)) {
        for (const categoryName of categories) {
          suggestions.push({
            category: categoryName,
            confidence: Math.min(0.9, 0.5 + (keywords.length * 0.1)),
            matchReason: `Coincidencia de palabra clave: "${keyword}"`
          });
        }
      }
    }
  }

  // Análisis por características técnicas
  if (productData.specifications) {
    const specs = productData.specifications;
    for (const [spec, value] of Object.entries(specs)) {
      const specKeywords = extractKeywords(`${spec}: ${value}`);
      for (const keyword of specKeywords) {
        if (keyword.match(/\d+/)) {
          suggestions.push({
            category: 'Válvulas Industriales',
            confidence: 0.7,
            matchReason: `Especificación técnica: ${spec} = ${value}`
          });
        }
      }
    }
  }

  // Eliminar duplicados y ordenar por confianza
  const uniqueSuggestions = suggestions
    .reduce((acc, curr) => {
      const exists = acc.find(item => item.category === curr.category);
      if (!exists || curr.confidence > exists.confidence) {
        acc = acc.filter(item => item.category !== curr.category);
        acc.push(curr);
      }
      return acc;
    }, [] as any[])
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, 5);

  return uniqueSuggestions;
}

async function analyzeTextForCategorization(textData: string) {
  const analysis = {
    keywords: extractKeywords(textData),
    entities: extractEntities(textData),
    categories: [],
    sentiment: 0,
    complexity: textData.length / 100
  };

  // Análisis de entidades técnicas
  const technicalEntities = extractTechnicalEntities(textData);
  analysis.entities = [...analysis.entities, ...technicalEntities];

  // Análisis de sentimiento para clasificación
  analysis.sentiment = calculateSentiment(textData);

  return analysis;
}

async function clusterSimilarCategories(categoryId: string) {
  // Simulación de clustering basado en relaciones existentes
  return {
    clusters: [
      {
        id: 'cluster-1',
        categories: ['Válvulas de Compuerta', 'Válvulas de Bola', 'Válvulas de Mariposa'],
        similarity: 0.85,
        type: 'Válvulas de Control'
      },
      {
        id: 'cluster-2', 
        categories: ['Válvulas Check', 'Válvulas de Retención'],
        similarity: 0.90,
        type: 'Válvulas de Seguridad'
      }
    ],
    recommendations: [
      'Considerar consolidar categorías similares',
      'Crear categoría padre "Válvulas de Control"',
      'Separar por aplicación técnica'
    ]
  };
}

async function predictBestCategorization(productData: any) {
  const factors = analyzeCategorizationFactors(productData);
  
  return {
    primary_category: factors.primary,
    confidence: factors.confidence,
    alternative_categories: factors.alternatives,
    reasoning: factors.reasoning,
    factors: factors.factors
  };
}

async function generateIntelligentTags(productData: any, textData?: string) {
  const tags = [];
  const keywords = extractKeywords(textData || productData.name || '');

  // Tags basados en palabras clave
  const keywordToTags = {
    'industrial': { name: 'Industrial', type: 'application', color: '#3B82F6' },
    'automático': { name: 'Automático', type: 'control', color: '#10B981' },
    'manual': { name: 'Manual', type: 'control', color: '#F59E0B' },
    'alta_presión': { name: 'Alta Presión', type: 'specification', color: '#EF4444' },
    'baja_presión': { name: 'Baja Presión', type: 'specification', color: '#8B5CF6' },
    'gas': { name: 'Gas', type: 'medium', color: '#06B6D4' },
    'agua': { name: 'Agua', type: 'medium', color: '#06B6D4' },
    'aceite': { name: 'Aceite', type: 'medium', color: '#84CC16' }
  };

  for (const keyword of keywords) {
    for (const [key, tag] of Object.entries(keywordToTags)) {
      if (keyword.toLowerCase().includes(key)) {
        tags.push(tag);
      }
    }
  }

  // Tags basados en especificaciones técnicas
  if (productData.specifications) {
    for (const [spec, value] of Object.entries(productData.specifications)) {
      if (spec.toLowerCase().includes('pressure')) {
        tags.push({
          name: `Presión: ${value}`,
          type: 'specification',
          color: '#F59E0B'
        });
      }
      if (spec.toLowerCase().includes('temperature')) {
        tags.push({
          name: `Temperatura: ${value}`,
          type: 'specification', 
          color: '#EF4444'
        });
      }
    }
  }

  return tags.slice(0, 8); // Máximo 8 tags
}

// Funciones auxiliares
function extractKeywords(text: string): string[] {
  const stopWords = ['el', 'la', 'de', 'que', 'y', 'a', 'en', 'un', 'es', 'se', 'no', 'te', 'lo', 'le', 'da', 'su', 'por', 'son', 'con', 'para', 'al', 'del', 'las', 'los'];
  
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(word => word.length > 2 && !stopWords.includes(word))
    .slice(0, 20);
}

function extractEntities(text: string): string[] {
  const entities = [];
  const patterns = [
    /\b\d+(\.\d+)?\s*(mm|cm|m|kg|g|lb|in|ft)\b/gi, // Medidas
    /\b\d+(\.\d+)?\s*(bar|psi|pa|kpa|atm)\b/gi, // Presión
    /\b\d+(\.\d+)?\s*(°C|°F|°K)\b/gi, // Temperatura
    /\b(ASTM|DIN|ANSI|ISO)\s*\d+\b/gi // Estándares
  ];

  patterns.forEach(pattern => {
    const matches = text.match(pattern);
    if (matches) entities.push(...matches);
  });

  return [...new Set(entities)];
}

function extractTechnicalEntities(text: string): string[] {
  const technicalTerms = text.match(/\b(válvula|valve|compuerta|gate|bola|ball|check|mariposa|butterfly|presión|pressure|temperatura|temperature|diámetro|diameter|brida|flange|rosca|thread)\b/gi) || [];
  return [...new Set(technicalTerms.map(term => term.toLowerCase()))];
}

function calculateSentiment(text: string): number {
  const positiveWords = ['excelente', 'alta', 'mejor', 'calidad', 'precisión'];
  const negativeWords = ['baja', 'problema', 'defecto', 'error'];
  
  const words = text.toLowerCase().split(/\s+/);
  const positiveCount = words.filter(word => positiveWords.includes(word)).length;
  const negativeCount = words.filter(word => negativeWords.includes(word)).length;
  
  return Math.max(-1, Math.min(1, (positiveCount - negativeCount) / Math.max(1, words.length / 10)));
}

function calculateOverallConfidence(suggestions: any[]): number {
  if (suggestions.length === 0) return 0;
  const totalConfidence = suggestions.reduce((sum, s) => sum + s.confidence, 0);
  return Math.min(1, totalConfidence / suggestions.length);
}

function generateReasoning(suggestions: any[]): string[] {
  const reasons = [];
  
  if (suggestions.length === 0) {
    return ['No se encontraron coincidencias claras en el texto o especificaciones'];
  }

  const topSuggestions = suggestions.slice(0, 3);
  for (const suggestion of topSuggestions) {
    reasons.push(`Sugerido con ${Math.round(suggestion.confidence * 100)}% de confianza: ${suggestion.matchReason}`);
  }

  return reasons;
}

function analyzeCategorizationFactors(productData: any) {
  const factors = [];
  let confidence = 0.5;

  // Factor nombre del producto
  if (productData.name) {
    factors.push('Nombre del producto analizado');
    confidence += 0.1;
  }

  // Factor especificaciones
  if (productData.specifications && Object.keys(productData.specifications).length > 0) {
    factors.push('Especificaciones técnicas disponibles');
    confidence += 0.2;
  }

  // Factor descripción
  if (productData.description && productData.description.length > 50) {
    factors.push('Descripción detallada disponible');
    confidence += 0.1;
  }

  const primary = confidence > 0.7 ? 'Válvulas Industriales' : 'Productos Generales';

  return {
    primary,
    confidence: Math.min(0.95, confidence),
    alternatives: confidence > 0.7 ? ['Componentes de Control', 'Equipos Industriales'] : [],
    reasoning: factors,
    factors
  };
}