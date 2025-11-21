# Sistema Completo de Notificaciones Push Geolocalizadas

## 🚀 Implementación Completa

Este sistema implementa un sistema completo de notificaciones push geolocalizadas con las siguientes características:

### ✨ Características Principales

1. **🔔 Notificaciones Push** - Compatible con Firebase y Expo
2. **📍 Geolocalización GPS** - Seguimiento en tiempo real de ubicación
3. **🏢 Geofencing** - Alertas basadas en proximidad a almacenes
4. **📦 Alertas de Stock** - Notificaciones automáticas de inventario bajo
5. **🌡️ Alertas IoT** - Monitoreo de sensores de temperatura, presión, vibración
6. **⚙️ Workflows Pendientes** - Notificaciones de procesos y tareas
7. **🔐 Permisos y Preferencias** - Control granular de notificaciones
8. **📊 Centro de Notificaciones** - Gestión centralizada de alertas

## 🏗️ Arquitectura del Sistema

### Backend (Supabase Edge Functions)

#### 1. **geolocated-push-notifications**
Función principal que maneja:
- Registro de tokens push
- Solicitud de permisos
- Actualización de ubicación
- Envío de notificaciones por tipo:
  - Alertas de stock bajo
  - Alertas IoT de sensores
  - Notificaciones de workflows
  - Alertas basadas en ubicación

#### 2. **stock-alert-processor**
Procesador avanzado de alertas de stock:
- Análisis de niveles mínimos/máximos
- Detección de tendencias de consumo
- Alertas predictivas de agotamiento
- Integración con notificaciones push

#### 3. **iot-alert-processor**
Procesador de alertas IoT:
- Monitoreo de múltiples tipos de sensores
- Umbrales configurables por dispositivo
- Análisis de fluctuaciones
- Predicción de mantenimiento

### Frontend (React + TypeScript)

#### 1. **usePushNotifications Hook**
Hook personalizado que maneja:
- Verificación de soporte del navegador
- Registro de Service Worker
- Gestión de permisos
- Registro de tokens push
- Seguimiento de ubicación
- Envío de notificaciones de prueba

#### 2. **NotificationPreferences Component**
Interfaz completa para configurar:
- Permisos de notificaciones push
- Permisos de geolocalización
- Configuración de geofencing
- Pruebas del sistema

#### 3. **NotificationCenter Component**
Centro de notificaciones que muestra:
- Notificaciones en tiempo real
- Filtros por tipo y prioridad
- Marcado como leído
- Detalles de notificaciones

#### 4. **Service Worker (PWA)**
Maneja:
- Recepción de notificaciones push
- Cache de recursos offline
- Interacción con notificaciones
- Background sync

## 📊 Base de Datos

### Tablas Principales

1. **push_tokens** - Tokens de dispositivos para notificaciones
2. **user_locations** - Ubicaciones GPS de usuarios
3. **warehouse_geofences** - Definición de áreas geográficas
4. **location_tracking** - Historial de seguimiento de ubicación
5. **push_notifications** - Notificaciones enviadas
6. **push_notification_delivery_log** - Log de entregas
7. **notification_permissions** - Configuración de permisos
8. **iot_devices** - Dispositivos IoT
9. **iot_alerts** - Alertas de sensores
10. **iot_sensor_data** - Datos históricos de sensores

### Categorías de Notificaciones

- 📦 **stock_alert** - Alertas de inventario bajo
- 🌡️ **iot_alert** - Alertas de sensores IoT
- ⚙️ **workflow_pending** - Workflows y procesos pendientes
- 📍 **location_based** - Notificaciones por ubicación
- 🔧 **system_maintenance** - Mantenimiento del sistema
- 🔐 **security_alert** - Alertas de seguridad
- 🚚 **delivery_notification** - Notificaciones de entregas
- ✅ **quality_control** - Control de calidad

## 🛠️ Configuración e Instalación

### 1. Aplicar Migraciones

```bash
# Aplicar migraciones del sistema de notificaciones
supabase db push
```

### 2. Desplegar Edge Functions

```bash
# Desplegar función principal de notificaciones
supabase functions deploy geolocated-push-notifications

# Desplegar procesador de alertas de stock
supabase functions deploy stock-alert-processor

# Desplegar procesador de alertas IoT
supabase functions deploy iot-alert-processor
```

### 3. Configurar Variables de Entorno

En Supabase Dashboard, configurar:

```env
FIREBASE_SERVER_KEY=tu_firebase_server_key
EXPO_ACCESS_TOKEN=tu_expo_access_token
VAPID_PUBLIC_KEY=tu_vapid_public_key
VAPID_PRIVATE_KEY=tu_vapid_private_key
```

### 4. Configurar PWA

1. Asegurar que `manifest.json` está configurado correctamente
2. Verificar que el Service Worker está registrado
3. Configurar icons de notificaciones
4. Habilitar HTTPS para producción

## 📱 Uso del Sistema

### Para Usuarios

1. **Configurar Permisos**
   ```typescript
   // El usuario debe otorgar permisos en el navegador
   const hasPermission = await requestNotificationPermission();
   ```

2. **Ver Notificaciones**
   ```typescript
   // Las notificaciones aparecen en el NotificationCenter
   setShowNotificationCenter(true);
   ```

3. **Configurar Preferencias**
   ```typescript
   // Acceso a configuración detallada
   setShowPreferences(true);
   ```

### Para Desarrolladores

1. **Enviar Notificación de Stock**
   ```typescript
   const response = await supabase.functions.invoke('geolocated-push-notifications', {
     body: {
       action: 'send_stock_alert',
       notification_data: {
         product_id: 'uuid',
         product_name: 'Válvula 2"',
         current_stock: 5,
         minimum_stock: 10,
         severity: 'high'
       }
     }
   });
   ```

2. **Enviar Alerta IoT**
   ```typescript
   const response = await supabase.functions.invoke('geolocated-push-notifications', {
     body: {
       action: 'send_iot_alert',
       notification_data: {
         device_id: 'TEMP_SENSOR_001',
         device_name: 'Sensor Tanque Principal',
         sensor_type: 'temperature',
         sensor_value: 85,
         threshold_value: 80,
         severity: 'critical'
       }
     }
   });
   ```

3. **Actualizar Ubicación**
   ```typescript
   const response = await supabase.functions.invoke('geolocated-push-notifications', {
     body: {
       action: 'update_location',
       user_id: 'user-uuid',
       location_data: {
         latitude: -12.046373,
         longitude: -77.042754,
         accuracy: 10
       }
     }
   });
   ```

## 🎯 Tipos de Notificaciones

### 1. Alertas de Stock Bajo
- **Trigger**: Nivel de stock ≤ mínimo configurado
- **Severidad**: medium, high, critical
- **Canales**: push, email, SMS
- **Geolocalización**: Opcional

### 2. Alertas IoT
- **Trigger**: Valores fuera de umbral del sensor
- **Tipos**: temperatura, presión, vibración, flujo, humedad
- **Severidad**: normal, high, critical
- **Canales**: push, email
- **Geolocalización**: Sí (ubicación del dispositivo)

### 3. Workflows Pendientes
- **Trigger**: Tarea asignada sin completar
- **Severidad**: normal, high
- **Canales**: push, email
- **Geolocalización**: No

### 4. Alertas Basadas en Ubicación
- **Trigger**: Entrada/salida de geofence
- **Severidad**: normal
- **Canales**: push
- **Geolocalización**: Requerida

## 🔧 Configuración Avanzada

### Geofencing

```sql
-- Crear geofence de almacén
INSERT INTO warehouse_geofences (
  warehouse_id,
  name,
  latitude,
  longitude,
  radius_meters,
  alert_on_enter,
  alert_on_exit
) VALUES (
  'warehouse-uuid',
  'Almacén Principal',
  -12.046373,
  -77.042754,
  100,
  true,
  true
);
```

### Dispositivos IoT

```sql
-- Registrar dispositivo IoT
INSERT INTO iot_devices (
  device_id,
  device_name,
  sensor_type,
  location_id,
  thresholds
) VALUES (
  'TEMP_001',
  'Sensor Temperatura Tanque 1',
  'temperature',
  'location-uuid',
  '{
    "min_threshold": 15,
    "max_threshold": 75,
    "critical_min": 10,
    "critical_max": 80
  }'
);
```

### Preferencias de Usuario

```sql
-- Configurar preferencias por categoría
INSERT INTO user_notification_category_preferences (
  user_id,
  category_id,
  enabled,
  channels,
  quiet_hours_start,
  quiet_hours_end
) VALUES (
  'user-uuid',
  'category-uuid',
  true,
  ARRAY['push', 'email'],
  '22:00:00',
  '08:00:00'
);
```

## 📊 Monitoreo y Analytics

### Métricas Disponibles

1. **Tasa de Entrega**: Porcentaje de notificaciones entregadas exitosamente
2. **Tasa de Clic**: Porcentaje de usuarios que interactúan con notificaciones
3. **Tiempo de Respuesta**: Tiempo promedio desde envío hasta lectura
4. **Errores**: Logs de fallos en entrega

### Consultas Útiles

```sql
-- Notificaciones del día
SELECT 
  notification_type,
  COUNT(*) as total,
  COUNT(*) FILTER (WHERE is_read = true) as read_count
FROM push_notifications 
WHERE DATE(created_at) = CURRENT_DATE
GROUP BY notification_type;

-- Dispositivos IoT con alertas activas
SELECT 
  d.device_name,
  d.sensor_type,
  COUNT(a.id) as active_alerts
FROM iot_devices d
LEFT JOIN iot_alerts a ON d.id = a.device_id AND a.is_active = true
WHERE d.is_active = true
GROUP BY d.id, d.device_name, d.sensor_type;

-- Usuarios por ubicación
SELECT 
  COUNT(*) as total_users,
  COUNT(*) FILTER (WHERE location_enabled = true) as location_enabled
FROM notification_permissions;
```

## 🔒 Seguridad

### Permisos (RLS)

- Los usuarios solo pueden acceder a sus propios tokens push
- Las notificaciones son privadas por usuario
- Los dispositivos IoT son visibles para usuarios autenticados
- Las geofences son visibles para todos los usuarios autenticados

### Validación de Datos

- Tokens push únicos por usuario
- Coordenadas GPS validadas
- Umbrales de sensores verificados
- Fechas de expiración configuradas

## 🚀 Despliegue en Producción

### Checklist Pre-Despliegue

- [ ] Aplicar todas las migraciones
- [ ] Desplegar edge functions
- [ ] Configurar variables de entorno
- [ ] Configurar Firebase/Expo
- [ ] Generar claves VAPID
- [ ] Configurar HTTPS
- [ ] Probar en múltiples navegadores
- [ ] Verificar permisos de ubicación

### Monitoreo Post-Despliegue

1. **Logs de Edge Functions**
   ```bash
   supabase functions logs geolocated-push-notifications
   ```

2. **Métricas de Base de Datos**
   ```sql
   -- Verificar performance de consultas
   SELECT query, calls, total_time 
   FROM pg_stat_statements 
   WHERE query LIKE '%push_notifications%';
   ```

3. **Alertas del Sistema**
   - Notificaciones fallidas > 5%
   - Dispositivos IoT offline > 10 min
   - Errores de geolocalización > 1%

## 📚 API Reference

### Edge Function: geolocated-push-notifications

#### Actions Disponibles:

1. **register_push_token**
   - Registra token push del dispositivo
   - Actualiza información del dispositivo

2. **request_permissions**
   - Configura permisos de usuario
   - Sincroniza con navegador

3. **update_location**
   - Actualiza ubicación del usuario
   - Verifica triggers de geofencing

4. **send_stock_alert**
   - Envía alerta de stock bajo
   - Determina severidad automáticamente

5. **send_iot_alert**
   - Envía alerta de sensor IoT
   - Procesa múltiples tipos de sensores

6. **send_workflow_notification**
   - Envía notificación de workflow
   - Incluye información de asignatario

7. **send_location_based_notification**
   - Envía notificación basada en ubicación
   - Incluye datos de geofencing

8. **get_notification_preferences**
   - Obtiene configuración del usuario
   - Incluye categorías y permisos

9. **update_notification_preferences**
   - Actualiza preferencias por categoría
   - Configura silenciado y horarios

10. **get_unread_notifications**
    - Obtiene notificaciones no leídas
    - Soporte para paginación

## 🐛 Resolución de Problemas

### Problemas Comunes

1. **Notificaciones no se muestran**
   - Verificar permisos del navegador
   - Comprobar registro del Service Worker
   - Validar token push

2. **Geolocalización no funciona**
   - Verificar permisos de ubicación
   - Comprobar configuración HTTPS
   - Validar coordenadas GPS

3. **Alertas IoT no se generan**
   - Verificar configuración de umbrales
   - Comprobar conexión del dispositivo
   - Validar formato de datos del sensor

4. **Performance lenta**
   - Revisar índices de base de datos
   - Optimizar consultas frecuentes
   - Configurar limpieza automática

### Logs de Debug

```typescript
// Habilitar logs detallados en desarrollo
localStorage.setItem('debug_notifications', 'true');

// Verificar estado del sistema
console.log({
  isSupported: isPushSupported,
  permission: getCurrentPermission(),
  serviceWorker: await navigator.serviceWorker.getRegistration(),
  pushSubscription: await getPushSubscription()
});
```

## 📞 Soporte

Para soporte técnico o reportar bugs:

1. Revisar logs de Edge Functions
2. Verificar configuración de permisos
3. Comprobar estado de dispositivos IoT
4. Validar configuración de geofences

---

**Versión**: 1.0.0  
**Fecha**: 2025-11-03  
**Autor**: Sistema de Notificaciones Push Geolocalizadas  
**Estado**: ✅ Implementación Completa y Funcional