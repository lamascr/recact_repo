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
        const { action, deviceId, ipAddress, port, slaveId, protocol, registers } = requestData;

        // Configuración Modbus
        const modbusConfig = {
            host: ipAddress,
            port: port || 502,
            slaveId: slaveId || 1,
            protocol: protocol || 'TCP', // TCP o RTU
            timeout: 5000,
            connectionTimeout: 3000
        };

        let result;

        switch (action) {
            case 'connect':
                result = await connectToModbus(modbusConfig);
                break;
            case 'read_coils':
                result = await readCoils(modbusConfig, registers);
                break;
            case 'read_discrete_inputs':
                result = await readDiscreteInputs(modbusConfig, registers);
                break;
            case 'read_holding_registers':
                result = await readHoldingRegisters(modbusConfig, registers);
                break;
            case 'read_input_registers':
                result = await readInputRegisters(modbusConfig, registers);
                break;
            case 'write_single_coil':
                result = await writeSingleCoil(modbusConfig, requestData.write);
                break;
            case 'write_single_register':
                result = await writeSingleRegister(modbusConfig, requestData.write);
                break;
            case 'write_multiple_coils':
                result = await writeMultipleCoils(modbusConfig, requestData.write);
                break;
            case 'write_multiple_registers':
                result = await writeMultipleRegisters(modbusConfig, requestData.write);
                break;
            case 'scan_registers':
                result = await scanAllRegisters(modbusConfig);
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
        console.error('Error en conector Modbus:', error);
        
        const errorResponse = {
            error: {
                code: 'MODBUS_ERROR',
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

// Simulación de conexión Modbus
async function connectToModbus(config: any) {
    try {
        console.log(`Conectando a Modbus ${config.protocol}:`, `${config.host}:${config.port}`);
        
        // Simular tiempo de conexión
        await new Promise(resolve => setTimeout(resolve, 150));
        
        // Simular fallo de conexión ocasional (10% probabilidad)
        if (Math.random() < 0.1) {
            throw new Error('Timeout de conexión');
        }
        
        return {
            connected: true,
            connectionId: `modbus_${Date.now()}`,
            host: config.host,
            port: config.port,
            slaveId: config.slaveId,
            protocol: config.protocol,
            serverInfo: {
                vendorName: 'Simulated Modbus Server',
                productCode: 'SMB-001',
                revision: '1.0',
                vendorUrl: 'http://simulated-server.com'
            },
            connectionTime: new Date().toISOString(),
            responseTime: Math.floor(Math.random() * 50) + 10 // 10-60ms
        };
        
    } catch (error) {
        return {
            connected: false,
            error: error.message,
            connectionTime: new Date().toISOString()
        };
    }
}

// Simulación de lectura de coils (coils digitales)
async function readCoils(config: any, registers: any) {
    try {
        console.log('Leyendo coils:', registers);
        
        await new Promise(resolve => setTimeout(resolve, 100));
        
        const values = [];
        const startAddress = registers.startAddress || 0;
        const quantity = registers.quantity || 1;
        
        for (let i = 0; i < quantity; i++) {
            values.push({
                address: startAddress + i,
                value: Math.random() > 0.5, // boolean aleatorio
                quality: 'Good',
                timestamp: new Date().toISOString()
            });
        }
        
        return {
            success: true,
            functionCode: 1,
            values: values,
            quantity: values.length,
            readTime: new Date().toISOString()
        };
        
    } catch (error) {
        return {
            success: false,
            functionCode: 1,
            error: error.message
        };
    }
}

// Simulación de lectura de entradas discretas
async function readDiscreteInputs(config: any, registers: any) {
    try {
        console.log('Leyendo entradas discretas:', registers);
        
        await new Promise(resolve => setTimeout(resolve, 100));
        
        const values = [];
        const startAddress = registers.startAddress || 0;
        const quantity = registers.quantity || 1;
        
        for (let i = 0; i < quantity; i++) {
            values.push({
                address: startAddress + i,
                value: Math.random() > 0.3,
                quality: 'Good',
                timestamp: new Date().toISOString()
            });
        }
        
        return {
            success: true,
            functionCode: 2,
            values: values,
            quantity: values.length,
            readTime: new Date().toISOString()
        };
        
    } catch (error) {
        return {
            success: false,
            functionCode: 2,
            error: error.message
        };
    }
}

// Simulación de lectura de registros de retención
async function readHoldingRegisters(config: any, registers: any) {
    try {
        console.log('Leyendo registros de retención:', registers);
        
        await new Promise(resolve => setTimeout(resolve, 120));
        
        const values = [];
        const startAddress = registers.startAddress || 0;
        const quantity = registers.quantity || 1;
        
        for (let i = 0; i < quantity; i++) {
            values.push({
                address: startAddress + i,
                value: Math.random() * 1000, // Valor analógico aleatorio
                rawValue: Math.floor(Math.random() * 65535),
                quality: 'Good',
                timestamp: new Date().toISOString()
            });
        }
        
        return {
            success: true,
            functionCode: 3,
            values: values,
            quantity: values.length,
            readTime: new Date().toISOString()
        };
        
    } catch (error) {
        return {
            success: false,
            functionCode: 3,
            error: error.message
        };
    }
}

// Simulación de lectura de registros de entrada
async function readInputRegisters(config: any, registers: any) {
    try {
        console.log('Leyendo registros de entrada:', registers);
        
        await new Promise(resolve => setTimeout(resolve, 120));
        
        const values = [];
        const startAddress = registers.startAddress || 0;
        const quantity = registers.quantity || 1;
        
        for (let i = 0; i < quantity; i++) {
            values.push({
                address: startAddress + i,
                value: Math.random() * 65535, // Valor de 16 bits
                rawValue: Math.floor(Math.random() * 65535),
                quality: 'Good',
                timestamp: new Date().toISOString()
            });
        }
        
        return {
            success: true,
            functionCode: 4,
            values: values,
            quantity: values.length,
            readTime: new Date().toISOString()
        };
        
    } catch (error) {
        return {
            success: false,
            functionCode: 4,
            error: error.message
        };
    }
}

// Simulación de escritura de coil individual
async function writeSingleCoil(config: any, writeData: any) {
    try {
        console.log('Escribiendo coil:', writeData);
        
        await new Promise(resolve => setTimeout(resolve, 100));
        
        return {
            success: true,
            functionCode: 5,
            address: writeData.address,
            value: writeData.value,
            writeTime: new Date().toISOString()
        };
        
    } catch (error) {
        return {
            success: false,
            functionCode: 5,
            error: error.message
        };
    }
}

// Simulación de escritura de registro individual
async function writeSingleRegister(config: any, writeData: any) {
    try {
        console.log('Escribiendo registro:', writeData);
        
        await new Promise(resolve => setTimeout(resolve, 100));
        
        return {
            success: true,
            functionCode: 6,
            address: writeData.address,
            value: writeData.value,
            writeTime: new Date().toISOString()
        };
        
    } catch (error) {
        return {
            success: false,
            functionCode: 6,
            error: error.message
        };
    }
}

// Simulación de escritura de múltiples coils
async function writeMultipleCoils(config: any, writeData: any) {
    try {
        console.log('Escribiendo múltiples coils:', writeData);
        
        await new Promise(resolve => setTimeout(resolve, 150));
        
        return {
            success: true,
            functionCode: 15,
            address: writeData.address,
            quantity: writeData.values.length,
            writeTime: new Date().toISOString()
        };
        
    } catch (error) {
        return {
            success: false,
            functionCode: 15,
            error: error.message
        };
    }
}

// Simulación de escritura de múltiples registros
async function writeMultipleRegisters(config: any, writeData: any) {
    try {
        console.log('Escribiendo múltiples registros:', writeData);
        
        await new Promise(resolve => setTimeout(resolve, 150));
        
        return {
            success: true,
            functionCode: 16,
            address: writeData.address,
            quantity: writeData.values.length,
            writeTime: new Date().toISOString()
        };
        
    } catch (error) {
        return {
            success: false,
            functionCode: 16,
            error: error.message
        };
    }
}

// Simulación de escaneo completo de registros
async function scanAllRegisters(config: any) {
    try {
        console.log('Escaneando todos los registros');
        
        await new Promise(resolve => setTimeout(resolve, 500));
        
        const scanResults = {
            coils: {
                address: 0,
                quantity: 100,
                values: Array.from({ length: 100 }, (_, i) => ({
                    address: i,
                    value: Math.random() > 0.5
                }))
            },
            discreteInputs: {
                address: 10000,
                quantity: 50,
                values: Array.from({ length: 50 }, (_, i) => ({
                    address: 10000 + i,
                    value: Math.random() > 0.3
                }))
            },
            holdingRegisters: {
                address: 40001,
                quantity: 125,
                values: Array.from({ length: 125 }, (_, i) => ({
                    address: 40001 + i,
                    value: Math.random() * 1000
                }))
            },
            inputRegisters: {
                address: 30001,
                quantity: 125,
                values: Array.from({ length: 125 }, (_, i) => ({
                    address: 30001 + i,
                    value: Math.random() * 65535
                }))
            }
        };
        
        return {
            success: true,
            scanResults: scanResults,
            scanTime: new Date().toISOString(),
            totalTags: 400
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