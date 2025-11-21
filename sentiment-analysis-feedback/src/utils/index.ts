import { SentimentResult } from '@/types';

// Cache for sentiment results
class SentimentCache {
  private cache = new Map<string, { result: SentimentResult; timestamp: number }>();
  private readonly maxAge = 24 * 60 * 60 * 1000; // 24 hours
  private readonly maxSize = 1000;

  private generateKey(text: string, language?: string): string {
    const normalizedText = text.trim().toLowerCase().substring(0, 100);
    return `${language || 'auto'}:${normalizedText}`;
  }

  get(text: string, language?: string): SentimentResult | null {
    const key = this.generateKey(text, language);
    const cached = this.cache.get(key);
    
    if (!cached) return null;
    
    if (Date.now() - cached.timestamp > this.maxAge) {
      this.cache.delete(key);
      return null;
    }
    
    return cached.result;
  }

  set(text: string, result: SentimentResult, language?: string): void {
    if (this.cache.size >= this.maxSize) {
      // Remove oldest entry
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
    }

    const key = this.generateKey(text, language);
    this.cache.set(key, { result, timestamp: Date.now() });
  }

  clear(): void {
    this.cache.clear();
  }

  getStats(): { size: number; hitRate: number } {
    return {
      size: this.cache.size,
      hitRate: 0 // Would need to track hits in real implementation
    };
  }
}

// Performance monitoring
class PerformanceMonitor {
  private metrics = new Map<string, number[]>();

  startTimer(operation: string): () => void {
    const start = performance.now();
    return () => {
      const duration = performance.now() - start;
      this.recordMetric(operation, duration);
    };
  }

  recordMetric(operation: string, value: number): void {
    if (!this.metrics.has(operation)) {
      this.metrics.set(operation, []);
    }
    
    const values = this.metrics.get(operation)!;
    values.push(value);
    
    // Keep only last 100 measurements
    if (values.length > 100) {
      values.shift();
    }
  }

  getAverageMetric(operation: string): number {
    const values = this.metrics.get(operation);
    if (!values || values.length === 0) return 0;
    
    return values.reduce((sum, val) => sum + val, 0) / values.length;
  }

  getAllMetrics(): Record<string, { average: number; count: number; min: number; max: number }> {
    const result: Record<string, { average: number; count: number; min: number; max: number }> = {};
    
    for (const [operation, values] of this.metrics.entries()) {
      if (values.length === 0) continue;
      
      result[operation] = {
        average: values.reduce((sum, val) => sum + val, 0) / values.length,
        count: values.length,
        min: Math.min(...values),
        max: Math.max(...values)
      };
    }
    
    return result;
  }
}

// Rate limiting
class RateLimiter {
  private limits = new Map<string, { count: number; resetTime: number }>();

  constructor(
    private requests: number = 100,
    private window: number = 60000 // 1 minute
  ) {}

  isAllowed(key: string): boolean {
    const now = Date.now();
    const limit = this.limits.get(key);
    
    if (!limit || now > limit.resetTime) {
      this.limits.set(key, { count: 1, resetTime: now + this.window });
      return true;
    }
    
    if (limit.count >= this.requests) {
      return false;
    }
    
    limit.count++;
    return true;
  }

  getRemainingRequests(key: string): number {
    const limit = this.limits.get(key);
    if (!limit) return this.requests;
    
    return Math.max(0, this.requests - limit.count);
  }

  getResetTime(key: string): number {
    const limit = this.limits.get(key);
    return limit ? limit.resetTime : Date.now();
  }
}

// Data validation utilities
export class ValidationUtils {
  static isValidText(text: string): boolean {
    return typeof text === 'string' && text.trim().length > 0 && text.length <= 10000;
  }

  static isValidLanguage(language: string): boolean {
    const supported = ['auto', 'es', 'en', 'fr', 'de', 'it', 'pt'];
    return supported.includes(language);
  }

  static sanitizeText(text: string): string {
    return text
      .trim()
      .replace(/\s+/g, ' ')
      .substring(0, 10000);
  }

  static validateSentimentResult(result: any): result is SentimentResult {
    return (
      result &&
      typeof result.sentiment === 'number' &&
      result.sentiment >= -1 &&
      result.sentiment <= 1 &&
      typeof result.emotion === 'string' &&
      typeof result.confidence === 'number' &&
      result.confidence >= 0 &&
      result.confidence <= 1 &&
      typeof result.satisfaction === 'number' &&
      result.satisfaction >= 1 &&
      result.satisfaction <= 10
    );
  }
}

// Language detection utilities
export class LanguageUtils {
  private static patterns = {
    es: /[ñáéíóúü]/i,
    en: /\b(the|and|or|but|in|on|at|to|for|of|with|by|from|up|about|into|over|after)\b/i,
    fr: /[àâçéèêëîïôûùüÿ]/i,
    de: /[äöüß]/i,
    it: /[àèéìíîòóùú]/i,
    pt: /[ãõç]/i
  };

  static detectLanguage(text: string): string {
    for (const [lang, pattern] of Object.entries(this.patterns)) {
      if (pattern.test(text)) {
        return lang;
      }
    }
    return 'en'; // Default
  }

  static getLanguageName(code: string): string {
    const names = {
      es: 'Español',
      en: 'English',
      fr: 'Français',
      de: 'Deutsch',
      it: 'Italiano',
      pt: 'Português'
    };
    return names[code] || code.toUpperCase();
  }

  static getLanguageFlag(code: string): string {
    const flags = {
      es: '🇪🇸',
      en: '🇺🇸',
      fr: '🇫🇷',
      de: '🇩🇪',
      it: '🇮🇹',
      pt: '🇵🇹'
    };
    return flags[code] || '🌐';
  }
}

// Date and time utilities
export class DateUtils {
  static formatTimeAgo(date: string | Date): string {
    const now = new Date();
    const target = new Date(date);
    const diffInMs = now.getTime() - target.getTime();
    const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Hace un momento';
    if (diffInMinutes < 60) return `Hace ${diffInMinutes} min`;
    if (diffInMinutes < 1440) return `Hace ${Math.floor(diffInMinutes / 60)} h`;
    return `Hace ${Math.floor(diffInMinutes / 1440)} d`;
  }

  static getStartOfPeriod(period: string, date: Date = new Date()): Date {
    switch (period) {
      case 'hour':
        return new Date(date.getFullYear(), date.getMonth(), date.getDate(), date.getHours());
      case 'day':
        return new Date(date.getFullYear(), date.getMonth(), date.getDate());
      case 'week':
        const weekStart = new Date(date);
        weekStart.setDate(date.getDate() - date.getDay());
        return weekStart;
      case 'month':
        return new Date(date.getFullYear(), date.getMonth(), 1);
      default:
        return new Date(date.getFullYear(), date.getMonth(), date.getDate());
    }
  }

  static addPeriod(date: Date, period: string, amount: number = 1): Date {
    const result = new Date(date);
    
    switch (period) {
      case 'hour':
        result.setHours(result.getHours() + amount);
        break;
      case 'day':
        result.setDate(result.getDate() + amount);
        break;
      case 'week':
        result.setDate(result.getDate() + (amount * 7));
        break;
      case 'month':
        result.setMonth(result.getMonth() + amount);
        break;
    }
    
    return result;
  }
}

// Color utilities for charts and UI
export class ColorUtils {
  static getSentimentColor(sentiment: number): string {
    if (sentiment > 0.2) return '#10b981'; // green
    if (sentiment < -0.2) return '#ef4444'; // red
    return '#6b7280'; // gray
  }

  static getEmotionColor(emotion: string): string {
    const colors = {
      joy: '#fbbf24',
      sadness: '#3b82f6',
      anger: '#ef4444',
      fear: '#8b5cf6',
      disgust: '#f97316',
      surprise: '#06b6d4',
      neutral: '#6b7280'
    };
    return colors[emotion] || '#6b7280';
  }

  static getUrgencyColor(urgency: string): string {
    const colors = {
      critical: '#dc2626',
      high: '#ea580c',
      medium: '#d97706',
      low: '#6b7280'
    };
    return colors[urgency] || '#6b7280';
  }

  static getSeverityColor(severity: string): string {
    const colors = {
      critical: 'bg-red-500',
      high: 'bg-orange-500',
      medium: 'bg-yellow-500',
      low: 'bg-gray-500'
    };
    return colors[severity] || 'bg-gray-500';
  }
}

// Local storage utilities
export class StorageUtils {
  static setItem(key: string, value: any): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error('Error saving to localStorage:', error);
    }
  }

  static getItem<T>(key: string): T | null {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : null;
    } catch (error) {
      console.error('Error reading from localStorage:', error);
      return null;
    }
  }

  static removeItem(key: string): void {
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.error('Error removing from localStorage:', error);
    }
  }

  static clear(): void {
    try {
      localStorage.clear();
    } catch (error) {
      console.error('Error clearing localStorage:', error);
    }
  }
}

// Export singletons
export const sentimentCache = new SentimentCache();
export const performanceMonitor = new PerformanceMonitor();
export const rateLimiter = new RateLimiter();