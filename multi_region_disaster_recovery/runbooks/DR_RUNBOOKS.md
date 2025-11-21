# Runbooks de Disaster Recovery

## Índice de Runbooks

1. [Runbook de Detección y Respuesta a Desastres](#runbook-deteccion-respuesta)
2. [Runbook de Failover Automático](#runbook-failover-automatico)
3. [Runbook de Rollback Manual](#runbook-rollback-manual)
4. [Runbook de Recuperación de Base de Datos](#runbook-recuperacion-db)
5. [Runbook de Recuperación de Storage](#runbook-recuperacion-storage)
6. [Runbook de Testing DR](#runbook-testing-dr)
7. [Runbook de Comunicación de Crisis](#runbook-comunicacion-crisis)

---

## Runbook: Detección y Respuesta a Desastres {#runbook-deteccion-respuesta}

### Objetivo
Detectar automáticamente desastres y iniciar el proceso de respuesta según los procedimientos establecidos.

### Precondiciones
- Sistema de monitoreo operativo
- Edge functions de detección desplegadas
- Comunicación de crisis configurada
- Stakeholders definidos

### Procedimiento

#### 1. Detección Automática
```bash
#!/bin/bash
# Script: disaster_detection_monitor.sh

# Verificar servicios críticos
check_services() {
    local services=("database" "storage" "compute" "network")
    
    for service in "${services[@]}"; do
        response=$(curl -s -o /dev/null -w "%{http_code}" \
            "https://api.region.com/health/${service}")
        
        if [ "$response" != "200" ]; then
            echo "[ERROR] $service is down (HTTP $response)"
            trigger_disaster_alert "$service" "$response"
        else
            echo "[OK] $service is healthy"
        fi
    done
}

# Función para activar alerta de desastre
trigger_disaster_alert() {
    local service=$1
    local error_code=$2
    
    # Llamar a edge function de detección
    curl -X POST "https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/disaster-detection-engine" \
        -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \
        -H "Content-Type: application/json" \
        -d "{
            \"event_type\": \"${service}_outage\",
            \"severity\": \"high\",
            \"affected_services\": [\"$service\"],
            \"metrics\": {\"error_code\": $error_code, \"timestamp\": \"$(date -Iseconds)\"}
        }"
}

# Ejecutar verificación cada 30 segundos
while true; do
    check_services
    sleep 30
done
```

#### 2. Evaluación de Severidad
```typescript
// Función para evaluar severidad del desastre
async function evaluateDisasterSeverity(disaster: DisasterEvent): Promise<string> {
    const severity = {
        'critical': [
            'database_complete_outage',
            'multi_region_failure',
            'security_breach',
            'data_corruption'
        ],
        'high': [
            'single_service_failure',
            'high_replication_lag',
            'performance_degradation'
        ],
        'medium': [
            'minor_service_issues',
            'planned_maintenance'
        ],
        'low': [
            'notification_only',
            'monitoring_alerts'
        ]
    };

    for (const [level, events] of Object.entries(severity)) {
        if (events.includes(disaster.event_type)) {
            return level;
        }
    }
    return 'medium';
}
```

#### 3. Activación de Respuesta
```bash
#!/bin/bash
# Script: activate_disaster_response.sh

DISASTER_ID=$1
SEVERITY=$2

echo "Activando respuesta para desastre: $DISASTER_ID (Severidad: $SEVERITY)"

# Notificar stakeholders inmediatamente para severidad crítica
if [ "$SEVERITY" = "critical" ]; then
    # Enviar alertas críticas
    curl -X POST "https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/disaster-communication-hub/send" \
        -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \
        -H "Content-Type: application/json" \
        -d "{
            \"event_type\": \"disaster_detected\",
            \"severity\": \"critical\",
            \"title\": \"Desastre Crítico Detectado\",
            \"message\": \"Se ha detectado un desastre crítico. Procediendo con failover automático.\",
            \"channels\": [{\"type\": \"sms\", \"enabled\": true}, {\"type\": \"slack\", \"enabled\": true}],
            \"stakeholders\": []
        }"
fi

# Verificar si se requiere failover automático
if [ "$SEVERITY" = "critical" ] || [ "$SEVERITY" = "high" ]; then
    echo "Iniciando proceso de failover..."
    ./initiate_failover.sh "$DISASTER_ID"
fi
```

---

## Runbook: Failover Automático {#runbook-failover-automatico}

### Objetivo
Ejecutar failover automático de servicios de región primaria a región secundaria.

### Precondiciones
- Desastre confirmado y evaluado
- Regiones secundarias operativas y sincronizadas
- DNS y routing configurados
- Permisos de failover otorgados

### Procedimiento

#### 1. Preparación de Failover
```bash
#!/bin/bash
# Script: prepare_failover.sh

SOURCE_REGION=$1
TARGET_REGIONS=("${@:2}")

echo "Preparando failover desde $SOURCE_REGION a ${TARGET_REGIONS[*]}"

# Verificar disponibilidad de regiones objetivo
for region in "${TARGET_REGIONS[@]}"; do
    echo "Verificando región: $region"
    
    # Health check de la región
    health_status=$(curl -s "https://$region.api.com/health" | jq -r '.status')
    
    if [ "$health_status" != "healthy" ]; then
        echo "[ERROR] Región $region no está saludable"
        exit 1
    fi
    
    # Verificar capacidad
    capacity=$(curl -s "https://$region.api.com/capacity" | jq -r '.available_percentage')
    
    if (( $(echo "$capacity < 30" | bc -l) )); then
        echo "[WARNING] Capacidad baja en región $region ($capacity%)"
    fi
done

echo "Regiones objetivo verificadas correctamente"
```

#### 2. Ejecución de Failover
```bash
#!/bin/bash
# Script: execute_failover.sh

DISASTER_ID=$1
SOURCE_REGION=$2

# Llamar al orquestador de failover
echo "Iniciando failover automático..."

response=$(curl -X POST "https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/failover-orchestrator/initiate" \
    -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \
    -H "Content-Type: application/json" \
    -d "{
        \"source_region\": \"$SOURCE_REGION\",
        \"target_regions\": [\"us-west-2\", \"eastus\"],
        \"services\": [\"database\", \"storage\", \"compute\"],
        \"reason\": \"automatic_failover\",
        \"priority\": \"high\"
    }")

PLAN_ID=$(echo $response | jq -r '.data.plan_id')

if [ "$PLAN_ID" = "null" ]; then
    echo "[ERROR] Fallo al crear plan de failover"
    exit 1
fi

echo "Plan de failover creado: $PLAN_ID"

# Monitorear progreso del failover
monitor_failover_progress() {
    while true; do
        status=$(curl -s "https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/failover-orchestrator/status?plan_id=$PLAN_ID" \
            | jq -r '.data.status')
        
        echo "Estado del failover: $status"
        
        case $status in
            "completed")
                echo "[SUCCESS] Failover completado exitosamente"
                break
                ;;
            "failed")
                echo "[ERROR] Failover falló"
                ./trigger_rollback.sh "$PLAN_ID"
                exit 1
                ;;
            "in_progress"|"pending")
                sleep 30
                continue
                ;;
        esac
    done
}

monitor_failover_progress
```

#### 3. Verificación Post-Failover
```bash
#!/bin/bash
# Script: verify_failover.sh

PLAN_ID=$1
TARGET_REGION=$2

echo "Verificando funcionamiento post-failover en $TARGET_REGION"

# Verificar conectividad de base de datos
echo "Verificando base de datos..."
db_test=$(curl -s -o /dev/null -w "%{http_code}" "https://$TARGET_REGION.db.com/connectivity")

if [ "$db_test" = "200" ]; then
    echo "[OK] Base de datos accesible"
else
    echo "[ERROR] Base de datos no accesible"
    exit 1
fi

# Verificar storage
echo "Verificando storage..."
storage_test=$(curl -s -o /dev/null -w "%{http_code}" "https://$TARGET_REGION.storage.com/health")

if [ "$storage_test" = "200" ]; then
    echo "[OK] Storage accesible"
else
    echo "[ERROR] Storage no accesible"
    exit 1
fi

# Verificar aplicaciones
echo "Verificando aplicaciones..."
app_test=$(curl -s -o /dev/null -w "%{http_code}" "https://$TARGET_REGION.app.com/health")

if [ "$app_test" = "200" ]; then
    echo "[OK] Aplicaciones funcionando"
else
    echo "[ERROR] Aplicaciones no responden"
    exit 1
fi

# Llamar verificación completa
curl -X POST "https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/failover-orchestrator/verify" \
    -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \
    -H "Content-Type: application/json" \
    -d "{\"plan_id\": \"$PLAN_ID\"}"
```

---

## Runbook: Rollback Manual {#runbook-rollback-manual}

### Objetivo
Ejecutar rollback manual para restaurar servicios a la región primaria original.

### Precondiciones
- Failover completado y funcionando
- Región primaria restaurada y saludable
- Confirmación de stakeholders para rollback
- Tiempo suficiente para ejecutar rollback

### Procedimiento

#### 1. Preparación de Rollback
```bash
#!/bin/bash
# Script: prepare_rollback.sh

PLAN_ID=$1
SOURCE_REGION=$2

echo "Preparando rollback a región: $SOURCE_REGION"

# Verificar que la región fuente esté restaurada
echo "Verificando salud de región fuente..."
source_health=$(curl -s "https://$SOURCE_REGION.api.com/health" | jq -r '.status')

if [ "$source_health" != "healthy" ]; then
    echo "[ERROR] Región fuente $SOURCE_REGION no está saludable"
    exit 1
fi

# Verificar sincronización de datos
echo "Verificando sincronización de datos..."
sync_lag=$(curl -s "https://$SOURCE_REGION.db.com/sync-status" | jq -r '.replication_lag_seconds')

if (( $(echo "$sync_lag > 60" | bc -l) )); then
    echo "[WARNING] Alto lag de replicación ($sync_lag segundos)"
    echo "Esperando sincronización..."
    sleep 300  # Esperar 5 minutos
fi

echo "Región fuente verificada correctamente"
```

#### 2. Ejecución de Rollback
```bash
#!/bin/bash
# Script: execute_rollback.sh

PLAN_ID=$1
REASON=$2

echo "Iniciando rollback del plan: $PLAN_ID"

response=$(curl -X POST "https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/failover-orchestrator/rollback" \
    -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \
    -H "Content-Type: application/json" \
    -d "{
        \"plan_id\": \"$PLAN_ID\",
        \"reason\": \"$REASON\"
    }")

echo "Rollback iniciado: $response"

# Notificar stakeholders
curl -X POST "https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/disaster-communication-hub/send" \
    -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \
    -H "Content-Type: application/json" \
    -d "{
        \"event_type\": \"rollback_initiated\",
        \"severity\": \"medium\",
        \"title\": \"Rollback Iniciado\",
        \"message\": \"Se ha iniciado el rollback del sistema a la región primaria.\",
        \"channels\": [{\"type\": \"email\", \"enabled\": true}],
        \"stakeholders\": []
    }"
```

---

## Runbook: Recuperación de Base de Datos {#runbook-recuperacion-db}

### Objetivo
Restaurar base de datos desde backups o réplicas en caso de corrupción o pérdida de datos.

### Precondiciones
- Backups disponibles y verificados
- Base de datos destino preparada
- Conectividad de red establecida
- Permisos de DBA disponibles

### Procedimiento

#### 1. Evaluación del Daño
```sql
-- Script SQL: assess_database_damage.sql

-- Verificar integridad de la base de datos
SELECT 
    schemaname,
    tablename,
    hasindexes,
    hasrules,
    hastriggers
FROM pg_tables 
WHERE schemaname = 'public'
ORDER BY tablename;

-- Verificar transacciones en curso
SELECT 
    pid,
    usename,
    application_name,
    client_addr,
    state,
    query_start,
    query
FROM pg_stat_activity 
WHERE state != 'idle'
ORDER BY query_start DESC;

-- Verificar logs de errores recientes
SELECT 
    timestamp,
    level,
    message,
    context
FROM pg_log 
WHERE timestamp > NOW() - INTERVAL '1 hour'
    AND level IN ('ERROR', 'FATAL')
ORDER BY timestamp DESC;
```

#### 2. Backup de Emergencia
```bash
#!/bin/bash
# Script: emergency_backup.sh

TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups/emergency_$TIMESTAMP"
DB_HOST=$1

mkdir -p "$BACKUP_DIR"

echo "Creando backup de emergencia en $BACKUP_DIR"

# Backup completo de la base de datos
pg_dump -h "$DB_HOST" -U postgres -d production \
    --verbose \
    --format=custom \
    --file="$BACKUP_DIR/emergency_backup_$TIMESTAMP.dump" \
    --compress=9

if [ $? -eq 0 ]; then
    echo "[SUCCESS] Backup de emergencia completado"
    echo "Archivo: $BACKUP_DIR/emergency_backup_$TIMESTAMP.dump"
else
    echo "[ERROR] Fallo al crear backup de emergencia"
    exit 1
fi
```

#### 3. Restauración desde Backup
```bash
#!/bin/bash
# Script: restore_from_backup.sh

BACKUP_FILE=$1
TARGET_DB_HOST=$2
TARGET_DB_NAME=$3

echo "Iniciando restauración desde: $BACKUP_FILE"

# Verificar que el archivo de backup existe
if [ ! -f "$BACKUP_FILE" ]; then
    echo "[ERROR] Archivo de backup no encontrado: $BACKUP_FILE"
    exit 1
fi

# Crear base de datos destino si no existe
createdb -h "$TARGET_DB_HOST" -U postgres "$TARGET_DB_NAME"

# Restaurar backup
pg_restore -h "$TARGET_DB_HOST" -U postgres -d "$TARGET_DB_NAME" \
    --verbose \
    --clean \
    --if-exists \
    "$BACKUP_FILE"

if [ $? -eq 0 ]; then
    echo "[SUCCESS] Restauración completada exitosamente"
    
    # Verificar integridad de la base de datos restaurada
    echo "Verificando integridad..."
    psql -h "$TARGET_DB_HOST" -U postgres -d "$TARGET_DB_NAME" -c "
        SELECT 
            count(*) as total_tables,
            current_database() as database_name
        FROM information_schema.tables 
        WHERE table_schema = 'public';
    "
else
    echo "[ERROR] Fallo durante la restauración"
    exit 1
fi
```

#### 4. Verificación Post-Restauración
```sql
-- Script SQL: verify_restoration.sql

-- Verificar estructura de tablas
SELECT 
    table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_schema = 'public'
ORDER BY table_name, ordinal_position
LIMIT 100;

-- Verificar datos críticos
SELECT 
    'products' as table_name,
    count(*) as row_count
FROM products
UNION ALL
SELECT 
    'inventory_movements' as table_name,
    count(*) as row_count
FROM inventory_movements
UNION ALL
SELECT 
    'users' as table_name,
    count(*) as row_count
FROM users;

-- Verificar integridad referencial
SELECT 
    conname as constraint_name,
    conrelid::regclass as table_name,
    confrelid::regclass as referenced_table
FROM pg_constraint 
WHERE contype = 'f'
    AND conrelid::regclass::text IN ('products', 'inventory_movements', 'users');
```

---

## Runbook: Recuperación de Storage {#runbook-recuperacion-storage}

### Objetivo
Restaurar datos de storage desde buckets/containers distribuidos.

### Precondiciones
- Buckets de backup configurados
- Conectividad entre regiones
- Permisos de storage
- Herramientas de sincronización

### Procedimiento

#### 1. Verificación de Estado de Storage
```bash
#!/bin/bash
# Script: check_storage_status.sh

REGIONS=("us-east-1" "us-west-2" "eastus" "us-central1")

echo "Verificando estado de storage en todas las regiones"

for region in "${REGIONS[@]}"; do
    echo "=== Región: $region ==="
    
    # AWS S3
    echo "Verificando S3..."
    aws s3 ls "s3://production-backups-$region/" --region "$region"
    
    # Azure Blob
    echo "Verificando Azure Blob..."
    az storage blob list \
        --account-name "prodstorage$region" \
        --container-name "backups" \
        --output table
    
    # GCP Cloud Storage
    echo "Verificando Cloud Storage..."
    gsutil ls "gs://production-backups-$region/"
    
    echo ""
done
```

#### 2. Sincronización de Storage
```bash
#!/bin/bash
# Script: sync_storage.sh

SOURCE_REGION=$1
TARGET_REGION=$2
BUCKET_PREFIX=$3

echo "Sincronizando storage desde $SOURCE_REGION a $TARGET_REGION"

# Sincronizar S3 (si es AWS)
if [[ "$SOURCE_REGION" == us-* ]]; then
    echo "Sincronizando S3..."
    aws s3 sync "s3://production-data-$SOURCE_REGION/" \
                "s3://production-data-$TARGET_REGION/" \
                --delete \
                --region "$TARGET_REGION"
fi

# Sincronizar Azure Blob Storage
if [[ "$SOURCE_REGION" == *us ]]; then
    echo "Sincronizando Azure Blob..."
    az storage blob sync \
        --account-name "prodstorage$SOURCE_REGION" \
        --container-name "production" \
        --destination-account-name "prodstorage$TARGET_REGION" \
        --destination-container "production" \
        --recursive
fi

# Sincronizar GCP Cloud Storage
if [[ "$SOURCE_REGION" == us-central* ]]; then
    echo "Sincronizando Cloud Storage..."
    gsutil -m rsync -r -d "gs://production-data-$SOURCE_REGION/" \
                       "gs://production-data-$TARGET_REGION/"
fi

echo "Sincronización completada"
```

---

## Runbook: Testing DR {#runbook-testing-dr}

### Objetivo
Ejecutar pruebas regulares del sistema de disaster recovery.

### Precondiciones
- Entorno de testing configurado
- Datos de prueba disponibles
- Personal de testing disponible
- Ventana de mantenimiento aprobada

### Procedimiento

#### 1. Preparación de Test
```bash
#!/bin/bash
# Script: prepare_dr_test.sh

TEST_TYPE=$1
TEST_ENVIRONMENT=$2

echo "Preparando test DR: $TEST_TYPE en entorno: $TEST_ENVIRONMENT"

# Crear snapshot del estado actual
./create_system_snapshot.sh

# Notificar inicio de testing
curl -X POST "https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/disaster-communication-hub/send" \
    -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \
    -H "Content-Type: application/json" \
    -d "{
        \"event_type\": \"dr_test_initiated\",
        \"severity\": \"low\",
        \"title\": \"Inicio de Test DR\",
        \"message\": \"Iniciando $TEST_TYPE en entorno $TEST_ENVIRONMENT\",
        \"affected_regions\": [\"us-east-1\"],
        \"channels\": [{\"type\": \"email\", \"enabled\": true}]
    }"

# Configurar entorno de testing
./configure_test_environment.sh "$TEST_ENVIRONMENT"
```

#### 2. Ejecución de Test
```bash
#!/bin/bash
# Script: execute_dr_test.sh

PLAN_ID=$1

echo "Ejecutando test de DR con plan: $PLAN_ID"

# Iniciar test
curl -X POST "https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/disaster-recovery-dashboard/trigger-test" \
    -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \
    -H "Content-Type: application/json" \
    -d "{
        \"test_type\": \"full_disaster_recovery\",
        \"regions\": [\"us-east-1\", \"us-west-2\"],
        \"services\": [\"database\", \"storage\", \"compute\"]
    }"

# Monitorear progreso
monitor_test_progress() {
    while true; do
        status=$(curl -s "https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/dr_tests?select=status&order=created_at.desc&limit=1" \
            | jq -r '.[0].status')
        
        echo "Estado del test: $status"
        
        case $status in
            "completed")
                echo "[SUCCESS] Test completado exitosamente"
                break
                ;;
            "failed")
                echo "[ERROR] Test falló"
                break
                ;;
            "running"|"initiated")
                sleep 30
                continue
                ;;
        esac
    done
}

monitor_test_progress
```

#### 3. Reporte de Resultados
```bash
#!/bin/bash
# Script: generate_test_report.sh

TEST_ID=$1

echo "Generando reporte de test: $TEST_ID"

# Obtener resultados del test
response=$(curl -s "https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/dr_tests?id=eq.$TEST_ID")

# Extraer métricas
duration=$(echo $response | jq -r '.[0].duration_minutes')
success=$(echo $response | jq -r '.[0].results.success')
rto_achieved=$(echo $response | jq -r '.[0].results.rto_achieved')

# Generar reporte
cat > "/reports/dr_test_report_$TEST_ID.md" << EOF
# Reporte de Test DR - $TEST_ID

## Resumen Ejecutivo
- **Duración**: $duration minutos
- **Resultado**: $([ "$success" = "true" ] && echo "✅ Exitoso" || echo "❌ Fallido")
- **RTO Alcanzado**: $rto_achieved minutos
- **Fecha**: $(date)

## Detalles del Test
$(echo $response | jq '.')

## Recomendaciones
- Revisar procedimientos para reducir RTO
- Optimizar configuraciones de red
- Considerar más ubicaciones de backup
EOF

echo "Reporte generado: /reports/dr_test_report_$TEST_ID.md"
```

---

## Runbook: Comunicación de Crisis {#runbook-comunicacion-crisis}

### Objetivo
Gestionar comunicación efectiva durante crisis y desastres.

### Precondiciones
- Lista de stakeholders actualizada
- Templates de comunicación preparados
- Canales de comunicación verificados
- Protocolos de escalación definidos

### Procedimiento

#### 1. Activación de Comunicación de Crisis
```bash
#!/bin/bash
# Script: activate_crisis_communication.sh

EVENT_ID=$1
SEVERITY=$2

echo "Activando comunicación de crisis para evento: $EVENT_ID"

# Determinar canales según severidad
case $SEVERITY in
    "critical")
        CHANNELS='[{"type": "sms", "enabled": true}, {"type": "slack", "enabled": true}, {"type": "email", "enabled": true}, {"type": "phone", "enabled": true}]'
        ;;
    "high")
        CHANNELS='[{"type": "slack", "enabled": true}, {"type": "email", "enabled": true}]'
        ;;
    "medium"|"low")
        CHANNELS='[{"type": "email", "enabled": true}, {"type": "slack", "enabled": true}]'
        ;;
esac

# Enviar notificación inicial
curl -X POST "https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/disaster-communication-hub/send" \
    -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \
    -H "Content-Type: application/json" \
    -d "{
        \"event_type\": \"crisis_activated\",
        \"severity\": \"$SEVERITY\",
        \"title\": \"Desastre $SEVERITY Activado\",
        \"message\": \"Se ha activado el protocolo de crisis para el evento $EVENT_ID\",
        \"channels\": $CHANNELS
    }"

# Actualizar página de estado
update_status_page() {
    curl -X POST "https://status.company.com/api/incidents" \
        -H "Authorization: Bearer $STATUS_API_KEY" \
        -H "Content-Type: application/json" \
        -d "{
            \"name\": \"Incident $EVENT_ID\",
            \"status\": \"investigating\",
            \"impact\": \"$SEVERITY\",
            \"body\": \"We are investigating reports of service issues\"
        }"
}

update_status_page
```

#### 2. Updates Regulares
```bash
#!/bin/bash
# Script: send_regular_updates.sh

EVENT_ID=$1
UPDATE_MESSAGE=$2

echo "Enviando actualización para evento: $EVENT_ID"

# Enviar update de estado
curl -X POST "https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/disaster-communication-hub/status" \
    -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \
    -H "Content-Type: application/json" \
    -d "{
        \"event_id\": \"$EVENT_ID\",
        \"status\": \"investigating\",
        \"message\": \"$UPDATE_MESSAGE\",
        \"next_update\": \"$(date -d '+30 minutes' -Iseconds)\"
    }"

# Actualizar página de estado
curl -X PUT "https://status.company.com/api/incidents/$EVENT_ID" \
    -H "Authorization: Bearer $STATUS_API_KEY" \
    -H "Content-Type: application/json" \
    -d "{
        \"status\": \"identified\",
        \"body\": \"$UPDATE_MESSAGE\"
    }"
```

#### 3. Cierre de Crisis
```bash
#!/bin/bash
# Script: close_crisis.sh

EVENT_ID=$1
RESOLUTION_MESSAGE=$2

echo "Cerrando crisis para evento: $EVENT_ID"

# Enviar notificación final
curl -X POST "https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/disaster-communication-hub/send" \
    -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \
    -H "Content-Type: application/json" \
    -d "{
        \"event_type\": \"system_recovered\",
        \"severity\": \"low\",
        \"title\": \"Sistema Recuperado\",
        \"message\": \"El sistema ha sido completamente restaurado. $RESOLUTION_MESSAGE\",
        \"channels\": [{\"type\": \"email\", \"enabled\": true}, {\"type\": \"slack\", \"enabled\": true}]
    }"

# Actualizar estado final
curl -X POST "https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/disaster-communication-hub/status" \
    -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \
    -H "Content-Type: application/json" \
    -d "{
        \"event_id\": \"$EVENT_ID\",
        \"status\": \"resolved\",
        \"message\": \"Problema resuelto completamente. Todos los servicios funcionando normalmente.\"
    }"

# Cerrar incident en página de estado
curl -X PUT "https://status.company.com/api/incidents/$EVENT_ID" \
    -H "Authorization: Bearer $STATUS_API_KEY" \
    -H "Content-Type: application/json" \
    -d "{
        \"status\": \"resolved\",
        \"body\": \"$RESOLUTION_MESSAGE\"
    }"

echo "Crisis cerrada exitosamente"
```

---

## Contactos de Escalación

### Nivel 1 - Engineer On-Call
- **Nombre**: Equipo Técnico Principal
- **Slack**: #dr-level1
- **Email**: dr-level1@company.com
- **Teléfono**: +1-800-DR-LEVEL1
- **Respuesta**: 0-15 minutos

### Nivel 2 - Senior Engineer
- **Nombre**: Ingeniero Senior
- **Slack**: #dr-level2
- **Email**: dr-level2@company.com
- **Teléfono**: +1-800-DR-LEVEL2
- **Respuesta**: 15-30 minutos

### Nivel 3 - Engineering Manager
- **Nombre**: Manager de Ingeniería
- **Email**: engineering-manager@company.com
- **Teléfono**: +1-800-DR-MANAGER
- **Respuesta**: 30-60 minutos

### Nivel 4 - VP Engineering
- **Nombre**: VP de Ingeniería
- **Email**: vp-engineering@company.com
- **Teléfono**: +1-800-DR-VP
- **Respuesta**: 1-2 horas

### Nivel 5 - CTO
- **Nombre**: CTO
- **Email**: cto@company.com
- **Teléfono**: +1-800-DR-CTO
- **Respuesta**: 2+ horas

---

## Checklists

### Checklist de Activación DR
- [ ] Desastre detectado y confirmado
- [ ] Severidad evaluada y clasificada
- [ ] Stakeholders notificados
- [ ] Plan de failover generado
- [ ] Permisos de failover verificados
- [ ] Ejecución de failover iniciada
- [ ] Progreso monitoreado
- [ ] Verificación post-failover
- [ ] Comunicación de resolución enviada

### Checklist de Testing DR
- [ ] Entorno de testing preparado
- [ ] Datos de prueba cargados
- [ ] Personal de testing notificado
- [ ] Test ejecutado según plan
- [ ] Resultados documentados
- [ ] Lecciones aprendidas registradas
- [ ] Procedimientos actualizados si es necesario
- [ ] Reporte de testing distribuido

### Checklist de Comunicación de Crisis
- [ ] Comunicación inicial enviada
- [ ] Updates regulares programados
- [ ] Stakeholders acknowledging eventos
- [ ] Página de estado actualizada
- [ ] Canales de comunicación monitoreados
- [ ] Resolución comunicada apropiadamente
- [ ] Post-mortem programado
