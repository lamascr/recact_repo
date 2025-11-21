import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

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
    const { action, importData, importType, options } = await req.json();

    if (action === 'preview_import') {
      // Previsualizar importación antes de ejecutar
      const preview = await previewImportData(importData, importType, options);
      
      return new Response(
        JSON.stringify({ data: preview }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    if (action === 'process_import') {
      // Procesar importación real
      const result = await processImport(importData, importType, options);
      
      return new Response(
        JSON.stringify({ data: result }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    if (action === 'validate_data') {
      // Validar datos de importación
      const validation = await validateImportData(importData, importType);
      
      return new Response(
        JSON.stringify({ data: validation }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    if (action === 'auto_map_fields') {
      // Auto-mapeo de campos
      const mapping = await autoMapFields(importData, importType);
      
      return new Response(
        JSON.stringify({ data: mapping }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    if (action === 'rollback_import') {
      // Revertir importación
      const { importId } = await req.json();
      const result = await rollbackImport(importId);
      
      return new Response(
        JSON.stringify({ data: result }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    if (action === 'get_import_history') {
      // Obtener historial de importaciones
      const history = await getImportHistory(options);
      
      return new Response(
        JSON.stringify({ data: history }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    if (action === 'export_categories') {
      // Exportar categorías a CSV/Excel
      const exportData = await exportCategories(options);
      
      return new Response(
        JSON.stringify({ data: exportData }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    if (action === 'import_from_erp') {
      // Importación desde sistemas ERP
      const result = await importFromERP(options);
      
      return new Response(
        JSON.stringify({ data: result }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    throw new Error('Acción no válida');

  } catch (error) {
    return new Response(
      JSON.stringify({
        error: {
          code: 'IMPORT_PROCESSOR_ERROR',
          message: error.message
        }
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});

// Funciones de procesamiento de importación
async function previewImportData(importData: any, importType: string, options: any) {
  const { fieldMapping = {}, duplicateHandling = 'skip' } = options;
  
  // Simular análisis de datos
  const preview = {
    total_rows: importData.length,
    valid_rows: 0,
    invalid_rows: 0,
    warnings: [],
    errors: [],
    sample_data: [],
    field_mapping: fieldMapping,
    estimated_import_time: Math.ceil(importData.length * 0.1) + ' segundos'
  };

  let validCount = 0;
  let invalidCount = 0;

  for (let i = 0; i < Math.min(5, importData.length); i++) {
    const row = importData[i];
    const mappedRow = await mapRowToCategory(row, fieldMapping);
    const validation = await validateCategoryData(mappedRow);
    
    if (validation.valid) {
      validCount++;
      preview.sample_data.push({
        original: row,
        mapped: mappedRow,
        status: 'valid'
      });
    } else {
      invalidCount++;
      preview.sample_data.push({
        original: row,
        mapped: mappedRow,
        status: 'invalid',
        errors: validation.errors
      });
      preview.errors.push(...validation.errors);
    }
  }

  // Extrapolar resultados
  const ratio = importData.length > 5 ? 5 / importData.length : 1;
  preview.valid_rows = Math.floor(validCount / ratio);
  preview.invalid_rows = Math.floor(invalidCount / ratio);

  // Generar advertencias
  if (preview.invalid_rows > preview.valid_rows) {
    preview.warnings.push('La mayoría de los datos tienen errores de validación');
  }

  if (importData.length > 1000) {
    preview.warnings.push('La importación de más de 1000 registros puede tomar varios minutos');
  }

  return preview;
}

async function processImport(importData: any, importType: string, options: any) {
  const { 
    fieldMapping = {}, 
    duplicateHandling = 'skip',
    batchSize = 100,
    createMissingParents = true 
  } = options;

  const results = {
    import_id: `import-${Date.now()}`,
    started_at: new Date().toISOString(),
    total_rows: importData.length,
    processed_rows: 0,
    successful_imports: 0,
    failed_imports: 0,
    created_categories: 0,
    updated_categories: 0,
    skipped_duplicates: 0,
    errors: [],
    warnings: []
  };

  // Procesar en lotes para mejor rendimiento
  for (let i = 0; i < importData.length; i += batchSize) {
    const batch = importData.slice(i, i + batchSize);
    
    for (const row of batch) {
      try {
        const mappedRow = await mapRowToCategory(row, fieldMapping);
        const validation = await validateCategoryData(mappedRow);
        
        if (!validation.valid) {
          results.failed_imports++;
          results.errors.push({
            row_index: i + batch.indexOf(row),
            errors: validation.errors
          });
          continue;
        }

        // Verificar duplicados
        const existing = await checkExistingCategory(mappedRow);
        if (existing) {
          if (duplicateHandling === 'skip') {
            results.skipped_duplicates++;
            continue;
          } else if (duplicateHandling === 'update') {
            const updated = await updateExistingCategory(existing.id, mappedRow);
            results.updated_categories++;
            results.successful_imports++;
          }
        } else {
          // Crear nueva categoría
          const created = await createNewCategory(mappedRow, createMissingParents);
          results.created_categories++;
          results.successful_imports++;
        }
        
        results.processed_rows++;
      } catch (error) {
        results.failed_imports++;
        results.errors.push({
          row_index: i,
          error: error.message
        });
      }
    }
  }

  results.completed_at = new Date().toISOString();
  results.duration_seconds = Math.round(
    (new Date(results.completed_at).getTime() - new Date(results.started_at).getTime()) / 1000
  );

  return results;
}

async function validateImportData(importData: any, importType: string) {
  const validation = {
    is_valid: true,
    errors: [],
    warnings: [],
    suggestions: [],
    data_quality_score: 0
  };

  if (!Array.isArray(importData) || importData.length === 0) {
    validation.is_valid = false;
    validation.errors.push('Los datos de importación deben ser un array no vacío');
    return validation;
  }

  // Validar estructura de datos
  const requiredFields = ['name', 'description'];
  const optionalFields = ['color', 'icon', 'parent_id', 'tags'];
  
  let validRows = 0;
  let totalRows = importData.length;

  for (let i = 0; i < Math.min(100, totalRows); i++) {
    const row = importData[i];
    const rowValidation = await validateRowStructure(row, requiredFields, optionalFields);
    
    if (rowValidation.valid) {
      validRows++;
    } else {
      validation.errors.push(...rowValidation.errors);
    }
  }

  // Calcular score de calidad
  validation.data_quality_score = Math.round((validRows / Math.min(100, totalRows)) * 100);

  if (validation.data_quality_score < 80) {
    validation.warnings.push('La calidad de los datos es baja, considere revisar los registros');
  }

  // Generar sugerencias
  const duplicateNames = await detectDuplicateNames(importData);
  if (duplicateNames.length > 0) {
    validation.suggestions.push(`Se detectaron ${duplicateNames.length} nombres duplicados`);
  }

  return validation;
}

async function autoMapFields(importData: any, importType: string) {
  const sampleRow = importData[0] || {};
  const availableFields = Object.keys(sampleRow);
  
  const mapping = {
    name: '',
    description: '',
    color: '',
    icon: '',
    parent_id: '',
    display_order: '',
    is_active: ''
  };

  // Auto-mapeo basado en nombres de campos
  const fieldMappings = {
    name: ['name', 'categoria', 'category', 'nom', 'nombres'],
    description: ['description', 'descripcion', 'desc', 'detalle', 'descripción'],
    color: ['color', 'colour', 'col'],
    icon: ['icon', 'icono', 'symbol'],
    parent_id: ['parent', 'parent_id', 'categoria_padre', 'father_category'],
    display_order: ['order', 'orden', 'display_order', 'sort_order'],
    is_active: ['active', 'activo', 'is_active', 'status']
  };

  for (const [targetField, possibleNames] of Object.entries(fieldMappings)) {
    for (const possibleName of possibleNames) {
      const foundField = availableFields.find(field => 
        field.toLowerCase().includes(possibleName.toLowerCase())
      );
      if (foundField) {
        mapping[targetField] = foundField;
        break;
      }
    }
  }

  // Calcular confianza del mapeo
  const mappedFields = Object.values(mapping).filter(field => field !== '').length;
  const totalFields = Object.keys(mapping).length;
  const confidence = Math.round((mappedFields / totalFields) * 100);

  return {
    mapping,
    confidence,
    unmapped_fields: Object.keys(mapping).filter(key => mapping[key] === ''),
    suggestions: generateMappingSuggestions(availableFields)
  };
}

async function rollbackImport(importId: string) {
  // Simulación de rollback
  const result = {
    import_id: importId,
    rolled_back: true,
    rollback_started_at: new Date().toISOString(),
    affected_items: 0,
    restored_items: 0,
    errors: []
  };

  // Simular obtención de datos del import
  const importData = await getImportData(importId);
  if (importData) {
    result.affected_items = importData.created_categories;
    
    // Restaurar categorías eliminadas
    for (const category of importData.created_categories_list || []) {
      try {
        await restoreDeletedCategory(category);
        result.restored_items++;
      } catch (error) {
        result.errors.push({
          category_id: category.id,
          error: error.message
        });
      }
    }
  }

  result.rollback_completed_at = new Date().toISOString();

  return result;
}

async function getImportHistory(options: any) {
  const { page = 1, limit = 20, importType = null } = options;
  
  // Simulación de historial
  const history = [
    {
      id: 'import-1',
      type: 'csv',
      filename: 'categories_export.csv',
      total_rows: 150,
      successful_imports: 145,
      failed_imports: 5,
      started_at: new Date().toISOString(),
      completed_at: new Date(Date.now() + 30000).toISOString(),
      duration_seconds: 30,
      status: 'completed'
    },
    {
      id: 'import-2',
      type: 'excel',
      filename: 'valve_categories.xlsx',
      total_rows: 89,
      successful_imports: 89,
      failed_imports: 0,
      started_at: new Date(Date.now() - 3600000).toISOString(),
      completed_at: new Date(Date.now() - 3540000).toISOString(),
      duration_seconds: 60,
      status: 'completed'
    }
  ];

  const filtered = importType ? history.filter(h => h.type === importType) : history;
  
  return {
    imports: filtered.slice((page - 1) * limit, page * limit),
    pagination: {
      page,
      limit,
      total: filtered.length,
      total_pages: Math.ceil(filtered.length / limit)
    }
  };
}

async function exportCategories(options: any) {
  const { format = 'csv', includeSubcategories = true, filters = {} } = options;
  
  // Simular datos de categorías
  const categories = [
    {
      id: '1',
      name: 'Válvulas Industriales',
      description: 'Válvulas para uso industrial',
      color: '#3B82F6',
      icon: 'Settings',
      parent_id: null,
      depth: 0,
      display_order: 0,
      is_active: true,
      created_at: new Date().toISOString(),
      product_count: 25
    },
    {
      id: '2',
      name: 'Válvulas de Compuerta',
      description: 'Válvulas de control de flujo',
      color: '#10B981',
      icon: 'RectangleHorizontal',
      parent_id: '1',
      depth: 1,
      display_order: 0,
      is_active: true,
      created_at: new Date().toISOString(),
      product_count: 12
    }
  ];

  let formattedData = categories;

  if (format === 'csv') {
    // Convertir a CSV
    const headers = ['id', 'name', 'description', 'color', 'icon', 'parent_id', 'depth', 'display_order', 'is_active', 'product_count'];
    const csvContent = [
      headers.join(','),
      ...categories.map(cat => headers.map(header => cat[header] || '').join(','))
    ].join('\n');
    
    formattedData = { csv_content: csvContent, filename: 'categories_export.csv' };
  }

  return {
    export_id: `export-${Date.now()}`,
    format,
    total_categories: categories.length,
    exported_at: new Date().toISOString(),
    data: formattedData,
    download_url: `https://example.com/exports/export-${Date.now()}.${format}`
  };
}

async function importFromERP(options: any) {
  const { erpSystem = 'sap', connectionConfig = {} } = options;
  
  // Simulación de importación desde ERP
  const result = {
    erp_system: erpSystem,
    connection_established: true,
    categories_found: 0,
    imported_categories: 0,
    duplicate_categories: 0,
    error_categories: 0,
    import_log: [],
    started_at: new Date().toISOString()
  };

  // Simular categorías del ERP
  const erpCategories = [
    {
      id: 'ERP-001',
      name: 'Válvulas de Control',
      description: 'Categoría principal de válvulas',
      parent_id: null,
      status: 'active'
    },
    {
      id: 'ERP-002',
      name: 'Válvulas de Seguridad',
      description: 'Válvulas de seguridad y alivio',
      parent_id: 'ERP-001',
      status: 'active'
    }
  ];

  result.categories_found = erpCategories.length;

  for (const erpCategory of erpCategories) {
    try {
      // Verificar si ya existe
      const existing = await checkExistingCategoryByERPId(erpCategory.id);
      
      if (existing) {
        result.duplicate_categories++;
        result.import_log.push({
          erp_id: erpCategory.id,
          action: 'skipped',
          reason: 'duplicate',
          timestamp: new Date().toISOString()
        });
      } else {
        // Importar nueva categoría
        await createCategoryFromERP(erpCategory);
        result.imported_categories++;
        result.import_log.push({
          erp_id: erpCategory.id,
          action: 'imported',
          category_name: erpCategory.name,
          timestamp: new Date().toISOString()
        });
      }
    } catch (error) {
      result.error_categories++;
      result.import_log.push({
        erp_id: erpCategory.id,
        action: 'error',
        error: error.message,
        timestamp: new Date().toISOString()
      });
    }
  }

  result.completed_at = new Date().toISOString();

  return result;
}

// Funciones auxiliares
async function mapRowToCategory(row: any, fieldMapping: any) {
  const category: any = {};
  
  for (const [targetField, sourceField] of Object.entries(fieldMapping)) {
    if (sourceField && row[sourceField]) {
      category[targetField] = row[sourceField];
    }
  }

  // Establecer valores por defecto
  if (!category.color) category.color = '#3B82F6';
  if (!category.is_active) category.is_active = true;
  if (!category.display_order) category.display_order = 0;

  return category;
}

async function validateCategoryData(category: any) {
  const validation = { valid: true, errors: [] };

  if (!category.name || category.name.trim() === '') {
    validation.valid = false;
    validation.errors.push('El nombre es requerido');
  }

  if (category.name && category.name.length > 255) {
    validation.valid = false;
    validation.errors.push('El nombre no puede exceder 255 caracteres');
  }

  if (category.color && !/^#[0-9A-F]{6}$/i.test(category.color)) {
    validation.valid = false;
    validation.errors.push('El color debe ser un código hexadecimal válido');
  }

  return validation;
}

async function validateRowStructure(row: any, requiredFields: string[], optionalFields: string[]) {
  const validation = { valid: true, errors: [] };
  
  for (const field of requiredFields) {
    if (!row[field] || row[field].toString().trim() === '') {
      validation.valid = false;
      validation.errors.push(`Campo requerido faltante: ${field}`);
    }
  }

  return validation;
}

async function detectDuplicateNames(importData: any[]): Promise<string[]> {
  const names: { [key: string]: number } = {};
  
  for (const row of importData) {
    const name = row.name || row.categoria || row.category;
    if (name) {
      names[name] = (names[name] || 0) + 1;
    }
  }

  return Object.keys(names).filter(name => names[name] > 1);
}

function generateMappingSuggestions(availableFields: string[]): string[] {
  const suggestions = [];
  
  if (availableFields.some(field => field.toLowerCase().includes('cat'))) {
    suggestions.push('Campos con "cat" pueden contener información de categorías');
  }
  
  if (availableFields.some(field => field.toLowerCase().includes('desc'))) {
    suggestions.push('Campos con "desc" pueden contener descripciones');
  }

  return suggestions;
}

async function checkExistingCategory(category: any): Promise<any | null> {
  // Simulación de búsqueda
  return null;
}

async function updateExistingCategory(categoryId: string, categoryData: any) {
  return { updated: true, categoryId };
}

async function createNewCategory(categoryData: any, createParents: boolean) {
  return { created: true, id: `cat-${Date.now()}`, ...categoryData };
}

async function getImportData(importId: string): Promise<any | null> {
  // Simulación
  return {
    created_categories: 5,
    created_categories_list: [
      { id: '1', name: 'Válvulas' },
      { id: '2', name: 'Componentes' }
    ]
  };
}

async function restoreDeletedCategory(category: any) {
  return { restored: true, categoryId: category.id };
}

async function checkExistingCategoryByERPId(erpId: string): Promise<any | null> {
  // Simulación
  return null;
}

async function createCategoryFromERP(erpCategory: any) {
  return { created: true, erp_id: erpCategory.id };
}