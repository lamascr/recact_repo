// Función Edge para validación EDI
// Validación de documentos EDI antes del procesamiento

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
        const { message, protocol, documentType, strict = false, customRules = null } = requestData;

        // Validar parámetros requeridos
        if (!message) {
            throw new Error('Mensaje EDI es requerido');
        }

        if (!protocol) {
            throw new Error('Protocolo es requerido');
        }

        console.log('Validating EDI document:', { protocol, documentType, strict });

        // Realizar validación según protocolo
        let validationResult;

        switch (protocol.toLowerCase()) {
            case 'edifact':
                validationResult = await validateEDIFACT(message, documentType, strict, customRules);
                break;
            case 'x12':
                validationResult = await validateX12(message, documentType, strict, customRules);
                break;
            case 'xml':
                validationResult = await validateXML(message, documentType, strict, customRules);
                break;
            case 'json':
                validationResult = await validateJSON(message, documentType, strict, customRules);
                break;
            default:
                throw new Error(`Protocolo no soportado: ${protocol}`);
        }

        // Aplicar reglas personalizadas si se proporcionan
        if (customRules) {
            validationResult = applyCustomRules(validationResult, customRules);
        }

        // Calcular puntuación de calidad
        const qualityScore = calculateQualityScore(validationResult);

        // Generar respuesta
        const result = {
            success: true,
            valid: validationResult.errors.length === 0,
            qualityScore,
            validation: validationResult,
            protocol,
            documentType,
            validatedAt: new Date().toISOString(),
            recommendations: generateRecommendations(validationResult)
        };

        return new Response(JSON.stringify(result), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Error validating EDI:', error);
        
        const errorResponse = {
            success: false,
            valid: false,
            error: error.message,
            code: 'EDI_VALIDATION_ERROR',
            timestamp: new Date().toISOString()
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});

// Validar mensaje EDIFACT
async function validateEDIFACT(message, documentType, strict, customRules) {
    const validation = {
        valid: true,
        errors: [],
        warnings: [],
        info: [],
        checks: {},
        parsed: null
    };

    try {
        // Validación básica de estructura
        const structureValidation = validateEDIFACTStructure(message, documentType);
        validation.checks.structure = structureValidation;
        
        if (!structureValidation.valid) {
            validation.valid = false;
            validation.errors.push(...structureValidation.errors);
        }

        // Validación de segmentos
        const segments = parseEDIFACTSegments(message);
        const segmentsValidation = validateEDIFACTSegments(segments, documentType);
        validation.checks.segments = segmentsValidation;
        
        if (!segmentsValidation.valid) {
            validation.valid = false;
            validation.errors.push(...segmentsValidation.errors);
        } else {
            validation.info.push('Estructura de segmentos válida');
        }

        // Validación de campos obligatorios
        const requiredFieldsValidation = validateEDIFACTRequiredFields(segments, documentType);
        validation.checks.requiredFields = requiredFieldsValidation;
        
        if (!requiredFieldsValidation.valid) {
            if (strict) {
                validation.valid = false;
            }
            validation.errors.push(...requiredFieldsValidation.errors);
            validation.warnings.push(...requiredFieldsValidation.warnings);
        }

        // Validación de formato de datos
        const dataFormatValidation = validateEDIFACTDataFormat(segments, documentType);
        validation.checks.dataFormat = dataFormatValidation;
        
        if (!dataFormatValidation.valid) {
            if (strict) {
                validation.valid = false;
            }
            validation.warnings.push(...dataFormatValidation.warnings);
        }

        validation.parsed = {
            segments: segments.length,
            controlReference: extractEDIFACTControlReference(segments),
            documentType: documentType
        };

    } catch (error) {
        validation.valid = false;
        validation.errors.push(`Error durante validación EDIFACT: ${error.message}`);
    }

    return validation;
}

// Validar mensaje X12
async function validateX12(message, documentType, strict, customRules) {
    const validation = {
        valid: true,
        errors: [],
        warnings: [],
        info: [],
        checks: {},
        parsed: null
    };

    try {
        // Validación básica de estructura
        const structureValidation = validateX12Structure(message, documentType);
        validation.checks.structure = structureValidation;
        
        if (!structureValidation.valid) {
            validation.valid = false;
            validation.errors.push(...structureValidation.errors);
        }

        // Validación de segmentos
        const segments = parseX12Segments(message);
        const segmentsValidation = validateX12Segments(segments, documentType);
        validation.checks.segments = segmentsValidation;
        
        if (!segmentsValidation.valid) {
            validation.valid = false;
            validation.errors.push(...segmentsValidation.errors);
        } else {
            validation.info.push('Estructura de segmentos válida');
        }

        // Validación de campos obligatorios
        const requiredFieldsValidation = validateX12RequiredFields(segments, documentType);
        validation.checks.requiredFields = requiredFieldsValidation;
        
        if (!requiredFieldsValidation.valid) {
            if (strict) {
                validation.valid = false;
            }
            validation.errors.push(...requiredFieldsValidation.errors);
            validation.warnings.push(...requiredFieldsValidation.warnings);
        }

        // Validación de formato de datos
        const dataFormatValidation = validateX12DataFormat(segments, documentType);
        validation.checks.dataFormat = dataFormatValidation;
        
        if (!dataFormatValidation.valid) {
            if (strict) {
                validation.valid = false;
            }
            validation.warnings.push(...dataFormatValidation.warnings);
        }

        validation.parsed = {
            segments: segments.length,
            controlNumber: extractX12ControlNumber(segments),
            documentType: documentType
        };

    } catch (error) {
        validation.valid = false;
        validation.errors.push(`Error durante validación X12: ${error.message}`);
    }

    return validation;
}

// Validar documento XML
async function validateXML(message, documentType, strict, customRules) {
    const validation = {
        valid: true,
        errors: [],
        warnings: [],
        info: [],
        checks: {},
        parsed: null
    };

    try {
        // Parsear XML
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(message, 'text/xml');
        
        // Verificar errores de parsing
        const parseError = xmlDoc.querySelector('parsererror');
        if (parseError) {
            validation.valid = false;
            validation.errors.push('Error de parsing XML: ' + parseError.textContent);
            return validation;
        }

        // Validación de estructura XML
        const structureValidation = validateXMLStructure(xmlDoc, documentType);
        validation.checks.structure = structureValidation;
        
        if (!structureValidation.valid) {
            if (strict) {
                validation.valid = false;
            }
            validation.warnings.push(...structureValidation.warnings);
        } else {
            validation.info.push('Estructura XML válida');
        }

        // Validación de esquema si se especifica
        if (documentType) {
            const schemaValidation = validateXMLSchema(xmlDoc, documentType);
            validation.checks.schema = schemaValidation;
            
            if (!schemaValidation.valid) {
                if (strict) {
                    validation.valid = false;
                }
                validation.errors.push(...schemaValidation.errors);
            }
        }

        validation.parsed = {
            hasRoot: !!xmlDoc.documentElement,
            rootName: xmlDoc.documentElement?.nodeName,
            elementCount: xmlDoc.getElementsByTagName('*').length
        };

    } catch (error) {
        validation.valid = false;
        validation.errors.push(`Error durante validación XML: ${error.message}`);
    }

    return validation;
}

// Validar documento JSON
async function validateJSON(message, documentType, strict, customRules) {
    const validation = {
        valid: true,
        errors: [],
        warnings: [],
        info: [],
        checks: {},
        parsed: null
    };

    try {
        // Parsear JSON
        let data;
        try {
            data = JSON.parse(message);
        } catch (parseError) {
            validation.valid = false;
            validation.errors.push('Error de parsing JSON: ' + parseError.message);
            return validation;
        }

        // Validación de estructura JSON
        const structureValidation = validateJSONStructure(data, documentType);
        validation.checks.structure = structureValidation;
        
        if (!structureValidation.valid) {
            if (strict) {
                validation.valid = false;
            }
            validation.warnings.push(...structureValidation.warnings);
        } else {
            validation.info.push('Estructura JSON válida');
        }

        // Validación de campos requeridos
        if (documentType) {
            const requiredFieldsValidation = validateJSONRequiredFields(data, documentType);
            validation.checks.requiredFields = requiredFieldsValidation;
            
            if (!requiredFieldsValidation.valid) {
                if (strict) {
                    validation.valid = false;
                }
                validation.errors.push(...requiredFieldsValidation.errors);
                validation.warnings.push(...requiredFieldsValidation.warnings);
            }
        }

        // Validación de tipos de datos
        const dataTypesValidation = validateJSONDataTypes(data, documentType);
        validation.checks.dataTypes = dataTypesValidation;
        
        if (!dataTypesValidation.valid) {
            validation.warnings.push(...dataTypesValidation.warnings);
        }

        validation.parsed = {
            hasDocument: !!data.document,
            keys: Object.keys(data),
            type: typeof data
        };

    } catch (error) {
        validation.valid = false;
        validation.errors.push(`Error durante validación JSON: ${error.message}`);
    }

    return validation;
}

// === FUNCIONES AUXILIARES DE VALIDACIÓN ===

// Validar estructura EDIFACT
function validateEDIFACTStructure(message, documentType) {
    const validation = { valid: true, errors: [], warnings: [] };

    if (!message.trim()) {
        validation.valid = false;
        validation.errors.push('Mensaje está vacío');
        return validation;
    }

    const lines = message.split('\n').filter(line => line.trim());
    
    if (lines.length === 0) {
        validation.valid = false;
        validation.errors.push('Mensaje no contiene líneas');
        return validation;
    }

    // Verificar que tenga segmentos básicos
    const hasUNH = lines.some(line => line.trim().startsWith('UNH'));
    const hasUNT = lines.some(line => line.trim().startsWith('UNT'));

    if (!hasUNH) {
        validation.errors.push('Falta segmento UNH (Header)');
        validation.valid = false;
    }

    if (!hasUNT) {
        validation.errors.push('Falta segmento UNT (Trailer)');
        validation.valid = false;
    }

    return validation;
}

// Validar segmentos EDIFACT
function validateEDIFACTSegments(segments, documentType) {
    const validation = { valid: true, errors: [], warnings: [] };

    // Esquemas requeridos por tipo de documento
    const requiredSegments = getEDIFACTRequiredSegments(documentType);
    const foundSegments = segments.map(seg => seg.tag);

    // Verificar segmentos requeridos
    for (const reqSegment of requiredSegments) {
        if (!foundSegments.includes(reqSegment)) {
            validation.errors.push(`Segmento requerido faltante: ${reqSegment}`);
        }
    }

    // Verificar orden de segmentos
    const segmentOrder = validateSegmentOrder(segments, documentType);
    if (!segmentOrder.valid) {
        validation.warnings.push(...segmentOrder.warnings);
    }

    validation.valid = validation.errors.length === 0;
    return validation;
}

// Validar campos requeridos EDIFACT
function validateEDIFACTRequiredFields(segments, documentType) {
    const validation = { valid: true, errors: [], warnings: [] };

    // Buscar segmentos específicos
    const bgm = segments.find(seg => seg.tag === 'BGM');
    const dtm = segments.find(seg => seg.tag === 'DTM');
    const nadSegments = segments.filter(seg => seg.tag === 'NAD');

    // Validar BGM
    if (bgm && bgm.elements.length < 2) {
        validation.errors.push('BGM debe tener al menos 2 elementos');
        validation.valid = false;
    }

    // Validar DTM
    if (!dtm) {
        validation.warnings.push('Falta segmento DTM (Date/Time)');
    } else if (dtm.elements.length < 2) {
        validation.warnings.push('DTM debe tener al menos 2 elementos');
    }

    // Validar NAD
    if (nadSegments.length === 0) {
        validation.errors.push('Al menos un segmento NAD (Name/Address) es requerido');
        validation.valid = false;
    }

    return validation;
}

// Validar formato de datos EDIFACT
function validateEDIFACTDataFormat(segments, documentType) {
    const validation = { valid: true, warnings: [] };

    // Validar fechas
    const dtmSegments = segments.filter(seg => seg.tag === 'DTM');
    for (const dtm of dtmSegments) {
        if (dtm.elements[1]) {
            const dateStr = dtm.elements[1];
            if (!isValidEDIFACTDate(dateStr)) {
                validation.warnings.push(`Fecha inválida en DTM: ${dateStr}`);
            }
        }
    }

    // Validar cantidades
    const qtySegments = segments.filter(seg => seg.tag === 'QTY');
    for (const qty of qtySegments) {
        if (qty.elements[1]) {
            const qtyValue = parseFloat(qty.elements[1]);
            if (isNaN(qtyValue) || qtyValue < 0) {
                validation.warnings.push(`Cantidad inválida en QTY: ${qty.elements[1]}`);
            }
        }
    }

    return validation;
}

// Validar estructura X12
function validateX12Structure(message, documentType) {
    const validation = { valid: true, errors: [], warnings: [] };

    if (!message.trim()) {
        validation.valid = false;
        validation.errors.push('Mensaje está vacío');
        return validation;
    }

    const lines = message.split('\n').filter(line => line.trim());
    
    // Verificar segmentos básicos
    const hasISA = lines.some(line => line.trim().startsWith('ISA'));
    const hasIEA = lines.some(line => line.trim().startsWith('IEA'));

    if (!hasISA) {
        validation.errors.push('Falta segmento ISA (Interchange Header)');
        validation.valid = false;
    }

    if (!hasIEA) {
        validation.errors.push('Falta segmento IEA (Interchange Trailer)');
        validation.valid = false;
    }

    return validation;
}

// Validar segmentos X12
function validateX12Segments(segments, documentType) {
    const validation = { valid: true, errors: [], warnings: [] };

    // Esquemas requeridos por tipo de documento
    const requiredSegments = getX12RequiredSegments(documentType);
    const foundSegments = segments.map(seg => seg.tag);

    // Verificar segmentos requeridos
    for (const reqSegment of requiredSegments) {
        if (!foundSegments.includes(reqSegment)) {
            validation.errors.push(`Segmento requerido faltante: ${reqSegment}`);
        }
    }

    validation.valid = validation.errors.length === 0;
    return validation;
}

// Validar campos requeridos X12
function validateX12RequiredFields(segments, documentType) {
    const validation = { valid: true, errors: [], warnings: [] };

    // Buscar segmentos específicos
    const st = segments.find(seg => seg.tag === 'ST');
    const beg = segments.find(seg => seg.tag === 'BEG');
    const big = segments.find(seg => seg.tag === 'BIG');

    // Validar ST
    if (!st || st.elements.length < 2) {
        validation.errors.push('Segmento ST inválido (Transaction Set Header)');
        validation.valid = false;
    }

    // Validar BEG o BIG según tipo
    if (documentType === '850' && (!beg || beg.elements.length < 3)) {
        validation.errors.push('Segmento BEG inválido (Purchase Order Header)');
        validation.valid = false;
    }

    if (documentType === '810' && (!big || big.elements.length < 4)) {
        validation.errors.push('Segmento BIG inválido (Invoice Header)');
        validation.valid = false;
    }

    return validation;
}

// Validar formato de datos X12
function validateX12DataFormat(segments, documentType) {
    const validation = { valid: true, warnings: [] };

    // Validar fechas
    const dtmSegments = segments.filter(seg => seg.tag === 'DTM');
    for (const dtm of dtmSegments) {
        if (dtm.elements[1]) {
            const dateStr = dtm.elements[1];
            if (!isValidX12Date(dateStr)) {
                validation.warnings.push(`Fecha inválida en DTM: ${dateStr}`);
            }
        }
    }

    return validation;
}

// Validar estructura XML
function validateXMLStructure(xmlDoc, documentType) {
    const validation = { valid: true, warnings: [] };

    const root = xmlDoc.documentElement;
    if (!root) {
        validation.valid = false;
        validation.warnings.push('XML no tiene elemento raíz');
        return validation;
    }

    // Verificar si el nombre del root coincide con el tipo de documento
    if (documentType && !root.nodeName.toUpperCase().includes(documentType.toUpperCase())) {
        validation.warnings.push(`Nombre del elemento raíz no coincide con tipo de documento: ${root.nodeName}`);
    }

    return validation;
}

// Validar esquema XML
function validateXMLSchema(xmlDoc, documentType) {
    const validation = { valid: true, errors: [] };

    // Implementar validación de esquema según tipo de documento
    // Por ahora solo validaciones básicas

    switch (documentType.toUpperCase()) {
        case 'ORDERS':
            if (!xmlDoc.querySelector('ORDERS, ORDER, PurchaseOrder')) {
                validation.errors.push('Falta elemento ORDERS o relacionado');
            }
            break;
        case 'INVOICE':
            if (!xmlDoc.querySelector('INVOICE, Invoice, Bill')) {
                validation.errors.push('Falta elemento INVOICE o relacionado');
            }
            break;
    }

    validation.valid = validation.errors.length === 0;
    return validation;
}

// Validar estructura JSON
function validateJSONStructure(data, documentType) {
    const validation = { valid: true, warnings: [] };

    if (!data || typeof data !== 'object') {
        validation.valid = false;
        validation.warnings.push('JSON debe ser un objeto');
        return validation;
    }

    // Verificar estructura básica
    if (!data.document && !data.type) {
        validation.warnings.push('JSON no tiene estructura de documento estándar');
    }

    return validation;
}

// Validar campos requeridos JSON
function validateJSONRequiredFields(data, documentType) {
    const validation = { valid: true, errors: [], warnings: [] };

    const required = getJSONRequiredFields(documentType);
    
    for (const field of required) {
        if (!data[field]) {
            validation.errors.push(`Campo requerido faltante: ${field}`);
        }
    }

    validation.valid = validation.errors.length === 0;
    return validation;
}

// Validar tipos de datos JSON
function validateJSONDataTypes(data, documentType) {
    const validation = { valid: true, warnings: [] };

    // Implementar validaciones de tipos específicos
    if (data.date && !isValidDate(data.date)) {
        validation.warnings.push(`Campo date no tiene formato válido: ${data.date}`);
    }

    return validation;
}

// === FUNCIONES DE UTILIDAD ===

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

// Obtener segmentos requeridos EDIFACT
function getEDIFACTRequiredSegments(documentType) {
    const schemas = {
        ORDERS: ['UNH', 'BGM', 'DTM', 'NAD', 'LIN', 'QTY', 'UNT'],
        INVOIC: ['UNH', 'BGM', 'DTM', 'NAD', 'LIN', 'MOA', 'UNT'],
        DESADV: ['UNH', 'BGM', 'DTM', 'NAD', 'LIN', 'QTY', 'UNT']
    };
    
    return schemas[documentType] || ['UNH', 'UNT'];
}

// Obtener segmentos requeridos X12
function getX12RequiredSegments(documentType) {
    const schemas = {
        '850': ['ISA', 'GS', 'ST', 'BEG', 'DTM', 'PO1', 'CTT', 'SE', 'GE', 'IEA'],
        '810': ['ISA', 'GS', 'ST', 'BIG', 'IT1', 'TDS', 'CTT', 'SE', 'GE', 'IEA']
    };
    
    return schemas[documentType] || ['ISA', 'GS', 'ST', 'SE', 'GE', 'IEA'];
}

// Obtener campos requeridos JSON
function getJSONRequiredFields(documentType) {
    const fields = {
        ORDERS: ['documentNumber', 'date', 'items'],
        INVOIC: ['documentNumber', 'date', 'items', 'totals'],
        '850': ['purchaseOrderNumber', 'date', 'items'],
        '810': ['invoiceNumber', 'date', 'items', 'totals']
    };
    
    return fields[documentType] || ['type', 'data'];
}

// Validar orden de segmentos
function validateSegmentOrder(segments, documentType) {
    const validation = { valid: true, warnings: [] };
    
    // Implementar validación de orden específica por tipo
    // Por ahora solo validación básica
    
    const tags = segments.map(seg => seg.tag);
    const expectedOrder = getEDIFACTRequiredSegments(documentType);
    
    // Verificación simple del orden
    let lastIndex = -1;
    for (const tag of expectedOrder) {
      const index = tags.indexOf(tag);
      if (index !== -1 && index < lastIndex) {
        validation.warnings.push(`Segmento ${tag} aparece fuera de orden`);
      }
      if (index !== -1) {
        lastIndex = index;
      }
    }
    
    return validation;
}

// Extraer referencia de control EDIFACT
function extractEDIFACTControlReference(segments) {
    const unh = segments.find(seg => seg.tag === 'UNH');
    return unh ? unh.elements[0] : null;
}

// Extraer número de control X12
function extractX12ControlNumber(segments) {
    const isa = segments.find(seg => seg.tag === 'ISA');
    return isa ? isa.elements[13] : null;
}

// Validar fecha EDIFACT
function isValidEDIFACTDate(dateStr) {
    return /^\d{8}$/.test(dateStr);
}

// Validar fecha X12
function isValidX12Date(dateStr) {
    return /^\d{8}$/.test(dateStr);
}

// Validar fecha genérica
function isValidDate(dateStr) {
    const date = new Date(dateStr);
    return !isNaN(date.getTime());
}

// Aplicar reglas personalizadas
function applyCustomRules(validationResult, customRules) {
    // Implementar lógica para aplicar reglas personalizadas
    // Por ahora solo retornar el resultado original
    return validationResult;
}

// Calcular puntuación de calidad
function calculateQualityScore(validation) {
    let score = 100;
    
    // Penalizar errores
    score -= validation.errors.length * 20;
    
    // Penalizar advertencias
    score -= validation.warnings.length * 5;
    
    // Bonificar validaciones exitosas
    score += validation.info.length * 2;
    
    return Math.max(0, Math.min(100, score));
}

// Generar recomendaciones
function generateRecommendations(validation) {
    const recommendations = [];
    
    if (validation.errors.length > 0) {
        recommendations.push({
            type: 'error',
            message: 'Corrija los errores antes de procesar el documento',
            priority: 'high'
        });
    }
    
    if (validation.warnings.length > 0) {
        recommendations.push({
            type: 'warning',
            message: 'Revise las advertencias para mejorar la calidad',
            priority: 'medium'
        });
    }
    
    if (validation.valid && validation.errors.length === 0) {
        recommendations.push({
            type: 'success',
            message: 'Documento válido para procesamiento',
            priority: 'low'
        });
    }
    
    return recommendations;
}
