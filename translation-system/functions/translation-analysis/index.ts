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
    const { action, ...params } = await req.json();

    switch (action) {
      case 'analyze_translations':
        return await analyzeTranslations(params);
      case 'create_correction_queue':
        return await createCorrectionQueue(params);
      case 'get_recommendations':
        return await getTranslationRecommendations(params);
      case 'batch_translate':
        return await batchTranslate(params);
      default:
        throw new Error(`Acción no válida: ${action}`);
    }

  } catch (error) {
    const errorResponse = {
      success: false,
      error: {
        code: 'ANALYSIS_ERROR',
        message: error.message
      }
    };

    return new Response(JSON.stringify(errorResponse), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  async function analyzeTranslations(params: any) {
    const { qualityThreshold = 0.7, provider, sourceLang, targetLang } = params;
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    // Obtener traducciones con baja calidad
    let query = `${supabaseUrl}/rest/v1/translation_quality_metrics?`;
    
    const filters = [];
    if (provider) filters.push(`provider=eq.${provider}`);
    if (sourceLang) filters.push(`source_language=eq.${sourceLang}`);
    if (targetLang) filters.push(`target_language=eq.${targetLang}`);
    
    query += filters.join('&');
    query += `&overall_score=lt.${qualityThreshold}`;
    query += '&order=overall_score.asc&limit=100';

    const response = await fetch(query, {
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error('Error al analizar traducciones');
    }

    const lowQualityTranslations = await response.json();
    
    const analysis = {
      totalAnalyzed: lowQualityTranslations.length,
      averageQualityScore: lowQualityTranslations.reduce((sum: number, item: any) => sum + (item.overall_score || 0), 0) / lowQualityTranslations.length,
      issuesFound: {
        accuracy: lowQualityTranslations.filter((item: any) => (item.accuracy_score || 0) < qualityThreshold).length,
        fluency: lowQualityTranslations.filter((item: any) => (item.fluency_score || 0) < qualityThreshold).length,
        adequacy: lowQualityTranslations.filter((item: any) => (item.adequacy_score || 0) < qualityThreshold).length
      },
      recommendedForCorrection: lowQualityTranslations.filter((item: any) => (item.overall_score || 0) < 0.5).length,
      translations: lowQualityTranslations
    };
    
    return new Response(JSON.stringify({
      success: true,
      data: analysis
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  async function createCorrectionQueue(params: any) {
    const { minQualityThreshold = 0.5, provider, sourceLang, targetLang } = params;
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    // Obtener traducciones que requieren corrección
    let query = `${supabaseUrl}/rest/v1/translation_quality_metrics?`;
    
    const filters = [];
    if (provider) filters.push(`provider=eq.${provider}`);
    if (sourceLang) filters.push(`source_language=eq.${sourceLang}`);
    if (targetLang) filters.push(`target_language=eq.${targetLang}`);
    
    query += filters.join('&');
    query += `&overall_score=lt.${minQualityThreshold}`;
    query += '&order=overall_score.asc&limit=50';

    const response = await fetch(query, {
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error('Error al crear cola de correcciones');
    }

    const translationsToCorrect = await response.json();
    
    const corrections = [];
    
    for (const translation of translationsToCorrect) {
      // Obtener el texto original desde el cache
      const cacheResponse = await fetch(`${supabaseUrl}/rest/v1/translation_cache?select=*&source_language=eq.${translation.source_language}&target_language=eq.${translation.target_language}`, {
        headers: {
          'Authorization': `Bearer ${supabaseKey}`,
          'apikey': supabaseKey,
          'Content-Type': 'application/json'
        }
      });

      if (cacheResponse.ok) {
        const cacheData = await cacheResponse.json();
        
        // Buscar una traducción correspondiente en el cache
        const correspondingTranslation = cacheData.find((cache: any) => 
          cache.provider === translation.provider
        );

        if (correspondingTranslation) {
          // Verificar si ya existe una corrección pendiente
          const existingCorrectionResponse = await fetch(`${supabaseUrl}/rest/v1/manual_corrections?source_text=eq.${encodeURIComponent(correspondingTranslation.source_text)}&source_language=eq.${translation.source_language}&target_language=eq.${translation.target_language}&review_status=eq.pending`, {
            headers: {
              'Authorization': `Bearer ${supabaseKey}`,
              'apikey': supabaseKey,
              'Content-Type': 'application/json'
            }
          });

          const existingCorrections = await existingCorrectionResponse.json();
          
          if (existingCorrections.length === 0) {
            // Crear nueva corrección
            const correctionReason = generateCorrectionReason(translation);
            
            corrections.push({
              original_translation_id: correspondingTranslation.id,
              source_text: correspondingTranslation.source_text,
              source_language: translation.source_language,
              target_language: translation.target_language,
              auto_translation: correspondingTranslation.translated_text,
              correction_reason: correctionReason,
              review_status: 'pending',
              created_at: new Date().toISOString()
            });
          }
        }
      }
    }

    // Guardar correcciones en batch
    if (corrections.length > 0) {
      const insertResponse = await fetch(`${supabaseUrl}/rest/v1/manual_corrections`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${supabaseKey}`,
          'apikey': supabaseKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(corrections)
      });

      if (!insertResponse.ok) {
        throw new Error('Error al guardar correcciones');
      }
    }
    
    return new Response(JSON.stringify({
      success: true,
      data: {
        totalCorrectionsCreated: corrections.length,
        corrections: corrections
      },
      message: `Se crearon ${corrections.length} correcciones para revisión`
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  function generateCorrectionReason(translation: any) {
    const issues = [];
    
    if (translation.accuracy_score < 0.7) {
      issues.push('Precisión baja');
    }
    if (translation.fluency_score < 0.7) {
      issues.push('Fluidez deficiente');
    }
    if (translation.adequacy_score < 0.7) {
      issues.push('Adelanquia inadecuada');
    }
    if (translation.overall_score < 0.5) {
      issues.push('Calidad general muy baja');
    }
    
    return issues.length > 0 ? `Requiere corrección: ${issues.join(', ')}` : 'Revisión manual recomendada';
  }

  async function getTranslationRecommendations(params: any) {
    const { sourceText, sourceLang, targetLang, preferredProvider } = params;
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    // Obtener configuración de proveedores
    const providerConfigResponse = await fetch(`${supabaseUrl}/rest/v1/translation_providers_config?is_active=eq.true&order=priority_order.asc`, {
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey,
        'Content-Type': 'application/json'
      }
    });

    const providerConfigs = await providerConfigResponse.json();
    
    // Obtener métricas históricas de calidad
    const metricsResponse = await fetch(`${supabaseUrl}/rest/v1/translation_quality_metrics?source_language=eq.${sourceLang}&target_language=eq.${targetLang}&order=created_at.desc&limit=100`, {
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey,
        'Content-Type': 'application/json'
      }
    });

    const metrics = await metricsResponse.json();
    
    // Calcular puntuaciones de calidad por proveedor
    const providerScores: { [key: string]: any } = {};
    
    metrics.forEach((metric: any) => {
      if (!providerScores[metric.provider]) {
        providerScores[metric.provider] = {
          provider: metric.provider,
          totalTranslations: 0,
          averageQuality: 0,
          qualityScores: []
        };
      }
      providerScores[metric.provider].qualityScores.push(metric.overall_score);
    });

    // Calcular promedios
    Object.values(providerScores).forEach((score: any) => {
      score.totalTranslations = score.qualityScores.length;
      score.averageQuality = score.qualityScores.reduce((sum: number, val: number) => sum + val, 0) / score.qualityScores.length;
      delete score.qualityScores;
    });

    // Generar recomendaciones
    const recommendations = {
      recommendedProvider: '',
      alternatives: [],
      qualityExpectation: 0,
      estimatedCost: 0,
      sourceText: sourceText,
      sourceLanguage: sourceLang,
      targetLanguage: targetLang
    };

    // Encontrar el mejor proveedor
    let bestProvider = null;
    let bestScore = 0;

    Object.values(providerScores).forEach((score: any) => {
      const config = providerConfigs.find((cfg: any) => cfg.provider_name === score.provider);
      if (config && score.averageQuality > bestScore) {
        bestProvider = score.provider;
        bestScore = score.averageQuality;
      }
    });

    recommendations.recommendedProvider = bestProvider || 'google';
    recommendations.qualityExpectation = bestScore;
    
    // Calcular costo estimado
    const textLength = sourceText.length;
    Object.values(providerScores).forEach((score: any) => {
      const config = providerConfigs.find((cfg: any) => cfg.provider_name === score.provider);
      if (config && config.cost_per_character) {
        recommendations.estimatedCost += textLength * config.cost_per_character;
      }
    });

    return new Response(JSON.stringify({
      success: true,
      data: recommendations
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  async function batchTranslate(params: any) {
    const { texts, sourceLang, targetLang, provider = 'google', useCache = true } = params;
    
    if (!Array.isArray(texts) || texts.length === 0) {
      throw new Error('Se requiere un array de textos para traducción en lote');
    }

    const results = [];
    const errors = [];
    
    for (let i = 0; i < texts.length; i++) {
      try {
        const text = texts[i];
        const translation = await translateSingleText(text, sourceLang, targetLang, provider, useCache);
        
        results.push({
          index: i,
          originalText: text,
          translatedText: translation,
          success: true
        });
      } catch (error) {
        errors.push({
          index: i,
          originalText: texts[i],
          error: error.message,
          success: false
        });
      }
    }

    return new Response(JSON.stringify({
      success: true,
      data: {
        totalTexts: texts.length,
        successful: results.length,
        failed: errors.length,
        results: results,
        errors: errors
      }
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  async function translateSingleText(text: string, sourceLang: string, targetLang: string, provider: string, useCache: boolean) {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    // Verificar cache primero
    if (useCache) {
      const cacheResponse = await fetch(`${supabaseUrl}/rest/v1/translation_cache?source_text=eq.${encodeURIComponent(text)}&source_language=eq.${sourceLang}&target_language=eq.${targetLang}&provider=eq.${provider}`, {
        headers: {
          'Authorization': `Bearer ${supabaseKey}`,
          'apikey': supabaseKey,
          'Content-Type': 'application/json'
        }
      });

      if (cacheResponse.ok) {
        const cacheData = await cacheResponse.json();
        if (cacheData.length > 0) {
          return cacheData[0].translated_text;
        }
      }
    }

    // Realizar traducción
    const translateResponse = await fetch(`${supabaseUrl}/functions/v1/translate-text`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        text,
        sourceLanguage: sourceLang,
        targetLanguage: targetLang,
        provider,
        useCache
      })
    });

    if (!translateResponse.ok) {
      throw new Error(`Error en traducción: ${translateResponse.statusText}`);
    }

    const translationData = await translateResponse.json();
    return translationData.data.translatedText;
  }
});
