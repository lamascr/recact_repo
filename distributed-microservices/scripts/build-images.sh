#!/bin/bash

# Script para construir todas las imágenes Docker de los microservicios
set -e

echo "🚀 Construyendo imágenes Docker para Microservicios..."

# Colores para output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

# Servicios a construir
SERVICES=(
    "api-gateway"
    "user-service" 
    "inventory-service"
    "order-service"
    "notification-service"
    "analytics-service"
    "iot-service"
)

# Tag de la imagen
IMAGE_TAG=${1:-latest}
REGISTRY=${DOCKER_REGISTRY:-microservices}

echo -e "${YELLOW}Tag de imagen: $IMAGE_TAG${NC}"
echo -e "${YELLOW}Registry: $REGISTRY${NC}"
echo ""

# Función para construir imagen
build_service() {
    local service=$1
    local image_name="${REGISTRY}/${service}:${IMAGE_TAG}"
    
    echo -e "${YELLOW}Construyendo $service...${NC}"
    
    if docker build -t "$image_name" "./services/$service"; then
        echo -e "${GREEN}✅ $service construido exitosamente${NC}"
        
        # Tag adicional como latest
        docker tag "$image_name" "${REGISTRY}/${service}:latest"
        echo -e "${GREEN}🏷️ Tagged como ${REGISTRY}/${service}:latest${NC}"
        
        # Mostrar tamaño de la imagen
        local size=$(docker images --format "table {{.Size}}" "$image_name" | tail -n 1)
        echo -e "${YELLOW}📦 Tamaño: $size${NC}"
        echo ""
    else
        echo -e "${RED}❌ Error construyendo $service${NC}"
        exit 1
    fi
}

# Verificar que Docker esté ejecutándose
if ! docker info > /dev/null 2>&1; then
    echo -e "${RED}❌ Docker no está ejecutándose${NC}"
    exit 1
fi

# Construir todas las imágenes
echo -e "${YELLOW}Iniciando construcción de ${#SERVICES[@]} servicios...${NC}"
echo ""

for service in "${SERVICES[@]}"; do
    if [ -d "./services/$service" ]; then
        build_service "$service"
    else
        echo -e "${RED}❌ Directorio no encontrado: ./services/$service${NC}"
    fi
done

echo -e "${GREEN}🎉 ¡Todas las imágenes construidas exitosamente!${NC}"
echo ""

# Mostrar resumen
echo -e "${YELLOW}=== Resumen de imágenes construidas ===${NC}"
for service in "${SERVICES[@]}"; do
    if docker images --format "{{.Repository}}:{{.Tag}}" "${REGISTRY}/${service}:${IMAGE_TAG}" 2>/dev/null | grep -q .; then
        local size=$(docker images --format "table {{.Size}}" "${REGISTRY}/${service}:${IMAGE_TAG}" | tail -n 1)
        echo -e "${GREEN}✅ ${REGISTRY}/${service}:${IMAGE_TAG} (${size})${NC}"
    fi
done

echo ""
echo -e "${YELLOW}Para subir las imágenes al registry:${NC}"
echo "docker push ${REGISTRY}/api-gateway:${IMAGE_TAG}"
echo "docker push ${REGISTRY}/user-service:${IMAGE_TAG}"
echo "# ... (resto de servicios)"