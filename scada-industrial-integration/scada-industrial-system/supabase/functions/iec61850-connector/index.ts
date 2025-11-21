// Edge Function para conector IEC 61850
// Sistema SCADA Industrial - Integración IEC 61850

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
    const { action, deviceId, ipAddress, port, logicalDevices, logicalNodes } = requestData;

    // Configuración de conexión IEC 61850
    const iec61850Config = {
      endpoint: `iec61850://${ipAddress}:${port || 102}`,
      connectionTimeout: 15000,
      associationTimeout: 30000,
      getNameListTimeout: 5000,
      getVariableAccessAttributesTimeout: 5000,
      readTimeout: 3000,
      writeTimeout: 3000,
      commandTimeout: 10000,
      reportTimeout: 5000,
      gooseEnabled: true,
      gooseEthInterface: 'eth0',
      mmsEnabled: true,
      smvEnabled: false
    };

    let result;

    switch (action) {
      case 'connect':
        result = await connectToIEC61850(iec61850Config);
        break;
      case 'get_server_directory':
        result = await getServerDirectory(iec61850Config);
        break;
      case 'get_logical_devices':
        result = await getLogicalDevices(iec61850Config);
        break;
      case 'get_logical_nodes':
        result = await getLogicalNodes(iec61850Config, logicalDevices);
        break;
      case 'get_variables':
        result = await getVariables(iec61850Config, logicalNodes);
        break;
      case 'read_variables':
        result = await readVariables(iec61850Config, requestData.variables);
        break;
      case 'write_variables':
        result = await writeVariables(iec61850Config, requestData.variables);
        break;
      case 'read_directory':
        result = await readDirectory(iec61850Config, requestData.directoryPath);
        break;
      case 'send_command':
        result = await sendCommand(iec61850Config, requestData.command);
        break;
      case 'report_subscription':
        result = await reportSubscription(iec61850Config, requestData.reports);
        break;
      case 'goose_subscription':
        result = await gooseSubscription(iec61850Config, requestData.gooseData);
        break;
      case 'time_sync':
        result = await timeSynchronization(iec61850Config);
        break;
      case 'disconnect':
        result = await disconnectFromIEC61850(requestData.associationId);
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
    console.error('Error en conector IEC 61850:', error);
    
    const errorResponse = {
      error: {
        code: 'IEC61850_ERROR',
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

// Simulación de conexión IEC 61850
async function connectToIEC61850(config: any) {
  try {
    console.log('Conectando a IEC 61850:', config.endpoint);
    
    // Simular tiempo de conexión más largo
    await new Promise(resolve => setTimeout(resolve, 300));
    
    // Simular fallo ocasional (10% probabilidad)
    if (Math.random() < 0.10) {
      throw new Error('Timeout de asociación IEC 61850');
    }
    
    return {
      connected: true,
      associationId: `iec61850_${Date.now()}`,
      endpoint: config.endpoint,
      protocolVersion: 'IEC 61850-7-2',
      serverIdentity: {
        vendorName: 'Simulated IEC 61850 Server',
        modelName: 'SIM-IED-Model',
        hardwareVersion: '1.0',
        softwareVersion: '3.2.1',
        protocolVersion: 'Edition 2',
        iec61850Conformance: 'IEC 61850-7-420',
        supportedFeatures: ['MMS', 'GOOSE', 'SV']
      },
      associationTime: new Date().toISOString(),
      networkInterfaces: [
        '127.0.0.1:102',
        '192.168.1.100:102'
      ],
      securityProfile: 'None',
      maxAPDUSize: 2048,
      maxPduSizeSupported: true
    };
    
  } catch (error) {
    return {
      connected: false,
      error: error.message,
      associationTime: new Date().toISOString(),
      securityProfile: 'None'
    };
  }
}

// Simulación de directorio del servidor
async function getServerDirectory(config: any) {
  try {
    console.log('Obteniendo directorio del servidor...');
    
    await new Promise(resolve => setTimeout(resolve, 200));
    
    const serverDirectory = {
      name: 'Simulated_IEC61850_Server',
      logicalDevices: [
        'LD1: General Protection',
        'LD2: Measurement',
        'LD3: Control'
      ],
      filesAvailable: true,
      reservedName: false,
      directoryTime: new Date().toISOString(),
      objectsCount: 3
    };
    
    return {
      success: true,
      directory: serverDirectory,
      directoryType: 'Server Directory'
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de dispositivos lógicos
async function getLogicalDevices(config: any) {
  try {
    console.log('Obteniendo dispositivos lógicos...');
    
    await new Promise(resolve => setTimeout(resolve, 180));
    
    const logicalDevices = [
      {
        name: 'LD1',
        description: 'General Protection Logic',
        vendorName: 'Simulated Vendor',
        modelName: 'SIM-PROT-Model',
        hardwareVersion: '1.0',
        softwareVersion: '2.1.3'
      },
      {
        name: 'LD2',
        description: 'Measurement and Monitoring',
        vendorName: 'Simulated Vendor',
        modelName: 'SIM-MEAS-Model',
        hardwareVersion: '1.0',
        softwareVersion: '2.1.3'
      },
      {
        name: 'LD3',
        description: 'Switching Control',
        vendorName: 'Simulated Vendor',
        modelName: 'SIM-CONT-Model',
        hardwareVersion: '1.0',
        softwareVersion: '2.1.3'
      }
    ];
    
    return {
      success: true,
      logicalDevices: logicalDevices,
      getListTime: new Date().toISOString(),
      devicesCount: logicalDevices.length
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de nodos lógicos
async function getLogicalNodes(config: any, logicalDevices: string[] = ['LD1', 'LD2', 'LD3']) {
  try {
    console.log('Obteniendo nodos lógicos para:', logicalDevices);
    
    await new Promise(resolve => setTimeout(resolve, 250));
    
    const logicalNodesMap: Record<string, any[]> = {
      'LD1': [
        {
          name: 'PIOC1',
          description: 'Instantaneous overcurrent protection',
          logicalNodeClass: 'PROT',
          physicalNodeName: 'LD1/PROT1',
          variablesCount: 15
        },
        {
          name: 'PTOC1',
          description: 'Time overcurrent protection',
          logicalNodeClass: 'PROT',
          physicalNodeName: 'LD1/PROT2',
          variablesCount: 18
        }
      ],
      'LD2': [
        {
          name: 'MMXU1',
          description: 'Multimedium measurement unit',
          logicalNodeClass: 'MMSU',
          physicalNodeName: 'LD2/MET1',
          variablesCount: 25
        },
        {
          name: 'MMTR1',
          description: 'Multimedium meter',
          logicalNodeClass: 'MMTR',
          physicalNodeName: 'LD2/MET2',
          variablesCount: 30
        }
      ],
      'LD3': [
        {
          name: 'CSWI1',
          description: 'Controlling switching unit',
          logicalNodeClass: 'CSWI',
          physicalNodeName: 'LD3/SWCH1',
          variablesCount: 12
        },
        {
          name: 'XCBR1',
          description: 'Circuit breaker',
          logicalNodeClass: 'XCBR',
          physicalNodeName: 'LD3/SWCH1/CB1',
          variablesCount: 20
        }
      ]
    };
    
    const allLogicalNodes = logicalDevices.flatMap(device => logicalNodesMap[device] || []);
    
    return {
      success: true,
      logicalNodes: allLogicalNodes,
      logicalDevices: logicalDevices,
      getListTime: new Date().toISOString(),
      nodesCount: allLogicalNodes.length
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de variables
async function getVariables(config: any, logicalNodes: string[] = ['LD1/PIOC1', 'LD2/MMXU1', 'LD3/CSWI1']) {
  try {
    console.log('Obteniendo variables para:', logicalNodes);
    
    await new Promise(resolve => setTimeout(resolve, 200));
    
    const variablesMap: Record<string, any[]> = {
      'LD1/PIOC1': [
        {
          name: 'Op.generic',
          type: 'DP',
          description: 'General operation',
          mmsDataType: 'Data'
        },
        {
          name: 'Str.general',
          type: 'DP',
          description: 'General start',
          mmsDataType: 'Data'
        },
        {
          name: 'Op.quality',
          type: 'SPS',
          description: 'Operation quality',
          mmsDataType: 'Boolean'
        }
      ],
      'LD2/MMXU1': [
        {
          name: 'TotW.mag',
          type: 'MV',
          description: 'Total active power magnitude',
          mmsDataType: 'Floating point'
        },
        {
          name: 'TotW.q',
          type: 'Q',
          description: 'Quality',
          mmsDataType: 'Quality'
        },
        {
          name: 'Hz.mag.f',
          type: 'MV',
          description: 'Frequency magnitude',
          mmsDataType: 'Floating point'
        }
      ],
      'LD3/CSWI1': [
        {
          name: 'Pos.stVal',
          type: 'DPC',
          description: 'Switch position',
          mmsDataType: 'Data'
        },
        {
          name: 'Pos.q',
          type: 'Q',
          description: 'Quality',
          mmsDataType: 'Quality'
        },
        {
          name: 'Op.general',
          type: 'SPS',
          description: 'Operate',
          mmsDataType: 'Boolean'
        }
      ]
    };
    
    const allVariables = logicalNodes.flatMap(node => variablesMap[node] || []);
    
    return {
      success: true,
      variables: allVariables,
      logicalNodes: logicalNodes,
      getListTime: new Date().toISOString(),
      variablesCount: allVariables.length
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de lectura de variables
async function readVariables(config: any, variables: string[] = ['LD1/PIOC1.Str.general', 'LD2/MMXU1.TotW.mag', 'LD3/CSWI1.Pos.stVal']) {
  try {
    console.log('Leyendo variables:', variables);
    
    await new Promise(resolve => setTimeout(resolve, 180));
    
    const values = variables.map((variable, index) => {
      const variableType = variable.includes('Pos.stVal') ? 'DPC' : 
                          variable.includes('TotW.mag') ? 'MV' : 'DP';
      
      return {
        variable: variable,
        value: variableType === 'DP' ? { stVal: Math.random() > 0.5 } :
               variableType === 'MV' ? { mag: Math.random() * 1000 } :
               { stVal: Math.random() > 0.5, q: { q: 'Good', t: new Date().toISOString() } },
        quality: {
          q: 'Good',
          t: new Date().toISOString(),
          bl: false,
          iv: false,
          nt: false,
          sv: false,
          su: false
        },
        timestamp: new Date().toISOString(),
        dataType: variableType
      };
    });
    
    return {
      success: true,
      values: values,
      readTime: new Date().toISOString(),
      variablesRead: values.length
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de escritura de variables
async function writeVariables(config: any, variables: any[]) {
  try {
    console.log('Escribiendo variables:', variables);
    
    await new Promise(resolve => setTimeout(resolve, 200));
    
    const results = variables.map(variable => ({
      variable: variable.variable,
      value: variable.value,
      status: Math.random() > 0.08 ? 'Success' : 'Failure',
      timestamp: new Date().toISOString(),
      writeTime: Math.random() * 100 + 20 // 20-120ms
    }));
    
    const successCount = results.filter(r => r.status === 'Success').length;
    
    return {
      success: successCount > 0,
      results: results,
      writeTime: new Date().toISOString(),
      variablesWritten: successCount,
      variablesFailed: results.length - successCount
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de lectura de directorio
async function readDirectory(config: any, directoryPath: string = '/LD1') {
  try {
    console.log('Leyendo directorio:', directoryPath);
    
    await new Promise(resolve => setTimeout(resolve, 150));
    
    const directoryEntries = [
      {
        name: 'PIOC1',
        type: 'LN',
        description: 'Instantaneous overcurrent protection'
      },
      {
        name: 'PTOC1',
        type: 'LN',
        description: 'Time overcurrent protection'
      },
      {
        name: 'LLN0',
        type: 'LN',
        description: 'Logical node logical name 0'
      }
    ];
    
    return {
      success: true,
      directoryPath: directoryPath,
      entries: directoryEntries,
      readTime: new Date().toISOString(),
      entriesCount: directoryEntries.length
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de envío de comandos
async function sendCommand(config: any, command: any) {
  try {
    console.log('Enviando comando:', command);
    
    await new Promise(resolve => setTimeout(resolve, 300));
    
    return {
      success: true,
      command: command,
      response: Math.random() > 0.05 ? 'Accepted' : 'Rejected',
      commandTime: new Date().toISOString(),
      executionTime: Math.random() * 200 + 50, // 50-250ms
      result: {
        status: 'Success',
        reason: 'Command executed successfully'
      }
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de suscripción a reportes
async function reportSubscription(config: any, reports: any[]) {
  try {
    console.log('Configurando suscripción de reportes:', reports);
    
    await new Promise(resolve => setTimeout(resolve, 250));
    
    const reportSubscriptions = reports.map(report => ({
      reportId: `report_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      reportType: report.type,
      rptID: report.rptID,
      confRev: Math.floor(Math.random() * 1000),
      inclusionFlags: ['reserved', 'sequenceNumber', 'reportTime', 'dataSetName', 'dataReference'],
      enableTime: new Date().toISOString(),
      retentionTime: 300,
      callbackUrl: report.callbackUrl
    }));
    
    return {
      success: true,
      reportSubscriptions: reportSubscriptions,
      subscriptionTime: new Date().toISOString(),
      reportsSubscribed: reportSubscriptions.length
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de suscripción GOOSE
async function gooseSubscription(config: any, gooseData: any[]) {
  try {
    console.log('Configurando suscripción GOOSE:', gooseData);
    
    await new Promise(resolve => setTimeout(resolve, 200));
    
    const gooseSubscriptions = gooseData.map(goose => ({
      gooseId: `goose_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      gooseMacAddress: goose.macAddress || '01:0C:CD:01:00:00',
      appId: Math.floor(Math.random() * 0x7FFF),
      vlanId: goose.vlanId || 0,
      minTime: 100, // ms
      maxTime: 10000, // ms
      datSet: goose.datSet || 'GooseSet1',
      cbName: goose.cbName || 'GOOSE001',
      enabled: true,
      subscriptionTime: new Date().toISOString()
    }));
    
    return {
      success: true,
      gooseSubscriptions: gooseSubscriptions,
      subscriptionTime: new Date().toISOString(),
      gooseSubscribed: gooseSubscriptions.length
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de sincronización de tiempo
async function timeSynchronization(config: any) {
  try {
    console.log('Ejecutando sincronización de tiempo...');
    
    await new Promise(resolve => setTimeout(resolve, 500)); // 500ms
    
    return {
      success: true,
      localTime: new Date().toISOString(),
      serverTime: new Date(Date.now() + Math.random() * 1000 - 500).toISOString(), // ±500ms offset
      timeOffset: Math.random() * 200 - 100, // ±100ms offset
      synchronizationMethod: 'SNTP',
      clockQuality: {
        class: 'Clock Quality Class S',
        accuracy: '10ms',
        leapSecondKnown: false
      },
      timeSyncTime: new Date().toISOString()
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Simulación de desconexión
async function disconnectFromIEC61850(associationId: string) {
  try {
    console.log('Desconectando asociación IEC 61850:', associationId);
    
    await new Promise(resolve => setTimeout(resolve, 150));
    
    return {
      success: true,
      associationId: associationId,
      disconnectTime: new Date().toISOString(),
      message: 'Asociación IEC 61850 cerrada correctamente',
      reportsStopped: true,
      gooseSubscriptionsCleared: true,
      timeoutsCleared: true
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