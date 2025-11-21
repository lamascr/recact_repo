# 🏗️ Arquitectura de Microservicios Distribuida

![Distributed Microservices Architecture](docs/architecture-diagram.png)

## 📖 Descripción General

Sistema de arquitectura de microservicios distribuida diseñado para proporcionar **alta disponibilidad**, **escalabilidad automática**, **observabilidad completa** y **seguridad robusta**. Implementa las mejores prácticas de arquitectura moderna con tecnologías de contenedores y cloud-native.

## ✨ Características Principales

### 🔐 Seguridad
- **Autenticación JWT** con tokens seguros
- **Autorización basada en roles** (RBAC)
- **Rate limiting** por IP y usuario
- **Comunicación segura** con mTLS vía Istio
- **Circuit breakers** para tolerancia a fallos
- **Network policies** para segmentación de red

### 📊 Observabilidad
- **Métricas en tiempo real** con Prometheus
- **Dashboards interactivos** con Grafana
- **Distributed tracing** con Jaeger
- **Centralized logging** con ELK Stack
- **Health checks** y readiness probes

### 🚀 Escalabilidad
- **Horizontal Pod Autoscaling** automático
- **Load balancing** inteligente
- **Service discovery** dinámico
- **Circuit breaking** y retry policies
- **Caching** distribuido con Redis

### 🛠️ DevOps
- **CI/CD pipelines** automatizados
- **Blue-green deployments** con ArgoCD
- **Infrastructure as Code** con Helm
- **Containerización** optimizada con Docker
- **Kubernetes orchestration**

## 🏗️ Arquitectura del Sistema

### 🌐 Capas de la Arquitectura

1. **🔗 Ingress Layer**: Load balancing y SSL termination
2. **🚪 API Gateway Layer**: Rate limiting y routing centralizado
3. **🕸️ Service Mesh Layer**: Comunicación segura entre servicios
4. **🛠️ Microservices Layer**: 6 servicios especializados independientes
5. **💾 Data Layer**: Bases de datos distribuidas y caching
6. **📊 Observability Stack**: Monitoreo completo del sistema

### 🛠️ Microservicios Implementados

| Servicio | Puerto | Responsabilidades | Base de Datos |
|----------|--------|-------------------|---------------|
| **🌐 API Gateway** | 8080 | Routing, Auth, Rate Limiting | - |
| **👤 User Service** | 3001 | Gestión de usuarios y autenticación | PostgreSQL + Redis |
| **📦 Inventory Service** | 3002 | Gestión de inventarios y stock | PostgreSQL + Redis |
| **🛒 Order Service** | 3003 | Procesamiento de órdenes | PostgreSQL + Redis |
| **📧 Notification Service** | 3004 | Notificaciones email/SMS | PostgreSQL + SMTP |
| **📊 Analytics Service** | 3005 | Análisis de datos y reportes | MongoDB + PostgreSQL |
| **📡 IoT Service** | 3006 | Datos IoT y alertas MQTT | MongoDB + Redis |

### 💾 Infraestructura de Datos

- **🐘 PostgreSQL Cluster**: Datos transaccionales con replicación
- **🔴 Redis Cluster**: Cache distribuido y gestión de sesiones
- **🍃 MongoDB Cluster**: Datos no estructurados y time-series
- **📨 Message Queues**: RabbitMQ y Kafka para comunicación asíncrona

## 🛠️ Stack Tecnológico

| Componente | Tecnología | Versión | Propósito |
|------------|------------|---------|-----------|
| **Runtime** | Node.js | 18+ | JavaScript runtime |
| **API Gateway** | Express.js | 4.18+ | Web framework |
| **Service Mesh** | Istio | 1.19+ | Service-to-service communication |
| **Containers** | Docker | 24+ | Containerization |
| **Orchestration** | Kubernetes | 1.28+ | Container orchestration |
| **Load Balancer** | Nginx Ingress | 1.8+ | External load balancing |
| **Primary DB** | PostgreSQL | 15 | Relational data |
| **Cache** | Redis | 7 | Session storage, caching |
| **Document DB** | MongoDB | 6 | Unstructured data |
| **Monitoring** | Prometheus | 2.45+ | Metrics collection |
| **Visualization** | Grafana | 10.0+ | Dashboards |
| **Logging** | ELK Stack | 8.11+ | Log aggregation |
| **Tracing** | Jaeger | 1.47+ | Distributed tracing |
| **Certificates** | cert-manager | v1.13+ | TLS certificate management |
| **Package Manager** | Helm | 3.12+ | Kubernetes package management |

## 🚀 Instalación Rápida

### Opción 1: Despliegue Automático (Recomendado)

```bash
# Clonar repositorio
git clone <repository-url>
cd distributed-microservices

# Ejecutar script de despliegue automático
./scripts/deploy.sh

# Verificar estado del clúster
./scripts/cluster-status.sh
```

### Opción 2: Desarrollo Local

```bash
# Usar Docker Compose para desarrollo
docker-compose up -d

# Acceder a los servicios
# API Gateway: http://localhost:8080
# Grafana: http://localhost:3000 (admin/admin)
# Prometheus: http://localhost:9090
# Kibana: http://localhost:5601
```

### Opción 3: Despliegue Manual

```bash
# 1. Configurar variables de entorno
cp .env.example .env

# 2. Construir imágenes Docker
./scripts/build-images.sh

# 3. Aplicar manifiestos de Kubernetes
kubectl apply -f kubernetes/00-namespaces.yaml
kubectl apply -f kubernetes/secrets-config.yaml
kubectl apply -f kubernetes/databases.yaml
kubectl apply -f kubernetes/api-gateway.yaml
kubectl apply -f kubernetes/user-inventory-services.yaml
kubectl apply -f kubernetes/order-notification-services.yaml
kubectl apply -f kubernetes/analytics-iot-services.yaml
kubectl apply -f kubernetes/service-mesh.yaml
kubectl apply -f kubernetes/monitoring.yaml
kubectl apply -f kubernetes/elk-stack.yaml
kubectl apply -f kubernetes/ingress.yaml
```

## 📱 Acceso a los Servicios

### 🌐 URLs de Acceso

| Servicio | URL | Descripción |
|----------|-----|-------------|
| **API Gateway** | https://api.microservices.local | Punto de entrada principal |
| **Grafana** | https://grafana.microservices.local | Dashboards de monitoreo |
| **Kibana** | https://kibana.microservices.local | Visualización de logs |
| **Jaeger** | https://jaeger.microservices.local | Distributed tracing |
| **Prometheus** | https://prometheus.microservices.local | Métricas y alertas |

### 🔑 Credenciales por Defecto

- **Grafana**: 
  - Usuario: `admin`
  - Contraseña: Ver en secret `grafana-secrets`

### 📡 APIs Disponibles

```bash
# Health checks
curl https://api.microservices.local/health

# Información del sistema
curl https://api.microservices.local/api/info

# Métricas
curl https://api.microservices.local/metrics

# User service
curl https://api.microservices.local/api/users/profile
```

## 🛠️ Gestión y Mantenimiento

### 🔧 Comandos Útiles

```bash
# Ver estado de pods
kubectl get pods -A

# Ver logs de un servicio
kubectl logs -f deployment/api-gateway -n microservices

# Escalar un servicio
kubectl scale deployment api-gateway --replicas=5 -n microservices

# Ver métricas de recursos
kubectl top pods --all-namespaces

# Ver eventos del cluster
kubectl get events --all-namespaces --sort-by=.metadata.creationTimestamp

# Reiniciar un deployment
kubectl rollout restart deployment/api-gateway -n microservices

# Ver configuración de Istio
istioctl analyze -n microservices

# Backup de PostgreSQL
kubectl exec -it postgres-0 -n microservices -- pg_dump -U postgres microservices
```

### 📊 Monitoreo y Alertas

El sistema incluye **alertas automáticas** para:

- **Tasa de errores HTTP** > 5%
- **Latencia P95** > 2 segundos
- **Uso de CPU** > 90%
- **Uso de memoria** > 90%
- **Pods no disponibles** > 0
- **Fallos de base de datos**
- **Circuit breakers abiertos**

## 📚 Documentación Completa

### 📖 Guías Técnicas

- **[📐 Arquitectura Detallada](docs/ARCHITECTURE.md)**: Diseño completo del sistema
- **[🚀 Guía de Despliegue](docs/DEPLOYMENT.md)**: Instrucciones paso a paso
- **[🔧 Guía de Monitoreo](docs/monitoring.md)**: Configuración de observabilidad
- **[🛠️ Guía de Troubleshooting](docs/troubleshooting.md)**: Resolución de problemas

### 📋 Ejemplos y Demos

```bash
# Ver ejemplos de uso de API Gateway
curl -X GET https://api.microservices.local/api/users/profile \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Probar rate limiting
for i in {1..10}; do
  curl -I https://api.microservices.local/api/info
done

# Ver métricas en tiempo real
curl https://api.microservices.local/metrics | grep http_requests_total
```

### 🔍 Debugging

```bash
# Ver distributed traces
kubectl port-forward svc/jaeger -n observability 16686:16686
# Abrir http://localhost:16686 en el navegador

# Analizar logs con Kibana
kubectl port-forward svc/kibana -n observability 5601:5601
# Abrir http://localhost:5601 en el navegador

# Ver métricas con Grafana
kubectl port-forward svc/grafana -n observability 3000:3000
# Abrir http://localhost:3000 en el navegador
```

## 🤝 Contribución

### 🔧 Desarrollo Local

```bash
# Configurar entorno de desarrollo
npm install

# Ejecutar tests
npm test

# Ejecutar linter
npm run lint

# Desarrollo con hot reload
npm run dev:gateway
npm run dev:user-service
```

### 📝 Commits y Pull Requests

- Seguir **conventional commits**
- Incluir tests para nuevas funcionalidades
- Actualizar documentación según sea necesario
- Verificar que CI/CD pase todos los checks

## 📄 Licencia

Este proyecto está bajo la **Licencia MIT**. Ver el archivo `LICENSE` para más detalles.

## 🙏 Agradecimientos

- **Istio Team** por el service mesh
- **CNCF Community** por Kubernetes y ecosystem
- **Prometheus Community** por el stack de monitoreo
- **Elastic Team** por ELK Stack

## 📞 Soporte

Para soporte técnico y preguntas:

- **Issues**: GitHub Issues
- **Discussions**: GitHub Discussions
- **Email**: support@microservices-arch.com

---

**🏆 Este sistema implementa las mejores prácticas de arquitectura de microservicios moderna y está listo para producción.**