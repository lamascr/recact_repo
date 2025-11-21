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
    const { action, workOrderData, productData } = await req.json();

    // Configuración SAP MES
    const sapConfig = {
      endpoint: Deno.env.get('SAP_MES_ENDPOINT') || 'https://sap-mysap.company.com/mes/api',
      clientId: Deno.env.get('SAP_CLIENT_ID') || 'mes_sap_client',
      clientSecret: Deno.env.get('SAP_CLIENT_SECRET'),
      scope: 'production.readwrite'
    };

    let result;

    switch (action) {
      case 'sync_work_orders':
        result = await syncWorkOrders(sapConfig, workOrderData);
        break;
      case 'sync_production_data':
        result = await syncProductionData(sapConfig, productData);
        break;
      case 'get_oee_data':
        result = await getOEEData(sapConfig);
        break;
      case 'update_work_order_status':
        result = await updateWorkOrderStatus(sapConfig, workOrderData);
        break;
      default:
        throw new Error('Acción no válida');
    }

    return new Response(JSON.stringify({ success: true, data: result }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Error SAP MES Integration:', error);
    
    const errorResponse = {
      error: {
        code: 'SAP_MES_ERROR',
        message: error.message
      }
    };

    return new Response(JSON.stringify(errorResponse), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

// Funciones de integración SAP MES
async function getAuthToken(config: any) {
  const tokenUrl = config.endpoint.replace('/mes/api', '/oauth/token');
  
  const response = await fetch(tokenUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: config.clientId,
      client_secret: config.clientSecret,
      scope: config.scope
    })
  });

  if (!response.ok) {
    throw new Error(`Error obteniendo token SAP: ${response.statusText}`);
  }

  const data = await response.json();
  return data.access_token;
}

async function syncWorkOrders(config: any, workOrders: any[]) {
  const token = await getAuthToken(config);
  
  const response = await fetch(`${config.endpoint}/work-orders/sync`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ workOrders })
  });

  if (!response.ok) {
    throw new Error(`Error sincronizando órdenes SAP: ${response.statusText}`);
  }

  return await response.json();
}

async function syncProductionData(config: any, productionData: any) {
  const token = await getAuthToken(config);
  
  const response = await fetch(`${config.endpoint}/production-data/sync`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(productionData)
  });

  if (!response.ok) {
    throw new Error(`Error sincronizando datos SAP: ${response.statusText}`);
  }

  return await response.json();
}

async function getOEEData(config: any) {
  const token = await getAuthToken(config);
  
  const response = await fetch(`${config.endpoint}/oee/dashboard`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
    }
  });

  if (!response.ok) {
    throw new Error(`Error obteniendo datos OEE SAP: ${response.statusText}`);
  }

  return await response.json();
}

async function updateWorkOrderStatus(config: any, workOrderData: any) {
  const token = await getAuthToken(config);
  
  const response = await fetch(`${config.endpoint}/work-orders/${workOrderData.id}/status`, {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ status: workOrderData.status })
  });

  if (!response.ok) {
    throw new Error(`Error actualizando estado SAP: ${response.statusText}`);
  }

  return await response.json();
}