const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const hpp = require('hpp');
const rateLimit = require('express-rate-limit');
const slowDown = require('express-slow-down');
const { body, validationResult } = require('express-validator');
const CircuitBreaker = require('opossum');
const promClient = require('prom-client');
const jaeger = require('jaeger-client');
const { Tags, FORMAT_HTTP_HEADERS } = require('opentracing');
const winston = require('winston');
const path = require('path');

// Configuración de logging
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'api-gateway' },
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
    new winston.transports.Console({
      format: winston.format.simple()
    })
  ],
});

// Configuración de métricas Prometheus
const register = new promClient.Registry();
promClient.collectDefaultMetrics({ register });

// Métricas personalizadas
const httpRequestsTotal = new promClient.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code']
});

const httpRequestDuration = new promClient.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route'],
  buckets: [0.1, 0.3, 0.5, 0.7, 1, 3, 5, 7, 10]
});

const activeConnections = new promClient.Gauge({
  name: 'active_connections',
  help: 'Number of active connections'
});

register.registerMetric(httpRequestsTotal);
register.registerMetric(httpRequestDuration);
register.registerMetric(activeConnections);

// Configuración de Jaeger Tracing
const tracer = jaeger.initTracer({
  serviceName: 'api-gateway',
  sampler: {
    type: 'const',
    param: 1,
  },
  reporter: {
    logSpans: true,
    agentHost: process.env.JAEGER_AGENT_HOST || 'jaeger',
    agentPort: 6832,
  },
}, {
  logger: {
    info: (msg) => logger.info(msg),
    error: (msg) => logger.error(msg),
  },
});

// Configuración de Redis para rate limiting
const redis = require('redis');
const redisClient = redis.createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379'
});

redisClient.on('error', (err) => logger.error('Redis Client Error', err));
redisClient.on('connect', () => logger.info('Redis Client Connected'));

const app = express();

// Middleware de seguridad
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  }
}));

// Middleware de compresión
app.use(compression());

// Middleware de protección HPP
app.use(hpp());

// CORS
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : '*',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID']
}));

// Rate limiting por IP
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100, // máximo 100 requests por IP
  message: {
    error: 'Too many requests from this IP',
    retryAfter: '15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: new (require('rate-limiter-flexible').MemoryStore)()
});

// Rate limiting por usuario (más estricto)
const userLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000, // 1000 requests por 15 minutos para usuarios autenticados
  keyGenerator: (req) => req.user ? req.user.id : req.ip,
  message: {
    error: 'Rate limit exceeded for user'
  },
  store: new (require('rate-limiter-flexible').MemoryStore)()
});

// Slow down para prevenir ataques de fuerza bruta
const speedLimiter = slowDown({
  windowMs: 15 * 60 * 1000, // 15 minutos
  delayAfter: 50, // permitir 50 requests sin delay
  delayMs: 500 // agregar 500ms de delay por request después de delayAfter
});

// Configuración de Circuit Breaker
const circuitBreakerOptions = {
  timeout: 3000, // 3 segundos
  errorThresholdPercentage: 50,
  resetTimeout: 30000, // 30 segundos
  name: 'service-circuit-breaker'
};

// Circuit breakers para cada microservicio
const serviceBreakers = {
  userService: new CircuitBreaker(async (options) => {
    const response = await fetch(options.url, options);
    return response.json();
  }, circuitBreakerOptions),
  inventoryService: new CircuitBreaker(async (options) => {
    const response = await fetch(options.url, options);
    return response.json();
  }, circuitBreakerOptions),
  orderService: new CircuitBreaker(async (options) => {
    const response = await fetch(options.url, options);
    return response.json();
  }, circuitBreakerOptions),
  notificationService: new CircuitBreaker(async (options) => {
    const response = await fetch(options.url, options);
    return response.json();
  }, circuitBreakerOptions),
  analyticsService: new CircuitBreaker(async (options) => {
    const response = await fetch(options.url, options);
    return response.json();
  }, circuitBreakerOptions),
  iotService: new CircuitBreaker(async (options) => {
    const response = await fetch(options.url, options);
    return response.json();
  }, circuitBreakerOptions)
};

// Configurar eventos de Circuit Breaker
Object.entries(serviceBreakers).forEach(([serviceName, breaker]) => {
  breaker.on('open', () => logger.warn(`Circuit breaker opened for ${serviceName}`));
  breaker.on('halfOpen', () => logger.info(`Circuit breaker half-open for ${serviceName}`));
  breaker.on('close', () => logger.info(`Circuit breaker closed for ${serviceName}`));
});

// Middleware de tracing
app.use((req, res, next) => {
  const spanContext = tracer.extract(FORMAT_HTTP_HEADERS, req.headers);
  const span = tracer.startSpan('http_request', {
    childOf: spanContext
  });
  
  span.setTag(Tags.HTTP_METHOD, req.method);
  span.setTag(Tags.HTTP_URL, req.url);
  span.setTag(Tags.SPAN_KIND, Tags.SPAN_KIND_RPC_SERVER);
  
  req.span = span;
  req.requestId = require('uuid').v4();
  
  res.setHeader('X-Request-ID', req.requestId);
  
  res.on('finish', () => {
    span.setTag(Tags.HTTP_STATUS_CODE, res.statusCode);
    span.finish();
  });
  
  next();
});

// Logging middleware
app.use((req, res, next) => {
  activeConnections.inc();
  
  logger.info('Incoming request', {
    method: req.method,
    url: req.url,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    requestId: req.requestId
  });
  
  res.on('finish', () => {
    activeConnections.dec();
    
    logger.info('Request completed', {
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      responseTime: res.responseTime,
      requestId: req.requestId
    });
    
    // Actualizar métricas
    httpRequestsTotal.inc({
      method: req.method,
      route: req.route ? req.route.path : req.url,
      status_code: res.statusCode
    });
  });
  
  next();
});

// Aplicar rate limiting
app.use(limiter);

// Middleware para métricas de timing
app.use((req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000;
    httpRequestDuration.observe({
      method: req.method,
      route: req.route ? req.route.path : req.url
    }, duration);
  });
  
  next();
});

// Middleware de autenticación JWT simplificado
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    req.user = null;
    return next();
  }
  
  try {
    const jwt = require('jsonwebtoken');
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret');
    req.user = decoded;
    next();
  } catch (error) {
    logger.warn('Token verification failed', { error: error.message, requestId: req.requestId });
    req.user = null;
    next();
  }
};

app.use(authenticateToken);

// Rutas de health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    version: process.env.npm_package_version || '1.0.0'
  });
});

app.get('/ready', (req, res) => {
  res.json({
    status: 'ready',
    checks: {
      redis: redisClient.status === 'ready',
      services: Object.keys(serviceBreakers).map(name => ({
        name,
        status: serviceBreakers[name].opened ? 'degraded' : 'healthy'
      }))
    }
  });
});

// Métricas de Prometheus
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  const metrics = await register.metrics();
  res.end(metrics);
});

// Proxy routes a microservicios
const proxyRoutes = {
  '/api/users': {
    url: process.env.USER_SERVICE_URL || 'http://user-service:3001',
    breaker: serviceBreakers.userService
  },
  '/api/inventory': {
    url: process.env.INVENTORY_SERVICE_URL || 'http://inventory-service:3002',
    breaker: serviceBreakers.inventoryService
  },
  '/api/orders': {
    url: process.env.ORDER_SERVICE_URL || 'http://order-service:3003',
    breaker: serviceBreakers.orderService
  },
  '/api/notifications': {
    url: process.env.NOTIFICATION_SERVICE_URL || 'http://notification-service:3004',
    breaker: serviceBreakers.notificationService
  },
  '/api/analytics': {
    url: process.env.ANALYTICS_SERVICE_URL || 'http://analytics-service:3005',
    breaker: serviceBreakers.analyticsService
  },
  '/api/iot': {
    url: process.env.IOT_SERVICE_URL || 'http://iot-service:3006',
    breaker: serviceBreakers.iotService
  }
};

// Middleware de proxy
const createProxyHandler = (targetPath, config) => {
  return async (req, res) => {
    const span = tracer.startSpan('proxy_request', { childOf: req.span });
    span.setTag('target.service', targetPath);
    
    try {
      const targetUrl = `${config.url}${req.url.replace(`/api/${targetPath}`, '')}`;
      const options = {
        method: req.method,
        headers: {
          ...req.headers,
          'x-forwarded-for': req.ip,
          'x-forwarded-proto': req.protocol,
          'x-request-id': req.requestId,
          'authorization': req.headers.authorization
        }
      };
      
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        options.body = JSON.stringify(req.body);
      }
      
      const response = await config.breaker.fire({
        url: targetUrl,
        ...options
      });
      
      // Reenviar headers de respuesta
      Object.entries(response.headers || {}).forEach(([key, value]) => {
        if (key.toLowerCase() !== 'transfer-encoding') {
          res.setHeader(key, value);
        }
      });
      
      res.status(response.status);
      res.json(response.data);
      
      span.setTag(Tags.HTTP_STATUS_CODE, response.status);
      span.log({ event: 'proxy_success', service: targetPath });
      
    } catch (error) {
      logger.error('Proxy error', {
        error: error.message,
        target: targetPath,
        requestId: req.requestId,
        span: span
      });
      
      span.setTag(Tags.ERROR, true);
      span.log({ event: 'proxy_error', error: error.message });
      
      if (config.breaker.opened) {
        res.status(503).json({
          error: 'Service temporarily unavailable',
          message: `${targetPath} service is currently overloaded`,
          requestId: req.requestId
        });
      } else {
        res.status(500).json({
          error: 'Internal server error',
          message: 'Failed to proxy request',
          requestId: req.requestId
        });
      }
    } finally {
      span.finish();
    }
  };
};

// Registrar rutas proxy
Object.entries(proxyRoutes).forEach(([path, config]) => {
  app.use(path, userLimiter, createProxyHandler(path.split('/')[2], config));
});

// API de información
app.get('/api/info', (req, res) => {
  res.json({
    name: 'Microservices API Gateway',
    version: '1.0.0',
    services: Object.keys(proxyRoutes),
    endpoints: {
      health: '/health',
      ready: '/ready',
      metrics: '/metrics',
      info: '/api/info'
    },
    documentation: '/api/docs'
  });
});

// Manejo de errores global
app.use((error, req, res, next) => {
  logger.error('Global error handler', {
    error: error.message,
    stack: error.stack,
    requestId: req.requestId,
    method: req.method,
    url: req.url
  });
  
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong',
    requestId: req.requestId
  });
});

// Manejo de rutas no encontradas
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.originalUrl} not found`,
    availableRoutes: Object.keys(proxyRoutes),
    requestId: req.requestId
  });
});

// Inicialización del servidor
const PORT = process.env.PORT || 8080;

async function startServer() {
  try {
    await redisClient.connect();
    
    const server = app.listen(PORT, () => {
      logger.info(`API Gateway started on port ${PORT}`, {
        nodeEnv: process.env.NODE_ENV || 'development',
        pid: process.pid
      });
    });
    
    // Graceful shutdown
    process.on('SIGTERM', () => {
      logger.info('SIGTERM received, shutting down gracefully');
      server.close(() => {
        logger.info('Server closed');
        redisClient.disconnect();
        tracer.close();
        process.exit(0);
      });
    });
    
  } catch (error) {
    logger.error('Failed to start server', { error: error.message });
    process.exit(1);
  }
}

// Iniciar el servidor
if (require.main === module) {
  startServer();
}

module.exports = app;