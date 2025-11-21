#!/bin/bash

# Script para verificar el estado del clúster de microservicios
set -e

echo "🔍 Verificando estado del clúster de microservicios..."

# Colores
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m'

# Función para imprimir headers
print_header() {
    echo -e "\n${BLUE}=== $1 ===${NC}"
}

# Función para verificar pods
check_pods() {
    local namespace=$1
    local expected_services=$2
    
    echo -e "\n${YELLOW}Namespace: $namespace${NC}"
    
    local pods=$(kubectl get pods -n "$namespace" --no-headers 2>/dev/null)
    
    if [ -z "$pods" ]; then
        echo -e "${RED}❌ No se encontraron pods en namespace $namespace${NC}"
        return 1
    fi
    
    echo "$pods" | while read -r pod status rest; do
        if [[ "$status" == "Running" ]]; then
            echo -e "${GREEN}✅ $pod: $status${NC}"
        elif [[ "$status" == *"Pending"* ]]; then
            echo -e "${YELLOW}⏳ $pod: $status${NC}"
        elif [[ "$status" == *"Error"* ]] || [[ "$status" == *"CrashLoopBackOff"* ]]; then
            echo -e "${RED}❌ $pod: $status${NC}"
        else
            echo -e "${YELLOW}⚠️ $pod: $status${NC}"
        fi
    done
}

# Función para verificar servicios
check_services() {
    local namespace=$1
    
    echo -e "\n${YELLOW}Servicios en namespace $namespace:${NC}"
    
    local services=$(kubectl get services -n "$namespace" --no-headers 2>/dev/null)
    
    if [ -z "$services" ]; then
        echo -e "${RED}❌ No se encontraron servicios en namespace $namespace${NC}"
        return 1
    fi
    
    echo "$services" | while read -r service type cluster_ip external_ip ports age; do
        echo -e "${GREEN}🔧 $service ($type) - ClusterIP: $cluster_ip${NC}"
        echo -e "   Puerto(s): $ports"
    done
}

# Verificar namespaces
print_header "Verificando Namespaces"
kubectl get namespaces | grep -E "(microservices|observability|istio-system)" || echo -e "${RED}❌ No se encontraron namespaces esperados${NC}"

# Verificar pods de microservicios
print_header "Estado de Microservicios"
check_pods "microservices"

# Verificar pods de observabilidad
print_header "Estado de Observabilidad"
check_pods "observability"

# Verificar pods de Istio
print_header "Estado de Istio System"
check_pods "istio-system" || echo -e "${YELLOW}⚠️ Istio system pods pueden estar aún iniciándose${NC}"

# Verificar servicios
print_header "Servicios de Microservicios"
check_services "microservices"

print_header "Servicios de Observabilidad"
check_services "observability"

# Verificar Ingress
print_header "Estado de Ingress"
kubectl get ingress --all-namespaces 2>/dev/null || echo -e "${YELLOW}⚠️ No se encontraron ingress rules${NC}"

# Verificar PVCs
print_header "Estado de PVCs"
kubectl get pvc --all-namespaces 2>/dev/null || echo -e "${YELLOW}⚠️ No se encontraron PVCs${NC}"

# Verificar nodos
print_header "Estado de Nodos"
kubectl get nodes 2>/dev/null || echo -e "${RED}❌ No se pudo conectar al cluster${NC}"

# Verificar HPA
print_header "Horizontal Pod Autoscalers"
kubectl get hpa --all-namespaces 2>/dev/null || echo -e "${YELLOW}⚠️ No se encontraron HPAs${NC}"

# Verificar storage classes
print_header "Storage Classes"
kubectl get storageclass 2>/dev/null || echo -e "${YELLOW}⚠️ No se encontraron storage classes${NC}"

# Verificar secrets
print_header "Secrets"
kubectl get secrets -n microservices 2>/dev/null | head -10 || echo -e "${YELLOW}⚠️ No se encontraron secrets${NC}"

# Verificar configmaps
print_header "ConfigMaps"
kubectl get configmaps -n microservices 2>/dev/null | head -10 || echo -e "${YELLOW}⚠️ No se encontraron configmaps${NC}"

# Verificar certificados
print_header "Certificados"
kubectl get certificates --all-namespaces 2>/dev/null || echo -e "${YELLOW}⚠️ No se encontraron certificados${NC}"

# Verificar Istio virtual services
print_header "Istio Virtual Services"
kubectl get virtualservices --all-namespaces 2>/dev/null || echo -e "${YELLOW}⚠️ No se encontraron virtual services${NC}"

# Verificar Istio gateways
print_header "Istio Gateways"
kubectl get gateways --all-namespaces 2>/dev/null || echo -e "${YELLOW}⚠️ No se encontraron gateways${NC}"

# Verificar el estado de health checks de servicios principales
print_header "Health Checks de Servicios"
echo -e "${YELLOW}Verificando endpoints de health...${NC}"

services=(
    "api-gateway-service:8080/health"
    "user-service:3001/health"
    "inventory-service:3002/health"
    "order-service:3003/health"
    "notification-service:3004/health"
    "analytics-service:3005/health"
    "iot-service:3006/health"
)

for service in "${services[@]}"; do
    service_name=${service%:*}
    endpoint=$service
    
    if kubectl exec -n microservices deployment/api-gateway -- curl -sf "http://$endpoint" > /dev/null 2>&1; then
        echo -e "${GREEN}✅ $service_name: Health endpoint responde${NC}"
    else
        echo -e "${YELLOW}⚠️ $service_name: Health endpoint no responde${NC}"
    fi
done

# Resumen final
print_header "Resumen del Estado del Clúster"

total_pods=$(kubectl get pods --all-namespaces --no-headers 2>/dev/null | wc -l)
running_pods=$(kubectl get pods --all-namespaces --field-selector=status.phase=Running --no-headers 2>/dev/null | wc -l)
failed_pods=$(kubectl get pods --all-namespaces --field-selector=status.phase=Failed --no-headers 2>/dev/null | wc -l)

echo -e "${BLUE}Total de pods: $total_pods${NC}"
echo -e "${GREEN}Pods running: $running_pods${NC}"
echo -e "${RED}Pods failed: $failed_pods${NC}"

# Calcular porcentaje de pods en estado correcto
if [ "$total_pods" -gt 0 ]; then
    health_percentage=$(( (running_pods * 100) / total_pods ))
    echo -e "${BLUE}Salud general del clúster: ${health_percentage}%${NC}"
    
    if [ "$health_percentage" -ge 90 ]; then
        echo -e "${GREEN}🎉 Clúster en excelente estado${NC}"
    elif [ "$health_percentage" -ge 70 ]; then
        echo -e "${YELLOW}⚠️ Clúster en estado aceptable${NC}"
    else
        echo -e "${RED}❌ Clúster requiere atención${NC}"
    fi
fi

# Comandos útiles para troubleshooting
print_header "Comandos Útiles para Troubleshooting"

echo -e "${YELLOW}Ver logs de un servicio:${NC}"
echo "kubectl logs -f deployment/api-gateway -n microservices"

echo -e "\n${YELLOW}Ver eventos del clúster:${NC}"
echo "kubectl get events --all-namespaces --sort-by=.metadata.creationTimestamp"

echo -e "\n${YELLOW}Ver uso de recursos:${NC}"
echo "kubectl top nodes"
echo "kubectl top pods --all-namespaces"

echo -e "\n${YELLOW}Verificar conectividad entre servicios:${NC}"
echo "kubectl exec -it deployment/api-gateway -n microservices -- curl -I http://user-service:3001/health"

echo -e "\n${YELLOW}Reiniciar un deployment:${NC}"
echo "kubectl rollout restart deployment/api-gateway -n microservices"

echo -e "\n${YELLOW}Escalar un servicio:${NC}"
echo "kubectl scale deployment api-gateway --replicas=5 -n microservices"

echo -e "\n${GREEN}🔍 Verificación completada${NC}"