import { 
  SentimentResult, 
  AnalysisRequest, 
  BatchAnalysisRequest, 
  EmotionType, 
  UrgencyLevel,
  LanguageConfig 
} from '@/types';
import { v4 as uuidv4 } from 'uuid';

// Configuración de idiomas soportados
const SUPPORTED_LANGUAGES: LanguageConfig[] = [
  { code: 'es', name: 'Español', nativeName: 'Español', sentimentModel: 'xlm-roberta-spanish', confidence: 0.92, enabled: true },
  { code: 'en', name: 'English', nativeName: 'English', sentimentModel: 'xlm-roberta-english', confidence: 0.95, enabled: true },
  { code: 'fr', name: 'French', nativeName: 'Français', sentimentModel: 'xlm-roberta-french', confidence: 0.91, enabled: true },
  { code: 'de', name: 'German', nativeName: 'Deutsch', sentimentModel: 'xlm-roberta-german', confidence: 0.89, enabled: true },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', sentimentModel: 'xlm-roberta-italian', confidence: 0.88, enabled: true },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', sentimentModel: 'xlm-roberta-portuguese', confidence: 0.90, enabled: true },
];

// Diccionario de emociones por idioma
const EMOTION_TRANSLATIONS = {
  es: {
    joy: 'alegría', sadness: 'tristeza', anger: 'ira', fear: 'miedo',
    disgust: 'disgusto', surprise: 'sorpresa', neutral: 'neutral'
  },
  en: {
    joy: 'joy', sadness: 'sadness', anger: 'anger', fear: 'fear',
    disgust: 'disgust', surprise: 'surprise', neutral: 'neutral'
  },
  fr: {
    joy: 'joie', sadness: 'tristesse', anger: 'colère', fear: 'peur',
    disgust: 'dégoût', surprise: 'surprise', neutral: 'neutral'
  },
  de: {
    joy: 'Freude', sadness: 'Traurigkeit', anger: 'Wut', fear: 'Angst',
    disgust: 'Ekel', surprise: 'Überraschung', neutral: 'neutral'
  },
  it: {
    joy: 'gioia', sadness: 'tristezza', anger: 'rabbia', fear: 'paura',
    disgust: 'disgusto', surprise: 'sorpresa', neutral: 'neutrale'
  },
  pt: {
    joy: 'alegria', sadness: 'tristeza', anger: 'raiva', fear: 'medo',
    disgust: 'nojo', surprise: 'surpresa', neutral: 'neutro'
  }
};

// Palabras clave de urgencia por idioma
const URGENCY_KEYWORDS = {
  es: ['urgente', 'crítico', 'inmediato', 'rápido', 'problema serio'],
  en: ['urgent', 'critical', 'immediate', 'quick', 'serious problem'],
  fr: ['urgent', 'critique', 'immédiat', 'rapide', 'problème grave'],
  de: ['dringend', 'kritisch', 'sofort', 'schnell', 'schwerwiegendes Problem'],
  it: ['urgente', 'critico', 'immediato', 'rapido', 'problema serio'],
  pt: ['urgente', 'crítico', 'imediato', 'rápido', 'problema sério']
};

class SentimentAnalysisService {
  private cache = new Map<string, SentimentResult>();
  private modelCache = new Map<string, any>();
  
  /**
   * Detecta automáticamente el idioma del texto
   */
  async detectLanguage(text: string): Promise<string> {
    // Implementación simplificada de detección de idioma
    // En producción se usaría una librería especializada
    const spanishPatterns = /[ñáéíóúü]/i;
    const englishPatterns = /\b(the|and|or|but|in|on|at|to|for|of|with|by|from|up|about|into|over|after)\b/i;
    const frenchPatterns = /[àâçéèêëîïôûùüÿ]/i;
    const germanPatterns = /[äöüß]/i;
    const italianPatterns = /[àèéìíîòóùú]/i;
    const portuguesePatterns = /[ãõç]/i;

    if (spanishPatterns.test(text)) return 'es';
    if (frenchPatterns.test(text)) return 'fr';
    if (germanPatterns.test(text)) return 'de';
    if (italianPatterns.test(text)) return 'it';
    if (portuguesePatterns.test(text)) return 'pt';
    if (englishPatterns.test(text)) return 'en';
    
    return 'en'; // Default
  }

  /**
   * Analiza el sentimiento de un texto individual
   */
  async analyzeSentiment(request: AnalysisRequest): Promise<SentimentResult> {
    const { text, language, options } = request;
    
    // Verificar cache
    const cacheKey = `${language || await this.detectLanguage(text)}:${text.substring(0, 100)}`;
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    const detectedLanguage = language || await this.detectLanguage(text);
    const langConfig = SUPPORTED_LANGUAGES.find(l => l.code === detectedLanguage);
    
    if (!langConfig || !langConfig.enabled) {
      throw new Error(`Idioma no soportado: ${detectedLanguage}`);
    }

    // Simulación de análisis con transformers
    const result = await this.performNLPAnalysis(text, detectedLanguage, options);

    // Cache del resultado
    const cacheKeyFull = `${detectedLanguage}:${text.substring(0, 100)}`;
    this.cache.set(cacheKeyFull, result);

    return result;
  }

  /**
   * Analiza múltiples textos en lote
   */
  async batchAnalyze(request: BatchAnalysisRequest): Promise<SentimentResult[]> {
    const { texts, languages, options } = request;
    const detectedLanguages = languages || await Promise.all(
      texts.map(text => this.detectLanguage(text))
    );

    // Procesar en lotes para optimizar rendimiento
    const batchSize = 10;
    const results: SentimentResult[] = [];

    for (let i = 0; i < texts.length; i += batchSize) {
      const batch = texts.slice(i, i + batchSize);
      const batchLanguages = detectedLanguages.slice(i, i + batchSize);
      
      const batchPromises = batch.map((text, j) => 
        this.analyzeSentiment({
          text,
          language: batchLanguages[j],
          options
        })
      );

      const batchResults = await Promise.all(batchPromises);
      results.push(...batchResults);
    }

    return results;
  }

  /**
   * Realiza el análisis NLP usando transformers
   */
  private async performNLPAnalysis(
    text: string, 
    language: string, 
    options?: any
  ): Promise<SentimentResult> {
    // Simulación de análisis NLP
    // En producción aquí iría la lógica real con transformers
    
    const normalizedText = text.toLowerCase().trim();
    const wordCount = normalizedText.split(/\s+/).length;
    
    // Análisis básico de sentimiento
    let sentiment = 0;
    const emotionScores = new Map<EmotionType, number>();
    
    // Palabras positivas básicas
    const positiveWords = this.getPositiveWords(language);
    const negativeWords = this.getNegativeWords(language);
    const intenseWords = this.getIntenseWords(language);
    
    let positiveScore = 0;
    let negativeScore = 0;
    let intenseScore = 0;
    
    // Contar palabras positivas y negativas
    for (const word of positiveWords) {
      if (normalizedText.includes(word)) positiveScore++;
    }
    
    for (const word of negativeWords) {
      if (normalizedText.includes(word)) negativeScore++;
    }
    
    for (const word of intenseWords) {
      if (normalizedText.includes(word)) intenseScore++;
    }
    
    // Calcular sentimiento final
    const baseScore = (positiveScore - negativeScore) / Math.max(wordCount / 5, 1);
    const intensityMultiplier = 1 + (intenseScore * 0.3);
    sentiment = Math.max(-1, Math.min(1, baseScore * intensityMultiplier));
    
    // Determinar emoción principal
    const primaryEmotion = this.determinePrimaryEmotion(sentiment, normalizedText, language);
    
    // Calcular confianza
    const confidence = Math.min(0.95, 0.7 + (wordCount * 0.02));
    
    // Calcular satisfacción (1-10)
    const satisfaction = Math.max(1, Math.min(10, 5 + (sentiment * 4)));
    
    // Extraer frases clave
    const keyPhrases = this.extractKeyPhrases(normalizedText, language);
    
    // Evaluar urgencia
    const urgency = this.assessUrgency(normalizedText, language, sentiment);

    const result: SentimentResult = {
      sentiment: Math.round(sentiment * 100) / 100,
      emotion: primaryEmotion,
      confidence: Math.round(confidence * 100) / 100,
      satisfaction: Math.round(satisfaction * 10) / 10,
      language,
      keyPhrases,
      urgency,
      processedAt: new Date().toISOString(),
    };

    return result;
  }

  /**
   * Obtiene palabras positivas por idioma
   */
  private getPositiveWords(language: string): string[] {
    const positiveDict = {
      es: ['excelente', 'bueno', 'genial', 'fantástico', 'perfecto', 'amor', 'encanta', 'feliz', 'satisfecho'],
      en: ['excellent', 'good', 'great', 'fantastic', 'perfect', 'love', 'amazing', 'happy', 'satisfied'],
      fr: ['excellent', 'bon', 'génial', 'fantastique', 'parfait', 'amour', 'incroyable', 'heureux', 'satisfait'],
      de: ['ausgezeichnet', 'gut', 'toll', 'fantastisch', 'perfekt', 'liebe', 'toll', 'glücklich', 'zufrieden'],
      it: ['eccellente', 'buono', 'ottimo', 'fantastico', 'perfetto', 'amore', 'incredibile', 'felice', 'soddisfatto'],
      pt: ['excelente', 'bom', 'ótimo', 'fantástico', 'perfeito', 'amor', 'incrível', 'feliz', 'satisfeito']
    };
    
    return positiveDict[language] || positiveDict.en;
  }

  /**
   * Obtiene palabras negativas por idioma
   */
  private getNegativeWords(language: string): string[] {
    const negativeDict = {
      es: ['malo', 'terrible', 'horrible', 'odio', 'molesto', 'frustrado', 'decepcionado', 'problema'],
      en: ['bad', 'terrible', 'horrible', 'hate', 'annoyed', 'frustrated', 'disappointed', 'problem'],
      fr: ['mauvais', 'terrible', 'horrible', 'déteste', 'ennuyé', 'frustré', 'déçu', 'problème'],
      de: ['schlecht', 'schrecklich', 'furchtbar', 'hasse', 'verärgert', 'frustriert', 'enttäuscht', 'Problem'],
      it: ['cattivo', 'terribile', 'orribile', 'odio', 'annoyed', 'frustrato', 'deluso', 'problema'],
      pt: ['ruim', 'terrível', 'horrível', 'ódio', 'irritado', 'frustrado', 'decepcionado', 'problema']
    };
    
    return negativeDict[language] || negativeDict.en;
  }

  /**
   * Obtiene palabras intensificadoras por idioma
   */
  private getIntenseWords(language: string): string[] {
    const intenseDict = {
      es: ['muy', 'extremadamente', 'totalmente', 'completamente', 'súper'],
      en: ['very', 'extremely', 'totally', 'completely', 'super'],
      fr: ['très', 'extrêmement', 'totalement', 'complètement', 'super'],
      de: ['sehr', 'äußerst', 'total', 'völlig', 'super'],
      it: ['molto', 'estremamente', 'totalmente', 'completamente', 'super'],
      pt: ['muito', 'extremamente', 'totalmente', 'completamente', 'super']
    };
    
    return intenseDict[language] || intenseDict.en;
  }

  /**
   * Determina la emoción principal basada en el sentiment y contexto
   */
  private determinePrimaryEmotion(sentiment: number, text: string, language: string): EmotionType {
    if (sentiment > 0.6) return 'joy';
    if (sentiment < -0.6) {
      // Diferenciar entre ira, tristeza y miedo
      if (text.includes('miedo') || text.includes('terror') || text.includes('scared')) return 'fear';
      if (text.includes('odio') || text.includes('ira') || text.includes('angry')) return 'anger';
      return 'sadness';
    }
    if (sentiment < -0.3) return 'disgust';
    if (sentiment > 0.3) return 'joy';
    return 'neutral';
  }

  /**
   * Extrae frases clave del texto
   */
  private extractKeyPhrases(text: string, language: string): string[] {
    // Implementación simplificada - en producción usaría NLP avanzado
    const phrases: string[] = [];
    const words = text.split(/\s+/);
    
    // Buscar frases de 2-3 palabras que contengan emociones o evaluativos
    for (let i = 0; i < words.length - 1; i++) {
      const phrase = words.slice(i, i + 3).join(' ');
      if (phrase.length > 5 && phrase.length < 50) {
        phrases.push(phrase);
      }
    }
    
    return phrases.slice(0, 5); // Máximo 5 frases clave
  }

  /**
   * Evalúa el nivel de urgencia del feedback
   */
  private assessUrgency(text: string, language: string, sentiment: number): UrgencyLevel {
    const urgencyKeywords = URGENCY_KEYWORDS[language] || URGENCY_KEYWORDS.en;
    
    // Verificar palabras de urgencia
    const hasUrgencyWords = urgencyKeywords.some(keyword => text.includes(keyword));
    
    // Verificar sentimiento muy negativo
    const hasStrongNegative = sentiment < -0.8;
    
    // Verificar signos de exclamación (indica intensidad)
    const exclamationCount = (text.match(/!/g) || []).length;
    const hasExclamations = exclamationCount > 2;
    
    if (hasUrgencyWords && hasStrongNegative) return 'critical';
    if (hasUrgencyWords || hasStrongNegative || hasExclamations) return 'high';
    if (sentiment < -0.5) return 'medium';
    return 'low';
  }

  /**
   * Obtiene la configuración de idiomas soportados
   */
  getSupportedLanguages(): LanguageConfig[] {
    return SUPPORTED_LANGUAGES;
  }

  /**
   * Limpia la caché
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * Obtiene estadísticas de la caché
   */
  getCacheStats(): { size: number; hitRate: number } {
    return {
      size: this.cache.size,
      hitRate: 0 // Se calcularía con métricas reales
    };
  }
}

export const sentimentService = new SentimentAnalysisService();