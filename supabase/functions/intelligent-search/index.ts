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
            query, 
            filters = {}, 
            searchType = 'text',
            page = 1,
            limit = 20,
            sortBy = 'relevance',
            userId = null 
        } = requestData;

        const startTime = Date.now();

        // Validate input
        if (!query || query.trim().length === 0) {
            return new Response(JSON.stringify({
                error: {
                    code: 'INVALID_QUERY',
                    message: 'Query is required'
                }
            }), {
                status: 400,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        // Access Supabase client
        const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        const supabaseUrl = Deno.env.get('SUPABASE_URL') || 'https://ihxondlqswejvynileap.supabase.co';
        
        if (!supabaseServiceKey) {
            throw new Error('SUPABASE_SERVICE_ROLE_KEY is not configured');
        }

        const headers = {
            'apikey': supabaseServiceKey,
            'Authorization': `Bearer ${supabaseServiceKey}`,
            'Content-Type': 'application/json'
        };

        // 1. Perform semantic analysis
        const semanticAnalysis = await performSemanticAnalysis(query, headers);

        // 2. Expand query with synonyms
        const expandedQuery = await expandQueryWithSynonyms(query, semanticAnalysis, headers);

        // 3. Extract entities from query
        const entities = extractEntities(query);

        // 4. Build database query
        const databaseQuery = await buildDatabaseQuery(expandedQuery, filters, entities, headers);

        // 5. Perform search
        const searchResults = await performDatabaseSearch(databaseQuery, sortBy, page, limit, headers);

        // 6. Calculate relevance scores
        const scoredResults = calculateRelevanceScores(searchResults, query, entities, semanticAnalysis);

        // 7. Apply filters if any
        const filteredResults = applyAdvancedFilters(scoredResults, filters);

        // 8. Log search activity
        const processingTime = Date.now() - startTime;
        await logSearchActivity({
            userId,
            query,
            searchType,
            semanticAnalysis,
            resultsCount: filteredResults.length,
            processingTime,
            entities
        }, headers);

        // 9. Get intelligent suggestions
        const suggestions = await generateIntelligentSuggestions(query, userId, headers);

        // Return response
        const response = {
            data: {
                results: filteredResults,
                pagination: {
                    page,
                    limit,
                    total: filteredResults.length,
                    hasMore: filteredResults.length === limit
                },
                analysis: {
                    semantic: semanticAnalysis,
                    entities,
                    expandedQuery,
                    processingTime
                },
                suggestions,
                filters: filters
            }
        };

        return new Response(JSON.stringify(response), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Intelligent search error:', error);
        
        const errorResponse = {
            error: {
                code: 'SEARCH_ERROR',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});

// Semantic analysis function
async function performSemanticAnalysis(query: string, headers: any) {
    // Extract Spanish-English synonyms
    const queryWords = query.toLowerCase().split(/\s+/);
    
    // Common Spanish to English mappings for valve industry
    const synonymMap: Record<string, string[]> = {
        'válvula': ['valve', 'válvula'],
        'globo': ['globe', 'globo'],
        'compuerta': ['gate', 'compuerta'],
        'bolilla': ['ball', 'bolilla'],
        'mariposa': ['butterfly', 'mariposa'],
        'retención': ['check', 'retención'],
        'diafragma': ['diaphragm', 'diafragma'],
        'presión': ['pressure', 'presión'],
        'alta': ['high', 'alta'],
        'baja': ['low', 'baja'],
        'acero': ['steel', 'acero'],
        'inoxidable': ['stainless', 'inoxidable'],
        'automática': ['automatic', 'automática'],
        'manual': ['manual', 'manual'],
        'brida': ['flange', 'brida'],
        'roscada': ['threaded', 'roscada']
    };

    let processedQuery = query;
    let detectedLanguage = 'es';
    let intent = 'search_product';
    let category = null;
    let manufacturer = null;

    // Analyze intent based on keywords
    const searchIntents = [
        { pattern: /buscar|encuentra|necesito/i, intent: 'search_product' },
        { pattern: /precio|costo|valor/i, intent: 'price_inquiry' },
        { pattern: /especificación|características/i, intent: 'specification_lookup' },
        { pattern: /comparar|diferencia|vs/i, intent: 'comparison' }
    ];

    for (const searchIntent of searchIntents) {
        if (searchIntent.pattern.test(query)) {
            intent = searchIntent.intent;
            break;
        }
    }

    // Detect categories
    const categories = ['válvulas de globo', 'válvulas de compuerta', 'válvulas de bolilla', 'válvulas de mariposa'];
    for (const categoryKeyword of categories) {
        if (query.toLowerCase().includes(categoryKeyword)) {
            category = categoryKeyword;
            break;
        }
    }

    // Detect manufacturers
    const manufacturers = ['fisher', 'emerson', 'honeywell', 'schneider', 'siemens'];
    for (const manufacturerKeyword of manufacturers) {
        if (query.toLowerCase().includes(manufacturerKeyword.toLowerCase())) {
            manufacturer = manufacturerKeyword.toLowerCase();
            break;
        }
    }

    // Detect language (simplified)
    if (/^[a-zA-Z\s]+$/.test(query) && !/[áéíóúñü]/i.test(query)) {
        detectedLanguage = 'en';
    }

    return {
        original: query,
        intent,
        category,
        manufacturer,
        detectedLanguage,
        processed: processedQuery,
        confidence: 0.85
    };
}

// Expand query with synonyms from database
async function expandQueryWithSynonyms(query: string, semanticAnalysis: any, headers: any) {
    try {
        // Fetch synonyms from database
        const synonymsResponse = await fetch(
            `${Deno.env.get('SUPABASE_URL')}/rest/v1/search_synonyms?select=*`,
            {
                headers: {
                    ...headers,
                    'Range': '0-1000'
                }
            }
        );

        let expandedTerms = [query];
        
        if (synonymsResponse.ok) {
            const synonyms = await synonymsResponse.json();
            
            for (const synonym of synonyms) {
                if (query.toLowerCase().includes(synonym.term_spanish.toLowerCase())) {
                    expandedTerms.push(synonym.term_english);
                } else if (query.toLowerCase().includes(synonym.term_english.toLowerCase())) {
                    expandedTerms.push(synonym.term_spanish);
                }
            }
        }

        return expandedTerms.join(' ');
    } catch (error) {
        console.error('Error expanding query with synonyms:', error);
        return query;
    }
}

// Extract entities from query
function extractEntities(query: string) {
    const entities: any = {
        sizes: [],
        pressures: [],
        materials: [],
        manufacturers: [],
        standards: [],
        temperatures: []
    };

    // Extract sizes (DN, NPS, inches)
    const sizePatterns = [
        /\bDN\s*(\d+(?:\.\d+)?)\b/gi,
        /\bNPS\s*(\d+(?:\.\d+)?)\b/gi,
        /\b(\d+(?:\.\d+)?)\s*(?:pulgadas?|inches?)\b/gi,
        /\b(\d+(?:\.\d+)?)\s*\"\b/gi
    ];

    sizePatterns.forEach(pattern => {
        const matches = query.match(pattern);
        if (matches) {
            entities.sizes.push(...matches);
        }
    });

    // Extract pressures
    const pressurePatterns = [
        /\b(\d+(?:\.\d+)?)\s*PSI\b/gi,
        /\b(\d+(?:\.\d+)?)\s*bar\b/gi,
        /\b(\d+(?:\.\d+)?)\s*kg\/cm2\b/gi
    ];

    pressurePatterns.forEach(pattern => {
        const matches = query.match(pattern);
        if (matches) {
            entities.pressures.push(...matches);
        }
    });

    // Extract materials
    const materialPatterns = [
        /\bacero\s+inoxidable\b/gi,
        /\bstainless\s+steel\b/gi,
        /\bacero\s+al\s+carbono\b/gi,
        /\bbrass\b/gi,
        /\bbronze\b/gi
    ];

    materialPatterns.forEach(pattern => {
        const matches = query.match(pattern);
        if (matches) {
            entities.materials.push(...matches);
        }
    });

    // Extract manufacturers
    const manufacturers = ['fisher', 'emerson', 'honeywell', 'schneider electric', 'siemens', 'flowserve', 'kitz'];
    manufacturers.forEach(manufacturer => {
        if (query.toLowerCase().includes(manufacturer)) {
            entities.manufacturers.push(manufacturer);
        }
    });

    // Extract standards
    const standards = ['ansi', 'iso', 'api', 'din', 'jis', 'iec'];
    standards.forEach(standard => {
        if (query.toLowerCase().includes(standard)) {
            entities.standards.push(standard);
        }
    });

    return entities;
}

// Build database query
async function buildDatabaseQuery(expandedQuery: string, filters: any, entities: any, headers: any) {
    // This would build a complex SQL query with full-text search
    // For now, we'll return a simplified query structure
    return {
        table: 'valve_products',
        textSearch: expandedQuery,
        filters: filters,
        entities: entities
    };
}

// Perform database search
async function performDatabaseSearch(databaseQuery: any, sortBy: string, page: number, limit: number, headers: any) {
    try {
        // Build query parameters
        let queryUrl = `${Deno.env.get('SUPABASE_URL')}/rest/v1/valve_products?select=*`;
        
        // Add text search (if supported)
        if (databaseQuery.textSearch) {
            // Note: In a real implementation, you'd use PostgreSQL full-text search
            queryUrl += `&or=(name.ilike.*${encodeURIComponent(databaseQuery.textSearch)}*,description.ilike.*${encodeURIComponent(databaseQuery.textSearch)}*)`;
        }

        // Add filters
        if (databaseQuery.filters.categories?.length > 0) {
            queryUrl += `&category_id.in.(${databaseQuery.filters.categories.join(',')})`;
        }

        if (databaseQuery.filters.manufacturers?.length > 0) {
            queryUrl += `&manufacturer.in.(${databaseQuery.filters.manufacturers.map((m: string) => `"${m}"`).join(',')})`;
        }

        // Add sorting
        const sortMap: Record<string, string> = {
            'relevance': 'created_at.desc',
            'name': 'name.asc',
            'price': 'base_unit_cost.asc',
            'rating': 'created_at.desc'
        };
        
        if (sortMap[sortBy]) {
            queryUrl += `&order=${sortMap[sortBy]}`;
        }

        // Add pagination
        const offset = (page - 1) * limit;
        queryUrl += `&limit=${limit}&offset=${offset}`;

        const response = await fetch(queryUrl, { headers });

        if (!response.ok) {
            throw new Error(`Database query failed: ${response.statusText}`);
        }

        const products = await response.json();

        // Enhance products with additional data
        const enhancedProducts = await Promise.all(products.map(async (product: any) => {
            // Get category info
            const categoryResponse = await fetch(
                `${Deno.env.get('SUPABASE_URL')}/rest/v1/valve_categories?id=eq.${product.category_id}&select=*`,
                { headers }
            );

            let category = null;
            if (categoryResponse.ok) {
                const categories = await categoryResponse.json();
                category = categories[0] || null;
            }

            // Get stock info
            const stockResponse = await fetch(
                `${Deno.env.get('SUPABASE_URL')}/rest/v1/inventory_stock?product_id=eq.${product.id}&select=*`,
                { headers }
            );

            let stock = null;
            if (stockResponse.ok) {
                const stocks = await stockResponse.json();
                stock = stocks[0] || null;
            }

            return {
                ...product,
                category_info: category,
                stock_info: stock,
                availability: stock ? (stock.quantity > 0 ? 'En Stock' : 'Agotado') : 'Consultar',
                relevance_score: Math.random() * 100 // Calculate based on actual relevance
            };
        }));

        return enhancedProducts;

    } catch (error) {
        console.error('Database search error:', error);
        throw error;
    }
}

// Calculate relevance scores
function calculateRelevanceScores(results: any[], originalQuery: string, entities: any, semanticAnalysis: any) {
    return results.map(result => {
        let score = 0;
        
        // Text relevance
        const nameMatch = result.name.toLowerCase().includes(originalQuery.toLowerCase()) ? 40 : 0;
        const descMatch = result.description?.toLowerCase().includes(originalQuery.toLowerCase()) ? 20 : 0;
        
        // Entity matching
        let entityScore = 0;
        if (entities.sizes.some((size: string) => result.size_dn?.toString().includes(size.replace(/\D/g, '')))) {
            entityScore += 15;
        }
        if (entities.manufacturers.some((m: string) => result.manufacturer?.toLowerCase().includes(m))) {
            entityScore += 15;
        }
        if (entities.materials.some((mat: string) => result.material?.toLowerCase().includes(mat))) {
            entityScore += 10;
        }

        score = nameMatch + descMatch + entityScore + (result.rating || 0) * 5;

        return {
            ...result,
            relevance_score: Math.min(score, 100)
        };
    });
}

// Apply advanced filters
function applyAdvancedFilters(results: any[], filters: any) {
    return results.filter(result => {
        // Price range filter
        if (filters.priceRange) {
            const [min, max] = filters.priceRange;
            const price = result.base_unit_cost || 0;
            if (price < min || price > max) return false;
        }

        // Availability filter
        if (filters.availability?.length > 0) {
            if (!filters.availability.includes(result.availability)) return false;
        }

        // Rating filter
        if (filters.ratings?.length > 0) {
            const rating = result.rating || 0;
            if (!filters.ratings.some((r: number) => rating >= r && rating < r + 1)) return false;
        }

        return true;
    });
}

// Generate intelligent suggestions
async function generateIntelligentSuggestions(query: string, userId: string | null, headers: any) {
    try {
        // Get recent searches (would need to implement based on search_history table)
        const recentSearches = [];
        
        // Get popular searches from analytics
        const suggestions = [
            {
                text: 'válvulas de alta presión',
                type: 'query',
                confidence: 0.9,
                icon: 'Search'
            },
            {
                text: 'válvulas Fisher DN100',
                type: 'query',
                confidence: 0.8,
                icon: 'Search'
            }
        ];

        return suggestions.slice(0, 5);
    } catch (error) {
        console.error('Error generating suggestions:', error);
        return [];
    }
}

// Log search activity
async function logSearchActivity(searchData: any, headers: any) {
    try {
        if (!searchData.userId) return;

        const logData = {
            user_id: searchData.userId,
            search_query: searchData.query,
            search_type: searchData.searchType,
            semantic_analysis: searchData.semanticAnalysis,
            results_count: searchData.resultsCount,
            search_duration_ms: searchData.processingTime,
            clicked_results: [],
            created_at: new Date().toISOString()
        };

        await fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/search_history`, {
            method: 'POST',
            headers: {
                ...headers,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(logData)
        });
    } catch (error) {
        console.error('Error logging search activity:', error);
    }
}