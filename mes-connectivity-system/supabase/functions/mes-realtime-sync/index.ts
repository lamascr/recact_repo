// Edge Function: Sistema de Sincronización en Tiempo Real MES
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
    const { action, data } = await req.json();
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    let result;

    switch (action) {
      case 'sync_production_lines':
        result = await syncProductionLines(supabaseUrl, supabaseServiceKey, data);
        break;
      case 'sync_work_orders':
        result = await syncWorkOrders(supabaseUrl, supabaseServiceKey, data);
        break;
      case 'sync_inventory':
        result = await syncInventory(supabaseUrl, supabaseServiceKey, data);
        break;
      case 'update_production_metrics':
        result = await updateProductionMetrics(supabaseUrl, supabaseServiceKey, data);
        break;
      default:
        throw new Error('Acción no válida');
    }

    return new Response(JSON.stringify({ success: true, data: result }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Error MES Realtime Sync:', error);
    
    return new Response(JSON.stringify({
      error: {
        code: 'MES_SYNC_ERROR',
        message: error.message
      }
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

async function syncProductionLines(supabaseUrl: string, serviceKey: string, data: any) {
  const response = await fetch(`${supabaseUrl}/rest/v1/production_lines`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey,
      'Content-Type': 'application/json',
      'Prefer': 'return=representation'
    },
    body: JSON.stringify(data.lines)
  });

  if (!response.ok) {
    throw new Error(`Error sincronizando líneas: ${response.statusText}`);
  }

  return await response.json();
}

async function syncWorkOrders(supabaseUrl: string, serviceKey: string, data: any) {
  const response = await fetch(`${supabaseUrl}/rest/v1/work_orders`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey,
      'Content-Type': 'application/json',
      'Prefer': 'return=representation'
    },
    body: JSON.stringify(data.orders)
  });

  if (!response.ok) {
    throw new Error(`Error sincronizando órdenes: ${response.statusText}`);
  }

  return await response.json();
}

async function syncInventory(supabaseUrl: string, serviceKey: string, data: any) {
  const response = await fetch(`${supabaseUrl}/rest/v1/inventory_items`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey,
      'Content-Type': 'application/json',
      'Prefer': 'return=representation'
    },
    body: JSON.stringify(data.items)
  });

  if (!response.ok) {
    throw new Error(`Error sincronizando inventario: ${response.statusText}`);
  }

  return await response.json();
}

async function updateProductionMetrics(supabaseUrl: string, serviceKey: string, data: any) {
  const response = await fetch(`${supabaseUrl}/rest/v1/production_metrics`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey,
      'Content-Type': 'application/json',
      'Prefer': 'return=representation'
    },
    body: JSON.stringify(data.metrics)
  });

  if (!response.ok) {
    throw new Error(`Error actualizando métricas: ${response.statusText}`);
  }

  return await response.json();
}