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
        const requestData = await req.json();
        const { action, deviceId, ipAddress, port, sourceAddress, destinationAddress, objects, variations } = requestData;

        // Configuración DNP3
        const dnp3Config = {
            host: ipAddress,
            port: port || 20000,
            sourceAddress: sourceAddress || 1,
            destinationAddress: destinationAddress || 1024,
            linkHeaderSize: 10,
            userDataSize: 249,
            timeout: 5000,
            retries: 3,
            confirmTimeout: 5000,
            classMask: {
                class1: true, // Eventos clase 1 (críticos)
                class2: true, // Eventos clase 2 (importantes)
                class3: true  // Eventos clase 3 (normales)
            }
        };

        let result;

        switch (action) {
            case 'connect':
                result = await connectToDNP3(dnp3Config);
                break;
            case 'link_reset':
                result = await linkReset(dnp3Config);
                break;
            case 'request_link_status':
                result = await requestLinkStatus(dnp3Config);
                break;
            case 'read_objects':
                result = await readObjects(dnp3Config, objects);
                break;
            case 'write_objects':
                result = await writeObjects(dnp3Config, objects);
                break;
            case 'select_operate':
                result = await selectOperate(dnp3Config, objects);
                break;
            case 'direct_operate':
                result = await directOperate(dnp3Config, objects);
                break;
            case 'request_class_data':
                result = await requestClassData(dnp3Config);
                break;
            case 'enable_unsolicited':
                result = await enableUnsolicited(dnp3Config, objects);
                break;
            case 'read_time':
                result = await readTime(dnp3Config);
                break;
            case 'write_time':
                result = await writeTime(dnp3Config, requestData.timeData);
                break;
            default:
                throw new Error('Acción no válida');
        }

        // Actualizar estado del dispositivo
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
async function connectToDnp3(config: any) {
    try {
        console.log(`Conectando a DNP3: ${config.host}:${config.port}`);
        
        await new Promise(resolve => setTimeout(resolve, 200));
        
        // Simular fallo de conexión ocasional (5% probabilidad)
        if (Math.random() < 0.05) {
            throw new Error('No se pudo establecer sesión DNP3');
        }
        
        return {
            connected: true,
            sessionId: `dnp3_${Date.now()}`,
            host: config.host,
            port: config.port,
            sourceAddress: config.sourceAddress,
            destinationAddress: config.destinationAddress,
            serverInfo: {
                deviceName: 'Simulated DNP3 Outstation',
                deviceType: 'RTU',
                vendorName: 'Simulated Equipment Corp',
                productCode: 'DNP3-RTU-001',
                version: '1.2.3'
            },
            capabilities: {
                maxImaximum: 2048,
                maxOmaximum: 2048,
                linkHeaderSize: config.linkHeaderSize,
                userDataSize: config.userDataSize
            },
            connectionTime: new Date().toISOString()
        };
        
    } catch (error) {
        return {
            connected: false,
            error: error.message,
            connectionTime: new Date().toISOString()
        };
    }
}

// Simulación de reset de enlace
async function linkReset(config: any) {
    try {
        console.log('Enviando reset de enlace');
        
        await new Promise(resolve => setTimeout(resolve, 100));
        
        return {
            success: true,
            response: 'Link Reset Confirm',
            linkStatus: 'Active',
            resetTime: new Date().toISOString()
        };
        
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

// Simulación de solicitud de estado de enlace
async function requestLinkStatus(config: any) {
    try {
        console.log('Solicitando estado de enlace');
        
        await new Promise(resolve => setTimeout(resolve, 80));
        
        return {
            success: true,
            linkStatus: 'Online',
            keepAliveStatus: 'Active',
            frameCount: Math.floor(Math.random() * 1000),
            lastFrameTime: new Date().toISOString()
        };
        
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

// Simulación de lectura de objetos DNP3
async function readObjects(config: any, objects: any) {
    try {
        console.log('Leyendo objetos DNP3:', objects);
        
        await new Promise(resolve => setTimeout(resolve, 150));
        
        const results = [];
        
        for (const obj of objects) {
            const group = obj.group;
            const variation = obj.variation || 0;
            
            let data = [];
            
            // Simular diferentes tipos de datos según el grupo
            switch (group) {
                case 1: // Binary Input
                    data = Array.from({ length: obj.range || 1 }, (_, i) => ({
                        index: obj.start + i,
                        value: Math.random() > 0.7, // Valor binario aleatorio
                        flags: Math.random() > 0.5 ? 'ONLINE' : 'COMM_LOST'
                    }));
                    break;
                case 2: // Binary Output
                    data = Array.from({ length: obj.range || 1 }, (_, i) => ({
                        index: obj.start + i,
                        value: Math.random() > 0.6,
                        flags: 'ONLINE',
                        status: 'CONTROLLED'
                    }));
                    break;
                case 3: // Binary Counter
                    data = Array.from({ length: obj.range || 1 }, (_, i) => ({
                        index: obj.start + i,
                        value: Math.floor(Math.random() * 1000000),
                        flags: 'ONLINE'
                    }));
                    break;
                case 4: // Analog Input
                    data = Array.from({ length: obj.range || 1 }, (_, i) => ({
                        index: obj.start + i,
                        value: Math.random() * 1000,
                        flags: 'ONLINE'
                    }));
                    break;
                case 10: // Octet String
                    data = Array.from({ length: obj.range || 1 }, (_, i) => ({
                        index: obj.start + i,
                        value: `Data_${Date.now()}_${i}`,
                        flags: 'ONLINE'
                    }));
                    break;
                default:
                    data = [{
                        index: obj.start,
                        value: Math.random() * 100,
                        flags: 'ONLINE'
                    }];
            }
            
            results.push({
                group: group,
                variation: variation,
                data: data,
                count: data.length
            });
        }
        
        return {
            success: true,
            results: results,
            readTime: new Date().toISOString(),
            totalObjects: results.length
        };
        
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

// Simulación de escritura de objetos DNP3
async function writeObjects(config: any, objects: any) {
    try {
        console.log('Escribiendo objetos DNP3:', objects);
        
        await new Promise(resolve => setTimeout(resolve, 120));
        
        const results = objects.map((obj: any, index: number) => ({
            group: obj.group,
            variation: obj.variation || 0,
            start: obj.start,
            range: obj.range || 1,
            status: Math.random() > 0.1 ? 'SUCCESS' : 'FAILED',
            confirmationTime: new Date().toISOString()
        }));
        
        return {
            success: true,
            results: results,
            writeTime: new Date().toISOString()
        };
        
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

// Simulación de operación Select-Operate (Control remoto)
async function selectOperate(config: any, objects: any) {
    try {
        console.log('Ejecutando Select-Operate:', objects);
        
        await new Promise(resolve => setTimeout(resolve, 200));
        
        const results = objects.map((obj: any) => ({
            group: obj.group,
            variation: obj.variation || 0,
            index: obj.start,
            selectStatus: Math.random() > 0.05 ? 'SUCCESS' : 'SELECT_FAILED',
            operateStatus: Math.random() > 0.05 ? 'SUCCESS' : 'OPERATE_FAILED',
            timestamp: new Date().toISOString()
        }));
        
        return {
            success: true,
            results: results,
            operationTime: new Date().toISOString()
        };
        
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

// Simulación de operación directa (Direct Operate)
async function directOperate(config: any, objects: any) {
    try {
        console.log('Ejecutando Direct Operate:', objects);
        
        await new Promise(resolve => setTimeout(resolve, 150));
        
        const results = objects.map((obj: any) => ({
            group: obj.group,
            variation: obj.variation || 0,
            index: obj.start,
            status: Math.random() > 0.1 ? 'SUCCESS' : 'FAILED',
            timestamp: new Date().toISOString()
        }));
        
        return {
            success: true,
            results: results,
            operationTime: new Date().toISOString()
        };
        
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

// Simulación de solicitud de datos por clase
async function requestClassData(config: any) {
    try {
        console.log('Solicitando datos por clase');
        
        await new Promise(resolve => setTimeout(resolve, 180));
        
        const classData = {
            class1: {
                count: Math.floor(Math.random() * 5) + 1,
                objects: Array.from({ length: Math.floor(Math.random() * 5) + 1 }, (_, i) => ({
                    group: 2,
                    index: i + 1,
                    value: Math.random() > 0.5,
                    timestamp: new Date(Date.now() - Math.random() * 60000).toISOString()
                }))
            },
            class2: {
                count: Math.floor(Math.random() * 3) + 1,
                objects: Array.from({ length: Math.floor(Math.random() * 3) + 1 }, (_, i) => ({
                    group: 4,
                    index: i + 10,
                    value: Math.random() * 100,
                    timestamp: new Date(Date.now() - Math.random() * 120000).toISOString()
                }))
            },
            class3: {
                count: Math.floor(Math.random() * 2) + 1,
                objects: Array.from({ length: Math.floor(Math.random() * 2) + 1 }, (_, i) => ({
                    group: 30,
                    index: i + 100,
                    value: Math.random() * 1000,
                    timestamp: new Date(Date.now() - Math.random() * 300000).toISOString()
                }))
            }
        };
        
        return {
            success: true,
            classData: classData,
            requestTime: new Date().toISOString(),
            totalEvents: classData.class1.count + classData.class2.count + classData.class3.count
        };
        
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

// Simulación de habilitar mensajes no solicitados
async function enableUnsolicited(config: any, objects: any) {
    try {
        console.log('Habilitando mensajes no solicitados:', objects);
        
        await new Promise(resolve => setTimeout(resolve, 100));
        
        return {
            success: true,
            unsolicitedEnabled: true,
            classMask: config.classMask,
            objects: objects,
            enableTime: new Date().toISOString()
        };
        
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

// Simulación de lectura de tiempo
async function readTime(config: any) {
    try {
        console.log('Leyendo tiempo del dispositivo');
        
        await new Promise(resolve => setTimeout(resolve, 50));
        
        return {
            success: true,
            deviceTime: new Date().toISOString(),
            systemTime: new Date().toISOString(),
            syncStatus: Math.random() > 0.1 ? 'SYNCHRONIZED' : 'NOT_SYNCHRONIZED'
        };
        
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

// Simulación de escritura de tiempo
async function writeTime(config: any, timeData: any) {
    try {
        console.log('Escribiendo tiempo:', timeData);
        
        await new Promise(resolve => setTimeout(resolve, 80));
        
        return {
            success: true,
            previousTime: new Date(Date.now() - 1000).toISOString(),
            newTime: timeData.time || new Date().toISOString(),
            syncStatus: Math.random() > 0.05 ? 'SYNCHRONIZED' : 'SYNC_FAILED',
            writeTime: new Date().toISOString()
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
        
        const response = await fetch(`${supabaseUrl}/rest/v1/scada_devices`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'Content-Type': 'application/json',
                'apikey': serviceRoleKey
            },
            body: JSON.stringify({
                status: isConnected ? 'connected' : 'disconnected',
                last_connected: new Date().toISOString(),
                updated_at: new Date().toISOString()
            })
        });
        
        return response.ok;
        
    } catch (error) {
        console.error('Error actualizando estado del dispositivo:', error);
        return false;
    }
}