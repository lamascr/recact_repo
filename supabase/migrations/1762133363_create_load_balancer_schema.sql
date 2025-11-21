-- Migration: create_load_balancer_schema
-- Created at: 1762133363

-- Tabla para configuración de regiones
CREATE TABLE regions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  location TEXT NOT NULL,
  coordinates JSONB,
  timezone TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla para servidores backend
CREATE TABLE backend_servers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  region_id UUID REFERENCES regions(id) ON DELETE CASCADE,
  server_id TEXT NOT NULL,
  url TEXT NOT NULL,
  weight INTEGER DEFAULT 100,
  is_healthy BOOLEAN DEFAULT true,
  response_time INTEGER DEFAULT 100,
  active_connections INTEGER DEFAULT 0,
  last_health_check TIMESTAMP WITH TIME ZONE,
  circuit_breaker_state TEXT DEFAULT 'closed',
  failure_count INTEGER DEFAULT 0,
  last_failure TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(region_id, server_id)
);

-- Tabla para métricas en tiempo real
CREATE TABLE realtime_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  total_requests INTEGER DEFAULT 0,
  active_connections INTEGER DEFAULT 0,
  requests_per_second DECIMAL(10,2) DEFAULT 0,
  avg_response_time DECIMAL(10,2) DEFAULT 0,
  error_rate DECIMAL(5,2) DEFAULT 0,
  healthy_servers INTEGER DEFAULT 0,
  unhealthy_servers INTEGER DEFAULT 0,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla para historial de requests
CREATE TABLE request_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_ip INET,
  region_id UUID REFERENCES regions(id),
  server_id UUID REFERENCES backend_servers(id),
  algorithm_used TEXT,
  response_time INTEGER,
  status_code INTEGER,
  path TEXT,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla para session affinity
CREATE TABLE active_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT NOT NULL UNIQUE,
  client_ip INET NOT NULL,
  region_id UUID REFERENCES regions(id),
  server_id UUID REFERENCES backend_servers(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_accessed TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL
);

-- Tabla para rate limiting
CREATE TABLE rate_limits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  region_id UUID REFERENCES regions(id),
  client_ip INET NOT NULL,
  endpoint TEXT NOT NULL,
  request_count INTEGER DEFAULT 0,
  window_start TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  is_blocked BOOLEAN DEFAULT false,
  block_expires_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(region_id, client_ip, endpoint, window_start)
);

-- Tabla para historial de failover
CREATE TABLE failover_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  region_id UUID REFERENCES regions(id),
  failed_server_id UUID REFERENCES backend_servers(id),
  event_type TEXT NOT NULL,
  status TEXT DEFAULT 'active',
  reason TEXT,
  start_time TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  end_time TIMESTAMP WITH TIME ZONE,
  resolution_time_ms INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para optimización
CREATE INDEX idx_backend_servers_region ON backend_servers(region_id);
CREATE INDEX idx_backend_servers_health ON backend_servers(is_healthy);
CREATE INDEX idx_request_history_timestamp ON request_history(timestamp DESC);
CREATE INDEX idx_request_history_client_ip ON request_history(client_ip);
CREATE INDEX idx_active_sessions_expires ON active_sessions(expires_at);
CREATE INDEX idx_active_sessions_client_ip ON active_sessions(client_ip);
CREATE INDEX idx_rate_limits_region_client ON rate_limits(region_id, client_ip);
CREATE INDEX idx_rate_limits_window ON rate_limits(window_start);
CREATE INDEX idx_failover_events_region ON failover_events(region_id);
CREATE INDEX idx_failover_events_time ON failover_events(start_time DESC);

-- Función para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers para updated_at
CREATE TRIGGER update_regions_updated_at BEFORE UPDATE ON regions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_backend_servers_updated_at BEFORE UPDATE ON backend_servers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_rate_limits_updated_at BEFORE UPDATE ON rate_limits
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insertar datos iniciales
INSERT INTO regions (name, display_name, location, coordinates, timezone) VALUES
('us_east', 'US East', 'Virginia, USA', '{"lat": 37.4316, "lng": -78.6569}', 'America/New_York'),
('us_west', 'US West', 'California, USA', '{"lat": 37.4419, "lng": -122.1430}', 'America/Los_Angeles'),
('europe', 'Europe', 'Frankfurt, Germany', '{"lat": 50.1109, "lng": 8.6821}', 'Europe/Berlin'),
('asia_pacific', 'Asia Pacific', 'Singapore', '{"lat": 1.3521, "lng": 103.8198}', 'Asia/Singapore');

-- Insertar servidores backend
INSERT INTO backend_servers (region_id, server_id, url, weight, response_time, is_healthy) 
SELECT 
  r.id,
  s.server_id,
  s.url,
  s.weight,
  s.response_time,
  s.is_healthy
FROM regions r, (VALUES
  ('us_east', 'us-east-1', 'https://api.example.com/us-east', 100, 120, true),
  ('us_east', 'us-east-2', 'https://backup1.example.com/us-east', 80, 150, true),
  ('us_west', 'us-west-1', 'https://api.example.com/us-west', 90, 130, true),
  ('us_west', 'us-west-2', 'https://backup2.example.com/us-west', 70, 140, true),
  ('europe', 'eu-1', 'https://api.example.com/europe', 85, 180, true),
  ('europe', 'eu-2', 'https://backup3.example.com/europe', 65, 200, true),
  ('asia_pacific', 'asia-1', 'https://api.example.com/asia', 75, 250, true),
  ('asia_pacific', 'asia-2', 'https://backup4.example.com/asia', 55, 280, true)
) AS s(region_name, server_id, url, weight, response_time, is_healthy)
WHERE r.name = s.region_name;;