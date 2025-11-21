#!/bin/bash

# ==============================================================================
# SCRIPT DE CONFIGURACIÓN PRINCIPAL DEL SISTEMA
# Base de Datos Distribuida con Geo-Replication PostgreSQL
# ==============================================================================

set -e  # Exit on any error

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Directorio base del proyecto
BASE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Funciones de utilidad
log() {
    echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')] $1${NC}"
}

warn() {
    echo -e "${YELLOW}[$(date +'%Y-%m-%d %H:%M:%S')] WARNING: $1${NC}"
}

error() {
    echo -e "${RED}[$(date +'%Y-%m-%d %H:%M:%S')] ERROR: $1${NC}"
    exit 1
}

info() {
    echo -e "${BLUE}[$(date +'%Y-%m-%d %H:%M:%S')] INFO: $1${NC}"
}

# Verificar prerrequisitos
check_prerequisites() {
    log "Verificando prerrequisitos..."
    
    # Verificar Docker
    if ! command -v docker &> /dev/null; then
        error "Docker no está instalado. Instalar Docker primero."
    fi
    
    # Verificar Docker Compose
    if ! command -v docker-compose &> /dev/null; then
        error "Docker Compose no está instalado. Instalar Docker Compose primero."
    fi
    
    # Verificar Python 3
    if ! python3 --version &> /dev/null; then
        error "Python 3 no está instalado. Instalar Python 3.9+ primero."
    fi
    
    # Verificar jq
    if ! command -v jq &> /dev/null; then
        warn "jq no está instalado. Instalando jq..."
        sudo apt-get update && sudo apt-get install -y jq
    fi
    
    # Verificar certificados SSL
    if [ ! -f "$BASE_DIR/ssl/database.crt" ]; then
        warn "Certificados SSL no encontrados. Generando certificados autofirmados..."
        generate_ssl_certificates
    fi
    
    log "Prerrequisitos verificados exitosamente."
}

# Generar certificados SSL autofirmados
generate_ssl_certificates() {
    log "Generando certificados SSL autofirmados..."
    
    mkdir -p "$BASE_DIR/ssl"
    
    # Crear certificado y clave privada
    openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
        -keyout "$BASE_DIR/ssl/database.key" \
        -out "$BASE_DIR/ssl/database.crt" \
        -subj "/C=US/ST=State/L=City/O=Organization/CN=distributed-db.local"
    
    chmod 600 "$BASE_DIR/ssl/database.key"
    chmod 644 "$BASE_DIR/ssl/database.crt"
    
    log "Certificados SSL generados en $BASE_DIR/ssl/"
}

# Crear estructura de directorios
create_directory_structure() {
    log "Creando estructura de directorios..."
    
    # Directorios de datos
    mkdir -p "$BASE_DIR/data/{primary,replicas}"
    mkdir -p "$BASE_DIR/data/primary/{pgdata,wal,backup}"
    mkdir -p "$BASE_DIR/data/replicas/{replica-1,replica-2,replica-3,replica-4}"
    
    # Directorios de logs
    mkdir -p "$BASE_DIR/logs/{postgresql,replication,monitoring,backup}"
    
    # Directorios de configuración
    mkdir -p "$BASE_DIR/config/{postgres,replicas,regions}"
    
    # Directorios de scripts
    mkdir -p "$BASE_DIR/scripts/{setup,deploy,maintenance,monitoring,backup}"
    
    # Directorios de backups
    mkdir -p "$BASE_DIR/backups/{full,incremental,wal}"
    
    # Establecer permisos
    chmod -R 755 "$BASE_DIR/data"
    chmod -R 755 "$BASE_DIR/logs"
    chmod -R 750 "$BASE_DIR/config"
    
    log "Estructura de directorios creada."
}

# Generar contraseñas seguras
generate_passwords() {
    log "Generando contraseñas seguras..."
    
    # Cargar o crear archivo de contraseñas
    if [ ! -f "$BASE_DIR/.passwords" ]; then
        # Generar contraseñas usando openssl
        DB_PASSWORD=$(openssl rand -base64 32)
        REPLICA_PASSWORD=$(openssl rand -base64 32)
        REPLICATION_PASSWORD=$(openssl rand -base64 32)
        
        # Guardar en archivo temporal (solo para este proceso)
        cat > "$BASE_DIR/.passwords" << EOF
# Contraseñas generadas automáticamente - $(date)
DB_PASSWORD=$DB_PASSWORD
REPLICA_PASSWORD=$REPLICA_PASSWORD
REPLICATION_PASSWORD=$REPLICATION_PASSWORD
EOF
        
        # Establecer permisos restrictivos
        chmod 600 "$BASE_DIR/.passwords"
        
        warn "Contraseñas generadas y guardadas en $BASE_DIR/.passwords"
        warn "HACER BACKUP DE ESTE ARCHIVO - Es crítico para el sistema!"
    else
        info "Archivo de contraseñas ya existe. Usando contraseñas existentes."
    fi
    
    # Cargar contraseñas
    source "$BASE_DIR/.passwords"
    
    # Guardar en variables de entorno para Docker
    export DB_PASSWORD
    export REPLICA_PASSWORD
    export REPLICATION_PASSWORD
    
    log "Contraseñas configuradas."
}

# Configurar variables de entorno
setup_environment() {
    log "Configurando variables de entorno..."
    
    # Crear archivo .env principal
    cat > "$BASE_DIR/.env" << EOF
# ==============================================================================
# Variables de Entorno - Base de Datos Distribuida
# Generado automáticamente - $(date)
# ==============================================================================

# Configuración General
PROJECT_NAME=distributed_db_geo_replication
COMPOSE_PROJECT_NAME=distributed_db_geo_replication

# Configuración de Base de Datos
DB_PASSWORD=$DB_PASSWORD
REPLICA_PASSWORD=$REPLICA_PASSWORD
REPLICATION_PASSWORD=$REPLICATION_PASSWORD

# Configuración SSL
SSL_CERT_PATH=/etc/ssl/certs/database.crt
SSL_KEY_PATH=/etc/ssl/private/database.key

# Configuración de Red
SUBNET_CIDR=172.20.0.0/16

# Configuración de Logging
LOG_LEVEL=INFO
LOG_RETENTION_DAYS=30

# Configuración de Backup
AWS_ACCESS_KEY_ID=${AWS_ACCESS_KEY_ID:-}
AWS_SECRET_ACCESS_KEY=${AWS_SECRET_ACCESS_KEY:-}
AWS_REGION=${AWS_REGION:-us-east-1}
BACKUP_RETENTION_DAYS=30

# Configuración de Monitoreo
SMTP_SERVER=${SMTP_SERVER:-localhost}
SMTP_PORT=${SMTP_PORT:-587}
SMTP_USERNAME=${SMTP_USERNAME:-}
SMTP_PASSWORD=${SMTP_PASSWORD:-}
SLACK_WEBHOOK_URL=${SLACK_WEBHOOK_URL:-}

# Configuración de Redis
REDIS_PASSWORD=$(openssl rand -base64 16)

# Timezone
TZ=UTC

# Debug
DEBUG=${DEBUG:-false}
EOF
    
    log "Variables de entorno configuradas en $BASE_DIR/.env"
}

# Crear configuraciones de Docker
setup_docker_configurations() {
    log "Configurando Docker Compose..."
    
    # Configuración principal
    cat > "$BASE_DIR/docker-compose.yml" << 'EOF'
version: '3.8'

networks:
  db_network:
    driver: bridge
    ipam:
      config:
        - subnet: 172.20.0.0/16

volumes:
  primary_data:
    driver: local
  replica1_data:
    driver: local
  replica2_data:
    driver: local
  replica3_data:
    driver: local
  replica4_data:
    driver: local
  redis_data:
    driver: local

services:
  # Base de datos primaria
  postgres-primary:
    image: postgres:13
    container_name: postgres-primary
    restart: unless-stopped
    environment:
      POSTGRES_DB: distributed_db
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      PGUSER: postgres
    ports:
      - "5432:5432"
    volumes:
      - primary_data:/var/lib/postgresql/data
      - ./config/postgresql.conf:/etc/postgresql/postgresql.conf
      - ./config/pg_hba.conf:/etc/postgresql/pg_hba.conf
      - ./docker/primary/init.sql:/docker-entrypoint-initdb.d/init.sql
      - ./ssl:/etc/ssl/certs:ro
      - ./logs/postgresql:/var/log/postgresql
    command: postgres -c config_file=/etc/postgresql/postgresql.conf
    networks:
      db_network:
        ipv4_address: 172.20.0.10
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s

  # Réplica US-West
  postgres-replica-us-west:
    image: postgres:13
    container_name: postgres-replica-us-west
    restart: unless-stopped
    environment:
      PGUSER: postgres
      POSTGRES_PASSWORD: ${REPLICA_PASSWORD}
      REPLICA_MODE: slave
      REPLICA_PRIMARY: postgres-primary
      REPLICA_PRIMARY_PORT: 5432
    volumes:
      - replica1_data:/var/lib/postgresql/data
      - ./config/postgresql-replica.conf:/etc/postgresql/postgresql.conf
      - ./docker/replicas/replica_1/init.sql:/docker-entrypoint-initdb.d/init.sql
      - ./ssl:/etc/ssl/certs:ro
      - ./logs/postgresql:/var/log/postgresql
    command: >
      bash -c "
        until pg_basebackup -h postgres-primary -D /var/lib/postgresql/data -U replication -v -P -R -W;
        do
          echo 'Esperando al primario...';
          sleep 5;
        done;
        postgres -c config_file=/etc/postgresql/postgresql.conf
      "
    depends_on:
      - postgres-primary
    networks:
      db_network:
        ipv4_address: 172.20.0.11
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 30s
      timeout: 10s
      retries: 3

  # Réplica EU-West
  postgres-replica-eu-west:
    image: postgres:13
    container_name: postgres-replica-eu-west
    restart: unless-stopped
    environment:
      PGUSER: postgres
      POSTGRES_PASSWORD: ${REPLICA_PASSWORD}
      REPLICA_MODE: slave
      REPLICA_PRIMARY: postgres-primary
      REPLICA_PRIMARY_PORT: 5432
    volumes:
      - replica2_data:/var/lib/postgresql/data
      - ./config/postgresql-replica.conf:/etc/postgresql/postgresql.conf
      - ./docker/replicas/replica_2/init.sql:/docker-entrypoint-initdb.d/init.sql
      - ./ssl:/etc/ssl/certs:ro
      - ./logs/postgresql:/var/log/postgresql
    command: >
      bash -c "
        until pg_basebackup -h postgres-primary -D /var/lib/postgresql/data -U replication -v -P -R -W;
        do
          echo 'Esperando al primario...';
          sleep 5;
        done;
        postgres -c config_file=/etc/postgresql/postgresql.conf
      "
    depends_on:
      - postgres-primary
    networks:
      db_network:
        ipv4_address: 172.20.0.12
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 30s
      timeout: 10s
      retries: 3

  # Réplica AP-Southeast
  postgres-replica-ap-southeast:
    image: postgres:13
    container_name: postgres-replica-ap-southeast
    restart: unless-stopped
    environment:
      PGUSER: postgres
      POSTGRES_PASSWORD: ${REPLICA_PASSWORD}
      REPLICA_MODE: slave
      REPLICA_PRIMARY: postgres-primary
      REPLICA_PRIMARY_PORT: 5432
    volumes:
      - replica3_data:/var/lib/postgresql/data
      - ./config/postgresql-replica.conf:/etc/postgresql/postgresql.conf
      - ./docker/replicas/replica_3/init.sql:/docker-entrypoint-initdb.d/init.sql
      - ./ssl:/etc/ssl/certs:ro
      - ./logs/postgresql:/var/log/postgresql
    command: >
      bash -c "
        until pg_basebackup -h postgres-primary -D /var/lib/postgresql/data -U replication -v -P -R -W;
        do
          echo 'Esperando al primario...';
          sleep 5;
        done;
        postgres -c config_file=/etc/postgresql/postgresql.conf
      "
    depends_on:
      - postgres-primary
    networks:
      db_network:
        ipv4_address: 172.20.0.13
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 30s
      timeout: 10s
      retries: 3

  # Réplica SA-East
  postgres-replica-sa-east:
    image: postgres:13
    container_name: postgres-replica-sa-east
    restart: unless-stopped
    environment:
      PGUSER: postgres
      POSTGRES_PASSWORD: ${REPLICA_PASSWORD}
      REPLICA_MODE: slave
      REPLICA_PRIMARY: postgres-primary
      REPLICA_PRIMARY_PORT: 5432
    volumes:
      - replica4_data:/var/lib/postgresql/data
      - ./config/postgresql-replica.conf:/etc/postgresql/postgresql.conf
      - ./docker/replicas/replica_4/init.sql:/docker-entrypoint-initdb.d/init.sql
      - ./ssl:/etc/ssl/certs:ro
      - ./logs/postgresql:/var/log/postgresql
    command: >
      bash -c "
        until pg_basebackup -h postgres-primary -D /var/lib/postgresql/data -U replication -v -P -R -W;
        do
          echo 'Esperando al primario...';
          sleep 5;
        done;
        postgres -c config_file=/etc/postgresql/postgresql.conf
      "
    depends_on:
      - postgres-primary
    networks:
      db_network:
        ipv4_address: 172.20.0.14
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 30s
      timeout: 10s
      retries: 3

  # Redis para caching
  redis:
    image: redis:6-alpine
    container_name: redis
    restart: unless-stopped
    command: redis-server --requirepass ${REDIS_PASSWORD}
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
      - ./config/redis.conf:/usr/local/etc/redis/redis.conf
    networks:
      db_network:
        ipv4_address: 172.20.0.20
    healthcheck:
      test: ["CMD", "redis-cli", "--raw", "incr", "ping"]
      interval: 30s
      timeout: 3s
      retries: 3

  # Sistema de monitoreo
  monitoring:
    build:
      context: ./docker/monitoring
      dockerfile: Dockerfile
    container_name: monitoring
    restart: unless-stopped
    environment:
      - PYTHONPATH=/app/src
      - DATABASE_HOST=postgres-primary
      - DATABASE_PORT=5432
      - DATABASE_NAME=distributed_db
      - DATABASE_USER=postgres
      - DATABASE_PASSWORD=${DB_PASSWORD}
      - REDIS_HOST=redis
      - REDIS_PORT=6379
      - REDIS_PASSWORD=${REDIS_PASSWORD}
      - MONITORING_INTERVAL=30
      - SLACK_WEBHOOK_URL=${SLACK_WEBHOOK_URL}
      - SMTP_SERVER=${SMTP_SERVER}
      - SMTP_PORT=${SMTP_PORT}
      - SMTP_USERNAME=${SMTP_USERNAME}
      - SMTP_PASSWORD=${SMTP_PASSWORD}
    ports:
      - "8080:8080"  # Dashboard
      - "8081:8081"  # API
    volumes:
      - ./src:/app/src:ro
      - ./logs/monitoring:/app/logs
      - ./config:/app/config:ro
    networks:
      db_network:
        ipv4_address: 172.20.0.30
    depends_on:
      - postgres-primary
      - redis

EOF
    
    log "Docker Compose configurado."
}

# Configurar PostgreSQL principal
setup_postgresql_primary() {
    log "Configurando PostgreSQL principal..."
    
    # Configuración principal
    cat > "$BASE_DIR/config/postgresql.conf" << 'EOF'
# ==============================================================================
# CONFIGURACIÓN POSTGRESQL - NODO PRINCIPAL
# ==============================================================================

# Conexiones
listen_addresses = '*'
port = 5432
max_connections = 200

# Configuración SSL
ssl = on
ssl_cert_file = '/etc/ssl/certs/database.crt'
ssl_key_file = '/etc/ssl/private/database.key'
ssl_ciphers = 'ECDHE+AESGCM:ECDHE+CHACHA20:DHE+AESGCM:DHE+CHACHA20:!aNULL:!MD5:!DSS'
ssl_prefer_server_ciphers = on
ssl_ecdh_curve = 'prime256v1'
ssl_min_protocol_version = 'TLSv1.2'

# Memoria
shared_buffers = 2GB
work_mem = 256MB
maintenance_work_mem = 512MB
effective_cache_size = 6GB

# Configuración de escritura
checkpoint_timeout = 10min
checkpoint_completion_target = 0.9
wal_buffers = 64MB
max_wal_size = 2GB
min_wal_size = 1GB
checkpoint_timeout = 10min
synchronous_commit = remote_apply

# Configuración de replicación
wal_level = logical
max_wal_senders = 10
max_replication_slots = 10
wal_keep_size = 1GB
hot_standby = on
hot_standby_feedback = off

# Configuración de logging
logging_collector = on
log_directory = '/var/log/postgresql'
log_filename = 'postgresql-%Y-%m-%d_%H%M%S.log'
log_rotation_age = 1d
log_rotation_size = 100MB
log_min_messages = info
log_min_error_statement = info
log_connections = on
log_disconnections = on
log_line_prefix = '%t [%p]: [%l-1] user=%u,db=%d,app=%a,client=%h '

# Configuración de performance
random_page_cost = 1.1
effective_io_concurrency = 200
default_statistics_target = 100

# Configuración depg_stat_statements
shared_preload_libraries = 'pg_stat_statements'
pg_stat_statements.track = all
track_activity_query_size = 1024

# Configuración de VACUUM
autovacuum = on
autovacuum_max_workers = 3
autovacuum_naptime = 1min

# Timezone
timezone = 'UTC'
log_timezone = 'UTC'

# LOCALE
lc_messages = 'en_US.utf8'
lc_monetary = 'en_US.utf8'
lc_numeric = 'en_US.utf8'
lc_time = 'en_US.utf8'

# UTF-8
default_text_search_config = 'pg_catalog.english'
EOF
    
    # Configuración pg_hba.conf
    cat > "$BASE_DIR/config/pg_hba.conf" << 'EOF'
# ==============================================================================
# CONFIGURACIÓN DE AUTENTICACIÓN - POSTGRESQL PRINCIPAL
# ==============================================================================

# TYPE  DATABASE        USER            ADDRESS                 METHOD

# "local" is for Unix domain socket connections only
local   all             all                                     trust

# IPv4 local connections:
host    all             all             127.0.0.1/32            scram-sha-256

# IPv6 local connections:
host    all             all             ::1/128                 scram-sha-256

# Allow replication connections from localhost, by a user with the
# replication privilege.
local   replication     all                                     trust
host    replication     all             127.0.0.1/32            scram-sha-256
host    replication     all             ::1/128                 scram-sha-256

# Conexiones desde la red interna (Docker)
host    all             all             172.20.0.0/16           scram-sha-256

# Conexiones de replicación desde las réplicas
host    replication     replication     172.20.0.0/16           scram-sha-256

# Conexiones de replicación externas
host    replication     replication     172.20.1.0/24           scram-sha-256
host    replication     replication     172.20.2.0/24           scram-sha-256
host    replication     replication     172.20.3.0/24           scram-sha-256
host    replication     replication     172.20.4.0/24           scram-sha-256

# Conexiones SSL requeridas para todas las conexiones externas
hostssl all             all             0.0.0.0/0               scram-sha-256
hostssl all             all             ::/0                    scram-sha-256
EOF
    
    # Script de inicialización para nodo principal
    mkdir -p "$BASE_DIR/docker/primary"
    cat > "$BASE_DIR/docker/primary/init.sql" << 'EOF'
-- ==============================================================================
-- SCRIPT DE INICIALIZACIÓN - NODO PRINCIPAL
-- ==============================================================================

-- Crear usuario de replicación
CREATE ROLE replication WITH REPLICATION LOGIN PASSWORD 'replication';

-- Crear extensiones necesarias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_stat_statements";
CREATE EXTENSION IF NOT EXISTS "pg_repack";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Crear base de datos principal
CREATE DATABASE distributed_db WITH OWNER = postgres;

\c distributed_db;

-- Crear esquema principal
CREATE SCHEMA IF NOT EXISTS geo_replication;

-- Tabla de configuración de regiones
CREATE TABLE geo_replication.regions (
    id SERIAL PRIMARY KEY,
    region_name VARCHAR(50) NOT NULL UNIQUE,
    region_code VARCHAR(10) NOT NULL UNIQUE,
    description TEXT,
    is_primary BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insertar regiones por defecto
INSERT INTO geo_replication.regions (region_name, region_code, description, is_primary) VALUES
('US East (N. Virginia)', 'us-east-1', 'Primary region for North America', true),
('US West (Oregon)', 'us-west-2', 'Read replica for West Coast', false),
('Europe West (Ireland)', 'eu-west-1', 'Read replica for Europe', false),
('Asia Pacific (Singapore)', 'ap-southeast-1', 'Read replica for Asia-Pacific', false),
('South America East (São Paulo)', 'sa-east-1', 'Read replica for South America', false);

-- Tabla de metadatos de replicación
CREATE TABLE geo_replication.replication_metadata (
    id SERIAL PRIMARY KEY,
    server_id INTEGER NOT NULL,
    region_name VARCHAR(50) NOT NULL,
    replication_lag_seconds INTEGER DEFAULT 0,
    last_wal_received TIMESTAMP,
    last_wal_replayed TIMESTAMP,
    connection_status VARCHAR(20) DEFAULT 'unknown',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de eventos de auditoría
CREATE TABLE geo_replication.audit_events (
    id SERIAL PRIMARY KEY,
    event_type VARCHAR(50) NOT NULL,
    event_data JSONB,
    server_id INTEGER,
    region_name VARCHAR(50),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    user_name VARCHAR(100),
    ip_address INET
);

-- Tabla de configuración de sharding
CREATE TABLE geo_replication.shard_config (
    id SERIAL PRIMARY KEY,
    table_name VARCHAR(100) NOT NULL,
    shard_id INTEGER NOT NULL,
    primary_region VARCHAR(50) NOT NULL,
    replica_regions TEXT[],
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices para optimizar performance
CREATE INDEX idx_regions_active ON geo_replication.regions(is_active) WHERE is_active = true;
CREATE INDEX idx_replication_metadata_server ON geo_replication.replication_metadata(server_id);
CREATE INDEX idx_replication_metadata_region ON geo_replication.replication_metadata(region_name);
CREATE INDEX idx_audit_events_timestamp ON geo_replication.audit_events(timestamp);
CREATE INDEX idx_audit_events_type ON geo_replication.audit_events(event_type);
CREATE INDEX idx_audit_events_server ON geo_replication.audit_events(server_id);

-- Función para actualizar timestamps automáticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers para updated_at automático
CREATE TRIGGER update_regions_updated_at BEFORE UPDATE ON geo_replication.regions
    FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

CREATE TRIGGER update_replication_metadata_updated_at BEFORE UPDATE ON geo_replication.replication_metadata
    FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

-- Configuración inicial de roles y permisos
GRANT ALL PRIVILEGES ON SCHEMA geo_replication TO postgres;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA geo_replication TO postgres;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA geo_replication TO postgres;

-- Configurarwal_level para replicación lógica
ALTER SYSTEM SET wal_level = 'logical';
ALTER SYSTEM SET max_replication_slots = 10;
ALTER SYSTEM SET max_wal_senders = 10;

-- Recargar configuración
SELECT pg_reload_conf();

-- Log de inicialización
INSERT INTO geo_replication.audit_events (event_type, event_data, region_name, user_name)
VALUES (
    'INITIALIZATION',
    '{"message": "Primary database initialized", "components": ["extensions", "schema", "tables", "indexes", "triggers"]}',
    'us-east-1',
    'system'
);
EOF
    
    log "PostgreSQL principal configurado."
}

# Configurar PostgreSQL réplicas
setup_postgresql_replicas() {
    log "Configurando PostgreSQL réplicas..."
    
    # Configuración común para réplicas
    cat > "$BASE_DIR/config/postgresql-replica.conf" << 'EOF'
# ==============================================================================
# CONFIGURACIÓN POSTGRESQL - RÉPLICAS
# ==============================================================================

# Conexiones
listen_addresses = '*'
port = 5432
max_connections = 100

# Configuración SSL
ssl = on
ssl_cert_file = '/etc/ssl/certs/database.crt'
ssl_key_file = '/etc/ssl/private/database.key'
ssl_ciphers = 'ECDHE+AESGCM:ECDHE+CHACHA20:DHE+AESGCM:DHE+CHACHA20:!aNULL:!MD5:!DSS'
ssl_prefer_server_ciphers = on
ssl_ecdh_curve = 'prime256v1'
ssl_min_protocol_version = 'TLSv1.2'

# Memoria (configuración más conservadora para réplicas)
shared_buffers = 1GB
work_mem = 128MB
maintenance_work_mem = 256MB
effective_cache_size = 3GB

# Configuración de replicación
wal_level = logical
hot_standby = on
hot_standby_feedback = on
max_standby_streaming_delay = 30s
wal_receiver_status_interval = 10s
wal_receiver_timeout = 60s

# Configuración de logging
logging_collector = on
log_directory = '/var/log/postgresql'
log_filename = 'postgresql-%Y-%m-%d_%H%M%S.log'
log_rotation_age = 1d
log_rotation_size = 100MB
log_min_messages = info
log_min_error_statement = info
log_connections = on
log_disconnections = on
log_line_prefix = '%t [%p]: [%l-1] user=%u,db=%d,app=%a,client=%h '

# Configuración de performance
random_page_cost = 1.1
effective_io_concurrency = 200
default_statistics_target = 100

# Timezone
timezone = 'UTC'
log_timezone = 'UTC'

# LOCALE
lc_messages = 'en_US.utf8'
lc_monetary = 'en_US.utf8'
lc_numeric = 'en_US.utf8'
lc_time = 'en_US.utf8'
EOF
    
    # Scripts de inicialización para réplicas
    for i in {1..4}; do
        mkdir -p "$BASE_DIR/docker/replicas/replica_$i"
        cat > "$BASE_DIR/docker/replicas/replica_$i/init.sql" << EOF
-- ==============================================================================
-- SCRIPT DE INICIALIZACIÓN - RÉPLICA $i
-- ==============================================================================

\c distributed_db;

-- Configurar metadata local
INSERT INTO geo_replication.replication_metadata (
    server_id,
    region_name,
    connection_status
) VALUES (
    $i,
    'replica-$i-region',
    'active'
) ON CONFLICT (server_id) DO UPDATE SET
    region_name = EXCLUDED.region_name,
    updated_at = CURRENT_TIMESTAMP;

-- Log de inicialización de réplica
INSERT INTO geo_replication.audit_events (event_type, event_data, server_id, region_name, user_name)
VALUES (
    'REPLICA_INITIALIZATION',
    '{"message": "Replica $i initialized", "status": "success"}',
    $i,
    'replica-$i-region',
    'system'
);

-- Recargar configuración
SELECT pg_reload_conf();
EOF
    done
    
    log "PostgreSQL réplicas configuradas."
}

# Configurar Redis
setup_redis() {
    log "Configurando Redis..."
    
    cat > "$BASE_DIR/config/redis.conf" << 'EOF'
# ==============================================================================
# CONFIGURACIÓN REDIS - CACHING Y SESIONES
# ==============================================================================

# Configuración básica
port 6379
bind 0.0.0.0
protected-mode no

# Configuración de memoria
maxmemory 1gb
maxmemory-policy allkeys-lru

# Configuración de persistencia
save 900 1
save 300 10
save 60 10000

# Configuración de logging
loglevel notice
logfile ""

# Configuración de conexiones
timeout 300
tcp-keepalive 300

# Configuración de seguridad
requirepass ${REDIS_PASSWORD}

# Configuración específica para base de datos distribuida
appendonly yes
appendfsync everysec
no-appendfsync-on-rewrite no
auto-aof-rewrite-percentage 100
auto-aof-rewrite-min-size 64mb

# Configuración de clusters (preparado para futura expansión)
# cluster-enabled yes
# cluster-config-file nodes-6379.conf
# cluster-node-timeout 15000

# Configuración de慢查询日志
slowlog-log-slower-than 10000
slowlog-max-len 128
EOF
    
    log "Redis configurado."
}

# Instalar dependencias Python
install_python_dependencies() {
    log "Instalando dependencias Python..."
    
    # Crear archivo requirements.txt
    cat > "$BASE_DIR/requirements.txt" << 'EOF'
# Dependencias principales
psycopg2-binary==2.9.5
redis==4.5.4
requests==2.28.2
pyyaml==6.0
jinja2==3.1.2
python-dotenv==0.21.0

# Monitoreo y métricas
prometheus-client==0.16.0
psutil==5.9.4
datadog==0.43.0

# Notificaciones
slack-sdk==3.19.4
email-validator==2.0.0
email-validator==1.3.0

# Utilidades
click==8.1.3
colorama==0.4.6
tqdm==4.64.1
python-dateutil==2.8.2

# Desarrollo y testing
pytest==7.2.1
pytest-asyncio==0.21.0
black==22.12.0
flake8==6.0.0
mypy==0.991
EOF
    
    # Instalar dependencias
    pip3 install -r "$BASE_DIR/requirements.txt"
    
    log "Dependencias Python instaladas."
}

# Generar script de inicio
generate_startup_scripts() {
    log "Generando scripts de inicio..."
    
    # Script de inicio completo
    cat > "$BASE_DIR/start.sh" << 'EOF'
#!/bin/bash

# ==============================================================================
# SCRIPT DE INICIO DEL SISTEMA
# Base de Datos Distribuida con Geo-Replication PostgreSQL
# ==============================================================================

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

log() {
    echo -e "\033[0;32m[$(date +'%Y-%m-%d %H:%M:%S')] $1\033[0m"
}

error() {
    echo -e "\033[0;31m[$(date +'%Y-%m-%d %H:%M:%S')] ERROR: $1\033[0m"
    exit 1
}

log "Iniciando sistema de base de datos distribuida..."

# Cambiar al directorio del proyecto
cd "$SCRIPT_DIR"

# Verificar que existe .env
if [ ! -f ".env" ]; then
    error "Archivo .env no encontrado. Ejecutar ./setup.sh primero."
fi

# Cargar variables de entorno
source .env

# Verificar que Docker está ejecutándose
if ! docker info > /dev/null 2>&1; then
    error "Docker no está ejecutándose."
fi

# Crear y verificar redes
log "Configurando redes Docker..."
docker network create db_network_2>/dev/null || true

# Construir y ejecutar contenedores
log "Construyendo imágenes..."
docker-compose build

log "Iniciando contenedores..."
docker-compose up -d

# Esperar a que los contenedores estén listos
log "Esperando a que los servicios estén listos..."
sleep 30

# Verificar estado de los contenedores
log "Verificando estado de contenedores..."
docker-compose ps

# Verificar conectividad de bases de datos
log "Verificando conectividad..."
for container in postgres-primary postgres-replica-us-west postgres-replica-eu-west postgres-replica-ap-southeast postgres-replica-sa-east redis; do
    if docker exec "$container" pg_isready -U postgres; then
        log "✓ $container está listo"
    else
        error "✗ $container no responde"
    fi
done

# Inicializar monitoreo
log "Iniciando sistema de monitoreo..."
if [ -f "scripts/monitoring/health_check.py" ]; then
    python3 scripts/monitoring/health_check.py --init
fi

log "¡Sistema iniciado exitosamente!"
log ""
log "Servicios disponibles:"
log "  - PostgreSQL Primary: localhost:5432"
log "  - PostgreSQL Replicas: localhost:5433-5436"
log "  - Redis: localhost:6379"
log "  - Dashboard de Monitoreo: http://localhost:8080"
log ""
log "Para ver logs: docker-compose logs -f"
log "Para detener: docker-compose down"
log "Para reiniciar: docker-compose restart"
EOF
    
    chmod +x "$BASE_DIR/start.sh"
    
    # Script de parada
    cat > "$BASE_DIR/stop.sh" << 'EOF'
#!/bin/bash

# ==============================================================================
# SCRIPT DE PARADA DEL SISTEMA
# Base de Datos Distribuida con Geo-Replication PostgreSQL
# ==============================================================================

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

log() {
    echo -e "\033[0;32m[$(date +'%Y-%m-%d %H:%M:%S')] $1\033[0m"
}

log "Deteniendo sistema de base de datos distribuida..."

# Cambiar al directorio del proyecto
cd "$SCRIPT_DIR"

# Parar contenedores
log "Parando contenedores..."
docker-compose down

# Limpiar redes huérfanas
log "Limpiando redes..."
docker network prune -f

log "Sistema detenido."
EOF
    
    chmod +x "$BASE_DIR/stop.sh"
    
    # Script de estado
    cat > "$BASE_DIR/status.sh" << 'EOF'
#!/bin/bash

# ==============================================================================
# SCRIPT DE VERIFICACIÓN DE ESTADO
# Base de Datos Distribuida con Geo-Replication PostgreSQL
# ==============================================================================

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

log() {
    echo -e "\033[0;32m[$(date +'%Y-%m-%d %H:%M:%S')] $1\033[0m"
}

log "Verificando estado del sistema..."

# Cambiar al directorio del proyecto
cd "$SCRIPT_DIR"

# Estado de contenedores
log "Estado de contenedores:"
docker-compose ps

# Verificar conectividad
log ""
log "Verificando conectividad de bases de datos..."
for container in postgres-primary postgres-replica-us-west postgres-replica-eu-west postgres-replica-ap-southeast postgres-replica-sa-east; do
    if docker exec "$container" pg_isready -U postgres > /dev/null 2>&1; then
        log "✓ $container - OK"
    else
        log "✗ $container - FAIL"
    fi
done

# Verificar Redis
log ""
log "Verificando Redis..."
if docker exec redis redis-cli --raw ping > /dev/null 2>&1; then
    log "✓ Redis - OK"
else
    log "✗ Redis - FAIL"
fi

# Ejecutar health check si está disponible
if [ -f "scripts/monitoring/health_check.py" ]; then
    log ""
    log "Ejecutando health check completo..."
    python3 scripts/monitoring/health_check.py --full
fi
EOF
    
    chmod +x "$BASE_DIR/status.sh"
    
    log "Scripts de inicio generados."
}

# Función principal
main() {
    log "========================================"
    log "  INICIANDO SETUP DEL SISTEMA"
    log "  Base de Datos Distribuida con Geo-Replication"
    log "========================================"
    
    check_prerequisites
    create_directory_structure
    generate_passwords
    setup_environment
    setup_docker_configurations
    setup_postgresql_primary
    setup_postgresql_replicas
    setup_redis
    install_python_dependencies
    generate_startup_scripts
    
    log ""
    log "========================================"
    log "  SETUP COMPLETADO EXITOSAMENTE"
    log "========================================"
    log ""
    log "Próximos pasos:"
    log "  1. Revisar variables de entorno en .env"
    log "  2. Configurar SSL si es necesario"
    log "  3. Ejecutar: ./start.sh"
    log "  4. Verificar: ./status.sh"
    log ""
    log "Archivos importantes:"
    log "  - docker-compose.yml: Configuración de contenedores"
    log "  - config/database.yml: Configuración de la base de datos"
    log "  - config/regions.yml: Configuración de regiones"
    log "  - start.sh: Script de inicio"
    log "  - status.sh: Script de verificación"
    log ""
    log "¡Setup completado! El sistema está listo para usar."
}

# Ejecutar función principal
main "$@"