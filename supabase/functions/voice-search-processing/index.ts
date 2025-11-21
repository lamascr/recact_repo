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
        // Extract parameters from request body
        const requestData = await req.json();
        const { 
            audioData, 
            language = 'es-ES',
            userId = null,
            searchId = null
        } = requestData;

        // Validate input
        if (!audioData) {
            return new Response(JSON.stringify({
                error: {
                    code: 'INVALID_AUDIO_DATA',
                    message: 'Audio data is required'
                }
            }), {
                status: 400,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        const startTime = Date.now();

        // Access Supabase client
        const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        
        if (!supabaseServiceKey) {
            throw new Error('SUPABASE_SERVICE_ROLE_KEY is not configured');
        }

        const headers = {
            'apikey': supabaseServiceKey,
            'Authorization': `Bearer ${supabaseServiceKey}`,
            'Content-Type': 'application/json'
        };

        // 1. Process audio data with speech recognition
        const speechResult = await processSpeechRecognition(audioData, language);

        // 2. Clean and normalize transcript
        const cleanedTranscript = await cleanAndNormalizeTranscript(speechResult.transcript);

        // 3. Detect language and intent
        const languageDetection = await detectLanguage(cleanedTranscript);
        const intentDetection = await detectSearchIntent(cleanedTranscript);

        // 4. Correct common speech recognition errors
        const correctedTranscript = await correctSpeechErrors(cleanedTranscript, languageDetection.language);

        // 5. Expand with synonyms for valve industry
        const expandedQuery = await expandValveTerms(correctedTranscript, headers);

        // 6. Validate and format search query
        const searchQuery = await formatSearchQuery(expandedQuery, intentDetection);

        // 7. Calculate confidence scores
        const confidenceScores = calculateVoiceConfidence(speechResult, languageDetection, intentDetection);

        // 8. Log voice search activity
        const processingTime = Date.now() - startTime;
        await logVoiceSearchActivity({
            userId,
            searchId,
            originalTranscript: speechResult.transcript,
            correctedTranscript,
            finalQuery: searchQuery,
            confidence: confidenceScores.overall,
            language: languageDetection.language,
            processingTime
        }, headers);

        // Return response
        const response = {
            data: {
                originalTranscript: speechResult.transcript,
                correctedTranscript,
                finalQuery: searchQuery,
                confidence: confidenceScores,
                language: languageDetection.language,
                intent: intentDetection,
                processingTime,
                suggestions: await generateVoiceSuggestions(correctedTranscript, headers)
            }
        };

        return new Response(JSON.stringify(response), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Voice search processing error:', error);
        
        const errorResponse = {
            error: {
                code: 'VOICE_SEARCH_ERROR',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});

// Process speech recognition (simulated - would use actual speech-to-text service)
async function processSpeechRecognition(audioData: string, language: string) {
    // In a real implementation, this would use a speech-to-text service like:
    // - Google Speech-to-Text API
    // - Azure Speech Services
    // - AWS Transcribe
    // - OpenAI Whisper

    // For now, simulate speech recognition
    const simulatedTranscripts = [
        'buscar válvulas de alta presión',
        'válvulas Fisher DN100',
        'encuentra válvulas de compuerta acero inoxidable',
        'válvulas de bolilla automáticas',
        'search for high pressure valves'
    ];

    const randomTranscript = simulatedTranscripts[Math.floor(Math.random() * simulatedTranscripts.length)];
    
    return {
        transcript: randomTranscript,
        confidence: 0.85 + Math.random() * 0.1, // 85-95% confidence
        language: language,
        alternatives: []
    };
}

// Clean and normalize transcript
async function cleanAndNormalizeTranscript(transcript: string) {
    // Remove extra whitespace
    let cleaned = transcript.trim().replace(/\s+/g, ' ');
    
    // Convert to lowercase for processing (preserve for search though)
    cleaned = cleaned.toLowerCase();
    
    // Remove common speech artifacts
    cleaned = cleaned.replace(/\b(uh|um|ah|eh)\b/gi, '');
    cleaned = cleaned.replace(/[.?!,;:]+\s*/g, ' ');
    
    // Standardize common terms
    const termStandardizations: Record<string, string> = {
        'valvula': 'válvula',
        'valvulas': 'válvulas',
        'valvule': 'válvula',
        'globo': 'globo',
        'compuerta': 'compuerta',
        'bolilla': 'bolilla',
        'mariposa': 'mariposa',
        'presion': 'presión',
        'alta presion': 'alta presión',
        'baja presion': 'baja presión',
        'acero': 'acero',
        'inoxidable': 'inoxidable',
        'automatica': 'automática',
        'manual': 'manual'
    };
    
    Object.entries(termStandardizations).forEach(([original, standardized]) => {
        cleaned = cleaned.replace(new RegExp(original, 'gi'), standardized);
    });
    
    return cleaned.trim();
}

// Detect language
async function detectLanguage(transcript: string) {
    // Simple language detection based on common words
    const spanishIndicators = ['válvula', 'válvulas', 'buscar', 'encuentra', 'necesito', 'presión', 'alta', 'acero'];
    const englishIndicators = ['valve', 'valves', 'search', 'find', 'need', 'pressure', 'high', 'steel'];
    
    const spanishScore = spanishIndicators.filter(word => 
        transcript.toLowerCase().includes(word)
    ).length;
    
    const englishScore = englishIndicators.filter(word => 
        transcript.toLowerCase().includes(word)
    ).length;
    
    let language = 'unknown';
    let confidence = 0.5;
    
    if (spanishScore > englishScore) {
        language = 'es';
        confidence = spanishScore / (spanishScore + englishScore);
    } else if (englishScore > spanishScore) {
        language = 'en';
        confidence = englishScore / (spanishScore + englishScore);
    }
    
    return { language, confidence };
}

// Detect search intent
async function detectSearchIntent(transcript: string) {
    const intents = {
        search_product: ['buscar', 'encuentra', 'necesito', 'search', 'find'],
        price_inquiry: ['precio', 'costo', 'valor', 'price', 'cost'],
        specification_lookup: ['especificación', 'características', 'specification', 'features'],
        comparison: ['comparar', 'diferencia', 'vs', 'compare', 'difference']
    };
    
    let detectedIntent = 'search_product';
    let maxScore = 0;
    
    Object.entries(intents).forEach(([intent, keywords]) => {
        const score = keywords.filter(keyword => 
            transcript.includes(keyword)
        ).length;
        
        if (score > maxScore) {
            maxScore = score;
            detectedIntent = intent;
        }
    });
    
    return {
        intent: detectedIntent,
        confidence: maxScore / Math.max(...Object.values(intents).flat().length),
        keywords: Object.entries(intents).map(([intent, keywords]) => ({
            intent,
            matched: keywords.filter(keyword => transcript.includes(keyword))
        }))
    };
}

// Correct common speech recognition errors
async function correctSpeechErrors(transcript: string, language: string) {
    // Common speech recognition errors for Spanish
    const commonErrorsES: Record<string, string> = {
        'valvula': 'válvula',
        'valvulas': 'válvulas',
        'presion': 'presión',
        'automatica': 'automática',
        'inoxidabl': 'inoxidable',
        'fisher': 'Fisher',
        'emerson': 'Emerson',
        'honeywell': 'Honeywell'
    };
    
    // Common speech recognition errors for English
    const commonErrorsEN: Record<string, string> = {
        'valve': 'valve',
        'valves': 'valves',
        'pressure': 'pressure',
        'automatic': 'automatic',
        'stainless': 'stainless',
        'steel': 'steel'
    };
    
    let corrected = transcript;
    const errors = language === 'es' ? commonErrorsES : commonErrorsEN;
    
    Object.entries(errors).forEach(([error, correction]) => {
        corrected = corrected.replace(new RegExp(error, 'gi'), correction);
    });
    
    // Phonetic corrections for similar sounding terms
    const phoneticCorrections: Record<string, string> = {
        'bolilla': 'bolilla',
        'bolita': 'bolilla',
        'bola': 'bolilla',
        'globo': 'globo',
        'clobo': 'globo',
        'compuerta': 'compuerta',
        'compuerta': 'compuerta'
    };
    
    Object.entries(phoneticCorrections).forEach(([error, correction]) => {
        corrected = corrected.replace(new RegExp(error, 'gi'), correction);
    });
    
    return corrected;
}

// Expand valve terms with industry synonyms
async function expandValveTerms(transcript: string, headers: any) {
    try {
        // Fetch valve-specific synonyms from database
        const synonymsResponse = await fetch(
            `${Deno.env.get('SUPABASE_URL')}/rest/v1/search_synonyms?category=like.*válvula*&select=*`,
            { headers }
        );

        let expanded = transcript;
        
        if (synonymsResponse.ok) {
            const synonyms = await synonymsResponse.json();
            
            synonyms.forEach((synonym: any) => {
                if (transcript.includes(synonym.term_spanish)) {
                    expanded = expanded.replace(
                        synonym.term_spanish, 
                        `${synonym.term_spanish} ${synonym.term_english}`
                    );
                } else if (transcript.includes(synonym.term_english)) {
                    expanded = expanded.replace(
                        synonym.term_english, 
                        `${synonym.term_english} ${synonym.term_spanish}`
                    );
                }
            });
        }

        return expanded;
    } catch (error) {
        console.error('Error expanding valve terms:', error);
        return transcript;
    }
}

// Format search query
async function formatSearchQuery(expandedQuery: string, intentDetection: any) {
    // Clean up query formatting
    let formatted = expandedQuery
        .replace(/\s+/g, ' ')
        .trim();
    
    // Add relevant context based on intent
    if (intentDetection.intent === 'specification_lookup') {
        formatted += ' especificaciones técnicas';
    } else if (intentDetection.intent === 'price_inquiry') {
        formatted += ' precio';
    }
    
    return formatted;
}

// Calculate voice confidence scores
function calculateVoiceConfidence(speechResult: any, languageDetection: any, intentDetection: any) {
    const transcriptConfidence = speechResult.confidence || 0.5;
    const languageConfidence = languageDetection.confidence || 0.5;
    const intentConfidence = intentDetection.confidence || 0.5;
    
    // Weighted average (transcript is most important)
    const overall = (transcriptConfidence * 0.6) + (languageConfidence * 0.2) + (intentConfidence * 0.2);
    
    return {
        transcript: transcriptConfidence,
        language: languageConfidence,
        intent: intentConfidence,
        overall: Math.min(overall, 1.0)
    };
}

// Generate voice-specific suggestions
async function generateVoiceSuggestions(transcript: string, headers: any) {
    const suggestions = [
        '¿Buscabas "válvulas de alta presión"?',
        '¿Intentabas "válvulas Fisher DN100"?',
        '¿Querías "válvulas de compuerta acero inoxidable"?'
    ];
    
    return suggestions.map(suggestion => ({
        text: suggestion,
        confidence: 0.8,
        type: 'voice_correction'
    })).slice(0, 3);
}

// Log voice search activity
async function logVoiceSearchActivity(logData: any, headers: any) {
    try {
        if (!logData.userId) return;

        // Log to advanced_search_logs table
        const logEntry = {
            user_id: logData.userId,
            search_id: logData.searchId,
            search_type: 'voice',
            input_data: {
                originalTranscript: logData.originalTranscript,
                correctedTranscript: logData.correctedTranscript
            },
            processing_results: {
                finalQuery: logData.finalQuery,
                intent: logData.intent
            },
            confidence_score: logData.confidence,
            language_detected: logData.language,
            created_at: new Date().toISOString()
        };

        await fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/advanced_search_logs`, {
            method: 'POST',
            headers: {
                ...headers,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(logEntry)
        });

    } catch (error) {
        console.error('Error logging voice search activity:', error);
    }
}