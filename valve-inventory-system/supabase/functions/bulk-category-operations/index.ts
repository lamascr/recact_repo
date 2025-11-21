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
    const { action, operation, categoryIds, operationData } = await req.json();

    if (action === 'bulk_move') {
      // Mover múltiples categorías
      const result = await bulkMoveCategories(categoryIds, operationData);
      
      return new Response(
        JSON.stringify({ data: result }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    if (action === 'bulk_delete') {
      // Eliminar múltiples categorías
      const result = await bulkDeleteCategories(categoryIds, operationData);
      
      return new Response(
        JSON.stringify({ data: result }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    if (action === 'bulk_tag') {
      // Etiquetar múltiples categorías
      const result = await bulkTagCategories(categoryIds, operationData);
      
      return new Response(
        JSON.stringify({ data: result }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    if (action === 'bulk_activate') {
      // Activar/desactivar múltiples categorías
      const result = await bulkToggleCategories(categoryIds, operationData);
      
      return new Response(
        JSON.stringify({ data: result }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    if (action === 'bulk_merge') {
      // Fusionar múltiples categorías
      const result = await bulkMergeCategories(categoryIds, operationData);
      
      return new Response(
        JSON.stringify({ data: result }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    if (action === 'duplicate_categories') {
      // Duplicar categorías
      const result = await duplicateCategories(categoryIds, operationData);
      
      return new Response(
        JSON.stringify({ data: result }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    if (action === 'get_operation_history') {
      // Obtener historial de operaciones
      const result = await getOperationHistory(operationData);
      
      return new Response(
        JSON.stringify({ data: result }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    if (action === 'rollback_operation') {
      // Revertir operación
      const { operationId } = await req.json();
      const result = await rollbackOperation(operationId);
      
      return new Response(
        JSON.stringify({ data: result }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    if (action === 'validate_bulk_operation') {
      // Validar operación en masa
      const result = await validateBulkOperation(operation, categoryIds, operationData);
      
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
          code: 'BULK_OPERATION_ERROR',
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

// Funciones de operaciones en masa
async function bulkMoveCategories(categoryIds: string[], operationData: any) {
  const { targetParentId } = operationData;
  
  // Validar todas las categorías
  const validationResults = [];
  for (const categoryId of categoryIds) {
    const validation = await validateCategoryMove(categoryId, targetParentId);
    validationResults.push({
      categoryId,
      valid: validation.valid,
      reason: validation.reason
    });
  }

  const validCategories = validationResults.filter(v => v.valid);
  const invalidCategories = validationResults.filter(v => !v.valid);

  if (validCategories.length === 0) {
    throw new Error('Ninguna categoría puede ser movida');
  }

  // Realizar movimientos
  const results = [];
  for (const categoryId of validCategories.map(v => v.categoryId)) {
    const result = await moveCategory(categoryId, targetParentId);
    results.push(result);
  }

  return {
    success: true,
    moved_count: results.length,
    failed_count: invalidCategories.length,
    results,
    errors: invalidCategories,
    summary: `Se movieron ${results.length} categorías, ${invalidCategories.length} fallaron`
  };
}

async function bulkDeleteCategories(categoryIds: string[], operationData: any) {
  const { cascade = true, confirm = false } = operationData;

  if (!confirm) {
    return {
      requires_confirmation: true,
      categories_to_delete: categoryIds.length,
      estimated_impact: {
        categories_affected: categoryIds.length,
        products_affected: await getAffectedProductsCount(categoryIds),
        subcategories_affected: await getAffectedSubcategoriesCount(categoryIds)
      },
      warnings: [
        'Esta operación no se puede deshacer',
        cascade ? 'Se eliminarán todas las subcategorías' : 'Solo se eliminarán las categorías seleccionadas'
      ]
    };
  }

  const deletionResults = [];
  const errors = [];

  for (const categoryId of categoryIds) {
    try {
      const result = await deleteCategory(categoryId, cascade);
      deletionResults.push(result);
    } catch (error) {
      errors.push({
        categoryId,
        error: error.message
      });
    }
  }

  return {
    success: true,
    deleted_count: deletionResults.length,
    failed_count: errors.length,
    results: deletionResults,
    errors
  };
}

async function bulkTagCategories(categoryIds: string[], operationData: any) {
  const { tags, action = 'add' } = operationData; // 'add', 'remove', 'replace'
  
  if (!tags || tags.length === 0) {
    throw new Error('Se requiere especificar al menos un tag');
  }

  const results = [];
  const errors = [];

  for (const categoryId of categoryIds) {
    try {
      let tagResult;
      if (action === 'add') {
        tagResult = await addTagsToCategory(categoryId, tags);
      } else if (action === 'remove') {
        tagResult = await removeTagsFromCategory(categoryId, tags);
      } else if (action === 'replace') {
        tagResult = await replaceCategoryTags(categoryId, tags);
      }
      
      results.push({
        categoryId,
        ...tagResult
      });
    } catch (error) {
      errors.push({
        categoryId,
        error: error.message
      });
    }
  }

  return {
    success: true,
    processed_count: results.length,
    failed_count: errors.length,
    action,
    results,
    errors,
    summary: `${action === 'add' ? 'Agregados' : action === 'remove' ? 'Eliminados' : 'Reemplazados'} tags en ${results.length} categorías`
  };
}

async function bulkToggleCategories(categoryIds: string[], operationData: any) {
  const { is_active } = operationData;
  
  if (typeof is_active !== 'boolean') {
    throw new Error('Se requiere especificar si activar o desactivar');
  }

  const results = [];
  const errors = [];

  for (const categoryId of categoryIds) {
    try {
      const result = await toggleCategoryStatus(categoryId, is_active);
      results.push(result);
    } catch (error) {
      errors.push({
        categoryId,
        error: error.message
      });
    }
  }

  return {
    success: true,
    toggled_count: results.length,
    failed_count: errors.length,
    new_status: is_active,
    results,
    errors,
    summary: `${is_active ? 'Activadas' : 'Desactivadas'} ${results.length} categorías`
  };
}

async function bulkMergeCategories(categoryIds: string[], operationData: any) {
  const { targetCategoryId, mergeStrategy = 'combine' } = operationData;
  
  if (!targetCategoryId) {
    throw new Error('Se requiere especificar la categoría destino');
  }

  if (categoryIds.includes(targetCategoryId)) {
    throw new Error('La categoría destino no puede estar en la lista de categorías a fusionar');
  }

  const mergeResults = [];
  const errors = [];

  for (const categoryId of categoryIds) {
    try {
      const result = await mergeCategoryIntoTarget(categoryId, targetCategoryId, mergeStrategy);
      mergeResults.push(result);
    } catch (error) {
      errors.push({
        categoryId,
        error: error.message
      });
    }
  }

  return {
    success: true,
    merged_count: mergeResults.length,
    failed_count: errors.length,
    target_category: targetCategoryId,
    merge_strategy: mergeStrategy,
    results: mergeResults,
    errors,
    summary: `Fusionadas ${mergeResults.length} categorías en ${targetCategoryId}`
  };
}

async function duplicateCategories(categoryIds: string[], operationData: any) {
  const { suffix = ' (Copia)', includeSubcategories = false, prefix = '' } = operationData;
  
  const results = [];
  const errors = [];

  for (const categoryId of categoryIds) {
    try {
      const result = await duplicateCategory(categoryId, {
        suffix,
        includeSubcategories,
        prefix
      });
      results.push(result);
    } catch (error) {
      errors.push({
        categoryId,
        error: error.message
      });
    }
  }

  return {
    success: true,
    duplicated_count: results.length,
    failed_count: errors.length,
    results,
    errors,
    summary: `Duplicadas ${results.length} categorías`
  };
}

async function getOperationHistory(operationData: any) {
  const { page = 1, limit = 20, operationType = null } = operationData;
  
  // Simulación de historial
  const operations = [
    {
      id: 'op-1',
      type: 'bulk_move',
      description: 'Movidas 5 categorías',
      user_id: 'user-1',
      created_at: new Date().toISOString(),
      status: 'completed',
      affected_count: 5
    },
    {
      id: 'op-2', 
      type: 'bulk_delete',
      description: 'Eliminadas 2 categorías',
      user_id: 'user-1',
      created_at: new Date(Date.now() - 3600000).toISOString(),
      status: 'completed',
      affected_count: 2
    }
  ];

  const filtered = operationType ? operations.filter(op => op.type === operationType) : operations;
  
  return {
    operations: filtered.slice((page - 1) * limit, page * limit),
    pagination: {
      page,
      limit,
      total: filtered.length,
      total_pages: Math.ceil(filtered.length / limit)
    }
  };
}

async function rollbackOperation(operationId: string) {
  // Simulación de rollback
  return {
    success: true,
    operation_id: operationId,
    rolled_back: true,
    details: 'Operación revertida exitosamente',
    affected_items: 5
  };
}

async function validateBulkOperation(operation: string, categoryIds: string[], operationData: any) {
  const errors = [];
  const warnings = [];

  if (!categoryIds || categoryIds.length === 0) {
    errors.push('Se requiere seleccionar al menos una categoría');
  }

  if (categoryIds && categoryIds.length > 100) {
    warnings.push('Operaciones con más de 100 categorías pueden ser lentas');
  }

  switch (operation) {
    case 'bulk_move':
      if (!operationData.targetParentId) {
        errors.push('Se requiere especificar categoría destino');
      }
      break;
    case 'bulk_delete':
      if (!operationData.confirm) {
        warnings.push('Esta operación requiere confirmación explícita');
      }
      break;
    case 'bulk_tag':
      if (!operationData.tags || operationData.tags.length === 0) {
        errors.push('Se requiere especificar al menos un tag');
      }
      break;
    case 'bulk_merge':
      if (!operationData.targetCategoryId) {
        errors.push('Se requiere especificar categoría destino para fusión');
      }
      break;
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    can_proceed: errors.length === 0,
    estimated_time: calculateEstimatedTime(operation, categoryIds.length)
  };
}

// Funciones auxiliares
async function validateCategoryMove(categoryId: string, targetParentId: string | null) {
  // Simulación de validación
  if (categoryId === targetParentId) {
    return { valid: false, reason: 'No se puede mover a sí misma' };
  }
  return { valid: true, affectedDescendants: 0 };
}

async function moveCategory(categoryId: string, targetParentId: string | null) {
  return {
    categoryId,
    moved: true,
    newParentId: targetParentId,
    newPath: targetParentId ? `${targetParentId}/${categoryId}` : categoryId
  };
}

async function getAffectedProductsCount(categoryIds: string[]): Promise<number> {
  // Simulación
  return categoryIds.length * 10;
}

async function getAffectedSubcategoriesCount(categoryIds: string[]): Promise<number> {
  // Simulación
  return Math.floor(categoryIds.length * 0.5);
}

async function deleteCategory(categoryId: string, cascade: boolean) {
  return {
    categoryId,
    deleted: true,
    cascade,
    affectedProducts: 5,
    affectedSubcategories: cascade ? 2 : 0
  };
}

async function addTagsToCategory(categoryId: string, tags: string[]) {
  return {
    categoryId,
    action: 'add',
    tagsAdded: tags,
    totalTags: tags.length
  };
}

async function removeTagsFromCategory(categoryId: string, tags: string[]) {
  return {
    categoryId,
    action: 'remove',
    tagsRemoved: tags,
    totalTags: 0
  };
}

async function replaceCategoryTags(categoryId: string, tags: string[]) {
  return {
    categoryId,
    action: 'replace',
    tagsSet: tags,
    previousTags: ['tag1', 'tag2'],
    totalTags: tags.length
  };
}

async function toggleCategoryStatus(categoryId: string, isActive: boolean) {
  return {
    categoryId,
    newStatus: isActive,
    toggled: true
  };
}

async function mergeCategoryIntoTarget(sourceCategoryId: string, targetCategoryId: string, strategy: string) {
  return {
    sourceCategoryId,
    targetCategoryId,
    merged: true,
    strategy,
    mergedAt: new Date().toISOString()
  };
}

async function duplicateCategory(categoryId: string, options: any) {
  return {
    originalCategoryId: categoryId,
    newCategoryId: `copy-${categoryId}`,
    duplicated: true,
    options,
    createdAt: new Date().toISOString()
  };
}

function calculateEstimatedTime(operation: string, itemCount: number): string {
  const baseTime = 100; // ms per item
  const totalTime = baseTime * itemCount;
  
  if (totalTime < 1000) return 'Menos de 1 segundo';
  if (totalTime < 5000) return '1-5 segundos';
  if (totalTime < 15000) return '5-15 segundos';
  return 'Más de 15 segundos';
}