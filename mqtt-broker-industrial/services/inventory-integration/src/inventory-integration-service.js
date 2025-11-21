const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const winston = require('winston');
const mqtt = require('mqtt');
const Redis = require('redis');
const axios = require('axios');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

// =====================================================
// Configuration and Setup
// =====================================================
const config = {
  port: process.env.PORT || 3007,
  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
  },
  mqtt: {
    brokers: (process.env.MQTT_BROKERS || 'mqtt-broker-1:1883,mqtt-broker-2:1883,mqtt-broker-3:1883').split(','),
    options: {
      clientId: `inventory-integration-${Math.random().toString(16).substr(2, 8)}`,
      clean: true,
      reconnectPeriod: 1000,
      connectTimeout: 30 * 1000,
      keepalive: 60,
      username: 'inventory-service',
      password: 'inventory123',
    },
  },
  inventory: {
    apiUrl: process.env.INVENTORY_API_URL || 'http://localhost:3002',
    apiKey: process.env.INVENTORY_API_KEY || 'default-key',
  },
  logging: {
    level: process.env.LOG_LEVEL || 'info',
  },
};

// =====================================================
// Logging Setup
// =====================================================
const logger = winston.createLogger({
  level: config.logging.level,
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'mqtt-inventory-integration' },
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
    new winston.transports.Console({
      format: winston.format.simple(),
    }),
  ],
});

// =====================================================
// Redis Client Setup
// =====================================================
const redis = Redis.createClient({
  url: config.redis.url,
});

redis.on('error', (err) => {
  logger.error('Redis Client Error:', err);
});

redis.on('connect', () => {
  logger.info('Connected to Redis');
});

// =====================================================
// MQTT Client Setup
// =====================================================
const mqttClient = mqtt.connect(config.mqtt.brokers, config.mqtt.options);

// MQTT Connection Events
mqttClient.on('connect', () => {
  logger.info('Connected to MQTT broker(s)');
  
  // Subscribe to relevant topics
  const topics = [
    'factory/+/inventory/+/stock/#',
    'factory/+/inventory/+/movements/#',
    'factory/+/inventory/+/alerts',
    'factory/+/maintenance/+/alerts',
    'factory/+/line/+/machine/+/status',
  ];
  
  topics.forEach(topic => {
    mqttClient.subscribe(topic, { qos: 1 }, (err) => {
      if (err) {
        logger.error(`Failed to subscribe to ${topic}:`, err);
      } else {
        logger.info(`Subscribed to topic: ${topic}`);
      }
    });
  });
});

mqttClient.on('error', (err) => {
  logger.error('MQTT Client Error:', err);
});

mqttClient.on('reconnect', () => {
  logger.info('Reconnecting to MQTT broker...');
});

mqttClient.on('close', () => {
  logger.warn('MQTT connection closed');
});

// =====================================================
// Express App Setup
// =====================================================
const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// =====================================================
// Data Models
// =====================================================
class StockUpdate {
  constructor(data) {
    this.id = uuidv4();
    this.timestamp = new Date();
    this.productId = data.productId;
    this.quantity = data.quantity;
    this.location = data.location;
    this.plant = data.plant;
    this.source = data.source || 'mqtt';
    this.type = data.type || 'stock_update';
  }
}

class InventoryMovement {
  constructor(data) {
    this.id = uuidv4();
    this.timestamp = new Date();
    this.productId = data.productId;
    this.quantity = data.quantity;
    this.type = data.type; // 'in', 'out', 'adjustment'
    this.location = data.location;
    this.plant = data.plant;
    this.reason = data.reason;
    this.reference = data.reference;
  }
}

class Alert {
  constructor(data) {
    this.id = uuidv4();
    this.timestamp = new Date();
    this.severity = data.severity; // 'low', 'medium', 'high', 'critical'
    this.type = data.type; // 'stock_low', 'equipment_failure', 'maintenance'
    this.message = data.message;
    this.location = data.location;
    this.plant = data.plant;
    this.data = data.data;
    this.acknowledged = false;
  }
}

// =====================================================
// MQTT Message Handlers
// =====================================================
mqttClient.on('message', async (topic, message) => {
  try {
    const data = JSON.parse(message.toString());
    
    if (topic.match(/^factory\/[^/]+\/inventory\/[^/]+\/stock\//)) {
      await handleStockUpdate(topic, data);
    } else if (topic.match(/^factory\/[^/]+\/inventory\/[^/]+\/movements\//)) {
      await handleInventoryMovement(topic, data);
    } else if (topic.match(/factory\/[^/]+\/inventory\/[^/]+\/alerts$/)) {
      await handleInventoryAlert(topic, data);
    } else if (topic.match(/factory\/[^/]+\/maintenance\/[^/]+\/alerts$/)) {
      await handleMaintenanceAlert(topic, data);
    } else if (topic.match(/factory\/[^/]+\/line\/[^/]+\/machine\/[^/]+\/status$/)) {
      await handleEquipmentStatus(topic, data);
    }
    
  } catch (error) {
    logger.error('Error processing MQTT message:', {
      topic,
      error: error.message,
      stack: error.stack,
    });
  }
});

// Handle stock updates
async function handleStockUpdate(topic, data) {
  const stockUpdate = new StockUpdate(data);
  
  // Parse topic to extract location info
  const topicParts = topic.split('/');
  stockUpdate.plant = topicParts[1];
  stockUpdate.location = topicParts[3];
  
  try {
    // Store in Redis for fast access
    const redisKey = `stock:${stockUpdate.plant}:${stockUpdate.location}:${stockUpdate.productId}`;
    await redis.setex(redisKey, 3600, JSON.stringify(stockUpdate));
    
    // Publish to inventory system
    await publishToInventorySystem('stock_update', stockUpdate);
    
    // Check for low stock alerts
    await checkStockLevels(stockUpdate);
    
    logger.info('Stock update processed:', {
      productId: stockUpdate.productId,
      quantity: stockUpdate.quantity,
      location: stockUpdate.location,
    });
    
  } catch (error) {
    logger.error('Error handling stock update:', error);
  }
}

// Handle inventory movements
async function handleInventoryMovement(topic, data) {
  const movement = new InventoryMovement(data);
  
  const topicParts = topic.split('/');
  movement.plant = topicParts[1];
  movement.location = topicParts[3];
  
  try {
    // Store movement in Redis
    const movementKey = `movement:${movement.id}`;
    await redis.setex(movementKey, 86400, JSON.stringify(movement)); // 24 hours
    
    // Update stock levels
    await updateStockLevels(movement);
    
    // Publish to inventory system
    await publishToInventorySystem('inventory_movement', movement);
    
    logger.info('Inventory movement processed:', {
      productId: movement.productId,
      quantity: movement.quantity,
      type: movement.type,
    });
    
  } catch (error) {
    logger.error('Error handling inventory movement:', error);
  }
}

// Handle inventory alerts
async function handleInventoryAlert(topic, data) {
  const alert = new Alert(data);
  
  const topicParts = topic.split('/');
  alert.plant = topicParts[1];
  alert.location = topicParts[3];
  
  try {
    // Store alert in Redis
    const alertKey = `alert:${alert.id}`;
    await redis.setex(alertKey, 604800, JSON.stringify(alert)); // 7 days
    
    // Process alert based on severity
    await processAlert(alert);
    
    logger.warn('Inventory alert processed:', {
      type: alert.type,
      severity: alert.severity,
      message: alert.message,
    });
    
  } catch (error) {
    logger.error('Error handling inventory alert:', error);
  }
}

// Handle maintenance alerts
async function handleMaintenanceAlert(topic, data) {
  const alert = new Alert(data);
  
  const topicParts = topic.split('/');
  alert.plant = topicParts[1];
  alert.location = topicParts[3];
  
  try {
    // Store maintenance alert
    const alertKey = `maintenance_alert:${alert.id}`;
    await redis.setex(alertKey, 604800, JSON.stringify(alert));
    
    // Forward to maintenance system
    await publishToMaintenanceSystem(alert);
    
    // Check if equipment is related to inventory
    await checkEquipmentInventoryRelation(alert);
    
    logger.info('Maintenance alert processed:', {
      type: alert.type,
      severity: alert.severity,
      equipmentId: alert.data?.equipmentId,
    });
    
  } catch (error) {
    logger.error('Error handling maintenance alert:', error);
  }
}

// Handle equipment status updates
async function handleEquipmentStatus(topic, data) {
  const statusUpdate = {
    id: uuidv4(),
    timestamp: new Date(),
    equipmentId: data.equipmentId,
    status: data.status, // 'online', 'offline', 'maintenance', 'error'
    plant: data.plant,
    line: data.line,
    machine: data.machine,
    details: data.details,
  };
  
  try {
    // Store equipment status
    const statusKey = `equipment:${statusUpdate.equipmentId}:status`;
    await redis.setex(statusKey, 3600, JSON.stringify(statusUpdate));
    
    // If equipment goes offline, check for inventory impact
    if (statusUpdate.status === 'offline' || statusUpdate.status === 'error') {
      await checkEquipmentInventoryImpact(statusUpdate);
    }
    
    logger.info('Equipment status updated:', {
      equipmentId: statusUpdate.equipmentId,
      status: statusUpdate.status,
    });
    
  } catch (error) {
    logger.error('Error handling equipment status:', error);
  }
}

// =====================================================
// Business Logic Functions
// =====================================================

// Check stock levels and trigger alerts
async function checkStockLevels(stockUpdate) {
  try {
    // Get minimum stock levels from inventory system
    const minStockResponse = await axios.get(
      `${config.inventory.apiUrl}/api/products/${stockUpdate.productId}/min-stock`,
      {
        headers: { 'X-API-Key': config.inventory.apiKey },
      }
    );
    
    const minStock = minStockResponse.data.minStock;
    
    if (stockUpdate.quantity <= minStock) {
      const alert = new Alert({
        severity: stockUpdate.quantity <= minStock * 0.5 ? 'critical' : 'high',
        type: 'stock_low',
        message: `Stock level low for product ${stockUpdate.productId}`,
        data: {
          productId: stockUpdate.productId,
          currentStock: stockUpdate.quantity,
          minStock: minStock,
          location: stockUpdate.location,
        },
        plant: stockUpdate.plant,
        location: stockUpdate.location,
      });
      
      // Publish alert
      const alertTopic = `factory/${stockUpdate.plant}/inventory/${stockUpdate.location}/alerts`;
      mqttClient.publish(alertTopic, JSON.stringify(alert), { qos: 1 });
      
      // Check if reorder is needed
      if (stockUpdate.quantity <= minStock * 0.3) {
        await triggerAutomaticReorder(stockUpdate);
      }
    }
    
  } catch (error) {
    logger.error('Error checking stock levels:', error);
  }
}

// Update stock levels based on movements
async function updateStockLevels(movement) {
  try {
    // Calculate new stock level
    const stockKey = `stock:${movement.plant}:${movement.location}:${movement.productId}`;
    const currentStockData = await redis.get(stockKey);
    
    let currentStock = 0;
    if (currentStockData) {
      const stockData = JSON.parse(currentStockData);
      currentStock = stockData.quantity;
    }
    
    // Apply movement
    let newStock = currentStock;
    switch (movement.type) {
      case 'in':
        newStock += movement.quantity;
        break;
      case 'out':
        newStock -= movement.quantity;
        break;
      case 'adjustment':
        newStock = movement.quantity;
        break;
    }
    
    // Update stock data
    const stockUpdate = new StockUpdate({
      productId: movement.productId,
      quantity: newStock,
      location: movement.location,
      plant: movement.plant,
      source: 'movement_update',
    });
    
    // Store updated stock
    await redis.setex(stockKey, 3600, JSON.stringify(stockUpdate));
    
    // Check for new stock alerts
    await checkStockLevels(stockUpdate);
    
  } catch (error) {
    logger.error('Error updating stock levels:', error);
  }
}

// Process alerts based on severity
async function processAlert(alert) {
  try {
    switch (alert.severity) {
      case 'critical':
        // Immediate notification to operations team
        await publishToOperationsTeam(alert);
        // Auto-resolve if possible
        if (alert.type === 'stock_low') {
          await triggerAutomaticReorder(alert.data);
        }
        break;
        
      case 'high':
        // Priority notification
        await publishToOperationsTeam(alert);
        break;
        
      case 'medium':
        // Standard notification
        await publishNotification(alert);
        break;
        
      case 'low':
        // Log only
        logger.info('Low priority alert:', alert);
        break;
    }
    
  } catch (error) {
    logger.error('Error processing alert:', error);
  }
}

// Trigger automatic reorder
async function triggerAutomaticReorder(stockData) {
  try {
    const reorderData = {
      productId: stockData.productId,
      quantity: stockData.minStock * 2, // Reorder double the minimum
      location: stockData.location,
      plant: stockData.plant,
      reason: 'automatic_reorder',
      source: 'mqtt_integration',
    };
    
    // Call inventory system reorder API
    await axios.post(
      `${config.inventory.apiUrl}/api/reorders`,
      reorderData,
      {
        headers: {
          'X-API-Key': config.inventory.apiKey,
          'Content-Type': 'application/json',
        },
      }
    );
    
    logger.info('Automatic reorder triggered:', reorderData);
    
  } catch (error) {
    logger.error('Error triggering automatic reorder:', error);
  }
}

// Check equipment impact on inventory
async function checkEquipmentInventoryImpact(equipmentStatus) {
  try {
    // Get equipment details from system
    // This would typically query the equipment database
    // For now, we'll simulate the check
    
    if (equipmentStatus.status === 'offline') {
      // Simulate equipment that affects inventory
      const affectedProducts = ['prod-001', 'prod-002', 'prod-003'];
      
      for (const productId of affectedProducts) {
        // Check current stock levels
        const stockKey = `stock:${equipmentStatus.plant}:${equipmentStatus.location}:${productId}`;
        const stockData = await redis.get(stockKey);
        
        if (stockData) {
          const stock = JSON.parse(stockData);
          
          // Trigger alert about potential supply disruption
          const alert = new Alert({
            severity: 'medium',
            type: 'supply_disruption',
            message: `Equipment offline may affect supply of ${productId}`,
            data: {
              equipmentId: equipmentStatus.equipmentId,
              productId: productId,
              stockLevel: stock.quantity,
            },
            plant: equipmentStatus.plant,
            location: equipmentStatus.location,
          });
          
          const alertTopic = `factory/${equipmentStatus.plant}/inventory/${equipmentStatus.location}/alerts`;
          mqttClient.publish(alertTopic, JSON.stringify(alert), { qos: 1 });
        }
      }
    }
    
  } catch (error) {
    logger.error('Error checking equipment inventory impact:', error);
  }
}

// Check equipment-inventory relation
async function checkEquipmentInventoryRelation(alert) {
  try {
    // This function would check if the maintenance alert
    // relates to equipment that affects inventory operations
    
    if (alert.data?.equipmentId) {
      // Simulate checking equipment-inventory relationships
      // In a real system, this would query the database
      
      logger.info('Checked equipment-inventory relation:', {
        equipmentId: alert.data.equipmentId,
        alertType: alert.type,
      });
    }
    
  } catch (error) {
    logger.error('Error checking equipment-inventory relation:', error);
  }
}

// =====================================================
// Integration Functions
// =====================================================

// Publish to inventory system
async function publishToInventorySystem(eventType, data) {
  try {
    const response = await axios.post(
      `${config.inventory.apiUrl}/api/integration/mqtt-event`,
      {
        eventType,
        data,
        timestamp: new Date().toISOString(),
        source: 'mqtt_integration',
      },
      {
        headers: {
          'X-API-Key': config.inventory.apiKey,
          'Content-Type': 'application/json',
        },
        timeout: 10000,
      }
    );
    
    logger.info('Published to inventory system:', {
      eventType,
      inventoryResponse: response.status,
    });
    
  } catch (error) {
    logger.error('Error publishing to inventory system:', {
      eventType,
      error: error.message,
    });
  }
}

// Publish to maintenance system
async function publishToMaintenanceSystem(alert) {
  try {
    // This would integrate with the maintenance system
    logger.info('Would publish to maintenance system:', {
      alertId: alert.id,
      type: alert.type,
    });
    
  } catch (error) {
    logger.error('Error publishing to maintenance system:', error);
  }
}

// Publish notifications
async function publishNotification(alert) {
  try {
    // Publish notification to relevant channels
    const notificationTopic = `factory/${alert.plant}/notifications/${alert.location}`;
    
    const notification = {
      id: uuidv4(),
      timestamp: new Date(),
      alert: alert,
      channels: ['mqtt', 'email', 'sms'],
    };
    
    mqttClient.publish(notificationTopic, JSON.stringify(notification), { qos: 1 });
    
    logger.info('Notification published:', {
      alertId: alert.id,
      topic: notificationTopic,
    });
    
  } catch (error) {
    logger.error('Error publishing notification:', error);
  }
}

// Publish to operations team
async function publishToOperationsTeam(alert) {
  try {
    // High priority notification for operations team
    const opsTopic = `factory/${alert.plant}/operations/alerts`;
    
    const opsNotification = {
      id: uuidv4(),
      timestamp: new Date(),
      priority: 'high',
      alert: alert,
      requiresAck: true,
    };
    
    mqttClient.publish(opsTopic, JSON.stringify(opsNotification), { qos: 2 });
    
    logger.warn('Operations team alert published:', {
      alertId: alert.id,
      topic: opsTopic,
    });
    
  } catch (error) {
    logger.error('Error publishing to operations team:', error);
  }
}

// =====================================================
// API Endpoints
// =====================================================

// Health check endpoint
app.get('/health', async (req, res) => {
  const health = {
    status: 'healthy',
    timestamp: new Date(),
    services: {
      mqtt: mqttClient.connected,
      redis: redis.isOpen,
      inventory: 'checking...',
    },
  };
  
  try {
    // Check inventory system health
    const response = await axios.get(`${config.inventory.apiUrl}/health`, {
      timeout: 5000,
    });
    health.services.inventory = 'healthy';
  } catch (error) {
    health.services.inventory = 'unhealthy';
    health.status = 'degraded';
  }
  
  res.json(health);
});

// Get stock levels
app.get('/api/stock/:plant/:location/:productId', async (req, res) => {
  try {
    const { plant, location, productId } = req.params;
    const stockKey = `stock:${plant}:${location}:${productId}`;
    
    const stockData = await redis.get(stockKey);
    
    if (stockData) {
      res.json(JSON.parse(stockData));
    } else {
      res.status(404).json({ error: 'Stock data not found' });
    }
    
  } catch (error) {
    logger.error('Error getting stock data:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get alerts
app.get('/api/alerts', async (req, res) => {
  try {
    const { plant, location, severity } = req.query;
    
    // This would query Redis for alerts
    // For now, return sample data
    res.json({
      alerts: [],
      total: 0,
      query: { plant, location, severity },
    });
    
  } catch (error) {
    logger.error('Error getting alerts:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Acknowledge alert
app.post('/api/alerts/:id/acknowledge', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Update alert acknowledgment status
    // This would update the Redis record
    
    logger.info('Alert acknowledged:', { alertId: id });
    res.json({ success: true, alertId: id });
    
  } catch (error) {
    logger.error('Error acknowledging alert:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Test MQTT publish
app.post('/api/test/publish', async (req, res) => {
  try {
    const { topic, message, qos = 1 } = req.body;
    
    if (!topic || !message) {
      return res.status(400).json({ error: 'Topic and message are required' });
    }
    
    mqttClient.publish(topic, JSON.stringify(message), { qos }, (err) => {
      if (err) {
        logger.error('Error publishing test message:', err);
        return res.status(500).json({ error: 'Failed to publish message' });
      }
      
      logger.info('Test message published:', { topic, qos });
      res.json({ success: true, topic, qos });
    });
    
  } catch (error) {
    logger.error('Error in test publish:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// =====================================================
// Startup and Shutdown
// =====================================================

async function startup() {
  try {
    // Initialize Redis connection
    await redis.connect();
    
    // Start Express server
    const server = app.listen(config.port, () => {
      logger.info(`Inventory Integration Service started on port ${config.port}`);
      logger.info('Ready for MQTT inventory integration');
    });
    
    // Graceful shutdown
    process.on('SIGTERM', () => {
      logger.info('Received SIGTERM, shutting down gracefully');
      
      server.close(() => {
        logger.info('HTTP server closed');
      });
      
      mqttClient.end();
      redis.disconnect();
      
      process.exit(0);
    });
    
  } catch (error) {
    logger.error('Startup error:', error);
    process.exit(1);
  }
}

// Error handlers
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

// Start the service
startup();
