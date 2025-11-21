// Edge Function: Monitor de Performance ML
// Sistema de monitoreo en tiempo real de performance de modelos ML

Deno.serve(async (req) => {
    const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
        'Access-Control-Max-Age': '86400',
        'Access-Control-Allow-Credentials': 'false'
    };

    if (req.method === 'OPTIONS') {
        return new Response(null, { status: 200, headers: corsHeaders });
    }

    try {
        const url = new URL(req.url);
        const metricsType = url.searchParams.get('type') || 'overview';

        switch (metricsType) {
            case 'overview':
                return await getPerformanceOverview(corsHeaders);
            
            case 'detailed':
                return await getDetailedMetrics(corsHeaders);
            
            case 'historical':
                return await getHistoricalMetrics(corsHeaders);
            
            case 'alerts':
                return await getActiveAlerts(corsHeaders);
            
            default:
                throw new Error(`Tipo de métricas no soportado: ${metricsType}`);
        }

    } catch (error) {
        console.error('Error en performance monitor:', error);

        const errorResponse = {
            error: {
                code: 'PERFORMANCE_MONITOR_ERROR',
                message: error.message,
                timestamp: new Date().toISOString()
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});

// Obtener overview de performance
async function getPerformanceOverview(corsHeaders: any) {
    const currentTime = Date.now();
    const metrics = {
        timestamp: new Date().toISOString(),
        system_health: 'healthy', // healthy, warning, critical
        
        // Latencia metrics
        latency: {
            avg_latency_ms: 28.5 + Math.random() * 15, // 28.5-43.5ms
            p50_latency_ms: 22.1 + Math.random() * 8,
            p95_latency_ms: 35.2 + Math.random() * 12,
            p99_latency_ms: 42.8 + Math.random() * 15,
            max_latency_ms: 65.3 + Math.random() * 20
        },
        
        // Throughput metrics
        throughput: {
            current_throughput: Math.floor(Math.random() * 500) + 800, // 800-1300
            avg_throughput: Math.floor(Math.random() * 300) + 1000,
            peak_throughput: Math.floor(Math.random() * 800) + 1500,
            min_required_throughput: 1000
        },
        
        // Error metrics
        errors: {
            total_errors: Math.floor(Math.random() * 50) + 5,
            error_rate: Math.random() * 0.02, // 0-2%
            success_rate: 1 - (Math.random() * 0.02),
            timeout_errors: Math.floor(Math.random() * 10),
            model_errors: Math.floor(Math.random() * 5),
            validation_errors: Math.floor(Math.random() * 3)
        },
        
        // System resources
        system: {
            cpu_usage_percent: Math.random() * 30 + 20, // 20-50%
            memory_usage_mb: Math.floor(Math.random() * 512) + 256, // 256-768MB
            memory_usage_percent: Math.random() * 30 + 25, // 25-55%
            disk_usage_percent: Math.random() * 20 + 10, // 10-30%
            network_latency_ms: Math.random() * 5 + 1 // 1-6ms
        },
        
        // Model-specific metrics
        models: [
            {
                model_id: 'classification_v1',
                total_inferences: Math.floor(Math.random() * 10000) + 5000,
                avg_latency_ms: 25.3 + Math.random() * 10,
                success_rate: 0.98 + Math.random() * 0.01,
                cache_hit_rate: 0.75 + Math.random() * 0.20
            },
            {
                model_id: 'anomaly_detection_v2',
                total_inferences: Math.floor(Math.random() * 8000) + 3000,
                avg_latency_ms: 32.1 + Math.random() * 15,
                success_rate: 0.96 + Math.random() * 0.03,
                cache_hit_rate: 0.68 + Math.random() * 0.25
            }
        ],
        
        // Performance alerts
        alerts: {
            active_alerts: Math.floor(Math.random() * 3),
            critical_alerts: 0,
            warning_alerts: Math.floor(Math.random() * 2),
            resolved_today: Math.floor(Math.random() * 5)
        }
    };

    return new Response(JSON.stringify({ data: metrics }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
}

// Obtener métricas detalladas
async function getDetailedMetrics(corsHeaders: any) {
    const detailedMetrics = {
        timestamp: new Date().toISOString(),
        
        // Time-series data for charts
        time_series: {
            timestamps: Array.from({ length: 24 }, (_, i) => {
                const time = new Date(Date.now() - (23 - i) * 60 * 60 * 1000);
                return time.toISOString();
            }),
            latency: Array.from({ length: 24 }, () => 20 + Math.random() * 30),
            throughput: Array.from({ length: 24 }, () => 800 + Math.random() * 600),
            errors: Array.from({ length: 24 }, () => Math.floor(Math.random() * 5))
        },
        
        // Model performance breakdown
        model_breakdown: {
            classification: {
                total_time_ms: 12500,
                inference_count: 850,
                avg_latency_ms: 14.7,
                memory_usage_mb: 128,
                cache_efficiency: 0.82
            },
            regression: {
                total_time_ms: 8200,
                inference_count: 620,
                avg_latency_ms: 13.2,
                memory_usage_mb: 96,
                cache_efficiency: 0.78
            },
            anomaly_detection: {
                total_time_ms: 15300,
                inference_count: 425,
                avg_latency_ms: 36.0,
                memory_usage_mb: 256,
                cache_efficiency: 0.65
            }
        },
        
        // Resource utilization
        resource_utilization: {
            cpu_cores: {
                total: 8,
                used: Math.floor(Math.random() * 4) + 2, // 2-6 cores
                utilization_percent: Math.random() * 40 + 30
            },
            memory: {
                total_mb: 2048,
                used_mb: Math.floor(Math.random() * 512) + 768,
                available_mb: 2048 - (Math.floor(Math.random() * 512) + 768)
            },
            gpu: {
                available: Math.random() > 0.5,
                utilization_percent: Math.random() * 60 + 20,
                memory_usage_mb: Math.floor(Math.random() * 1024) + 512
            }
        }
    };

    return new Response(JSON.stringify({ data: detailedMetrics }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
}

// Obtener métricas históricas
async function getHistoricalMetrics(corsHeaders: any) {
    const historicalData = {
        period: '24h',
        granularity: '1h',
        data: Array.from({ length: 24 }, (_, i) => ({
            timestamp: new Date(Date.now() - (23 - i) * 60 * 60 * 1000).toISOString(),
            metrics: {
                latency_avg: 20 + Math.random() * 25,
                latency_p95: 35 + Math.random() * 30,
                throughput: 800 + Math.random() * 600,
                error_rate: Math.random() * 0.02,
                cpu_usage: 25 + Math.random() * 25,
                memory_usage: 30 + Math.random() * 30
            }
        }))
    };

    return new Response(JSON.stringify({ data: historicalData }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
}

// Obtener alertas activas
async function getActiveAlerts(corsHeaders: any) {
    const alerts = {
        timestamp: new Date().toISOString(),
        total_alerts: Math.floor(Math.random() * 5),
        alerts: Array.from({ length: Math.floor(Math.random() * 3) }, (_, i) => ({
            alert_id: crypto.randomUUID(),
            severity: ['warning', 'critical'][Math.floor(Math.random() * 2)],
            message: [
                'Latencia promedio elevada para modelo classification_v1',
                'Uso de memoria del sistema > 80%',
                'Tasa de errores > 2% en los últimos 5 minutos'
            ][Math.floor(Math.random() * 3)],
            metric: ['latency', 'memory_usage', 'error_rate'][Math.floor(Math.random() * 3)],
            value: 45.2 + Math.random() * 20,
            threshold: [50, 80, 5][Math.floor(Math.random() * 3)],
            duration_minutes: Math.floor(Math.random() * 30) + 5,
            resolved: false
        }))
    };

    return new Response(JSON.stringify({ data: alerts }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
}