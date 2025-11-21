# Ejemplos de Integración - API REST Empresarial

Este documento contiene ejemplos prácticos de integración con la API REST del Sistema de Inventario de Válvulas.

## Índice
1. [Ejemplos con JavaScript/Node.js](#javascriptnodejs)
2. [Ejemplos con Python](#python)
3. [Ejemplos con cURL](#curl)
4. [Integraciones ERP](#erp-integrations)
5. [Webhooks](#webhooks)
6. [Batch Operations](#batch-operations)
7. [Mobile Apps](#mobile-apps)
8. [Monitoring y Analytics](#monitoring)

---

## JavaScript/Node.js

### Configuración Básica

```javascript
const { ValveInventory } = require('valve-inventory-js');

// Inicializar cliente
const client = new ValveInventory({
  apiKey: process.env.VALVE_API_KEY,
  environment: 'production',
  enableLogging: true
});
```

### Gestión Completa de Productos

```javascript
// 1. Listar todos los productos
async function listAllProducts() {
  try {
    let allProducts = [];
    let offset = 0;
    const limit = 100;
    
    while (true) {
      const response = await client.products.list({
        limit,
        offset,
        status: 'active'
      });
      
      allProducts = allProducts.concat(response.products);
      
      if (!response.pagination.has_more) {
        break;
      }
      
      offset += limit;
    }
    
    console.log(`Total products: ${allProducts.length}`);
    return allProducts;
  } catch (error) {
    console.error('Error listing products:', error);
    throw error;
  }
}

// 2. Crear producto con imágenes y especificaciones
async function createCompleteProduct() {
  const productData = {
    name: 'Válvula Compuerta API 3"',
    sku: 'VCAPI3001',
    category: 'gate-valves',
    description: 'Válvula de compuerta de 3 pulgadas con control API',
    price: 450.00,
    cost: 320.00,
    supplier_id: 'sup_001',
    images: [
      'https://cdn.company.com/images/vcapi3001-front.jpg',
      'https://cdn.company.com/images/vcapi3001-back.jpg',
      'https://cdn.company.com/images/vcapi3001-detail.jpg'
    ],
    specifications: {
      material: 'Acero inoxidable 316L',
      pressure_rating: '600 PSI',
      connection_type: 'Flanged API 6D',
      temperature_range: '-50°C a +200°C',
      certification: 'API 6D, ISO 9001'
    }
  };
  
  try {
    const response = await client.products.create(productData);
    console.log('Product created:', response.product.id);
    return response.product;
  } catch (error) {
    console.error('Error creating product:', error);
    throw error;
  }
}

// 3. Bulk update de precios
async function bulkUpdatePrices(updates) {
  try {
    const response = await client.products.bulkUpdate(updates);
    console.log('Bulk update completed:', response);
    return response;
  } catch (error) {
    console.error('Error in bulk update:', error);
    throw error;
  }
}

// Uso
async function productManagementExample() {
  const client = new ValveInventory({ apiKey: 'your_api_key' });
  
  // Listar productos
  const products = await listAllProducts();
  
  // Actualizar precios de productos de cierta categoría
  const priceUpdates = products
    .filter(p => p.category === 'gate-valves')
    .map(p => ({
      id: p.id,
      price: p.price * 1.1, // Incremento del 10%
      cost: p.cost * 1.05   // Incremento del 5%
    }));
  
  if (priceUpdates.length > 0) {
    await bulkUpdatePrices(priceUpdates);
  }
  
  await client.close();
}
```

### Gestión de Inventario Avanzada

```javascript
// Sincronización de inventario con sistema externo
async function syncInventoryWithExternalSystem(externalInventoryData) {
  try {
    // 1. Obtener inventario actual
    const currentInventory = await client.inventory.list();
    
    // 2. Procesar datos externos
    const inventoryUpdates = [];
    const adjustments = [];
    
    for (const externalItem of externalInventoryData) {
      const currentItem = currentInventory.inventory.find(
        item => item.product_id === externalItem.product_id
      );
      
      if (currentItem) {
        const difference = externalItem.quantity - currentItem.quantity;
        
        if (difference !== 0) {
          adjustments.push({
            product_id: externalItem.product_id,
            adjustment: difference,
            reason: 'External system sync',
            notes: `Previous: ${currentItem.quantity}, External: ${externalItem.quantity}`
          });
        }
      }
    }
    
    // 3. Aplicar ajustes en lotes
    const batchSize = 10;
    for (let i = 0; i < adjustments.length; i += batchSize) {
      const batch = adjustments.slice(i, i + batchSize);
      
      const promises = batch.map(adjustment => 
        client.inventory.adjust(
          adjustment.product_id,
          {
            adjustment: adjustment.adjustment,
            reason: adjustment.reason,
            notes: adjustment.notes
          }
        )
      );
      
      await Promise.all(promises);
      console.log(`Processed batch ${Math.floor(i/batchSize) + 1}`);
    }
    
    console.log(`Sync completed. Adjusted ${adjustments.length} items.`);
    
  } catch (error) {
    console.error('Inventory sync failed:', error);
    throw error;
  }
}

// Detección de stock bajo y auto-reorder
async function checkAndReorderLowStock() {
  try {
    // 1. Obtener items con stock bajo
    const lowStockItems = await client.inventory.getLowStock();
    
    if (lowStockItems.items.length === 0) {
      console.log('No low stock items found');
      return;
    }
    
    // 2. Agrupar por proveedor
    const itemsBySupplier = {};
    
    for (const item of lowStockItems.items) {
      // Obtener detalles del producto para encontrar el proveedor
      const product = await client.products.get(item.product_id);
      
      if (product.product.supplier_id) {
        if (!itemsBySupplier[product.product.supplier_id]) {
          itemsBySupplier[product.product.supplier_id] = [];
        }
        
        itemsBySupplier[product.product.supplier_id].push({
          product_id: item.product_id,
          quantity: item.reorder_quantity || 100,
          unit_cost: product.product.cost
        });
      }
    }
    
    // 3. Crear órdenes de compra por proveedor
    const purchaseOrders = [];
    
    for (const [supplierId, items] of Object.entries(itemsBySupplier)) {
      const totalAmount = items.reduce((sum, item) => 
        sum + (item.quantity * item.unit_cost), 0
      );
      
      const order = await client.orders.create({
        customer_id: supplierId,
        order_type: 'purchase',
        items: items.map(item => ({
          product_id: item.product_id,
          quantity: item.quantity,
          unit_price: item.unit_cost
        })),
        notes: 'Auto-generated reorder due to low stock'
      });
      
      purchaseOrders.push(order);
      console.log(`Purchase order created for supplier ${supplierId}: ${order.order.id}`);
    }
    
    return purchaseOrders;
    
  } catch (error) {
    console.error('Auto-reorder failed:', error);
    throw error;
  }
}
```

---

## Python

### Integración con ERP (SAP, Oracle)

```python
import asyncio
import aiohttp
from valve_inventory import ValveInventory

class ERPIntegrator:
    def __init__(self, valve_api_key: str, erp_config: dict):
        self.valve_client = ValveInventory(api_key=valve_api_key)
        self.erp_config = erp_config
    
    async def sync_products_from_sap(self):
        """Sincronizar productos desde SAP S/4HANA"""
        try:
            # 1. Obtener productos desde SAP
            sap_products = await self._fetch_sap_products()
            
            # 2. Normalizar datos para nuestro formato
            normalized_products = []
            for sap_product in sap_products:
                normalized_product = {
                    'name': sap_product['description'],
                    'sku': sap_product['material_number'],
                    'category': self._map_sap_category(sap_product['material_group']),
                    'description': sap_product['long_description'],
                    'price': float(sap_product['standard_price']) / 100,  # SAP stores in cents
                    'cost': float(sap_product['moving_price']) / 100,
                    'supplier_id': sap_product['vendor'],
                    'specifications': {
                        'sap_material_type': sap_product['material_type'],
                        'base_unit': sap_product['base_unit'],
                        'weight': sap_product['gross_weight'],
                        'dimensions': sap_product['size_dimension']
                    }
                }
                normalized_products.append(normalized_product)
            
            # 3. Batch create/update products
            batch_size = 50
            for i in range(0, len(normalized_products), batch_size):
                batch = normalized_products[i:i + batch_size]
                batch_operations = [
                    {
                        'action': 'create_or_update',
                        'data': product
                    } for product in batch
                ]
                
                response = await self.valve_client.batch(batch_operations)
                print(f"Processed batch {i//batch_size + 1}/{(len(normalized_products) + batch_size - 1)//batch_size}")
            
            print(f"SAP sync completed. Processed {len(normalized_products)} products.")
            
        except Exception as e:
            print(f"SAP sync failed: {e}")
            raise
    
    async def _fetch_sap_products(self):
        """Fetch products from SAP S/4HANA OData service"""
        async with aiohttp.ClientSession() as session:
            # SAP OData endpoint
            url = f"{self.erp_config['sap_endpoint']}/sap/opu/odata/sap/API_PRODUCT_SRV/A_Product"
            
            params = {
                '$filter': "MaterialType eq 'FERT'",  # Finished products
                '$top': 1000,
                '$format': 'json'
            }
            
            headers = {
                'Authorization': f"Basic {self.erp_config['sap_auth']}",
                'X-CSRF-Token': 'fetch'
            }
            
            async with session.get(url, params=params, headers=headers) as response:
                data = await response.json()
                return data['d']['results']
    
    def _map_sap_category(self, sap_category: str) -> str:
        """Map SAP material group to our category"""
        mapping = {
            'GATE': 'gate-valves',
            'GLOBE': 'globe-valves',
            'BALL': 'ball-valves',
            'CHECK': 'check-valves',
            'BUTTER': 'butterfly-valves'
        }
        return mapping.get(sap_category[:5], 'other-valves')
    
    async def sync_inventory_bidirectional(self):
        """Sincronización bidireccional de inventario"""
        try:
            # 1. Obtener inventario actual de Valve Inventory
            valve_inventory = await self.valve_client.inventory.list()
            
            # 2. Obtener inventario de Oracle EBS
            oracle_inventory = await self._fetch_oracle_inventory()
            
            # 3. Resolver conflictos
            conflicts = self._resolve_inventory_conflicts(
                valve_inventory['inventory'],
                oracle_inventory
            )
            
            # 4. Actualizar sistemas según resolución de conflictos
            updates_applied = 0
            
            for conflict in conflicts:
                if conflict['resolution'] == 'update_valve':
                    await self.valve_client.inventory.adjust(
                        conflict['product_id'],
                        {
                            'adjustment': conflict['difference'],
                            'reason': f'Oracle sync: {conflict["oracle_quantity"]}',
                            'notes': f'Oracle had {conflict["oracle_quantity"]}, Valve had {conflict["valve_quantity"]}'
                        }
                    )
                    updates_applied += 1
                
                elif conflict['resolution'] == 'update_oracle':
                    await self._update_oracle_inventory(
                        conflict['product_id'],
                        conflict['difference']
                    )
                    updates_applied += 1
            
            print(f"Bidirectional sync completed. {updates_applied} updates applied.")
            
        except Exception as e:
            print(f"Bidirectional sync failed: {e}")
            raise
    
    def _resolve_inventory_conflicts(self, valve_inventory, oracle_inventory):
        """Resolve inventory conflicts between systems"""
        conflicts = []
        
        for valve_item in valve_inventory:
            oracle_item = next(
                (item for item in oracle_inventory 
                 if item['sku'] == valve_item['product_id']), 
                None
            )
            
            if oracle_item:
                valve_qty = valve_item['quantity']
                oracle_qty = oracle_item['quantity']
                
                if valve_qty != oracle_qty:
                    # Resolution strategy: use most recent timestamp
                    if valve_item['last_updated'] > oracle_item['last_updated']:
                        resolution = 'update_oracle'
                        difference = valve_qty - oracle_qty
                    else:
                        resolution = 'update_valve'
                        difference = oracle_qty - valve_qty
                    
                    conflicts.append({
                        'product_id': valve_item['product_id'],
                        'valve_quantity': valve_qty,
                        'oracle_quantity': oracle_qty,
                        'difference': difference,
                        'resolution': resolution
                    })
        
        return conflicts

# Uso del integrador
async def main():
    valve_api_key = "your_valve_api_key"
    erp_config = {
        'sap_endpoint': 'https://sap.company.com',
        'sap_auth': 'base64_encoded_credentials',
        'oracle_endpoint': 'https://oracle.company.com',
        'oracle_token': 'oauth_token'
    }
    
    integrator = ERPIntegrator(valve_api_key, erp_config)
    
    # Sincronizar desde SAP
    await integrator.sync_products_from_sap()
    
    # Sincronización bidireccional
    await integrator.sync_inventory_bidirectional()
    
    await integrator.valve_client.close()

if __name__ == "__main__":
    asyncio.run(main())
```

---

## cURL

### Operaciones Básicas con cURL

```bash
#!/bin/bash

# Configuración
API_BASE="https://api.valve-inventory.com"
API_KEY="vk_live_your_api_key_here"

# 1. Health check
echo "=== Health Check ==="
curl -X GET "$API_BASE/health" \
  -H "Authorization: Bearer $API_KEY" \
  -H "Accept: application/json"

# 2. Listar productos con filtros
echo -e "\n\n=== List Products ==="
curl -X GET "$API_BASE/api/v1/products?limit=10&category=gate-valves" \
  -H "Authorization: Bearer $API_KEY" \
  -H "Accept: application/json"

# 3. Crear producto
echo -e "\n\n=== Create Product ==="
curl -X POST "$API_BASE/api/v1/products" \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{
    "name": "Válvula Compuerta cURL 2\"",
    "sku": "VCCURL2001",
    "category": "gate-valves",
    "description": "Válvula creada via cURL",
    "price": 275.00,
    "cost": 200.00,
    "supplier_id": "sup_001"
  }'

# 4. Actualizar inventario
echo -e "\n\n=== Update Inventory ==="
curl -X POST "$API_BASE/api/v1/inventory" \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{
    "product_id": "prod_001",
    "location": "warehouse-a",
    "quantity": 75,
    "adjustment_reason": "Cycle count",
    "notes": "Actualización manual via cURL"
  }'

# 5. Crear orden
echo -e "\n\n=== Create Order ==="
curl -X POST "$API_BASE/api/v1/orders" \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{
    "customer_id": "cust_001",
    "order_type": "sale",
    "items": [
      {
        "product_id": "prod_001",
        "quantity": 5,
        "unit_price": 250.00
      }
    ],
    "shipping_address": {
      "street": "123 Main St",
      "city": "Anytown",
      "state": "CA",
      "zip": "12345",
      "country": "US"
    }
  }'

# 6. Analytics dashboard
echo -e "\n\n=== Analytics Dashboard ==="
curl -X GET "$API_BASE/analytics/dashboard" \
  -H "Authorization: Bearer $API_KEY" \
  -H "Accept: application/json"

# 7. Batch operations
echo -e "\n\n=== Batch Operations ==="
curl -X POST "$API_BASE/api/v1/batch" \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{
    "operations": [
      {
        "method": "GET",
        "path": "/api/v1/products/prod_001"
      },
      {
        "method": "GET", 
        "path": "/api/v1/inventory?product_id=prod_001"
      },
      {
        "method": "POST",
        "path": "/api/v1/inventory/prod_001/adjust",
        "body": {
          "adjustment": 10,
          "reason": "Batch operation test",
          "notes": "Increment from batch operation"
        }
      }
    ]
  }'

# 8. ERP sync
echo -e "\n\n=== ERP Sync ==="
curl -X POST "$API_BASE/erp/sync" \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{
    "action": "sync_products",
    "erp_system": "sap",
    "sync_type": "incremental"
  }'

echo -e "\n\n=== All operations completed ==="
```

---

## ERP Integrations

### Configuración de Conectores ERP

```javascript
// Configuración para diferentes sistemas ERP
const ERP_CONNECTORS = {
  sap: {
    type: 'sap',
    endpoint: 'https://sap.company.com/odata/v2',
    authentication: 'basic',
    credentials: {
      username: 'api_user',
      password: 'encrypted_password'
    },
    retry_config: {
      attempts: 3,
      delay: 1000,
      backoff_factor: 2
    },
    sync_frequency: 'hourly',
    conflict_resolution: 'erp_wins',
    supported_entities: ['products', 'inventory', 'orders', 'suppliers']
  },
  
  oracle: {
    type: 'oracle',
    endpoint: 'https://oracle.company.com/fscmRestApi',
    authentication: 'oauth2',
    credentials: {
      client_id: 'oracle_client_id',
      client_secret: 'encrypted_secret',
      refresh_token: 'encrypted_refresh'
    },
    retry_config: {
      attempts: 5,
      delay: 2000,
      backoff_factor: 1.5
    },
    sync_frequency: '30_minutes',
    conflict_resolution: 'most_recent',
    supported_entities: ['products', 'inventory', 'orders']
  },
  
  dynamics365: {
    type: 'dynamics365',
    endpoint: 'https://org.crm.dynamics.com/api/data/v9.2',
    authentication: 'oauth2',
    credentials: {
      client_id: 'dynamics_client_id',
      client_secret: 'encrypted_secret',
      tenant_id: 'tenant_id'
    },
    retry_config: {
      attempts: 3,
      delay: 1500,
      backoff_factor: 2
    },
    sync_frequency: 'realtime',
    conflict_resolution: 'api_wins',
    supported_entities: ['products', 'orders', 'customers']
  },
  
  generic: {
    type: 'database',
    endpoint: 'postgresql://user:pass@db.company.com/erp',
    authentication: 'connection_string',
    retry_config: {
      attempts: 3,
      delay: 500,
      backoff_factor: 1
    },
    sync_frequency: 'realtime',
    conflict_resolution: 'timestamp',
    supported_entities: ['*']
  }
};

// Inicializar sincronización ERP
async function initializeERPSync(system, config) {
  console.log(`Initializing ${system} ERP sync...`);
  
  try {
    // Test connection
    const connectionTest = await testERPConnection(config);
    if (!connectionTest.success) {
      throw new Error(`Connection test failed: ${connectionTest.error}`);
    }
    
    // Schedule sync
    const syncJob = await scheduleSyncJob(system, config);
    
    // Initial sync
    const initialSync = await performInitialSync(system, config);
    
    console.log(`${system} ERP sync initialized successfully`);
    return {
      system,
      connection_test: connectionTest,
      sync_job: syncJob,
      initial_sync: initialSync
    };
    
  } catch (error) {
    console.error(`Failed to initialize ${system} ERP sync:`, error);
    throw error;
  }
}
```

---

## Webhooks

### Configuración y Manejo de Webhooks

```javascript
// Configurar webhook para notificaciones en tiempo real
async function setupWebhook() {
  const webhookConfig = {
    name: 'ERP Real-time Sync',
    url: 'https://erp.company.com/webhooks/valve-inventory',
    events: [
      'stock_update',
      'product_change', 
      'order_created',
      'low_stock_alert'
    ],
    secret: 'webhook_secret_2024'
  };
  
  try {
    const response = await fetch('/webhooks/subscriptions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(webhookConfig)
    });
    
    const result = await response.json();
    console.log('Webhook configured:', result);
    return result;
    
  } catch (error) {
    console.error('Failed to setup webhook:', error);
    throw error;
  }
}

// Manejar webhooks recibidos
const express = require('express');
const crypto = require('crypto');

const app = express();

// Middleware para verificar firma de webhook
app.use('/webhook/valve-inventory', express.raw({ type: '*/*' }));

app.post('/webhook/valve-inventory', async (req, res) => {
  try {
    // 1. Verificar firma
    const signature = req.headers['x-webhook-signature'];
    const secret = 'webhook_secret_2024';
    
    const computedSignature = crypto
      .createHmac('sha256', secret)
      .update(req.body)
      .digest('hex');
    
    const expectedSignature = `sha256=${computedSignature}`;
    
    if (signature !== expectedSignature) {
      console.error('Invalid webhook signature');
      return res.status(401).send('Invalid signature');
    }
    
    // 2. Procesar webhook
    const payload = JSON.parse(req.body.toString());
    
    switch (payload.type) {
      case 'stock_update':
        await handleStockUpdate(payload.data);
        break;
        
      case 'product_change':
        await handleProductChange(payload.data);
        break;
        
      case 'order_created':
        await handleOrderCreated(payload.data);
        break;
        
      case 'low_stock_alert':
        await handleLowStockAlert(payload.data);
        break;
        
      default:
        console.log(`Unhandled webhook type: ${payload.type}`);
    }
    
    // 3. Responder éxito
    res.status(200).json({ received: true });
    
  } catch (error) {
    console.error('Webhook processing failed:', error);
    res.status(500).json({ error: 'Processing failed' });
  }
});

// Handlers específicos
async function handleStockUpdate(data) {
  console.log('Stock update received:', data);
  
  // Actualizar sistema ERP
  await updateERPInventory(data.product_id, data.new_quantity);
  
  // Log analytics
  await logInventoryUpdate(data);
}

async function handleLowStockAlert(data) {
  console.log('Low stock alert:', data);
  
  // Enviar notificación
  await sendNotification({
    type: 'low_stock',
    product_id: data.product_id,
    current_stock: data.current_stock,
    reorder_point: data.reorder_point
  });
  
  // Auto-crear orden de compra si está habilitado
  if (AUTO_REORDER_ENABLED) {
    await createPurchaseOrder(data.product_id, data.reorder_quantity);
  }
}

app.listen(3000, () => {
  console.log('Webhook server listening on port 3000');
});
```

---

## Batch Operations

### Operaciones en Lote

```javascript
// Batch operations para eficiencia
async function performBatchOperations() {
  const operations = [
    // Actualizar inventario para múltiples productos
    {
      method: 'POST',
      path: '/api/v1/inventory',
      body: {
        product_id: 'prod_001',
        location: 'warehouse-a',
        quantity: 100,
        adjustment_reason: 'Bulk cycle count'
      }
    },
    {
      method: 'POST', 
      path: '/api/v1/inventory',
      body: {
        product_id: 'prod_002',
        location: 'warehouse-a',
        quantity: 75,
        adjustment_reason: 'Bulk cycle count'
      }
    },
    // Crear múltiples órdenes
    {
      method: 'POST',
      path: '/api/v1/orders',
      body: {
        customer_id: 'cust_001',
        order_type: 'sale',
        items: [
          {
            product_id: 'prod_003',
            quantity: 10,
            unit_price: 150.00
          }
        ]
      }
    },
    // Obtener analytics
    {
      method: 'GET',
      path: '/api/v1/analytics?range=24h'
    }
  ];
  
  try {
    const response = await client.batch(operations);
    console.log('Batch operations completed:', response);
    
    // Procesar resultados
    response.results.forEach((result, index) => {
      if (result.error) {
        console.error(`Operation ${index} failed:`, result.error);
      } else {
        console.log(`Operation ${index} succeeded:`, result.data);
      }
    });
    
  } catch (error) {
    console.error('Batch operations failed:', error);
    throw error;
  }
}
```

---

## Mobile Apps

### Integración con Aplicaciones Móviles

```javascript
// React Native example
import { ValveInventory } from 'valve-inventory-react-native';

const ValveAPI = new ValveInventory({
  apiKey: 'mobile_app_api_key',
  baseURL: 'https://api.valve-inventory.com',
  timeout: 10000,
  compression: true,
  cacheConfig: {
    maxAge: 5 * 60 * 1000, // 5 minutes
    maxSize: 100 // 100 items
  }
});

// Hook personalizado para React
import { useState, useEffect } from 'react';

export function useValveProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  useEffect(() => {
    fetchProducts();
  }, []);
  
  const fetchProducts = async () => {
    try {
      setLoading(true);
      
      // Usar GraphQL para móviles
      const query = `
        query GetProducts($limit: Int!, $category: String) {
          products(limit: $limit, category: $category) {
            id
            name
            sku
            price
            stock {
              available
              location
            }
            images(first: 1) {
              url
            }
          }
        }
      `;
      
      const response = await ValveAPI.graphql(query, {
        limit: 20,
        category: 'gate-valves'
      });
      
      setProducts(response.data.products);
      
    } catch (err) {
      setError(err.message);
      console.error('Failed to fetch products:', err);
    } finally {
      setLoading(false);
    }
  };
  
  const refreshProducts = () => {
    fetchProducts();
  };
  
  const searchProducts = async (searchTerm) => {
    try {
      const response = await ValveAPI.products.list({
        search: searchTerm,
        limit: 50
      });
      
      return response.products;
      
    } catch (error) {
      console.error('Search failed:', error);
      throw error;
    }
  };
  
  return {
    products,
    loading,
    error,
    refreshProducts,
    searchProducts
  };
}

// Componente React
function ProductsScreen() {
  const { products, loading, error, refreshProducts } = useValveProducts();
  
  const handleRefresh = () => {
    refreshProducts();
  };
  
  if (loading) {
    return <LoadingIndicator />;
  }
  
  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Error: {error}</Text>
        <Button title="Retry" onPress={handleRefresh} />
      </View>
    );
  }
  
  return (
    <FlatList
      data={products}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <ProductCard product={item} />
      )}
      refreshControl={
        <RefreshControl
          refreshing={loading}
          onRefresh={handleRefresh}
        />
      }
    />
  );
}
```

---

## Monitoring

### Analytics y Monitoreo

```javascript
// Monitoreo de uso de API
class APIMonitor {
  constructor(client) {
    this.client = client;
    this.metrics = {
      requests: 0,
      errors: 0,
      avgResponseTime: 0,
      rateLimitHits: 0
    };
  }
  
  async getUsageStats() {
    try {
      const usage = await this.client.getUsage({
        range: '24h',
        granularity: 'hour'
      });
      
      return {
        total_requests: usage.total_requests,
        success_rate: usage.success_rate,
        avg_response_time: usage.avg_response_time,
        top_endpoints: usage.top_endpoints,
        error_distribution: usage.error_distribution
      };
      
    } catch (error) {
      console.error('Failed to get usage stats:', error);
      throw error;
    }
  }
  
  async checkRateLimitStatus() {
    try {
      const status = await fetch('/rate-limit/status', {
        headers: {
          'Authorization': `Bearer ${this.client.config.apiKey}`
        }
      });
      
      return await status.json();
      
    } catch (error) {
      console.error('Failed to check rate limit:', error);
      throw error;
    }
  }
  
  async healthCheck() {
    try {
      const health = await this.client.healthCheck();
      
      return {
        status: health.status,
        services: health.services,
        timestamp: health.timestamp
      };
      
    } catch (error) {
      console.error('Health check failed:', error);
      return {
        status: 'unhealthy',
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }
}

// Dashboard de monitoreo
async function createMonitoringDashboard() {
  const monitor = new APIMonitor(client);
  
  setInterval(async () => {
    try {
      // Obtener métricas
      const usageStats = await monitor.getUsageStats();
      const rateLimitStatus = await monitor.checkRateLimitStatus();
      const health = await monitor.healthCheck();
      
      // Mostrar en consola para demo
      console.log('=== API Monitoring Dashboard ===');
      console.log('Usage Stats:', usageStats);
      console.log('Rate Limit:', rateLimitStatus);
      console.log('Health:', health);
      console.log('================================');
      
      // En producción, enviar a sistema de monitoreo
      await sendToMonitoringSystem({
        usage: usageStats,
        rateLimit: rateLimitStatus,
        health: health,
        timestamp: new Date().toISOString()
      });
      
    } catch (error) {
      console.error('Monitoring update failed:', error);
    }
  }, 30000); // Cada 30 segundos
}
```

---

## Conclusión

Estos ejemplos muestran las capacidades completas de la API REST empresarial:

1. **Gestión completa** de productos, inventario y órdenes
2. **Integraciones ERP** con SAP, Oracle y Dynamics 365
3. **Webhooks** para notificaciones en tiempo real
4. **Batch operations** para eficiencia
5. **Aplicaciones móviles** con GraphQL
6. **Monitoreo** y analytics avanzados

### Recursos Adicionales

- [Documentación completa](./API_DOCUMENTATION.md)
- [Especificación OpenAPI](./openapi.yaml)
- [SDKs disponibles](./sdks/)
- [Ejemplos de código](https://github.com/valve-inventory/examples)

### Soporte

- **Email**: api-support@valve-inventory.com
- **Slack**: valve-inventory-api.slack.com
- **Issues**: GitHub Issues para bugs y mejoras