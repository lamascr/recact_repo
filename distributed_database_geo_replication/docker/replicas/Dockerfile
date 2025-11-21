# Dockerfile para réplicas PostgreSQL
FROM postgres:15-alpine

# Instalar herramientas necesarias
RUN apk add --no-cache \
    curl \
    netcat-openbsd \
    postgresql-contrib \
    supervisor \
    wget

# Crear directorios
RUN mkdir -p /docker-entrypoint-initdb.d /etc/postgresql /var/log/postgresql /tmp/replication

# Configurar variables de entorno
ENV POSTGRES_USER=postgres
ENV POSTGRES_PASSWORD=postgres
ENV PGDATA=/var/lib/postgresql/data/pgdata

# Copiar archivos de configuración
COPY config/replica-postgresql.conf /etc/postgresql/postgresql.conf
COPY config/pg_hba.conf /etc/postgresql/pg_hba.conf
COPY setup/ /usr/local/bin/setup/

# Dar permisos de ejecución
RUN chmod +x /usr/local/bin/setup/*

# Configurar supervisor
COPY supervisor/replica-postgres.conf /etc/supervisor/conf.d/postgres.conf

# Exponer puerto PostgreSQL
EXPOSE 5432

# Script de inicio
CMD ["/usr/bin/supervisord", "-c", "/etc/supervisor/supervisord.conf"]