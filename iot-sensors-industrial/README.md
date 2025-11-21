# Sistema IoT Industrial - Integración Completa de Sensores

Un sistema integral de monitoreo ambiental industrial con sensores IoT, protocolos industriales, edge computing y alertas automáticas.

## 🚀 Características Principales

### 📡 Sensores IoT Industriales
- **Temperatura**: Monitoreo ambiental y de equipos
- **Humedad**: Control de condiciones ambientales
- **Vibración**: Detección de anomalías en motores y maquinaria
- **Presión**: Monitoreo de sistemas hidráulicos y neumáticos
- **Flujo**: Medición de caudales en tuberías
- **Calidad del Aire**: AQI, CO2, PM2.5 para espacios de trabajo
- **Energía**: Voltaje, corriente, potencia

### 🔗 Protocolos Industriales
- **Modbus RTU/TCP**: Comunicación serie y Ethernet
- **OPC-UA**: Protocolo industrial seguro y estándar
- **MQTT**: Messaging para IoT ligero y eficiente
- **HTTP/HTTPS**: APIs REST para integración

### 🌐 Gateways IoT
- **Edge Computing**: Procesamiento local de datos
- **Agregación**: Consolidación de múltiples sensores
- **Protocol Translation**: Conversión entre protocolos
- **Local Storage**: Almacenamiento y buffering
- **Algorithms**: Filtros, detección de anomalías, predicciones

### 🔔 Sistema de Alertas
- **Umbrales Configurables**: Warning y Critical levels
- **Notificaciones**: Email, SMS, push notifications
- **Automatización**: Acciones automáticas basadas en reglas
- **Escalado**: Múltiples niveles de notificación

### 📊 Dashboard y Analytics
- **Monitoreo en Tiempo Real**: Actualizaciones live
- **Visualizaciones**: Gráficos, tendencias, mapas de calor
- **Reportes**: Exportación de datos y análisis históricos
- **KPIs**: Métricas de rendimiento del sistema

## 🏗️ Arquitectura del Sistema

```
┌─────────────────────────────────────────────────────────────┐
│                    Dashboard Industrial                      │
├─────────────────────────────────────────────────────────────┤
│  WebSocket Server  │  REST API  │  MQTT Broker              │
├─────────────────────────────────────────────────────────────┤
│              IoT Gateway Network                             │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐             │
│  │ Gateway 001 │ │ Gateway 002 │ │ Gateway 003 │             │
│  │ Modbus/TCP  │ │   OPC-UA    │ │    MQTT     │             │
│  └─────────────┘ └─────────────┘ └─────────────┘             │
├─────────────────────────────────────────────────────────────┤
│              Industrial Sensor Network                       │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐             │
│  │Temp/Hum │ │Vibration│ │Pressure │ │Flow/Air │             │
│  └─────────┘ └─────────┘ └─────────┘ └─────────┘             │
└─────────────────────────────────────────────────────────────┘
```

## 🛠️ Tecnologías Utilizadas

### Frontend
- **React 18** con TypeScript
- **Vite** para desarrollo y build
- **Tailwind CSS** para estilos
- **Framer Motion** para animaciones
- **Recharts** para visualizaciones
- **React Router** para navegación

### Comunicación
- **Socket.io** para WebSocket
- **MQTT.js** para protocolo MQTT
- **Modbus-serial** para Modbus
- **node-opcua** para OPC-UA

### Estado y Datos
- **React Context** para estado global
- **Custom Hooks** para lógica de negocio
- **Real-time updates** con WebSocket
- **Local Storage** para persistencia

## 📦 Instalación y Configuración

### Prerrequisitos
- Node.js 18+ 
- pnpm (recomendado) o npm
- Git

### Instalación

1. **Clonar el repositorio**
```bash
git clone <repository-url>
cd iot-sensors-industrial
```

2. **Instalar dependencias**
```bash
pnpm install
# o
npm install
```

3. **Configurar variables de entorno**
```bash
cp .env.example .env
# Editar .env con tus configuraciones
```

4. **Iniciar el servidor de desarrollo**
```bash
pnpm dev
# o
npm run dev
```

5. **Abrir en navegador**
```
http://localhost:5173
```

### Variables de Entorno Importantes

```env
# URL del servidor WebSocket
REACT_APP_IOT_API_URL=ws://localhost:3001

# Configuración MQTT
REACT_APP_MQTT_BROKER_URL=mqtt://localhost:1883

# Configuración OPC-UA
REACT_APP_OPCUA_ENDPOINT=opc.tcp://localhost:4840

# Configuración de alertas
REACT_APP_ALERT_CHECK_INTERVAL=30000
```

## 🎯 Uso del Sistema

### 1. Dashboard Principal
- **Vista General**: Estado de todos los sensores
- **Métricas en Tiempo Real**: KPIs del sistema
- **Tendencias**: Gráficos históricos
- **Estado de Gateways**: Monitoreo de conectividad

### 2. Gestión de Sensores
- **Lista Detallada**: Todos los sensores con estado
- **Configuración**: Umbrales y parámetros
- **Calibración**: Herramientas de mantenimiento
- **Historial**: Datos históricos por sensor

### 3. Protocolos Industriales
- **Modbus**: Configuración RTU/TCP
- **OPC-UA**: Seguridad y certificados
- **MQTT**: Topics y QoS
- **Monitoreo**: Latencia y throughput

### 4. Sistema de Alertas
- **Lista de Alertas**: Estado y prioridad
- **Reconocimiento**: Gestión de alertas
- **Reglas**: Configuración de umbrales
- **Notificaciones**: Email/SMS setup

## 🔧 Configuración Avanzada

### Sensores Modbus
```javascript
{
  protocol: 'modbus',
  deviceAddress: 1,
  functionCode: 3,
  registerAddress: 40001,
  registerCount: 2,
  dataType: 'float32'
}
```

### Sensores OPC-UA
```javascript
{
  protocol: 'opcua',
  endpointUrl: 'opc.tcp://192.168.1.100:4840',
  nodeId: 'ns=2;s=Sensor.Temperature',
  securityPolicy: 'Basic256Sha256',
  securityMode: 'SignAndEncrypt'
}
```

### Sensores MQTT
```javascript
{
  protocol: 'mqtt',
  brokerUrl: 'mqtt://192.168.1.200:1883',
  topic: 'sensors/temperature/001',
  qos: 1,
  clientId: 'temp-sensor-001'
}
```

## 🚨 Sistema de Alertas

### Tipos de Alertas
- **Críticas**: Umbrales críticos excedidos
- **Advertencias**: Umbrales de warning
- **Dispositivo Offline**: Pérdida de comunicación
- **Error de Comunicación**: Problemas de red

### Acciones Automatizadas
```javascript
{
  type: 'automation',
  triggers: ['threshold_exceeded', 'device_offline'],
  actions: ['send_email', 'stop_equipment', 'scale_up_alert']
}
```

### Configuración de Umbrales
```javascript
{
  thresholds: {
    warning: { min: 15, max: 35 },
    critical: { min: 10, max: 40 }
  }
}
```

## 📊 Edge Computing

### Algoritmos Disponibles
- **Detección de Anomalías**: Machine learning local
- **Filtros**: Promedio móvil, mediana
- **Agregación**: Compilación de datos
- **Predicción**: Modelos de forecasting
- **Threshold Monitoring**: Monitoreo de umbrales

### Configuración de Gateway
```javascript
{
  edgeComputing: {
    enabled: true,
    processingInterval: 5,
    localStorage: 32,
    algorithms: [
      {
        name: 'Temperature Anomaly Detection',
        type: 'anomaly_detection',
        enabled: true,
        configuration: { sensitivity: 0.8 }
      }
    ]
  }
}
```

## 🔐 Seguridad

### OPC-UA Security
- **Certificados X.509**: Autenticación mutua
- **AES-256**: Cifrado de datos
- **Security Policies**: Basic256Sha256, etc.

### MQTT Security
- **TLS 1.3**: Cifrado de transporte
- **Username/Password**: Autenticación
- **Topic ACL**: Control de acceso

### Modbus Security
- **Firewall**: Segmentación de red
- **VPN**: Acceso remoto seguro
- **Network Isolation**: Red dedicada

## 📈 Monitoreo y Mantenimiento

### KPIs del Sistema
- **Disponibilidad**: Uptime de sensores
- **Latencia**: Tiempo de respuesta
- **Throughput**: Mensajes procesados/seg
- **Data Integrity**: Porcentaje de datos válidos

### Mantenimiento Preventivo
- **Calibración**: Programación automática
- **Health Checks**: Verificación de estado
- **Backup**: Respaldo de configuraciones
- **Updates**: Actualizaciones de firmware

## 🔄 APIs y Integración

### REST API Endpoints
```
GET    /api/sensors           # Lista de sensores
GET    /api/sensors/:id       # Detalles de sensor
POST   /api/sensors/:id/command # Enviar comando
GET    /api/readings          # Lecturas
GET    /api/alerts            # Alertas
POST   /api/alerts/:id/ack    # Reconocer alerta
```

### WebSocket Events
```javascript
'sensor_reading'    // Nueva lectura de sensor
'gateway_status'    // Estado de gateway
'alert'            // Nueva alerta
'metrics'          // Métricas del sistema
'connection_status' // Estado de conexión
```

## 🧪 Simulación y Testing

### Datos Simulados
El sistema incluye simulación completa de:
- **Sensores**: Valores realistas con variación
- **Alertas**: Generación basada en umbrales
- **Gateways**: Estado de conectividad
- **Protocolos**: Comunicación simulada

### Habilitar Simulación
```javascript
// En iotService.ts
const SIMULATION_MODE = true;

// Datos simulados se generan automáticamente
const mockSensors = generateMockSensorData();
const mockReadings = generateMockSensorReadings(mockSensors);
```

## 🏭 Casos de Uso Industriales

### 1. Fábrica Automotriz
- **Temperatura**: Hornos y motores
- **Vibración**: Líneas de producción
- **Presión**: Sistemas hidráulicos
- **Calidad del Aire**: Pintura y soldadura

### 2. Planta Química
- **Temperatura**: Reactores
- **Presión**: Sistemas de proceso
- **Flujo**: Materiales peligrosos
- **CO2**: Seguridad laboral

### 3. Data Center
- **Temperatura**: Servidores
- **Humidad**: Condiciones óptimas
- **Flujo**: Sistemas de refrigeración
- **Energía**: Eficiencia energética

## 📚 Documentación Adicional

- [Guías de Protocolos Industriales](./docs/protocols.md)
- [Configuración de Gateways](./docs/gateways.md)
- [Sistema de Alertas](./docs/alerts.md)
- [Edge Computing](./docs/edge-computing.md)
- [API Reference](./docs/api.md)
- [Troubleshooting](./docs/troubleshooting.md)

## 🤝 Contribuciones

1. Fork del repositorio
2. Crear rama feature (`git checkout -b feature/AmazingFeature`)
3. Commit cambios (`git commit -m 'Add AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abrir Pull Request

## 📄 Licencia

Este proyecto está bajo la Licencia MIT. Ver `LICENSE` para más detalles.

## 🆘 Soporte

Para soporte técnico:
- 📧 Email: support@iotindustrial.com
- 📞 Phone: +34 XXX XXX XXX
- 💬 Chat: [Sistema de soporte en vivo]
- 📖 Documentación: [Wiki del proyecto]

## 🔮 Roadmap

### Próximas Funcionalidades
- [ ] **Machine Learning**: Predicción de fallos
- [ ] **Digital Twins**: Gemelos digitales de equipos
- [ ] **Mobile App**: Aplicación móvil nativa
- [ ] **Advanced Analytics**: Análisis predictivo
- [ ] **Multi-tenant**: Soporte para múltiples clientes
- [ ] **Cloud Integration**: Integración con AWS/Azure/GCP

### Versión 3.0
- [ ] **5G Support**: Conectividad 5G
- [ ] **AI Vision**: Visión artificial para QA
- [ ] **Blockchain**: Trazabilidad inmutable
- [ ] **AR/VR**: Interfaces de realidad aumentada

---

## 🏆 Reconocimientos

- Equipo de desarrollo IoT Industrial
- Comunidad de protocolos industriales
- Contribuidores open source
- Beta testers y early adopters

---

**Sistema IoT Industrial v2.0** - Transformando la industria con conectividad inteligente 🚀