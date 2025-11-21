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
    const { action, inventoryData, reconciliationData, syncConfig } = await req.json();
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    let result;

    switch (action) {
      case 'full_sync':
        result = await performFullSync(supabaseUrl, supabaseServiceKey, inventoryData);
        break;
      case 'incremental_sync':
        result = await performIncrementalSync(supabaseUrl, supabaseServiceKey, inventoryData);
        break;
      case 'reconcile_differences':
        result = await reconcileDifferences(supabaseUrl, supabaseServiceKey, reconciliationData);
        break;
      case 'sync_movements':
        result = await syncMovements(supabaseUrl, supabaseServiceKey, inventoryData.movements);
        break;
      case 'update_stock_levels':
        result = await updateStockLevels(supabaseUrl, supabaseServiceKey, inventoryData.items);
        break;
      case 'trigger_reorder':
        result = await triggerReorderProcess(supabaseUrl, supabaseServiceKey, syncConfig);
        break;
      case 'get_sync_status':
        result = await getSyncStatus(supabaseUrl, supabaseServiceKey);
        break;
      default:
        throw new Error('Acción no válida');
    }

    return new Response(JSON.stringify({ success: true, data: result }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Error Inventory Sync Engine:', error);
    
    return new Response(JSON.stringify({
      error: {
        code: 'INVENTORY_SYNC_ERROR',
        message: error.message
      }
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

// Función de sincronización completa
async function performFullSync(supabaseUrl: string, serviceKey: string, inventoryData: any) {
  console.log('Iniciando sincronización completa de inventario...');
  
  // 1. Obtener todos los items del sistema MES
  const mesItems = await getMESItems(inventoryData.mesSource);
  
  // 2. Obtener todos los items de la base de datos local
  const localItems = await getLocalInventoryItems(supabaseUrl, serviceKey);
  
  // 3. Comparar y generar diferencias
  const differences = compareInventory(mesItems, localItems);
  
  // 4. Aplicar reconciliación
  const reconciledItems = await reconcileInventoryItems(supabaseUrl, serviceKey, differences);
  
  // 5. Registrar sincronización
  await logSyncOperation(supabaseUrl, serviceKey, {
    type: 'full_sync',
    itemsProcessed: mesItems.length,
    itemsReconciled: reconciledItems.length,
    timestamp: new Date().toISOString()
  });

  return {
    syncType: 'full',
    itemsProcessed: mesItems.length,
    itemsReconciled: reconciledItems.length,
    differences: differences,
    timestamp: new Date().toISOString()
  };
}

// Función de sincronización incremental
async function performIncrementalSync(supabaseUrl: string, serviceKey: string, inventoryData: any) {
  console.log('Iniciando sincronización incremental...');
  
  const lastSyncTimestamp = await getLastSyncTimestamp(supabaseUrl, serviceKey);
  
  // Obtener cambios desde la última sincronización
  const changes = await getIncrementalChanges(inventoryData.mesSource, lastSyncTimestamp);
  
  // Aplicar cambios
  const appliedChanges = await applyIncrementalChanges(supabaseUrl, serviceKey, changes);
  
  // Actualizar timestamp de última sincronización
  await updateLastSyncTimestamp(supabaseUrl, serviceKey, new Date().toISOString());
  
  // Registrar sincronización
  await logSyncOperation(supabaseUrl, serviceKey, {
    type: 'incremental_sync',
    changesProcessed: changes.length,
    changesApplied: appliedChanges.length,
    timestamp: new Date().toISOString()
  });

  return {
    syncType: 'incremental',
    lastSyncTimestamp,
    changesProcessed: changes.length,
    changesApplied: appliedChanges.length,
    timestamp: new Date().toISOString()
  };
}

// Función de reconciliación de diferencias
async function reconcileDifferences(supabaseUrl: string, serviceKey: string, reconciliationData: any) {
  console.log('Reconciliando diferencias de inventario...');
  
  const reconciliations = [];
  
  for (const difference of reconciliationData.differences) {
    if (difference.type === 'stock_mismatch') {
      const reconciliation = await reconcileStockMismatch(
        supabaseUrl, 
        serviceKey, 
        difference.itemId, 
        difference.localStock, 
        difference.mesStock
      );
      reconciliations.push(reconciliation);
    } else if (difference.type === 'missing_item') {
      const reconciliation = await reconcileMissingItem(
        supabaseUrl,
        serviceKey,
        difference.mesItem
      );
      reconciliations.push(reconciliation);
    } else if (difference.type === 'duplicate_item') {
      const reconciliation = await reconcileDuplicateItem(
        supabaseUrl,
        serviceKey,
        difference.duplicateItems
      );
      reconciliations.push(reconciliation);
    }
  }
  
  return {
    reconciliationsProcessed: reconciliations.length,
    reconciliations: reconciliations,
    timestamp: new Date().toISOString()
  };
}

// Función de sincronización de movimientos
async function syncMovements(supabaseUrl: string, serviceKey: string, movements: any[]) {
  console.log(`Sincronizando ${movements.length} movimientos de inventario...`);
  
  const syncedMovements = [];
  
  for (const movement of movements) {
    try {
      // Verificar si el movimiento ya existe
      const existingMovement = await checkMovementExists(supabaseUrl, serviceKey, movement.id);
      
      if (!existingMovement) {
        // Insertar nuevo movimiento
        const response = await fetch(`${supabaseUrl}/rest/v1/inventory_movements`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey,
            'Content-Type': 'application/json',
            'Prefer': 'return=representation'
          },
          body: JSON.stringify(movement)
        });

        if (response.ok) {
          const newMovement = await response.json();
          syncedMovements.push(newMovement[0]);
          
          // Actualizar stock del item
          await updateItemStock(supabaseUrl, serviceKey, movement);
        }
      }
    } catch (error) {
      console.error(`Error sincronizando movimiento ${movement.id}:`, error);
    }
  }
  
  return {
    movementsProcessed: movements.length,
    movementsSynced: syncedMovements.length,
    syncedMovements,
    timestamp: new Date().toISOString()
  };
}

// Función de actualización de niveles de stock
async function updateStockLevels(supabaseUrl: string, serviceKey: string, items: any[]) {
  console.log(`Actualizando niveles de stock para ${items.length} items...`);
  
  const updates = [];
  
  for (const item of items) {
    try {
      const response = await fetch(`${supabaseUrl}/rest/v1/inventory_items?material_code=eq.${item.material_code}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
          'Content-Type': 'application/json',
          'Prefer': 'return=representation'
        },
        body: JSON.stringify({
          current_stock: item.currentStock,
          last_movement: item.lastMovement,
          updated_at: new Date().toISOString()
        })
      });

      if (response.ok) {
        const updatedItem = await response.json();
        updates.push(updatedItem[0]);
      }
    } catch (error) {
      console.error(`Error actualizando stock de ${item.material_code}:`, error);
    }
  }
  
  return {
    itemsProcessed: items.length,
    itemsUpdated: updates.length,
    updatedItems: updates,
    timestamp: new Date().toISOString()
  };
}

// Función de trigger de reorder
async function triggerReorderProcess(supabaseUrl: string, serviceKey: string, syncConfig: any) {
  console.log('Verificando puntos de reorder...');
  
  // Obtener items bajo punto de reorder
  const lowStockItems = await getLowStockItems(supabaseUrl, serviceKey);
  
  const reorderTriggers = [];
  
  for (const item of lowStockItems) {
    if (item.current_stock <= item.reorder_point) {
      const reorderTrigger = {
        itemId: item.id,
        materialCode: item.material_code,
        materialName: item.material_name,
        currentStock: item.current_stock,
        reorderPoint: item.reorder_point,
        reorderQuantity: item.max_stock_level - item.current_stock,
        supplier: item.supplier,
        leadTimeDays: item.lead_time_days,
        triggeredAt: new Date().toISOString()
      };
      
      reorderTriggers.push(reorderTrigger);
      
      // Crear alerta de reorder
      await createReorderAlert(supabaseUrl, serviceKey, reorderTrigger);
    }
  }
  
  return {
    lowStockItemsFound: lowStockItems.length,
    reorderTriggersCreated: reorderTriggers.length,
    reorderTriggers,
    timestamp: new Date().toISOString()
  };
}

// Función de estado de sincronización
async function getSyncStatus(supabaseUrl: string, serviceKey: string) {
  // Obtener estadísticas de sincronización
  const syncLogsResponse = await fetch(`${supabaseUrl}/rest/v1/sync_logs?order=started_at.desc&limit=10`, {
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey
    }
  });
  
  const syncLogs = await syncLogsResponse.json();
  
  // Calcular estadísticas
  const stats = calculateSyncStatistics(syncLogs);
  
  return {
    lastSync: syncLogs[0] || null,
    statistics: stats,
    recentSyncs: syncLogs.slice(0, 5),
    timestamp: new Date().toISOString()
  };
}

// Funciones auxiliares
async function getMESItems(mesSource: any) {
  // Implementar obtención de items desde sistema MES
  return [];
}

async function getLocalInventoryItems(supabaseUrl: string, serviceKey: string) {
  const response = await fetch(`${supabaseUrl}/rest/v1/inventory_items?select=*`, {
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey
    }
  });
  return await response.json();
}

function compareInventory(mesItems: any[], localItems: any[]) {
  // Implementar comparación de inventarios
  return [];
}

async function reconcileInventoryItems(supabaseUrl: string, serviceKey: string, differences: any[]) {
  // Implementar reconciliación
  return [];
}

async function logSyncOperation(supabaseUrl: string, serviceKey: string, operationData: any) {
  const response = await fetch(`${supabaseUrl}/rest/v1/sync_logs`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      integration_id: 'inventory-sync',
      operation: operationData.type,
      status: 'success',
      records_processed: operationData.itemsProcessed || operationData.changesProcessed,
      records_success: operationData.itemsReconciled || operationData.changesApplied,
      started_at: operationData.timestamp,
      completed_at: new Date().toISOString(),
      created_at: new Date().toISOString()
    })
  });
}

async function getLastSyncTimestamp(supabaseUrl: string, serviceKey: string) {
  // Obtener último timestamp de sincronización
  return new Date(Date.now() - 3600000).toISOString(); // 1 hora atrás como default
}

async function getIncrementalChanges(mesSource: any, lastSyncTimestamp: string) {
  // Obtener cambios incrementales
  return [];
}

async function applyIncrementalChanges(supabaseUrl: string, serviceKey: string, changes: any[]) {
  // Aplicar cambios incrementales
  return [];
}

async function updateLastSyncTimestamp(supabaseUrl: string, serviceKey: string, timestamp: string) {
  // Actualizar timestamp de última sincronización
}

function calculateSyncStatistics(syncLogs: any[]) {
  return {
    totalSyncs: syncLogs.length,
    successRate: 0, // Calcular porcentaje de éxito
    averageRecordsPerSync: 0, // Calcular promedio
  };
}

async function checkMovementExists(supabaseUrl: string, serviceKey: string, movementId: string) {
  // Verificar si movimiento existe
  return false;
}

async function updateItemStock(supabaseUrl: string, serviceKey: string, movement: any) {
  // Actualizar stock del item basado en movimiento
}

async function reconcileStockMismatch(supabaseUrl: string, serviceKey: string, itemId: string, localStock: number, mesStock: number) {
  // Reconciliar diferencias de stock
  return { itemId, localStock, mesStock, action: 'updated' };
}

async function reconcileMissingItem(supabaseUrl: string, serviceKey: string, mesItem: any) {
  // Reconciliar items faltantes
  return { action: 'created', item: mesItem };
}

async function reconcileDuplicateItem(supabaseUrl: string, serviceKey: string, duplicateItems: any[]) {
  // Reconciliar items duplicados
  return { action: 'merged', items: duplicateItems };
}

async function getLowStockItems(supabaseUrl: string, serviceKey: string) {
  const response = await fetch(`${supabaseUrl}/rest/v1/inventory_items?current_stock=lte.reorder_point`, {
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey
    }
  });
  return await response.json();
}

async function createReorderAlert(supabaseUrl: string, serviceKey: string, reorderTrigger: any) {
  const alert = {
    type: 'inventory',
    severity: 'medium',
    title: `Reorder Triggered: ${reorderTrigger.materialCode}`,
    message: `Item ${reorderTrigger.materialName} has reached reorder point (${reorderTrigger.currentStock} <= ${reorderTrigger.reorderPoint})`,
    source_id: reorderTrigger.itemId,
    source_type: 'inventory',
    metadata: JSON.stringify(reorderTrigger),
    created_at: new Date().toISOString()
  };
  
  await fetch(`${supabaseUrl}/rest/v1/alerts`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(alert)
  });
}