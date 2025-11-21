# Documentación Técnica Completa
# Sistema de Base de Datos Distribuida con Geo-Replication PostgreSQL

## Tabla de Contenidos

1. [Arquitectura General](#arquitectura-general)
2. [Componentes del Sistema](#componentes-del-sistema)
3. [Configuración y Despliegue](#configuración-y-despliegue)
4. [Sistema de Replicación](#sistema-de-replicación)
5. [Sharding Automático](#sharding-automático)
6. [Sistema de Monitoreo](#sistema-de-monitoreo)
7. [Resolución de Conflictos](#resolución-de-conflictos)
8. [Backup y Restore](#backup-y-restore)
9. [Optimización de Consultas](#optimización-de-consultas)
10. [Mantenimiento y Operaciones](#mantenimiento-y-operaciones)
11. [Troubleshooting](#troubleshooting)
12. [API Reference](#api-reference)

---

## Arquitectura General

### Visión General

El sistema implementa una arquitectura de base de datos distribuida con replicación geográfica que proporciona:

- **Alta Disponibilidad**: 99.99% de uptime mediante replicación automática
- **Escalabilidad Global**: Distribución de datos en múltiples regiones geográficas
- **Consistencia de Datos**: Replicación síncrona con resolución automática de conflictos
- **Performance Optimizada**: Caching inteligente y optimización de consultas por región
- **Disaster Recovery**: Backups automáticos y point-in-time recovery

### Componentes Principales

```
┌─────────────────────────────────────────────────────────────────┐
│                    SISTEMA DE GEO-REPLICATION                   │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐          │
│  │   US-East   │    │  US-West    │    │  EU-West    │          │
│  │   Primary   │◄──►│ Replica     │◄──►│ Replica     │          │
│  │             │    │             │    │             │          │
│  └─────────────┘    └─────────────┘    └─────────────┘          │
│                                                                 │
│  ┌─────────────┐    ┌─────────────┐                            │
│  │ AP-Southeast│    │  SA-East    │                            │
│  │  Replica    │    │  Replica    │                            │
│  │             │    │             │                            │
│  └─────────────┘    └─────────────┘                            │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                    SHARDING MANAGER                             │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │  Shard 0-3  │  │ Shard 4-7   │  │ Shard 8-11  │              │
│  │             │  │             │  │             │              │
│  └─────────────┘  └─────────────┘  └─────────────┘              │
│                                                                 │
│  ┌─────────────┐  ┌─────────────┐                              │
│  │ Shard 12-15 │  │ Load Balancer│                             │
│  │             │  │             │                              │
│  └─────────────┘  └─────────────┘                              │
├─────────────────────────────────────────────────────────────────┤
│                   QUERY OPTIMIZER                               │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │   Cache     │  │  Pattern    │  │  Regional   │              │
│  │  Manager    │  │ Analyzer    │  │ Optimizer   │              │
│  └─────────────┘  └─────────────┘  └─────────────┘              │
├─────────────────────────────────────────────────────────────────┤
│                    MONITORING SYSTEM                            │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │   Health    │  │ Performance │  │   Alerts    │              │
│  │   Checks    │  │  Metrics    │  │ Manager     │              │
│  └─────────────┘  └─────────────┘  └─────────────┘              │
└─────────────────────────────────────────────────────────────────┘
```

### Flujo de Datos

```
┌─────────────┐
│   Client    │
└──────┬──────┘
       │
       ▼
┌─────────────────────────────────────────────────────────────┐
│                Load Balancer / Router                      │
└──────┬──────────────────┬──────────────────┬────────────────┘
       │                  │                  │
       ▼                  ▼                  ▼
┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐
│ Primary  │◄──►│ Replica  │◄──►│ Replica  │◄──►│ Replica  │
│ US-East  │    │ US-West  │    │ EU-West  │    │ AP-Southe│
└──────────┘    └──────────┘    └──────────┘    └──────────┘
       │                  │                  │           │
       ▼                  ▼                  ▼           ▼
┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐
│   Cache     │  │   Cache     │  │   Cache     │  │   Cache     │
│   Redis     │  │   Redis     │  │   Redis     │  │   Redis     │
└─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘
```

---

## Componentes del Sistema

### 1. PostgreSQL Primary (US-East-1)

**Función**: Nodo principal para escrituras y coordinación de replicación

**Configuración Clave**:
```postgresql
# Configuración optimizada para carga de escritura
shared_buffers = 2GB
work_mem = 256MB
maintenance_work_mem = 512MB
effective_cache_size = 6GB

# Configuración de replicación
wal_level = logical
max_wal_senders = 10
max_replication_slots = 10
synchronous_commit = remote_apply
hot_standby = on

# Configuración SSL
ssl = on
ssl_cert_file = '/etc/ssl/certs/database.crt'
ssl_key_file = '/etc/ssl/private/database.key'
```

**Responsabilidades**:
- Recepción de escrituras desde clientes
- Coordinación de replicación a réplicas
- Gestión de transacciones y consistencia
- Mantenimiento de WAL (Write-Ahead Logs)
- Detección y resolución de conflictos

### 2. PostgreSQL Réplicas

**Regiones**:
- US-West-2 (Oregón)
- EU-West-1 (Irlanda)
- AP-Southeast-1 (Singapur)
- SA-East-1 (São Paulo)

**Configuración**:
```postgresql
# Configuración optimizada para lectura
shared_buffers = 1GB
work_mem = 128MB
maintenance_work_mem = 256MB
effective_cache_size = 3GB

# Configuración de réplica
hot_standby = on
hot_standby_feedback = on
max_standby_streaming_delay = 30s
wal_receiver_status_interval = 10s
```

**Funciones**:
- Servir consultas de lectura
- Load balancing de carga de lectura
- Disaster recovery
- Análisis y reporting
- Procesamiento de queries analíticas

### 3. Redis Cluster

**Configuración por Región**:
- Cache local para consultas frecuentes
- Distribución geográfica de datos cacheados
- TTL optimizado por región
- Estrategias de invalidación inteligente

**Configuración**:
```redis
# Configuración de memoria
maxmemory 1gb
maxmemory-policy allkeys-lru

# Persistencia
save 900 1
save 300 10
save 60 10000

# Seguridad
requirepass ${REDIS_PASSWORD}
```

### 4. Sistema de Sharding

**Estrategias Implementadas**:

1. **Hash Sharding** (Principal)
   - Distribución uniforme de datos
   - Basado en clave primaria
   - 16 shards en total

2. **Range Sharding**
   - Para datos temporales
   - Particionado por fecha
   - Mantenimiento automático

3. **Geographic Sharding**
   - Datos específicos por región
   - Optimización de latencia
   - Compliance regional

**Ejemplo de Configuración**:
```yaml
sharding:
  strategy: "hash"
  total_shards: 16
  replica_factor: 3
  regional_distribution:
    us-east-1: [0, 1, 2, 3]
    us-west-2: [4, 5, 6, 7]
    eu-west-1: [8, 9, 10, 11]
    ap-southeast-1: [12, 13, 14, 15]
```

### 5. Query Optimizer

**Componentes**:

1. **Regional Cache Manager**
   - Cache TTL optimizado por latencia
   - Invalidación inteligente
   - Métricas de efectividad

2. **Pattern Analyzer**
   - Detección de patrones de consulta
   - Análisis de frecuencia
   - Recomendaciones automáticas

3. **Query Router**
   - Routing inteligente por región
   - Load balancing
   - Failover automático

---

## Configuración y Despliegue

### Prerrequisitos

- **Docker** 20.10+
- **Docker Compose** 2.0+
- **Python** 3.9+
- **PostgreSQL** 13+
- **Redis** 6+
- **2GB RAM mínimo** por contenedor
- **10GB almacenamiento** por base de datos

### Despliegue Automático

```bash
# Clonar repositorio
git clone <repository_url>
cd distributed_database_geo_replication

# Configurar entorno
./scripts/setup/setup_system.sh

# Desplegar en desarrollo
./scripts/deploy/deploy.sh development

# Desplegar en staging
./scripts/deploy/deploy.sh staging

# Desplegar en producción
./scripts/deploy/deploy.sh production
```

### Configuración Manual

#### 1. Variables de Entorno

```bash
# .env
DB_PASSWORD=secure_password_here
DB_REPLICA_PASSWORD=replica_password_here
REPLICATION_PASSWORD=replication_password_here
REDIS_PASSWORD=redis_password_here

# Configuración SSL
SSL_CERT_PATH=/path/to/certificate.crt
SSL_KEY_PATH=/path/to/private.key

# Monitoreo
SMTP_SERVER=smtp.company.com
SMTP_USERNAME=alerts@company.com
SMTP_PASSWORD=email_password
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/...

# AWS (para backups)
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
AWS_REGION=us-east-1
```

#### 2. Configuración de PostgreSQL

**PostgreSQL Primary** (`config/postgresql.conf`):
```postgresql
# Conexiones
listen_addresses = '*'
port = 5432
max_connections = 200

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
synchronous_commit = remote_apply

# Replicación
wal_level = logical
max_wal_senders = 10
max_replication_slots = 10
hot_standby = on

# SSL
ssl = on
ssl_cert_file = '/etc/ssl/certs/database.crt'
ssl_key_file = '/etc/ssl/private/database.key'

# Logging
logging_collector = on
log_directory = '/var/log/postgresql'
log_min_messages = info
log_connections = on
log_disconnections = on
log_line_prefix = '%t [%p]: [%l-1] user=%u,db=%d,app=%a,client=%h '

# Performance tuning
random_page_cost = 1.1
effective_io_concurrency = 200
default_statistics_target = 100

# Extensiones
shared_preload_libraries = 'pg_stat_statements'
pg_stat_statements.track = all
```

**PostgreSQL Réplicas** (`config/postgresql-replica.conf`):
```postgresql
# Configuración básica (similar al primary)
listen_addresses = '*'
port = 5432
max_connections = 100

# Memoria (más conservadora)
shared_buffers = 1GB
work_mem = 128MB
maintenance_work_mem = 256MB
effective_cache_size = 3GB

# Configuración de réplica
wal_level = logical
hot_standby = on
hot_standby_feedback = on
max_standby_streaming_delay = 30s
wal_receiver_status_interval = 10s

# SSL (igual que primary)
ssl = on
ssl_cert_file = '/etc/ssl/certs/database.crt'
ssl_key_file = '/etc/ssl/private/database.key'
```

#### 3. Configuración de Redis

```redis
# Redis configuration for distributed cache
port 6379
bind 0.0.0.0
protected-mode no

# Memory management
maxmemory 1gb
maxmemory-policy allkeys-lru

# Persistence
save 900 1
save 300 10
save 60 10000
appendonly yes
appendfsync everysec

# Performance
timeout 300
tcp-keepalive 300
```

### Docker Compose

```yaml
version: '3.8'

networks:
  db_network:
    driver: bridge
    ipam:
      config:
        - subnet: 172.20.0.0/16

volumes:
  primary_data:
  replica1_data:
  replica2_data:
  replica3_data:
  replica4_data:
  redis_data:

services:
  postgres-primary:
    image: postgres:13
    environment:
      POSTGRES_DB: distributed_db
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    ports:
      - "5432:5432"
    volumes:
      - primary_data:/var/lib/postgresql/data
      - ./config/postgresql.conf:/etc/postgresql/postgresql.conf
      - ./config/pg_hba.conf:/etc/postgresql/pg_hba.conf
      - ./ssl:/etc/ssl/certs:ro
    command: postgres -c config_file=/etc/postgresql/postgresql.conf
    networks:
      db_network:
        ipv4_address: 172.20.0.10
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 30s
      timeout: 10s
      retries: 3

  postgres-replica-us-west:
    image: postgres:13
    environment:
      PGUSER: postgres
      POSTGRES_PASSWORD: ${REPLICA_PASSWORD}
    depends_on:
      - postgres-primary
    volumes:
      - replica1_data:/var/lib/postgresql/data
      - ./config/postgresql-replica.conf:/etc/postgresql/postgresql.conf
      - ./ssl:/etc/ssl/certs:ro
    networks:
      db_network:
        ipv4_address: 172.20.0.11
    command: >
      bash -c "
        until pg_basebackup -h postgres-primary -D /var/lib/postgresql/data -U replication -v -P -R -W;
        do
          echo 'Esperando al primario...';
          sleep 5;
        done;
        postgres -c config_file=/etc/postgresql/postgresql.conf
      "

  redis:
    image: redis:6-alpine
    command: redis-server --requirepass ${REDIS_PASSWORD}
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    networks:
      db_network:
        ipv4_address: 172.20.0.20

  monitoring:
    build:
      context: ./docker/monitoring
      dockerfile: Dockerfile
    environment:
      - DATABASE_HOST=postgres-primary
      - DATABASE_PORT=5432
      - DATABASE_NAME=distributed_db
      - DATABASE_USER=postgres
      - DATABASE_PASSWORD=${DB_PASSWORD}
      - REDIS_HOST=redis
      - REDIS_PORT=6379
      - REDIS_PASSWORD=${REDIS_PASSWORD}
    ports:
      - "8080:8080"
    depends_on:
      - postgres-primary
      - redis
    networks:
      db_network:
        ipv4_address: 172.20.0.30
```

---

## Sistema de Replicación

### Configuración de Replicación

#### 1. En el Primary

```sql
-- Crear usuario de replicación
CREATE ROLE replication WITH REPLICATION LOGIN PASSWORD 'replication';

-- Configurar slots de replicación
SELECT pg_create_physical_replication_slot('replica_slot_1');
SELECT pg_create_physical_replication_slot('replica_slot_2');
SELECT pg_create_physical_replication_slot('replica_slot_3');
SELECT pg_create_physical_replication_slot('replica_slot_4');

-- Verificar configuración
SELECT * FROM pg_replication_slots;
SELECT * FROM pg_stat_replication;
```

#### 2. En cada Réplica

```sql
-- Configurar réplica
-- En recovery.conf
primary_conninfo = 'host=postgres-primary port=5432 user=replication password=replication_password'
primary_slot_name = 'replica_slot_1'
standby_mode = on
restore_command = 'cp /var/lib/postgresql/wal_archive/%f %p'
```

### Tipos de Replicación

#### 1. Replicación Síncrona

**Ventajas**:
- Consistencia fuerte garantizada
- Datos siempre disponibles en réplicas

**Desventajas**:
- Mayor latencia de escritura
- Dependiente de réplicas activas

**Configuración**:
```sql
-- En el primary
ALTER SYSTEM SET synchronous_commit = 'remote_apply';
ALTER SYSTEM SET synchronous_standby_names = '2';
SELECT pg_reload_conf();
```

#### 2. Replicación Asíncrona

**Ventajas**:
- Menor latencia de escritura
- No afectada por problemas de red

**Desventajas**:
- Posible pérdida de datos en failover
- Replicación lag

**Configuración**:
```sql
-- En el primary
ALTER SYSTEM SET synchronous_commit = 'on';
SELECT pg_reload_conf();
```

### Monitoreo de Replicación

#### 1. Métricas Clave

```sql
-- Ver estado de replicación
SELECT 
    application_name,
    client_addr,
    state,
    sync_state,
    replay_lag,
    write_lag,
    flush_lag
FROM pg_stat_replication;

-- Ver lag de replicación
SELECT 
    EXTRACT(EPOCH FROM (now() - pg_last_xact_replay_timestamp())) as lag_seconds;

-- Ver slots de replicación
SELECT 
    slot_name,
    plugin,
    slot_type,
    active,
    restart_lsn
FROM pg_replication_slots;
```

#### 2. Health Checks

```python
# Health check de replicación
def check_replication_health():
    try:
        # Verificar lag
        lag_query = """
            SELECT EXTRACT(EPOCH FROM (now() - pg_last_xact_replay_timestamp())) as lag_seconds
        """
        
        # Verificar estado de replicación
        status_query = """
            SELECT application_name, state, sync_state, replay_lag
            FROM pg_stat_replication
        """
        
        # Log métricas
        log_replication_metrics(lag_seconds, status)
        
    except Exception as e:
        log_error(f"Replication health check failed: {e}")
        send_alert("replication_health", "critical", str(e))
```

### Failover Automático

#### 1. Detección de Fallos

```python
async def detect_failures():
    health_checks = await run_all_health_checks()
    
    for check in health_checks:
        if check.status == "critical" and check.region == "primary":
            await trigger_failover()
            break
```

#### 2. Promoción de Réplica

```bash
#!/bin/bash
# Promote replica to primary

# Detener replicación
SELECT pg_promote();

# Actualizar conexiones
# (Configurar nuevas conexiones para apuntar a la nueva réplica)
```

---

## Sharding Automático

### Estrategias de Sharding

#### 1. Hash Sharding

```python
class HashShardingStrategy:
    def get_shard_id(self, key_value: Any, total_shards: int) -> int:
        if isinstance(key_value, int):
            return key_value % total_shards
        else:
            hash_value = hashlib.md5(str(key_value).encode()).hexdigest()
            return int(hash_value[:8], 16) % total_shards
```

**Ventajas**:
- Distribución uniforme de datos
- Simple de implementar
- Buen balance de carga

**Desventajas**:
- Difícil rebalancing
- No optimizado para consultas de rango

#### 2. Range Sharding

```python
class RangeShardingStrategy:
    def get_shard_id(self, key_value: Any) -> int:
        if isinstance(key_value, datetime):
            year = key_value.year
            return (year - 2020) % total_shards
        else:
            # Fallback to hash
            return self.hash_shard(key_value)
```

**Ventajas**:
- Optimizado para consultas de rango
- Fácil purga de datos antiguos
- Natural para datos temporales

**Desventajas**:
- Posible skew de datos
- Shards pueden desbalancearse

#### 3. Geographic Sharding

```python
class GeographicShardingStrategy:
    def get_shard_id(self, key_value: Any) -> int:
        if isinstance(key_value, dict) and 'region' in key_value:
            region = key_value['region']
            region_mapping = {
                'us-east-1': 0,
                'us-west-2': 1,
                'eu-west-1': 2,
                'ap-southeast-1': 3,
                'sa-east-1': 4
            }
            return region_mapping.get(region, 0)
        else:
            return 0
```

**Ventajas**:
- Minimiza latencia
- Optimizado para compliance
- Reduce tráfico inter-regional

**Desventajas**:
- Posible inconsistencias
- Complejidad de coordinación

### Rebalanceo Automático

#### 1. Detección de Desbalance

```python
def analyze_load_distribution(metrics: List[ShardMetrics]) -> Dict[str, Any]:
    # Calcular scores de carga
    load_scores = {}
    total_records = sum(m.record_count for m in metrics)
    
    for metric in metrics:
        record_score = (metric.record_count / max(total_records, 1)) * 100
        cpu_score = metric.cpu_usage
        memory_score = metric.memory_usage
        
        load_scores[metric.shard_id] = {
            'record_score': record_score,
            'cpu_score': cpu_score,
            'memory_score': memory_score,
            'total_score': (record_score + cpu_score + memory_score) / 3
        }
    
    # Calcular desviación estándar
    total_scores = [score['total_score'] for score in load_scores.values()]
    mean_score = np.mean(total_scores)
    std_score = np.std(total_scores)
    
    return {
        'load_scores': load_scores,
        'mean_score': mean_score,
        'std_score': std_score,
        'needs_rebalancing': std_score > 20
    }
```

#### 2. Plan de Rebalanceo

```python
def create_rebalancing_plan(load_analysis: Dict[str, Any]) -> List[RebalancingJob]:
    overloaded = [sid for sid, score in load_analysis['load_scores'].items() 
                  if score['total_score'] > load_analysis['mean_score'] + 10]
    underloaded = [sid for sid, score in load_analysis['load_scores'].items() 
                   if score['total_score'] < load_analysis['mean_score'] - 10]
    
    jobs = []
    for overloaded_shard in overloaded:
        for underloaded_shard in underloaded:
            if overloaded_shard != underloaded_shard:
                job = RebalancingJob(
                    source_shard=overloaded_shard,
                    target_shard=underloaded_shard,
                    estimated_records=calculate_movable_records(overloaded_shard),
                    estimated_duration=3600  # 1 hour
                )
                jobs.append(job)
    
    return jobs
```

#### 3. Ejecución de Rebalanceo

```python
async def execute_rebalancing_job(job: RebalancingJob):
    # 1. Preparar datos en shard origen
    data_to_move = await extract_data(job.source_shard, job.estimated_records)
    
    # 2. Transferir datos
    await transfer_data(data_to_move, job.target_shard)
    
    # 3. Verificar integridad
    await verify_integrity(job.target_shard, data_to_move)
    
    # 4. Actualizar metadatos
    await update_shard_metadata(job)
    
    # 5. Limpiar datos originales
    await cleanup_source_data(job.source_shard, data_to_move)
```

### Consulta Distribuida

#### 1. Análisis de Query

```python
def analyze_query_distribution(query: str) -> List[int]:
    # Extraer tablas de la query
    tables = extract_tables_from_query(query)
    
    # Determinar shards afectados
    affected_shards = set()
    for table in tables:
        shard_mapping = get_table_shard_mapping(table)
        affected_shards.update(shard_mapping)
    
    return list(affected_shards)
```

#### 2. Planificación de Ejecución

```python
def plan_distributed_execution(shard_ids: List[int], query: str) -> QueryPlan:
    # Analizar complejidad
    complexity = analyze_query_complexity(query)
    
    # Determinar estrategia
    if len(shard_ids) > 3 and complexity < 0.7:
        return QueryPlan(
            execution_strategy="parallel",
            estimated_time=2.0,
            shards_involved=shard_ids
        )
    else:
        return QueryPlan(
            execution_strategy="sequential",
            estimated_time=len(shard_ids) * 1.0,
            shards_involved=shard_ids
        )
```

#### 3. Ejecución Paralela

```python
async def execute_distributed_query(shard_ids: List[int], query: str):
    with ThreadPoolExecutor(max_workers=len(shard_ids)) as executor:
        futures = {
            executor.submit(execute_query_on_shard, shard_id, query): shard_id 
            for shard_id in shard_ids
        }
        
        results = {}
        for future in futures:
            shard_id = futures[future]
            try:
                result = future.result()
                results[f"shard_{shard_id}"] = result
            except Exception as e:
                results[f"shard_{shard_id}"] = {"error": str(e)}
    
    return aggregate_results(results)
```

---

## Sistema de Monitoreo

### Arquitectura de Monitoreo

```
┌─────────────────────────────────────────────────────────────────┐
│                    MONITORING DASHBOARD                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │    Health   │  │ Performance │  │   Alerts    │              │
│  │   Checks    │  │  Metrics    │  │  Manager    │              │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘              │
│         │                │                │                       │
│         ▼                ▼                ▼                       │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │              DATA COLLECTION LAYER                          ││
│  │                                                             ││
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐          ││
│  │  │    DB       │  │   System    │  │   Network   │          ││
│  │  │ Monitoring  │  │   Metrics   │  │   Status    │          ││
│  │  └─────────────┘  └─────────────┘  └─────────────┘          ││
│  └─────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
```

### Health Checks

#### 1. Database Health Checks

```python
class DatabaseHealthCheck:
    async def check_connection(self, region: str) -> HealthCheckResult:
        try:
            db_config = get_database_config(region)
            conn = psycopg2.connect(**db_config)
            
            cursor = conn.cursor()
            cursor.execute("SELECT 1")
            result = cursor.fetchone()
            
            cursor.close()
            conn.close()
            
            return HealthCheckResult(
                component='database',
                region=region,
                status='healthy',
                message='Connection successful',
                timestamp=datetime.utcnow()
            )
            
        except Exception as e:
            return HealthCheckResult(
                component='database',
                region=region,
                status='critical',
                message=f'Connection failed: {str(e)}',
                timestamp=datetime.utcnow()
            )
```

#### 2. Replication Health Checks

```python
async def check_replication_health(region: str) -> HealthCheckResult:
    try:
        lag_query = """
            SELECT EXTRACT(EPOCH FROM (now() - pg_last_xact_replay_timestamp()))
            as lag_seconds
        """
        
        result = await execute_query(region, lag_query)
        lag_seconds = result[0]['lag_seconds']
        
        if lag_seconds < 5:
            return HealthCheckResult(
                component='replication',
                region=region,
                status='healthy',
                message=f'Replication lag: {lag_seconds:.2f}s',
                timestamp=datetime.utcnow()
            )
        else:
            return HealthCheckResult(
                component='replication',
                region=region,
                status='warning',
                message=f'High replication lag: {lag_seconds:.2f}s',
                timestamp=datetime.utcnow()
            )
            
    except Exception as e:
        return HealthCheckResult(
            component='replication',
            region=region,
            status='critical',
            message=f'Replication check failed: {str(e)}',
            timestamp=datetime.utcnow()
        )
```

#### 3. System Resource Checks

```python
async def check_system_resources() -> HealthCheckResult:
    try:
        # CPU usage
        cpu_percent = psutil.cpu_percent(interval=1)
        
        # Memory usage
        memory = psutil.virtual_memory()
        memory_percent = memory.percent
        
        # Disk usage
        disk = psutil.disk_usage('/')
        disk_percent = (disk.used / disk.total) * 100
        
        # Determine overall status
        if cpu_percent > 95 or memory_percent > 95 or disk_percent > 95:
            status = 'critical'
            message = f'High resource usage: CPU {cpu_percent}%, Memory {memory_percent}%, Disk {disk_percent}%'
        elif cpu_percent > 80 or memory_percent > 85 or disk_percent > 80:
            status = 'warning'
            message = f'Elevated resource usage: CPU {cpu_percent}%, Memory {memory_percent}%, Disk {disk_percent}%'
        else:
            status = 'healthy'
            message = f'Resources normal: CPU {cpu_percent}%, Memory {memory_percent}%, Disk {disk_percent}%'
        
        return HealthCheckResult(
            component='system',
            region='local',
            status=status,
            message=message,
            timestamp=datetime.utcnow(),
            details={
                'cpu_percent': cpu_percent,
                'memory_percent': memory_percent,
                'disk_percent': disk_percent
            }
        )
        
    except Exception as e:
        return HealthCheckResult(
            component='system',
            region='local',
            status='critical',
            message=f'System check failed: {str(e)}',
            timestamp=datetime.utcnow()
        )
```

### Métricas de Performance

#### 1. Database Metrics

```python
class DatabaseMetricsCollector:
    async def collect_metrics(self, region: str) -> List[MetricData]:
        metrics = []
        
        # Connection count
        conn_stats = await self.get_connection_stats(region)
        metrics.append(MetricData(
            name='db_connections_total',
            value=conn_stats['total'],
            unit='connections',
            region=region,
            timestamp=datetime.utcnow()
        ))
        
        # Query performance
        query_metrics = await self.get_query_metrics(region)
        metrics.append(MetricData(
            name='db_queries_per_second',
            value=query_metrics['qps'],
            unit='queries/second',
            region=region,
            timestamp=datetime.utcnow()
        ))
        
        # Replication lag
        lag = await self.get_replication_lag(region)
        metrics.append(MetricData(
            name='replication_lag_seconds',
            value=lag,
            unit='seconds',
            region=region,
            timestamp=datetime.utcnow()
        ))
        
        return metrics
```

#### 2. System Metrics

```python
class SystemMetricsCollector:
    def collect_metrics(self, region: str = 'local') -> List[MetricData]:
        metrics = []
        
        # CPU
        cpu_percent = psutil.cpu_percent()
        metrics.append(MetricData(
            name='cpu_usage_percent',
            value=cpu_percent,
            unit='percent',
            region=region,
            timestamp=datetime.utcnow()
        ))
        
        # Memory
        memory = psutil.virtual_memory()
        metrics.append(MetricData(
            name='memory_usage_percent',
            value=memory.percent,
            unit='percent',
            region=region,
            timestamp=datetime.utcnow()
        ))
        
        # Disk I/O
        disk_io = psutil.disk_io_counters()
        if disk_io:
            metrics.append(MetricData(
                name='disk_read_bytes_per_second',
                value=disk_io.read_bytes,
                unit='bytes/second',
                region=region,
                timestamp=datetime.utcnow()
            ))
        
        # Network I/O
        network_io = psutil.net_io_counters()
        if network_io:
            metrics.append(MetricData(
                name='network_bytes_sent_per_second',
                value=network_io.bytes_sent,
                unit='bytes/second',
                region=region,
                timestamp=datetime.utcnow()
            ))
        
        return metrics
```

### Sistema de Alertas

#### 1. Alert Rules

```python
alert_rules = [
    AlertRule(
        name='cpu_high_us_east',
        metric='cpu_usage_percent_us_east_1',
        condition='>',
        threshold=80,
        duration=300,  # 5 minutes
        severity='warning',
        enabled=True,
        notification_channels=['email', 'slack']
    ),
    AlertRule(
        name='replication_lag_high',
        metric='replication_lag_seconds',
        condition='>',
        threshold=30,
        duration=120,  # 2 minutes
        severity='critical',
        enabled=True,
        notification_channels=['email', 'slack', 'webhook']
    )
]
```

#### 2. Alert Manager

```python
class AlertManager:
    def evaluate_alert_rules(self, metrics: List[MetricData]) -> List[Alert]:
        alerts = []
        
        for rule in self.alert_rules:
            matching_metrics = [m for m in metrics if m.name == rule.metric]
            
            for metric in matching_metrics:
                if self._check_condition(metric.value, rule.condition, rule.threshold):
                    alert = Alert(
                        rule_name=rule.name,
                        metric_name=metric.name,
                        current_value=metric.value,
                        threshold=rule.threshold,
                        severity=rule.severity,
                        region=metric.region,
                        timestamp=metric.timestamp,
                        message=f"Metric {metric.name} in {metric.region} is {metric.value} (threshold: {rule.threshold})"
                    )
                    alerts.append(alert)
        
        return alerts
    
    def _check_condition(self, value: float, condition: str, threshold: float) -> bool:
        if condition == '>':
            return value > threshold
        elif condition == '>=':
            return value >= threshold
        elif condition == '<':
            return value < threshold
        elif condition == '<=':
            return value <= threshold
        elif condition == '==':
            return value == threshold
        return False
```

#### 3. Notification Channels

**Email Notifications**:
```python
def send_email_alert(alert: Alert):
    msg = MimeMultipart()
    msg['From'] = email_config['username']
    msg['To'] = ', '.join(email_config['recipients'])
    msg['Subject'] = f"[{alert.severity.upper()}] Alert: {alert.rule_name}"
    
    body = f"""
    Alert Details:
    
    Rule: {alert.rule_name}
    Metric: {alert.metric_name}
    Current Value: {alert.current_value}
    Threshold: {alert.threshold}
    Region: {alert.region}
    Severity: {alert.severity}
    Timestamp: {alert.timestamp}
    
    Message: {alert.message}
    """
    
    msg.attach(MimeText(body, 'plain'))
    
    server = smtplib.SMTP(email_config['smtp_server'], email_config['smtp_port'])
    server.starttls()
    server.login(email_config['username'], email_config['password'])
    server.send_message(msg)
    server.quit()
```

**Slack Notifications**:
```python
def send_slack_alert(alert: Alert):
    payload = {
        "channel": slack_config['channel'],
        "username": "DB Monitoring",
        "text": f"🚨 {alert.severity.upper()} Alert: {alert.rule_name}",
        "attachments": [
            {
                "color": "danger" if alert.severity == "critical" else "warning",
                "fields": [
                    {"title": "Metric", "value": alert.metric_name, "short": True},
                    {"title": "Region", "value": alert.region, "short": True},
                    {"title": "Current Value", "value": str(alert.current_value), "short": True},
                    {"title": "Threshold", "value": str(alert.threshold), "short": True}
                ],
                "text": alert.message
            }
        ]
    }
    
    response = requests.post(slack_config['webhook_url'], json=payload)
    response.raise_for_status()
```

### Dashboard

#### 1. Dashboard API

```python
class MonitoringDashboard:
    async def get_dashboard_data(self) -> Dict[str, Any]:
        # Recolectar datos de todas las regiones
        health_results = await self.coordinator.run_health_checks()
        metrics = await self.coordinator.db_monitor.collect_metrics()
        alerts = list(self.coordinator.alert_manager.active_alerts.values())
        
        # Calcular estadísticas
        total_checks = sum(len(results) for results in health_results.values())
        healthy_checks = sum(
            len([r for r in results if r.status == 'healthy']) 
            for results in health_results.values()
        )
        
        return {
            'system_status': {
                'overall_status': 'healthy' if healthy_checks == total_checks else 'degraded',
                'healthy_checks': healthy_checks,
                'total_checks': total_checks,
                'uptime': self.get_system_uptime()
            },
            'health_checks': health_results,
            'metrics': [asdict(metric) for metric in metrics],
            'active_alerts': [asdict(alert) for alert in alerts],
            'last_updated': datetime.utcnow().isoformat()
        }
```

#### 2. Dashboard HTML

```html
<!DOCTYPE html>
<html>
<head>
    <title>Distributed Database Monitoring</title>
    <meta http-equiv="refresh" content="30">
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; background: #f5f5f5; }
        .container { max-width: 1200px; margin: 0 auto; }
        .header { background: #2c3e50; color: white; padding: 20px; text-align: center; border-radius: 5px; }
        .status-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px; margin: 20px 0; }
        .status-card { background: white; padding: 20px; border-radius: 5px; box-shadow: 0 2px 5px rgba(0,0,0,0.1); }
        .status-healthy { border-left: 5px solid #27ae60; }
        .status-warning { border-left: 5px solid #f39c12; }
        .status-critical { border-left: 5px solid #e74c3c; }
        .summary { background: white; padding: 20px; border-radius: 5px; margin-bottom: 20px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Distributed Database Monitoring Dashboard</h1>
            <p>Real-time monitoring of geo-replication system</p>
        </div>
        
        <div class="summary">
            <h2>System Status</h2>
            <p><span id="system-status"></span></p>
            <p>Last updated: <span id="last-updated"></span></p>
        </div>
        
        <div class="status-grid" id="health-checks">
            <!-- Health check cards will be inserted here -->
        </div>
    </div>
    
    <script>
        async function updateDashboard() {
            try {
                const response = await fetch('/api/dashboard');
                const data = await response.json();
                
                document.getElementById('system-status').textContent = 
                    `${data.system_status.healthy_checks}/${data.system_status.total_checks} Services Healthy`;
                document.getElementById('last-updated').textContent = data.last_updated;
                
                // Update health check cards
                const healthChecksDiv = document.getElementById('health-checks');
                healthChecksDiv.innerHTML = '';
                
                for (const [component, results] of Object.entries(data.health_checks)) {
                    for (const result of results) {
                        const card = createHealthCheckCard(result);
                        healthChecksDiv.appendChild(card);
                    }
                }
            } catch (error) {
                console.error('Error updating dashboard:', error);
            }
        }
        
        function createHealthCheckCard(result) {
            const card = document.createElement('div');
            card.className = `status-card status-${result.status}`;
            
            card.innerHTML = `
                <div class="status-header">
                    ${result.component.title()} - ${result.region}
                    <span style="float: right; font-size: 14px;">${result.status.toUpperCase()}</span>
                </div>
                <div class="status-details">
                    <p><strong>Message:</strong> ${result.message}</p>
                    <p><strong>Response Time:</strong> ${result.response_time.toFixed(3)}s</p>
                    <p><strong>Timestamp:</strong> ${result.timestamp}</p>
                </div>
            `;
            
            return card;
        }
        
        // Update dashboard every 30 seconds
        updateDashboard();
        setInterval(updateDashboard, 30000);
    </script>
</body>
</html>
```

---

## Troubleshooting

### Problemas Comunes y Soluciones

#### 1. Replicación Lag Alto

**Síntomas**:
- Lag de replicación > 30 segundos
- Queries lentas en réplicas
- Dashboard muestra alertas de replicación

**Diagnóstico**:
```sql
-- Verificar estado de replicación
SELECT 
    application_name,
    client_addr,
    state,
    sync_state,
    replay_lag,
    write_lag,
    flush_lag
FROM pg_stat_replication;

-- Verificar actividad del primary
SELECT 
    pid,
    usename,
    application_name,
    client_addr,
    state,
    query
FROM pg_stat_activity
WHERE state != 'idle';
```

**Soluciones**:
```bash
# 1. Verificar recursos del primary
top
iotop
df -h

# 2. Aumentar parámetros de WAL
# En postgresql.conf del primary:
max_wal_size = 4GB
min_wal_size = 2GB
wal_buffers = 128MB

# 3. Restart del primary
sudo systemctl restart postgresql

# 4. Verificar conectividad de red
ping postgres-primary
telnet postgres-primary 5432
```

#### 2. Failover No Funciona

**Síntomas**:
- Primary no disponible
- Réplicas no se promotes automáticamente
- Aplicaciones no pueden conectar

**Diagnóstico**:
```bash
# Verificar estado de contenedores
docker-compose ps

# Verificar logs
docker logs postgres-primary
docker logs postgres-replica-us-west

# Verificar conectividad
docker exec postgres-replica-us-west psql -h postgres-primary -U postgres -c "SELECT 1;"
```

**Soluciones**:
```bash
# 1. Manual failover
# En una de las réplicas:
docker exec postgres-replica-us-west psql -U postgres -c "SELECT pg_promote();"

# 2. Actualizar DNS/load balancer
# Configurar nuevas conexiones para apuntar a la nueva réplica

# 3. Verificar configuración de replicación
# En recovery.conf de otras réplicas:
primary_conninfo = 'host=postgres-replica-us-west port=5432 user=replication'
```

#### 3. Shard Unbalance

**Síntomas**:
- Shards con alta carga de CPU/memoria
- Performance inconsistente entre shards
- Cache hit ratio bajo

**Diagnóstico**:
```python
# Ejecutar análisis de shards
python3 src/sharding/shard_manager.py --metrics

# Ver distribución de datos
SELECT 
    schemaname,
    tablename,
    attname,
    n_distinct,
    correlation
FROM pg_stats
WHERE schemaname = 'public'
ORDER BY tablename, attname;
```

**Soluciones**:
```bash
# 1. Iniciar rebalanceo automático
python3 src/sharding/shard_manager.py --rebalance

# 2. Manual rebalancing
# Editar configuración de sharding y reiniciar

# 3. Optimizar índices por shard
python3 src/query-optimization/query_optimizer.py --optimize-indexes
```

#### 4. Cache Inconsistencias

**Síntomas**:
- Datos obsoletos en cache
- Cache hit ratio muy bajo
- Inconsistencias entre regiones

**Diagnóstico**:
```bash
# Verificar Redis
redis-cli info stats
redis-cli info memory
redis-cli --bigkeys

# Verificar logs de cache
tail -f /var/log/monitoring/system.log | grep -i cache
```

**Soluciones**:
```bash
# 1. Limpiar cache específico
redis-cli FLUSHDB

# 2. Ajustar TTL de cache
# En config/database.yml:
caching:
  regional_cache:
    ttl_multipliers:
      "us-east-1": 1.0
      "us-west-2": 1.2

# 3. Reiniciar sistema de cache
python3 src/monitoring/health_check.py --restart-cache
```

### Herramientas de Diagnóstico

#### 1. Health Check Completo

```bash
#!/bin/bash
# Comprehensive health check script

echo "=== DATABASE HEALTH CHECK ==="

# Check primary database
echo "Checking primary database..."
docker exec postgres-primary pg_isready -U postgres

# Check replica databases
echo "Checking replica databases..."
for replica in postgres-replica-us-west postgres-replica-eu-west postgres-replica-ap-southeast postgres-replica-sa-east; do
    echo "Checking $replica..."
    docker exec $replica pg_isready -U postgres || echo "ERROR: $replica is not ready"
done

# Check Redis
echo "Checking Redis..."
docker exec redis redis-cli ping

# Check replication status
echo "Checking replication status..."
docker exec postgres-primary psql -U postgres -d distributed_db -c "
SELECT 
    application_name,
    state,
    sync_state,
    replay_lag
FROM pg_stat_replication;
"

# Check system resources
echo "Checking system resources..."
docker stats --no-stream

# Check logs for errors
echo "Checking for errors in logs..."
for container in postgres-primary postgres-replica-us-west postgres-replica-eu-west postgres-replica-ap-southeast postgres-replica-sa-east redis monitoring; do
    error_count=$(docker logs $container 2>&1 | grep -c ERROR || true)
    if [ $error_count -gt 0 ]; then
        echo "WARNING: $container has $error_count errors in logs"
        docker logs $container 2>&1 | grep ERROR | tail -5
    fi
done

echo "=== HEALTH CHECK COMPLETE ==="
```

#### 2. Performance Analysis

```python
# Performance analysis script
import asyncio
from src.monitoring.health_check import HealthCheckCoordinator
from src.query_optimization.query_optimizer import QueryOptimizationCoordinator

async def analyze_performance():
    health_coordinator = HealthCheckCoordinator()
    query_coordinator = QueryOptimizationCoordinator(config_manager)
    
    # Run comprehensive analysis
    health_results = await health_coordinator.run_health_checks()
    optimization_report = query_coordinator.get_optimization_status()
    
    # Analyze performance issues
    issues = []
    
    # Check for health issues
    for component, results in health_results.items():
        for result in results:
            if result.status == 'critical':
                issues.append({
                    'type': 'health',
                    'component': component,
                    'region': result.region,
                    'severity': 'critical',
                    'message': result.message
                })
    
    # Check for performance issues
    for region, metrics in optimization_report['regional_performance'].items():
        if metrics['cache_hit_rate'] < 0.3:
            issues.append({
                'type': 'performance',
                'component': 'cache',
                'region': region,
                'severity': 'warning',
                'message': f"Low cache hit rate: {metrics['cache_hit_rate']:.2f}"
            })
        
        if metrics['avg_execution_time'] > 2000:
            issues.append({
                'type': 'performance',
                'component': 'query',
                'region': region,
                'severity': 'warning',
                'message': f"High average query time: {metrics['avg_execution_time']:.1f}ms"
            })
    
    return issues

if __name__ == '__main__':
    issues = asyncio.run(analyze_performance())
    
    print("=== PERFORMANCE ANALYSIS ===")
    if issues:
        for issue in issues:
            print(f"[{issue['severity'].upper()}] {issue['type']} - {issue['component']} ({issue['region']}): {issue['message']}")
    else:
        print("No performance issues detected")
    
    print("=== ANALYSIS COMPLETE ===")
```

#### 3. Log Analysis

```bash
#!/bin/bash
# Log analysis script

LOG_DIR="/var/log/monitoring"
CONTAINERS="postgres-primary postgres-replica-us-west postgres-replica-eu-west postgres-replica-ap-southeast postgres-replica-sa-east redis"

echo "=== LOG ANALYSIS ==="

# Check for errors in the last hour
echo "Checking for recent errors..."
for container in $CONTAINERS; do
    echo "--- $container ---"
    
    # Check Docker logs
    recent_errors=$(docker logs $container 2>&1 | grep "$(date -d '1 hour ago' '+%Y-%m-%d %H')" | grep -c ERROR || true)
    
    if [ $recent_errors -gt 0 ]; then
        echo "Found $recent_errors errors in the last hour"
        echo "Recent errors:"
        docker logs $container 2>&1 | grep "$(date -d '1 hour ago' '+%Y-%m-%d %H')" | grep ERROR | tail -10
    else
        echo "No recent errors found"
    fi
    
    echo ""
done

# Check monitoring logs
echo "Checking monitoring system logs..."
if [ -f "$LOG_DIR/system.log" ]; then
    recent_alerts=$(grep "$(date -d '1 hour ago' '+%Y-%m-%d %H')" "$LOG_DIR/system.log" | grep -c "ALERT\|CRITICAL" || true)
    
    if [ $recent_alerts -gt 0 ]; then
        echo "Found $recent_alerts alerts in the last hour"
        echo "Recent alerts:"
        grep "$(date -d '1 hour ago' '+%Y-%m-%d %H')" "$LOG_DIR/system.log" | grep "ALERT\|CRITICAL" | tail -10
    else
        echo "No recent alerts found"
    fi
else
    echo "Monitoring log file not found"
fi

echo "=== LOG ANALYSIS COMPLETE ==="
```

---

Esta documentación proporciona una guía completa para entender, configurar, operar y mantener el sistema de base de datos distribuida con geo-replication. Cada sección incluye ejemplos prácticos, configuraciones específicas y soluciones a problemas comunes para asegurar una operación exitosa del sistema.