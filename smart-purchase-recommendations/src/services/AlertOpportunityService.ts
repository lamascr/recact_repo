import { 
  OpportunityAlert, 
  Product, 
  PriceAnalysis, 
  DemandPrediction,
  SupplierPerformance
} from '../types';

export class AlertOpportunityService {
  private alertHistory: Map<string, OpportunityAlert> = new Map();
  private priceMonitors: Map<string, PriceMonitor> = new Map();
  private marketConditions: MarketConditions = {
    overall: 'stable',
    volatility: 0.3,
    trends: new Map()
  };

  constructor() {
    this.initializeMarketMonitoring();
  }

  /**
   * Monitorea y genera alertas de oportunidades automáticamente
   */
  async monitorOpportunities(
    products: Product[],
    priceAnalyses: Map<string, PriceAnalysis>,
    demandPredictions: Map<string, DemandPrediction>,
    supplierPerformances: SupplierPerformance[]
  ): Promise<OpportunityAlert[]> {
    
    const alerts: OpportunityAlert[] = [];

    // Monitoreo de caídas de precios
    const priceDropAlerts = await this.detectPriceDropOpportunities(products, priceAnalyses);
    alerts.push(...priceDropAlerts);

    // Monitoreo de descuentos por volumen
    const bulkDiscountAlerts = await this.detectBulkDiscountOpportunities(products);
    alerts.push(...bulkDiscountAlerts);

    // Monitoreo de compras estacionales
    const seasonalAlerts = await this.detectSeasonalBuyingOpportunities(products, demandPredictions);
    alerts.push(...seasonalAlerts);

    // Monitoreo de promociones de proveedores
    const supplierPromotionAlerts = await this.detectSupplierPromotionOpportunities(
      products, 
      supplierPerformances
    );
    alerts.push(...supplierPromotionAlerts);

    // Monitoreo de optimización de inventario
    const inventoryOptimizationAlerts = await this.detectInventoryOptimizationOpportunities(
      products, 
      demandPredictions
    );
    alerts.push(...inventoryOptimizationAlerts);

    // Monitoreo de condiciones de mercado favorables
    const marketConditionAlerts = await this.detectMarketConditionOpportunities(
      products, 
      priceAnalyses
    );
    alerts.push(...marketConditionAlerts);

    // Filtrar alertas duplicadas y priorizar
    const filteredAlerts = this.filterAndPrioritizeAlerts(alerts);
    
    // Actualizar historial
    this.updateAlertHistory(filteredAlerts);

    return filteredAlerts;
  }

  /**
   * Detecta oportunidades de caídas de precios
   */
  private async detectPriceDropOpportunities(
    products: Product[],
    priceAnalyses: Map<string, PriceAnalysis>
  ): Promise<OpportunityAlert[]> {
    const alerts: OpportunityAlert[] = [];

    for (const product of products) {
      const priceAnalysis = priceAnalyses.get(product.id);
      if (!priceAnalysis) continue;

      // Detectar caída significativa de precio
      const priceDropThreshold = 0.05; // 5% de caída
      const recentPrices = priceAnalysis.historicalPrices.slice(-7);
      
      if (recentPrices.length >= 2) {
        const currentPrice = recentPrices[recentPrices.length - 1].price;
        const previousPrice = recentPrices[recentPrices.length - 2].price;
        const priceChange = (currentPrice - previousPrice) / previousPrice;

        if (priceChange < -priceDropThreshold) {
          const severity = this.determinePriceDropSeverity(priceChange, priceAnalysis.priceVolatility);
          const potentialSavings = Math.abs(priceChange) * product.currentStock * currentPrice;

          alerts.push({
            id: `price_drop_${product.id}_${Date.now()}`,
            type: 'price_drops',
            title: `Caída de Precio Detectada: ${product.name}`,
            description: `Precio ha caído ${(Math.abs(priceChange) * 100).toFixed(1)}% en el último período. Oportunidad de compra inmediata.`,
            severity,
            actionable: true,
            expiresAt: this.calculateExpiryDate('price_drop'),
            potentialSavings,
            affectedProducts: [product.id],
            recommendedActions: [
              `Evaluar compra inmediata de ${product.name}`,
              'Comparar con precios de proveedores alternativos',
              'Considerar aumentar cantidad solicitada',
              'Verificar condiciones de envío'
            ]
          });
        }
      }

      // Detectar patrón de precios descendente
      const downwardTrend = this.detectDownwardTrend(recentPrices);
      if (downwardTrend.confidence > 0.7 && downwardTrend.duration >= 3) {
        alerts.push({
          id: `price_trend_${product.id}_${Date.now()}`,
          type: 'price_drops',
          title: `Tendencia Descendente Detectada: ${product.name}`,
          description: `Tendencia de precios descendente confirmada por ${downwardTrend.duration} períodos. Considerar timing de compra.`,
          severity: 'medium',
          actionable: true,
          expiresAt: this.calculateExpiryDate('trend_observation'),
          potentialSavings: downwardTrend.expectedSavings,
          affectedProducts: [product.id],
          recommendedActions: [
            'Posponer compra hasta que se confirme el piso de precios',
            'Establecer alertas de precio objetivo',
            'Monitorear condiciones de mercado',
            'Preparar órdenes de compra para cuando se confirme el cambio de tendencia'
          ]
        });
      }
    }

    return alerts;
  }

  /**
   * Detecta oportunidades de descuentos por volumen
   */
  private async detectBulkDiscountOpportunities(products: Product[]): Promise<OpportunityAlert[]> {
    const alerts: OpportunityAlert[] = [];

    for (const product of products) {
      const supplier = product.supplierPerformance;
      
      // Analizar si el volumen actual justifica descuentos
      const currentMonthlyVolume = this.estimateMonthlyVolume(product);
      const discountThreshold = this.getBulkDiscountThreshold(product.category);
      
      if (currentMonthlyVolume < discountThreshold * 0.8) {
        const potentialDiscount = this.calculatePotentialBulkDiscount(
          currentMonthlyVolume, 
          discountThreshold, 
          supplier
        );

        if (potentialDiscount > 0.05) { // 5% mínimo de descuento potencial
          const additionalQuantity = discountThreshold - currentMonthlyVolume;
          
          alerts.push({
            id: `bulk_discount_${product.id}_${Date.now()}`,
            type: 'bulk_discounts',
            title: `Oportunidad de Descuento por Volumen: ${product.name}`,
            description: `Aumentando pedidos a ${additionalQuantity.toFixed(0)} unidades adicionales se puede obtener ${(potentialDiscount * 100).toFixed(1)}% de descuento.`,
            severity: potentialDiscount > 0.15 ? 'high' : 'medium',
            actionable: true,
            expiresAt: this.calculateExpiryDate('bulk_discount'),
            potentialSavings: additionalQuantity * product.unitPrice * potentialDiscount,
            affectedProducts: [product.id],
            recommendedActions: [
              `Evaluar consolidación de pedidos: ${additionalQuantity.toFixed(0)} unidades adicionales`,
              'Negociar descuentos por volumen con proveedor actual',
              'Considerar pedidos de otros productos del mismo proveedor',
              'Analizar capacidad de almacenamiento'
            ]
          });
        }
      }

      // Detectar oportunidades de consolidación entre productos
      const consolidationOpportunity = this.detectConsolidationOpportunity(product, products);
      if (consolidationOpportunity) {
        alerts.push({
          id: `consolidation_${product.id}_${Date.now()}`,
          type: 'bulk_discounts',
          title: `Consolidación de Pedidos Sugerida: ${product.category}`,
          description: consolidationOpportunity.description,
          severity: 'medium',
          actionable: true,
          expiresAt: this.calculateExpiryDate('consolidation'),
          potentialSavings: consolidationOpportunity.savings,
          affectedProducts: consolidationOpportunity.affectedProducts,
          recommendedActions: consolidationOpportunity.actions
        });
      }
    }

    return alerts;
  }

  /**
   * Detecta oportunidades de compras estacionales
   */
  private async detectSeasonalBuyingOpportunities(
    products: Product[],
    demandPredictions: Map<string, DemandPrediction>
  ): Promise<OpportunityAlert[]> {
    const alerts: OpportunityAlert[] = [];
    const currentMonth = new Date().getMonth() + 1;

    for (const product of products) {
      const prediction = demandPredictions.get(product.id);
      if (!prediction) continue;

      // Identificar patrones estacionales
      const seasonalFactors = product.seasonalFactors;
      const currentSeasonalFactor = seasonalFactors.find(sf => sf.month === currentMonth);
      
      if (currentSeasonalFactor && currentSeasonalFactor.trend === 'increasing') {
        // Temporada alta identificada
        const expectedDemandIncrease = currentSeasonalFactor.factor - 1;
        const upcomingDemand = prediction.predictedDemand.slice(0, 30);
        const avgUpcomingDemand = upcomingDemand.reduce((sum, d) => sum + d.predictedQuantity, 0) / upcomingDemand.length;

        alerts.push({
          id: `seasonal_${product.id}_${Date.now()}`,
          type: 'seasonal_buying',
          title: `Temporada Alta Se Acerca: ${product.name}`,
          description: `Se espera un aumento de demanda del ${(expectedDemandIncrease * 100).toFixed(1)}%. Preparar stock adicional.`,
          severity: expectedDemandIncrease > 0.5 ? 'high' : 'medium',
          actionable: true,
          expiresAt: this.calculateExpiryDate('seasonal_preparation'),
          potentialSavings: avgUpcomingDemand * product.unitPrice * expectedDemandIncrease * 0.2,
          affectedProducts: [product.id],
          recommendedActions: [
            `Incrementar stock en ${(avgUpcomingDemand * expectedDemandIncrease).toFixed(0)} unidades`,
            'Confirmar disponibilidad con proveedores',
            'Evaluar precios actuales vs esperados durante la temporada',
            'Planificar logística de entrega antes del pico de demanda'
          ]
        });
      }

      // Detectar temporadas bajas para compras anticipadas
      const lowSeasonalFactor = seasonalFactors.find(sf => sf.month === currentMonth && sf.trend === 'decreasing');
      if (lowSeasonalFactor && lowSeasonalFactor.factor < 0.7) {
        alerts.push({
          id: `low_season_${product.id}_${Date.now()}`,
          type: 'seasonal_buying',
          title: `Temporada Baja - Oportunidad de Compra: ${product.name}`,
          description: 'Durante la temporada baja, los precios suelen ser más competitivos. Considerar compras para stock futuro.',
          severity: 'low',
          actionable: true,
          expiresAt: this.calculateExpiryDate('low_season_buying'),
          potentialSavings: product.currentStock * product.unitPrice * 0.1,
          affectedProducts: [product.id],
          recommendedActions: [
            'Aprovechar precios bajos de temporada baja',
            'Stockear para próximas temporadas altas',
            'Negociar mejores términos durante baja demanda',
            'Evaluar descuentos especiales de proveedores'
          ]
        });
      }
    }

    return alerts;
  }

  /**
   * Detecta promociones de proveedores
   */
  private async detectSupplierPromotionOpportunities(
    products: Product[],
    supplierPerformances: SupplierPerformance[]
  ): Promise<OpportunityAlert[]> {
    const alerts: OpportunityAlert[] = [];
    const supplierMap = new Map(supplierPerformances.map(sp => [sp.supplierId, sp]));

    // Agrupar productos por proveedor
    const productsBySupplier = new Map<string, Product[]>();
    for (const product of products) {
      if (!productsBySupplier.has(product.supplierId)) {
        productsBySupplier.set(product.supplierId, []);
      }
      productsBySupplier.get(product.supplierId)!.push(product);
    }

    for (const [supplierId, supplierProducts] of productsBySupplier) {
      const supplier = supplierMap.get(supplierId);
      if (!supplier) continue;

      // Evaluar rendimiento del proveedor
      const performanceScore = this.calculateSupplierPerformanceScore(supplier);
      
      if (performanceScore > 0.8 && supplier.lastDeliveryDate) {
        const daysSinceLastDelivery = Math.floor(
          (Date.now() - new Date(supplier.lastDeliveryDate).getTime()) / (1000 * 60 * 60 * 24)
        );

        // Sugerir promoción basada en buen rendimiento
        if (daysSinceLastDelivery <= 30) {
          const totalValue = supplierProducts.reduce((sum, p) => sum + (p.currentStock * p.unitPrice), 0);
          
          alerts.push({
            id: `supplier_promo_${supplierId}_${Date.now()}`,
            type: 'supplier_promotions',
            title: `Proveedor Destacado: ${supplier.supplierName}`,
            description: `Proveedor con excelente rendimiento (${(performanceScore * 100).toFixed(1)}%). Oportunidad de negociación especial.`,
            severity: 'medium',
            actionable: true,
            expiresAt: this.calculateExpiryDate('supplier_negotiation'),
            potentialSavings: totalValue * 0.08,
            affectedProducts: supplierProducts.map(p => p.id),
            recommendedActions: [
              'Negociar descuentos por fidelidad',
              'Solicitar términos de pago preferenciales',
              'Explorar productos adicionales del mismo proveedor',
              'Establecer partnership a largo plazo'
            ]
          });
        }
      }

      // Detectar oportunidades de mejora de términos
      const improvementAreas = this.identifySupplierImprovementAreas(supplier);
      if (improvementAreas.length > 0) {
        alerts.push({
          id: `supplier_improvement_${supplierId}_${Date.now()}`,
          type: 'supplier_promotions',
          title: `Mejora de Términos Sugerida: ${supplier.supplierName}`,
          description: `Áreas de mejora identificadas: ${improvementAreas.join(', ')}`,
          severity: 'low',
          actionable: true,
          expiresAt: this.calculateExpiryDate('supplier_improvement'),
          potentialSavings: 0,
          affectedProducts: supplierProducts.map(p => p.id),
          recommendedActions: [
            'Programar reunión de evaluación con proveedor',
            'Negociar mejoras en términos específicos',
            'Establecer KPIs de mejora mutuos',
            'Considerar incentivos por mejoras'
          ]
        });
      }
    }

    return alerts;
  }

  /**
   * Detecta oportunidades de optimización de inventario
   */
  private async detectInventoryOptimizationOpportunities(
    products: Product[],
    demandPredictions: Map<string, DemandPrediction>
  ): Promise<OpportunityAlert[]> {
    const alerts: OpportunityAlert[] = [];

    for (const product of products) {
      const prediction = demandPredictions.get(product.id);
      if (!prediction) continue;

      // Detectar sobre-stock
      const overstockThreshold = 1.5; // 150% del stock óptimo
      const predictedDemand30Days = prediction.predictedDemand.slice(0, 30);
      const avgPredictedDemand = predictedDemand30Days.reduce((sum, d) => sum + d.predictedQuantity, 0) / 30;
      
      const stockToDemandRatio = product.currentStock / (avgPredictedDemand || 1);
      
      if (stockToDemandRatio > overstockThreshold) {
        const excessStock = product.currentStock - (avgPredictedDemand * 1.2);
        const tiedCapital = excessStock * product.unitPrice;
        
        alerts.push({
          id: `overstock_${product.id}_${Date.now()}`,
          type: 'inventory_optimization',
          title: `Sobre-Stock Detectado: ${product.name}`,
          description: `${excessStock.toFixed(0)} unidades en exceso (${(stockToDemandRatio * 100).toFixed(1)}% del stock óptimo). Capital inmovilizado: $${tiedCapital.toLocaleString()}`,
          severity: 'high',
          actionable: true,
          expiresAt: this.calculateExpiryDate('overstock_resolution'),
          potentialSavings: tiedCapital * 0.05, // 5% de costo de oportunidad
          affectedProducts: [product.id],
          recommendedActions: [
            'Considerar promociones para acelerar rotación',
            'Transferir stock a otras ubicaciones',
            'Negociar devolución o cambio con proveedor',
            'Evaluar uso alternativo del producto'
          ]
        });
      }

      // Detectar sub-stock crítico
      const understockThreshold = 0.3; // 30% del stock mínimo
      if (stockToDemandRatio < understockThreshold) {
        const criticalStock = product.minStock * understockThreshold;
        const urgencyMultiplier = understockThreshold < 0.1 ? 2 : 1.5;
        
        alerts.push({
          id: `understock_${product.id}_${Date.now()}`,
          type: 'inventory_optimization',
          title: `Stock Crítico: ${product.name}`,
          description: `Stock por debajo del nivel mínimo. Reposición urgente requerida.`,
          severity: 'critical',
          actionable: true,
          expiresAt: this.calculateExpiryDate('urgent_restock'),
          potentialSavings: 0, // No hay savings, es prevención de pérdida
          affectedProducts: [product.id],
          recommendedActions: [
            'Compra inmediata de emergencia',
            'Contactar proveedor con urgencia',
            'Considerar proveedores alternativos',
            'Evaluar impacto en operaciones'
          ]
        });
      }

      // Detectar oportunidades de EOQ optimization
      const eoqOptimization = this.calculateEOQOptimization(product, prediction);
      if (eoqOptimization.potentialSavings > product.unitPrice * 10) {
        alerts.push({
          id: `eoq_${product.id}_${Date.now()}`,
          type: 'inventory_optimization',
          title: `Optimización EOQ Sugerida: ${product.name}`,
          description: `La cantidad económica de pedido podría generar ahorros de $${eoqOptimization.potentialSavings.toLocaleString()}`,
          severity: 'medium',
          actionable: true,
          expiresAt: this.calculateExpiryDate('eoq_optimization'),
          potentialSavings: eoqOptimization.potentialSavings,
          affectedProducts: [product.id],
          recommendedActions: [
            `Ajustar cantidad de pedido a ${eoqOptimization.optimalQuantity} unidades`,
            'Recalcular costos de mantenimiento',
            'Evaluar capacidad de almacenamiento',
            'Implementar sistema de reorder automático'
          ]
        });
      }
    }

    return alerts;
  }

  /**
   * Detecta oportunidades basadas en condiciones de mercado
   */
  private async detectMarketConditionOpportunities(
    products: Product[],
    priceAnalyses: Map<string, PriceAnalysis>
  ): Promise<OpportunityAlert[]> {
    const alerts: OpportunityAlert[] = [];
    
    // Analizar condiciones generales del mercado
    this.analyzeMarketConditions(products, priceAnalyses);
    
    // Detectar oportunidades de mercado general
    if (this.marketConditions.overall === 'declining' && this.marketConditions.volatility < 0.3) {
      alerts.push({
        id: 'market_opportunity_general',
        type: 'price_drops',
        title: 'Condiciones de Mercado Favorables',
        description: 'El mercado general muestra tendencia descendente estable. Oportunidad para compras estratégicas.',
        severity: 'high',
        actionable: true,
        expiresAt: this.calculateExpiryDate('market_opportunity'),
        potentialSavings: this.calculateMarketOpportunitySavings(products, priceAnalyses),
        affectedProducts: products.map(p => p.id),
        recommendedActions: [
          'Evaluar compras anticipadas de productos estratégicos',
          'Negociar contratos a futuro con precios garantizados',
          'Aprovechar descuentos por volumen',
          'Considerar productos sustitutos más económicos'
        ]
      });
    }

    // Detectar oportunidades específicas por categoría
    const categoryOpportunities = this.detectCategoryOpportunities(products, priceAnalyses);
    alerts.push(...categoryOpportunities);

    return alerts;
  }

  /**
   * Filtra y prioriza alertas
   */
  private filterAndPrioritizeAlerts(alerts: OpportunityAlert[]): OpportunityAlert[] {
    // Eliminar duplicados
    const uniqueAlerts = this.removeDuplicateAlerts(alerts);
    
    // Agrupar alertas relacionadas
    const groupedAlerts = this.groupRelatedAlerts(uniqueAlerts);
    
    // Priorizar por severidad y potencial de ahorro
    const prioritizedAlerts = groupedAlerts.sort((a, b) => {
      const severityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
      const severityDiff = severityOrder[b.severity] - severityOrder[a.severity];
      
      if (severityDiff !== 0) return severityDiff;
      
      // Si misma severidad, priorizar por potencial de ahorro
      return b.potentialSavings - a.potentialSavings;
    });

    return prioritizedAlerts.slice(0, 50); // Top 50 alertas
  }

  /**
   * Actualiza el historial de alertas
   */
  private updateAlertHistory(alerts: OpportunityAlert[]): void {
    alerts.forEach(alert => {
      this.alertHistory.set(alert.id, alert);
    });
  }

  // Métodos auxiliares

  private initializeMarketMonitoring(): void {
    // Simular condiciones iniciales del mercado
    this.marketConditions.trends.set('steel', { direction: 'falling', strength: 0.3 });
    this.marketConditions.trends.set('electronics', { direction: 'stable', strength: 0.2 });
  }

  private determinePriceDropSeverity(priceChange: number, volatility: number): 'critical' | 'high' | 'medium' | 'low' {
    const magnitude = Math.abs(priceChange);
    if (magnitude > 0.15) return 'critical';
    if (magnitude > 0.1) return 'high';
    if (magnitude > 0.05) return 'medium';
    return 'low';
  }

  private detectDownwardTrend(prices: any[]): { confidence: number; duration: number; expectedSavings: number } {
    if (prices.length < 3) return { confidence: 0, duration: 0, expectedSavings: 0 };

    let decliningCount = 0;
    for (let i = 1; i < prices.length; i++) {
      if (prices[i].price < prices[i-1].price) decliningCount++;
    }

    const confidence = decliningCount / (prices.length - 1);
    const duration = decliningCount;
    const expectedSavings = (prices[0].price - prices[prices.length - 1].price) * 10; // Simulado

    return { confidence, duration, expectedSavings };
  }

  private calculateExpiryDate(alertType: string): string {
    const now = new Date();
    const expiryDays = {
      'price_drop': 7,
      'trend_observation': 14,
      'bulk_discount': 30,
      'consolidation': 21,
      'seasonal_preparation': 60,
      'low_season_buying': 45,
      'supplier_negotiation': 21,
      'supplier_improvement': 30,
      'overstock_resolution': 14,
      'urgent_restock': 3,
      'eoq_optimization': 30,
      'market_opportunity': 30
    };

    const days = expiryDays[alertType] || 7;
    now.setDate(now.getDate() + days);
    
    return now.toISOString();
  }

  private estimateMonthlyVolume(product: Product): number {
    // Estimar volumen mensual basado en historial de consumo
    const avgDailyConsumption = product.consumptionHistory
      .slice(-30)
      .reduce((sum, record) => sum + record.quantity, 0) / 30;
    
    return avgDailyConsumption * 30;
  }

  private getBulkDiscountThreshold(category: string): number {
    // Umbrales por categoría (simplificado)
    const thresholds: { [key: string]: number } = {
      'valves': 100,
      'pumps': 50,
      'fittings': 500,
      'electronics': 200,
      'default': 100
    };
    
    return thresholds[category] || thresholds['default'];
  }

  private calculatePotentialBulkDiscount(
    currentVolume: number, 
    threshold: number, 
    supplier: SupplierPerformance
  ): number {
    // Calcular descuento potencial basado en volumen adicional
    const additionalVolume = threshold - currentVolume;
    const discountRate = Math.min(0.25, (additionalVolume / threshold) * 0.2); // Hasta 25%
    
    // Ajustar por rendimiento del proveedor
    const performanceMultiplier = supplier.onTimeDeliveryRate * 0.5 + 
                                 supplier.qualityScore * 0.3 + 
                                 supplier.reliability * 0.2;
    
    return discountRate * performanceMultiplier;
  }

  private detectConsolidationOpportunity(product: Product, allProducts: Product[]): {
    description: string;
    savings: number;
    affectedProducts: string[];
    actions: string[];
  } | null {
    // Buscar otros productos del mismo proveedor
    const sameSupplierProducts = allProducts.filter(p => 
      p.supplierId === product.supplierId && p.id !== product.id
    );

    if (sameSupplierProducts.length > 0) {
      const totalValue = sameSupplierProducts.reduce((sum, p) => sum + (p.currentStock * p.unitPrice), 0);
      const potentialDiscount = totalValue * 0.05; // 5% de descuento por consolidación
      
      return {
        description: `Consolidar pedidos con ${product.supplierPerformance.supplierName} puede generar $${potentialDiscount.toLocaleString()} en descuentos`,
        savings: potentialDiscount,
        affectedProducts: [product.id, ...sameSupplierProducts.map(p => p.id)],
        actions: [
          'Evaluar consolidación de todos los pedidos del proveedor',
          'Negociar descuento adicional por volumen total',
          'Optimizar frecuencia de entregas',
          'Establecer calendario de pedidos consolidado'
        ]
      };
    }

    return null;
  }

  private calculateSupplierPerformanceScore(supplier: SupplierPerformance): number {
    return (
      supplier.onTimeDeliveryRate * 0.3 +
      supplier.qualityScore * 0.25 +
      supplier.reliability * 0.25 +
      supplier.priceCompetitiveness * 0.2
    );
  }

  private identifySupplierImprovementAreas(supplier: SupplierPerformance): string[] {
    const areas: string[] = [];
    
    if (supplier.onTimeDeliveryRate < 0.8) areas.push('entrega puntual');
    if (supplier.qualityScore < 0.8) areas.push('calidad');
    if (supplier.priceCompetitiveness < 0.7) areas.push('competitividad de precios');
    if (supplier.reliability < 0.8) areas.push('confiabilidad');
    
    return areas;
  }

  private calculateEOQOptimization(product: Product, prediction: DemandPrediction): {
    optimalQuantity: number;
    potentialSavings: number;
  } {
    // Calcular EOQ simplificado
    const annualDemand = prediction.predictedDemand.reduce((sum, d) => sum + d.predictedQuantity * 12, 0);
    const orderingCost = 100; // Costo fijo por orden
    const holdingCost = product.unitPrice * 0.2; // 20% del valor unitario
    
    const eoq = Math.sqrt((2 * annualDemand * orderingCost) / holdingCost);
    const currentOrderQuantity = product.minStock;
    
    const currentTotalCost = (annualDemand / currentOrderQuantity) * orderingCost + 
                           (currentOrderQuantity / 2) * holdingCost;
    const optimalTotalCost = (annualDemand / eoq) * orderingCost + 
                           (eoq / 2) * holdingCost;
    
    const potentialSavings = currentTotalCost - optimalTotalCost;
    
    return {
      optimalQuantity: Math.round(eoq),
      potentialSavings: Math.max(0, potentialSavings)
    };
  }

  private analyzeMarketConditions(products: Product[], priceAnalyses: Map<string, PriceAnalysis>): void {
    // Analizar tendencias generales
    const allVolatilities = Array.from(priceAnalyses.values()).map(pa => pa.priceVolatility);
    const avgVolatility = allVolatilities.reduce((sum, v) => sum + v, 0) / allVolatilities.length;
    
    this.marketConditions.volatility = avgVolatility;
    
    // Determinar condición general del mercado
    if (avgVolatility > 0.5) {
      this.marketConditions.overall = 'volatile';
    } else if (avgVolatility < 0.2) {
      this.marketConditions.overall = 'stable';
    } else {
      this.marketConditions.overall = 'moderate';
    }
  }

  private calculateMarketOpportunitySavings(products: Product[], priceAnalyses: Map<string, PriceAnalysis>): number {
    // Calcular potencial de ahorro basado en condiciones de mercado
    return products.reduce((total, product) => {
      const priceAnalysis = priceAnalyses.get(product.id);
      if (priceAnalysis) {
        const marketSavings = product.currentStock * product.unitPrice * priceAnalysis.priceVolatility * 0.1;
        return total + marketSavings;
      }
      return total;
    }, 0);
  }

  private detectCategoryOpportunities(products: Product[], priceAnalyses: Map<string, PriceAnalysis>): OpportunityAlert[] {
    const alerts: OpportunityAlert[] = [];
    const categoryGroups = new Map<string, Product[]>();

    // Agrupar por categoría
    products.forEach(product => {
      if (!categoryGroups.has(product.category)) {
        categoryGroups.set(product.category, []);
      }
      categoryGroups.get(product.category)!.push(product);
    });

    // Analizar cada categoría
    categoryGroups.forEach((categoryProducts, category) => {
      const categoryVolatility = categoryProducts.reduce((sum, product) => {
        const analysis = priceAnalyses.get(product.id);
        return sum + (analysis?.priceVolatility || 0);
      }, 0) / categoryProducts.length;

      if (categoryVolatility < 0.2) {
        // Categoría estable - buena para compras a largo plazo
        alerts.push({
          id: `category_stable_${category}`,
          type: 'price_drops',
          title: `Categoría Estable: ${category}`,
          description: `La categoría ${category} muestra estabilidad de precios. Oportunidad para contratos a largo plazo.`,
          severity: 'medium',
          actionable: true,
          expiresAt: this.calculateExpiryDate('market_opportunity'),
          potentialSavings: categoryProducts.reduce((sum, p) => sum + (p.currentStock * p.unitPrice * 0.05), 0),
          affectedProducts: categoryProducts.map(p => p.id),
          recommendedActions: [
            `Negociar contratos a largo plazo para productos de ${category}`,
            'Asegurar precios fijos por 6-12 meses',
            'Evaluar volúmenes anuales para mejores términos',
            'Considerar productos sustitutos en categorías volátiles'
          ]
        });
      }
    });

    return alerts;
  }

  private removeDuplicateAlerts(alerts: OpportunityAlert[]): OpportunityAlert[] {
    const unique = new Map<string, OpportunityAlert>();
    
    alerts.forEach(alert => {
      const key = `${alert.type}_${alert.title}`;
      if (!unique.has(key) || unique.get(key)!.potentialSavings < alert.potentialSavings) {
        unique.set(key, alert);
      }
    });
    
    return Array.from(unique.values());
  }

  private groupRelatedAlerts(alerts: OpportunityAlert[]): OpportunityAlert[] {
    // Agrupar alertas relacionadas (simplificado)
    return alerts;
  }
}

// Interfaces adicionales
interface PriceMonitor {
  productId: string;
  targetPrice: number;
  alerts: AlertCondition[];
  lastUpdate: string;
}

interface AlertCondition {
  type: 'drop' | 'rise' | 'target';
  threshold: number;
  triggered: boolean;
}

interface MarketConditions {
  overall: 'stable' | 'volatile' | 'declining' | 'rising' | 'moderate';
  volatility: number;
  trends: Map<string, { direction: 'rising' | 'falling' | 'stable'; strength: number }>;
}