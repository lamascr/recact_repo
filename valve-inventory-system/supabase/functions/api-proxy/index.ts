// API Proxy Edge Function - Gestión completa de API REST
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-api-key',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
  'Access-Control-Max-Age': '86400',
  'Access-Control-Allow-Credentials': 'false'
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const path = url.pathname;
    const method = req.method;
    const headers = Object.fromEntries(req.headers.entries());

    // Rate limiting check
    const clientIp = req.headers.get('x-forwarded-for') || 'unknown';
    const apiKey = req.headers.get('x-api-key') || headers['authorization']?.replace('Bearer ', '');

    if (!apiKey) {
      return new Response(JSON.stringify({
        error: {
          code: 'MISSING_API_KEY',
          message: 'API key is required'
        }
      }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Validar API Key y permisos
    const validKey = await validateApiKey(apiKey, path, method);
    if (!validKey.valid) {
      return new Response(JSON.stringify({
        error: {
          code: 'INVALID_API_KEY',
          message: validKey.error || 'Invalid API key or insufficient permissions'
        }
      }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Rate limiting check
    const rateLimitOk = await checkRateLimit(clientIp, validKey.keyId);
    if (!rateLimitOk.allowed) {
      return new Response(JSON.stringify({
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: `Rate limit exceeded. Try again in ${Math.ceil(rateLimitOk.resetTime / 60)} minutes`,
          retry_after: rateLimitOk.resetTime
        }
      }), {
        status: 429,
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json',
          'Retry-After': rateLimitOk.resetTime.toString()
        }
      });
    }

    // Log API usage
    await logApiUsage(validKey.keyId, path, method, clientIp);

    // Route to appropriate handler
    let response;
    switch (true) {
      case path.startsWith('/api/v1/products'):
        response = await handleProducts(req, validKey);
        break;
      case path.startsWith('/api/v1/inventory'):
        response = await handleInventory(req, validKey);
        break;
      case path.startsWith('/api/v1/orders'):
        response = await handleOrders(req, validKey);
        break;
      case path.startsWith('/api/v1/categories'):
        response = await handleCategories(req, validKey);
        break;
      case path.startsWith('/api/v1/suppliers'):
        response = await handleSuppliers(req, validKey);
        break;
      case path.startsWith('/api/v1/analytics'):
        response = await handleAnalytics(req, validKey);
        break;
      case path.startsWith('/api/v1/users'):
        response = await handleUsers(req, validKey);
        break;
      default:
        response = { error: { code: 'NOT_FOUND', message: 'Endpoint not found' } };
    }

    // Add response headers
    response.headers = {
      ...corsHeaders,
      'Content-Type': 'application/json',
      'X-RateLimit-Limit': rateLimitOk.limit.toString(),
      'X-RateLimit-Remaining': rateLimitOk.remaining.toString(),
      'X-RateLimit-Reset': rateLimitOk.resetTime.toString()
    };

    return new Response(JSON.stringify(response.data || response), {
      status: response.status || 200,
      headers: response.headers
    });

  } catch (error) {
    console.error('API Proxy Error:', error);
    return new Response(JSON.stringify({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An internal server error occurred',
        details: error.message
      }
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

async function validateApiKey(apiKey: string, path: string, method: string) {
  // Simular validación de API Key desde base de datos
  // En producción, consultar api_keys table
  const keyPrefix = apiKey.substring(0, 12);
  
  if (!apiKey.startsWith('vk_live_') && !apiKey.startsWith('vk_test_')) {
    return { valid: false, error: 'Invalid API key format' };
  }

  // Simular consulta de base de datos
  const validKeys = {
    'vk_live_abc123': {
      id: 'key_1',
      permissions: ['products.read', 'inventory.read', 'orders.read', 'analytics.read'],
      rate_limit: 1000,
      status: 'active'
    },
    'vk_live_def456': {
      id: 'key_2',
      permissions: ['products.*', 'inventory.*', 'orders.*'],
      rate_limit: 500,
      status: 'active'
    }
  };

  const keyData = validKeys[apiKey.substring(0, 12) as keyof typeof validKeys];
  
  if (!keyData || keyData.status !== 'active') {
    return { valid: false, error: 'API key not found or inactive' };
  }

  // Verificar permisos
  const requiredPermission = getRequiredPermission(path, method);
  if (!hasPermission(keyData.permissions, requiredPermission)) {
    return { valid: false, error: 'Insufficient permissions' };
  }

  return { valid: true, keyId: keyData.id, keyData };
}

async function checkRateLimit(clientIp: string, apiKeyId: string) {
  // Simular rate limiting
  const now = Date.now();
  const hourWindow = Math.floor(now / (1000 * 60 * 60));
  
  // En producción, consultar api_usage_logs table
  return {
    allowed: true,
    limit: 1000,
    remaining: 850,
    resetTime: 3600,
    windowStart: hourWindow * (1000 * 60 * 60)
  };
}

async function logApiUsage(apiKeyId: string, path: string, method: string, clientIp: string) {
  // En producción, insertar en api_usage_logs table
  console.log('API Usage logged:', { apiKeyId, path, method, clientIp, timestamp: new Date() });
}

function getRequiredPermission(path: string, method: string): string {
  if (path.includes('/products')) return method === 'GET' ? 'products.read' : 'products.write';
  if (path.includes('/inventory')) return method === 'GET' ? 'inventory.read' : 'inventory.write';
  if (path.includes('/orders')) return method === 'GET' ? 'orders.read' : 'orders.write';
  if (path.includes('/categories')) return method === 'GET' ? 'categories.read' : 'categories.write';
  if (path.includes('/suppliers')) return method === 'GET' ? 'suppliers.read' : 'suppliers.write';
  if (path.includes('/analytics')) return 'analytics.read';
  if (path.includes('/users')) return method === 'GET' ? 'users.read' : 'users.write';
  return 'unknown';
}

function hasPermission(keyPermissions: string[], requiredPermission: string): boolean {
  return keyPermissions.some(perm => 
    perm === requiredPermission || 
    perm === requiredPermission.split('.')[0] + '.*' ||
    perm === '*'
  );
}

// Handlers para diferentes endpoints
async function handleProducts(req: Request, validKey: any) {
  const url = new URL(req.url);
  const method = req.method;

  if (method === 'GET') {
    const limit = url.searchParams.get('limit') || '50';
    const offset = url.searchParams.get('offset') || '0';
    const category = url.searchParams.get('category');
    
    // Simular consulta de productos
    const products = await getProductsFromDB({ limit: parseInt(limit), offset: parseInt(offset), category });
    
    return {
      status: 200,
      data: {
        products,
        pagination: {
          limit: parseInt(limit),
          offset: parseInt(offset),
          total: products.length,
          has_more: products.length === parseInt(limit)
        }
      }
    };
  }

  if (method === 'POST') {
    const body = await req.json();
    const newProduct = await createProductInDB(body, validKey.keyId);
    return {
      status: 201,
      data: { product: newProduct }
    };
  }

  return { error: { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' } };
}

async function handleInventory(req: Request, validKey: any) {
  const url = new URL(req.url);
  const method = req.method;

  if (method === 'GET') {
    const inventory = await getInventoryFromDB();
    return {
      status: 200,
      data: { inventory }
    };
  }

  if (method === 'POST' || method === 'PATCH') {
    const body = await req.json();
    const updatedInventory = await updateInventoryInDB(body, validKey.keyId);
    return {
      status: 200,
      data: { inventory: updatedInventory }
    };
  }

  return { error: { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' } };
}

async function handleOrders(req: Request, validKey: any) {
  const method = req.method;
  
  if (method === 'GET') {
    const orders = await getOrdersFromDB();
    return {
      status: 200,
      data: { orders }
    };
  }

  if (method === 'POST') {
    const body = await req.json();
    const newOrder = await createOrderInDB(body, validKey.keyId);
    return {
      status: 201,
      data: { order: newOrder }
    };
  }

  return { error: { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' } };
}

async function handleCategories(req: Request, validKey: any) {
  const method = req.method;
  
  if (method === 'GET') {
    const categories = await getCategoriesFromDB();
    return {
      status: 200,
      data: { categories }
    };
  }

  if (method === 'POST') {
    const body = await req.json();
    const newCategory = await createCategoryInDB(body, validKey.keyId);
    return {
      status: 201,
      data: { category: newCategory }
    };
  }

  return { error: { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' } };
}

async function handleSuppliers(req: Request, validKey: any) {
  const method = req.method;
  
  if (method === 'GET') {
    const suppliers = await getSuppliersFromDB();
    return {
      status: 200,
      data: { suppliers }
    };
  }

  if (method === 'POST') {
    const body = await req.json();
    const newSupplier = await createSupplierInDB(body, validKey.keyId);
    return {
      status: 201,
      data: { supplier: newSupplier }
    };
  }

  return { error: { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' } };
}

async function handleAnalytics(req: Request, validKey: any) {
  const analytics = await getAnalyticsFromDB();
  return {
    status: 200,
    data: { analytics }
  };
}

async function handleUsers(req: Request, validKey: any) {
  const method = req.method;
  
  if (method === 'GET') {
    const users = await getUsersFromDB();
    return {
      status: 200,
      data: { users }
    };
  }

  return { error: { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' } };
}

// Funciones auxiliares de base de datos (simuladas)
async function getProductsFromDB(params: any) {
  // Simular productos
  return [
    {
      id: 'prod_001',
      name: 'Válvula Compuerta 2"',
      sku: 'VC2001',
      category: 'gate-valves',
      price: 250.00,
      stock: 45,
      status: 'active'
    },
    {
      id: 'prod_002',
      name: 'Válvula Globo 1.5"',
      sku: 'VG1501',
      category: 'globe-valves',
      price: 180.00,
      stock: 23,
      status: 'active'
    }
  ];
}

async function createProductInDB(productData: any, createdBy: string) {
  return {
    id: `prod_${Date.now()}`,
    ...productData,
    created_by: createdBy,
    created_at: new Date().toISOString()
  };
}

async function getInventoryFromDB() {
  return [
    {
      product_id: 'prod_001',
      location: 'warehouse-a',
      quantity: 45,
      reserved: 5,
      available: 40
    },
    {
      product_id: 'prod_002',
      location: 'warehouse-b',
      quantity: 23,
      reserved: 2,
      available: 21
    }
  ];
}

async function updateInventoryInDB(inventoryData: any, updatedBy: string) {
  return {
    ...inventoryData,
    updated_by: updatedBy,
    updated_at: new Date().toISOString()
  };
}

async function getOrdersFromDB() {
  return [
    {
      id: 'ord_001',
      customer: 'Empresa ABC',
      status: 'pending',
      total: 1250.00,
      created_at: '2024-11-01T10:00:00Z'
    }
  ];
}

async function createOrderInDB(orderData: any, createdBy: string) {
  return {
    id: `ord_${Date.now()}`,
    ...orderData,
    created_by: createdBy,
    created_at: new Date().toISOString()
  };
}

async function getCategoriesFromDB() {
  return [
    { id: 'cat_001', name: 'Válvulas Compuerta', code: 'gate-valves', parent_id: null },
    { id: 'cat_002', name: 'Válvulas Globo', code: 'globe-valves', parent_id: null },
    { id: 'cat_003', name: 'Válvulas Bola', code: 'ball-valves', parent_id: null }
  ];
}

async function createCategoryInDB(categoryData: any, createdBy: string) {
  return {
    id: `cat_${Date.now()}`,
    ...categoryData,
    created_by: createdBy,
    created_at: new Date().toISOString()
  };
}

async function getSuppliersFromDB() {
  return [
    {
      id: 'sup_001',
      name: 'ValvulaCorp',
      contact_email: 'sales@valvulacorp.com',
      status: 'active'
    },
    {
      id: 'sup_002',
      name: 'Industrial Supplies Ltd',
      contact_email: 'info@industrialsupplies.com',
      status: 'active'
    }
  ];
}

async function createSupplierInDB(supplierData: any, createdBy: string) {
  return {
    id: `sup_${Date.now()}`,
    ...supplierData,
    created_by: createdBy,
    created_at: new Date().toISOString()
  };
}

async function getAnalyticsFromDB() {
  return {
    total_products: 150,
    total_orders: 1247,
    low_stock_items: 12,
    total_revenue: 125000.00
  };
}

async function getUsersFromDB() {
  return [
    { id: 'usr_001', name: 'Juan Pérez', email: 'juan@company.com', role: 'admin' },
    { id: 'usr_002', name: 'María García', email: 'maria@company.com', role: 'manager' }
  ];
}