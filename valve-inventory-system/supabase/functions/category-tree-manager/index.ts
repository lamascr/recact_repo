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
    const { action, categoryId, parentId, targetParentId, categoryData } = await req.json();

    if (action === 'get_tree') {
      // Obtener árbol completo de categorías
      const tree = await getCategoryTree(parentId);
      
      return new Response(
        JSON.stringify({ data: tree }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    if (action === 'move_category') {
      // Mover categoría a nueva posición
      const result = await moveCategory(categoryId, targetParentId);
      
      return new Response(
        JSON.stringify({ data: result }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    if (action === 'reorder_siblings') {
      // Reordenar categorías hermanas
      const result = await reorderSiblingCategories(parentId, categoryData);
      
      return new Response(
        JSON.stringify({ data: result }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    if (action === 'validate_move') {
      // Validar si se puede mover una categoría
      const validation = await validateCategoryMove(categoryId, targetParentId);
      
      return new Response(
        JSON.stringify({ data: validation }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    if (action === 'get_ancestors') {
      // Obtener ancestros de una categoría
      const ancestors = await getCategoryAncestors(categoryId);
      
      return new Response(
        JSON.stringify({ data: ancestors }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    if (action === 'get_descendants') {
      // Obtener descendientes de una categoría
      const descendants = await getCategoryDescendants(categoryId);
      
      return new Response(
        JSON.stringify({ data: descendants }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    if (action === 'export_tree') {
      // Exportar estructura de árbol
      const exportData = await exportCategoryTree(parentId);
      
      return new Response(
        JSON.stringify({ data: exportData }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    if (action === 'import_tree') {
      // Importar estructura de árbol
      const { treeData } = await req.json();
      const result = await importCategoryTree(treeData);
      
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
          code: 'CATEGORY_TREE_ERROR',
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

// Funciones de gestión del árbol
async function getCategoryTree(parentId: string | null) {
  // Simulación de datos del árbol
  const categories = [
    {
      id: '1',
      name: 'Válvulas Industriales',
      description: 'Válvulas para uso industrial',
      color: '#3B82F6',
      icon: 'Settings',
      parent_id: null,
      depth: 0,
      path: '1',
      display_order: 0,
      is_active: true,
      children: [
        {
          id: '2',
          name: 'Válvulas de Compuerta',
          description: 'Válvulas de control de flujo',
          color: '#10B981',
          icon: 'RectangleHorizontal',
          parent_id: '1',
          depth: 1,
          path: '1/2',
          display_order: 0,
          is_active: true,
          children: [
            {
              id: '3',
              name: 'Compuerta Manual',
              description: 'Válvulas de compuerta operadas manualmente',
              color: '#F59E0B',
              icon: 'Hand',
              parent_id: '2',
              depth: 2,
              path: '1/2/3',
              display_order: 0,
              is_active: true,
              children: []
            }
          ]
        },
        {
          id: '4',
          name: 'Válvulas de Bola',
          description: 'Válvulas con mecanismo de bola',
          color: '#8B5CF6',
          icon: 'Circle',
          parent_id: '1',
          depth: 1,
          path: '1/4',
          display_order: 1,
          is_active: true,
          children: []
        }
      ]
    },
    {
      id: '5',
      name: 'Componentes de Control',
      description: 'Componentes para sistemas de control',
      color: '#EF4444',
      icon: 'Gauge',
      parent_id: null,
      depth: 0,
      path: '5',
      display_order: 1,
      is_active: true,
      children: []
    }
  ];

  // Si se especifica parentId, filtrar por ese padre
  if (parentId) {
    const findCategory = (cats: any[], id: string): any[] => {
      const found = [];
      for (const cat of cats) {
        if (cat.id === id) {
          found.push({ ...cat, children: cat.children || [] });
        } else if (cat.children && cat.children.length > 0) {
          found.push(...findCategory(cat.children, id));
        }
      }
      return found;
    };
    
    const filtered = findCategory(categories, parentId);
    return filtered.length > 0 ? filtered[0] : null;
  }

  return {
    tree: categories,
    statistics: {
      total_categories: 5,
      max_depth: 2,
      active_categories: 5,
      inactive_categories: 0
    }
  };
}

async function moveCategory(categoryId: string, targetParentId: string | null) {
  // Validar movimiento
  const validation = await validateCategoryMove(categoryId, targetParentId);
  if (!validation.valid) {
    throw new Error(validation.reason);
  }

  // Simular movimiento exitoso
  const result = {
    success: true,
    moved_category: categoryId,
    new_parent: targetParentId,
    updated_path: targetParentId ? `${targetParentId}/${categoryId}` : categoryId,
    affected_descendants: validation.affectedDescendants
  };

  return result;
}

async function validateCategoryMove(categoryId: string, targetParentId: string | null) {
  if (categoryId === targetParentId) {
    return {
      valid: false,
      reason: 'No se puede mover una categoría a sí misma'
    };
  }

  // Verificar que no se esté moviendo a un descendiente
  if (targetParentId) {
    const descendants = await getCategoryDescendants(categoryId);
    if (descendants.some(desc => desc.id === targetParentId)) {
      return {
        valid: false,
        reason: 'No se puede mover una categoría a uno de sus descendientes'
      };
    }
  }

  // Verificar límites de profundidad
  if (targetParentId) {
    const targetDepth = await getCategoryDepth(targetParentId);
    if (targetDepth >= 4) {
      return {
        valid: false,
        reason: 'Máximo 5 niveles de jerarquía alcanzados'
      };
    }
  }

  return {
    valid: true,
    affectedDescendants: await getCategoryDescendants(categoryId).then(d => d.length)
  };
}

async function reorderSiblingCategories(parentId: string | null, categoryData: any[]) {
  // Actualizar orden de visualización
  const updates = categoryData.map((cat, index) => ({
    id: cat.id,
    display_order: index
  }));

  return {
    success: true,
    updated_categories: updates.length,
    parent_id: parentId
  };
}

async function getCategoryAncestors(categoryId: string) {
  // Simulación de ancestros
  const ancestors = [
    {
      id: '1',
      name: 'Válvulas Industriales',
      path: '1',
      depth: 0
    },
    {
      id: '2', 
      name: 'Válvulas de Compuerta',
      path: '1/2',
      depth: 1
    }
  ];

  return ancestors;
}

async function getCategoryDescendants(categoryId: string) {
  // Simulación de descendientes
  const descendants = [
    {
      id: '6',
      name: 'Subcategoría 1',
      depth: 1,
      path: `${categoryId}/6`
    },
    {
      id: '7',
      name: 'Subcategoría 2',
      depth: 1,
      path: `${categoryId}/7`
    }
  ];

  return descendants;
}

async function getCategoryDepth(categoryId: string): Promise<number> {
  // Simulación: retornar profundidad basada en ID
  const depthMap: { [key: string]: number } = {
    '1': 0,
    '2': 1,
    '3': 2,
    '4': 1,
    '5': 0
  };
  
  return depthMap[categoryId] || 0;
}

async function exportCategoryTree(parentId: string | null) {
  const tree = await getCategoryTree(parentId);
  
  return {
    exported_at: new Date().toISOString(),
    tree_data: tree,
    format: 'json',
    total_nodes: tree.statistics?.total_categories || 0
  };
}

async function importCategoryTree(treeData: any) {
  // Simulación de importación
  return {
    success: true,
    imported_nodes: 5,
    created_categories: 3,
    updated_categories: 2,
    errors: []
  };
}