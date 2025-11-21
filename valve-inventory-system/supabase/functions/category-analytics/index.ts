import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
  'Access-Control-Max-Age': '86400',
  'Access-Control-Allow-Credentials': 'false'
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { action, categoryId, dateRange, analyticsType, filters } = await req.json();

    if (action === 'get_usage_metrics') {
      // Obtener métricas de uso por categoría
      const metrics = await getCategoryUsageMetrics(categoryId, dateRange, filters);
      
      return new Response(
        JSON.stringify({ data: metrics }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    if (action === 'get_product_distribution') {
      // Obtener distribución de productos
      const distribution = await getProductDistribution(dateRange, filters);
      
      return new Response(
        JSON.stringify({ data: distribution }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    if (action === 'get_profitability_analysis') {
      // Análisis de rentabilidad por categoría
      const analysis = await getProfitabilityAnalysis(categoryId, dateRange);
      
      return new Response(
        JSON.stringify({ data: analysis }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    if (action === 'get_categorization_effectiveness') {
      // Efectividad de categorización
      const effectiveness = await getCategorizationEffectiveness(filters);
      
      return new Response(
        JSON.stringify({ data: effectiveness }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    if (action === 'get_optimization_suggestions') {
      // Sugerencias de optimización
      const suggestions = await getOptimizationSuggestions(filters);
      
      return new Response(
        JSON.stringify({ data: suggestions }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    if (action === 'generate_report') {
      // Generar reporte automatizado
      const { reportType, includeCharts, format } = await req.json();
      const report = await generateAutomatedReport(reportType, dateRange, includeCharts, format);
      
      return new Response(
        JSON.stringify({ data: report }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    if (action === 'get_trend_analysis') {
      // Análisis de tendencias
      const trends = await getTrendAnalysis(categoryId, dateRange);
      
      return new Response(
        JSON.stringify({ data: trends }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    if (action === 'compare_categories') {
      // Comparar rendimiento entre categorías
      const { categoryIds } = await req.json();
      const comparison = await compareCategoryPerformance(categoryIds, dateRange);
      
      return new Response(
        JSON.stringify({ data: comparison }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    if (action === 'get_dashboard_data') {
      // Datos para dashboard de analytics
      const dashboard = await getAnalyticsDashboard(filters);
      
      return new Response(
        JSON.stringify({ data: dashboard }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    if (action === 'export_analytics') {
      // Exportar datos de analytics
      const { format = 'csv', dateRange: exportRange } = await req.json();
      const exportData = await exportAnalyticsData(format, exportRange);
      
      return new Response(
        JSON.stringify({ data: exportData }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    throw new Error('Acción no válida');

  } catch (error) {
    return new Response(
      JSON.stringify({
        error: {
          code: 'CATEGORY_ANALYTICS_ERROR',
          message: error.message
        }
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});

// Funciones de analytics
async function getCategoryUsageMetrics(categoryId: string | null, dateRange: any, filters: any) {
  const startDate = dateRange?.start || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const endDate = dateRange?.end || new Date();

  // Simular datos de métricas
  const metrics = {
    category_id: categoryId,
    date_range: { start: startDate, end: endDate },
    usage_frequency: {
      daily_average: 45.2,
      weekly_total: 316,
      monthly_total: 1342,
      peak_usage_day: '2023-11-15',
      trend: 'increasing'
    },
    access_patterns: {
      peak_hours: ['09:00', '10:00', '14:00', '15:00'],
      low_usage_hours: ['22:00', '23:00', '00:00', '01:00'],
      weekday_preference: ['Monday', 'Tuesday', 'Wednesday'],
      weekend_usage: 0.15
    },
    user_engagement: {
      unique_users: 156,
      returning_users: 89,
      user_retention_rate: 0.67,
      average_session_duration: '12:34',
      bounce_rate: 0.23
    },
    performance_metrics: {
      search_success_rate: 0.89,
      browse_to_purchase: 0.34,
      category_page_views: 2340,
      average_clicks_per_view: 2.8
    },
    growth_metrics: {
      month_over_month: 0.15,
      year_over_year: 0.23,
      seasonal_factor: 1.1,
      growth_rate: 'positive'
    }
  };

  return metrics;
}

async function getProductDistribution(dateRange: any, filters: any) {
  const distribution = {
    total_categories: 25,
    total_products: 15847,
    distribution_data: [
      {
        category: 'Válvulas Industriales',
        product_count: 4234,
        percentage: 26.7,
        revenue_share: 32.1,
        growth_rate: 0.08
      },
      {
        category: 'Componentes de Control',
        product_count: 3156,
        percentage: 19.9,
        revenue_share: 24.3,
        growth_rate: 0.12
      },
      {
        category: 'Equipos de Seguridad',
        product_count: 2876,
        percentage: 18.1,
        revenue_share: 19.8,
        growth_rate: 0.06
      },
      {
        category: 'Instrumentación',
        product_count: 2134,
        percentage: 13.5,
        revenue_share: 11.2,
        growth_rate: 0.15
      },
      {
        category: 'Accesorios',
        product_count: 3447,
        percentage: 21.8,
        revenue_share: 12.6,
        growth_rate: -0.02
      }
    ],
    top_performing_categories: [
      {
        name: 'Válvulas Industriales',
        score: 94.2,
        trend: 'up'
      },
      {
        name: 'Componentes de Control',
        score: 89.7,
        trend: 'up'
      }
    ],
    underperforming_categories: [
      {
        name: 'Accesorios',
        score: 45.3,
        trend: 'down',
        suggestions: ['Mejorar categorización', 'Consolidar productos']
      }
    ],
    category_health: {
      healthy: 18,
      needs_attention: 5,
      critical: 2
    }
  };

  return distribution;
}

async function getProfitabilityAnalysis(categoryId: string | null, dateRange: any) {
  const analysis = {
    category_id: categoryId,
    date_range: dateRange,
    profitability_metrics: {
      total_revenue: 2456789.45,
      total_profit: 892456.78,
      overall_margin: 0.363,
      profit_per_product: 156.78,
      revenue_per_category: 98271.58
    },
    category_breakdown: [
      {
        category: 'Válvulas Industriales',
        revenue: 789456.23,
        profit: 287123.45,
        margin: 0.364,
        products: 4234,
        avg_price: 186.45,
        trend: 'positive'
      },
      {
        category: 'Componentes de Control',
        revenue: 596234.12,
        profit: 198234.67,
        margin: 0.332,
        products: 3156,
        avg_price: 189.02,
        trend: 'positive'
      },
      {
        category: 'Equipos de Seguridad',
        revenue: 487321.89,
        profit: 156789.23,
        margin: 0.322,
        products: 2876,
        avg_price: 169.45,
        trend: 'stable'
      }
    ],
    profitability_trends: {
      monthly_progression: [
        { month: '2023-07', revenue: 234567, profit: 84567, margin: 0.36 },
        { month: '2023-08', revenue: 256789, profit: 92345, margin: 0.36 },
        { month: '2023-09', revenue: 245678, profit: 89234, margin: 0.36 },
        { month: '2023-10', revenue: 267890, profit: 96789, margin: 0.36 }
      ],
      seasonal_patterns: {
        q1: { revenue: 712345, margin: 0.35 },
        q2: { revenue: 789012, margin: 0.37 },
        q3: { revenue: 734567, margin: 0.36 },
        q4: { revenue: 820865, margin: 0.38 }
      }
    },
    recommendations: [
      {
        category: 'Válvulas Industriales',
        action: 'expand',
        reason: 'Alta rentabilidad y demanda creciente',
        potential_revenue_increase: 0.15
      },
      {
        category: 'Accesorios',
        action: 'optimize',
        reason: 'Margen bajo, revisar precios y costos',
        potential_margin_improvement: 0.05
      }
    ]
  };

  return analysis;
}

async function getCategorizationEffectiveness(filters: any) {
  const effectiveness = {
    overall_score: 0.87,
    metrics: {
      correct_categorizations: 0.89,
      user_satisfaction: 0.85,
      search_accuracy: 0.92,
      browse_completion: 0.83,
      category_clarity: 0.81
    },
    issues: [
      {
        type: 'misclassification',
        category: 'Equipos de Seguridad',
        rate: 0.15,
        description: '15% de productos mal categorizados',
        impact: 'high'
      },
      {
        type: 'ambiguous_categories',
        categories: ['Componentes Generales', 'Accesorios Varios'],
        rate: 0.22,
        description: 'Categorías demasiado amplias',
        impact: 'medium'
      }
    ],
    improvements: [
      {
        area: 'Categoría Padre',
        current_effectiveness: 0.78,
        potential_improvement: 0.12,
        actions: ['Refinir criterios', 'Mejorar descripciones']
      },
      {
        area: 'Auto-clasificación',
        current_effectiveness: 0.82,
        potential_improvement: 0.15,
        actions: ['Entrenar modelo ML', 'Ajustar algoritmo']
      }
    ],
    benchmarking: {
      industry_average: 0.73,
      best_practice: 0.91,
      current_position: 'above_average',
      improvement_needed: 0.04
    }
  };

  return effectiveness;
}

async function getOptimizationSuggestions(filters: any) {
  const suggestions = {
    structural: [
      {
        type: 'consolidation',
        title: 'Consolidar categorías similares',
        description: 'Las categorías "Componentes Generales" y "Accesorios Varios" tienen alta similitud',
        impact: 'medium',
        effort: 'low',
        expected_benefit: 'Reducir confusión del usuario, mejorar búsqueda',
        categories_involved: ['cat-1', 'cat-2'],
        recommendation_score: 8.5
      },
      {
        type: 'restructuring',
        title: 'Reorganizar jerarquía de Válvulas',
        description: 'Crear subcategorías por tipo de válvula para mejor organización',
        impact: 'high',
        effort: 'medium',
        expected_benefit: 'Mejor navegación, productos más fáciles de encontrar',
        categories_involved: ['cat-3'],
        recommendation_score: 9.2
      }
    ],
    content: [
      {
        type: 'description_improvement',
        title: 'Mejorar descripciones de categorías',
        description: '5 categorías tienen descripciones ambiguas o insuficientes',
        impact: 'medium',
        effort: 'low',
        expected_benefit: 'Mejor comprensión de categorías',
        categories_involved: ['cat-4', 'cat-5', 'cat-6'],
        recommendation_score: 7.8
      }
    ],
    performance: [
      {
        type: 'search_optimization',
        title: 'Optimizar algoritmo de búsqueda',
        description: 'Implementar búsqueda semántica para mejor matching',
        impact: 'high',
        effort: 'high',
        expected_benefit: '20% mejora en precisión de búsqueda',
        recommendation_score: 9.0
      }
    ],
    priority_suggestions: [
      {
        title: 'Reorganizar jerarquía de Válvulas',
        priority: 1,
        reason: 'Alto impacto con esfuerzo medio',
        estimated_impact: '15% mejora en experiencia de usuario'
      },
      {
        title: 'Consolidar categorías similares',
        priority: 2,
        reason: 'Bajo esfuerzo, mejora clara en organización',
        estimated_impact: '8% reducción en tiempo de búsqueda'
      }
    ]
  };

  return suggestions;
}

async function generateAutomatedReport(reportType: string, dateRange: any, includeCharts: boolean, format: string) {
  const report = {
    report_id: `report-${Date.now()}`,
    report_type: reportType,
    generated_at: new Date().toISOString(),
    date_range: dateRange,
    format,
    charts_included: includeCharts,
    sections: []
  };

  if (reportType === 'comprehensive') {
    report.sections = [
      {
        title: 'Resumen Ejecutivo',
        content: 'Análisis completo del rendimiento de categorías',
        metrics: {
          total_revenue: 2456789,
          total_categories: 25,
          growth_rate: 0.12,
          top_performer: 'Válvulas Industriales'
        }
      },
      {
        title: 'Análisis de Distribución',
        content: 'Distribución de productos y revenue por categoría',
        charts: includeCharts ? ['pie_chart', 'bar_chart'] : []
      },
      {
        title: 'Tendencias y Patrones',
        content: 'Análisis de tendencias temporales',
        charts: includeCharts ? ['line_chart', 'trend_analysis'] : []
      },
      {
        title: 'Recomendaciones',
        content: 'Sugerencias de optimización',
        actionable_items: 5
      }
    ];
  }

  return report;
}

async function getTrendAnalysis(categoryId: string | null, dateRange: any) {
  const trends = {
    category_id: categoryId,
    analysis_period: dateRange,
    key_trends: [
      {
        metric: 'product_count',
        trend: 'increasing',
        growth_rate: 0.15,
        confidence: 0.92,
        description: 'Crecimiento consistente en número de productos'
      },
      {
        metric: 'revenue',
        trend: 'increasing',
        growth_rate: 0.12,
        confidence: 0.88,
        description: 'Tendencia positiva en ingresos'
      },
      {
        metric: 'user_engagement',
        trend: 'stable',
        growth_rate: 0.02,
        confidence: 0.75,
        description: 'Engagement estable con ligera tendencia positiva'
      }
    ],
    seasonal_patterns: {
      peak_months: ['October', 'November', 'December'],
      low_months: ['January', 'February'],
      seasonal_factor: 1.3
    },
    predictions: {
      next_month: {
        revenue_projection: 267890,
        confidence_interval: [245000, 290000],
        confidence_level: 0.85
      },
      next_quarter: {
        growth_projection: 0.18,
        confidence_interval: [0.12, 0.24],
        confidence_level: 0.78
      }
    },
    anomalies: [
      {
        date: '2023-10-15',
        metric: 'revenue',
        expected: 85000,
        actual: 120000,
        deviation: 0.41,
        reason: 'Promoción especial'
      }
    ]
  };

  return trends;
}

async function compareCategoryPerformance(categoryIds: string[], dateRange: any) {
  const comparison = {
    categories: [],
    metrics_compared: [
      'revenue',
      'profit_margin',
      'product_count',
      'user_engagement',
      'growth_rate'
    ],
    ranking: []
  };

  // Simular datos de comparación
  for (const categoryId of categoryIds) {
    comparison.categories.push({
      id: categoryId,
      name: `Categoría ${categoryId}`,
      metrics: {
        revenue: Math.random() * 500000 + 100000,
        profit_margin: Math.random() * 0.4 + 0.2,
        product_count: Math.floor(Math.random() * 1000 + 100),
        user_engagement: Math.random() * 100 + 50,
        growth_rate: Math.random() * 0.3 - 0.1
      }
    });
  }

  // Crear ranking por diferentes métricas
  const metrics = ['revenue', 'profit_margin', 'product_count', 'user_engagement', 'growth_rate'];
  for (const metric of metrics) {
    const ranking = comparison.categories
      .sort((a, b) => b.metrics[metric] - a.metrics[metric])
      .map((cat, index) => ({ category_id: cat.id, rank: index + 1, value: cat.metrics[metric] }));
    
    comparison.ranking.push({ metric, ranking });
  }

  return comparison;
}

async function getAnalyticsDashboard(filters: any) {
  const dashboard = {
    key_metrics: {
      total_categories: 25,
      total_products: 15847,
      monthly_revenue: 2456789,
      growth_rate: 0.12,
      categorization_accuracy: 0.87
    },
    charts: {
      category_performance: {
        type: 'bar_chart',
        data: [
          { category: 'Válvulas', value: 94.2 },
          { category: 'Componentes', value: 89.7 },
          { category: 'Seguridad', value: 85.3 }
        ]
      },
      revenue_distribution: {
        type: 'pie_chart',
        data: [
          { label: 'Válvulas', value: 32.1 },
          { label: 'Componentes', value: 24.3 },
          { label: 'Seguridad', value: 19.8 }
        ]
      },
      trend_overview: {
        type: 'line_chart',
        data: [
          { month: 'Jul', value: 234567 },
          { month: 'Ago', value: 256789 },
          { month: 'Sep', value: 245678 },
          { month: 'Oct', value: 267890 }
        ]
      }
    },
    alerts: [
      {
        type: 'warning',
        title: 'Categoría "Accesorios" bajo rendimiento',
        description: 'Margen de ganancia por debajo del promedio',
        severity: 'medium'
      },
      {
        type: 'info',
        title: 'Oportunidad de crecimiento',
        description: 'Válvulas Industriales muestran fuerte demanda',
        severity: 'low'
      }
    ],
    quick_actions: [
      { title: 'Reorganizar categorías', action: 'restructure' },
      { title: 'Generar reporte detallado', action: 'generate_report' },
      { title: 'Optimizar búsquedas', action: 'optimize_search' }
    ]
  };

  return dashboard;
}

async function exportAnalyticsData(format: string, dateRange: any) {
  const exportData = {
    export_id: `export-${Date.now()}`,
    format,
    date_range: dateRange,
    exported_at: new Date().toISOString(),
    data: {
      categories: 25,
      products: 15847,
      revenue: 2456789,
      profitability: 0.363
    },
    download_url: `https://example.com/exports/analytics-${Date.now()}.${format}`
  };

  return exportData;
}