# Dockerfile para el servidor primario PostgreSQL
FROM postgres:15-alpine

# Instalar herramientas necesarias
RUN apk add --no-cache \
    curl \
    netcat-openbsd \
    postgresql-contrib \
    supervisor

# Crear directorio de configuración
RUN mkdir -p /docker-entrypoint-initdb.d /etc/postgresql /var/log/postgresql

# Configurar variables de entorno PostgreSQL
ENV POSTGRES_USER=postgres
ENV POSTGRES_PASSWORD=postgres
ENV POSTGRES_DB=distributed_db
ENV PGDATA=/var/lib/postgresql/data/pgdata

# Copiar archivos de configuración
COPY config/postgresql.conf /etc/postgresql/postgresql.conf
COPY config/pg_hba.conf /etc/postgresql/pg_hba.conf
COPY config/postgresql-replication.conf /etc/postgresql/postgresql-replication.conf
COPY init-scripts/ /docker-entrypoint-initdb.d/
COPY setup/ /usr/local/bin/setup/

# Dar permisos de ejecución
RUN chmod +x /usr/local/bin/setup/*

# Configurar supervisor
COPY supervisor/postgres.conf /etc/supervisor/conf.d/postgres.conf

# Exponer puerto PostgreSQL
EXPOSE 5432

# Puerto para replicación
EXPOSE 5433

# Script de inicio
CMD ["/usr/bin/supervisord", "-c", "/etc/supervisor/supervisord.conf"]