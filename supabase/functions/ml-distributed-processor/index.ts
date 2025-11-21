// Edge Function: Procesador ML Distribuido
// Sistema de distribución inteligente de carga para inferencia ML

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
        const startTime = Date.now();
        const requestData = await req.json();
        const { 
            batch_data, 
            model_id, 
            distribution_strategy = 'load_balanced',
            auto_scaling = true,
            max_nodes = 10 
        } = requestData;

        if (!batch_data || !model_id) {
            throw new Error('batch_data y model_id son requeridos');
        }

        // Validar batch data
        if (!Array.isArray(batch_data) || batch_data.length === 0) {
            throw new Error('batch_data debe ser un array no vacío');
        }

        // Procesar distribución distribuida
        const distributedResult = await processDistributedInference({
            batch_data,
            model_id,
            distribution_strategy,
            auto_scaling,
            max_nodes
        });

        const totalTime = Date.now() - startTime;

        const result = {
            success: true,
            batch_id: crypto.randomUUID(),
            model_id: model_id,
            total_items: batch_data.length,
            successful_inferences: distributedResult.success_count,
            failed_inferences: distributedResult.failure_count,
            
            performance: {
                total_time_ms: totalTime,
                avg_inference_time_ms: Math.floor(totalTime / batch_data.length),
                throughput_items_per_sec: Math.floor((batch_data.length / totalTime) * 1000),
                distributed_overhead_ms: distributedResult.distribution_overhead,
                node_utilization: distributedResult.node_stats
            },
            
            distribution: {
                strategy: distribution_strategy,
                nodes_used: distributedResult.nodes_used,
                auto_scaling_triggered: distributedResult.auto_scaling_triggered,
                load_balancing_efficiency: distributedResult.load_balance_efficiency,
                network_overhead_percent: distributedResult.network_overhead_percent
            },
            
            results: distributedResult.inference_results,
            
            monitoring: {
                memory_usage_per_node_mb: distributedResult.memory_usage,
                cpu_usage_percent: distributedResult.cpu_usage,
                cache_hit_rate: distributedResult.cache_hit_rate,
                error_breakdown: distributedResult.error_breakdown
            }
        };

        return new Response(JSON.stringify({ data: result }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Error en procesamiento distribuido:', error);

        const errorResponse = {
            error: {
                code: 'DISTRIBUTED_PROCESSING_ERROR',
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

// Procesar inferencia distribuida
async function processDistributedInference(params: any) {
    const { batch_data, model_id, distribution_strategy, auto_scaling, max_nodes } = params;
    
    // Simular selección de estrategia de distribución
    const nodes_available = Math.min(
        Math.max(2, Math.floor(batch_data.length / 50) + 1),
        max_nodes
    );
    
    // Determinar distribución
    let items_per_node: number[];
    if (distribution_strategy === 'load_balanced') {
        const base_items = Math.floor(batch_data.length / nodes_available);
        const remainder = batch_data.length % nodes_available;
        items_per_node = Array(nodes_available).fill(base_items);
        if (remainder > 0) {
            for (let i = 0; i < remainder; i++) {
                items_per_node[i]++;
            }
        }
    } else {
        // Equal distribution
        items_per_node = Array(nodes_available).fill(Math.floor(batch_data.length / nodes_available));
    }
    
    // Simular auto-scaling
    const auto_scaling_triggered = auto_scaling && batch_data.length > 1000;
    const final_nodes = auto_scaling_triggered ? Math.min(nodes_available * 2, max_nodes) : nodes_available;
    
    // Procesar inferencias distribuidas
    const inference_results = [];
    let success_count = 0;
    let failure_count = 0;
    
    for (let node_id = 0; node_id < final_nodes; node_id++) {
        const node_items = items_per_node[Math.min(node_id, items_per_node.length - 1)];
        
        // Simular procesamiento por nodo
        const node_results = await processNodeInferences(
            batch_data.slice(node_id * node_items, (node_id + 1) * node_items),
            model_id,
            node_id
        );
        
        inference_results.push(...node_results);
        success_count += node_results.filter(r => r.success).length;
        failure_count += node_results.filter(r => !r.success).length;
    }
    
    // Calcular estadísticas
    const distribution_overhead = Math.random() * 20 + 5; // 5-25ms
    const load_balance_efficiency = 0.85 + Math.random() * 0.14;
    const network_overhead_percent = (distribution_overhead / (batch_data.length * 15)) * 100;
    
    return {
        success_count,
        failure_count,
        inference_results,
        nodes_used: final_nodes,
        auto_scaling_triggered,
        distribution_overhead,
        load_balance_efficiency,
        network_overhead_percent: Math.min(network_overhead_percent, 10),
        node_stats: Array(final_nodes).fill(0).map((_, i) => ({
            node_id: i,
            utilization_percent: 60 + Math.random() * 30,
            items_processed: items_per_node[Math.min(i, items_per_node.length - 1)],
            processing_time_ms: Math.random() * 100 + 50
        })),
        memory_usage: Math.floor(Math.random() * 128) + 64,
        cpu_usage: Math.floor(Math.random() * 30) + 40,
        cache_hit_rate: 0.70 + Math.random() * 0.25,
        error_breakdown: {
            timeout: Math.floor(Math.random() * 3),
            validation: Math.floor(Math.random() * 2),
            model_error: Math.floor(Math.random() * 1)
        }
    };
}

// Procesar inferencias en un nodo específico
async function processNodeInferences(items: any[], model_id: string, node_id: number) {
    const results = [];
    
    for (const item of items) {
        // Simular latencia de inferencia (5-30ms)
        await new Promise(resolve => setTimeout(resolve, Math.random() * 25 + 5));
        
        // Simular fallos ocasionales (2% error rate)
        const success = Math.random() > 0.02;
        
        if (success) {
            results.push({
                success: true,
                item_index: items.indexOf(item),
                node_id: node_id,
                result: {
                    prediction: Math.random() * 100,
                    confidence: 0.80 + Math.random() * 0.19,
                    inference_time_ms: Math.random() * 25 + 5
                }
            });
        } else {
            results.push({
                success: false,
                item_index: items.indexOf(item),
                node_id: node_id,
                error: 'Inference timeout',
                error_code: 'TIMEOUT'
            });
        }
    }
    
    return results;
}