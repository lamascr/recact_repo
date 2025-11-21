# Dockerfile optimizado para API Gateway
FROM node:18-alpine AS builder

# Instalar dependencias del sistema
RUN apk add --no-cache python3 make g++ openssl

# Crear directorio de trabajo
WORKDIR /app

# Copiar archivos de dependencias
COPY package*.json ./

# Instalar dependencias
RUN npm ci --only=production && npm cache clean --force

# Etapa de producción
FROM node:18-alpine AS production

# Crear usuario no root
RUN addgroup -g 1001 -S nodejs && \
    adduser -S api-gateway -u 1001

# Instalar dependencias del sistema para runtime
RUN apk add --no-cache dumb-init curl

# Crear directorios necesarios
RUN mkdir -p /app/logs && \
    mkdir -p /app/tmp && \
    chown -R api-gateway:nodejs /app

# Cambiar a usuario no root
USER api-gateway

# Establecer directorio de trabajo
WORKDIR /app

# Copiar node_modules y código de la etapa builder
COPY --from=builder --chown=api-gateway:nodejs /app/node_modules ./node_modules
COPY --chown=api-gateway:nodejs src/ ./src/

# Crear directorio de logs
RUN mkdir -p /app/logs && chown api-gateway:nodejs /app/logs

# Variables de entorno para optimización
ENV NODE_ENV=production
ENV NODE_OPTIONS="--max-old-space-size=512"
ENV UV_THREADPOOL_SIZE=4

# Healthcheck
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:8080/health || exit 1

# Exponer puerto
EXPOSE 8080

# Usar dumb-init para manejo correcto de señales
ENTRYPOINT ["dumb-init", "--"]

# Comando de inicio con argumentos para node
CMD ["node", "src/index.js"]