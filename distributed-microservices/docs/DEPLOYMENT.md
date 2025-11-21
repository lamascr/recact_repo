# Guía de Despliegue - Microservicios Distribuidos

## Requisitos Previos

### Herramientas Necesarias

| Herramienta | Versión Mínima | Descripción |
|-------------|----------------|-------------|
| **Docker** | 24.0+ | Container runtime |
| **Kubernetes** | 1.28+ | Container orchestration |
| **kubectl** | 1.28+ | Kubernetes CLI |
| **Helm** | 3.12+ | Package manager for Kubernetes |
| **Istioctl** | 1.19+ | Istio CLI |
| **Node.js** | 18+ | Runtime para desarrollo local |
| **Git** | 2.30+ | Version control |

### Recursos del Cluster

| Componente | CPU | Memoria | Almacenamiento | Descripción |
|------------|-----|---------|----------------|-------------|
| **Cluster Principal** | 4+ cores | 8GB+ RAM | 50GB+ SSD | Nodos worker |
| **Control Plane** | 2+ cores | 4GB+ RAM | 20GB+ SSD | API Server, etcd |
| **Bases de Datos** | 2+ cores | 4GB+ RAM | 100GB+ SSD | PostgreSQL, MongoDB |
| **Cache** | 1+ core | 2GB+ RAM | 10GB+ | Redis |
| **Monitoring** | 2+ cores | 4GB+ RAM | 50GB+ | Prometheus, Grafana |

## Configuración del Entorno

### 1. Configuración Local de Desarrollo

```bash
# Clonar el repositorio
git clone <repository-url>
cd distributed-microservices

# Configurar variables de entorno
cp .env.example .env
# Editar .env con tus configuraciones

# Instalar dependencias de Node.js
npm install

# Iniciar servicios con Docker Compose
docker-compose up -d

# Verificar que todos los servicios estén funcionando
docker-compose ps
```

### 2. Configuración de Variables de Entorno

```bash
# Archivo .env
NODE_ENV=development

# Base de datos
DB_HOST=localhost
DB_PORT=5432
DB_NAME=microservices
DB_USER=postgres
DB_PASSWORD=your-secure-password

# Redis
REDIS_URL=redis://localhost:6379

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-in-production

# Service URLs
USER_SERVICE_URL=http://localhost:3001
INVENTORY_SERVICE_URL=http://localhost:3002
ORDER_SERVICE_URL=http://localhost:3003
NOTIFICATION_SERVICE_URL=http://localhost:3004
ANALYTICS_SERVICE_URL=http://localhost:3005
IOT_SERVICE_URL=http://localhost:3006

# SMTP para notificaciones
SMTP_HOST=smtp.gmail.com
SMTP_USER=your-email@domain.com
SMTP_PASS=your-smtp-password

# Monitoring
JAEGER_AGENT_HOST=localhost
```

## Despliegue en Kubernetes

### Opción 1: Despliegue Automático

```bash
# Ejecutar el script de despliegue automático
./scripts/deploy.sh

# El script realizará:
# 1. Verificación de prerequisitos
# 2. Instalación de cert-manager
# 3. Instalación de Istio
# 4. Instalación de Ingress NGINX
# 5. Configuración de storage classes
# 6. Despliegue de bases de datos
# 7. Despliegue de microservicios
# 8. Configuración de observabilidad
# 9. Configuración de ingress
```

### Opción 2: Despliegue Manual por Pasos

#### Paso 1: Preparar el Cluster

```bash
# Verificar conectividad al cluster
kubectl cluster-info

# Crear namespaces
kubectl apply -f kubernetes/00-namespaces.yaml

# Verificar namespaces creados
kubectl get namespaces
```

#### Paso 2: Instalar cert-manager

```bash
# Añadir repositorio
helm repo add jetstack https://charts.jetstack.io
helm repo update

# Instalar cert-manager
helm install cert-manager jetstack/cert-manager \
    --namespace cert-manager \
    --create-namespace \
    --version v1.13.0 \
    --set installCRDs=true

# Esperar a que esté listo
kubectl wait --for=condition=ready pod -l app=cert-manager -n cert-manager --timeout=300s
```

#### Paso 3: Instalar Istio

```bash
# Descargar Istio
curl -L https://istio.io/downloadIstio | sh -
cd istio-*

# Instalar Istio
export PATH=$PWD/bin:$PATH
istioctl install --set values.global.meshConfig.defaultConfig.proxyResources.requests.cpu=100m \
                     --set values.global.meshConfig.defaultConfig.proxyResources.requests.memory=128Mi

# Instalar addons
kubectl apply -f samples/addons/grafana.yaml
kubectl apply -f samples/addons/jaeger.yaml
kubectl apply -f samples/addons/kiali.yaml
kubectl apply -f samples/addons/prometheus.yaml

cd ..
```

#### Paso 4: Instalar Ingress NGINX

```bash
# Añadir repositorio
helm repo add ingress-nginx https://kubernetes.github.io/ingress-nginx
helm repo update

# Instalar Ingress NGINX
helm install ingress-nginx ingress-nginx/ingress-nginx \
    --namespace ingress-nginx \
    --create-namespace \
    --set controller.kind=DaemonSet \
    --set controller.service.type=LoadBalancer

# Esperar a que esté listo
kubectl wait --for=condition=ready pod -l app.kubernetes.io/name=ingress-nginx -n ingress-nginx --timeout=300s
```

#### Paso 5: Configurar Secrets y ConfigMaps

```bash
# Generar secretos seguros
JWT_SECRET=$(openssl rand -base64 32)
SESSION_SECRET=$(openssl rand -base64 32)
POSTGRES_PASSWORD=$(openssl rand -base64 16)
MONGODB_PASSWORD=$(openssl rand -base64 16)

# Aplicar secretos y configuraciones
kubectl apply -f kubernetes/secrets-config.yaml

# Parchear secretos con valores generados
kubectl patch secret app-secrets -n microservices -p \
  "{\"stringData\":{\"jwt-secret\":\"$JWT_SECRET\",\"session-secret\":\"$SESSION_SECRET\",\"postgres-password\":\"$POSTGRES_PASSWORD\",\"mongodb-password\":\"$MONGODB_PASSWORD\"}}"
```

#### Paso 6: Desplegar Bases de Datos

```bash
# Configurar storage class (si no existe)
kubectl apply -f - <<EOF
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: fast-ssd
provisioner: kubernetes.io/aws-ebs
parameters:
  type: gp3
  iops: "3000"
  throughput: "125"
allowVolumeExpansion: true
volumeBindingMode: WaitForFirstConsumer
EOF

# Desplegar bases de datos
kubectl apply -f kubernetes/databases.yaml

# Esperar a que las bases de datos estén listas
kubectl wait --for=condition=ready pod -l app=postgres -n microservices --timeout=300s
kubectl wait --for=condition=ready pod -l app=redis -n microservices --timeout=300s
kubectl wait --for=condition=ready pod -l app=mongodb -n microservices --timeout=300s
```

#### Paso 7: Desplegar Microservicios

```bash
# Construir imágenes Docker
./scripts/build-images.sh

# O construir individualmente
docker build -t microservices/api-gateway:latest ./services/api-gateway
docker build -t microservices/user-service:latest ./services/user-service
# ... (repetir para otros servicios)

# Push a registry (si es necesario)
# docker push microservices/api-gateway:latest

# Desplegar microservicios
kubectl apply -f kubernetes/api-gateway.yaml
kubectl apply -f kubernetes/user-inventory-services.yaml
kubectl apply -f kubernetes/order-notification-services.yaml
kubectl apply -f kubernetes/analytics-iot-services.yaml

# Verificar despliegues
kubectl get pods -n microservices
```

#### Paso 8: Configurar Service Mesh

```bash
# Aplicar configuración de Istio
kubectl apply -f kubernetes/service-mesh.yaml

# Verificar configuración
kubectl get virtualservices --all-namespaces
kubectl get gateways --all-namespaces
```

#### Paso 9: Desplegar Observabilidad

```bash
# Desplegar servicios de monitoreo
kubectl apply -f kubernetes/monitoring.yaml
kubectl apply -f kubernetes/elk-stack.yaml

# Esperar a que estén listos
kubectl wait --for=condition=ready pod -l app=prometheus -n observability --timeout=300s
kubectl wait --for=condition=ready pod -l app=grafana -n observability --timeout=300s
kubectl wait --for=condition=ready pod -l app=jaeger -n observability --timeout=300s
```

#### Paso 10: Configurar Ingress

```bash
# Aplicar configuración de ingress
kubectl apply -f kubernetes/ingress.yaml

# Obtener IP del LoadBalancer
INGRESS_IP=$(kubectl get service nginx-ingress -n ingress-nginx -o jsonpath='{.status.loadBalancer.ingress[0].ip}')

echo "IP del LoadBalancer: $INGRESS_IP"

# Configurar DNS o agregar a /etc/hosts
# echo "$INGRESS_IP api.microservices.local" | sudo tee -a /etc/hosts
```

### Paso 3: Verificación del Despliegue

```bash
# Ejecutar script de verificación
./scripts/cluster-status.sh

# Verificar endpoints de health
kubectl exec -it deployment/api-gateway -n microservices -- \
  curl -sf http://api-gateway-service:8080/health

kubectl exec -it deployment/user-service -n microservices -- \
  curl -sf http://user-service:3001/health

# Verificar métricas
kubectl port-forward svc/prometheus -n observability 9090:9090
# Acceder a http://localhost:9090

# Verificar Grafana
kubectl port-forward svc/grafana -n observability 3000:3000
# Acceder a http://localhost:3000

# Verificar Jaeger
kubectl port-forward svc/jaeger -n observability 16686:16686
# Acceder a http://localhost:16686
```

## Configuración Post-Despliegue

### 1. Configurar Grafana

```bash
# Obtener contraseña de Grafana
GRAFANA_PASSWORD=$(kubectl get secret grafana-secrets -n observability -o jsonpath='{.data.admin-password}' | base64 -d)

echo "Usuario: admin"
echo "Contraseña: $GRAFANA_PASSWORD"

# Acceder a Grafana
kubectl port-forward svc/grafana -n observability 3000:3000

# Importar dashboard desde
# http://localhost:3000/d/import
# Usar el archivo: monitoring/grafana-dashboard.json
```

### 2. Configurar Elasticsearch/Kibana

```bash
# Verificar Elasticsearch
kubectl port-forward svc/elasticsearch -n observability 9200:9200
curl http://localhost:9200/_cluster/health

# Acceder a Kibana
kubectl port-forward svc/kibana -n observability 5601:5601
# Acceder a http://localhost:5601
```

### 3. Configurar Alertas

```bash
# Verificar reglas de Prometheus
kubectl apply -f monitoring/alert_rules.yml

# Acceder a Prometheus
kubectl port-forward svc/prometheus -n observability 9090:9090
# Configurar alertas en http://localhost:9090/alerts
```

### 4. Configurar Certificados SSL

```bash
# Los certificados se emiten automáticamente con cert-manager
# Verificar estado
kubectl get certificates -A

# Para certificados de desarrollo local
# Se puede usar mkcert o similar
mkcert -install
mkcert api.microservices.local grafana.microservices.local kibana.microservices.local jaeger.microservices.local

# Crear secret con certificados
kubectl create secret tls tls-secret \
  --cert=api.microservices.local+3.pem \
  --key=api.microservices.local+3-key.pem \
  -n microservices
```

## Configuración de Desarrollo

### Entorno de Desarrollo Local

```bash
# Usar Docker Compose para desarrollo
docker-compose -f docker-compose.yml -f docker-compose.dev.yml up -d

# O ejecutar servicios individualmente
npm run dev:gateway
npm run dev:user-service
npm run dev:inventory-service
# ...
```

### Hot Reload y Debug

```yaml
# docker-compose.dev.yml
version: '3.8'
services:
  api-gateway:
    volumes:
      - ./services/api-gateway/src:/app/src
      - ./services/api-gateway/logs:/app/logs
    environment:
      - NODE_ENV=development
      - DEBUG=*
    command: npm run dev

  user-service:
    volumes:
      - ./services/user-service/src:/app/src
    environment:
      - NODE_ENV=development
      - DEBUG=*
    command: npm run dev
```

## Monitoreo y Mantenimiento

### Comandos de Diagnóstico

```bash
# Ver logs de un servicio
kubectl logs -f deployment/api-gateway -n microservices

# Ver logs de todos los pods
kubectl logs -f -l app=api-gateway -n microservices

# Ver eventos del cluster
kubectl get events --all-namespaces --sort-by=.metadata.creationTimestamp

# Ver uso de recursos
kubectl top nodes
kubectl top pods --all-namespaces

# Ver estado dePVCs
kubectl get pvc --all-namespaces

# Ver configuración de un servicio
kubectl describe deployment api-gateway -n microservices

# Ver secretos
kubectl get secrets -n microservices -o yaml

# Ver configuración de Istio
istioctl proxy-config cluster <pod-name> -n microservices
istioctl proxy-config route <pod-name> -n microservices
```

### Escalado Manual

```bash
# Escalar un servicio
kubectl scale deployment api-gateway --replicas=5 -n microservices

# Escalar basado en CPU
kubectl autoscale deployment api-gateway --cpu-percent=70 --min=3 --max=10 -n microservices

# Ver HPAs
kubectl get hpa -n microservices
```

### Backup y Restauración

```bash
# Backup de PostgreSQL
kubectl exec -it postgres-0 -n microservices -- \
  pg_dump -U postgres microservices > backup-$(date +%Y%m%d).sql

# Backup de MongoDB
kubectl exec -it mongodb-0 -n microservices -- \
  mongodump --db microservices --out /backup

# Backup de Redis
kubectl exec -it redis-0 -n microservices -- \
  redis-cli BGSAVE
```

### Actualizaciones

```bash
# Actualizar imagen de un servicio
kubectl set image deployment/api-gateway \
  api-gateway=microservices/api-gateway:v2.0.0 \
  -n microservices

# Ver estado del rollout
kubectl rollout status deployment/api-gateway -n microservices

# Rollback en caso de problemas
kubectl rollout undo deployment/api-gateway -n microservices

# Actualizar con Helm
helm upgrade microservices ./helm-chart \
  --set image.tag=v2.0.0 \
  --reuse-values
```

## Resolución de Problemas Comunes

### 1. Pods en estado Pending

```bash
# Verificar recursos disponibles
kubectl describe pod <pod-name> -n microservices

# Verificar nodos
kubectl get nodes
kubectl describe node <node-name>

# Verificar storage class
kubectl get storageclass
```

### 2. ImagePullBackOff

```bash
# Verificar registry
kubectl describe pod <pod-name> -n microservices

# Verificar secretos de registry
kubectl get secrets

# Verificar pull policy
kubectl get deployment <deployment-name> -n microservices -o yaml
```

### 3. CrashLoopBackOff

```bash
# Ver logs del contenedor
kubectl logs <pod-name> -n microservices --previous

# Verificar configuración
kubectl exec -it <pod-name> -n microservices -- /bin/sh

# Verificar variables de entorno
kubectl describe pod <pod-name> -n microservices
```

### 4. Problemas de Red

```bash
# Verificar conectividad entre servicios
kubectl exec -it <pod-name> -n microservices -- curl -I http://target-service:port/health

# Verificar Network Policies
kubectl get networkpolicies -n microservices

# Verificar Istio configuration
istioctl analyze -n microservices
```

### 5. Problemas de Base de Datos

```bash
# Verificar conexión a PostgreSQL
kubectl exec -it postgres-0 -n microservices -- \
  psql -U postgres -c "\l"

# Verificar conexión a Redis
kubectl exec -it redis-0 -n microservices -- redis-cli ping

# Verificar conexión a MongoDB
kubectl exec -it mongodb-0 -n microservices -- \
  mongo --eval "db.adminCommand('ismaster')"
```

## Rendimiento y Optimización

### Configuración de JVM (para servicios Java)

```yaml
resources:
  limits:
    cpu: "1000m"
    memory: "2Gi"
  requests:
    cpu: "500m"
    memory: "1Gi"
env:
- name: JAVA_OPTS
  value: "-Xms1g -Xmx1g -XX:+UseG1GC -XX:MaxGCPauseMillis=200"
```

### Configuración de Node.js

```bash
# Variables de entorno para Node.js
NODE_OPTIONS="--max-old-space-size=512"
UV_THREADPOOL_SIZE=4
```

### Optimización de PostgreSQL

```yaml
env:
- name: POSTGRES_SHARED_PRELOAD_LIBRARIES
  value: "pg_stat_statements"
- name: POSTGRES_MAX_CONNECTIONS
  value: "200"
- name: POSTGRES_SHARED_BUFFERS
  value: "256MB"
```

### Cache Configuration

```yaml
# Redis configuration
env:
- name: REDIS_MAXMEMORY
  value: "1gb"
- name: REDIS_MAXMEMORY_POLICY
  value: "allkeys-lru"
```

## Seguridad

### Configuración de RBAC

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: microservice-role
  namespace: microservices
rules:
- apiGroups: [""]
  resources: ["pods", "services"]
  verbs: ["get", "list", "watch"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: microservice-rolebinding
  namespace: microservices
subjects:
- kind: ServiceAccount
  name: microservice-sa
roleRef:
  kind: Role
  name: microservice-role
  apiGroup: rbac.authorization.k8s.io
```

### Network Policies

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: deny-all-ingress
spec:
  podSelector: {}
  policyTypes:
  - Ingress
```

### Pod Security Standards

```yaml
securityContext:
  runAsNonRoot: true
  runAsUser: 1001
  fsGroup: 2000
  seccompProfile:
    type: RuntimeDefault
  capabilities:
    drop:
    - ALL
```

Esta guía proporciona todas las instrucciones necesarias para desplegar y mantener la arquitectura de microservicios distribuidos en producción.