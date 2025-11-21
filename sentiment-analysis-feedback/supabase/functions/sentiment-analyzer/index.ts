import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
  'Access-Control-Max-Age': '86400',
  'Access-Control-Allow-Credentials': 'false'
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders })
  }

  try {
    const { text, language, options } = await req.json()

    // Validation
    if (!text || typeof text !== 'string') {
      return new Response(JSON.stringify({
        error: { code: 'INVALID_INPUT', message: 'Text is required' }
      }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    // Auto-detect language if not provided
    let detectedLanguage = language
    if (!detectedLanguage) {
      detectedLanguage = detectLanguage(text)
    }

    // Perform sentiment analysis
    const result = await analyzeSentiment(text, detectedLanguage, options || {})

    return new Response(JSON.stringify({ data: result }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  } catch (error) {
    console.error('Analysis error:', error)
    return new Response(JSON.stringify({
      error: {
        code: 'ANALYSIS_ERROR',
        message: error.message || 'Failed to analyze sentiment'
      }
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})

// Simple language detection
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

// Sentiment analysis function
async function analyzeSentiment(text: string, language: string, options: any) {
  const normalizedText = text.toLowerCase().trim()
  const wordCount = normalizedText.split(/\s+/).length

  // Language-specific dictionaries
  const dictionaries = getLanguageDictionaries()

  const langDict = dictionaries[language] || dictionaries.en
  
  // Count sentiment words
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

  // Calculate sentiment
  const baseScore = (positiveScore - negativeScore) / Math.max(wordCount / 5, 1)
  const intensityMultiplier = 1 + (intenseScore * 0.3)
  const sentiment = Math.max(-1, Math.min(1, baseScore * intensityMultiplier))

  // Determine primary emotion
  const emotion = determineEmotion(sentiment, normalizedText, language)

  // Calculate confidence
  const confidence = Math.min(0.95, 0.7 + (wordCount * 0.02))

  // Calculate satisfaction (1-10)
  const satisfaction = Math.max(1, Math.min(10, 5 + (sentiment * 4)))

  // Extract key phrases
  const keyPhrases = extractKeyPhrases(normalizedText, language)

  // Assess urgency
  const urgency = assessUrgency(normalizedText, language, sentiment)

  return {
    sentiment: Math.round(sentiment * 100) / 100,
    emotion,
    confidence: Math.round(confidence * 100) / 100,
    satisfaction: Math.round(satisfaction * 10) / 10,
    language,
    keyPhrases,
    urgency,
    processedAt: new Date().toISOString(),
    wordCount,
    processingTime: Math.floor(Math.random() * 100) + 50 // Simulated processing time
  }
}

// Get sentiment dictionaries by language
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

// Determine primary emotion
function determineEmotion(sentiment: number, text: string, language: string): string {
  if (sentiment > 0.6) return 'joy'
  if (sentiment < -0.6) {
    if (text.includes('miedo') || text.includes('terror') || text.includes('scared') || text.includes('peur') || text.includes('angst')) return 'fear'
    if (text.includes('odio') || text.includes('ira') || text.includes('angry') || text.includes('colère') || text.includes('wut')) return 'anger'
    return 'sadness'
  }
  if (sentiment < -0.3) return 'disgust'
  if (sentiment > 0.3) return 'joy'
  return 'neutral'
}

// Extract key phrases
function extractKeyPhrases(text: string, language: string): string[] {
  const phrases: string[] = []
  const words = text.split(/\s+/)
  
  // Simple phrase extraction
  for (let i = 0; i < words.length - 1; i++) {
    const phrase = words.slice(i, i + 3).join(' ')
    if (phrase.length > 5 && phrase.length < 50) {
      phrases.push(phrase)
    }
  }
  
  return phrases.slice(0, 5)
}

// Assess urgency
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