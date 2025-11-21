/**
 * Edge Function: documentacion-export-manager
 * Gestiona la exportación de documentación multiidioma
 */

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
    const { 
      action, 
      exportConfig, 
      documentIds, 
      formats,
      languages,
      includeMetadata = true,
      customStructure 
    } = requestData;

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    let result;

    switch (action) {
      case 'export_single':
        result = await exportSingleDocument({
          documentId: documentIds[0],
          format: formats[0],
          language: languages[0],
          includeMetadata,
          customStructure,
          supabaseUrl,
          serviceRoleKey
        });
        break;
      
      case 'export_multi':
        result = await exportMultipleDocuments({
          documentIds,
          formats,
          languages,
          includeMetadata,
          customStructure,
          supabaseUrl,
          serviceRoleKey
        });
        break;
      
      case 'export_bundle':
        result = await exportDocumentBundle({
          exportConfig,
          includeMetadata,
          supabaseUrl,
          serviceRoleKey
        });
        break;
      
      case 'generate_package':
        result = await generateDocumentationPackage({
          documentIds,
          languages,
          formats,
          includeMetadata,
          supabaseUrl,
          serviceRoleKey
        });
        break;
      
      case 'validate_export':
        result = await validateExport({
          documentIds,
          formats,
          languages,
          supabaseUrl,
          serviceRoleKey
        });
        break;
      
      default:
        throw new Error(`Acción no válida: ${action}`);
    }

    return new Response(JSON.stringify({ 
      success: true, 
      data: result 
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Error en documentacion-export-manager:', error);
    
    const errorResponse = {
      error: {
        code: 'DOCUMENTATION_EXPORT_ERROR',
        message: error.message
      }
    };

    return new Response(JSON.stringify(errorResponse), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

/**
 * Exporta un documento individual
 */
async function exportSingleDocument(params: {
  documentId: string;
  format: string;
  language: string;
  includeMetadata: boolean;
  customStructure?: any;
  supabaseUrl: string;
  serviceRoleKey: string;
}) {
  const { documentId, format, language, includeMetadata, customStructure, supabaseUrl, serviceRoleKey } = params;
  
  // Obtener documento
  const document = await getDocument({
    documentId,
    language,
    supabaseUrl,
    serviceRoleKey
  });
  
  if (!document) {
    throw new Error(`Documento no encontrado: ${documentId}`);
  }
  
  // Formatear según el formato solicitado
  const formattedContent = await formatDocument({
    document,
    format,
    includeMetadata,
    customStructure
  });
  
  // Generar archivo según formato
  const exportResult = await generateExportFile({
    content: formattedContent,
    document,
    format,
    language
  });
  
  return {
    documentId,
    language,
    format,
    exportData: exportResult,
    exportedAt: new Date().toISOString()
  };
}

/**
 * Exporta múltiples documentos
 */
async function exportMultipleDocuments(params: {
  documentIds: string[];
  formats: string[];
  languages: string[];
  includeMetadata: boolean;
  customStructure?: any;
  supabaseUrl: string;
  serviceRoleKey: string;
}) {
  const { documentIds, formats, languages, includeMetadata, customStructure, supabaseUrl, serviceRoleKey } = params;
  
  const exports = [];
  let processed = 0;
  
  for (const documentId of documentIds) {
    for (const format of formats) {
      for (const language of languages) {
        try {
          const exportResult = await exportSingleDocument({
            documentId,
            format,
            language,
            includeMetadata,
            customStructure,
            supabaseUrl,
            serviceRoleKey
          });
          
          exports.push(exportResult);
          processed++;
          
        } catch (error) {
          exports.push({
            documentId,
            language,
            format,
            error: error.message,
            exportedAt: new Date().toISOString()
          });
        }
      }
    }
  }
  
  return {
    totalRequests: documentIds.length * formats.length * languages.length,
    successful: exports.filter(e => !e.error).length,
    failed: exports.filter(e => e.error).length,
    exports,
    completedAt: new Date().toISOString()
  };
}

/**
 * Exporta un bundle de documentación
 */
async function exportDocumentBundle(params: {
  exportConfig: any;
  includeMetadata: boolean;
  supabaseUrl: string;
  serviceRoleKey: string;
}) {
  const { exportConfig, includeMetadata, supabaseUrl, serviceRoleKey } = params;
  
  // Obtener documentos según configuración
  const documents = await getDocumentsByConfig({
    config: exportConfig,
    supabaseUrl,
    serviceRoleKey
  });
  
  // Generar estructura del bundle
  const bundleStructure = await generateBundleStructure({
    documents,
    config: exportConfig
  });
  
  // Crear archivo de índice
  const indexContent = await generateBundleIndex({
    documents,
    structure: bundleStructure,
    config: exportConfig
  });
  
  // Compilar todos los archivos
  const compiledFiles = await compileBundleFiles({
    documents,
    structure: bundleStructure,
    includeMetadata,
    config: exportConfig
  });
  
  return {
    bundleInfo: {
      id: generateBundleId(),
      name: exportConfig.name || `Documentation Bundle ${new Date().toISOString().split('T')[0]}`,
      description: exportConfig.description || 'Multiidioma documentation bundle',
      createdAt: new Date().toISOString(),
      fileCount: compiledFiles.length
    },
    structure: bundleStructure,
    index: indexContent,
    files: compiledFiles,
    metadata: {
      totalDocuments: documents.length,
      languages: exportConfig.languages || [],
      formats: exportConfig.formats || [],
      size: calculateBundleSize(compiledFiles)
    }
  };
}

/**
 * Genera paquete completo de documentación
 */
async function generateDocumentationPackage(params: {
  documentIds: string[];
  languages: string[];
  formats: string[];
  includeMetadata: boolean;
  supabaseUrl: string;
  serviceRoleKey: string;
}) {
  const { documentIds, languages, formats, includeMetadata, supabaseUrl, serviceRoleKey } = params;
  
  // Obtener todos los documentos
  const allDocuments = await getAllDocuments({
    documentIds,
    languages,
    supabaseUrl,
    serviceRoleKey
  });
  
  // Generar configuraciones de exportación
  const exportConfigs = generateExportConfigurations({
    documents: allDocuments,
    formats,
    languages,
    includeMetadata
  });
  
  // Procesar cada configuración
  const packages = [];
  
  for (const config of exportConfigs) {
    const packageResult = await exportDocumentBundle({
      exportConfig: config,
      includeMetadata,
      supabaseUrl,
      serviceRoleKey
    });
    
    packages.push(packageResult);
  }
  
  return {
    totalPackages: packages.length,
    packages,
    generatedAt: new Date().toISOString()
  };
}

/**
 * Valida configuración de exportación
 */
async function validateExport(params: {
  documentIds: string[];
  formats: string[];
  languages: string[];
  supabaseUrl: string;
  serviceRoleKey: string;
}) {
  const { documentIds, formats, languages, supabaseUrl, serviceRoleKey } = params;
  
  const validation = {
    valid: true,
    errors: [],
    warnings: [],
    statistics: {
      totalDocuments: documentIds.length,
      availableDocuments: 0,
      missingDocuments: [],
      availableLanguages: [],
      missingLanguages: [],
      supportedFormats: formats
    }
  };
  
  // Validar documentos
  for (const documentId of documentIds) {
    const docExists = await checkDocumentExists({
      documentId,
      supabaseUrl,
      serviceRoleKey
    });
    
    if (docExists) {
      validation.statistics.availableDocuments++;
      
      // Verificar idiomas disponibles
      const availableLangs = await getDocumentLanguages({
        documentId,
        supabaseUrl,
        serviceRoleKey
      });
      
      validation.statistics.availableLanguages.push(...availableLangs);
      
      for (const lang of languages) {
        if (!availableLangs.includes(lang)) {
          validation.statistics.missingLanguages.push(`${documentId}:${lang}`);
          validation.warnings.push(`Idioma ${lang} no disponible para documento ${documentId}`);
        }
      }
      
    } else {
      validation.statistics.missingDocuments.push(documentId);
      validation.errors.push(`Documento no encontrado: ${documentId}`);
      validation.valid = false;
    }
  }
  
  // Validar formatos soportados
  const supportedFormats = ['pdf', 'html', 'markdown', 'docx', 'json', 'xml'];
  for (const format of formats) {
    if (!supportedFormats.includes(format)) {
      validation.warnings.push(`Formato no oficialmente soportado: ${format}`);
    }
  }
  
  return validation;
}

/**
 * Obtiene documento por ID e idioma
 */
async function getDocument(params: {
  documentId: string;
  language: string;
  supabaseUrl: string;
  serviceRoleKey: string;
}) {
  const { documentId, language, supabaseUrl, serviceRoleKey } = params;
  
  const response = await fetch(
    `${supabaseUrl}/rest/v1/documentation_translations?id=eq.${documentId}&language=eq.${language}`,
    {
      headers: {
        'Authorization': `Bearer ${serviceRoleKey}`,
        'Accept': 'application/json'
      }
    }
  );
  
  if (!response.ok) {
    throw new Error(`Error obteniendo documento: ${response.statusText}`);
  }
  
  const result = await response.json();
  return result[0] || null;
}

/**
 * Formatea documento según formato solicitado
 */
async function formatDocument(params: {
  document: any;
  format: string;
  includeMetadata: boolean;
  customStructure?: any;
}) {
  const { document, format, includeMetadata, customStructure } = params;
  
  switch (format.toLowerCase()) {
    case 'pdf':
      return await formatAsPDF(document, includeMetadata, customStructure);
    
    case 'html':
      return await formatAsHTML(document, includeMetadata, customStructure);
    
    case 'markdown':
      return await formatAsMarkdown(document, includeMetadata, customStructure);
    
    case 'docx':
      return await formatAsDocx(document, includeMetadata, customStructure);
    
    case 'json':
      return await formatAsJSON(document, includeMetadata, customStructure);
    
    case 'xml':
      return await formatAsXML(document, includeMetadata, customStructure);
    
    default:
      throw new Error(`Formato no soportado: ${format}`);
  }
}

/**
 * Formatea como PDF (generación básica)
 */
async function formatAsPDF(document: any, includeMetadata: boolean, customStructure: any) {
  // En una implementación real, usarías librerías como PDFKit
  const content = formatContentAsHTML(document, includeMetadata, customStructure);
  
  return {
    type: 'pdf',
    content: content,
    size: content.length,
    generatedAt: new Date().toISOString()
  };
}

/**
 * Formatea como HTML
 */
async function formatAsHTML(document: any, includeMetadata: boolean, customStructure: any) {
  const content = formatContentAsHTML(document, includeMetadata, customStructure);
  
  return {
    type: 'html',
    content: content,
    size: content.length,
    generatedAt: new Date().toISOString()
  };
}

/**
 * Formatea como Markdown
 */
async function formatAsMarkdown(document: any, includeMetadata: boolean, customStructure: any) {
  const content = formatContentAsMarkdown(document, includeMetadata, customStructure);
  
  return {
    type: 'markdown',
    content: content,
    size: content.length,
    generatedAt: new Date().toISOString()
  };
}

/**
 * Formatea como DOCX (generación básica)
 */
async function formatAsDocx(document: any, includeMetadata: boolean, customStructure: any) {
  const content = formatContentAsHTML(document, includeMetadata, customStructure);
  
  return {
    type: 'docx',
    content: content,
    size: content.length,
    generatedAt: new Date().toISOString()
  };
}

/**
 * Formatea como JSON
 */
async function formatAsJSON(document: any, includeMetadata: boolean, customStructure: any) {
  const content = JSON.stringify(document, null, 2);
  
  return {
    type: 'json',
    content: content,
    size: content.length,
    generatedAt: new Date().toISOString()
  };
}

/**
 * Formatea como XML
 */
async function formatAsXML(document: any, includeMetadata: boolean, customStructure: any) {
  const content = convertToXML(document);
  
  return {
    type: 'xml',
    content: content,
    size: content.length,
    generatedAt: new Date().toISOString()
  };
}

/**
 * Formatea contenido como HTML
 */
function formatContentAsHTML(document: any, includeMetadata: boolean, customStructure: any) {
  let html = `<!DOCTYPE html>
<html lang="${document.language}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${document.title || 'Document'}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; line-height: 1.6; max-width: 800px; margin: 0 auto; padding: 20px; }
    h1, h2, h3 { color: #333; }
    code { background: #f5f5f5; padding: 2px 4px; border-radius: 3px; }
    pre { background: #f5f5f5; padding: 10px; border-radius: 5px; overflow-x: auto; }
  </style>
</head>
<body>`;

  if (includeMetadata) {
    html += `
<header>
  <h1>${document.title || 'Document'}</h1>
  <p><strong>Idioma:</strong> ${document.language}</p>
  <p><strong>Tipo:</strong> ${document.type || 'Documentation'}</p>
  ${document.metadata?.description ? `<p><strong>Descripción:</strong> ${document.metadata.description}</p>` : ''}
  <hr>
</header>`;
  }

  html += '\n<main>\n';
  
  // Agregar contenido del documento
  if (typeof document.content === 'string') {
    html += `<div class="content">${document.content}</div>\n`;
  } else if (typeof document.content === 'object') {
    html += convertObjectToHTML(document.content);
  }
  
  html += '</main>\n</body>\n</html>';
  
  return html;
}

/**
 * Convierte objeto a HTML
 */
function convertObjectToHTML(obj: any, indent = 2): string {
  let html = '';
  
  for (const [key, value] of Object.entries(obj)) {
    const indentSpaces = ' '.repeat(indent);
    
    if (typeof value === 'string') {
      html += `${indentSpaces}<p><strong>${key}:</strong> ${value}</p>\n`;
    } else if (typeof value === 'number' || typeof value === 'boolean') {
      html += `${indentSpaces}<p><strong>${key}:</strong> ${value}</p>\n`;
    } else if (Array.isArray(value)) {
      html += `${indentSpaces}<h3>${key}</h3>\n${indentSpaces}<ul>\n`;
      for (const item of value) {
        html += `${indentSpaces}  <li>${item}</li>\n`;
      }
      html += `${indentSpaces}</ul>\n`;
    } else if (typeof value === 'object' && value !== null) {
      html += `${indentSpaces}<h3>${key}</h3>\n${indentSpaces}<div class="subsection">\n`;
      html += convertObjectToHTML(value, indent + 2);
      html += `${indentSpaces}</div>\n`;
    }
  }
  
  return html;
}

/**
 * Formatea contenido como Markdown
 */
function formatContentAsMarkdown(document: any, includeMetadata: boolean, customStructure: any) {
  let markdown = '';
  
  if (includeMetadata) {
    markdown += `# ${document.title || 'Document'}\n\n`;
    markdown += `- **Idioma:** ${document.language}\n`;
    markdown += `- **Tipo:** ${document.type || 'Documentation'}\n`;
    
    if (document.metadata?.description) {
      markdown += `- **Descripción:** ${document.metadata.description}\n`;
    }
    
    markdown += '\n---\n\n';
  }
  
  // Agregar contenido del documento
  if (typeof document.content === 'string') {
    markdown += document.content + '\n';
  } else if (typeof document.content === 'object') {
    markdown += convertObjectToMarkdown(document.content);
  }
  
  return markdown;
}

/**
 * Convierte objeto a Markdown
 */
function convertObjectToMarkdown(obj: any): string {
  let markdown = '';
  
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      markdown += `**${key}:** ${value}\n\n`;
    } else if (typeof value === 'number' || typeof value === 'boolean') {
      markdown += `**${key}:** ${value}\n\n`;
    } else if (Array.isArray(value)) {
      markdown += `## ${key}\n\n`;
      for (const item of value) {
        markdown += `- ${item}\n`;
      }
      markdown += '\n';
    } else if (typeof value === 'object' && value !== null) {
      markdown += `## ${key}\n\n`;
      markdown += convertObjectToMarkdown(value);
    }
  }
  
  return markdown;
}

/**
 * Convierte a XML
 */
function convertToXML(document: any): string {
  let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<document`;
  
  if (document.language) xml += ` language="${document.language}"`;
  if (document.type) xml += ` type="${document.type}"`;
  
  xml += '>\n';
  
  if (document.title) {
    xml += `  <title>${escapeXML(document.title)}</title>\n`;
  }
  
  if (document.content) {
    xml += `  <content>\n`;
    xml += convertObjectToXML(document.content, 4);
    xml += `  </content>\n`;
  }
  
  xml += '</document>';
  
  return xml;
}

/**
 * Convierte objeto a XML
 */
function convertObjectToXML(obj: any, indent: number = 2): string {
  let xml = '';
  const indentSpaces = ' '.repeat(indent);
  
  for (const [key, value] of Object.entries(obj)) {
    const safeKey = key.replace(/[^a-zA-Z0-9_]/g, '_');
    
    if (typeof value === 'string') {
      xml += `${indentSpaces}<${safeKey}>${escapeXML(value)}</${safeKey}>\n`;
    } else if (typeof value === 'number') {
      xml += `${indentSpaces}<${safeKey}>${value}</${safeKey}>\n`;
    } else if (typeof value === 'boolean') {
      xml += `${indentSpaces}<${safeKey}>${value}</${safeKey}>\n`;
    } else if (Array.isArray(value)) {
      xml += `${indentSpaces}<${safeKey}>\n`;
      for (const item of value) {
        xml += `${indentSpaces}  <item>${escapeXML(String(item))}</item>\n`;
      }
      xml += `${indentSpaces}</${safeKey}>\n`;
    } else if (typeof value === 'object' && value !== null) {
      xml += `${indentSpaces}<${safeKey}>\n`;
      xml += convertObjectToXML(value, indent + 2);
      xml += `${indentSpaces}</${safeKey}>\n`;
    }
  }
  
  return xml;
}

/**
 * Escapa caracteres XML
 */
function escapeXML(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Genera archivo de exportación
 */
async function generateExportFile(params: {
  content: any;
  document: any;
  format: string;
  language: string;
}) {
  const { content, document, format, language } = params;
  
  const filename = generateFilename(document, format, language);
  
  return {
    filename,
    format,
    language,
    size: content.size,
    data: content.content,
    mimeType: getMimeType(format)
  };
}

/**
 * Genera nombre de archivo
 */
function generateFilename(document: any, format: string, language: string): string {
  const baseName = (document.title || document.id || 'document')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '_');
  
  return `${baseName}_${language}.${format}`;
}

/**
 * Obtiene MIME type por formato
 */
function getMimeType(format: string): string {
  const mimeTypes: { [key: string]: string } = {
    'pdf': 'application/pdf',
    'html': 'text/html',
    'markdown': 'text/markdown',
    'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'json': 'application/json',
    'xml': 'application/xml'
  };
  
  return mimeTypes[format.toLowerCase()] || 'text/plain';
}

/**
 * Genera ID único para bundle
 */
function generateBundleId(): string {
  return `bundle_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Calcula tamaño del bundle
 */
function calculateBundleSize(files: any[]): number {
  return files.reduce((total, file) => total + (file.data?.size || 0), 0);
}

/**
 * Funciones auxiliares adicionales (simplificadas para brevedad)
 */
async function getDocumentsByConfig(params: any) { return []; }
async function generateBundleStructure(params: any) { return {}; }
async function generateBundleIndex(params: any) { return {}; }
async function compileBundleFiles(params: any) { return []; }
async function getAllDocuments(params: any) { return []; }
async function generateExportConfigurations(params: any) { return []; }
async function checkDocumentExists(params: any) { return true; }
async function getDocumentLanguages(params: any) { return ['es', 'en']; }