import { 
  SentimentTrends, 
  TrendData, 
  TrendSummary, 
  PeriodComparison,
  TimePeriod,
  EmotionType,
  DashboardMetrics
} from '@/types';
import { startOfHour, startOfDay, startOfWeek, startOfMonth, subDays, subWeeks, subMonths } from 'date-fns';

export class TrendsAnalysisService {
  
  /**
   * Obtiene tendencias de sentimientos en un período específico
   */
  async getSentimentTrends(period: TimePeriod): Promise<SentimentTrends> {
    const startDate = new Date(period.startDate);
    const endDate = new Date(period.endDate);
    
    // En producción esto vendría de la base de datos
    const rawData = await this.fetchHistoricalData(startDate, endDate);
    
    const data = this.groupAndAggregateData(rawData, period.granularity);
    const summary = this.calculateSummary(data);
    const comparisons = await this.calculateComparisons(data, period.granularity);
    
    return {
      period,
      data,
      summary,
      comparisons
    };
  }

  /**
   * Obtiene métricas del dashboard
   */
  async getDashboardMetrics(timeframe: '24h' | '7d' | '30d' | '90d' = '7d'): Promise<DashboardMetrics> {
    const endDate = new Date();
    const startDate = this.getStartDateForTimeframe(endDate, timeframe);
    
    const [rawData, alerts] = await Promise.all([
      this.fetchHistoricalData(startDate, endDate),
      this.fetchRecentAlerts()
    ]);
    
    const overview = this.calculateOverviewMetrics(rawData);
    const emotions = this.calculateEmotionDistribution(rawData);
    const languages = this.calculateLanguageDistribution(rawData);
    const recentAlerts = alerts.slice(0, 10);
    const topIssues = this.identifyTopIssues(rawData);
    
    return {
      overview,
      emotions,
      languages,
      recentAlerts,
      topIssues
    };
  }

  /**
   * Obtiene fecha de inicio para un período de tiempo específico
   */
  private getStartDateForTimeframe(endDate: Date, timeframe: string): Date {
    switch (timeframe) {
      case '24h':
        return subDays(endDate, 1);
      case '7d':
        return subDays(endDate, 7);
      case '30d':
        return subDays(endDate, 30);
      case '90d':
        return subDays(endDate, 90);
      default:
        return subDays(endDate, 7);
    }
  }

  /**
   * Simula la obtención de datos históricos de la base de datos
   */
  private async fetchHistoricalData(startDate: Date, endDate: Date): Promise<any[]> {
    // En producción esto sería una consulta real a Supabase
    const data: any[] = [];
    const currentDate = new Date(startDate);
    
    while (currentDate <= endDate) {
      // Simular múltiples entradas por día
      const entriesPerDay = Math.floor(Math.random() * 20) + 5;
      
      for (let i = 0; i < entriesPerDay; i++) {
        const entry = {
          timestamp: new Date(currentDate.getTime() + Math.random() * 24 * 60 * 60 * 1000),
          sentiment: (Math.random() - 0.5) * 2, // -1 a 1
          emotion: this.getRandomEmotion(),
          language: this.getRandomLanguage(),
          confidence: Math.random() * 0.4 + 0.6, // 0.6 a 1.0
          satisfaction: Math.random() * 4 + 6, // 6 a 10
          urgency: this.getRandomUrgency()
        };
        data.push(entry);
      }
      
      currentDate.setDate(currentDate.getDate() + 1);
    }
    
    return data;
  }

  /**
   * Agrupa y agrega datos por granularidad
   */
  private groupAndAggregateData(data: any[], granularity: string): TrendData[] {
    const grouped = new Map<string, any[]>();
    
    data.forEach(item => {
      const key = this.getTimeKey(item.timestamp, granularity);
      if (!grouped.has(key)) {
        grouped.set(key, []);
      }
      grouped.get(key)!.push(item);
    });
    
    const aggregated: TrendData[] = [];
    
    for (const [timeKey, items] of grouped.entries()) {
      const avgSentiment = items.reduce((sum, item) => sum + item.sentiment, 0) / items.length;
      const avgSatisfaction = items.reduce((sum, item) => sum + item.satisfaction, 0) / items.length;
      const emotions: Record<EmotionType, number> = {} as Record<EmotionType, number>;
      
      // Contar emociones
      items.forEach(item => {
        emotions[item.emotion] = (emotions[item.emotion] || 0) + 1;
      });
      
      aggregated.push({
        date: timeKey,
        sentiment: Math.round(avgSentiment * 100) / 100,
        volume: items.length,
        emotions,
        satisfaction: Math.round(avgSatisfaction * 10) / 10
      });
    }
    
    return aggregated.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }

  /**
   * Obtiene clave temporal según granularidad
   */
  private getTimeKey(timestamp: Date, granularity: string): string {
    switch (granularity) {
      case 'hour':
        return startOfHour(timestamp).toISOString();
      case 'day':
        return startOfDay(timestamp).toISOString();
      case 'week':
        return startOfWeek(timestamp).toISOString();
      case 'month':
        return startOfMonth(timestamp).toISOString();
      default:
        return startOfDay(timestamp).toISOString();
    }
  }

  /**
   * Calcula resumen de tendencias
   */
  private calculateSummary(data: TrendData[]): TrendSummary {
    if (data.length === 0) {
      return {
        overallSentiment: 0,
        totalFeedback: 0,
        averageSatisfaction: 0,
        topEmotions: [],
        trend: 'stable'
      };
    }
    
    const totalFeedback = data.reduce((sum, item) => sum + item.volume, 0);
    const overallSentiment = data.reduce((sum, item) => sum + (item.sentiment * item.volume), 0) / totalFeedback;
    const averageSatisfaction = data.reduce((sum, item) => sum + (item.satisfaction * item.volume), 0) / totalFeedback;
    
    // Calcular emociones más frecuentes
    const emotionCounts: Record<EmotionType, number> = {} as Record<EmotionType, number>;
    data.forEach(item => {
      Object.entries(item.emotions).forEach(([emotion, count]) => {
        emotionCounts[emotion as EmotionType] = (emotionCounts[emotion as EmotionType] || 0) + count;
      });
    });
    
    const topEmotions = Object.entries(emotionCounts)
      .map(([emotion, count]) => ({ emotion: emotion as EmotionType, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);
    
    // Determinar tendencia
    const trend = this.calculateTrendDirection(data);
    
    return {
      overallSentiment: Math.round(overallSentiment * 100) / 100,
      totalFeedback,
      averageSatisfaction: Math.round(averageSatisfaction * 10) / 10,
      topEmotions,
      trend
    };
  }

  /**
   * Calcula la dirección de la tendencia
   */
  private calculateTrendDirection(data: TrendData[]): 'improving' | 'declining' | 'stable' {
    if (data.length < 2) return 'stable';
    
    const firstHalf = data.slice(0, Math.floor(data.length / 2));
    const secondHalf = data.slice(Math.floor(data.length / 2));
    
    const firstAvg = firstHalf.reduce((sum, item) => sum + item.sentiment, 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((sum, item) => sum + item.sentiment, 0) / secondHalf.length;
    
    const difference = secondAvg - firstAvg;
    
    if (difference > 0.1) return 'improving';
    if (difference < -0.1) return 'declining';
    return 'stable';
  }

  /**
   * Calcula comparaciones entre períodos
   */
  private async calculateComparisons(data: TrendData[], granularity: string): Promise<PeriodComparison[]> {
    // Simular datos del período anterior para comparación
    const comparisons: PeriodComparison[] = [];
    
    // Obtener promedio actual
    const currentAvg = data.reduce((sum, item) => sum + item.sentiment, 0) / data.length;
    const currentVolume = data.reduce((sum, item) => sum + item.volume, 0);
    const currentSatisfaction = data.reduce((sum, item) => sum + item.satisfaction, 0) / data.length;
    
    // Simular período anterior con variación
    const previousAvg = currentAvg + (Math.random() - 0.5) * 0.4;
    const previousVolume = currentVolume + Math.floor((Math.random() - 0.5) * currentVolume * 0.3);
    const previousSatisfaction = currentSatisfaction + (Math.random() - 0.5) * 1;
    
    comparisons.push({
      period: 'anterior',
      sentiment: Math.round(previousAvg * 100) / 100,
      change: Math.round((currentAvg - previousAvg) * 100) / 100,
      volume: previousVolume,
      satisfaction: Math.round(previousSatisfaction * 10) / 10
    });
    
    return comparisons;
  }

  /**
   * Calcula métricas de overview
   */
  private calculateOverviewMetrics(data: any[]): DashboardMetrics['overview'] {
    if (data.length === 0) {
      return {
        totalFeedback: 0,
        averageSentiment: 0,
        averageSatisfaction: 0,
        trendDirection: 'stable',
        changePercent: 0
      };
    }
    
    const totalFeedback = data.length;
    const averageSentiment = data.reduce((sum, item) => sum + item.sentiment, 0) / totalFeedback;
    const averageSatisfaction = data.reduce((sum, item) => sum + item.satisfaction, 0) / totalFeedback;
    
    // Calcular tendencia (simplificado)
    const trendDirection = this.calculateSimpleTrend(data);
    
    return {
      totalFeedback,
      averageSentiment: Math.round(averageSentiment * 100) / 100,
      averageSatisfaction: Math.round(averageSatisfaction * 10) / 10,
      trendDirection,
      changePercent: Math.round(Math.random() * 20 - 10 * 100) / 100 // Simulado
    };
  }

  /**
   * Calcula distribución de emociones
   */
  private calculateEmotionDistribution(data: any[]): DashboardMetrics['emotions'] {
    const emotionCounts: Record<EmotionType, number> = {} as Record<EmotionType, number>;
    const total = data.length;
    
    data.forEach(item => {
      emotionCounts[item.emotion] = (emotionCounts[item.emotion] || 0) + 1;
    });
    
    return Object.entries(emotionCounts)
      .map(([emotion, count]) => ({
        emotion: emotion as EmotionType,
        count,
        percentage: Math.round((count / total) * 100 * 100) / 100,
        change: Math.round(Math.random() * 20 - 10 * 100) / 100 // Simulado
      }))
      .sort((a, b) => b.count - a.count);
  }

  /**
   * Calcula distribución por idiomas
   */
  private calculateLanguageDistribution(data: any[]): DashboardMetrics['languages'] {
    const languageCounts: Record<string, { count: number; sentiment: number }> = {};
    const total = data.length;
    
    data.forEach(item => {
      if (!languageCounts[item.language]) {
        languageCounts[item.language] = { count: 0, sentiment: 0 };
      }
      languageCounts[item.language].count++;
      languageCounts[item.language].sentiment += item.sentiment;
    });
    
    return Object.entries(languageCounts).map(([language, stats]) => ({
      language,
      count: stats.count,
      percentage: Math.round((stats.count / total) * 100 * 100) / 100,
      sentiment: Math.round((stats.sentiment / stats.count) * 100) / 100
    }));
  }

  /**
   * Simula la obtención de alertas recientes
   */
  private async fetchRecentAlerts(): Promise<any[]> {
    // En producción esto vendría del AlertService
    return [
      {
        id: '1',
        severity: 'high',
        message: 'Feedback crítico detectado',
        triggeredAt: new Date().toISOString(),
        status: 'active'
      },
      {
        id: '2', 
        severity: 'medium',
        message: 'Incremento en feedback negativo',
        triggeredAt: new Date(Date.now() - 3600000).toISOString(),
        status: 'acknowledged'
      }
    ];
  }

  /**
   * Identifica los principales problemas
   */
  private identifyTopIssues(data: any[]): DashboardMetrics['topIssues'] {
    // Simulación - en producción usaría análisis de texto real
    const issues = [
      'Calidad del producto',
      'Tiempo de entrega',
      'Atención al cliente',
      'Precio',
      'Funcionalidad'
    ];
    
    return issues.slice(0, 3).map((issue, index) => ({
      issue,
      frequency: Math.floor(Math.random() * 50) + 10,
      severity: ['low', 'medium', 'high'][index] as any,
      sentiment: Math.round((Math.random() - 0.5) * 2 * 100) / 100
    }));
  }

  /**
   * Calcula tendencia simple
   */
  private calculateSimpleTrend(data: any[]): 'up' | 'down' | 'stable' {
    if (data.length < 2) return 'stable';
    
    const firstThird = data.slice(0, Math.floor(data.length / 3));
    const lastThird = data.slice(-Math.floor(data.length / 3));
    
    const firstAvg = firstThird.reduce((sum, item) => sum + item.sentiment, 0) / firstThird.length;
    const lastAvg = lastThird.reduce((sum, item) => sum + item.sentiment, 0) / lastThird.length;
    
    if (lastAvg > firstAvg + 0.1) return 'up';
    if (lastAvg < firstAvg - 0.1) return 'down';
    return 'stable';
  }

  /**
   * Utilidades para generar datos aleatorios en simulación
   */
  private getRandomEmotion(): EmotionType {
    const emotions: EmotionType[] = ['joy', 'sadness', 'anger', 'fear', 'disgust', 'surprise', 'neutral'];
    return emotions[Math.floor(Math.random() * emotions.length)];
  }

  private getRandomLanguage(): string {
    const languages = ['es', 'en', 'fr', 'de', 'it', 'pt'];
    return languages[Math.floor(Math.random() * languages.length)];
  }

  private getRandomUrgency(): string {
    const urgencies = ['low', 'medium', 'high', 'critical'];
    return urgencies[Math.floor(Math.random() * urgencies.length)];
  }

  /**
   * Exporta datos a CSV
   */
  exportToCSV(data: TrendData[]): string {
    const headers = ['Fecha', 'Sentimiento', 'Volumen', 'Satisfacción', 'Emoción Dominante'];
    const rows = data.map(item => [
      item.date,
      item.sentiment,
      item.volume,
      item.satisfaction,
      Object.entries(item.emotions).reduce((a, b) => 
        item.emotions[a[0] as EmotionType] > item.emotions[b[0] as EmotionType] ? a : b
      )[0]
    ]);
    
    return [headers, ...rows].map(row => row.join(',')).join('\n');
  }

  /**
   * Genera reporte PDF
   */
  async generatePDFReport(trends: SentimentTrends): Promise<string> {
    // En producción usaría librerías como jsPDF o Puppeteer
    const reportData = {
      title: 'Reporte de Análisis de Sentimientos',
      period: trends.period,
      summary: trends.summary,
      topEmotions: trends.summary.topEmotions.slice(0, 5),
      trend: trends.summary.trend,
      generatedAt: new Date().toISOString()
    };
    
    console.log('Generando reporte PDF:', reportData);
    return 'pdf-data-base64-string'; // Simulado
  }
}

export const trendsService = new TrendsAnalysisService();