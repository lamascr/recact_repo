#!/bin/bash
# Script de inicialización para servidor primario PostgreSQL
# Configuración inicial de usuarios, permisos y extensiones

set -e

echo "Iniciando configuración del servidor primario..."

# Esperar a que PostgreSQL esté listo
echo "Esperando a que PostgreSQL esté disponible..."
until pg_isready -h localhost -p 5432; do
    echo "PostgreSQL no está listo, esperando..."
    sleep 2
done

echo "PostgreSQL está listo, comenzando configuración..."

# Crear usuarios para la aplicación
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
    -- Crear usuario para aplicación
    CREATE USER app_user WITH PASSWORD 'app_password';
    
    -- Crear usuario para monitoreo
    CREATE USER monitoring_user WITH PASSWORD 'monitoring_password';
    
    -- Crear usuario administrador
    CREATE USER admin_user WITH PASSWORD 'admin_password';
    
    -- Crear usuario de replicación
    CREATE USER replicator WITH REPLICATION LOGIN PASSWORD 'replicator_pass';
    
    -- Otorgar permisos
    GRANT ALL PRIVILEGES ON DATABASE distributed_db TO app_user;
    GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO app_user;
    GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO app_user;
    
    -- Permisos para monitoreo (solo lectura)
    GRANT CONNECT ON DATABASE distributed_db TO monitoring_user;
    GRANT USAGE ON SCHEMA public TO monitoring_user;
    GRANT SELECT ON ALL TABLES IN SCHEMA public TO monitoring_user;
    
    -- Permisos para admin
    GRANT ALL PRIVILEGES ON DATABASE distributed_db TO admin_user;
    GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO admin_user;
    GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO admin_user;
    GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public TO admin_user;
    
    -- Habilitar extensiones
    CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
    CREATE EXTENSION IF NOT EXISTS "pg_stat_statements";
    CREATE EXTENSION IF NOT EXISTS "pg_trgm";
    CREATE EXTENSION IF NOT EXISTS "btree_gin";
    CREATE EXTENSION IF NOT EXISTS "btree_gist";
EOSQL

echo "Configuración básica completada"

# Configurar replication slots para réplicas
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
    -- Crear replication slots para cada región
    SELECT pg_create_physical_replication_slot('replica_us_east_slot');
    SELECT pg_create_physical_replication_slot('replica_eu_west_slot');
    SELECT pg_create_physical_replication_slot('replica_asia_pacific_slot');
EOSQL

echo "Replication slots creados"

# Configurar параметры для geo-replication
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
    -- Configurar parámetros para geo-replicación
    ALTER SYSTEM SET wal_level = 'replica';
    ALTER SYSTEM SET max_wal_senders = 10;
    ALTER SYSTEM SET max_replication_slots = 10;
    ALTER SYSTEM SET wal_keep_size = '256MB';
    ALTER SYSTEM SET hot_standby = on;
    ALTER SYSTEM SET synchronous_commit = 'local';
    
    -- Recargar configuración
    SELECT pg_reload_conf();
EOSQL

echo "Configuración de replicación aplicada"

# Crear tabla de ejemplo para testing
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
    -- Crear esquema para la aplicación
    CREATE SCHEMA IF NOT EXISTS app_schema;
    
    -- Crear tablas principales
    CREATE TABLE IF NOT EXISTS app_schema.users (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        username VARCHAR(50) UNIQUE NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        region VARCHAR(10) NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
    
    CREATE TABLE IF NOT EXISTS app_schema.products (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        name VARCHAR(200) NOT NULL,
        description TEXT,
        region VARCHAR(10) NOT NULL,
        price DECIMAL(10,2) NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
    
    -- Crear índices para optimización
    CREATE INDEX IF NOT EXISTS idx_users_region ON app_schema.users(region);
    CREATE INDEX IF NOT EXISTS idx_users_username ON app_schema.users(username);
    CREATE INDEX IF NOT EXISTS idx_products_region ON app_schema.products(region);
    CREATE INDEX IF NOT EXISTS idx_products_price ON app_schema.products(price);
    
    -- Crear funciones de trigger para updated_at
    CREATE OR REPLACE FUNCTION update_updated_at_column()
    RETURNS TRIGGER AS $$
    BEGIN
        NEW.updated_at = NOW();
        RETURN NEW;
    END;
    $$ language 'plpgsql';
    
    -- Crear triggers
    CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON app_schema.users
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    
    CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON app_schema.products
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
EOSQL

echo "Tablas de ejemplo creadas"

# Insertar datos de ejemplo
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
    -- Insertar usuarios de ejemplo por región
    INSERT INTO app_schema.users (username, email, region) VALUES
        ('john_doe_us', 'john.us@example.com', 'US-EAST'),
        ('jane_smith_us', 'jane.us@example.com', 'US-EAST'),
        ('pierre_martin', 'pierre.eu@example.com', 'EU-WEST'),
        ('anna_mueller', 'anna.eu@example.com', 'EU-WEST'),
        ('tanaka_hiroshi', 'tanaka.jp@example.com', 'ASIA-PACIFIC'),
        ('li_wei', 'li.cn@example.com', 'ASIA-PACIFIC')
    ON CONFLICT (username) DO NOTHING;
    
    -- Insertar productos de ejemplo por región
    INSERT INTO app_schema.products (name, description, region, price) VALUES
        ('US Premium Package', 'Premium package for US customers', 'US-EAST', 99.99),
        ('EU Premium Package', 'Premium package for EU customers', 'EU-WEST', 89.99),
        ('APAC Premium Package', 'Premium package for APAC customers', 'ASIA-PACIFIC', 79.99),
        ('Global Basic Plan', 'Basic plan available globally', 'US-EAST', 29.99),
        ('Global Pro Plan', 'Professional plan available globally', 'US-EAST', 59.99)
    ON CONFLICT DO NOTHING;
EOSQL

echo "Datos de ejemplo insertados"

echo "Inicialización del servidor primario completada exitosamente"