#!/bin/bash

# =====================================================
# MQTT Broker Industrial - Installation Script
# Automated installation for development and production
# =====================================================

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
LOG_FILE="${PROJECT_DIR}/logs/install.log"

# Print functions
print_header() {
    echo -e "${BLUE}=================================================${NC}"
    echo -e "${BLUE}    MQTT Broker Industrial - Installation${NC}"
    echo -e "${BLUE}               Script v1.0${NC}"
    echo -e "${BLUE}=================================================${NC}"
    echo
}

print_step() {
    echo -e "${YELLOW}→ $1${NC}"
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] STEP: $1" >> "$LOG_FILE"
}

print_success() {
    echo -e "${GREEN}✓ $1${NC}"
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] SUCCESS: $1" >> "$LOG_FILE"
}

print_error() {
    echo -e "${RED}✗ $1${NC}"
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] ERROR: $1" >> "$LOG_FILE"
}

# Default configuration
ENVIRONMENT="development"
CLUSTER_SIZE=3
INVENTORY_INTEGRATION=true
GENERATE_CERTS=true
START_SERVICES=true

# Parse command line arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        --env)
            ENVIRONMENT="$2"
            shift 2
            ;;
        --cluster-size)
            CLUSTER_SIZE="$2"
            shift 2
            ;;
        --no-inventory)
            INVENTORY_INTEGRATION=false
            shift
            ;;
        --no-certs)
            GENERATE_CERTS=false
            shift
            ;;
        --no-start)
            START_SERVICES=false
            shift
            ;;
        --help|-h)
            echo "Usage: $0 [OPTIONS]"
            echo
            echo "Options:"
            echo "  --env ENVIRONMENT       Set environment (development|production) [default: development]"
            echo "  --cluster-size SIZE     Set cluster size (1-3) [default: 3]"
            echo "  --no-inventory          Skip inventory integration setup"
            echo "  --no-certs              Skip SSL certificate generation"
            echo "  --no-start              Don't start services after installation"
            echo "  --help, -h              Show this help message"
            echo
            exit 0
            ;;
        *)
            print_error "Unknown option: $1"
            exit 1
            ;;
    esac
done

# Create logs directory
mkdir -p "${PROJECT_DIR}/logs"

# Check prerequisites
check_prerequisites() {
    print_step "Checking prerequisites..."
    
    # Check Docker
    if ! command -v docker &> /dev/null; then
        print_error "Docker is not installed"
        exit 1
    fi
    
    # Check Docker Compose
    if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
        print_error "Docker Compose is not installed"
        exit 1
    fi
    
    # Check available disk space (minimum 5GB)
    available_space=$(df "$PROJECT_DIR" | awk 'NR==2 {print $4}')
    if [ "$available_space" -lt 5242880 ]; then  # 5GB in KB
        print_error "Insufficient disk space. Need at least 5GB"
        exit 1
    fi
    
    # Check available memory (minimum 4GB)
    if command -v free &> /dev/null; then
        total_mem=$(free -m | awk 'NR==2 {print $2}')
        if [ "$total_mem" -lt 4096 ]; then
            print_error "Insufficient memory. Need at least 4GB"
            exit 1
        fi
    fi
    
    print_success "Prerequisites check passed"
}

# Setup project structure
setup_structure() {
    print_step "Setting up project structure..."
    
    # Create necessary directories
    mkdir -p "${PROJECT_DIR}/config/tls"
    mkdir -p "${PROJECT_DIR}/config/ca"
    mkdir -p "${PROJECT_DIR}/config/clients"
    mkdir -p "${PROJECT_DIR}/logs"
    mkdir -p "${PROJECT_DIR}/data/prometheus"
    mkdir -p "${PROJECT_DIR}/data/grafana"
    mkdir -p "${PROJECT_DIR}/data/redis"
    mkdir -p "${PROJECT_DIR}/data/influxdb"
    
    # Set proper permissions
    chmod -R 755 "${PROJECT_DIR}"
    
    print_success "Project structure created"
}

# Generate SSL certificates
generate_certificates() {
    if [ "$GENERATE_CERTS" = true ]; then
        print_step "Generating SSL certificates..."
        
        # Check if script exists and is executable
        if [ -f "$SCRIPT_DIR/generate-ssl-certs.sh" ]; then
            # Try to make it executable (may fail in some environments)
            chmod +x "$SCRIPT_DIR/generate-ssl-certs.sh" 2>/dev/null || true
            
            # Run certificate generation
            if bash "$SCRIPT_DIR/generate-ssl-certs.sh"; then
                print_success "SSL certificates generated successfully"
            else
                print_error "Failed to generate SSL certificates"
                exit 1
            fi
        else
            print_error "Certificate generation script not found"
            exit 1
        fi
    else
        print_step "Skipping SSL certificate generation"
    fi
}

# Setup environment variables
setup_environment() {
    print_step "Setting up environment configuration..."
    
    # Create .env file for development
    if [ "$ENVIRONMENT" = "development" ]; then
        cat > "${PROJECT_DIR}/.env" << EOF
# MQTT Broker Industrial - Development Environment
COMPOSE_PROJECT_NAME=mqtt-industrial-dev

# Security
INVENTORY_API_KEY=dev-inventory-key
JWT_SECRET=dev-jwt-secret-key

# MQTT Brokers
MQTT_BROKER_1_PORT=1883
MQTT_BROKER_2_PORT=1884
MQTT_BROKER_3_PORT=1885

# External URLs for development
INVENTORY_API_URL=http://localhost:3002
REDIS_URL=redis://localhost:6379

# Logging
LOG_LEVEL=debug
EOF
    fi
    
    print_success "Environment configuration created"
}

# Configure Docker Compose
configure_compose() {
    print_step "Configuring Docker Compose..."
    
    # Validate Docker Compose file
    if docker-compose -f "${PROJECT_DIR}/docker-compose.yml" config > /dev/null; then
        print_success "Docker Compose configuration is valid"
    else
        print_error "Invalid Docker Compose configuration"
        exit 1
    fi
    
    # Create override file for environment-specific settings
    compose_override="${PROJECT_DIR}/docker-compose.override.yml"
    
    if [ "$ENVIRONMENT" = "development" ]; then
        cat > "$compose_override" << EOF
version: '3.8'
services:
  # Enable development services
  iot-simulator:
    profiles:
      - testing
EOF
    fi
    
    if [ "$INVENTORY_INTEGRATION" = false ]; then
        cat >> "$compose_override" << EOF
  inventory-integration:
    profiles:
      - disabled
EOF
    fi
    
    print_success "Docker Compose configuration completed"
}

# Build Docker images
build_images() {
    print_step "Building Docker images..."
    
    cd "$PROJECT_DIR"
    
    # Build only the services we need
    services_to_build=("inventory-integration" "iot-simulator")
    
    for service in "${services_to_build[@]}"; do
        if [ -d "services/$service" ] || [ -d "tools/$service" ]; then
            print_step "Building $service image..."
            if docker-compose build "$service"; then
                print_success "Built $service image"
            else
                print_error "Failed to build $service image"
                exit 1
            fi
        fi
    done
    
    print_success "Docker images built successfully"
}

# Start services
start_services() {
    if [ "$START_SERVICES" = true ]; then
        print_step "Starting services..."
        
        cd "$PROJECT_DIR"
        
        # Start core services first
        if docker-compose up -d mqtt-broker-1 mqtt-broker-2 mqtt-broker-3 mqtt-loadbalancer; then
            print_success "Core MQTT brokers started"
        else
            print_error "Failed to start core MQTT brokers"
            exit 1
        fi
        
        # Wait for brokers to be ready
        print_step "Waiting for MQTT brokers to be ready..."
        sleep 30
        
        # Start monitoring services
        if docker-compose up -d prometheus grafana; then
            print_success "Monitoring services started"
        else
            print_error "Failed to start monitoring services"
        fi
        
        # Start Redis
        if docker-compose up -d redis; then
            print_success "Redis started"
        else
            print_error "Failed to start Redis"
        fi
        
        # Start inventory integration if enabled
        if [ "$INVENTORY_INTEGRATION" = true ]; then
            if docker-compose up -d inventory-integration; then
                print_success "Inventory integration started"
            else
                print_error "Failed to start inventory integration"
            fi
        fi
        
        # Start additional services
        docker-compose up -d influxdb mqtt-exporter
        
        print_success "All services started"
    else
        print_step "Skipping service startup (--no-start flag used)"
    fi
}

# Verify installation
verify_installation() {
    print_step "Verifying installation..."
    
    cd "$PROJECT_DIR"
    
    # Check if services are running
    if [ "$START_SERVICES" = true ]; then
        # Wait a bit for services to initialize
        sleep 10
        
        # Check MQTT brokers
        for i in {1..3}; do
            if docker-compose ps mqtt-broker-$i | grep -q "Up"; then
                print_success "MQTT Broker $i is running"
            else
                print_error "MQTT Broker $i is not running"
            fi
        done
        
        # Check key services
        services=("mqtt-loadbalancer" "prometheus" "grafana" "redis")
        for service in "${services[@]}"; do
            if docker-compose ps "$service" | grep -q "Up"; then
                print_success "$service is running"
            else
                print_warning "$service is not running"
            fi
        done
    fi
    
    # Check certificate files
    if [ "$GENERATE_CERTS" = true ]; then
        cert_files=("ca.pem" "server-1.pem" "server-2.pem" "server-3.pem" "users.conf")
        for cert_file in "${cert_files[@]}"; do
            if [ -f "${PROJECT_DIR}/config/tls/$cert_file" ]; then
                print_success "Certificate file $cert_file exists"
            else
                print_warning "Certificate file $cert_file is missing"
            fi
        done
    fi
    
    print_success "Installation verification completed"
}

# Show post-installation information
show_post_install_info() {
    echo
    echo -e "${BLUE}=================================================${NC}"
    echo -e "${BLUE}              INSTALLATION COMPLETE${NC}"
    echo -e "${BLUE}=================================================${NC}"
    echo
    
    echo -e "${GREEN}✓ MQTT Broker Industrial installed successfully${NC}"
    echo
    echo -e "${YELLOW}📋 Installation Summary:${NC}"
    echo "   Environment: $ENVIRONMENT"
    echo "   Cluster Size: $CLUSTER_SIZE brokers"
    echo "   Inventory Integration: $INVENTORY_INTEGRATION"
    echo "   SSL Certificates: $GENERATE_CERTS"
    echo
    
    if [ "$START_SERVICES" = true ]; then
        echo -e "${YELLOW}🌐 Access URLs:${NC}"
        echo "   MQTT TCP: mqtt://localhost:1883"
        echo "   MQTT WebSocket: ws://localhost:18883"
        echo "   MQTT TLS: mqtts://localhost:8883"
        echo "   Grafana: http://localhost:3001 (admin/admin123)"
        echo "   Prometheus: http://localhost:9091"
        echo "   Load Balancer Stats: http://localhost:8404"
        echo "   IoT Simulator: http://localhost:8080/health"
        echo
    fi
    
    echo -e "${YELLOW}🔧 Useful Commands:${NC}"
    echo "   View logs: docker-compose logs -f"
    echo "   Check status: docker-compose ps"
    echo "   Restart services: docker-compose restart"
    echo "   Stop services: docker-compose down"
    echo "   Run IoT simulator: docker-compose --profile testing up iot-simulator"
    echo
    
    echo -e "${YELLOW}📚 Documentation:${NC}"
    echo "   README: $PROJECT_DIR/README.md"
    echo "   Logs: $PROJECT_DIR/logs/"
    echo "   Config: $PROJECT_DIR/config/"
    echo
    
    if [ "$ENVIRONMENT" = "production" ]; then
        echo -e "${YELLOW}⚠️  Production Checklist:${NC}"
        echo "   [ ] Change default passwords"
        echo "   [ ] Configure firewall rules"
        echo "   [ ] Set up backup strategy"
        echo "   [ ] Configure monitoring alerts"
        echo "   [ ] Review SSL certificate rotation"
        echo "   [ ] Set up log rotation"
        echo
    fi
    
    echo -e "${GREEN}🎉 Happy IoT monitoring!${NC}"
    echo
}

# Cleanup on error
cleanup() {
    print_error "Installation failed. Cleaning up..."
    
    # Stop any running services
    cd "$PROJECT_DIR"
    docker-compose down --remove-orphans 2>/dev/null || true
    
    # Remove partially created files
    # (Keep certificates as they may be useful for retry)
    
    exit 1
}

# Main installation flow
main() {
    print_header
    
    # Set up error handling
    trap cleanup ERR
    
    check_prerequisites
    setup_structure
    
    if [ "$GENERATE_CERTS" = true ]; then
        generate_certificates
    fi
    
    setup_environment
    configure_compose
    build_images
    start_services
    verify_installation
    show_post_install_info
    
    print_success "Installation completed successfully!"
}

# Run main function
main "$@"
