// Función Edge para procesamiento EDI
// Función serverless para procesar documentos EDI en Supabase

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
        // Obtener datos de la request
        const requestData = await req.json();
        const { message, protocol, documentType, partnerId, options = {} } = requestData;

        // Validar parámetros requeridos
        if (!message) {
            throw new Error('Mensaje EDI es requerido');
        }

        if (!protocol) {
            throw new Error('Protocolo es requerido');
        }

        if (!documentType) {
            throw new Error('Tipo de documento es requerido');
        }

        console.log('Processing EDI document:', { protocol, documentType, partnerId });

        // Procesar según protocolo
        let processedMessage;
        let validationResult;

        switch (protocol.toLowerCase()) {
            case 'edifact':
                processedMessage = await processEDIFACT(message, documentType);
                break;
            case 'x12':
                processedMessage = await processX12(message, documentType);
                break;
            case 'xml':
                processedMessage = await processXML(message, documentType);
                break;
            case 'json':
                processedMessage = await processJSON(message, documentType);
                break;
            default:
                throw new Error(`Protocolo no soportado: ${protocol}`);
        }

        // Validar mensaje procesado
        validationResult = validateProcessedMessage(processedMessage);

        // Guardar en base de datos
        const documentId = await saveToDatabase({
            content: message,
            protocol,
            type: documentType,
            processedContent: processedMessage,
            validationResult,
            partnerId,
            metadata: {
                processedAt: new Date().toISOString(),
                edgeFunction: true
            }
        });

        // Generar respuesta
        const result = {
            success: true,
            documentId,
            processedMessage,
            validation: validationResult,
            protocol,
            documentType,
            processedAt: new Date().toISOString()
        };

        return new Response(JSON.stringify(result), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Error processing EDI:', error);
        
        const errorResponse = {
            success: false,
            error: error.message,
            code: 'EDI_PROCESSING_ERROR',
            timestamp: new Date().toISOString()
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});

// Procesar mensaje EDIFACT
async function processEDIFACT(message, documentType) {
    try {
        // Parsear segmentos EDIFACT
        const segments = parseEDIFACTSegments(message);
        const controlReference = extractControlReference(segments);
        
        // Extraer datos según tipo de documento
        let extractedData = {};
        
        switch (documentType) {
            case 'ORDERS':
                extractedData = extractORDERSData(segments);
                break;
            case 'INVOIC':
                extractedData = extractINVOICData(segments);
                break;
            case 'DESADV':
                extractedData = extractDESADVData(segments);
                break;
            default:
                extractedData = extractGenericEDIFACTData(segments);
        }

        return {
            controlReference,
            documentType,
            protocol: 'EDIFACT',
            segments,
            extractedData,
            segmentCount: segments.length,
            processedAt: new Date().toISOString()
        };

    } catch (error) {
        throw new Error(`Error procesando EDIFACT: ${error.message}`);
    }
}

// Procesar mensaje X12
async function processX12(message, documentType) {
    try {
        // Parsear segmentos X12
        const segments = parseX12Segments(message);
        const controlInfo = extractX12ControlInfo(segments);
        
        // Extraer datos según tipo de documento
        let extractedData = {};
        
        switch (documentType) {
            case '850':
                extractedData = extractX12850Data(segments);
                break;
            case '810':
                extractedData = extractX12810Data(segments);
                break;
            default:
                extractedData = extractGenericX12Data(segments);
        }

        return {
            controlInfo,
            documentType,
            protocol: 'X12',
            segments,
            extractedData,
            segmentCount: segments.length,
            processedAt: new Date().toISOString()
        };

    } catch (error) {
        throw new Error(`Error procesando X12: ${error.message}`);
    }
}

// Procesar documento XML
async function processXML(message, documentType) {
    try {
        // Parsear XML
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(message, 'text/xml');
        
        // Verificar errores de parsing
        const parseError = xmlDoc.querySelector('parsererror');
        if (parseError) {
            throw new Error('Error de parsing XML: ' + parseError.textContent);
        }

        // Extraer datos según estructura
        const extractedData = extractXMLData(xmlDoc, documentType);

        return {
            documentType,
            protocol: 'XML',
            rawXml: message,
            extractedData,
            processedAt: new Date().toISOString()
        };

    } catch (error) {
        throw new Error(`Error procesando XML: ${error.message}`);
    }
}

// Procesar documento JSON
async function processJSON(message, documentType) {
    try {
        // Parsear JSON
        const data = JSON.parse(message);
        
        // Validar estructura
        if (typeof data !== 'object' || data === null) {
            throw new Error('JSON debe ser un objeto');
        }

        // Extraer datos
        const extractedData = extractJSONData(data, documentType);

        return {
            documentType,
            protocol: 'JSON',
            rawJson: data,
            extractedData,
            processedAt: new Date().toISOString()
        };

    } catch (error) {
        throw new Error(`Error procesando JSON: ${error.message}`);
    }
}

// === FUNCIONES AUXILIARES ===

// Parsear segmentos EDIFACT
function parseEDIFACTSegments(message) {
    const lines = message.split('\n').filter(line => line.trim());
    const segments = [];

    for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed && !trimmed.endsWith("'")) {
            const elements = trimmed.split('+');
            const segment = {
                tag: elements[0],
                elements: elements.slice(1).map(el => el.replace("'", ''))
            };
            segments.push(segment);
        }
    }

    return segments;
}

// Extraer referencia de control EDIFACT
function extractControlReference(segments) {
    const unhSegment = segments.find(seg => seg.tag === 'UNH');
    return unhSegment ? unhSegment.elements[0] : null;
}

// Extraer datos de ORDERS
function extractORDERSData(segments) {
    const data = {
        orderNumber: null,
        date: null,
        buyer: {},
        supplier: {},
        items: []
    };

    for (const segment of segments) {
        switch (segment.tag) {
            case 'BGM':
                data.orderNumber = segment.elements[0];
                break;
            case 'DTM':
                if (segment.elements[0] === '137') {
                    data.date = segment.elements[1];
                }
                break;
            case 'NAD':
                const qualifier = segment.elements[0];
                if (qualifier === 'SE') data.sender = { id: segment.elements[1] };
                else if (qualifier === 'BY') data.buyer = { id: segment.elements[1] };
                else if (qualifier === 'SU') data.supplier = { id: segment.elements[1] };
                break;
            case 'LIN':
                data.items.push({
                    lineNumber: segment.elements[0],
                    productCode: segment.elements[1]
                });
                break;
        }
    }

    return data;
}

// Extraer datos de INVOIC
function extractINVOICData(segments) {
    const data = {
        invoiceNumber: null,
        date: null,
        seller: {},
        buyer: {},
        items: [],
        totals: {}
    };

    for (const segment of segments) {
        switch (segment.tag) {
            case 'BGM':
                data.invoiceNumber = segment.elements[0];
                break;
            case 'DTM':
                if (segment.elements[0] === '137') {
                    data.date = segment.elements[1];
                }
                break;
            case 'NAD':
                const qualifier = segment.elements[0];
                if (qualifier === 'SE') data.seller = { id: segment.elements[1] };
                else if (qualifier === 'BY') data.buyer = { id: segment.elements[1] };
                break;
            case 'LIN':
                data.items.push({
                    lineNumber: segment.elements[0],
                    productCode: segment.elements[1]
                });
                break;
            case 'MOA':
                data.totals.amount = segment.elements[1];
                data.totals.currency = segment.elements[2];
                break;
        }
    }

    return data;
}

// Extraer datos de DESADV
function extractDESADVData(segments) {
    const data = {
        dispatchNumber: null,
        date: null,
        supplier: {},
        consignee: {},
        items: []
    };

    for (const segment of segments) {
        switch (segment.tag) {
            case 'BGM':
                data.dispatchNumber = segment.elements[0];
                break;
            case 'DTM':
                if (segment.elements[0] === '137') {
                    data.date = segment.elements[1];
                }
                break;
            case 'NAD':
                const qualifier = segment.elements[0];
                if (qualifier === 'SE') data.supplier = { id: segment.elements[1] };
                else if (qualifier === 'ST') data.consignee = { id: segment.elements[1] };
                break;
            case 'LIN':
                data.items.push({
                    lineNumber: segment.elements[0],
                    productCode: segment.elements[1]
                });
                break;
        }
    }

    return data;
}

// Extraer datos genéricos EDIFACT
function extractGenericEDIFACTData(segments) {
    return {
        segments: segments.length,
        segmentTags: segments.map(seg => seg.tag),
        processedAt: new Date().toISOString()
    };
}

// Parsear segmentos X12
function parseX12Segments(message) {
    const lines = message.split('\n').filter(line => line.trim());
    const segments = [];

    for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed) {
            const elements = trimmed.split('*');
            const segment = {
                tag: elements[0],
                elements: elements.slice(1)
            };
            segments.push(segment);
        }
    }

    return segments;
}

// Extraer información de control X12
function extractX12ControlInfo(segments) {
    const isa = segments.find(seg => seg.tag === 'ISA');
    const gs = segments.find(seg => seg.tag === 'GS');
    
    return {
        isa: isa ? {
            sender: isa.elements[6],
            receiver: isa.elements[8],
            date: isa.elements[9],
            controlNumber: isa.elements[13]
        } : null,
        gs: gs ? {
            type: gs.elements[1],
            sender: gs.elements[2],
            receiver: gs.elements[3],
            controlNumber: gs.elements[6]
        } : null
    };
}

// Extraer datos de X12 850 (Purchase Order)
function extractX12850Data(segments) {
    const data = {
        poNumber: null,
        date: null,
        buyer: {},
        supplier: {},
        items: []
    };

    for (const segment of segments) {
        switch (segment.tag) {
            case 'BEG':
                data.poNumber = segment.elements[2];
                data.date = segment.elements[4];
                break;
            case 'IT1':
                data.items.push({
                    lineNumber: segment.elements[0],
                    quantity: parseFloat(segment.elements[2]) || 0,
                    unitPrice: parseFloat(segment.elements[4]) || 0,
                    productCode: segment.elements[7]
                });
                break;
        }
    }

    return data;
}

// Extraer datos de X12 810 (Invoice)
function extractX12810Data(segments) {
    const data = {
        invoiceNumber: null,
        date: null,
        buyer: {},
        seller: {},
        items: [],
        totals: {}
    };

    for (const segment of segments) {
        switch (segment.tag) {
            case 'BIG':
                data.invoiceNumber = segment.elements[3];
                data.date = segment.elements[2];
                break;
            case 'IT1':
                data.items.push({
                    lineNumber: segment.elements[0],
                    quantity: parseFloat(segment.elements[2]) || 0,
                    unitPrice: parseFloat(segment.elements[4]) || 0,
                    productCode: segment.elements[7]
                });
                break;
            case 'TDS':
                data.totals.amount = segment.elements[1];
                break;
        }
    }

    return data;
}

// Extraer datos genéricos X12
function extractGenericX12Data(segments) {
    return {
        segments: segments.length,
        segmentTags: segments.map(seg => seg.tag),
        processedAt: new Date().toISOString()
    };
}

// Extraer datos de XML
function extractXMLData(xmlDoc, documentType) {
    // Implementar extracción específica por tipo
    return {
        documentType,
        hasRoot: !!xmlDoc.documentElement,
        rootName: xmlDoc.documentElement?.nodeName,
        processedAt: new Date().toISOString()
    };
}

// Extraer datos de JSON
function extractJSONData(data, documentType) {
    return {
        documentType,
        hasDocument: !!data.document,
        documentKeys: data.document ? Object.keys(data.document) : [],
        processedAt: new Date().toISOString()
    };
}

// Validar mensaje procesado
function validateProcessedMessage(processedMessage) {
    const validation = {
        valid: true,
        errors: [],
        warnings: []
    };

    try {
        // Validaciones básicas
        if (!processedMessage.extractedData) {
            validation.errors.push('No se pudieron extraer datos del mensaje');
            validation.valid = false;
        }

        // Validar que tenga al menos algunos segmentos/datos
        if (processedMessage.segmentCount === 0) {
            validation.warnings.push('El mensaje no contiene segmentos');
        }

        // Validaciones específicas por protocolo
        if (processedMessage.protocol === 'EDIFACT') {
            if (!processedMessage.controlReference) {
                validation.warnings.push('Falta referencia de control EDIFACT');
            }
        } else if (processedMessage.protocol === 'X12') {
            if (!processedMessage.controlInfo?.isa?.controlNumber) {
                validation.warnings.push('Falta número de control X12');
            }
        }

    } catch (error) {
        validation.errors.push(`Error durante validación: ${error.message}`);
        validation.valid = false;
    }

    return {
        ...validation,
        validatedAt: new Date().toISOString()
    };
}

// Guardar en base de datos Supabase
async function saveToDatabase(documentData) {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!supabaseUrl || !supabaseKey) {
        console.warn('Supabase credentials not found, skipping database save');
        return null;
    }

    try {
        const response = await fetch(`${supabaseUrl}/rest/v1/edi_documents`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${supabaseKey}`,
                'apikey': supabaseKey,
                'Content-Type': 'application/json',
                'Prefer': 'return=representation'
            },
            body: JSON.stringify({
                type: documentData.type,
                protocol: documentData.protocol,
                status: documentData.validationResult?.valid ? 'validated' : 'error',
                content: documentData.content,
                processed_content: documentData.processedContent,
                partner_id: documentData.partnerId,
                validation_result: documentData.validationResult,
                metadata: documentData.metadata
            })
        });

        if (!response.ok) {
            const error = await response.text();
            console.error('Database save error:', error);
            return null;
        }

        const result = await response.json();
        return result[0]?.id || null;

    } catch (error) {
        console.error('Error saving to database:', error);
        return null;
    }
}
