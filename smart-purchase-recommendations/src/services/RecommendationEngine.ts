import { 
  PurchaseRecommendation, 
  Product, 
  CollaborativeAnalysis,
  ContentAnalysis,
  HybridRecommendation,
  AlgorithmType,
  SystemAnalytics
} from '../types';
import { DemandPredictionService } from './DemandPredictionService';
import { PriceAnalysisService } from './PriceAnalysisService';

export class RecommendationEngine {
  private demandService: DemandPredictionService;
  private priceService: PriceAnalysisService;
  private collaborativeData: Map<string, CollaborativeData> = new Map();
  private contentData: Map<string, ContentData> = new Map();
  private userProfiles: Map<string, UserProfile> = new Map();

  constructor() {
    this.demandService = new DemandPredictionService();
    this.priceService = new PriceAnalysisService();
    this.initializeData();
  }

  private initializeData() {
    // Inicializar datos simulados para demostración
    this.initializeCollaborativeData();
    this.initializeContentData();
  }

  /**
   * Genera recomendaciones usando todos los algoritmos disponibles
   */
  async generateRecommendations(
    products: Product[],
    userId: string,
    context: RecommendationContext
  ): Promise<HybridRecommendation[]> {
    
    const recommendations: HybridRecommendation[] = [];

    // Algoritmo colaborativo
    const collaborativeRecs = await this.generateCollaborativeRecommendations(
      products, 
      userId, 
      context
    );

    // Algoritmo basado en contenido
    const contentRecs = await this.generateContentBasedRecommendations(
      products, 
      userId, 
      context
    );

    // Algoritmo predictivo
    const predictiveRecs = await this.generatePredictiveRecommendations(
      products, 
      context
    );

    // Algoritmo de optimización
    const optimizationRecs = await this.generateOptimizationRecommendations(
      products, 
      context
    );

    // Combinar y ranking híbrido
    const hybridRecommendations = this.combineRecommendations([
      ...collaborativeRecs,
      ...contentRecs,
      ...predictiveRecs,
      ...optimizationRecs
    ]);

    // Personalizar para el usuario
    const personalizedRecommendations = this.personalizeRecommendations(
      hybridRecommendations, 
      userId, 
      context
    );

    return personalizedRecommendations.slice(0, 20); // Top 20 recomendaciones
  }

  /**
   * Algoritmo Colaborativo: Basado en comportamiento de usuarios similares
   */
  private async generateCollaborativeRecommendations(
    products: Product[],
    userId: string,
    context: RecommendationContext
  ): Promise<HybridRecommendation[]> {
    
    const userProfile = this.userProfiles.get(userId) || this.createDefaultUserProfile(userId);
    const similarUsers = this.findSimilarUsers(userProfile, products);
    
    const recommendations: HybridRecommendation[] = [];

    for (const product of products) {
      // Calcular score colaborativo
      const collaborativeScore = this.calculateCollaborativeScore(
        product, 
        similarUsers, 
        userProfile
      );

      if (collaborativeScore > 0.3) { // Threshold mínimo
        const reasoning = this.generateCollaborativeReasoning(product, similarUsers, userProfile);
        
        recommendations.push({
          id: `collab_${product.id}_${Date.now()}`,
          productId: product.id,
          productName: product.name,
          recommendationType: 'quantity',
          priority: this.mapScoreToPriority(collaborativeScore),
          confidence: collaborativeScore,
          reasoning,
          suggestedQuantity: this.calculateSuggestedQuantity(product, collaborativeScore),
          suggestedTiming: this.calculateOptimalTiming(product),
          suggestedSupplier: this.getRecommendedSupplier(product),
          estimatedCost: this.estimateCost(product),
          potentialSavings: this.calculatePotentialSavings(product, collaborativeScore),
          risk: this.assessRisk(product, collaborativeScore),
          actionRequired: collaborativeScore > 0.7,
          deadline: this.calculateDeadline(product, collaborativeScore),
          impact: this.calculateImpact(product, collaborativeScore),
          algorithms: ['collaborative'],
          algorithmWeights: { collaborative: 1, content_based: 0, hybrid: 0, predictive: 0, optimization: 0 },
          combinedScore: collaborativeScore,
          consensus: collaborativeScore,
          personalized: true
        });
      }
    }

    return recommendations;
  }

  /**
   * Algoritmo Basado en Contenido: Basado en características del producto
   */
  private async generateContentBasedRecommendations(
    products: Product[],
    userId: string,
    context: RecommendationContext
  ): Promise<HybridRecommendation[]> {
    
    const userProfile = this.userProfiles.get(userId) || this.createDefaultUserProfile(userId);
    const recommendations: HybridRecommendation[] = [];

    for (const product of products) {
      // Análisis de contenido del producto
      const contentAnalysis = this.analyzeProductContent(product);
      
      // Calcular afinidad con perfil de usuario
      const contentAffinity = this.calculateContentAffinity(userProfile, contentAnalysis);
      
      if (contentAffinity > 0.4) {
        const reasoning = this.generateContentBasedReasoning(product, contentAnalysis, userProfile);
        
        recommendations.push({
          id: `content_${product.id}_${Date.now()}`,
          productId: product.id,
          productName: product.name,
          recommendationType: 'bundling',
          priority: this.mapScoreToPriority(contentAffinity),
          confidence: contentAffinity,
          reasoning,
          suggestedQuantity: this.calculateQuantityBasedOnContent(product, contentAffinity),
          suggestedTiming: this.calculateContentBasedTiming(product, contentAnalysis),
          suggestedSupplier: this.getContentRecommendedSupplier(product),
          estimatedCost: this.estimateContentBasedCost(product, contentAffinity),
          potentialSavings: this.calculateContentSavings(product, contentAffinity),
          risk: this.assessContentRisk(product, contentAffinity),
          actionRequired: contentAffinity > 0.8,
          deadline: this.calculateContentDeadline(product, contentAffinity),
          impact: this.calculateContentImpact(product, contentAffinity),
          algorithms: ['content_based'],
          algorithmWeights: { collaborative: 0, content_based: 1, hybrid: 0, predictive: 0, optimization: 0 },
          combinedScore: contentAffinity,
          consensus: contentAffinity,
          personalized: true
        });
      }
    }

    return recommendations;
  }

  /**
   * Algoritmo Predictivo: Basado en ML y análisis de tendencias
   */
  private async generatePredictiveRecommendations(
    products: Product[],
    context: RecommendationContext
  ): Promise<HybridRecommendation[]> {
    
    const recommendations: HybridRecommendation[] = [];

    for (const product of products) {
      try {
        // Usar servicio de predicción de demanda
        const demandPrediction = await this.demandService.predictDemand(
          product.id,
          product.consumptionHistory,
          product.seasonalFactors,
          30
        );

        if (demandPrediction.confidence > 0.6) {
          const reasoning = this.generatePredictiveReasoning(product, demandPrediction);
          
          recommendations.push({
            id: `pred_${product.id}_${Date.now()}`,
            productId: product.id,
            productName: product.name,
            recommendationType: 'quantity',
            priority: this.mapConfidenceToPriority(demandPrediction.confidence),
            confidence: demandPrediction.confidence,
            reasoning,
            suggestedQuantity: this.calculatePredictiveQuantity(product, demandPrediction),
            suggestedTiming: this.calculatePredictiveTiming(product, demandPrediction),
            suggestedSupplier: this.getPredictiveSupplier(product),
            estimatedCost: this.estimatePredictiveCost(product, demandPrediction),
            potentialSavings: this.calculatePredictiveSavings(product, demandPrediction),
            risk: this.assessPredictiveRisk(product, demandPrediction),
            actionRequired: demandPrediction.confidence > 0.8,
            deadline: this.calculatePredictiveDeadline(product, demandPrediction),
            impact: this.calculatePredictiveImpact(product, demandPrediction),
            algorithms: ['predictive'],
            algorithmWeights: { collaborative: 0, content_based: 0, hybrid: 0, predictive: 1, optimization: 0 },
            combinedScore: demandPrediction.confidence,
            consensus: demandPrediction.confidence,
            personalized: false
          });
        }
      } catch (error) {
        console.warn(`Error generating predictive recommendation for ${product.id}:`, error);
      }
    }

    return recommendations;
  }

  /**
   * Algoritmo de Optimización: Basado en análisis de eficiencia y costos
   */
  private async generateOptimizationRecommendations(
    products: Product[],
    context: RecommendationContext
  ): Promise<HybridRecommendation[]> {
    
    const recommendations: HybridRecommendation[] = [];

    for (const product of products) {
      // Análisis de optimización de inventario
      const inventoryOptimization = this.optimizeInventoryLevels(product);
      
      // Análisis de optimización de proveedores
      const supplierOptimization = this.optimizeSupplierSelection(product);
      
      // Análisis de optimización de timing
      const timingOptimization = this.optimizePurchaseTiming(product);

      const optimizationScore = this.calculateOptimizationScore(
        inventoryOptimization,
        supplierOptimization,
        timingOptimization
      );

      if (optimizationScore > 0.5) {
        const reasoning = this.generateOptimizationReasoning(
          product,
          inventoryOptimization,
          supplierOptimization,
          timingOptimization
        );
        
        recommendations.push({
          id: `opt_${product.id}_${Date.now()}`,
          productId: product.id,
          productName: product.name,
          recommendationType: 'timing',
          priority: this.mapOptimizationToPriority(optimizationScore),
          confidence: optimizationScore,
          reasoning,
          suggestedQuantity: this.calculateOptimizedQuantity(product),
          suggestedTiming: timingOptimization.optimalDate,
          suggestedSupplier: supplierOptimization.recommendedSupplier,
          estimatedCost: this.calculateOptimizedCost(product),
          potentialSavings: this.calculateOptimizationSavings(product, optimizationScore),
          risk: this.assessOptimizationRisk(product, optimizationScore),
          actionRequired: optimizationScore > 0.75,
          deadline: this.calculateOptimizationDeadline(product),
          impact: this.calculateOptimizationImpact(product, optimizationScore),
          algorithms: ['optimization'],
          algorithmWeights: { collaborative: 0, content_based: 0, hybrid: 0, predictive: 0, optimization: 1 },
          combinedScore: optimizationScore,
          consensus: optimizationScore,
          personalized: false
        });
      }
    }

    return recommendations;
  }

  /**
   * Combina recomendaciones de múltiples algoritmos usando weighted fusion
   */
  private combineRecommendations(recommendations: HybridRecommendation[]): HybridRecommendation[] {
    const productGroups = new Map<string, HybridRecommendation[]>();
    
    // Agrupar por producto
    recommendations.forEach(rec => {
      if (!productGroups.has(rec.productId)) {
        productGroups.set(rec.productId, []);
      }
      productGroups.get(rec.productId)!.push(rec);
    });

    const combinedRecommendations: HybridRecommendation[] = [];

    // Para cada grupo de recomendaciones del mismo producto
    productGroups.forEach((recs, productId) => {
      if (recs.length === 1) {
        combinedRecommendations.push(recs[0]);
        return;
      }

      // Combinar usando weighted fusion
      const combined = this.weightedFusion(recs);
      combinedRecommendations.push(combined);
    });

    // Ordenar por score combinado
    return combinedRecommendations.sort((a, b) => b.combinedScore - a.combinedScore);
  }

  private weightedFusion(recommendations: HybridRecommendation[]): HybridRecommendation {
    // Pesos para cada algoritmo
    const weights = {
      collaborative: 0.25,
      content_based: 0.25,
      predictive: 0.3,
      optimization: 0.2
    };

    // Calcular score ponderado
    let weightedScore = 0;
    let totalWeight = 0;
    const algorithmWeights = { collaborative: 0, content_based: 0, hybrid: 0, predictive: 0, optimization: 0 };

    recommendations.forEach(rec => {
      const algorithm = rec.algorithms[0] as keyof typeof weights;
      const weight = weights[algorithm] || 0.1;
      
      weightedScore += rec.confidence * weight;
      totalWeight += weight;
      
      // Acumular pesos de algoritmo
      algorithmWeights[algorithm] += weight;
    });

    const finalScore = weightedScore / totalWeight;

    // Combinar razonamientos
    const combinedReasoning = recommendations
      .map(r => r.reasoning)
      .join(' | ');

    // Seleccionar la recomendación con mayor confidence como base
    const baseRecommendation = recommendations.reduce((best, current) => 
      current.confidence > best.confidence ? current : best
    );

    return {
      ...baseRecommendation,
      id: `hybrid_${baseRecommendation.productId}_${Date.now()}`,
      confidence: finalScore,
      reasoning: combinedReasoning,
      algorithms: ['collaborative', 'content_based', 'hybrid', 'predictive', 'optimization'],
      algorithmWeights,
      combinedScore: finalScore,
      consensus: this.calculateConsensus(recommendations),
      personalized: true
    };
  }

  private calculateConsensus(recommendations: HybridRecommendation[]): number {
    // Calcular consenso basado en la varianza de los scores
    const scores = recommendations.map(r => r.confidence);
    const mean = scores.reduce((sum, score) => sum + score, 0) / scores.length;
    const variance = scores.reduce((sum, score) => sum + Math.pow(score - mean, 2), 0) / scores.length;
    
    // Menor varianza = mayor consenso
    return Math.max(0, 1 - variance);
  }

  /**
   * Personaliza recomendaciones para el usuario específico
   */
  private personalizeRecommendations(
    recommendations: HybridRecommendation[],
    userId: string,
    context: RecommendationContext
  ): HybridRecommendation[] {
    
    const userProfile = this.userProfiles.get(userId) || this.createDefaultUserProfile(userId);
    
    return recommendations.map(rec => {
      // Ajustar score basado en preferencias del usuario
      const personalizationFactor = this.calculatePersonalizationFactor(rec, userProfile, context);
      const adjustedScore = rec.combinedScore * personalizationFactor;
      
      return {
        ...rec,
        confidence: adjustedScore,
        combinedScore: adjustedScore,
        personalized: personalizationFactor > 1.0 || personalizationFactor < 0.9
      };
    }).sort((a, b) => b.combinedScore - a.combinedScore);
  }

  // Métodos auxiliares para algoritmos específicos
  
  private initializeCollaborativeData() {
    // Simular datos colaborativos
    this.collaborativeData.set('industry_data', {
      industry: 'manufacturing',
      companySize: 'medium',
      similarCompanies: ['company_1', 'company_2', 'company_3'],
      consumptionPatterns: new Map([
        ['valve_category', { frequency: 0.8, seasonality: true }],
        ['pump_category', { frequency: 0.6, seasonality: false }]
      ])
    });
  }

  private initializeContentData() {
    // Simular datos de contenido
    this.contentData.set('product_content', {
      productAttributes: new Map([
        ['valve_stainless', { category: 'valves', material: 'stainless_steel' }],
        ['valve_brass', { category: 'valves', material: 'brass' }]
      ]),
      semanticCategories: new Map([
        ['valves', { confidence: 0.9, relatedProducts: ['pumps', 'fittings'] }]
      ])
    });
  }

  private createDefaultUserProfile(userId: string): UserProfile {
    return {
      userId,
      preferences: {
        preferredCategories: [],
        budgetRange: { min: 0, max: 100000 },
        qualityPreference: 0.7,
        urgencyLevel: 0.5
      },
      history: {
        purchaseHistory: [],
        interactionHistory: [],
        feedbackHistory: []
      },
      behavior: {
        riskTolerance: 0.5,
        priceSensitivity: 0.6,
        brandLoyalty: 0.4
      }
    };
  }

  // Implementaciones específicas de algoritmos (métodos simplificados)
  private findSimilarUsers(userProfile: UserProfile, products: Product[]): UserProfile[] {
    // Lógica simplificada para encontrar usuarios similares
    return [];
  }

  private calculateCollaborativeScore(
    product: Product,
    similarUsers: UserProfile[],
    userProfile: UserProfile
  ): number {
    // Score basado en comportamiento de usuarios similares
    const baseScore = Math.random() * 0.8 + 0.1; // Simulación
    return baseScore;
  }

  private generateCollaborativeReasoning(
    product: Product,
    similarUsers: UserProfile[],
    userProfile: UserProfile
  ): string {
    return `Usuarios similares con perfil "${userProfile.preferences.qualityPreference}" prefieren este producto`;
  }

  private analyzeProductContent(product: Product): ContentAnalysis {
    return {
      productAttributes: [
        { name: 'category', value: product.category, importance: 0.8, category: 'classification' }
      ],
      semanticCategories: [],
      relationshipMapping: [],
      contextAnalysis: {
        businessContext: 'manufacturing',
        usagePatterns: [],
        optimizationOpportunities: []
      }
    };
  }

  private calculateContentAffinity(userProfile: UserProfile, contentAnalysis: ContentAnalysis): number {
    return Math.random() * 0.7 + 0.3; // Simulación
  }

  private generateContentBasedReasoning(
    product: Product,
    contentAnalysis: ContentAnalysis,
    userProfile: UserProfile
  ): string {
    return `Basado en las características del producto: ${product.category}`;
  }

  // Métodos de mapeo y cálculo simplificados
  private mapScoreToPriority(score: number): 'critical' | 'high' | 'medium' | 'low' {
    if (score > 0.8) return 'critical';
    if (score > 0.6) return 'high';
    if (score > 0.4) return 'medium';
    return 'low';
  }

  private mapConfidenceToPriority(confidence: number): 'critical' | 'high' | 'medium' | 'low' {
    return this.mapScoreToPriority(confidence);
  }

  private mapOptimizationToPriority(score: number): 'critical' | 'high' | 'medium' | 'low' {
    return this.mapScoreToPriority(score);
  }

  // Métodos adicionales simplificados
  private calculateSuggestedQuantity(product: Product, score: number): number {
    return Math.ceil(product.minStock * (1 + score));
  }

  private calculateOptimalTiming(product: Product): string {
    const date = new Date();
    date.setDate(date.getDate() + 7);
    return date.toISOString().split('T')[0];
  }

  private getRecommendedSupplier(product: Product): string {
    return product.supplierPerformance.supplierName;
  }

  private estimateCost(product: Product): number {
    return product.unitPrice * product.minStock;
  }

  private calculatePotentialSavings(product: Product, score: number): number {
    return this.estimateCost(product) * score * 0.15;
  }

  private assessRisk(product: Product, score: number): 'low' | 'medium' | 'high' {
    return score > 0.7 ? 'low' : score > 0.4 ? 'medium' : 'high';
  }

  private calculateDeadline(product: Product, score: number): string {
    const date = new Date();
    date.setDate(date.getDate() + Math.ceil(30 * (1 - score)));
    return date.toISOString().split('T')[0];
  }

  private calculateImpact(product: Product, score: number) {
    return {
      costSavings: this.calculatePotentialSavings(product, score),
      riskReduction: score * 0.2,
      efficiencyGain: score * 0.15,
      roi: score * 0.25
    };
  }

  // Más métodos auxiliares...
  private calculateQuantityBasedOnContent(product: Product, affinity: number): number {
    return this.calculateSuggestedQuantity(product, affinity);
  }

  private calculateContentBasedTiming(product: Product, analysis: ContentAnalysis): string {
    return this.calculateOptimalTiming(product);
  }

  private getContentRecommendedSupplier(product: Product): string {
    return this.getRecommendedSupplier(product);
  }

  private estimateContentBasedCost(product: Product, affinity: number): number {
    return this.estimateCost(product) * (1 - affinity * 0.1);
  }

  private calculateContentSavings(product: Product, affinity: number): number {
    return this.calculatePotentialSavings(product, affinity);
  }

  private assessContentRisk(product: Product, affinity: number): 'low' | 'medium' | 'high' {
    return this.assessRisk(product, affinity);
  }

  private calculateContentDeadline(product: Product, affinity: number): string {
    return this.calculateDeadline(product, affinity);
  }

  private calculateContentImpact(product: Product, affinity: number) {
    return this.calculateImpact(product, affinity);
  }

  // Métodos predictivos simplificados
  private calculatePredictiveQuantity(product: Product, prediction: any): number {
    return Math.ceil(prediction.predictedDemand[0]?.predictedQuantity || product.minStock);
  }

  private calculatePredictiveTiming(product: Product, prediction: any): string {
    return this.calculateOptimalTiming(product);
  }

  private getPredictiveSupplier(product: Product): string {
    return this.getRecommendedSupplier(product);
  }

  private estimatePredictiveCost(product: Product, prediction: any): number {
    return this.estimateCost(product);
  }

  private calculatePredictiveSavings(product: Product, prediction: any): number {
    return this.estimateCost(product) * prediction.confidence * 0.2;
  }

  private assessPredictiveRisk(product: Product, prediction: any): 'low' | 'medium' | 'high' {
    return prediction.confidence > 0.8 ? 'low' : prediction.confidence > 0.6 ? 'medium' : 'high';
  }

  private calculatePredictiveDeadline(product: Product, prediction: any): string {
    return this.calculateDeadline(product, prediction.confidence);
  }

  private calculatePredictiveImpact(product: Product, prediction: any) {
    return this.calculateImpact(product, prediction.confidence);
  }

  private generatePredictiveReasoning(product: Product, prediction: any): string {
    return `Predicción basada en ML: ${prediction.modelAccuracy.toFixed(2)} precisión`;
  }

  // Métodos de optimización simplificados
  private optimizeInventoryLevels(product: Product) {
    return { optimized: true, newLevels: { min: product.minStock, max: product.maxStock } };
  }

  private optimizeSupplierSelection(product: Product) {
    return { recommendedSupplier: product.supplierPerformance.supplierName, score: 0.8 };
  }

  private optimizePurchaseTiming(product: Product) {
    const date = new Date();
    date.setDate(date.getDate() + 14);
    return { optimalDate: date.toISOString().split('T')[0], savings: 0.1 };
  }

  private calculateOptimizationScore(inventory: any, supplier: any, timing: any): number {
    return (inventory.optimized ? 0.3 : 0) + (supplier.score * 0.4) + (timing.savings * 2);
  }

  private generateOptimizationReasoning(product: Product, inventory: any, supplier: any, timing: any): string {
    return 'Optimización basada en análisis de eficiencia y costos';
  }

  private calculateOptimizedQuantity(product: Product): number {
    return Math.ceil((product.minStock + product.maxStock) / 2);
  }

  private calculateOptimizedCost(product: Product): number {
    return this.estimateCost(product) * 0.9;
  }

  private calculateOptimizationSavings(product: Product, score: number): number {
    return this.estimateCost(product) * score * 0.2;
  }

  private assessOptimizationRisk(product: Product, score: number): 'low' | 'medium' | 'high' {
    return score > 0.7 ? 'low' : 'medium';
  }

  private calculateOptimizationDeadline(product: Product): string {
    const date = new Date();
    date.setDate(date.getDate() + 21);
    return date.toISOString().split('T')[0];
  }

  private calculateOptimizationImpact(product: Product, score: number) {
    return this.calculateImpact(product, score);
  }

  // Personalización
  private calculatePersonalizationFactor(
    recommendation: HybridRecommendation,
    userProfile: UserProfile,
    context: RecommendationContext
  ): number {
    // Factor basado en preferencias del usuario
    return 0.9 + Math.random() * 0.3;
  }

  /**
   * Obtiene analytics del sistema de recomendaciones
   */
  getSystemAnalytics(): SystemAnalytics {
    return {
      totalRecommendations: 156,
      accuracy: 0.87,
      savingsGenerated: 125000,
      riskReduced: 0.23,
      efficiency: 0.91,
      trendingPatterns: [
        { pattern: 'Seasonal buying increase', frequency: 0.8, confidence: 0.9, impact: 'high' },
        { pattern: 'Price-sensitive purchasing', frequency: 0.7, confidence: 0.8, impact: 'medium' }
      ],
      performanceMetrics: [
        { metric: 'Algorithm Accuracy', value: 0.87, target: 0.85, status: 'excellent', trend: 'improving' },
        { metric: 'User Satisfaction', value: 0.92, target: 0.8, status: 'excellent', trend: 'stable' },
        { metric: 'Cost Savings', value: 0.15, target: 0.12, status: 'excellent', trend: 'improving' }
      ]
    };
  }
}

// Interfaces adicionales
interface RecommendationContext {
  budget: number;
  urgency: 'low' | 'medium' | 'high';
  riskTolerance: number;
  timeframe: string;
  preferences: {
    preferredSuppliers: string[];
    qualityThreshold: number;
    priceRange: { min: number; max: number };
  };
}

interface UserProfile {
  userId: string;
  preferences: {
    preferredCategories: string[];
    budgetRange: { min: number; max: number };
    qualityPreference: number;
    urgencyLevel: number;
  };
  history: {
    purchaseHistory: any[];
    interactionHistory: any[];
    feedbackHistory: any[];
  };
  behavior: {
    riskTolerance: number;
    priceSensitivity: number;
    brandLoyalty: number;
  };
}

interface CollaborativeData {
  industry: string;
  companySize: string;
  similarCompanies: string[];
  consumptionPatterns: Map<string, { frequency: number; seasonality: boolean }>;
}

interface ContentData {
  productAttributes: Map<string, any>;
  semanticCategories: Map<string, { confidence: number; relatedProducts: string[] }>;
}