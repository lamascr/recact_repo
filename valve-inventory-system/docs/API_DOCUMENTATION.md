# API REST e Integraciones Empresariales - Sistema de Inventario de Válvulas

## Índice
1. [Visión General](#visión-general)
2. [Autenticación](#autenticación)
3. [Endpoints Principales](#endpoints-principales)
4. [Webhooks](#webhooks)
5. [Integraciones ERP](#integraciones-erp)
6. [API Móvil](#api-móvil)
7. [SDKs](#sdks)
8. [Monitoreo](#monitoreo)
9. [Seguridad](#seguridad)
10. [Ejemplos](#ejemplos)

---

## Visión General

La API REST empresarial del Sistema de Inventario de Válvulas proporciona una interfaz completa y robusta para la gestión de inventarios, productos, órdenes y integraciones con sistemas empresariales externos.

### Características Principales
- ✅ **API REST Completa** con documentación OpenAPI 3.0
- ✅ **Autenticación OAuth 2.0 + JWT** 
- ✅ **Rate Limiting Configurable** por cliente
- ✅ **Webhooks para Integración en Tiempo Real**
- ✅ **Conectores ERP** (SAP, Oracle, Dynamics 365)
- ✅ **GraphQL API** para aplicaciones móviles
- ✅ **SDKs Multiplataforma** (JavaScript, Python, Java, Swift, .NET, PHP)
- ✅ **Monitoreo y Analytics Avanzados**
- ✅ **Entorno Sandbox** para testing

### URL Base
```
Production: https://api.valve-inventory.com
Sandbox:    https://sandbox-api.valve-inventory.com
```

---

## Autenticación

### 1. API Keys (Recomendado para integraciones server-to-server)

```bash
curl -H "Authorization: Bearer vk_live_your_api_key_here" \
     -H "Content-Type: application/json" \
     https://api.valve-inventory.com/api/v1/products
```

**Generar API Key:**
```bash
POST /oauth/api-keys
{
  "name": "Mi Aplicación",
  "permissions": ["products.read", "inventory.read", "orders.write"],
  "rate_limit": 1000
}
```

### 2. OAuth 2.0 (Recomendado para aplicaciones de usuario)

**Autorización:**
```
GET /oauth/authorize?
  response_type=code&
  client_id=your_client_id&
  redirect_uri=https://app.com/callback&
  scope=products.read inventory.read
```

**Token:**
```bash
POST /oauth/token
Content-Type: application/x-www-form-urlencoded

grant_type=authorization_code&
code=authorization_code&
redirect_uri=https://app.com/callback&
client_id=your_client_id&
client_secret=your_client_secret
```

**Respuesta:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "token_type": "Bearer",
  "expires_in": 3600,
  "refresh_token": "def50200...",
  "scope": "products.read inventory.read"
}
```

### Scopes Disponibles
- `products.read` - Leer productos
- `products.write` - Crear/editar productos  
- `inventory.read` - Leer inventario
- `inventory.write` - Actualizar inventario
- `orders.read` - Leer órdenes
- `orders.write` - Crear/editar órdenes
- `analytics.read` - Leer analytics
- `admin` - Acceso administrativo completo

---

## Endpoints Principales

### Productos

#### Listar Productos
```bash
GET /api/v1/products?limit=50&offset=0&category=gate-valves&search=compuerta
```

**Respuesta:**
```json
{
  "products": [
    {
      "id": "prod_001",
      "name": "Válvula Compuerta 2\"",
      "sku": "VC2001",
      "category": "gate-valves",
      "description": "Válvula de compuerta de 2 pulgadas",
      "price": 250.00,
      "cost": 180.00,
      "stock": 45,
      "reserved": 5,
      "available": 40,
      "status": "active",
      "supplier_id": "sup_001",
      "images": ["https://cdn.example.com/vc2001-1.jpg"],
      "specifications": {
        "material": "Acero inoxidable",
        "pressure_rating": "300 PSI",
        "connection_type": "Flanged"
      },
      "created_at": "2024-01-15T10:00:00Z",
      "updated_at": "2024-11-02T20:30:00Z"
    }
  ],
  "pagination": {
    "limit": 50,
    "offset": 0,
    "total": 1250,
    "has_more": true
  }
}
```

#### Crear Producto
```bash
POST /api/v1/products
{
  "name": "Válvula Globo 1.5\"",
  "sku": "VG1501",
  "category": "globe-valves",
  "description": "Válvula de globo de 1.5 pulgadas",
  "price": 180.00,
  "cost": 130.00,
  "supplier_id": "sup_001",
  "specifications": {
    "material": "Brass",
    "pressure_rating": "200 PSI"
  }
}
```

#### Actualizar Producto
```bash
PUT /api/v1/products/prod_001
{
  "price": 275.00,
  "stock": 50,
  "status": "active"
}
```

### Inventario

#### Listar Inventario
```bash
GET /api/v1/inventory?location=warehouse-a&low_stock=true
```

**Respuesta:**
```json
{
  "inventory": [
    {
      "product_id": "prod_001",
      "location": "warehouse-a",
      "quantity": 45,
      "reserved": 5,
      "available": 40,
      "reorder_point": 20,
      "reorder_quantity": 100,
      "last_updated": "2024-11-02T21:00:00Z"
    }
  ]
}
```

#### Actualizar Inventario
```bash
POST /api/v1/inventory
{
  "product_id": "prod_001",
  "location": "warehouse-a",
  "quantity": 50,
  "adjustment_reason": "Cycle count"
}
```

#### Ajustar Inventario
```bash
POST /api/v1/inventory/prod_001/adjust
{
  "adjustment": -5,
  "reason": "Damaged goods",
  "notes": "Items damaged during transport"
}
```

### Órdenes

#### Listar Órdenes
```bash
GET /api/v1/orders?status=pending&date_from=2024-11-01&date_to=2024-11-30
```

#### Crear Orden
```bash
POST /api/v1/orders
{
  "customer_id": "cust_001",
  "order_type": "sale",
  "items": [
    {
      "product_id": "prod_001",
      "quantity": 10,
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
}
```

### Analytics

#### Dashboard Analytics
```bash
GET /analytics/dashboard
```

**Respuesta:**
```json
{
  "overview": {
    "total_products": 150,
    "total_orders": 1247,
    "low_stock_items": 12,
    "total_revenue": 125000.00,
    "orders_today": 23,
    "revenue_today": 5750.00
  },
  "top_products": [
    {
      "product_id": "prod_001",
      "name": "Válvula Compuerta 2\"",
      "sales_30d": 150,
      "revenue_30d": 37500.00
    }
  ],
  "inventory_alerts": [
    {
      "product_id": "prod_050",
      "product_name": "Válvula Check 3\"",
      "current_stock": 5,
      "reorder_point": 10,
      "urgency": "high"
    }
  ]
}
```

---

## Webhooks

### Configurar Webhook

```bash
POST /webhooks/subscriptions
{
  "name": "ERP Inventory Sync",
  "url": "https://erp.company.com/webhooks/inventory",
  "events": ["stock_update", "product_change", "order_created"],
  "secret": "my_webhook_secret"
}
```

### Eventos Disponibles
- `stock_update` - Actualización de inventario
- `product_change` - Creación/edición de producto
- `order_created` - Nueva orden creada
- `order_updated` - Orden actualizada
- `order_cancelled` - Orden cancelada
- `low_stock_alert` - Inventario bajo mínimo
- `supplier_added` - Nuevo proveedor
- `user_created` - Nuevo usuario

### Formato de Webhook

```json
{
  "id": "wh_20241102_abc123",
  "type": "stock_update",
  "data": {
    "product_id": "prod_001",
    "location": "warehouse-a",
    "old_quantity": 45,
    "new_quantity": 50,
    "adjustment": 5
  },
  "timestamp": "2024-11-02T21:37:00Z",
  "source": "valve-inventory-api"
}
```

### Verificación de Firma

Cada webhook incluye una firma HMAC-SHA256:

```javascript
const signature = crypto
  .createHmac('sha256', webhookSecret)
  .update(payload)
  .digest('hex');

// Header: X-Webhook-Signature: sha256=...
```

---

## Integraciones ERP

### SAP S/4HANA

```bash
POST /erp/sync
{
  "action": "sync_products",
  "erp_system": "sap",
  "sync_type": "full"
}
```

**Respuesta:**
```json
{
  "message": "Products sync completed",
  "erp_system": "SAP S/4HANA",
  "sync_type": "full",
  "results": {
    "records_processed": 1250,
    "records_created": 45,
    "records_updated": 1205,
    "records_failed": 0,
    "sync_time": "2024-11-02T21:05:30Z"
  }
}
```

### Oracle E-Business Suite

```bash
POST /erp/sync
{
  "action": "sync_inventory",
  "erp_system": "oracle",
  "sync_type": "incremental"
}
```

### Microsoft Dynamics 365

```bash
POST /erp/sync
{
  "action": "sync_orders",
  "erp_system": "dynamics365",
  "sync_type": "realtime"
}
```

### Base de Datos Genérica

```bash
POST /erp/sync
{
  "action": "sync_suppliers",
  "erp_system": "generic",
  "sync_type": "delta"
}
```

---

## API Móvil

### GraphQL Endpoint

```javascript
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
    }
  }
`;

const response = await fetch('https://api.valve-inventory.com/graphql', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer your_token',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    query,
    variables: { limit: 50, category: 'gate-valves' }
  })
});
```

### Características Móviles

- **Offline-First**: Datos sincronizados automáticamente
- **Compresión**: Respuestas optimizadas para móviles  
- **Caching**: Estrategias inteligentes de caché
- **Batch Operations**: Múltiples operaciones en una sola petición
- **Push Notifications**: Integración con servicios de notificaciones

---

## SDKs

### JavaScript/Node.js

```javascript
import { ValveInventory } from 'valve-inventory-js';

const client = new ValveInventory({
  apiKey: 'vk_live_your_api_key',
  environment: 'production'
});

// Obtener productos
const products = await client.products.list({
  limit: 100,
  category: 'ball-valves'
});

// Actualizar inventario
await client.inventory.update({
  productId: 'prod_123',
  quantity: 150,
  location: 'warehouse-a'
});
```

### Python

```python
from valve_inventory import ValveInventory

client = ValveInventory(
    api_key="vk_live_your_api_key",
    environment="production"
)

# Obtener productos
products = client.products.list(
    limit=100,
    category="ball-valves"
)

# Actualizar inventario
client.inventory.update(
    product_id="prod_123",
    quantity=150,
    location="warehouse-a"
)
```

### Java/Android

```java
import com.valveinventory.client.ValveInventory;

ValveInventory client = new ValveInventory.Builder()
    .apiKey("vk_live_your_api_key")
    .environment("production")
    .build();

// Obtener productos
List<Product> products = client.products()
    .list(100, "ball-valves");

// Actualizar inventario
client.inventory().update()
    .productId("prod_123")
    .quantity(150)
    .location("warehouse-a")
    .execute();
```

### iOS/Swift

```swift
import ValveInventory

let client = ValveInventory(
    apiKey: "vk_live_your_api_key",
    environment: "production"
)

// Obtener productos
client.products.list(
    limit: 100,
    category: "ball-valves"
) { result in
    switch result {
    case .success(let products):
        print("Products: \(products)")
    case .failure(let error):
        print("Error: \(error)")
    }
}
```

---

## Monitoreo

### Health Check

```bash
GET /health
```

**Respuesta:**
```json
{
  "status": "healthy",
  "timestamp": "2024-11-02T21:37:00Z",
  "services": {
    "api_gateway": {
      "status": "healthy",
      "response_time": 45
    },
    "database": {
      "status": "healthy",
      "response_time": 23
    },
    "cache": {
      "status": "healthy", 
      "response_time": 5
    }
  },
  "metrics": {
    "cpu_usage": 45,
    "memory_usage": 62,
    "disk_usage": 34
  }
}
```

### API Usage Analytics

```bash
GET /analytics/usage?range=24h&granularity=hour
```

### Rate Limit Status

```bash
GET /rate-limit/status?api_key=vk_live_abc123...
```

**Respuesta:**
```json
{
  "api_key": "vk_live_abc123...",
  "current_usage": 250,
  "limit": 1000,
  "remaining": 750,
  "reset_time": "2024-11-03T00:00:00Z"
}
```

---

## Seguridad

### Rate Limiting

| Plan | Hourly Limit | Daily Limit |
|------|--------------|-------------|
| Free | 100 | 1,000 |
| Basic | 1,000 | 10,000 |
| Professional | 10,000 | 100,000 |
| Enterprise | 100,000 | 1,000,000 |

### IP Whitelisting

Configurar IPs permitidas para mayor seguridad:

```bash
POST /oauth/api-keys
{
  "name": "Corporate Server",
  "permissions": ["products.read", "inventory.read"],
  "rate_limit": 5000,
  "ip_whitelist": ["192.168.1.0/24", "10.0.0.0/8"]
}
```

### OAuth 2.0 Scopes

Los scopes determinan qué operaciones puede realizar cada cliente:

```
products.read     - Leer productos
products.write    - Crear/editar productos
inventory.read    - Leer inventario
inventory.write   - Actualizar inventario
orders.read       - Leer órdenes
orders.write      - Crear/editar órdenes
analytics.read    - Leer analytics
users.read        - Leer usuarios
users.write       - Crear/editar usuarios
admin             - Acceso completo
```

### Compliance

- ✅ **SOC 2 Type II** certificado
- ✅ **ISO 27001** certificado  
- ✅ **GDPR** compliant
- ✅ **HIPAA** ready
- ✅ **Encriptación TLS 1.3**
- ✅ **Audit logs** detallados

---

## Ejemplos

### Ejemplo Completo: Gestión de Inventario

```javascript
import { ValveInventory } from 'valve-inventory-js';

async function manageInventory() {
  const client = new ValveInventory({
    apiKey: process.env.VALVE_API_KEY
  });

  try {
    // 1. Verificar stock bajo
    const lowStockItems = await client.inventory.getLowStock();
    console.log('Items con stock bajo:', lowStockItems);

    // 2. Obtener productos
    const products = await client.products.list({
      category: 'gate-valves',
      limit: 100
    });

    // 3. Actualizar inventario para productos con stock bajo
    for (const item of lowStockItems.items) {
      await client.inventory.adjust(item.product_id, {
        adjustment: item.reorder_quantity,
        reason: 'Auto-reorder from low stock alert'
      });
    }

    // 4. Crear orden de compra si es necesario
    if (lowStockItems.items.length > 0) {
      const order = await client.orders.create({
        supplier_id: 'default_supplier',
        order_type: 'purchase',
        items: lowStockItems.items.map(item => ({
          product_id: item.product_id,
          quantity: item.reorder_quantity
        }))
      });
      
      console.log('Orden creada:', order.id);
    }

  } catch (error) {
    console.error('Error managing inventory:', error);
  }
}

manageInventory();
```

### Ejemplo Python: Sincronización ERP

```python
import asyncio
from valve_inventory import ValveInventory

async def sync_with_erp():
    client = ValveInventory(api_key="your_api_key")
    
    try:
        # Sync products from SAP
        sap_result = await client.request('POST', '/erp/sync', json={
            'action': 'sync_products',
            'erp_system': 'sap',
            'sync_type': 'full'
        })
        
        print(f"SAP sync completed: {sap_result}")
        
        # Sync inventory from Oracle
        oracle_result = await client.request('POST', '/erp/sync', json={
            'action': 'sync_inventory',
            'erp_system': 'oracle', 
            'sync_type': 'incremental'
        })
        
        print(f"Oracle sync completed: {oracle_result}")
        
    except Exception as e:
        print(f"ERP sync error: {e}")
    finally:
        client.close()

asyncio.run(sync_with_erp())
```

---

## Soporte y Documentación

### Recursos Adicionales
- [Documentación Swagger UI](https://api.valve-inventory.com/docs)
- [Postman Collection](https://api.valve-inventory.com/postman)
- [OpenAPI Specification](https://api.valve-inventory.com/openapi.json)
- [SDK Documentation](https://docs.valve-inventory.com/sdk)

### Soporte
- **Email**: api-support@valve-inventory.com
- **Slack**: valve-inventory-api.slack.com
- **Status Page**: status.valve-inventory.com

### Límites y Cuotas
- **Free Tier**: 100 requests/hour
- **Basic Plan**: 1,000 requests/hour  
- **Professional**: 10,000 requests/hour
- **Enterprise**: Custom limits

### SLA
- **Uptime**: 99.9% 
- **Response Time**: < 500ms (P95)
- **Support**: 24/7 para clientes Enterprise

---

**Versión de la API**: v2.1.0  
**Última Actualización**: 2024-11-02  
**Documentación Completa**: [docs.valve-inventory.com/api](https://docs.valve-inventory.com/api)