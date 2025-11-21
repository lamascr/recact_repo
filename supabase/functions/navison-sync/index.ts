// Edge Function: navison-sync
// Sincronización bidireccional completa con Microsoft Dynamics NAV/Business Central
// Incluye: OAuth 2.0, reintentos, validación, manejo de errores robusto

interface NavisionConfig {
  apiUrl: string;
  tenantId: string;
  clientId: string;
  clientSecret: string;
  enabled: boolean;
}

interface SyncResult {
  recordsProcessed: number;
  recordsSuccess: number;
  recordsFailed: number;
  errors: Array<{ record: string; error: string }>;
  warnings: Array<string>;
}

interface ValveProduct {
  id: string;
  sku: string;
  name: string;
  category_id: string;
  unit_price: number;
  stock_current: number;
  stock_minimum: number;
  updated_at: string;
}

Deno.serve(async (req) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Max-Age': '86400',
  };

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';

  try {
    // Obtener configuración de Navision
    const config = await loadNavisionConfig(supabaseUrl, supabaseKey);
    
    if (!config.enabled) {
      return createResponse({ 
        success: false, 
        message: 'Integración con Navision no está habilitada' 
      }, corsHeaders, 200);
    }

    // Validar configuración completa
    const configValidation = validateConfig(config);
    if (!configValidation.valid) {
      return createResponse({ 
        success: false, 
        message: `Configuración incompleta: ${configValidation.errors.join(', ')}` 
      }, corsHeaders, 400);
    }

    // Obtener parámetros de sincronización
    const { 
      direction = 'both', 
      entity_type = 'items',
      force = false,
      batch_size = 50 
    } = await req.json();

    const syncStarted = new Date().toISOString();
    let result: SyncResult = {
      recordsProcessed: 0,
      recordsSuccess: 0,
      recordsFailed: 0,
      errors: [],
      warnings: []
    };

    try {
      // Obtener token de acceso OAuth 2.0
      const accessToken = await getNavisionAccessToken(config);
      
      // Ejecutar sincronización según dirección
      if (direction === 'to_navison' || direction === 'both') {
        const toNavisionResult = await syncToNavision(
          config, 
          accessToken, 
          supabaseUrl, 
          supabaseKey,
          entity_type,
          batch_size
        );
        mergeResults(result, toNavisionResult);
      }

      if (direction === 'from_navison' || direction === 'both') {
        const fromNavisionResult = await syncFromNavision(
          config, 
          accessToken, 
          supabaseUrl, 
          supabaseKey,
          entity_type,
          force,
          batch_size
        );
        mergeResults(result, fromNavisionResult);
      }

    } catch (error: any) {
      result.errors.push({ 
        record: 'sync_process', 
        error: error.message 
      });
      result.recordsFailed = result.recordsProcessed - result.recordsSuccess;
    }

    const syncCompleted = new Date().toISOString();

    // Registrar en log de sincronización
    await logSyncOperation(
      supabaseUrl,
      supabaseKey,
      entity_type,
      direction,
      result,
      syncStarted,
      syncCompleted
    );

    return createResponse({
      success: result.recordsFailed === 0,
      data: {
        records_processed: result.recordsProcessed,
        records_success: result.recordsSuccess,
        records_failed: result.recordsFailed,
        sync_type: entity_type,
        direction,
        started_at: syncStarted,
        completed_at: syncCompleted,
        duration_ms: new Date(syncCompleted).getTime() - new Date(syncStarted).getTime(),
        errors: result.errors,
        warnings: result.warnings
      },
      message: result.recordsFailed === 0 
        ? 'Sincronización completada exitosamente' 
        : `Sincronización completada con ${result.recordsFailed} errores`,
    }, corsHeaders, 200);

  } catch (error: any) {
    console.error('Error crítico en sincronización:', error);
    return createResponse({
      error: {
        code: 'SYNC_ERROR',
        message: error.message,
        stack: error.stack
      },
    }, corsHeaders, 500);
  }
});

// ============================================================================
// FUNCIONES AUXILIARES
// ============================================================================

async function loadNavisionConfig(
  supabaseUrl: string, 
  supabaseKey: string
): Promise<NavisionConfig> {
  const configRes = await fetch(
    `${supabaseUrl}/rest/v1/system_config?config_key=in.(navision_api_url,navision_enabled,navision_tenant_id,navision_client_id,navision_client_secret)&select=*`,
    {
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
      },
    }
  );

  if (!configRes.ok) {
    throw new Error(`Error al cargar configuración: ${configRes.statusText}`);
  }

  const configs = await configRes.json();
  
  return {
    apiUrl: configs.find((c: any) => c.config_key === 'navision_api_url')?.config_value || '',
    tenantId: configs.find((c: any) => c.config_key === 'navision_tenant_id')?.config_value || '',
    clientId: configs.find((c: any) => c.config_key === 'navision_client_id')?.config_value || '',
    clientSecret: configs.find((c: any) => c.config_key === 'navision_client_secret')?.config_value || '',
    enabled: configs.find((c: any) => c.config_key === 'navision_enabled')?.config_value === 'true' || 
             configs.find((c: any) => c.config_key === 'navision_enabled')?.config_value === true,
  };
}

function validateConfig(config: NavisionConfig): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  if (!config.apiUrl) errors.push('URL de API no configurada');
  if (!config.tenantId) errors.push('Tenant ID no configurado');
  if (!config.clientId) errors.push('Client ID no configurado');
  if (!config.clientSecret) errors.push('Client Secret no configurado');
  
  return {
    valid: errors.length === 0,
    errors
  };
}

async function getNavisionAccessToken(config: NavisionConfig): Promise<string> {
  const maxRetries = 3;
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      // OAuth 2.0 Client Credentials Flow
      const tokenUrl = `https://login.microsoftonline.com/${config.tenantId}/oauth2/v2.0/token`;
      
      const body = new URLSearchParams({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        scope: `${config.apiUrl}/.default`,
        grant_type: 'client_credentials'
      });

      const response = await fetch(tokenUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body.toString()
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`OAuth error: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      return data.access_token;

    } catch (error: any) {
      lastError = error;
      console.error(`Intento ${attempt}/${maxRetries} falló:`, error.message);
      
      if (attempt < maxRetries) {
        // Espera exponencial: 1s, 2s, 4s
        await sleep(Math.pow(2, attempt - 1) * 1000);
      }
    }
  }

  throw new Error(`No se pudo obtener token de acceso después de ${maxRetries} intentos: ${lastError?.message}`);
}

async function syncToNavision(
  config: NavisionConfig,
  accessToken: string,
  supabaseUrl: string,
  supabaseKey: string,
  entityType: string,
  batchSize: number
): Promise<SyncResult> {
  const result: SyncResult = {
    recordsProcessed: 0,
    recordsSuccess: 0,
    recordsFailed: 0,
    errors: [],
    warnings: []
  };

  try {
    // Obtener productos que necesitan sincronización
    const productsRes = await fetch(
      `${supabaseUrl}/rest/v1/products?select=*&order=updated_at.desc&limit=${batchSize}`,
      {
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
        },
      }
    );

    if (!productsRes.ok) {
      throw new Error(`Error al obtener productos: ${productsRes.statusText}`);
    }

    const products: ValveProduct[] = await productsRes.json();
    
    if (products.length === 0) {
      result.warnings.push('No hay productos para sincronizar a Navision');
      return result;
    }

    // Procesar productos en lotes
    for (const product of products) {
      result.recordsProcessed++;

      try {
        // Validar producto antes de enviar
        const validation = validateProduct(product);
        if (!validation.valid) {
          result.recordsFailed++;
          result.errors.push({
            record: product.sku,
            error: `Validación fallida: ${validation.errors.join(', ')}`
          });
          continue;
        }

        // Enviar a Navision con reintentos
        await sendProductToNavision(config, accessToken, product);
        result.recordsSuccess++;

        // Marcar como sincronizado
        await updateSyncStatus(supabaseUrl, supabaseKey, product.id, 'synced');

      } catch (error: any) {
        result.recordsFailed++;
        result.errors.push({
          record: product.sku,
          error: error.message
        });
        
        // Marcar como error
        await updateSyncStatus(supabaseUrl, supabaseKey, product.id, 'error', error.message);
      }
    }

  } catch (error: any) {
    result.errors.push({
      record: 'sync_to_navision',
      error: error.message
    });
  }

  return result;
}

async function syncFromNavision(
  config: NavisionConfig,
  accessToken: string,
  supabaseUrl: string,
  supabaseKey: string,
  entityType: string,
  force: boolean,
  batchSize: number
): Promise<SyncResult> {
  const result: SyncResult = {
    recordsProcessed: 0,
    recordsSuccess: 0,
    recordsFailed: 0,
    errors: [],
    warnings: []
  };

  try {
    // Obtener última fecha de sincronización
    const lastSync = force ? null : await getLastSyncDate(supabaseUrl, supabaseKey, 'from_navision');
    
    // Construir filtro de fecha si aplica
    const dateFilter = lastSync ? `&$filter=LastModifiedDateTime gt ${lastSync}` : '';
    
    // Obtener items desde Navision
    const navisionUrl = `${config.apiUrl}/api/v2.0/companies/items?$top=${batchSize}${dateFilter}`;
    
    const navisionRes = await fetchWithRetry(navisionUrl, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Accept': 'application/json'
      }
    }, 3);

    if (!navisionRes.ok) {
      throw new Error(`Error al obtener datos de Navision: ${navisionRes.statusText}`);
    }

    const navisionData = await navisionRes.json();
    const items = navisionData.value || [];

    if (items.length === 0) {
      result.warnings.push('No hay datos nuevos en Navision para sincronizar');
      return result;
    }

    // Procesar items de Navision
    for (const item of items) {
      result.recordsProcessed++;

      try {
        // Transformar formato Navision a formato local
        const localProduct = transformNavisionToLocal(item);

        // Verificar si existe en base de datos local
        const existingRes = await fetch(
          `${supabaseUrl}/rest/v1/products?sku=eq.${localProduct.sku}&select=id,updated_at`,
          {
            headers: {
              'apikey': supabaseKey,
              'Authorization': `Bearer ${supabaseKey}`,
            },
          }
        );

        const existing = await existingRes.json();

        if (existing.length > 0) {
          // Actualizar producto existente (verificar conflictos)
          const conflict = detectConflict(existing[0], localProduct, item);
          
          if (conflict && !force) {
            result.warnings.push(`Conflicto detectado en SKU ${localProduct.sku}: ${conflict}`);
            continue;
          }

          await fetch(
            `${supabaseUrl}/rest/v1/products?id=eq.${existing[0].id}`,
            {
              method: 'PATCH',
              headers: {
                'apikey': supabaseKey,
                'Authorization': `Bearer ${supabaseKey}`,
                'Content-Type': 'application/json',
                'Prefer': 'return=minimal'
              },
              body: JSON.stringify({
                ...localProduct,
                navision_last_sync: new Date().toISOString()
              })
            }
          );
        } else {
          // Crear nuevo producto
          await fetch(
            `${supabaseUrl}/rest/v1/products`,
            {
              method: 'POST',
              headers: {
                'apikey': supabaseKey,
                'Authorization': `Bearer ${supabaseKey}`,
                'Content-Type': 'application/json',
                'Prefer': 'return=minimal'
              },
              body: JSON.stringify({
                ...localProduct,
                navision_last_sync: new Date().toISOString()
              })
            }
          );
        }

        result.recordsSuccess++;

      } catch (error: any) {
        result.recordsFailed++;
        result.errors.push({
          record: item.number || 'unknown',
          error: error.message
        });
      }
    }

  } catch (error: any) {
    result.errors.push({
      record: 'sync_from_navision',
      error: error.message
    });
  }

  return result;
}

function validateProduct(product: ValveProduct): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  if (!product.sku || product.sku.trim() === '') errors.push('SKU requerido');
  if (!product.name || product.name.trim() === '') errors.push('Nombre requerido');
  if (product.unit_price < 0) errors.push('Precio debe ser mayor o igual a 0');
  if (product.stock_current < 0) errors.push('Cantidad en stock debe ser mayor o igual a 0');
  
  return {
    valid: errors.length === 0,
    errors
  };
}

async function sendProductToNavision(
  config: NavisionConfig,
  accessToken: string,
  product: ValveProduct
): Promise<void> {
  const navisionItem = {
    number: product.sku,
    displayName: product.name,
    type: "Inventory",
    baseUnitOfMeasure: "PCS",
    unitPrice: product.unit_price,
    inventory: product.stock_current
  };

  const url = `${config.apiUrl}/api/v2.0/companies/items`;
  
  await fetchWithRetry(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify(navisionItem)
  }, 3);
}

function transformNavisionToLocal(navisionItem: any): Partial<ValveProduct> {
  return {
    sku: navisionItem.number,
    name: navisionItem.displayName,
    unit_price: parseFloat(navisionItem.unitPrice) || 0,
    stock_current: parseInt(navisionItem.inventory) || 0,
    updated_at: navisionItem.lastModifiedDateTime || new Date().toISOString()
  };
}

function detectConflict(
  localProduct: any,
  incomingProduct: any,
  navisionItem: any
): string | null {
  const localDate = new Date(localProduct.updated_at);
  const navisionDate = new Date(navisionItem.lastModifiedDateTime);
  
  // Si Navision es más reciente, no hay conflicto
  if (navisionDate >= localDate) {
    return null;
  }
  
  // Si local es más reciente, hay conflicto potencial
  return `Producto modificado localmente después de última actualización en Navision`;
}

async function updateSyncStatus(
  supabaseUrl: string,
  supabaseKey: string,
  productId: string,
  status: string,
  errorMsg?: string
): Promise<void> {
  await fetch(
    `${supabaseUrl}/rest/v1/products?id=eq.${productId}`,
    {
      method: 'PATCH',
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify({
        navision_sync_status: status,
        navision_sync_error: errorMsg || null,
        navision_last_sync: new Date().toISOString()
      })
    }
  );
}

async function getLastSyncDate(
  supabaseUrl: string,
  supabaseKey: string,
  direction: string
): Promise<string | null> {
  const res = await fetch(
    `${supabaseUrl}/rest/v1/navison_sync_log?direction=eq.${direction}&status=eq.success&order=completed_at.desc&limit=1&select=completed_at`,
    {
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
      },
    }
  );

  const logs = await res.json();
  return logs.length > 0 ? logs[0].completed_at : null;
}

async function logSyncOperation(
  supabaseUrl: string,
  supabaseKey: string,
  entityType: string,
  direction: string,
  result: SyncResult,
  startedAt: string,
  completedAt: string
): Promise<void> {
  const status = result.recordsFailed === 0 ? 'success' : 
                 result.recordsSuccess > 0 ? 'partial' : 'error';

  await fetch(`${supabaseUrl}/rest/v1/navison_sync_log`, {
    method: 'POST',
    headers: {
      'apikey': supabaseKey,
      'Authorization': `Bearer ${supabaseKey}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=minimal',
    },
    body: JSON.stringify({
      sync_type: entityType,
      direction,
      status,
      records_processed: result.recordsProcessed,
      records_success: result.recordsSuccess,
      records_failed: result.recordsFailed,
      error_details: result.errors.length > 0 ? JSON.stringify(result.errors) : null,
      warnings: result.warnings.length > 0 ? JSON.stringify(result.warnings) : null,
      started_at: startedAt,
      completed_at: completedAt,
    }),
  });
}

async function fetchWithRetry(
  url: string,
  options: RequestInit,
  maxRetries: number
): Promise<Response> {
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, options);
      
      // Reintentar en errores 5xx o 429 (rate limit)
      if (response.status >= 500 || response.status === 429) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      return response;

    } catch (error: any) {
      lastError = error;
      console.error(`Intento ${attempt}/${maxRetries} falló para ${url}:`, error.message);
      
      if (attempt < maxRetries) {
        // Espera exponencial con jitter
        const delay = Math.pow(2, attempt - 1) * 1000 + Math.random() * 1000;
        await sleep(delay);
      }
    }
  }

  throw new Error(`Request falló después de ${maxRetries} intentos: ${lastError?.message}`);
}

function mergeResults(target: SyncResult, source: SyncResult): void {
  target.recordsProcessed += source.recordsProcessed;
  target.recordsSuccess += source.recordsSuccess;
  target.recordsFailed += source.recordsFailed;
  target.errors.push(...source.errors);
  target.warnings.push(...source.warnings);
}

function createResponse(data: any, corsHeaders: any, status: number): Response {
  return new Response(JSON.stringify(data), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    status,
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
