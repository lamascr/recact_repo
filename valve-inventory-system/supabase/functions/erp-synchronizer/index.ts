// ERP Synchronizer Edge Function - Sincronización avanzada con sistemas ERP
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Max-Age': '86400',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { action, erp_system, data, sync_type } = await req.json();

    console.log(`ERP Sync request: ${action} for ${erp_system}`);

    switch (action) {
      case 'sync_products':
        return await syncProducts(erp_system, sync_type);
      case 'sync_inventory':
        return await syncInventory(erp_system, sync_type);
      case 'sync_orders':
        return await syncOrders(erp_system, sync_type);
      case 'sync_suppliers':
        return await syncSuppliers(erp_system, sync_type);
      case 'test_connection':
        return await testERPConnection(erp_system);
      case 'get_sync_status':
        return await getSyncStatus(erp_system);
      case 'configure_sync':
        return await configureSync(erp_system, data);
      default:
        return new Response(JSON.stringify({
          error: { code: 'INVALID_ACTION', message: 'Invalid sync action' }
        }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }

  } catch (error) {
    console.error('ERP Synchronizer error:', error);
    return new Response(JSON.stringify({
      error: {
        code: 'SYNC_ERROR',
        message: 'ERP synchronization failed',
        details: error.message
      }
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

async function syncProducts(erpSystem: string, syncType: 'full' | 'incremental' | 'delta') {
  console.log(`Starting ${syncType} product sync with ${erpSystem}`);

  try {
    const erpConfig = await getERPConfiguration(erpSystem);
    if (!erpConfig) {
      throw new Error(`ERP configuration not found for ${erpSystem}`);
    }

    let syncResults;
    switch (erpSystem.toLowerCase()) {
      case 'sap':
        syncResults = await syncWithSAP(erpConfig, syncType, 'products');
        break;
      case 'oracle':
        syncResults = await syncWithOracle(erpConfig, syncType, 'products');
        break;
      case 'dynamics365':
        syncResults = await syncWithDynamics365(erpConfig, syncType, 'products');
        break;
      case 'generic':
        syncResults = await syncWithGenericDB(erpConfig, syncType, 'products');
        break;
      default:
        throw new Error(`Unsupported ERP system: ${erpSystem}`);
    }

    // Log sync results
    await logSyncOperation('products', erpSystem, syncType, syncResults);

    return new Response(JSON.stringify({
      message: 'Products sync completed',
      erp_system: erpSystem,
      sync_type: syncType,
      results: syncResults,
      timestamp: new Date().toISOString()
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error(`Product sync failed for ${erpSystem}:`, error);
    throw error;
  }
}

async function syncInventory(erpSystem: string, syncType: 'full' | 'incremental' | 'delta') {
  console.log(`Starting ${syncType} inventory sync with ${erpSystem}`);

  try {
    const erpConfig = await getERPConfiguration(erpSystem);
    let syncResults;

    switch (erpSystem.toLowerCase()) {
      case 'sap':
        syncResults = await syncWithSAP(erpConfig, syncType, 'inventory');
        break;
      case 'oracle':
        syncResults = await syncWithOracle(erpConfig, syncType, 'inventory');
        break;
      case 'dynamics365':
        syncResults = await syncWithDynamics365(erpConfig, syncType, 'inventory');
        break;
      case 'generic':
        syncResults = await syncWithGenericDB(erpConfig, syncType, 'inventory');
        break;
      default:
        throw new Error(`Unsupported ERP system: ${erpSystem}`);
    }

    await logSyncOperation('inventory', erpSystem, syncType, syncResults);

    return new Response(JSON.stringify({
      message: 'Inventory sync completed',
      erp_system: erpSystem,
      sync_type: syncType,
      results: syncResults,
      timestamp: new Date().toISOString()
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error(`Inventory sync failed for ${erpSystem}:`, error);
    throw error;
  }
}

async function syncOrders(erpSystem: string, syncType: 'full' | 'incremental' | 'delta') {
  console.log(`Starting ${syncType} orders sync with ${erpSystem}`);

  try {
    const erpConfig = await getERPConfiguration(erpSystem);
    let syncResults;

    switch (erpSystem.toLowerCase()) {
      case 'sap':
        syncResults = await syncWithSAP(erpConfig, syncType, 'orders');
        break;
      case 'oracle':
        syncResults = await syncWithOracle(erpConfig, syncType, 'orders');
        break;
      case 'dynamics365':
        syncResults = await syncWithDynamics365(erpConfig, syncType, 'orders');
        break;
      case 'generic':
        syncResults = await syncWithGenericDB(erpConfig, syncType, 'orders');
        break;
      default:
        throw new Error(`Unsupported ERP system: ${erpSystem}`);
    }

    await logSyncOperation('orders', erpSystem, syncType, syncResults);

    return new Response(JSON.stringify({
      message: 'Orders sync completed',
      erp_system: erpSystem,
      sync_type: syncType,
      results: syncResults,
      timestamp: new Date().toISOString()
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error(`Orders sync failed for ${erpSystem}:`, error);
    throw error;
  }
}

async function syncSuppliers(erpSystem: string, syncType: 'full' | 'incremental' | 'delta') {
  console.log(`Starting ${syncType} suppliers sync with ${erpSystem}`);

  try {
    const erpConfig = await getERPConfiguration(erpSystem);
    let syncResults;

    switch (erpSystem.toLowerCase()) {
      case 'sap':
        syncResults = await syncWithSAP(erpConfig, syncType, 'suppliers');
        break;
      case 'oracle':
        syncResults = await syncWithOracle(erpConfig, syncType, 'suppliers');
        break;
      case 'dynamics365':
        syncResults = await syncWithDynamics365(erpConfig, syncType, 'suppliers');
        break;
      case 'generic':
        syncResults = await syncWithGenericDB(erpConfig, syncType, 'suppliers');
        break;
      default:
        throw new Error(`Unsupported ERP system: ${erpSystem}`);
    }

    await logSyncOperation('suppliers', erpSystem, syncType, syncResults);

    return new Response(JSON.stringify({
      message: 'Suppliers sync completed',
      erp_system: erpSystem,
      sync_type: syncType,
      results: syncResults,
      timestamp: new Date().toISOString()
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error(`Suppliers sync failed for ${erpSystem}:`, error);
    throw error;
  }
}

async function syncWithSAP(config: any, syncType: string, dataType: string) {
  console.log(`Syncing ${dataType} with SAP S/4HANA using OData`);

  // Simular conexión SAP OData
  const sapHeaders = {
    'Authorization': `Basic ${btoa(config.username + ':' + config.password)}`,
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'X-CSRF-Token': 'fetch'
  };

  try {
    // Obtener CSRF token
    const csrfResponse = await fetch(`${config.endpoint}/sap/opu/odata/sap/API_BUSINESS_PARTNER/A_BusinessPartner`, {
      method: 'GET',
      headers: sapHeaders
    });

    const csrfToken = csrfResponse.headers.get('x-csrf-token');
    if (csrfToken) {
      sapHeaders['X-CSRF-Token'] = csrfToken;
    }

    let syncResults = {
      source: 'SAP S/4HANA',
      endpoint: config.endpoint,
      sync_type: syncType,
      data_type: dataType,
      records_processed: 0,
      records_created: 0,
      records_updated: 0,
      records_failed: 0,
      errors: [],
      sync_time: new Date().toISOString()
    };

    // Simular datos según el tipo
    switch (dataType) {
      case 'products':
        // Simular productos desde SAP
        const sapProducts = await simulateSAPProducts();
        syncResults.records_processed = sapProducts.length;
        for (const product of sapProducts) {
          try {
            await upsertProduct(product, 'sap');
            syncResults.records_updated++;
          } catch (error) {
            syncResults.records_failed++;
            syncResults.errors.push({ record: product.sku, error: error.message });
          }
        }
        break;

      case 'inventory':
        const sapInventory = await simulateSAPInventory();
        syncResults.records_processed = sapInventory.length;
        for (const item of sapInventory) {
          try {
            await upsertInventory(item, 'sap');
            syncResults.records_updated++;
          } catch (error) {
            syncResults.records_failed++;
            syncResults.errors.push({ record: item.product_id, error: error.message });
          }
        }
        break;

      case 'orders':
        const sapOrders = await simulateSAPOrders();
        syncResults.records_processed = sapOrders.length;
        for (const order of sapOrders) {
          try {
            await upsertOrder(order, 'sap');
            syncResults.records_created++;
          } catch (error) {
            syncResults.records_failed++;
            syncResults.errors.push({ record: order.order_number, error: error.message });
          }
        }
        break;
    }

    return syncResults;

  } catch (error) {
    console.error('SAP sync error:', error);
    throw new Error(`SAP sync failed: ${error.message}`);
  }
}

async function syncWithOracle(config: any, syncType: string, dataType: string) {
  console.log(`Syncing ${dataType} with Oracle E-Business Suite`);

  const oracleHeaders = {
    'Authorization': `Bearer ${config.access_token}`,
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  };

  try {
    let syncResults = {
      source: 'Oracle EBS',
      endpoint: config.endpoint,
      sync_type: syncType,
      data_type: dataType,
      records_processed: 0,
      records_created: 0,
      records_updated: 0,
      records_failed: 0,
      errors: [],
      sync_time: new Date().toISOString()
    };

    // Simular datos desde Oracle
    switch (dataType) {
      case 'products':
        const oracleProducts = await simulateOracleProducts();
        syncResults.records_processed = oracleProducts.length;
        for (const product of oracleProducts) {
          try {
            await upsertProduct(product, 'oracle');
            syncResults.records_updated++;
          } catch (error) {
            syncResults.records_failed++;
            syncResults.errors.push({ record: product.sku, error: error.message });
          }
        }
        break;

      case 'inventory':
        const oracleInventory = await simulateOracleInventory();
        syncResults.records_processed = oracleInventory.length;
        for (const item of oracleInventory) {
          try {
            await upsertInventory(item, 'oracle');
            syncResults.records_updated++;
          } catch (error) {
            syncResults.records_failed++;
            syncResults.errors.push({ record: item.product_id, error: error.message });
          }
        }
        break;
    }

    return syncResults;

  } catch (error) {
    console.error('Oracle sync error:', error);
    throw new Error(`Oracle sync failed: ${error.message}`);
  }
}

async function syncWithDynamics365(config: any, syncType: string, dataType: string) {
  console.log(`Syncing ${dataType} with Microsoft Dynamics 365`);

  const dynamicsHeaders = {
    'Authorization': `Bearer ${config.access_token}`,
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'OData-MaxVersion': '4.0',
    'OData-Version': '4.0'
  };

  try {
    let syncResults = {
      source: 'Microsoft Dynamics 365',
      endpoint: config.endpoint,
      sync_type: syncType,
      data_type: dataType,
      records_processed: 0,
      records_created: 0,
      records_updated: 0,
      records_failed: 0,
      errors: [],
      sync_time: new Date().toISOString()
    };

    // Simular datos desde Dynamics 365
    switch (dataType) {
      case 'products':
        const dynamicsProducts = await simulateDynamicsProducts();
        syncResults.records_processed = dynamicsProducts.length;
        for (const product of dynamicsProducts) {
          try {
            await upsertProduct(product, 'dynamics365');
            syncResults.records_updated++;
          } catch (error) {
            syncResults.records_failed++;
            syncResults.errors.push({ record: product.sku, error: error.message });
          }
        }
        break;

      case 'orders':
        const dynamicsOrders = await simulateDynamicsOrders();
        syncResults.records_processed = dynamicsOrders.length;
        for (const order of dynamicsOrders) {
          try {
            await upsertOrder(order, 'dynamics365');
            syncResults.records_created++;
          } catch (error) {
            syncResults.records_failed++;
            syncResults.errors.push({ record: order.order_number, error: error.message });
          }
        }
        break;
    }

    return syncResults;

  } catch (error) {
    console.error('Dynamics 365 sync error:', error);
    throw new Error(`Dynamics 365 sync failed: ${error.message}`);
  }
}

async function syncWithGenericDB(config: any, syncType: string, dataType: string) {
  console.log(`Syncing ${dataType} with generic database`);

  try {
    let syncResults = {
      source: 'Generic Database',
      endpoint: config.connection_string,
      sync_type: syncType,
      data_type: dataType,
      records_processed: 0,
      records_created: 0,
      records_updated: 0,
      records_failed: 0,
      errors: [],
      sync_time: new Date().toISOString()
    };

    // Simular datos desde base de datos genérica
    switch (dataType) {
      case 'products':
        const genericProducts = await simulateGenericProducts();
        syncResults.records_processed = genericProducts.length;
        for (const product of genericProducts) {
          try {
            await upsertProduct(product, 'generic');
            syncResults.records_updated++;
          } catch (error) {
            syncResults.records_failed++;
            syncResults.errors.push({ record: product.sku, error: error.message });
          }
        }
        break;

      case 'suppliers':
        const genericSuppliers = await simulateGenericSuppliers();
        syncResults.records_processed = genericSuppliers.length;
        for (const supplier of genericSuppliers) {
          try {
            await upsertSupplier(supplier, 'generic');
            syncResults.records_updated++;
          } catch (error) {
            syncResults.records_failed++;
            syncResults.errors.push({ record: supplier.code, error: error.message });
          }
        }
        break;
    }

    return syncResults;

  } catch (error) {
    console.error('Generic DB sync error:', error);
    throw new Error(`Generic DB sync failed: ${error.message}`);
  }
}

async function testERPConnection(erpSystem: string) {
  console.log(`Testing connection to ${erpSystem}`);

  const config = await getERPConfiguration(erpSystem);
  if (!config) {
    return new Response(JSON.stringify({
      error: { code: 'CONFIG_NOT_FOUND', message: `Configuration not found for ${erpSystem}` }
    }), {
      status: 404,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  try {
    let testResult;
    switch (erpSystem.toLowerCase()) {
      case 'sap':
        testResult = await testSAPConnection(config);
        break;
      case 'oracle':
        testResult = await testOracleConnection(config);
        break;
      case 'dynamics365':
        testResult = await testDynamicsConnection(config);
        break;
      case 'generic':
        testResult = await testGenericDBConnection(config);
        break;
      default:
        throw new Error(`Unsupported ERP system: ${erpSystem}`);
    }

    return new Response(JSON.stringify({
      message: 'Connection test completed',
      erp_system: erpSystem,
      test_result: testResult,
      timestamp: new Date().toISOString()
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error(`Connection test failed for ${erpSystem}:`, error);
    return new Response(JSON.stringify({
      error: {
        code: 'CONNECTION_TEST_FAILED',
        message: `Connection test failed: ${error.message}`,
        erp_system: erpSystem
      }
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
}

async function getSyncStatus(erpSystem: string) {
  // Simular estado de sincronización
  return new Response(JSON.stringify({
    erp_system: erpSystem,
    status: 'connected',
    last_sync: '2024-11-02T21:00:00Z',
    next_scheduled_sync: '2024-11-03T02:00:00Z',
    sync_history: [
      {
        timestamp: '2024-11-02T21:00:00Z',
        type: 'full',
        entity: 'products',
        status: 'completed',
        records_processed: 1250
      },
      {
        timestamp: '2024-11-02T20:30:00Z',
        type: 'incremental',
        entity: 'inventory',
        status: 'completed',
        records_processed: 45
      }
    ],
    connection_health: {
      status: 'healthy',
      response_time: 150,
      last_error: null
    }
  }), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

async function configureSync(erpSystem: string, config: any) {
  // Simular configuración de sincronización
  const updatedConfig = {
    erp_system: erpSystem,
    ...config,
    updated_at: new Date().toISOString()
  };

  // En producción, actualizar en erp_connections table
  console.log('ERP sync configured:', updatedConfig);

  return new Response(JSON.stringify({
    message: 'ERP sync configuration updated',
    erp_system: erpSystem,
    configuration: updatedConfig
  }), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

// Funciones auxiliares
async function getERPConfiguration(erpSystem: string) {
  // Simular configuración ERP desde base de datos
  const configurations = {
    'sap': {
      endpoint: 'https://sap.company.com/odata/v2',
      username: 'api_user',
      password: 'encrypted_password',
      client: '100',
      system_number: '00',
      timeout: 30000
    },
    'oracle': {
      endpoint: 'https://oracle.company.com/fscmRestApi',
      access_token: 'encrypted_token',
      refresh_token: 'encrypted_refresh',
      organization_id: '300000002'
    },
    'dynamics365': {
      endpoint: 'https://org.crm.dynamics.com/api/data/v9.2',
      access_token: 'encrypted_token',
      organization_id: '00000000-0000-0000-0000-000000000000',
      environment: 'production'
    },
    'generic': {
      connection_string: 'postgresql://user:pass@db.company.com/erp',
      schema: 'public',
      timeout: 30000
    }
  };

  return configurations[erpSystem.toLowerCase() as keyof typeof configurations];
}

async function logSyncOperation(entity: string, erpSystem: string, syncType: string, results: any) {
  // En producción, insertar en sync_logs table
  console.log('Sync operation logged:', {
    entity,
    erp_system: erpSystem,
    sync_type: syncType,
    results_summary: {
      records_processed: results.records_processed,
      records_created: results.records_created,
      records_updated: results.records_updated,
      records_failed: results.records_failed
    },
    timestamp: new Date().toISOString()
  });
}

// Funciones de simulación de datos
async function simulateSAPProducts() {
  return [
    {
      sku: 'SAP001',
      name: 'Valvula Compuerta SAP 2"',
      category: 'gate-valves',
      price: 250.00,
      supplier_id: '100001'
    }
  ];
}

async function simulateSAPInventory() {
  return [
    {
      product_id: 'SAP001',
      location: 'PL01',
      quantity: 45,
      unit: 'EA'
    }
  ];
}

async function simulateSAPOrders() {
  return [
    {
      order_number: 'SO4500001234',
      customer_id: '100001',
      status: 'Open',
      total_amount: 2500.00
    }
  ];
}

async function simulateOracleProducts() {
  return [
    {
      sku: 'ORC001',
      name: 'Valvula Globo Oracle 1.5"',
      category: 'globe-valves',
      price: 180.00
    }
  ];
}

async function simulateOracleInventory() {
  return [
    {
      product_id: 'ORC001',
      organization_id: '300000002',
      on_hand: 23,
      transaction_uom: 'Ea'
    }
  ];
}

async function simulateDynamicsProducts() {
  return [
    {
      sku: 'DYN001',
      name: 'Válvula Bola Dynamics 3"',
      category: 'ball-valves',
      price: 320.00
    }
  ];
}

async function simulateDynamicsOrders() {
  return [
    {
      order_number: 'SO-2024-001234',
      customer_id: '00000000-0000-0000-0000-000000000001',
      status: 'Submitted',
      total_amount: 320.00
    }
  ];
}

async function simulateGenericProducts() {
  return [
    {
      sku: 'GEN001',
      name: 'Válvula Check Genérica 4"',
      category: 'check-valves',
      price: 180.00
    }
  ];
}

async function simulateGenericSuppliers() {
  return [
    {
      code: 'SUP001',
      name: 'Proveedor Genérico S.A.',
      email: 'contacto@generic.com'
    }
  ];
}

// Funciones de conexión de prueba
async function testSAPConnection(config: any) {
  const response = await fetch(`${config.endpoint}/sap/opu/odata/sap/API_BUSINESS_PARTNER/A_BusinessPartner/$metadata`, {
    headers: {
      'Authorization': `Basic ${btoa(config.username + ':' + config.password)}`
    }
  });
  
  return {
    status: response.status === 200 ? 'success' : 'failed',
    response_code: response.status,
    endpoint: config.endpoint
  };
}

async function testOracleConnection(config: any) {
  const response = await fetch(`${config.endpoint}/resources/latest/suppliers`, {
    headers: {
      'Authorization': `Bearer ${config.access_token}`
    }
  });
  
  return {
    status: response.status === 200 ? 'success' : 'failed',
    response_code: response.status,
    endpoint: config.endpoint
  };
}

async function testDynamicsConnection(config: any) {
  const response = await fetch(`${config.endpoint}/WhoAmI`, {
    headers: {
      'Authorization': `Bearer ${config.access_token}`
    }
  });
  
  return {
    status: response.status === 200 ? 'success' : 'failed',
    response_code: response.status,
    endpoint: config.endpoint
  };
}

async function testGenericDBConnection(config: any) {
  // Simular prueba de conexión de base de datos
  return {
    status: 'success',
    response_code: 200,
    endpoint: config.connection_string
  };
}

// Funciones de upsert simuladas
async function upsertProduct(product: any, source: string) {
  // En producción, hacer upsert en productos table
  console.log(`Upserting product ${product.sku} from ${source}`);
}

async function upsertInventory(item: any, source: string) {
  // En producción, hacer upsert en inventory table
  console.log(`Upserting inventory ${item.product_id} from ${source}`);
}

async function upsertOrder(order: any, source: string) {
  // En producción, hacer upsert en orders table
  console.log(`Upserting order ${order.order_number} from ${source}`);
}

async function upsertSupplier(supplier: any, source: string) {
  // En producción, hacer upsert en suppliers table
  console.log(`Upserting supplier ${supplier.code} from ${source}`);
}