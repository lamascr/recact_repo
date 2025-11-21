// Edge Function para conector OPC-UA
// Sistema SCADA Industrial - Integración OPC-UA

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
  'Access-Control-Max-Age': '86400',
  'Access-Control-Allow-Credentials': 'false'
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const requestData = await req.json();
    const { action, deviceId, ipAddress, port, endpointUrl, nodeIds, username, password } = requestData;

    // Configuración de conexión OPC-UA
    const opcConfig = {
      endpoint: endpointUrl || `opc.tcp://${ipAddress}:${port || 4840}`,
      securityMode: 'None', // Para simplicidad, en producción usar 'SignAndEncrypt'
      securityPolicy: 'None',
      applicationName: 'SCADA Industrial System',
      connectionTimeout: 5000,
      sessionTimeout: 3600000,
      keepAliveInterval: 10000
    };

    let result;

    switch (action) {
      case 'connect':
        result = await connectToOPCUA(opcConfig, username, password);
        break;
      case 'browse':
        result = await browseNodes(opcConfig, nodeIds);
        break;
      case 'read':
        result = await readNodes(opcConfig, nodeIds);
        break;
      case 'write':
        result = await writeNodes(opcConfig, requestData.writes);
        break;
      case 'subscribe':
        result = await createSubscription(opcConfig, requestData.subscriptions);
        break;
      case 'disconnect':
        result = await disconnectFromOPCUA(requestData.sessionId);
        break;
      default:
        throw new Error('Acción no válida');
    }

    // Actualizar estado del dispositivo en la base de datos
    await updateDeviceStatus(deviceId, result.connected || result.success);

    return new Response(JSON.stringify({ 
      success: true, 
      data: result,
      timestamp: new Date().toISOString()
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Error en conector OPC-UA:', error);
    
    const errorResponse = {
      error: {
        code: 'OPCUA_ERROR',
        message: error.message,
        details: error.stack
      }
    };

    return new Response(JSON.stringify(errorResponse), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

// Simulación de conexión OPC-UA
async function connectToOPCUA(config: any, username?: string, password?: string) {
  try {
    console.log('Conectando a OPC-UA:', config.endpoint);
    
    // En un entorno real, aquí se establecería la conexión OPC-UA
    // Por limitaciones de Deno, simulamos la conexión
    
    // Simular tiempo de conexión
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // Simular fallo ocasional (5% probabilidad)
    if (Math.random() < 0.05) {
      throw new Error('Timeout de conexión OPC-UA');
    }
    
    return {
      connected: true,
      sessionId: `session_${Date.now()}`,
      endpoint: config.endpoint,
      serverInfo: {
        productName: 'Simulated OPC Server',
        applicationUri: 'urn:simulated:server',
        gatewayServerUri: null,
        discoveryProfileUri: null,
        discoveryUrls: []
      },
      nodesDiscovered: 150,
      connectionTime: new Date().toISOString(),
      securityInfo: {
        securityMode: config.securityMode,
        securityPolicy: config.securityPolicy
      }
    };
    
  } catch (error) {
    return {
      connected: false,
      error: error.message,
      connectionTime: new Date().toISOString()
    };
  }
}

// Simulación de exploración de nodos
async function browseNodes(config: any, nodeIds: string[]) {
  try {
    console.log('Explorando nodos:', nodeIds);
    
    // Simular exploración de nodos
    await new Promise(resolve => setTimeout(resolve, 200));
    
    const nodes = nodeIds.map(id => ({
      nodeId: id,
      browseName: `Node_${id.replace(/[{}]/g, '')}`,
      displayName: `Node ${id}`,
      nodeClass: 'Variable',
      dataType: 'Double',
      valueRank: 'Scalar',
      isForward: true,
      references: [],
      description: `Nodo simulado ${id}`
    }));
    
    return {
      success: true,
      nodes: nodes,
      browseTime: new Date().toISOString(),
      totalNodes: nodes.length
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de lectura de nodos
async function readNodes(config: any, nodeIds: string[]) {
  try {
    console.log('Leyendo nodos:', nodeIds);
    
    // Simular lectura de valores
    await new Promise(resolve => setTimeout(resolve, 150));
    
    const values = nodeIds.map((id, index) => ({
      nodeId: id,
      value: Math.random() * 100,
      quality: Math.random() > 0.1 ? 'Good' : 'Bad',
      timestamp: new Date().toISOString(),
      dataType: 'Double',
      sourceTimestamp: new Date().toISOString()
    }));
    
    return {
      success: true,
      values: values,
      readTime: new Date().toISOString(),
      valuesRead: values.length
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de escritura de nodos
async function writeNodes(config: any, writes: any[]) {
  try {
    console.log('Escribiendo en nodos:', writes);
    
    // Simular escritura
    await new Promise(resolve => setTimeout(resolve, 100));
    
    const results = writes.map(write => ({
      nodeId: write.nodeId,
      value: write.value,
      status: 'Good',
      timestamp: new Date().toISOString()
    }));
    
    return {
      success: true,
      results: results,
      writeTime: new Date().toISOString(),
      valuesWritten: results.length
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de suscripción
async function createSubscription(config: any, subscriptions: any[]) {
  try {
    console.log('Creando suscripción para:', subscriptions);
    
    // Simular creación de suscripción
    await new Promise(resolve => setTimeout(resolve, 200));
    
    const subscriptionId = `sub_${Date.now()}`;
    
    return {
      success: true,
      subscriptionId: subscriptionId,
      subscriptions: subscriptions.map(sub => ({
        ...sub,
        monitoredItemId: `monitor_${Date.now()}_${sub.nodeId}`,
        status: 'Active',
        samplingInterval: sub.samplingInterval || 1000
      })),
      createTime: new Date().toISOString(),
      totalSubscriptions: subscriptions.length
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de desconexión
async function disconnectFromOPCUA(sessionId: string) {
  try {
    console.log('Desconectando sesión OPC-UA:', sessionId);
    
    await new Promise(resolve => setTimeout(resolve, 50));
    
    return {
      success: true,
      sessionId: sessionId,
      disconnectTime: new Date().toISOString(),
      message: 'Sesión OPC-UA cerrada correctamente'
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Función para actualizar estado del dispositivo
async function updateDeviceStatus(deviceId: string, isConnected: boolean) {
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!supabaseUrl || !serviceRoleKey) {
      console.warn('Configuración de Supabase no disponible');
      return false;
    }
    
    const response = await fetch(`${supabaseUrl}/rest/v1/scada_devices?id=eq.${deviceId}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${serviceRoleKey}`,
        'Content-Type': 'application/json',
        'apikey': serviceRoleKey
      },
      body: JSON.stringify({
        status: isConnected ? 'connected' : 'disconnected',
        last_connected: isConnected ? new Date().toISOString() : null,
        updated_at: new Date().toISOString()
      })
    });
    
    return response.ok;
    
  } catch (error) {
    console.error('Error actualizando estado del dispositivo:', error);
    return false;
  }
}