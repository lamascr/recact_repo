#!/bin/bash

set -e

# Script de despliegue completo para Kubernetes
# Distributed Microservices Architecture

echo "🚀 Iniciando despliegue de Microservicios Distribuidos..."

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Funciones de utilidad
print_step() {
    echo -e "${BLUE}[STEP]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Verificar prerequisitos
check_prerequisites() {
    print_step "Verificando prerequisitos..."
    
    # Verificar kubectl
    if ! command -v kubectl &> /dev/null; then
        print_error "kubectl no está instalado. Por favor instálalo primero."
        exit 1
    fi
    
    # Verificar helm
    if ! command -v helm &> /dev/null; then
        print_warning "Helm no está instalado. Instalando..."
        curl https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash
    fi
    
    # Verificar conexión al cluster
    if ! kubectl cluster-info &> /dev/null; then
        print_error "No se puede conectar al cluster de Kubernetes. Verifica tu configuración."
        exit 1
    fi
    
    print_success "Todos los prerequisitos están listos"
}

# Crear namespaces
create_namespaces() {
    print_step "Creando namespaces..."
    kubectl apply -f kubernetes/00-namespaces.yaml
    print_success "Namespaces creados"
}

# Instalar cert-manager
install_cert_manager() {
    print_step "Instalando cert-manager..."
    
    # Añadir repositorio de cert-manager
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
    kubectl wait --for=condition=ready pod -l app=cainjector -n cert-manager --timeout=300s
    kubectl wait --for=condition=ready pod -l app=webhook -n cert-manager --timeout=300s
    
    print_success "cert-manager instalado"
}

# Instalar Istio
install_istio() {
    print_step "Instalando Istio Service Mesh..."
    
    # Descargar e instalar Istio
    curl -L https://istio.io/downloadIstio | sh -
    cd istio-*
    export PATH=$PWD/bin:$PATH
    
    # Instalar Istio con perfil demo
    istioctl install --set values.global.meshConfig.defaultConfig.proxyResources.requests.cpu=100m \
                     --set values.global.meshConfig.defaultConfig.proxyResources.requests.memory=128Mi \
                     --set values.global.meshConfig.defaultConfig.proxyResources.limits.cpu=200m \
                     --set values.global.meshConfig.defaultConfig.proxyResources.limits.memory=256Mi
    
    # Instalar Istio addons
    kubectl apply -f samples/addons/grafana.yaml
    kubectl apply -f samples/addons/jaeger.yaml
    kubectl apply -f samples/addons/kiali.yaml
    kubectl apply -f samples/addons/prometheus.yaml
    
    # Esperar a que los addons estén listos
    kubectl wait --for=condition=ready pod -l app=grafana -n istio-system --timeout=300s
    kubectl wait --for=condition=ready pod -l app=jaeger -n istio-system --timeout=300s
    kubectl wait --for=condition=ready pod -l app=prometheus -n istio-system --timeout=300s
    
    cd ..
    print_success "Istio instalado"
}

# Instalar Ingress NGINX
install_ingress_nginx() {
    print_step "Instalando Ingress NGINX..."
    
    helm repo add ingress-nginx https://kubernetes.github.io/ingress-nginx
    helm repo update
    
    helm install ingress-nginx ingress-nginx/ingress-nginx \
        --namespace ingress-nginx \
        --create-namespace \
        --set controller.kind=DaemonSet \
        --set controller.nodeSelector."kubernetes\.io/os"=linux \
        --set controller.service.type=LoadBalancer \
        --set controller.publishService.enabled=true
    
    # Esperar a que esté listo
    kubectl wait --for=condition=ready pod -l app.kubernetes.io/name=ingress-nginx -n ingress-nginx --timeout=300s
    
    print_success "Ingress NGINX instalado"
}

# Crear secretos y configuraciones
setup_secrets_config() {
    print_step "Configurando secretos y configuraciones..."
    
    # Generar secretos automáticamente si no existen
    JWT_SECRET=$(openssl rand -base64 32)
    SESSION_SECRET=$(openssl rand -base64 32)
    POSTGRES_PASSWORD=$(openssl rand -base64 16)
    MONGODB_PASSWORD=$(openssl rand -base64 16)
    
    # Crear archivo temporal con los secretos
    cat > /tmp/secrets-patch.yaml << EOF
stringData:
  jwt-secret: "$JWT_SECRET"
  session-secret: "$SESSION_SECRET"
  postgres-password: "$POSTGRES_PASSWORD"
  mongodb-password: "$MONGODB_PASSWORD"
EOF
    
    # Aplicar secretos y configuraciones
    kubectl apply -f kubernetes/secrets-config.yaml
    kubectl patch secret app-secrets -n microservices --patch-file=/tmp/secrets-patch.yaml
    kubectl patch secret grafana-secrets -n observability --patch-file=/tmp/secrets-patch.yaml
    
    rm /tmp/secrets-patch.yaml
    print_success "Secretos y configuraciones aplicados"
}

# Crear storage classes
setup_storage() {
    print_step "Configurando storage classes..."
    
    # Crear storage class para volúmenes dinámicos
    cat <<EOF | kubectl apply -f -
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
    
    # Configurar default storage class
    kubectl patch storageclass fast-ssd -p '{"metadata":{"annotations":{"storageclass.kubernetes.io/is-default-class":"true"}}}'
    
    print_success "Storage classes configurados"
}

# Desplegar bases de datos
deploy_databases() {
    print_step "Desplegando bases de datos..."
    
    # Esperar a que las bases de datos estén listas
    kubectl wait --for=condition=ready pod -l app=postgres -n microservices --timeout=300s
    kubectl wait --for=condition=ready pod -l app=redis -n microservices --timeout=300s
    kubectl wait --for=condition=ready pod -l app=mongodb -n microservices --timeout=300s
    
    print_success "Bases de datos desplegadas"
}

# Desplegar microservicios
deploy_microservices() {
    print_step "Desplegando microservicios..."
    
    # API Gateway
    kubectl apply -f kubernetes/api-gateway.yaml
    sleep 10
    
    # Servicios principales
    kubectl apply -f kubernetes/user-inventory-services.yaml
    sleep 10
    
    kubectl apply -f kubernetes/order-notification-services.yaml
    sleep 10
    
    kubectl apply -f kubernetes/analytics-iot-services.yaml
    sleep 10
    
    print_success "Microservicios desplegados"
}

# Configurar Service Mesh
setup_service_mesh() {
    print_step "Configurando Service Mesh..."
    
    kubectl apply -f kubernetes/service-mesh.yaml
    
    # Verificar que los sidecars estén注入
    print_success "Service Mesh configurado"
}

# Desplegar servicios de observabilidad
deploy_observability() {
    print_step "Desplegando servicios de observabilidad..."
    
    kubectl apply -f kubernetes/monitoring.yaml
    kubectl apply -f kubernetes/elk-stack.yaml
    
    # Esperar a que los servicios estén listos
    kubectl wait --for=condition=ready pod -l app=prometheus -n observability --timeout=300s
    kubectl wait --for=condition=ready pod -l app=grafana -n observability --timeout=300s
    kubectl wait --for=condition=ready pod -l app=jaeger -n observability --timeout=300s
    
    print_success "Servicios de observabilidad desplegados"
}

# Configurar Ingress
setup_ingress() {
    print_step "Configurando Ingress..."
    
    kubectl apply -f kubernetes/ingress.yaml
    
    # Obtener IP del LoadBalancer
    INGRESS_IP=$(kubectl get service nginx-ingress -n ingress-nginx -o jsonpath='{.status.loadBalancer.ingress[0].ip}')
    
    if [ -n "$INGRESS_IP" ]; then
        print_success "Ingress configurado. IP: $INGRESS_IP"
        echo "Agrega las siguientes líneas a tu /etc/hosts:"
        echo "$INGRESS_IP api.microservices.local"
        echo "$INGRESS_IP grafana.microservices.local"
        echo "$INGRESS_IP kibana.microservices.local"
        echo "$INGRESS_IP jaeger.microservices.local"
    else
        print_warning "LoadBalancer IP aún no está disponible"
    fi
}

# Verificar estado del despliegue
verify_deployment() {
    print_step "Verificando estado del despliegue..."
    
    echo -e "\n${BLUE}=== Estado de Pods ===${NC}"
    kubectl get pods -A
    
    echo -e "\n${BLUE}=== Estado de Servicios ===${NC}"
    kubectl get services -A
    
    echo -e "\n${BLUE}=== Estado de Ingress ===${NC}"
    kubectl get ingress -A
    
    echo -e "\n${BLUE}=== Estado de Certificados ===${NC}"
    kubectl get certificates -A
    
    print_success "Verificación completada"
}

# Mostrar información de acceso
show_access_info() {
    print_step "Información de acceso:"
    
    echo -e "\n${GREEN}=== URLs de Acceso ===${NC}"
    echo "API Gateway: https://api.microservices.local"
    echo "Grafana: https://grafana.microservices.local"
    echo "Kibana: https://kibana.microservices.local"
    echo "Jaeger: https://jaeger.microservices.local"
    echo "Prometheus: https://prometheus.microservices.local"
    
    echo -e "\n${GREEN}=== Credenciales ===${NC}"
    echo "Grafana - Usuario: admin"
    echo "Grafana - Contraseña: $(kubectl get secret grafana-secrets -n observability -o jsonpath='{.data.admin-password}' | base64 -d)"
    
    echo -e "\n${GREEN}=== Comandos Útiles ===${NC}"
    echo "# Ver logs de un servicio:"
    echo "kubectl logs -f deployment/api-gateway -n microservices"
    echo "# Escalar un servicio:"
    echo "kubectl scale deployment api-gateway --replicas=5 -n microservices"
    echo "# Ver estado de un servicio:"
    echo "kubectl describe service api-gateway-service -n microservices"
    echo "# Ver métricas:"
    echo "kubectl top pods -n microservices"
}

# Función principal
main() {
    echo "========================================="
    echo "  Distributed Microservices Architecture"
    echo "          Deployment Script"
    echo "========================================="
    
    check_prerequisites
    create_namespaces
    install_cert_manager
    install_istio
    install_ingress_nginx
    setup_secrets_config
    setup_storage
    deploy_databases
    deploy_microservices
    setup_service_mesh
    deploy_observability
    setup_ingress
    verify_deployment
    show_access_info
    
    echo -e "\n${GREEN}🎉 ¡Despliegue completado exitosamente!${NC}"
    echo -e "${YELLOW}⏱️  Tiempo aproximado de despliegue: 10-15 minutos${NC}"
    echo -e "${YELLOW}📝 Algunos servicios pueden tardar unos minutos en estar completamente listos${NC}"
}

# Verificar si se ejecuta como script
if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
    main "$@"
fi