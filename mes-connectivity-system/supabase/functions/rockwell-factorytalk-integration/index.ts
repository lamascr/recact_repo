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
    const { action, workOrderData, qualityData, alarmData } = await req.json();

    // Configuración Rockwell FactoryTalk
    const rockwellConfig = {
      endpoint: Deno.env.get('ROCKWELL_FACTORYTALK_ENDPOINT') || 'https://factorytalk.rockwell.com/api/v3',
      apiKey: Deno.env.get('ROCKWELL_API_KEY') || 'ft_api_key',
      secretKey: Deno.env.get('ROCKWELL_SECRET_KEY'),
      plantId: Deno.env.get('ROCKWELL_PLANT_ID') || 'plant_001'
    };

    let result;

    switch (action) {
      case 'sync_work_orders':
        result = await syncWorkOrders(rockwellConfig, workOrderData);
        break;
      case 'sync_quality_data':
        result = await syncQualityData(rockwellConfig, qualityData);
        break;
      case 'get_alarms':
        result = await getAlarms(rockwellConfig);
        break;
      case 'sync_production_tracking':
        result = await syncProductionTracking(rockwellConfig, workOrderData);
        break;
      case 'update_quality_status':
        result = await updateQualityStatus(rockwellConfig, qualityData);
        break;
      case 'get_production_statistics':
        result = await getProductionStatistics(rockwellConfig);
        break;
      default:
        throw new Error('Acción no válida');
    }

    return new Response(JSON.stringify({ success: true, data: result }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Error Rockwell FactoryTalk Integration:', error);
    
    const errorResponse = {
      error: {
        code: 'ROCKWELL_FACTORYTALK_ERROR',
        message: error.message
      }
    };

    return new Response(JSON.stringify(errorResponse), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

// Funciones de integración Rockwell FactoryTalk
async function getAuthHeaders(config: any) {
  const timestamp = Date.now().toString();
  const signature = await generateSignature(config, timestamp);
  
  return {
    'X-API-Key': config.apiKey,
    'X-Timestamp': timestamp,
    'X-Signature': signature,
    'Content-Type': 'application/json',
    'X-Plant-ID': config.plantId
  };
}

async function generateSignature(config: any, timestamp: string): Promise<string> {
  const message = `${config.apiKey}${config.secretKey}${timestamp}`;
  const encoder = new TextEncoder();
  const data = encoder.encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

async function syncWorkOrders(config: any, workOrders: any[]) {
  const headers = await getAuthHeaders(config);
  
  const response = await fetch(`${config.endpoint}/production/workorders`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      workOrders,
      source: 'mes_system',
      syncDirection: 'bidirectional',
      timestamp: new Date().toISOString()
    })
  });

  if (!response.ok) {
    throw new Error(`Error sincronizando órdenes Rockwell: ${response.statusText}`);
  }

  return await response.json();
}

async function syncQualityData(config: any, qualityData: any) {
  const headers = await getAuthHeaders(config);
  
  const response = await fetch(`${config.endpoint}/quality/inspections`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      inspections: qualityData.inspections,
      workOrderId: qualityData.workOrderId,
      batchNumber: qualityData.batchNumber,
      timestamp: new Date().toISOString()
    })
  });

  if (!response.ok) {
    throw new Error(`Error sincronizando datos de calidad Rockwell: ${response.statusText}`);
  }

  return await response.json();
}

async function getAlarms(config: any) {
  const headers = await getAuthHeaders(config);
  
  const response = await fetch(`${config.endpoint}/alarms/active?severity=high,critical`, {
    method: 'GET',
    headers
  });

  if (!response.ok) {
    throw new Error(`Error obteniendo alarmas Rockwell: ${response.statusText}`);
  }

  return await response.json();
}

async function syncProductionTracking(config: any, trackingData: any) {
  const headers = await getAuthHeaders(config);
  
  const response = await fetch(`${config.endpoint}/production/tracking`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      workOrderId: trackingData.workOrderId,
      trackingEvents: trackingData.events,
      productionLine: trackingData.lineId,
      operatorId: trackingData.operatorId,
      timestamp: new Date().toISOString()
    })
  });

  if (!response.ok) {
    throw new Error(`Error sincronizando tracking Rockwell: ${response.statusText}`);
  }

  return await response.json();
}

async function updateQualityStatus(config: any, qualityData: any) {
  const headers = await getAuthHeaders(config);
  
  const response = await fetch(`${config.endpoint}/quality/inspections/${qualityData.inspectionId}/status`, {
    method: 'PUT',
    headers,
    body: JSON.stringify({
      status: qualityData.status,
      result: qualityData.result,
      defectsFound: qualityData.defectsFound,
      inspectorNotes: qualityData.notes,
      timestamp: new Date().toISOString()
    })
  });

  if (!response.ok) {
    throw new Error(`Error actualizando estado calidad Rockwell: ${response.statusText}`);
  }

  return await response.json();
}

async function getProductionStatistics(config: any) {
  const headers = await getAuthHeaders(config);
  
  const response = await fetch(`${config.endpoint}/analytics/production/statistics?period=24h`, {
    method: 'GET',
    headers
  });

  if (!response.ok) {
    throw new Error(`Error obteniendo estadísticas Rockwell: ${response.statusText}`);
  }

  return await response.json();
}