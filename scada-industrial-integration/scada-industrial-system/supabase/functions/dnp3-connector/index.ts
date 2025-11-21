// Edge Function para conector DNP3
// Sistema SCADA Industrial - Integración DNP3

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
    const { action, deviceId, ipAddress, port, masterAddress, outstationAddress } = requestData;

    // Configuración de conexión DNP3
    const dnp3Config = {
      endpoint: `dnp3://${ipAddress}:${port || 20000}`,
      masterAddress: masterAddress || 1,
      outstationAddress: outstationAddress || 2,
      connectionTimeout: 10000,
      responseTimeout: 5000,
      commandTimeout: 10000,
      linkHeaderTimeout: 8000,
      keepAliveInterval: 60000,
      retryDelay: 1000,
      maxRetries: 3,
     fragSize: 2048
    };

    let result;

    switch (action) {
      case 'connect':
        result = await connectToDNP3(dnp3Config);
        break;
      case 'read_binary_inputs':
        result = await readBinaryInputs(dnp3Config, requestData.points);
        break;
      case 'read_analog_inputs':
        result = await readAnalogInputs(dnp3Config, requestData.points);
        break;
      case 'read_counters':
        result = await readCounters(dnp3Config, requestData.points);
        break;
      case 'read_binary_outputs':
        result = await readBinaryOutputs(dnp3Config, requestData.points);
        break;
      case 'read_analog_outputs':
        result = await readAnalogOutputs(dnp3Config, requestData.points);
        break;
      case 'write_binary':
        result = await writeBinary(dnp3Config, requestData.commands);
        break;
      case 'write_analog':
        result = await writeAnalog(dnp3Config, requestData.commands);
        break;
      case 'select_operate':
        result = await selectOperate(dnp3Config, requestData.commands);
        break;
      case 'cold_restart':
        result = await coldRestart(dnp3Config);
        break;
      case 'warm_restart':
        result = await warmRestart(dnp3Config);
        break;
      case 'disconnect':
        result = await disconnectFromDNP3(requestData.connectionId);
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
    console.error('Error en conector DNP3:', error);
    
    const errorResponse = {
      error: {
        code: 'DNP3_ERROR',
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

// Simulación de conexión DNP3
async function connectToDNP3(config: any) {
  try {
    console.log('Conectando a DNP3:', config.endpoint);
    
    // Simular tiempo de conexión
    await new Promise(resolve => setTimeout(resolve, 200));
    
    // Simular fallo ocasional (8% probabilidad)
    if (Math.random() < 0.08) {
      throw new Error('Timeout de enlace DNP3');
    }
    
    return {
      connected: true,
      connectionId: `dnp3_${Date.now()}`,
      endpoint: config.endpoint,
      masterAddress: config.masterAddress,
      outstationAddress: config.outstationAddress,
      appVersion: 'DNP3.0',
      deviceIdentity: {
        vendorName: 'Simulated DNP3 Outstation',
        modelNumber: 'SIM-DNP3-Model',
        hardwareVersion: '1.0',
        firmwareVersion: '2.1',
        deviceType: 'IED',
        securitySupported: false
      },
      connectionTime: new Date().toISOString(),
      timeSyncRequired: true,
      maxFragSize: config.fragSize,
      linkStatus: 'Online',
      applicationStatus: 'Enabled'
    };
    
  } catch (error) {
    return {
      connected: false,
      error: error.message,
      connectionTime: new Date().toISOString(),
      linkStatus: 'Offline',
      applicationStatus: 'Disabled'
    };
  }
}

// Simulación de lectura de entradas binarias
async function readBinaryInputs(config: any, points: number[] = [1, 2, 3, 4, 5]) {
  try {
    console.log('Leyendo entradas binarias:', points);
    
    await new Promise(resolve => setTimeout(resolve, 150));
    
    const values = points.map(point => ({
      point: point,
      value: Math.random() > 0.5, // true/false aleatorio
      quality: Math.random() > 0.05 ? 'Online' : 'Offline',
      timestamp: new Date().toISOString(),
      causeOfChange: 'Local change',
      flags: {
        online: true,
        restart: false,
        communicationLost: false,
        remoteForced: false,
        localForced: false,
        overRange: false,
        referenceErr: false
      }
    }));
    
    return {
      success: true,
      group: 1, // Binary Input
      values: values,
      readTime: new Date().toISOString(),
      pointsRead: values.length,
      variation: 2 // Binary Input with flags
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de lectura de entradas analógicas
async function readAnalogInputs(config: any, points: number[] = [1, 2, 3, 4]) {
  try {
    console.log('Leyendo entradas analógicas:', points);
    
    await new Promise(resolve => setTimeout(resolve, 180));
    
    const values = points.map((point, index) => ({
      point: point,
      value: Math.random() * 1000 - 500, // Valor aleatorio entre -500 y 500
      quality: Math.random() > 0.03 ? 'Online' : 'Offline',
      timestamp: new Date().toISOString(),
      deadband: 0.1,
      flags: {
        online: true,
        restart: false,
        communicationLost: false,
        remoteForced: false,
        localForced: false,
        overRange: false,
        referenceErr: false,
        reserved: false
      }
    }));
    
    return {
      success: true,
      group: 2, // Analog Input
      values: values,
      readTime: new Date().toISOString(),
      pointsRead: values.length,
      variation: 5, // Analog Input 32-bit with quality
      units: 'Engineering Units'
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de lectura de contadores
async function readCounters(config: any, points: number[] = [1, 2, 3, 4]) {
  try {
    console.log('Leyendo contadores:', points);
    
    await new Promise(resolve => setTimeout(resolve, 120));
    
    const values = points.map(point => ({
      point: point,
      value: Math.floor(Math.random() * 1000000), // Valor entero aleatorio
      quality: Math.random() > 0.04 ? 'Online' : 'Offline',
      timestamp: new Date().toISOString(),
      flags: {
        online: true,
        restart: false,
        communicationLost: false,
        remoteForced: false,
        localForced: false,
        overRange: false,
        referenceErr: false
      }
    }));
    
    return {
      success: true,
      group: 3, // Counters
      values: values,
      readTime: new Date().toISOString(),
      pointsRead: values.length,
      variation: 1, // 32-bit Counter
      rollover: false
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de lectura de salidas binarias
async function readBinaryOutputs(config: any, points: number[] = [1, 2, 3, 4]) {
  try {
    console.log('Leyendo salidas binarias:', points);
    
    await new Promise(resolve => setTimeout(resolve, 100));
    
    const values = points.map(point => ({
      point: point,
      status: Math.random() > 0.5 ? 'On' : 'Off',
      quality: Math.random() > 0.06 ? 'Online' : 'Offline',
      timestamp: new Date().toISOString(),
      controlMode: 'Direct operate',
      testMode: false,
      reserved: 0
    }));
    
    return {
      success: true,
      group: 10, // Binary Output Status
      values: values,
      readTime: new Date().toISOString(),
      pointsRead: values.length,
      variation: 2 // Binary Output Status with flags
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de lectura de salidas analógicas
async function readAnalogOutputs(config: any, points: number[] = [1, 2, 3]) {
  try {
    console.log('Leyendo salidas analógicas:', points);
    
    await new Promise(resolve => setTimeout(resolve, 140));
    
    const values = points.map(point => ({
      point: point,
      value: Math.random() * 100, // Valor entre 0 y 100
      quality: Math.random() > 0.05 ? 'Online' : 'Offline',
      timestamp: new Date().toISOString(),
      selection: 'Present value'
    }));
    
    return {
      success: true,
      group: 41, // Analog Output Status
      values: values,
      readTime: new Date().toISOString(),
      pointsRead: values.length,
      variation: 1 // 32-bit Analog Output Status
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de escritura binaria (Direct Operate)
async function writeBinary(config: any, commands: any[]) {
  try {
    console.log('Escribiendo comandos binarios:', commands);
    
    await new Promise(resolve => setTimeout(resolve, 120));
    
    const results = commands.map(command => ({
      point: command.point,
      operation: command.tripClose,
      status: Math.random() > 0.15 ? 'Success' : 'Failure',
      timestamp: new Date().toISOString(),
      executionTime: Math.random() * 500 + 50, // 50-550ms
      flags: {
        online: true,
        restart: false,
        communicationLost: false,
        remoteForced: false,
        localForced: false,
        overRange: false,
        referenceErr: false
      }
    }));
    
    const successCount = results.filter(r => r.status === 'Success').length;
    
    return {
      success: successCount > 0,
      group: 12, // Binary Command Output
      results: results,
      writeTime: new Date().toISOString(),
      commandsExecuted: successCount,
      commandsFailed: results.length - successCount,
      variation: 2 // Binary Output Command with status
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de escritura analógica (Direct Operate)
async function writeAnalog(config: any, commands: any[]) {
  try {
    console.log('Escribiendo comandos analógicos:', commands);
    
    await new Promise(resolve => setTimeout(resolve, 160));
    
    const results = commands.map(command => ({
      point: command.point,
      value: command.value,
      status: Math.random() > 0.12 ? 'Success' : 'Failure',
      timestamp: new Date().toISOString(),
      executionTime: Math.random() * 800 + 100, // 100-900ms
      variation: '32-bit value'
    }));
    
    const successCount = results.filter(r => r.status === 'Success').length;
    
    return {
      success: successCount > 0,
      group: 43, // Analog Command Output
      results: results,
      writeTime: new Date().toISOString(),
      commandsExecuted: successCount,
      commandsFailed: results.length - successCount,
      timeout: '10s'
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de operación Select-Operate
async function selectOperate(config: any, commands: any[]) {
  try {
    console.log('Ejecutando select-operate:', commands);
    
    await new Promise(resolve => setTimeout(resolve, 200));
    
    const results = commands.map(command => ({
      point: command.point,
      operation: command.operation,
      status: 'Success',
      timestamp: new Date().toISOString(),
      selectionTime: new Date(Date.now() - 1000).toISOString(),
      operateTime: new Date().toISOString(),
      completionTime: Math.random() * 300 + 100, // 100-400ms
      queuePosition: 1
    }));
    
    return {
      success: true,
      group: 12, // Binary Command Output / Analog Command Output
      results: results,
      operateTime: new Date().toISOString(),
      commandsCompleted: results.length,
      method: 'Select-Operate',
      integrityCheck: true
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de reinicio en frío
async function coldRestart(config: any) {
  try {
    console.log('Ejecutando reinicio en frío...');
    
    await new Promise(resolve => setTimeout(resolve, 5000)); // 5 segundos
    
    return {
      success: true,
      restartType: 'Cold',
      timestamp: new Date().toISOString(),
      restartTime: 5000,
      deviceReady: true,
      timeSynchronization: 'Required',
      restartConfirmation: 'OK'
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de reinicio en caliente
async function warmRestart(config: any) {
  try {
    console.log('Ejecutando reinicio en caliente...');
    
    await new Promise(resolve => setTimeout(resolve, 2000)); // 2 segundos
    
    return {
      success: true,
      restartType: 'Warm',
      timestamp: new Date().toISOString(),
      restartTime: 2000,
      deviceReady: true,
      timeSynchronization: 'Optional',
      restartConfirmation: 'OK',
      processVariablesRetained: true
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de desconexión
async function disconnectFromDNP3(connectionId: string) {
  try {
    console.log('Desconectando conexión DNP3:', connectionId);
    
    await new Promise(resolve => setTimeout(resolve, 100));
    
    return {
      success: true,
      connectionId: connectionId,
      disconnectTime: new Date().toISOString(),
      message: 'Conexión DNP3 cerrada correctamente',
      linkStatus: 'Offline',
      pendingCommandsCleared: true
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