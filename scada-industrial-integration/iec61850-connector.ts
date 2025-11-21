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
        const { action, deviceId, ipAddress, port, logicalDevice, logicalNode, iecObjects } = requestData;

        // Configuración IEC 61850
        const iecConfig = {
            host: ipAddress,
            port: port || 102,
            tcpPort: port || 102, // Puerto por defecto para MMS
            logicalDevices: logicalDevice ? [logicalDevice] : ['LD0'],
            appId: Math.floor(Math.random() * 0x3FFF),
            confRev: 1,
            smpMod: true,
            timeActivated: true
        };

        let result;

        switch (action) {
            case 'connect':
                result = await connectToIEC61850(iecConfig);
                break;
            case 'read_dataset':
                result = await readDataset(iecConfig, iecObjects);
                break;
            case 'write_dataset':
                result = await writeDataset(iecConfig, iecObjects);
                break;
            case 'control_operate':
                result = await controlOperate(iecConfig, iecObjects);
                break;
            case 'control_select':
                result = await controlSelect(iecConfig, iecObjects);
                break;
            case 'report_control':
                result = await reportControl(iecConfig, iecObjects);
                break;
            case 'read_log':
                result = await readLog(iecConfig, iecObjects);
                break;
            case 'read_goose':
                result = await readGoose(iecConfig, iecObjects);
                break;
            case 'read_sv':
                result = await readSV(iecConfig, iecObjects);
                break;
            case 'browse_station':
                result = await browseStation(iecConfig, iecObjects);
                break;
            case 'read_qreports':
                result = await readQReports(iecConfig, iecObjects);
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
        console.log(`Conectando a IEC 61850: ${config.host}:${config.port}`);
        
        await new Promise(resolve => setTimeout(resolve, 300));
        
        // Simular fallo de conexión ocasional (3% probabilidad)
        if (Math.random() < 0.03) {
            throw new Error('No se pudo establecer sesión IEC 61850');
        }
        
        return {
            connected: true,
            sessionId: `iec_${Date.now()}`,
            host: config.host,
            port: config.port,
            appId: config.appId,
            serverInfo: {
                stationName: 'Simulated Substation',
                iedName: 'Simulated IED',
                vendorName: 'Simulated Equipment Corp',
                productName: 'IEC 61850 IED',
                revision: '2.1',
                softwareRevision: '1.3.5',
                configRevision: config.confRev
            },
            logicalDevices: config.logicalDevices,
            capabilities: {
                supportsGoose: true,
                supportsSV: true,
                supportsMMS: true,
                maxConnections: 20,
                bufferSize: 1024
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

// Simulación de lectura de dataset
async function readDataset(config: any, iecObjects: any) {
    try {
        console.log('Leyendo dataset IEC 61850:', iecObjects);
        
        await new Promise(resolve => setTimeout(resolve, 200));
        
        const dataset = {
            logicalDevice: iecObjects.logicalDevice || 'LD0',
            logicalNode: iecObjects.logicalNode || 'PTOC1',
            datasetName: iecObjects.datasetName || 'dsPos',
            objects: [
                {
                    objectReference: `${iecObjects.logicalDevice || 'LD0'}/${iecObjects.logicalNode || 'PTOC1'}.Pos.stVal`,
                    value: Math.random() > 0.5 ? 'on' : 'off',
                    quality: 'Good',
                    timestamp: new Date().toISOString(),
                    dataAttribute: 'stVal'
                },
                {
                    objectReference: `${iecObjects.logicalDevice || 'LD0'}/${iecObjects.logicalNode || 'PTOC1'}.Pos.q`,
                    value: Math.random() > 0.1 ? 'Validity: Good' : 'Validity: Invalid',
                    quality: 'Good',
                    timestamp: new Date().toISOString(),
                    dataAttribute: 'q'
                },
                {
                    objectReference: `${iecObjects.logicalDevice || 'LD0'}/${iecObjects.logicalNode || 'MMXU1'}.TotW.mag.f`,
                    value: Math.random() * 1000,
                    unit: 'W',
                    quality: 'Good',
                    timestamp: new Date().toISOString(),
                    dataAttribute: 'mag.f'
                },
                {
                    objectReference: `${iecObjects.logicalDevice || 'LD0'}/${iecObjects.logicalNode || 'MMXU1'}.PhV.phsA.cVal.mag.f`,
                    value: Math.random() * 230,
                    unit: 'V',
                    quality: 'Good',
                    timestamp: new Date().toISOString(),
                    dataAttribute: 'cVal.mag.f'
                }
            ],
            readTime: new Date().toISOString()
        };
        
        return {
            success: true,
            dataset: dataset,
            totalObjects: dataset.objects.length
        };
        
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

// Simulación de escritura de dataset
async function writeDataset(config: any, iecObjects: any) {
    try {
        console.log('Escribiendo dataset IEC 61850:', iecObjects);
        
        await new Promise(resolve => setTimeout(resolve, 150));
        
        const results = iecObjects.values.map((value: any, index: number) => ({
            objectReference: value.objectReference,
            value: value.value,
            status: Math.random() > 0.05 ? 'SUCCESS' : 'FAILED',
            timestamp: new Date().toISOString(),
            index: index
        }));
        
        return {
            success: true,
            results: results,
            writeTime: new Date().toISOString(),
            totalWritten: results.length
        };
        
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

// Simulación de operación de control (Operate)
async function controlOperate(config: any, iecObjects: any) {
    try {
        console.log('Ejecutando control Operate:', iecObjects);
        
        await new Promise(resolve => setTimeout(resolve, 250));
        
        const controlResults = iecObjects.controls.map((control: any) => ({
            controlReference: control.objectReference,
            controlValue: control.value,
            status: Math.random() > 0.1 ? 'SUCCESS' : 'FAILED',
            state: Math.random() > 0.1 ? 'OPERATE' : 'FAILED',
            timeout: control.timeout || 5000,
            timestamp: new Date().toISOString()
        }));
        
        return {
            success: true,
            controlResults: controlResults,
            operationTime: new Date().toISOString()
        };
        
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

// Simulación de selección de control (Select)
async function controlSelect(config: any, iecObjects: any) {
    try {
        console.log('Ejecutando control Select:', iecObjects);
        
        await new Promise(resolve => setTimeout(resolve, 180));
        
        const selectResults = iecObjects.controls.map((control: any) => ({
            controlReference: control.objectReference,
            status: Math.random() > 0.05 ? 'SUCCESS' : 'SELECT_FAILED',
            selectTimeout: control.timeout || 5000,
            timestamp: new Date().toISOString()
        }));
        
        return {
            success: true,
            selectResults: selectResults,
            selectTime: new Date().toISOString()
        };
        
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

// Simulación de control de reportes
async function reportControl(config: any, iecObjects: any) {
    try {
        console.log('Configurando reportes IEC 61850:', iecObjects);
        
        await new Promise(resolve => setTimeout(resolve, 200));
        
        const reports = iecObjects.reports || [
            {
                reportName: 'brcbCBIO1',
                logicalNode: 'LGIO1',
                datasetReference: `${iecObjects.logicalDevice || 'LD0'}/LGIO1.dataset`,
                rptId: `${iecObjects.logicalDevice || 'LD0'}/LGIO1/BRCB.CBIO1`,
                resv: false,
                datSet: true,
                confRev: 1,
                optFlds: { seqNum: true, timeStamp: true, dataSet: true, reasonCode: true, dataRef: false, bufOvfl: false, entryId: false, configRef: false, segmentation: false }
            }
        ];
        
        return {
            success: true,
            reports: reports,
            reportTime: new Date().toISOString()
        };
        
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

// Simulación de lectura de logs
async function readLog(config: any, iecObjects: any) {
    try {
        console.log('Leyendo logs IEC 61850:', iecObjects);
        
        await new Promise(resolve => setTimeout(resolve, 300));
        
        const logEntries = Array.from({ length: Math.min(iecObjects.count || 10, 20) }, (_, i) => ({
            logTime: new Date(Date.now() - i * 60000).toISOString(),
            reasonCode: i % 3 === 0 ? 'command' : (i % 3 === 1 ? 'interrogation' : 'other'),
            dataSetName: `${iecObjects.logicalDevice || 'LD0'}/LGIO1.dataset`,
            entryId: `${Date.now() - i * 60000}`,
            logReference: `${iecObjects.logicalDevice || 'LD0'}/LGIO1.LLGIO.LLog1`,
            messages: Array.from({ length: Math.floor(Math.random() * 3) + 1 }, (_, j) => ({
                attributeName: `att${j + 1}`,
                value: Math.random() * 100
            }))
        }));
        
        return {
            success: true,
            logEntries: logEntries,
            totalEntries: logEntries.length,
            readTime: new Date().toISOString()
        };
        
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

// Simulación de lectura GOOSE (Generic Object Oriented Substation Event)
async function readGoose(config: any, iecObjects: any) {
    try {
        console.log('Leyendo mensajes GOOSE:', iecObjects);
        
        await new Promise(resolve => setTimeout(resolve, 100));
        
        const gooseMessage = {
            appId: config.appId,
            gocbRef: `${iecObjects.logicalDevice || 'LD0'}/GIO1.GOOSE.gcb1`,
            datSet: `${iecObjects.logicalDevice || 'LD0'}/GIO1.GOOSE.dataset`,
            confRev: 1,
            ndsCom: false,
            numDataSetEntries: 5,
            stNum: Math.floor(Math.random() * 100),
            sqNum: Math.floor(Math.random() * 1000),
            timeAllowedToLive: 4000,
            t: new Date().toISOString(),
            datSetEntries: [
                { value: Math.random() > 0.5, quality: 'Good' },
                { value: Math.random() * 100, quality: 'Good' },
                { value: Math.random() * 230, quality: 'Good' },
                { value: Math.random() * 50, quality: 'Good' },
                { value: Math.random() * 1000, quality: 'Good' }
            ]
        };
        
        return {
            success: true,
            gooseMessage: gooseMessage,
            readTime: new Date().toISOString()
        };
        
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

// Simulación de lectura SV (Sampled Values)
async function readSV(config: any, iecObjects: any) {
    try {
        console.log('Leyendo valores muestreados (SV):', iecObjects);
        
        await new Promise(resolve => setTimeout(resolve, 120));
        
        const svMessage = {
            appId: config.appId + 1,
            svID: `${iecObjects.logicalDevice || 'LD0'}/MUX1.sv1`,
            smpCnt: Math.floor(Math.random() * 4000),
            confRev: 1,
            refrTm: new Date().toISOString(),
            smpSynch: Math.random() > 0.1,
            smpRate: 4000,
            samples: Array.from({ length: 64 }, (_, i) => ({
                smpPos: i,
                voltages: [
                    Math.sin(i * 2 * Math.PI / 64) * 230, // Fase A
                    Math.sin(i * 2 * Math.PI / 64 + 2 * Math.PI / 3) * 230, // Fase B
                    Math.sin(i * 2 * Math.PI / 64 + 4 * Math.PI / 3) * 230 // Fase C
                ],
                currents: [
                    Math.sin(i * 2 * Math.PI / 64) * 100, // Fase A
                    Math.sin(i * 2 * Math.PI / 64 + 2 * Math.PI / 3) * 100, // Fase B
                    Math.sin(i * 2 * Math.PI / 64 + 4 * Math.PI / 3) * 100 // Fase C
                ]
            }))
        };
        
        return {
            success: true,
            svMessage: svMessage,
            readTime: new Date().toISOString()
        };
        
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

// Simulación de exploración de estación
async function browseStation(config: any, iecObjects: any) {
    try {
        console.log('Explorando estación IEC 61850');
        
        await new Promise(resolve => setTimeout(resolve, 400));
        
        const stationHierarchy = {
            iedName: 'IED_SIMULATED',
            logicalDevices: [
                {
                    logicalDeviceName: 'LD0',
                    logicalNodes: [
                        {
                            logicalNodeName: 'PTOC1',
                            logicalNodeClass: 'PTOC',
                            functions: ['protection', 'overcurrent'],
                            dataAttributes: ['stVal', 'q', 't', 'd']
                        },
                        {
                            logicalNodeName: 'MMXU1',
                            logicalNodeClass: 'MMXU',
                            functions: ['measurement'],
                            dataAttributes: ['TotW', 'TotVAr', 'Hz', 'PhV', 'A']
                        },
                        {
                            logicalNodeName: 'XCBR1',
                            logicalNodeClass: 'XCBR',
                            functions: ['control'],
                            dataAttributes: ['Pos', 'Op', 'Beh', 'Health']
                        },
                        {
                            logicalNodeName: 'GIO1',
                            logicalNodeClass: 'GIO',
                            functions: ['generic_io'],
                            dataAttributes: ['Ind', 'SPS', 'MV']
                        }
                    ]
                }
            ],
            datasets: [
                {
                    datasetName: 'dsPos',
                    logicalDevice: 'LD0',
                    dataSetReferences: [
                        'LD0/XCBR1.Pos.stVal',
                        'LD0/XCBR1.Pos.q',
                        'LD0/XCBR1.Pos.t'
                    ]
                }
            ],
            smvSettings: {
                smvID: 'LD0/MUX1.sv1',
                smpRate: 4000,
                noASDU: 1
            },
            gooseSettings: {
                gobcbRef: 'LD0/GIO1.GOOSE.gcb1',
                datSet: 'LD0/GIO1.GOOSE.dataset',
                minTime: 1000,
                maxTime: 10000
            }
        };
        
        return {
            success: true,
            stationHierarchy: stationHierarchy,
            browseTime: new Date().toISOString(),
            totalObjects: stationHierarchy.logicalDevices.reduce((acc, ld) => 
                acc + ld.logicalNodes.length, 0)
        };
        
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

// Simulación de lectura de reportes de calidad
async function readQReports(config: any, iecObjects: any) {
    try {
        console.log('Leyendo reportes de calidad:', iecObjects);
        
        await new Promise(resolve => setTimeout(resolve, 250));
        
        const qualityReports = Array.from({ length: iecObjects.count || 5 }, (_, i) => ({
            reportId: `rpt_${Date.now()}_${i}`,
            logicalNode: iecObjects.logicalNode || 'MMXU1',
            timestamp: new Date(Date.now() - i * 1000).toISOString(),
            qualityFlags: {
                overflow: Math.random() > 0.8,
                outOfRange: Math.random() > 0.7,
                badReference: Math.random() > 0.9,
                oscillatory: Math.random() > 0.95,
                failure: Math.random() > 0.99,
                oldData: Math.random() > 0.95,
                inconsistent: Math.random() > 0.98,
                inaccurate: Math.random() > 0.97
            },
            testBit: false,
            operatorBlocked: Math.random() > 0.9
        }));
        
        return {
            success: true,
            qualityReports: qualityReports,
            totalReports: qualityReports.length,
            readTime: new Date().toISOString()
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