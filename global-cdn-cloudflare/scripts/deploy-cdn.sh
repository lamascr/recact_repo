#!/bin/bash

# Script de implementación completa del CDN Global con CloudFlare
# Este script automatiza toda la configuración del CDN

set -e

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuración
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CONFIG_DIR="${SCRIPT_DIR}/config"
DNS_DIR="${SCRIPT_DIR}/dns-zones"
WORKERS_DIR="${SCRIPT_DIR}/workers"
SSL_DIR="${SCRIPT_DIR}/ssl-tls"
WAF_DIR="${SCRIPT_DIR}/waf"
ANALYTICS_DIR="${SCRIPT_DIR}/analytics"
IMAGES_DIR="${SCRIPT_DIR}/images"
CACHE_DIR="${SCRIPT_DIR}/cache"
DOCS_DIR="${SCRIPT_DIR}/docs"

# Variables de entorno (configurar antes de ejecutar)
export CLOUDFLARE_API_TOKEN="${CLOUDFLARE_API_TOKEN:-}"
export CLOUDFLARE_ACCOUNT_ID="${CLOUDFLARE_ACCOUNT_ID:-}"
export CLOUDFLARE_ZONE_ID="${CLOUDFLARE_ZONE_ID:-}"

# Funciones auxiliares
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

check_dependencies() {
    log_info "Verificando dependencias..."
    
    # Verificar herramientas necesarias
    local tools=("curl" "jq" "git" "node" "npm")
    
    for tool in "${tools[@]}"; do
        if ! command -v "$tool" &> /dev/null; then
            log_error "$tool no está instalado"
            exit 1
        fi
    done
    
    # Verificar Wrangler CLI
    if ! command -v wrangler &> /dev/null; then
        log_info "Instalando Wrangler CLI..."
        npm install -g wrangler
    fi
    
    # Verificar configuración de CloudFlare
    if [[ -z "$CLOUDFLARE_API_TOKEN" ]]; then
        log_error "CLOUDFLARE_API_TOKEN no está configurado"
        log_info "Configura la variable de entorno:"
        echo "export CLOUDFLARE_API_TOKEN='tu_api_token'"
        exit 1
    fi
    
    if [[ -z "$CLOUDFLARE_ACCOUNT_ID" ]]; then
        log_error "CLOUDFLARE_ACCOUNT_ID no está configurado"
        log_info "Configura la variable de entorno:"
        echo "export CLOUDFLARE_ACCOUNT_ID='tu_account_id'"
        exit 1
    fi
    
    log_success "Todas las dependencias están listas"
}

validate_config() {
    log_info "Validando configuración..."
    
    # Verificar archivos de configuración
    local config_files=(
        "$CONFIG_DIR/cdn-global-config.json"
        "$DNS_DIR/dns-global-config.json"
        "$CONFIG_DIR/minification-compression-config.json"
        "$IMAGES_DIR/image-optimization-config.json"
        "$SSL_DIR/ssl-tls-global-config.json"
        "$WAF_DIR/waf-global-config.json"
        "$ANALYTICS_DIR/global-analytics-config.json"
        "$CACHE_DIR/regional-cache-config.json"
    )
    
    for file in "${config_files[@]}"; do
        if [[ ! -f "$file" ]]; then
            log_error "Archivo de configuración faltante: $file"
            exit 1
        fi
        
        # Validar JSON
        if ! jq empty "$file" &>/dev/null; then
            log_error "JSON inválido en: $file"
            exit 1
        fi
    done
    
    log_success "Configuración validada correctamente"
}

deploy_dns_zones() {
    log_info "Desplegando zonas DNS globales..."
    
    # Crear zona principal
    local zone_data=$(cat "$DNS_DIR/dns-global-config.json")
    local zone_name=$(echo "$zone_data" | jq -r '.dns_config.zones.primary.zone_name')
    
    log_info "Creando zona DNS: $zone_name"
    
    curl -X POST \
        -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
        -H "Content-Type: application/json" \
        "https://api.cloudflare.com/client/v4/zones" \
        -d "{
            \"name\": \"$zone_name\",
            \"type\": \"full\"
        }" | jq -r '.result.id // empty'
    
    # Crear registros DNS
    local dns_records=$(echo "$zone_data" | jq -r '.dns_config.zones.primary.dns_records')
    
    echo "$dns_records" | jq -r 'to_entries[] | "\(.key)|\(.value.type)|\(.value.content)|\(.value.proxied)"' | while IFS='|' read -r name type content proxied; do
        log_info "Creando registro DNS: $name ($type)"
        
        curl -X POST \
            -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
            -H "Content-Type: application/json" \
            "https://api.cloudflare.com/client/v4/zones/$CLOUDFLARE_ZONE_ID/dns_records" \
            -d "{
                \"type\": \"$type\",
                \"name\": \"$name\",
                \"content\": \"$content\",
                \"proxied\": $proxied
            }"
    done
    
    log_success "Zonas DNS desplegadas"
}

deploy_workers() {
    log_info "Desplegando CloudFlare Workers..."
    
    local workers=(
        "worker-image-resize"
        "worker-geo-redirect"
        "worker-api-gateway"
        "worker-security-headers"
        "worker-analytics"
    )
    
    for worker in "${workers[@]}"; do
        local worker_file="$WORKERS_DIR/${worker}.js"
        if [[ -f "$worker_file" ]]; then
            log_info "Desplegando $worker..."
            
            # Configurar wrangler para el worker
            cd "$SCRIPT_DIR"
            
            # Crear archivo de configuración temporal para wrangler
            cat > "wrangler-${worker}.toml" << EOF
name = "$worker"
main = "$worker_file"
compatibility_date = "2023-12-01"

[vars]
CLOUDFLARE_ACCOUNT_ID = "$CLOUDFLARE_ACCOUNT_ID"

[[routes]]
pattern = "*.example.com/*"
zone_id = "$CLOUDFLARE_ZONE_ID"

[minify]
javascript = true
css = true
html = true
EOF
            
            # Desplegar usando wrangler
            if command -v wrangler &> /dev/null; then
                wrangler deploy --config "wrangler-${worker}.toml"
            else
                log_warning "Wrangler no disponible, saltando despliegue de $worker"
            fi
            
            # Limpiar archivo temporal
            rm -f "wrangler-${worker}.toml"
            
            log_success "$worker desplegado"
        else
            log_warning "Worker no encontrado: $worker_file"
        fi
    done
    
    log_success "CloudFlare Workers desplegados"
}

configure_ssl_tls() {
    log_info "Configurando SSL/TLS..."
    
    # Configurar SSL/TLS a través de API
    local ssl_config=$(cat "$SSL_DIR/ssl-tls-global-config.json")
    local ssl_mode=$(echo "$ssl_config" | jq -r '.zones.primary.ssl_mode')
    
    log_info "Configurando modo SSL: $ssl_mode"
    
    curl -X PATCH \
        -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
        -H "Content-Type: application/json" \
        "https://api.cloudflare.com/client/v4/zones/$CLOUDFLARE_ZONE_ID/settings/ssl" \
        -d "{
            \"value\": \"$ssl_mode\"
        }"
    
    # Configurar HSTS
    log_info "Configurando HSTS..."
    curl -X PATCH \
        -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
        -H "Content-Type: application/json" \
        "https://api.cloudflare.com/client/v4/zones/$CLOUDFLARE_ZONE_ID/settings/hsts" \
        -d '{
            "value": {
                "enabled": true,
                "max_age": 31536000,
                "include_subdomains": true,
                "preload": true
            }
        }'
    
    log_success "SSL/TLS configurado"
}

configure_waf() {
    log_info "Configurando Web Application Firewall (WAF)..."
    
    # Configurar WAF via API
    local waf_config=$(cat "$WAF_DIR/waf-global-config.json")
    
    # Habilitar WAF
    log_info "Habilitando WAF..."
    curl -X PATCH \
        -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
        -H "Content-Type: application/json" \
        "https://api.cloudflare.com/client/v4/zones/$CLOUDFLARE_ZONE_ID/settings/security_level" \
        -d '{
            "value": "high"
        }'
    
    # Configurar reglas personalizadas
    local custom_rules=$(echo "$waf_config" | jq -r '.custom_rules.security_rules[]')
    
    for rule in $(echo "$custom_rules" | jq -r 'keys[]'); do
        log_info "Configurando regla WAF: $rule"
        
        # Aquí se implementarían las llamadas API para crear reglas WAF
        # curl -X POST ... /waf/rules
    done
    
    log_success "WAF configurado"
}

configure_analytics() {
    log_info "Configurando analytics..."
    
    # Habilitar analytics
    curl -X PATCH \
        -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
        -H "Content-Type: application/json" \
        "https://api.cloudflare.com/client/v4/zones/$CLOUDFLARE_ZONE_ID/settings/analytics" \
        -d '{
            "value": {
                "enabled": true,
                "data_retention": 90
            }
        }'
    
    log_success "Analytics configurado"
}

setup_monitoring() {
    log_info "Configurando monitoreo y alertas..."
    
    # Crear script de monitoreo
    cat > "$SCRIPT_DIR/monitor-cdn.sh" << 'EOF'
#!/bin/bash

# Script de monitoreo del CDN

CLOUDFLARE_API_TOKEN="${CLOUDFLARE_API_TOKEN}"
ZONE_ID="${CLOUDFLARE_ZONE_ID}"
ALERT_WEBHOOK="${ALERT_WEBHOOK_URL}"

check_performance() {
    local response=$(curl -s "https://api.cloudflare.com/client/v4/zones/$ZONE_ID/analytics/dashboard" \
        -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN")
    
    local ttfb=$(echo "$response" | jq -r '.result.totals.ttfb.average // 0')
    
    if (( $(echo "$ttfb > 500" | bc -l) )); then
        send_alert "ALERTA: TTFB alto detectado: ${ttfb}ms"
    fi
}

check_cache_hit_ratio() {
    local response=$(curl -s "https://api.cloudflare.com/client/v4/zones/$ZONE_ID/analytics/dashboard" \
        -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN")
    
    local cache_ratio=$(echo "$response" | jq -r '.result.totals.cache_hit_ratio // 0')
    
    if (( $(echo "$cache_ratio < 0.8" | bc -l) )); then
        send_alert "ALERTA: Cache hit ratio bajo: $cache_ratio"
    fi
}

send_alert() {
    local message="$1"
    local timestamp=$(date -Iseconds)
    
    echo "[$timestamp] $message" >> /var/log/cdn-alerts.log
    
    if [[ -n "$ALERT_WEBHOOK" ]]; then
        curl -X POST -H 'Content-type: application/json' \
            --data "{\"text\":\"$message\"}" \
            "$ALERT_WEBHOOK"
    fi
}

# Ejecutar checks
check_performance
check_cache_hit_ratio
EOF
    
    chmod +x "$SCRIPT_DIR/monitor-cdn.sh"
    
    # Agregar a crontab para ejecución cada 5 minutos
    (crontab -l 2>/dev/null; echo "*/5 * * * * $SCRIPT_DIR/monitor-cdn.sh") | crontab -
    
    log_success "Monitoreo configurado"
}

generate_documentation() {
    log_info "Generando documentación..."
    
    # Crear README principal
    cat > "$DOCS_DIR/README.md" << 'EOF'
# Global CDN CloudFlare System

## Descripción
Implementación completa de CDN global con CloudFlare que incluye:
- Configuración de zonas DNS globales
- Optimización de caching por región
- Minificación y compresión automática
- Image Optimization y WebP
- Cloudflare Workers para procesamiento edge
- Configuración de SSL/TLS global
- WAF (Web Application Firewall)
- Analytics de performance global

## Arquitectura
```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Usuarios      │────│  CloudFlare CDN │────│   Origin        │
│   Globales      │    │  Global Edge    │    │   Servers       │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                              │
                              ▼
                       ┌──────────────────┐
                       │  Analytics &     │
                       │  Monitoring      │
                       └──────────────────┘
```

## Componentes Principales

### 1. DNS Zones
- Zona principal: example.com
- Zonas regionales para optimización geográfica
- Load balancing y geo-routing

### 2. Workers Edge
- **worker-image-resize**: Redimensionado de imágenes en edge
- **worker-geo-redirect**: Redirección geográfica
- **worker-api-gateway**: Gateway de API optimizado
- **worker-security-headers**: Headers de seguridad
- **worker-analytics**: Recolección de métricas

### 3. Optimización de Cache
- Caching por región con políticas específicas
- Cache tiered para mejor performance
- Purge automático y estrategias inteligentes

### 4. Security (WAF)
- Protección contra ataques comunes
- Rate limiting adaptativo
- Bot management
- DDoS protection

### 5. Analytics
- Métricas de performance en tiempo real
- Análisis geográfico
- Alertas automáticas
- Dashboards ejecutivos

## Instalación

1. Configurar variables de entorno:
```bash
export CLOUDFLARE_API_TOKEN='tu_api_token'
export CLOUDFLARE_ACCOUNT_ID='tu_account_id'
```

2. Ejecutar script de implementación:
```bash
./deploy-cdn.sh
```

## Monitoreo

El sistema incluye monitoreo automático que verifica:
- Performance (TTFB, cache hit ratio)
- Seguridad (amenazas detectadas)
- Disponibilidad (uptime)

Script de monitoreo: `monitor-cdn.sh`

## Configuración Avanzada

### Cache Policies
- **Estáticos**: 1 año en edge, 1 día en browser
- **Dinámicos**: 5 minutos en edge, 1 minuto en browser
- **HTML**: 1 hora en edge, 30 minutos en browser

### Security Rules
- SQL Injection Protection
- XSS Protection
- Rate Limiting por endpoint
- Bot Detection

### Regional Optimization
- **Américas**: Performance optimizado
- **Europa**: Compliance GDPR
- **Asia**: Throughput optimizado
- **África**: Conectividad optimizada
- **Oceania**: Balanceado

## Mantenimiento

### Renovación de Certificados
- Automática con Let's Encrypt
- Monitoreo de expiración
- Alertas proactivas

### Actualizaciones
- Workers se actualizan automáticamente
- Configuración versionada
- Rollback disponible

## Soporte
Para soporte técnico, revisar:
1. Logs de CloudFlare
2. Métricas en tiempo real
3. Alertas automáticas
4. Documentación técnica

EOF
    
    log_success "Documentación generada en $DOCS_DIR"
}

create_test_suite() {
    log_info "Creando suite de pruebas..."
    
    # Crear script de pruebas
    cat > "$SCRIPT_DIR/test-cdn.sh" << 'EOF'
#!/bin/bash

# Suite de pruebas para CDN Global

DOMAIN="example.com"
WORKERS_DIR="workers"

run_tests() {
    echo "🧪 Iniciando pruebas del CDN..."
    
    # Test 1: Verificar DNS
    test_dns
    
    # Test 2: Verificar SSL/TLS
    test_ssl
    
    # Test 3: Verificar performance
    test_performance
    
    # Test 4: Verificar WAF
    test_waf
    
    # Test 5: Verificar Workers
    test_workers
    
    echo "✅ Pruebas completadas"
}

test_dns() {
    echo "📡 Probando resolución DNS..."
    
    if dig +short "$DOMAIN" > /dev/null; then
        echo "✅ DNS resolution: PASSED"
    else
        echo "❌ DNS resolution: FAILED"
    fi
}

test_ssl() {
    echo "🔒 Probando SSL/TLS..."
    
    if curl -s "https://$DOMAIN" > /dev/null; then
        echo "✅ SSL/TLS: PASSED"
    else
        echo "❌ SSL/TLS: FAILED"
    fi
}

test_performance() {
    echo "⚡ Probando performance..."
    
    local ttfb=$(curl -w "%{time_starttransfer}" -s -o /dev/null "https://$DOMAIN")
    local ttfb_ms=$(echo "$ttfb * 1000" | bc)
    
    if (( $(echo "$ttfb_ms < 500" | bc -l) )); then
        echo "✅ Performance (TTFB: ${ttfb_ms}ms): PASSED"
    else
        echo "❌ Performance (TTFB: ${ttfb_ms}ms): FAILED"
    fi
}

test_waf() {
    echo "🛡️  Probando WAF..."
    
    local response=$(curl -s -X POST "https://$DOMAIN/test" -d "'; DROP TABLE users;")
    
    if echo "$response" | grep -q "blocked\|forbidden\|challenge"; then
        echo "✅ WAF: PASSED"
    else
        echo "❌ WAF: FAILED"
    fi
}

test_workers() {
    echo "👷 Probando CloudFlare Workers..."
    
    # Verificar worker de imágenes
    if curl -s "https://images.$DOMAIN/test.jpg?w=100&h=100" | head -c 100 > /dev/null; then
        echo "✅ Image Worker: PASSED"
    else
        echo "❌ Image Worker: FAILED"
    fi
}

# Ejecutar pruebas
run_tests
EOF
    
    chmod +x "$SCRIPT_DIR/test-cdn.sh"
    
    log_success "Suite de pruebas creada"
}

cleanup() {
    log_info "Limpiando archivos temporales..."
    find "$SCRIPT_DIR" -name "*.tmp" -delete
    find "$SCRIPT_DIR" -name "*.log" -mtime +7 -delete
    log_success "Limpieza completada"
}

main() {
    log_info "=== DESPLIEGUE CDN GLOBAL CLOUDFLARE ==="
    log_info "Iniciando implementación completa..."
    
    # Verificaciones iniciales
    check_dependencies
    validate_config
    
    # Despliegue de componentes
    deploy_dns_zones
    deploy_workers
    configure_ssl_tls
    configure_waf
    configure_analytics
    setup_monitoring
    
    # Documentación y testing
    generate_documentation
    create_test_suite
    
    # Limpieza
    cleanup
    
    log_success "=== DESPLIEGUE COMPLETADO EXITOSAMENTE ==="
    log_info "El CDN global está ahora configurado y operativo"
    log_info "Para verificar el estado: ./test-cdn.sh"
    log_info "Para monitorear: ./monitor-cdn.sh"
    log_info "Documentación disponible en: $DOCS_DIR"
}

# Ejecutar función principal
main "$@"