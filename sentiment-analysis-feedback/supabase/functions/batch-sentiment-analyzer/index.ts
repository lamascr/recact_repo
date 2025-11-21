import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
  'Access-Control-Max-Age': '86400',
  'Access-Control-Allow-Credentials': 'false'
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders })
  }

  try {
    const { texts, languages, options, batchSize } = await req.json()

    // Validation
    if (!texts || !Array.isArray(texts) || texts.length === 0) {
      return new Response(JSON.stringify({
        error: { code: 'INVALID_INPUT', message: 'Texts array is required' }
      }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    if (texts.length > 1000) {
      return new Response(JSON.stringify({
        error: { code: 'BATCH_TOO_LARGE', message: 'Maximum 1000 texts allowed per batch' }
      }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    // Determine processing parameters
    const effectiveBatchSize = batchSize || 10
    const detectedLanguages = languages || await Promise.all(
      texts.map(text => detectLanguage(text))
    )

    const startTime = Date.now()
    const results: any[] = []
    const errors: any[] = []

    // Process in batches
    for (let i = 0; i < texts.length; i += effectiveBatchSize) {
      const batch = texts.slice(i, i + effectiveBatchSize)
      const batchLanguages = detectedLanguages.slice(i, i + effectiveBatchSize)
      
      try {
        const batchPromises = batch.map(async (text, j) => {
          try {
            return await analyzeSentiment(text, batchLanguages[j], options || {})
          } catch (error) {
            return { error: error.message, textIndex: i + j }
          }
        })

        const batchResults = await Promise.all(batchPromises)
        results.push(...batchResults)
      } catch (batchError) {
        console.error(`Batch ${i / effectiveBatchSize + 1} failed:`, batchError)
        errors.push({
          batchIndex: i / effectiveBatchSize,
          error: batchError.message,
          texts: batch
        })
      }
    }

    const processingTime = Date.now() - startTime

    return new Response(JSON.stringify({
      data: {
        results,
        summary: {
          totalProcessed: texts.length,
          successful: results.filter(r => !r.error).length,
          failed: results.filter(r => r.error).length,
          processingTime,
          averageTimePerText: Math.round(processingTime / texts.length),
          errors
        }
      }
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  } catch (error) {
    console.error('Batch analysis error:', error)
    return new Response(JSON.stringify({
      error: {
        code: 'BATCH_ANALYSIS_ERROR',
        message: error.message || 'Failed to perform batch analysis'
      }
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})

// Language detection function
function detectLanguage(text: string): string {
  const spanishPatterns = /[ñáéíóúü]/i
  const englishPatterns = /\b(the|and|or|but|in|on|at|to|for|of|with|by|from|up|about|into|over|after)\b/i
  const frenchPatterns = /[àâçéèêëîïôûùüÿ]/i
  const germanPatterns = /[äöüß]/i
  const italianPatterns = /[àèéìíîòóùú]/i
  const portuguesePatterns = /[ãõç]/i

  if (spanishPatterns.test(text)) return 'es'
  if (frenchPatterns.test(text)) return 'fr'
  if (germanPatterns.test(text)) return 'de'
  if (italianPatterns.test(text)) return 'it'
  if (portuguesePatterns.test(text)) return 'pt'
  if (englishPatterns.test(text)) return 'en'
  
  return 'en' // Default
}

// Sentiment analysis function (same as individual analyzer)
async function analyzeSentiment(text: string, language: string, options: any) {
  const normalizedText = text.toLowerCase().trim()
  const wordCount = normalizedText.split(/\s+/).length

  const dictionaries = getLanguageDictionaries()
  const langDict = dictionaries[language] || dictionaries.en
  
  let positiveScore = 0
  let negativeScore = 0
  let intenseScore = 0

  for (const word of langDict.positive) {
    if (normalizedText.includes(word)) positiveScore++
  }

  for (const word of langDict.negative) {
    if (normalizedText.includes(word)) negativeScore++
  }

  for (const word of langDict.intense) {
    if (normalizedText.includes(word)) intenseScore++
  }

  const baseScore = (positiveScore - negativeScore) / Math.max(wordCount / 5, 1)
  const intensityMultiplier = 1 + (intenseScore * 0.3)
  const sentiment = Math.max(-1, Math.min(1, baseScore * intensityMultiplier))

  const emotion = determineEmotion(sentiment, normalizedText, language)
  const confidence = Math.min(0.95, 0.7 + (wordCount * 0.02))
  const satisfaction = Math.max(1, Math.min(10, 5 + (sentiment * 4)))
  const keyPhrases = options?.includeKeyPhrases ? extractKeyPhrases(normalizedText, language) : []
  const urgency = options?.includeUrgency ? assessUrgency(normalizedText, language, sentiment) : 'low'

  return {
    sentiment: Math.round(sentiment * 100) / 100,
    emotion,
    confidence: Math.round(confidence * 100) / 100,
    satisfaction: Math.round(satisfaction * 10) / 10,
    language,
    keyPhrases,
    urgency,
    processedAt: new Date().toISOString(),
    wordCount
  }
}

function getLanguageDictionaries() {
  return {
    es: {
      positive: ['excelente', 'bueno', 'genial', 'fantástico', 'perfecto', 'amor', 'encanta', 'feliz', 'satisfecho'],
      negative: ['malo', 'terrible', 'horrible', 'odio', 'molesto', 'frustrado', 'decepcionado', 'problema'],
      intense: ['muy', 'extremadamente', 'totalmente', 'completamente', 'súper']
    },
    en: {
      positive: ['excellent', 'good', 'great', 'fantastic', 'perfect', 'love', 'amazing', 'happy', 'satisfied'],
      negative: ['bad', 'terrible', 'horrible', 'hate', 'annoyed', 'frustrated', 'disappointed', 'problem'],
      intense: ['very', 'extremely', 'totally', 'completely', 'super']
    },
    fr: {
      positive: ['excellent', 'bon', 'génial', 'fantastique', 'parfait', 'amour', 'incroyable', 'heureux', 'satisfait'],
      negative: ['mauvais', 'terrible', 'horrible', 'déteste', 'ennuyé', 'frustré', 'déçu', 'problème'],
      intense: ['très', 'extrêmement', 'totalement', 'complètement', 'super']
    },
    de: {
      positive: ['ausgezeichnet', 'gut', 'toll', 'fantastisch', 'perfekt', 'liebe', 'toll', 'glücklich', 'zufrieden'],
      negative: ['schlecht', 'schrecklich', 'furchtbar', 'hasse', 'verärgert', 'frustriert', 'enttäuscht', 'problem'],
      intense: ['sehr', 'äußerst', 'total', 'völlig', 'super']
    },
    it: {
      positive: ['eccellente', 'buono', 'ottimo', 'fantastico', 'perfetto', 'amore', 'incredibile', 'felice', 'soddisfatto'],
      negative: ['cattivo', 'terribile', 'orribile', 'odio', 'annoyed', 'frustrato', 'deluso', 'problema'],
      intense: ['molto', 'estremamente', 'totalmente', 'completamente', 'super']
    },
    pt: {
      positive: ['excelente', 'bom', 'ótimo', 'fantástico', 'perfeito', 'amor', 'incrível', 'feliz', 'satisfeito'],
      negative: ['ruim', 'terrível', 'horrível', 'ódio', 'irritado', 'frustrado', 'decepcionado', 'problema'],
      intense: ['muito', 'extremamente', 'totalmente', 'completamente', 'super']
    }
  }
}

function determineEmotion(sentiment: number, text: string, language: string): string {
  if (sentiment > 0.6) return 'joy'
  if (sentiment < -0.6) {
    if (text.includes('miedo') || text.includes('terror') || text.includes('scared')) return 'fear'
    if (text.includes('odio') || text.includes('ira') || text.includes('angry')) return 'anger'
    return 'sadness'
  }
  if (sentiment < -0.3) return 'disgust'
  if (sentiment > 0.3) return 'joy'
  return 'neutral'
}

function extractKeyPhrases(text: string, language: string): string[] {
  const phrases: string[] = []
  const words = text.split(/\s+/)
  
  for (let i = 0; i < words.length - 1; i++) {
    const phrase = words.slice(i, i + 3).join(' ')
    if (phrase.length > 5 && phrase.length < 50) {
      phrases.push(phrase)
    }
  }
  
  return phrases.slice(0, 5)
}

function assessUrgency(text: string, language: string, sentiment: number): string {
  const urgencyKeywords = {
    es: ['urgente', 'crítico', 'inmediato', 'rápido', 'problema serio'],
    en: ['urgent', 'critical', 'immediate', 'quick', 'serious problem'],
    fr: ['urgent', 'critique', 'immédiat', 'rapide', 'problème grave'],
    de: ['dringend', 'kritisch', 'sofort', 'schnell', 'schwerwiegendes Problem'],
    it: ['urgente', 'critico', 'immediato', 'rapido', 'problema serio'],
    pt: ['urgente', 'crítico', 'imediato', 'rápido', 'problema sério']
  }

  const keywords = urgencyKeywords[language] || urgencyKeywords.en
  
  const hasUrgencyWords = keywords.some(keyword => text.includes(keyword))
  const hasStrongNegative = sentiment < -0.8
  const exclamationCount = (text.match(/!/g) || []).length
  const hasExclamations = exclamationCount > 2

  if (hasUrgencyWords && hasStrongNegative) return 'critical'
  if (hasUrgencyWords || hasStrongNegative || hasExclamations) return 'high'
  if (sentiment < -0.5) return 'medium'
  return 'low'
}