// Edge Functions específicas para React Native
// Ubicación: /workspace/supabase/functions/mobile-sync/index.ts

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
        const { action, data, device_info } = await req.json();

        // Verificar autenticación
        const authHeader = req.headers.get('authorization');
        if (!authHeader) {
            return new Response(
                JSON.stringify({ error: { code: 'UNAUTHORIZED', message: 'No token provided' } }),
                { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
        }

        // Parsear token
        const token = authHeader.replace('Bearer ', '');
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        switch (action) {
            case 'sync_offline_data':
                return await syncOfflineData(data, token, supabaseUrl, supabaseServiceKey, corsHeaders, device_info);
            
            case 'get_mobile_config':
                return await getMobileConfig(token, supabaseUrl, supabaseServiceKey, corsHeaders);
            
            case 'update_device_info':
                return await updateDeviceInfo(data, token, supabaseUrl, supabaseServiceKey, corsHeaders, device_info);
            
            case 'batch_update_inventory':
                return await batchUpdateInventory(data, token, supabaseUrl, supabaseServiceKey, corsHeaders);
            
            default:
                return new Response(
                    JSON.stringify({ error: { code: 'INVALID_ACTION', message: 'Invalid action' } }),
                    { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
                );
        }
    } catch (error) {
        console.error('Mobile sync error:', error);
        return new Response(
            JSON.stringify({
                error: {
                    code: 'FUNCTION_ERROR',
                    message: error.message
                }
            }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }
});

// Sincronizar datos offline
async function syncOfflineData(data: any, token: string, supabaseUrl: string, serviceKey: string, corsHeaders: any, deviceInfo: any) {
    const { changes } = data;
    
    if (!Array.isArray(changes)) {
        return new Response(
            JSON.stringify({ error: { code: 'INVALID_DATA', message: 'Changes must be an array' } }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }

    const results = [];
    const failedChanges = [];

    for (const change of changes) {
        try {
            // Procesar cada cambio offline
            let result;
            
            switch (change.action) {
                case 'insert':
                    result = await executeInsert(change, token, supabaseUrl, serviceKey);
                    break;
                case 'update':
                    result = await executeUpdate(change, token, supabaseUrl, serviceKey);
                    break;
                case 'delete':
                    result = await executeDelete(change, token, supabaseUrl, serviceKey);
                    break;
                default:
                    throw new Error(`Unknown action: ${change.action}`);
            }

            results.push({ 
                change_id: change.id, 
                success: true, 
                result,
                synced_at: new Date().toISOString()
            });

        } catch (error) {
            console.error(`Error processing change ${change.id}:`, error);
            failedChanges.push({ change_id: change.id, error: error.message });
        }
    }

    // Registrar sync en base de datos
    await recordSyncEvent(changes.length, results.length, failedChanges.length, deviceInfo, supabaseUrl, serviceKey);

    return new Response(
        JSON.stringify({
            data: {
                total_changes: changes.length,
                successful: results.length,
                failed: failedChanges.length,
                results,
                failed_changes: failedChanges
            }
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
}

// Ejecutar inserción
async function executeInsert(change: any, token: string, supabaseUrl: string, serviceKey: string) {
    const { table, data } = change;
    
    const response = await fetch(`${supabaseUrl}/rest/v1/${table}`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey,
            'Content-Type': 'application/json',
            'Prefer': 'return=representation'
        },
        body: JSON.stringify(data)
    });

    if (!response.ok) {
        const error = await response.text();
        throw new Error(`Insert failed: ${error}`);
    }

    return await response.json();
}

// Ejecutar actualización
async function executeUpdate(change: any, token: string, supabaseUrl: string, serviceKey: string) {
    const { table, record_id, data } = change;
    
    const response = await fetch(`${supabaseUrl}/rest/v1/${table}?id=eq.${record_id}`, {
        method: 'PATCH',
        headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey,
            'Content-Type': 'application/json',
            'Prefer': 'return=representation'
        },
        body: JSON.stringify(data)
    });

    if (!response.ok) {
        const error = await response.text();
        throw new Error(`Update failed: ${error}`);
    }

    return await response.json();
}

// Ejecutar eliminación
async function executeDelete(change: any, token: string, supabaseUrl: string, serviceKey: string) {
    const { table, record_id } = change;
    
    const response = await fetch(`${supabaseUrl}/rest/v1/${table}?id=eq.${record_id}`, {
        method: 'DELETE',
        headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey
        }
    });

    if (!response.ok) {
        const error = await response.text();
        throw new Error(`Delete failed: ${error}`);
    }

    return { deleted: true };
}

// Obtener configuración móvil
async function getMobileConfig(token: string, supabaseUrl: string, serviceKey: string, corsHeaders: any) {
    const config = {
        version: '1.0.0',
        sync_interval: 30000, // 30 segundos
        max_offline_changes: 1000,
        supported_tables: [
            'products',
            'inventory_stock', 
            'inventory_movements',
            'alerts',
            'notifications',
            'categories'
        ],
        features: {
            offline_mode: true,
            real_time: true,
            barcode_scanning: true,
            notifications: true,
            predictive_analytics: true
        },
        limits: {
            max_products_per_page: 50,
            max_search_results: 20,
            max_alerts_display: 10
        }
    };

    return new Response(
        JSON.stringify({ data: config }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
}

// Actualizar información del dispositivo
async function updateDeviceInfo(data: any, token: string, supabaseUrl: string, serviceKey: string, corsHeaders: any, deviceInfo: any) {
    const { device_id, app_version, platform, last_sync } = { ...data, ...deviceInfo };

    const deviceData = {
        device_id,
        app_version,
        platform,
        last_sync: last_sync || new Date().toISOString(),
        updated_at: new Date().toISOString()
    };

    const response = await fetch(`${supabaseUrl}/rest/v1/user_profiles`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey,
            'Content-Type': 'application/json',
            'Prefer': 'resolution=merge-duplicates'
        },
        body: JSON.stringify(deviceData)
    });

    if (!response.ok) {
        const error = await response.text();
        throw new Error(`Device update failed: ${error}`);
    }

    return new Response(
        JSON.stringify({ data: { updated: true } }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
}

// Actualización masiva de inventario
async function batchUpdateInventory(data: any, token: string, supabaseUrl: string, serviceKey: string, corsHeaders: any) {
    const { updates } = data;
    
    if (!Array.isArray(updates)) {
        return new Response(
            JSON.stringify({ error: { code: 'INVALID_DATA', message: 'Updates must be an array' } }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }

    const results = [];
    const errors = [];

    for (const update of updates) {
        try {
            // Actualizar stock
            const { product_id, location_id, quantity, notes } = update;
            
            // Primero actualizar inventory_stock
            const stockResponse = await fetch(`${supabaseUrl}/rest/v1/inventory_stock`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${serviceKey}`,
                    'apikey': serviceKey,
                    'Content-Type': 'application/json',
                    'Prefer': 'resolution=merge-duplicates'
                },
                body: JSON.stringify({
                    product_id,
                    location_id,
                    quantity,
                    updated_at: new Date().toISOString()
                })
            });

            if (!stockResponse.ok) {
                throw new Error(`Stock update failed: ${await stockResponse.text()}`);
            }

            // Registrar movimiento
            const movementResponse = await fetch(`${supabaseUrl}/rest/v1/inventory_movements`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${serviceKey}`,
                    'apikey': serviceKey,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    product_id,
                    movement_type: 'adjustment',
                    quantity,
                    notes,
                    created_at: new Date().toISOString()
                })
            });

            if (!movementResponse.ok) {
                console.warn(`Movement recording failed for product ${product_id}`);
            }

            results.push({ product_id, success: true });

        } catch (error) {
            console.error(`Batch update error for product ${update.product_id}:`, error);
            errors.push({ product_id: update.product_id, error: error.message });
        }
    }

    return new Response(
        JSON.stringify({
            data: {
                total_updates: updates.length,
                successful: results.length,
                failed: errors.length,
                results,
                errors
            }
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
}

// Registrar evento de sincronización
async function recordSyncEvent(total: number, successful: number, failed: number, deviceInfo: any, supabaseUrl: string, serviceKey: string) {
    try {
        await fetch(`${supabaseUrl}/rest/v1/sync_logs`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${serviceKey}`,
                'apikey': serviceKey,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                total_changes: total,
                successful_changes: successful,
                failed_changes: failed,
                device_info: deviceInfo,
                created_at: new Date().toISOString()
            })
        });
    } catch (error) {
        console.error('Failed to record sync event:', error);
    }
}