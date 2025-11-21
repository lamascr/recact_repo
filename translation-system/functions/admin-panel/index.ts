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
      case 'get_pending_corrections':
        return await getPendingCorrections();
      case 'submit_correction':
        return await submitCorrection(params);
      case 'get_quality_metrics':
        return await getQualityMetrics(params);
      case 'update_provider_config':
        return await updateProviderConfig(params);
      case 'get_usage_statistics':
        return await getUsageStatistics(params);
      case 'get_cache_analytics':
        return await getCacheAnalytics();
      default:
        throw new Error(`Acción no válida: ${action}`);
    }

  } catch (error) {
    const errorResponse = {
      success: false,
      error: {
        code: 'ADMIN_ACTION_ERROR',
        message: error.message
      }
    };

    return new Response(JSON.stringify(errorResponse), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  async function getPendingCorrections() {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    const response = await fetch(`${supabaseUrl}/rest/v1/manual_corrections?review_status=eq.pending&order=created_at.desc&limit=50`, {
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error('Error al obtener correcciones pendientes');
    }

    const data = await response.json();
    
    return new Response(JSON.stringify({
      success: true,
      data
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  async function submitCorrection(params: any) {
    const { correctionId, correctedTranslation, correctionReason, reviewerId } = params;
    
    if (!correctionId || !correctedTranslation) {
      throw new Error('ID de corrección y traducción corregida son requeridos');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    // Actualizar la corrección
    const updateResponse = await fetch(`${supabaseUrl}/rest/v1/manual_corrections?id=eq.${correctionId}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        corrected_translation: correctedTranslation,
        correction_reason: correctionReason,
        reviewer_id: reviewerId,
        review_status: 'approved',
        updated_at: new Date().toISOString()
      })
    });

    if (!updateResponse.ok) {
      throw new Error('Error al actualizar la corrección');
    }

    // Obtener la corrección actualizada
    const getResponse = await fetch(`${supabaseUrl}/rest/v1/manual_corrections?id=eq.${correctionId}`, {
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey,
        'Content-Type': 'application/json'
      }
    });

    const updatedData = await getResponse.json();
    
    // Si hay un cache correspondiente, actualizarlo
    if (updatedData.length > 0) {
      const correction = updatedData[0];
      await updateCacheWithCorrection(correction);
    }

    return new Response(JSON.stringify({
      success: true,
      data: updatedData[0],
      message: 'Corrección enviada exitosamente'
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  async function updateCacheWithCorrection(correction: any) {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    // Actualizar o crear entrada en cache con la traducción corregida
    await fetch(`${supabaseUrl}/rest/v1/translation_cache`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        source_text: correction.source_text,
        source_language: correction.source_language,
        target_language: correction.target_language,
        translated_text: correction.corrected_translation,
        provider: 'manual_correction',
        quality_score: 1.0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
    }).catch(() => {
      // Si falla, intentar actualizar
      return fetch(`${supabaseUrl}/rest/v1/translation_cache?source_text=eq.${encodeURIComponent(correction.source_text)}&source_language=eq.${correction.source_language}&target_language=eq.${correction.target_language}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${supabaseKey}`,
          'apikey': supabaseKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          translated_text: correction.corrected_translation,
          provider: 'manual_correction',
          quality_score: 1.0,
          updated_at: new Date().toISOString()
        })
      });
    });
  }

  async function getQualityMetrics(params: any) {
    const { provider, startDate, endDate, sourceLang, targetLang } = params;
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    let query = `${supabaseUrl}/rest/v1/translation_quality_metrics?`;
    
    const filters = [];
    if (provider) filters.push(`provider=eq.${provider}`);
    if (sourceLang) filters.push(`source_language=eq.${sourceLang}`);
    if (targetLang) filters.push(`target_language=eq.${targetLang}`);
    if (startDate) filters.push(`created_at=gte.${startDate}`);
    if (endDate) filters.push(`created_at=lte.${endDate}`);
    
    query += filters.join('&');
    query += '&order=created_at.desc&limit=100';

    const response = await fetch(query, {
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error('Error al obtener métricas de calidad');
    }

    const data = await response.json();
    
    // Calcular promedios
    const metrics = {
      totalTranslations: data.length,
      averageAccuracy: data.length > 0 ? data.reduce((sum: number, item: any) => sum + (item.accuracy_score || 0), 0) / data.length : 0,
      averageFluency: data.length > 0 ? data.reduce((sum: number, item: any) => sum + (item.fluency_score || 0), 0) / data.length : 0,
      averageAdequacy: data.length > 0 ? data.reduce((sum: number, item: any) => sum + (item.adequacy_score || 0), 0) / data.length : 0,
      averageOverall: data.length > 0 ? data.reduce((sum: number, item: any) => sum + (item.overall_score || 0), 0) / data.length : 0,
      translations: data
    };
    
    return new Response(JSON.stringify({
      success: true,
      data: metrics
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  async function updateProviderConfig(params: any) {
    const { providerName, config } = params;
    
    if (!providerName || !config) {
      throw new Error('Nombre del proveedor y configuración son requeridos');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    // Verificar si el proveedor existe
    const existingResponse = await fetch(`${supabaseUrl}/rest/v1/translation_providers_config?provider_name=eq.${providerName}`, {
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey,
        'Content-Type': 'application/json'
      }
    });

    if (existingResponse.ok) {
      const existing = await existingResponse.json();
      
      if (existing.length > 0) {
        // Actualizar
        const updateResponse = await fetch(`${supabaseUrl}/rest/v1/translation_providers_config?provider_name=eq.${providerName}`, {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${supabaseKey}`,
            'apikey': supabaseKey,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            ...config,
            updated_at: new Date().toISOString()
          })
        });

        if (!updateResponse.ok) {
          throw new Error('Error al actualizar configuración del proveedor');
        }
      } else {
        // Crear
        const createResponse = await fetch(`${supabaseUrl}/rest/v1/translation_providers_config`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${supabaseKey}`,
            'apikey': supabaseKey,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            provider_name: providerName,
            ...config,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          })
        });

        if (!createResponse.ok) {
          throw new Error('Error al crear configuración del proveedor');
        }
      }
    }

    return new Response(JSON.stringify({
      success: true,
      message: 'Configuración actualizada exitosamente'
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  async function getUsageStatistics(params: any) {
    const { startDate, endDate, provider } = params;
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    let query = `${supabaseUrl}/rest/v1/translation_usage_stats?`;
    
    const filters = [];
    if (provider) filters.push(`provider=eq.${provider}`);
    if (startDate) filters.push(`date=gte.${startDate}`);
    if (endDate) filters.push(`date=lte.${endDate}`);
    
    query += filters.join('&');
    query += '&order=date.desc&limit=100';

    const response = await fetch(query, {
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error('Error al obtener estadísticas de uso');
    }

    const data = await response.json();
    
    const stats = {
      totalRequests: data.reduce((sum: number, item: any) => sum + (item.request_count || 0), 0),
      totalCharacters: data.reduce((sum: number, item: any) => sum + (item.character_count || 0), 0),
      totalSuccess: data.reduce((sum: number, item: any) => sum + (item.success_count || 0), 0),
      totalErrors: data.reduce((sum: number, item: any) => sum + (item.error_count || 0), 0),
      averageResponseTime: data.length > 0 ? data.reduce((sum: number, item: any) => sum + (item.avg_response_time || 0), 0) / data.length : 0,
      totalCost: data.reduce((sum: number, item: any) => sum + (item.cost_estimate || 0), 0),
      records: data
    };
    
    return new Response(JSON.stringify({
      success: true,
      data: stats
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  async function getCacheAnalytics() {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    // Obtener estadísticas del cache
    const cacheResponse = await fetch(`${supabaseUrl}/rest/v1/translation_cache?select=*`, {
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey,
      }
    });

    if (!cacheResponse.ok) {
      throw new Error('Error al obtener estadísticas del cache');
    }

    const cacheData = await cacheResponse.json();
    
    const analytics = {
      totalCachedTranslations: cacheData.length,
      averageQualityScore: cacheData.length > 0 ? cacheData.reduce((sum: number, item: any) => sum + (item.quality_score || 0), 0) / cacheData.length : 0,
      mostUsedProviders: getProviderUsage(cacheData),
      languagePairStats: getLanguagePairStats(cacheData),
      totalUsageCount: cacheData.reduce((sum: number, item: any) => sum + (item.usage_count || 0), 0),
      cacheHitRate: 0 // Se calcularía comparando cache hits vs misses
    };
    
    return new Response(JSON.stringify({
      success: true,
      data: analytics
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  function getProviderUsage(data: any[]) {
    const providers: { [key: string]: number } = {};
    data.forEach(item => {
      providers[item.provider] = (providers[item.provider] || 0) + 1;
    });
    return providers;
  }

  function getLanguagePairStats(data: any[]) {
    const pairs: { [key: string]: number } = {};
    data.forEach(item => {
      const pair = `${item.source_language}-${item.target_language}`;
      pairs[pair] = (pairs[pair] || 0) + 1;
    });
    return pairs;
  }
});
