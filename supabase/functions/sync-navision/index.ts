Deno.serve(async (req) => {
    const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
        'Access-Control-Max-Age': '86400',
    };

    if (req.method === 'OPTIONS') {
        return new Response(null, { status: 200, headers: corsHeaders });
    }

    try {
        const { syncType, productIds } = await req.json();

        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        // Simular sincronización con Navision Business Central
        // En producción, aquí se haría la llamada real a la API de Navision
        
        const syncResult = {
            syncType: syncType || 'full',
            productsProcessed: productIds?.length || 0,
            timestamp: new Date().toISOString(),
            status: 'success',
            message: 'Sincronización simulada completada. Integre con la API real de Navision Business Central.',
            details: {
                created: 0,
                updated: 0,
                errors: 0
            }
        };

        // Actualizar configuración de integración
        await fetch(`${supabaseUrl}/rest/v1/integration_configs?integration_name=eq.navision`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json',
                'Prefer': 'return=minimal'
            },
            body: JSON.stringify({
                last_sync_at: new Date().toISOString(),
                sync_status: 'success'
            })
        });

        return new Response(JSON.stringify({
            data: syncResult
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        return new Response(JSON.stringify({
            error: {
                code: 'NAVISION_SYNC_FAILED',
                message: error.message
            }
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
