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
    const { action, workOrderData, productionData, deviceData } = await req.json();

    // Configuración Siemens Opcenter
    const siemensConfig = {
      endpoint: Deno.env.get('SIEMENS_OPCENTER_ENDPOINT') || 'https://opcenter.siemens.com/api/v2',
      clientId: Deno.env.get('SIEMENS_CLIENT_ID') || 'opcenter_client',
      clientSecret: Deno.env.get('SIEMENS_CLIENT_SECRET'),
      tenantId: Deno.env.get('SIEMENS_TENANT_ID') || 'default_tenant'
    };

    let result;

    switch (action) {
      case 'sync_work_orders':
        result = await syncWorkOrders(siemensConfig, workOrderData);
        break;
      case 'sync_production_data':
        result = await syncProductionData(siemensConfig, productionData);
        break;
      case 'get_production_status':
        result = await getProductionStatus(siemensConfig);
        break;
      case 'sync_devices':
        result = await syncDevices(siemensConfig, deviceData);
        break;
      case 'update_line_status':
        result = await updateLineStatus(siemensConfig, productionData);
        break;
      case 'get_oee_metrics':
        result = await getOEEMetrics(siemensConfig);
        break;
      default:
        throw new Error('Acción no válida');
    }

    return new Response(JSON.stringify({ success: true, data: result }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Error Siemens Opcenter Integration:', error);
    
    const errorResponse = {
      error: {
        code: 'SIEMENS_OPCENTER_ERROR',
        message: error.message
      }
    };

    return new Response(JSON.stringify(errorResponse), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

// Funciones de integración Siemens Opcenter
async function getAuthToken(config: any) {
  const tokenUrl = `${config.endpoint}/auth/token`;
  
  const response = await fetch(tokenUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Client-ID': config.clientId,
    },
    body: JSON.stringify({
      client_secret: config.clientSecret,
      grant_type: 'client_credentials',
      tenant_id: config.tenantId
    })
  });

  if (!response.ok) {
    throw new Error(`Error obteniendo token Siemens: ${response.statusText}`);
  }

  const data = await response.json();
  return data.access_token;
}

async function syncWorkOrders(config: any, workOrders: any[]) {
  const token = await getAuthToken(config);
  
  const response = await fetch(`${config.endpoint}/production/workorders/sync`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
      'X-Tenant-ID': config.tenantId
    },
    body: JSON.stringify({ 
      workOrders,
      syncType: 'bidirectional',
      timestamp: new Date().toISOString()
    })
  });

  if (!response.ok) {
    throw new Error(`Error sincronizando órdenes Siemens: ${response.statusText}`);
  }

  return await response.json();
}

async function syncProductionData(config: any, productionData: any) {
  const token = await getAuthToken(config);
  
  const response = await fetch(`${config.endpoint}/production/data/upload`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
      'X-Tenant-ID': config.tenantId
    },
    body: JSON.stringify({
      productionMetrics: productionData.metrics,
      deviceReadings: productionData.devices,
      timestamp: new Date().toISOString()
    })
  });

  if (!response.ok) {
    throw new Error(`Error sincronizando datos Siemens: ${response.statusText}`);
  }

  return await response.json();
}

async function getProductionStatus(config: any) {
  const token = await getAuthToken(config);
  
  const response = await fetch(`${config.endpoint}/production/lines/status`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
      'X-Tenant-ID': config.tenantId
    }
  });

  if (!response.ok) {
    throw new Error(`Error obteniendo estado Siemens: ${response.statusText}`);
  }

  return await response.json();
}

async function syncDevices(config: any, devices: any[]) {
  const token = await getAuthToken(config);
  
  const response = await fetch(`${config.endpoint}/devices/sync`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
      'X-Tenant-ID': config.tenantId
    },
    body: JSON.stringify({
      devices,
      protocol: 'opcua',
      syncMode: 'realtime'
    })
  });

  if (!response.ok) {
    throw new Error(`Error sincronizando dispositivos Siemens: ${response.statusText}`);
  }

  return await response.json();
}

async function updateLineStatus(config: any, lineData: any) {
  const token = await getAuthToken(config);
  
  const response = await fetch(`${config.endpoint}/production/lines/${lineData.lineId}/status`, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
      'X-Tenant-ID': config.tenantId
    },
    body: JSON.stringify({
      status: lineData.status,
      reason: lineData.reason,
      operatorNotes: lineData.notes,
      timestamp: new Date().toISOString()
    })
  });

  if (!response.ok) {
    throw new Error(`Error actualizando estado línea Siemens: ${response.statusText}`);
  }

  return await response.json();
}

async function getOEEMetrics(config: any) {
  const token = await getAuthToken(config);
  
  const response = await fetch(`${config.endpoint}/analytics/oee/metrics`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
      'X-Tenant-ID': config.tenantId
    }
  });

  if (!response.ok) {
    throw new Error(`Error obteniendo métricas OEE Siemens: ${response.statusText}`);
  }

  return await response.json();
}