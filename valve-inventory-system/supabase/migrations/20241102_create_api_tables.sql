-- Migración para tablas de API REST empresarial
-- Creado: 2024-11-02

-- Tabla de endpoints de API
CREATE TABLE IF NOT EXISTS api_endpoints (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    path VARCHAR(500) NOT NULL,
    method VARCHAR(10) NOT NULL,
    description TEXT,
    category VARCHAR(100) NOT NULL,
    auth_required BOOLEAN DEFAULT true,
    rate_limit_per_hour INTEGER DEFAULT 1000,
    parameters JSONB,
    response_schema JSONB,
    version VARCHAR(20) DEFAULT 'v1',
    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para api_endpoints
CREATE INDEX IF NOT EXISTS idx_api_endpoints_path ON api_endpoints(path);
CREATE INDEX IF NOT EXISTS idx_api_endpoints_category ON api_endpoints(category);
CREATE INDEX IF NOT EXISTS idx_api_endpoints_status ON api_endpoints(status);

-- Tabla de API Keys
CREATE TABLE IF NOT EXISTS api_keys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    key_hash VARCHAR(255) UNIQUE NOT NULL,
    secret_hash VARCHAR(255),
    permissions JSONB NOT NULL DEFAULT '[]',
    rate_limit_per_hour INTEGER DEFAULT 1000,
    rate_limit_per_day INTEGER DEFAULT 10000,
    expires_at TIMESTAMPTZ,
    ip_whitelist JSONB DEFAULT '[]',
    environment VARCHAR(20) DEFAULT 'production',
    status VARCHAR(20) DEFAULT 'active',
    last_used_at TIMESTAMPTZ,
    usage_count INTEGER DEFAULT 0,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para api_keys
CREATE INDEX IF NOT EXISTS idx_api_keys_key_hash ON api_keys(key_hash);
CREATE INDEX IF NOT EXISTS idx_api_keys_status ON api_keys(status);
CREATE INDEX IF NOT EXISTS idx_api_keys_expires_at ON api_keys(expires_at);
CREATE INDEX IF NOT EXISTS idx_api_keys_environment ON api_keys(environment);

-- Tabla de suscripciones de webhooks
CREATE TABLE IF NOT EXISTS webhook_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    url TEXT NOT NULL,
    events JSONB NOT NULL DEFAULT '[]',
    secret_hash VARCHAR(255) NOT NULL,
    status VARCHAR(20) DEFAULT 'active',
    retry_count INTEGER DEFAULT 0,
    max_retries INTEGER DEFAULT 3,
    timeout_seconds INTEGER DEFAULT 30,
    last_triggered_at TIMESTAMPTZ,
    last_success_at TIMESTAMPTZ,
    failure_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para webhook_subscriptions
CREATE INDEX IF NOT EXISTS idx_webhook_subscriptions_status ON webhook_subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_webhook_subscriptions_url ON webhook_subscriptions(url);

-- Tabla de conexiones ERP
CREATE TABLE IF NOT EXISTS erp_connections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL, -- sap, oracle, dynamics365, generic
    status VARCHAR(20) DEFAULT 'disconnected',
    configuration JSONB NOT NULL,
    credentials_encrypted TEXT,
    last_sync_at TIMESTAMPTZ,
    next_sync_scheduled TIMESTAMPTZ,
    sync_frequency_minutes INTEGER DEFAULT 60,
    sync_direction VARCHAR(20) DEFAULT 'bidirectional', -- inbound, outbound, bidirectional
    conflict_resolution_strategy VARCHAR(50) DEFAULT 'timestamp',
    health_check_url TEXT,
    health_status VARCHAR(20) DEFAULT 'unknown',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para erp_connections
CREATE INDEX IF NOT EXISTS idx_erp_connections_type ON erp_connections(type);
CREATE INDEX IF NOT EXISTS idx_erp_connections_status ON erp_connections(status);

-- Tabla de logs de uso de API
CREATE TABLE IF NOT EXISTS api_usage_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    api_key_id UUID REFERENCES api_keys(id),
    endpoint VARCHAR(500) NOT NULL,
    method VARCHAR(10) NOT NULL,
    status_code INTEGER,
    response_time_ms INTEGER,
    request_size_bytes INTEGER,
    response_size_bytes INTEGER,
    client_ip INET,
    user_agent TEXT,
    error_message TEXT,
    rate_limit_exceeded BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para api_usage_logs
CREATE INDEX IF NOT EXISTS idx_api_usage_logs_api_key ON api_usage_logs(api_key_id);
CREATE INDEX IF NOT EXISTS idx_api_usage_logs_created_at ON api_usage_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_api_usage_logs_endpoint ON api_usage_logs(endpoint);
CREATE INDEX IF NOT EXISTS idx_api_usage_logs_status_code ON api_usage_logs(status_code);
CREATE INDEX IF NOT EXISTS idx_api_usage_logs_client_ip ON api_usage_logs(client_ip);

-- Particionado por fecha para api_usage_logs (mejor rendimiento)
CREATE INDEX IF NOT EXISTS idx_api_usage_logs_date ON api_usage_logs(created_at) WHERE created_at >= '2024-01-01';

-- Tabla de versiones de SDK
CREATE TABLE IF NOT EXISTS sdk_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    language VARCHAR(50) NOT NULL, -- javascript, python, java, swift, csharp, php
    version VARCHAR(50) NOT NULL,
    download_url TEXT NOT NULL,
    documentation_url TEXT,
    compatibility_notes TEXT,
    downloads_count INTEGER DEFAULT 0,
    status VARCHAR(20) DEFAULT 'active',
    released_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para sdk_versions
CREATE INDEX IF NOT EXISTS idx_sdk_versions_language ON sdk_versions(language);
CREATE INDEX IF NOT EXISTS idx_sdk_versions_status ON sdk_versions(status);

-- Tabla de templates de integración
CREATE TABLE IF NOT EXISTS integration_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(100) NOT NULL,
    target_system VARCHAR(100) NOT NULL,
    template_data JSONB NOT NULL,
    configuration_schema JSONB,
    example_config JSONB,
    downloads_count INTEGER DEFAULT 0,
    rating DECIMAL(2,1) DEFAULT 0.0,
    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para integration_templates
CREATE INDEX IF NOT EXISTS idx_integration_templates_category ON integration_templates(category);
CREATE INDEX IF NOT EXISTS idx_integration_templates_target_system ON integration_templates(target_system);
CREATE INDEX IF NOT EXISTS idx_integration_templates_status ON integration_templates(status);

-- Tabla de rate limits
CREATE TABLE IF NOT EXISTS api_rate_limits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    identifier VARCHAR(255) NOT NULL, -- API key ID o patrón de IP
    limit_type VARCHAR(50) NOT NULL, -- per_hour, per_day, per_month, per_minute
    limit_value INTEGER NOT NULL,
    window_seconds INTEGER NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ
);

-- Índices para api_rate_limits
CREATE INDEX IF NOT EXISTS idx_api_rate_limits_identifier ON api_rate_limits(identifier);
CREATE INDEX IF NOT EXISTS idx_api_rate_limits_type ON api_rate_limits(limit_type);

-- Tabla de OAuth clients
CREATE TABLE IF NOT EXISTS oauth_clients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id VARCHAR(255) UNIQUE NOT NULL,
    client_secret_hash VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    redirect_uris JSONB NOT NULL DEFAULT '[]',
    grant_types JSONB NOT NULL DEFAULT '["authorization_code"]',
    scopes JSONB NOT NULL DEFAULT '[]',
    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para oauth_clients
CREATE INDEX IF NOT EXISTS idx_oauth_clients_client_id ON oauth_clients(client_id);
CREATE INDEX IF NOT EXISTS idx_oauth_clients_status ON oauth_clients(status);

-- Tabla de OAuth authorization codes
CREATE TABLE IF NOT EXISTS oauth_authorization_codes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(255) UNIQUE NOT NULL,
    client_id VARCHAR(255) NOT NULL,
    user_id UUID REFERENCES auth.users(id),
    redirect_uri TEXT NOT NULL,
    scope TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para oauth_authorization_codes
CREATE INDEX IF NOT EXISTS idx_oauth_auth_codes_code ON oauth_authorization_codes(code);
CREATE INDEX IF NOT EXISTS idx_oauth_auth_codes_expires_at ON oauth_authorization_codes(expires_at);

-- Tabla de OAuth tokens
CREATE TABLE IF NOT EXISTS oauth_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    access_token_hash VARCHAR(255) UNIQUE NOT NULL,
    refresh_token_hash VARCHAR(255),
    client_id VARCHAR(255) NOT NULL,
    user_id UUID REFERENCES auth.users(id),
    scope TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para oauth_tokens
CREATE INDEX IF NOT EXISTS idx_oauth_tokens_access_token ON oauth_tokens(access_token_hash);
CREATE INDEX IF NOT EXISTS idx_oauth_tokens_refresh_token ON oauth_tokens(refresh_token_hash);
CREATE INDEX IF NOT EXISTS idx_oauth_tokens_expires_at ON oauth_tokens(expires_at);

-- Tabla de logs de webhooks
CREATE TABLE IF NOT EXISTS webhook_delivery_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subscription_id UUID REFERENCES webhook_subscriptions(id),
    webhook_id VARCHAR(255) NOT NULL,
    event_type VARCHAR(100) NOT NULL,
    payload_size_bytes INTEGER,
    response_status_code INTEGER,
    response_time_ms INTEGER,
    error_message TEXT,
    retry_attempt INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para webhook_delivery_logs
CREATE INDEX IF NOT EXISTS idx_webhook_logs_subscription ON webhook_delivery_logs(subscription_id);
CREATE INDEX IF NOT EXISTS idx_webhook_logs_created_at ON webhook_delivery_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_webhook_logs_event_type ON webhook_delivery_logs(event_type);

-- Tabla de logs de sincronización ERP
CREATE TABLE IF NOT EXISTS erp_sync_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    connection_id UUID REFERENCES erp_connections(id),
    sync_type VARCHAR(50) NOT NULL, -- full, incremental, delta
    entity_type VARCHAR(100) NOT NULL, -- products, inventory, orders, suppliers
    status VARCHAR(20) NOT NULL, -- running, completed, failed, cancelled
    records_processed INTEGER DEFAULT 0,
    records_created INTEGER DEFAULT 0,
    records_updated INTEGER DEFAULT 0,
    records_failed INTEGER DEFAULT 0,
    error_details JSONB,
    started_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    duration_seconds INTEGER
);

-- Índices para erp_sync_logs
CREATE INDEX IF NOT EXISTS idx_erp_sync_logs_connection ON erp_sync_logs(connection_id);
CREATE INDEX IF NOT EXISTS idx_erp_sync_logs_started_at ON erp_sync_logs(started_at);
CREATE INDEX IF NOT EXISTS idx_erp_sync_logs_status ON erp_sync_logs(status);

-- Tabla de configuración de rate limiting por ventana
CREATE TABLE IF NOT EXISTS rate_limit_windows (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    window_key VARCHAR(255) NOT NULL,
    api_key_id UUID REFERENCES api_keys(id),
    window_start TIMESTAMPTZ NOT NULL,
    window_end TIMESTAMPTZ NOT NULL,
    request_count INTEGER DEFAULT 0,
    last_request_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(window_key, api_key_id)
);

-- Índices para rate_limit_windows
CREATE INDEX IF NOT EXISTS idx_rate_limit_windows_key ON rate_limit_windows(window_key);
CREATE INDEX IF NOT EXISTS idx_rate_limit_windows_api_key ON rate_limit_windows(api_key_id);
CREATE INDEX IF NOT EXISTS idx_rate_limit_windows_window ON rate_limit_windows(window_start, window_end);

-- Tabla de métricas de rendimiento de API
CREATE TABLE IF NOT EXISTS api_performance_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    metric_type VARCHAR(50) NOT NULL, -- response_time, throughput, error_rate, uptime
    endpoint VARCHAR(500),
    value DECIMAL(10,4) NOT NULL,
    percentile DECIMAL(3,1), -- para response times: 50.0, 95.0, 99.0
    sample_size INTEGER,
    recorded_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para api_performance_metrics
CREATE INDEX IF NOT EXISTS idx_api_perf_metric_type ON api_performance_metrics(metric_type);
CREATE INDEX IF NOT EXISTS idx_api_perf_recorded_at ON api_performance_metrics(recorded_at);
CREATE INDEX IF NOT EXISTS idx_api_perf_endpoint ON api_performance_metrics(endpoint);

-- Tabla de configuración de API versioning
CREATE TABLE IF NOT EXISTS api_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    version VARCHAR(20) NOT NULL,
    status VARCHAR(20) DEFAULT 'active', -- active, deprecated, sunset
    release_date TIMESTAMPTZ NOT NULL,
    deprecation_date TIMESTAMPTZ,
    sunset_date TIMESTAMPTZ,
    description TEXT,
    breaking_changes JSONB,
    migration_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para api_versions
CREATE INDEX IF NOT EXISTS idx_api_versions_version ON api_versions(version);
CREATE INDEX IF NOT EXISTS idx_api_versions_status ON api_versions(status);

-- Tabla de scopes y permisos
CREATE TABLE IF NOT EXISTS api_scopes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scope VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    resource VARCHAR(255),
    actions JSONB NOT NULL DEFAULT '[]',
    requires_auth BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para api_scopes
CREATE INDEX IF NOT EXISTS idx_api_scopes_resource ON api_scopes(resource);

-- Insertar scopes básicos
INSERT INTO api_scopes (scope, description, resource, actions) VALUES 
('products.read', 'Read access to products', '/api/v1/products', '["GET"]'),
('products.write', 'Write access to products', '/api/v1/products', '["POST", "PUT", "PATCH", "DELETE"]'),
('inventory.read', 'Read access to inventory', '/api/v1/inventory', '["GET"]'),
('inventory.write', 'Write access to inventory', '/api/v1/inventory', '["POST", "PUT", "PATCH"]'),
('orders.read', 'Read access to orders', '/api/v1/orders', '["GET"]'),
('orders.write', 'Write access to orders', '/api/v1/orders', '["POST", "PUT", "PATCH", "DELETE"]'),
('categories.read', 'Read access to categories', '/api/v1/categories', '["GET"]'),
('categories.write', 'Write access to categories', '/api/v1/categories', '["POST", "PUT", "PATCH", "DELETE"]'),
('suppliers.read', 'Read access to suppliers', '/api/v1/suppliers', '["GET"]'),
('suppliers.write', 'Write access to suppliers', '/api/v1/suppliers', '["POST", "PUT", "PATCH", "DELETE"]'),
('analytics.read', 'Read access to analytics', '/api/v1/analytics', '["GET"]'),
('users.read', 'Read access to users', '/api/v1/users', '["GET"]'),
('users.write', 'Write access to users', '/api/v1/users', '["POST", "PUT", "PATCH", "DELETE"]'),
('admin', 'Full administrative access', '*', '["*"]')
ON CONFLICT (scope) DO NOTHING;

-- Insertar endpoints básicos de API
INSERT INTO api_endpoints (name, path, method, description, category) VALUES 
('Get Products', '/api/v1/products', 'GET', 'Retrieve list of products', 'products'),
('Create Product', '/api/v1/products', 'POST', 'Create a new product', 'products'),
('Update Product', '/api/v1/products/{id}', 'PUT', 'Update an existing product', 'products'),
('Delete Product', '/api/v1/products/{id}', 'DELETE', 'Delete a product', 'products'),
('Get Inventory', '/api/v1/inventory', 'GET', 'Retrieve inventory data', 'inventory'),
('Update Inventory', '/api/v1/inventory', 'POST', 'Update inventory levels', 'inventory'),
('Get Orders', '/api/v1/orders', 'GET', 'Retrieve list of orders', 'orders'),
('Create Order', '/api/v1/orders', 'POST', 'Create a new order', 'orders'),
('Update Order', '/api/v1/orders/{id}', 'PUT', 'Update an existing order', 'orders'),
('Get Categories', '/api/v1/categories', 'GET', 'Retrieve list of categories', 'categories'),
('Create Category', '/api/v1/categories', 'POST', 'Create a new category', 'categories'),
('Get Suppliers', '/api/v1/suppliers', 'GET', 'Retrieve list of suppliers', 'suppliers'),
('Create Supplier', '/api/v1/suppliers', 'POST', 'Create a new supplier', 'suppliers'),
('Get Analytics', '/api/v1/analytics', 'GET', 'Retrieve analytics data', 'analytics'),
('Get Users', '/api/v1/users', 'GET', 'Retrieve list of users', 'users'),
('Create User', '/api/v1/users', 'POST', 'Create a new user', 'users')
ON CONFLICT DO NOTHING;

-- Insertar templates de integración ERP
INSERT INTO integration_templates (name, description, category, target_system, template_data) VALUES 
('SAP S/4HANA Integration', 'Complete integration template for SAP S/4HANA via OData', 'ERP', 'SAP', '{
  "connection_type": "odata",
  "authentication": "basic_auth",
  "endpoints": {
    "products": "/sap/opu/odata/sap/API_PRODUCT_SRV/A_Product",
    "inventory": "/sap/opu/odata/sap/API_MATERIAL_STOCK_SRV/A_MatlStkInAcct",
    "orders": "/sap/opu/odata/sap/API_SALES_ORDER_SRV/A_SalesOrder"
  },
  "sync_frequency": "hourly",
  "conflict_resolution": "erp_wins"
}'),
('Oracle E-Business Suite', 'Integration template for Oracle EBS REST API', 'ERP', 'Oracle', '{
  "connection_type": "rest",
  "authentication": "oauth2",
  "endpoints": {
    "products": "/fscmRestApi/resources/latest/products",
    "inventory": "/fscmRestApi/resources/latest/itemQuantities",
    "orders": "/fscmRestApi/resources/latest/salesOrders"
  },
  "sync_frequency": "30_minutes",
  "conflict_resolution": "most_recent"
}'),
('Microsoft Dynamics 365', 'Integration template for Dynamics 365 Web API', 'ERP', 'Dynamics365', '{
  "connection_type": "web_api",
  "authentication": "oauth2",
  "endpoints": {
    "products": "/api/data/v9.2/products",
    "inventory": "/api/data/v9.2/productpricelevels",
    "orders": "/api/data/v9.2/salesorders"
  },
  "sync_frequency": "hourly",
  "conflict_resolution": "api_wins"
}'),
('Generic Database', 'Generic database integration template', 'ERP', 'Generic', '{
  "connection_type": "database",
  "authentication": "connection_string",
  "tables": {
    "products": "products",
    "inventory": "inventory",
    "orders": "orders"
  },
  "sync_frequency": "realtime",
  "conflict_resolution": "timestamp"
}')
ON CONFLICT DO NOTHING;

-- Insertar SDK versions
INSERT INTO sdk_versions (language, version, download_url, documentation_url) VALUES 
('javascript', 'v2.1.0', 'https://cdn.jsdelivr.net/npm/valve-inventory-js@2.1.0/dist/valve-inventory.min.js', 'https://docs.valve-inventory.com/sdk/javascript'),
('python', 'v1.8.3', 'https://pypi.org/packages/valve-inventory-python/1.8.3/', 'https://docs.valve-inventory.com/sdk/python'),
('java', 'v1.5.2', 'https://repo1.maven.org/maven2/com/valveinventory/valve-inventory-java/1.5.2/', 'https://docs.valve-inventory.com/sdk/java'),
('swift', 'v1.4.1', 'https://github.com/valveinventory/valve-inventory-swift/releases/tag/1.4.1', 'https://docs.valve-inventory.com/sdk/swift'),
('csharp', 'v1.6.0', 'https://www.nuget.org/packages/ValveInventory.NET/1.6.0', 'https://docs.valve-inventory.com/sdk/dotnet'),
('php', 'v1.3.5', 'https://packagist.org/packages/valveinventory/valve-inventory-php#1.3.5', 'https://docs.valve-inventory.com/sdk/php')
ON CONFLICT DO NOTHING;

-- Insertar OAuth client básico
INSERT INTO oauth_clients (client_id, client_secret_hash, name, description, redirect_uris, grant_types, scopes) VALUES 
('valve-inventory-client', '$2b$12$hashed_secret_valve_inventory_client', 'Valve Inventory Web App', 'Main web application client', '["https://app.valve-inventory.com/callback"]', '["authorization_code", "refresh_token"]', '["products.read", "inventory.read", "orders.read", "analytics.read"]'),
('mobile-app-client', '$2b$12$hashed_secret_mobile_app_client', 'Mobile App Client', 'iOS and Android mobile application', '["valveinventory://callback"]', '["authorization_code", "refresh_token"]', '["products.read", "inventory.read"]'),
('third-party-client', '$2b$12$hashed_secret_third_party_client', 'Third Party Integration', 'External system integration client', '["https://partner.company.com/callback"]', '["client_credentials"]', '["products.read", "orders.write"]')
ON CONFLICT (client_id) DO NOTHING;

-- Insertar API version básica
INSERT INTO api_versions (version, status, release_date, description) VALUES 
('v1', 'active', '2024-01-01 00:00:00+00', 'Initial API version with basic CRUD operations'),
('v2', 'active', '2024-06-01 00:00:00+00', 'Enhanced API with improved filtering and pagination'),
('v3', 'deprecated', '2024-11-01 00:00:00+00', 'Upcoming version with breaking changes')
ON CONFLICT DO NOTHING;

-- Crear funciones auxiliares para triggers

-- Función para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Aplicar triggers a las tablas que lo requieren
CREATE TRIGGER update_api_endpoints_updated_at BEFORE UPDATE ON api_endpoints FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_api_keys_updated_at BEFORE UPDATE ON api_keys FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_webhook_subscriptions_updated_at BEFORE UPDATE ON webhook_subscriptions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_erp_connections_updated_at BEFORE UPDATE ON erp_connections FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_sdk_versions_updated_at BEFORE UPDATE ON sdk_versions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_integration_templates_updated_at BEFORE UPDATE ON integration_templates FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_oauth_clients_updated_at BEFORE UPDATE ON oauth_clients FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Función para limpiar logs antiguos (ejecutar periódicamente)
CREATE OR REPLACE FUNCTION cleanup_old_logs()
RETURNS void AS $$
BEGIN
    -- Limpiar logs de API más antiguos de 90 días
    DELETE FROM api_usage_logs WHERE created_at < NOW() - INTERVAL '90 days';
    
    -- Limpiar logs de webhooks más antiguos de 60 días
    DELETE FROM webhook_delivery_logs WHERE created_at < NOW() - INTERVAL '60 days';
    
    -- Limpiar tokens OAuth expirados
    DELETE FROM oauth_tokens WHERE expires_at < NOW() - INTERVAL '1 day';
    
    -- Limpiar códigos de autorización expirados
    DELETE FROM oauth_authorization_codes WHERE expires_at < NOW() - INTERVAL '1 hour';
    
    -- Limpiar ventanas de rate limit expiradas
    DELETE FROM rate_limit_windows WHERE window_end < NOW() - INTERVAL '1 day';
END;
$$ language 'plpgsql';

-- Comentario final
COMMENT ON TABLE api_endpoints IS 'Registry of all available API endpoints with metadata';
COMMENT ON TABLE api_keys IS 'API key management with permissions and rate limits';
COMMENT ON TABLE webhook_subscriptions IS 'Webhook endpoint subscriptions and configuration';
COMMENT ON TABLE erp_connections IS 'ERP system connections and synchronization settings';
COMMENT ON TABLE api_usage_logs IS 'Detailed API usage logs for analytics and monitoring';
COMMENT ON TABLE sdk_versions IS 'Available SDK versions across different programming languages';
COMMENT ON TABLE integration_templates IS 'Pre-built integration templates for common systems';
COMMENT ON TABLE api_rate_limits IS 'Rate limiting configuration per client or endpoint';
COMMENT ON TABLE oauth_clients IS 'OAuth 2.0 client applications registry';
COMMENT ON TABLE oauth_authorization_codes IS 'Temporary OAuth 2.0 authorization codes';
COMMENT ON TABLE oauth_tokens IS 'OAuth 2.0 access and refresh tokens';
COMMENT ON TABLE webhook_delivery_logs IS 'Webhook delivery attempts and results logging';
COMMENT ON TABLE erp_sync_logs IS 'ERP synchronization operation logs and metrics';
COMMENT ON TABLE rate_limit_windows IS 'Rate limiting window tracking for performance';
COMMENT ON TABLE api_performance_metrics IS 'Performance metrics aggregation for monitoring';
COMMENT ON TABLE api_versions IS 'API versioning management and deprecation tracking';
COMMENT ON TABLE api_scopes IS 'Available API scopes and permissions definition';