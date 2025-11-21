# Sistema de Load Balancing Inteligente Multi-Región

Sistema completo de load balancing con algoritmos avanzados, health checks automáticos, failover, session affinity, rate limiting y dashboard de monitoreo en tiempo real.

## 🌟 Características Principales

### Algoritmos de Balanceamiento
- **Round Robin Simple**: Distribución secuencial equitativa
- **Weighted Round Robin**: Distribución ponderada basada en capacidades
- **Least Connections**: Enruta al servidor con menos conexiones activas
- **Least Response Time**: Selección basada en tiempo de respuesta promedio
- **Geo-based Routing**: Enrutamiento inteligente basado en ubicación geográfica
- **IP Hash**: Balanceo consistente basado en hash de IP del cliente

### Funcionalidades Avanzadas
- ✅ **Health Checks Automáticos**: Monitoreo continuo del estado de servidores
- ✅ **Failover Automático**: Recuperación automática ante fallos
- ✅ **Session Affinity**: Sesiones pegajosas para consistencia de usuario
- ✅ **Rate Limiting por Región**: Control de tráfico granular
- ✅ **Dashboard en Tiempo Real**: Monitoreo visual completo
- ✅ **WebSocket**: Métricas en tiempo real
- ✅ **Circuit Breaker**: Protección contra cascadas de fallos
- ✅ **Geo-localización**: Distribución inteligente basada en ubicación

## 🚀 Instalación Rápida

```bash
# 1. Clonar o descargar el proyecto
# 2. Backend (puerto 3001)
cd intelligent-load-balancer/backend
node server.js

# 3. Frontend (puerto 5173) en otra terminal
cd intelligent-load-balancer
npm install
npm run dev

# 4. Abrir en navegador
# Dashboard: http://localhost:5173
# API: http://localhost:3001
```

## 📊 Dashboard de Monitoreo

El dashboard proporciona una vista completa del sistema con:

1. **Métricas Generales**: Total requests, servidores saludables, tiempo de respuesta
2. **Vista por Regiones**: Estado detallado de cada región
3. **Algoritmos**: Configuración y testing de algoritmos
4. **Failover**: Historial automático de recuperaciones
5. **Sesiones**: Gestión de session affinity
6. **Rate Limiting**: Control de tráfico por región

## 🔧 API Principal

```bash
# Test de load balancing
curl -X GET "http://localhost:3001/api/proxy/test" \
  -H "X-Algorithm: weighted_round_robin" \
  -H "X-Client-IP: 192.168.1.100"

# Health check
curl http://localhost:3001/health

# Métricas en tiempo real
curl http://localhost:3001/api/realtime-metrics
```

## 🌍 Regiones Configuradas

- **US East** (Virginia): 2 servidores activos
- **US West** (California): 2 servidores activos  
- **Europe** (Frankfurt): 2 servidores activos
- **Asia Pacific** (Singapore): 2 servidores activos

## 📈 Características Técnicas

- **Health Checks**: Cada 30 segundos
- **Failover**: Automático en < 2 minutos
- **Rate Limiting**: Por región con límites configurables
- **Session Affinity**: TTL de 1 hora
- **WebSocket**: Actualizaciones cada 5 segundos
- **Circuit Breaker**: Threshold de 5 fallos consecutivos

## 🛠️ Configuración

Edita `backend/server.js` para personalizar:
- Servidores por región
- Algoritmos de balanceamiento
- Límites de rate limiting
- Intervalos de health check
- Configuración de failover

## 📚 Documentación Completa

Ver archivo `docs/COMPLETE_GUIDE.md` para documentación detallada incluyendo:
- Guía de instalación completa
- Configuración avanzada
- API reference completa
- Ejemplos de uso
- Solución de problemas
- Guías de deployment
- Arquitectura técnica

---

**Sistema de Load Balancing Inteligente - Control Avanzado Multi-Región**

*Monitoreo en tiempo real, failover automático y distribución inteligente*
