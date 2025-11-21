# Sistema de Conectividad MES (Manufacturing Execution Systems)

## 📋 Descripción

Sistema integral de conectividad MES que permite la integración bidireccional con los principales sistemas de ejecución de manufactura empresariales, incluyendo SAP MES, Siemens Opcenter, Rockwell FactoryTalk y otros sistemas industriales.

### 🎯 Objetivos Principales
- **Conectar múltiples sistemas MES** en una plataforma unificada
- **Sincronización bidireccional** de datos de producción e inventario
- **Monitoreo en tiempo real** de líneas de producción y equipos
- **Generación automática** de reportes y análisis predictivo
- **Gestión centralizada** de órdenes de trabajo y calidad

## ⭐ Funcionalidades Principales

### 🔗 Integración con Sistemas MES
- **SAP MES**: Integración completa con Manufacturing Execution System de SAP
- **Siemens Opcenter**: Conexión con el sistema Opcenter de Siemens
- **Rockwell FactoryTalk**: Integración con FactoryTalk de Rockwell Automation
- **APIs RESTful**: Interfaces estándar para integración con cualquier sistema MES
- **Protocolos Industriales**: OPC-UA, Modbus, MQTT para dispositivos IoT
- **Sincronización Automática**: Bidireccional con resolución de conflictos
- **Monitoreo de Conectividad**: Health checks y alertas de desconexión

### 📊 Tracking de Órdenes de Trabajo
- **Órdenes en Tiempo Real**: Seguimiento completo del ciclo de vida de órdenes
- **Estados de Producción**: Visualización de estado actual de cada orden
- **Progreso de Fabricación**: Métricas en tiempo real del progreso
- **Histórico Completo**: Registro detallado de todas las órdenes procesadas
- **Gestión de Prioridades**: Asignación y repriorización automática
- **Asignación de Recursos**: Gestión de operadores y equipos

### 🔄 Sincronización de Inventarios
- **Tiempo Real**: Sincronización bidireccional instantánea
- **Inventarios Multi-Ubicación**: Gestión de múltiples almacenes y líneas
- **Alertas Automáticas**: Notificaciones de stock crítico y reorder points
- **Reconciliación**: Resolución automática de diferencias de inventario
- **Movimientos Traceables**: Tracking completo de todos los movimientos
- **Análisis ABC**: Clasificación y optimización de inventarios

### 📈 Reportes de Producción
- **KPIs de Manufactura**: OEE, Throughput, Quality Metrics
- **Dashboards Ejecutivos**: Visualización en tiempo real de métricas clave
- **Reportes Automatizados**: Generación programada de reportes
- **Análisis Predictivo**: Machine Learning para predicción de tendencias
- **Exportación Multi-formato**: PDF, Excel, CSV, JSON
- **Reportes Personalizados**: Configuración de templates y layouts

### 🏭 Interfaces de Producción
- **Line HMI**: Interfaces de operador para líneas de producción
- **SCADA Integration**: Conexión con sistemas SCADA
- **Device Connectivity**: Integración con sensores y actuadores
- **MES Dashboard**: Dashboard centralizado para supervisión
- **Alarmas en Tiempo Real**: Sistema de alertas inteligentes
- **Control Remoto**: Capacidad de control desde dashboard central

## 🏗️ Arquitectura Técnica

### Frontend
- **React 18** con TypeScript - Framework moderno y type-safe
- **Tailwind CSS** - Diseño responsive y personalizable
- **Real-time Updates** - WebSockets para actualizaciones instantáneas
- **Dashboard Industrial** - Gráficos avanzados con Chart.js/Recharts
- **PWA Ready** - Aplicación web progresiva
- **Mobile Responsive** - Optimizado para tablets y móviles

### Backend
- **Supabase** - Database + Auth + Edge Functions + Storage
- **PostgreSQL** - Base de datos relacional robusta
- **Edge Functions** - Procesamiento serverless en tiempo real
- **WebSocket** - Actualizaciones instantáneas bidireccionales
- **JWT Authentication** - Autenticación segura y escalable
- **Row Level Security** - Control de acceso granular

### Integraciones
- **SAP MES**: RFC, OData APIs, y conectores customizados
- **Siemens Opcenter**: REST APIs y OPC-UA
- **Rockwell FactoryTalk**: FactoryTalk APIs con certificados SSL
- **IoT Protocols**: MQTT, Modbus TCP, OPC-UA
- **Message Queues**: Redis para caching y message brokering
- **External APIs**: Conectores para sistemas terceros

## 📚 Documentación Completa

### Guías Técnicas
- **[Guía de Configuración](docs/setup-guide.md)** - Instalación paso a paso
- **[Documentación API](docs/api-documentation.md)** - Referencia completa de APIs
- **[Integración MES](docs/mes-integration-guide.md)** - Manual técnico detallado
- **[Manual de Usuario](docs/user-manual.md)** - Guía para usuarios finales

### Arquitectura
- **[Diagrama de Arquitectura](docs/architecture.md)** - Visión general del sistema
- **[Flujos de Datos](docs/data-flows.md)** - Mapas de sincronización
- **[Seguridad](docs/security.md)** - Modelo de seguridad y permisos

## ⚡ Inicio Rápido

### Prerequisitos
- Node.js 18+
- PostgreSQL 14+
- Redis 6+
- Docker (opcional)
- Git

### Instalación Automática
```bash
# Ejecutar script de configuración automática
bash scripts/setup.sh
```

### Instalación Manual

1. **Clonar repositorio**
```bash
git clone https://github.com/company/mes-connectivity-system.git
cd mes-connectivity-system
```

2. **Instalar dependencias**
```bash
npm install
```

3. **Configurar variables de entorno**
```bash
cp .env.example .env.local
# Editar .env.local con credenciales reales
```

4. **Configurar base de datos**
```bash
# Iniciar Supabase local
supabase start

# Aplicar migraciones
supabase db push
```

5. **Desplegar Edge Functions**
```bash
supabase functions deploy sap-mes-integration
supabase functions deploy siemens-opcenter-integration
supabase functions deploy rockwell-factorytalk-integration
supabase functions deploy mes-realtime-sync
supabase functions deploy inventory-sync-engine
supabase functions deploy production-reports
```

6. **Iniciar desarrollo**
```bash
npm run dev
```

### Inicio Rápido con Docker
```bash
# Usar el script de inicio automático
./scripts/start.sh

# O manualmente
docker-compose up -d
```

## 🚀 Despliegue

### Desarrollo Local
```bash
npm run dev          # Inicia servidor de desarrollo
npm run build        # Construye para producción
npm run preview      # Vista previa de producción
```

### Kubernetes
```bash
# Desplegar en cluster Kubernetes
./scripts/deploy-k8s.sh

# O manualmente
kubectl apply -f kubernetes/deployment.yaml
```

### Cloud (Supabase)
```bash
# Desplegar Edge Functions
supabase functions deploy --project-ref YOUR_PROJECT_REF

# Configurar base de datos
supabase db push --project-ref YOUR_PROJECT_REF
```

## 🌐 URLs de Acceso

### Desarrollo
- **Aplicación Principal**: http://localhost:3000
- **API Local**: http://localhost:3000/api
- **Supabase Studio**: http://localhost:54321
- **Documentación**: http://localhost:3000/docs

### Producción
- **Aplicación Web**: https://mes-system.company.com
- **API REST**: https://api.mes-system.company.com
- **WebSocket**: wss://ws.mes-system.company.com
- **Métricas**: https://metrics.mes-system.company.com

## 📊 Estado del Proyecto

### ✅ Completado
- **Base de datos**: Esquema MES completo con 13 tablas principales
- **Backend**: 6 Edge Functions desplegadas y funcionales
- **Frontend**: Dashboard principal con 8 páginas implementadas
- **Integraciones**: APIs MES configuradas para SAP, Siemens, Rockwell
- **Documentación**: Guías técnicas y manuales completos
- **DevOps**: Scripts de deployment y configuración automatizados

### 🔄 En Desarrollo
- **Machine Learning**: Modelos de predicción de tendencias
- **Mobile App**: Aplicación nativa para operadores
- **Advanced Analytics**: Dashboard de análisis predictivo
- **Integration Hub**: Conectores para sistemas adicionales

### 📋 Roadmap
- **Q1 2025**: Integración con sistemas ERP adicionales
- **Q2 2025**: Módulo de mantenimiento predictivo
- **Q3 2025**: Inteligencia artificial para optimización
- **Q4 2025**: Plataforma IoT completa

## 🔧 Comandos Útiles

### Desarrollo
```bash
npm run dev                 # Servidor de desarrollo
npm run build              # Construcción de producción
npm run preview            # Vista previa de producción
npm run lint               # Linting del código
npm run test               # Ejecutar pruebas
npm run test:watch         # Pruebas en modo watch
```

### Base de Datos
```bash
supabase db reset          # Resetear BD local
supabase db push           # Aplicar migraciones
supabase db seed           # Poblar con datos de prueba
supabase migration new     # Crear nueva migración
```

### Edge Functions
```bash
supabase functions serve   # Servir funciones localmente
supabase functions deploy  # Desplegar funciones
supabase functions logs    # Ver logs de funciones
```

### Docker
```bash
docker-compose up -d       # Iniciar servicios
docker-compose logs -f     # Ver logs
docker-compose down        # Detener servicios
docker system prune        # Limpiar recursos
```

## 🛠️ Scripts Disponibles

- **[`./scripts/setup.sh`](scripts/setup.sh)** - Configuración automática completa
- **[`./scripts/start.sh`](scripts/start.sh)** - Inicio rápido del sistema
- **[`./scripts/backup.sh`](scripts/backup.sh)** - Backup automático
- **[`./scripts/cleanup.sh`](scripts/cleanup.sh)** - Limpieza del sistema
- **[`./scripts/deploy-k8s.sh`](scripts/deploy-k8s.sh)** - Despliegue en Kubernetes

## 📊 Monitoreo y Métricas

### Health Checks
- **API Health**: `/health` - Estado general del sistema
- **Database Health**: `/health/db` - Conectividad de base de datos
- **Integration Health**: `/health/integrations` - Estado de integraciones MES
- **System Metrics**: `/metrics` - Métricas Prometheus

### Alertas Configuradas
- **Fallas de Integración**: Alertas por pérdida de conectividad MES
- **Performance Issues**: Monitoreo de CPU, memoria y latencia
- **Database Issues**: Alertas de problemas de conectividad y performance
- **Security Events**: Detección de intentos de acceso no autorizado

## 🔒 Seguridad

### Autenticación
- **JWT Tokens**: Autenticación stateless y escalable
- **Row Level Security**: Control granular de acceso a datos
- **API Key Management**: Rotación automática de claves
- **Session Management**: Gestión segura de sesiones

### Protección
- **Rate Limiting**: Protección contra ataques de fuerza bruta
- **CORS Configuration**: Control de acceso cross-origin
- **Input Validation**: Validación exhaustiva de datos de entrada
- **SQL Injection Prevention**: Uso de prepared statements

### Compliance
- **Audit Logging**: Registro completo de acciones de usuarios
- **Data Encryption**: Encriptación de datos sensibles en tránsito y reposo
- **Access Control**: Roles y permisos granulares
- **Compliance Reports**: Generación de reportes de cumplimiento

## 🤝 Contribución

### Desarrollo
1. Fork del repositorio
2. Crear rama feature (`git checkout -b feature/nueva-funcionalidad`)
3. Commit de cambios (`git commit -am 'Agregar nueva funcionalidad'`)
4. Push a la rama (`git push origin feature/nueva-funcionalidad`)
5. Crear Pull Request

### Estándares de Código
- **TypeScript**: Type safety obligatorio
- **ESLint**: Linting automático
- **Prettier**: Formateo consistente
- **Conventional Commits**: Estructura de commits estandarizada

### Testing
- **Unit Tests**: Jest para lógica de negocio
- **Integration Tests**: Pruebas de APIs y bases de datos
- **E2E Tests**: Cypress para flujos completos
- **Performance Tests**: Load testing con Artillery

## 📞 Soporte Técnico

### Canales de Soporte
- **Email**: support@mesconnectivity.com
- **Chat**: Disponible en el dashboard del sistema
- **Documentación**: https://docs.mesconnectivity.com
- **Issues**: GitHub Issues para bugs y features

### SLA de Soporte
- **Crítico**: Respuesta en 2 horas
- **Alto**: Respuesta en 8 horas
- **Medio**: Respuesta en 24 horas
- **Bajo**: Respuesta en 48 horas

### Recursos Adicionales
- **Video Tutoriales**: Canal YouTube con tutoriales
- **Webinars**: Sesiones mensuales de capacitación
- **Community Forum**: Foro de la comunidad
- **Knowledge Base**: Base de conocimiento searchable

## 📜 Licencia

Este proyecto está licenciado bajo la Licencia MIT - ver el archivo [LICENSE](LICENSE) para detalles.

## 🙏 Agradecimientos

- **React Team** - Por el framework frontend robusto
- **Supabase Team** - Por la plataforma backend completa
- **SAP, Siemens, Rockwell** - Por las APIs y documentación de integraciones
- **Open Source Community** - Por las librerías y herramientas utilizadas

---

**Desarrollado con ❤️ para la industria manufacturera moderna**

*Última actualización: Enero 2025*