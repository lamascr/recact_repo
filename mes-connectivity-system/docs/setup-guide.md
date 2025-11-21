# Guía de Configuración del Sistema MES

## Tabla de Contenidos
- [Prerrequisitos](#prerrequisitos)
- [Instalación](#instalación)
- [Configuración de Base de Datos](#configuración-de-base-de-datos)
- [Configuración de Integraciones](#configuración-de-integraciones)
- [Configuración de Inventario](#configuración-de-inventario)
- [Configuración de Reportes](#configuración-de-reportes)
- [Configuración de Alertas](#configuración-de-alertas)
- [Configuración de Seguridad](#configuración-de-seguridad)
- [Monitoreo y Logs](#monitoreo-y-logs)
- [Mantenimiento](#mantenimiento)

## Prerrequisitos

### Software Requerido
- Node.js 18+ 
- PostgreSQL 14+
- Redis 6+
- Docker (opcional)
- Git

### Puertos Requeridos
- 3000: Aplicación principal
- 5432: PostgreSQL
- 6379: Redis
- 4840: OPC-UA Server
- 502: Modbus TCP

### Hardware Mínimo
- CPU: 4 cores
- RAM: 8GB
- Almacenamiento: 100GB SSD
- Red: 100Mbps

## Instalación

### 1. Clonar Repositorio
```bash
git clone https://github.com/company/mes-connectivity-system.git
cd mes-connectivity-system
```

### 2. Instalar Dependencias
```bash
npm install
```

### 3. Configurar Variables de Entorno
```bash
cp .env.example .env.local
# Editar .env.local con los valores correctos
```

### 4. Configurar Supabase
```bash
# Instalar Supabase CLI
npm install -g supabase

# Inicializar proyecto
supabase init

# Configurar variables de proyecto
supabase db set-project-ref YOUR_PROJECT_REF
```

### 5. Ejecutar Migraciones
```bash
# Aplicar migraciones de base de datos
supabase db push

# Verificar estructura de BD
supabase db status
```

### 6. Desplegar Edge Functions
```bash
# Desplegar todas las funciones
supabase functions deploy sap-mes-integration
supabase functions deploy siemens-opcenter-integration
supabase functions deploy rockwell-factorytalk-integration
supabase functions deploy mes-realtime-sync
supabase functions deploy inventory-sync-engine
```

### 7. Iniciar Desarrollo
```bash
npm run dev
```

## Configuración de Base de Datos

### 1. Configuración PostgreSQL
```sql
-- Crear usuario para la aplicación
CREATE USER mes_app WITH PASSWORD 'secure_password';

-- Crear base de datos
CREATE DATABASE mes_connectivity;

-- Otorgar permisos
GRANT ALL PRIVILEGES ON DATABASE mes_connectivity TO mes_app;

-- Conectar a la base de datos
\c mes_connectivity;

-- Configurar extensiones
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_stat_statements";
```

### 2. Configuración de Conexión
```bash
# En .env.local
DATABASE_URL=postgresql://mes_app:secure_password@localhost:5432/mes_connectivity
DB_POOL_SIZE=20
DB_TIMEOUT=30000
```

### 3. Configuración Redis
```bash
# Instalar Redis
sudo apt install redis-server

# Configurar Redis para producción
sudo nano /etc/redis/redis.conf

# Configuraciones importantes:
maxmemory 2gb
maxmemory-policy allkeys-lru
save 900 1
save 300 10
save 60 10000
```

### 4. Variables Redis
```bash
# En .env.local
REDIS_URL=redis://localhost:6379
CACHE_TTL=300
CACHE_MAX_ENTRIES=10000
```

## Configuración de Integraciones

### 1. Integración SAP MES

#### Configuración OAuth
```json
{
  "integration_config": {
    "type": "SAP",
    "auth_type": "oauth",
    "endpoint": "https://sap-mysap.company.com/mes/api",
    "configuration": {
      "client_id": "mes_sap_client",
      "client_secret": "your_sap_client_secret",
      "scope": "production.readwrite",
      "token_url": "https://sap-auth.company.com/oauth/token"
    }
  }
}
```

#### Configuración RFC
```json
{
  "integration_config": {
    "type": "SAP",
    "auth_type": "rfc",
    "endpoint": "rfc://sap-server:3300",
    "configuration": {
      "server": "sap-server",
      "system_number": "00",
      "client": "100",
      "user": "mes_user",
      "password": "sap_password",
      "router": "/H/saprouter.company.com/H/"
    }
  }
}
```

#### Variables de Entorno SAP
```bash
SAP_MES_ENDPOINT=https://sap-mysap.company.com/mes/api
SAP_CLIENT_ID=mes_sap_client
SAP_CLIENT_SECRET=your_sap_client_secret
SAP_SCOPE=production.readwrite
SAP_TIMEOUT=30000
```

### 2. Integración Siemens Opcenter

#### Configuración
```json
{
  "integration_config": {
    "type": "Siemens",
    "auth_type": "api_key",
    "endpoint": "https://opcenter.company.com/api/v2",
    "configuration": {
      "api_key": "your_siemens_api_key",
      "tenant_id": "default_tenant",
      "namespace": "urn:siemens:mes"
    }
  }
}
```

#### Variables Siemens
```bash
SIEMENS_OPCENTER_ENDPOINT=https://opcenter.siemens.com/api/v2
SIEMENS_CLIENT_ID=opcenter_client
SIEMENS_CLIENT_SECRET=your_siemens_client_secret
SIEMENS_TENANT_ID=default_tenant
```

### 3. Integración Rockwell FactoryTalk

#### Configuración
```json
{
  "integration_config": {
    "type": "Rockwell",
    "auth_type": "certificate",
    "endpoint": "ftalk://factory.company.com/mes",
    "configuration": {
      "certificate_path": "/certs/rockwell.crt",
      "private_key_path": "/certs/rockwell.key",
      "plant_id": "plant_001"
    }
  }
}
```

#### Variables Rockwell
```bash
ROCKWELL_FACTORYTALK_ENDPOINT=https://factorytalk.rockwell.com/api/v3
ROCKWELL_API_KEY=your_rockwell_api_key
ROCKWELL_SECRET_KEY=your_rockwell_secret_key
ROCKWELL_PLANT_ID=plant_001
```

### 4. Configuración OPC-UA

#### Servidor OPC-UA Local
```json
{
  "integration_config": {
    "type": "Generic",
    "protocol": "opcua",
    "endpoint": "opc.tcp://localhost:4840",
    "configuration": {
      "endpoint_url": "opc.tcp://localhost:4840",
      "security_policy": "None",
      "security_mode": "None",
      "username": "mes_operator",
      "password": "opcua_password"
    }
  }
}
```

#### Variables OPC-UA
```bash
OPCUA_ENDPOINT=opc.tcp://localhost:4840
OPCUA_USERNAME=mes_operator
OPCUA_PASSWORD=your_opcua_password
```

## Configuración de Inventario

### 1. Configuración de Ubicaciones
```sql
-- Insertar ubicaciones de inventario
INSERT INTO inventory_locations (name, description, warehouse, zone) VALUES
('Almacén Principal', 'Almacén central', 'Principal', 'A'),
('Zona Raw Materials', 'Materiales primas', 'Principal', 'B'),
('Área Productos Terminados', 'Productos acabados', 'Principal', 'C'),
('Zona Recepción', 'Recepción de materiales', 'Principal', 'D');
```

### 2. Configuración de Items
```sql
-- Insertar items de inventario
INSERT INTO inventory_items (material_code, material_name, category, unit_of_measure, current_stock, min_stock_level, max_stock_level, reorder_point, location_id) 
VALUES 
('MAT-001', 'Acero Inox 304', 'raw_materials', 'kg', 1000, 100, 2000, 200, (SELECT id FROM inventory_locations WHERE name = 'Zona Raw Materials')),
('MAT-002', 'Plástico ABS', 'raw_materials', 'kg', 500, 50, 1000, 100, (SELECT id FROM inventory_locations WHERE name = 'Zona Raw Materials'));
```

### 3. Configuración de Sincronización
```json
{
  "sync_config": {
    "full_sync_interval": 3600,
    "incremental_sync_interval": 60,
    "batch_size": 1000,
    "retry_attempts": 3,
    "retry_delay": 5000,
    "auto_reconciliation": true,
    "stock_alerts": true
  }
}
```

## Configuración de Reportes

### 1. Configuración de Reportes Automáticos
```json
{
  "report_schedule": {
    "daily_oee_report": {
      "time": "06:00",
      "recipients": ["production@company.com", "manager@company.com"],
      "format": "pdf"
    },
    "weekly_summary": {
      "day": "monday",
      "time": "08:00",
      "recipients": ["management@company.com"],
      "format": "excel"
    },
    "monthly_kpi": {
      "day": 1,
      "time": "09:00",
      "recipients": ["executive@company.com"],
      "format": "pdf"
    }
  }
}
```

### 2. Configuración de Formatos
```json
{
  "report_formats": {
    "pdf": {
      "template": "mes_report_template.pdf",
      "orientation": "landscape",
      "margin": "10mm"
    },
    "excel": {
      "template": "mes_data_template.xlsx",
      "sheets": ["OEE", "Quality", "Inventory"]
    },
    "csv": {
      "delimiter": ",",
      "encoding": "utf-8"
    }
  }
}
```

## Configuración de Alertas

### 1. Configuración de Email
```json
{
  "email_config": {
    "smtp_host": "smtp.company.com",
    "smtp_port": 587,
    "username": "alerts@company.com",
    "password": "email_password",
    "from_address": "MES System <alerts@company.com>",
    "use_tls": true
  }
}
```

### 2. Configuración de Alertas
```json
{
  "alert_rules": {
    "production_down": {
      "condition": "production_line_status == 'stopped' AND duration > 30min",
      "severity": "high",
      "notification_channels": ["email", "slack"],
      "recipients": ["production-team@company.com"]
    },
    "inventory_low": {
      "condition": "current_stock <= reorder_point",
      "severity": "medium",
      "notification_channels": ["email"],
      "recipients": ["warehouse@company.com"]
    },
    "quality_alert": {
      "condition": "quality_rate < 90%",
      "severity": "high",
      "notification_channels": ["email", "sms"],
      "recipients": ["quality@company.com", "production@company.com"]
    }
  }
}
```

### 3. Configuración de Slack
```json
{
  "slack_config": {
    "webhook_url": "https://hooks.slack.com/your-webhook-url",
    "channel": "#mes-alerts",
    "username": "MES Bot",
    "icon_emoji": ":factory:"
  }
}
```

## Configuración de Seguridad

### 1. Configuración JWT
```json
{
  "jwt_config": {
    "secret": "your_jwt_secret_key_32_chars",
    "algorithm": "HS256",
    "expires_in": "24h",
    "issuer": "mes-system",
    "audience": "mes-clients"
  }
}
```

### 2. Configuración de Roles
```json
{
  "roles_config": {
    "admin": {
      "permissions": ["read", "write", "delete", "configure"],
      "description": "Administrador del sistema"
    },
    "supervisor": {
      "permissions": ["read", "write"],
      "description": "Supervisor de producción"
    },
    "operator": {
      "permissions": ["read"],
      "description": "Operador de línea"
    },
    "viewer": {
      "permissions": ["read"],
      "description": "Solo lectura"
    }
  }
}
```

### 3. Configuración de Rate Limiting
```json
{
  "rate_limit_config": {
    "requests_per_hour": 1000,
    "requests_per_minute": 100,
    "burst_limit": 50,
    "block_duration": "1h"
  }
}
```

## Monitoreo y Logs

### 1. Configuración de Logs
```json
{
  "log_config": {
    "level": "info",
    "format": "json",
    "file_path": "./logs/mes-system.log",
    "max_size": "100MB",
    "max_files": 10,
    "console_output": true
  }
}
```

### 2. Configuración de Métricas
```json
{
  "metrics_config": {
    "collection_interval": 60,
    "retention_period": "30d",
    "export_format": "prometheus",
    "export_endpoint": "http://prometheus:9090/metrics"
  }
}
```

### 3. Health Checks
```json
{
  "health_check_config": {
    "interval": 30,
    "timeout": 10,
    "endpoints": [
      {
        "name": "database",
        "url": "postgresql://localhost:5432/mes_connectivity",
        "timeout": 5
      },
      {
        "name": "redis",
        "url": "redis://localhost:6379",
        "timeout": 3
      }
    ]
  }
}
```

## Mantenimiento

### 1. Backup Automático
```bash
#!/bin/bash
# backup.sh

# Configurar backup automático
0 2 * * * /path/to/backup.sh

# Script de backup
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups"
DB_NAME="mes_connectivity"

# Backup de base de datos
pg_dump -h localhost -U mes_app -d $DB_NAME | gzip > $BACKUP_DIR/db_backup_$DATE.sql.gz

# Backup de archivos de configuración
tar -czf $BACKUP_DIR/config_backup_$DATE.tar.gz /etc/mes/

# Limpiar backups antiguos (más de 30 días)
find $BACKUP_DIR -name "*.gz" -mtime +30 -delete
```

### 2. Optimización de Base de Datos
```sql
-- Análisis de estadísticas
ANALYZE;

-- Actualizar índices
REINDEX DATABASE mes_connectivity;

-- Limpiar registros antiguos
DELETE FROM production_metrics WHERE timestamp < NOW() - INTERVAL '1 year';
DELETE FROM sync_logs WHERE started_at < NOW() - INTERVAL '3 months';

-- Optimizar tablas
VACUUM FULL;
```

### 3. Actualización del Sistema
```bash
#!/bin/bash
# update_system.sh

# Parar la aplicación
systemctl stop mes-system

# Backup de la base de datos
pg_dump mes_connectivity > backup_before_update.sql

# Actualizar código
git pull origin main
npm install

# Ejecutar migraciones
supabase db push

# Reiniciar la aplicación
systemctl start mes-system

# Verificar estado
systemctl status mes-system
```

### 4. Monitoreo de Rendimiento
```bash
# Monitoreo de procesos
ps aux | grep node
ps aux | grep postgres

# Monitoreo de memoria
free -h
df -h

# Monitoreo de red
netstat -tulpn | grep :3000

# Logs en tiempo real
tail -f logs/mes-system.log
```

## Solución de Problemas

### Problemas Comunes

#### 1. Error de Conexión a Base de Datos
```bash
# Verificar estado de PostgreSQL
sudo systemctl status postgresql

# Verificar conectividad
psql -h localhost -U mes_app -d mes_connectivity

# Verificar logs
sudo tail -f /var/log/postgresql/postgresql-14-main.log
```

#### 2. Error de Sincronización MES
```bash
# Verificar conectividad de red
ping sap-mysap.company.com

# Verificar Edge Functions
supabase functions list
supabase functions logs sap-mes-integration

# Verificar logs de sincronización
grep "sync" logs/mes-system.log
```

#### 3. Problemas de Performance
```bash
# Verificar uso de recursos
top
htop
iotop

# Optimizar base de datos
psql -d mes_connectivity -c "VACUUM ANALYZE;"

# Reiniciar servicios
sudo systemctl restart mes-system
sudo systemctl restart redis
```

### Contacto de Soporte
- Email: support@company.com
- Documentación: https://docs.company.com/mes
- Issues: https://github.com/company/mes-connectivity-system/issues