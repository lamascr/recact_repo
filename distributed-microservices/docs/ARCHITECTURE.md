# Documentación de Arquitectura - Microservicios Distribuidos

## Tabla de Contenidos

1. [Visión General](#visión-general)
2. [Arquitectura del Sistema](#arquitectura-del-sistema)
3. [Componentes Principales](#componentes-principales)
4. [Service Mesh](#service-mesh)
5. [Gestión de Configuración](#gestión-de-configuración)
6. [Observabilidad](#observabilidad)
7. [Seguridad](#seguridad)
8. [Escalabilidad](#escalabilidad)
9. [Despliegue](#despliegue)

## Visión General

Esta arquitectura de microservicios distribuidos está diseñada para proporcionar:

- **Alta disponibilidad**: Sistema distribuido sin punto único de falla
- **Escalabilidad horizontal**: Escalado automático basado en demanda
- **Tolerancia a fallos**: Circuit breakers, retry policies, y health checks
- **Observabilidad completa**: Métricas, logs y distributed tracing
- **Seguridad**: Autenticación JWT, autorización por roles, y comunicación segura
- **Performance**: Rate limiting, caching, y optimización de recursos

## Arquitectura del Sistema

### Diagrama de Alto Nivel

```
                    ┌─────────────────┐
                    │   Load Balancer │ (Nginx/HAProxy)
                    │    (TCP/8080)   │
                    └─────────┬───────┘
                              │
                    ┌─────────▼───────┐
                    │   API Gateway   │ (Node.js/Express)
                    │   (Puerto 8080) │
                    └─────────┬───────┘
                              │
                    ┌─────────▼───────┐
                    │   Istio Mesh    │
                    │   Service Mesh  │
                    └─────────┬───────┘
                              │
    ┌─────────────────────────┼─────────────────────────┐
    │                         │                         │
┌───▼─────┐    ┌─────────────▼──────────┐    ┌────────▼─────┐
│   User  │    │      Inventory        │    │    Order     │
│ Service │    │       Service         │    │    Service   │
└───┬─────┘    └─────────────┬──────────┘    └──────┬───────┘
    │                         │                      │
┌───▼─────┐    ┌─────────────▼──────────┐    ┌──────▼───────┐
│Notification│  │      Analytics        │    │     IoT      │
│  Service  │    │       Service         │    │   Service    │
└───────────┘    └───────────────────────┘    └──────────────┘
```

### Tecnologías Utilizadas

| Componente | Tecnología | Versión | Propósito |
|------------|------------|---------|-----------|
| **Runtime** | Node.js | 18+ | JavaScript runtime |
| **API Gateway** | Express.js | 4.18+ | Routing, rate limiting, auth |
| **Service Mesh** | Istio | 1.19+ | Service-to-service communication |
| **Container Runtime** | Docker | 24+ | Containerization |
| **Orchestration** | Kubernetes | 1.28+ | Container orchestration |
| **Load Balancer** | Nginx Ingress | 1.8+ | External load balancing |
| **Primary Database** | PostgreSQL | 15 | Relational data |
| **Cache** | Redis | 7 | Session storage, caching |
| **Document DB** | MongoDB | 6 | Unstructured data |
| **Monitoring** | Prometheus | 2.45+ | Metrics collection |
| **Visualization** | Grafana | 10.0+ | Dashboards |
| **Logging** | ELK Stack | 8.11+ | Log aggregation |
| **Tracing** | Jaeger | 1.47+ | Distributed tracing |

## Componentes Principales

### 1. API Gateway

**Responsabilidades:**
- Autenticación JWT y autorización
- Rate limiting por IP y usuario
- Routing a microservicios
- Circuit breaking
- Request/response transformation
- API versioning

**Configuración:**
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api-gateway
spec:
  replicas: 3
  template:
    spec:
      containers:
      - name: api-gateway
        image: microservices/api-gateway:latest
        env:
        - name: JWT_SECRET
          valueFrom:
            secretKeyRef:
              name: app-secrets
              key: jwt-secret
        ports:
        - containerPort: 8080
```

### 2. Microservicios

#### User Service
- Gestión de usuarios y autenticación
- Operaciones CRUD de usuarios
- Gestión de sesiones
- Integración con PostgreSQL y Redis

#### Inventory Service
- Gestión de inventarios
- Control de stock
- Alertas de stock bajo
- Integración con PostgreSQL y Redis

#### Order Service
- Gestión de órdenes
- Procesamiento de pagos
- Estados de orden
- Integración con PostgreSQL

#### Notification Service
- Envío de notificaciones email/SMS
- Templates de notificaciones
- Queue para procesamiento asíncrono
- Integración con SMTP y PostgreSQL

#### Analytics Service
- Análisis de datos
- Reportes y métricas
- Agregación de datos
- Integración con MongoDB y PostgreSQL

#### IoT Service
- Procesamiento de datos IoT
- Conexión MQTT
- Alertas en tiempo real
- Integración con MongoDB y Redis

### 3. Base de Datos

#### PostgreSQL (Datos Transaccionales)
```yaml
# Configuración de PostgreSQL
apiVersion: v1
kind: StatefulSet
metadata:
  name: postgres
spec:
  serviceName: postgres
  replicas: 1
  template:
    spec:
      containers:
      - name: postgres
        image: postgres:15
        env:
        - name: POSTGRES_DB
          value: "microservices"
        volumeMounts:
        - name: postgres-storage
          mountPath: /var/lib/postgresql/data
```

#### Redis (Cache y Sesiones)
- Session management
- Rate limiting data
- Real-time features
- Distributed locking

#### MongoDB (Datos No Estructurados)
- Analytics data
- IoT sensor data
- Event logs
- Time-series data

## Service Mesh

### Istio Configuration

#### Gateway Configuration
```yaml
apiVersion: networking.istio.io/v1alpha3
kind: Gateway
metadata:
  name: microservices-gateway
spec:
  selector:
    istio: ingressgateway
  servers:
  - port:
      number: 80
      name: http
      protocol: HTTP
    hosts:
    - "*"
```

#### Virtual Service Routing
```yaml
apiVersion: networking.istio.io/v1alpha3
kind: VirtualService
metadata:
  name: api-gateway-vs
spec:
  hosts:
  - "*"
  http:
  - match:
    - uri:
        prefix: "/api/"
    route:
    - destination:
        host: api-gateway-service
        port:
          number: 8080
    timeout: 30s
    retries:
      attempts: 3
```

#### Circuit Breaker
```yaml
apiVersion: networking.istio.io/v1alpha3
kind: DestinationRule
metadata:
  name: api-gateway-dr
spec:
  host: api-gateway-service
  trafficPolicy:
    connectionPool:
      tcp:
        maxConnections: 100
    outlierDetection:
      consecutiveErrors: 5
      interval: 30s
      baseEjectionTime: 30s
```

### Seguridad del Service Mesh

#### Mutual TLS
```yaml
apiVersion: networking.istio.io/v1alpha3
kind: PeerAuthentication
metadata:
  name: default
spec:
  mtls:
    mode: STRICT
```

#### Authorization Policy
```yaml
apiVersion: networking.istio.io/v1alpha3
kind: AuthorizationPolicy
metadata:
  name: user-service-authz
spec:
  selector:
    matchLabels:
      app: user-service
  action: ALLOW
  rules:
  - from:
    - source:
        principals: ["cluster.local/ns/microservices/sa/api-gateway"]
```

## Gestión de Configuración

### ConfigMaps
```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: app-config
data:
  app.properties: |
    app.name=Microservices Architecture
    app.environment=production
    request.timeout=30000
    cache.ttl=3600
    rate.limit.enabled=true
```

### Secrets
```yaml
apiVersion: v1
kind: Secret
metadata:
  name: app-secrets
type: Opaque
stringData:
  jwt-secret: "your-super-secret-jwt-key"
  postgres-password: "secure-password"
  mongodb-password: "secure-mongodb-password"
```

### External Configuration Management

Para configuraciones más complejas, se recomienda integrar con:
- **Consul**: Service discovery y configuration
- **etcd**: Distributed key-value store
- **Spring Cloud Config**: Para Java services
- **Apollo**: Configuration center (CN)

## Observabilidad

### Prometheus Metrics

#### Métricas Personalizadas
```javascript
// Ejemplo de métricas en Node.js
const promClient = require('prom-client');

const httpRequestsTotal = new promClient.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code']
});

const httpRequestDuration = new promClient.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests',
  labelNames: ['method', 'route'],
  buckets: [0.1, 0.3, 0.5, 1, 2, 5]
});
```

#### Configuración de Scraping
```yaml
scrape_configs:
- job_name: 'user-service'
  static_configs:
  - targets: ['user-service:3001']
  metrics_path: /metrics
  scrape_interval: 10s
```

### Distributed Tracing

#### Jaeger Configuration
```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: jaeger-config
data:
  jaeger.yaml: |
    sampling:
      type: probabilistic
      param: 0.1
    reporter:
      logSpans: true
      agentHost: jaeger-agent
```

#### Tracing en Aplicaciones
```javascript
const jaeger = require('jaeger-client');
const { Tags, FORMAT_HTTP_HEADERS } = require('opentracing');

const tracer = jaeger.initTracer({
  serviceName: 'user-service',
  reporter: { agentHost: 'jaeger' }
});

// En cada request
const spanContext = tracer.extract(FORMAT_HTTP_HEADERS, req.headers);
const span = tracer.startSpan('user_registration', { childOf: spanContext });

span.setTag(Tags.HTTP_METHOD, req.method);
span.setTag(Tags.HTTP_URL, req.url);
```

### Centralized Logging

#### Logstash Configuration
```yaml
input {
  beats { port => 5000 }
  http { port => 8080 codec => "json" }
}

filter {
  if [fields][service] {
    mutate {
      add_field => { "service" => "%{[fields][service]}" }
    }
  }
  
  if [message] =~ /ERROR|Exception/ {
    mutate { add_field => { "severity" => "error" } }
  }
}

output {
  elasticsearch {
    hosts => ["elasticsearch:9200"]
    index => "logs-%{+YYYY.MM.dd}"
  }
}
```

## Seguridad

### Autenticación JWT
```javascript
// Generación de token
const jwt = require('jsonwebtoken');
const token = jwt.sign(
  { id: user.id, email: user.email, role: user.role },
  process.env.JWT_SECRET,
  { expiresIn: '24h' }
);

// Verificación de token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'Access denied' });
  }
  
  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid token' });
    req.user = user;
    next();
  });
};
```

### Rate Limiting
```javascript
const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100, // máximo 100 requests
  message: { error: 'Too many requests' },
  standardHeaders: true,
  legacyHeaders: false
});
```

### Network Policies
```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: user-service-netpol
spec:
  podSelector:
    matchLabels:
      app: user-service
  policyTypes:
  - Ingress
  - Egress
  ingress:
  - from:
    - podSelector:
        matchLabels:
          app: api-gateway
    ports:
    - protocol: TCP
      port: 3001
```

## Escalabilidad

### Horizontal Pod Autoscaler
```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: api-gateway-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: api-gateway
  minReplicas: 3
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 80
```

### Vertical Pod Autoscaler
```yaml
apiVersion: autoscaling.k8s.io/v1
kind: VerticalPodAutoscaler
metadata:
  name: api-gateway-vpa
spec:
  targetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: api-gateway
  updatePolicy:
    updateMode: "Auto"
```

### Database Scaling

#### PostgreSQL Read Replicas
```yaml
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: postgres-replica
spec:
  serviceName: postgres-replica
  replicas: 2
  template:
    spec:
      containers:
      - name: postgres
        image: postgres:15
        env:
        - name: PGUSER
          value: "replicator"
        - name: POSTGRES_PASSWORD
          valueFrom:
            secretKeyRef:
              name: postgres-secrets
              key: replicator-password
```

## Despliegue

### CI/CD Pipeline

#### GitLab CI Example
```yaml
stages:
  - build
  - test
  - deploy

build-images:
  stage: build
  script:
    - docker build -t $CI_REGISTRY_IMAGE/api-gateway:$CI_COMMIT_SHA ./services/api-gateway
    - docker push $CI_REGISTRY_IMAGE/api-gateway:$CI_COMMIT_SHA

test:
  stage: test
  script:
    - npm test
    - npm run lint

deploy:
  stage: deploy
  script:
    - helm upgrade --install microservices ./helm-chart
  only:
    - main
```

### Helm Charts

```yaml
# helm-chart/Chart.yaml
apiVersion: v2
name: microservices
description: Distributed Microservices Architecture
version: 1.0.0

# helm-chart/values.yaml
replicaCount: 3

image:
  repository: microservices/api-gateway
  pullPolicy: IfNotPresent
  tag: "latest"

resources:
  limits:
    cpu: 200m
    memory: 256Mi
  requests:
    cpu: 100m
    memory: 128Mi

autoscaling:
  enabled: true
  minReplicas: 3
  maxReplicas: 10
  targetCPUUtilizationPercentage: 70
```

### Blue-Green Deployment

```yaml
apiVersion: argoproj.io/v1alpha1
kind: Rollout
metadata:
  name: api-gateway-rollout
spec:
  replicas: 5
  strategy:
    blueGreen:
      activeService: api-gateway
      previewService: api-gateway-preview
      scaleDownDelaySeconds: 30
      prePromotionAnalysis:
        templates:
        - templateName: success-rate
        args:
        - name: service-name
          value: api-gateway.default.svc.cluster.local
  selector:
    matchLabels:
      app: api-gateway
  template:
    metadata:
      labels:
        app: api-gateway
    spec:
      containers:
      - name: api-gateway
        image: microservices/api-gateway:new-version
```

Esta documentación proporciona una visión completa de la arquitectura de microservicios distribuidos, incluyendo todos los aspectos técnicos, de seguridad, escalabilidad y observabilidad necesarios para un sistema de producción robusto.