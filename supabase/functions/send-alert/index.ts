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
        const { alertType, title, message, productId, priority } = await req.json();

        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        // Crear alerta en base de datos
        const alertData = {
            alert_type: alertType || 'custom',
            priority: priority || 'medium',
            title: title,
            message: message,
            product_id: productId,
            is_read: false,
            is_resolved: false
        };

        const insertResponse = await fetch(`${supabaseUrl}/rest/v1/alerts`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json',
                'Prefer': 'return=representation'
            },
            body: JSON.stringify(alertData)
        });

        const alert = await insertResponse.json();

        // Simular envío de email/SMS
        // En producción, integrar con servicio real (SendGrid, Twilio, etc.)
        const notificationResult = {
            email: { sent: true, provider: 'simulated' },
            sms: { sent: false, provider: 'not_configured' }
        };

        return new Response(JSON.stringify({
            data: {
                alert: alert[0],
                notification: notificationResult,
                message: 'Alerta creada exitosamente. Integre con servicio de email/SMS real.'
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        return new Response(JSON.stringify({
            error: {
                code: 'ALERT_SEND_FAILED',
                message: error.message
            }
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
