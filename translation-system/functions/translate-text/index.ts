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
    const { text, sourceLanguage, targetLanguage, provider, useCache = true } = await req.json();

    if (!text || !sourceLanguage || !targetLanguage) {
      throw new Error('Faltan parámetros requeridos: text, sourceLanguage, targetLanguage');
    }

    // Verificar cache si está habilitado
    let translation = null;
    let fromCache = false;

    if (useCache) {
      const cacheResult = await checkCache(text, sourceLanguage, targetLanguage, provider);
      if (cacheResult) {
        translation = cacheResult.translated_text;
        fromCache = true;
      }
    }

    // Si no está en cache, realizar traducción
    if (!translation) {
      translation = await performTranslation(text, sourceLanguage, targetLanguage, provider);
      
      // Guardar en cache
      if (useCache && translation) {
        await saveToCache(text, sourceLanguage, targetLanguage, translation, provider);
      }
    }

    // Calcular métricas de calidad
    const qualityMetrics = await calculateQualityMetrics(text, translation, sourceLanguage, targetLanguage);

    // Actualizar estadísticas de uso
    await updateUsageStats(provider, text.length, true);

    return new Response(JSON.stringify({
      success: true,
      data: {
        originalText: text,
        translatedText: translation,
        sourceLanguage,
        targetLanguage,
        provider,
        fromCache,
        qualityMetrics,
        timestamp: new Date().toISOString()
      }
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    await updateUsageStats(req.body?.provider, req.body?.text?.length || 0, false);
    
    const errorResponse = {
      success: false,
      error: {
        code: 'TRANSLATION_ERROR',
        message: error.message
      }
    };

    return new Response(JSON.stringify(errorResponse), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

async function checkCache(text: string, sourceLang: string, targetLang: string, provider: string) {
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

  const response = await fetch(`${supabaseUrl}/rest/v1/translation_cache?source_text=eq.${encodeURIComponent(text)}&source_language=eq.${sourceLang}&target_language=eq.${targetLang}&provider=eq.${provider}`, {
    headers: {
      'Authorization': `Bearer ${supabaseKey}`,
      'apikey': supabaseKey,
      'Content-Type': 'application/json'
    }
  });

  if (response.ok) {
    const data = await response.json();
    if (data.length > 0) {
      // Incrementar contador de uso
      await incrementCacheUsage(data[0].id);
      return data[0];
    }
  }
  return null;
}

async function incrementCacheUsage(cacheId: string) {
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

  await fetch(`${supabaseUrl}/rest/v1/translation_cache?id=eq.${cacheId}`, {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${supabaseKey}`,
      'apikey': supabaseKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      usage_count: 'usage_count + 1',
      updated_at: new Date().toISOString()
    })
  });
}

async function performTranslation(text: string, sourceLang: string, targetLang: string, provider: string) {
  switch (provider.toLowerCase()) {
    case 'google':
      return await translateWithGoogle(text, sourceLang, targetLang);
    case 'deepl':
      return await translateWithDeepL(text, sourceLang, targetLang);
    default:
      throw new Error(`Proveedor de traducción no soportado: ${provider}`);
  }
}

async function translateWithGoogle(text: string, sourceLang: string, targetLang: string): Promise<string> {
  const apiKey = Deno.env.get('GOOGLE_TRANSLATE_API_KEY');
  if (!apiKey) {
    throw new Error('API Key de Google Translate no configurada');
  }

  const url = `https://translation.googleapis.com/language/translate/v2?key=${apiKey}`;
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      q: text,
      source: sourceLang,
      target: targetLang,
      format: 'text'
    })
  });

  if (!response.ok) {
    throw new Error(`Error en Google Translate: ${response.statusText}`);
  }

  const data = await response.json();
  return data.data.translations[0].translatedText;
}

async function translateWithDeepL(text: string, sourceLang: string, targetLang: string): Promise<string> {
  const apiKey = Deno.env.get('DEEPL_API_KEY');
  if (!apiKey) {
    throw new Error('API Key de DeepL no configurada');
  }

  const url = 'https://api-free.deepl.com/v2/translate';
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `DeepL-Auth-Key ${apiKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      text,
      source_lang: sourceLang.toUpperCase(),
      target_lang: targetLang.toUpperCase()
    })
  });

  if (!response.ok) {
    throw new Error(`Error en DeepL: ${response.statusText}`);
  }

  const data = await response.json();
  return data.translations[0].text;
}

async function saveToCache(text: string, sourceLang: string, targetLang: string, translation: string, provider: string) {
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

  await fetch(`${supabaseUrl}/rest/v1/translation_cache`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${supabaseKey}`,
      'apikey': supabaseKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      source_text: text,
      source_language: sourceLang,
      target_language: targetLang,
      translated_text: translation,
      provider: provider,
      quality_score: 0.0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
  });
}

async function calculateQualityMetrics(originalText: string, translatedText: string, sourceLang: string, targetLang: string) {
  // Métricas básicas de calidad
  const metrics = {
    accuracyScore: calculateAccuracy(originalText, translatedText),
    fluencyScore: calculateFluency(translatedText, targetLang),
    adequacyScore: calculateAdequacy(originalText, translatedText),
    overallScore: 0
  };

  metrics.overallScore = (metrics.accuracyScore + metrics.fluencyScore + metrics.adequacyScore) / 3;

  // Guardar métricas en base de datos
  await saveQualityMetrics(originalText, sourceLang, targetLang, metrics);

  return metrics;
}

function calculateAccuracy(original: string, translated: string): number {
  // Métrica simplificada basada en longitud y caracteres
  const lengthRatio = Math.min(translated.length / original.length, original.length / translated.length);
  const similarity = calculateTextSimilarity(original, translated);
  return Math.min((lengthRatio * 0.7 + similarity * 0.3), 1.0);
}

function calculateFluency(translated: string, targetLang: string): number {
  // Métrica simplificada de fluidez
  const hasPeriods = translated.includes('.') || translated.includes('!') || translated.includes('?');
  const hasProperCase = /^[A-Z]/.test(translated);
  const hasProperStructure = translated.length > 5;
  
  return (hasPeriods ? 0.3 : 0) + (hasProperCase ? 0.2 : 0) + (hasProperStructure ? 0.5 : 0);
}

function calculateAdequacy(original: string, translated: string): number {
  // Métrica simplificada de adecuación
  const lengthRatio = Math.abs(translated.length - original.length) / original.length;
  const adequacy = Math.max(0, 1 - lengthRatio);
  return adequacy;
}

function calculateTextSimilarity(text1: string, text2: string): number {
  // Métrica simple de similitud basada en Jaccard
  const words1 = new Set(text1.toLowerCase().split(/\s+/));
  const words2 = new Set(text2.toLowerCase().split(/\s+/));
  
  const intersection = new Set([...words1].filter(word => words2.has(word)));
  const union = new Set([...words1, ...words2]);
  
  return intersection.size / union.size;
}

async function saveQualityMetrics(originalTextId: string, sourceLang: string, targetLang: string, metrics: any) {
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

  await fetch(`${supabaseUrl}/rest/v1/translation_quality_metrics`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${supabaseKey}`,
      'apikey': supabaseKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      source_language: sourceLang,
      target_language: targetLang,
      provider: 'auto',
      accuracy_score: metrics.accuracyScore,
      fluency_score: metrics.fluencyScore,
      adequacy_score: metrics.adequacyScore,
      overall_score: metrics.overallScore,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
  });
}

async function updateUsageStats(provider: string, characterCount: number, success: boolean) {
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const today = new Date().toISOString().split('T')[0];

  // Verificar si ya existe registro para hoy
  const response = await fetch(`${supabaseUrl}/rest/v1/translation_usage_stats?provider=eq.${provider}&date=eq.${today}`, {
    headers: {
      'Authorization': `Bearer ${supabaseKey}`,
      'apikey': supabaseKey,
      'Content-Type': 'application/json'
    }
  });

  if (response.ok) {
    const data = await response.json();
    
    if (data.length > 0) {
      // Actualizar registro existente
      await fetch(`${supabaseUrl}/rest/v1/translation_usage_stats?id=eq.${data[0].id}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${supabaseKey}`,
          'apikey': supabaseKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          character_count: `character_count + ${characterCount}`,
          request_count: 'request_count + 1',
          success_count: success ? 'success_count + 1' : 'success_count',
          error_count: success ? 'error_count' : 'error_count + 1',
          updated_at: new Date().toISOString()
        })
      });
    } else {
      // Crear nuevo registro
      await fetch(`${supabaseUrl}/rest/v1/translation_usage_stats`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${supabaseKey}`,
          'apikey': supabaseKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          provider,
          source_language: 'auto',
          target_language: 'auto',
          character_count: characterCount,
          request_count: 1,
          success_count: success ? 1 : 0,
          error_count: success ? 0 : 1,
          date: today,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
      });
    }
  }
}
