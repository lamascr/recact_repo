/**
 * Edge Function: documentacion-auto-translate
 * Genera automáticamente documentación traducida desde documentación base
 */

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
    const requestData = await req.json();
    const { 
      action, 
      sourceDoc, 
      targetLanguages, 
      docType, 
      format,
      syncWithSource = true 
    } = requestData;

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const translateApiUrl = `${supabaseUrl}/functions/v1/translate-text`;

    let result;

    switch (action) {
      case 'generate_translated_docs':
        result = await generateTranslatedDocumentation({
          sourceDoc,
          targetLanguages,
          docType,
          format,
          supabaseUrl,
          serviceRoleKey,
          translateApiUrl
        });
        break;
      
      case 'sync_with_source':
        result = await syncTranslatedDocumentation({
          sourceDoc,
          targetLanguages,
          supabaseUrl,
          serviceRoleKey,
          translateApiUrl
        });
        break;
      
      case 'batch_generate':
        result = await batchGenerateDocumentation({
          documents: sourceDoc,
          targetLanguages,
          supabaseUrl,
          serviceRoleKey,
          translateApiUrl
        });
        break;

      case 'validate_quality':
        result = await validateTranslationQuality({
          sourceDoc,
          translatedDocs: targetLanguages,
          supabaseUrl,
          serviceRoleKey
        });
        break;
      
      default:
        throw new Error(`Acción no válida: ${action}`);
    }

    return new Response(JSON.stringify({ 
      success: true, 
      data: result 
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Error en documentacion-auto-translate:', error);
    
    const errorResponse = {
      error: {
        code: 'DOCUMENTATION_TRANSLATE_ERROR',
        message: error.message
      }
    };

    return new Response(JSON.stringify(errorResponse), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

/**
 * Genera documentación traducida automáticamente
 */
async function generateTranslatedDocumentation(params: {
  sourceDoc: any;
  targetLanguages: string[];
  docType: string;
  format: string;
  supabaseUrl: string;
  serviceRoleKey: string;
  translateApiUrl: string;
}) {
  const { sourceDoc, targetLanguages, docType, format, supabaseUrl, serviceRoleKey, translateApiUrl } = params;
  
  const translations = {};
  
  // Extraer contenido base para traducción
  const extractableContent = extractTranslatableContent(sourceDoc);
  
  // Generar traducciones para cada idioma objetivo
  for (const targetLang of targetLanguages) {
    const translatedContent = {};
    
    for (const [key, content] of Object.entries(extractableContent)) {
      if (typeof content === 'string' && content.trim()) {
        const translation = await translateText({
          text: content as string,
          sourceLang: sourceDoc.language || 'es',
          targetLang: targetLang,
          translateApiUrl,
          serviceRoleKey
        });
        
        translatedContent[key] = translation.translatedText;
      } else {
        translatedContent[key] = content;
      }
    }
    
    // Estructurar documento traducido
    const translatedDoc = {
      ...sourceDoc,
      language: targetLang,
      originalDocId: sourceDoc.id,
      content: translatedContent,
      metadata: {
        ...sourceDoc.metadata,
        translatedAt: new Date().toISOString(),
        translationMethod: 'automatic',
        sourceLanguage: sourceDoc.language || 'es'
      }
    };
    
    // Guardar en base de datos
    const savedDoc = await saveDocument({
      doc: translatedDoc,
      supabaseUrl,
      serviceRoleKey
    });
    
    translations[targetLang] = savedDoc;
  }
  
  return {
    sourceDoc,
    translations,
    generatedAt: new Date().toISOString(),
    targetLanguages
  };
}

/**
 * Sincroniza documentación traducida con cambios en la fuente
 */
async function syncTranslatedDocumentation(params: {
  sourceDoc: any;
  targetLanguages: string[];
  supabaseUrl: string;
  serviceRoleKey: string;
  translateApiUrl: string;
}) {
  const { sourceDoc, targetLanguages, supabaseUrl, serviceRoleKey, translateApiUrl } = params;
  
  // Obtener documentos traducidos existentes
  const existingTranslations = await getExistingTranslations({
    sourceDocId: sourceDoc.id,
    targetLanguages,
    supabaseUrl,
    serviceRoleKey
  });
  
  const syncResults = {};
  
  for (const targetLang of targetLanguages) {
    const existingDoc = existingTranslations[targetLang];
    
    if (!existingDoc) {
      // Documento traducido no existe, generar uno nuevo
      const newDoc = await generateTranslatedDocumentation({
        sourceDoc,
        targetLanguages: [targetLang],
        docType: sourceDoc.type,
        format: sourceDoc.format,
        supabaseUrl,
        serviceRoleKey,
        translateApiUrl
      });
      syncResults[targetLang] = { action: 'created', doc: newDoc.translations[targetLang] };
    } else {
      // Verificar si hay cambios que requieren actualización
      const hasChanges = detectContentChanges(sourceDoc, existingDoc);
      
      if (hasChanges) {
        // Actualizar solo las partes que han cambiado
        const updatedDoc = await updateTranslation({
          sourceDoc,
          existingDoc,
          translateApiUrl,
          supabaseUrl,
          serviceRoleKey
        });
        syncResults[targetLang] = { action: 'updated', doc: updatedDoc };
      } else {
        syncResults[targetLang] = { action: 'no_changes', doc: existingDoc };
      }
    }
  }
  
  return {
    sourceDoc,
    syncResults,
    syncedAt: new Date().toISOString()
  };
}

/**
 * Genera múltiples documentos en lote
 */
async function batchGenerateDocumentation(params: {
  documents: any[];
  targetLanguages: string[];
  supabaseUrl: string;
  serviceRoleKey: string;
  translateApiUrl: string;
}) {
  const { documents, targetLanguages, supabaseUrl, serviceRoleKey, translateApiUrl } = params;
  
  const results = [];
  let processed = 0;
  
  for (const sourceDoc of documents) {
    try {
      const result = await generateTranslatedDocumentation({
        sourceDoc,
        targetLanguages,
        docType: sourceDoc.type,
        format: sourceDoc.format,
        supabaseUrl,
        serviceRoleKey,
        translateApiUrl
      });
      
      results.push({
        sourceDocId: sourceDoc.id,
        success: true,
        translations: result.translations
      });
      
      processed++;
      
      // Reportar progreso
      if (processed % 5 === 0) {
        console.log(`Procesados ${processed}/${documents.length} documentos`);
      }
      
    } catch (error) {
      results.push({
        sourceDocId: sourceDoc.id,
        success: false,
        error: error.message
      });
    }
  }
  
  return {
    totalDocuments: documents.length,
    processed,
    results,
    completedAt: new Date().toISOString()
  };
}

/**
 * Valida la calidad de las traducciones
 */
async function validateTranslationQuality(params: {
  sourceDoc: any;
  translatedDocs: any[];
  supabaseUrl: string;
  serviceRoleKey: string;
}) {
  const { sourceDoc, translatedDocs, supabaseUrl, serviceRoleKey } = params;
  
  const validationResults = {};
  
  for (const translatedDoc of translatedDocs) {
    const validation = await performQualityValidation({
      sourceDoc,
      translatedDoc,
      supabaseUrl,
      serviceRoleKey
    });
    
    validationResults[translatedDoc.language] = validation;
  }
  
  return {
    sourceDoc,
    validationResults,
    validatedAt: new Date().toISOString()
  };
}

/**
 * Extrae contenido traducible del documento
 */
function extractTranslatableContent(doc: any) {
  const content = doc.content || doc.body || doc.text || {};
  
  if (typeof content === 'string') {
    return { main: content };
  }
  
  if (typeof content === 'object') {
    const extractable: any = {};
    
    for (const [key, value] of Object.entries(content)) {
      if (typeof value === 'string' && value.trim()) {
        extractable[key] = value;
      } else if (typeof value === 'object' && value !== null) {
        extractable[key] = extractTranslatableContent(value);
      }
    }
    
    return extractable;
  }
  
  return { main: String(content) };
}

/**
 * Traduce texto usando la API de traducción
 */
async function translateText(params: {
  text: string;
  sourceLang: string;
  targetLang: string;
  translateApiUrl: string;
  serviceRoleKey: string;
}) {
  const { text, sourceLang, targetLang, translateApiUrl, serviceRoleKey } = params;
  
  const response = await fetch(translateApiUrl, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${serviceRoleKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      text,
      sourceLanguage: sourceLang,
      targetLanguage: targetLang,
      provider: 'google',
      useCache: true
    })
  });
  
  if (!response.ok) {
    throw new Error(`Error en traducción: ${response.statusText}`);
  }
  
  const result = await response.json();
  
  if (!result.success) {
    throw new Error(`Error en traducción: ${result.error?.message || 'Error desconocido'}`);
  }
  
  return result.data;
}

/**
 * Guarda documento en base de datos
 */
async function saveDocument(params: {
  doc: any;
  supabaseUrl: string;
  serviceRoleKey: string;
}) {
  const { doc, supabaseUrl, serviceRoleKey } = params;
  
  const response = await fetch(`${supabaseUrl}/rest/v1/documentation_translations`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${serviceRoleKey}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=representation'
    },
    body: JSON.stringify(doc)
  });
  
  if (!response.ok) {
    throw new Error(`Error guardando documento: ${response.statusText}`);
  }
  
  const result = await response.json();
  return result[0];
}

/**
 * Obtiene traducciones existentes
 */
async function getExistingTranslations(params: {
  sourceDocId: string;
  targetLanguages: string[];
  supabaseUrl: string;
  serviceRoleKey: string;
}) {
  const { sourceDocId, targetLanguages, supabaseUrl, serviceRoleKey } = params;
  
  const languagesFilter = targetLanguages.map(lang => `language.eq.${lang}`).join(',');
  
  const response = await fetch(
    `${supabaseUrl}/rest/v1/documentation_translations?original_doc_id=eq.${sourceDocId}&or=(${languagesFilter})`,
    {
      headers: {
        'Authorization': `Bearer ${serviceRoleKey}`,
        'Accept': 'application/json'
      }
    }
  );
  
  if (!response.ok) {
    throw new Error(`Error obteniendo traducciones: ${response.statusText}`);
  }
  
  const result = await response.json();
  
  // Organizar por idioma
  const organized: any = {};
  for (const doc of result) {
    organized[doc.language] = doc;
  }
  
  return organized;
}

/**
 * Detecta cambios en el contenido
 */
function detectContentChanges(sourceDoc: any, existingDoc: any) {
  // Implementación simplificada - comparar timestamps y hash básico
  return sourceDoc.updatedAt !== existingDoc.sourceUpdatedAt;
}

/**
 * Actualiza traducción existente
 */
async function updateTranslation(params: {
  sourceDoc: any;
  existingDoc: any;
  translateApiUrl: string;
  supabaseUrl: string;
  serviceRoleKey: string;
}) {
  const { sourceDoc, existingDoc, translateApiUrl, supabaseUrl, serviceRoleKey } = params;
  
  // Extraer contenido que ha cambiado
  const newContent = extractTranslatableContent(sourceDoc);
  const existingContent = extractTranslatableContent(existingDoc.content);
  
  const updates: any = {};
  
  // Comparar y traducir solo contenido cambiado
  for (const [key, newValue] of Object.entries(newContent)) {
    if (existingContent[key] !== newValue) {
      const translation = await translateText({
        text: newValue as string,
        sourceLang: sourceDoc.language || 'es',
        targetLang: existingDoc.language,
        translateApiUrl,
        serviceRoleKey
      });
      updates[key] = translation.translatedText;
    }
  }
  
  // Aplicar actualizaciones
  if (Object.keys(updates).length > 0) {
    const updatedContent = { ...existingDoc.content, ...updates };
    
    const response = await fetch(
      `${supabaseUrl}/rest/v1/documentation_translations?id=eq.${existingDoc.id}`,
      {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${serviceRoleKey}`,
          'Content-Type': 'application/json',
          'Prefer': 'return=representation'
        },
        body: JSON.stringify({
          content: updatedContent,
          updatedAt: new Date().toISOString(),
          sourceUpdatedAt: sourceDoc.updatedAt
        })
      }
    );
    
    if (!response.ok) {
      throw new Error(`Error actualizando traducción: ${response.statusText}`);
    }
    
    const result = await response.json();
    return result[0];
  }
  
  return existingDoc;
}

/**
 * Realiza validación de calidad
 */
async function performQualityValidation(params: {
  sourceDoc: any;
  translatedDoc: any;
  supabaseUrl: string;
  serviceRoleKey: string;
}) {
  const { sourceDoc, translatedDoc, supabaseUrl, serviceRoleKey } = params;
  
  // Obtener métricas de calidad desde el cache de traducción
  const sourceContent = extractTranslatableContent(sourceDoc.content);
  const translatedContent = extractTranslatableContent(translatedDoc.content);
  
  const qualityMetrics: any = {};
  let totalScore = 0;
  let validMetrics = 0;
  
  // Calcular calidad para cada sección
  for (const [key, sourceText] of Object.entries(sourceContent)) {
    const translatedText = translatedContent[key];
    
    if (typeof sourceText === 'string' && typeof translatedText === 'string') {
      // En una implementación real, esto consultaría las métricas guardadas
      // Por ahora, calculamos una puntuación básica
      const score = calculateBasicQualityScore(sourceText, translatedText);
      qualityMetrics[key] = {
        score,
        wordCount: sourceText.split(' ').length,
        translatedWordCount: translatedText.split(' ').length,
        coverage: Math.min(1, translatedText.length / sourceText.length)
      };
      
      totalScore += score;
      validMetrics++;
    }
  }
  
  const overallScore = validMetrics > 0 ? totalScore / validMetrics : 0;
  
  return {
    overallScore,
    sectionScores: qualityMetrics,
    needsReview: overallScore < 0.7,
    validatedAt: new Date().toISOString()
  };
}

/**
 * Calcula puntuación básica de calidad
 */
function calculateBasicQualityScore(source: string, translated: string): number {
  // Implementación básica - en producción sería más sofisticada
  if (!translated || !source) return 0;
  
  const lengthRatio = Math.min(1, translated.length / source.length);
  const sourceWords = source.split(' ').length;
  const translatedWords = translated.split(' ').length;
  const wordRatio = Math.min(1, translatedWords / sourceWords);
  
  return (lengthRatio + wordRatio) / 2;
}