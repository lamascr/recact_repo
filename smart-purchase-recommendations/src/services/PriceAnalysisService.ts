import { Matrix } from 'ml-matrix';
import { 
  PriceAnalysis, 
  PriceRecord, 
  PricePeriod, 
  MarketTrend,
  Product,
  SupplierPerformance
} from '../types';

export class PriceAnalysisService {
  private priceHistory: Map<string, PriceRecord[]> = new Map();
  private marketData: Map<string, MarketData> = new Map();

  constructor() {}

  /**
   * Analiza el historial de precios y genera insights
   */
  analyzePriceHistory(
    productId: string,
    priceHistory: PriceRecord[],
    currentPrice: number
  ): PriceAnalysis {
    this.priceHistory.set(productId, priceHistory);

    const sortedHistory = [...priceHistory].sort((a, b) => 
      new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    const marketTrends = this.identifyMarketTrends(sortedHistory);
    const bestPricePeriod = this.identifyBestPricePeriod(sortedHistory);
    const priceVolatility = this.calculatePriceVolatility(sortedHistory);
    const predictedPrice = this.predictNextPrice(sortedHistory);

    return {
      productId,
      currentPrice,
      historicalPrices: sortedHistory,
      marketTrends,
      bestPricePeriod,
      priceVolatility,
      predictedPrice
    };
  }

  /**
   * Identifica tendencias del mercado
   */
  private identifyMarketTrends(priceHistory: PriceRecord[]): MarketTrend[] {
    const trends: MarketTrend[] = [];
    
    if (priceHistory.length < 10) {
      return [{
        direction: 'sideways',
        strength: 0.5,
        duration: priceHistory.length,
        confidence: 0.3
      }];
    }

    // Análisis de tendencias a corto, medio y largo plazo
    const shortTerm = priceHistory.slice(-30);
    const mediumTerm = priceHistory.slice(-90);
    const longTerm = priceHistory.slice(-365);

    trends.push(this.calculateTrend(shortTerm, 'short'));
    trends.push(this.calculateTrend(mediumTerm, 'medium'));
    trends.push(this.calculateTrend(longTerm, 'long'));

    return trends.filter(t => t.confidence > 0.3);
  }

  private calculateTrend(priceData: PriceRecord[], period: string): MarketTrend {
    const prices = priceData.map(p => p.price);
    const trend = this.linearRegression(prices);
    
    let direction: 'up' | 'down' | 'sideways';
    if (trend.slope > 0.02) direction = 'up';
    else if (trend.slope < -0.02) direction = 'down';
    else direction = 'sideways';

    const strength = Math.abs(trend.slope);
    const confidence = trend.r2;
    const duration = priceData.length;

    return { direction, strength, duration, confidence };
  }

  /**
   * Identifica el mejor período para comprar
   */
  private identifyBestPricePeriod(priceHistory: PriceRecord[]): PricePeriod {
    // Dividir en períodos y calcular estadísticas
    const periods = this.divideIntoPeriods(priceHistory, 30); // Períodos de 30 días
    
    const periodAnalysis = periods.map(period => {
      const prices = period.map(p => p.price);
      const avgPrice = prices.reduce((sum, p) => sum + p, 0) / prices.length;
      const volatility = this.calculateStandardDeviation(prices);
      const trend = this.calculateTrend(period, 'current');

      return {
        period: period[0].date + ' to ' + period[period.length - 1].date,
        avgPrice,
        volatility,
        trend: trend.direction === 'up' ? 'bullish' : trend.direction === 'down' ? 'bearish' : 'neutral'
      };
    });

    // Encontrar el mejor período (menor precio promedio)
    const bestPeriod = periodAnalysis.reduce((best, current) => 
      current.avgPrice < best.avgPrice ? current : best
    );

    return bestPeriod as PricePeriod;
  }

  private divideIntoPeriods(priceHistory: PriceRecord[], periodDays: number): PriceRecord[][] {
    const periods: PriceRecord[][] = [];
    const periodSize = Math.max(1, Math.floor(priceHistory.length / periodDays));
    
    for (let i = 0; i < priceHistory.length; i += periodSize) {
      const period = priceHistory.slice(i, i + periodSize);
      if (period.length >= periodSize / 2) { // Al menos la mitad del tamaño del período
        periods.push(period);
      }
    }
    
    return periods;
  }

  /**
   * Calcula la volatilidad de precios
   */
  private calculatePriceVolatility(priceHistory: PriceRecord[]): number {
    if (priceHistory.length < 2) return 0;

    const returns = [];
    for (let i = 1; i < priceHistory.length; i++) {
      const return_ = (priceHistory[i].price - priceHistory[i-1].price) / priceHistory[i-1].price;
      returns.push(return_);
    }

    const meanReturn = returns.reduce((sum, r) => sum + r, 0) / returns.length;
    const variance = returns.reduce((sum, r) => sum + Math.pow(r - meanReturn, 2), 0) / returns.length;
    
    return Math.sqrt(variance);
  }

  /**
   * Predice el siguiente precio usando modelos estadísticos
   */
  private predictNextPrice(priceHistory: PriceRecord[]): number {
    if (priceHistory.length < 5) {
      return priceHistory[priceHistory.length - 1]?.price || 0;
    }

    const prices = priceHistory.map(p => p.price);
    
    // Usar media móvil exponencial para predicción
    const alpha = 0.3; // Factor de suavizado
    let ema = prices[0];
    
    for (let i = 1; i < prices.length; i++) {
      ema = alpha * prices[i] + (1 - alpha) * ema;
    }

    // Ajustar por tendencia
    const recentTrend = this.linearRegression(prices.slice(-7));
    const trendAdjustment = recentTrend.slope * 7; // Proyección a 7 días

    return Math.max(0, ema + trendAdjustment);
  }

  /**
   * Optimiza la estrategia de compra basada en precios
   */
  optimizePurchaseTiming(
    productId: string,
    currentStock: number,
    demandForecast: number,
    priceAnalysis: PriceAnalysis
  ): PurchaseTimingRecommendation {
    const { currentPrice, predictedPrice, marketTrends, bestPricePeriod } = priceAnalysis;
    
    // Evaluar si comprar ahora o esperar
    const shouldBuyNow = this.shouldBuyNow(currentPrice, predictedPrice, marketTrends);
    
    // Calcular cantidad óptima
    const optimalQuantity = this.calculateOptimalQuantity(
      currentStock, 
      demandForecast, 
      priceAnalysis.priceVolatility
    );
    
    // Determinar timing óptimo
    const optimalTiming = this.calculateOptimalTiming(
      bestPricePeriod,
      marketTrends,
      currentPrice,
      predictedPrice
    );

    return {
      shouldBuyNow,
      recommendedQuantity: optimalQuantity,
      optimalTiming,
      priceComparison: {
        currentPrice,
        predictedPrice,
        potentialSavings: Math.max(0, predictedPrice - currentPrice) * optimalQuantity,
        priceTrend: this.getPriceTrend(marketTrends)
      },
      riskAssessment: this.assessPriceRisk(priceAnalysis),
      supplierRecommendations: this.getSupplierRecommendations(productId)
    };
  }

  private shouldBuyNow(
    currentPrice: number, 
    predictedPrice: number, 
    marketTrends: MarketTrend[]
  ): boolean {
    // Si hay tendencia alcista fuerte, comprar ahora
    const strongUptrend = marketTrends.some(t => 
      t.direction === 'up' && t.strength > 0.05 && t.confidence > 0.7
    );
    
    if (strongUptrend) return true;
    
    // Si se espera que el precio baje significativamente, esperar
    const expectedPriceDrop = predictedPrice < currentPrice * 0.95;
    const downtrend = marketTrends.some(t => 
      t.direction === 'down' && t.confidence > 0.6
    );
    
    if (expectedPriceDrop && downtrend) return false;
    
    // Si el mercado es estable, el timing es menos crítico
    const stableMarket = marketTrends.every(t => t.direction === 'sideways' || t.confidence < 0.5);
    if (stableMarket) return true;
    
    return true; // Por defecto, comprar ahora si hay incertidumbre
  }

  private calculateOptimalQuantity(
    currentStock: number,
    demandForecast: number,
    priceVolatility: number
  ): number {
    // Factor de seguridad basado en volatilidad
    const safetyFactor = 1 + (priceVolatility * 2);
    
    // Cantidad base: cubrir demanda forecasted más stock de seguridad
    const baseQuantity = demandForecast * safetyFactor;
    
    // Ajustar por stock actual
    const adjustedQuantity = Math.max(0, baseQuantity - currentStock);
    
    return Math.ceil(adjustedQuantity);
  }

  private calculateOptimalTiming(
    bestPricePeriod: PricePeriod,
    marketTrends: MarketTrend[],
    currentPrice: number,
    predictedPrice: number
  ): string {
    const now = new Date();
    
    // Si hay un período histórico de mejores precios, estimar cuándo podría repetirse
    if (bestPricePeriod.trend === 'bearish') {
      const daysToWait = this.estimatePriceDeclineDays(marketTrends, currentPrice, predictedPrice);
      const optimalDate = new Date(now.getTime() + daysToWait * 24 * 60 * 60 * 1000);
      return optimalDate.toISOString().split('T')[0];
    }
    
    // Si hay tendencia alcista, comprar lo antes posible
    if (marketTrends.some(t => t.direction === 'up' && t.strength > 0.03)) {
      return now.toISOString().split('T')[0];
    }
    
    // Para mercados estables, timing no es crítico
    return now.toISOString().split('T')[0];
  }

  private estimatePriceDeclineDays(
    marketTrends: MarketTrend[],
    currentPrice: number,
    predictedPrice: number
  ): number {
    const priceDifference = currentPrice - predictedPrice;
    const declineRate = marketTrends
      .filter(t => t.direction === 'down')
      .reduce((sum, t) => sum + t.strength * t.confidence, 0) / marketTrends.length;
    
    if (declineRate <= 0) return 0;
    
    return Math.ceil(priceDifference / (currentPrice * declineRate));
  }

  private getPriceTrend(marketTrends: MarketTrend[]): 'bullish' | 'bearish' | 'neutral' {
    const weightedStrength = marketTrends.reduce((sum, t) => 
      sum + t.strength * t.confidence, 0
    );
    
    const avgConfidence = marketTrends.reduce((sum, t) => sum + t.confidence, 0) / marketTrends.length;
    
    if (weightedStrength > 0.03 && avgConfidence > 0.6) return 'bullish';
    if (weightedStrength < -0.03 && avgConfidence > 0.6) return 'bearish';
    return 'neutral';
  }

  private assessPriceRisk(priceAnalysis: PriceAnalysis): 'low' | 'medium' | 'high' {
    const { priceVolatility, marketTrends } = priceAnalysis;
    
    let riskScore = 0;
    
    // Volatilidad
    if (priceVolatility > 0.1) riskScore += 3;
    else if (priceVolatility > 0.05) riskScore += 2;
    else if (priceVolatility > 0.02) riskScore += 1;
    
    // Inconsistencia de tendencias
    const trendConsistency = this.calculateTrendConsistency(marketTrends);
    if (trendConsistency < 0.5) riskScore += 2;
    
    // Confianza de las predicciones
    const avgConfidence = marketTrends.reduce((sum, t) => sum + t.confidence, 0) / marketTrends.length;
    if (avgConfidence < 0.4) riskScore += 2;
    
    if (riskScore >= 5) return 'high';
    if (riskScore >= 3) return 'medium';
    return 'low';
  }

  private calculateTrendConsistency(trends: MarketTrend[]): number {
    if (trends.length === 0) return 1;
    
    const directions = trends.map(t => t.direction);
    const majorityDirection = this.getMajorityDirection(directions);
    
    const consistentTrends = trends.filter(t => t.direction === majorityDirection);
    const weightedConsistency = consistentTrends.reduce((sum, t) => sum + t.confidence, 0) / trends.length;
    
    return weightedConsistency;
  }

  private getMajorityDirection(directions: string[]): string {
    const counts = directions.reduce((acc, dir) => {
      acc[dir] = (acc[dir] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    return Object.entries(counts).reduce((majority, [dir, count]) => 
      count > (counts[majority] || 0) ? dir : majority, 'sideways'
    );
  }

  private getSupplierRecommendations(productId: string): string[] {
    // Aquí se implementaría lógica para recomendar proveedores basada en:
    // - Historial de precios
    // - Confiabilidad
    // - Términos de pago
    // - Distancia geográfica
    // - Capacidad de suministro
    
    return [
      'Considerar proveedores con historial de precios estables',
      'Evaluar proveedores con mejor relación precio-calidad',
      'Diversificar proveedores para reducir riesgo'
    ];
  }

  // Métodos auxiliares estadísticos
  private linearRegression(y: number[]): { slope: number, intercept: number, r2: number } {
    const n = y.length;
    const x = Array.from({length: n}, (_, i) => i);
    
    const sumX = x.reduce((sum, val) => sum + val, 0);
    const sumY = y.reduce((sum, val) => sum + val, 0);
    const sumXY = x.reduce((sum, val, i) => sum + val * y[i], 0);
    const sumXX = x.reduce((sum, val) => sum + val * val, 0);
    
    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;
    
    // Calcular R²
    const meanY = sumY / n;
    const totalSumSquares = y.reduce((sum, val) => sum + Math.pow(val - meanY, 2), 0);
    const residualSumSquares = y.reduce((sum, val, i) => {
      const predicted = slope * x[i] + intercept;
      return sum + Math.pow(val - predicted, 2);
    }, 0);
    
    const r2 = 1 - (residualSumSquares / totalSumSquares);
    
    return { slope, intercept, r2: Math.max(0, r2) };
  }

  private calculateStandardDeviation(values: number[]): number {
    const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
    const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
    return Math.sqrt(variance);
  }

  private getTrendDirection(slope: number): 'bullish' | 'bearish' | 'neutral' {
    if (slope > 0.02) return 'bullish';
    if (slope < -0.02) return 'bearish';
    return 'neutral';
  }
}

// Interfaces adicionales para PriceAnalysisService
interface PurchaseTimingRecommendation {
  shouldBuyNow: boolean;
  recommendedQuantity: number;
  optimalTiming: string;
  priceComparison: {
    currentPrice: number;
    predictedPrice: number;
    potentialSavings: number;
    priceTrend: 'bullish' | 'bearish' | 'neutral';
  };
  riskAssessment: 'low' | 'medium' | 'high';
  supplierRecommendations: string[];
}

interface MarketData {
  symbol: string;
  currentPrice: number;
  lastUpdate: string;
  volume: number;
  marketCap: number;
  volatility: number;
}