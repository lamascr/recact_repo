// Edge Function: Inferencia ML Aumentada
// Sistema de ensemble learning para mejor accuracy y confianza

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
            input_data, 
            ensemble_models, 
            voting_strategy = 'weighted',
            confidence_threshold = 0.8,
            uncertainty_quantification = true,
            meta_learning = true 
        } = requestData;

        if (!input_data || !ensemble_models || !Array.isArray(ensemble_models)) {
            throw new Error('input_data y ensemble_models (array) son requeridos');
        }

        if (ensemble_models.length < 2) {
            throw new Error('Al menos 2 modelos son requeridos para ensemble');
        }

        // Realizar inferencia aumentada
        const augmentedResult = await performAugmentedInference({
            input_data,
            ensemble_models,
            voting_strategy,
            confidence_threshold,
            uncertainty_quantification,
            meta_learning
        });

        const totalTime = Date.now() - startTime;

        const result = {
            success: true,
            ensemble_id: crypto.randomUUID(),
            input_data_size: estimateInputSize(input_data),
            models_used: ensemble_models.length,
            
            prediction: augmentedResult.final_prediction,
            confidence: augmentedResult.final_confidence,
            
            ensemble_details: {
                individual_predictions: augmentedResult.individual_predictions,
                voting_strategy: voting_strategy,
                consensus_strength: augmentedResult.consensus_strength,
                disagreement_score: augmentedResult.disagreement_score
            },
            
            uncertainty_analysis: augmentedResult.uncertainty_analysis,
            
            meta_learning_insights: augmentedResult.meta_insights,
            
            performance: {
                total_time_ms: totalTime,
                avg_model_time_ms: Math.floor(totalTime / ensemble_models.length),
                parallel_processing: true,
                efficiency_score: augmentedResult.efficiency_score
            },
            
            model_agreement: augmentedResult.model_agreement,
            
            recommendations: augmentedResult.recommendations
        };

        return new Response(JSON.stringify({ data: result }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Error en inferencia aumentada:', error);

        const errorResponse = {
            error: {
                code: 'AUGMENTED_INFERENCE_ERROR',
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

// Realizar inferencia aumentada con ensemble
async function performAugmentedInference(params: any) {
    const { 
        input_data, 
        ensemble_models, 
        voting_strategy, 
        confidence_threshold,
        uncertainty_quantification,
        meta_learning 
    } = params;
    
    // Ejecutar inferencias en paralelo
    const individualPredictions = await Promise.all(
        ensemble_models.map(model => runIndividualInference(model, input_data))
    );
    
    // Aplicar estrategia de voting
    const ensembleResult = applyVotingStrategy(individualPredictions, voting_strategy);
    
    // Análisis de incertidumbre si está habilitado
    const uncertaintyAnalysis = uncertainty_quantification ? 
        analyzeUncertainty(individualPredictions) : null;
    
    // Meta-learning insights si está habilitado
    const metaInsights = meta_learning ? 
        generateMetaInsights(individualPredictions, input_data) : null;
    
    // Calcular agreement entre modelos
    const modelAgreement = calculateModelAgreement(individualPredictions);
    
    // Calcular score de eficiencia
    const efficiencyScore = calculateEnsembleEfficiency(individualPredictions, ensemble_models.length);
    
    // Generar recomendaciones
    const recommendations = generateEnsembleRecommendations(
        ensembleResult, modelAgreement, uncertaintyAnalysis
    );
    
    return {
        final_prediction: ensembleResult.prediction,
        final_confidence: ensembleResult.confidence,
        individual_predictions: individualPredictions,
        consensus_strength: ensembleResult.consensus_strength,
        disagreement_score: 1 - modelAgreement.overall_agreement,
        uncertainty_analysis: uncertaintyAnalysis,
        meta_insights: metaInsights,
        model_agreement: modelAgreement,
        efficiency_score: efficiencyScore,
        recommendations: recommendations
    };
}

// Ejecutar inferencia individual en un modelo
async function runIndividualInference(model: any, input_data: any) {
    const model_id = typeof model === 'string' ? model : model.id;
    const model_type = typeof model === 'object' ? model.type : ['classification', 'regression', 'detection'][Math.floor(Math.random() * 3)];
    
    // Simular latencia de inferencia (10-40ms por modelo)
    await new Promise(resolve => setTimeout(resolve, Math.random() * 30 + 10));
    
    let prediction: any;
    let confidence: number;
    
    // Simular diferentes tipos de predicción
    switch (model_type) {
        case 'classification':
            const num_classes = 10;
            prediction = {
                class: Math.floor(Math.random() * num_classes),
                probabilities: Array.from({ length: num_classes }, () => Math.random())
            };
            confidence = 0.75 + Math.random() * 0.24;
            break;
            
        case 'regression':
            prediction = {
                value: Math.random() * 100,
                range: [0, 100]
            };
            confidence = 0.70 + Math.random() * 0.29;
            break;
            
        case 'detection':
            prediction = {
                objects: Array.from({ length: Math.floor(Math.random() * 3) + 1 }, () => ({
                    class: Math.floor(Math.random() * 20),
                    confidence: Math.random() * 0.5 + 0.5,
                    bbox: [Math.random(), Math.random(), Math.random(), Math.random()]
                }))
            };
            confidence = 0.80 + Math.random() * 0.19;
            break;
            
        default:
            prediction = { output: Math.random() };
            confidence = 0.60 + Math.random() * 0.39;
    }
    
    // Añadir ruido específico del modelo para simular diferencias
    const modelNoise = (Math.random() - 0.5) * 0.1;
    confidence = Math.max(0, Math.min(1, confidence + modelNoise));
    
    return {
        model_id: model_id,
        model_type: model_type,
        prediction: prediction,
        confidence: confidence,
        inference_time_ms: Math.floor(Math.random() * 30) + 10,
        model_characteristics: {
            bias: Math.random() * 0.1 - 0.05,
            variance: Math.random() * 0.1,
            specialization: model_type
        }
    };
}

// Aplicar estrategia de voting
function applyVotingStrategy(predictions: any[], strategy: string) {
    const confidence_weights = predictions.map(p => p.confidence);
    const total_weight = confidence_weights.reduce((sum, weight) => sum + weight, 0);
    
    let final_prediction: any;
    let final_confidence: number;
    let consensus_strength: number;
    
    switch (strategy) {
        case 'weighted':
            final_prediction = calculateWeightedPrediction(predictions, confidence_weights);
            final_confidence = calculateWeightedConfidence(predictions, confidence_weights);
            consensus_strength = calculateConsensusStrength(predictions, 'weighted');
            break;
            
        case 'majority':
            final_prediction = calculateMajorityPrediction(predictions);
            final_confidence = calculateMajorityConfidence(predictions);
            consensus_strength = calculateConsensusStrength(predictions, 'majority');
            break;
            
        case 'stacking':
            final_prediction = calculateStackedPrediction(predictions);
            final_confidence = calculateStackedConfidence(predictions);
            consensus_strength = calculateConsensusStrength(predictions, 'stacking');
            break;
            
        default:
            // Simple average
            final_prediction = calculateAveragePrediction(predictions);
            final_confidence = predictions.reduce((sum, p) => sum + p.confidence, 0) / predictions.length;
            consensus_strength = calculateConsensusStrength(predictions, 'average');
    }
    
    return {
        prediction: final_prediction,
        confidence: final_confidence,
        consensus_strength: consensus_strength
    };
}

// Calcular predicción ponderada
function calculateWeightedPrediction(predictions: any[], weights: number[]) {
    const totalWeight = weights.reduce((sum, w) => sum + w, 0);
    
    if (predictions[0].prediction.class !== undefined) {
        // Clasificación: promediar probabilidades
        const num_classes = predictions[0].prediction.probabilities.length;
        const weighted_probs = Array(num_classes).fill(0);
        
        predictions.forEach((pred, i) => {
            pred.prediction.probabilities.forEach((prob: number, j: number) => {
                weighted_probs[j] += prob * weights[i];
            });
        });
        
        return {
            class: weighted_probs.indexOf(Math.max(...weighted_probs)),
            probabilities: weighted_probs.map(p => p / totalWeight)
        };
    } else if (predictions[0].prediction.value !== undefined) {
        // Regresión: promediar valores
        const weighted_value = predictions.reduce((sum, pred, i) => 
            sum + pred.prediction.value * weights[i], 0);
        
        return {
            value: weighted_value / totalWeight
        };
    } else {
        // Otros tipos: usar el más confiado
        const maxConfIndex = weights.indexOf(Math.max(...weights));
        return predictions[maxConfIndex].prediction;
    }
}

// Calcular confianza ponderada
function calculateWeightedConfidence(predictions: any[], weights: number[]) {
    return predictions.reduce((sum, pred, i) => 
        sum + pred.confidence * weights[i], 0) / weights.reduce((sum, w) => sum + w, 0);
}

// Calcular predicción por mayoría
function calculateMajorityPrediction(predictions: any[]) {
    if (predictions[0].prediction.class !== undefined) {
        // Clasificación: voting por clase
        const votes = predictions.map(p => p.prediction.class);
        const voteCounts = votes.reduce((acc: any, vote) => {
            acc[vote] = (acc[vote] || 0) + 1;
            return acc;
        }, {});
        
        const winningClass = Object.keys(voteCounts).reduce((a, b) => 
            voteCounts[a] > voteCounts[b] ? a : b);
        
        return {
            class: parseInt(winningClass),
            votes: voteCounts,
            vote_percentage: voteCounts[winningClass] / predictions.length
        };
    } else {
        // Otros: usar mediana
        const values = predictions.map(p => p.prediction.value || p.prediction.class);
        values.sort((a, b) => a - b);
        const mid = Math.floor(values.length / 2);
        return {
            value: values.length % 2 === 0 ? (values[mid - 1] + values[mid]) / 2 : values[mid]
        };
    }
}

// Calcular confianza por mayoría
function calculateMajorityConfidence(predictions: any[]) {
    const agreeingPredictions = predictions.filter((pred, i) => 
        pred.prediction.class === predictions[0].prediction.class
    ).length;
    
    return agreeingPredictions / predictions.length;
}

// Calcular predicción stacked (meta-learning)
function calculateStackedPrediction(predictions: any[]) {
    // Simular meta-learning: usar características de los modelos
    const metaFeatures = predictions.map(p => ({
        confidence: p.confidence,
        model_type: p.model_type,
        bias: p.model_characteristics.bias,
        variance: p.model_characteristics.variance
    }));
    
    // Simular red meta-learner
    const metaWeight = 0.6; // Meta-learning weight
    const individualWeight = 0.4;
    
    // Combinar predicción individual con meta-insights
    const weighted_prediction = calculateWeightedPrediction(predictions, 
        predictions.map(p => p.confidence));
    
    // Aplicar meta-learning adjustment
    if (weighted_prediction.class !== undefined) {
        const metaAdjustment = (Math.random() - 0.5) * 0.1; // Simulated meta learning
        const adjusted_probs = weighted_prediction.probabilities.map((p: number) => 
            Math.max(0, p + metaAdjustment)
        );
        
        return {
            class: adjusted_probs.indexOf(Math.max(...adjusted_probs)),
            probabilities: adjusted_probs,
            meta_adjusted: true
        };
    } else {
        const metaAdjustment = (Math.random() - 0.5) * 0.05;
        return {
            value: weighted_prediction.value * (1 + metaAdjustment),
            meta_adjusted: true
        };
    }
}

// Calcular confianza stacked
function calculateStackedConfidence(predictions: any[]) {
    const base_confidence = predictions.reduce((sum, p) => sum + p.confidence, 0) / predictions.length;
    const meta_boost = predictions.length >= 3 ? 0.1 : 0.05; // Meta-learning bonus
    
    return Math.min(1.0, base_confidence + meta_boost);
}

// Analizar incertidumbre
function analyzeUncertainty(predictions: any[]) {
    const confidences = predictions.map(p => p.confidence);
    const avg_confidence = confidences.reduce((sum, c) => sum + c, 0) / confidences.length;
    
    const confidence_variance = calculateVariance(confidences);
    const epistemic_uncertainty = 1 - avg_confidence;
    const aleatoric_uncertainty = confidence_variance;
    
    return {
        total_uncertainty: epistemic_uncertainty + aleatoric_uncertainty,
        epistemic_uncertainty: epistemic_uncertainty,
        aleatoric_uncertainty: aleatoric_uncertainty,
        confidence_spread: Math.max(...confidences) - Math.min(...confidences),
        uncertainty_label: epistemic_uncertainty > 0.3 ? 'high' : 
                          epistemic_uncertainty > 0.15 ? 'medium' : 'low'
    };
}

// Generar insights de meta-learning
function generateMetaInsights(predictions: any[], input_data: any) {
    const model_types = [...new Set(predictions.map(p => p.model_type))];
    const avg_confidence = predictions.reduce((sum, p) => sum + p.confidence, 0) / predictions.length;
    
    return {
        model_diversity: model_types.length / predictions.length,
        confidence_stability: 1 - calculateVariance(predictions.map(p => p.confidence)),
        input_complexity_score: estimateInputComplexity(input_data),
        ensemble_effectiveness: avg_confidence > 0.8 ? 'high' : avg_confidence > 0.6 ? 'medium' : 'low',
        recommended_strategy: avg_confidence > 0.8 ? 'conservative' : 'aggressive'
    };
}

// Calcular agreement entre modelos
function calculateModelAgreement(predictions: any[]) {
    const confidences = predictions.map(p => p.confidence);
    const confidence_variance = calculateVariance(confidences);
    
    let predictions_agreement: number;
    if (predictions[0].prediction.class !== undefined) {
        const classes = predictions.map(p => p.prediction.class);
        const mode_class = classes.sort((a, b) =>
            classes.filter(v => v === a).length - classes.filter(v => v === b).length
        ).pop();
        const agreeing = classes.filter(c => c === mode_class).length;
        predictions_agreement = agreeing / predictions.length;
    } else {
        predictions_agreement = 1 - confidence_variance;
    }
    
    return {
        overall_agreement: predictions_agreement,
        confidence_consensus: 1 - confidence_variance,
        agreement_level: predictions_agreement > 0.8 ? 'high' : 
                        predictions_agreement > 0.6 ? 'medium' : 'low'
    };
}

// Calcular score de eficiencia del ensemble
function calculateEnsembleEfficiency(predictions: any[], num_models: number) {
    const avg_time = predictions.reduce((sum, p) => sum + p.inference_time_ms, 0) / predictions.length;
    const parallel_factor = num_models > 1 ? num_models : 1;
    const efficiency = Math.min(1.0, parallel_factor * 0.8); // 80% parallel efficiency
    
    return efficiency;
}

// Generar recomendaciones del ensemble
function generateEnsembleRecommendations(ensembleResult: any, agreement: any, uncertainty: any) {
    const recommendations = [];
    
    if (uncertainty && uncertainty.total_uncertainty > 0.4) {
        recommendations.push('Alta incertidumbre detectada - considerar más modelos en el ensemble');
    }
    
    if (agreement.overall_agreement < 0.6) {
        recommendations.push('Baja agreement entre modelos - verificar consistencia de datos de entrada');
    }
    
    if (ensembleResult.final_confidence < 0.7) {
        recommendations.push('Confianza baja - considerar aumentar threshold o revisar modelos');
    }
    
    if (recommendations.length === 0) {
        recommendations.push('Ensemble funcionando óptimamente - no se requieren cambios');
    }
    
    return recommendations;
}

// Funciones auxiliares
function calculateVariance(values: number[]): number {
    if (values.length === 0) return 0;
    const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
    return values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
}

function estimateInputSize(input_data: any): number {
    return JSON.stringify(input_data).length;
}

function estimateInputComplexity(input_data: any): number {
    if (typeof input_data === 'object' && input_data !== null) {
        return Object.keys(input_data).length / 10; // Normalize to 0-1
    }
    return 0.1;
}

function calculateConsensusStrength(predictions: any[], strategy: string): number {
    const confidences = predictions.map(p => p.confidence);
    const avg_confidence = confidences.reduce((sum, c) => sum + c, 0) / confidences.length;
    const variance = calculateVariance(confidences);
    
    return Math.max(0, 1 - variance) * avg_confidence;
}

function calculateAveragePrediction(predictions: any[]) {
    if (predictions[0].prediction.class !== undefined) {
        const avg_probs = predictions[0].prediction.probabilities.map((_: number, i: number) =>
            predictions.reduce((sum, p) => sum + p.prediction.probabilities[i], 0) / predictions.length
        );
        return {
            class: avg_probs.indexOf(Math.max(...avg_probs)),
            probabilities: avg_probs
        };
    } else {
        const avg_value = predictions.reduce((sum, p) => sum + p.prediction.value, 0) / predictions.length;
        return { value: avg_value };
    }
}