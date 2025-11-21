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
            analysisType = 'full', // full, trends, performance, user_behavior
            timeRange = '7d', // 1d, 7d, 30d, 90d, 1y
            userId = null,
            filters = {}
        } = requestData;

        // Access Supabase client
        const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        
        if (!supabaseServiceKey) {
            throw new Error('SUPABASE_SERVICE_ROLE_KEY is not configured');
        }

        const headers = {
            'apikey': supabaseServiceKey,
            'Content-Type': 'application/json'
        };

        // Calculate date range
        const dateRange = calculateDateRange(timeRange);

        // 1. Get search history data
        const searchHistory = await getSearchHistoryData(userId, dateRange, filters, headers);

        // 2. Get analytics data
        const analyticsData = await getAnalyticsData(dateRange, filters, headers);

        // 3. Get suggestions data
        const suggestionsData = await getSuggestionsData(dateRange, headers);

        // 4. Perform different types of analysis
        let analysisResult = {};
        
        switch (analysisType) {
            case 'trends':
                analysisResult = await analyzeSearchTrends(searchHistory, analyticsData, dateRange);
                break;
            case 'performance':
                analysisResult = await analyzeSearchPerformance(searchHistory, analyticsData, dateRange);
                break;
            case 'user_behavior':
                analysisResult = await analyzeUserBehavior(searchHistory, dateRange, userId, headers);
                break;
            case 'full':
            default:
                analysisResult = await performFullAnalysis(searchHistory, analyticsData, suggestionsData, dateRange);
                break;
        }

        // 5. Generate insights and recommendations
        const insights = await generateInsights(analysisResult, dateRange);

        // 6. Update search suggestions based on patterns
        await updateSearchSuggestions(analysisResult, headers);

        // Return response
        const response = {
            data: {
                analysis: analysisResult,
                insights: insights,
                timeRange: timeRange,
                dateRange: dateRange,
                summary: {
                    totalSearches: searchHistory.length,
                    analysisType: analysisType,
                    generatedAt: new Date().toISOString()
                }
            }
        };

        return new Response(JSON.stringify(response), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Analyze search patterns error:', error);
        
        const errorResponse = {
            error: {
                code: 'ANALYSIS_ERROR',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});

// Calculate date range based on time range
function calculateDateRange(timeRange: string) {
    const now = new Date();
    let startDate: Date;

    switch (timeRange) {
        case '1d':
            startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
            break;
        case '7d':
            startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            break;
        case '30d':
            startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
            break;
        case '90d':
            startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
            break;
        case '1y':
            startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
            break;
        default:
            startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    }

    return {
        start: startDate.toISOString(),
        end: now.toISOString()
    };
}

// Get search history data
async function getSearchHistoryData(userId: string | null, dateRange: any, filters: any, headers: any) {
    try {
        let query = `${Deno.env.get('SUPABASE_URL')}/rest/v1/search_history?created_at=gte.${dateRange.start}&created_at=lte.${dateRange.end}&select=*&order=created_at.desc`;
        
        if (userId) {
            query += `&user_id=eq.${userId}`;
        }

        const response = await fetch(query, { headers });
        
        if (!response.ok) {
            throw new Error(`Failed to fetch search history: ${response.statusText}`);
        }

        return await response.json();

    } catch (error) {
        console.error('Error fetching search history:', error);
        return [];
    }
}

// Get analytics data
async function getAnalyticsData(dateRange: any, filters: any, headers: any) {
    try {
        const response = await fetch(
            `${Deno.env.get('SUPABASE_URL')}/rest/v1/search_analytics?created_at=gte.${dateRange.start}&created_at=lte.${dateRange.end}&select=*`,
            { headers }
        );
        
        if (!response.ok) {
            throw new Error(`Failed to fetch analytics data: ${response.statusText}`);
        }

        return await response.json();

    } catch (error) {
        console.error('Error fetching analytics data:', error);
        return [];
    }
}

// Get suggestions data
async function getSuggestionsData(dateRange: any, headers: any) {
    try {
        const response = await fetch(
            `${Deno.env.get('SUPABASE_URL')}/rest/v1/search_suggestions?select=*&order=usage_count.desc&limit=100`,
            { headers }
        );
        
        if (!response.ok) {
            throw new Error(`Failed to fetch suggestions data: ${response.statusText}`);
        }

        return await response.json();

    } catch (error) {
        console.error('Error fetching suggestions data:', error);
        return [];
    }
}

// Analyze search trends
async function analyzeSearchTrends(searchHistory: any[], analyticsData: any[], dateRange: any) {
    const trends = {
        topQueries: [],
        trendingUp: [],
        trendingDown: [],
        categoryTrends: {},
        manufacturerTrends: {},
        timePatterns: {},
        seasonalPatterns: {}
    };

    // Analyze top queries
    const queryCounts = searchHistory.reduce((acc, search) => {
        acc[search.search_query] = (acc[search.search_query] || 0) + 1;
        return acc;
    }, {});

    trends.topQueries = Object.entries(queryCounts)
        .sort(([,a], [,b]) => (b as number) - (a as number))
        .slice(0, 20)
        .map(([query, count]) => ({ query, count }));

    // Analyze category trends
    const categoryCounts = analyticsData.reduce((acc, item) => {
        if (item.category) {
            acc[item.category] = (acc[item.category] || 0) + 1;
        }
        return acc;
    }, {});

    trends.categoryTrends = Object.entries(categoryCounts)
        .sort(([,a], [,b]) => (b as number) - (a as number))
        .slice(0, 10)
        .map(([category, count]) => ({ category, count }));

    // Analyze time patterns
    const timePatterns = searchHistory.reduce((acc, search) => {
        const date = new Date(search.created_at);
        const hour = date.getHours();
        const dayOfWeek = date.getDay();
        
        acc.hourly = acc.hourly || {};
        acc.daily = acc.daily || {};
        
        acc.hourly[hour] = (acc.hourly[hour] || 0) + 1;
        acc.daily[dayOfWeek] = (acc.daily[dayOfWeek] || 0) + 1;
        
        return acc;
    }, {});

    trends.timePatterns = timePatterns;

    return trends;
}

// Analyze search performance
async function analyzeSearchPerformance(searchHistory: any[], analyticsData: any[], dateRange: any) {
    const performance = {
        averageResponseTime: 0,
        successRate: 0,
        zeroResultsRate: 0,
        userSatisfaction: 0,
        queryComplexity: {},
        errorPatterns: []
    };

    // Calculate average response time
    const responseTimes = searchHistory.filter(s => s.search_duration_ms).map(s => s.search_duration_ms);
    performance.averageResponseTime = responseTimes.length > 0 
        ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length 
        : 0;

    // Calculate success rate (searches with results)
    const successfulSearches = searchHistory.filter(s => s.results_count > 0).length;
    performance.successRate = searchHistory.length > 0 
        ? (successfulSearches / searchHistory.length) * 100 
        : 0;

    // Calculate zero results rate
    const zeroResultsSearches = searchHistory.filter(s => s.results_count === 0).length;
    performance.zeroResultsRate = searchHistory.length > 0 
        ? (zeroResultsSearches / searchHistory.length) * 100 
        : 0;

    // Analyze query complexity
    const complexityAnalysis = searchHistory.reduce((acc, search) => {
        const queryLength = search.search_query.length;
        const wordCount = search.search_query.split(/\s+/).length;
        
        acc.lengthDistribution = acc.lengthDistribution || {};
        acc.wordCountDistribution = acc.wordCountDistribution || {};
        
        acc.lengthDistribution[queryLength] = (acc.lengthDistribution[queryLength] || 0) + 1;
        acc.wordCountDistribution[wordCount] = (acc.wordCountDistribution[wordCount] || 0) + 1;
        
        return acc;
    }, {});

    performance.queryComplexity = complexityAnalysis;

    return performance;
}

// Analyze user behavior
async function analyzeUserBehavior(searchHistory: any[], dateRange: any, userId: string | null, headers: any) {
    const behavior = {
        searchFrequency: {},
        sessionPatterns: {},
        refinementPatterns: {},
        abandonPatterns: {},
        devicePreferences: {},
        languagePreferences: {}
    };

    if (!userId || searchHistory.length === 0) {
        return behavior;
    }

    // Analyze search frequency
    const searchFrequency = searchHistory.reduce((acc, search) => {
        const date = new Date(search.created_at).toDateString();
        acc[date] = (acc[date] || 0) + 1;
        return acc;
    }, {});

    behavior.searchFrequency = searchFrequency;

    // Analyze session patterns (searches within 30 minutes)
    const sessions = identifySearchSessions(searchHistory);
    behavior.sessionPatterns = {
        averageSessionLength: sessions.length > 0 ? sessions.reduce((sum, session) => sum + session.length, 0) / sessions.length : 0,
        totalSessions: sessions.length,
        averageSearchesPerSession: sessions.length > 0 ? searchHistory.length / sessions.length : 0
    };

    return behavior;
}

// Perform full analysis
async function performFullAnalysis(searchHistory: any[], analyticsData: any[], suggestionsData: any[], dateRange: any) {
    const trends = await analyzeSearchTrends(searchHistory, analyticsData, dateRange);
    const performance = await analyzeSearchPerformance(searchHistory, analyticsData, dateRange);
    
    // Add more comprehensive analysis
    const fullAnalysis = {
        trends,
        performance,
        suggestions: {
            topSuggestions: suggestionsData.slice(0, 10),
            usageStats: suggestionsData.reduce((acc, suggestion) => {
                acc[suggestion.suggestion_type] = (acc[suggestion.suggestion_type] || 0) + suggestion.usage_count;
                return acc;
            }, {})
        },
        content: {
            popularEntities: extractPopularEntities(searchHistory),
            intentDistribution: analyzeIntentDistribution(analyticsData)
        }
    };

    return fullAnalysis;
}

// Identify search sessions
function identifySearchSessions(searchHistory: any[]) {
    const sortedSearches = [...searchHistory].sort((a, b) => 
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );

    const sessions = [];
    let currentSession = [];
    const sessionTimeout = 30 * 60 * 1000; // 30 minutes

    for (let i = 0; i < sortedSearches.length; i++) {
        const currentSearch = sortedSearches[i];
        const lastSearch = currentSession[currentSession.length - 1];
        
        if (lastSearch && 
            new Date(currentSearch.created_at).getTime() - new Date(lastSearch.created_at).getTime() > sessionTimeout) {
            if (currentSession.length > 0) {
                sessions.push({ searches: currentSession, length: currentSession.length });
            }
            currentSession = [];
        }
        
        currentSession.push(currentSearch);
    }

    if (currentSession.length > 0) {
        sessions.push({ searches: currentSession, length: currentSession.length });
    }

    return sessions;
}

// Extract popular entities
function extractPopularEntities(searchHistory: any[]) {
    const entities = {
        sizes: {},
        pressures: {},
        materials: {},
        manufacturers: {}
    };

    const entityPatterns = {
        sizes: /\bDN\s*(\d+(?:\.\d+)?)\b|\bNPS\s*(\d+(?:\.\d+)?)\b/gi,
        pressures: /\b(\d+(?:\.\d+)?)\s*(PSI|bar|kg\/cm2)\b/gi,
        materials: /\bacero\s+inoxidable\b|\bstainless\s+steel\b|\bacero\s+al\s+carbono\b/gi,
        manufacturers: /\b(fisher|emerson|honeywell|schneider|siemens)\b/gi
    };

    searchHistory.forEach(search => {
        Object.entries(entityPatterns).forEach(([entityType, pattern]) => {
            const matches = search.search_query.match(pattern) || [];
            matches.forEach(match => {
                entities[entityType][match.toLowerCase()] = (entities[entityType][match.toLowerCase()] || 0) + 1;
            });
        });
    });

    return entities;
}

// Analyze intent distribution
function analyzeIntentDistribution(analyticsData: any[]) {
    const intentCounts = analyticsData.reduce((acc, item) => {
        if (item.intent_detected) {
            acc[item.intent_detected] = (acc[item.intent_detected] || 0) + 1;
        }
        return acc;
    }, {});

    const total = Object.values(intentCounts).reduce((sum: number, count) => sum + (count as number), 0);
    
    return Object.entries(intentCounts).map(([intent, count]) => ({
        intent,
        count,
        percentage: total > 0 ? ((count as number) / total) * 100 : 0
    }));
}

// Generate insights and recommendations
async function generateInsights(analysisResult: any, dateRange: any) {
    const insights = [];

    // Performance insights
    if (analysisResult.performance) {
        if (analysisResult.performance.averageResponseTime > 2000) {
            insights.push({
                type: 'performance',
                severity: 'warning',
                message: 'El tiempo promedio de respuesta de búsqueda es alto (>2s)',
                recommendation: 'Optimizar consultas de base de datos y agregar índices'
            });
        }

        if (analysisResult.performance.zeroResultsRate > 30) {
            insights.push({
                type: 'content',
                severity: 'info',
                message: 'Alto porcentaje de búsquedas sin resultados',
                recommendation: 'Mejorar sugerencias y agregar sinónimos'
            });
        }
    }

    // Trend insights
    if (analysisResult.trends && analysisResult.trends.topQueries) {
        const topQueries = analysisResult.trends.topQueries.slice(0, 5);
        insights.push({
            type: 'trends',
            severity: 'info',
            message: 'Términos de búsqueda más populares',
            data: topQueries,
            recommendation: 'Optimizar para estos términos de búsqueda'
        });
    }

    return insights;
}

// Update search suggestions based on patterns
async function updateSearchSuggestions(analysisResult: any, headers: any) {
    try {
        if (!analysisResult.trends || !analysisResult.trends.topQueries) return;

        const topQueries = analysisResult.trends.topQueries.slice(0, 10);
        
        for (const queryData of topQueries) {
            // Check if suggestion already exists
            const existingResponse = await fetch(
                `${Deno.env.get('SUPABASE_URL')}/rest/v1/search_suggestions?suggestion_text=eq.${encodeURIComponent(queryData.query)}`,
                { headers }
            );

            if (existingResponse.ok) {
                const existing = await existingResponse.json();
                
                if (existing.length > 0) {
                    // Update existing suggestion
                    await fetch(
                        `${Deno.env.get('SUPABASE_URL')}/rest/v1/search_suggestions?id=eq.${existing[0].id}`,
                        {
                            method: 'PATCH',
                            headers: {
                                ...headers,
                                'Content-Type': 'application/json'
                            },
                            body: JSON.stringify({
                                usage_count: (existing[0].usage_count || 0) + queryData.count,
                                last_used_at: new Date().toISOString()
                            })
                        }
                    );
                } else {
                    // Create new suggestion
                    await fetch(
                        `${Deno.env.get('SUPABASE_URL')}/rest/v1/search_suggestions`,
                        {
                            method: 'POST',
                            headers: {
                                ...headers,
                                'Content-Type': 'application/json'
                            },
                            body: JSON.stringify({
                                suggestion_text: queryData.query,
                                suggestion_type: 'trending',
                                usage_count: queryData.count,
                                last_used_at: new Date().toISOString()
                            })
                        }
                    );
                }
            }
        }

    } catch (error) {
        console.error('Error updating search suggestions:', error);
    }
}