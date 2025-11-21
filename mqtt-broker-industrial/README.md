# 🏭 MQTT Broker Industrial Robusto

Sistema MQTT broker optimizado para comunicación IoT industrial con alta disponibilidad, seguridad TLS, clustering, y integración completa con el sistema de inventario empresarial.

## ✨ Características Principales

### 🔒 Seguridad y Autenticación
- **TLS/SSL** encryption end-to-end
- **Autenticación mutua** con certificados X.509
- **Rate limiting** y protección contra ataques
- **RBAC** (Role-Based Access Control)
- **Audit logging** completo

### 📊 QoS y Confiabilidad
- **QoS Levels**: 0 (At most once), 1 (At least once), 2 (Exactly once)
- **Persistent sessions** para clientes desconectados
- **Message persistence** en disco
- **Auto-reconnect** inteligente
- **Circuit breakers** para tolerancia a fallos

### 🏗️ Arquitectura Industrial
- **Topic hierarchies** jerárquicas por planta/línea/sensor
- **Wildcard subscriptions** optimizadas
- **Retained messages** para estado de sistemas
- **Last Will Testament** para detección de fallos
- **Broadcast capabilities** para comandos globales

### 🚀 Clustering y Alta Disponibilidad
- **Multi-broker clustering** con Mosquitto
- **Load balancing** automático
- **Failover automático** en < 30 segundos
- **Data synchronization** entre brokers
- **Health monitoring** continuo

### 📈 Monitoring y Observabilidad
- **Métricas en tiempo real** con Prometheus
- **Dashboards Grafana** especializados
- **Alertas inteligentes** para anomalías
- **Performance analytics** detallados
- **Message flow tracing**

### 🔗 Integración con Sistema de Inventario
- **Real-time inventory updates** via MQTT
- **Automated stock level monitoring**
- **Predictive maintenance alerts**
- **Equipment status synchronization**
- **Supply chain notifications**

## 🏗️ Arquitectura del Sistema

```
┌─────────────────────────────────────────────────────────────┐
│                     MQTT Broker Cluster                     │
├─────────────────────────────────────────────────────────────┤
│  Broker-1    │  Broker-2    │  Broker-3    │  Load Balancer │
│  (Primary)   │  (Secondary) │  (Secondary) │                │
│  :1883       │  :1884       │  :1885       │  :8883         │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                   Industrial IoT Devices                    │
├─────────────────────────────────────────────────────────────┤
│  Sensors  │  PLCs  │  HMIs  │  SCADA  │  Mobile  │  APIs   │
│  :1883    │  :1883 │  :1883 │  :1883  │   :1883  │ :1883   │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│              Integration Layer & Inventory                  │
├─────────────────────────────────────────────────────────────┤
│  Inventory Service  │  Analytics Service  │  Alerts System  │
└─────────────────────────────────────────────────────────────┘
```

## 🚀 Instalación Rápida

### Opción 1: Docker Compose (Desarrollo)
```bash
cd mqtt-broker-industrial
docker-compose up -d

# Acceder a servicios
# MQTT Broker: mqtt://localhost:1883
# WebSocket: ws://localhost:9001
# Grafana: http://localhost:3001
# Prometheus: http://localhost:9091
```

### Opción 2: Kubernetes (Producción)
```bash
# Aplicar manifiestos
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/secrets.yaml
kubectl apply -f k8s/configmaps.yaml
kubectl apply -f k8s/brokers/
kubectl apply -f k8s/monitoring/
kubectl apply -f k8s/ingress.yaml

# Verificar estado
kubectl get pods -n mqtt-industrial
```

### Opción 3: Script de Instalación Automática
```bash
# Instalación completa automática
./scripts/install-mqtt-cluster.sh --env production --cluster-size 3

# Instalación con integración de inventario
./scripts/install-mqtt-cluster.sh --env production --inventory-integration
```

## 📡 APIs y Conectividad

### Conectores Disponibles
- **MQTT TCP**: mqtt://broker:1883 (con QoS)
- **MQTT WebSocket**: ws://broker:9001 (browser-friendly)
- **MQTT over TLS**: mqtts://broker:8883 (encrypted)
- **MQTT over WSS**: wss://broker:8083 (secure websocket)

### SDKs Soportados
- **Python**: paho-mqtt, asyncio-mqtt
- **JavaScript**: mqtt.js, WebSockets
- **Java**: Eclipse Paho, Spring Boot Integration
- **C/C++**: libmosquitto, Eclipse Paho C
- **Go**: eclipse/paho.mqtt.golang
- **Rust**: rumqttc, mqtt-client

## 📊 Topic Hierarchy Industrial

### Estructura Jerárquica
```
# Jerarquía Principal
factory/{plant_id}/line/{line_id}/station/{station_id}/sensor/{sensor_id}
factory/{plant_id}/line/{line_id}/machine/{machine_id}/status
factory/{plant_id}/line/{line_id}/machine/{machine_id}/commands
factory/{plant_id}/inventory/{location}/stock/{product_id}
factory/{plant_id}/maintenance/{equipment_id}/alerts

# Comandos Globales
commands/factory/{plant_id}/shutdown
commands/factory/{plant_id}/maintenance-mode
commands/line/{line_id}/stop
commands/line/{line_id}/resume

# Estados del Sistema
status/factory/{plant_id}/health
status/factory/{plant_id}/inventory/alerts
status/cluster/{broker_id}/performance
```

### QoS por Topic
- **sensor/#**: QoS 1 (confiable)
- **commands/#**: QoS 2 (exacto)
- **status/#**: QoS 0 (tiempo real)
- **inventory/#**: QoS 1 (crítico)

## 🔧 Configuración Avanzada

### Variables de Entorno
```bash
# Cluster Configuration
MQTT_CLUSTER_SIZE=3
MQTT_BROKER_ID=broker-1
MQTT_CLUSTER_SEEDS=broker-1:1883,broker-2:1883,broker-3:1883

# Security
MQTT_TLS_ENABLED=true
MQTT_CA_CERT_PATH=/certs/ca.pem
MQTT_SERVER_CERT_PATH=/certs/server.pem
MQTT_SERVER_KEY_PATH=/certs/server.key
MQTT_REQUIRE_CERT=true

# Performance
MQTT_MAX_CONNECTIONS=10000
MQTT_MESSAGE_SIZE_LIMIT=1048576
MQTT_KEEPALIVE_INTERVAL=60

# Inventory Integration
INVENTORY_SERVICE_URL=http://inventory-service:3002
INVENTORY_API_KEY=your-api-key
MQTT_TO_INVENTORY_TOPIC=factory/+/inventory/+/stock/#
```

## 📈 Monitoring y Alertas

### Dashboards Grafana
- **MQTT Broker Performance**: Métricas de throughput, latencia, errores
- **IoT Device Health**: Estado de dispositivos conectados, desconexiones
- **Message Flow Analysis**: Patrones de tráfico, topic usage
- **Cluster Health**: Estado de brokers, sincronización, failover
- **Inventory Integration**: Sincronización con sistema de inventario

### Alertas Automáticas
- **Broker Down**: Un broker no responde > 30 segundos
- **High Latency**: Latencia promedio > 500ms por 5 minutos
- **Connection Flood**: > 100 nuevas conexiones/minuto
- **Message Backlog**: Mensajes pendientes > 1000
- **Inventory Sync Failure**: Fallo en sincronización > 60 segundos
- **Security Alert**: Intento de conexión no autorizado

## 🔗 Integración con Sistema de Inventario

### Funcionalidades Integradas
1. **Real-time Stock Updates**: Actualizaciones automáticas de inventario via MQTT
2. **Predictive Maintenance**: Alertas de mantenimiento basadas en IoT
3. **Supply Chain Notifications**: Notificaciones automáticas de reorden
4. **Equipment Tracking**: Seguimiento en tiempo real de equipos
5. **Automated Reordering**: Reorden automático basado en umbrales

### API Integration
```javascript
// Ejemplo de integración con inventario
const mqtt = require('mqtt');
const client = mqtt.connect('mqtt://broker:1883', {
  clientId: 'inventory-updater',
  username: 'inventory-service',
  password: 'secure-password'
});

client.on('connect', () => {
  // Suscribirse a cambios de stock
  client.subscribe('factory/+/inventory/+/stock/#');
  
  // Publicar actualización de stock
  client.publish(
    'factory/plant-01/inventory/warehouse-01/stock/product-123',
    JSON.stringify({
      productId: 'product-123',
      quantity: 150,
      timestamp: new Date().toISOString(),
      source: 'iot-scanner'
    }),
    { qos: 1, retain: false }
  );
});

client.on('message', (topic, message) => {
  const stockUpdate = JSON.parse(message);
  // Actualizar sistema de inventario
  updateInventoryDatabase(stockUpdate);
});
```

## 🛠️ Gestión y Operaciones

### Comandos Útiles
```bash
# Ver estado del cluster
./scripts/cluster-status.sh

# Reiniciar broker específico
kubectl rollout restart deployment/mqtt-broker-1 -n mqtt-industrial

# Ver métricas en tiempo real
kubectl port-forward svc/prometheus -n mqtt-industrial 9091:9090
curl http://localhost:9091/api/v1/query?query=mqtt_connections_total

# Simular carga de prueba
./scripts/load-test.sh --clients 1000 --duration 300s

# Backup de configuración
./scripts/backup-config.sh --output backup-$(date +%Y%m%d).tar.gz
```

### Troubleshooting
```bash
# Ver logs detallados
kubectl logs -f deployment/mqtt-broker-1 -n mqtt-industrial --tail=100

# Verificar conexiones activas
docker exec mqtt-broker-industrial mosquitto_clients -h localhost -p 1883 -t '#' -v

# Test de conectividad
./scripts/test-connectivity.sh --broker broker-1 --port 1883

# Analizar rendimiento
kubectl exec -it deployment/mqtt-broker-1 -n mqtt-industrial -- \
  /opt/mosquitto/tools/mosquitto_pub -h localhost -p 1883 \
  -t performance/test -m "load test" -q 1
```

## 📚 Documentación Técnica

### Guías Detalladas
- **[📐 Arquitectura Técnica](docs/TECHNICAL_ARCHITECTURE.md)**: Diseño completo del sistema
- **[🔒 Configuración de Seguridad](docs/SECURITY_CONFIG.md)**: Certificados, autenticación, TLS
- **[📊 Monitoring Setup](docs/MONITORING_SETUP.md)**: Métricas, alertas, dashboards
- **[🔗 API Integration](docs/API_INTEGRATION.md)**: Integración con servicios existentes
- **[🛠️ Deployment Guide](docs/DEPLOYMENT.md)**: Despliegue en diferentes entornos

### Ejemplos de Código
- **[Python Integration](../examples/python/):** Ejemplos de integración en Python
- **[JavaScript Integration](../examples/javascript/):** SDK para Node.js y browsers
- **[Java Integration](../examples/java/):** Cliente MQTT para Java
- **[Rust Integration](../examples/rust/):** Cliente MQTT para Rust

## 🤝 Contribución

### Desarrollo
```bash
# Configurar entorno local
./scripts/setup-dev-env.sh

# Ejecutar tests
./scripts/run-tests.sh

# Validar configuración
./scripts/validate-config.sh

# Linter y formateo
./scripts/lint-and-format.sh
```

### Testing
- **Unit Tests**: Verificación de componentes individuales
- **Integration Tests**: Pruebas de integración entre brokers
- **Load Tests**: Pruebas de carga y rendimiento
- **Security Tests**: Validación de seguridad y TLS
- **Failover Tests**: Pruebas de alta disponibilidad

## 📞 Soporte

Para soporte técnico y desarrollo:
- **Issues**: GitHub Issues del proyecto
- **Documentation**: Documentación completa en `/docs`
- **Examples**: Ejemplos prácticos en `/examples`
- **Community**: Discord/Slack para desarrolladores

---

**🏭 Sistema MQTT Broker Industrial listo para entornos de producción con alta disponibilidad y seguridad enterprise.**
