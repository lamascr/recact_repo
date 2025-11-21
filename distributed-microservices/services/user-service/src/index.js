const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const hpp = require('hpp');
const rateLimit = require('express-rate-limit');
const { body, validationResult, param } = require('express-validator');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Pool } = require('pg');
const redis = require('redis');
const { v4: uuidv4 } = require('uuid');
const promClient = require('prom-client');
const jaeger = require('jaeger-client');
const { Tags, FORMAT_HTTP_HEADERS } = require('opentracing');
const winston = require('winston');
require('dotenv').config();

// Configuración de logging
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'user-service' },
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' })
  ],
});

// Configuración de métricas Prometheus
const register = new promClient.Registry();
promClient.collectDefaultMetrics({ register });

const httpRequestsTotal = new promClient.Counter({
  name: 'user_service_requests_total',
  help: 'Total number of HTTP requests to user service',
  labelNames: ['method', 'endpoint', 'status_code']
});

const userOperationsTotal = new promClient.Counter({
  name: 'user_operations_total',
  help: 'Total number of user operations',
  labelNames: ['operation', 'status']
});

const activeUsers = new promClient.Gauge({
  name: 'active_users_total',
  help: 'Total number of active users'
});

register.registerMetric(httpRequestsTotal);
register.registerMetric(userOperationsTotal);
register.registerMetric(activeUsers);

// Configuración de Jaeger
const tracer = jaeger.initTracer({
  serviceName: 'user-service',
  sampler: { type: 'const', param: 1 },
  reporter: { 
    logSpans: true,
    agentHost: process.env.JAEGER_AGENT_HOST || 'jaeger',
    agentPort: 6832,
  },
}, { logger });

// Configuración de base de datos
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'microservices',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Configuración de Redis
const redisClient = redis.createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379'
});

redisClient.on('error', (err) => logger.error('Redis Client Error', err));
redisClient.on('connect', () => logger.info('Redis Client Connected'));

const app = express();

// Middleware de seguridad
app.use(helmet());
app.use(compression());
app.use(hpp());
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { error: 'Too many requests' }
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10, // Máximo 10 intentos de login por 15 minutos
  skipSuccessfulRequests: true
});

// Middleware de tracing
app.use((req, res, next) => {
  const spanContext = tracer.extract(FORMAT_HTTP_HEADERS, req.headers);
  const span = tracer.startSpan('user_service_request', { childOf: spanContext });
  
  span.setTag(Tags.HTTP_METHOD, req.method);
  span.setTag(Tags.HTTP_URL, req.url);
  
  req.span = span;
  req.requestId = req.headers['x-request-id'] || uuidv4();
  
  res.setHeader('X-Request-ID', req.requestId);
  
  res.on('finish', () => {
    span.setTag(Tags.HTTP_STATUS_CODE, res.statusCode);
    span.finish();
  });
  
  next();
});

// Middleware de logging y métricas
app.use((req, res, next) => {
  const start = Date.now();
  
  logger.info('User service request', {
    method: req.method,
    url: req.url,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    requestId: req.requestId
  });
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    
    httpRequestsTotal.inc({
      method: req.method,
      endpoint: req.route ? req.route.path : req.url,
      status_code: res.statusCode
    });
    
    logger.info('User service response', {
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      requestId: req.requestId
    });
  });
  
  next();
});

// Autenticación JWT middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ 
      error: 'Access denied',
      message: 'No token provided',
      requestId: req.requestId 
    });
  }
  
  jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret', (err, user) => {
    if (err) {
      logger.warn('Invalid token', { error: err.message, requestId: req.requestId });
      return res.status(403).json({ 
        error: 'Invalid token',
        requestId: req.requestId 
      });
    }
    
    req.user = user;
    next();
  });
};

// Middleware de autorización por roles
const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Insufficient permissions',
        requiredRoles: roles,
        requestId: req.requestId
      });
    }
    next();
  };
};

// Health checks
app.get('/health', (req, res) => {
  res.json({
    service: 'user-service',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    version: process.env.npm_package_version || '1.0.0'
  });
});

app.get('/ready', async (req, res) => {
  try {
    // Verificar conexión a base de datos
    await pool.query('SELECT 1');
    
    // Verificar conexión a Redis
    await redisClient.ping();
    
    res.json({ 
      service: 'user-service', 
      status: 'ready',
      dependencies: {
        database: 'healthy',
        redis: 'healthy'
      }
    });
  } catch (error) {
    res.status(503).json({
      service: 'user-service',
      status: 'not ready',
      error: error.message
    });
  }
});

// Métricas
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  const metrics = await register.metrics();
  res.end(metrics);
});

// Validaciones
const userValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('firstName').trim().isLength({ min: 1 }).withMessage('First name is required'),
  body('lastName').trim().isLength({ min: 1 }).withMessage('Last name is required'),
  body('role').optional().isIn(['admin', 'user', 'manager']).withMessage('Invalid role')
];

const updateUserValidation = [
  body('email').optional().isEmail().normalizeEmail(),
  body('firstName').optional().trim().isLength({ min: 1 }),
  body('lastName').optional().trim().isLength({ min: 1 }),
  body('role').optional().isIn(['admin', 'user', 'manager'])
];

// Autenticación
app.post('/auth/register', authLimiter, userValidation, async (req, res) => {
  const span = tracer.startSpan('user_registration', { childOf: req.span });
  
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      userOperationsTotal.inc({ operation: 'register', status: 'validation_error' });
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array(),
        requestId: req.requestId
      });
    }
    
    const { email, password, firstName, lastName, role = 'user' } = req.body;
    
    // Verificar si el usuario ya existe
    const existingUser = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existingUser.rows.length > 0) {
      userOperationsTotal.inc({ operation: 'register', status: 'user_exists' });
      return res.status(409).json({
        error: 'User already exists',
        message: 'A user with this email already exists',
        requestId: req.requestId
      });
    }
    
    // Hash de la contraseña
    const hashedPassword = await bcrypt.hash(password, 12);
    
    // Crear usuario
    const result = await pool.query(
      `INSERT INTO users (id, email, password_hash, first_name, last_name, role, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW()) 
       RETURNING id, email, first_name, last_name, role, created_at`,
      [uuidv4(), email, hashedPassword, firstName, lastName, role]
    );
    
    const user = result.rows[0];
    
    // Generar JWT
    const token = jwt.sign(
      { 
        id: user.id, 
        email: user.email, 
        role: user.role 
      },
      process.env.JWT_SECRET || 'fallback-secret',
      { expiresIn: '24h' }
    );
    
    userOperationsTotal.inc({ operation: 'register', status: 'success' });
    activeUsers.inc();
    
    logger.info('User registered successfully', {
      userId: user.id,
      email: user.email,
      requestId: req.requestId
    });
    
    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role,
        createdAt: user.created_at
      }
    });
    
  } catch (error) {
    userOperationsTotal.inc({ operation: 'register', status: 'error' });
    logger.error('Registration error', { 
      error: error.message, 
      stack: error.stack,
      requestId: req.requestId 
    });
    
    span.setTag(Tags.ERROR, true);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to register user',
      requestId: req.requestId
    });
  } finally {
    span.finish();
  }
});

app.post('/auth/login', authLimiter, [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 1 })
], async (req, res) => {
  const span = tracer.startSpan('user_login', { childOf: req.span });
  
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      userOperationsTotal.inc({ operation: 'login', status: 'validation_error' });
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array(),
        requestId: req.requestId
      });
    }
    
    const { email, password } = req.body;
    
    // Buscar usuario
    const result = await pool.query(
      'SELECT id, email, password_hash, first_name, last_name, role, is_active FROM users WHERE email = $1',
      [email]
    );
    
    if (result.rows.length === 0) {
      userOperationsTotal.inc({ operation: 'login', status: 'user_not_found' });
      return res.status(401).json({
        error: 'Invalid credentials',
        requestId: req.requestId
      });
    }
    
    const user = result.rows[0];
    
    if (!user.is_active) {
      userOperationsTotal.inc({ operation: 'login', status: 'account_inactive' });
      return res.status(403).json({
        error: 'Account is inactive',
        requestId: req.requestId
      });
    }
    
    // Verificar contraseña
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      userOperationsTotal.inc({ operation: 'login', status: 'invalid_password' });
      return res.status(401).json({
        error: 'Invalid credentials',
        requestId: req.requestId
      });
    }
    
    // Generar JWT
    const token = jwt.sign(
      { 
        id: user.id, 
        email: user.email, 
        role: user.role 
      },
      process.env.JWT_SECRET || 'fallback-secret',
      { expiresIn: '24h' }
    );
    
    // Cache user session en Redis
    await redisClient.setEx(`session:${user.id}`, 24 * 60 * 60, token);
    
    userOperationsTotal.inc({ operation: 'login', status: 'success' });
    
    logger.info('User logged in successfully', {
      userId: user.id,
      email: user.email,
      requestId: req.requestId
    });
    
    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role
      }
    });
    
  } catch (error) {
    userOperationsTotal.inc({ operation: 'login', status: 'error' });
    logger.error('Login error', { 
      error: error.message,
      stack: error.stack,
      requestId: req.requestId 
    });
    
    span.setTag(Tags.ERROR, true);
    res.status(500).json({
      error: 'Internal server error',
      requestId: req.requestId
    });
  } finally {
    span.finish();
  }
});

// Rutas protegidas
app.get('/users/profile', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, email, first_name, last_name, role, created_at, updated_at FROM users WHERE id = $1',
      [req.user.id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'User not found',
        requestId: req.requestId
      });
    }
    
    const user = result.rows[0];
    
    res.json({
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role,
        createdAt: user.created_at,
        updatedAt: user.updated_at
      }
    });
    
  } catch (error) {
    logger.error('Get profile error', { 
      error: error.message,
      userId: req.user.id,
      requestId: req.requestId 
    });
    
    res.status(500).json({
      error: 'Internal server error',
      requestId: req.requestId
    });
  }
});

app.put('/users/:id', authenticateToken, updateUserValidation, async (req, res) => {
  const span = tracer.startSpan('update_user', { childOf: req.span });
  
  try {
    // Verificar permisos (usuarios pueden editar su propio perfil, admins pueden editar cualquiera)
    if (req.user.id !== req.params.id && req.user.role !== 'admin') {
      return res.status(403).json({
        error: 'Insufficient permissions',
        requestId: req.requestId
      });
    }
    
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array(),
        requestId: req.requestId
      });
    }
    
    const { email, firstName, lastName, role } = req.body;
    const updates = [];
    const values = [];
    let paramCount = 1;
    
    if (email) {
      updates.push(`email = $${paramCount++}`);
      values.push(email);
    }
    if (firstName) {
      updates.push(`first_name = $${paramCount++}`);
      values.push(firstName);
    }
    if (lastName) {
      updates.push(`last_name = $${paramCount++}`);
      values.push(lastName);
    }
    if (role && req.user.role === 'admin') {
      updates.push(`role = $${paramCount++}`);
      values.push(role);
    }
    
    updates.push(`updated_at = NOW()`);
    values.push(req.params.id);
    
    if (updates.length === 1) { // Solo updated_at
      return res.status(400).json({
        error: 'No updates provided',
        requestId: req.requestId
      });
    }
    
    const query = `
      UPDATE users 
      SET ${updates.join(', ')}
      WHERE id = $${paramCount}
      RETURNING id, email, first_name, last_name, role, updated_at
    `;
    
    const result = await pool.query(query, values);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'User not found',
        requestId: req.requestId
      });
    }
    
    const updatedUser = result.rows[0];
    userOperationsTotal.inc({ operation: 'update', status: 'success' });
    
    logger.info('User updated successfully', {
      userId: updatedUser.id,
      updates: Object.keys(req.body),
      requestId: req.requestId
    });
    
    res.json({
      message: 'User updated successfully',
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        firstName: updatedUser.first_name,
        lastName: updatedUser.last_name,
        role: updatedUser.role,
        updatedAt: updatedUser.updated_at
      }
    });
    
  } catch (error) {
    userOperationsTotal.inc({ operation: 'update', status: 'error' });
    logger.error('Update user error', { 
      error: error.message,
      userId: req.params.id,
      requestId: req.requestId 
    });
    
    span.setTag(Tags.ERROR, true);
    res.status(500).json({
      error: 'Internal server error',
      requestId: req.requestId
    });
  } finally {
    span.finish();
  }
});

// Ruta para listar usuarios (solo admin)
app.get('/users', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 10, 100);
    const offset = (page - 1) * limit;
    
    const result = await pool.query(
      `SELECT id, email, first_name, last_name, role, is_active, created_at, updated_at 
       FROM users 
       ORDER BY created_at DESC 
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    
    const countResult = await pool.query('SELECT COUNT(*) FROM users');
    const total = parseInt(countResult.rows[0].count);
    
    res.json({
      users: result.rows.map(user => ({
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role,
        isActive: user.is_active,
        createdAt: user.created_at,
        updatedAt: user.updated_at
      })),
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
    
  } catch (error) {
    logger.error('List users error', { error: error.message, requestId: req.requestId });
    res.status(500).json({
      error: 'Internal server error',
      requestId: req.requestId
    });
  }
});

// Logout
app.post('/auth/logout', authenticateToken, async (req, res) => {
  try {
    // Remover sesión de Redis
    await redisClient.del(`session:${req.user.id}`);
    
    logger.info('User logged out', {
      userId: req.user.id,
      requestId: req.requestId
    });
    
    res.json({ message: 'Logout successful' });
    
  } catch (error) {
    logger.error('Logout error', { 
      error: error.message,
      userId: req.user.id,
      requestId: req.requestId 
    });
    
    res.status(500).json({
      error: 'Internal server error',
      requestId: req.requestId
    });
  }
});

// Error handling middleware
app.use((error, req, res, next) => {
  logger.error('Unhandled error', {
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

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Route not found',
    message: `Route ${req.originalUrl} not found`,
    requestId: req.requestId
  });
});

// Inicialización
const PORT = process.env.PORT || 3001;

async function startServer() {
  try {
    await pool.connect();
    await redisClient.connect();
    
    const server = app.listen(PORT, () => {
      logger.info(`User Service started on port ${PORT}`, {
        nodeEnv: process.env.NODE_ENV || 'development'
      });
    });
    
    // Graceful shutdown
    process.on('SIGTERM', async () => {
      logger.info('SIGTERM received, shutting down gracefully');
      server.close(() => {
        logger.info('Server closed');
        pool.end();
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

if (require.main === module) {
  startServer();
}

module.exports = app;