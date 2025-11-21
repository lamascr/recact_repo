export interface Product {
  id: string;
  name: string;
  category: string;
  currentStock: number;
  minStock: number;
  maxStock: number;
  unitPrice: number;
  supplierId: string;
  leadTime: number;
  lastPurchaseDate: string;
  consumptionHistory: ConsumptionRecord[];
  seasonalFactors: SeasonalFactor[];
  supplierPerformance: SupplierPerformance;
}

export interface ConsumptionRecord {
  date: string;
  quantity: number;
  unitPrice: number;
  totalCost: number;
  reason: string;
  seasonality: number;
}

export interface SeasonalFactor {
  month: number;
  factor: number;
  trend: 'increasing' | 'decreasing' | 'stable';
}

export interface SupplierPerformance {
  supplierId: string;
  supplierName: string;
  onTimeDeliveryRate: number;
  qualityScore: number;
  priceCompetitiveness: number;
  reliability: number;
  totalOrders: number;
  averageLeadTime: number;
  lastDeliveryDate: string;
}

export interface PriceAnalysis {
  productId: string;
  currentPrice: number;
  historicalPrices: PriceRecord[];
  marketTrends: MarketTrend[];
  bestPricePeriod: PricePeriod;
  priceVolatility: number;
  predictedPrice: number;
}

export interface PriceRecord {
  date: string;
  price: number;
  supplierId: string;
  marketCondition: 'stable' | 'volatile' | 'trending_up' | 'trending_down';
}

export interface PricePeriod {
  period: string;
  avgPrice: number;
  volatility: number;
  trend: 'bullish' | 'bearish' | 'neutral';
}

export interface MarketTrend {
  direction: 'up' | 'down' | 'sideways';
  strength: number;
  duration: number;
  confidence: number;
  slope?: number; // Optional for calculations
}

export interface DemandPrediction {
  productId: string;
  predictedDemand: DemandForecast[];
  confidence: number;
  modelAccuracy: number;
  factors: PredictionFactor[];
  recommendations: string[];
}

export interface DemandForecast {
  date: string;
  predictedQuantity: number;
  confidence: number;
  minQuantity: number;
  maxQuantity: number;
  factors: string[];
}

export interface PredictionFactor {
  name: string;
  impact: number;
  direction: 'positive' | 'negative' | 'neutral';
  importance: number;
}

export interface PurchaseRecommendation {
  id: string;
  productId: string;
  productName: string;
  recommendationType: 'quantity' | 'timing' | 'supplier' | 'price' | 'bundling';
  priority: 'critical' | 'high' | 'medium' | 'low';
  confidence: number;
  reasoning: string;
  suggestedQuantity: number;
  suggestedTiming: string;
  suggestedSupplier: string;
  estimatedCost: number;
  potentialSavings: number;
  risk: 'low' | 'medium' | 'high';
  actionRequired: boolean;
  deadline: string;
  impact: ImpactMetrics;
}

export interface ImpactMetrics {
  costSavings: number;
  riskReduction: number;
  efficiencyGain: number;
  roi: number;
}

export interface OpportunityAlert {
  id: string;
  type: 'price_drops' | 'bulk_discounts' | 'seasonal_buying' | 'supplier_promotions' | 'inventory_optimization';
  title: string;
  description: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  actionable: boolean;
  expiresAt: string;
  potentialSavings: number;
  affectedProducts: string[];
  recommendedActions: string[];
}

export interface OptimizationSettings {
  minStockLevel: number;
  maxStockLevel: number;
  safetyStockDays: number;
  reorderPoint: number;
  economicOrderQuantity: boolean;
  supplierDiversification: boolean;
  bulkOrderingEnabled: boolean;
  priceOptimization: boolean;
  seasonalAdjustments: boolean;
  predictiveOrdering: boolean;
}

export interface CollaborativeAnalysis {
  industry: string;
  similarCompanies: CompanyProfile[];
  industryBenchmarks: BenchmarkMetrics;
  bestPractices: BestPractice[];
  networkInsights: NetworkInsight[];
}

export interface CompanyProfile {
  id: string;
  name: string;
  size: 'small' | 'medium' | 'large';
  industry: string;
  consumptionPattern: ConsumptionPattern;
  supplierRelationships: SupplierRelationship[];
}

export interface ConsumptionPattern {
  averageOrderSize: number;
  orderFrequency: number;
  seasonalPatterns: string[];
  categoryPreferences: { [category: string]: number };
}

export interface SupplierRelationship {
  supplierId: string;
  relationshipStrength: number;
  negotiationPower: number;
  benefits: string[];
}

export interface BenchmarkMetrics {
  averageInventoryTurnover: number;
  averageSupplierLeadTime: number;
  averagePricePremium: number;
  averageStockoutRate: number;
  averageOrderAccuracy: number;
}

export interface BestPractice {
  category: string;
  practice: string;
  description: string;
  expectedBenefit: number;
  implementationDifficulty: 'easy' | 'medium' | 'hard';
  companiesUsing: number;
}

export interface NetworkInsight {
  type: 'supplier_recommendation' | 'market_intelligence' | 'demand_forecast' | 'pricing_optimization';
  insight: string;
  confidence: number;
  actionable: boolean;
  expectedImpact: number;
}

export interface ContentAnalysis {
  productAttributes: ProductAttribute[];
  semanticCategories: SemanticCategory[];
  relationshipMapping: RelationshipMapping[];
  contextAnalysis: ContextAnalysis;
}

export interface ProductAttribute {
  name: string;
  value: string;
  importance: number;
  category: string;
}

export interface SemanticCategory {
  category: string;
  confidence: number;
  relatedProducts: string[];
  attributes: string[];
}

export interface RelationshipMapping {
  type: 'substitute' | 'complement' | 'sequence' | 'alternative';
  relatedProductId: string;
  strength: number;
  context: string;
}

export interface ContextAnalysis {
  businessContext: string;
  usagePatterns: UsagePattern[];
  optimizationOpportunities: OptimizationOpportunity[];
}

export interface UsagePattern {
  pattern: string;
  frequency: number;
  seasonal: boolean;
  context: string;
}

export interface OptimizationOpportunity {
  opportunity: string;
  potential: number;
  difficulty: number;
  timeframe: string;
}

export interface HybridRecommendation extends PurchaseRecommendation {
  algorithms: AlgorithmType[];
  algorithmWeights: { [key in AlgorithmType]: number };
  combinedScore: number;
  consensus: number;
  personalized: boolean;
}

export type AlgorithmType = 'collaborative' | 'content_based' | 'hybrid' | 'predictive' | 'optimization';

export interface MLModel {
  id: string;
  name: string;
  type: AlgorithmType;
  version: string;
  accuracy: number;
  lastTrained: string;
  features: string[];
  status: 'training' | 'active' | 'deprecated' | 'error';
  performance: ModelPerformance;
}

export interface ModelPerformance {
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  trainingTime: number;
  predictionTime: number;
  lastUpdated: string;
}

export interface SystemAnalytics {
  totalRecommendations: number;
  accuracy: number;
  savingsGenerated: number;
  riskReduced: number;
  efficiency: number;
  trendingPatterns: TrendingPattern[];
  performanceMetrics: PerformanceMetric[];
}

export interface TrendingPattern {
  pattern: string;
  frequency: number;
  confidence: number;
  impact: string;
}

export interface PerformanceMetric {
  metric: string;
  value: number;
  target: number;
  status: 'excellent' | 'good' | 'average' | 'poor';
  trend: 'improving' | 'stable' | 'declining';
}

export interface DashboardData {
  recommendations: PurchaseRecommendation[];
  alerts: OpportunityAlert[];
  predictions: DemandPrediction[];
  analytics: SystemAnalytics;
  realTimeMetrics: RealTimeMetrics;
}

export interface RealTimeMetrics {
  currentStockValue: number;
  predictedDemand: number;
  potentialSavings: number;
  riskLevel: 'low' | 'medium' | 'high';
  activeRecommendations: number;
  alertsCount: number;
  lastUpdated: string;
}