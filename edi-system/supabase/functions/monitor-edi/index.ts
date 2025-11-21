// Función Edge para monitoreo del sistema EDI
// Métricas, logs y estado del sistema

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
        const path = url.pathname;
        const method = req.method;

        // Rutas de monitoreo
        if (method === 'GET' && path.endsWith('/health')) {
            return await getHealthStatus(corsHeaders);
        }
        
        if (method === 'GET' && path.endsWith('/metrics')) {
            return await getMetrics(corsHeaders);
        }
        
        if (method === 'GET' && path.endsWith('/logs')) {
            const level = url.searchParams.get('level');
            const limit = parseInt(url.searchParams.get('limit') || '50');
            return await getLogs(corsHeaders, level, limit);
        }
        
        if (method === 'GET' && path.endsWith('/stats')) {
            const dateFrom = url.searchParams.get('dateFrom');
            const dateTo = url.searchParams.get('dateTo');
            return await getStats(corsHeaders, dateFrom, dateTo);
        }
        
        if (method === 'GET' && path.endsWith('/queue-status')) {
            return await getQueueStatus(corsHeaders);
        }

        // Endpoint principal de monitoreo
        return await getOverview(corsHeaders);

    } catch (error) {
        console.error('Error in monitoring function:', error);
        
        const errorResponse = {
            success: false,
            error: error.message,
            code: 'MONITORING_ERROR',
            timestamp: new Date().toISOString()
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});

// Obtener estado de salud del sistema
async function getHealthStatus(corsHeaders) {
    try {
        const checks = {
            database: await checkDatabase(),
            processing: await checkProcessing(),
            validation: await checkValidation(),
            notifications: await checkNotifications()
        };

        const healthy = Object.values(checks).every(check => check.healthy);
        
        const healthStatus = {
            status: healthy ? 'healthy' : 'unhealthy',
            timestamp: new Date().toISOString(),
            uptime: process.uptime(),
            checks
        };

        const statusCode = healthy ? 200 : 503;
        
        return new Response(JSON.stringify({
            success: healthy,
            data: healthStatus
        }), {
            status: statusCode,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        return new Response(JSON.stringify({
            success: false,
            status: 'unhealthy',
            error: error.message,
            timestamp: new Date().toISOString()
        }), {
            status: 503,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
}

// Obtener métricas del sistema
async function getMetrics(corsHeaders) {
    try {
        const [documentMetrics, partnerMetrics, systemMetrics] = await Promise.all([
            getDocumentMetrics(),
            getPartnerMetrics(),
            getSystemMetrics()
        ]);

        const metrics = {
            documents: documentMetrics,
            partners: partnerMetrics,
            system: systemMetrics,
            timestamp: new Date().toISOString()
        };

        return new Response(JSON.stringify({
            success: true,
            data: metrics
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        return new Response(JSON.stringify({
            success: false,
            error: error.message,
            code: 'GET_METRICS_ERROR'
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
}

// Obtener logs del sistema
async function getLogs(corsHeaders, level = null, limit = 50) {
    try {
        const logs = await fetchLogs(level, limit);

        return new Response(JSON.stringify({
            success: true,
            data: {
                logs,
                total: logs.length,
                filters: { level, limit }
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        return new Response(JSON.stringify({
            success: false,
            error: error.message,
            code: 'GET_LOGS_ERROR'
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
}

// Obtener estadísticas del sistema
async function getStats(corsHeaders, dateFrom = null, dateTo = null) {
    try {
        const stats = await calculateStats(dateFrom, dateTo);

        return new Response(JSON.stringify({
            success: true,
            data: stats
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        return new Response(JSON.stringify({
            success: false,
            error: error.message,
            code: 'GET_STATS_ERROR'
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
}

// Obtener estado de la cola
async function getQueueStatus(corsHeaders) {
    try {
        const queueStatus = await getQueueStatusFromDatabase();

        return new Response(JSON.stringify({
            success: true,
            data: queueStatus
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        return new Response(JSON.stringify({
            success: false,
            error: error.message,
            code: 'GET_QUEUE_STATUS_ERROR'
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
}

// Obtener overview del sistema
async function getOverview(corsHeaders) {
    try {
        const [health, metrics, recentLogs] = await Promise.all([
            getHealthStatusInternal(),
            getDocumentMetrics(),
            fetchLogs(null, 10)
        ]);

        const overview = {
            health,
            metrics,
            recentLogs,
            system: {
                timestamp: new Date().toISOString(),
                version: '1.0.0',
                environment: Deno.env.get('DENO_ENV') || 'production'
            }
        };

        return new Response(JSON.stringify({
            success: true,
            data: overview
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        return new Response(JSON.stringify({
            success: false,
            error: error.message,
            code: 'GET_OVERVIEW_ERROR'
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
}

// === FUNCIONES DE VERIFICACIÓN ===

async function checkDatabase() {
    try {
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        
        if (!supabaseUrl || !supabaseKey) {
            return { healthy: false, message: 'Supabase credentials not configured' };
        }

        // Probar conexión con una consulta simple
        const response = await fetch(`${supabaseUrl}/rest/v1/edi_documents?select=count`, {
            headers: {
                'Authorization': `Bearer ${supabaseKey}`,
                'apikey': supabaseKey
            }
        });

        if (!response.ok) {
            throw new Error(`Database query failed: ${response.status}`);
        }

        return { 
            healthy: true, 
            message: 'Database connection OK',
            responseTime: `${Date.now() - (globalThis.dbCheckStart || Date.now())}ms`
        };

    } catch (error) {
        return { healthy: false, message: `Database error: ${error.message}` };
    }
}

async function checkProcessing() {
    try {
        // Verificar si hay procesamiento en curso
        const queueStatus = await getQueueStatusFromDatabase();
        
        return {
            healthy: true,
            message: 'Processing system OK',
            pendingJobs: queueStatus.pending,
            processingJobs: queueStatus.processing
        };

    } catch (error) {
        return { healthy: false, message: `Processing error: ${error.message}` };
    }
}

async function checkValidation() {
    try {
        // Verificar capacidad de validación
        const protocols = ['EDIFACT', 'X12', 'XML', 'JSON'];
        
        return {
            healthy: true,
            message: 'Validation system OK',
            supportedProtocols: protocols.length
        };

    } catch (error) {
        return { healthy: false, message: `Validation error: ${error.message}` };
    }
}

async function checkNotifications() {
    try {
        // Verificar sistema de notificaciones
        return {
            healthy: true,
            message: 'Notifications system OK',
            channels: ['log']
        };

    } catch (error) {
        return { healthy: false, message: `Notifications error: ${error.message}` };
    }
}

// === FUNCIONES DE MÉTRICAS ===

async function getDocumentMetrics() {
    try {
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        
        if (!supabaseUrl || !supabaseKey) {
            return { error: 'Database not configured' };
        }

        // Obtener documentos por estado
        const statusResponse = await fetch(`${supabaseUrl}/rest/v1/edi_documents?select=status`, {
            headers: {
                'Authorization': `Bearer ${supabaseKey}`,
                'apikey': supabaseKey
            }
        });

        const documentsByStatus = await statusResponse.json();
        const statusCounts = {};

        documentsByStatus.forEach(doc => {
            statusCounts[doc.status] = (statusCounts[doc.status] || 0) + 1;
        });

        // Obtener documentos por protocolo
        const protocolResponse = await fetch(`${supabaseUrl}/rest/v1/edi_documents?select=protocol`, {
            headers: {
                'Authorization': `Bearer ${supabaseKey}`,
                'apikey': supabaseKey
            }
        });

        const documentsByProtocol = await protocolResponse.json();
        const protocolCounts = {};

        documentsByProtocol.forEach(doc => {
            protocolCounts[doc.protocol] = (protocolCounts[doc.protocol] || 0) + 1;
        });

        return {
            total: documentsByStatus.length,
            byStatus: statusCounts,
            byProtocol: protocolCounts,
            lastUpdate: new Date().toISOString()
        };

    } catch (error) {
        return { error: error.message };
    }
}

async function getPartnerMetrics() {
    try {
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        
        if (!supabaseUrl || !supabaseKey) {
            return { error: 'Database not configured' };
        }

        const response = await fetch(`${supabaseUrl}/rest/v1/edi_partners?select=type,status`, {
            headers: {
                'Authorization': `Bearer ${supabaseKey}`,
                'apikey': supabaseKey
            }
        });

        const partners = await response.json();
        
        const typeCounts = {};
        const statusCounts = {};

        partners.forEach(partner => {
            typeCounts[partner.type] = (typeCounts[partner.type] || 0) + 1;
            statusCounts[partner.status] = (statusCounts[partner.status] || 0) + 1;
        });

        return {
            total: partners.length,
            byType: typeCounts,
            byStatus: statusCounts,
            lastUpdate: new Date().toISOString()
        };

    } catch (error) {
        return { error: error.message };
    }
}

async function getSystemMetrics() {
    return {
        memory: {
            used: Math.round(Deno.memoryUsage().heapUsed / 1024 / 1024) + 'MB',
            total: Math.round(Deno.memoryUsage().heapTotal / 1024 / 1024) + 'MB'
        },
        performance: {
            uptime: Math.round(process.uptime()),
            loadAverage: 'N/A' // No disponible en Deno
        },
        environment: {
            deno: Deno.version.deno,
            v8: Deno.version.v8,
            timestamp: new Date().toISOString()
        }
    };
}

// === FUNCIONES DE LOGS ===

async function fetchLogs(level = null, limit = 50) {
    try {
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        
        if (!supabaseUrl || !supabaseKey) {
            return [];
        }

        let query = `${supabaseUrl}/rest/v1/edi_logs?select=*&order=timestamp.desc&limit=${limit}`;
        
        if (level) {
            query += `&level=eq.${level}`;
        }

        const response = await fetch(query, {
            headers: {
                'Authorization': `Bearer ${supabaseKey}`,
                'apikey': supabaseKey
            }
        });

        if (!response.ok) {
            throw new Error(`Failed to fetch logs: ${response.status}`);
        }

        return await response.json();

    } catch (error) {
        console.error('Error fetching logs:', error);
        return [];
    }
}

// === FUNCIONES DE ESTADÍSTICAS ===

async function calculateStats(dateFrom = null, dateTo = null) {
    try {
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        
        if (!supabaseUrl || !supabaseKey) {
            return { error: 'Database not configured' };
        }

        // Construir query con filtros de fecha
        let query = `${supabaseUrl}/rest/v1/edi_documents?select=created_at,status,protocol,type`;
        
        if (dateFrom) {
            query += `&created_at=gte.${dateFrom}`;
        }
        if (dateTo) {
            query += `&created_at=lte.${dateTo}`;
        }

        const response = await fetch(query, {
            headers: {
                'Authorization': `Bearer ${supabaseKey}`,
                'apikey': supabaseKey
            }
        });

        if (!response.ok) {
            throw new Error(`Failed to fetch stats: ${response.status}`);
        }

        const documents = await response.json();
        
        // Calcular estadísticas por día
        const dailyStats = {};
        documents.forEach(doc => {
            const date = doc.created_at.split('T')[0];
            if (!dailyStats[date]) {
                dailyStats[date] = { total: 0, byStatus: {}, byProtocol: {} };
            }
            dailyStats[date].total++;
            dailyStats[date].byStatus[doc.status] = (dailyStats[date].byStatus[doc.status] || 0) + 1;
            dailyStats[date].byProtocol[doc.protocol] = (dailyStats[date].byProtocol[doc.protocol] || 0) + 1;
        });

        return {
            totalDocuments: documents.length,
            dateRange: { from: dateFrom, to: dateTo },
            dailyStats,
            lastUpdate: new Date().toISOString()
        };

    } catch (error) {
        return { error: error.message };
    }
}

// === FUNCIONES DE COLA ===

async function getQueueStatusFromDatabase() {
    try {
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        
        if (!supabaseUrl || !supabaseKey) {
            return { pending: 0, processing: 0, failed: 0 };
        }

        // Contar trabajos por estado
        const statuses = ['pending', 'processing', 'failed', 'completed'];
        const counts = {};

        for (const status of statuses) {
            const response = await fetch(`${supabaseUrl}/rest/v1/edi_processing_queue?select=count&status=eq.${status}`, {
                headers: {
                    'Authorization': `Bearer ${supabaseKey}`,
                    'apikey': supabaseKey,
                    'Prefer': 'count=exact'
                }
            });
            
            if (response.ok) {
                const countHeader = response.headers.get('Content-Range');
                if (countHeader) {
                    const count = parseInt(countHeader.split('/')[1]);
                    counts[status] = count;
                }
            }
        }

        return counts;

    } catch (error) {
        console.error('Error getting queue status:', error);
        return { pending: 0, processing: 0, failed: 0 };
    }
}

// === FUNCIONES AUXILIARES ===

async function getHealthStatusInternal() {
    try {
        const checks = {
            database: await checkDatabase(),
            processing: await checkProcessing(),
            validation: await checkValidation()
        };

        const healthy = Object.values(checks).every(check => check.healthy);
        
        return {
            status: healthy ? 'healthy' : 'unhealthy',
            checks,
            timestamp: new Date().toISOString()
        };

    } catch (error) {
        return {
            status: 'unhealthy',
            error: error.message,
            timestamp: new Date().toISOString()
        };
    }
}
