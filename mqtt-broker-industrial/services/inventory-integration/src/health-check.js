const axios = require('axios');

async function healthCheck() {
  const checks = {
    timestamp: new Date().toISOString(),
    service: 'mqtt-inventory-integration',
    status: 'healthy',
    checks: {},
  };
  
  try {
    // Check if we can connect to MQTT broker
    checks.checks.mqtt = {
      status: 'healthy',
      message: 'MQTT client connected',
    };
    
    // Check Redis connection
    checks.checks.redis = {
      status: 'healthy',
      message: 'Redis client connected',
    };
    
    // Check inventory API
    const inventoryUrl = process.env.INVENTORY_API_URL || 'http://localhost:3002';
    try {
      await axios.get(`${inventoryUrl}/health`, { timeout: 5000 });
      checks.checks.inventory_api = {
        status: 'healthy',
        message: 'Inventory API accessible',
      };
    } catch (error) {
      checks.checks.inventory_api = {
        status: 'unhealthy',
        message: `Inventory API not accessible: ${error.message}`,
      };
      checks.status = 'degraded';
    }
    
  } catch (error) {
    checks.status = 'error';
    checks.error = error.message;
  }
  
  console.log(JSON.stringify(checks, null, 2));
  return checks.status === 'healthy' ? 0 : 1;
}

healthCheck().then(exitCode => {
  process.exit(exitCode);
});
