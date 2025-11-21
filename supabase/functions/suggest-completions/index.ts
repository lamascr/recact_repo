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
            query = '',
            userId = null,
            context = {},
            limit = 8,
            suggestionTypes = ['all'] // query, category, manufacturer, recent, trending
        } = requestData;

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

        // 1. Generate autocomplete suggestions
        const autocompleteSuggestions = await generateAutocompleteSuggestions(query, limit, headers);

        // 2. Get category-based suggestions
        const categorySuggestions = await generateCategorySuggestions(query, context, limit, headers);

        // 3. Get manufacturer-based suggestions
        const manufacturerSuggestions = await generateManufacturerSuggestions(query, limit, headers);

        // 4. Get recent search suggestions (if user is logged in)
        const recentSearches = await getRecentSearchSuggestions(userId, limit, headers);

        // 5. Get trending searches
        const trendingSuggestions = await generateTrendingSuggestions(limit, headers);

        // 6. Get personalized suggestions based on user history
        const personalizedSuggestions = await generatePersonalizedSuggestions(userId, context, limit, headers);

        // 7. Get semantic similar queries
        const semanticSuggestions = await generateSemanticSuggestions(query, limit, headers);

        // 8. Combine and rank all suggestions
        const allSuggestions = [
            ...autocompleteSuggestions,
            ...categorySuggestions,
            ...manufacturerSuggestions,
            ...recentSearches,
            ...trendingSuggestions,
            ...personalizedSuggestions,
            ...semanticSuggestions
        ];

        // 9. Remove duplicates and rank
        const uniqueSuggestions = removeDuplicates(allSuggestions);
        const rankedSuggestions = rankSuggestions(uniqueSuggestions, query, context);

        // 10. Apply filters based on requested types
        const filteredSuggestions = filterByTypes(rankedSuggestions, suggestionTypes);

        // Return response
        const response = {
            data: {
                suggestions: filteredSuggestions.slice(0, limit),
                total: filteredSuggestions.length,
                query: query,
                context: context,
                suggestionTypes: suggestionTypes
            }
        };

        return new Response(JSON.stringify(response), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Suggest completions error:', error);
        
        const errorResponse = {
            error: {
                code: 'SUGGESTIONS_ERROR',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});

// Generate autocomplete suggestions
async function generateAutocompleteSuggestions(query: string, limit: number, headers: any) {
    if (!query || query.length < 2) return [];

    try {
        // Get autocomplete data from valve products
        const productsResponse = await fetch(
            `${Deno.env.get('SUPABASE_URL')}/rest/v1/valve_products?select=name,category_id&name=ilike.*${encodeURIComponent(query)}*&limit=${limit * 2}`,
            { headers }
        );

        const suggestions = [];
        if (productsResponse.ok) {
            const products = await productsResponse.json();
            
            products.forEach((product: any) => {
                suggestions.push({
                    text: product.name,
                    type: 'query',
                    confidence: 0.9,
                    icon: 'Search',
                    metadata: {
                        source: 'products',
                        category: product.category_id
                    }
                });
            });
        }

        // Get category names
        const categoriesResponse = await fetch(
            `${Deno.env.get('SUPABASE_URL')}/rest/v1/valve_categories?select=name&name=ilike.*${encodeURIComponent(query)}*&limit=${limit}`,
            { headers }
        );

        if (categoriesResponse.ok) {
            const categories = await categoriesResponse.json();
            
            categories.forEach((category: any) => {
                suggestions.push({
                    text: category.name,
                    type: 'category',
                    confidence: 0.85,
                    icon: 'FolderOpen',
                    metadata: {
                        source: 'categories'
                    }
                });
            });
        }

        return suggestions;

    } catch (error) {
        console.error('Error generating autocomplete suggestions:', error);
        return [];
    }
}

// Generate category-based suggestions
async function generateCategorySuggestions(query: string, context: any, limit: number, headers: any) {
    try {
        // Get all categories
        const categoriesResponse = await fetch(
            `${Deno.env.get('SUPABASE_URL')}/rest/v1/valve_categories?select=*&limit=50`,
            { headers }
        );

        const suggestions = [];
        if (categoriesResponse.ok) {
            const categories = await categoriesResponse.json();
            
            categories.forEach((category: any) => {
                // Check if query matches category
                if (!query || category.name.toLowerCase().includes(query.toLowerCase())) {
                    suggestions.push({
                        text: category.name,
                        type: 'category',
                        confidence: 0.8,
                        icon: 'Package',
                        metadata: {
                            source: 'categories',
                            categoryId: category.id
                        }
                    });
                }
            });
        }

        return suggestions.slice(0, limit);

    } catch (error) {
        console.error('Error generating category suggestions:', error);
        return [];
    }
}

// Generate manufacturer-based suggestions
async function generateManufacturerSuggestions(query: string, limit: number, headers: any) {
    try {
        // Get distinct manufacturers from products
        const manufacturersResponse = await fetch(
            `${Deno.env.get('SUPABASE_URL')}/rest/v1/valve_products?select=manufacturer&manufacturer=not.is.null`,
            { headers }
        );

        const suggestions = [];
        if (manufacturersResponse.ok) {
            const products = await manufacturersResponse.json();
            const uniqueManufacturers = [...new Set(products.map((p: any) => p.manufacturer).filter(Boolean))];
            
            uniqueManufacturers.forEach((manufacturer: string) => {
                // Check if query matches manufacturer
                if (!query || manufacturer.toLowerCase().includes(query.toLowerCase())) {
                    suggestions.push({
                        text: manufacturer,
                        type: 'manufacturer',
                        confidence: 0.75,
                        icon: 'Building',
                        metadata: {
                            source: 'manufacturers'
                        }
                    });
                }
            });
        }

        return suggestions.slice(0, limit);

    } catch (error) {
        console.error('Error generating manufacturer suggestions:', error);
        return [];
    }
}

// Get recent search suggestions
async function getRecentSearchSuggestions(userId: string, limit: number, headers: any) {
    if (!userId) return [];

    try {
        const recentSearchesResponse = await fetch(
            `${Deno.env.get('SUPABASE_URL')}/rest/v1/search_history?user_id=eq.${userId}&select=search_query&order=created_at.desc&limit=${limit * 2}`,
            { headers }
        );

        const suggestions = [];
        if (recentSearchesResponse.ok) {
            const searches = await recentSearchesResponse.json();
            
            // Deduplicate and limit
            const uniqueSearches = [...new Set(searches.map((s: any) => s.search_query))];
            
            uniqueSearches.slice(0, limit).forEach((searchQuery: string) => {
                suggestions.push({
                    text: searchQuery,
                    type: 'recent',
                    confidence: 0.7,
                    icon: 'Clock',
                    metadata: {
                        source: 'history'
                    }
                });
            });
        }

        return suggestions;

    } catch (error) {
        console.error('Error getting recent search suggestions:', error);
        return [];
    }
}

// Generate trending suggestions
async function generateTrendingSuggestions(limit: number, headers: any) {
    try {
        // Get trending searches from analytics
        const analyticsResponse = await fetch(
            `${Deno.env.get('SUPABASE_URL')}/rest/v1/search_analytics?select=search_query,results_count&order=results_count.desc&limit=${limit}`,
            { headers }
        );

        const suggestions = [];
        if (analyticsResponse.ok) {
            const analytics = await analyticsResponse.json();
            
            analytics.forEach((item: any) => {
                suggestions.push({
                    text: item.search_query,
                    type: 'trending',
                    confidence: 0.65,
                    icon: 'TrendingUp',
                    metadata: {
                        source: 'analytics',
                        resultsCount: item.results_count
                    }
                });
            });
        }

        // If no analytics data, return default trending searches
        if (suggestions.length === 0) {
            const defaultTrending = [
                'válvulas de alta presión',
                'válvulas Fisher',
                'válvulas automáticas',
                'válvulas de compuerta DN100'
            ];

            defaultTrending.slice(0, limit).forEach((search: string) => {
                suggestions.push({
                    text: search,
                    type: 'trending',
                    confidence: 0.6,
                    icon: 'TrendingUp',
                    metadata: {
                        source: 'default_trending'
                    }
                });
            });
        }

        return suggestions;

    } catch (error) {
        console.error('Error generating trending suggestions:', error);
        return [];
    }
}

// Generate personalized suggestions
async function generatePersonalizedSuggestions(userId: string, context: any, limit: number, headers: any) {
    if (!userId) return [];

    try {
        // Get user search preferences
        const preferencesResponse = await fetch(
            `${Deno.env.get('SUPABASE_URL')}/rest/v1/search_preferences?user_id=eq.${userId}&select=*`,
            { headers }
        );

        const suggestions = [];
        if (preferencesResponse.ok) {
            const preferences = await preferencesResponse.json();
            if (preferences.length > 0) {
                const userPrefs = preferences[0];

                // Add preferred categories
                if (userPrefs.preferred_categories) {
                    userPrefs.preferred_categories.forEach((category: string) => {
                        suggestions.push({
                            text: `válvulas ${category.toLowerCase()}`,
                            type: 'personalized',
                            confidence: 0.8,
                            icon: 'Star',
                            metadata: {
                                source: 'preferences',
                                type: 'category'
                            }
                        });
                    });
                }

                // Add preferred manufacturers
                if (userPrefs.preferred_manufacturers) {
                    userPrefs.preferred_manufacturers.forEach((manufacturer: string) => {
                        suggestions.push({
                            text: `válvulas ${manufacturer}`,
                            type: 'personalized',
                            confidence: 0.75,
                            icon: 'Star',
                            metadata: {
                                source: 'preferences',
                                type: 'manufacturer'
                            }
                        });
                    });
                }
            }
        }

        return suggestions.slice(0, limit);

    } catch (error) {
        console.error('Error generating personalized suggestions:', error);
        return [];
    }
}

// Generate semantic suggestions
async function generateSemanticSuggestions(query: string, limit: number, headers: any) {
    if (!query || query.length < 3) return [];

    try {
        // Get synonyms and related terms
        const synonymsResponse = await fetch(
            `${Deno.env.get('SUPABASE_URL')}/rest/v1/search_synonyms?or=(term_spanish.ilike.*${encodeURIComponent(query)}*,term_english.ilike.*${encodeURIComponent(query)}*)&select=*&limit=${limit}`,
            { headers }
        );

        const suggestions = [];
        if (synonymsResponse.ok) {
            const synonyms = await synonymsResponse.json();
            
            synonyms.forEach((synonym: any) => {
                // Add Spanish term if English was searched
                if (query.toLowerCase().includes(synonym.term_english.toLowerCase())) {
                    suggestions.push({
                        text: synonym.term_spanish,
                        type: 'semantic',
                        confidence: 0.7,
                        icon: 'Languages',
                        metadata: {
                            source: 'synonyms',
                            original: synonym.term_english
                        }
                    });
                }
                // Add English term if Spanish was searched
                else if (query.toLowerCase().includes(synonym.term_spanish.toLowerCase())) {
                    suggestions.push({
                        text: synonym.term_english,
                        type: 'semantic',
                        confidence: 0.7,
                        icon: 'Languages',
                        metadata: {
                            source: 'synonyms',
                            original: synonym.term_spanish
                        }
                    });
                }
            });
        }

        return suggestions.slice(0, limit);

    } catch (error) {
        console.error('Error generating semantic suggestions:', error);
        return [];
    }
}

// Remove duplicate suggestions
function removeDuplicates(suggestions: any[]) {
    const seen = new Set();
    return suggestions.filter(suggestion => {
        const key = suggestion.text.toLowerCase();
        if (seen.has(key)) {
            return false;
        }
        seen.add(key);
        return true;
    });
}

// Rank suggestions based on relevance
function rankSuggestions(suggestions: any[], query: string, context: any) {
    return suggestions.sort((a, b) => {
        // Prioritize exact matches
        const aExactMatch = a.text.toLowerCase() === query.toLowerCase() ? 1 : 0;
        const bExactMatch = b.text.toLowerCase() === query.toLowerCase() ? 1 : 0;
        
        if (aExactMatch !== bExactMatch) {
            return bExactMatch - aExactMatch;
        }

        // Then by starts with query
        const aStartsWith = a.text.toLowerCase().startsWith(query.toLowerCase()) ? 1 : 0;
        const bStartsWith = b.text.toLowerCase().startsWith(query.toLowerCase()) ? 1 : 0;
        
        if (aStartsWith !== bStartsWith) {
            return bStartsWith - aStartsWith;
        }

        // Then by confidence score
        const aConfidence = a.confidence || 0;
        const bConfidence = b.confidence || 0;
        
        return bConfidence - aConfidence;
    });
}

// Filter suggestions by type
function filterByTypes(suggestions: any[], types: string[]) {
    if (types.includes('all')) {
        return suggestions;
    }

    return suggestions.filter(suggestion => 
        types.includes(suggestion.type) || 
        // Include related types
        (suggestion.type === 'query' && types.includes('search')) ||
        (suggestion.type === 'search' && types.includes('query'))
    );
}