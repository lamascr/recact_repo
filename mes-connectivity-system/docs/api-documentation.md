# API Documentation - Sistema de Conectividad MES

## Tabla de Contenidos
- [Autenticación](#autenticación)
- [Integraciones MES](#integraciones-mes)
- [Órdenes de Trabajo](#órdenes-de-trabajo)
- [Líneas de Producción](#líneas-de-producción)
- [Inventario](#inventario)
- [Métricas de Producción](#métricas-de-producción)
- [Reportes](#reportes)
- [Alertas](#alertas)

## Base URL
```
https://your-project.supabase.co/rest/v1
```

## Autenticación
Todas las APIs requieren autenticación mediante headers:
```
Authorization: Bearer your_jwt_token
apikey: your_supabase_anon_key
Content-Type: application/json
```

## Integraciones MES

### Obtener todas las integraciones
```http
GET /mes_integrations
```

**Respuesta:**
```json
{
  "data": [
    {
      "id": "int-001",
      "name": "SAP MES Production",
      "type": "SAP",
      "status": "connected",
      "endpoint": "https://sap-mysap.company.com/mes/api",
      "auth_type": "oauth",
      "last_sync": "2025-01-15T10:45:00Z",
      "sync_frequency": 5,
      "is_active": true,
      "configuration": {...}
    }
  ]
}
```

### Crear nueva integración
```http
POST /mes_integrations
```

**Body:**
```json
{
  "name": "Nueva Integración SAP",
  "type": "SAP",
  "endpoint": "https://sap-mysap.company.com/mes/api",
  "auth_type": "oauth",
  "sync_frequency": 5,
  "configuration": {
    "client_id": "mes_sap_client",
    "scope": "production.readwrite"
  }
}
```

### Actualizar integración
```http
PATCH /mes_integrations?id=eq.int-001
```

**Body:**
```json
{
  "status": "connected",
  "sync_frequency": 10,
  "is_active": true
}
```

### Probar conexión
```http
POST /mes-realtime-sync
```

**Body:**
```json
{
  "action": "test_connection",
  "integration_id": "int-001"
}
```

## Órdenes de Trabajo

### Obtener órdenes de trabajo
```http
GET /work_orders?order=created_at.desc&limit=50
```

**Query Parameters:**
- `status=eq.in_progress` - Filtrar por estado
- `production_line_id=eq.uuid` - Filtrar por línea
- `created_at=gte.2025-01-01` - Filtrar por fecha

### Crear orden de trabajo
```http
POST /work_orders
```

**Body:**
```json
{
  "order_number": "WO-2025-001",
  "product_id": "PRODUCT-001",
  "product_name": "Producto Ejemplo",
  "quantity_planned": 100,
  "status": "pending",
  "priority": "medium",
  "planned_start": "2025-01-15T08:00:00Z",
  "planned_end": "2025-01-15T16:00:00Z",
  "production_line_id": "line-uuid",
  "operator_id": "operator-uuid",
  "notes": "Orden de prueba"
}
```

### Actualizar estado de orden
```http
PATCH /work_orders?id=eq.order-uuid
```

**Body:**
```json
{
  "status": "in_progress",
  "actual_start": "2025-01-15T08:15:00Z",
  "quantity_completed": 25,
  "quantity_good": 24,
  "quantity_rejected": 1
}
```

### Sincronizar órdenes con MES
```http
POST /sap-mes-integration
```

**Body:**
```json
{
  "action": "sync_work_orders",
  "workOrderData": {
    "orders": [
      {
        "order_number": "SAP-WO-001",
        "status": "released",
        "quantity": 100,
        "material": "MAT-001"
      }
    ]
  }
}
```

## Líneas de Producción

### Obtener líneas de producción
```http
GET /production_lines?is_active=eq.true
```

**Respuesta:**
```json
{
  "data": [
    {
      "id": "line-001",
      "name": "Línea A",
      "location": "Planta 1",
      "status": "running",
      "oee_percentage": 78.5,
      "throughput_rate": 85.2,
      "quality_rate": 95.1,
      "availability": 92.3,
      "capacity_units_per_hour": 1000
    }
  ]
}
```

### Actualizar estado de línea
```http
PATCH /production_lines?id=eq.line-uuid
```

**Body:**
```json
{
  "status": "maintenance",
  "notes": "Mantenimiento preventivo programado"
}
```

### Obtener métricas de línea
```http
GET /production_metrics?production_line_id=eq.line-uuid&timestamp=gte.2025-01-15T00:00:00Z
```

## Inventario

### Obtener items de inventario
```http
GET /inventory_items?select=*,inventory_locations(name,warehouse)
```

**Query Parameters:**
- `current_stock=lte.reorder_point` - Items bajo punto de reorder
- `category=eq.raw_materials` - Filtrar por categoría
- `location_id=eq.uuid` - Filtrar por ubicación

### Crear movimiento de inventario
```http
POST /inventory_movements
```

**Body:**
```json
{
  "item_id": "item-uuid",
  "movement_type": "out",
  "quantity": 50,
  "work_order_id": "wo-uuid",
  "location_from": "loc-from-uuid",
  "location_to": "loc-to-uuid",
  "operator_id": "operator-uuid",
  "notes": "Consumo para producción"
}
```

### Sincronizar inventario
```http
POST /inventory-sync-engine
```

**Body:**
```json
{
  "action": "full_sync",
  "inventoryData": {
    "mesSource": "SAP_MES",
    "items": [...]
  }
}
```

### Obtener alertas de inventario
```http
GET /alerts?source_type=eq.inventory&type=eq.inventory&order=created_at.desc
```

## Métricas de Producción

### Insertar métricas
```http
POST /production_metrics
```

**Body:**
```json
{
  "timestamp": "2025-01-15T10:30:00Z",
  "production_line_id": "line-uuid",
  "oee": 78.5,
  "availability": 92.3,
  "performance": 85.1,
  "quality": 95.2,
  "throughput": 850,
  "reject_rate": 4.8,
  "downtime_minutes": 45,
  "planned_production_time": 480,
  "actual_production_time": 435
}
```

### Obtener métricas OEE
```http
GET /production_metrics?oee=gte.70&timestamp=gte.2025-01-15T00:00:00Z
```

## Reportes

### Generar reporte
```http
POST /production_reports
```

**Body:**
```json
{
  "report_type": "oee",
  "period_start": "2025-01-01T00:00:00Z",
  "period_end": "2025-01-31T23:59:59Z",
  "production_line_ids": ["line-uuid-1", "line-uuid-2"],
  "format": "pdf",
  "generated_by": "user-uuid"
}
```

### Obtener reportes
```http
GET /production_reports?order=generated_at.desc&limit=20
```

## Alertas

### Crear alerta
```http
POST /alerts
```

**Body:**
```json
{
  "type": "production",
  "severity": "high",
  "title": "Línea de producción detenida",
  "message": "La línea A se ha detenido por más de 30 minutos",
  "source_id": "line-uuid",
  "source_type": "production_line",
  "metadata": {
    "downtime_reason": "Mantenimiento",
    "estimated_restart": "2025-01-15T12:00:00Z"
  }
}
```

### Obtener alertas
```http
GET /alerts?is_resolved=eq.false&order=created_at.desc&limit=50
```

### Confirmar alerta
```http
PATCH /alerts?id=eq.alert-uuid
```

**Body:**
```json
{
  "is_acknowledged": true,
  "acknowledged_by": "user-uuid",
  "acknowledged_at": "2025-01-15T11:30:00Z"
}
```

## Edge Functions

### Sincronización MES en tiempo real
```http
POST /mes-realtime-sync
```

**Body:**
```json
{
  "action": "sync_production_lines",
  "data": {
    "lines": [...]
  }
}
```

### Integración SAP MES
```http
POST /sap-mes-integration
```

**Body:**
```json
{
  "action": "get_oee_data",
  "workOrderData": {
    "date_range": "2025-01-01 to 2025-01-31"
  }
}
```

### Integración Siemens Opcenter
```http
POST /siemens-opcenter-integration
```

**Body:**
```json
{
  "action": "get_production_status",
  "productionData": {
    "lines": ["line-uuid"]
  }
}
```

### Integración Rockwell FactoryTalk
```http
POST /rockwell-factorytalk-integration
```

**Body:**
```json
{
  "action": "get_alarms",
  "alarmData": {
    "severity": ["high", "critical"],
    "plant_id": "plant_001"
  }
}
```

## Códigos de Error

### 400 Bad Request
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Los datos proporcionados no son válidos",
    "details": {
      "field": "order_number",
      "issue": "Este campo es requerido"
    }
  }
}
```

### 401 Unauthorized
```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Token de autenticación inválido o expirado"
  }
}
```

### 403 Forbidden
```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "No tienes permisos para acceder a este recurso"
  }
}
```

### 404 Not Found
```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "El recurso solicitado no existe"
  }
}
```

### 500 Internal Server Error
```json
{
  "error": {
    "code": "INTERNAL_ERROR",
    "message": "Error interno del servidor",
    "request_id": "req-123456"
  }
}
```

## Rate Limits

- **Autenticadas**: 1000 requests por hora
- **Sin autenticar**: 100 requests por hora
- **Edge Functions**: 500 requests por hora

## Formatos de Respuesta

### Respuesta exitosa estándar
```json
{
  "success": true,
  "data": {...},
  "meta": {
    "count": 100,
    "next": null,
    "prev": null
  },
  "timestamp": "2025-01-15T10:30:00Z"
}
```

### Respuesta con paginación
```json
{
  "data": [...],
  "meta": {
    "count": 100,
    "next": "https://api.com/items?offset=50",
    "prev": "https://api.com/items?offset=0"
  }
}
```

## Webhooks

### Configuración de Webhooks
Los webhooks permiten recibir notificaciones automáticas:

```json
{
  "webhook_url": "https://your-system.com/webhooks/mes",
  "events": ["work_order_created", "production_alert", "inventory_low"],
  "secret": "your-webhook-secret"
}
```

### Payload de ejemplo
```json
{
  "event": "work_order_created",
  "timestamp": "2025-01-15T10:30:00Z",
  "data": {
    "order_id": "wo-uuid",
    "order_number": "WO-2025-001",
    "status": "pending"
  }
}
```