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
        const { userId } = await req.json();

        if (!userId) {
            throw new Error('userId is required');
        }

        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        // Verificar licencia activa del usuario
        const response = await fetch(`${supabaseUrl}/rest/v1/licenses?user_id=eq.${userId}&select=*`, {
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
            }
        });

        const licenses = await response.json();
        
        if (!licenses || licenses.length === 0) {
            return new Response(JSON.stringify({
                data: {
                    valid: false,
                    message: 'No se encontró licencia para este usuario'
                }
            }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        const license = licenses[0];
        const now = new Date();
        const expirationDate = new Date(license.expiration_date);
        
        const isValid = license.status === 'active' && expirationDate > now;
        const daysRemaining = Math.ceil((expirationDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

        return new Response(JSON.stringify({
            data: {
                valid: isValid,
                license: license,
                daysRemaining: daysRemaining,
                message: isValid ? 'Licencia activa' : 'Licencia expirada o inactiva'
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        return new Response(JSON.stringify({
            error: {
                code: 'LICENSE_CHECK_FAILED',
                message: error.message
            }
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
