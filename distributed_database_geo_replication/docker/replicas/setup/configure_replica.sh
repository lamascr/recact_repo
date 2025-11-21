#!/bin/bash
# Script de configuración para réplicas PostgreSQL
# Configuración automática de replicación desde el primario

set -e

echo "Iniciando configuración de réplica PostgreSQL..."

# Variables de configuración
PRIMARY_HOST=${PRIMARY_HOST:-primary}
PRIMARY_PORT=${PRIMARY_PORT:-5432}
REPLICA_USER=${REPLICA_USER:-replicator}
REPLICA_PASSWORD=${REPLICA_PASSWORD:-replicator_pass}
REPLICA_SLOT=${REPLICA_SLOT:-replica_us_east_slot}

echo "Configurando réplica para primario: $PRIMARY_HOST:$PRIMARY_PORT"

# Esperar a que el primario esté disponible
echo "Esperando a que el servidor primario esté disponible..."
until psql -h "$PRIMARY_HOST" -p "$PRIMARY_PORT" -U "$REPLICA_USER" -d postgres -c '\q' 2>/dev/null; do
    echo "Primario no disponible, esperando..."
    sleep 5
done

echo "Servidor primario disponible"

# Configurar conexión de replicación
export PGPASSWORD="$REPLICA_PASSWORD"

echo "Configurando streaming replication..."

# Crear archivo de replicación
cat > /tmp/replication/recovery.conf << EOF
standby_mode = 'on'
primary_conninfo = 'host=$PRIMARY_HOST port=$PRIMARY_PORT user=$REPLICA_USER password=$REPLICA_PASSWORD'
primary_slot_name = '$REPLICA_SLOT'
restore_command = 'false'
recovery_target_timeline = 'latest'
hot_standby = 'on'
max_standby_streaming_delay = 30s
wal_receiver_status_interval = 10s
log_line_prefix = '%t [replica]: '
archive_cleanup_command = '/usr/local/bin/setup/wal_cleanup.sh %r'
EOF

echo "recovery.conf creado"

# Copiar recovery.conf a PGDATA
if [ -f "$PGDATA/recovery.conf" ]; then
    mv "$PGDATA/recovery.conf" "$PGDATA/recovery.conf.backup"
fi

cp /tmp/replication/recovery.conf "$PGDATA/recovery.conf"
chown postgres:postgres "$PGDATA/recovery.conf"
chmod 0600 "$PGDATA/recovery.conf"

echo "Configuración de replicación aplicada"

# Verificar estado de la réplica
echo "Verificando estado de la replicación..."
sleep 10

# Conectar a la base y verificar estado de replicación
psql -U postgres -c "SELECT pg_is_in_recovery();" || echo "No se puede verificar estado aún"

echo "Configuración de réplica completada"

# Crear script de monitoreo de replicación
cat > /usr/local/bin/setup/monitor_replication.sh << 'SCRIPT'
#!/bin/bash
# Monitoreo de replicación

REPLICA_STATUS_FILE="/var/log/postgresql/replica_status.log"

{
    echo "=== Status de Réplica - $(date) ==="
    psql -U postgres -c "SELECT pg_is_in_recovery();" 2>/dev/null || echo "Error conectando"
    psql -U postgres -c "SELECT pg_last_wal_receive_lsn(), pg_last_wal_replay_lsn();" 2>/dev/null || echo "Error obteniendo WAL"
    psql -U postgres -c "SELECT now() - pg_last_xact_replay_timestamp() AS replica_lag;" 2>/dev/null || echo "Error calculando lag"
    echo "=========================="
} >> "$REPLICA_STATUS_FILE" 2>&1

SCRIPT

chmod +x /usr/local/bin/setup/monitor_replication.sh

# Programar monitoreo cada 5 minutos
echo "*/5 * * * * /usr/local/bin/setup/monitor_replication.sh" | crontab -u postgres -

echo "Monitoreo de replicación configurado"
echo "Configuración de réplica PostgreSQL completada exitosamente"