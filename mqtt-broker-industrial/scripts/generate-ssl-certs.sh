#!/bin/bash

# =====================================================
# SSL/TLS Certificate Generation Script
# MQTT Broker Industrial SSL Certificate Generator
# =====================================================

set -e

# Configuración
CERT_DIR="./config/tls"
CA_KEY="${CERT_DIR}/ca-key.pem"
CA_CERT="${CERT_DIR}/ca.pem"
DAYS_VALID=3650  # 10 años
KEY_SIZE=4096

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

print_header() {
    echo -e "${BLUE}=================================================${NC}"
    echo -e "${BLUE}    MQTT Broker Industrial - SSL Certificate${NC}"
    echo -e "${BLUE}               Generator Tool${NC}"
    echo -e "${BLUE}=================================================${NC}"
    echo
}

print_step() {
    echo -e "${YELLOW}→ $1${NC}"
}

print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_error() {
    echo -e "${RED}✗ $1${NC}"
}

# Verificar dependencias
check_dependencies() {
    print_step "Verificando dependencias..."
    
    if ! command -v openssl &> /dev/null; then
        print_error "OpenSSL no está instalado. Instalar con:"
        echo "  Ubuntu/Debian: sudo apt install openssl"
        echo "  CentOS/RHEL: sudo yum install openssl"
        echo "  macOS: brew install openssl"
        exit 1
    fi
    
    if ! command -v jq &> /dev/null; then
        print_error "jq no está instalado. Instalar con:"
        echo "  Ubuntu/Debian: sudo apt install jq"
        echo "  macOS: brew install jq"
        echo "  O usar: apt-get install jq (o yum install jq)"
        exit 1
    fi
    
    print_success "Dependencias verificadas"
}

# Crear estructura de directorios
create_directories() {
    print_step "Creando estructura de directorios..."
    
    mkdir -p "${CERT_DIR}"
    mkdir -p "${CERT_DIR}/ca"
    mkdir -p "${CERT_DIR}/clients"
    
    print_success "Directorios creados en ${CERT_DIR}"
}

# Generar CA principal
generate_ca() {
    print_step "Generando Certificate Authority (CA)..."
    
    cd "${CERT_DIR}/ca"
    
    # Generar clave privada de CA
    openssl genrsa -out ca-key.pem ${KEY_SIZE}
    
    # Generar certificado de CA
    openssl req -new -x509 -days ${DAYS_VALID} -key ca-key.pem -out ca-cert.pem \
        -config <(echo "
        [req]
        distinguished_name = req_distinguished_name
        x509_extensions = v3_ca
        
        [req_distinguished_name]
        countryName = Country Name (2 letter code)
        countryName_default = ES
        stateOrProvinceName = State or Province Name
        stateOrProvinceName_default = Madrid
        localityName = Locality Name
        localityName_default = Madrid
        organizationName = Organization Name
        organizationName_default = MQTT Industrial CA
        organizationalUnitName = Organizational Unit Name
        organizationalUnitName_default = MQTT Broker Cluster
        commonName = Common Name
        commonName_default = MQTT Industrial CA
        emailAddress = Email Address
        emailAddress_default = ca@mqtt-industrial.com
        
        [v3_ca]
        subjectKeyIdentifier = hash
        authorityKeyIdentifier = keyid:always,issuer
        basicConstraints = critical,CA:true
        keyUsage = critical, digitalSignature, cRLSign, keyCertSign
        ")
    
    # Copiar CA certificado al directorio principal
    cp ca-cert.pem "${CA_CERT}"
    
    print_success "CA principal generado"
}

# Generar certificados de servidor para cada broker
generate_server_cert() {
    local broker_id=$1
    local broker_name=$2
    local broker_ip=$3
    
    print_step "Generando certificado para ${broker_name}..."
    
    cd "${CERT_DIR}"
    
    # Crear CSR (Certificate Signing Request)
    openssl req -new -out "${broker_id}-csr.pem" -keyout "${broker_id}-key.pem" \
        -config <(echo "
        [req]
        distinguished_name = req_distinguished_name
        req_extensions = v3_req
        
        [req_distinguished_name]
        countryName = Country Name (2 letter code)
        countryName_default = ES
        stateOrProvinceName = State or Province Name
        stateOrProvinceName_default = Madrid
        localityName = Locality Name
        localityName_default = Madrid
        organizationName = Organization Name
        organizationName_default = MQTT Industrial Cluster
        organizationalUnitName = Organizational Unit Name
        organizationalUnitName_default = ${broker_name}
        commonName = Common Name
        commonName_default = ${broker_name}
        emailAddress = Email Address
        emailAddress_default = ${broker_id}@mqtt-industrial.com
        
        [v3_req]
        basicConstraints = CA:FALSE
        keyUsage = nonRepudiation, digitalSignature, keyEncipherment
        extendedKeyUsage = serverAuth, clientAuth
        subjectAltName = @alt_names
        
        [alt_names]
        DNS.1 = ${broker_name}
        DNS.2 = localhost
        DNS.3 = 127.0.0.1
        DNS.4 = ${broker_ip}
        IP.1 = 127.0.0.1
        IP.2 = ${broker_ip}
        ")
    
    # Firmar el certificado
    openssl x509 -req -in "${broker_id}-csr.pem" -CA ca-cert.pem -CAkey ca-key.pem \
        -CAcreateserial -out "${broker_id}-cert.pem" -days ${DAYS_VALID} \
        -extensions v3_req -extfile <(echo "
        [v3_req]
        basicConstraints = CA:FALSE
        keyUsage = nonRepudiation, digitalSignature, keyEncipherment
        extendedKeyUsage = serverAuth, clientAuth
        subjectAltName = @alt_names
        
        [alt_names]
        DNS.1 = ${broker_name}
        DNS.2 = localhost
        DNS.3 = 127.0.0.1
        DNS.4 = ${broker_ip}
        IP.1 = 127.0.0.1
        IP.2 = ${broker_ip}
        ")
    
    # Copiar certificados finales
    cp "${broker_id}-cert.pem" "server-${broker_id}.pem"
    cp "${broker_id}-key.pem" "server-${broker_id}.key"
    
    # Limpiar archivos temporales
    rm -f "${broker_id}-csr.pem" "${broker_id}-key.pem" "${broker_id}-cert.pem"
    
    print_success "Certificado para ${broker_name} generado"
}

# Generar certificados para dispositivos IoT
generate_device_certs() {
    print_step "Generando certificados para dispositivos IoT..."
    
    local device_types=("sensor" "plc" "hmi" "scada" "mobile")
    
    for device_type in "${device_types[@]}"; do
        mkdir -p "${CERT_DIR}/clients/${device_type}"
        
        # Generar varios dispositivos por tipo
        for i in {1..5}; do
            local client_id="${device_type}-${i}"
            
            openssl genrsa -out "${CERT_DIR}/clients/${device_type}/${client_id}-key.pem" 2048
            
            openssl req -new -key "${CERT_DIR}/clients/${device_type}/${client_id}-key.pem" \
                -out "${CERT_DIR}/clients/${device_type}/${client_id}-csr.pem" \
                -subj "/C=ES/ST=Madrid/L=Madrid/O=MQTT Industrial Cluster/OU=${device_type^^}/CN=${client_id}"
            
            openssl x509 -req -in "${CERT_DIR}/clients/${device_type}/${client_id}-csr.pem" \
                -CA "${CA_CERT}" -CAkey ca-key.pem \
                -CAcreateserial -out "${CERT_DIR}/clients/${device_type}/${client_id}-cert.pem" \
                -days ${DAYS_VALID} -extensions v3_req -extfile <(echo "
                [v3_req]
                basicConstraints = CA:FALSE
                keyUsage = nonRepudiation, digitalSignature, keyEncipherment
                extendedKeyUsage = clientAuth
                ")
            
            # Limpiar CSR
            rm -f "${CERT_DIR}/clients/${device_type}/${client_id}-csr.pem"
        done
    done
    
    print_success "Certificados de dispositivos generados"
}

# Generar certificados para aplicaciones
generate_app_certs() {
    print_step "Generando certificados para aplicaciones..."
    
    local apps=("inventory-service" "analytics-service" "dashboard" "mobile-app")
    
    for app in "${apps[@]}"; do
        openssl genrsa -out "${CERT_DIR}/${app}-key.pem" 2048
        
        openssl req -new -key "${CERT_DIR}/${app}-key.pem" \
            -out "${CERT_DIR}/${app}-csr.pem" \
            -subj "/C=ES/ST=Madrid/L=Madrid/O=MQTT Industrial Cluster/OU=Applications/CN=${app}"
        
        openssl x509 -req -in "${CERT_DIR}/${app}-csr.pem" \
            -CA "${CA_CERT}" -CAkey ca-key.pem \
            -CAcreateserial -out "${CERT_DIR}/${app}-cert.pem" \
            -days ${DAYS_VALID} -extensions v3_req -extfile <(echo "
            [v3_req]
            basicConstraints = CA:FALSE
            keyUsage = nonRepudiation, digitalSignature, keyEncipherment
            extendedKeyUsage = clientAuth
            ")
        
        rm -f "${CERT_DIR}/${app}-csr.pem"
    done
    
    print_success "Certificados de aplicaciones generados"
}

# Verificar certificados
verify_certificates() {
    print_step "Verificando certificados generados..."
    
    # Verificar CA
    if openssl verify -CAfile "${CA_CERT}" "${CA_CERT}" &> /dev/null; then
        print_success "CA principal verificado"
    else
        print_error "Error verificando CA principal"
        return 1
    fi
    
    # Verificar certificados de servidores
    for broker_id in 1 2 3; do
        if [ -f "${CERT_DIR}/server-${broker_id}.pem" ]; then
            if openssl verify -CAfile "${CA_CERT}" "${CERT_DIR}/server-${broker_id}.pem" &> /dev/null; then
                print_success "Certificado de servidor broker-${broker_id} verificado"
            else
                print_error "Error verificando certificado de broker-${broker_id}"
            fi
        fi
    done
    
    print_success "Verificación de certificados completada"
}

# Crear archivo de configuración de usuarios
create_users_config() {
    print_step "Creando archivo de configuración de usuarios..."
    
    # Instalar mosquitto_passwd si no está disponible
    if ! command -v mosquitto_passwd &> /dev/null; then
        print_step "Instalando mosquitto-clients..."
        if command -v apt-get &> /dev/null; then
            sudo apt-get update && sudo apt-get install -y mosquitto-clients
        elif command -v yum &> /dev/null; then
            sudo yum install -y mosquitto
        elif command -v brew &> /dev/null; then
            brew install mosquitto
        else
            print_error "No se pudo instalar mosquitto-clients automáticamente"
            return 1
        fi
    fi
    
    # Crear archivo de usuarios con contraseñas hash
    local users_file="${CERT_DIR}/users.conf"
    > "$users_file"
    
    # Usuarios del sistema
    echo "inventory-service:\$6\$rounds=5000\$encrypted_password_here" >> "$users_file"
    echo "analytics-service:\$6\$rounds=5000\$encrypted_password_here" >> "$users_file"
    echo "api-gateway:\$6\$rounds=5000\$encrypted_password_here" >> "$users_file"
    echo "scada-system:\$6\$rounds=5000\$encrypted_password_here" >> "$users_file"
    echo "dashboard:\$6\$rounds=5000\$encrypted_password_here" >> "$users_file"
    
    # Dispositivos IoT (con ID único)
    echo "sensor-001:\$6\$rounds=5000\$encrypted_password_here" >> "$users_file"
    echo "sensor-002:\$6\$rounds=5000\$encrypted_password_here" >> "$users_file"
    echo "plc-001:\$6\$rounds=5000\$encrypted_password_here" >> "$users_file"
    echo "hmi-001:\$6\$rounds=5000\$encrypted_password_here" >> "$users_file"
    echo "mobile-001:\$6\$rounds=5000\$encrypted_password_here" >> "$users_file"
    
    # Generar contraseñas reales usando mosquitto_passwd
    print_step "Generando contraseñas reales..."
    
    local temp_users_file="${CERT_DIR}/users_temp.conf"
    
    # Función para crear usuario con contraseña
    create_user() {
        local username=$1
        local password=$2
        
        # Mosquitto requiere un archivo temporal para cada usuario
        local temp_file=$(mktemp)
        echo "$password" | mosquitto_passwd -c "$temp_file" "$username" 2>/dev/null || \
            echo "$username:$password" > "$temp_file"
        
        cat "$temp_file" >> "$temp_users_file"
        rm -f "$temp_file"
    }
    
    # Crear usuarios con contraseñas por defecto
    create_user "inventory-service" "inventory123"
    create_user "analytics-service" "analytics123"
    create_user "api-gateway" "gateway123"
    create_user "scada-system" "scada123"
    create_user "dashboard" "dashboard123"
    create_user "sensor-001" "sensor001"
    create_user "sensor-002" "sensor002"
    create_user "plc-001" "plc001"
    create_user "hmi-001" "hmi001"
    create_user "mobile-001" "mobile001"
    
    # Mover archivo final
    mv "$temp_users_file" "$users_file"
    
    print_success "Archivo de usuarios creado: ${users_file}"
    print_success "Usuarios creados con contraseñas por defecto"
}

# Mostrar resumen final
show_summary() {
    echo
    echo -e "${BLUE}=================================================${NC}"
    echo -e "${BLUE}              RESUMEN DE CERTIFICADOS${NC}"
    echo -e "${BLUE}=================================================${NC}"
    echo
    
    echo -e "${YELLOW}📁 Directorio de certificados:${NC}"
    echo "   ${CERT_DIR}"
    echo
    
    echo -e "${YELLOW}🔐 Certificate Authority:${NC}"
    echo "   - CA Certificado: ca.pem"
    echo "   - CA Clave: ca-key.pem"
    echo
    
    echo -e "${YELLOW}🏭 Certificados de Servidores:${NC}"
    for i in 1 2 3; do
        if [ -f "${CERT_DIR}/server-${i}.pem" ]; then
            echo "   - Broker-${i}: server-${i}.pem, server-${i}.key"
        fi
    done
    echo
    
    echo -e "${YELLOW}📱 Certificados de Dispositivos:${NC}"
    echo "   - Sensores: clients/sensor/sensor-*.pem"
    echo "   - PLCs: clients/plc/plc-*.pem"
    echo "   - HMIs: clients/hmi/hmi-*.pem"
    echo "   - SCADA: clients/scada/scada-*.pem"
    echo "   - Mobile: clients/mobile/mobile-*.pem"
    echo
    
    echo -e "${YELLOW}💻 Certificados de Aplicaciones:${NC}"
    echo "   - Inventory Service: inventory-service-cert.pem"
    echo "   - Analytics Service: analytics-service-cert.pem"
    echo "   - Dashboard: dashboard-cert.pem"
    echo "   - Mobile App: mobile-app-cert.pem"
    echo
    
    echo -e "${YELLOW}👥 Autenticación:${NC}"
    echo "   - Archivo de usuarios: users.conf"
    echo "   - Control de acceso: acl.conf"
    echo
    
    echo -e "${GREEN}🔑 Contraseñas por defecto:${NC}"
    echo "   inventory-service: inventory123"
    echo "   analytics-service: analytics123"
    echo "   api-gateway: gateway123"
    echo "   scada-system: scada123"
    echo "   dashboard: dashboard123"
    echo "   sensor-001: sensor001"
    echo "   plc-001: plc001"
    echo "   hmi-001: hmi001"
    echo "   mobile-001: mobile001"
    echo
    
    echo -e "${YELLOW}⚠️  IMPORTANTE:${NC}"
    echo "   - Cambiar todas las contraseñas en producción"
    echo "   - Proteger los archivos de claves privadas"
    echo "   - Los certificados tienen validez de ${DAYS_VALID} días"
    echo "   - Mantener backup seguro de la CA"
    echo
}

# Función principal
main() {
    print_header
    
    # Verificar si estamos en el directorio correcto
    if [ ! -f "docker-compose.yml" ]; then
        print_error "Este script debe ejecutarse desde el directorio raíz del proyecto"
        exit 1
    fi
    
    check_dependencies
    create_directories
    generate_ca
    
    # Generar certificados para los 3 brokers
    generate_server_cert "1" "mqtt-broker-1" "172.20.0.10"
    generate_server_cert "2" "mqtt-broker-2" "172.20.0.11"
    generate_server_cert "3" "mqtt-broker-3" "172.20.0.12"
    
    generate_device_certs
    generate_app_certs
    
    verify_certificates
    create_users_config
    
    show_summary
    
    echo -e "${GREEN}🎉 ¡Certificados SSL/TLS generados exitosamente!${NC}"
    echo
}

# Ejecutar script principal
main "$@"
