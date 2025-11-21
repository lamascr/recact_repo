# Dockerfile optimizado para User Service
FROM node:18-alpine AS builder

# Instalar dependencias del sistema
RUN apk add --no-cache python3 make g++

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
    adduser -S user-service -u 1001

# Instalar dependencias del sistema
RUN apk add --no-cache dumb-init curl postgresql-client

# Crear directorios necesarios
RUN mkdir -p /app/logs /app/tmp && \
    chown -R user-service:nodejs /app

# Cambiar a usuario no root
USER user-service

# Establecer directorio de trabajo
WORKDIR /app

# Copiar node_modules y código de la etapa builder
COPY --from=builder --chown=user-service:nodejs /app/node_modules ./node_modules
COPY --chown=user-service:nodejs src/ ./src/

# Crear directorio de logs
RUN mkdir -p /app/logs && chown user-service:nodejs /app/logs

# Variables de entorno para optimización
ENV NODE_ENV=production
ENV NODE_OPTIONS="--max-old-space-size=256"
ENV UV_THREADPOOL_SIZE=4

# Healthcheck
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3001/health || exit 1

# Exponer puerto
EXPOSE 3001

# Usar dumb-init para manejo correcto de señales
ENTRYPOINT ["dumb-init", "--"]

# Comando de inicio
CMD ["node", "src/index.js"]