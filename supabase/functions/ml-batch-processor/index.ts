// Edge Function: Batch Processor ML Optimizado
// Procesamiento eficiente de lotes grandes con optimización de recursos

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
            batch_size = 32,
            optimization_level = 'balanced',
            parallel_processing = true,
            progress_tracking = true,
            resume_from = 0
        } = requestData;

        if (!batch_data || !Array.isArray(batch_data) || batch_data.length === 0) {
            throw new Error('batch_data debe ser un array no vacío');
        }

        if (!model_id) {
            throw new Error('model_id es requerido');
        }

        // Validar resume_from
        if (resume_from < 0 || resume_from >= batch_data.length) {
            throw new Error('resume_from debe estar entre 0 y la longitud del batch_data');
        }

        // Procesar batch optimizado
        const batchResult = await processOptimizedBatch({
            batch_data,
            model_id,
            batch_size,
            optimization_level,
            parallel_processing,
            progress_tracking,
            resume_from
        });

        const totalTime = Date.now() - startTime;

        const result = {
            success: true,
            batch_id: crypto.randomUUID(),
            model_id: model_id,
            total_items: batch_data.length,
            processed_items: batchResult.processed_items,
            skipped_items: resume_from,
            successful_items: batchResult.successful_items,
            failed_items: batchResult.failed_items,
            
            performance: {
                total_time_ms: totalTime,
                avg_processing_time_ms: Math.floor(totalTime / batchResult.processed_items),
                throughput_items_per_sec: Math.floor((batchResult.processed_items / totalTime) * 1000),
                efficiency_score: batchResult.efficiency_score,
                resource_optimization: batchResult.optimization_applied
            },
            
            batch_optimization: {
                optimal_batch_size: batchResult.optimal_batch_size,
                parallel_streams: batchResult.parallel_streams,
                memory_efficiency: batchResult.memory_efficiency,
                cpu_utilization: batchResult.cpu_utilization,
                gpu_acceleration: batchResult.gpu_acceleration
            },
            
            results: batchResult.results,
            
            resource_usage: {
                peak_memory_mb: batchResult.peak_memory_mb,
                avg_memory_mb: batchResult.avg_memory_mb,
                cpu_cores_used: batchResult.cpu_cores_used,
                estimated_cost_usd: batchResult.estimated_cost
            },
            
            progress_tracking: batchResult.progress_info
        };

        return new Response(JSON.stringify({ data: result }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Error en batch processing:', error);

        const errorResponse = {
            error: {
                code: 'BATCH_PROCESSING_ERROR',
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

// Procesar batch optimizado
async function processOptimizedBatch(params: any) {
    const { 
        batch_data, 
        model_id, 
        batch_size, 
        optimization_level, 
        parallel_processing, 
        progress_tracking, 
        resume_from 
    } = params;
    
    const remainingData = batch_data.slice(resume_from);
    const totalItems = remainingData.length;
    const optimalBatchSize = determineOptimalBatchSize(totalItems, optimization_level);
    const parallelStreams = parallel_processing ? Math.min(4, Math.ceil(totalItems / optimalBatchSize)) : 1;
    
    const results = [];
    let processed_items = 0;
    let successful_items = 0;
    let failed_items = 0;
    let peak_memory_mb = 0;
    let avg_memory_mb = 0;
    const progress_info = [];
    
    // Dividir en chunks para procesamiento
    const chunks = [];
    for (let i = 0; i < totalItems; i += optimalBatchSize) {
        chunks.push(remainingData.slice(i, i + optimalBatchSize));
    }
    
    // Procesar cada chunk
    for (let chunk_idx = 0; chunk_idx < chunks.length; chunk_idx++) {
        const chunk = chunks[chunk_idx];
        const chunk_start = resume_from + chunk_idx * optimalBatchSize;
        
        // Procesar chunk individual
        const chunkResults = await processChunk(chunk, model_id, chunk_idx);
        
        // Agregar índices y metadatos
        chunkResults.forEach((result, idx) => {
            const global_idx = chunk_start + idx;
            results.push({
                ...result,
                original_index: global_idx,
                chunk_id: chunk_idx
            });
            
            processed_items++;
            if (result.success) {
                successful_items++;
            } else {
                failed_items++;
            }
        });
        
        // Tracking de progreso
        if (progress_tracking) {
            const progress = Math.floor(((chunk_idx + 1) / chunks.length) * 100);
            progress_info.push({
                progress_percent: progress,
                items_processed: processed_items,
                timestamp: new Date().toISOString()
            });
        }
        
        // Simular uso de memoria
        const current_memory = Math.floor(Math.random() * 256) + 128;
        peak_memory_mb = Math.max(peak_memory_mb, current_memory);
        avg_memory_mb = (avg_memory_mb + current_memory) / 2;
        
        // Simular latencia de procesamiento (10-50ms por chunk)
        await new Promise(resolve => setTimeout(resolve, Math.random() * 40 + 10));
    }
    
    // Calcular métricas de performance
    const efficiency_score = calculateEfficiencyScore(processed_items, totalItems, parallelStreams);
    const memory_efficiency = Math.min(peak_memory_mb / 512, 1.0);
    const cpu_utilization = Math.min(processed_items / (totalItems * 0.1), 1.0);
    
    return {
        processed_items,
        successful_items,
        failed_items,
        results,
        optimal_batch_size: optimalBatchSize,
        parallel_streams: parallelStreams,
        memory_efficiency,
        cpu_utilization,
        peak_memory_mb,
        avg_memory_mb: Math.floor(avg_memory_mb),
        cpu_cores_used: parallelStreams,
        gpu_acceleration: Math.random() > 0.3, // 70% chance GPU available
        efficiency_score,
        optimization_applied: optimization_level !== 'none',
        estimated_cost: calculateEstimatedCost(processed_items, totalItems),
        progress_info
    };
}

// Procesar chunk individual
async function processChunk(chunk: any[], model_id: string, chunk_id: number) {
    const chunkResults = [];
    
    for (let i = 0; i < chunk.length; i++) {
        const item = chunk[i];
        
        // Simular procesamiento de item individual
        const startTime = Date.now();
        
        try {
            // Validar item
            if (!validateBatchItem(item)) {
                throw new Error('Invalid item format');
            }
            
            // Simular inferencia ML
            const inference_result = await performBatchInference(item, model_id);
            
            const processingTime = Date.now() - startTime;
            
            chunkResults.push({
                success: true,
                result: inference_result,
                processing_time_ms: processingTime,
                item_size: estimateItemSize(item),
                confidence: inference_result.confidence,
                metadata: {
                    chunk_id: chunk_id,
                    item_index: i,
                    model_version: '1.0.0'
                }
            });
            
        } catch (error) {
            chunkResults.push({
                success: false,
                error: error.message,
                processing_time_ms: Date.now() - startTime,
                item_index: i,
                metadata: {
                    chunk_id: chunk_id,
                    item_index: i
                }
            });
        }
    }
    
    return chunkResults;
}

// Determinar tamaño óptimo de batch
function determineOptimalBatchSize(totalItems: number, optimizationLevel: string): number {
    switch (optimizationLevel) {
        case 'memory_optimized':
            return Math.min(16, totalItems);
        case 'performance_optimized':
            return Math.min(128, totalItems);
        case 'balanced':
        default:
            return Math.min(32, totalItems);
    }
}

// Validar item del batch
function validateBatchItem(item: any): boolean {
    if (typeof item !== 'object' || item === null) return false;
    
    // Verificar que tenga al menos un campo de datos
    const keys = Object.keys(item);
    if (keys.length === 0) return false;
    
    // Verificar que no sea demasiado grande
    const size = estimateItemSize(item);
    if (size > 1024 * 1024) return false; // 1MB limit
    
    return true;
}

// Estimar tamaño del item
function estimateItemSize(item: any): number {
    return JSON.stringify(item).length;
}

// Realizar inferencia en batch
async function performBatchInference(item: any, model_id: string) {
    // Simular latencia de inferencia (2-15ms por item)
    await new Promise(resolve => setTimeout(resolve, Math.random() * 13 + 2));
    
    // Simular diferentes tipos de inferencia basados en el contenido
    const itemKeys = Object.keys(item);
    const dataSize = itemKeys.length;
    
    let prediction: any;
    let confidence: number;
    
    // Determinar tipo de modelo basado en data
    if (dataSize <= 2) {
        // Clasificación simple
        prediction = {
            class: Math.floor(Math.random() * 10),
            probabilities: Array.from({ length: 10 }, () => Math.random())
        };
        confidence = 0.80 + Math.random() * 0.19;
    } else if (dataSize <= 10) {
        // Regresión
        prediction = {
            value: Math.random() * 100,
            features_used: dataSize
        };
        confidence = 0.75 + Math.random() * 0.24;
    } else {
        // Detección de anomalías
        prediction = {
            is_anomaly: Math.random() > 0.9,
            anomaly_score: Math.random(),
            severity: ['low', 'medium', 'high'][Math.floor(Math.random() * 3)]
        };
        confidence = 0.85 + Math.random() * 0.14;
    }
    
    return {
        prediction,
        confidence: Math.min(confidence, 0.99),
        model_id: model_id,
        inference_metadata: {
            processing_node: Math.floor(Math.random() * 4) + 1,
            optimization_applied: true,
            cache_used: Math.random() > 0.7
        }
    };
}

// Calcular score de eficiencia
function calculateEfficiencyScore(processedItems: number, totalItems: number, parallelStreams: number): number {
    const processingEfficiency = processedItems / totalItems;
    const parallelEfficiency = Math.min(parallelStreams / 4, 1.0); // Max 4 streams
    const resourceEfficiency = Math.min(processedItems / (totalItems * 0.1), 1.0);
    
    return (processingEfficiency * 0.4 + parallelEfficiency * 0.3 + resourceEfficiency * 0.3);
}

// Calcular costo estimado
function calculateEstimatedCost(processedItems: number, totalItems: number): number {
    const baseCostPerItem = 0.001; // $0.001 per item
    const optimizationDiscount = processedItems === totalItems ? 0.1 : 0; // 10% discount for full batches
    const cost = processedItems * baseCostPerItem * (1 - optimizationDiscount);
    
    return Math.round(cost * 100) / 100; // Round to 2 decimal places
}